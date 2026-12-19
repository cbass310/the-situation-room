/**
 * Gridiron Mogul v7.4.1 — Automated Steam Storefront 1920x1080 Screenshot Capture
 * (`npx tsx scripts/capture-steam-screenshots.ts`)
 *
 * Captures 6 borderless, uncompressed 1920x1080 (16:9) PNG screenshots into `steam-screenshots/`:
 *   01_gamecast_live.png          — Gamecast 3.0 mid-game (22-dot field trajectory, Booth, Box Score, Bottomline, glowing VIP Suite alert)
 *   02_film_room_xs_os.png        — Broadcast Film Room open on a dramatic play (X's & O's chalkboards + Drive Progression)
 *   03_roster_formation_board.png — Roster -> Formation Board (team-color header, formation cards, portraits, 3-col command center)
 *   04_dashboard_front_office.png — Front Office Dashboard (after 2 simulated weeks: live standings, Book VII meters, Fan Pulse, headlines)
 *   05_stadium_city_hall.png      — Stadium -> Venue (wide-aerial comic-noir stadium shot, dynamic pricing, revenue telemetry)
 *   06_trades_command_center.png  — Trades & Waivers (2-col Trade Machine with active multi-asset package & live AI GM + Owner Evaluation Meter)
 */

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

const OUT_DIR = path.resolve(process.cwd(), 'steam-screenshots');
const WIDTH = 1920;
const HEIGHT = 1080;

