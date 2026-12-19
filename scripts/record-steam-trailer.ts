/**
 * Gridiron Mogul v7.4.1 — Automated Steam Storefront 1920x1080 Gameplay Trailer Generator
 * (`npx tsx scripts/record-steam-trailer.ts`)
 *
 * Produces a Steamworks-compliant 48–50s 1920x1080 @ 30fps H.264 / AAC trailer saved to:
 *   steam-trailer/gridiron-mogul-gameplay-trailer.mp4
 *
 * 6-Scene Shot List (0.35s crossfades + dark-noir/gold lower-thirds):
 *   Scene 1 (0:00-0:10): Live Gamecast 3.0 (ball arcing on 22-dot field, Booth, pulsing VIP Suite)
 *   Scene 2 (0:10-0:18): Broadcast Film Room (X's & O's chalkboards + 2D Tactical Snap Replay)
 *   Scene 3 (0:18-0:26): Owner RPG VIP Suite decision + instant Book VII Delta Receipt + Dashboard meters
 *   Scene 4 (0:26-0:34): Roster -> Formation Board (comic-noir portraits, formation cards, 3-col command)
 *   Scene 5 (0:34-0:42): Trades & Waivers (live AI GM + Owner Dual Evaluation Meter) + Stadium Venue aerial shot
 *   Scene 6 (0:42-0:48): Dark-noir End Card (official Gridiron Mogul wordmark + shield + WISHLIST NOW ON STEAM)
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  createNewLeagueState,
  reconcileMasterFranchiseLedger,
  sanitizeAndSelfHealLeagueState,
  simulateGameMatchup,
} from '../src/engine';
import { evaluateAndDispatchPostGameRipples } from '../src/worldRippleEngine';
import {
  CDPClient,
  launchHeadlessChrome,
  seedStateIntoBrowserIdb,
  sleep,
} from './qa-sweeper';
import type { LeagueState, ScheduledGame } from '../src/types';

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const XFADE_SEC = 0.35;

const IS_MULTIPLATFORM = process.argv.includes('--multiplatform');
const OUT_DIR = path.resolve(process.cwd(), 'steam-trailer');
const TMP_DIR = path.join(OUT_DIR, '.tmp');
const FINAL_MP4 = path.join(
  OUT_DIR,
  IS_MULTIPLATFORM ? 'gridiron-mogul-multiplatform-trailer.mp4' : 'gridiron-mogul-gameplay-trailer.mp4'
);
const CUSTOM_MUSIC_MP3 = path.join(OUT_DIR, 'music.mp3');

function resolveBinary(name: 'ffmpeg' | 'ffprobe'): string {
  // 1. Prefer system binary on PATH if available
  const probe = spawnSync(name, ['-version'], { stdio: 'ignore' });
  if (probe.status === 0) return name;

  // 2. Fallback to bundled node_modules static binaries (supports win32 x64 & arm64 Prism)
  if (name === 'ffmpeg') {
    const candidates = [
      path.resolve(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg.exe'),
      path.resolve(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  } else {
    const candidates = [
      path.resolve(process.cwd(), 'node_modules', 'ffprobe-static', 'bin', 'win32', 'x64', 'ffprobe.exe'),
      path.resolve(process.cwd(), 'node_modules', 'ffprobe-static', 'bin', 'win32', 'ia32', 'ffprobe.exe'),
      path.resolve(process.cwd(), 'node_modules', 'ffprobe-static', 'bin', 'darwin', 'arm64', 'ffprobe'),
      path.resolve(process.cwd(), 'node_modules', 'ffprobe-static', 'bin', 'darwin', 'x64', 'ffprobe'),
      path.resolve(process.cwd(), 'node_modules', 'ffprobe-static', 'bin', 'linux', 'x64', 'ffprobe'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  throw new Error(`Could not locate ${name} binary on PATH or in node_modules.`);
}

function runFfmpeg(ffmpegBin: string, args: string[], label: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegBin, ['-y', '-hide_banner', '-loglevel', 'warning', ...args], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    proc.stderr?.on('data', (d) => {
      stderr += String(d);
    });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg (${label}) failed with code ${code}:\n${stderr}`));
    });
    proc.on('error', reject);
  });
}

function buildTrailerShowcaseState(): LeagueState {
  let state = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const userId = state.userTeamId;

  // Sim Weeks 1-2 with strong user performance so Standings, Book VII meters, and headlines pop
  for (let wk = 1; wk <= 2; wk++) {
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

  return reconcileMasterFranchiseLedger(sanitizeAndSelfHealLeagueState(state).healedState);
}

/**
 * Installs sleek dark-noir/gold trailer overlays (lower-third callout banner + smooth visual cursor)
 * directly in the page DOM so every rendered frame has studio typography & clean anti-aliasing.
 */
