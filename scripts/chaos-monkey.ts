/**
 * Gridiron Mogul v7.4.0 — Layer 1 Chaos / "Monkey" Bot (`npm run test:chaos`)
 *
 * Unleashes 60 seconds of rapid, randomized user interactions across Dashboard, Roster,
 * Staff, Finances, Stadium, Trades, and Gamecast 3.0 in headless Chrome:
 *   - Rapid double-clicks on Sim Week / Snap Ball / Play-Calls / Upgrade / Filter buttons
 *   - Fast tab switching across all 7 primary hubs
 *   - Random slider dragging (input[type="range"])
 *   - Opening/closing modals mid-transition (Quick-Card, Walk Building, Pre-Kickoff, Red Phone, Film Room)
 *   - Explicit rapid 3x double-click guard on cash/cap-mutating Luxury Box & Sim Week triggers
 *
 * Asserts:
 *   - 0 unhandled exceptions
 *   - 0 console errors
 *   - 0 React ErrorBoundary triggers
 *   - 0 double-charged cash/cap transactions
 *   - 0 UI soft-locks (app remains responsive and cleanly advances a week afterward)
 *   - Layer 5 State + DOM Sweeper passes cleanly
 */

import {
  createNewLeagueState,
  reconcileMasterFranchiseLedger,
} from '../src/engine';
import {
  launchHeadlessChrome,
  readPrimaryStateFromBrowserIdb,
  seedStateIntoBrowserIdb,
  sleep,
  sweepDomTree,
  sweepLeagueState,
} from './qa-sweeper';

const CHAOS_DURATION_MS = Number(process.env.CHAOS_DURATION_MS || 60000);

interface ChaosFailure {
  rule: string;
  detail: string;
}

const failures: ChaosFailure[] = [];

function fail(rule: string, detail: string) {
  failures.push({ rule, detail });
  console.error(`  [FAIL][${rule}] ${detail}`);
}

