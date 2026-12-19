/**
 * Gridiron Mogul v7.4.0 — Layer 2 Save / Load Round-Trip & Backward-Compatibility Torture Test
 * (`npm run test:saveload`)
 *
 * Tests:
 *   1. Plays 3 full weeks, executes a trade, signs a sponsor, triggers a Book VII ripple,
 *      and exports BOTH a regular Career Save (.json) AND a Layer 6 Diagnostic Save (Bug Report)
 *      from the live Settings screen.
 *   2. Verifies Layer 6 Diagnostic Save bundle contains saveState, appVersion, activeScreen,
 *      week, and recentConsoleWarningsAndErrors (<= 10) while keeping serializedSaveKb untouched.
 *   3. Performs a hard browser reload, re-imports/re-loads the exported save, and asserts
 *      100% BIT-FOR-BIT PARITY across:
 *        - Liquid Cash
 *        - Cap Space
 *        - 53-man Roster (IDs, names, OVRs, baseSalary, signingBonusProrated)
 *        - Depth Chart
 *        - Standings (all 32 teams W-L-T/PF/PA)
 *        - 6-Book Master Ledger totals
 *        - Book VII recentRipples
 *   4. Ensures canonical legacy fixture (`tests/fixtures/legacy-v709-baseline.json`) exists,
 *      hydrates it via parseAndHydrateGameSave AND loads it into headless Chrome, asserting
 *      0 errors, 0 Layer 5 Sweeper violations, and lean serializedSaveKb (~770 KB ceiling).
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildDepthChart,
  calcPlayerCapHit,
  createNewLeagueState,
  parseAndHydrateGameSave,
  reconcileMasterFranchiseLedger,
  round2,
  sanitizeAndSelfHealLeagueState,
  serializeDynastyState,
  simulateGameMatchup,
} from '../src/engine';
import {
  dispatchWorldEvent,
  evaluateAndDispatchPostGameRipples,
} from '../src/worldRippleEngine';
import {
  PRE_MIGRATION_BACKUP_STORAGE_KEY,
  clearPreMigrationBackup,
  migrateSaveState,
  readPreMigrationBackup,
} from '../src/saveMigration';
import {
  exportCustomLeagueTemplate,
  validateAndHydrateCustomLeague,
} from '../src/customLeagueEngine';
import {
  dismissBootOverlays,
  launchHeadlessChrome,
  readPrimaryStateFromBrowserIdb,
  seedStateIntoBrowserIdb,
  sleep,
  sweepDomTree,
  sweepLeagueState,
} from './qa-sweeper';
import type { LeagueState, ScheduledGame } from '../src/types';

const FIXTURE_PATH = path.resolve(process.cwd(), 'tests', 'fixtures', 'legacy-v709-baseline.json');
const failures: string[] = [];

function check(label: string, ok: boolean, detail: string) {
  if (!ok) {
    failures.push(`[${label}] ${detail}`);
    console.error(`  [FAIL][${label}] ${detail}`);
  } else {
    console.log(`  [PASS] ${label}`);
  }
}

function ensureLegacyBaselineFixture(): string {
  if (!fs.existsSync(FIXTURE_PATH)) {
    fs.mkdirSync(path.dirname(FIXTURE_PATH), { recursive: true });
    const base = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));
    const legacyPayload = {
      ...serializeDynastyState(base),
      schemaVersion: '7.0.9',
      lastSavedAtIso: '2026-09-01T12:00:00.000Z',
    };
    fs.writeFileSync(FIXTURE_PATH, JSON.stringify(legacyPayload), 'utf8');
    console.log(`  [INFO] Generated canonical legacy fixture at ${FIXTURE_PATH}`);
  }
  return fs.readFileSync(FIXTURE_PATH, 'utf8');
}

function build3WeekMutatedDynasty(): LeagueState {
  let state = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const userId = state.userTeamId;

  // 1. Play 3 full weeks (Weeks 1, 2, 3) with real box scores & Book VII post-game ripples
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

  // 2. Execute a real Trade (swap a depth player with a rival club's roster + update trade ledger)
  const rivalTeam = state.owners.find((o) => o.id !== userId)!;
  const rivalClub = state.allTeamsLeagueRosters?.[rivalTeam.id];
  if (rivalClub && rivalClub.roster.length > 10 && state.roster.length > 10) {
    const outIdx = state.roster.length - 1;
    const inIdx = rivalClub.roster.length - 1;
    const outPlayer = state.roster[outIdx];
    const inPlayer = rivalClub.roster[inIdx];
    const nextUserRoster = [...state.roster];
    const nextRivalRoster = [...rivalClub.roster];
    nextUserRoster[outIdx] = inPlayer;
    nextRivalRoster[inIdx] = outPlayer;
    state = {
      ...state,
      roster: nextUserRoster,
      depthChart: buildDepthChart(nextUserRoster),
      allTeamsLeagueRosters: {
        ...state.allTeamsLeagueRosters,
        [userId]: { ...state.allTeamsLeagueRosters![userId], roster: nextUserRoster },
        [rivalTeam.id]: { ...rivalClub, roster: nextRivalRoster },
      },
      newsFeed: [
        {
          id: 'qa_saveload_trade_1',
          week: state.week,
          seasonYear: state.seasonYear,
          phaseLock: 'Regular Season',
          stageLabel: `Week ${state.week}`,
          tag: 'TRADE',
          headline: `TRADE: Acquired ${inPlayer.pos} ${inPlayer.name} from ${rivalTeam.abbr} for ${outPlayer.pos} ${outPlayer.name}`,
          subhead: `Completed roster swap with ${rivalTeam.city} ${rivalTeam.name}`,
          body: `${rivalTeam.abbr} and ${state.owners.find((o) => o.id === userId)?.abbr || 'USR'} finalized an in-season roster swap.`,
          category: 'TRANSACTION',
          outlet: 'NFU Transaction Wire',
        },
        ...(state.newsFeed || []),
      ],
    };
  }

  // 3. Sign a Sponsor deal (Naming Rights / Patch Partner) + cash infusion on Master Ledger
  const sponsorOffer = state.namingRights?.availableOffers?.[0];
  if (sponsorOffer) {
    state = {
      ...state,
      liquidCash: round2(state.liquidCash + round2((sponsorOffer.annualCashM || 12) * 0.5)),
      namingRights: {
        ...state.namingRights,
        activeStadiumDeal: {
          ...sponsorOffer,
          yearsRemaining: sponsorOffer.totalYears || 5,
        },
      },
    };
  }

  // 4. Trigger an explicit Book VII Owner Ripple event
  const rippleRes = dispatchWorldEvent(state, {
    type: 'GAMECAST_VIP_SUITE_ACTION',
    label: 'Save/Load Torture Ripple',
    reasonTag: '3-Week Trade + Sponsor + Luxury Box Verification',
    deltas: {
      fanPulse: 3,
      coachAlignment: 2,
      teamChemistry: 2,
      cashDeltaM: 0.5,
    },
  });

  return reconcileMasterFranchiseLedger(
    sanitizeAndSelfHealLeagueState(rippleRes.nextState).healedState
  );
}

function extractParityFingerprint(st: LeagueState) {
  const activeCap = round2((st.roster || []).reduce((s, p) => s + calcPlayerCapHit(p), 0));
  const capSpace = round2(st.salaryCap - Math.max(0, activeCap + (st.deadCapThisYear || 0) - (st.capCreditsThisYear || 0)));
  return {
    seasonYear: st.seasonYear,
    week: st.week,
    phase: st.phase,
    liquidCash: round2(st.liquidCash),
    capSpace,
    rosterLen: (st.roster || []).length,
    rosterSig: (st.roster || []).map((p) => `${p.id}:${p.name}:${p.ovr}:${p.baseSalary}:${p.signingBonusProrated}`),
    depthChartJson: JSON.stringify(st.depthChart || {}),
    standingsSig: (st.owners || []).map((o) => `${o.id}:${o.wins}-${o.losses}-${o.ties || 0}:${o.pf}-${o.pa}`),
    masterLedgerBook1Ovr: st.masterLedger?.book1PersonnelAndOvr?.teamOvr,
    masterLedgerBook2Cap: round2(st.masterLedger?.book2CbaCapAndFloor?.capSpaceM ?? 0),
    masterLedgerBook3Cash: round2(st.masterLedger?.book3CorporateCashAndSponsors?.liquidCashM ?? 0),
    masterLedgerBook3Val: round2(st.masterLedger?.book3CorporateCashAndSponsors?.franchiseValuationB ?? 0),
    recentRipplesSig: (st.worldRippleLedger?.recentRipples || []).map((r) => `${r.id}:${r.label}:${r.receiptLine}`),
  };
}

async function runSaveLoadTortureTest(): Promise<void> {
  const t0 = Date.now();
  console.log('========================================================================');
  console.log('GRIDIRON MOGUL v7.4.0 — LAYER 2 SAVE/LOAD & LEGACY MIGRATION TORTURE TEST');
  console.log('========================================================================');

  const legacyFixtureRaw = ensureLegacyBaselineFixture();
  const { cdp, cleanup } = await launchHeadlessChrome('gm-saveload-');
  const consoleErrors: string[] = [];

  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const msg = (params.args || []).map((a: any) => a.value ?? a.description ?? '').join(' ');
      if (msg && !/favicon\.ico|QA-DIAGNOSTIC-PROBE/i.test(msg)) consoleErrors.push(msg);
    }
  });
  cdp.on('Runtime.exceptionThrown', (params) => {
    consoleErrors.push(
      params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception'
    );
  });

  try {
    // ------------------------------------------------------------------------
    // PART A: 3-WEEK PLAYTHROUGH + TRADE + SPONSOR + BOOK VII RIPPLE -> EXPORT -> HARD RELOAD -> BIT-FOR-BIT PARITY
    // ------------------------------------------------------------------------
    console.log('\n=== PART A: 3-WEEK ROUND-TRIP SAVE/LOAD & LAYER 6 DIAGNOSTIC EXPORTER ===');
    const mutatedState = build3WeekMutatedDynasty();
    const expectedFp = extractParityFingerprint(mutatedState);

    await seedStateIntoBrowserIdb(cdp, mutatedState);

    // Navigate to Settings -> click Export Save (.json) AND Export Diagnostic Save (Bug Report)
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-league_settings"]')?.click()`, false);
    await sleep(450);

    // Emit one intentional console.warn so we prove the Layer 6 ring buffer captures it in memory (never in localStorage!)
    await cdp.eval(`console.warn('QA-DIAGNOSTIC-PROBE: verifying 10-entry in-memory ring buffer')`, false);
    await sleep(100);

    const exportRes = await cdp.eval<{
      hasExportBtn: boolean;
      hasDiagBtn: boolean;
      exportedJsonStr: string | null;
      diagBundle: any;
    }>(
      `(async () => {
        const expBtn = document.querySelector('[data-testid="settings-export-save-btn"]');
        const diagBtn = document.querySelector('[data-testid="settings-export-diagnostic-save-btn"]');
        if (expBtn) expBtn.click();
        await new Promise((r) => setTimeout(r, 150));
        if (diagBtn) diagBtn.click();
        await new Promise((r) => setTimeout(r, 150));
        return {
          hasExportBtn: Boolean(expBtn),
          hasDiagBtn: Boolean(diagBtn),
          exportedJsonStr: window.__lastExportedSaveJson || null,
          diagBundle: window.__lastDiagnosticSaveBundle || null,
        };
      })()`,
      true
    );

    check(
      'Settings Export Save & Diagnostic Save buttons mounted',
      exportRes.hasExportBtn && exportRes.hasDiagBtn && Boolean(exportRes.exportedJsonStr),
      `Missing button or export payload: hasExport=${exportRes.hasExportBtn}, hasDiag=${exportRes.hasDiagBtn}`
    );

    // Verify Layer 6 Diagnostic Save Bundle structure & ring buffer capture
    const diag = exportRes.diagBundle;
    const diagRingOk =
      Array.isArray(diag?.recentConsoleWarningsAndErrors) &&
      diag.recentConsoleWarningsAndErrors.length >= 1 &&
      diag.recentConsoleWarningsAndErrors.length <= 10 &&
      diag.recentConsoleWarningsAndErrors.some((e: any) =>
        /QA-DIAGNOSTIC-PROBE/.test(String(e?.message || ''))
      );
    check(
      'Layer 6 Diagnostic Save Bundle schema & 10-entry console ring buffer',
      diag?.diagnosticFormat === 'gridiron-mogul-diagnostic-v1' &&
        Boolean(diag?.appVersion) &&
        diag?.activeScreen === 'league_settings' &&
        diag?.week === mutatedState.week &&
        Boolean(diag?.saveState?.roster?.length) &&
        diagRingOk,
      `Invalid diagnostic bundle: format=${diag?.diagnosticFormat}, screen=${diag?.activeScreen}, ringLen=${diag?.recentConsoleWarningsAndErrors?.length}`
    );

    // Verify exported save size stays lean (compact serialized KB, no diagnostic log bloat inside saveState!)
    const compactExportStr = exportRes.exportedJsonStr
      ? JSON.stringify(serializeDynastyState(JSON.parse(exportRes.exportedJsonStr)))
      : '';
    const exportedKb = compactExportStr
      ? Math.round(Buffer.byteLength(compactExportStr, 'utf8') / 1024)
      : 9999;
    check(
      `Exported Career Save size lean (${exportedKb} KB compact with 3 weeks of box scores)`,
      exportedKb > 100 && exportedKb <= 920 && !compactExportStr.includes('QA-DIAGNOSTIC-PROBE'),
      `Unexpected compact save size (${exportedKb} KB) or diagnostic ring buffer leaked into saveState!`
    );

    // Capture exact pre-reload fingerprint directly from the exported Career Save JSON
    const parsedExport = parseAndHydrateGameSave(exportRes.exportedJsonStr || '', 'MIA');
    check(
      'parseAndHydrateGameSave(exportedJson) hydrated cleanly',
      parsedExport.ok,
      `Hydration failed: ${!parsedExport.ok ? parsedExport.error : ''}`
    );
    const savedFp = parsedExport.ok
      ? extractParityFingerprint(reconcileMasterFranchiseLedger(parsedExport.state))
      : expectedFp;

    await seedStateIntoBrowserIdb(cdp, exportRes.exportedJsonStr || '');
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(2200);
    await dismissBootOverlays(cdp);

    const reloadedState = await readPrimaryStateFromBrowserIdb(cdp);
    check(
      'Hard browser reload recovered primary state from IndexedDB',
      Boolean(reloadedState),
      'readPrimaryStateFromBrowserIdb returned null after hard reload'
    );

    if (reloadedState) {
      const actualFp = extractParityFingerprint(reloadedState);
      check(
        `Bit-for-bit Liquid Cash parity ($${savedFp.liquidCash}M)`,
        actualFp.liquidCash === savedFp.liquidCash,
        `Cash drift: expected ${savedFp.liquidCash}, got ${actualFp.liquidCash}`
      );
      check(
        `Bit-for-bit Cap Space parity ($${savedFp.capSpace}M)`,
        actualFp.capSpace === savedFp.capSpace,
        `Cap space drift: expected ${savedFp.capSpace}, got ${actualFp.capSpace}`
      );
      check(
        `Bit-for-bit 53-man Roster parity (${actualFp.rosterLen} players)`,
        actualFp.rosterLen === savedFp.rosterLen &&
          JSON.stringify(actualFp.rosterSig) === JSON.stringify(savedFp.rosterSig),
        `Roster mismatch: expected ${savedFp.rosterLen} players, got ${actualFp.rosterLen}`
      );
      check(
        'Bit-for-bit Depth Chart parity',
        actualFp.depthChartJson === savedFp.depthChartJson,
        'Depth chart differed after hard reload'
      );
      check(
        'Bit-for-bit 32-Team Standings parity',
        JSON.stringify(actualFp.standingsSig) === JSON.stringify(savedFp.standingsSig),
        'Standings W-L-T/PF/PA differed after hard reload'
      );
      check(
        'Bit-for-bit 6-Book Master Ledger totals parity',
        actualFp.masterLedgerBook1Ovr === savedFp.masterLedgerBook1Ovr &&
          actualFp.masterLedgerBook2Cap === savedFp.masterLedgerBook2Cap &&
          actualFp.masterLedgerBook3Cash === savedFp.masterLedgerBook3Cash &&
          actualFp.masterLedgerBook3Val === savedFp.masterLedgerBook3Val,
        `Master Ledger drift: expected=${JSON.stringify(savedFp)}, actual=${JSON.stringify(actualFp)}`
      );
      check(
        `Bit-for-bit Book VII recentRipples parity (${actualFp.recentRipplesSig.length} entries)`,
        JSON.stringify(actualFp.recentRipplesSig) === JSON.stringify(savedFp.recentRipplesSig),
        `recentRipples drift: expected=${JSON.stringify(savedFp.recentRipplesSig)}, actual=${JSON.stringify(actualFp.recentRipplesSig)}`
      );

      const stSweep = sweepLeagueState(reloadedState, 'Save/Load Reloaded State');
      check(
        'Layer 5 State Sweeper on reloaded save',
        stSweep.length === 0,
        stSweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')
      );
      const domSweep = await sweepDomTree(cdp, 'Save/Load Reloaded DOM');
      check(
        'Layer 5 DOM Sweeper on reloaded save',
        domSweep.length === 0,
        domSweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')
      );
    }

    // ------------------------------------------------------------------------
    // PART B: LEGACY BASELINE FIXTURE MIGRATION (`tests/fixtures/legacy-v709-baseline.json`)
    // ------------------------------------------------------------------------
    console.log('\n=== PART B: LEGACY v7.0.9 FIXTURE BACKWARD-COMPATIBILITY MIGRATION ===');
    clearPreMigrationBackup();
    const hydratedLegacy = parseAndHydrateGameSave(legacyFixtureRaw, 'NJT');
    check(
      'Legacy v7.0.9 fixture parsed via parseAndHydrateGameSave',
      hydratedLegacy.ok,
      !hydratedLegacy.ok ? hydratedLegacy.error : ''
    );
    const stashedBackup = readPreMigrationBackup();
    check(
      'v7.4.5 Additive Migration auto-stashed gridiron_mogul_pre_migration_backup before upgrading v7.0.9',
      Boolean(
        hydratedLegacy.ok &&
          hydratedLegacy.migration?.didMigrate &&
          hydratedLegacy.migration?.backupSaved &&
          stashedBackup &&
          stashedBackup.originalSchemaVersion === '7.0.9'
      ),
      `Backup check failed: migration=${JSON.stringify(hydratedLegacy.ok ? hydratedLegacy.migration : null)}, backup=${Boolean(stashedBackup)}`
    );

    // Verify additive migration NEVER overwrites existing rosters, cash, or history
    const customOldSave = {
      ...JSON.parse(legacyFixtureRaw),
      schemaVersion: '7.0.8',
      liquidCashM: 333.33,
      franchiseHistory: [{ seasonYear: 2025, record: '14-3', playoffResult: 'Gridiron Bowl Champ', superBowlChamp: 'NJT' }],
    };
    delete customOldSave.worldRippleLedger;
    delete customOldSave.civicDisruption;
    const additiveRes = migrateSaveState(customOldSave, '7.1.0', { skipBackup: true });
    check(
      'v7.4.5 migrateSaveState preserves cash, rosters & history while injecting missing additive fields',
      additiveRes.didMigrate &&
        additiveRes.migratedSave.liquidCashM === 333.33 &&
        Array.isArray(additiveRes.migratedSave.franchiseHistory) &&
        additiveRes.migratedSave.franchiseHistory.length === 1 &&
        Boolean(additiveRes.migratedSave.worldRippleLedger) &&
        additiveRes.migratedSave.civicDisruption === null,
      `Additive preservation failed: ${JSON.stringify({ didMigrate: additiveRes.didMigrate, cash: additiveRes.migratedSave.liquidCashM, added: additiveRes.addedFields })}`
    );

    if (hydratedLegacy.ok) {
      const migrated = reconcileMasterFranchiseLedger(hydratedLegacy.state);
      const migratedKb = Math.round(
        Buffer.byteLength(JSON.stringify(serializeDynastyState(migrated)), 'utf8') / 1024
      );
      check(
        `Migrated legacy save stays within lean ceiling (${migratedKb} KB)`,
        migratedKb <= 790,
        `Migrated legacy serializedSaveKb=${migratedKb} KB exceeded ceiling`
      );
      const legacySweep = sweepLeagueState(migrated, 'Migrated Legacy v7.0.9 Fixture');
      check(
        'Layer 5 State Sweeper on migrated legacy fixture',
        legacySweep.length === 0,
        legacySweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')
      );

      // Load migrated legacy save directly into headless Chrome and verify clean render + browser backup key
      await seedStateIntoBrowserIdb(cdp, legacyFixtureRaw);
      const legacyDomSweep = await sweepDomTree(cdp, 'Legacy v7.0.9 Fixture Browser Render');
      check(
        'Legacy v7.0.9 fixture renders cleanly in browser (0 DOM sweeper violations)',
        legacyDomSweep.length === 0,
        legacyDomSweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')
      );

      // Navigate to Settings -> verify Custom League Template Export/Import + Restore Pre-Update Backup buttons mount
      await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-league_settings"]')?.click()`, false);
      await sleep(450);
      const v745SettingsUi = await cdp.eval<{
        exportTemplateBtn: boolean;
        importCustomBtn: boolean;
        restoreBackupBtn: boolean;
        restoreBackupEnabled: boolean;
        browserBackupKeySet: boolean;
      }>(
        `(() => {
          const rBtn = document.querySelector('[data-testid="settings-restore-pre-migration-backup-btn"]');
          return {
            exportTemplateBtn: Boolean(document.querySelector('[data-testid="settings-export-custom-league-btn"]')),
            importCustomBtn: Boolean(document.querySelector('[data-testid="settings-import-custom-league-btn"]')),
            restoreBackupBtn: Boolean(rBtn),
            restoreBackupEnabled: Boolean(rBtn && !rBtn.disabled),
            browserBackupKeySet: Boolean(localStorage.getItem(${JSON.stringify(PRE_MIGRATION_BACKUP_STORAGE_KEY)})),
          };
        })()`,
        false
      );
      check(
        'v7.4.5 Settings UI mounts Custom League Export/Import & enabled Restore Pre-Update Backup button',
        v745SettingsUi.exportTemplateBtn &&
          v745SettingsUi.importCustomBtn &&
          v745SettingsUi.restoreBackupBtn &&
          v745SettingsUi.restoreBackupEnabled &&
          v745SettingsUi.browserBackupKeySet,
        `Settings v7.4.5 UI check failed: ${JSON.stringify(v745SettingsUi)}`
      );
    }

    // ------------------------------------------------------------------------
    // PART C: v7.4.5 CUSTOM LEAGUE / ROSTER JSON MODDING ROUND-TRIP & AUTO-HEALER
    // ------------------------------------------------------------------------
    console.log('\n=== PART C: v7.4.5 CUSTOM LEAGUE JSON EXPORT -> EDIT -> IMPORT -> WEEK 1 SIM ===');
    const modSourceState = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const exportedTemplate = exportCustomLeagueTemplate(modSourceState);
    check(
      `Exported Custom League Template structure (${exportedTemplate.teams.length} teams, ${exportedTemplate.teams.reduce((s, t) => s + t.roster.length, 0)} players, ${exportedTemplate.teams.reduce((s, t) => s + t.coachingStaff.length, 0)} coaches)`,
      exportedTemplate.teams.length === 32 &&
        exportedTemplate.teams.reduce((s, t) => s + t.roster.length, 0) === 1696 &&
        exportedTemplate.teams.reduce((s, t) => s + t.coachingStaff.length, 0) === 192,
      'Exported Custom League Template counts did not equal 32 / 1,696 / 192'
    );

    // Edit MIA team name + starting QB name + intentionally remove 2 depth players & inject negative salary to test auto-healer
    const editedTemplate = JSON.parse(JSON.stringify(exportedTemplate));
    const miaEntry = editedTemplate.teams.find((t: { id: string }) => t.id === 'MIA');
    miaEntry.name = 'Hurricanes';
    const miaQb = miaEntry.roster.find((p: { pos: string }) => p.pos === 'QB');
    miaQb.name = 'Dan Marino Jr.';
    miaQb.ovr = 96;
    miaQb.pot = 97;
    miaEntry.roster[5].baseSalary = -12.5; // invalid negative salary -> must auto-heal
    miaEntry.roster.splice(miaEntry.roster.length - 2, 2); // 51 players -> must auto-heal to 53

    const importedMod = validateAndHydrateCustomLeague(JSON.stringify(editedTemplate), {
      selectedUserTeamId: 'MIA',
    });
    check(
      `validateAndHydrateCustomLeague accepted edited mod (${importedMod.summary?.headline || 'FAILED'})`,
      importedMod.ok &&
        Boolean(importedMod.hydratedState) &&
        importedMod.summary?.teamCount === 32 &&
        importedMod.summary?.playerCount === 1696 &&
        importedMod.summary?.coachCount === 192 &&
        importedMod.warnings.length > 0,
      `Mod import failed: errors=${importedMod.errors.join('; ')}, summary=${JSON.stringify(importedMod.summary)}`
    );

    // Reject invalid/malformed JSON gracefully
    const badMod = validateAndHydrateCustomLeague('{ not valid json');
    check(
      'validateAndHydrateCustomLeague rejects corrupt JSON gracefully without throwing',
      !badMod.ok && badMod.errors.length > 0,
      'Expected invalid JSON to return ok=false with error message'
    );

    if (importedMod.ok && importedMod.hydratedState) {
      const modState = importedMod.hydratedState;
      const miaOwner = modState.owners.find((o) => o.id === 'MIA');
      const hasCustomQb = modState.roster.some((p) => p.pos === 'QB' && p.name === 'Dan Marino Jr.');
      const all32Have53 = modState.owners.every(
        (o) => (modState.allTeamsLeagueRosters?.[o.id]?.roster?.length || o.rivalRoster.length) === 53
      );
      const noNegSalaries = modState.owners.every((o) =>
        (modState.allTeamsLeagueRosters?.[o.id]?.roster || o.rivalRoster).every(
          (p) => Number.isFinite(p.baseSalary) && p.baseSalary >= 0 && Number.isFinite(p.signingBonusProrated) && p.signingBonusProrated >= 0
        )
      );
      check(
        'Custom League edits preserved (Miami Hurricanes, QB Dan Marino Jr.) + 32x53 compliance + 0 negative cap hits',
        miaOwner?.name === 'Hurricanes' && hasCustomQb && modState.roster.length === 53 && all32Have53 && noNegSalaries,
        `Custom League parity check failed: teamName=${miaOwner?.name}, hasCustomQb=${hasCustomQb}, userRoster=${modState.roster.length}, all32Have53=${all32Have53}, noNeg=${noNegSalaries}`
      );

      const modSweep = sweepLeagueState(modState, 'Imported Custom League State');
      check(
        'Layer 5 State Sweeper on imported Custom League (0 NaN/null violations)',
        modSweep.length === 0,
        modSweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')
      );

      // Simulate all 16 Week 1 games cleanly on the imported Custom League
      const wk1Games = modState.schedule[0] || [];
      let wk1Simulated = 0;
      let wk1ValidScores = true;
      for (const g of wk1Games) {
        const home = modState.owners.find((o) => o.id === g.homeId)!;
        const away = modState.owners.find((o) => o.id === g.awayId)!;
        const box = simulateGameMatchup(home, away, modState.userTeamId, modState.roster);
        if (!Number.isFinite(box.homeScore) || !Number.isFinite(box.awayScore) || box.homeScore < 0 || box.awayScore < 0) {
          wk1ValidScores = false;
        }
        wk1Simulated += 1;
      }
      check(
        `Clean Week 1 simulation on imported Custom League (${wk1Simulated} games simulated)`,
        wk1Simulated >= 14 && wk1ValidScores,
        `Week 1 sim failed: simulated=${wk1Simulated}, validScores=${wk1ValidScores}`
      );
    }

    check(
      '0 browser console/runtime errors across Save/Load & Legacy migration',
      consoleErrors.length === 0,
      consoleErrors.slice(0, 6).join(' | ')
    );
  } finally {
    cleanup();
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n========================================================================');
  console.log(`LAYER 2 SAVE/LOAD SUMMARY (${elapsed}s): ${failures.length} FAILURE(S)`);
  console.log('========================================================================');

  if (failures.length > 0) {
    process.exit(1);
  }
  console.log('ALL LAYER 2 SAVE/LOAD ROUND-TRIP & LEGACY MIGRATION CHECKS PASSED 100%!');
}

runSaveLoadTortureTest().catch((err) => {
  console.error('FATAL SAVELOAD ERROR:', err);
  process.exit(1);
});