async function installTrailerOverlayHelpers(cdp: CDPClient): Promise<void> {
  await cdp.eval(
    `(() => {
      if (document.getElementById('gm-trailer-overlay-style')) return;
      const style = document.createElement('style');
      style.id = 'gm-trailer-overlay-style';
      style.textContent = \`
        @keyframes gmKenBurns {
          0% { transform: scale(1.02); }
          100% { transform: scale(1.10); }
        }
        @keyframes gmSteamPulse {
          0%, 100% { box-shadow: 0 0 28px rgba(245, 158, 11, 0.45), inset 0 1px 0 rgba(255,255,255,0.35); }
          50% { box-shadow: 0 0 44px rgba(245, 158, 11, 0.8), inset 0 1px 0 rgba(255,255,255,0.5); }
        }
        #gm-trailer-lower-third {
          position: fixed;
          left: 44px;
          bottom: 34px;
          z-index: 99998;
          pointer-events: none;
          display: flex;
          align-items: stretch;
          background: linear-gradient(95deg, rgba(6, 9, 17, 0.94) 0%, rgba(15, 23, 42, 0.90) 78%, rgba(15, 23, 42, 0.72) 100%);
          border: 1px solid rgba(251, 191, 36, 0.55);
          border-left: 5px solid #f59e0b;
          border-radius: 10px;
          padding: 12px 24px 12px 18px;
          box-shadow: 0 14px 40px rgba(0, 0, 0, 0.72), 0 0 24px rgba(245, 158, 11, 0.16);
          backdrop-filter: blur(10px);
          opacity: 0;
          transform: translateY(14px);
          transition: opacity 0.32s ease, transform 0.32s ease;
          font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        }
        #gm-trailer-lower-third.visible {
          opacity: 1;
          transform: translateY(0);
        }
        #gm-trailer-cursor {
          position: fixed;
          left: 960px;
          top: 540px;
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          border: 2px solid rgba(251, 191, 36, 0.95);
          background: radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(251,191,36,0.06) 70%);
          box-shadow: 0 0 14px rgba(251, 191, 36, 0.7);
          transform: translate(-50%, -50%);
          z-index: 99999;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.2s ease, transform 0.12s ease;
        }
        #gm-trailer-cursor.visible { opacity: 1; }
        #gm-trailer-cursor.clicking { transform: translate(-50%, -50%) scale(0.74); background: rgba(251,191,36,0.75); }
      \`;
      document.head.appendChild(style);

      const lt = document.createElement('div');
      lt.id = 'gm-trailer-lower-third';
      lt.innerHTML = \`
        <div>
          <div id="gm-lt-kicker" style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 800; letter-spacing: 0.2em; color: #fbbf24; text-transform: uppercase; margin-bottom: 3px;">GRIDIRON MOGUL</div>
          <div id="gm-lt-title" style="font-size: 20px; font-weight: 900; letter-spacing: 0.04em; color: #ffffff; text-transform: uppercase; line-height: 1.15;"></div>
        </div>
      \`;
      document.body.appendChild(lt);

      const cur = document.createElement('div');
      cur.id = 'gm-trailer-cursor';
      document.body.appendChild(cur);
    })()`,
    false
  );
}

async function setLowerThird(cdp: CDPClient, title: string | null, kicker = 'GRIDIRON MOGUL'): Promise<void> {
  await cdp.eval(
    `(() => {
      const lt = document.getElementById('gm-trailer-lower-third');
      const k = document.getElementById('gm-lt-kicker');
      const t = document.getElementById('gm-lt-title');
      if (!lt || !k || !t) return;
      if (!${JSON.stringify(title)}) {
        lt.classList.remove('visible');
        return;
      }
      k.textContent = ${JSON.stringify(kicker)};
      t.textContent = ${JSON.stringify(title)};
      lt.classList.add('visible');
    })()`,
    false
  );
}

async function setCursorVisible(cdp: CDPClient, visible: boolean): Promise<void> {
  await cdp.eval(
    `(() => {
      const c = document.getElementById('gm-trailer-cursor');
      if (c) c.classList.toggle('visible', ${visible ? 'true' : 'false'});
    })()`,
    false
  );
}

let cursorPos = { x: 960, y: 540 };

async function glideMouseTo(cdp: CDPClient, targetX: number, targetY: number, durationMs = 450): Promise<void> {
  const sx = cursorPos.x;
  const sy = cursorPos.y;
  const start = Date.now();
  const maxSteps = Math.max(6, Math.min(12, Math.round(durationMs / 45)));
  for (let i = 1; i <= maxSteps; i++) {
    const elapsed = Date.now() - start;
    const t = i === maxSteps ? 1 : Math.min(1, Math.max(i / maxSteps, elapsed / Math.max(1, durationMs)));
    // Ease-in-out cubic
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const x = Math.round(sx + (targetX - sx) * ease);
    const y = Math.round(sy + (targetY - sy) * ease);
    cursorPos = { x, y };
    await Promise.all([
      cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }),
      cdp.eval(
        `(() => {
          const c = document.getElementById('gm-trailer-cursor');
          if (c) { c.style.left = '${x}px'; c.style.top = '${y}px'; }
        })()`,
        false
      ),
    ]);
    if (t >= 1) break;
    const targetElapsed = (durationMs * i) / maxSteps;
    const remain = Math.round(targetElapsed - (Date.now() - start));
    if (remain > 8) await sleep(remain);
  }
}

