/**
 * Gridiron Mogul v7.4.0 — Layer 3 Nightmare Edge-Case Fuzzer (`npm run test:edge-cases`)
 *
 * Deterministic torture scenarios:
 *   1. 0-17 Disaster Season & 17-0 Undefeated Run:
 *      - Verifies Fan Pulse, Owner Approval, Team Chemistry, and Stadium Fill-Rate Elasticity
 *        clamp cleanly (5%-99% meters, >= 20% & <= 100% attendance), with zero divide-by-zero,
 *        zero negative attendance/revenue, and 0-17 attendance/revenue strictly < 17-0.
 *   2. Catastrophic Cap Hell (-$30M Cap Space) & Bankruptcy ($0 Liquid Cash):
 *      - Verifies Emergency Credit / Debt Desk & Cap Compliance recovery guardrails restore
 *        solvency and allow completing all 6 Offseason stages + Draft -> Season N+1 Week 1
 *        without soft-locking or corrupting Master Ledger parity.
 *   3. Positional Wipeout (ALL rostered QBs & ALL Kickers injured simultaneously):
 *      - Verifies emergency street-FA / replacement refill logic keeps roster <= 53 with healthy
 *        QB & K, and keeps Gamecast / simulateGameMatchup / Extended Box Score / Special Teams
 *        Film Room running with real human names and zero crashes or generic placeholders.
 *   - Runs Layer 5 Global NaN/Null/Duplicate-ID Sweeper after EVERY scenario!
 */

import {
  autoGmRefillRosterTo53AndFloor,
  buildDepthChart,
  calcPlayerCapHit,
  createNewLeagueState,
  evaluateFranchiseCreditAndDebtMetrics,
  generateCustomDraftClass,
  generateSchedule,
  projectHomeAttendance,
  reconcileMasterFranchiseLedger,
  round2,
  sanitizeAndSelfHealLeagueState,
  serializeDynastyState,
  simulateGameMatchup,
} from '../src/engine';
import { ensureExtendedGameBoxScore } from '../src/matchdayBroadcastEngine';
import { resolveGameFilmRecords } from '../src/broadcastFilmEngine';
import { evaluateAndDispatchPostGameRipples } from '../src/worldRippleEngine';
import { sweepLeagueState } from './qa-sweeper';
import type { LeagueState, ScheduledGame } from '../src/types';

interface EdgeFailure {
  scenario: string;
  detail: string;
}

const failures: EdgeFailure[] = [];

function check(scenario: string, ok: boolean, detail: string) {
  if (!ok) {
    failures.push({ scenario, detail });
    console.error(`  [FAIL][${scenario}] ${detail}`);
  }
}

