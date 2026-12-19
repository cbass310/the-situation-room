/**
 * Gridiron Mogul — 30-Second 1080p Hype Trailer Production Pipeline
 * (`npx tsx scripts/build-hype-trailer.ts`)
 *
 * Produces TWO broadcast-mastered H.264 / AAC deliverables at project root:
 *   1. gridiron_mogul_trailer_16x9.mp4 (1920x1080, 30fps, H.264 High, AAC 48kHz stereo)
 *   2. gridiron_mogul_trailer_9x16.mp4 (1080x1920, 30fps, H.264 High, AAC 48kHz stereo)
 *
 * Timeline (Exact 30.00s = 900 frames @ 30fps):
 *   Shot 1 (0:00.0 - 0:07.0, 7.0s): Cinematic Hook — The Luxury Box (animated plates 1A->1B + text 0:03-0:06.5)
 *   Shot 2 (0:07.0 - 0:18.0, 11.0s): Live 1080p Gameplay Montage (4 rapid cuts + subtle zoom-in + text 0:14-0:17.5):
 *     - Cut 2A (0:07.0 - 0:09.5, 2.5s): Office of the Mayor — Official Franchise Transfer -> Sign Franchise Deed click
 *     - Cut 2B (0:09.5 - 0:12.5, 3.0s): GM Analytics Upgrade Pitch RPG (EPA/DVOA + GVA) Stage 1 -> Stage 2
 *     - Cut 2C (0:12.5 - 0:15.0, 2.5s): Sunday Broadcast Desk (live ticker) & Standings/Schedule (full-bleed visors)
 *     - Cut 2D (0:15.0 - 0:18.0, 3.0s): Gamecast 3.0 & X's and O's Chalkboard Film Room
 *   Shot 3 (0:18.0 - 0:22.0, 4.0s): Cinematic Climax — The Game-Winner (animated plates 3A->3B + rain/confetti/flashes)
 *   Shot 4 (0:22.0 - 0:25.0, 3.0s): Cinematic Payoff — The Owner's Nod & Marble Glass Clink (animated plates 4A->4B)
 *   Shot 5 (0:25.0 - 0:30.0, 5.0s): Terminal Software Flash (1.5s) -> Gridiron Mogul Steam Playtest End Card (3.5s)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import {
  AUTOSAVE_STORAGE_KEY,
  createNewLeagueState,
  reconcileMasterFranchiseLedger,
  sanitizeAndSelfHealLeagueState,
  serializeDynastyState,
  simulateGameMatchup,
} from '../src/engine';
import { evaluateAndDispatchPostGameRipples } from '../src/worldRippleEngine';
import { buildLeagueAdvancedAnalytics, findAnalyticsUpgradeTarget } from '../src/advancedAnalyticsEngine';
import { CDPClient, FOUNDER_LICENSE_KEY, sleep } from './qa-sweeper';
import type { LeagueState, ScheduledGame } from '../src/types';

async function launchTrailerChrome(): Promise<{ cdp: CDPClient; cleanup: () => void }> {
  const chromeCandidates = [
    process.env.CHROME_PATH || '',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  const chromePath = chromeCandidates.find((p) => fs.existsSync(p));
  if (!chromePath) throw new Error('Chrome/Edge executable not found');

  const port = 9450 + Math.floor(Math.random() * 450);
  const userDataDir = path.join(WORK_DIR, `chrome-profile-${Date.now()}`);
  fs.mkdirSync(userDataDir, { recursive: true });

  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-extensions',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let targets: any[] | null = null;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json`);
      targets = (await r.json()) as any[];
      if (targets.some((t) => t.type === 'page')) break;
    } catch {}
    await sleep(250);
  }
  const pageTarget = targets?.find((t) => t.type === 'page');
  if (!pageTarget) {
    try { proc.kill(); } catch {}
    throw new Error('Could not connect to Chrome DevTools page target');
  }

  const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  const cleanup = () => {
    cdp.close();
    try { proc.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };
  return { cdp, cleanup };
}

const FPS = 30;
const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'trailer-assets');
const PLATES_DIR = path.join(ASSETS_DIR, 'plates');
const WORK_DIR = path.join(ASSETS_DIR, 'work');
const OUT_16X9 = path.join(ROOT_DIR, 'gridiron_mogul_trailer_16x9.mp4');
const OUT_9X16 = path.join(ROOT_DIR, 'gridiron_mogul_trailer_9x16.mp4');
const RAW_WAV = path.join(ASSETS_DIR, 'hype_audio_raw.wav');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

function resolveBinary(name: 'ffmpeg' | 'ffprobe'): string {
  const probe = spawnSync(name, ['-version'], { stdio: 'ignore' });
  if (probe.status === 0) return name;
  if (name === 'ffmpeg') {
    const cands = [
      path.join(ROOT_DIR, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe'),
      path.join(ROOT_DIR, 'node_modules', 'ffmpeg-static', 'ffmpeg'),
    ];
    for (const c of cands) if (fs.existsSync(c)) return c;
  } else {
    const cands = [
      path.join(ROOT_DIR, 'node_modules', 'ffprobe-static', 'bin', 'win32', 'x64', 'ffprobe.exe'),
      path.join(ROOT_DIR, 'node_modules', 'ffprobe-static', 'bin', 'win32', 'ia32', 'ffprobe.exe'),
      path.join(ROOT_DIR, 'node_modules', 'ffprobe-static', 'bin', 'linux', 'x64', 'ffprobe'),
    ];
    for (const c of cands) if (fs.existsSync(c)) return c;
  }
  throw new Error(`Could not locate ${name} binary.`);
}

function runFfmpeg(ffmpegBin: string, args: string[], label: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegBin, ['-y', '-hide_banner', '-loglevel', 'warning', ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    proc.stderr?.on('data', (d) => (stderr += String(d)));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg (${label}) failed (${code}):\n${stderr}`));
    });
    proc.on('error', reject);
  });
}

function startLocalAssetServer(): Promise<{ server: http.Server; baseUrl: string }> {
  const distDir = path.join(ROOT_DIR, 'dist');
  const publicDir = path.join(ROOT_DIR, 'public');

  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    const cleanRel = decodeURIComponent(reqUrl).replace(/^\/+/, '');

    // Serve trailer-assets under /__trailer/
    if (cleanRel.startsWith('__trailer/')) {
      const target = path.join(ASSETS_DIR, cleanRel.slice('__trailer/'.length));
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(target).pipe(res);
        return;
      }
    }

    // Serve dist/ first, then public/, then SPA fallback to dist/index.html
    const candidates = [
      path.join(distDir, cleanRel || 'index.html'),
      path.join(publicDir, cleanRel),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    const indexHtml = path.join(distDir, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(indexHtml).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3000;
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

// ---------------------------------------------------------------------------
// PART A: DETERMINISTIC 30FPS CINEMATIC CANVAS RENDERER (Shots 1, 3, 4, 5)
// ---------------------------------------------------------------------------
function buildCinematicRendererHtml(baseUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #04060c; }
  canvas { display: block; width: 100vw; height: 100vh; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
const BASE = ${JSON.stringify(baseUrl)};
const IMAGES = {};

function loadImg(key, url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { IMAGES[key] = img; resolve(img); };
    img.onerror = (e) => reject(new Error('Failed to load ' + url));
    img.src = url;
  });
}

window.__loadAllAssets = async () => {
  await Promise.all([
    loadImg('shot1_a', BASE + '/__trailer/plates/shot1_a.jpg'),
    loadImg('shot1_b', BASE + '/__trailer/plates/shot1_b.jpg'),
    loadImg('shot3_a', BASE + '/__trailer/plates/shot3_a.jpg'),
    loadImg('shot3_b', BASE + '/__trailer/plates/shot3_b.jpg'),
    loadImg('shot4_a', BASE + '/__trailer/plates/shot4_a.jpg'),
    loadImg('shot4_b', BASE + '/__trailer/plates/shot4_b.jpg'),
    loadImg('stadium_bg', BASE + '/assets/stadiums/downtown_megaplex.webp'),
    loadImg('app_icon', BASE + '/assets/app-icon.png'),
    loadImg('wordmark', BASE + '/assets/wordmark.png'),
  ]);
  return 'OK';
};

// Deterministic PRNG for repeatable cinematic particles (rain, confetti, flashes, mist)
function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261217);
const RAIN = Array.from({ length: 190 }, () => ({
  x: rng(), y: rng(), len: 0.025 + rng() * 0.055, speed: 0.75 + rng() * 0.9, alpha: 0.12 + rng() * 0.25, w: 0.8 + rng() * 1.3
}));
const CONFETTI = Array.from({ length: 165 }, () => ({
  x: rng(), y: -0.15 + rng() * 1.15, vx: (rng() - 0.5) * 0.16, vy: 0.16 + rng() * 0.28,
  size: 5 + rng() * 10, rot: rng() * Math.PI * 2, vrot: (rng() - 0.5) * 7.5,
  phase: rng() * Math.PI * 2,
  color: rng() < 0.62 ? (rng() < 0.5 ? '#fbbf24' : '#f59e0b') : (rng() < 0.75 ? '#fef3c7' : '#ffffff')
}));
const FLASHES = Array.from({ length: 68 }, () => ({
  x: 0.04 + rng() * 0.92, y: 0.18 + rng() * 0.36, t0: 0.9 + rng() * 2.8, r: 8 + rng() * 24
}));
const FIREWORK_SPARKS = Array.from({ length: 95 }, () => ({
  cx: 0.1 + rng() * 0.36, cy: 0.12 + rng() * 0.32, ang: rng() * Math.PI * 2,
  rad: 0.03 + rng() * 0.14, phase: rng() * 2.4, color: rng() < 0.7 ? '#fbbf24' : '#fef3c7'
}));

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }

// Smart focal-point cover draw (supports both 16:9 and 9:16 framing with pan/zoom/micro-roll)
function drawPlateCover(ctx, img, W, H, opts) {
  const { zoom = 1.0, focusX = 0.5, focusY = 0.5, panX = 0, panY = 0, rot = 0, alpha = 1.0 } = opts;
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const canAspect = W / H;
  let drawW, drawH;
  if (canAspect > imgAspect) {
    drawW = W * zoom;
    drawH = drawW / imgAspect;
  } else {
    drawH = H * zoom;
    drawW = drawH * imgAspect;
  }
  const excessX = drawW - W;
  const excessY = drawH - H;
  const dx = -excessX * focusX + panX * W;
  const dy = -excessY * focusY + panY * H;

  if (Math.abs(rot) > 0.0001) {
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(rot);
    ctx.translate(-W * 0.5, -H * 0.5);
  }
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawVignette(ctx, W, H, strength = 0.52) {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.76);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.7, 'rgba(3,5,10,' + (strength * 0.45).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(2,4,9,' + strength.toFixed(3) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawBroadcastTextOverlay(ctx, W, H, text, alpha, isVertical) {
  if (alpha <= 0.002) return;
  ctx.save();
  const a = clamp(alpha, 0, 1);
  const slideY = (1 - easeOutCubic(a)) * 18;

  // Clean subtle bottom/center contrast scrim so white broadcast sans-serif pops effortlessly
  if (isVertical) {
    const yCenter = H * 0.785 + slideY;
    const g = ctx.createLinearGradient(0, yCenter - 140, 0, yCenter + 150);
    g.addColorStop(0, 'rgba(4,7,14,0)');
    g.addColorStop(0.5, 'rgba(4,7,14,' + (0.76 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(4,7,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, yCenter - 140, W, 290);

    ctx.globalAlpha = a;
    // Gold accent line above
    const lineW = 110 * easeOutCubic(a);
    const lg = ctx.createLinearGradient(W * 0.5 - lineW, 0, W * 0.5 + lineW, 0);
    lg.addColorStop(0, 'rgba(245,158,11,0)');
    lg.addColorStop(0.5, '#fbbf24');
    lg.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(W * 0.5 - lineW, yCenter - 66, lineW * 2, 4);

    // Centered bold two-line broadcast typography for 9:16
    ctx.font = '900 50px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#f8fafc';
    const lines = text.includes('MANAGE')
      ? ["YOU DON'T JUST", "MANAGE THE ROSTER..."]
      : ["...YOU OWN", "THE BUILDING."];
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, W * 0.5, yCenter - 10 + idx * 62);
    });
  } else {
    const yBase = H * 0.855 + slideY;
    const g = ctx.createLinearGradient(0, H * 0.68, 0, H);
    g.addColorStop(0, 'rgba(4,7,14,0)');
    g.addColorStop(0.58, 'rgba(4,7,14,' + (0.68 * a).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(4,7,14,' + (0.9 * a).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    ctx.globalAlpha = a;
    // Sleek gold broadcast accent rule centered above headline
    const halfLine = 175 * easeOutCubic(a);
    const lg = ctx.createLinearGradient(W * 0.5 - halfLine, 0, W * 0.5 + halfLine, 0);
    lg.addColorStop(0, 'rgba(245,158,11,0)');
    lg.addColorStop(0.18, '#f59e0b');
    lg.addColorStop(0.5, '#fde68a');
    lg.addColorStop(0.82, '#f59e0b');
    lg.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(W * 0.5 - halfLine, yBase - 44, halfLine * 2, 3.5);

    ctx.font = '900 50px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.94)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, W * 0.5, yBase + 6);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// SHOT 1 (7.0s): LUXURY BOX — Swirling -> Confident Sip + Misty Floodlights
// ---------------------------------------------------------------------------
function renderShot1(ctx, W, H, t, isVertical) {
  ctx.fillStyle = '#04060c';
  ctx.fillRect(0, 0, W, H);

  const u = t / 7.0;
  // Subtle handheld prestige drama camera drift + slow push-in
  const driftX = Math.sin(t * 0.85) * 0.0045 + Math.cos(t * 1.4) * 0.0018;
  const driftY = Math.cos(t * 0.72) * 0.0038 + Math.sin(t * 1.15) * 0.0015;
  const microRoll = Math.sin(t * 0.55) * 0.0035;
  const zoom = (isVertical ? 1.05 : 1.015) + u * 0.075;
  // Focus cleanly on the billionaire owner (x~0.68 in 16:9 frame) when vertical 9:16!
  const focusX = isVertical ? 0.67 : 0.56;
  const focusY = isVertical ? 0.44 : 0.48;

  // Smooth cinematic blend from swirling glass (1A) -> calm confident sip (1B)
  const sipBlend = smoothstep(2.4, 4.35, t);
  drawPlateCover(ctx, IMAGES.shot1_a, W, H, { zoom, focusX, focusY, panX: driftX, panY: driftY, rot: microRoll, alpha: 1.0 });
  drawPlateCover(ctx, IMAGES.shot1_b, W, H, { zoom, focusX, focusY, panX: driftX, panY: driftY, rot: microRoll, alpha: sipBlend });

  // Drifting misty stadium floodlight haze outside glass (left side)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const mistShift = Math.sin(t * 0.42) * W * 0.04;
  const mg = ctx.createRadialGradient(W * (isVertical ? 0.2 : 0.22) + mistShift, H * 0.30, 10, W * 0.24 + mistShift, H * 0.34, W * 0.55);
  mg.addColorStop(0, 'rgba(186,214,255,0.12)');
  mg.addColorStop(0.5, 'rgba(148,179,225,0.05)');
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(0, 0, W, H);

  // Warm amber suite luxury shimmer on right
  const ag = ctx.createRadialGradient(W * 0.85, H * 0.16, 10, W * 0.82, H * 0.22, W * 0.45);
  const amberPulse = 0.07 + 0.025 * Math.sin(t * 1.1);
  ag.addColorStop(0, 'rgba(245,158,11,' + amberPulse.toFixed(3) + ')');
  ag.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ag;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  drawVignette(ctx, W, H, 0.52);

  // Text Overlay (0:03.0 - 0:06.5)
  const textIn = smoothstep(2.95, 3.45, t);
  const textOut = 1.0 - smoothstep(6.1, 6.55, t);
  drawBroadcastTextOverlay(ctx, W, H, "YOU DON'T JUST MANAGE THE ROSTER...", textIn * textOut, isVertical);

  // Smooth fade-in from black at 0:00.0 - 0:00.45
  if (t < 0.45) {
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - smoothstep(0, 0.45, t)).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------------------
// SHOT 3 (4.0s): GAME-WINNING TOUCHDOWN CATCH — Slow-Mo, Rain, Confetti & Flares
// ---------------------------------------------------------------------------
function renderShot3(ctx, W, H, t, isVertical) {
  ctx.fillStyle = '#03050a';
  ctx.fillRect(0, 0, W, H);

  const u = t / 4.0;
  // Impact shake right around the catch (t = 1.45s -> 2.1s)
  const impactEnv = t > 1.38 ? Math.exp(-(t - 1.38) * 4.5) : 0;
  const shakeX = impactEnv * Math.sin(t * 58) * 0.008;
  const shakeY = impactEnv * Math.cos(t * 71) * 0.007;

  const zoom = (isVertical ? 1.04 : 1.02) + easeOutCubic(u) * 0.10;
  // On 9:16 vertical, center directly on the diving receiver's hands, football, and orange corner pylon!
  const focusX = isVertical ? 0.27 : 0.48;
  const focusY = isVertical ? 0.56 : 0.52;

  // Dynamic transition from mid-air reach (3A) -> secured touchdown catch + confetti eruption (3B)
  const catchBlend = smoothstep(1.12, 1.62, t);
  drawPlateCover(ctx, IMAGES.shot3_a, W, H, { zoom, focusX, focusY, panX: shakeX - u * 0.014, panY: shakeY, alpha: 1.0 });
  drawPlateCover(ctx, IMAGES.shot3_b, W, H, { zoom: zoom * 1.01, focusX, focusY, panX: shakeX - u * 0.014, panY: shakeY, alpha: catchBlend });

  // Brief high-contrast impact light pulse right on catch moment
  if (t > 1.25 && t < 1.85) {
    const flashA = Math.sin(clamp((t - 1.25) / 0.6, 0, 1) * Math.PI) * 0.22;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(255,248,225,' + flashA.toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Animated diagonal floodlit rain mist streaks
  ctx.save();
  ctx.strokeStyle = 'rgba(220,235,255,0.28)';
  for (const r of RAIN) {
    const rx = ((r.x - t * r.speed * 0.14) % 1 + 1) % 1;
    const ry = ((r.y + t * r.speed * 0.58) % 1 + 1) % 1;
    ctx.globalAlpha = r.alpha;
    ctx.lineWidth = r.w;
    ctx.beginPath();
    ctx.moveTo(rx * W, ry * H);
    ctx.lineTo((rx - r.len * 0.24) * W, (ry + r.len) * H);
    ctx.stroke();
  }
  ctx.restore();

  // Erupting stadium camera flashes in the packed stands
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const fl of FLASHES) {
    const dt = t - fl.t0;
    if (dt < 0 || dt > 0.24) continue;
    const a = Math.sin((dt / 0.24) * Math.PI) * 0.9;
    const fx = fl.x * W;
    const fy = fl.y * H;
    const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fl.r);
    fg.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')');
    fg.addColorStop(0.35, 'rgba(255,244,210,' + (a * 0.45).toFixed(3) + ')');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, fl.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft horizontal sports broadcast anamorphic floodlight lens flare (elliptical feathered falloff, zero hard box edges!)
  const flareX = W * (0.34 + u * 0.34);
  const flareY = H * (isVertical ? 0.22 : 0.16);
  const flareA = 0.20 + 0.16 * catchBlend;
  ctx.save();
  ctx.translate(flareX, flareY);
  ctx.scale(1.0, 0.06);
  const flg = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.44);
  flg.addColorStop(0, 'rgba(255,252,235,' + flareA.toFixed(3) + ')');
  flg.addColorStop(0.28, 'rgba(251,191,36,' + (flareA * 0.55).toFixed(3) + ')');
  flg.addColorStop(0.62, 'rgba(125,211,252,' + (flareA * 0.22).toFixed(3) + ')');
  flg.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = flg;
  ctx.beginPath();
  ctx.arc(0, 0, W * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Bursting 3D-fluttering metallic gold & white confetti (intensifies after catch)
  const confEnv = smoothstep(1.05, 1.65, t);
  if (confEnv > 0.01) {
    ctx.save();
    for (const c of CONFETTI) {
      const ct = Math.max(0, t - 1.0);
      const cx = ((c.x + c.vx * ct + Math.sin(ct * 2.5 + c.phase) * 0.025) % 1 + 1) % 1;
      const cy = ((c.y + c.vy * ct) % 1.2 + 1.2) % 1.2 - 0.1;
      const spin = Math.cos(ct * c.vrot + c.phase);
      ctx.save();
      ctx.translate(cx * W, cy * H);
      ctx.rotate(c.rot + ct * c.vrot * 0.4);
      ctx.scale(1, Math.max(0.22, Math.abs(spin)));
      ctx.globalAlpha = confEnv * (0.65 + 0.35 * Math.abs(spin));
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size * 0.5, -c.size * 0.28, c.size, c.size * 0.56);
      ctx.restore();
    }
    ctx.restore();
  }

  drawVignette(ctx, W, H, 0.42);
}

// ---------------------------------------------------------------------------
// SHOT 4 (3.0s): OWNER'S NOD & SETTING WHISKEY GLASS ON MARBLE RAIL (clink @ 1.55s)
// ---------------------------------------------------------------------------
function renderShot4(ctx, W, H, t, isVertical) {
  ctx.fillStyle = '#04060c';
  ctx.fillRect(0, 0, W, H);

  const u = t / 3.0;
  // Crisp micro-impulse right when glass hits marble at t = 1.55s
  const clinkPulse = t >= 1.54 ? Math.exp(-(t - 1.54) * 18) : 0;
  const microY = clinkPulse * 0.004;

  const zoom = (isVertical ? 1.05 : 1.01) + easeOutCubic(u) * 0.065;
  const focusX = isVertical ? 0.61 : 0.54;
  const focusY = isVertical ? 0.48 : 0.48;

  // Smooth beat transition from knowing nod (4A) -> glass set firmly onto marble rail (4B)
  // Lands cleanly on 4B right as the crystal clink hits at t = 1.55s!
  const setBlend = smoothstep(1.12, 1.56, t);
  drawPlateCover(ctx, IMAGES.shot4_a, W, H, { zoom, focusX, focusY, panY: microY, alpha: 1.0 });
  drawPlateCover(ctx, IMAGES.shot4_b, W, H, { zoom: zoom * 0.99, focusX, focusY, panY: microY, alpha: setBlend });

  // Shimmering stadium firework reflections across the glass panes
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const fwGlow = 0.09 + 0.06 * Math.sin(t * 4.2) + 0.04 * Math.cos(t * 6.8);
  const fg = ctx.createRadialGradient(W * (isVertical ? 0.25 : 0.22), H * 0.22, 10, W * 0.22, H * 0.22, W * 0.42);
  fg.addColorStop(0, 'rgba(251,191,36,' + fwGlow.toFixed(3) + ')');
  fg.addColorStop(0.5, 'rgba(245,158,11,' + (fwGlow * 0.42).toFixed(3) + ')');
  fg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, W, H);

  // Delicate animated gold spark shimmer inside firework reflections
  for (const sp of FIREWORK_SPARKS) {
    const cycle = (t * 0.85 + sp.phase) % 1.4;
    if (cycle > 0.9) continue;
    const p = cycle / 0.9;
    const sx = (sp.cx + Math.cos(sp.ang) * sp.rad * p) * W;
    const sy = (sp.cy + Math.sin(sp.ang) * sp.rad * p + p * p * 0.03) * H;
    const a = (1 - p) * 0.45;
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawVignette(ctx, W, H, 0.48);

  // Quick clean cut-to-black tail in last 0.14s into Terminal Software flash
  if (t > 2.86) {
    ctx.fillStyle = 'rgba(4,7,13,' + smoothstep(2.86, 3.0, t).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------------------
// SHOT 5 (5.0s): TERMINAL SOFTWARE FLASH (0.0-1.5s) -> GRIDIRON MOGUL END CARD (1.5-5.0s)
// ---------------------------------------------------------------------------
function renderShot5(ctx, W, H, t, isVertical) {
  ctx.fillStyle = '#05070d';
  ctx.fillRect(0, 0, W, H);

  if (t < 1.50) {
    // 0:25.0 - 0:26.5: TERMINAL SOFTWARE dark command-line/broadcast logo flash
    const u = t / 1.5;
    const enterA = smoothstep(0.0, 0.18, t);
    const exitA = 1.0 - smoothstep(1.26, 1.48, t);
    const alpha = enterA * exitA;

    // Clean subtle broadcast-noir radial emerald telemetry glow (zero harsh color banding)
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.48, 10, W * 0.5, H * 0.48, Math.max(W, H) * 0.52);
    rg.addColorStop(0, 'rgba(16,185,129,' + (0.18 * alpha).toFixed(3) + ')');
    rg.addColorStop(0.45, 'rgba(16,185,129,' + (0.045 * alpha).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(5,7,13,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // Subtle command-line scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = W * 0.5;
    const cy = H * 0.5;
    const scale = 0.96 + easeOutCubic(Math.min(1, t / 0.45)) * 0.04;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Pill: BOOT // STUDIO SIGNAL
    const pillW = isVertical ? 360 : 320;
    const pillH = 38;
    ctx.fillStyle = 'rgba(16,185,129,0.12)';
    ctx.strokeStyle = 'rgba(52,211,153,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, -112, pillW, pillH, 19);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(-pillW / 2 + 24, -112 + pillH / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 15px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('BOOT // STUDIO SIGNAL', 10, -112 + pillH / 2 + 1);

    // Main Logo: TERMINAL SOFTWARE
    ctx.font = (isVertical ? '900 58px' : '900 78px') + ' Consolas, "Courier New", monospace';
    ctx.shadowColor = 'rgba(16,185,129,0.52)';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('TERMINAL SOFTWARE', 0, -24);
    ctx.shadowBlur = 0;

    // Animated emerald-gold-emerald progress telemetry bar
    const barW = isVertical ? 460 : 520;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-barW / 2, 34, barW, 4);
    const fillW = barW * easeOutCubic(Math.min(1, t / 0.85));
    const bg = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
    bg.addColorStop(0, '#34d399');
    bg.addColorStop(0.5, '#fcd34d');
    bg.addColorStop(1, '#34d399');
    ctx.fillStyle = bg;
    ctx.fillRect(-barW / 2, 34, fillW, 4);

    ctx.font = '700 18px Consolas, "Courier New", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('GRIDIRON MOGUL  ·  OWNER SIM ENGINE', 0, 74);
    ctx.restore();
    return;
  }

  // 0:26.5 - 0:30.0 (local t2 = 0.0 -> 3.5s): BOLD GRIDIRON MOGUL END CARD
  const t2 = t - 1.50;
  const enterA = smoothstep(0.0, 0.35, t2);
  const fadeOutA = 1.0 - smoothstep(3.05, 3.50, t2);
  const alpha = enterA * fadeOutA;

  // Dark blurred stadium backdrop with smooth slow zoom
  ctx.save();
  ctx.filter = 'blur(7px) contrast(1.12) saturate(0.85)';
  drawPlateCover(ctx, IMAGES.stadium_bg, W, H, {
    zoom: 1.06 + (t2 / 3.5) * 0.07,
    focusX: 0.5,
    focusY: 0.5,
    alpha: 0.44 * fadeOutA,
  });
  ctx.restore();

  // Clean smooth broadcast-noir dark scrim + gentle gold center aura (zero muddy ring!)
  ctx.fillStyle = 'rgba(4,7,14,0.58)';
  ctx.fillRect(0, 0, W, H);
  drawVignette(ctx, W, H, 0.72);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const goldAura = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, Math.min(W, H) * 0.55);
  goldAura.addColorStop(0, 'rgba(245,158,11,' + (0.14 * alpha).toFixed(3) + ')');
  goldAura.addColorStop(0.55, 'rgba(245,158,11,' + (0.035 * alpha).toFixed(3) + ')');
  goldAura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = goldAura;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = W * 0.5;
  const cy = H * 0.5;
  const popScale = 0.94 + easeOutCubic(Math.min(1, t2 / 0.48)) * 0.06;
  ctx.translate(cx, cy);
  ctx.scale(popScale, popScale);

  if (isVertical) {
    // 9:16 Vertical End Card Lockup (clean non-overlapping dynamic vertical rhythm!)
    const iconSz = 152;
    const iconTop = -445;
    ctx.save();
    ctx.shadowColor = 'rgba(245,158,11,0.45)';
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.roundRect(-iconSz / 2, iconTop, iconSz, iconSz, 28);
    ctx.clip();
    ctx.drawImage(IMAGES.app_icon, -iconSz / 2, iconTop, iconSz, iconSz);
    ctx.restore();
    ctx.strokeStyle = 'rgba(251,191,36,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-iconSz / 2, iconTop, iconSz, iconSz, 28);
    ctx.stroke();

    // Wordmark sized proportionally so height never collides with headline!
    const wmH = 265;
    const wmW = Math.min(720, wmH * (IMAGES.wordmark.naturalWidth / IMAGES.wordmark.naturalHeight));
    const actualWmH = wmW * (IMAGES.wordmark.naturalHeight / IMAGES.wordmark.naturalWidth);
    const wmTop = iconTop + iconSz + 26;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 28;
    ctx.drawImage(IMAGES.wordmark, -wmW / 2, wmTop, wmW, actualWmH);
    ctx.restore();

    const ruleY = wmTop + actualWmH + 34;
    // Gold accent rule
    const gLine = ctx.createLinearGradient(-280, 0, 280, 0);
    gLine.addColorStop(0, 'rgba(245,158,11,0)');
    gLine.addColorStop(0.5, '#fbbf24');
    gLine.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = gLine;
    ctx.fillRect(-280, ruleY, 560, 4);

    // Headline: STEAM PLAYTEST COMING SOON
    const headY = ruleY + 66;
    ctx.font = '900 44px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('STEAM PLAYTEST COMING SOON', 0, headY);
    ctx.shadowBlur = 0;

    // Sub-line gold CTA badge: WISHLIST NOW ON STEAM  •  $9.99
    const btnW = 790;
    const btnH = 86;
    const btnY = headY + 58;
    const pulse = 0.5 + 0.5 * Math.sin(t2 * 4.5);
    const btnGrad = ctx.createLinearGradient(-btnW / 2, 0, btnW / 2, 0);
    btnGrad.addColorStop(0, '#f59e0b');
    btnGrad.addColorStop(0.5, '#fcd34d');
    btnGrad.addColorStop(1, '#f59e0b');
    ctx.save();
    ctx.shadowColor = 'rgba(245,158,11,' + (0.45 + 0.3 * pulse).toFixed(3) + ')';
    ctx.shadowBlur = 32 + 12 * pulse;
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(-btnW / 2, btnY, btnW, btnH, 16);
    ctx.fill();
    ctx.restore();

    ctx.font = '900 32px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#060911';
    ctx.fillText('WISHLIST NOW ON STEAM  •  $9.99', 0, btnY + btnH / 2 + 2);

    // Footer: TERMINAL SOFTWARE  •  terminalsoftware.online
    ctx.font = '700 24px Consolas, "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('TERMINAL SOFTWARE  •  terminalsoftware.online', 0, btnY + btnH + 64);
  } else {
    // 16:9 Widescreen End Card Lockup (bold, commanding cinema scale)
    const iconSz = 164;
    const wmH = 192;
    const wmW = wmH * (IMAGES.wordmark.naturalWidth / IMAGES.wordmark.naturalHeight);
    const gap = 36;
    const totalW = iconSz + gap + wmW;
    const startX = -totalW / 2;

    // App icon with gold border + glow
    ctx.save();
    ctx.shadowColor = 'rgba(245,158,11,0.45)';
    ctx.shadowBlur = 44;
    ctx.beginPath();
    ctx.roundRect(startX, -230, iconSz, iconSz, 28);
    ctx.clip();
    ctx.drawImage(IMAGES.app_icon, startX, -230, iconSz, iconSz);
    ctx.restore();
    ctx.strokeStyle = 'rgba(251,191,36,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(startX, -230, iconSz, iconSz, 28);
    ctx.stroke();

    // Wordmark
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 28;
    ctx.drawImage(IMAGES.wordmark, startX + iconSz + gap, -244, wmW, wmH);
    ctx.restore();

    // Subtle gold accent rule
    const gLine = ctx.createLinearGradient(-360, 0, 360, 0);
    gLine.addColorStop(0, 'rgba(245,158,11,0)');
    gLine.addColorStop(0.2, '#f59e0b');
    gLine.addColorStop(0.5, '#fde68a');
    gLine.addColorStop(0.8, '#f59e0b');
    gLine.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = gLine;
    ctx.fillRect(-360, -24, 720, 3.5);

    // Headline: STEAM PLAYTEST COMING SOON
    ctx.font = '900 46px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.88)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('STEAM PLAYTEST COMING SOON', 0, 36);
    ctx.shadowBlur = 0;

    // Sub-line gold badge: WISHLIST NOW ON STEAM  •  $9.99
    const btnW = 700;
    const btnH = 74;
    const pulse = 0.5 + 0.5 * Math.sin(t2 * 4.5);
    const btnGrad = ctx.createLinearGradient(-btnW / 2, 0, btnW / 2, 0);
    btnGrad.addColorStop(0, '#f59e0b');
    btnGrad.addColorStop(0.5, '#fcd34d');
    btnGrad.addColorStop(1, '#f59e0b');
    ctx.save();
    ctx.shadowColor = 'rgba(245,158,11,' + (0.45 + 0.3 * pulse).toFixed(3) + ')';
    ctx.shadowBlur = 34 + 12 * pulse;
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(-btnW / 2, 96, btnW, btnH, 14);
    ctx.fill();
    ctx.restore();

    ctx.font = '900 30px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#060911';
    ctx.fillText('WISHLIST NOW ON STEAM  •  $9.99', 0, 96 + btnH / 2 + 2);

    // Footer: TERMINAL SOFTWARE  •  terminalsoftware.online
    ctx.font = '700 21px Consolas, "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('TERMINAL SOFTWARE  •  terminalsoftware.online', 0, 224);
  }
  ctx.restore();
}

window.__renderFrame = (shotId, tSec, width, height) => {
  const c = document.getElementById('c');
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  const ctx = c.getContext('2d');
  const isVertical = height > width;
  if (shotId === 'shot1') renderShot1(ctx, width, height, tSec, isVertical);
  else if (shotId === 'shot3') renderShot3(ctx, width, height, tSec, isVertical);
  else if (shotId === 'shot4') renderShot4(ctx, width, height, tSec, isVertical);
  else if (shotId === 'shot5') renderShot5(ctx, width, height, tSec, isVertical);
  else if (shotId === 'overlay_own_building') {
    ctx.clearRect(0, 0, width, height);
    drawBroadcastTextOverlay(ctx, width, height, '...YOU OWN THE BUILDING.', 1.0, isVertical);
  }
};
</script>
</body>
</html>`;
}

async function renderDeterministicCanvasClip(params: {
  cdp: CDPClient;
  ffmpegBin: string;
  shotId: 'shot1' | 'shot3' | 'shot4' | 'shot5';
  durationSec: number;
  width: number;
  height: number;
  outPath: string;
  label: string;
}): Promise<void> {
  const { cdp, ffmpegBin, shotId, durationSec, width, height, outPath, label } = params;
  const totalFrames = Math.round(durationSec * FPS);

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const enc = spawn(
    ffmpegBin,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-framerate',
      String(FPS),
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '14',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(FPS),
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let encErr = '';
  enc.stderr?.on('data', (d) => (encErr += String(d)));

  for (let f = 0; f < totalFrames; f++) {
    const tSec = f / FPS;
    await cdp.eval(`window.__renderFrame(${JSON.stringify(shotId)}, ${tSec.toFixed(5)}, ${width}, ${height})`, false);
    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 94,
      fromSurface: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    const buf = Buffer.from(shot.data, 'base64');
    if (enc.stdin && !enc.stdin.destroyed) {
      if (!enc.stdin.write(buf)) {
        await new Promise<void>((res) => enc.stdin!.once('drain', res));
      }
    }
  }

  await new Promise<void>((resolve, reject) => {
    enc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Canvas clip ${label} failed (${code}): ${encErr}`));
    });
    enc.stdin?.end();
  });

  console.log(`  [CINEMATIC] ${label} -> ${width}x${height} ${durationSec.toFixed(2)}s (${totalFrames} exact frames)`);
}

async function renderTransparentOverlayPng(params: {
  cdp: CDPClient;
  width: number;
  height: number;
  outPath: string;
}): Promise<void> {
  const { cdp, width, height, outPath } = params;
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
    color: { r: 0, g: 0, b: 0, a: 0 },
  });
  await cdp.eval(`document.documentElement.style.background='transparent'; document.body.style.background='transparent';`, false);
  await cdp.eval(`window.__renderFrame('overlay_own_building', 0, ${width}, ${height})`, false);
  const shot = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', {});
  console.log(`  [OVERLAY] Rendered transparent PNG -> ${path.basename(outPath)} (${width}x${height})`);
}

// ---------------------------------------------------------------------------
// PART B: LIVE 1080P GAMEPLAY CAPTURE HELPERS (Dark Mode, Zero Debug Bars)
// ---------------------------------------------------------------------------
function buildHypeGameplayState(opts: { hasSignedFranchiseDeed: boolean }): LeagueState {
  let state = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const userId = state.userTeamId;

  // Sim Weeks 1-3 so EPA/DVOA, GVA Positional Grades, Standings, Schedule & League Wire are rich and live!
  for (let wk = 1; wk <= 3; wk++) {
    const teamMap = new Map(state.owners.map((o) => [o.id, { ...o }]));
    let userGame: ScheduledGame | null = null;
    let userIsHome = false;

    const updatedWeek = (state.schedule[wk - 1] || []).map((g) => {
      const home = teamMap.get(g.homeId)!;
      const away = teamMap.get(g.awayId)!;
      const box = simulateGameMatchup(home, away, userId, state.roster);
      home.pf += box.homeScore;
      home.pa += box.awayScore;
      away.pf += box.awayScore;
      away.pa += box.homeScore;
      if (box.homeScore > box.awayScore) {
        home.wins += 1;
        away.losses += 1;
      } else if (box.awayScore > box.homeScore) {
        away.wins += 1;
        home.losses += 1;
      } else {
        home.ties = (home.ties || 0) + 1;
        away.ties = (away.ties || 0) + 1;
      }
      const played: ScheduledGame = {
        ...g,
        played: true,
        homeScore: box.homeScore,
        awayScore: box.awayScore,
        boxScore: box,
      };
      if (g.homeId === userId || g.awayId === userId) {
        userGame = played;
        userIsHome = g.homeId === userId;
      }
      return played;
    });

    state = {
      ...state,
      week: wk + 1,
      schedule: state.schedule.map((w, i) => (i === wk - 1 ? updatedWeek : w)),
      owners: state.owners.map((o) => teamMap.get(o.id) || o),
    };
    state = evaluateAndDispatchPostGameRipples(state, userGame, userIsHome);
  }

  // Ensure crisp Dark Mode
  state = {
    ...state,
    hasSignedFranchiseDeed: opts.hasSignedFranchiseDeed,
    leagueSettings: {
      ...(state.leagueSettings || {}),
      themeMode: 'DARK_NOIR',
    } as any,
  };

  // Seed a genuine GM Analytics Upgrade Pitch memo at top of Inbox citing real EPA/DVOA & GVA Positional Grades!
  const report = buildLeagueAdvancedAnalytics(state);
  const cand = findAnalyticsUpgradeTarget(state, report);
  const gmStaff = state.staff.find((s) => s.id === 'gm') || state.staff[0];
  const targetName = cand?.targetPlayer.name || 'Devon Brooks';
  const targetPos = cand?.weakPosGroup || 'WR';
  const targetGva = cand?.targetGvaGrade ?? 86.4;
  const sourceClub = cand?.sourceClubLabel || 'Denver Apex';
  const weakUnit = cand?.weakUnitLabel || 'Passing Attack';
  const weakMetric = cand?.weakUnitMetricSummary || '24th Pass EPA/Play (-0.08) · 22nd Off DVOA (-6.2%)';

  const analyticsMemo: any = {
    id: 'trailer_gm_analytics_upgrade_pitch',
    sender: gmStaff?.name || 'Marcus Vance',
    role: gmStaff?.role || 'General Manager',
    senderStaffId: 'gm',
    category: 'Action Required',
    date: `Season ${state.seasonYear} · Week ${state.week}`,
    read: false,
    resolved: false,
    subject: `GM Analytics Pitch: Target ${targetName} (${targetGva.toFixed(1)} GVA) to Fix ${weakUnit}`,
    body: `Owner,\n\nI just finished our league-wide EPA/DVOA and GVA Positional Grades audit. Our ${weakUnit} sits at ${weakMetric}, and our pro-scouting model identified ${targetName} at ${targetPos} (${targetGva.toFixed(1)} GVA · ${sourceClub}) as a realistic, high-impact upgrade. Step into the office so we can decide how to strike.`,
    choices: [
      {
        id: 'meet_analytics_upgrade',
        label: 'Meet in Office',
        openRpgTarget: {
          entityType: 'STAFF',
          entityId: 'gm',
          forcedTopicId: 'ANALYTICS_TARGET_UPGRADE_BRIEFING',
          contextPayload: {
            analyticsScenarioId: 'analytics_target_upgrade',
            targetPlayerId: cand?.targetPlayer.id || '',
            targetPlayerName: targetName,
            targetPlayerPos: targetPos,
            targetGvaGrade: targetGva,
            sourceClubLabel: sourceClub,
            weakUnitLabel: weakUnit,
            weakUnitMetricSummary: weakMetric,
          },
          meetingContext: {
            sourceKind: 'INBOX',
            sourceInboxId: 'trailer_gm_analytics_upgrade_pitch',
            headline: `GM Analytics Pitch: ${targetName} (${targetGva.toFixed(1)} GVA)`,
            summary: `I ran the league-wide EPA/DVOA splits—our ${weakUnit} is at ${weakMetric} and ${targetName} (${sourceClub}) grades at ${targetGva.toFixed(1)} GVA.`,
            targetUnitOrPlayer: targetName,
          },
        },
      },
    ],
  };

  state = {
    ...state,
    inbox: [analyticsMemo, ...(state.inbox || [])],
  };

  const healed = reconcileMasterFranchiseLedger(sanitizeAndSelfHealLeagueState(state).healedState);
  healed.hasSignedFranchiseDeed = opts.hasSignedFranchiseDeed;
  if (healed.leagueSettings) (healed.leagueSettings as any).themeMode = 'DARK_NOIR';
  return healed;
}

async function seedStateAtUrl(cdp: CDPClient, url: string, state: LeagueState): Promise<void> {
  const serialized = JSON.stringify(serializeDynastyState(state));
  await cdp.send('Page.navigate', { url });
  await sleep(1100);
  await cdp.eval(
    `(async () => {
      await new Promise((resolve) => {
        const req = indexedDB.open('GridironMogulDB', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
        };
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('saves', 'readwrite');
          tx.objectStore('saves').put(${JSON.stringify(serialized)}, 'autosave_primary');
          tx.oncomplete = () => { db.close(); resolve(true); };
          tx.onerror = () => { db.close(); resolve(false); };
        };
        req.onerror = () => resolve(false);
        setTimeout(() => resolve(false), 1500);
      });
      localStorage.setItem(${JSON.stringify(FOUNDER_LICENSE_KEY)}, '1');
      localStorage.setItem(${JSON.stringify(AUTOSAVE_STORAGE_KEY)}, ${JSON.stringify(serialized)});
      return 'OK';
    })()`,
    true
  );
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(1800);
  await cdp.eval(
    `(() => {
      const closeTitle = document.querySelector('[data-testid="title-screen-close-btn"]');
      if (closeTitle) closeTitle.click();
      const continueBtn = document.querySelector('[data-testid="home-continue-dynasty-card"] button, [data-testid="title-continue-btn"]');
      if (continueBtn) continueBtn.click();
      const skipTour = document.querySelector('[data-testid="coachmark-skip-btn"]');
      if (skipTour) skipTour.click();
    })()`,
    false
  );
  await sleep(500);
}

let cursorPos = { x: 960, y: 540 };

async function installCursorHelper(cdp: CDPClient): Promise<void> {
  await cdp.eval(
    `(() => {
      if (document.getElementById('gm-hype-cursor')) return;
      const st = document.createElement('style');
      st.textContent = \`
        #gm-hype-cursor {
          position: fixed; left: 960px; top: 540px; width: 24px; height: 24px;
          border-radius: 9999px; border: 2.5px solid rgba(251,191,36,0.98);
          background: radial-gradient(circle, rgba(251,191,36,0.48) 0%, rgba(251,191,36,0.06) 72%);
          box-shadow: 0 0 18px rgba(251,191,36,0.85);
          transform: translate(-50%, -50%); z-index: 999999; pointer-events: none;
          opacity: 0; transition: opacity 0.16s ease, transform 0.1s ease;
        }
        #gm-hype-cursor.visible { opacity: 1; }
        #gm-hype-cursor.clicking { transform: translate(-50%, -50%) scale(0.72); background: rgba(251,191,36,0.85); }
      \`;
      document.head.appendChild(st);
      const cur = document.createElement('div');
      cur.id = 'gm-hype-cursor';
      document.body.appendChild(cur);
    })()`,
    false
  );
}

async function setCursorVisible(cdp: CDPClient, visible: boolean): Promise<void> {
  await cdp.eval(
    `(() => { const c = document.getElementById('gm-hype-cursor'); if (c) c.classList.toggle('visible', ${visible}); })()`,
    false
  );
}

async function glideMouseTo(cdp: CDPClient, targetX: number, targetY: number, durationMs = 420): Promise<void> {
  const sx = cursorPos.x;
  const sy = cursorPos.y;
  const start = Date.now();
  const steps = Math.max(6, Math.min(14, Math.round(durationMs / 36)));
  for (let i = 1; i <= steps; i++) {
    const elapsed = Date.now() - start;
    const t = i === steps ? 1 : Math.min(1, Math.max(i / steps, elapsed / Math.max(1, durationMs)));
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const x = Math.round(sx + (targetX - sx) * ease);
    const y = Math.round(sy + (targetY - sy) * ease);
    cursorPos = { x, y };
    await Promise.all([
      cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }),
      cdp.eval(`(() => { const c = document.getElementById('gm-hype-cursor'); if (c) { c.style.left='${x}px'; c.style.top='${y}px'; } })()`, false),
    ]);
    if (t >= 1) break;
    const remain = Math.round((durationMs * i) / steps - (Date.now() - start));
    if (remain > 6) await sleep(remain);
  }
}

async function glideAndClickSelector(cdp: CDPClient, selector: string, glideMs = 400): Promise<boolean> {
  const rect = await cdp.eval<{ x: number; y: number } | null>(
    `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      let r = el.getBoundingClientRect();
      if (r.top < 4 || r.bottom > window.innerHeight - 4) {
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
        r = el.getBoundingClientRect();
      }
      if (r.width < 2 || r.height < 2) return null;
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`,
    false
  );
  if (!rect) return false;
  await glideMouseTo(cdp, rect.x, rect.y, glideMs);
  await cdp.eval(`document.getElementById('gm-hype-cursor')?.classList.add('clicking')`, false);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  await sleep(50);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  await cdp.eval(`document.getElementById('gm-hype-cursor')?.classList.remove('clicking')`, false);
  return true;
}

async function waitForImages(cdp: CDPClient): Promise<void> {
  await cdp.eval(`for (const img of document.querySelectorAll('img')) if (img.loading==='lazy') img.loading='eager';`, false);
  for (let i = 0; i < 20; i++) {
    const pending = await cdp.eval<number>(
      `Array.from(document.querySelectorAll('img')).filter(im => { const r = im.getBoundingClientRect(); return r.width > 2 && r.height > 2 && !im.complete; }).length`,
      false
    );
    if (pending === 0) break;
    await sleep(120);
  }
  await sleep(180);
}

async function recordLiveGameplayCut(params: {
  cdp: CDPClient;
  ffmpegBin: string;
  outPath: string;
  durationSec: number;
  label: string;
  choreograph: () => Promise<void>;
}): Promise<void> {
  const { cdp, ffmpegBin, outPath, durationSec, label, choreograph } = params;
  const totalFrames = Math.round(durationSec * FPS);

  // Confirm ZERO debug / QA bars visible!
  const qaVisible = await cdp.eval<boolean>(`Boolean(document.querySelector('[data-testid="qa-diagnostic-bar"]'))`, false);
  if (qaVisible) throw new Error(`QA diagnostic bar detected in ${label}!`);

  await waitForImages(cdp);

  const initShot = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 94,
    fromSurface: true,
    clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 },
  });
  let latestFrame: Buffer = Buffer.from(initShot.data, 'base64');

  let active = true;
  let liveRepaints = 0;
  const onFrame = (evt: any) => {
    if (!active) return;
    if (evt?.data) {
      latestFrame = Buffer.from(evt.data, 'base64');
      liveRepaints++;
    }
    if (evt?.sessionId !== undefined) {
      cdp.send('Page.screencastFrameAck', { sessionId: evt.sessionId }).catch(() => undefined);
    }
  };
  cdp.on('Page.screencastFrame', onFrame);

  const enc = spawn(
    ffmpegBin,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-framerate',
      String(FPS),
      '-i',
      'pipe:0',
      '-vf',
      'scale=1920:1080:flags=lanczos',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '14',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(FPS),
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let encErr = '';
  enc.stderr?.on('data', (d) => (encErr += String(d)));

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 94,
    maxWidth: 1920,
    maxHeight: 1080,
    everyNthFrame: 1,
  });

  const choreoPromise = choreograph().catch((err) => {
    console.warn(`  [WARN] Choreography error in ${label}:`, err);
  });

  const frameStart = Date.now();
  for (let f = 0; f < totalFrames; f++) {
    const targetTime = frameStart + Math.round((f * 1000) / FPS);
    const waitMs = targetTime - Date.now();
    if (waitMs > 1) await sleep(waitMs);
    if (enc.stdin && !enc.stdin.destroyed) {
      enc.stdin.write(latestFrame);
    }
  }

  active = false;
  await cdp.send('Page.stopScreencast').catch(() => undefined);
  await Promise.allSettled([choreoPromise]);

  await new Promise<void>((resolve, reject) => {
    enc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Gameplay capture ${label} failed (${code}): ${encErr}`));
    });
    enc.stdin?.end();
  });

  console.log(`  [GAMEPLAY] ${label} -> ${durationSec.toFixed(2)}s (${totalFrames} frames · ${liveRepaints} live Chrome repaints)`);
}

// ---------------------------------------------------------------------------
// PART C: FFMPEG ASSEMBLY & MASTERING (16:9 AND 9:16)
// ---------------------------------------------------------------------------
async function applySubtleZoom16x9(
  ffmpegBin: string,
  inPath: string,
  outPath: string,
  durationSec: number,
  zoomEnd = 1.055
): Promise<void> {
  const frames = Math.round(durationSec * FPS);
  const zStep = ((zoomEnd - 1.0) / Math.max(1, frames)).toFixed(6);
  // Smooth subtle slow zoom-in on each gameplay cut with crisp Lanczos interpolation
  await runFfmpeg(
    ffmpegBin,
    [
      '-i',
      inPath,
      '-vf',
      `scale=3840:2160:flags=lanczos,zoompan=z='1+${zStep}*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS},format=yuv420p`,
      '-frames:v',
      String(frames),
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '14',
      '-r',
      String(FPS),
      outPath,
    ],
    `zoom16x9-${path.basename(outPath)}`
  );
}

/**
 * Reframes a 16:9 1920x1080 gameplay clip cleanly into a broadcast-noir 9:16 (1080x1920) vertical showcase:
 *   - Background: dark atmospheric blurred zoomed gameplay fill (1080x1920)
 *   - Foreground: crisp focused gameplay window centered at full 1080px width with subtle zoom-in + sleek gold border bars!
 */