async function runChaosMonkey(): Promise<void> {
  const t0 = Date.now();
  console.log('========================================================================');
  console.log(`GRIDIRON MOGUL v7.4.0 — LAYER 1 CHAOS / MONKEY BOT (${Math.round(CHAOS_DURATION_MS / 1000)}s STORM)`);
  console.log('========================================================================');

  const { cdp, cleanup } = await launchHeadlessChrome('gm-chaos-');
  const consoleErrors: string[] = [];
  const runtimeExceptions: string[] = [];

  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const msg = (params.args || []).map((a: any) => a.value ?? a.description ?? '').join(' ');
      if (msg && !/favicon\.ico/i.test(msg)) consoleErrors.push(msg);
    }
  });
  cdp.on('Runtime.exceptionThrown', (params) => {
    runtimeExceptions.push(
      params.exceptionDetails?.exception?.description ||
        params.exceptionDetails?.text ||
        'Uncaught runtime exception'
    );
  });

  try {
    const initial = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    await seedStateIntoBrowserIdb(cdp, initial);

    // ------------------------------------------------------------------------
    // PHASE A: EXPLICIT DOUBLE-CLICK / DOUBLE-CHARGE GUARD TEST
    // ------------------------------------------------------------------------
    console.log('\n=== PHASE A: DOUBLE-CHARGE TRANSACTION GUARD (RAPID 3x CLICKS) ===');

    // Enter Matchday -> VIP Suite (Watch Live runs v7.4.2 Pre-Kickoff Auto-Delegation cleanly before kickoff)
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-luxury_box"]')?.click()`, false);
    await sleep(650);

    // Snapshot cash right BEFORE firing 3 rapid synchronous clicks on Host Mayor (-$0.50M, 1/week guard)
    const stateBeforeVip = await readPrimaryStateFromBrowserIdb(cdp);
    const cashBeforeVip = stateBeforeVip?.liquidCash ?? initial.liquidCash;

    await cdp.eval(
      `(() => {
        const btn = document.querySelector('[data-testid="luxury-box-host-mayor"]');
        if (btn) {
          btn.click();
          btn.click();
          btn.click();
        }
      })()`,
      false
    );
    await sleep(900);

    const stateAfterVip = await readPrimaryStateFromBrowserIdb(cdp);
    const cashAfterVip = stateAfterVip?.liquidCash ?? cashBeforeVip;
    const cashDelta = Number((cashBeforeVip - cashAfterVip).toFixed(2));
    const hostLogCount = (stateAfterVip?.luxuryBoxHostLog || []).filter(
      (e) => e.week === (stateAfterVip?.week || 1)
    ).length;

    if (cashDelta > 0.55 || hostLogCount > 1) {
      fail(
        'DOUBLE_CHARGE_GUARD',
        `Rapid 3x click double-charged Luxury Box Mayor! cashDelta=$${cashDelta}M (expected <= $0.50M), hostLogCount=${hostLogCount}`
      );
    } else {
      console.log(
        `  [PASS] Luxury Box 3x rapid click guard: cashDelta=$${cashDelta}M, hostLogCount=${hostLogCount} (0 double-charges)`
      );
    }

    // Return to Gamecast 3.0 tab & test rapid 3x clicks on Snap Ball
    await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-gamecast"]')?.click()`, false);
    await sleep(250);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-coin-heads"]')?.click()`, false);
    await sleep(150);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-toss-receive"]')?.click()`, false);
    await sleep(150);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`, false);
    await sleep(250);

    // ------------------------------------------------------------------------
    // PHASE B: 60-SECOND RANDOMIZED CHAOS STORM ACROSS 7 HUBS + GAMECAST 3.0
    // ------------------------------------------------------------------------
    console.log(`\n=== PHASE B: ${Math.round(CHAOS_DURATION_MS / 1000)}s CHAOS MONKEY STORM ===`);
    const targetTabs = [
      '[data-testid="sidebar-nav-desk"]',
      '[data-testid="sidebar-nav-roster"]',
      '[data-testid="sidebar-nav-staff"]',
      '[data-testid="sidebar-nav-finances"]',
      '[data-testid="sidebar-nav-stadium"]',
      '[data-testid="sidebar-nav-trade"]',
    ];

    let seed = 20260740;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const stormStart = Date.now();
    let actionsExecuted = 0;
    let tabSwitches = 0;
    let doubleClicks = 0;
    let sliderDrags = 0;
    let modalToggles = 0;
    let gamecastVisits = 0;
    let lastSweepAt = stormStart;

    while (Date.now() - stormStart < CHAOS_DURATION_MS) {
      const roll = rand();
      actionsExecuted++;

      if (roll < 0.24) {
        // Fast tab switch across primary hubs
        const sel = targetTabs[Math.floor(rand() * targetTabs.length)];
        await cdp.eval(
          `(() => {
            const closeBtn = document.querySelector('[data-testid="franchise-quick-card-close-btn"], [data-testid="walk-building-modal-close-btn"], [data-testid="pregame-close-btn"], [data-testid="postgame-close-btn"], [data-testid="chalkboard-close-btn"]');
            if (closeBtn) closeBtn.click();
            const returnBtn = document.querySelector('[data-testid="matchday-return-btn"]');
            if (returnBtn) returnBtn.click();
            document.querySelector(${JSON.stringify(sel)})?.click();
          })()`,
          false
        );
        tabSwitches++;
      } else if (roll < 0.44) {
        // Jump into Gamecast 3.0 and rapid double-click Snap Ball / Play-Calls / Red Phone / Film Room
        await cdp.eval(
          `(() => {
            if (!document.querySelector('[data-testid="matchday-command-center"]')) {
              document.querySelector('[data-testid="top-bar-watch-live"]')?.click();
              document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click();
            } else {
              const gcBtns = [
                '[data-testid="gamecast-coin-heads"]',
                '[data-testid="gamecast-toss-receive"]',
                '[data-testid="gamecast-btn-execute-kickoff"]',
                '[data-testid="gamecast-btn-playcaller-mode"]',
                '[data-testid="gamecast-btn-snap-play"]',
                '[data-testid="gamecast-off-west-coast"]',
                '[data-testid="gamecast-def-two-high"]',
                '[data-testid="gamecast-btn-halftime-redphone"]',
                '[data-testid="gamecast-open-film-btn"]',
              ];
              for (const s of gcBtns) {
                const el = document.querySelector(s);
                if (el && !el.disabled && Math.random() < 0.38) {
                  el.click();
                  el.click(); // intentional rapid double-click
                }
              }
            }
          })()`,
          false
        );
        gamecastVisits++;
        doubleClicks++;
      } else if (roll < 0.64) {
        // Drag random visible range sliders
        const dragged = await cdp.eval<boolean>(
          `(() => {
            const sliders = Array.from(document.querySelectorAll('input[type="range"]')).filter((el) => {
              if (el.disabled) return false;
              const r = el.getBoundingClientRect();
              return r.width > 10 && r.height > 4;
            });
            if (sliders.length === 0) return false;
            const s = sliders[Math.floor(Math.random() * sliders.length)];
            const min = parseFloat(s.min || '0');
            const max = parseFloat(s.max || '100');
            const nextVal = String(Math.round(min + Math.random() * (max - min)));
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (setter) setter.call(s, nextVal);
            else s.value = nextVal;
            s.dispatchEvent(new Event('input', { bubbles: true }));
            s.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          })()`,
          false
        );
        if (dragged) sliderDrags++;
      } else if (roll < 0.82) {
        // Rapidly open/close modals mid-transition
        await cdp.eval(
          `(() => {
            const openTriggers = [
              '[data-testid="sidebar-franchise-card"]',
              '[data-testid="walk-building-fab"]',
              '[data-testid="top-bar-watch-live"]',
            ];
            const closeTriggers = [
              '[data-testid="franchise-quick-card-close-btn"]',
              '[data-testid="walk-building-modal-close-btn"]',
              '[data-testid="pregame-close-btn"]',
              '[data-testid="postgame-close-btn"]',
              '[data-testid="chalkboard-close-btn"]',
              '[data-testid="vip-rpg-modal-close-btn"]',
            ];
            const openClose = document.querySelector(closeTriggers.join(', '));
            if (openClose) {
              openClose.click();
            } else {
              const sel = openTriggers[Math.floor(Math.random() * openTriggers.length)];
              document.querySelector(sel)?.click();
            }
          })()`,
          false
        );
        modalToggles++;
      } else {
        // Rapid double-click on safe in-page filter/sub-tab buttons (avoiding destructive resets/new career)
        await cdp.eval(
          `(() => {
            const badRe = /delete|reset|new dynasty|new career|retire|fire|cut|release|waive|relocate|bankrupt|sell/i;
            const btns = Array.from(document.querySelectorAll('main button')).filter((b) => {
              if (b.disabled) return false;
              const txt = (b.textContent || '').trim();
              if (!txt || badRe.test(txt)) return false;
              const r = b.getBoundingClientRect();
              return r.width > 16 && r.height > 12 && r.top >= 0 && r.bottom <= window.innerHeight;
            });
            if (btns.length > 0) {
              const pick = btns[Math.floor(Math.random() * btns.length)];
              pick.click();
              pick.click();
            }
          })()`,
          false
        );
        doubleClicks++;
      }

      // Periodic Layer 5 DOM sweep every 15s during storm (allow 300ms for newly switched tab images to decode)
      if (Date.now() - lastSweepAt >= 15000) {
        lastSweepAt = Date.now();
        await sleep(300);
        const midSweep = await sweepDomTree(cdp, `Chaos Storm (${Math.round((Date.now() - stormStart) / 1000)}s)`);
        for (const v of midSweep) {
          fail(v.rule, `${v.context}: ${v.detail}`);
        }
      }

      await sleep(110);
    }

    console.log(
      `  [INFO] Storm completed: ${actionsExecuted} ops (${tabSwitches} tab switches, ${doubleClicks} rapid double-clicks, ${sliderDrags} slider drags, ${modalToggles} modal toggles, ${gamecastVisits} Gamecast actions)`
    );

    // ------------------------------------------------------------------------
    // PHASE C: POST-STORM ANTI-SOFT-LOCK & WEEK ADVANCEMENT CHECK
    // ------------------------------------------------------------------------
    console.log('\n=== PHASE C: POST-STORM ANTI-SOFT-LOCK & RESPONSIVENESS CHECK ===');
    // Dismiss any open modals/overlays cleanly
    for (let i = 0; i < 4; i++) {
      await cdp.eval(
        `(() => {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const closeBtns = document.querySelectorAll(
            '[data-testid="franchise-quick-card-close-btn"], [data-testid="walk-building-modal-close-btn"], [data-testid="pregame-close-btn"], [data-testid="postgame-close-btn"], [data-testid="chalkboard-close-btn"], [data-testid="vip-rpg-modal-close-btn"], [data-testid="halftime-vantage-close-btn"], [data-testid="matchday-return-btn"], [data-testid="title-screen-close-btn"]'
          );
          closeBtns.forEach((b) => b.click());
        })()`,
        false
      );
      await sleep(200);
    }

    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(450);

    const postStormStateBeforeSim = await readPrimaryStateFromBrowserIdb(cdp);
    const weekBefore = postStormStateBeforeSim?.week ?? 1;

    // Advance 1 full week via UI to prove ZERO soft-lock (also double-click Sim button to test race guard!)
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(400);
    await cdp.eval(
      `(() => {
        const simNow = document.querySelector('[data-testid="pregame-confirm-sim-btn"]');
        if (simNow) {
          simNow.click();
          simNow.click(); // rapid double-click on Sim Week!
        } else {
          const roundBtn = document.querySelector('[data-testid="matchday-sim-round-btn"]');
          if (roundBtn) {
            roundBtn.click();
            roundBtn.click();
          }
        }
      })()`,
      false
    );
    await sleep(1200);
    await cdp.eval(`document.querySelector('[data-testid="postgame-close-btn"]')?.click()`, false);
    await sleep(400);

    const postStormStateAfterSim = await readPrimaryStateFromBrowserIdb(cdp);
    const weekAfter = postStormStateAfterSim?.week ?? weekBefore;

    if (weekAfter === weekBefore) {
      fail('SOFT_LOCK_CHECK', `App failed to advance week after chaos storm (stayed at Week ${weekBefore})`);
    } else if (weekAfter > weekBefore + 1) {
      fail(
        'DOUBLE_SIM_RACE',
        `Rapid double-click on Sim Week skipped a week! (Week ${weekBefore} -> Week ${weekAfter})`
      );
    } else {
      console.log(`  [PASS] Post-storm responsiveness & double-sim guard OK (Week ${weekBefore} -> Week ${weekAfter})`);
    }

    // Final Layer 5 DOM + State sweep
    const finalDomSweep = await sweepDomTree(cdp, 'Chaos Post-Storm Final');
    for (const v of finalDomSweep) {
      fail(v.rule, `${v.context}: ${v.detail}`);
    }
    if (postStormStateAfterSim) {
      const finalStateSweep = sweepLeagueState(postStormStateAfterSim, 'Chaos Post-Storm State');
      for (const v of finalStateSweep.slice(0, 8)) {
        fail(v.rule, `${v.context}: ${v.detail}`);
      }
    }

    if (runtimeExceptions.length > 0) {
      for (const ex of runtimeExceptions.slice(0, 8)) fail('UNHANDLED_EXCEPTION', ex.slice(0, 200));
    } else {
      console.log('  [PASS] 0 unhandled runtime exceptions during 60s chaos storm');
    }

    if (consoleErrors.length > 0) {
      for (const err of consoleErrors.slice(0, 8)) fail('CONSOLE_ERROR', err.slice(0, 200));
    } else {
      console.log('  [PASS] 0 console errors during 60s chaos storm');
    }
  } finally {
    cleanup();
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n========================================================================');
  console.log(`LAYER 1 CHAOS BOT SUMMARY (${elapsed}s): ${failures.length} FAILURE(S)`);
  console.log('========================================================================');

  if (failures.length > 0) {
    process.exit(1);
  }
  console.log('LAYER 1 CHAOS / MONKEY BOT PASSED 100%!');
}

runChaosMonkey().catch((err) => {
  console.error('FATAL CHAOS ERROR:', err);
  process.exit(1);
});