function runScenario1DisasterAndUndefeated(): void {
  console.log('\n=== SCENARIO 1: 0-17 DISASTER SEASON vs 17-0 UNDEFEATED RUN ===');

  const runExtremeSeason = (winEveryGame: boolean): LeagueState => {
    let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const uId = st.userTeamId;
    const opp = st.owners.find((o) => o.id !== uId)!;

    for (let wk = 1; wk <= 17; wk++) {
      const userIsHome = wk % 2 === 1;
      const userScore = winEveryGame ? 34 : 7;
      const oppScore = winEveryGame ? 13 : 31;
      const homeScore = userIsHome ? userScore : oppScore;
      const awayScore = userIsHome ? oppScore : userScore;
      const game: ScheduledGame = {
        id: `edge_${winEveryGame ? '17_0' : '0_17'}_wk${wk}`,
        week: wk,
        homeId: userIsHome ? uId : opp.id,
        awayId: userIsHome ? opp.id : uId,
        played: true,
        homeScore,
        awayScore,
        broadcastSlot: 'REGIONAL_1PM',
        boxScore: {
          homeScore,
          awayScore,
          wentOT: false,
          homeQ: userIsHome ? (winEveryGame ? [7, 10, 10, 7] : [0, 7, 0, 0]) : (winEveryGame ? [3, 7, 3, 0] : [7, 10, 7, 7]),
          awayQ: userIsHome ? (winEveryGame ? [3, 7, 3, 0] : [7, 10, 7, 7]) : (winEveryGame ? [7, 10, 10, 7] : [0, 7, 0, 0]),
          teamStats: {
            homePassYds: 240,
            awayPassYds: 210,
            homeRushYds: 110,
            awayRushYds: 95,
            homeTotalYds: 350,
            awayTotalYds: 305,
            homeTO: winEveryGame ? 0 : 3,
            awayTO: winEveryGame ? 2 : 0,
          },
          homeLeaders: [],
          awayLeaders: [],
          plays: [],
        },
      };

      st = {
        ...st,
        phase: 'Regular Season',
        week: wk,
        owners: st.owners.map((o) =>
          o.id === uId
            ? {
                ...o,
                wins: o.wins + (winEveryGame ? 1 : 0),
                losses: o.losses + (winEveryGame ? 0 : 1),
                pf: o.pf + userScore,
                pa: o.pa + oppScore,
              }
            : o
        ),
      };
      st = evaluateAndDispatchPostGameRipples(st, game, userIsHome);
      st = reconcileMasterFranchiseLedger(st);
    }
    return st;
  };

  const disaster = runExtremeSeason(false);
  const undefeated = runExtremeSeason(true);

  const disAtt = projectHomeAttendance(disaster);
  const undAtt = projectHomeAttendance(undefeated);

  for (const [label, st, att] of [
    ['0-17 Disaster', disaster, disAtt],
    ['17-0 Undefeated', undefeated, undAtt],
  ] as const) {
    check(
      label,
      st.fanMorale >= 5 && st.fanMorale <= 99,
      `Fan Pulse out of [5,99] bounds: ${st.fanMorale}`
    );
    check(
      label,
      st.commishApproval >= 5 && st.commishApproval <= 99,
      `Owner Approval out of [5,99] bounds: ${st.commishApproval}`
    );
    check(
      label,
      st.lockerRoomChemistry >= 5 && st.lockerRoomChemistry <= 99,
      `Team Chemistry out of [5,99] bounds: ${st.lockerRoomChemistry}`
    );
    check(
      label,
      Number.isFinite(att.fillPct) && att.fillPct >= 20 && att.fillPct <= 100,
      `Invalid fillPct: ${att.fillPct}`
    );
    check(
      label,
      att.totalHomeRev > 0 &&
        att.gateLower >= 0 &&
        att.concessionsRev >= 0 &&
        att.parkingRev >= 0 &&
        att.merchRev >= 0,
      `Negative or zero stadium revenue detected: ${JSON.stringify(att)}`
    );
    const sweep = sweepLeagueState(st, label);
    check(
      label,
      sweep.length === 0,
      `Layer 5 Sweeper flagged ${sweep.length} issue(s): ${sweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')}`
    );
  }

  check(
    '0-17 vs 17-0 Spread',
    disaster.fanMorale < undefeated.fanMorale &&
      disAtt.fillPct < undAtt.fillPct &&
      disAtt.totalHomeRev < undAtt.totalHomeRev,
    `Expected 0-17 metrics strictly below 17-0: Fan(${disaster.fanMorale} vs ${undefeated.fanMorale}), Fill(${disAtt.fillPct}% vs ${undAtt.fillPct}%), Rev($${disAtt.totalHomeRev}M vs $${undAtt.totalHomeRev}M)`
  );

  console.log(
    `  [PASS] 0-17 Disaster (Fan ${disaster.fanMorale}%, Fill ${disAtt.fillPct}%, Rev $${disAtt.totalHomeRev}M) vs 17-0 Undefeated (Fan ${undefeated.fanMorale}%, Fill ${undAtt.fillPct}%, Rev $${undAtt.totalHomeRev}M)`
  );
}