async function reframeGameplayTo9x16(
  ffmpegBin: string,
  inPath: string,
  outPath: string,
  durationSec: number,
  cropMode: 'center_modal' | 'full_wide' | 'center_field'
): Promise<void> {
  const frames = Math.round(durationSec * FPS);
  // Pick optimal focus crop from the 1920x1080 capture so UI text & buttons look BIG and readable on vertical mobile!
  let fgCrop = 'crop=1920:1080:0:0,scale=1080:608:flags=lanczos';
  let fgY = 656;
  if (cropMode === 'center_modal') {
    // Modals (Mayor's Transfer Deed & GM Analytics Upgrade Pitch) sit centered inside ~1180x980 -> scale cleanly to 1080x900!
    fgCrop = 'crop=1260:1040:330:20,scale=1080:892:flags=lanczos';
    fgY = 514;
  } else if (cropMode === 'center_field') {
    // Gamecast 3.0 & Chalkboard Film Room main stage sits slightly right of sidebar -> 1460x1020 -> scale cleanly to 1080x754!
    fgCrop = 'crop=1480:1020:260:30,scale=1080:744:flags=lanczos';
    fgY = 588;
  } else {
    // Full Broadcast Desk / Standings with ticker + full-bleed visor -> crop off narrow far edges -> 1580x1020 -> 1080x698
    fgCrop = 'crop=1580:1020:220:30,scale=1080:698:flags=lanczos';
    fgY = 611;
  }

  const fgH = cropMode === 'center_modal' ? 892 : cropMode === 'center_field' ? 744 : 698;
  const barTopY = fgY - 4;
  const barBotY = fgY + fgH;

  const filter = [
    `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=28,eq=brightness=-0.22:saturation=0.75[bg]`,
    `[0:v]${fgCrop}[fg]`,
    `[bg][fg]overlay=0:${fgY}[comp]`,
    `[comp]drawbox=x=0:y=${barTopY}:w=1080:h=4:color=0xf59e0b@0.92:t=fill,drawbox=x=0:y=${barBotY}:w=1080:h=4:color=0xf59e0b@0.92:t=fill,format=yuv420p[out]`,
  ].join(';');

  await runFfmpeg(
    ffmpegBin,
    [
      '-i',
      inPath,
      '-filter_complex',
      filter,
      '-map',
      '[out]',
      '-frames:v',
      String(frames),
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '14',
      '-r',
      String(FPS),
      outPath,
    ],
    `reframe9x16-${path.basename(outPath)}`
  );
}