async function glideAndClickSelector(
  cdp: CDPClient,
  selector: string,
  glideMs = 360,
  ensureDomClick = false
): Promise<boolean> {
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
  await cdp.eval(
    `(() => {
      const c = document.getElementById('gm-trailer-cursor');
      if (c) c.classList.add('clicking');
    })()`,
    false
  );
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  });
  await sleep(45);
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: rect.x,
    y: rect.y,
    button: 'left',
    clickCount: 1,
  });
  if (ensureDomClick) {
    await cdp.eval(
      `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (el) el.click();
      })()`,
      false
    );
  }
  await cdp.eval(
    `(() => {
      const c = document.getElementById('gm-trailer-cursor');
      if (c) c.classList.remove('clicking');
    })()`,
    false
  );
  return true;
}

async function waitForVisibleImages(cdp: CDPClient): Promise<void> {
  await cdp.eval(
    `(() => {
      for (const img of Array.from(document.querySelectorAll('img'))) {
        if (img.loading === 'lazy') img.loading = 'eager';
      }
    })()`,
    false
  );
  for (let i = 0; i < 20; i++) {
    const pending = await cdp.eval<number>(
      `(() => {
        let p = 0;
        for (const img of Array.from(document.querySelectorAll('img'))) {
          const st = window.getComputedStyle(img);
          if (st.display === 'none' || st.visibility === 'hidden') continue;
          const r = img.getBoundingClientRect();
          if (r.width <= 2 || r.height <= 2) continue;
          if (!img.complete) p++;
        }
        return p;
      })()`,
      false
    );
    if (pending === 0) break;
    await sleep(150);
  }
  await sleep(220);
}

/**
 * Records a single constant-30fps 1920x1080 scene clip via CDP Screencast -> FFmpeg image2pipe.
 * Writes exact `Math.round(durationSec * FPS)` frames so scene durations & xfade offsets are exact.
 */