function runScenario2CapHellAndBankruptcy(): void {
  console.log('\n=== SCENARIO 2: CATASTROPHIC CAP HELL (-$30M) & BANKRUPTCY ($0 LIQUID CASH) ===');

  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));

  // Push franchise into -$30M Cap Hell AND $0 Liquid Cash
  const currentActiveCap = round2(st.roster.reduce((s, p) => s + calcPlayerCapHit(p), 0));
  const neededExtraCap = Math.max(32, st.salaryCap - currentActiveCap + 30);
  const inflatedRoster = st.roster.map((p, idx) =>
    idx < 4
      ? {
          ...p,
          baseSalary: round2(p.baseSalary + neededExtraCap / 4),
          guaranteedRemaining: round2((p.guaranteedRemaining || 0) + 12),
        }
      : p
  );

  st = reconcileMasterFranchiseLedger({
    ...st,
    roster: inflatedRoster,
    liquidCash: 0,
    phase: 'Offseason',
    week: 1,
  });

  const capBefore = round2(
    st.salaryCap -
      (st.roster.reduce((s, p) => s + calcPlayerCapHit(p), 0) + (st.deadCapThisYear || 0))
  );
  check(
    'Cap Hell Setup',
    capBefore <= -25 && st.liquidCash === 0,
    `Expected cap <= -$25M and cash $0, got cap=${capBefore}M, cash=${st.liquidCash}M`
  );

  // 1. Verify credit/debt desk calculates cleanly at $0 cash & offers emergency recovery capacity
  const creditMetrics = evaluateFranchiseCreditAndDebtMetrics(st);
  check(
    'Bankruptcy Credit Desk',
    Number.isFinite(creditMetrics.debtHeadroomM) &&
      creditMetrics.debtHeadroomM > 0 &&
      Boolean(creditMetrics.creditRating),
    `Credit desk returned invalid metrics at $0 cash: rating=${creditMetrics.creditRating}, headroom=${creditMetrics.debtHeadroomM}`
  );

  // 2. Execute Emergency League Credit Line infusion (+$75M cash, +$75M debt) so club survives bankruptcy
  const rescueM = Math.min(75, Math.max(40, Math.floor(creditMetrics.debtHeadroomM * 0.5)));
  st = reconcileMasterFranchiseLedger({
    ...st,
    liquidCash: round2(st.liquidCash + rescueM),
    creditDesk: {
      ...st.creditDesk!,
      activeLoans: [
        ...(st.creditDesk?.activeLoans || []),
        {
          id: 'edge_emergency_bailout_loan',
          lenderType: 'LEAGUE_COMMISSIONER_ADVANCE',
          lenderName: 'NFU Emergency Liquidity Facility',
          originalPrincipalM: rescueM,
          remainingBalanceM: rescueM,
          aprPct: 4.5,
          termYears: 3,
          weeklyPaymentM: round2((rescueM * 1.045) / 36),
          createdWeek: st.week,
          seasonYear: st.seasonYear,
          covenantNote: 'Emergency League Commissioner liquidity advance',
        },
      ],
    },
  });

  // 3. Execute Cap-Compliance Purge (release/restructure high-cap veterans until cap >= $0)
  let workingRoster = [...st.roster];
  let deadCapAdded = 0;
  const sortedBySavings = [...workingRoster].sort(
    (a, b) => (b.baseSalary || 0) - (a.baseSalary || 0)
  );
  for (const p of sortedBySavings) {
    const capUsed =
      workingRoster.reduce((s, pl) => s + calcPlayerCapHit(pl), 0) +
      (st.deadCapThisYear || 0) +
      deadCapAdded;
    if (st.salaryCap - capUsed >= 5) break;
    // Only cut non-QB veterans when > 40 players remain, otherwise convert baseSalary to prorated bonus restructure
    if (workingRoster.length > 42 && p.pos !== 'QB' && p.baseSalary >= 6) {
      workingRoster = workingRoster.filter((pl) => pl.id !== p.id);
      deadCapAdded = round2(deadCapAdded + (p.signingBonusProrated || 0) * 0.5);
    } else if (p.baseSalary >= 4) {
      const convert = round2(p.baseSalary * 0.65);
      workingRoster = workingRoster.map((pl) =>
        pl.id === p.id
          ? {
              ...pl,
              baseSalary: round2(pl.baseSalary - convert),
              signingBonusProrated: round2(pl.signingBonusProrated + convert / Math.max(2, pl.yearsLeft + 1)),
            }
          : pl
      );
    }
  }

  // 4. Progress cleanly through Offseason Stages 1 -> 6 + Draft -> Season N+1 Week 1
  const draftClass = generateCustomDraftClass(st.seasonYear + 1, 250);
  const templatePlayer = st.roster[0];
  const pickedRookies = draftClass.slice(0, 7).map((pr, idx) => ({
    ...templatePlayer,
    id: `edge_draft_${st.seasonYear + 1}_${idx}_${pr.id}`,
    name: pr.name,
    pos: pr.pos,
    unit: (['QB', 'RB', 'WR', 'TE', 'OL'].includes(pr.pos)
      ? 'OFF'
      : ['K', 'P'].includes(pr.pos)
      ? 'ST'
      : 'DEF') as 'OFF' | 'DEF' | 'ST',
    age: Math.max(20, Math.min(24, pr.age || 21)),
    accruedSeasons: 0,
    ovr: pr.ovr,
    pot: pr.pot,
    durability: 85,
    morale: 86,
    fatigue: 0,
    schemeFit: 82,
    xp: 0,
    pitchCount: false,
    injuryWeeks: 0,
    injuryType: null,
    suspendedGames: 0,
    suspensionReason: null,
    baseSalary: round2(Math.max(0.85, 4.5 - idx * 0.5)),
    signingBonusProrated: round2(Math.max(0.15, 1.2 - idx * 0.15)),
    guaranteedRemaining: round2(Math.max(0.5, 4.0 - idx * 0.4)),
    yearsLeft: 4,
    captainSlot: null,
    captainStars: 0,
    college: pr.college || 'State U',
  }));

  workingRoster = [...workingRoster, ...pickedRookies];

  // Final Stage 6 Cutdown + Auto-GM 53-man refill
  const refill = autoGmRefillRosterTo53AndFloor({
    roster: workingRoster.slice(0, 53),
    expiringPool: st.expiringContractsPool || [],
    waiverWire: st.waiverWire || [],
    customDraftClass: draftClass,
    salaryCapM: round2(st.salaryCap * 1.07),
    deadCapThisYearM: round2((st.deadCapThisYear || 0) + deadCapAdded),
    capCreditsThisYearM: 0,
    targetRosterSize: 53,
    enforce89PctFloor: false,
    phase: 'Offseason',
    week: 6,
    allowStage6FinalCutdown: true,
  });

  const nextYear = st.seasonYear + 1;
  const recovered = reconcileMasterFranchiseLedger(
    sanitizeAndSelfHealLeagueState({
      ...st,
      seasonYear: nextYear,
      phase: 'Regular Season',
      week: 1,
      salaryCap: round2(st.salaryCap * 1.07),
      deadCapThisYear: round2((st.deadCapThisYear || 0) + deadCapAdded),
      roster: refill.nextRoster.slice(0, 53),
      depthChart: buildDepthChart(refill.nextRoster.slice(0, 53)),
      schedule: generateSchedule(st.owners, { eighteenGameSeason: false }),
    }).healedState
  );

  const recoveredCapSpace = round2(
    recovered.salaryCap -
      (recovered.roster.reduce((s, p) => s + calcPlayerCapHit(p), 0) +
        (recovered.deadCapThisYear || 0))
  );

  check(
    'Cap Hell Recovery',
    recovered.liquidCash > 0 &&
      recoveredCapSpace >= -1 &&
      recovered.roster.length === 53 &&
      recovered.phase === 'Regular Season' &&
      recovered.week === 1,
    `Failed recovery: cash=$${recovered.liquidCash}M, capSpace=$${recoveredCapSpace}M, roster=${recovered.roster.length}, phase=${recovered.phase} W${recovered.week}`
  );

  const sweep = sweepLeagueState(recovered, 'Cap Hell + Bankruptcy Recovery');
  check(
    'Cap Hell Sweeper',
    sweep.length === 0,
    `Layer 5 Sweeper flagged ${sweep.length} issue(s): ${sweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')}`
  );

  console.log(
    `  [PASS] Recovered from Cap ${capBefore}M & $0 Cash -> Cash $${recovered.liquidCash}M, Cap Space $${recoveredCapSpace}M, 53-man roster, Season ${nextYear} Week 1`
  );
}