function probeVideo(ffprobeBin: string, filePath: string, expectedW: number, expectedH: number): void {
  const res = spawnSync(
    ffprobeBin,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) throw new Error(`ffprobe failed on ${filePath}: ${res.stderr}`);
  const info = JSON.parse(res.stdout);
  const v = (info.streams || []).find((s: any) => s.codec_type === 'video');
  const a = (info.streams || []).find((s: any) => s.codec_type === 'audio');
  const fmt = info.format || {};
  const [n, d] = String(v?.r_frame_rate || '0/1').split('/').map(Number);
  const fps = d ? Number((n / d).toFixed(2)) : 0;
  const dur = Number(parseFloat(fmt.duration || '0').toFixed(2));
  const sizeMb = (Number(fmt.size || 0) / (1024 * 1024)).toFixed(2);
  console.log(
    `  [VERIFY] ${path.basename(filePath)} | ${v?.width}x${v?.height} @ ${fps}fps | ${dur}s | ${v?.codec_name}/${v?.pix_fmt} | ${a?.codec_name} ${a?.sample_rate}Hz ${a?.channels}ch | ${sizeMb} MB`
  );
  if (Number(v?.width) !== expectedW || Number(v?.height) !== expectedH) {
    throw new Error(`Unexpected resolution on ${filePath}: ${v?.width}x${v?.height} !== ${expectedW}x${expectedH}`);
  }
  if (Math.abs(dur - 30.0) > 0.35) {
    throw new Error(`Unexpected duration on ${filePath}: ${dur}s (expected ~30.0s)`);
  }
}