async function recordSceneClip(params: {
  cdp: CDPClient;
  ffmpegBin: string;
  outPath: string;
  durationSec: number;
  label: string;
  lowerThird: string | null;
  lowerThirdKicker?: string;
  choreograph: () => Promise<void>;
}): Promise<void> {
  const { cdp, ffmpegBin, outPath, durationSec, label, lowerThird, lowerThirdKicker, choreograph } = params;
  const totalFrames = Math.round(durationSec * FPS);

  // Confirm QA diagnostic bar is hidden
  const qaVisible = await cdp.eval<boolean>(
    `Boolean(document.querySelector('[data-testid="qa-diagnostic-bar"]'))`,
    false
  );
  if (qaVisible) {
    throw new Error(`QA diagnostic bar was visible in ${label}!`);
  }

  await waitForVisibleImages(cdp);

  // Grab an immediate crisp initial frame so the pipe is primed at t=0
  const initShot = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 94,
    fromSurface: true,
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
  });
  let latestFrame: Buffer = Buffer.from(initShot.data, 'base64');

  // Register screencast frame handler
  let active = true;
  let screencastFramesReceived = 0;
  const onFrame = (evt: any) => {
    if (!active) return;
    if (evt?.data) {
      latestFrame = Buffer.from(evt.data, 'base64');
      screencastFramesReceived++;
    }
    if (evt?.sessionId !== undefined) {
      cdp.send('Page.screencastFrameAck', { sessionId: evt.sessionId }).catch(() => undefined);
    }
  };
  cdp.on('Page.screencastFrame', onFrame);

  // Spawn per-scene FFmpeg encoder reading JPEG frames at constant 30 fps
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
      `scale=${WIDTH}:${HEIGHT}:flags=lanczos`,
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
  enc.stderr?.on('data', (d) => {
    encErr += String(d);
  });

  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 94,
    maxWidth: WIDTH,
    maxHeight: HEIGHT,
    everyNthFrame: 1,
  });

  // Show lower-third smoothly after 0.35s and hide 0.4s before end of clip
  const ltPromise = (async () => {
    if (lowerThird) {
      await sleep(320);
      await setLowerThird(cdp, lowerThird, lowerThirdKicker || 'GRIDIRON MOGUL');
      const holdMs = Math.max(800, Math.round((durationSec - 1.1) * 1000));
      await sleep(holdMs);
      await setLowerThird(cdp, null);
    } else {
      await setLowerThird(cdp, null);
    }
  })();

  // Run scene choreography concurrently with constant-rate 30fps frame feeder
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
  await Promise.allSettled([ltPromise, choreoPromise]);
  await setLowerThird(cdp, null);

  await new Promise<void>((resolve, reject) => {
    enc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Scene encoder (${label}) failed (${code}): ${encErr}`));
    });
    enc.stdin?.end();
  });

  console.log(
    `  [RECORDED] ${label} -> ${durationSec.toFixed(2)}s (${totalFrames} frames @ ${FPS}fps · ${screencastFramesReceived} live Chrome repaints)`
  );
}

async function generateBroadcastNoirAudio(
  ffmpegBin: string,
  totalDurationSec: number,
  outAudioPath: string
): Promise<void> {
  const fadeOutStart = Math.max(1, totalDurationSec - 2.6);

  if (fs.existsSync(CUSTOM_MUSIC_MP3)) {
    console.log(`  [AUDIO] Mixing custom music track: ${CUSTOM_MUSIC_MP3}`);
    await runFfmpeg(
      ffmpegBin,
      [
        '-stream_loop',
        '-1',
        '-i',
        CUSTOM_MUSIC_MP3,
        '-t',
        totalDurationSec.toFixed(3),
        '-af',
        `afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=2.6,loudnorm=I=-14:TP=-1.5:LRA=11`,
        '-ar',
        '48000',
        '-ac',
        '2',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        outAudioPath,
      ],
      'custom-music-mix'
    );
    return;
  }

  console.log('  [AUDIO] Synthesizing atmospheric dark-noir broadcast pulse bed (-14 LUFS, 48kHz AAC)...');
  // Rich stereo dark-noir broadcast synth pad + subtle 112 BPM low-end percussive pulse
  // Left & Right slightly detuned for natural stereo width; builds gently into the End Card
  const bpmHz = 112 / 60; // ~1.867 Hz quarter-note pulse
  const leftExpr =
    `0.28*sin(2*PI*55*t)*(0.75+0.25*sin(2*PI*0.18*t))` +
    `+0.18*sin(2*PI*82.41*t)*(0.65+0.35*sin(2*PI*0.11*t+0.7))` +
    `+0.12*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.23*t+1.4))` +
    `+0.08*sin(2*PI*164.81*t)*pow(0.5+0.5*sin(2*PI*0.09*t),2)` +
    `+0.24*sin(2*PI*(62-22*mod(t*${bpmHz.toFixed(4)},1))*t)*exp(-9.5*mod(t*${bpmHz.toFixed(4)},1))` +
    `+0.09*sin(2*PI*220*t)*exp(-14*mod(t*${(bpmHz * 2).toFixed(4)},1))`;
  const rightExpr =
    `0.28*sin(2*PI*55.18*t)*(0.75+0.25*sin(2*PI*0.18*t+0.4))` +
    `+0.18*sin(2*PI*82.65*t)*(0.65+0.35*sin(2*PI*0.13*t+1.2))` +
    `+0.12*sin(2*PI*109.7*t)*(0.6+0.4*sin(2*PI*0.21*t+2.1))` +
    `+0.08*sin(2*PI*165.1*t)*pow(0.5+0.5*sin(2*PI*0.10*t+0.8),2)` +
    `+0.24*sin(2*PI*(62-22*mod(t*${bpmHz.toFixed(4)},1))*t)*exp(-9.5*mod(t*${bpmHz.toFixed(4)},1))` +
    `+0.09*sin(2*PI*219.4*t)*exp(-14*mod(t*${(bpmHz * 2).toFixed(4)},1)+0.15)`;

  await runFfmpeg(
    ffmpegBin,
    [
      '-f',
      'lavfi',
      '-i',
      `aevalsrc='${leftExpr}|${rightExpr}':s=48000:d=${totalDurationSec.toFixed(3)}`,
      '-af',
      `lowpass=f=1350,highpass=f=32,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=2.6,loudnorm=I=-14:TP=-1.5:LRA=11`,
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      outAudioPath,
    ],
    'synth-noir-audio'
  );
}

async function stitchScenesAndMaster(
  ffmpegBin: string,
  clips: Array<{ path: string; durationSec: number }>,
  audioPath: string,
  outputPath: string
): Promise<void> {
  const inputs: string[] = [];
  for (const c of clips) {
    inputs.push('-i', c.path);
  }
  inputs.push('-i', audioPath);

  // Build chained xfade filtergraph with crisp 0.35s crossfades
  const filterParts: string[] = [];
  for (let i = 0; i < clips.length; i++) {
    filterParts.push(`[${i}:v]setpts=PTS-STARTPTS,fps=${FPS},format=yuv420p[v${i}]`);
  }

  let runningDur = clips[0].durationSec;
  let prevLabel = 'v0';
  for (let i = 1; i < clips.length; i++) {
    const offset = Number((runningDur - XFADE_SEC).toFixed(3));
    const nextLabel = i === clips.length - 1 ? 'vout' : `xf${i}`;
    filterParts.push(
      `[${prevLabel}][v${i}]xfade=transition=fade:duration=${XFADE_SEC}:offset=${offset}[${nextLabel}]`
    );
    prevLabel = nextLabel;
    runningDur = runningDur + clips[i].durationSec - XFADE_SEC;
  }

  const audioIdx = clips.length;
  const filterComplex = filterParts.join(';');

  console.log(
    `  [RENDER] Stitching ${clips.length} scenes (${runningDur.toFixed(2)}s final) -> H.264 High @ 30fps, 10 Mbps target, AAC 192k 48kHz...`
  );

  await runFfmpeg(
    ffmpegBin,
    [
      ...inputs,
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-map',
      `${audioIdx}:a`,
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-level:v',
      '4.2',
      '-preset',
      'medium',
      '-pix_fmt',
      'yuv420p',
      '-r',
      String(FPS),
      '-b:v',
      '9600k',
      '-minrate',
      '9600k',
      '-maxrate',
      '9600k',
      '-bufsize',
      '9600k',
      '-x264-params',
      'nal-hrd=cbr:force-cfr=1',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      outputPath,
    ],
    'final-master-encode'
  );
}

function probeFinalVideo(ffprobeBin: string, filePath: string): void {
  const res = spawnSync(
    ffprobeBin,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed: ${res.stderr}`);
  }
  const info = JSON.parse(res.stdout);
  const vStream = (info.streams || []).find((s: any) => s.codec_type === 'video');
  const aStream = (info.streams || []).find((s: any) => s.codec_type === 'audio');
  const fmt = info.format || {};

  const width = Number(vStream?.width || 0);
  const height = Number(vStream?.height || 0);
  const fpsStr = String(vStream?.r_frame_rate || '0/1');
  const [fNum, fDen] = fpsStr.split('/').map(Number);
  const fps = fDen ? Number((fNum / fDen).toFixed(2)) : 0;
  const durationSec = Number(parseFloat(fmt.duration || '0').toFixed(2));
  const totalBitrateKbps = Math.round(Number(fmt.bit_rate || 0) / 1000);
  const videoBitrateKbps = Math.round(Number(vStream?.bit_rate || 0) / 1000);
  const audioBitrateKbps = Math.round(Number(aStream?.bit_rate || 0) / 1000);
  const sizeMb = Number((Number(fmt.size || 0) / (1024 * 1024)).toFixed(2));

  console.log('\n========================================================================');
  console.log('FFPROBE STEAMWORKS COMPLIANCE REPORT');
  console.log('========================================================================');
  console.log(`  File Path:     ${filePath}`);
  console.log(`  Container:     ${fmt.format_name} (${sizeMb} MB)`);
  console.log(`  Duration:      ${durationSec}s`);
  console.log(`  Resolution:    ${width}x${height} (16:9)`);
  console.log(`  Video Codec:   ${vStream?.codec_name} (profile: ${vStream?.profile}, pix_fmt: ${vStream?.pix_fmt})`);
  console.log(`  Frame Rate:    ${fps} fps (${fpsStr})`);
  console.log(`  Video Bitrate: ${videoBitrateKbps} kbps (Total: ${totalBitrateKbps} kbps)`);
  console.log(
    `  Audio Codec:   ${aStream?.codec_name} (${aStream?.channels}ch ${aStream?.channel_layout}, ${aStream?.sample_rate} Hz, ${audioBitrateKbps} kbps)`
  );
  console.log('========================================================================');

  // Strict Steamworks compliance assertions
  const errs: string[] = [];
  if (width !== 1920 || height !== 1080) errs.push(`Resolution ${width}x${height} !== 1920x1080`);
  if (vStream?.codec_name !== 'h264') errs.push(`Video codec ${vStream?.codec_name} !== h264`);
  if (vStream?.pix_fmt !== 'yuv420p') errs.push(`pix_fmt ${vStream?.pix_fmt} !== yuv420p`);
  if (Math.abs(fps - 30) > 0.2) errs.push(`FPS ${fps} !== 30`);
  if (videoBitrateKbps < 8000) errs.push(`Video bitrate ${videoBitrateKbps} kbps < 8000 kbps`);
  if (aStream?.codec_name !== 'aac') errs.push(`Audio codec ${aStream?.codec_name} !== aac`);
  if (Number(aStream?.sample_rate) !== 48000) errs.push(`Sample rate ${aStream?.sample_rate} !== 48000`);
  if (Number(aStream?.channels) !== 2) errs.push(`Audio channels ${aStream?.channels} !== 2`);
  if (durationSec < 45 || durationSec > 55) errs.push(`Duration ${durationSec}s outside 45-55s target`);

  if (errs.length > 0) {
    throw new Error(`Steamworks compliance failed:\n  - ${errs.join('\n  - ')}`);
  }
  console.log('100% STEAMWORKS COMPATIBLE!');
}