function buildShowcaseWeek3State(): LeagueState {
  let state = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const userId = state.userTeamId;

  // Simulate Weeks 1 & 2 so Standings, Book VII momentum meters, Fan Pulse, and active headlines are richly populated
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

async function waitForAllVisibleImages(cdp: CDPClient): Promise<{ loaded: number; broken: string[] }> {
  // Force eager decode on all visible images so lazy images finish immediately before capture
  await cdp.eval(
    `(() => {
      for (const img of Array.from(document.querySelectorAll('img'))) {
        if (img.loading === 'lazy') img.loading = 'eager';
      }
    })()`,
    false
  );

  for (let attempt = 0; attempt < 25; attempt++) {
    const status = await cdp.eval<{ pending: number; loaded: number; broken: string[] }>(
      `(() => {
        let pending = 0;
        let loaded = 0;
        const broken = [];
        for (const img of Array.from(document.querySelectorAll('img'))) {
          const st = window.getComputedStyle(img);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') < 0.05) continue;
          const r = img.getBoundingClientRect();
          if (r.width <= 2 || r.height <= 2) continue;
          if (!img.complete) {
            pending++;
          } else if (img.naturalWidth === 0) {
            broken.push(img.getAttribute('src') || 'inline');
          } else {
            loaded++;
          }
        }
        return { pending, loaded, broken };
      })()`,
      false
    );
    if (status.pending === 0) {
      await sleep(350);
      return { loaded: status.loaded, broken: status.broken };
    }
    await sleep(200);
  }

  const finalCheck = await cdp.eval<{ loaded: number; broken: string[] }>(
    `(() => {
      let loaded = 0;
      const broken = [];
      for (const img of Array.from(document.querySelectorAll('img'))) {
        const st = window.getComputedStyle(img);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        const r = img.getBoundingClientRect();
        if (r.width <= 2 || r.height <= 2) continue;
        if (img.complete && img.naturalWidth > 0) loaded++;
        else broken.push(img.getAttribute('src') || 'inline');
      }
      return { loaded, broken };
    })()`,
    false
  );
  await sleep(300);
  return finalCheck;
}

function verifyPngDimensions(filePath: string): { width: number; height: number; bytes: number } {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(pngSig)) {
    throw new Error(`Invalid PNG signature in ${filePath}`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== WIDTH || height !== HEIGHT) {
    throw new Error(`Expected ${WIDTH}x${HEIGHT} in ${filePath}, got ${width}x${height}`);
  }
  return { width, height, bytes: buf.length };
}

async function capturePng(cdp: CDPClient, filename: string): Promise<string> {
  // Confirm zero QA diagnostic bar / dev overlays and scroll to top cleanly
  await cdp.eval(
    `(() => {
      window.scrollTo(0, 0);
      const main = document.querySelector('main');
      if (main) main.scrollTop = 0;
    })()`,
    false
  );

  const imgState = await waitForAllVisibleImages(cdp);
  if (imgState.broken.length > 0) {
    throw new Error(`Broken images detected before capturing ${filename}: ${imgState.broken.join(', ')}`);
  }

  const qaBarVisible = await cdp.eval<boolean>(
    `Boolean(document.querySelector('[data-testid="qa-diagnostic-bar"]'))`,
    false
  );
  if (qaBarVisible) {
    throw new Error(`QA diagnostic bar was visible during capture of ${filename}!`);
  }

  const res = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
  });

  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(res.data, 'base64'));
  const meta = verifyPngDimensions(outPath);
  console.log(
    `  [CAPTURED] ${filename} -> ${meta.width}x${meta.height} PNG (${Math.round(meta.bytes / 1024)} KB · ${imgState.loaded} imgs loaded)`
  );
  return outPath;
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('========================================================================');
  console.log('GRIDIRON MOGUL — STEAM 1920x1080 SCREENSHOT CAPTURE (6 SHOWCASE SHOTS)');
  console.log('========================================================================');

  const { cdp, cleanup } = await launchHeadlessChrome('gm-steam-shots-');
  const savedPaths: string[] = [];

  try {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const showcaseState = buildShowcaseWeek3State();
    await seedStateIntoBrowserIdb(cdp, showcaseState);

    // Ensure Obsidian Dark mode & exact 1920x1080 viewport
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(300);

    // ------------------------------------------------------------------------
    // SHOT 1: 01_gamecast_live.png — Gamecast 3.0 mid-game with glowing VIP Suite alert
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(600);

    // Execute Coin Toss + Kickoff + Play-Caller snaps so field trajectory, stats & glowing Q1 VIP Suite alert are live!
    await cdp.eval(`document.querySelector('[data-testid="gamecast-coin-heads"]')?.click()`, false);
    await sleep(220);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-toss-receive"]')?.click()`, false);
    await sleep(220);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-off-west-coast"]')?.click()`, false);
    await sleep(320);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-off-vertical_pa_deep_shot"]')?.click()`, false);
    await sleep(320);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-def-two-high"]')?.click()`, false);
    await sleep(320);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-snap-play"]')?.click()`, false);
    await sleep(450);

    // Toggle drive chart overlay on if available so the 2D field trajectory pops even harder!
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="gamecast-toggle-drive-overlay-btn"]');
        if (btn && !document.querySelector('[data-testid="gamecast-drive-chart-overlay"]')) btn.click();
      })()`,
      false
    );
    await sleep(300);

    savedPaths.push(await capturePng(cdp, '01_gamecast_live.png'));

    // ------------------------------------------------------------------------
    // SHOT 2: 02_film_room_xs_os.png — Broadcast Film Room open on a dramatic play
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="gamecast-open-film-btn"]')?.click()`, false);
    await sleep(500);
    // Ensure we are on the X's & O's chalkboard view (not replay)
    await cdp.eval(`document.querySelector('[data-testid="chalkboard-tab-diagram"]')?.click()`, false);
    await sleep(350);

    savedPaths.push(await capturePng(cdp, '02_film_room_xs_os.png'));

    // Close Film Room & exit Matchday Command Center back to Front Office
    await cdp.eval(`document.querySelector('[data-testid="chalkboard-close-btn"]')?.click()`, false);
    await sleep(250);
    await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`, false);
    await sleep(400);

    // ------------------------------------------------------------------------
    // SHOT 3: 03_roster_formation_board.png — Roster -> Formation Board
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-roster"]')?.click()`, false);
    await sleep(500);
    // Dismiss any top page-alert banner and wait for the confirmation toast to fade cleanly
    await cdp.eval(
      `(() => {
        const dismissBtn = Array.from(document.querySelectorAll('main button')).find((b) => /Dismiss/i.test(b.textContent || ''));
        if (dismissBtn) dismissBtn.click();
      })()`,
      false
    );
    await cdp.eval(`document.querySelector('[data-testid="depth-toggle-formation-board-btn"]')?.click()`, false);
    await sleep(4600);

    savedPaths.push(await capturePng(cdp, '03_roster_formation_board.png'));

    // ------------------------------------------------------------------------
    // SHOT 4: 04_dashboard_front_office.png — Front Office Dashboard (Week 3 populated)
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(550);

    savedPaths.push(await capturePng(cdp, '04_dashboard_front_office.png'));

    // ------------------------------------------------------------------------
    // SHOT 5: 05_stadium_city_hall.png — Stadium -> Venue (wide-aerial establishing shot)
    // ------------------------------------------------------------------------
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-stadium"]')?.click()`, false);
    await sleep(600);

    savedPaths.push(await capturePng(cdp, '05_stadium_city_hall.png'));

    // ------------------------------------------------------------------------
    // SHOT 6: 06_trades_command_center.png — Trades & Waivers with active multi-asset package
    // ------------------------------------------------------------------------
    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="sidebar-nav-trades_waivers"], aside [data-sidebar-label="Trades"]');
        if (btn) btn.click();
      })()`,
      false
    );
    await sleep(600);
    const tradeCockpitMounted = await cdp.eval<boolean>(
      `Boolean(document.querySelector('[data-testid="trade-machine-2col-cockpit"]'))`,
      false
    );
    if (!tradeCockpitMounted) {
      throw new Error('Trade Machine 2-column cockpit did not mount on Shot 6!');
    }

    // Load a rich multi-asset package (user player + user draft pick vs rival star player + rival pick)
    await cdp.eval(
      `(async () => {
        const cockpit = document.querySelector('[data-testid="trade-machine-2col-cockpit"]');
        if (!cockpit) return;
        const setSelectOption = (sel, optIdx) => {
          if (!sel || !sel.options || sel.options.length <= optIdx) return;
          const val = sel.options[optIdx].value;
          const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set;
          if (setter) setter.call(sel, val);
          else sel.value = val;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const selects = Array.from(cockpit.querySelectorAll('select'));
        for (const sel of selects) {
          const firstTxt = (sel.options[0]?.textContent || '').toLowerCase();
          if (firstTxt.includes('player') || firstTxt.includes('add')) {
            setSelectOption(sel, 2);
            await new Promise((r) => setTimeout(r, 150));
          } else if (firstTxt.includes('pick') || firstTxt.includes('draft')) {
            setSelectOption(sel, 1);
            await new Promise((r) => setTimeout(r, 150));
          }
        }
      })()`,
      true
    );
    await sleep(450);

    savedPaths.push(await capturePng(cdp, '06_trades_command_center.png'));

    console.log('\n========================================================================');
    console.log('ALL 6 STEAM 1920x1080 SCREENSHOTS CAPTURED & VERIFIED:');
    for (const p of savedPaths) {
      console.log(`  - ${p}`);
    }
    console.log('========================================================================');
  } finally {
    cleanup();
  }
}

main().catch((err) => {
  console.error('SCREENSHOT CAPTURE ERROR:', err);
  process.exit(1);
});