async function main(): Promise<void> {
  const t0 = Date.now();
  fs.mkdirSync(WORK_DIR, { recursive: true });

  const ffmpegBin = resolveBinary('ffmpeg');
  const ffprobeBin = resolveBinary('ffprobe');

  if (!fs.existsSync(RAW_WAV)) {
    throw new Error(`Missing synthesized audio WAV at ${RAW_WAV}. Run scripts/generate-hype-audio.ts first.`);
  }

  console.log('========================================================================');
  console.log('GRIDIRON MOGUL — 30s HYPE TRAILER PIPELINE (16:9 + 9:16)');
  console.log('========================================================================');

  // 1. Master audio track (-14 LUFS broadcast loudness, 48kHz stereo AAC 256k)
  const masteredAudioPath = path.join(WORK_DIR, 'hype_audio_master.m4a');
  console.log('\n[1/5] Mastering multi-layer 30s audio mix (-14 LUFS, 48kHz stereo AAC)...');
  await runFfmpeg(
    ffmpegBin,
    [
      '-i',
      RAW_WAV,
      '-t',
      '30.000',
      '-af',
      'loudnorm=I=-14:TP=-1.5:LRA=9',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      masteredAudioPath,
    ],
    'master-audio'
  );

  // Paths for all clips
  const c16_shot1 = path.join(WORK_DIR, '16x9_shot1.mp4');
  const c16_shot3 = path.join(WORK_DIR, '16x9_shot3.mp4');
  const c16_shot4 = path.join(WORK_DIR, '16x9_shot4.mp4');
  const c16_shot5 = path.join(WORK_DIR, '16x9_shot5.mp4');
  const c9_shot1 = path.join(WORK_DIR, '9x16_shot1.mp4');
  const c9_shot3 = path.join(WORK_DIR, '9x16_shot3.mp4');
  const c9_shot4 = path.join(WORK_DIR, '9x16_shot4.mp4');
  const c9_shot5 = path.join(WORK_DIR, '9x16_shot5.mp4');
  const ov16_ownBuilding = path.join(WORK_DIR, 'overlay_16x9_own_building.png');
  const ov9_ownBuilding = path.join(WORK_DIR, 'overlay_9x16_own_building.png');

  const raw_cut2a = path.join(WORK_DIR, 'raw_cut2a_deed.mp4');
  const raw_cut2b = path.join(WORK_DIR, 'raw_cut2b_analytics_rpg.mp4');
  const raw_cut2c = path.join(WORK_DIR, 'raw_cut2c_broadcast_standings.mp4');
  const raw_cut2d = path.join(WORK_DIR, 'raw_cut2d_gamecast_chalkboard.mp4');

  const ASSEMBLE_ONLY = process.argv.includes('--assemble-only');
  if (!ASSEMBLE_ONLY) {
  // 2. Start local static server serving dist/, public/, and trailer-assets/
  const { server, baseUrl } = await startLocalAssetServer();
  console.log(`\n[2/5] Local Gridiron Mogul server live at ${baseUrl}`);

  // Write cinematic renderer HTML to trailer-assets/renderer.html
  const rendererHtmlPath = path.join(ASSETS_DIR, 'renderer.html');
  fs.writeFileSync(rendererHtmlPath, buildCinematicRendererHtml(baseUrl), 'utf8');

  const { cdp, cleanup } = await launchTrailerChrome();

  try {
    const POLISH_PASS = process.argv.includes('--polish-pass');
    // ------------------------------------------------------------------
    // 3. Render deterministic animated 16:9 & 9:16 cinematic clips + overlays
    // ------------------------------------------------------------------
    console.log('\n[3/5] Rendering animated cinematic clips (Shots 1, 3, 4, 5) in 16:9 and 9:16...');
    await cdp.send('Page.navigate', { url: `${baseUrl}/__trailer/renderer.html` });
    await sleep(600);
    await cdp.eval(`window.__loadAllAssets()`, true);

    if (!POLISH_PASS || !fs.existsSync(c16_shot1)) {
      await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot1', durationSec: 7.0, width: 1920, height: 1080, outPath: c16_shot1, label: 'Shot 1 (16:9 Luxury Box)' });
    }
    await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot3', durationSec: 4.0, width: 1920, height: 1080, outPath: c16_shot3, label: 'Shot 3 (16:9 Game-Winner)' });
    if (!POLISH_PASS || !fs.existsSync(c16_shot4)) {
      await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot4', durationSec: 3.0, width: 1920, height: 1080, outPath: c16_shot4, label: 'Shot 4 (16:9 Owner Nod & Clink)' });
    }
    await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot5', durationSec: 5.0, width: 1920, height: 1080, outPath: c16_shot5, label: 'Shot 5 (16:9 Terminal + End Card)' });

    if (!POLISH_PASS || !fs.existsSync(c9_shot1)) {
      await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot1', durationSec: 7.0, width: 1080, height: 1920, outPath: c9_shot1, label: 'Shot 1 (9:16 Luxury Box)' });
    }
    await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot3', durationSec: 4.0, width: 1080, height: 1920, outPath: c9_shot3, label: 'Shot 3 (9:16 Game-Winner)' });
    if (!POLISH_PASS || !fs.existsSync(c9_shot4)) {
      await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot4', durationSec: 3.0, width: 1080, height: 1920, outPath: c9_shot4, label: 'Shot 4 (9:16 Owner Nod & Clink)' });
    }
    await renderDeterministicCanvasClip({ cdp, ffmpegBin, shotId: 'shot5', durationSec: 5.0, width: 1080, height: 1920, outPath: c9_shot5, label: 'Shot 5 (9:16 Terminal + End Card)' });

    if (!POLISH_PASS || !fs.existsSync(ov16_ownBuilding)) {
      await renderTransparentOverlayPng({ cdp, width: 1920, height: 1080, outPath: ov16_ownBuilding });
      await renderTransparentOverlayPng({ cdp, width: 1080, height: 1920, outPath: ov9_ownBuilding });
    }

    // ------------------------------------------------------------------
    // 4. Capture 4 Live 1080p Real Gridiron Mogul Gameplay Cuts (Dark Mode)
    // ------------------------------------------------------------------
    console.log('\n[4/5] Capturing live 1080p Gridiron Mogul gameplay cuts (Dark Mode, zero debug bars)...');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // --- CUT 2A (2.50s): Office of the Mayor — Official Franchise Transfer -> Sign Franchise Deed ---
    const unsignedState = buildHypeGameplayState({ hasSignedFranchiseDeed: false });
    await seedStateAtUrl(cdp, baseUrl, unsignedState);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await installCursorHelper(cdp);
    await setCursorVisible(cdp, true);
    cursorPos = { x: 640, y: 420 };
    await glideMouseTo(cdp, 680, 460, 80);

    // Verify Mayor's Welcome Memorandum modal is visible
    const mayorVisible = await cdp.eval<boolean>(`Boolean(document.querySelector('[data-testid="mayors-welcome-memorandum-modal"]'))`, false);
    if (!mayorVisible) {
      throw new Error('MayorsWelcomeMemorandumModal did not open for Cut 2A!');
    }

    if (!POLISH_PASS || !fs.existsSync(raw_cut2a)) {
      await recordLiveGameplayCut({
        cdp,
        ffmpegBin,
        outPath: raw_cut2a,
        durationSec: 2.5,
        label: 'Cut 2A — Office of the Mayor Franchise Transfer',
        choreograph: async () => {
          await sleep(550);
          await glideAndClickSelector(cdp, '[data-testid="sign-franchise-deed-btn"]', 780);
          await sleep(950);
        },
      });
    } else {
      await cdp.eval(`document.querySelector('[data-testid="sign-franchise-deed-btn"]')?.click()`, false);
      await sleep(450);
    }

    // --- CUT 2B (3.00s): GM Analytics Upgrade Pitch RPG (EPA/DVOA + GVA) Stage 1 -> Stage 2 ---
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="inbox-row-trailer_gm_analytics_upgrade_pitch"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="inbox-meet-sender-btn"]')?.click()`, false);
    await sleep(550);

    const rpgStage1Ready = await cdp.eval<boolean>(`Boolean(document.querySelector('[data-testid="rpg-stage1-stance-btn"]'))`, false);
    if (!rpgStage1Ready) {
      throw new Error('GM Analytics Upgrade Pitch Stage 1 RPG modal did not open for Cut 2B!');
    }
    // Pre-scroll the RPG modal so the full Stage 1 Opening Statement (EPA/DVOA + GVA) & stance buttons are framed right from t=0!
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="rpg-stage1-stance-btn"]');
        if (btn) btn.scrollIntoView({ behavior: 'instant', block: 'center' });
      })()`,
      false
    );
    await sleep(220);
    await glideMouseTo(cdp, 960, 420, 80);

    await recordLiveGameplayCut({
      cdp,
      ffmpegBin,
      outPath: raw_cut2b,
      durationSec: 3.0,
      label: 'Cut 2B — GM Analytics Upgrade Pitch (Stage 1 -> Stage 2)',
      choreograph: async () => {
        await sleep(800);
        await glideAndClickSelector(cdp, '[data-testid="rpg-stage1-stance-btn"]', 550);
        await sleep(1400);
      },
    });

    // Close RPG modal cleanly
    await cdp.eval(
      `(() => {
        const closeBtn = Array.from(document.querySelectorAll('button')).find(b => /close|×|✕/i.test(b.textContent || '') && b.closest('[role="dialog"], .fixed'));
        if (closeBtn) closeBtn.click();
      })()`,
      false
    );
    await sleep(300);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
    await sleep(250);

    // --- CUT 2C (2.50s): Sunday Broadcast Desk (Live Ticker) & Standings/Schedule (Full-Bleed Visors) ---
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="sidebar-nav-news"], aside [data-sidebar-label*="News"]');
        if (btn) btn.click();
      })()`,
      false
    );
    // Let transient toast banners from Cut 2B clear completely so Cut 2C is 100% spotless!
    await sleep(4200);
    await waitForImages(cdp);
    await glideMouseTo(cdp, 960, 220, 80);

    await recordLiveGameplayCut({
      cdp,
      ffmpegBin,
      outPath: raw_cut2c,
      durationSec: 2.5,
      label: 'Cut 2C — Broadcast Desk Ticker & Standings/Schedule Visors',
      choreograph: async () => {
        // Hold 1.05s on Live League Wire broadcast ticker + News Broadcast Desk full-bleed visor
        await glideMouseTo(cdp, 1180, 165, 620);
        await sleep(350);
        // Crisply click Standings in sidebar so second half showcases full-bleed /banners/standings_hero.webp visor + 32-team matrix!
        const clicked = await glideAndClickSelector(cdp, '[data-testid="sidebar-nav-standings"]', 280);
        if (!clicked) {
          await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-standings"]')?.click()`, false);
        }
        await sleep(1100);
      },
    });

    // --- CUT 2D (3.00s): Gamecast 3.0 & X's and O's Chalkboard Film Room ---
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(420);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(520);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-coin-heads"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-toss-receive"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click()`, false);
    await sleep(220);
    // Move to Sidelines so live offensive play-calls are UNLOCKED & interactive!
    await cdp.eval(
      `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => /Move to Sidelines/i.test(b.textContent || ''));
        if (btn) btn.click();
      })()`,
      false
    );
    await sleep(280);
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="gamecast-toggle-drive-overlay-btn"]');
        if (btn && !document.querySelector('[data-testid="gamecast-drive-chart-overlay"]')) btn.click();
      })()`,
      false
    );
    // Clear any auto-delegated toast before recording Cut 2D!
    await sleep(4200);
    await glideMouseTo(cdp, 960, 520, 80);

    await recordLiveGameplayCut({
      cdp,
      ffmpegBin,
      outPath: raw_cut2d,
      durationSec: 3.0,
      label: "Cut 2D — Gamecast 3.0 & X's and O's Chalkboard Film Room",
      choreograph: async () => {
        // Trigger a live scrimmage play on Gamecast 3.0 (ball arcing & 22-dot field animating!)
        const called = await glideAndClickSelector(cdp, '[data-testid="gamecast-off-vertical_pa_deep_shot"]', 240);
        if (!called) {
          await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-snap-play"]')?.click()`, false);
        }
        await sleep(1050);
        // Open X's and O's Chalkboard Film Room & jump straight into live animated 2D Tactical Snap Replay!
        await cdp.eval(
          `(() => {
            const btn = document.querySelector('[data-testid="gamecast-open-film-btn"]') ||
              Array.from(document.querySelectorAll('button')).find(b => /X'?s & O'?s Film/i.test(b.textContent || ''));
            if (btn) btn.click();
          })()`,
          false
        );
        await sleep(320);
        await cdp.eval(`document.querySelector('[data-testid="chalkboard-tab-replay"]')?.click()`, false);
        await sleep(1300);
      },
    });
  } finally {
    cleanup();
    server.close();
  }
  } // end !ASSEMBLE_ONLY

  // ------------------------------------------------------------------
  // 5. Apply Subtle Slow Zoom-In, Vertical 9:16 Reframing, Text Overlays & Master Encode
  // ------------------------------------------------------------------
  console.log('\n[5/5] Compositing gameplay zoom-ins, text overlays, and mastering 16:9 + 9:16 deliverables...');

  const z16_2a = path.join(WORK_DIR, '16x9_cut2a.mp4');
  const z16_2b = path.join(WORK_DIR, '16x9_cut2b.mp4');
  const z16_2c = path.join(WORK_DIR, '16x9_cut2c.mp4');
  const z16_2d = path.join(WORK_DIR, '16x9_cut2d.mp4');

  const POLISH_PASS_5 = process.argv.includes('--polish-pass');
  if (!ASSEMBLE_ONLY || !fs.existsSync(z16_2d)) {
    if (!POLISH_PASS_5 || !fs.existsSync(z16_2a)) {
      await applySubtleZoom16x9(ffmpegBin, raw_cut2a, z16_2a, 2.5, 1.055);
    }
    await applySubtleZoom16x9(ffmpegBin, raw_cut2b, z16_2b, 3.0, 1.055);
    await applySubtleZoom16x9(ffmpegBin, raw_cut2c, z16_2c, 2.5, 1.05);
    await applySubtleZoom16x9(ffmpegBin, raw_cut2d, z16_2d, 3.0, 1.055);
  }

  const FINISH_9X16 = process.argv.includes('--finish-9x16');

  // Build 16:9 Final Master (exact 30.00s):
  // Shot 1 (7.0s) + Cut 2A (2.5s) + Cut 2B (3.0s) + Cut 2C (2.5s) + Cut 2D (3.0s) + Shot 3 (4.0s) + Shot 4 (3.0s) + Shot 5 (5.0s) = 30.00s
  // Overlay "...YOU OWN THE BUILDING." cleanly from 14.0s -> 17.5s with 0.35s fade-in and 0.35s fade-out!
  const norm16 = Array.from({ length: 8 }, (_, i) => `[${i}:v]setsar=1,fps=${FPS},format=yuv420p[s${i}]`).join(';');
  const filter16x9 = [
    norm16,
    `[s0][s1][s2][s3][s4][s5][s6][s7]concat=n=8:v=1:a=0,fps=${FPS},format=yuv420p[base]`,
    `[8:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st=3.15:d=0.35:alpha=1,setpts=PTS+14.0/TB[ov]`,
    `[base][ov]overlay=0:0:eof_action=pass:enable='between(t,14.0,17.5)',format=yuv420p[vout]`,
  ].join(';');

  if (!FINISH_9X16) {
    await runFfmpeg(
      ffmpegBin,
      [
        '-i', c16_shot1,
        '-i', z16_2a,
        '-i', z16_2b,
        '-i', z16_2c,
        '-i', z16_2d,
        '-i', c16_shot3,
        '-i', c16_shot4,
        '-i', c16_shot5,
        '-loop', '1', '-framerate', String(FPS), '-t', '3.5', '-i', ov16_ownBuilding,
        '-i', masteredAudioPath,
        '-filter_complex', filter16x9,
        '-map', '[vout]',
        '-map', '9:a',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level:v', '4.2',
        '-preset', 'medium',
        '-pix_fmt', 'yuv420p',
        '-r', String(FPS),
        '-b:v', '10000k',
        '-maxrate', '12000k',
        '-bufsize', '20000k',
        '-c:a', 'aac',
        '-b:a', '256k',
        '-ar', '48000',
        '-ac', '2',
        '-movflags', '+faststart',
        '-t', '30.000',
        OUT_16X9,
      ],
      'master-16x9'
    );
  }

  // Build 9:16 Vertical Reframe of Gameplay Cuts
  const v9_2a = path.join(WORK_DIR, '9x16_cut2a.mp4');
  const v9_2b = path.join(WORK_DIR, '9x16_cut2b.mp4');
  const v9_2c = path.join(WORK_DIR, '9x16_cut2c.mp4');
  const v9_2d = path.join(WORK_DIR, '9x16_cut2d.mp4');

  if (!FINISH_9X16 || !fs.existsSync(v9_2d)) {
    await reframeGameplayTo9x16(ffmpegBin, z16_2a, v9_2a, 2.5, 'center_modal');
    await reframeGameplayTo9x16(ffmpegBin, z16_2b, v9_2b, 3.0, 'center_modal');
    await reframeGameplayTo9x16(ffmpegBin, z16_2c, v9_2c, 2.5, 'full_wide');
    await reframeGameplayTo9x16(ffmpegBin, z16_2d, v9_2d, 3.0, 'center_field');
  }

  const norm9 = Array.from({ length: 8 }, (_, i) => `[${i}:v]setsar=1,fps=${FPS},format=yuv420p[s${i}]`).join(';');
  const filter9x16 = [
    norm9,
    `[s0][s1][s2][s3][s4][s5][s6][s7]concat=n=8:v=1:a=0,fps=${FPS},format=yuv420p[base]`,
    `[8:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st=3.15:d=0.35:alpha=1,setpts=PTS+14.0/TB[ov]`,
    `[base][ov]overlay=0:0:eof_action=pass:enable='between(t,14.0,17.5)',format=yuv420p[vout]`,
  ].join(';');

  await runFfmpeg(
    ffmpegBin,
    [
      '-i', c9_shot1,
      '-i', v9_2a,
      '-i', v9_2b,
      '-i', v9_2c,
      '-i', v9_2d,
      '-i', c9_shot3,
      '-i', c9_shot4,
      '-i', c9_shot5,
      '-loop', '1', '-framerate', String(FPS), '-t', '3.5', '-i', ov9_ownBuilding,
      '-i', masteredAudioPath,
      '-filter_complex', filter9x16,
      '-map', '[vout]',
      '-map', '9:a',
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level:v', '4.2',
      '-preset', 'medium',
      '-pix_fmt', 'yuv420p',
      '-r', String(FPS),
      '-b:v', '10000k',
      '-maxrate', '12000k',
      '-bufsize', '20000k',
      '-c:a', 'aac',
      '-b:a', '256k',
      '-ar', '48000',
      '-ac', '2',
      '-movflags', '+faststart',
      '-t', '30.000',
      OUT_9X16,
    ],
    'master-9x16'
  );

  // Extract visual QC contact sheet frames from both final videos so we can inspect EVERY single shot!
  const qcDir = path.join(WORK_DIR, 'qc');
  fs.mkdirSync(qcDir, { recursive: true });
  const qcTimes = [
    { name: '01_shot1_luxury_text', sec: '4.5' },
    { name: '02_cut2a_mayor_deed', sec: '7.8' },
    { name: '03_cut2b_analytics_rpg', sec: '10.4' },
    { name: '04_cut2b_stage2', sec: '11.9' },
    { name: '05_cut2c_broadcast_ticker', sec: '13.1' },
    { name: '06_cut2c_standings_visor', sec: '14.4' },
    { name: '07_cut2d_gamecast_live', sec: '15.8' },
    { name: '08_cut2d_chalkboard_film', sec: '17.0' },
    { name: '09_shot3_climax_catch', sec: '20.2' },
    { name: '10_shot4_owner_clink', sec: '23.8' },
    { name: '11_shot5_terminal_flash', sec: '25.6' },
    { name: '12_shot5_endcard_lockup', sec: '28.2' },
  ];
  for (const q of qcTimes) {
    await runFfmpeg(ffmpegBin, ['-ss', q.sec, '-i', OUT_16X9, '-frames:v', '1', '-q:v', '3', path.join(qcDir, `16x9_${q.name}.jpg`)], `qc16-${q.name}`);
    await runFfmpeg(ffmpegBin, ['-ss', q.sec, '-i', OUT_9X16, '-frames:v', '1', '-q:v', '3', path.join(qcDir, `9x16_${q.name}.jpg`)], `qc9-${q.name}`);
  }

  console.log('\n========================================================================');
  console.log('FINAL DELIVERABLE VERIFICATION');
  console.log('========================================================================');
  probeVideo(ffprobeBin, OUT_16X9, 1920, 1080);
  probeVideo(ffprobeBin, OUT_9X16, 1080, 1920);
  console.log(`\nPipeline completed in ${((Date.now() - t0) / 1000).toFixed(1)}s!`);
}

main().catch((err) => {
  console.error('\nHYPE TRAILER PIPELINE FAILED:', err);
  process.exit(1);
});