async function main(): Promise<void> {
  const t0 = Date.now();
  fs.mkdirSync(TMP_DIR, { recursive: true });

  const ffmpegBin = resolveBinary('ffmpeg');
  const ffprobeBin = resolveBinary('ffprobe');
  console.log('========================================================================');
  console.log(
    `GRIDIRON MOGUL — ${IS_MULTIPLATFORM ? 'MULTI-PLATFORM' : 'STEAM'} 1920x1080 GAMEPLAY TRAILER GENERATOR`
  );
  console.log(`  output:  ${FINAL_MP4}`);
  console.log(`  ffmpeg:  ${ffmpegBin}`);
  console.log(`  ffprobe: ${ffprobeBin}`);
  console.log('========================================================================\n');

  const { cdp, cleanup } = await launchHeadlessChrome('gm-trailer-');
  const sceneClips: Array<{ path: string; durationSec: number }> = [];

  try {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const showcaseState = buildTrailerShowcaseState();
    await seedStateIntoBrowserIdb(cdp, showcaseState);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await installTrailerOverlayHelpers(cdp);
    await setCursorVisible(cdp, true);

    // Pre-stage Gamecast 3.0 cleanly (past Pre-Kickoff, Coin Toss & Kickoff, Play-Caller ON, Drive Overlay ON)
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(420);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(550);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-coin-heads"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-toss-receive"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
    await sleep(320);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click()`, false);
    await sleep(220);
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="gamecast-toggle-drive-overlay-btn"]');
        if (btn && !document.querySelector('[data-testid="gamecast-drive-chart-overlay"]')) btn.click();
      })()`,
      false
    );
    await sleep(250);

    // ------------------------------------------------------------------------
    // SCENE 1 (10.35s): Live Matchday Action (Gamecast 3.0)
    // ------------------------------------------------------------------------
    const s1Path = path.join(TMP_DIR, 'scene_01_gamecast.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s1Path,
      durationSec: 10.35,
      label: 'Scene 1 — Live Gamecast 3.0',
      lowerThird: 'LIVE GAMECAST 3.0 · REAL-TIME MATCHDAY COMMAND',
      lowerThirdKicker: 'SUNDAY MATCHDAY ENGINE',
      choreograph: async () => {
        await sleep(300);
        await glideAndClickSelector(cdp, '[data-testid="gamecast-off-west-coast"]', 520);
        await sleep(1650);
        await glideAndClickSelector(cdp, '[data-testid="gamecast-off-vertical_pa_deep_shot"]', 540);
        await sleep(1700);
        await glideAndClickSelector(cdp, '[data-testid="gamecast-def-two-high"]', 520);
        await sleep(1600);
        await glideAndClickSelector(cdp, '[data-testid="gamecast-btn-snap-play"]', 480);
        await sleep(1200);
        // Glide smoothly over the gold-pulsing VIP Suite alert pill
        const vipRect = await cdp.eval<{ x: number; y: number } | null>(
          `(() => {
            const el = document.querySelector('[data-testid="subtab-matchday-luxury_box"]');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
          })()`,
          false
        );
        if (vipRect) await glideMouseTo(cdp, vipRect.x, vipRect.y, 650);
      },
    });
    sceneClips.push({ path: s1Path, durationSec: 10.35 });

    // ------------------------------------------------------------------------
    // SCENE 2 (8.35s): Tactical Film Room (X's & O's + 2D Tactical Snap Replay)
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="gamecast-open-film-btn"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="chalkboard-tab-diagram"]')?.click()`, false);
    await sleep(250);

    const s2Path = path.join(TMP_DIR, 'scene_02_film_room.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s2Path,
      durationSec: 8.35,
      label: 'Scene 2 — Broadcast Film Room',
      lowerThird: "BROADCAST FILM ROOM · X'S & O'S BREAKDOWNS",
      lowerThirdKicker: 'ALL-22 CHALKBOARD & REPLAY',
      choreograph: async () => {
        // Hold on X's & O's offensive/defensive diagrams + Key Matchups portraits
        await glideMouseTo(cdp, 820, 560, 700);
        await sleep(950);
        await glideMouseTo(cdp, 1240, 560, 750);
        await sleep(750);
        // Click Replay tab to trigger the live 2D Tactical Snap Replay!
        await glideAndClickSelector(cdp, '[data-testid="chalkboard-tab-replay"]', 520);
        await sleep(3600);
      },
    });
    sceneClips.push({ path: s2Path, durationSec: 8.35 });

    // Close Film Room back into Gamecast 3.0 (where Q1 VIP Suite pill is still pulsing gold!)
    await cdp.eval(`document.querySelector('[data-testid="chalkboard-close-btn"]')?.click()`, false);
    await sleep(300);

    // ------------------------------------------------------------------------
    // SCENE 3 (9.35s): Owner RPG VIP Suite + Book VII Delta Receipt + Dashboard Meters
    // ------------------------------------------------------------------------
    const s3Path = path.join(TMP_DIR, 'scene_03_owner_rpg_ripples.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s3Path,
      durationSec: 9.35,
      label: 'Scene 3 — Owner RPG & Book VII World Ripples',
      lowerThird: 'EVERY DECISION RIPPLES THROUGH THE BUILDING',
      lowerThirdKicker: 'OWNER RPG · BOOK VII CONSEQUENCE ENGINE',
      choreograph: async () => {
        await sleep(150);
        // Click glowing VIP Suite pill -> open Owner RPG modal
        await glideAndClickSelector(cdp, '[data-testid="subtab-matchday-luxury_box"]', 300);
        await sleep(1500);
        // Pick Choice 1 (Red-Carpet Suite Hospitality) -> triggers live Book VII Delta Receipt!
        await glideAndClickSelector(cdp, '[data-testid="vip-rpg-choice-0"]', 360);
        await sleep(2000);
        // Return to Front Office Dashboard & glide over the 4 live Book VII momentum gauges
        await glideAndClickSelector(cdp, '[data-testid="matchday-return-btn"]', 320, true);
        await sleep(500);
        await glideMouseTo(cdp, 920, 225, 550);
        await sleep(950);
        await glideMouseTo(cdp, 1240, 270, 550);
        await sleep(1200);
      },
    });
    sceneClips.push({ path: s3Path, durationSec: 9.35 });

    // ------------------------------------------------------------------------
    // SCENE 4 (8.35s): Roster -> Formation Board
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-roster"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(
      `(() => {
        const dismissBtn = Array.from(document.querySelectorAll('main button')).find((b) => /Dismiss/i.test(b.textContent || ''));
        if (dismissBtn) dismissBtn.click();
      })()`,
      false
    );
    await cdp.eval(`document.querySelector('[data-testid="depth-toggle-formation-board-btn"]')?.click()`, false);
    // Let dismissal toast clear completely so Scene 4 is spotless
    await sleep(4500);

    const s4Path = path.join(TMP_DIR, 'scene_04_roster_formation.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s4Path,
      durationSec: 8.35,
      label: 'Scene 4 — Roster & Formation Board',
      lowerThird: 'BUILD A 53-MAN DYNASTY · 20+ SEASONS DEEP',
      lowerThirdKicker: 'DEPTH CHART & COMIC-NOIR ROSTERS',
      choreograph: async () => {
        await glideMouseTo(cdp, 620, 620, 650);
        await sleep(950);
        await glideMouseTo(cdp, 1180, 620, 750);
        await sleep(750);
        // Smooth pan down to showcase the Formation Board + 3-column tactical command center below
        await cdp.eval(
          `(async () => {
            const scroller = document.querySelector('main') || document.documentElement;
            for (let i = 0; i < 42; i++) {
              scroller.scrollTop += 14;
              await new Promise((r) => setTimeout(r, 45));
            }
          })()`,
          true
        );
        await sleep(1200);
        await glideMouseTo(cdp, 980, 720, 700);
        await sleep(1000);
      },
    });
    sceneClips.push({ path: s4Path, durationSec: 8.35 });

    // ------------------------------------------------------------------------
    // SCENE 5 (9.00s): High-Stakes Trade Machine + Wide-Aerial Stadium Empire
    // ------------------------------------------------------------------------
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="sidebar-nav-trades_waivers"], aside [data-sidebar-label="Trades"]');
        if (btn) btn.click();
      })()`,
      false
    );
    await sleep(550);

    const s5Path = path.join(TMP_DIR, 'scene_05_trades_and_stadium.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s5Path,
      durationSec: 9.0,
      label: 'Scene 5 — Trade Machine & Stadium Empire',
      lowerThird: 'MASTER THE CAP · OWN THE BOARDROOM',
      lowerThirdKicker: 'TRADE MACHINE & FRANCHISE EMPIRE',
      choreograph: async () => {
        await sleep(220);
        // Load multi-asset player + Round 1 pick package live so the AI GM + Owner Dual Evaluation Meter reacts!
        await cdp.eval(
          `(async () => {
            const cockpit = document.querySelector('[data-testid="trade-machine-2col-cockpit"]');
            if (!cockpit) return;
            const setOpt = (sel, idx) => {
              if (!sel || !sel.options || sel.options.length <= idx) return;
              const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set;
              if (setter) setter.call(sel, sel.options[idx].value);
              else sel.value = sel.options[idx].value;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            };
            const selects = Array.from(cockpit.querySelectorAll('select'));
            for (const sel of selects) {
              const firstTxt = (sel.options[0]?.textContent || '').toLowerCase();
              if (firstTxt.includes('player') || firstTxt.includes('add')) {
                setOpt(sel, 2);
                await new Promise((r) => setTimeout(r, 220));
              } else if (firstTxt.includes('pick') || firstTxt.includes('draft')) {
                setOpt(sel, 1);
                await new Promise((r) => setTimeout(r, 220));
              }
            }
          })()`,
          true
        );
        // Glide across the reacting AI GM + Owner Dual Evaluation Meter
        await glideMouseTo(cdp, 1520, 440, 480);
        await sleep(1650);
        // Cut to Stadium -> Venue wide-aerial comic-noir establishing shot
        await glideAndClickSelector(cdp, '[data-testid="sidebar-nav-stadium"]', 340, true);
        await sleep(450);
        await waitForVisibleImages(cdp);
        await glideMouseTo(cdp, 680, 460, 520);
        await sleep(1100);
        await glideMouseTo(cdp, 1260, 480, 520);
        await sleep(1100);
      },
    });
    sceneClips.push({ path: s5Path, durationSec: 9.0 });

    // ------------------------------------------------------------------------
    // SCENE 6 (6.50s): Dark-Noir End Card (Steam vs Multi-Platform)
    // ------------------------------------------------------------------------
    await setCursorVisible(cdp, false);
    await setLowerThird(cdp, null);
    const endCardCtaHtml = IS_MULTIPLATFORM
      ? `
            <div style="margin-top:8px;display:flex;flex-direction:column;align-items:center;gap:14px;">
              <div style="padding:12px 38px;border-radius:12px;background:linear-gradient(90deg,#f59e0b 0%,#fbbf24 50%,#f59e0b 100%);color:#060911;font-size:21px;font-weight:900;letter-spacing:0.22em;text-transform:uppercase;animation:gmSteamPulse 2.4s ease-in-out infinite;">
                COMING SOON FOR
              </div>
              <div style="padding:14px 34px;border-radius:12px;background:rgba(9,14,26,0.86);border:1.5px solid rgba(251,191,36,0.55);box-shadow:0 12px 32px rgba(0,0,0,0.65);font-size:22px;font-weight:800;letter-spacing:0.14em;color:#f8fafc;text-transform:uppercase;white-space:nowrap;">
                PWA <span style="color:#fbbf24;margin:0 8px;">&middot;</span> STEAM <span style="color:#fbbf24;margin:0 8px;">&middot;</span> GOOGLE PLAY <span style="color:#fbbf24;margin:0 8px;">&middot;</span> APPLE APP STORE
              </div>
            </div>
      `
      : `
            <div style="margin-top:8px;padding:18px 46px;border-radius:14px;background:linear-gradient(90deg,#f59e0b 0%,#fbbf24 50%,#f59e0b 100%);color:#060911;font-size:26px;font-weight:900;letter-spacing:0.14em;text-transform:uppercase;animation:gmSteamPulse 2.4s ease-in-out infinite;">
              WISHLIST NOW ON STEAM
            </div>
      `;
    await cdp.eval(
      `(() => {
        const endCard = document.createElement('div');
        endCard.id = 'gm-trailer-end-card';
        endCard.style.cssText =
          'position:fixed;inset:0;z-index:99997;background:#04070e;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';
        endCard.innerHTML = \`
          <img src="/assets/stadiums/downtown_megaplex.webp"
               style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.34;filter:contrast(1.15) saturate(0.85);animation:gmKenBurns 6.8s ease-out forwards;" />
          <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 42%, rgba(6,10,20,0.45) 0%, rgba(4,7,14,0.88) 68%, rgba(2,4,10,0.98) 100%);"></div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;gap:24px;max-width:1280px;padding:48px;">
            <div style="display:flex;align-items:center;gap:22px;">
              <img src="/assets/app-icon.png"
                   style="width:118px;height:118px;border-radius:22px;object-fit:cover;border:2px solid rgba(251,191,36,0.75);box-shadow:0 0 42px rgba(245,158,11,0.38);" />
              <img src="/assets/wordmark.png"
                   style="height:126px;width:auto;max-width:740px;object-fit:contain;filter:drop-shadow(0 8px 26px rgba(0,0,0,0.88));" />
            </div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px;font-weight:800;letter-spacing:0.26em;color:#94a3b8;text-transform:uppercase;">
              OWNER RPG · LIVE GAMECAST 3.0 · 50-SEASON PRO FOOTBALL DYNASTY
            </div>
            ${endCardCtaHtml}
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;letter-spacing:0.18em;color:#cbd5e1;opacity:0.85;text-transform:uppercase;">
              COMMAND THE FIELD · MASTER THE CAP · OWN THE BOARDROOM
            </div>
          </div>
        \`;
        document.body.appendChild(endCard);
      })()`,
      false
    );
    await waitForVisibleImages(cdp);

    const s6Path = path.join(TMP_DIR, 'scene_06_end_card.mp4');
    await recordSceneClip({
      cdp,
      ffmpegBin,
      outPath: s6Path,
      durationSec: 6.5,
      label: IS_MULTIPLATFORM ? 'Scene 6 — Multi-Platform End Card' : 'Scene 6 — Official End Card',
      lowerThird: null,
      choreograph: async () => {
        await sleep(6300);
      },
    });
    sceneClips.push({ path: s6Path, durationSec: 6.5 });
  } finally {
    cleanup();
  }

  // Compute exact final video duration after 5 x 0.35s crossfades
  const totalDurationSec =
    sceneClips.reduce((sum, c) => sum + c.durationSec, 0) - XFADE_SEC * (sceneClips.length - 1);

  const audioPath = path.join(TMP_DIR, 'audio_bed.m4a');
  await generateBroadcastNoirAudio(ffmpegBin, totalDurationSec, audioPath);

  const baseSlug = IS_MULTIPLATFORM ? 'gridiron-mogul-multiplatform-trailer' : 'gridiron-mogul-gameplay-trailer';
  const stagedMp4 = path.join(TMP_DIR, `${baseSlug}.staged.mp4`);
  await stitchScenesAndMaster(ffmpegBin, sceneClips, audioPath, stagedMp4);

  let finalOutputPath = FINAL_MP4;
  try {
    if (fs.existsSync(FINAL_MP4)) {
      fs.unlinkSync(FINAL_MP4);
    }
    fs.renameSync(stagedMp4, FINAL_MP4);
  } catch (err) {
    // Fallback if previous MP4 is currently open in a media player on Windows
    const fallbackPath = path.join(OUT_DIR, `${baseSlug}-${Date.now()}.mp4`);
    fs.renameSync(stagedMp4, fallbackPath);
    finalOutputPath = fallbackPath;
    console.warn(
      `  [WARN] ${FINAL_MP4} is locked by another app; saved updated render to ${fallbackPath}`
    );
  }

  // Clean up temporary per-scene artifacts
  try {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  } catch {}

  probeFinalVideo(ffprobeBin, finalOutputPath);
  console.log(`\nTrailer pipeline finished in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

main().catch((err) => {
  console.error('TRAILER GENERATOR ERROR:', err);
  process.exit(1);
});