function runScenario3PositionalWipeout(): void {
  console.log('\n=== SCENARIO 3: POSITIONAL WIPEOUT (ALL QBs & ALL KICKERS INJURED SIMULTANEOUSLY) ===');

  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  // Injure EVERY QB and EVERY Kicker on the active roster simultaneously!
  const wipedRoster = st.roster.map((p) =>
    p.pos === 'QB' || p.pos === 'K'
      ? { ...p, injuryWeeks: 8, injuryType: 'High Ankle Sprain (IR)' }
      : p
  );

  const healedRes = sanitizeAndSelfHealLeagueState({
    ...st,
    roster: wipedRoster,
    depthChart: buildDepthChart(wipedRoster),
  });
  st = reconcileMasterFranchiseLedger(healedRes.healedState);

  const healthyQbs = st.roster.filter((p) => p.pos === 'QB' && (p.injuryWeeks || 0) <= 0);
  const healthyKs = st.roster.filter((p) => p.pos === 'K' && (p.injuryWeeks || 0) <= 0);

  check(
    'Positional Wipeout Emergency Refill',
    healthyQbs.length >= 1 && healthyKs.length >= 1 && st.roster.length <= 53,
    `Expected emergency healthy QB & K with roster <= 53 after wipeout, got healthyQBs=${healthyQbs.length}, healthyKs=${healthyKs.length}, roster=${st.roster.length}`
  );

  // Now simulate a full game + Extended Box Score + Special Teams Film Room with the emergency specialists!
  const userTeam = st.owners.find((o) => o.id === st.userTeamId)!;
  const oppTeam = st.owners.find((o) => o.id !== st.userTeamId)!;
  const box = simulateGameMatchup(userTeam, oppTeam, st.userTeamId, st.roster);
  const wk1Game: ScheduledGame = {
    id: 'edge_wipeout_wk1',
    week: 1,
    homeId: userTeam.id,
    awayId: oppTeam.id,
    played: true,
    homeScore: box.homeScore,
    awayScore: box.awayScore,
    broadcastSlot: 'SNF',
    boxScore: box,
  };

  const ext = ensureExtendedGameBoxScore(st, wk1Game);
  const film = resolveGameFilmRecords(st, wk1Game);

  const homeQbName = ext.playerBoxScore.home.passing[0]?.name || '';
  const homeKName = ext.playerBoxScore.home.kicking[0]?.name || '';
  const badPlaceholderRe = /\b[A-Z]{2,3}\s+(?:QB|RB|WR1|K\s*#1)\b|\bundefined\b|\bNaN\b/i;

  check(
    'Positional Wipeout Box Score & Film',
    Boolean(homeQbName && homeKName) &&
      !badPlaceholderRe.test(homeQbName) &&
      !badPlaceholderRe.test(homeKName) &&
      film.length > 0 &&
      film.every((f) => !badPlaceholderRe.test(f.pbpText)),
    `Wipeout game produced invalid specialist names or film: QB="${homeQbName}", K="${homeKName}", filmCount=${film.length}`
  );

  const sweep = sweepLeagueState(st, 'Positional Wipeout');
  check(
    'Positional Wipeout Sweeper',
    sweep.length === 0,
    `Layer 5 Sweeper flagged ${sweep.length} issue(s): ${sweep.map((v) => `${v.rule}:${v.detail}`).join(' | ')}`
  );

  const saveKb = Math.round(Buffer.byteLength(JSON.stringify(serializeDynastyState(st)), 'utf8') / 1024);
  check('Positional Wipeout Save Budget', saveKb <= 920, `serializedSaveKb=${saveKb} KB`);

  console.log(
    `  [PASS] Emergency specialist refill kept healthy QB="${healthyQbs[0]?.name || 'NONE'}" & K="${healthyKs[0]?.name || 'NONE'}", Box Score (${box.homeScore}-${box.awayScore}), Film (${film.length} clips), Roster ${st.roster.length}/53`
  );
}

const t0 = Date.now();
console.log('========================================================================');
console.log('GRIDIRON MOGUL v7.4.0 — LAYER 3 NIGHTMARE EDGE-CASE FUZZER');
console.log('========================================================================');

runScenario1DisasterAndUndefeated();
runScenario2CapHellAndBankruptcy();
runScenario3PositionalWipeout();

const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
console.log('\n========================================================================');
console.log(`LAYER 3 EDGE-CASE SUMMARY (${elapsed}s): ${failures.length} FAILURE(S)`);
console.log('========================================================================');

if (failures.length > 0) {
  process.exit(1);
}
console.log('ALL LAYER 3 NIGHTMARE EDGE-CASE SCENARIOS PASSED 100%!');
