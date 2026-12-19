/**
 * Gridiron Mogul v7.1.1 — Headless Simulation Invariant & Deep Domain Fuzz Test Suite (`npm run test:sim`)
 *
 * Layer 2 + Layer 3 Automated QA:
 *  - Part 1: 9 Forced User Playoff Elimination & Live Gamecast Commit scenarios
 *  - Part 2: 50 Full Randomized Seasons (Standings W-L-T/PF/PA, Playoff Bracket, Master Ledger, Calendar, Save Size)
 *  - Part 3: Deep Roster & Depth Chart Integrity (53-man, positional minimums, zero missing starters, zero NaN, cap compliance, 32-team 5-season stress)
 *  - Part 4: Player Personality, Morale, RPG Consequences, Owner Live Vantage Point & Press Podium Bounds (0-100)
 *  - Part 5: Trade (Pre/Post-June 1 + Salary Retention) & Free Agency 1:1 Master Ledger Cap/Dead-Money/Cash Math
 *  - Part 6: Multi-Season End-to-End 6-Stage Offseason Progression (Staff -> Re-Signing -> Combine -> FA -> 7-Rd Draft -> 53-Man Cutdown -> Season N+1 Wk 1)
 */

import {
  advancePlayoffRoundPure,
  applyAnnualPlayerAndStaffAgingCurve,
  applyByeWeekFocusOnAdvance,
  auditMasterLedgerSixBookParity,
  auditStateHealth,
  autoGmRefillRosterTo53AndFloor,
  buildCivicDisruptionEvent,
  buildDepthChart,
  buildExpiringContractPoolFromPlayers,
  buildInitialExecutiveAssistantState,
  buildInitialExecutiveSummitState,
  buildInitialFiveWayApproval,
  buildMayorsWelcomeLetterInboxMessage,
  buildPlayoffBracket,
  buildRpgDialogueContext,
  buildStageSyncedDashboardMediaPulse,
  buildTeamDraftPicks,
  buildUnderlyingStaffCarouselAlerts,
  buildWeeklyChiefOfStaffFinancialBrief,
  buildWeeklyGmPostGameBrief,
  buildWeeklyPlayerMediaRequests,
  buildWeeklyPressConferenceState,
  BYE_WEEK_FOCUS_META,
  calcPlayerCapHit,
  clamp,
  commitGamecastResultToSeason,
  computeStaffDepartmentLeagueRankings,
  computeStaffHeaderMetrics,
  computeUserTeamRatings,
  createNewLeagueState,
  deduplicateOffseasonRosterAndExpiring,
  dispatchMasterLedgerTransaction,
  enforceStaffPoachingAntiTamperingWindow,
  evaluateCoachReport,
  evaluateRelocationMarketUnlock,
  evaluateTradeProposal,
  executeDelegatedBriefingOnLedger,
  executeRpgAndDelegationConsequences,
  extractDisplaySurname,
  formatCanonicalCalendarLabel,
  generateCustomDraftClass,
  generateSchedule,
  getActiveStaffPoachThreats,
  getMaxRosterLimitForPhase,
  getOwnerDialogueName,
  getSuperAgentNegotiationModifier,
  getTabNotifications,
  getTargetRegularSeasonConfig,
  getUserScheduledByeWeek,
  isStaffPoachingCarouselWindowOpen,
  isUserTeamOnByeWeek,
  isVenueInGoodStanding,
  maybeTriggerAnnualCivicDisruption,
  OFFSEASON_6_STAGES_META,
  parseAndHydrateGameSave,
  PODIUM_MOOD_CATALOG,
  projectHomeAttendance,
  reconcileMasterFranchiseLedger,
  resolveLiveChiefOfStaffName,
  resolveMetroCityName,
  round2,
  runMultiSeasonDynastyStressAudit,
  runRpgAndButtonStateDeltaAudit,
  serializeDynastyState,
  signFranchiseDeedAndArchiveMayorWelcome,
  simulateGameMatchup,
  splitFootballScoreIntoQuarters,
} from '../src/engine';
import { resolveGameFilmRecords } from '../src/broadcastFilmEngine';
import { isUserReigningChampion } from '../src/narrative42Engine';
import {
  applyGamecastVipRpgResolution,
  buildGamecastVipRpgEvents,
  resolveChiefOfStaffName,
} from '../src/gamecastVipRpg';
import {
  computeCoachAlignmentPct,
  dispatchWorldEvent,
  evaluateAndDispatchPostGameRipples,
  executeSecretRivalMayorMeeting,
  resolveCivicDisruptionEvent,
} from '../src/worldRippleEngine';
import {
  applySocialWebNegotiationRipple,
  computeCashPayoutDiminishingMultiplier,
  computeNpcLeverageProfile,
  computeWinningCuresAllValve,
  decayReputationScarsOnWeekAdvance,
  evaluateExpiredPromisesForScars,
  evaluateStage2NegotiationBalance,
  getActiveReputationScarModifiers,
  offsetReputationScarOnKeptPromise,
} from '../src/rpgBalanceEngine';
import {
  AI_POSITION_LIMITS,
  computeCalibratedTeamBoxStats,
  computeCoachingAndSchemeFitModifier,
  computeStadiumWeatherImpact,
  computeU25DevelopmentMultiplier,
  enforceAiTeamRosterAndCapSanity,
  getPositionAgingWindow,
  promoteBackupsForInjuredStarters,
} from '../src/simBalanceEngine';
import {
  compute32TeamDraftRecapAndGrades,
  mergeUnsignedRookiesIntoFreeAgencyPool,
  reconcileRevolvingTradeHotlineOffers,
} from '../src/draftRecapEngine';
import { isPlayerSelfRepresented } from '../src/engine';
import { DEFAULT_SCENE_ASSET_URLS } from '../src/brandAssetsStore';
import fs from 'node:fs';
import path from 'node:path';
import { migrateSaveState } from '../src/saveMigration';
import { sweepLeagueState } from './qa-sweeper';
import type {
  FranchiseOwner,
  GamecastCompletedOverride,
  LeagueState,
  Player,
  PodiumSpeakerId,
  PressConferenceMoodId,
  RpgNpcTarget,
} from '../src/types';

interface SimFailure {
  part: string;
  message: string;
}

const failures: SimFailure[] = [];

function checkInvariant(part: string, condition: boolean, message: string): boolean {
  if (!condition) {
    failures.push({ part, message });
    console.error(`  [FAIL][${part}] ${message}`);
    return false;
  }
  return true;
}

function assertInvariant(condition: boolean, message: string, part = 'CORE'): void {
  if (!condition) {
    failures.push({ part, message });
    console.error(`\n[SIM INVARIANT FAILURE][${part}] ${message}`);
  }
}

function simulateFullRegularSeason(initial: LeagueState): LeagueState {
  let state = initial;
  const totalWeeks = state.schedule.length;

  for (let w = 0; w < totalWeeks; w++) {
    const weekNum = w + 1;
    state = { ...state, phase: 'Regular Season', week: weekNum };

    // Invariant D: Regular Season canonical label never leaks Playoffs / Offseason
    const regLabel = formatCanonicalCalendarLabel(state);
    assertInvariant(
      regLabel.includes(`Week ${weekNum}`) && !/Playoffs|Divisional|Wild Card|Offseason/i.test(regLabel),
      `Stale calendar label during Regular Season week ${weekNum}: "${regLabel}"`,
      'CALENDAR'
    );

    const teamMap = new Map(state.owners.map((o) => [o.id, { ...o }]));
    const updatedWeek = state.schedule[w].map((g) => {
      const home = teamMap.get(g.homeId)!;
      const away = teamMap.get(g.awayId)!;
      const box = simulateGameMatchup(home, away, state.userTeamId, state.roster);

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

      return {
        ...g,
        played: true,
        homeScore: box.homeScore,
        awayScore: box.awayScore,
        boxScore: box,
      };
    });

    const nextSchedule = state.schedule.map((wk, idx) => (idx === w ? updatedWeek : wk));
    state = {
      ...state,
      schedule: nextSchedule,
      owners: state.owners.map((o) => teamMap.get(o.id) || o),
    };
  }

  // Invariant B: Exact Standings W-L-T / PF / PA parity against actual played games
  const tally = new Map<string, { w: number; l: number; t: number; pf: number; pa: number }>();
  state.owners.forEach((o) => tally.set(o.id, { w: 0, l: 0, t: 0, pf: 0, pa: 0 }));

  for (const weekGames of state.schedule) {
    for (const g of weekGames) {
      assertInvariant(g.played, `Game ${g.id} remained unplayed after regular season!`, 'STANDINGS');
      const h = tally.get(g.homeId)!;
      const a = tally.get(g.awayId)!;
      h.pf += g.homeScore;
      h.pa += g.awayScore;
      a.pf += g.awayScore;
      a.pa += g.homeScore;
      if (g.homeScore > g.awayScore) {
        h.w += 1;
        a.l += 1;
      } else if (g.awayScore > g.homeScore) {
        a.w += 1;
        h.l += 1;
      } else {
        h.t += 1;
        a.t += 1;
      }
    }
  }

  for (const owner of state.owners) {
    const exp = tally.get(owner.id)!;
    assertInvariant(
      owner.wins === exp.w &&
        owner.losses === exp.l &&
        (owner.ties || 0) === exp.t &&
        owner.pf === exp.pf &&
        owner.pa === exp.pa,
      `Standings drift for ${owner.abbr}: owner=${owner.wins}-${owner.losses}-${owner.ties || 0} (${owner.pf}/${owner.pa}) vs played=${exp.w}-${exp.l}-${exp.t} (${exp.pf}/${exp.pa})`,
      'STANDINGS'
    );
  }

  return state;
}

function verifyPlayoffBracketIntegrity(
  state: LeagueState,
  eliminatedTeams: Set<string>,
  seasonLabel: string
): void {
  const po = state.playoffs;
  if (!checkInvariant('PLAYOFFS', Boolean(po), `${seasonLabel}: missing playoffs object`)) return;
  const games = po!.games;

  for (const g of games) {
    if (g.played) {
      assertInvariant(
        g.homeScore !== g.awayScore,
        `${seasonLabel}: playoff tie detected in ${g.id} (${g.homeScore}-${g.awayScore})`,
        'PLAYOFFS'
      );
      const expectedWinner = g.homeScore > g.awayScore ? g.homeId : g.awayId;
      assertInvariant(
        g.winnerId === expectedWinner,
        `${seasonLabel}: winnerId mismatch in ${g.id} (got ${g.winnerId}, expected ${expectedWinner})`,
        'PLAYOFFS'
      );
      const loserId = g.winnerId === g.homeId ? g.awayId : g.homeId;
      eliminatedTeams.add(loserId);
    } else {
      assertInvariant(
        !eliminatedTeams.has(g.homeId) && !eliminatedTeams.has(g.awayId),
        `${seasonLabel}: ELIMINATED TEAM RE-INJECTED into ${g.round} (${g.id}: ${g.awayId} @ ${g.homeId})`,
        'PLAYOFFS'
      );
    }
  }

  if (eliminatedTeams.has(state.userTeamId)) {
    assertInvariant(
      po!.championId !== state.userTeamId,
      `${seasonLabel}: eliminated user team was crowned championId!`,
      'PLAYOFFS'
    );
    assertInvariant(
      !isUserReigningChampion(state),
      `${seasonLabel}: isUserReigningChampion returned true for eliminated user team!`,
      'PLAYOFFS'
    );
    const pulse = buildStageSyncedDashboardMediaPulse(state, state.roster[0], null);
    assertInvariant(
      !/WORLD CHAMPIONS|Gridiron Bowl Champions/i.test(pulse.playerPostText) &&
        !/Gridiron Bowl Champions/i.test(pulse.radioQuoteText),
      `${seasonLabel}: false championship media/social pulse leaked for eliminated team: "${pulse.playerPostText}"`,
      'PLAYOFFS'
    );
  }
}

function runForcedUserPlayoffScenario(
  scenarioName: string,
  forcedUserLossRound: 1 | 2 | 3 | 4 | 'WIN_ALL',
  viaGamecastCommit: boolean
): void {
  let state = createNewLeagueState();
  state = simulateFullRegularSeason(state);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId)!;
  const userConf = userTeam.conf;
  const confPeers = state.owners
    .filter((o) => o.conf === userConf && o.id !== state.userTeamId)
    .sort((a, b) => b.wins - a.wins || b.pf - a.pf);
  const topSeedWins = confPeers[0]?.wins ?? 13;
  state = {
    ...state,
    owners: state.owners.map((o) =>
      o.id === state.userTeamId
        ? { ...o, wins: topSeedWins, losses: Math.max(0, 17 - topSeedWins), pf: (confPeers[0]?.pf ?? 400) - 1 }
        : o.id === confPeers[0]?.id
        ? { ...o, wins: Math.min(17, topSeedWins + 1), losses: Math.max(0, 16 - topSeedWins) }
        : o
    ),
  };

  const bracket = buildPlayoffBracket(state.owners, state.userTeamId, false);
  state = {
    ...state,
    phase: 'Playoffs',
    week: 1,
    playoffRound: 1,
    isReigningChampion: true,
    playoffs: bracket,
  };

  const eliminated = new Set<string>();
  const roundNamesExpected = ['', 'Wild Card', 'Divisional', 'Conference', 'Gridiron Bowl'];

  for (let round = 1; round <= 4; round++) {
    const label = formatCanonicalCalendarLabel(state);
    assertInvariant(
      label.includes(roundNamesExpected[round]) && !/Regular Season|Week \d+/i.test(label),
      `${scenarioName} Rd ${round}: invalid playoff label "${label}"`,
      'PLAYOFFS'
    );

    const userMatch = state.playoffs!.games.find(
      (g) => !g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
    );

    if (forcedUserLossRound !== 'WIN_ALL' && round > forcedUserLossRound) {
      assertInvariant(
        !userMatch,
        `${scenarioName}: user lost in Round ${forcedUserLossRound} yet appeared in Round ${round}!`,
        'PLAYOFFS'
      );
    }

    let override: GamecastCompletedOverride | null = null;
    if (userMatch) {
      const shouldLose = forcedUserLossRound !== 'WIN_ALL' && round === forcedUserLossRound;
      override = {
        fromGamecast: true,
        gameId: userMatch.id,
        userScore: shouldLose ? 17 : 31,
        oppScore: shouldLose ? 28 : 20,
        userYards: shouldLose ? 265 : 412,
        oppYards: shouldLose ? 388 : 295,
        wentOT: false,
      };
      if (viaGamecastCommit) {
        state = commitGamecastResultToSeason(state, override);
        const committedGame = state.playoffs!.games.find((g) => g.id === userMatch.id)!;
        assertInvariant(committedGame.played, `${scenarioName}: commitGamecast did not mark ${userMatch.id} played`, 'PLAYOFFS');
        if (shouldLose) {
          assertInvariant(
            committedGame.winnerId !== state.userTeamId,
            `${scenarioName}: commitGamecast gave win to losing user in ${userMatch.id}`,
            'PLAYOFFS'
          );
        }
        override = null;
      }
    }

    state = advancePlayoffRoundPure(state, override);
    verifyPlayoffBracketIntegrity(state, eliminated, `${scenarioName} Rd ${round}`);
  }

  const champId = state.playoffs?.championId;
  assertInvariant(Boolean(champId), `${scenarioName}: no champion crowned after Round 4`, 'PLAYOFFS');
  assertInvariant(
    !eliminated.has(champId!),
    `${scenarioName}: eliminated team ${champId} was crowned Gridiron Bowl Champion!`,
    'PLAYOFFS'
  );

  if (forcedUserLossRound === 'WIN_ALL') {
    assertInvariant(champId === state.userTeamId, `${scenarioName}: WIN_ALL user was not crowned champion!`, 'PLAYOFFS');
    assertInvariant(state.isReigningChampion === true, `${scenarioName}: WIN_ALL isReigningChampion not true!`, 'PLAYOFFS');
  } else {
    assertInvariant(
      champId !== state.userTeamId,
      `${scenarioName}: user who lost in Round ${forcedUserLossRound} was crowned champion!`,
      'PLAYOFFS'
    );
    assertInvariant(
      state.isReigningChampion === false,
      `${scenarioName}: stale isReigningChampion stayed true after losing in Round ${forcedUserLossRound}!`,
      'PLAYOFFS'
    );
    assertInvariant(
      state.lastSeasonSummary?.playoffFinish !== 'GRIDIRON_BOWL_CHAMPION',
      `${scenarioName}: lastSeasonSummary falsely says GRIDIRON_BOWL_CHAMPION!`,
      'PLAYOFFS'
    );
  }
}

// ============================================================================
// LAYER 3 PART 3: ROSTER & DEPTH CHART INTEGRITY (ALL 32 TEAMS)
// ============================================================================
const POSITIONAL_MINIMUMS: Record<string, number> = {
  QB: 1,
  RB: 1,
  WR: 3,
  TE: 1,
  OL: 5,
  DL: 4,
  LB: 3,
  CB: 3,
  S: 2,
  K: 1,
  P: 1,
};

function verifyTeamRosterAndDepthChart(
  roster: Player[],
  teamLabel: string,
  requireActive53: boolean,
  partTag: string
): void {
  if (requireActive53) {
    checkInvariant(
      partTag,
      roster.length === 53,
      `${teamLabel}: expected 53-man active roster, got ${roster.length}`
    );
  } else {
    checkInvariant(
      partTag,
      roster.length > 0 && roster.length <= 90,
      `${teamLabel}: offseason roster size ${roster.length} out of valid bounds (1..90)`
    );
  }

  // Zero duplicate IDs & zero NaN/undefined numeric fields
  const seenIds = new Set<string>();
  const posCounts: Record<string, number> = {};
  for (const p of roster) {
    checkInvariant(partTag, Boolean(p.id) && !seenIds.has(p.id), `${teamLabel}: duplicate or empty player ID "${p.id}" (${p.name})`);
    seenIds.add(p.id);
    posCounts[p.pos] = (posCounts[p.pos] || 0) + 1;

    const nums: [string, unknown][] = [
      ['ovr', p.ovr],
      ['pot', p.pot],
      ['age', p.age],
      ['morale', p.morale],
      ['durability', p.durability],
      ['schemeFit', p.schemeFit],
      ['baseSalary', p.baseSalary],
      ['signingBonusProrated', p.signingBonusProrated],
    ];
    for (const [field, val] of nums) {
      checkInvariant(
        partTag,
        typeof val === 'number' && Number.isFinite(val),
        `${teamLabel} player ${p.name} (${p.pos}) has invalid ${field}=${String(val)}`
      );
    }
    checkInvariant(
      partTag,
      p.ovr >= 40 && p.ovr <= 99 && p.pot >= 40 && p.pot <= 99,
      `${teamLabel} player ${p.name} OVR/POT out of range: ${p.ovr}/${p.pot}`
    );
    checkInvariant(
      partTag,
      p.morale >= 0 && p.morale <= 100,
      `${teamLabel} player ${p.name} morale out of [0,100]: ${p.morale}`
    );
  }

  // Positional minimums & zero missing depth chart starters when on active 53-man roster
  if (requireActive53) {
    for (const [pos, minCount] of Object.entries(POSITIONAL_MINIMUMS)) {
      const actual = posCounts[pos] || 0;
      checkInvariant(
        partTag,
        actual >= minCount,
        `${teamLabel}: positional minimum violation for ${pos} (have ${actual}, need >= ${minCount})`
      );
    }

    const depth = buildDepthChart(roster);
    checkInvariant(
      partTag,
      depth.length === 26,
      `${teamLabel}: expected 26 depth chart slots, got ${depth.length}`
    );
    for (const slot of depth) {
      checkInvariant(
        partTag,
        Boolean(slot.string1Id) && seenIds.has(slot.string1Id!),
        `${teamLabel}: depth chart slot ${slot.slotId} (${slot.label}) has missing or ghost starter string1Id=${String(slot.string1Id)}`
      );
      if (slot.string2Id) {
        checkInvariant(
          partTag,
          seenIds.has(slot.string2Id),
          `${teamLabel}: depth chart slot ${slot.slotId} has ghost string2Id=${slot.string2Id}`
        );
      }
      if (slot.string3Id) {
        checkInvariant(
          partTag,
          seenIds.has(slot.string3Id),
          `${teamLabel}: depth chart slot ${slot.slotId} has ghost string3Id=${slot.string3Id}`
        );
      }
    }
  }
}

function runLayer3RosterAndDepthAudit(): void {
  const part = 'L3_ROSTER_DEPTH';
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));

  // Audit user team active 53-man roster + depth chart
  verifyTeamRosterAndDepthChart(base.roster, `USER(${base.userTeamId})`, true, part);

  // Audit all 32 league rosters in allTeamsLeagueRosters (and rivalRoster fallback)
  let teamsAudited = 0;
  for (const owner of base.owners) {
    const org = base.allTeamsLeagueRosters?.[owner.id];
    const teamRoster = owner.id === base.userTeamId ? base.roster : org?.roster || owner.rivalRoster || [];
    teamsAudited += 1;
    // Active 53 check on full allTeamsLeagueRosters; if rivalRoster only has subset, flag it!
    const hasFullOrgRoster = owner.id === base.userTeamId || Boolean(org?.roster?.length);
    verifyTeamRosterAndDepthChart(teamRoster, `${owner.abbr}(${owner.id})`, hasFullOrgRoster, part);

    // Cap compliance check per team
    checkInvariant(
      part,
      typeof owner.capSpaceM === 'number' && Number.isFinite(owner.capSpaceM),
      `${owner.abbr}: non-finite capSpaceM=${String(owner.capSpaceM)}`
    );
    checkInvariant(
      part,
      owner.capSpaceM >= -25 && owner.capSpaceM <= 260,
      `${owner.abbr}: out-of-range capSpaceM=${owner.capSpaceM}M`
    );
  }
  checkInvariant(part, teamsAudited === 32, `Expected 32 active teams audited, got ${teamsAudited}`);

  // Health + 6-Book parity + 5-season 32-team dynasty stress audit
  const health = auditStateHealth(base);
  checkInvariant(part, health.isHealthy, `auditStateHealth failed: ${health.nanOrNullIssues.join('; ')}`);
  const parity = auditMasterLedgerSixBookParity(base);
  checkInvariant(part, parity.allParityPassed, `6-Book parity failed on fresh state: ${parity.details.join('; ')}`);

  const stress5 = runMultiSeasonDynastyStressAudit(base, 5);
  checkInvariant(
    part,
    stress5.passed,
    `5-Season 32-Team Dynasty Stress Audit failed: ${stress5.issues.join('; ')}`
  );
  console.log(
    `✓ Part 3 PASS (Layer 3a): ${teamsAudited}/32 Teams Roster & Depth Chart Integrity + 5-Season Stress (${stress5.summary})`
  );
}

// ============================================================================
// LAYER 3 PART 4: PERSONALITY, MORALE, RPG, VANTAGE POINT & PRESS PODIUM
// ============================================================================
function verifyBoundsAndHealth(state: LeagueState, label: string, part: string): void {
  const health = auditStateHealth(state);
  checkInvariant(part, health.isHealthy, `${label}: auditStateHealth issues: ${health.nanOrNullIssues.join('; ')}`);

  const check0100 = (name: string, val: unknown) => {
    checkInvariant(
      part,
      typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 100,
      `${label}: ${name} out of [0,100] -> ${String(val)}`
    );
  };

  check0100('fanMorale', state.fanMorale);
  check0100('lockerRoomChemistry', state.lockerRoomChemistry);
  check0100('commishApproval', state.commishApproval);
  if (state.cityHall) check0100('cityHall.mayorApproval', state.cityHall.mayorApproval);
  if (state.fiveWayApproval) {
    check0100('fiveWayApproval.ownerTrust', state.fiveWayApproval.ownerTrust);
    check0100('fiveWayApproval.lockerRoomApproval', state.fiveWayApproval.lockerRoomApproval);
    check0100('fiveWayApproval.coachingStaffApproval', state.fiveWayApproval.coachingStaffApproval);
    check0100('fiveWayApproval.mediaApproval', state.fiveWayApproval.mediaApproval);
    check0100('fiveWayApproval.fanPulse', state.fiveWayApproval.fanPulse);
  }
  for (const p of state.roster) {
    check0100(`roster[${p.name}].morale`, p.morale);
  }
  const hc = state.staff.find((s) => s.id === 'hc');
  if (hc && typeof hc.ownerRelationship === 'number') {
    checkInvariant(
      part,
      Number.isFinite(hc.ownerRelationship) && hc.ownerRelationship >= -100 && hc.ownerRelationship <= 100,
      `${label}: HC ownerRelationship out of [-100,100] -> ${hc.ownerRelationship}`
    );
  }
}

function applyVantagePointPure(
  prev: LeagueState,
  vantageId: 'LUXURY_BOX' | 'SIDELINES' | 'PRESS_BOX' | 'TUNNEL_LOCKER',
  quarterKey: string
): LeagueState {
  const usedMap = (prev.activeFlags as Record<string, unknown> | undefined) || {};
  const guardKey = `vantage_${quarterKey}`;
  if (usedMap[guardKey]) return prev;
  const nextFlags = { ...prev.activeFlags, [guardKey]: true };
  if (vantageId === 'LUXURY_BOX') {
    return reconcileMasterFranchiseLedger({
      ...prev,
      activeFlags: nextFlags,
      fanMorale: clamp((prev.fanMorale ?? 72) + 2, 0, 100),
      cityHall: {
        ...prev.cityHall,
        mayorApproval: clamp((prev.cityHall?.mayorApproval ?? 65) + 4, 0, 100),
      },
    });
  }
  if (vantageId === 'SIDELINES') {
    return reconcileMasterFranchiseLedger({
      ...prev,
      activeFlags: nextFlags,
      roster: prev.roster.map((p) => ({ ...p, morale: clamp((p.morale ?? 75) + 4, 0, 100) })),
      staff: prev.staff.map((s) =>
        s.id === 'hc' ? { ...s, ownerRelationship: clamp((s.ownerRelationship ?? 60) - 3, -100, 100) } : s
      ),
    });
  }
  if (vantageId === 'PRESS_BOX') {
    return reconcileMasterFranchiseLedger({
      ...prev,
      activeFlags: nextFlags,
      fanMorale: clamp((prev.fanMorale ?? 72) + 5, 0, 100),
      commishApproval: clamp((prev.commishApproval ?? 70) + 2, 0, 100),
    });
  }
  return reconcileMasterFranchiseLedger({
    ...prev,
    activeFlags: nextFlags,
    lockerRoomChemistry: clamp((prev.lockerRoomChemistry ?? 75) + 5, 0, 100),
    roster: prev.roster.map((p) => ({ ...p, morale: clamp((p.morale ?? 75) + 3, 0, 100) })),
  });
}

function applyPressPodiumPure(
  prev: LeagueState,
  speaker: PodiumSpeakerId,
  mood: PressConferenceMoodId
): LeagueState {
  const userTeam = prev.owners.find((o) => o.id === prev.userTeamId) || prev.owners[0];
  const pc = {
    ...(prev.pressConference || buildWeeklyPressConferenceState(prev.week, userTeam.city, userTeam.name)),
    speaker,
    mood,
  };
  let cashDelta = 0;
  let fanDelta = 0;
  let mediaDelta = 0;
  let lockerDelta = 0;
  let coachRelDelta = 0;

  if (speaker === 'OWNER') {
    fanDelta += 3;
    coachRelDelta -= 2;
  } else if (speaker === 'CEO' || speaker === 'PRESIDENT') {
    mediaDelta += 6;
    fanDelta += 4;
    coachRelDelta += 5;
  } else if (speaker === 'GM') {
    mediaDelta += 3;
    coachRelDelta += 4;
  } else {
    coachRelDelta += 6;
    lockerDelta += 2;
  }

  if (mood === 'CALM_FOCUSED') {
    mediaDelta += 4;
    lockerDelta += 3;
  } else if (mood === 'HAPPY_ENTHUSIASTIC') {
    fanDelta += 7;
    lockerDelta += 5;
    mediaDelta += 3;
  } else if (mood === 'DISAPPOINTED_ACCOUNTABLE') {
    fanDelta += 6;
    mediaDelta += 5;
    coachRelDelta += 3;
  } else if (mood === 'FIERY_CHALLENGE') {
    lockerDelta += 4;
    mediaDelta += 2;
  } else if (mood === 'PROTECTIVE_SHIELD') {
    lockerDelta += 12;
    mediaDelta -= 5;
  } else if (mood === 'DEFIANT_ATTACK') {
    fanDelta += 10;
    mediaDelta -= 18;
    cashDelta = -0.05;
  }

  const curApp = prev.fiveWayApproval || buildInitialFiveWayApproval();
  return reconcileMasterFranchiseLedger({
    ...prev,
    liquidCash: round2(prev.liquidCash + cashDelta),
    fanMorale: clamp(prev.fanMorale + fanDelta, 15, 100),
    lockerRoomChemistry: clamp(prev.lockerRoomChemistry + Math.round(lockerDelta * 0.5), 15, 100),
    fiveWayApproval: {
      ownerTrust: clamp(
        curApp.ownerTrust + (speaker === 'GM' || speaker === 'CEO' || speaker === 'PRESIDENT' ? 4 : 2),
        15,
        100
      ),
      lockerRoomApproval: clamp(curApp.lockerRoomApproval + lockerDelta, 15, 100),
      coachingStaffApproval: clamp(curApp.coachingStaffApproval + coachRelDelta, 15, 100),
      mediaApproval: clamp(curApp.mediaApproval + mediaDelta, 10, 100),
      fanPulse: clamp(curApp.fanPulse + fanDelta, 15, 100),
    },
    pressConference: { ...pc, completedThisWeek: true },
  });
}

function runLayer3RpgMoraleAndPodiumAudit(): void {
  const part = 'L3_RPG_MORALE';
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));

  // 1. All 8 Master Ledger RPG transaction types via engine delta audit
  const deltaAudit = runRpgAndButtonStateDeltaAudit(st);
  checkInvariant(
    part,
    deltaAudit.allPassed,
    `runRpgAndButtonStateDeltaAudit failed: ${deltaAudit.details.filter((d) => d.includes('FAIL')).join('; ')}`
  );

  // 2. Sequential RPG executions across multiple simulated weeks
  const rpgTopics = [
    'CEO_STADIUM_NAMING_RIGHTS',
    'CEO_PRACTICE_FACILITY_UPGRADE',
    'CEO_DEBT_AND_CREDIT_REFINANCE',
    'MAYOR_STADIUM_LEASE_AND_BONDS',
    'GM_CBA_FLOOR_COMPLIANCE',
    'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
    'HC_GAMEPLAN_AND_SCHEME_SYNC',
  ];
  for (let i = 0; i < rpgTopics.length; i++) {
    st = { ...st, week: i + 1 };
    const res = executeRpgAndDelegationConsequences(st, rpgTopics[i], 'stage1_commit');
    st = reconcileMasterFranchiseLedger(res.nextState);
    verifyBoundsAndHealth(st, `RPG[${rpgTopics[i]}]`, part);
    const ledgerCheck = auditMasterLedgerSixBookParity(st);
    checkInvariant(
      part,
      ledgerCheck.allParityPassed,
      `RPG[${rpgTopics[i]}]: 6-Book ledger parity broke: ${ledgerCheck.details.join('; ')}`
    );
  }

  // 3. Owner Live Vantage Point across Q1-Q4 + anti-spam guard verification
  const vantages: Array<{ id: 'LUXURY_BOX' | 'SIDELINES' | 'PRESS_BOX' | 'TUNNEL_LOCKER'; q: string }> = [
    { id: 'LUXURY_BOX', q: 'W1_Q1' },
    { id: 'SIDELINES', q: 'W1_Q2' },
    { id: 'PRESS_BOX', q: 'W1_Q3' },
    { id: 'TUNNEL_LOCKER', q: 'W1_Q4' },
  ];
  for (const v of vantages) {
    const beforeMayor = st.cityHall.mayorApproval;
    const beforeChem = st.lockerRoomChemistry;
    const beforeHcRel = st.staff.find((s) => s.id === 'hc')?.ownerRelationship ?? 60;
    st = applyVantagePointPure(st, v.id, v.q);
    verifyBoundsAndHealth(st, `Vantage[${v.id}]`, part);
    if (v.id === 'LUXURY_BOX') {
      checkInvariant(part, st.cityHall.mayorApproval >= beforeMayor, `LUXURY_BOX did not boost/hold mayorApproval`);
    }
    if (v.id === 'SIDELINES') {
      const afterHcRel = st.staff.find((s) => s.id === 'hc')?.ownerRelationship ?? 60;
      checkInvariant(part, afterHcRel <= beforeHcRel, `SIDELINES should apply HC alignment friction`);
    }
    if (v.id === 'TUNNEL_LOCKER') {
      checkInvariant(part, st.lockerRoomChemistry >= beforeChem, `TUNNEL_LOCKER did not boost/hold chemistry`);
    }
    // Anti-spam guard: re-invoking same quarter must be a strict no-op
    const snapBeforeSpam = JSON.stringify({
      fanMorale: st.fanMorale,
      chem: st.lockerRoomChemistry,
      mayor: st.cityHall.mayorApproval,
    });
    const afterSpam = applyVantagePointPure(st, v.id, v.q);
    const snapAfterSpam = JSON.stringify({
      fanMorale: afterSpam.fanMorale,
      chem: afterSpam.lockerRoomChemistry,
      mayor: afterSpam.cityHall.mayorApproval,
    });
    checkInvariant(part, snapBeforeSpam === snapAfterSpam, `Vantage anti-spam guard failed for ${v.q}`);
  }

  // 4. Press Podium across all 6 moods & all 5 speakers + media interview requests
  const speakers: PodiumSpeakerId[] = ['OWNER', 'HC', 'GM', 'CEO', 'PRESIDENT'];
  const moods: PressConferenceMoodId[] = PODIUM_MOOD_CATALOG.map((m) => m.id);
  for (let i = 0; i < moods.length; i++) {
    const spk = speakers[i % speakers.length];
    const mood = moods[i];
    const beforeCash = st.liquidCash;
    st = applyPressPodiumPure(st, spk, mood);
    verifyBoundsAndHealth(st, `Podium[${spk}/${mood}]`, part);
    if (mood === 'DEFIANT_ATTACK') {
      checkInvariant(
        part,
        Math.abs(round2(beforeCash - st.liquidCash) - 0.05) < 0.005,
        `DEFIANT_ATTACK fine mismatch: cash ${beforeCash} -> ${st.liquidCash}`
      );
    }
  }

  // Verify weekly player media requests generation & personality fields exist cleanly
  const userCity = st.owners.find((o) => o.id === st.userTeamId)?.city || 'Metro';
  const reqs = buildWeeklyPlayerMediaRequests(st.roster, st.week, userCity);
  checkInvariant(part, reqs.length > 0, `buildWeeklyPlayerMediaRequests returned 0 requests`);
  for (const r of reqs) {
    checkInvariant(
      part,
      Number.isFinite(r.egoVolatility) && r.egoVolatility >= 0 && r.egoVolatility <= 100,
      `Media request ${r.playerName} has invalid egoVolatility=${r.egoVolatility}`
    );
  }

  // Verify TX_GM_HC_TURF_WAR & TX_GAMECAST_RED_PHONE via central bus
  st = dispatchMasterLedgerTransaction(st, 'TX_GM_HC_TURF_WAR', { turfWarChoice: 'OWNER_EXECUTIVE_COMPROMISE' }).nextState;
  verifyBoundsAndHealth(st, 'TX_GM_HC_TURF_WAR', part);
  st = dispatchMasterLedgerTransaction(st, 'TX_GAMECAST_RED_PHONE', { redPhoneDirective: 'FIERY_HALFTIME_SPEECH_BONUS' }).nextState;
  verifyBoundsAndHealth(st, 'TX_GAMECAST_RED_PHONE', part);

  // 5. Gamecast 3.0 (v7.2.6): VIP Suite Matchday RPG Alerts + Chief of Staff Auto-Resolve 1:1 Master Ledger Parity
  const vipEvents = buildGamecastVipRpgEvents(st, st.owners[1], st.owners[0]);
  const cosName = resolveChiefOfStaffName(st);
  const mayorEv = vipEvents.MAYOR_ARRIVAL;
  const sponsorEv = vipEvents.SPONSOR_CEO_AUDIENCE;
  const halftimeEv = vipEvents.HALFTIME_LOCKER_ROOM;
  const q4Ev = vipEvents.Q4_SIDELINE_CHECKIN;

  const cashBeforeMayor = st.liquidCash;
  const mayorBeforeRpg = st.cityHall.mayorApproval;
  st = applyGamecastVipRpgResolution(st, mayorEv, mayorEv.choices[0], null);
  verifyBoundsAndHealth(st, 'VIP_RPG[MAYOR_RED_CARPET]', part);
  const mayorParity = auditMasterLedgerSixBookParity(st);
  checkInvariant(
    part,
    Math.abs(round2(cashBeforeMayor - st.liquidCash) - 0.35) < 0.01 &&
      st.cityHall.mayorApproval >= Math.min(99, mayorBeforeRpg + 7) &&
      st.cityHall.mayorApproval <= 100 &&
      mayorParity.allParityPassed,
    `VIP_RPG[MAYOR_RED_CARPET] cash/mayor/ledger parity mismatch (cash=${cashBeforeMayor}->${st.liquidCash}, mayor=${mayorBeforeRpg}->${st.cityHall.mayorApproval}, parity=${mayorParity.allParityPassed}: ${mayorParity.details.join('; ')})`
  );

  const cashBeforeSponsor = st.liquidCash;
  st = applyGamecastVipRpgResolution(st, sponsorEv, sponsorEv.choices[0], null);
  verifyBoundsAndHealth(st, 'VIP_RPG[SPONSOR_BUYOUT]', part);
  checkInvariant(
    part,
    Math.abs(round2(st.liquidCash - cashBeforeSponsor) - 0.85) < 0.01 &&
      auditMasterLedgerSixBookParity(st).allParityPassed,
    `VIP_RPG[SPONSOR_BUYOUT] cash/ledger parity mismatch`
  );

  // Chief of Staff Auto-Resolve Safety Valve (Halftime & Q4)
  st = applyGamecastVipRpgResolution(st, halftimeEv, halftimeEv.autoResolveChoice, cosName);
  verifyBoundsAndHealth(st, 'VIP_RPG[HALFTIME_AUTO_RESOLVE]', part);
  st = applyGamecastVipRpgResolution(st, q4Ev, q4Ev.autoResolveChoice, cosName);
  verifyBoundsAndHealth(st, 'VIP_RPG[Q4_AUTO_RESOLVE]', part);
  checkInvariant(
    part,
    auditMasterLedgerSixBookParity(st).allParityPassed,
    `VIP_RPG auto-resolve 6-Book Master Ledger parity broke`
  );

  console.log(
    `✓ Part 4 PASS (Layer 3b): 8/8 RPG Bus Deltas + 7 Topics + 4 Quarter Vantage Points + 6 Podium Moods + VIP Suite RPG Alerts bounded [0,100]`
  );
}

// ============================================================================
// LAYER 3 PART 5: TRADE & FREE AGENCY 1:1 MASTER LEDGER CAP/DEAD-MONEY/CASH MATH
// ============================================================================
function runLayer3TradeAndFaCapMathAudit(): void {
  const part = 'L3_TRADE_FA_CAP';
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));

  // --- 5A. Trade Cap / Dead Money / Cash 1:1 Parity (Pre-June 1 + Salary Retention & Post-June 1) ---
  const rival = st.owners.find((o) => o.id !== st.userTeamId && (o.rivalRoster?.length || 0) > 0 && (o.rivalPicks?.length || 0) > 0)!;
  checkInvariant(part, Boolean(rival), 'Could not find a rival team with roster & picks for trade test');

  const userCandidate =
    st.roster.find((p) => p.signingBonusProrated > 0.5 && p.baseSalary >= 3 && p.yearsLeft >= 2) ||
    st.roster.find((p) => p.baseSalary >= 2) ||
    st.roster[0];
  const rivalCandidate =
    (rival.rivalRoster || []).find((p) => p.baseSalary <= 10 && p.ovr <= userCandidate.ovr + 4) ||
    rival.rivalRoster![0];

  for (const isPostJune1 of [false, true]) {
    const baseState = reconcileMasterFranchiseLedger(JSON.parse(JSON.stringify(st)) as LeagueState);
    const rivalTeam = baseState.owners.find((o) => o.id === rival.id)!;
    const uOut = baseState.roster.find((p) => p.id === userCandidate.id)!;
    const rOut = (rivalTeam.rivalRoster || []).find((p) => p.id === rivalCandidate.id)!;
    const retentionPct = isPostJune1 ? 0 : 25;

    const evalRes = evaluateTradeProposal({
      state: baseState,
      rivalTeam,
      userOutgoingPlayers: [uOut],
      userOutgoingPicks: baseState.draftPicks.slice(0, 1),
      retentionByPlayerId: retentionPct > 0 ? { [uOut.id]: retentionPct } : {},
      rivalOutgoingPlayers: [rOut],
      rivalOutgoingPicks: [],
      isPostJune1,
    });

    const beforeCapUsed = baseState.activeCapUsedM ?? 0;
    const beforeCapSpace = baseState.capSpaceM ?? 0;
    const beforeCash = baseState.liquidCash;
    const beforeDeadThis = baseState.deadCapThisYear || 0;
    const beforeDeadNext = baseState.deadCapNextYear || 0;

    // Apply exact trade state mutation matching App.tsx handleExecuteTrade
    const incomingForUser: Player = {
      ...rOut,
      id: `trd_${rOut.id}_${isPostJune1 ? 'post' : 'pre'}`,
      signingBonusProrated: 0,
      guaranteedRemaining: 0,
      captainSlot: null,
      captainStars: 0,
      onTradeBlock: false,
    };
    const nextRoster = [...baseState.roster.filter((p) => p.id !== uOut.id), incomingForUser];
    const nextDepth = buildDepthChart(nextRoster);
    const nextRatings = computeUserTeamRatings(nextRoster, baseState.staff, nextDepth, baseState.practiceReps);

    const afterTrade = reconcileMasterFranchiseLedger({
      ...baseState,
      liquidCash: round2(baseState.liquidCash - evalRes.userRetainedCashPaidM),
      deadCapThisYear: round2(beforeDeadThis + evalRes.userAcceleratedDeadCapThisYearM),
      deadCapNextYear: round2(beforeDeadNext + evalRes.userAcceleratedDeadCapNextYearM),
      roster: nextRoster,
      depthChart: nextDepth,
      owners: baseState.owners.map((o) => (o.id === baseState.userTeamId ? { ...o, ...nextRatings } : o)),
    });

    const label = isPostJune1 ? 'Post-June 1 Trade' : 'Pre-June 1 Trade (25% Retention)';
    const expectedCash = round2(beforeCash - evalRes.userRetainedCashPaidM);
    const expectedDeadThis = round2(beforeDeadThis + evalRes.userAcceleratedDeadCapThisYearM);
    const expectedDeadNext = round2(beforeDeadNext + evalRes.userAcceleratedDeadCapNextYearM);
    const expectedCapUsedDelta = round2(
      calcPlayerCapHit(incomingForUser) - calcPlayerCapHit(uOut) + evalRes.userAcceleratedDeadCapThisYearM
    );
    const expectedCapUsed = round2(Math.max(0, beforeCapUsed + expectedCapUsedDelta));
    const expectedCapSpace = round2((afterTrade.salaryCapM ?? afterTrade.salaryCap) - expectedCapUsed);

    checkInvariant(
      part,
      Math.abs(afterTrade.liquidCash - expectedCash) < 0.02,
      `${label}: liquidCash drift (got ${afterTrade.liquidCash}, expected ${expectedCash})`
    );
    checkInvariant(
      part,
      Math.abs((afterTrade.deadCapThisYear || 0) - expectedDeadThis) < 0.02,
      `${label}: deadCapThisYear drift (got ${afterTrade.deadCapThisYear}, expected ${expectedDeadThis})`
    );
    checkInvariant(
      part,
      Math.abs((afterTrade.deadCapNextYear || 0) - expectedDeadNext) < 0.02,
      `${label}: deadCapNextYear drift (got ${afterTrade.deadCapNextYear}, expected ${expectedDeadNext})`
    );
    checkInvariant(
      part,
      Math.abs((afterTrade.activeCapUsedM ?? 0) - expectedCapUsed) < 0.03,
      `${label}: activeCapUsedM drift (got ${afterTrade.activeCapUsedM}, expected ${expectedCapUsed})`
    );
    checkInvariant(
      part,
      Math.abs((afterTrade.capSpaceM ?? 0) - expectedCapSpace) < 0.03,
      `${label}: capSpaceM drift (got ${afterTrade.capSpaceM}, expected ${expectedCapSpace})`
    );
    // Also verify evaluateTradeProposal's net delta prediction matches Master Ledger reality!
    const actualCapSpaceDelta = round2((afterTrade.capSpaceM ?? 0) - beforeCapSpace);
    const expectedFromEval = round2(
      calcPlayerCapHit(uOut) - evalRes.userAcceleratedDeadCapThisYearM - calcPlayerCapHit(incomingForUser)
    );
    checkInvariant(
      part,
      Math.abs(actualCapSpaceDelta - expectedFromEval) < 0.03,
      `${label}: capSpace delta mismatch vs formula (actual=${actualCapSpaceDelta}, formula=${expectedFromEval})`
    );

    const parity = auditMasterLedgerSixBookParity(afterTrade);
    checkInvariant(part, parity.allParityPassed, `${label}: 6-Book parity failed: ${parity.details.join('; ')}`);
  }

  // --- 5B. Free Agency Signing 1:1 Master Ledger Cap & Roster Reconciliation ---
  const faBase = reconcileMasterFranchiseLedger({
    ...st,
    phase: 'Offseason',
    week: 4,
    roster: st.roster.slice(0, 50), // leave room under 90-man offseason limit
  });
  const clearedFa = (faBase.waiverWire || []).find((w) => w.status !== 'ON_WAIVERS_24HR' && w.player.baseSalary <= (faBase.capSpaceM ?? 20))
    || (faBase.waiverWire || [])[0];
  checkInvariant(part, Boolean(clearedFa), 'No waiverWire FA candidate available for FA cap math test');

  if (clearedFa) {
    const beforeCapUsed = faBase.activeCapUsedM ?? 0;
    const beforeCapSpace = faBase.capSpaceM ?? 0;
    const signedPlayer: Player = {
      ...clearedFa.player,
      id: `fa_sign_${clearedFa.player.id}_audit`,
      signingBonusProrated: 0,
      guaranteedRemaining: 0,
    };
    const nextRoster = [...faBase.roster, signedPlayer];
    const nextDepth = buildDepthChart(nextRoster);
    const nextRatings = computeUserTeamRatings(nextRoster, faBase.staff, nextDepth, faBase.practiceReps);
    const afterFa = reconcileMasterFranchiseLedger({
      ...faBase,
      roster: nextRoster,
      depthChart: nextDepth,
      waiverWire: (faBase.waiverWire || []).filter((w) => w.id !== clearedFa.id),
      owners: faBase.owners.map((o) => (o.id === faBase.userTeamId ? { ...o, ...nextRatings } : o)),
    });

    const expectedCapUsed = round2(beforeCapUsed + signedPlayer.baseSalary);
    const expectedCapSpace = round2(beforeCapSpace - signedPlayer.baseSalary);
    checkInvariant(
      part,
      Math.abs((afterFa.activeCapUsedM ?? 0) - expectedCapUsed) < 0.02,
      `FA Signing: activeCapUsedM drift (got ${afterFa.activeCapUsedM}, expected ${expectedCapUsed})`
    );
    checkInvariant(
      part,
      Math.abs((afterFa.capSpaceM ?? 0) - expectedCapSpace) < 0.02,
      `FA Signing: capSpaceM drift (got ${afterFa.capSpaceM}, expected ${expectedCapSpace})`
    );
    checkInvariant(
      part,
      afterFa.roster.length === faBase.roster.length + 1,
      `FA Signing: roster count mismatch (${faBase.roster.length} -> ${afterFa.roster.length})`
    );
    const parity = auditMasterLedgerSixBookParity(afterFa);
    checkInvariant(part, parity.allParityPassed, `FA Signing: 6-Book parity failed: ${parity.details.join('; ')}`);
  }

  console.log('✓ Part 5 PASS (Layer 3c): Pre/Post-June 1 Trade + Retention & FA Signing 1:1 Master Ledger Cap Math');
}

// ============================================================================
// LAYER 3 PART 6: MULTI-SEASON END-TO-END 6-STAGE OFFSEASON PROGRESSION
// ============================================================================
function simulateFull6StageOffseason(prevState: LeagueState, cycleIndex: number): LeagueState {
  const part = 'L3_OFFSEASON_6STAGE';
  const nextSeasonYear = prevState.seasonYear + 1;
  const userTeam = prevState.owners.find((o) => o.id === prevState.userTeamId) || prevState.owners[0];

  // Apply annual aging curve & contract year decrement
  const aged = applyAnnualPlayerAndStaffAgingCurve(prevState);
  const agedRoster = aged.roster.map((p) => ({
    ...p,
    yearsLeft: Math.max(0, (p.yearsLeft || 1) - 1),
    fatigue: 0,
    injuryWeeks: 0,
    injuryType: null,
  }));
  const retainedRoster = agedRoster.filter((p) => p.yearsLeft > 0);
  const newlyExpiring = agedRoster.filter((p) => p.yearsLeft <= 0);
  const grownCapM = round2((prevState.salaryCap || 255) * 1.07);
  const nextExpiringPool = buildExpiringContractPoolFromPlayers(
    newlyExpiring,
    prevState.owners,
    prevState.userTeamId,
    grownCapM
  );
  const draftClass250 = generateCustomDraftClass(nextSeasonYear, 250);
  // buildTeamDraftPicks generates years [seasonYear + 1, +2, +3], so pass prevState.seasonYear to supply nextSeasonYear picks
  const nextPicks = buildTeamDraftPicks(userTeam.abbr, 16, prevState.seasonYear);
  const regCfg = getTargetRegularSeasonConfig(prevState);
  const resetOwners = prevState.owners.map((o) => ({
    ...o,
    wins: 0,
    losses: 0,
    ties: 0,
    pf: 0,
    pa: 0,
  }));
  const nextSchedule = generateSchedule(resetOwners, {
    eighteenGameSeason: regCfg.isExpanded18,
  });

  // Enter Offseason Stage 1/6
  let st: LeagueState = reconcileMasterFranchiseLedger(
    deduplicateOffseasonRosterAndExpiring({
      ...prevState,
      seasonYear: nextSeasonYear,
      phase: 'Offseason',
      week: 1,
      salaryCap: grownCapM,
      salaryFloor: round2(grownCapM * 0.89),
      deadCapThisYear: round2(prevState.deadCapNextYear || 0),
      deadCapNextYear: 0,
      roster: retainedRoster,
      staff: aged.staff,
      depthChart: buildDepthChart(retainedRoster),
      expiringContractsPool: nextExpiringPool,
      customDraftClass: draftClass250,
      draftPicks: nextPicks,
      owners: resetOwners,
      schedule: nextSchedule,
      playoffs: null,
      franchiseTagUsedThisOffseason: false,
    })
  );

  const draftedProspectIds = new Set<string>();
  const draftedPickIds = new Set<string>();

  for (let stage = 1; stage <= 6; stage++) {
    st = { ...st, phase: 'Offseason', week: stage };
    const meta = OFFSEASON_6_STAGES_META[stage - 1];
    checkInvariant(part, Boolean(meta), `Cycle ${cycleIndex}: missing OFFSEASON_6_STAGES_META for stage ${stage}`);

    const calLabel = formatCanonicalCalendarLabel(st);
    checkInvariant(
      part,
      calLabel.includes(`Stage ${stage}/6`) && !/Regular Season|Wild Card|Divisional|Conference/i.test(calLabel),
      `Cycle ${cycleIndex} Stage ${stage}: invalid calendar label "${calLabel}"`
    );

    const maxLimit = getMaxRosterLimitForPhase(st);
    checkInvariant(
      part,
      maxLimit === 90,
      `Cycle ${cycleIndex} Stage ${stage}: expected 90-man offseason roster limit, got ${maxLimit}`
    );

    if (stage === 2) {
      // Stage 2: Re-Sign top expiring player if cap allows
      const pending = (st.expiringContractsPool || []).filter((e) => e.status === 'PENDING_DECISION');
      if (pending.length > 0) {
        const target = pending[0];
        const resigned: Player = {
          ...target.player,
          yearsLeft: 3,
          baseSalary: round2(Math.max(1.2, target.player.baseSalary || 2.5)),
        };
        st = reconcileMasterFranchiseLedger({
          ...st,
          roster: [...st.roster, resigned],
          expiringContractsPool: (st.expiringContractsPool || []).map((e) =>
            e.player.id === target.player.id ? { ...e, status: 'RE_SIGNED' as const } : e
          ),
        });
      }
    }

    if (stage === 3) {
      // Advancing past Stage 2 -> Stage 3: flush unsigned expiring contracts into proceduralFreeAgentPool
      const flushed: Player[] = [];
      const existingFaIds = new Set((st.proceduralFreeAgentPool || []).map((p) => p.id));
      for (const item of st.expiringContractsPool || []) {
        if (item.status === 'PENDING_DECISION' && !existingFaIds.has(item.player.id)) {
          existingFaIds.add(item.player.id);
          flushed.push({ ...item.player, yearsLeft: 0, fatigue: 0, injuryWeeks: 0, injuryType: null });
        }
      }
      st = reconcileMasterFranchiseLedger(
        deduplicateOffseasonRosterAndExpiring({
          ...st,
          expiringContractsPool: [],
          proceduralFreeAgentPool: [...(st.proceduralFreeAgentPool || []), ...flushed],
        })
      );
      checkInvariant(
        part,
        (st.expiringContractsPool || []).length === 0,
        `Cycle ${cycleIndex} Stage 3: expiringContractsPool was not flushed cleanly`
      );
    }

    if (stage === 4) {
      // Stage 4: Free Agency signing under 90-man cap
      const faPool = st.proceduralFreeAgentPool || [];
      if (faPool.length > 0 && st.roster.length < 88) {
        const faPick = faPool[0];
        const signed: Player = {
          ...faPick,
          id: `off_fa_${nextSeasonYear}_${faPick.id}`,
          yearsLeft: 2,
          baseSalary: round2(Math.min(4.5, Math.max(1.1, faPick.baseSalary || 2.0))),
          signingBonusProrated: 0,
          guaranteedRemaining: 0,
        };
        st = reconcileMasterFranchiseLedger({
          ...st,
          roster: [...st.roster, signed],
          proceduralFreeAgentPool: faPool.slice(1),
        });
      }
    }

    if (stage === 5) {
      // Stage 5: 7-Round Live Draft — execute all user draft picks with zero duplicates!
      const classPool = [...(st.customDraftClass || [])];
      checkInvariant(
        part,
        classPool.length >= 200,
        `Cycle ${cycleIndex} Stage 5: draft class too small (${classPool.length})`
      );
      const userPicks = [...(st.draftPicks || [])].filter((pk) => pk.year === nextSeasonYear);
      checkInvariant(
        part,
        userPicks.length >= 5,
        `Cycle ${cycleIndex} Stage 5: expected >= 5 user draft picks for ${nextSeasonYear}, got ${userPicks.length}`
      );

      let remainingClass = [...classPool];
      const draftedRookies: Player[] = [];
      for (let idx = 0; idx < userPicks.length && remainingClass.length > 0; idx++) {
        const pk = userPicks[idx];
        checkInvariant(
          part,
          !draftedPickIds.has(pk.id),
          `Cycle ${cycleIndex} Stage 5: DUPLICATE draft pick ID ${pk.id}`
        );
        draftedPickIds.add(pk.id);

        const prospect = remainingClass.shift()!;
        checkInvariant(
          part,
          !draftedProspectIds.has(prospect.id),
          `Cycle ${cycleIndex} Stage 5: DUPLICATE drafted prospect ID ${prospect.id}`
        );
        draftedProspectIds.add(prospect.id);

        const unit: Player['unit'] = ['QB', 'RB', 'WR', 'TE', 'OL'].includes(prospect.pos)
          ? 'OFF'
          : ['K', 'P'].includes(prospect.pos)
          ? 'ST'
          : 'DEF';
        draftedRookies.push({
          id: `rook_${nextSeasonYear}_${pk.round}_${prospect.id}`,
          name: prospect.name,
          pos: prospect.pos,
          unit,
          age: prospect.age,
          ovr: prospect.ovr,
          pot: prospect.pot,
          durability: 86,
          morale: 90,
          fatigue: 0,
          schemeFit: 85,
          xp: 20,
          pitchCount: false,
          injuryWeeks: 0,
          injuryType: null,
          baseSalary: pk.round === 1 ? 2.4 : pk.round === 2 ? 1.5 : 1.0,
          signingBonusProrated: pk.round === 1 ? 3.2 : pk.round === 2 ? 1.4 : 0.5,
          guaranteedRemaining: pk.round === 1 ? 14.5 : pk.round === 2 ? 5.8 : 1.8,
          yearsLeft: 4,
          leadership: 72,
          egoVolatility: 45,
          personalityArchetype: prospect.archetype,
          captainSlot: null,
          captainStars: 0,
          suspendedGames: 0,
          suspensionReason: null,
          medicalTentForced: false,
          accruedSeasons: 0,
          onTradeBlock: false,
          fogStripped: true,
        });
      }

      st = reconcileMasterFranchiseLedger(
        deduplicateOffseasonRosterAndExpiring({
          ...st,
          roster: [...draftedRookies, ...st.roster],
          customDraftClass: remainingClass,
          draftPicks: (st.draftPicks || []).filter((pk) => !draftedPickIds.has(pk.id)),
        })
      );
      checkInvariant(
        part,
        draftedRookies.length === userPicks.length,
        `Cycle ${cycleIndex} Stage 5: drafted ${draftedRookies.length} rookies vs ${userPicks.length} picks`
      );
    }

    if (stage === 6) {
      // Stage 6 -> Regular Season Week 1: Final 53-Man Cutdown & Auto-GM Top-Up
      const refilled = autoGmRefillRosterTo53AndFloor({
        roster: st.roster,
        expiringPool: st.expiringContractsPool || [],
        waiverWire: st.waiverWire || [],
        customDraftClass: st.customDraftClass || [],
        salaryCapM: st.salaryCap,
        deadCapThisYearM: st.deadCapThisYear,
        capCreditsThisYearM: st.capCreditsThisYear || 0,
        targetRosterSize: 53,
        enforce89PctFloor: true,
        phase: 'Offseason',
        week: 6,
        allowStage6FinalCutdown: true,
      });
      const trimmed53 = refilled.nextRoster.slice(0, 53);
      const nextDepth = buildDepthChart(trimmed53);
      const nextRatings = computeUserTeamRatings(trimmed53, st.staff, nextDepth, st.practiceReps);
      st = reconcileMasterFranchiseLedger({
        ...st,
        phase: 'Regular Season',
        week: 1,
        roster: trimmed53,
        depthChart: nextDepth,
        expiringContractsPool: [],
        waiverWire: refilled.nextWaiverWire,
        executiveSummit: buildInitialExecutiveSummitState(`${nextSeasonYear}_Regular Season_1`),
        executiveAssistant: {
          ...(st.executiveAssistant || buildInitialExecutiveAssistantState()),
          resolvedAlertIds: [],
          dismissedBriefingKeys: {},
        },
        owners: st.owners.map((o) => (o.id === st.userTeamId ? { ...o, ...nextRatings } : o)),
      });
    }

    // Health + Parity check at every single stage
    const stageHealth = auditStateHealth(st);
    checkInvariant(
      part,
      stageHealth.isHealthy,
      `Cycle ${cycleIndex} Stage ${stage}: auditStateHealth failed: ${stageHealth.nanOrNullIssues.join('; ')}`
    );
    const stageParity = auditMasterLedgerSixBookParity(st);
    checkInvariant(
      part,
      stageParity.allParityPassed,
      `Cycle ${cycleIndex} Stage ${stage}: 6-Book parity failed: ${stageParity.details.join('; ')}`
    );
  }

  // Post-Stage-6 assertions: cleanly landed in Season N+1 Regular Season Week 1 with valid 53-man roster
  checkInvariant(
    part,
    st.phase === 'Regular Season' && st.week === 1 && st.seasonYear === nextSeasonYear,
    `Cycle ${cycleIndex}: failed clean transition to Season ${nextSeasonYear} Regular Season Week 1 (got ${st.phase} Wk ${st.week} Yr ${st.seasonYear})`
  );
  verifyTeamRosterAndDepthChart(st.roster, `Season ${nextSeasonYear} Wk 1 USER`, true, part);
  return st;
}

function runLayer3MultiSeasonOffseasonAudit(): void {
  const CYCLES = 3;
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));
  for (let c = 1; c <= CYCLES; c++) {
    st = simulateFullRegularSeason(st);
    const poBracket = buildPlayoffBracket(st.owners, st.userTeamId, false);
    st = { ...st, phase: 'Playoffs', week: 1, playoffRound: 1, playoffs: poBracket };
    const eliminated = new Set<string>();
    for (let rd = 1; rd <= 4; rd++) {
      st = advancePlayoffRoundPure(st, null);
      verifyPlayoffBracketIntegrity(st, eliminated, `OffseasonCycle ${c} Rd ${rd}`);
    }
    st = simulateFull6StageOffseason(st, c);
  }
  console.log(
    `✓ Part 6 PASS (Layer 3d): ${CYCLES}/${CYCLES} Consecutive Full Seasons + All 6 Offseason Stages -> Season ${st.seasonYear} Week 1`
  );
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================
const t0 = Date.now();
console.log('=== GRIDIRON MOGUL HEADLESS SIM INVARIANT & DEEP DOMAIN QA SUITE (LAYERS 2 + 3) ===');

// Part 1: Explicit Forced Playoff Elimination & Live Gamecast Commit Scenarios
runForcedUserPlayoffScenario('Forced Wild Card Loss (Quick Sim)', 1, false);
runForcedUserPlayoffScenario('Forced Wild Card Loss (Live Gamecast Commit)', 1, true);
runForcedUserPlayoffScenario('Forced Divisional Loss (Quick Sim)', 2, false);
runForcedUserPlayoffScenario('Forced Divisional Loss (Live Gamecast Commit)', 2, true);
runForcedUserPlayoffScenario('Forced Conf Champ Loss (Quick Sim)', 3, false);
runForcedUserPlayoffScenario('Forced Conf Champ Loss (Live Gamecast Commit)', 3, true);
runForcedUserPlayoffScenario('Forced Gridiron Bowl Loss (Quick Sim)', 4, false);
runForcedUserPlayoffScenario('Forced Gridiron Bowl Loss (Live Gamecast Commit)', 4, true);
runForcedUserPlayoffScenario('Forced Gridiron Bowl Win (Live Gamecast)', 'WIN_ALL', true);
console.log('✓ Part 1 PASS: 9/9 Forced Playoff Elimination & Gamecast Commit scenarios verified');

// Part 2: 50 Full Seasons Fuzz Loop (Regular Season -> Playoffs -> Offseason Ledger & Save Audit)
const SEASONS_TO_RUN = 50;
let maxSerializedKb = 0;
let userTitles = 0;
let userEliminations = 0;

for (let s = 1; s <= SEASONS_TO_RUN; s++) {
  let st = createNewLeagueState();
  st = simulateFullRegularSeason(st);

  const reconciled = reconcileMasterFranchiseLedger(st);
  const ledgerAudit = auditMasterLedgerSixBookParity(reconciled);
  assertInvariant(
    Number.isFinite(reconciled.liquidCash) && Number.isFinite(reconciled.salaryCap),
    `Season ${s}: non-finite cash or cap (${reconciled.liquidCash}, ${reconciled.salaryCap})`,
    'LEDGER'
  );
  assertInvariant(
    ledgerAudit.allParityPassed,
    `Season ${s}: Master Ledger parity failed: ${ledgerAudit.details.join('; ')}`,
    'LEDGER'
  );

  const poBracket = buildPlayoffBracket(reconciled.owners, reconciled.userTeamId, false);
  let poState: LeagueState = {
    ...reconciled,
    phase: 'Playoffs',
    week: 1,
    playoffRound: 1,
    playoffs: poBracket,
  };
  const eliminated = new Set<string>();
  for (let rd = 1; rd <= 4; rd++) {
    poState = advancePlayoffRoundPure(poState, null);
    verifyPlayoffBracketIntegrity(poState, eliminated, `Season ${s} Rd ${rd}`);
  }
  if (poState.playoffs?.championId === poState.userTeamId) userTitles += 1;
  else userEliminations += 1;

  for (let offStg = 1; offStg <= 6; offStg++) {
    const offLabel = formatCanonicalCalendarLabel({ ...poState, phase: 'Offseason', week: offStg });
    assertInvariant(
      offLabel.includes(`Stage ${offStg}/6`) && !/Regular Season|Divisional|Wild Card/i.test(offLabel),
      `Season ${s}: stale Offseason Stage ${offStg} label "${offLabel}"`,
      'CALENDAR'
    );
  }

  if (s % 10 === 0) {
    const serialized = JSON.stringify(serializeDynastyState(poState));
    const kb = Math.round(Buffer.byteLength(serialized, 'utf8') / 1024);
    maxSerializedKb = Math.max(maxSerializedKb, kb);
    assertInvariant(kb < 1500, `Season ${s}: serialized save exceeded 1500 KB (${kb} KB)`, 'SAVE_SIZE');
    assertInvariant(!/data:image\//i.test(serialized), `Season ${s}: base64 image leak in save JSON!`, 'SAVE_SIZE');
  }
}

console.log(
  `✓ Part 2 PASS: ${SEASONS_TO_RUN}/${SEASONS_TO_RUN} Full Seasons verified (User Titles: ${userTitles}, Eliminated/Missed: ${userEliminations}, Max Save: ${maxSerializedKb} KB)`
);

// ============================================================================
// PART 7: OFFSEASON 6-BOOK MASTER LEDGER PARITY AUDIT (STAGES 1, 2, 4, 5)
// ============================================================================
function runPart7OffseasonSixBookLedgerAudit() {
  const part = 'L3_OFFSEASON_MASTER_LEDGER';
  let st = reconcileMasterFranchiseLedger({
    ...createNewLeagueState(),
    phase: 'Offseason',
    week: 1,
  });

  const assertSixBooks = (s: LeagueState, label: string) => {
    const audit = auditMasterLedgerSixBookParity(s);
    checkInvariant(
      part,
      audit.allParityPassed,
      `${label}: 6-Book Master Ledger parity failed (${audit.details.join('; ')})`
    );
    const ml = s.masterLedger;
    checkInvariant(
      part,
      Boolean(ml) &&
        Number.isFinite(ml!.book1PersonnelAndOvr.teamOvr) &&
        Number.isFinite(ml!.book2CbaCapAndFloor.capSpaceM) &&
        Number.isFinite(ml!.book2CbaCapAndFloor.activeCapUsedM) &&
        Number.isFinite(ml!.book2CbaCapAndFloor.deadCapThisYearM) &&
        Number.isFinite(ml!.book2CbaCapAndFloor.cbaFloor89PctM) &&
        Number.isFinite(ml!.book3CorporateCashAndSponsors.liquidCashM) &&
        Number.isFinite(ml!.book3CorporateCashAndSponsors.totalDebtM) &&
        Number.isFinite(ml!.book3CorporateCashAndSponsors.franchiseValuationB) &&
        Number.isFinite(ml!.book4StadiumAndFacilities.stadiumCondition) &&
        Number.isFinite(ml!.book5MatchdayAndStats.seasonYear) &&
        Number.isFinite(ml!.book6RpgBusAndPromises.superAgentsCount) &&
        Math.abs(ml!.book3CorporateCashAndSponsors.liquidCashM - s.liquidCash) < 0.02,
      `${label}: non-finite or desynced value detected across 6-Book Master Ledger`
    );
  };

  assertSixBooks(st, 'Baseline Offseason Stage 1');

  // --- STAGE 1: Staff Hire + Buyout + Retention Raise -> Cash & Operating Expenses ---
  const st1CashBefore = st.liquidCash;
  const st1Staff = st.staff.find((m) => m.id === 'oc') || st.staff[0];
  const buyoutM = round2((st1Staff.salary || 2.0) * 0.5);
  const newStaffSalaryM = round2((st1Staff.salary || 2.0) + 1.5);
  const signingCashCostM = round2(buyoutM + Math.min(1.5, newStaffSalaryM * 0.25));
  const raiseM = 0.75;

  st = reconcileMasterFranchiseLedger({
    ...st,
    liquidCash: round2(st.liquidCash - signingCashCostM),
    staff: st.staff.map((m) =>
      m.id === st1Staff.id ? { ...m, salary: newStaffSalaryM, years: 4, isVacant: false } : m
    ),
  });
  checkInvariant(
    part,
    Math.abs(round2(st1CashBefore - st.liquidCash) - signingCashCostM) < 0.02,
    `Stage 1 Staff Hire+Buyout cash mismatch: expected -${signingCashCostM}M, got -${round2(st1CashBefore - st.liquidCash)}M`
  );
  assertSixBooks(st, 'Stage 1 Staff Hire & Buyout');

  const st1RaiseCashBefore = st.liquidCash;
  st = reconcileMasterFranchiseLedger({
    ...st,
    liquidCash: round2(st.liquidCash - raiseM),
    staff: st.staff.map((m) =>
      m.id === st1Staff.id ? { ...m, salary: round2(m.salary + raiseM) } : m
    ),
  });
  checkInvariant(
    part,
    Math.abs(round2(st1RaiseCashBefore - st.liquidCash) - raiseM) < 0.02,
    `Stage 1 Staff Retention Raise cash mismatch: expected -${raiseM}M`
  );
  assertSixBooks(st, 'Stage 1 Staff Retention Raise');

  // --- STAGE 2: Private Jet (-$1.5M) + Franchise Tag + Re-Signing -> Cap, Cash & 89% Floor ---
  st = { ...st, week: 2 };
  const jetCashBefore = st.liquidCash;
  st = reconcileMasterFranchiseLedger({
    ...st,
    liquidCash: round2(st.liquidCash - 1.5),
  });
  checkInvariant(
    part,
    Math.abs(round2(jetCashBefore - st.liquidCash) - 1.5) < 0.02,
    `Stage 2 Private Jet cash mismatch: expected -1.50M, got -${round2(jetCashBefore - st.liquidCash)}M`
  );
  assertSixBooks(st, 'Stage 2 Private Jet VIP Pitch');

  const capBeforeTag = st.masterLedger!.book2CbaCapAndFloor.capSpaceM;
  const activeBeforeTag = st.masterLedger!.book2CbaCapAndFloor.activeCapUsedM;
  const tagCostM = 18.5;
  const taggedPlayer: Player = {
    ...st.roster[0],
    id: 'audit_stage2_tagged_pl',
    name: 'Audit Tagged Star',
    baseSalary: tagCostM,
    signingBonusProrated: 0,
    guaranteedRemaining: tagCostM,
    yearsLeft: 1,
  };
  const expectedTagHitM = calcPlayerCapHit(taggedPlayer);
  st = reconcileMasterFranchiseLedger({
    ...st,
    roster: [taggedPlayer, ...st.roster],
    franchiseTagUsedThisOffseason: true,
    franchiseTaggedPlayerName: 'WR Audit Tagged Star',
  });
  checkInvariant(
    part,
    Math.abs(round2(capBeforeTag - st.masterLedger!.book2CbaCapAndFloor.capSpaceM) - expectedTagHitM) < 0.05 &&
      Math.abs(round2(st.masterLedger!.book2CbaCapAndFloor.activeCapUsedM - activeBeforeTag) - expectedTagHitM) < 0.05,
    `Stage 2 Franchise Tag cap parity mismatch: expected delta ${expectedTagHitM}M`
  );
  assertSixBooks(st, 'Stage 2 Franchise Tag');

  // --- STAGE 4: Free Agency Signing (Base + Bonus Proration) + Private Jet -> Cap, Cash & 89% Floor ---
  st = { ...st, week: 4 };
  const capBeforeFa = st.masterLedger!.book2CbaCapAndFloor.capSpaceM;
  const cashBeforeFa = st.liquidCash;
  const faApyM = 12.0;
  const faBaseM = round2(faApyM * 0.65);
  const faBonusM = round2(faApyM * 0.35);
  const faSigned: Player = {
    ...st.roster[0],
    id: 'audit_stage4_fa_pl',
    name: 'Audit Free Agent',
    baseSalary: faBaseM,
    signingBonusProrated: faBonusM,
    guaranteedRemaining: round2(faApyM * 3 * 0.45),
    yearsLeft: 3,
  };
  const expectedFaHitM = calcPlayerCapHit(faSigned);
  st = reconcileMasterFranchiseLedger({
    ...st,
    liquidCash: round2(st.liquidCash - faBonusM),
    roster: [faSigned, ...st.roster],
  });
  checkInvariant(
    part,
    Math.abs(round2(capBeforeFa - st.masterLedger!.book2CbaCapAndFloor.capSpaceM) - expectedFaHitM) < 0.05 &&
      Math.abs(round2(cashBeforeFa - st.liquidCash) - faBonusM) < 0.02,
    `Stage 4 FA signing Cap/Cash parity mismatch`
  );
  assertSixBooks(st, 'Stage 4 Free Agency Signing');

  // --- STAGE 5: Drafted Rookie Slot Contract + Draft Class Haul -> Cap, Rookie Pool & Cash ---
  st = { ...st, week: 5 };
  const prospect = (st.customDraftClass || [])[0];
  checkInvariant(part, Boolean(prospect), 'Stage 5: customDraftClass empty');
  if (prospect) {
    const capBeforeDraft = st.masterLedger!.book2CbaCapAndFloor.capSpaceM;
    const cashBeforeDraft = st.liquidCash;
    const rkBase = 2.4;
    const rkBonus = 3.2;
    const rkPlayer: Player = {
      ...st.roster[0],
      id: `p_draft_${prospect.id}_audit`,
      name: prospect.name,
      pos: prospect.pos,
      age: prospect.age,
      ovr: prospect.ovr,
      pot: prospect.pot,
      baseSalary: rkBase,
      signingBonusProrated: rkBonus,
      guaranteedRemaining: 14.5,
      yearsLeft: 4,
    };
    const expectedRkHitM = calcPlayerCapHit(rkPlayer);
    const prevDraft = st.offseasonDraftState || {
      currentRound: 1,
      currentOverallPick: 12,
      draftCompleted: false,
      udfaBlitzCompleted: false,
      userDraftedRookies: [],
      recentPicksLog: [],
    };
    st = reconcileMasterFranchiseLedger({
      ...st,
      liquidCash: round2(st.liquidCash - rkBonus),
      roster: [rkPlayer, ...st.roster],
      offseasonDraftState: {
        ...prevDraft,
        userDraftedRookies: [
          { pickNo: 12, round: 1, prospect },
          ...prevDraft.userDraftedRookies,
        ],
      },
    });
    checkInvariant(
      part,
      Math.abs(round2(capBeforeDraft - st.masterLedger!.book2CbaCapAndFloor.capSpaceM) - expectedRkHitM) < 0.05 &&
        Math.abs(round2(cashBeforeDraft - st.liquidCash) - rkBonus) < 0.02 &&
        (st.offseasonDraftState?.userDraftedRookies.length || 0) === 1,
      `Stage 5 Drafted Rookie Slot Cap/Cash/Haul parity mismatch`
    );
    assertSixBooks(st, 'Stage 5 Drafted Rookie Slot');
  }

  console.log(
    '✓ Part 7 PASS (Offseason 6-Book Master Ledger Audit): Stage 1 Staff/Buyout, Stage 2 Jet/Tag/Re-Sign, Stage 4 FA/Bonus, Stage 5 Rookie Slot/Haul — 1:1 Parity across all 6 Books (0 NaN, 0 Double-Deductions)'
  );
}

// ============================================================================
// PART 8: OFFSEASON PASS 2 RPG & CAMP DEPTH AUDIT (STAGES 3, 5, 6)
// ============================================================================
async function runPart8OffseasonPass2RpgAudit() {
  const part = 'L3_OFFSEASON_PASS2_RPG';
  const {
    buildCombineIntelligenceBundle,
    buildDraftWarRoomRecommendations,
    applyDraftWarRoomRpgConsequence,
    simulateTwoWeekTrainingCamp,
  } = await import('../src/offseasonRpgEventsEngine');

  let st = reconcileMasterFranchiseLedger({
    ...createNewLeagueState(),
    phase: 'Offseason',
    week: 3,
  });

  // 1. Stage 3 Combine Media Buzz & Head Scout My Guys
  const intel = buildCombineIntelligenceBundle(st, st.customDraftClass || []);
  checkInvariant(
    part,
    intel.mediaBuzz.length >= 5 &&
      intel.mediaBuzz.some((b) => b.category === 'RISER') &&
      intel.mediaBuzz.some((b) => b.category === 'FALLER') &&
      intel.mediaBuzz.some((b) => b.category === 'BUST_ALERT') &&
      intel.myGuys.length >= 3 &&
      intel.myGuys.length <= 5,
    `Stage 3 Combine Intel invalid (buzz=${intel.mediaBuzz.length}, myGuys=${intel.myGuys.length})`
  );

  // 2. Stage 5 3-Way War Room Recommendations & RPG Chemistry Consequences (all 4 paths)
  const needs = [
    { label: 'QB', status: 'NEED' as const, count: 1, ideal: 2 },
    { label: 'WR', status: 'THIN' as const, count: 4, ideal: 5 },
    { label: 'CB', status: 'NEED' as const, count: 3, ideal: 5 },
  ];
  const recs = buildDraftWarRoomRecommendations(st, st.customDraftClass || [], needs, intel.myGuyIds);
  checkInvariant(
    part,
    recs.length === 3 &&
      new Set(recs.map((r) => r.voiceId)).size === 3 &&
      new Set(recs.map((r) => r.prospect.id)).size === 3,
    `Stage 5 War Room recs must return 3 distinct voices & prospects (got ${recs.length})`
  );

  // Test backing GM, HC, Head Scout, AND Owner Override
  const overrideProspect = (st.customDraftClass || []).find(
    (p) => !recs.some((r) => r.prospect.id === p.id)
  );
  const testTargets = [...recs.map((r) => r.prospect), ...(overrideProspect ? [overrideProspect] : [])];
  for (const pr of testTargets) {
    const res = applyDraftWarRoomRpgConsequence(st, pr, recs);
    const next = res.nextState;
    checkInvariant(
      part,
      next.lockerRoomChemistry >= 0 &&
        next.lockerRoomChemistry <= 100 &&
        next.fanMorale >= 0 &&
        next.fanMorale <= 100 &&
        next.staff.every(
          (s) =>
            Number.isFinite(s.ownerRelationship) &&
            s.ownerRelationship >= -100 &&
            s.ownerRelationship <= 100 &&
            Number.isFinite(s.trustScore ?? 75) &&
            (s.trustScore ?? 75) >= 0 &&
            (s.trustScore ?? 75) <= 100
        ) &&
        auditMasterLedgerSixBookParity(next).allParityPassed,
      `Stage 5 War Room RPG consequence broke bounds or 6-Book parity for ${res.outcome.alignedVoiceId}`
    );
  }

  // 3. Stage 6 2-Week Training Camp Schedule & Final Report (Heavy+Scheme & Walkthrough+Walkthrough)
  const campHeavy = simulateTwoWeekTrainingCamp(st, 'HEAVY_PADS', 'SCHEME_INSTALL');
  checkInvariant(
    part,
    campHeavy.report.standouts.length >= 2 &&
      campHeavy.report.standouts.length <= 4 &&
      campHeavy.report.hcPreseasonOutlook.length > 20 &&
      campHeavy.nextState.lockerRoomChemistry >= 0 &&
      campHeavy.nextState.lockerRoomChemistry <= 100 &&
      auditMasterLedgerSixBookParity(campHeavy.nextState).allParityPassed,
    `Stage 6 Heavy+Scheme camp simulation failed bounds or report checks`
  );

  const campRecovery = simulateTwoWeekTrainingCamp(st, 'WALKTHROUGH_RECOVERY', 'WALKTHROUGH_RECOVERY');
  checkInvariant(
    part,
    campRecovery.report.naggingInjuries.length === 0 &&
      campRecovery.report.moraleDelta >= 4 &&
      auditMasterLedgerSixBookParity(campRecovery.nextState).allParityPassed,
    `Stage 6 Walkthrough+Recovery must guarantee 0 injuries & +morale`
  );

  console.log(
    `✓ Part 8 PASS (Offseason Pass 2 RPG & Camp Depth): Combine Buzz (${intel.mediaBuzz.length} takes, ${intel.myGuys.length} My Guys) · 3-Way War Room RPG (4/4 paths bounded [0,100]) · 2-Week Camp (0 Walkthrough injuries, 6-Book parity OK)`
  );
}

// ============================================================================
// PART 9 (v7.3.0): BOOK VII WORLD RIPPLE ENGINE & CLOSED-LOOP ECONOMICS AUDIT
// ============================================================================
function runPart9Book7WorldRippleAudit(): void {
  const part = 'BOOK7_WORLD_RIPPLE';
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));

  // Verify no static 100% defaults on boot
  checkInvariant(
    part,
    st.fanMorale >= 5 &&
      st.fanMorale <= 99 &&
      st.lockerRoomChemistry >= 5 &&
      st.lockerRoomChemistry <= 99 &&
      st.commishApproval >= 5 &&
      st.commishApproval <= 99 &&
      computeCoachAlignmentPct(st) >= 5 &&
      computeCoachAlignmentPct(st) <= 99,
    `Boot meters must be dynamically bounded [5..99], never static 100%`
  );

  // (a) Simulated Home Loss drops Fan Pulse AND lowers projected attendance & Bucket 2 revenue
  const attBefore = projectHomeAttendance(st);
  const fanBeforeLoss = st.fanMorale;
  const userTeam = st.owners.find((o) => o.id === st.userTeamId)!;
  const oppTeam = st.owners.find((o) => o.id !== st.userTeamId)!;
  const stAfterHomeLossRecord: LeagueState = {
    ...st,
    owners: st.owners.map((o) =>
      o.id === st.userTeamId ? { ...o, losses: o.losses + 1, streak: -2 } : o
    ),
  };
  const fakeHomeLossGame = {
    id: 'book7_home_loss_w1',
    week: 1,
    homeId: userTeam.id,
    awayId: oppTeam.id,
    played: true,
    homeScore: 14,
    awayScore: 27,
    boxScore: null,
  };
  st = evaluateAndDispatchPostGameRipples(stAfterHomeLossRecord, fakeHomeLossGame, true);
  const attAfterLoss = projectHomeAttendance(st);
  const bucket2Before = round2((attBefore.gateLower + attBefore.gateClub) * 0.66);
  const bucket2After = round2((attAfterLoss.gateLower + attAfterLoss.gateClub) * 0.66);

  checkInvariant(
    part,
    st.fanMorale < fanBeforeLoss &&
      attAfterLoss.fillPct < attBefore.fillPct &&
      bucket2After < bucket2Before &&
      attAfterLoss.totalHomeRev < attBefore.totalHomeRev,
    `Home loss must drop Fan Pulse (${fanBeforeLoss}->${st.fanMorale}), fillPct (${attBefore.fillPct}%->${attAfterLoss.fillPct}%), and Bucket 2 rev ($${bucket2Before}M->$${bucket2After}M)`
  );
  checkInvariant(
    part,
    auditMasterLedgerSixBookParity(st).allParityPassed,
    `6-Book Master Ledger parity broke after Book VII Home Loss ripple`
  );

  // Verify 4-TD Star Breakout spikes Jersey Hype & Pro Shop Merch revenue
  const merchBeforeHype = projectHomeAttendance(st).merchRev;
  const qbStar = st.roster.filter((p) => p.pos === 'QB').sort((a, b) => b.ovr - a.ovr)[0];
  const qbMoraleBefore = qbStar?.morale ?? 75;
  const fakeWinBreakoutGame = {
    id: 'book7_breakout_w2',
    week: 2,
    homeId: userTeam.id,
    awayId: oppTeam.id,
    played: true,
    homeScore: 41,
    awayScore: 17,
    boxScore: null,
  };
  st = evaluateAndDispatchPostGameRipples(st, fakeWinBreakoutGame, true);
  const merchAfterHype = projectHomeAttendance(st).merchRev;
  const qbMoraleAfter = st.roster.find((p) => p.id === qbStar?.id)?.morale ?? 75;
  checkInvariant(
    part,
    (st.worldRippleLedger?.jerseyHypeMult ?? 1) > 1.1 &&
      merchAfterHype > merchBeforeHype &&
      qbMoraleAfter > qbMoraleBefore,
    `4-TD breakout must spike jerseyHypeMult (${st.worldRippleLedger?.jerseyHypeMult}), merchRev (${merchBeforeHype}->${merchAfterHype}), and star morale (${qbMoraleBefore}->${qbMoraleAfter})`
  );

  // (b) Gamecast VIP Suite Tunnel Visit mutates HC Alignment & Morale + triggers HC friction memo when < 65%
  // Lower HC alignment close to 65% first to verify beat-writer ripple & Monday Inbox memo
  st = {
    ...st,
    staff: st.staff.map((s) =>
      s.id === 'hc' ? { ...s, ownerRelationship: 32 } : s.id === 'oc' || s.id === 'dc' ? { ...s, ownerRelationship: 28 } : s
    ),
  };
  const hcAlignBefore = computeCoachAlignmentPct(st);
  const avgMoraleBefore =
    st.roster.reduce((sum, p) => sum + p.morale, 0) / Math.max(1, st.roster.length);
  const tunnelRes = dispatchWorldEvent(st, {
    type: 'GAMECAST_TUNNEL_VISIT',
    label: 'Tunnel Visit: Fiery Speech',
    reasonTag: 'Owner Fiery Tunnel Speech (+4% Edge, +3 Morale, -6 HC Alignment)',
    deltas: {
      simEdgePct: 4,
      teamChemistry: 5,
      playerMorale: 3,
      coachAlignment: -6,
      mediaHeat: 3,
    },
  });
  st = tunnelRes.nextState;
  const hcAlignAfter = computeCoachAlignmentPct(st);
  const avgMoraleAfter =
    st.roster.reduce((sum, p) => sum + p.morale, 0) / Math.max(1, st.roster.length);
  checkInvariant(
    part,
    hcAlignAfter < hcAlignBefore &&
      avgMoraleAfter > avgMoraleBefore &&
      tunnelRes.hcFrictionTriggered &&
      st.inbox.some((m) => m.id.includes('mail_book7_hc_friction')),
    `Gamecast Tunnel Visit must lower HC Alignment (${hcAlignBefore}->${hcAlignAfter}), boost morale (${avgMoraleBefore.toFixed(1)}->${avgMoraleAfter.toFixed(1)}), and trigger HC friction Inbox memo`
  );

  // (c) Captain departure + Rolling 5-item recentRipples cap + 6-Book Master Ledger parity
  for (let i = 0; i < 4; i++) {
    st = dispatchWorldEvent(st, {
      type: 'FRONT_OFFICE_CAPTAIN_DEPARTURE',
      label: `Released Captain #${i + 1}`,
      reasonTag: 'Cut Team Captain (-12% Chem, -4% Fan Pulse)',
      deltas: { teamChemistry: -12, fanPulse: -4, mediaHeat: 8 },
    }).nextState;
  }
  const rippleCount = st.worldRippleLedger?.recentRipples?.length ?? 0;
  const book7Parity = auditMasterLedgerSixBookParity(st);
  checkInvariant(
    part,
    rippleCount === 5 &&
      book7Parity.allParityPassed &&
      st.fanMorale >= 5 &&
      st.fanMorale <= 99 &&
      st.lockerRoomChemistry >= 5 &&
      st.lockerRoomChemistry <= 99,
    `Book VII rolling cap (got ${rippleCount}, want 5), [5..99] clamps, or 6-Book parity failed`
  );

  // (d) v7.3.2 Quarter Linescore Math (zero impossible 1-point quarters across all valid scores 0..60) & Special Teams Film Room
  for (let score = 0; score <= 60; score++) {
    if (score === 1) continue;
    const qs = splitFootballScoreIntoQuarters(score);
    const sum = qs[0] + qs[1] + qs[2] + qs[3];
    checkInvariant(
      part,
      sum === score && qs.every((v) => v !== 1 && v >= 0),
      `splitFootballScoreIntoQuarters(${score}) invalid: [${qs.join(',')}] (sum=${sum})`
    );
  }
  const fgGame = {
    id: 'v732_fg_film_test',
    week: 1,
    homeId: userTeam.id,
    awayId: oppTeam.id,
    played: true,
    homeScore: 17,
    awayScore: 13,
    boxScore: {
      homeScore: 17,
      awayScore: 13,
      wentOT: false,
      homeQ: [7, 7, 3, 0],
      awayQ: [3, 7, 0, 3],
      teamStats: {
        homePassYds: 240,
        awayPassYds: 210,
        homeRushYds: 110,
        awayRushYds: 95,
        homeTotalYds: 350,
        awayTotalYds: 305,
        homeTO: 0,
        awayTO: 1,
      },
      homeLeaders: [],
      awayLeaders: [],
      plays: [],
    },
  };
  const filmClips = resolveGameFilmRecords(st, fgGame);
  const fgClip = filmClips.find((c) => c.playCategory === 'FIELD_GOAL');
  checkInvariant(
    part,
    Boolean(fgClip) &&
      fgClip!.offPlayName === 'FG Heavy Protection' &&
      fgClip!.defCallName === 'FG Block / Safe Return' &&
      !fgClip!.isDisguisedShell &&
      !fgClip!.outcomeTags.some((t) => /DISGUISE|PRESSURED|BLITZED|EXPLOSIVE/i.test(t)) &&
      !/\b[A-Z]{2,4}\s+K\s+#\d+\b/.test(fgClip!.pbpText),
    `v7.3.2 Special Teams FG Film Room validation failed: ${JSON.stringify(fgClip || null)}`
  );

  // Layer 5 Global NaN/Null/Duplicate-ID Sweeper check on final Book VII state
  const sweepViolations = sweepLeagueState(st, 'sim-invariant-test-part9');
  checkInvariant(
    part,
    sweepViolations.length === 0,
    `Layer 5 Sweeper violations in Part 9: ${sweepViolations.map((v) => `${v.rule}:${v.detail}`).join(' | ')}`
  );

  console.log(
    `✓ Part 9 PASS (Book VII World Ripple + v7.3.2 Linescore & ST Film + Layer 5 Sweeper): Home Loss Drop (${attBefore.fillPct}%->${attAfterLoss.fillPct}%) · 4-TD Jersey Hype (${st.worldRippleLedger?.jerseyHypeMult}x) · Tunnel Visit HC Friction (${hcAlignBefore}%->${hcAlignAfter}%) · 0..60 Valid Quarters & ST FG Chalkboard OK`
  );
}

// ============================================================================
// PART 10 (v7.4.3): DYNAMIC OWNER NAME IN RPGs, LIVE CoS RECEIPT SYNC,
// CITY HALL 80%/10-YR LIFECYCLE LOCK, CIVIC DISRUPTION & GATED RELOCATION
// ============================================================================
function runPart10OwnerSuiteCityHallAndCivicDisruptionAudit(): void {
  const part = 'V743_SUITE_CITYHALL_CIVIC';
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  st = {
    ...st,
    ownerProfile: st.ownerProfile
      ? { ...st.ownerProfile, ownerName: 'Marcus Vance' }
      : st.ownerProfile,
    executiveAssistant: {
      ...(st.executiveAssistant || buildInitialExecutiveAssistantState('ELENA_ROSTOVA')),
      name: 'Nadia Birch',
    },
  };

  // 1. Dynamic Owner Name in RPG dialogues across Player, Staff, Agent, Mayor, Commissioner, Media
  checkInvariant(part, getOwnerDialogueName(st) === 'Marcus Vance', 'getOwnerDialogueName did not resolve Marcus Vance');
  const rpgTargets = [
    { entityType: 'PLAYER' as const, entityId: st.roster[0].id },
    { entityType: 'STAFF' as const, entityId: 'hc' },
    { entityType: 'COUNCIL_MAYOR' as const, entityId: 'MAYOR' },
    { entityType: 'COMMISSIONER' as const, entityId: 'COMMISSIONER' },
    { entityType: 'SUPER_AGENT' as const, entityId: 'AGENT_1' },
  ];
  for (const tgt of rpgTargets) {
    const profile = buildRpgDialogueContext(st, tgt);
    checkInvariant(
      part,
      !/Managing Partner/i.test(profile.openingDialogue),
      `Hardcoded "Managing Partner" leaked in ${tgt.entityType} openingDialogue: ${profile.openingDialogue.slice(0, 100)}`
    );
  }
  const emptyNameSt = {
    ...st,
    ownerProfile: { ...st.ownerProfile!, ownerName: '' },
  };
  checkInvariant(
    part,
    getOwnerDialogueName(emptyNameSt) === 'Managing Partner',
    'Empty ownerName did not fall back gracefully to Managing Partner'
  );

  // 2. Live Chief of Staff name in Execution Receipt Log (Nadia Birch, never hardcoded Elena Rostova)
  checkInvariant(
    part,
    resolveLiveChiefOfStaffName(st) === 'Nadia Birch',
    `Expected resolveLiveChiefOfStaffName === Nadia Birch, got ${resolveLiveChiefOfStaffName(st)}`
  );
  const delegated = executeDelegatedBriefingOnLedger(st, {
    id: 'weekly_summit_business_ops',
    headline: 'Business & Venue Summit',
    delegateKey: 'DELEGATE_SUMMIT_BUSINESS_OPS',
  });
  checkInvariant(
    part,
    !/Elena Rostova/i.test(delegated.receiptEntry.ledgerDeltaSummary) &&
      (delegated.nextState.cosExecutedActionsLog || []).length > 0,
    `CoS receipt leaked Elena Rostova: ${delegated.receiptEntry.ledgerDeltaSummary}`
  );

  // 3. City Hall Stadium Lifecycle Lock (Condition >= 80% & Age <= 10 -> Venue In Good Standing)
  const modernVenueSt: LeagueState = {
    ...st,
    stadium: { ...st.stadium, condition: 92, stadiumAgeYears: 4, leaseYearsRemaining: 18 },
    stadiumMasterPlan: {
      ...st.stadiumMasterPlan!,
      stadiumAgeYears: 4,
      leaseYearsRemaining: 18,
      relocationBackchannelUnlocked: false,
      relocationCrossroadsUltimatumActive: false,
      leaseNegotiationDeadlock: false,
      lastReferendumYesPct: null,
    },
    cityHall: {
      ...st.cityHall,
      mayorApproval: 72,
      council: st.cityHall.council.map((c) => ({ ...c, supportScore: 68 })),
    },
    civicDisruption: null,
  };
  checkInvariant(
    part,
    isVenueInGoodStanding(modernVenueSt) === true,
    'Modern stadium (92% cond, Age 4) should be Venue In Good Standing'
  );
  checkInvariant(
    part,
    isVenueInGoodStanding({ ...modernVenueSt, stadium: { ...modernVenueSt.stadium, condition: 74 } }) === false,
    'Condition < 80% should unlock capital planning'
  );
  checkInvariant(
    part,
    isVenueInGoodStanding({
      ...modernVenueSt,
      stadiumMasterPlan: { ...modernVenueSt.stadiumMasterPlan!, stadiumAgeYears: 12 },
    }) === false,
    'Age > 10 should unlock capital planning'
  );

  // 4. Gated 24-City Relocation Market (Locked by default, unlocks on all 4 conditions)
  const lockedStatus = evaluateRelocationMarketUnlock(modernVenueSt);
  checkInvariant(part, !lockedStatus.unlocked, `Relocation Market should start LOCKED: ${JSON.stringify(lockedStatus)}`);

  const lowApprovalUnlock = evaluateRelocationMarketUnlock({
    ...modernVenueSt,
    cityHall: { ...modernVenueSt.cityHall, mayorApproval: 44 },
  });
  checkInvariant(part, lowApprovalUnlock.unlocked && lowApprovalUnlock.mayorOrCouncilLow, 'Mayor < 50% must unlock Relocation Market');

  const deadlockUnlock = evaluateRelocationMarketUnlock({
    ...modernVenueSt,
    stadiumMasterPlan: { ...modernVenueSt.stadiumMasterPlan!, leaseNegotiationDeadlock: true },
  });
  checkInvariant(part, deadlockUnlock.unlocked && deadlockUnlock.leaseDeadlock, 'Lease deadlock must unlock Relocation Market');

  const secretLeaked = executeSecretRivalMayorMeeting(modernVenueSt, true);
  checkInvariant(
    part,
    secretLeaked.leakedToMedia &&
      evaluateRelocationMarketUnlock(secretLeaked.nextState).unlocked &&
      secretLeaked.nextState.fanMorale < modernVenueSt.fanMorale &&
      secretLeaked.nextState.cityHall.mayorApproval < modernVenueSt.cityHall.mayorApproval &&
      auditMasterLedgerSixBookParity(secretLeaked.nextState).allParityPassed,
    'Secret rival Mayor meeting leak did not unlock market or apply Book VII Fan/Mayor penalty cleanly'
  );

  // 5. Civic Disruption Engine (All 3 scenarios + all 3 resolution paths with 6-Book Master Ledger parity)
  const yr2Base: LeagueState = { ...modernVenueSt, seasonYear: 2028 };
  const s1 = buildCivicDisruptionEvent(yr2Base, 'AI_DATA_CENTER_LAND_GRAB');
  const s2 = buildCivicDisruptionEvent(yr2Base, 'BILLIONAIRE_REAL_ESTATE_MOGUL');
  const s3 = buildCivicDisruptionEvent(yr2Base, 'NATURAL_DISASTER_STRUCTURAL_CRISIS');
  checkInvariant(
    part,
    /AI Data Center/i.test(s1.title) && /Billionaire Real Estate/i.test(s2.title) && /Natural Disaster/i.test(s3.title),
    'Civic Disruption scenario builders did not return all 3 distinct scenarios'
  );

  const triggered = maybeTriggerAnnualCivicDisruption(yr2Base, true, 'NATURAL_DISASTER_STRUCTURAL_CRISIS');
  checkInvariant(
    part,
    Boolean(triggered.civicDisruption) &&
      !isVenueInGoodStanding(triggered) &&
      evaluateRelocationMarketUnlock(triggered).unlocked,
    'Active Civic Disruption must override Good Standing lock and unlock Relocation Market'
  );

  const fightRes = resolveCivicDisruptionEvent(triggered, 'FIGHT_CITY_HALL');
  checkInvariant(
    part,
    auditMasterLedgerSixBookParity(fightRes.nextState).allParityPassed &&
      typeof fightRes.councilYesVotes === 'number',
    'Civic Disruption FIGHT_CITY_HALL failed Master Ledger parity'
  );

  const rebuildRes = resolveCivicDisruptionEvent(triggered, 'PRIVATE_REBUILD');
  checkInvariant(
    part,
    rebuildRes.nextState.civicDisruption?.resolved === true &&
      rebuildRes.nextState.stadium.condition === 96 &&
      (rebuildRes.nextState.stadiumMasterPlan?.stadiumAgeYears ?? 99) === 0 &&
      auditMasterLedgerSixBookParity(rebuildRes.nextState).allParityPassed,
    'Civic Disruption PRIVATE_REBUILD failed venue reset or Master Ledger parity'
  );

  const relocRes = resolveCivicDisruptionEvent(triggered, 'EMERGENCY_RELOCATION');
  checkInvariant(
    part,
    evaluateRelocationMarketUnlock(relocRes.nextState).unlocked &&
      auditMasterLedgerSixBookParity(relocRes.nextState).allParityPassed,
    'Civic Disruption EMERGENCY_RELOCATION failed Relocation unlock or Master Ledger parity'
  );

  console.log(
    '✓ Part 10 PASS (v7.4.3 Suite/RPG/City Hall/Civic Disruption): Dynamic Owner Name · Live CoS Receipt · 80%/10yr Good Standing Lock · 3 Civic Scenarios & 3 Paths · 4-Gate Relocation Market OK'
  );
}

function runPart11RpgBalanceAudit() {
  const part = 'Part11-v747-RpgBalance';
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));

  // Setup explicit 91 OVR Contract-Year Captain QB vs 72 OVR Depth Backup WR
  const roster = base.roster.map((p) => ({ ...p }));
  const qbIdx = roster.findIndex((p) => p.pos === 'QB');
  const wrIdxs = roster
    .map((p, idx) => (p.pos === 'WR' ? idx : -1))
    .filter((i) => i >= 0);
  const backupWrIdx = wrIdxs[wrIdxs.length - 1] ?? 5;

  roster[qbIdx] = {
    ...roster[qbIdx],
    ovr: 91,
    yearsLeft: 1,
    captainSlot: 'OFF1',
    captainStars: 3,
    morale: 80,
    agentId:
      roster[qbIdx].agentId && roster[qbIdx].agentId !== 'SELF_REPRESENTED'
        ? roster[qbIdx].agentId
        : 'agent_1',
  };
  roster[backupWrIdx] = {
    ...roster[backupWrIdx],
    ovr: 72,
    yearsLeft: 3,
    captainSlot: null,
    captainStars: 0,
    morale: 80,
  };

  const st: LeagueState = reconcileMasterFranchiseLedger({
    ...base,
    week: 4,
    ownerCredibilityScore: 90,
    roster,
  });

  const starQb = st.roster[qbIdx];
  const backupWr = st.roster[backupWrIdx];

  // (a) High-leverage stars push back harder than 72 OVR backups under identical polite openers
  const starEval = evaluateStage2NegotiationBalance(
    st,
    { entityType: 'PLAYER', entityId: starQb.id },
    { generosityScore: 10, stanceId: 'EMPOWER', cashCostM: 0, relationship: 40 }
  );
  const backupEval = evaluateStage2NegotiationBalance(
    st,
    { entityType: 'PLAYER', entityId: backupWr.id },
    { generosityScore: 10, stanceId: 'EMPOWER', cashCostM: 0, relationship: 40 }
  );
  checkInvariant(
    part,
    starEval.leverage.npcLeverageScore >= backupEval.leverage.npcLeverageScore + 30 &&
      starEval.leverage.tier === 'HIGH' &&
      backupEval.leverage.tier === 'LOW' &&
      starEval.dealAcceptancePct < backupEval.dealAcceptancePct &&
      starEval.dealAcceptancePct <= 56 &&
      starEval.bluffWinProbabilityPct < backupEval.bluffWinProbabilityPct,
    `Expected high-leverage star to push back much harder than 72 OVR backup: star=${JSON.stringify(starEval)}, backup=${JSON.stringify(backupEval)}`
  );

  // Also check City Hall leverage increases under opposition + long lease
  const toughCityHall: LeagueState = {
    ...st,
    cityHall: {
      ...st.cityHall,
      mayorApproval: 42,
      council: st.cityHall.council.map((c) => ({ ...c, supportScore: 38 })),
    },
    stadiumMasterPlan: st.stadiumMasterPlan
      ? { ...st.stadiumMasterPlan, leaseYearsRemaining: 14 }
      : st.stadiumMasterPlan,
  };
  const mayorLev = computeNpcLeverageProfile(toughCityHall, {
    entityType: 'COUNCIL_MAYOR',
    entityId: 'MAYOR',
  });
  checkInvariant(
    part,
    mayorLev.npcLeverageScore >= 72 && mayorLev.tier === 'HIGH',
    `Expected hostile City Council + long lease to produce HIGH municipal leverage, got ${JSON.stringify(mayorLev)}`
  );

  // (b) Breaking tracked promises creates persistent Reputation Scars (Agent +5..12% premium, Civic upfront escrow)
  const withExpiringPromises: LeagueState = {
    ...st,
    ownerPromisesLedger: [
      {
        id: 'prom_break_player',
        createdWeek: 1,
        seasonYear: st.seasonYear,
        dueWeek: 4,
        targetId: starQb.id,
        targetName: starQb.name,
        targetRole: 'QB · 91 OVR',
        entityType: 'PLAYER',
        category: 'PLAYER_EXTENSION',
        promiseText: 'Promised extension before Week 4',
        keptRewardSummary: '+10 Morale',
        brokenPenaltySummary: 'Reputation Scar',
        status: 'ACTIVE_PROMISE',
      },
      {
        id: 'prom_break_civic',
        createdWeek: 1,
        seasonYear: st.seasonYear,
        dueWeek: 4,
        targetId: 'MAYOR',
        targetName: st.cityHall.mayorName,
        targetRole: 'Mayor',
        entityType: 'COUNCIL_MAYOR',
        category: 'CITY_HALL_CHARITY_PACT',
        promiseText: 'Promised youth civic grant before Week 4',
        keptRewardSummary: '+12 Mayor Rel',
        brokenPenaltySummary: 'Civic Escrow Scar',
        status: 'ACTIVE_PROMISE',
      },
    ],
  };

  const expiredRes = evaluateExpiredPromisesForScars(withExpiringPromises);
  const scarMods = getActiveReputationScarModifiers(expiredRes.nextState);
  const agentPricingAfterScar = getSuperAgentNegotiationModifier(starQb, expiredRes.nextState);
  const mayorAfterCivicScar = evaluateStage2NegotiationBalance(
    expiredRes.nextState,
    { entityType: 'COUNCIL_MAYOR', entityId: 'MAYOR' },
    { generosityScore: 15, stanceId: 'EMPOWER', cashCostM: 0, relationship: 50 }
  );
  const decayed = decayReputationScarsOnWeekAdvance({ ...expiredRes.nextState, week: 5 });
  const decayedWeeks = decayed.worldRippleLedger?.reputationScars?.[0]?.weeksRemaining ?? 0;
  const offsetAfterKept = offsetReputationScarOnKeptPromise(decayed, 'PLAYER');
  const offsetAgentWeeks =
    offsetAfterKept.worldRippleLedger?.reputationScars?.find((s) => s.domain === 'AGENT_PLAYER')
      ?.weeksRemaining ?? 0;

  checkInvariant(
    part,
    expiredRes.newlyBrokenCount === 2 &&
      scarMods.activeAgentScars === 1 &&
      scarMods.activeCivicScars === 1 &&
      scarMods.agentAskingPricePremiumPct >= 5 &&
      scarMods.agentAskingPricePremiumPct <= 12 &&
      agentPricingAfterScar.priceMultiplier >= 1.05 &&
      agentPricingAfterScar.isGrudgeTax &&
      mayorAfterCivicScar.civicEscrowRequired &&
      mayorAfterCivicScar.dealAcceptancePct <= 42 &&
      decayedWeeks === 7 &&
      offsetAgentWeeks === 3,
    `Broken-promise Reputation Scar check failed: mods=${JSON.stringify(scarMods)}, mult=${agentPricingAfterScar.priceMultiplier}, mayorEscrow=${mayorAfterCivicScar.civicEscrowRequired}, decayed=${decayedWeeks}, offset=${offsetAgentWeeks}`
  );

  // (c) Social-Web Ripple: crossing a Captain ripples to OFF unit + chemistry; crossing a 72 OVR backup stays isolated
  const backupClash = applySocialWebNegotiationRipple(st, {
    target: { entityType: 'PLAYER', entityId: backupWr.id },
    sentiment: 'NEGATIVE',
    reasonLabel: 'Denied Backup Trade Request',
  });
  const captainClash = applySocialWebNegotiationRipple(st, {
    target: { entityType: 'PLAYER', entityId: starQb.id },
    sentiment: 'NEGATIVE',
    reasonLabel: 'Lowballed Captain QB',
  });
  checkInvariant(
    part,
    backupClash.chemistryDelta === 0 &&
      backupClash.unitTeammatesAffected === 0 &&
      backupClash.individualMoraleDelta < 0 &&
      captainClash.chemistryDelta <= -4 &&
      captainClash.unitTeammatesAffected >= 10 &&
      captainClash.unitMoraleDelta < 0 &&
      captainClash.hcAlignmentDelta < 0,
    `Social-web ripple check failed: backup=${JSON.stringify({ chem: backupClash.chemistryDelta, mates: backupClash.unitTeammatesAffected })}, captain=${JSON.stringify({ chem: captainClash.chemistryDelta, mates: captainClash.unitTeammatesAffected, hc: captainClash.hcAlignmentDelta })}`
  );

  // (d) Cash diminishing returns (rolling 4-week window + losing-season cap) & "Winning Cures All" morale valve
  const losingClub: LeagueState = {
    ...st,
    week: 10,
    liquidCash: 200,
    cityHall: { ...st.cityHall, mayorApproval: 70 },
    owners: st.owners.map((o) =>
      o.id === st.userTeamId ? { ...o, wins: 3, losses: 8, streak: -4 } : o
    ),
  };
  const dim1 = computeCashPayoutDiminishingMultiplier(losingClub, 'CIVIC_GRANT');
  const pay1 = dispatchWorldEvent(losingClub, {
    type: 'OWNER_RPG_NEGOTIATION',
    label: 'Civic Gala #1',
    reasonTag: 'Civic Gala #1',
    deltas: { cashDeltaM: -2.0, mayorApproval: 10 },
    skipReconcile: true,
  }).nextState;
  const gain1 = pay1.cityHall.mayorApproval - losingClub.cityHall.mayorApproval;

  const dim2 = computeCashPayoutDiminishingMultiplier(pay1, 'CIVIC_GRANT');
  const pay2 = dispatchWorldEvent(pay1, {
    type: 'OWNER_RPG_NEGOTIATION',
    label: 'Civic Gala #2',
    reasonTag: 'Civic Gala #2',
    deltas: { cashDeltaM: -2.0, mayorApproval: 10 },
    skipReconcile: true,
  }).nextState;
  const gain2 = pay2.cityHall.mayorApproval - pay1.cityHall.mayorApproval;

  const dim3 = computeCashPayoutDiminishingMultiplier(pay2, 'CIVIC_GRANT');
  const pay3 = dispatchWorldEvent(pay2, {
    type: 'OWNER_RPG_NEGOTIATION',
    label: 'Civic Gala #3',
    reasonTag: 'Civic Gala #3',
    deltas: { cashDeltaM: -2.0, mayorApproval: 10 },
    skipReconcile: true,
  }).nextState;
  const gain3 = pay3.cityHall.mayorApproval - pay2.cityHall.mayorApproval;

  checkInvariant(
    part,
    dim1.multiplier === 1.0 &&
      dim2.multiplier < dim1.multiplier &&
      dim3.multiplier < dim2.multiplier &&
      gain3 < gain1 &&
      pay3.cityHall.mayorApproval <= 82,
    `Cash diminishing returns failed: mults=[${dim1.multiplier},${dim2.multiplier},${dim3.multiplier}], gains=[${gain1},${gain2},${gain3}], finalMayor=${pay3.cityHall.mayorApproval}`
  );

  // Winning Cures All: 4-game win streak dampens negative morale hits vs 4-game losing spiral
  const surgingClub: LeagueState = {
    ...st,
    owners: st.owners.map((o) =>
      o.id === st.userTeamId ? { ...o, wins: 9, losses: 2, streak: 4 } : o
    ),
  };
  const surgingValve = computeWinningCuresAllValve(surgingClub);
  const spiralValve = computeWinningCuresAllValve(losingClub);
  const surgingClash = applySocialWebNegotiationRipple(surgingClub, {
    target: { entityType: 'PLAYER', entityId: backupWr.id },
    sentiment: 'NEGATIVE',
    reasonLabel: 'Minor Depth Friction',
  });
  const spiralClash = applySocialWebNegotiationRipple(losingClub, {
    target: { entityType: 'PLAYER', entityId: backupWr.id },
    sentiment: 'NEGATIVE',
    reasonLabel: 'Minor Depth Friction',
  });
  checkInvariant(
    part,
    surgingValve.tier === 'SURGING' &&
      spiralValve.tier === 'SPIRAL' &&
      surgingValve.negativeMoraleDampener < 0.6 &&
      spiralValve.negativeMoraleDampener > 1.3 &&
      Math.abs(surgingClash.individualMoraleDelta) < Math.abs(spiralClash.individualMoraleDelta),
    `Winning Cures All valve failed: surging=${surgingClash.individualMoraleDelta} (${surgingValve.negativeMoraleDampener}), spiral=${spiralClash.individualMoraleDelta} (${spiralValve.negativeMoraleDampener})`
  );

  // Save migration compatibility check for new worldRippleLedger fields
  const mig = migrateSaveState({ schemaVersion: '7.0.9', userTeamId: 'MIA', owners: [], roster: [], seasonYear: 2026 }, '7.1.0', { skipBackup: true });
  const migWrl = mig.migratedSave.worldRippleLedger as Record<string, unknown>;
  checkInvariant(
    part,
    Array.isArray(migWrl?.reputationScars) && Array.isArray(migWrl?.recentCashPayoutWeeks),
    'saveMigration.ts did not inject additive defaults for reputationScars and recentCashPayoutWeeks'
  );

  console.log(
    `✓ Part 11 PASS (v7.4.7 RPG Balance): Leverage (${starEval.leverage.npcLeverageScore} vs ${backupEval.leverage.npcLeverageScore}) · Scars (+${scarMods.agentAskingPricePremiumPct}% Agent / Civic Escrow) · Social-Web (Capt ${captainClash.chemistryDelta}% vs Depth 0%) · Diminishing Cash (${gain1}->${gain2}->${gain3}) · Win-Streak Valve (${surgingClash.individualMoraleDelta} vs ${spiralClash.individualMoraleDelta}) OK`
  );
}

function runPart12ThreeSeasonBalanceBenchmark() {
  const part = 'PART12_V748_SIM_BALANCE';

  // 1. Position-Specific Aging Windows & U-25 Snap-Share / Practice HQ Development
  const rbWin = getPositionAgingWindow('RB');
  const wrWin = getPositionAgingWindow('WR');
  const qbWin = getPositionAgingWindow('QB');
  checkInvariant(
    part,
    rbWin.peakStart === 23 &&
      rbWin.peakEnd === 27 &&
      wrWin.peakStart === 24 &&
      wrWin.peakEnd === 29 &&
      qbWin.peakStart === 26 &&
      qbWin.peakEnd === 33 &&
      rbWin.declineRate > qbWin.declineRate,
    `Position aging windows mismatch: RB=${JSON.stringify(rbWin)} WR=${JSON.stringify(wrWin)} QB=${JSON.stringify(qbWin)}`
  );

  const baseSt = createNewLeagueState('MIA');
  const rookieStarter: Player = {
    ...baseSt.roster.find((p) => p.pos === 'WR')!,
    age: 22,
    ovr: 76,
    pot: 90,
    priorSeasonGamesPlayed: 15,
    lastGameSnaps: 58,
  };
  const rookieBench: Player = {
    ...rookieStarter,
    id: 'bench_wr_test',
    ovr: 68,
    pot: 72,
    priorSeasonGamesPlayed: 2,
    lastGameSnaps: 6,
  };
  const tier4State: LeagueState = {
    ...baseSt,
    roster: [rookieStarter, ...baseSt.roster.filter((p) => p.id !== rookieStarter.id)],
    practiceFacility: baseSt.practiceFacility ? { ...baseSt.practiceFacility, tier: 4 } : undefined,
  };
  const tier1State: LeagueState = {
    ...baseSt,
    roster: [...baseSt.roster, rookieBench],
    practiceFacility: baseSt.practiceFacility ? { ...baseSt.practiceFacility, tier: 1 } : undefined,
  };
  const devStarter = computeU25DevelopmentMultiplier(rookieStarter, tier4State);
  const devBench = computeU25DevelopmentMultiplier(rookieBench, tier1State);
  checkInvariant(
    part,
    devStarter.multiplier > devBench.multiplier + 0.35,
    `U-25 dev multiplier did not reward starter snap share + POT + Tier 4 HQ (${devStarter.multiplier} vs ${devBench.multiplier})`
  );

  // 2. Automatic Practice Squad Injury Promotion
  const injuredRoster = baseSt.roster.map((p) =>
    p.pos === 'QB' ? { ...p, injuryWeeks: 4, injuryType: 'Shoulder Sprain' } : p
  );
  const healthyPsQb: Player = {
    ...baseSt.roster.find((p) => p.pos === 'QB')!,
    id: 'ps_emergency_qb',
    name: 'Emergency PS QB',
    injuryWeeks: 0,
  };
  const promotedRes = promoteBackupsForInjuredStarters(injuredRoster, [healthyPsQb]);
  checkInvariant(
    part,
    promotedRes.promotedCount === 1 &&
      promotedRes.roster.some((p) => p.pos === 'QB' && (p.injuryWeeks || 0) === 0),
    `Injury backup auto-promotion failed: promoted=${promotedRes.promotedCount}`
  );

  // 3. Coaching, Scheme Fit & Stadium Weather Modifiers
  const idealRoster = baseSt.roster.map((p) => ({ ...p, schemeFit: 92, injuryWeeks: 0 }));
  const mismatchRoster = baseSt.roster.map((p) => ({ ...p, schemeFit: 64, injuryWeeks: 0 }));
  const idealImpact = computeCoachingAndSchemeFitModifier(idealRoster, null, 90);
  const mismatchImpact = computeCoachingAndSchemeFitModifier(mismatchRoster, null, 68);
  checkInvariant(
    part,
    idealImpact.schemeFitTier === 'IDEAL_FIT' &&
      mismatchImpact.schemeFitTier === 'MISMATCH' &&
      idealImpact.totalCombinedModifier > 2.0 &&
      mismatchImpact.totalCombinedModifier < -2.0 &&
      idealImpact.totalCombinedModifier <= 3.6 &&
      mismatchImpact.totalCombinedModifier >= -3.2,
    `Coaching/scheme fit bounds failed: ideal=${idealImpact.totalCombinedModifier}, mismatch=${mismatchImpact.totalCombinedModifier}`
  );

  const domeWeather = computeStadiumWeatherImpact(
    { id: 'LV', abbr: 'LV', roofType: 'Fixed Dome' },
    15
  );
  const blizzardWeather = computeStadiumWeatherImpact(
    { id: 'BUF', abbr: 'BUF', roofType: 'Open-Air' },
    15
  );
  checkInvariant(
    part,
    domeWeather.isControlledDome &&
      blizzardWeather.isSevereOutdoorWeather &&
      blizzardWeather.deepPassYdsMult < domeWeather.deepPassYdsMult &&
      blizzardWeather.rushYdsMult > domeWeather.rushYdsMult &&
      blizzardWeather.fgAccuracyBonusPct < domeWeather.fgAccuracyBonusPct,
    `Stadium weather differentiation failed: dome=${JSON.stringify(domeWeather)}, outdoor=${JSON.stringify(blizzardWeather)}`
  );

  // 4. Star Separation Over a 17-Game Sample (92 OVR Stars vs. 72 OVR Backups)
  let starPassTotal = 0;
  let backupPassTotal = 0;
  let starRushTotal = 0;
  let backupRushTotal = 0;
  let starSacksTotal = 0;
  let backupSacksTotal = 0;
  let sSeed = 20260748;
  const detRand = () => {
    sSeed = (sSeed * 1664525 + 1013904223) >>> 0;
    return sSeed / 4294967296;
  };
  for (let g = 0; g < 17; g++) {
    const starBox = computeCalibratedTeamBoxStats({
      offOvr: 88,
      oppDefOvr: 78,
      score: 28,
      starterQbOvr: 92,
      starterRbOvr: 91,
      starterWrOvr: 92,
      topPassRusherOvr: 92,
      weather: domeWeather,
      schemeShiftPct: 2,
      rng: detRand,
    });
    const backupBox = computeCalibratedTeamBoxStats({
      offOvr: 73,
      oppDefOvr: 78,
      score: 17,
      starterQbOvr: 72,
      starterRbOvr: 72,
      starterWrOvr: 72,
      topPassRusherOvr: 72,
      weather: domeWeather,
      schemeShiftPct: -1,
      rng: detRand,
    });
    checkInvariant(
      part,
      Math.round(starBox.topRusherSacks * 2) === starBox.topRusherSacks * 2 &&
        Math.round(backupBox.topRusherSacks * 2) === backupBox.topRusherSacks * 2,
      `Non-.0/.5 sack value detected: star=${starBox.topRusherSacks}, backup=${backupBox.topRusherSacks}`
    );
    starPassTotal += starBox.passYds;
    backupPassTotal += backupBox.passYds;
    starRushTotal += starBox.rb1Yds;
    backupRushTotal += backupBox.rb1Yds;
    starSacksTotal += starBox.topRusherSacks;
    backupSacksTotal += backupBox.topRusherSacks;
  }
  checkInvariant(
    part,
    starPassTotal >= 4300 &&
      starPassTotal <= 5300 &&
      starPassTotal > backupPassTotal + 1000 &&
      starRushTotal >= 1350 &&
      starRushTotal <= 1950 &&
      starRushTotal > backupRushTotal + 350 &&
      starSacksTotal >= 13.0 &&
      starSacksTotal <= 22.0 &&
      starSacksTotal > backupSacksTotal + 5.0,
    `Star separation out of bounds: pass(${starPassTotal} vs ${backupPassTotal}), rush(${starRushTotal} vs ${backupRushTotal}), sacks(${starSacksTotal} vs ${backupSacksTotal})`
  );

  // 5. Continuous 3-Season 32-Team Benchmark (1,632 games + 3 offseasons + AI GM cap/roster sanity)
  let simState = createNewLeagueState('MIA');
  const seasonSummaries: string[] = [];

  for (let yr = 1; yr <= 3; yr++) {
    const seasonTeamPoints: Record<string, number> = {};
    const seasonTeamPassYds: Record<string, number> = {};
    const seasonTeamRushYds: Record<string, number> = {};
    const seasonQbYds: Record<string, number> = {};
    const seasonRbYds: Record<string, number> = {};
    const seasonRusherSacks: Record<string, number> = {};
    let totalGames = 0;
    let totalPoints = 0;
    let totalPassYds = 0;
    let totalRushYds = 0;

    const ownersById: Record<string, FranchiseOwner> = {};
    simState.owners.forEach((o) => {
      ownersById[o.id] = { ...o, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0, streak: 0 };
    });

    for (let wkIdx = 0; wkIdx < simState.schedule.length; wkIdx++) {
      const weekNum = wkIdx + 1;
      for (const g of simState.schedule[wkIdx]) {
        const home = ownersById[g.homeId];
        const away = ownersById[g.awayId];
        if (!home || !away) continue;
        const box = simulateGameMatchup(
          home,
          away,
          simState.userTeamId,
          simState.roster,
          0,
          undefined,
          g.broadcastSlot,
          weekNum,
          simState.staff
        );
        totalGames += 1;
        totalPoints += box.homeScore + box.awayScore;
        totalPassYds += box.teamStats.homePassYds + box.teamStats.awayPassYds;
        totalRushYds += box.teamStats.homeRushYds + box.teamStats.awayRushYds;

        seasonTeamPoints[home.id] = (seasonTeamPoints[home.id] || 0) + box.homeScore;
        seasonTeamPoints[away.id] = (seasonTeamPoints[away.id] || 0) + box.awayScore;
        seasonTeamPassYds[home.id] = (seasonTeamPassYds[home.id] || 0) + box.teamStats.homePassYds;
        seasonTeamPassYds[away.id] = (seasonTeamPassYds[away.id] || 0) + box.teamStats.awayPassYds;
        seasonTeamRushYds[home.id] = (seasonTeamRushYds[home.id] || 0) + box.teamStats.homeRushYds;
        seasonTeamRushYds[away.id] = (seasonTeamRushYds[away.id] || 0) + box.teamStats.awayRushYds;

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

        // Parse leader stats for passing, rushing & .0/.5 sacks
        const tallyLeaders = (teamId: string, leaders: typeof box.homeLeaders) => {
          const passLine = leaders.find((l) => l.unit === 'PASS');
          const rushLine = leaders.find((l) => l.unit === 'RUSH');
          const defLine = leaders.find((l) => l.unit === 'DEF');
          const pMatch = passLine?.line.match(/(\d+)\s+YDS/);
          if (pMatch) {
            const k = `${teamId}:${passLine!.name}`;
            seasonQbYds[k] = (seasonQbYds[k] || 0) + Number(pMatch[1]);
          }
          const rMatch = rushLine?.line.match(/(\d+)\s+YDS/);
          if (rMatch) {
            const k = `${teamId}:${rushLine!.name}`;
            seasonRbYds[k] = (seasonRbYds[k] || 0) + Number(rMatch[1]);
          }
          const sMatch = defLine?.line.match(/(\d+(?:\.\d+)?)\s+SCK/);
          if (sMatch) {
            const sck = Number(sMatch[1]);
            checkInvariant(
              part,
              Math.round(sck * 2) === sck * 2,
              `Yr ${yr} Wk ${weekNum} ${teamId}: non-.0/.5 sack line "${defLine!.line}"`
            );
            const k = `${teamId}:${defLine!.name}`;
            seasonRusherSacks[k] = round2((seasonRusherSacks[k] || 0) + sck);
          }
        };
        tallyLeaders(home.id, box.homeLeaders);
        tallyLeaders(away.id, box.awayLeaders);
      }
    }

    const avgPpg = round2(totalPoints / (totalGames * 2));
    const avgPassYpg = round2(totalPassYds / (totalGames * 2));
    const avgRushYpg = round2(totalRushYds / (totalGames * 2));
    const topPasserYds = Math.max(...Object.values(seasonQbYds));
    const topRusherYds = Math.max(...Object.values(seasonRbYds));
    const topSacks = Math.max(...Object.values(seasonRusherSacks));

    checkInvariant(
      part,
      avgPpg >= 20.5 && avgPpg <= 25.5,
      `Yr ${yr}: League avg PPG ${avgPpg} outside pro-football target [20.5, 25.5]`
    );
    checkInvariant(
      part,
      avgPassYpg >= 195 && avgPassYpg <= 255,
      `Yr ${yr}: League avg net Pass YPG ${avgPassYpg} outside [195, 255]`
    );
    checkInvariant(
      part,
      avgRushYpg >= 95 && avgRushYpg <= 140,
      `Yr ${yr}: League avg Rush YPG ${avgRushYpg} outside [95, 140]`
    );
    checkInvariant(
      part,
      topPasserYds >= 4000 && topPasserYds <= 5750,
      `Yr ${yr}: League passing leader ${topPasserYds} yds outside [4000, 5750]`
    );
    checkInvariant(
      part,
      topRusherYds >= 1250 && topRusherYds <= 2150,
      `Yr ${yr}: League rushing leader ${topRusherYds} yds outside [1250, 2150]`
    );
    checkInvariant(
      part,
      topSacks >= 12.0 && topSacks <= 24.5,
      `Yr ${yr}: League sack leader ${topSacks} outside [12.0, 24.5]`
    );

    seasonSummaries.push(
      `Y${yr}(PPG=${avgPpg},Pass=${avgPassYpg},Rush=${avgRushYpg},TopQB=${topPasserYds},TopRB=${topRusherYds},TopSck=${topSacks})`
    );

    // Advance offseason with real engine aging + AI GM roster/cap sanity
    const nextCap = round2(simState.salaryCap * 1.07);
    const updatedOwners = Object.values(ownersById);
    const agedState = applyAnnualPlayerAndStaffAgingCurve({
      ...simState,
      seasonYear: simState.seasonYear + 1,
      salaryCap: nextCap,
      salaryFloor: round2(nextCap * 0.89),
      owners: updatedOwners,
    });

    // Verify ALL 31 AI teams maintain exact 53-man rosters, position caps (no hoarding), and Salary Cap sanity
    for (const owner of agedState.owners) {
      if (owner.id === agedState.userTeamId) continue;
      const r = owner.rivalRoster || [];
      checkInvariant(
        part,
        r.length === 53,
        `Yr ${yr} Offseason AI ${owner.abbr}: roster length ${r.length} !== 53`
      );
      for (const [pos, lim] of Object.entries(AI_POSITION_LIMITS) as Array<
        [Player['pos'], { min: number; max: number }]
      >) {
        const cnt = r.filter((p) => p.pos === pos).length;
        checkInvariant(
          part,
          cnt >= lim.min && cnt <= lim.max,
          `Yr ${yr} Offseason AI ${owner.abbr}: ${pos} count ${cnt} violates [${lim.min}, ${lim.max}]`
        );
      }
      const capUsed = round2(
        r.reduce((s, p) => s + (p.baseSalary || 0) + (p.signingBonusProrated || 0), 0)
      );
      checkInvariant(
        part,
        capUsed <= nextCap + 0.5 && capUsed >= nextCap * 0.88,
        `Yr ${yr} Offseason AI ${owner.abbr}: capUsed $${capUsed}M outside [88%, 100%] of $${nextCap}M cap`
      );
    }

    // Verify user club cap/roster and reset for next season
    const sanitizedUser = enforceAiTeamRosterAndCapSanity({
      team: agedState.owners.find((o) => o.id === agedState.userTeamId)!,
      roster: agedState.roster,
      salaryCapM: nextCap,
      seasonYear: agedState.seasonYear,
    });
    const resetOwners = agedState.owners.map((o) => ({
      ...o,
      wins: 0,
      losses: 0,
      ties: 0,
      pf: 0,
      pa: 0,
      streak: 0,
    }));
    simState = reconcileMasterFranchiseLedger({
      ...agedState,
      roster: sanitizedUser.roster,
      depthChart: buildDepthChart(sanitizedUser.roster),
      owners: resetOwners,
      schedule: generateSchedule(resetOwners, { eighteenGameSeason: false }),
      phase: 'Regular Season',
      week: 1,
    });
  }

  // Verify zero NaN/null violations & lean serializedSaveKb after 3 full continuous seasons
  const sweepViolations = sweepLeagueState(simState, 'PART12_3SEASON');
  checkInvariant(
    part,
    sweepViolations.length === 0,
    `3-season sweep detected ${sweepViolations.length} NaN/null violations: ${sweepViolations.slice(0, 3).map((s) => `${s.rule}: ${s.detail}`).join(', ')}`
  );
  const saveKb = Math.round(JSON.stringify(serializeDynastyState(simState)).length / 1024);
  checkInvariant(
    part,
    saveKb <= 1400,
    `3-season serializedSaveKb bloated: ${saveKb} KB`
  );

  console.log(
    `✓ Part 12 PASS (v7.4.8 3-Season Balance Benchmark): ${seasonSummaries.join(' | ')} · StarSep(QB ${starPassTotal} vs ${backupPassTotal}, Sck ${starSacksTotal} vs ${backupSacksTotal}) · 32-Team Cap/53-Man OK · Save=${saveKb}KB`
  );
}

function runPart13DraftPolishBannersAndCampUdfaAudit() {
  const part = 'PART13_V749_DRAFT_BANNERS_UDFA';

  // 1. Global Banner Image Alignment Audit (Palm Beach Summit & Honors Gala dedicated assets on disk)
  checkInvariant(
    part,
    DEFAULT_SCENE_ASSET_URLS.ownersSummit === '/assets/owners-summit.webp' &&
      DEFAULT_SCENE_ASSET_URLS.honorsGala === '/assets/honors-gala.webp',
    `Banner mapping mismatch: ownersSummit=${DEFAULT_SCENE_ASSET_URLS.ownersSummit}, honorsGala=${DEFAULT_SCENE_ASSET_URLS.honorsGala}`
  );
  const summitPath = path.join(process.cwd(), 'public', 'assets', 'owners-summit.webp');
  const galaPath = path.join(process.cwd(), 'public', 'assets', 'honors-gala.webp');
  checkInvariant(
    part,
    fs.existsSync(summitPath) &&
      fs.statSync(summitPath).size > 20000 &&
      fs.existsSync(galaPath) &&
      fs.statSync(galaPath).size > 20000,
    'Missing or empty dedicated owners-summit.webp / honors-gala.webp files in public/assets/'
  );

  // 2. Revolving-Door Trade Hotline: expires passed picks & rotates fresh rival GM packages
  const baseSt = createNewLeagueState('MIA');
  const draftStateSt: LeagueState = {
    ...baseSt,
    phase: 'Offseason',
    week: 5,
    customDraftClass: generateCustomDraftClass(baseSt.seasonYear, 250),
    offseasonDraftState: {
      currentRound: 1,
      currentOverallPick: 1,
      draftCompleted: false,
      udfaBlitzCompleted: false,
      userDraftedRookies: [],
      recentPicksLog: [],
    },
  };
  const offersPick1 = reconcileRevolvingTradeHotlineOffers(draftStateSt, 1, {
    forceFreshRotation: true,
  });
  checkInvariant(
    part,
    offersPick1.length >= 2 && offersPick1.every((o) => o.userPickNo === 1),
    `Pick #1 Trade Hotline offers invalid: ${offersPick1.length}`
  );
  // Advance past Pick #1 -> Pick #5 with stale Pick #1 offers in state -> must expire all Pick #1 offers & generate Pick #5 offers
  const stPick5: LeagueState = {
    ...draftStateSt,
    pendingDraftTradeUpOffers: offersPick1,
    customDraftClass: (draftStateSt.customDraftClass || []).slice(4),
    offseasonDraftState: {
      ...draftStateSt.offseasonDraftState!,
      currentOverallPick: 5,
    },
  };
  const offersPick5 = reconcileRevolvingTradeHotlineOffers(stPick5, 5);
  const pick1Ids = new Set(offersPick1.map((o) => o.id));
  checkInvariant(
    part,
    offersPick5.length >= 2 &&
      offersPick5.every((o) => o.userPickNo === 5 && !pick1Ids.has(o.id)),
    'Revolving Trade Hotline failed to expire Pick #1 offers or rotate fresh Pick #5 packages'
  );
  const offersCompleted = reconcileRevolvingTradeHotlineOffers(
    {
      ...stPick5,
      offseasonDraftState: { ...stPick5.offseasonDraftState!, draftCompleted: true, currentOverallPick: 224 },
    },
    224
  );
  checkInvariant(
    part,
    offersCompleted.length === 0,
    `Completed draft should have 0 active hotline offers, got ${offersCompleted.length}`
  );

  // 3. 32-Team Draft Grades & GM/HC Executive Reactions
  const recap = compute32TeamDraftRecapAndGrades({
    ...stPick5,
    offseasonDraftState: {
      ...stPick5.offseasonDraftState!,
      currentRound: 7,
      currentOverallPick: 224,
      draftCompleted: true,
      userDraftedRookies: (draftStateSt.customDraftClass || []).slice(0, 7).map((pr, idx) => ({
        pickNo: idx * 32 + 12,
        round: idx + 1,
        prospect: pr,
      })),
    },
  });
  checkInvariant(
    part,
    recap.teamGrades.length === 32 &&
      recap.userRank >= 1 &&
      recap.userRank <= 32 &&
      Boolean(recap.gmReaction.name && recap.gmReaction.grade && recap.gmReaction.quote) &&
      Boolean(recap.hcReaction.name && recap.hcReaction.grade && recap.hcReaction.quote),
    `32-Team Draft Recap invalid: teams=${recap.teamGrades.length}, userRank=${recap.userRank}`
  );

  // 4. Unsigned UDFA Rookies merged cleanly into Free Agency pool with 0 duplicates
  const mergedFa = mergeUnsignedRookiesIntoFreeAgencyPool(stPick5);
  const udfaInFa = mergedFa.filter((p) => p.acquiredVia === 'Undrafted Rookie FA');
  checkInvariant(
    part,
    udfaInFa.length >= 10,
    `Expected >=10 unsigned UDFA rookies merged into Free Agency pool, got ${udfaInFa.length}`
  );

  console.log(
    `✓ Part 13 PASS (v7.4.9 Banners, Revolving Hotline, 32-Team Draft Grades & Camp/FA UDFAs): PalmBeach/Gala WebPs OK · Hotline P#1->P#5 rotated (${offersPick1.length}->${offersPick5.length}->0) · 32 Teams Graded (User ${recap.userTeamRow.grade} #${recap.userRank}/32, GM ${recap.gmReaction.grade}, HC ${recap.hcReaction.grade}) · ${udfaInFa.length} UDFAs in FA`
  );
}

function runPart14NflScheduleRotationAndSelfRepAgentAudit() {
  const part = 'PART14_V750_NFL_SCHEDULE_AND_AGENT';
  const baseSt = createNewLeagueState('MIA');
  const ownersById = new Map(baseSt.owners.map((o) => [o.id, o]));

  // 1. Verify True NFL 17-Game Annual Rotating Schedule across Seasons 2026, 2027, 2028
  const sched2026 = generateSchedule(baseSt.owners, { eighteenGameSeason: false, seasonYear: 2026 });
  const sched2027 = generateSchedule(baseSt.owners, { eighteenGameSeason: false, seasonYear: 2027 });
  const sched2028 = generateSchedule(baseSt.owners, { eighteenGameSeason: false, seasonYear: 2028 });

  const auditSingleSeasonSchedule = (
    label: string,
    sched: typeof sched2026,
    expectedAgc9Home: boolean
  ) => {
    checkInvariant(part, sched.length === 18, `${label}: expected 18 weeks, got ${sched.length}`);
    const totalGames = sched.reduce((s, wk) => s + wk.length, 0);
    checkInvariant(part, totalGames === 272, `${label}: expected 272 games, got ${totalGames}`);

    // Week 18 must be 100% divisional rivalry games
    const wk18AllDiv = sched[17].every((g) => {
      const h = ownersById.get(g.homeId);
      const a = ownersById.get(g.awayId);
      return Boolean(h && a && h.div === a.div);
    });
    checkInvariant(part, wk18AllDiv && sched[17].length === 16, `${label}: Week 18 must be 16 divisional games`);

    for (const team of baseSt.owners) {
      let playedCount = 0;
      let homeCount = 0;
      let divCount = 0;
      const byeWeeks: number[] = [];
      for (let wIdx = 0; wIdx < sched.length; wIdx++) {
        const g = sched[wIdx].find((x) => x.homeId === team.id || x.awayId === team.id);
        if (!g) {
          byeWeeks.push(wIdx + 1);
        } else {
          playedCount += 1;
          if (g.homeId === team.id) homeCount += 1;
          const opp = ownersById.get(g.homeId === team.id ? g.awayId : g.homeId);
          if (opp && opp.div === team.div) divCount += 1;
        }
      }
      checkInvariant(part, playedCount === 17, `${label} ${team.abbr}: played ${playedCount} !== 17`);
      checkInvariant(
        part,
        byeWeeks.length === 1 && byeWeeks[0] >= 5 && byeWeeks[0] <= 14,
        `${label} ${team.abbr}: byeWeeks=${JSON.stringify(byeWeeks)} not strictly 1 bye in Weeks 5-14`
      );
      checkInvariant(part, divCount === 6, `${label} ${team.abbr}: divisional games ${divCount} !== 6`);
      const isAgc = team.conf === 'AGC';
      const expectedHome = isAgc ? (expectedAgc9Home ? 9 : 8) : expectedAgc9Home ? 8 : 9;
      checkInvariant(
        part,
        homeCount === expectedHome,
        `${label} ${team.abbr} (${team.conf}): homeCount=${homeCount} !== expected ${expectedHome}`
      );
    }
  };

  auditSingleSeasonSchedule('Season 2026', sched2026, true);
  auditSingleSeasonSchedule('Season 2027', sched2027, false);
  auditSingleSeasonSchedule('Season 2028', sched2028, true);

  // Verify Season 2027 is distinctly different from Season 2026 for the user team
  const sigForUser = (sched: typeof sched2026) =>
    sched
      .map((wk, idx) => {
        const g = wk.find((x) => x.homeId === baseSt.userTeamId || x.awayId === baseSt.userTeamId);
        if (!g) return `W${idx + 1}:BYE`;
        return `W${idx + 1}:${g.homeId === baseSt.userTeamId ? 'H' : 'A'}-${g.homeId === baseSt.userTeamId ? g.awayId : g.homeId}`;
      })
      .join('|');
  const sig26 = sigForUser(sched2026);
  const sig27 = sigForUser(sched2027);
  const sig28 = sigForUser(sched2028);
  checkInvariant(
    part,
    sig26 !== sig27 && sig27 !== sig28 && sig26 !== sig28,
    'Annual schedule rotation produced identical schedules across consecutive seasons!'
  );

  // 2. Verify ~12% Self-Represented (No Agent) League Distribution & +2 Negotiation Edge Bonus
  const allLeaguePlayers: Player[] = [
    ...baseSt.roster,
    ...baseSt.owners.flatMap((o) => (o.id === baseSt.userTeamId ? [] : o.rivalRoster || [])),
  ];
  const selfRepPlayers = allLeaguePlayers.filter((p) => isPlayerSelfRepresented(p));
  const selfRepPct = (selfRepPlayers.length / Math.max(1, allLeaguePlayers.length)) * 100;
  checkInvariant(
    part,
    selfRepPlayers.length >= 40 && selfRepPct >= 8 && selfRepPct <= 16,
    `Expected ~12% Self-Represented players across 32 teams, got ${selfRepPlayers.length}/${allLeaguePlayers.length} (${selfRepPct.toFixed(1)}%)`
  );
  const selfRepMod = getSuperAgentNegotiationModifier(selfRepPlayers[0], baseSt);
  checkInvariant(
    part,
    selfRepMod.isSelfRepresented &&
      selfRepMod.negotiationBonusPoints === 2 &&
      selfRepMod.priceMultiplier < 1.0 &&
      selfRepMod.entry.fullDisplayTitle === 'Self-Represented (No Agent)',
    `Self-Represented negotiation modifier invalid: ${JSON.stringify(selfRepMod)}`
  );

  console.log(
    `✓ Part 14 PASS (v7.5.0 NFL 17-Game Rotation & Self-Rep Agents): 2026/2027/2028 all 32x17G/1-Bye(Wk5-14)/6-Div/Wk18-Div/9v8-Home alternating OK · Distinct annual slates OK · Self-Represented ${selfRepPlayers.length}/${allLeaguePlayers.length} (${selfRepPct.toFixed(1)}%, +2 Edge)`
  );
}

// ============================================================================
// PART 15: v7.5.1 UNIFIED STAFF METRICS, 32-TEAM DEPT RANKINGS & SURNAME SUFFIX
// ============================================================================
function runPart15UnifiedStaffAndSuffixAudit() {
  const part = 'L3_V751_STAFF_AND_SUFFIX';
  const st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));

  // 1. Surname suffix extraction (must preserve Chong II, Marino Jr., Hopkins III, etc.)
  const cases: Array<[string, string]> = [
    ['Marcus Chong II', 'Chong II'],
    ['Dan Marino Jr.', 'Marino Jr.'],
    ['DeAndre Hopkins III', 'Hopkins III'],
    ['Kenneth Walker IV', 'Walker IV'],
    ['Steve Smith Sr.', 'Smith Sr.'],
    ['Dr. Priya Nair', 'Nair'],
    ['Tua Tagovailoa', 'Tagovailoa'],
  ];
  for (const [input, expected] of cases) {
    const got = extractDisplaySurname(input);
    checkInvariant(
      part,
      got === expected,
      `extractDisplaySurname("${input}") expected "${expected}", got "${got}"`
    );
  }

  // 2. Staff Header Metrics (37/37 seats, live alignment, OpEx, EXEC/OFF/DEF/MED ratings)
  const metrics = computeStaffHeaderMetrics(st);
  checkInvariant(
    part,
    metrics.totalSeats === 37 &&
      metrics.filledCount === 37 &&
      metrics.alignmentPct >= 10 &&
      metrics.alignmentPct <= 99 &&
      metrics.totalOpExM > 20 &&
      metrics.execOvr >= 60 &&
      metrics.offOvr >= 60 &&
      metrics.defOvr >= 60 &&
      metrics.medOvr >= 60,
    `Staff header metrics out of range: ${JSON.stringify(metrics)}`
  );

  // 3. Staff Department Rankings (7 departments ranked 1st..32nd vs 32 NFU clubs)
  const rankings = computeStaffDepartmentLeagueRankings(st);
  checkInvariant(
    part,
    rankings.length === 7 &&
      rankings.every(
        (r) =>
          r.rank >= 1 &&
          r.rank <= 32 &&
          /^\d+(st|nd|rd|th)$/.test(r.rankOrdinal) &&
          r.deptOvr >= 60 &&
          r.deptOvr <= 99 &&
          Boolean(r.leadName)
      ),
    `Staff department rankings invalid: ${JSON.stringify(rankings)}`
  );

  console.log(
    `✓ Part 15 PASS (v7.5.1 Staff Metrics, 32-Team Dept Rankings & Suffix Fix): 7/7 surname cases OK · ${metrics.filledCount}/${metrics.totalSeats} Staff Filled (${metrics.alignmentPct}% Align, $${metrics.totalOpExM.toFixed(1)}M OpEx) · 7/7 Dept Rankings (1st–32nd) OK`
  );
}

// ============================================================================
// PART 16: v7.5.2 320-PROSPECT DRAFT + UDFA ROUTING, 15-RULE LEGISLATIVE CAROUSEL & FINANCE BRIEF
// ============================================================================
async function runPart16V752LegislationDraftAndFinanceBriefAudit() {
  const part = 'L3_V752_LEGISLATION_DRAFT_FINANCE';
  const {
    buildInitialAnnualOwnersMeetingsState,
    applyOwnersMeetingWhipAction,
    callOwnersMeetingRollCallVote,
    resetAnnualOwnersMeetingsForNewOffseason,
  } = await import('../src/AnnualOwnersMeetingsPanel');
  const { generatePostDraftUdfaFrenzy25 } = await import('../src/offseason41Engine');

  // 1. 320-Prospect Draft Class Generation + Automatic Stage 6 UDFA Leftover Routing
  const regSt = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  checkInvariant(
    part,
    (regSt.customDraftClass?.length || 0) >= 300 && regSt.customDraftClass?.length === 320,
    `Expected 320 prospects at boot, got ${regSt.customDraftClass?.length}`
  );
  const nextYearClass = generateCustomDraftClass(2027);
  checkInvariant(
    part,
    nextYearClass.length === 320,
    `Expected generateCustomDraftClass default to produce 320 prospects, got ${nextYearClass.length}`
  );

  // Simulate 245 drafted picks -> verify remaining 75 undrafted prospects populate Stage 6 Camp UDFAs
  const drafted245 = nextYearClass.slice(0, 245);
  const leftover75Ids = new Set(nextYearClass.slice(245).map((p) => `udfa_from_draft_${p.id}`));
  const postDraftSt: LeagueState = {
    ...regSt,
    phase: 'Offseason',
    week: 6,
    customDraftClass: nextYearClass,
    offseasonDraftState: {
      currentOverallPick: 246,
      currentRound: 7,
      draftCompleted: true,
      userDraftedRookies: [],
      recentPicksLog: drafted245.map((p, idx) => ({
        pickNo: idx + 1,
        round: Math.min(7, Math.floor(idx / 35) + 1),
        teamAbbr: 'NFU',
        playerName: p.name,
        pos: p.pos,
        college: p.college,
        ovr: p.ovr,
      })),
      udfaBlitzCompleted: false,
    },
  };
  const stage6Udfas = generatePostDraftUdfaFrenzy25(postDraftSt);
  const matchedFromLeftovers = stage6Udfas.filter((u) => leftover75Ids.has(u.id)).length;
  checkInvariant(
    part,
    stage6Udfas.length >= 60 && matchedFromLeftovers >= 60,
    `Expected >=60 undrafted 320-class leftovers in Stage 6 UDFAs, got total=${stage6Udfas.length}, matched=${matchedFromLeftovers}`
  );

  // 2. Offseason-Only Legislative Voting Lock + 15+ Rule Rotating Carousel (16 with v7.5.4 Local Rev Eq 15%)
  const summitInit = buildInitialAnnualOwnersMeetingsState(regSt);
  checkInvariant(
    part,
    summitInit.resolutions.length >= 15 &&
      summitInit.activeDocketIds.length === 3 &&
      (summitInit.legislativeQueue?.length || 0) >= 15,
    `Expected >=15-rule carousel with 3 active docket proposals, got res=${summitInit.resolutions.length}, docket=${summitInit.activeDocketIds.length}, q=${summitInit.legislativeQueue?.length}`
  );

  // In-Season vote MUST be blocked cleanly
  const blockedInSeason = callOwnersMeetingRollCallVote(
    { ...regSt, phase: 'Regular Season', annualOwnersMeetings: summitInit },
    summitInit.activeDocketIds[0],
    'YES'
  );
  checkInvariant(
    part,
    !blockedInSeason.passed && /Offseason Palm Beach Owners Summit/i.test(blockedInSeason.headline),
    `Expected in-season boardroom vote to be locked, got: ${JSON.stringify(blockedInSeason)}`
  );

  // In Offseason: Pass Rule #1 (>=24/32) -> permanently removed from queue; Defeat Rule #2 (<24/32) -> rotated to BACK of queue!
  let offSt: LeagueState = {
    ...regSt,
    phase: 'Offseason',
    week: 3,
    annualOwnersMeetings: summitInit,
  };
  const rule1Id = summitInit.activeDocketIds[0];
  const rule2Id = summitInit.activeDocketIds[1];
  const rule3Id = summitInit.activeDocketIds[2];

  // Whip YES (+3) + vote YES (+1) -> 21 + 3 + 1 = 25 >= 24 (PASS)
  offSt = applyOwnersMeetingWhipAction(offSt, rule1Id, 'YACHT_DINNER', 'WHIP_YES').nextState;
  const passResult = callOwnersMeetingRollCallVote(offSt, rule1Id, 'YES');
  offSt = passResult.nextState;
  checkInvariant(
    part,
    passResult.passed &&
      offSt.annualOwnersMeetings!.ratifiedRuleIds.includes(rule1Id) &&
      !(offSt.annualOwnersMeetings!.legislativeQueue || []).includes(rule1Id),
    `Passed rule ${rule1Id} was not permanently removed from queue: passed=${passResult.passed}`
  );

  // Vote NO on Rule #2 (20 < 24 -> DEFEATED) -> MUST rotate to the back of legislativeQueue!
  const defeatResult = callOwnersMeetingRollCallVote(offSt, rule2Id, 'NO');
  offSt = defeatResult.nextState;
  const qAfterDefeat = offSt.annualOwnersMeetings!.legislativeQueue || [];
  checkInvariant(
    part,
    !defeatResult.passed && qAfterDefeat[qAfterDefeat.length - 1] === rule2Id,
    `Defeated rule ${rule2Id} did not rotate to back of queue (tail=${qAfterDefeat[qAfterDefeat.length - 1]})`
  );

  // Next Offseason reset serves next 3 rules from front of rotated queue (rule3Id + 2 brand-new rules, rule1Id gone, rule2Id at back)
  const nextYearSummit = resetAnnualOwnersMeetingsForNewOffseason(offSt, 2027);
  checkInvariant(
    part,
    nextYearSummit.activeDocketIds.length === 3 &&
      nextYearSummit.activeDocketIds[0] === rule3Id &&
      !nextYearSummit.activeDocketIds.includes(rule1Id) &&
      !nextYearSummit.activeDocketIds.includes(rule2Id) &&
      (nextYearSummit.legislativeQueue || [])[nextYearSummit.legislativeQueue!.length - 1] === rule2Id,
    `Next-season legislative rotation mismatch: docket=${nextYearSummit.activeDocketIds.join(',')}`
  );

  // 3. Weekly Chief of Staff Financial Brief Memo
  const sampleLedgerEntry: LeagueState['ledger'][number] = {
    week: 1,
    opponent: 'BUF',
    isHome: true,
    attendance: 67500,
    gateReceipts: 11.4,
    ancillaryRev: 3.1,
    broadcastRev: 11.4,
    sponsorRev: 2.8,
    municipalTaxCredit: 0,
    bonusRecoupmentCredit: 0,
    totalRevenue: 28.7,
    weeklyPlayerPayroll: 12.1,
    weeklyStaffPayroll: 1.9,
    weeklyMaint: 0.7,
    weeklyPerksCost: 0.25,
    grievanceAndSponsorPenalty: 0,
    luxTaxPenalty: 0,
    totalExpenses: 14.95,
    netIncome: 13.75,
    endingCash: 195.0,
  };
  const briefMail = buildWeeklyChiefOfStaffFinancialBrief(regSt, sampleLedgerEntry, 1);
  checkInvariant(
    part,
    Boolean(briefMail.financeGrade && /^(A\+|A|A-|B\+|B|B-|C\+|C|D|F)$/.test(briefMail.financeGrade)) &&
      briefMail.actionTab === 'finance' &&
      /Open Finances/i.test(briefMail.actionTabLabel || '') &&
      briefMail.body.includes('Gate Receipts') &&
      briefMail.body.includes('National TV Share') &&
      briefMail.body.includes('Net Weekly Cash Flow'),
    `Weekly Chief of Staff Financial Brief invalid: ${JSON.stringify({ subject: briefMail.subject, grade: briefMail.financeGrade, actionTab: briefMail.actionTab })}`
  );

  console.log(
    `✓ Part 16 PASS (v7.5.2 320-Prospect Draft/UDFA, 15-Rule Carousel & Weekly Finance Brief): 320 prospects -> ${stage6Udfas.length} Stage 6 UDFAs · 15-rule carousel (in-season locked, pass removed, fail rotated to back) · CoS Finance Brief Grade ${briefMail.financeGrade}`
  );
}

// ============================================================================
// PART 17: v7.5.3 2D FIELD 2-YD TD RUN TRAJECTORY & WEEKLY GM POST-GAME BRIEF
// ============================================================================
async function runPart17V753TrajectoryAndGmBriefAudit() {
  const part = 'L3_V753_TRAJECTORY_AND_GM_BRIEF';
  const { computeGamecastTrajectoryVector } = await import('../src/SystemUpdate20Panels');

  // 1. Pre-kickoff / Coin Toss must NEVER draw premature kickoff arc
  const coinTossVec = computeGamecastTrajectoryVector(null, 'COIN_TOSS', 0);
  const preKickVec = computeGamecastTrajectoryVector(null, 'KICKOFF', 0);
  checkInvariant(
    part,
    !coinTossVec.visible && !preKickVec.visible,
    `Expected zero ball trajectory before kickoff, got coinToss=${coinTossVec.visible}, preKick=${preKickVec.visible}`
  );

  // 2. 2-Yard TD Run (98 -> 100) MUST render a short 2-yard RUN trail (NEVER an 80-yard yellow pass arc!)
  const twoYdTdRun = computeGamecastTrajectoryVector(
    {
      startYard: 98,
      endYard: 100,
      playType: 'RUN_INSIDE',
      isTd: true,
    },
    'KICKOFF', // Even when post-TD matchStage transitions to KICKOFF for next possession!
    14
  );
  checkInvariant(
    part,
    twoYdTdRun.visible &&
      twoYdTdRun.style === 'RUN' &&
      twoYdTdRun.spanYards === 2 &&
      Math.abs(twoYdTdRun.endX - twoYdTdRun.startX) < 25,
    `2-yard TD run trajectory invalid (must be short RUN trail, not 80-yd arc): ${JSON.stringify(twoYdTdRun)}`
  );

  // 3. Deep 38-yard TD Pass renders proportional PASS arc strictly from startYard -> endYard
  const deepTdPass = computeGamecastTrajectoryVector(
    {
      startYard: 62,
      endYard: 100,
      playType: 'PASS_DEEP',
      isTd: true,
    },
    'LIVE',
    18
  );
  checkInvariant(
    part,
    deepTdPass.visible &&
      deepTdPass.style === 'PASS' &&
      deepTdPass.spanYards === 38 &&
      deepTdPass.arcLiftPx > 20,
    `Deep TD pass trajectory invalid: ${JSON.stringify(deepTdPass)}`
  );

  // 4. Weekly GM Post-Game Football Brief (Box Score summary + valid HC letter grade A+..F)
  const st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const wk1Game = st.schedule[0].find(
    (g) => g.homeId === st.userTeamId || g.awayId === st.userTeamId
  )!;
  const completedWinGame: LeagueState['schedule'][number][number] = {
    ...wk1Game,
    played: true,
    homeScore: wk1Game.homeId === st.userTeamId ? 31 : 14,
    awayScore: wk1Game.homeId === st.userTeamId ? 14 : 31,
    boxScore: {
      homeScore: wk1Game.homeId === st.userTeamId ? 31 : 14,
      awayScore: wk1Game.homeId === st.userTeamId ? 14 : 31,
      wentOT: false,
      homeQ: [7, 10, 7, 7],
      awayQ: [0, 7, 7, 0],
      teamStats: {
        homePassYds: 284,
        awayPassYds: 192,
        homeRushYds: 136,
        awayRushYds: 78,
        homeTotalYds: 420,
        awayTotalYds: 270,
        homeTO: 0,
        awayTO: 2,
      },
      homeLeaders: [],
      awayLeaders: [],
      plays: [],
    },
  };
  const gmBrief = buildWeeklyGmPostGameBrief(st, completedWinGame, 1);
  checkInvariant(
    part,
    Boolean(gmBrief.coachingGrade && /^(A\+|A|A-|B\+|B|B-|C\+|C|D|F)$/.test(gmBrief.coachingGrade)) &&
      gmBrief.body.includes('Head Coach Grade') &&
      gmBrief.body.includes('Yardage Battle') &&
      gmBrief.body.includes('Turnover Margin') &&
      gmBrief.actionTab === 'staff',
    `Weekly GM Post-Game Brief invalid: ${JSON.stringify({ subject: gmBrief.subject, grade: gmBrief.coachingGrade })}`
  );

  console.log(
    `✓ Part 17 PASS (v7.5.3 2D Field TD Run Trajectory & Weekly GM Brief): 2-yd TD run = ${twoYdTdRun.style}/${twoYdTdRun.spanYards}yd (${Math.abs(twoYdTdRun.endX - twoYdTdRun.startX).toFixed(1)}px) · Pre-kickoff arc hidden · GM Post-Game Brief HC Grade ${gmBrief.coachingGrade}`
  );
}

// ============================================================================
// PART 18: v7.5.4 LIVING-WORLD 40+ RPG SCENARIO DECK, COOLDOWN PACING &
// 15% LOCAL REVENUE EQUALIZATION VOTE + P&L / BRIEF AUDIT
// ============================================================================
async function runPart18V754LivingWorldRpgAndEqualizationAudit() {
  const part = 'L3_V754_LIVING_WORLD_RPG_AND_EQ15';
  const {
    LIVING_WORLD_RPG_SCENARIO_REGISTRY,
    evaluateAndGenerateWeeklyRpgScenarios,
    getLivingWorldRpgAuditSummary,
  } = await import('../src/livingWorldRpgDeck');
  const {
    buildInitialAnnualOwnersMeetingsState,
    applyOwnersMeetingWhipAction,
    callOwnersMeetingRollCallVote,
  } = await import('../src/AnnualOwnersMeetingsPanel');
  const {
    computeWeeklyLocalRevenueEqualizationM,
    buildWeeklyChiefOfStaffFinancialBrief,
  } = await import('../src/engine');

  // 1) Registry Audit: >= 40 scenarios, >= 8 per pillar across all 5 pillars, 0 duplicate IDs
  const audit = getLivingWorldRpgAuditSummary();
  checkInvariant(
    part,
    audit.totalScenarios >= 40 &&
      audit.uniqueCount === audit.totalScenarios &&
      audit.duplicateIds.length === 0 &&
      audit.allPillarsAtLeast8,
    `RPG scenario registry audit failed: ${JSON.stringify(audit)}`
  );

  // 1b) Strict state-trigger check (else: 0) & Holdout naming verification
  const holdoutDef = LIVING_WORLD_RPG_SCENARIO_REGISTRY.find((s) => s.id === 'lr_contract_year_holdin');
  checkInvariant(
    part,
    Boolean(holdoutDef && holdoutDef.title === 'Contract-Year Holdout'),
    `Expected Contract-Year Holdout title, got "${holdoutDef?.title}"`
  );
  const pristineState: LeagueState = {
    ...reconcileMasterFranchiseLedger(createNewLeagueState()),
    stadium: { ...createNewLeagueState().stadium, condition: 95 },
    roster: createNewLeagueState().roster.map((p) => ({
      ...p,
      yearsLeft: Math.max(2, p.yearsLeft),
      injuryWeeks: 0,
    })),
  };
  const strictIds = new Set([
    'lr_contract_year_holdin',
    'lr_injury_rushback_cmo',
    'ch_turf_safety_controversy',
  ]);
  let pristineRun = pristineState;
  for (let wk = 1; wk <= 18; wk++) {
    const res = evaluateAndGenerateWeeklyRpgScenarios(pristineRun, wk, 2);
    for (const id of res.triggeredIds) {
      checkInvariant(
        part,
        !strictIds.has(id),
        `Strict state-gated scenario "${id}" fired on pristine roster/stadium in Week ${wk}`
      );
    }
    pristineRun = { ...pristineRun, week: wk + 1, rpgScenarioCooldowns: res.nextCooldowns };
  }

  // 2) Full 18-Week Season Pacing, Cooldown & Copy Hygiene Check
  let seasonState = reconcileMasterFranchiseLedger(createNewLeagueState());
  const jargonRe = /6-Book Master Ledger|Book VII|Schema Version|Article 12|\bundefined\b|\bNaN\b/i;
  let prevWeekIds = new Set<string>();
  const allTriggeredAcrossSeason: string[] = [];
  let totalWeeksWithValidCount = 0;

  for (let wk = 1; wk <= 18; wk++) {
    const evalRes = evaluateAndGenerateWeeklyRpgScenarios(seasonState, wk);
    checkInvariant(
      part,
      evalRes.mails.length >= 1 && evalRes.mails.length <= 2,
      `Week ${wk} scenario pacing out of bounds: got ${evalRes.mails.length}`
    );
    if (evalRes.mails.length >= 1 && evalRes.mails.length <= 2) {
      totalWeeksWithValidCount++;
    }

    for (const id of evalRes.triggeredIds) {
      checkInvariant(
        part,
        !prevWeekIds.has(id),
        `Back-to-back repeat detected in Week ${wk}: ${id}`
      );
      allTriggeredAcrossSeason.push(id);
    }

    for (const mail of evalRes.mails) {
      const combined = `${mail.subject} ${mail.body} ${(mail.choices || []).map((c) => c.label).join(' ')}`;
      checkInvariant(
        part,
        !jargonRe.test(combined),
        `Dev jargon or undefined leak in scenario ${mail.scenarioId}: "${combined.slice(0, 140)}"`
      );
      checkInvariant(
        part,
        Boolean(mail.choices && mail.choices.length >= 2),
        `Scenario ${mail.scenarioId} missing executable choices`
      );
    }

    prevWeekIds = new Set(evalRes.triggeredIds);
    seasonState = {
      ...seasonState,
      week: wk + 1,
      rpgScenarioCooldowns: evalRes.nextCooldowns,
    };
  }

  const uniqueInSeason = new Set(allTriggeredAcrossSeason).size;
  checkInvariant(
    part,
    uniqueInSeason === allTriggeredAcrossSeason.length && uniqueInSeason >= 20,
    `Expected zero repeats & >=20 unique scenarios across 18 weeks, got ${uniqueInSeason}/${allTriggeredAcrossSeason.length}`
  );

  // 3) Local Revenue Equalization Pool (15% Split) Vote, Faction Warfare, P&L & Brief
  let offState = reconcileMasterFranchiseLedger({
    ...createNewLeagueState(),
    phase: 'Offseason',
    week: 3,
  });
  const initSummit = buildInitialAnnualOwnersMeetingsState(offState);
  const eqRes = initSummit.resolutions.find((r) => r.id === 'LOCAL_REVENUE_EQUALIZATION_15_PCT');
  checkInvariant(part, Boolean(eqRes), 'LOCAL_REVENUE_EQUALIZATION_15_PCT missing from Palm Beach docket');
  if (eqRes) {
    const megaFaction = eqRes.factions.find((f) => f.id === 'MEGA_MARKET_MOGULS');
    const smallFaction = eqRes.factions.find((f) => f.id === 'SMALL_MARKET_SHARERS');
    checkInvariant(
      part,
      Boolean(megaFaction && megaFaction.baseYesOwners <= 2 && smallFaction && smallFaction.baseYesOwners === 9),
      `Faction alignment mismatch on 15% Equalization bill: mega=${megaFaction?.baseYesOwners}, small=${smallFaction?.baseYesOwners}`
    );
  }

  offState = { ...offState, annualOwnersMeetings: initSummit };
  const whipped = applyOwnersMeetingWhipAction(
    offState,
    'LOCAL_REVENUE_EQUALIZATION_15_PCT',
    'YACHT_DINNER',
    'WHIP_YES'
  );
  checkInvariant(part, whipped.ok, `Whip action failed on 15% Equalization bill: ${whipped.message}`);

  const voteOut = callOwnersMeetingRollCallVote(
    whipped.nextState,
    'LOCAL_REVENUE_EQUALIZATION_15_PCT',
    'YES'
  );
  checkInvariant(
    part,
    voteOut.passed &&
      voteOut.yesVotes >= 24 &&
      Boolean(voteOut.nextState.rules?.localRevenueEqualization15Pct),
    `15% Equalization vote failed to pass/enact: ${JSON.stringify({ passed: voteOut.passed, yes: voteOut.yesVotes })}`
  );
  const eqGrudgeLogged = (voteOut.nextState.ownerPromisesLedger || []).some((p) =>
    p.id.startsWith('grudge_eq15_')
  );
  checkInvariant(
    part,
    eqGrudgeLogged,
    'Voting YES on 15% Local Revenue Equalization did not log opposing-faction grudge in ownerPromisesLedger'
  );

  // Verify P&L math for both Mega-market contributor and Small-market beneficiary (0 NaN)
  const megaMarketState: LeagueState = {
    ...voteOut.nextState,
    owners: voteOut.nextState.owners.map((o) => (o.isUser ? { ...o, market: 'Mega' } : o)),
  };
  const smallMarketState: LeagueState = {
    ...voteOut.nextState,
    owners: voteOut.nextState.owners.map((o) => (o.isUser ? { ...o, market: 'Small' } : o)),
  };
  const megaEqM = computeWeeklyLocalRevenueEqualizationM(megaMarketState, 14.0, 4.5, 2.2);
  const smallEqM = computeWeeklyLocalRevenueEqualizationM(smallMarketState, 9.0, 2.5, 1.2);
  checkInvariant(
    part,
    Number.isFinite(megaEqM) && megaEqM < 0 && Number.isFinite(smallEqM) && smallEqM > 0,
    `Equalization math invalid: megaEqM=${megaEqM}, smallEqM=${smallEqM}`
  );

  const briefWithEq = buildWeeklyChiefOfStaffFinancialBrief(
    smallMarketState,
    {
      week: 1,
      opponent: 'vs NYE',
      isHome: true,
      attendance: 64200,
      gateReceipts: 9.0,
      ancillaryRev: 2.1,
      broadcastRev: 11.4,
      sponsorRev: 2.5,
      municipalTaxCredit: 0,
      bonusRecoupmentCredit: 0,
      localRevEqualizationM: smallEqM,
      totalRevenue: 26.85,
      weeklyPlayerPayroll: 14.2,
      weeklyStaffPayroll: 2.3,
      weeklyMaint: 4.1,
      weeklyPerksCost: 0.3,
      grievanceAndSponsorPenalty: 0,
      luxTaxPenalty: 0,
      totalExpenses: 20.9,
      netIncome: 5.95,
      endingCash: 65.95,
    },
    1
  );
  checkInvariant(
    part,
    briefWithEq.body.includes('Local Revenue Equalization (15% Pool)') && !briefWithEq.body.includes('NaN'),
    `Chief of Staff Financial Brief missing 15% Equalization line: "${briefWithEq.body.slice(0, 200)}"`
  );

  console.log(
    `✓ Part 18 PASS (v7.5.4 Living-World RPG Deck & 15% Equalization): ${audit.totalScenarios} unique scenarios (8×5 pillars, 0 dupes) · ${totalWeeksWithValidCount}/18 wks paced (${uniqueInSeason} unique, 0 back-to-back repeats) · Eq15 Vote ${voteOut.yesVotes}-${voteOut.noVotes} (Mega ${megaEqM}M / Small +${smallEqM}M, Faction Grudge logged)`
  );
}

// ============================================================================
// PART 19: v7.5.5 STRICT RPG TOPIC-TO-ROLE LOCK, PR CRISIS SINGLE-PLAYER SYNC,
// MAX-TIER HQ GUARD & DYNAMIC 40-SCENARIO DOOR-KNOCK QUEUE
// ============================================================================
async function runPart19V755RpgTopicLockAndDoorKnockAudit() {
  const part = 'L3_V755_RPG_TOPIC_LOCK_AND_DOORKNOCK';
  const {
    generateAssistantBriefings,
    buildRpgDialogueContext,
    buildInitialHoldInCrisis,
  } = await import('../src/engine');
  const {
    resolveEffectiveRpgTopicId,
    validateAndNormalizeRpgTarget,
  } = await import('../src/narrative42Engine');
  const { buildWeeklyDoorKnockScenarios } = await import('../src/livingWorldRpgDeck');

  const base = reconcileMasterFranchiseLedger(createNewLeagueState());
  const pHold = base.roster[0];
  const pScandal =
    base.roster.find((p) => p.id !== pHold.id && p.name !== pHold.name && p.pos === 'WR') ||
    base.roster[4];

  // (a) Single-player PR Crisis name integrity + strict PLAYER -> PLAYER_PR_CRISIS_CURFEW topic lock
  const baseHoldIn = base.activeHoldInCrisis || buildInitialHoldInCrisis(base);
  const scandalState: LeagueState = {
    ...base,
    activeHoldInCrisis: {
      ...baseHoldIn,
      playerId: pHold.id,
      playerName: pHold.name,
      playerPos: pHold.pos,
      resolved: false,
    },
    activeScandal: {
      id: 'scandal_v755_test',
      week: 1,
      tier: 1,
      playerId: pScandal.id,
      playerName: pScandal.name,
      playerPos: pScandal.pos,
      playerOvr: pScandal.ovr,
      headline: `Tier 1 Media Scandal: ${pScandal.pos} ${pScandal.name} Caught in Burner Account & 3:00 AM Nightlife Curfew Violation`,
      description: `Viral video surfaced showing ${pScandal.pos} ${pScandal.name} breaking team curfew at 3:00 AM.`,
      capCreditM: 0,
      recoupableBonusM: 1.5,
      resolved: false,
    },
  };

  const scandalQueue = generateAssistantBriefings(scandalState, null);
  const prCard = scandalQueue.briefings.find((b) => b.id === 'locker_room_alert');
  checkInvariant(part, Boolean(prCard), 'Missing locker_room_alert PR Crisis card');
  if (prCard) {
    const combinedPrCard = `${prCard.speakerName} ${prCard.headline} ${prCard.message}`;
    checkInvariant(
      part,
      combinedPrCard.includes(pScandal.name) && !combinedPrCard.includes(pHold.name),
      `PR Crisis mixed two players! Expected only "${pScandal.name}", got "${combinedPrCard.slice(0, 180)}"`
    );
    const summonAction = prCard.actions.find((a) => /Summon Player to Office/i.test(a.label));
    checkInvariant(part, Boolean(summonAction?.rpgTarget), 'Missing Summon Player to Office RPG action');
    if (summonAction?.rpgTarget) {
      const normalized = validateAndNormalizeRpgTarget(scandalState, summonAction.rpgTarget);
      const dialogue = buildRpgDialogueContext(scandalState, normalized);
      checkInvariant(
        part,
        normalized.forcedTopicId === 'PLAYER_PR_CRISIS_CURFEW' &&
          dialogue.topicId === 'PLAYER_PR_CRISIS_CURFEW' &&
          dialogue.name.includes(pScandal.name) &&
          !dialogue.name.includes(pHold.name) &&
          !/\bCEO\b|Practice Facility/i.test(`${dialogue.modalTitle} ${dialogue.topicBadgeLabel} ${dialogue.openingDialogue}`),
        `Summon Player to Office routed wrong dialogue: topic=${dialogue.topicId}, title="${dialogue.modalTitle}", badge="${dialogue.topicBadgeLabel}"`
      );
    }
  }

  // Hostile cross-role injection test: PLAYER forced into CEO_PRACTICE_FACILITY_UPGRADE with "Tier 1" text MUST be blocked
  const hostilePlayerTopic = resolveEffectiveRpgTopicId(scandalState, {
    entityType: 'PLAYER',
    entityId: pScandal.id,
    forcedTopicId: 'CEO_PRACTICE_FACILITY_UPGRADE',
    contextPayload: {
      alertHeadline: `Tier 1 Media Scandal: ${pScandal.pos} ${pScandal.name} Curfew Violation`,
    },
  });
  checkInvariant(
    part,
    hostilePlayerTopic === 'PLAYER_PR_CRISIS_CURFEW',
    `Hard Role Guard failed: PLAYER with hostile CEO_PRACTICE_FACILITY_UPGRADE got "${hostilePlayerTopic}"`
  );

  // (b) 6-Week Dynamic Door-Knock Queue Variety (0 hardcoded Business/Football Ops spam, 0 back-to-back repeats, 0 early Poach Raid spam)
  let dkState: LeagueState = reconcileMasterFranchiseLedger(createNewLeagueState());
  const seenDoorKnockIds: string[] = [];
  let prevWkIds = new Set<string>();
  for (let wk = 1; wk <= 6; wk++) {
    dkState = { ...dkState, week: wk };
    const q = generateAssistantBriefings(dkState, null);
    const hasHardcodedSummit = q.briefings.some(
      (b) =>
        b.id === 'weekly_summit_football_ops' ||
        b.id === 'weekly_summit_business_ops' ||
        /Weekly Business & Venue Summit|Weekly Football Ops Summit/i.test(b.headline)
    );
    checkInvariant(
      part,
      !hasHardcodedSummit,
      `Hardcoded Weekly Business/Football Ops Summit spam still present in Week ${wk}`
    );
    const hasEarlyPoachSpam = q.briefings.some((b) => /RIVAL POACH RAID/i.test(b.headline));
    checkInvariant(
      part,
      !hasEarlyPoachSpam,
      `Rival Poach Raid fired unrealistically in early Regular Season Week ${wk}`
    );

    const lwCards = q.briefings.filter((b) => b.id.startsWith('lw_doorknock_'));
    checkInvariant(
      part,
      lwCards.length >= 1 && lwCards.length <= 2,
      `Week ${wk} Door-Knock Queue missing dynamic Living-World scenarios (count=${lwCards.length})`
    );
    const thisWkScenarioIds = lwCards.map((b) =>
      b.id.replace(/^lw_doorknock_/, '').replace(/_y\d+_w\d+$/, '')
    );
    for (const sid of thisWkScenarioIds) {
      checkInvariant(
        part,
        !prevWkIds.has(sid),
        `Back-to-back Door-Knock repeat detected in Week ${wk}: ${sid}`
      );
      seenDoorKnockIds.push(sid);
    }
    prevWkIds = new Set(thisWkScenarioIds);
    const snap = buildWeeklyDoorKnockScenarios(dkState, 2);
    dkState = {
      ...dkState,
      doorKnockCooldowns: {
        ...(dkState.doorKnockCooldowns || {}),
        ...snap.nextDoorKnockCooldowns,
      },
    };
  }
  const unique6Wk = new Set(seenDoorKnockIds).size;
  checkInvariant(
    part,
    unique6Wk === seenDoorKnockIds.length && unique6Wk >= 10,
    `Expected >=10 unique Door-Knock scenarios with 0 repeats across 6 weeks, got ${unique6Wk}/${seenDoorKnockIds.length}`
  );

  // (c) Max-Tier Practice Facility Guard (practiceHqTier === 4)
  const tier4State: LeagueState = {
    ...base,
    practiceFacility: base.practiceFacility
      ? { ...base.practiceFacility, tier: 4 }
      : undefined,
  };
  const tier4Topic = resolveEffectiveRpgTopicId(tier4State, {
    entityType: 'STAFF',
    entityId: 'ceo',
    forcedTopicId: 'CEO_PRACTICE_FACILITY_UPGRADE',
    contextPayload: { alertHeadline: 'Practice HQ Upgrade' },
  });
  checkInvariant(
    part,
    tier4Topic !== 'CEO_PRACTICE_FACILITY_UPGRADE',
    `Max-Tier Facility Guard failed: Tier 4 HQ still resolved to CEO_PRACTICE_FACILITY_UPGRADE`
  );
  const tier4Queue = generateAssistantBriefings(tier4State, null);
  const tier4HasFacilityCard = tier4Queue.briefings.some((b) =>
    b.actions.some((a) => a.rpgTarget?.forcedTopicId === 'CEO_PRACTICE_FACILITY_UPGRADE')
  );
  checkInvariant(
    part,
    !tier4HasFacilityCard,
    `Tier 4 HQ still surfaced a CEO_PRACTICE_FACILITY_UPGRADE Door-Knock action`
  );

  console.log(
    `✓ Part 19 PASS (v7.5.5 RPG Topic-to-Role Lock & 40-Scenario Door-Knock): PR Crisis single-player (${pScandal.name}) -> PLAYER_PR_CRISIS_CURFEW (0 CEO/Facility leaks) · 6-Wk Door-Knock ${unique6Wk}/${seenDoorKnockIds.length} unique (0 Summit/Poach spam) · Tier 4 HQ blocked -> ${tier4Topic}`
  );
}

// ============================================================================
// PART 20: v7.5.6 GAMECAST 2D FIELD, NETWORK BROADCAST CREWS, WIN/LOSS NEWS &
// ROTATING 8+8 WEEKLY SUMMIT DIRECTIVES
// ============================================================================
async function runPart20V756GamecastFieldCrewsNewsAndSummitAudit() {
  const part = 'L3_V756_GAMECAST_CREWS_NEWS_SUMMIT';
  const {
    yardToPixelX,
    computeGamecastTrajectoryVector,
    resolveBroadcastCrewForGame,
    localizeBroadcastCrewLine,
  } = await import('../src/SystemUpdate20Panels');
  const {
    classifyTeamNewsArc,
    generateLivingWorldMediaWire,
  } = await import('../src/livingWorldMediaEngine');
  const {
    generateWeeklyExecutiveSummitReport,
    WEEKLY_SUMMIT_FOOTBALL_OPS_POOL,
    WEEKLY_SUMMIT_BUSINESS_OPS_POOL,
  } = await import('../src/engine');

  // (a) Canonical yardToPixelX + Zero Backward Arcs
  checkInvariant(
    part,
    yardToPixelX(0, 'LEFT_TO_RIGHT') === 80 &&
      yardToPixelX(50, 'LEFT_TO_RIGHT') === 500 &&
      yardToPixelX(100, 'LEFT_TO_RIGHT') === 920 &&
      yardToPixelX(25, 'RIGHT_TO_LEFT') === yardToPixelX(75, 'LEFT_TO_RIGHT'),
    `yardToPixelX coordinate invariant failed`
  );
  const runVec = computeGamecastTrajectoryVector(
    { startYard: 25, endYard: 39, playType: 'RUN_OUTSIDE' },
    'LIVE',
    2,
    'LEFT_TO_RIGHT'
  );
  const puntVec = computeGamecastTrajectoryVector(
    { startYard: 30, endYard: 78, playType: 'PUNT' },
    'LIVE',
    4,
    'LEFT_TO_RIGHT'
  );
  checkInvariant(
    part,
    runVec.visible &&
      runVec.style === 'RUN' &&
      runVec.endX > runVec.startX &&
      !runVec.isDashed &&
      puntVec.visible &&
      puntVec.style === 'KICK' &&
      puntVec.isDashed === true &&
      puntVec.endX > puntVec.startX,
    `Gamecast trajectory vector invariant failed: run=${JSON.stringify(runVec)}, punt=${JSON.stringify(puntVec)}`
  );

  // (b) Network-Matched Broadcast Crews
  const mnfCrew = resolveBroadcastCrewForGame('MNF', 'ESN Monday Night Primetime');
  const snfCrew = resolveBroadcastCrewForGame('SNF', 'SBC Sunday Night Showcase');
  const tnfCrew = resolveBroadcastCrewForGame('TNF', 'Aether Stream Prime');
  const regCrew = resolveBroadcastCrewForGame('REGIONAL_1PM', 'Metro Gridiron Network');
  const localizedMnf = localizeBroadcastCrewLine('Jim Vance (Play-by-Play): "Touchdown!"', mnfCrew);
  checkInvariant(
    part,
    mnfCrew.networkKey === 'ESN_MNF' &&
      mnfCrew.pxp.name !== 'Jim Vance' &&
      snfCrew.networkKey === 'SBC_SNF' &&
      tnfCrew.networkKey === 'AETHER_TNF' &&
      regCrew.networkKey === 'REGIONAL_SUNDAY' &&
      regCrew.pxp.name === 'Jim Vance' &&
      localizedMnf.includes(mnfCrew.pxp.name) &&
      !localizedMnf.includes('Jim Vance'),
    `Broadcast crew resolution failed: MNF=${mnfCrew.pxp.name}, SNF=${snfCrew.pxp.name}, TNF=${tnfCrew.pxp.name}`
  );

  // (c) Win/Loss & Record-Aware Beat News (3-7 team NEVER receives "Juggernaut")
  const base = reconcileMasterFranchiseLedger(createNewLeagueState());
  const team37State: LeagueState = {
    ...base,
    week: 11,
    owners: base.owners.map((o, idx) =>
      o.isUser || idx === 1
        ? { ...o, ovr: 86, wins: 3, losses: 7, ties: 0 }
        : o
    ),
  };
  const uTeam37 = team37State.owners.find((o) => o.isUser)!;
  const arc37 = classifyTeamNewsArc(uTeam37, team37State);
  const wire37 = generateLivingWorldMediaWire(team37State);
  const losingStories = wire37.filter(
    (s) => s.teamId === uTeam37.id || s.teamId === team37State.owners[1].id
  );
  const hasJuggernautLeak = losingStories.some((s) =>
    /juggernaut/i.test(`${s.headline} ${s.summary}`)
  );
  checkInvariant(
    part,
    arc37.arc === 'LOSING_SKID_HOT_SEAT' &&
      losingStories.length >= 1 &&
      !hasJuggernautLeak,
    `3-7 team news check failed: arc=${arc37.arc}, juggernautLeak=${hasJuggernautLeak}`
  );
  const wkHeadlines: string[] = [];
  for (let wk = 4; wk <= 7; wk++) {
    const wStories = generateLivingWorldMediaWire({ ...team37State, week: wk });
    const lead = wStories.find((s) => s.id.startsWith('lw_beat_user_lead_'));
    if (lead) wkHeadlines.push(lead.headline);
  }
  const hasConsecutiveDupHeadline = wkHeadlines.some(
    (h, i) => i > 0 && h === wkHeadlines[i - 1]
  );
  checkInvariant(
    part,
    wkHeadlines.length === 4 && !hasConsecutiveDupHeadline,
    `User beat headlines repeated back-to-back across weeks 4-7: ${JSON.stringify(wkHeadlines)}`
  );

  // (d) Rotating Weekly Summit 8+8 Directives (0 back-to-back repeats across 8 weeks)
  checkInvariant(
    part,
    WEEKLY_SUMMIT_FOOTBALL_OPS_POOL.length === 8 &&
      WEEKLY_SUMMIT_BUSINESS_OPS_POOL.length === 8,
    `Expected 8+8 Weekly Summit pools, got fb=${WEEKLY_SUMMIT_FOOTBALL_OPS_POOL.length}, biz=${WEEKLY_SUMMIT_BUSINESS_OPS_POOL.length}`
  );
  let sumSt: LeagueState = base;
  const fbSeen: string[] = [];
  const bizSeen: string[] = [];
  for (let wk = 1; wk <= 8; wk++) {
    const rep = generateWeeklyExecutiveSummitReport({ ...sumSt, week: wk });
    if (fbSeen.length > 0) {
      checkInvariant(
        part,
        rep.footballOps.directiveId !== fbSeen[fbSeen.length - 1],
        `Football Ops Summit repeated back-to-back in Week ${wk}: ${rep.footballOps.directiveId}`
      );
      checkInvariant(
        part,
        rep.businessOps.directiveId !== bizSeen[bizSeen.length - 1],
        `Business Ops Summit repeated back-to-back in Week ${wk}: ${rep.businessOps.directiveId}`
      );
    }
    fbSeen.push(rep.footballOps.directiveId);
    bizSeen.push(rep.businessOps.directiveId);
    sumSt = {
      ...sumSt,
      week: wk + 1,
      executiveSummit: {
        ...(sumSt.executiveSummit || {
          lastStageKey: rep.stageKey,
          footballOpsResolved: false,
          businessOpsResolved: false,
          privateJetUsedPlayerIds: [],
        }),
        lastFootballDirectiveId: rep.footballOps.directiveId,
        lastBusinessDirectiveId: rep.businessOps.directiveId,
      },
    };
  }
  checkInvariant(
    part,
    new Set(fbSeen).size === 8 && new Set(bizSeen).size === 8,
    `Expected 8/8 distinct directives across 8 weeks: fb=${new Set(fbSeen).size}, biz=${new Set(bizSeen).size}`
  );

  console.log(
    `✓ Part 20 PASS (v7.5.6 Gamecast 2D Field, Network Crews, Win/Loss News & 8+8 Weekly Summit): yardToPixelX + dashed kick arcs OK · MNF(${mnfCrew.pxp.name})/SNF(${snfCrew.pxp.name})/TNF(${tnfCrew.pxp.name}) OK · 3-7 team=${arc37.arc} (0 Juggernaut, 4/4 unique headlines) · Summit 8/8 FB + 8/8 Biz directives`
  );
}

// ============================================================================
// PART 21 (v7.5.8): SHARED BROADCAST NETWORK BRANDING & SLOT RESOLUTION AUDIT
// ============================================================================
async function runPart21V758NetworkBrandingAudit(): Promise<void> {
  const part = 'Part21-v7.5.8-NetworkBranding';
  const { NETWORK_BRANDING, resolveBroadcastNetworkBrand } = await import(
    '../src/broadcastNetworkBranding'
  );

  const expectedColors: Record<string, string> = {
    ESN: '#E50914',
    SBC: '#F59E0B',
    AETHER: '#06B6D4',
    CINESTREAM: '#8B5CF6',
    NETWORK1: '#60A5FA',
    APEX: '#3B82F6',
    METRO: '#10B981',
  };
  for (const [key, hex] of Object.entries(expectedColors)) {
    const entry = (NETWORK_BRANDING as Record<string, any>)[key];
    checkInvariant(
      part,
      Boolean(entry) && entry.accentHex === hex && Boolean(entry.borderHex) && Boolean(entry.textClass),
      `NETWORK_BRANDING.${key} color/config mismatch: ${JSON.stringify(entry)}`
    );
  }

  const cases: Array<[string | undefined, string | undefined, string]> = [
    ['MNF', 'ESN Monday Night Primetime', 'ESN'],
    ['SNF', 'SBC Sunday Night Showcase', 'SBC'],
    ['TNF', 'Aether Stream Prime', 'AETHER'],
    ['THANKSGIVING_EVE_NETFLIX', 'CineStream Global', 'CINESTREAM'],
    ['CHRISTMAS_NETFLIX', 'CineStream Global', 'CINESTREAM'],
    ['THANKSGIVING_EARLY_CBS', 'Network 1 National', 'NETWORK1'],
    ['BLACK_FRIDAY_PRIME', 'Apex Prime Global', 'APEX'],
    ['NATIONAL_425PM', 'Apex Foxtrot Broadcast Network (AFBN)', 'APEX'],
    ['REGIONAL_1PM', 'Metro Gridiron Network (MGN Regional)', 'METRO'],
  ];
  for (const [slot, net, exp] of cases) {
    const resolved = resolveBroadcastNetworkBrand(slot, net);
    checkInvariant(
      part,
      resolved.id === exp,
      `resolveBroadcastNetworkBrand(${slot}, ${net}) expected ${exp}, got ${resolved.id}`
    );
  }

  console.log(
    `✓ Part 21 PASS (v7.5.8 Shared NETWORK_BRANDING): 7/7 networks & hex colors verified · 9/9 slot/partner mappings exact`
  );
}

// ============================================================================
// PART 22 (v7.5.7): ESPN SVG COORDINATE MAPPER (yardToSvgX) & TRAJECTORY AUDIT
// ============================================================================
async function runPart22V757EspnGamecastSvgAudit(): Promise<void> {
  const part = 'Part22-v7.5.7-EspnSvgGamecast';
  const { yardToSvgX, computeGamecastTrajectoryVector } = await import(
    '../src/SystemUpdate20Panels'
  );

  checkInvariant(
    part,
    yardToSvgX(0, 'LEFT_TO_RIGHT') === 80 &&
      yardToSvgX(50, 'LEFT_TO_RIGHT') === 500 &&
      yardToSvgX(100, 'LEFT_TO_RIGHT') === 920 &&
      yardToSvgX(20, 'RIGHT_TO_LEFT') === 752 &&
      yardToSvgX(80, 'RIGHT_TO_LEFT') === 248,
    `yardToSvgX mapping mismatch: L2R(0/50/100)=${yardToSvgX(0)}/${yardToSvgX(50)}/${yardToSvgX(100)}`
  );

  const runVec = computeGamecastTrajectoryVector(
    { startYard: 25, endYard: 39, playType: 'RUN_OUTSIDE', isTd: false, isSack: false },
    'LIVE',
    4,
    'LEFT_TO_RIGHT'
  );
  const passVec = computeGamecastTrajectoryVector(
    { startYard: 39, endYard: 64, playType: 'PASS_DEEP', isTd: false, isSack: false },
    'LIVE',
    5,
    'LEFT_TO_RIGHT'
  );
  const kickVec = computeGamecastTrajectoryVector(
    { startYard: 64, endYard: 92, playType: 'FIELD_GOAL', isTd: false, isSack: false },
    'LIVE',
    6,
    'LEFT_TO_RIGHT'
  );

  checkInvariant(
    part,
    runVec.visible &&
      runVec.style === 'RUN' &&
      runVec.endX > runVec.startX &&
      passVec.visible &&
      passVec.style === 'PASS' &&
      !passVec.isDashed &&
      passVec.endX > passVec.startX &&
      kickVec.visible &&
      kickVec.style === 'KICK' &&
      kickVec.isDashed,
    `Trajectory styles failed: run=${runVec.style}, pass=${passVec.style}, kick=${kickVec.style}/${kickVec.isDashed}`
  );

  console.log(
    `✓ Part 22 PASS (v7.5.7 ESPN SVG Mapper & Trajectories): yardToSvgX(0/50/100)=80/500/920 · RUN/PASS/KICK(dashed) vectors verified`
  );
}

// ============================================================================
// PART 23 (v7.5.9): POSITIONAL AAV/TAG CAP CALIBRATION & TRADE FINDER AUDIT
// ============================================================================
async function runPart23V759ContractCapsAndTradeFinderAudit(): Promise<void> {
  const part = 'Part23-v7.5.9-CapsAndTradeFinder';
  const {
    calculateMarketScaledPlayerAavM,
    calculatePositionalFranchiseTagM,
    clampPlayerAavToPositionalCeiling,
    generateTradeFinderPackages,
  } = await import('../src/engine');

  const cap272 = 272;
  // 1. 96 OVR DL ask & Franchise Tag on $272M cap must stay strictly realistic (never $60M+ or $79M tag)
  const dl96BaseAsk = calculateMarketScaledPlayerAavM('DL', 96, cap272);
  const dl96WithBrokenPromise = clampPlayerAavToPositionalCeiling(
    'DL',
    dl96BaseAsk * 1.12 * 1.12, // Holdout + Broken Promise trust premium
    cap272,
    true
  );
  const dl96Tag = calculatePositionalFranchiseTagM('DL', cap272, undefined, 32);
  const qb96BaseAsk = calculateMarketScaledPlayerAavM('QB', 96, cap272);
  const cb96BaseAsk = calculateMarketScaledPlayerAavM('CB', 96, cap272);
  const lb96BaseAsk = calculateMarketScaledPlayerAavM('LB', 96, cap272);
  const rb96BaseAsk = calculateMarketScaledPlayerAavM('RB', 96, cap272);

  checkInvariant(
    part,
    dl96BaseAsk >= 32 &&
      dl96BaseAsk <= cap272 * 0.155 &&
      dl96WithBrokenPromise <= cap272 * 0.156 &&
      dl96Tag >= 24 &&
      dl96Tag <= cap272 * 0.138,
    `96 OVR DL AAV/Tag out of realistic cap bounds on $272M cap: base=${dl96BaseAsk}, brokenPromise=${dl96WithBrokenPromise}, tag=${dl96Tag}`
  );
  checkInvariant(
    part,
    qb96BaseAsk <= cap272 * 0.221 &&
      cb96BaseAsk < dl96BaseAsk &&
      lb96BaseAsk < cb96BaseAsk &&
      rb96BaseAsk < lb96BaseAsk,
    `Positional hierarchy invalid: QB=${qb96BaseAsk}, DL=${dl96BaseAsk}, CB=${cb96BaseAsk}, LB=${lb96BaseAsk}, RB=${rb96BaseAsk}`
  );

  // 2. Trade Finder generates 4-8 valid competing offers for a 90+ OVR star AND for a 1st-round draft pick
  const st = reconcileMasterFranchiseLedger(createNewLeagueState());
  const star92: Player = {
    ...st.roster[0],
    id: 'qa_star_dl_92',
    name: 'Trey Hendrickson QA',
    pos: 'DL',
    ovr: 92,
    pot: 93,
    age: 26,
    baseSalary: 22.0,
  };
  const starOffers = generateTradeFinderPackages({ type: 'PLAYER', player: star92 }, st);
  checkInvariant(
    part,
    starOffers.length >= 4 &&
      starOffers.length <= 8 &&
      starOffers.every(
        (o) =>
          Boolean(o.rivalTeamId) &&
          Boolean(o.rivalAbbr) &&
          Boolean(o.rivalPostureTag) &&
          (o.offeredPicks.length > 0 || o.offeredPlayers.length > 0)
      ),
    `Trade Finder star offers invalid: count=${starOffers.length}`
  );

  const rd1Pick = st.draftPicks.find((pk) => pk.round === 1) || st.draftPicks[0];
  const pickOffers = generateTradeFinderPackages({ type: 'PICK', pick: rd1Pick }, st);
  checkInvariant(
    part,
    pickOffers.length >= 4 &&
      pickOffers.length <= 8 &&
      pickOffers.every((o) => o.targetAssetType === 'PICK' && Boolean(o.targetPickId)),
    `Trade Finder pick offers invalid: count=${pickOffers.length}`
  );

  console.log(
    `✓ Part 23 PASS (v7.5.9 Positional AAV/Tag Caps & Trade Finder): 96 DL base=$${dl96BaseAsk}M / trustCap=$${dl96WithBrokenPromise}M / tag=$${dl96Tag}M (QB=$${qb96BaseAsk}M, CB=$${cb96BaseAsk}M, RB=$${rb96BaseAsk}M) · Trade Finder=${starOffers.length} star pkgs + ${pickOffers.length} pick pkgs`
  );
}

// ============================================================================
// PART 24 (v7.6.0): TRADE FINDER STRICT FUTURE PICKS & PRE-APPROVED CBA AUDIT
// ============================================================================
async function runPart24V760TradeFinderFuturePickAndPreApprovalAudit(): Promise<void> {
  const part = 'Part24-v7.6.0-TradeFinderFuturePicks';
  const {
    evaluateTradeProposal,
    generateTradeFinderPackages,
    getNextUpcomingDraftYear,
  } = await import('../src/engine');

  const st = reconcileMasterFranchiseLedger(createNewLeagueState());
  const nextYr = getNextUpcomingDraftYear(st);
  checkInvariant(part, nextYr === st.seasonYear + 1, `Expected nextDraftYear=${st.seasonYear + 1}, got ${nextYr}`);

  // Inject a stale past-season pick (2025) onto every rival team to prove Trade Finder strips it 100%
  const pollutedState: LeagueState = {
    ...st,
    owners: st.owners.map((o) =>
      o.isUser
        ? o
        : {
            ...o,
            rivalPicks: [
              {
                id: `pk_${o.abbr}_2025_r1_stale`,
                year: st.seasonYear - 1,
                round: 1,
                overallSlot: 12,
                fromTeamAbbr: o.abbr,
                note: 'Stale Past Pick',
              },
              ...(o.rivalPicks || []),
            ],
          }
    ),
  };

  const targetStar = pollutedState.roster.slice().sort((a, b) => b.ovr - a.ovr)[0];
  const offers = generateTradeFinderPackages({ type: 'PLAYER', player: targetStar }, pollutedState);
  checkInvariant(part, offers.length >= 4 && offers.length <= 8, `Expected 4..8 pre-validated offers, got ${offers.length}`);

  for (const off of offers) {
    const rival = pollutedState.owners.find((o) => o.id === off.rivalTeamId);
    checkInvariant(part, Boolean(rival) && off.preApprovedByRival === true, `Offer ${off.id} missing rival or preApprovedByRival flag`);
    for (const pk of off.offeredPicks) {
      checkInvariant(
        part,
        pk.year >= nextYr && Boolean(rival?.rivalPicks?.some((rp) => rp.id === pk.id)),
        `Offer ${off.id} included stale or unowned pick: ${pk.id} (year=${pk.year} < ${nextYr})`
      );
    }
    if (rival) {
      const ev = evaluateTradeProposal({
        state: pollutedState,
        rivalTeam: rival,
        userOutgoingPlayers: [targetStar],
        userOutgoingPicks: [],
        retentionByPlayerId: off.requestedRetentionPct > 0 ? { [targetStar.id]: off.requestedRetentionPct } : {},
        rivalOutgoingPlayers: off.offeredPlayers,
        rivalOutgoingPicks: off.offeredPicks,
        isPostJune1: false,
      });
      checkInvariant(
        part,
        ev.cbaBlockingErrors.length === 0,
        `Pre-approved Trade Finder offer ${off.id} failed CBA validation: ${ev.cbaBlockingErrors.join('; ')}`
      );
    }
  }

  console.log(
    `✓ Part 24 PASS (v7.6.0 Trade Finder Future-Pick & Pre-Approval): ${offers.length}/${offers.length} offers strictly >= ${nextYr}, 100% rival-owned, 0 stale picks, 0 CBA blocking errors`
  );
}

// ============================================================================
// PART 25 (v7.6.2): GAMECAST PRNG ENTROPY & ANTI-SCRIPT REGRESSION TEST
// ============================================================================
async function runPart25V762GamecastPrngAntiScriptAudit(): Promise<void> {
  const part = 'Part25-v7.6.2-GamecastPrngAntiScript';
  const {
    createGamecastSessionSeed,
    rollGamecastCoinToss,
    rollGamecastKickoffOutcome,
    rollGamecastSnapOutcome,
  } = await import('../src/gamecastPrng');

  const runOpeningSequence = (explicitSeed?: number) => {
    let rngState = createGamecastSessionSeed({
      seasonYear: 2026,
      week: 1,
      homeTeamId: 'MIA',
      awayTeamId: 'BUF',
      seed: explicitSeed,
    });
    const toss = rollGamecastCoinToss(rngState, 'HEADS');
    rngState = toss.nextRngState;

    // Play #1: Opening Kickoff
    let clockSec = 900;
    const ko = rollGamecastKickoffOutcome(rngState);
    rngState = ko.nextRngState;
    clockSec = Math.max(0, clockSec - ko.clockRunoffSec);
    const play1Sig = `${ko.outcome}@${ko.returnSpot}_t${clockSec}`;

    // Play #2: First snap from scrimmage
    let yard = ko.outcome === 'RETURN_TD' ? 25 : ko.returnSpot;
    let down: 1 | 2 | 3 | 4 = 1;
    let toGo = 10;
    const snap2 = rollGamecastSnapOutcome({
      rngState,
      offCard: 'WEST_COAST_TIMING_RPO',
      defCard: 'PRESS_MAN_ISLAND',
      down,
      toGo,
      ballYardLine: yard,
      offRating: 82,
      defRating: 81,
      schemeNetOvr: 0.5,
    });
    rngState = snap2.nextRngState;
    clockSec = Math.max(0, clockSec - snap2.runoffSec);
    const play2Sig = `${snap2.bucket}:${snap2.yardsDelta}y:f${snap2.isFumble ? 1 : 0}:t${clockSec}`;

    // Plays #3..#15: Full opening 15-play sequence
    const seqTokens: string[] = [play1Sig, play2Sig];
    for (let p = 3; p <= 15; p++) {
      const s = rollGamecastSnapOutcome({
        rngState,
        offCard: p % 2 === 0 ? 'INSIDE_TRENCH_POWER' : 'WEST_COAST_TIMING_RPO',
        defCard: 'PRESS_MAN_ISLAND',
        down,
        toGo,
        ballYardLine: yard,
        offRating: 82,
        defRating: 81,
        schemeNetOvr: 0.5,
      });
      rngState = s.nextRngState;
      clockSec = Math.max(0, clockSec - s.runoffSec);
      yard = Math.max(1, Math.min(99, yard + s.yardsDelta));
      if (s.yardsDelta >= toGo || s.isTurnover) {
        down = 1;
        toGo = 10;
      } else {
        down = Math.min(4, down + 1) as 1 | 2 | 3 | 4;
        toGo = Math.max(1, toGo - s.yardsDelta);
      }
      seqTokens.push(`${s.bucket}:${s.yardsDelta}:${clockSec}`);
    }

    return {
      play1Sig,
      play2Sig,
      play1And2Sig: `${play1Sig}|${play2Sig}`,
      full15Sig: seqTokens.join(';'),
      play2IsFumble: snap2.isFumble,
    };
  };

  // 1. Launch 5 consecutive live Gamecast games for the exact same matchup (no explicit seed)
  const fiveGames = Array.from({ length: 5 }, () => runOpeningSequence());
  const uniquePlay1And2 = new Set(fiveGames.map((g) => g.play1And2Sig));
  const uniqueFull15 = new Set(fiveGames.map((g) => g.full15Sig));
  const fiveGamePlay2Fumbles = fiveGames.filter((g) => g.play2IsFumble).length;

  checkInvariant(
    part,
    uniquePlay1And2.size >= 3,
    `Expected diverse Play #1 & Play #2 outcomes across 5 consecutive games, got only ${uniquePlay1And2.size}/5 unique: ${JSON.stringify(
      fiveGames.map((g) => g.play1And2Sig)
    )}`
  );
  checkInvariant(
    part,
    uniqueFull15.size === 5,
    `Expected 5/5 distinct opening 15-play sequences, got ${uniqueFull15.size}/5`
  );
  checkInvariant(
    part,
    fiveGamePlay2Fumbles < 5,
    `Play #2 produced a guaranteed fumble in all 5/5 consecutive games!`
  );

  // 2. 100-game Monte Carlo check: Play #2 fumble rate must stay realistic (<12%), never scripted
  let fumblesIn100 = 0;
  for (let i = 0; i < 100; i++) {
    const g = runOpeningSequence();
    if (g.play2IsFumble) fumblesIn100 += 1;
  }
  checkInvariant(
    part,
    fumblesIn100 <= 12,
    `Play #2 fumble rate abnormally high (${fumblesIn100}/100) — suspected scripted turnover hook`
  );

  // 3. Optional explicit seed determinism check for headless unit tests
  const detA = runOpeningSequence(20260762);
  const detB = runOpeningSequence(20260762);
  checkInvariant(
    part,
    detA.full15Sig === detB.full15Sig,
    `Explicit unit-test seed did not reproduce identical sequence`
  );

  console.log(
    `✓ Part 25 PASS (v7.6.2 Gamecast PRNG Anti-Script): 5/5 unique 15-play openers (${uniquePlay1And2.size}/5 unique Play #1+#2) · Play #2 fumbles=${fiveGamePlay2Fumbles}/5 (${fumblesIn100}/100) · explicit unit-test seed 100% reproducible`
  );
}

// ============================================================================
// PART 26 (v7.6.4): DYNAMIC MATCHDAY VIP SUITE ENGINE (12 SCENARIOS & COOLDOWN)
// ============================================================================
async function runPart26V764DynamicVipSuiteEngineAudit(): Promise<void> {
  const part = 'Part26-v7.6.4-DynamicVipSuite';
  const {
    VIP_SUITE_12_SCENARIO_IDS,
    VIP_SUITE_HOME_ONLY_IDS,
    buildGamecastVipRpgEvents,
    scheduleMatchdayVipSuiteAlerts,
    shouldTriggerScheduledVipAlert,
    applyGamecastVipRpgResolution,
  } = await import('../src/gamecastVipRpg');

  let st = reconcileMasterFranchiseLedger(createNewLeagueState());
  const homeTeam = st.owners.find((o) => o.id === st.userTeamId) || st.owners[0];
  const awayTeam = st.owners.find((o) => !o.isUser) || st.owners[1];
  const catalog = buildGamecastVipRpgEvents(st, awayTeam, homeTeam);

  // 1. Verify all 12 scenarios exist with 3 meaningful choices + Chief of Staff delegation choice
  checkInvariant(
    part,
    VIP_SUITE_12_SCENARIO_IDS.length === 12,
    `Expected 12 VIP Suite scenarios, got ${VIP_SUITE_12_SCENARIO_IDS.length}`
  );
  for (const id of VIP_SUITE_12_SCENARIO_IDS) {
    const ev = catalog[id];
    checkInvariant(
      part,
      Boolean(ev) &&
        ev.choices.length === 3 &&
        Boolean(ev.autoResolveChoice?.id) &&
        Boolean(ev.title) &&
        Boolean(ev.prompt),
      `VIP Suite scenario ${id} missing required 3 choices or autoResolveChoice`
    );
  }

  // 2. Simulate 5 consecutive games tracking rolling 6-game cooldown (`recentVipSuiteIds`)
  let rollingCooldown: string[] = [];
  const firedPerGame: { week: number; ids: string[]; triggerWindows: string[] }[] = [];
  let prevGameHadMayor = false;
  let mayorRepeatedBackToBack = false;
  let anyFiredOnPlay1 = false;

  for (let g = 0; g < 5; g++) {
    const isHome = g % 2 === 0;
    const sched = scheduleMatchdayVipSuiteAlerts({
      seasonYear: 2026,
      week: g + 1,
      homeTeamId: isHome ? homeTeam.id : awayTeam.id,
      awayTeamId: isHome ? awayTeam.id : homeTeam.id,
      isHomeGame: isHome,
      broadcastSlot: g === 0 ? 'SNF' : g === 2 ? 'MNF' : 'REGIONAL_1PM',
      recentVipSuiteIds: rollingCooldown,
    });

    checkInvariant(
      part,
      sched.length >= 0 && sched.length <= 2,
      `Game ${g + 1} scheduled out-of-range alert count: ${sched.length}`
    );

    // (a) Assert NO VIP Suite alert fires on Play #1 (or Play #2..#7)
    for (const al of sched) {
      if (
        al.triggerPlaySeq < 8 ||
        shouldTriggerScheduledVipAlert(al, {
          playSeq: 1,
          quarter: 1,
          scoreDiffAbs: 0,
          isFinal: false,
        }) ||
        shouldTriggerScheduledVipAlert(al, {
          playSeq: 2,
          quarter: 1,
          scoreDiffAbs: 0,
          isFinal: false,
        })
      ) {
        anyFiredOnPlay1 = true;
      }
      // Home-only guard on away games
      if (!isHome && VIP_SUITE_HOME_ONLY_IDS.has(al.id)) {
        checkInvariant(part, false, `Home-only VIP alert ${al.id} fired in an away game (Week ${g + 1})`);
      }
      // Cooldown guard: no ID in rollingCooldown can fire
      checkInvariant(
        part,
        !rollingCooldown.includes(al.id),
        `VIP alert ${al.id} violated 6-game rolling cooldown in Week ${g + 1}: cooldown=${JSON.stringify(rollingCooldown)}`
      );
    }

    const thisGameHasMayor = sched.some((a) => a.id === 'MAYOR_ARRIVAL');
    if (prevGameHadMayor && thisGameHasMayor) {
      mayorRepeatedBackToBack = true;
    }
    prevGameHadMayor = thisGameHasMayor;

    // Resolve any scheduled alerts through applyGamecastVipRpgResolution to verify cooldown persistence + ledger parity
    for (const al of sched) {
      const ev = catalog[al.id];
      st = applyGamecastVipRpgResolution(st, ev, ev.choices[1], null);
      rollingCooldown = st.recentVipSuiteIds || [];
      checkInvariant(
        part,
        rollingCooldown[0] === al.id && rollingCooldown.length <= 6,
        `recentVipSuiteIds failed to persist ${al.id} cleanly: ${JSON.stringify(rollingCooldown)}`
      );
    }

    firedPerGame.push({
      week: g + 1,
      ids: sched.map((a) => a.id),
      triggerWindows: sched.map((a) => `${a.mode}@p${a.triggerPlaySeq}`),
    });
  }

  checkInvariant(part, !anyFiredOnPlay1, `A VIP Suite alert fired on Play #1/#2!`);
  checkInvariant(part, !mayorRepeatedBackToBack, `MAYOR_ARRIVAL repeated in consecutive games!`);

  // 3. Verify across 40 simulated games: varied scenarios (all 12 reachable), varied timing, 0-alert games occur naturally, zero Play #1 triggers, zero consecutive Mayor repeats
  const seenScenarioIds = new Set<string>();
  const seenTimings = new Set<string>();
  let zeroAlertGames = 0;
  let mcCooldown: string[] = [];
  let mcPrevMayor = false;
  for (let i = 0; i < 40; i++) {
    const isHome = i % 2 === 0;
    const sched = scheduleMatchdayVipSuiteAlerts({
      seasonYear: 2026 + Math.floor(i / 17),
      week: (i % 17) + 1,
      homeTeamId: isHome ? homeTeam.id : awayTeam.id,
      awayTeamId: isHome ? awayTeam.id : homeTeam.id,
      isHomeGame: isHome,
      broadcastSlot: i % 4 === 0 ? 'SNF' : 'REGIONAL_1PM',
      recentVipSuiteIds: mcCooldown,
    });
    if (sched.length === 0) zeroAlertGames += 1;
    const hasMayor = sched.some((a) => a.id === 'MAYOR_ARRIVAL');
    checkInvariant(
      part,
      !(mcPrevMayor && hasMayor),
      `Monte Carlo game ${i + 1} repeated MAYOR_ARRIVAL back-to-back`
    );
    mcPrevMayor = hasMayor;
    for (const al of sched) {
      checkInvariant(part, al.triggerPlaySeq >= 8, `Monte Carlo alert triggered too early: p${al.triggerPlaySeq}`);
      checkInvariant(part, !mcCooldown.includes(al.id), `Monte Carlo alert ${al.id} violated 6-game cooldown`);
      seenScenarioIds.add(al.id);
      seenTimings.add(`${al.mode}@${al.triggerPlaySeq}`);
      mcCooldown = [al.id, ...mcCooldown.filter((x) => x !== al.id)].slice(0, 6);
    }
  }

  checkInvariant(
    part,
    seenScenarioIds.size >= 10 && seenTimings.size >= 12 && zeroAlertGames >= 1,
    `Insufficient VIP Suite diversity across 40 games: scenarios=${seenScenarioIds.size}/12, timings=${seenTimings.size}, zeroAlertGames=${zeroAlertGames}`
  );

  const ledgerCheck = auditMasterLedgerSixBookParity(st);
  checkInvariant(
    part,
    ledgerCheck.allParityPassed,
    `Master Ledger parity failed after VIP Suite resolutions: ${ledgerCheck.details.join('; ')}`
  );

  console.log(
    `✓ Part 26 PASS (v7.6.4 Dynamic Matchday VIP Suite): 0 Play-#1 triggers · 0 back-to-back Mayor repeats · ${seenScenarioIds.size}/12 scenarios & ${seenTimings.size} unique play windows across 40 games (${zeroAlertGames} quiet 0-alert games) · 6-game cooldown & Master Ledger parity OK`
  );
}

async function runPart27V765DynamicNewsRadioInsiderAudit() {
  const part = 'PART27_V765_DYNAMIC_NEWS_RADIO_INSIDER';
  const {
    generateLivingWorldMediaWire,
    compute32TeamPowerPulseRankings,
    appendNewsTemplateCooldown,
    NEWS_TEMPLATE_POOL,
  } = await import('../src/livingWorldMediaEngine');

  // 1. Verify 30+ situational template pool across Newspapers, Radio & Insiders (>=5 per category per channel)
  const channels = ['BEAT_PAPER', 'SPORTS_RADIO', 'INSIDER_SCOOP'] as const;
  const categories = [
    'CONTENDER_HOT_STREAK',
    'UPSET_BREAKOUT',
    'LOSING_SKID_HOT_SEAT',
    'STAR_PERFORMANCE',
    'TRADE_CAP_RUMOR',
    'DIVISION_RIVALRY',
  ] as const;
  let totalTemplates = 0;
  for (const ch of channels) {
    for (const cat of categories) {
      const count = NEWS_TEMPLATE_POOL[ch][cat].length;
      totalTemplates += count;
      checkInvariant(
        part,
        count >= 5,
        `Template bucket ${ch}/${cat} has only ${count} templates (expected >= 5)`
      );
    }
  }
  checkInvariant(
    part,
    totalTemplates >= 90,
    `Total situational templates ${totalTemplates} below expected 90+ (30+ per bucket)`
  );

  // 2. Simulate 4 consecutive regular-season weeks (Weeks 1 -> 4) with live game results & rolling 6-week template cooldown
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  st = { ...st, phase: 'Regular Season', week: 1, recentNewsTemplateIds: [] };

  const prevHeadlineByOutlet = new Map<string, string>();
  const seattleHeadlines: string[] = [];
  const seattleFeaturedTeamIds = new Set<string>();
  const radioHeadlinesPerWeek: string[][] = [];

  for (let wk = 1; wk <= 4; wk++) {
    // Play all scheduled games in week wk
    const weekIdx = wk - 1;
    const ownerMap = new Map(st.owners.map((o) => [o.id, { ...o }]));
    const updatedSchedule = st.schedule.map((wGames, idx) => {
      if (idx !== weekIdx) return wGames;
      return wGames.map((g) => {
        if (g.played) return g;
        const home = ownerMap.get(g.homeId)!;
        const away = ownerMap.get(g.awayId)!;
        const res = simulateGameMatchup(home, away, st.userTeamId, st.roster);
        const homeWon = res.homeScore > res.awayScore;
        const awayWon = res.awayScore > res.homeScore;
        const tied = res.homeScore === res.awayScore;
        home.pf = (home.pf || 0) + res.homeScore;
        home.pa = (home.pa || 0) + res.awayScore;
        away.pf = (away.pf || 0) + res.awayScore;
        away.pa = (away.pa || 0) + res.homeScore;
        if (homeWon) {
          home.wins += 1;
          away.losses += 1;
          home.streak = home.streak >= 0 ? home.streak + 1 : 1;
          away.streak = away.streak <= 0 ? away.streak - 1 : -1;
        } else if (awayWon) {
          away.wins += 1;
          home.losses += 1;
          away.streak = away.streak >= 0 ? away.streak + 1 : 1;
          home.streak = home.streak <= 0 ? home.streak - 1 : -1;
        } else if (tied) {
          home.ties = (home.ties || 0) + 1;
          away.ties = (away.ties || 0) + 1;
          home.streak = 0;
          away.streak = 0;
        }
        return {
          ...g,
          played: true,
          homeScore: res.homeScore,
          awayScore: res.awayScore,
          boxScore: res,
        };
      });
    });

    st = {
      ...st,
      week: wk + 1,
      owners: st.owners.map((o) => ownerMap.get(o.id) || o),
      schedule: updatedSchedule,
    };

    const stories = generateLivingWorldMediaWire(st);
    const coreStories = stories.filter(
      (s) => s.channel === 'BEAT_PAPER' || s.channel === 'SPORTS_RADIO' || s.channel === 'INSIDER_SCOOP'
    );

    // (a) Zero duplicate templateIds within the same week's News Feed
    const weekTemplateIds = coreStories
      .map((s) => s.templateId)
      .filter((id): id is string => Boolean(id));
    const uniqueTemplateIds = new Set(weekTemplateIds);
    checkInvariant(
      part,
      weekTemplateIds.length === uniqueTemplateIds.size,
      `Week ${wk + 1} emitted duplicate templateIds in same week: ${weekTemplateIds.length} total vs ${uniqueTemplateIds.size} unique`
    );

    // (b) Seattle Sports Radio 950 KJR and all other Radio/Insider outlets do NOT repeat headlines back-to-back
    const radioAndInsiders = coreStories.filter(
      (s) => s.channel === 'SPORTS_RADIO' || s.channel === 'INSIDER_SCOOP'
    );
    const wkRadioHeadlines: string[] = [];
    for (const story of radioAndInsiders) {
      const outletKey = story.id.replace(/_\d+$/, '');
      const prevH = prevHeadlineByOutlet.get(outletKey);
      if (prevH) {
        checkInvariant(
          part,
          prevH !== story.headline,
          `Outlet ${outletKey} (${story.masthead}) repeated identical headline in Week ${wk + 1}: "${story.headline}"`
        );
      }
      prevHeadlineByOutlet.set(outletKey, story.headline);
      if (story.channel === 'SPORTS_RADIO') {
        wkRadioHeadlines.push(story.headline);
      }
      if (story.masthead.includes('Seattle Sports Radio 950 KJR')) {
        seattleHeadlines.push(story.headline);
        if (story.teamId) seattleFeaturedTeamIds.add(story.teamId);
        checkInvariant(
          part,
          !/guarentee|guarantee.*Seattle.*San Francisco/i.test(story.headline + ' ' + story.summary),
          `Seattle 950 KJR leaked legacy static Seattle-beats-SF script in Week ${wk + 1}`
        );
      }
    }
    radioHeadlinesPerWeek.push(wkRadioHeadlines);

    // Persist emitted templateIds into rolling 6-week cooldown for next week
    st = {
      ...st,
      recentNewsTemplateIds: appendNewsTemplateCooldown(st.recentNewsTemplateIds, weekTemplateIds),
    };
    checkInvariant(
      part,
      (st.recentNewsTemplateIds?.length || 0) <= 48,
      `recentNewsTemplateIds exceeded cap of 48: ${st.recentNewsTemplateIds?.length}`
    );
  }

  checkInvariant(
    part,
    new Set(seattleHeadlines).size === seattleHeadlines.length && seattleHeadlines.length >= 4,
    `Seattle Sports Radio 950 KJR failed to produce >= 4 unique headlines across 4 weeks: ${JSON.stringify(seattleHeadlines)}`
  );

  // (c) After Week 4, no sub-.500 team is ranked #1 in the 32-Team Power Pulse
  const powerRankingsWk4 = compute32TeamPowerPulseRankings(st);
  const topPowerWk4 = powerRankingsWk4[0];
  checkInvariant(
    part,
    topPowerWk4.wins >= topPowerWk4.losses && topPowerWk4.wins > 0,
    `32-Team Power Pulse ranked sub-.500 team #1 after Week 4: ${topPowerWk4.team.city} ${topPowerWk4.team.name} (${topPowerWk4.recordLabel})`
  );

  // Also explicitly stress-test Power Pulse with a 96 OVR team at 1-3 vs winning contenders
  const stressOwners = st.owners.map((o, idx) => {
    if (idx === 0) {
      return { ...o, ovr: 96, off: 96, def: 96, wins: 1, losses: 3, ties: 0, pf: 68, pa: 104, streak: -3 };
    }
    if (idx === 1) {
      return { ...o, ovr: 84, off: 84, def: 84, wins: 4, losses: 0, ties: 0, pf: 118, pa: 62, streak: 4 };
    }
    return o;
  });
  const stressPower = compute32TeamPowerPulseRankings({ ...st, owners: stressOwners });
  checkInvariant(
    part,
    stressPower[0].wins >= stressPower[0].losses && stressPower[0].team.id !== stressOwners[0].id,
    `Power Pulse ranked a 96 OVR 1-3 team #1 ahead of a 4-0 team! #1=${stressPower[0].team.name} (${stressPower[0].recordLabel})`
  );

  // (d) Zero headline-vs-body contradictions on a 2-4 losing team (high OVR 91 at 2-4)
  const losingHighOvrOwners = st.owners.map((o) =>
    o.id === st.userTeamId
      ? { ...o, ovr: 91, off: 91, def: 90, wins: 2, losses: 4, ties: 0, pf: 108, pa: 146, streak: -2 }
      : o
  );
  const losingState: LeagueState = {
    ...st,
    week: 7,
    owners: losingHighOvrOwners,
  };
  const losingStories = generateLivingWorldMediaWire(losingState).filter(
    (s) => s.teamId === st.userTeamId
  );
  const contradictionPattern =
    /\b(juggernaut|dominating the conference|unstoppable|team to beat|rolling through the league|super bowl lock|cruising atop)\b/i;
  for (const s of losingStories) {
    const fullText = `${s.headline} ${s.subhead} ${s.summary} ${(s.fullParagraphs || []).join(' ')}`;
    checkInvariant(
      part,
      !contradictionPattern.test(fullText),
      `Contradictory contender praise leaked on 2-4 losing team in story "${s.headline}" (${s.id})`
    );
  }

  // (e) Verify save-migration compatibility for recentNewsTemplateIds
  const migrated = migrateSaveState(
    { ...st, recentNewsTemplateIds: undefined } as unknown as Record<string, unknown>,
    '7.1.0',
    { skipBackup: true }
  );
  checkInvariant(
    part,
    Array.isArray(migrated.migratedSave.recentNewsTemplateIds),
    `migrateSaveState failed to initialize recentNewsTemplateIds array`
  );

  console.log(
    `✓ Part 27 PASS (v7.6.5 Dynamic News, Radio & Insider Engine): ${totalTemplates} situational templates (36×3) · 0 same-week duplicates · 4/4 unique Seattle 950 KJR & Radio/Insider headlines · #1 Power Pulse is ${topPowerWk4.team.abbr} (${topPowerWk4.recordLabel}) · 0 contradictions on 2-4 high-OVR club`
  );
}

async function runPart28V766DynamicFanPulseSocialAndBeatDeskAudit() {
  const part = 'PART28_V766_DYNAMIC_FAN_PULSE_SOCIAL_FEED';
  const {
    SOCIAL_POST_TEMPLATE_POOL,
    appendSocialPostCooldown,
    buildDashboardFanPulseFeed,
  } = await import('../src/dashboardSocialFeedEngine');
  const {
    appendNewsTemplateCooldown,
    generateLivingWorldMediaWire,
  } = await import('../src/livingWorldMediaEngine');

  // 1. Verify >= 24 short-form social post templates across 4 live state branches & 3 personas
  const branches = [
    'ACTIVE_INJURY',
    'WIN_HOT_STREAK',
    'TOUGH_LOSS_SKID',
    'TRADE_SIGNING_BIG_MATCHUP',
  ] as const;
  const personas = ['VERIFIED_PLAYER', 'SUPERFAN', 'LOCAL_PODCASTER'] as const;
  let totalSocialTemplates = 0;
  for (const b of branches) {
    for (const p of personas) {
      const cnt = SOCIAL_POST_TEMPLATE_POOL[b][p].length;
      totalSocialTemplates += cnt;
      checkInvariant(
        part,
        cnt >= 4,
        `Social template pool ${b}/${p} has only ${cnt} templates (expected >= 4)`
      );
    }
  }
  checkInvariant(
    part,
    totalSocialTemplates >= 24,
    `Total social templates ${totalSocialTemplates} below required 24+`
  );

  // 2. Advance 3 consecutive weeks and assert tweet text, radio quote & press room wire update every week with 0 back-to-back duplicates
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  st = {
    ...st,
    phase: 'Regular Season',
    week: 1,
    recentNewsTemplateIds: [],
    recentSocialPostTemplateIds: [],
  };

  let prevPlayerTweet = '';
  let prevFanTweet = '';
  let prevPodTweet = '';
  let prevRadioQuote = '';
  let prevWireLine = '';
  const seenPlayerTemplateIds = new Set<string>();
  const seenRadioQuotes = new Set<string>();

  for (let wk = 1; wk <= 3; wk++) {
    const weekIdx = wk - 1;
    const ownerMap = new Map(st.owners.map((o) => [o.id, { ...o }]));
    let lastUserGame = null as (typeof st.schedule)[number][number] | null;
    const updatedSchedule = st.schedule.map((wGames, idx) => {
      if (idx !== weekIdx) return wGames;
      return wGames.map((g) => {
        if (g.played) return g;
        const home = ownerMap.get(g.homeId)!;
        const away = ownerMap.get(g.awayId)!;
        const box = simulateGameMatchup(home, away, st.userTeamId, st.roster);
        const homeWon = box.homeScore > box.awayScore;
        const awayWon = box.awayScore > box.homeScore;
        home.pf = (home.pf || 0) + box.homeScore;
        home.pa = (home.pa || 0) + box.awayScore;
        away.pf = (away.pf || 0) + box.awayScore;
        away.pa = (away.pa || 0) + box.homeScore;
        if (homeWon) {
          home.wins += 1;
          away.losses += 1;
          home.streak = home.streak >= 0 ? home.streak + 1 : 1;
          away.streak = away.streak <= 0 ? away.streak - 1 : -1;
        } else if (awayWon) {
          away.wins += 1;
          home.losses += 1;
          away.streak = away.streak >= 0 ? away.streak + 1 : 1;
          home.streak = home.streak <= 0 ? home.streak - 1 : -1;
        } else {
          home.ties = (home.ties || 0) + 1;
          away.ties = (away.ties || 0) + 1;
        }
        const playedGame = {
          ...g,
          played: true,
          homeScore: box.homeScore,
          awayScore: box.awayScore,
          boxScore: box,
        };
        if (g.homeId === st.userTeamId || g.awayId === st.userTeamId) {
          lastUserGame = playedGame;
        }
        return playedGame;
      });
    });

    st = {
      ...st,
      week: wk + 1,
      owners: st.owners.map((o) => ownerMap.get(o.id) || o),
      schedule: updatedSchedule,
    };

    const starPlayer = [...st.roster].sort((a, b) => b.ovr - a.ovr)[0];
    const pulse = buildDashboardFanPulseFeed(st, starPlayer, lastUserGame);

    checkInvariant(
      part,
      pulse.socialPosts.length === 3 &&
        pulse.socialPosts[0].persona === 'VERIFIED_PLAYER' &&
        pulse.socialPosts[1].persona === 'SUPERFAN' &&
        pulse.socialPosts[2].persona === 'LOCAL_PODCASTER',
      `Week ${wk + 1} Fan Pulse did not emit 3 distinct personas (Verified Player, Superfan, Local Podcaster)`
    );

    const playerText = pulse.socialPosts[0].text;
    const fanText = pulse.socialPosts[1].text;
    const podText = pulse.socialPosts[2].text;

    if (prevPlayerTweet) {
      checkInvariant(
        part,
        playerText !== prevPlayerTweet,
        `Verified Player tweet repeated back-to-back in Week ${wk + 1}: "${playerText}"`
      );
      checkInvariant(
        part,
        fanText !== prevFanTweet,
        `Superfan tweet repeated back-to-back in Week ${wk + 1}: "${fanText}"`
      );
      checkInvariant(
        part,
        podText !== prevPodTweet,
        `Local Podcaster tweet repeated back-to-back in Week ${wk + 1}: "${podText}"`
      );
      checkInvariant(
        part,
        pulse.radioQuoteText !== prevRadioQuote,
        `Dashboard Radio Quote repeated back-to-back in Week ${wk + 1}: "${pulse.radioQuoteText}"`
      );
      checkInvariant(
        part,
        pulse.wireHeadline !== prevWireLine,
        `Dashboard WIRE: PRESS ROOM repeated back-to-back in Week ${wk + 1}: "${pulse.wireHeadline}"`
      );
    }

    checkInvariant(
      part,
      !/steady investments/i.test(pulse.radioQuoteText),
      `Legacy static "steady investments" boilerplate leaked in Week ${wk + 1} radio quote`
    );
    checkInvariant(
      part,
      pulse.wireHeadline.startsWith('PRESS ROOM ·'),
      `Slot 3 wireHeadline missing PRESS ROOM prefix in Week ${wk + 1}: "${pulse.wireHeadline}"`
    );

    // Verify Slot 2 Radio Quote is directly synced to the v7.6.5 News Engine's user local radio story
    const liveWire = generateLivingWorldMediaWire(st);
    const localRadio = liveWire.find((s) => s.id.startsWith('lw_radio_user_local_'));
    if (localRadio) {
      const headlineSnippet = localRadio.headline.slice(0, 28);
      checkInvariant(
        part,
        pulse.radioQuoteText.includes(headlineSnippet),
        `Slot 2 Radio Quote not synced to v7.6.5 lw_radio_user_local headline "${headlineSnippet}" (got "${pulse.radioQuoteText}")`
      );
    }

    seenPlayerTemplateIds.add(pulse.socialPosts[0].templateId);
    seenRadioQuotes.add(pulse.radioQuoteText);
    prevPlayerTweet = playerText;
    prevFanTweet = fanText;
    prevPodTweet = podText;
    prevRadioQuote = pulse.radioQuoteText;
    prevWireLine = pulse.wireHeadline;

    // Persist cooldowns exactly as App.tsx advanceWeek does
    st = {
      ...st,
      recentNewsTemplateIds: appendNewsTemplateCooldown(
        st.recentNewsTemplateIds,
        liveWire.map((s) => s.templateId).filter((id): id is string => Boolean(id))
      ),
      recentSocialPostTemplateIds: appendSocialPostCooldown(
        st.recentSocialPostTemplateIds,
        pulse.emittedTemplateIds
      ),
    };
    checkInvariant(
      part,
      (st.recentSocialPostTemplateIds?.length || 0) <= 18,
      `recentSocialPostTemplateIds exceeded cap of 18: ${st.recentSocialPostTemplateIds?.length}`
    );
  }

  checkInvariant(
    part,
    seenPlayerTemplateIds.size === 3 && seenRadioQuotes.size === 3,
    `Expected 3/3 unique player tweet templates & 3/3 unique radio quotes across 3 weeks (got templates=${seenPlayerTemplateIds.size}, radio=${seenRadioQuotes.size})`
  );

  // 3. Active Injury branch check (injured QB with Concussion)
  const startingQb =
    st.roster.find((p) => p.pos === 'QB') || [...st.roster].sort((a, b) => b.ovr - a.ovr)[0];
  const injuredState: LeagueState = {
    ...st,
    week: 6,
    roster: st.roster.map((p) =>
      p.id === startingQb.id ? { ...p, injuryWeeks: 3, injuryType: 'Concussion' } : p
    ),
  };
  const injPulse1 = buildDashboardFanPulseFeed(injuredState, startingQb, null);
  checkInvariant(
    part,
    injPulse1.branch === 'ACTIVE_INJURY' &&
      /Concussion|sitting out|Next man up|rehab|sidelined|replaces/i.test(injPulse1.playerPostText),
    `ACTIVE_INJURY branch failed to generate injury-aware social post: branch=${injPulse1.branch}, text="${injPulse1.playerPostText}"`
  );
  const injState2: LeagueState = {
    ...injuredState,
    week: 7,
    recentSocialPostTemplateIds: appendSocialPostCooldown(
      injuredState.recentSocialPostTemplateIds,
      injPulse1.emittedTemplateIds
    ),
  };
  const injPulse2 = buildDashboardFanPulseFeed(injState2, startingQb, null);
  checkInvariant(
    part,
    injPulse2.socialPosts[0].templateId !== injPulse1.socialPosts[0].templateId,
    `ACTIVE_INJURY repeated identical player tweet template back-to-back: ${injPulse1.socialPosts[0].templateId}`
  );

  // 4. Save-migration additive default check for recentSocialPostTemplateIds
  const mig = migrateSaveState(
    { ...st, recentSocialPostTemplateIds: undefined } as unknown as Record<string, unknown>,
    '7.1.0',
    { skipBackup: true }
  );
  checkInvariant(
    part,
    Array.isArray(mig.migratedSave.recentSocialPostTemplateIds),
    `migrateSaveState did not initialize recentSocialPostTemplateIds array`
  );

  console.log(
    `✓ Part 28 PASS (v7.6.6 Dynamic Fan Pulse Social Feed & News-Synced Beat Desk): ${totalSocialTemplates} social templates (14×4 branches, 3 personas) · 3/3 unique consecutive-week tweets, radio quotes & press-room wire lines · ACTIVE_INJURY Concussion branch & 6-week cooldown OK`
  );
}

async function runPart29V768RpgDialogueFirstPersonAndContextualChoicesAudit() {
  const part = 'PART29_V768_RPG_FIRST_PERSON_CONTEXTUAL_CHOICES';
  const {
    buildTopicLockedDialogueBundle,
    classifyRpgMeetingScenarioCategory,
  } = await import('../src/narrative42Engine');

  const base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const st: LeagueState = {
    ...base,
    phase: 'Regular Season',
    week: 4,
    ownerProfile: base.ownerProfile
      ? { ...base.ownerProfile, ownerName: 'Marcus Vance' }
      : undefined,
  };

  const hc = st.staff.find((s) => s.id === 'hc' || s.role === 'HC') || st.staff[0];
  const gm = st.staff.find((s) => s.id === 'gm' || s.role === 'GM') || st.staff[1] || hc;
  const ceo = st.cSuite?.ceo || { name: 'Victoria Vance' };
  const star = [...st.roster].sort((a, b) => b.ovr - a.ovr)[0];

  const cleanTag = (raw: string): string => {
    let s = raw.trim().replace(/^\d+\.\s*/, '');
    if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1).trim();
    return s;
  };

  const testCases: Array<{
    name: string;
    expectedCategory:
      | 'medical_clearance'
      | 'playing_time'
      | 'contract_extension'
      | 'trade_demand'
      | 'post_loss_coach'
      | 'player_morale'
      | 'staff_conflict'
      | 'budget_project'
      | 'media_crisis';
    isNonFinancial: boolean;
    npcName: string;
    topicId: Parameters<typeof buildTopicLockedDialogueBundle>[2];
    target: Parameters<typeof buildTopicLockedDialogueBundle>[1];
    rawHeadline: string;
  }> = [
    {
      name: 'HC Post-Loss 5-Minute Talk (Assistant Queue)',
      expectedCategory: 'post_loss_coach',
      isNonFinancial: true,
      npcName: hc.name,
      topicId: 'HC_POST_LOSS_OR_GAMEPLAN',
      rawHeadline: `Head Coach ${hc.name} Wants 5 Minutes After Tough Loss`,
      target: {
        entityType: 'STAFF',
        entityId: 'hc',
        forcedTopicId: 'HC_POST_LOSS_OR_GAMEPLAN',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: `Head Coach ${hc.name} Wants 5 Minutes After Tough Loss`,
          summary: `Head Coach ${hc.name} wants 5 minutes to explain the game plan adjustments after last week's loss and prepare the room for Green Bay. Should I send him in, or let him run his script?`,
        },
      },
    },
    {
      name: 'HC Alignment & Staff Conflict (Assistant Queue)',
      expectedCategory: 'staff_conflict',
      isNonFinancial: true,
      npcName: hc.name,
      topicId: 'HC_ALIGNMENT_AND_SCHEME_PACT',
      rawHeadline: `Head Coach ${hc.name} Alignment Slipping (58%)`,
      target: {
        entityType: 'STAFF',
        entityId: 'hc',
        forcedTopicId: 'HC_ALIGNMENT_AND_SCHEME_PACT',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: `Head Coach ${hc.name} Alignment Slipping (58%)`,
          summary: `Front-office alignment with Coach ${hc.name} has dipped to 58%. Should I send him in?`,
        },
      },
    },
    {
      name: 'GM vs HC Staff Conflict (0H Assistant Queue)',
      expectedCategory: 'staff_conflict',
      isNonFinancial: true,
      npcName: gm.name,
      topicId: 'COORDINATOR_SCHEME_AND_UNIT',
      rawHeadline: 'Front-Office Friction Over Coordinator Roles',
      target: {
        entityType: 'STAFF',
        entityId: 'gm',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: 'Front-Office Friction Over Coordinator Roles',
          summary: `GM ${gm.name} wants to settle coordinator alignment before Thursday. Should I send him in?`,
        },
      },
    },
    {
      name: 'Player Playing Time Target Share (0H Assistant Queue)',
      expectedCategory: 'playing_time',
      isNonFinancial: true,
      npcName: star.name,
      topicId: 'PLAYER_EXTENSION_OR_ROLE',
      rawHeadline: `${star.pos} ${star.name} Frustrated Over Red-Zone Target Share`,
      target: {
        entityType: 'PLAYER',
        entityId: star.id,
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: `${star.pos} ${star.name} Frustrated Over Red-Zone Target Share`,
          summary: `${star.pos} ${star.name} wants to meet about locker room morale and target share. Should I send him in?`,
        },
      },
    },
    {
      name: 'Player Playing Time Rotation (0G Inbox Dispatch)',
      expectedCategory: 'playing_time',
      isNonFinancial: true,
      npcName: star.name,
      topicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
      rawHeadline: 'Locker Room Tension Over Playing Time Rotation',
      target: {
        entityType: 'PLAYER',
        entityId: star.id,
        meetingContext: {
          sourceKind: 'INBOX',
          headline: 'Locker Room Tension Over Playing Time Rotation',
          summary: `${star.pos} ${star.name} reports frustration over snap counts. Should I send him in?`,
        },
      },
    },
    {
      name: 'Player Locker Room Morale & Unity (0H Assistant Queue)',
      expectedCategory: 'player_morale',
      isNonFinancial: true,
      npcName: star.name,
      topicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
      rawHeadline: 'Veteran Captain Patch & Locker Room Unity',
      target: {
        entityType: 'PLAYER',
        entityId: star.id,
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: 'Veteran Captain Patch & Locker Room Unity',
          summary: `${star.pos} ${star.name} wants to discuss locker room chemistry and captaincy leadership. Should I send him in?`,
        },
      },
    },
    {
      name: 'Media & PR Crisis (0H Assistant Queue)',
      expectedCategory: 'media_crisis',
      isNonFinancial: true,
      npcName: hc.name,
      topicId: 'MEDIA_PERSONALITY_PRESS_ROOM',
      rawHeadline: 'Local Talk Radio Firestorm Over Q4 Playcalling',
      target: {
        entityType: 'STAFF',
        entityId: 'hc',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: 'Local Talk Radio Firestorm Over Q4 Playcalling',
          summary: `Press corps and radio hosts are hammering late-game calls. Should I send him in?`,
        },
      },
    },
    {
      name: 'Player Off-Field Curfew PR Crisis (0I)',
      expectedCategory: 'media_crisis',
      isNonFinancial: true,
      npcName: star.name,
      topicId: 'PLAYER_PR_CRISIS_CURFEW',
      rawHeadline: `${star.pos} ${star.name} Curfew & Off-Field PR Crisis`,
      target: {
        entityType: 'PLAYER',
        entityId: star.id,
        forcedTopicId: 'PLAYER_PR_CRISIS_CURFEW',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: `${star.pos} ${star.name} Curfew & Off-Field PR Crisis`,
          summary: `Viral clips broke team curfew.`,
        },
      },
    },
    {
      name: 'Genuine Capital / Budget Project (0H Assistant Queue)',
      expectedCategory: 'budget_project',
      isNonFinancial: false,
      npcName: ceo.name,
      topicId: 'CEO_STADIUM_NAMING_RIGHTS',
      rawHeadline: 'Club Suite Hospitality Expansion Proposal',
      target: {
        entityType: 'STAFF',
        entityId: 'ceo',
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          headline: 'Club Suite Hospitality Expansion Proposal',
          summary: 'Our suite hospitality buildout projects a strong ROI over the next 3 seasons.',
          financialAskM: 1.5,
        },
      },
    },
  ];

  for (const tc of testCases) {
    const cat = classifyRpgMeetingScenarioCategory(st, tc.target, tc.topicId);
    checkInvariant(
      part,
      cat === tc.expectedCategory,
      `${tc.name}: classified as "${cat}", expected "${tc.expectedCategory}"`
    );

    const bundle = buildTopicLockedDialogueBundle(st, tc.target, tc.topicId, tc.npcName);
    const spokenParts = [
      bundle.openingDialogue,
      ...Object.values(bundle.stage2PushbackByStance),
      ...bundle.choices.map((c) => c.statementText),
    ];
    const allSpoken = spokenParts.join(' ');
    const allButtons = bundle.choices.map((c) => cleanTag(c.tagLabel));

    // (a) Zero raw event titles quoted inside spoken dialogue or buttons
    checkInvariant(
      part,
      !/regarding\s+['"]/i.test(allSpoken) && !allSpoken.includes(tc.rawHeadline),
      `${tc.name}: raw event title injected into spoken dialogue: "${bundle.openingDialogue}"`
    );
    for (const btn of allButtons) {
      checkInvariant(
        part,
        !btn.includes(tc.rawHeadline.slice(0, 20)) && !/Wants 5 M/i.test(btn),
        `${tc.name}: raw/truncated event title leaked into button label: "${btn}"`
      );
      checkInvariant(
        part,
        btn.length <= 42,
        `${tc.name}: button label exceeded 42 chars (${btn.length}): "${btn}"`
      );
    }

    // (b) Zero third-person "Should I send him/her/them in" or speaker third-person narration leaks
    checkInvariant(
      part,
      !/Should I send (him|her|them) in/i.test(allSpoken),
      `${tc.name}: Chief of Staff third-person handoff leaked into RPG room speech: "${bundle.openingDialogue}"`
    );
    checkInvariant(
      part,
      !new RegExp(`Head Coach\\s+${tc.npcName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+wants`, 'i').test(
        bundle.openingDialogue
      ),
      `${tc.name}: speaker referred to themselves in third person: "${bundle.openingDialogue}"`
    );

    // (c) No "$0.40M Targeted Budget" choice on non-financial coaching / locker-room / staff / media talks
    if (tc.isNonFinancial) {
      const joinedBtns = allButtons.join(' | ');
      checkInvariant(
        part,
        !/Targeted Budget|\$0\.40M/i.test(joinedBtns),
        `${tc.name}: generic $0.40M Targeted Budget leaked onto non-financial scenario buttons: ${joinedBtns}`
      );
    }

    // Dynamic owner name check (zero hardcoded Managing Partner)
    checkInvariant(
      part,
      !/Managing Partner/i.test(bundle.openingDialogue),
      `${tc.name}: hardcoded "Managing Partner" leaked in opener: "${bundle.openingDialogue}"`
    );
  }

  // Verify exact Head Coach 5-Minute Post-Loss Talk 4 contextual buttons
  const hcPostLoss = buildTopicLockedDialogueBundle(
    st,
    testCases[0].target,
    'HC_POST_LOSS_OR_GAMEPLAN',
    hc.name
  );
  const hcBtnLabels = hcPostLoss.choices.map((c) => cleanTag(c.tagLabel));
  checkInvariant(
    part,
    hcBtnLabels.includes('Back His Adjustments') &&
      hcBtnLabels.includes('Press for Specific Changes') &&
      hcBtnLabels.includes('Bring in the Coordinators') &&
      hcBtnLabels.includes('Deliver a Firm Warning'),
    `HC Post-Loss Talk missing expected 4 contextual choices: ${JSON.stringify(hcBtnLabels)}`
  );

  console.log(
    `✓ Part 29 PASS (v7.6.8 RPG Room Dialogue & Contextual Choices): ${testCases.length}/${testCases.length} scenarios across all 5 categories verified · 0 raw title injections · 0 "Should I send him in" third-person leaks · 0 $0.40M budget leaks on coaching/locker-room talks · all buttons <=42 chars`
  );
}

// ============================================================================
// PART 30: v7.7.3 STAFF POACHING ANTI-TAMPERING WINDOW AUDIT
// ============================================================================
function runPart30V773StaffPoachingAntiTamperingAudit() {
  const part = 'L3_V773_STAFF_POACH_ANTI_TAMPERING';

  // 1. Fresh Regular Season Week 1 state: 0 active poach threats, passive Poach Risk scouting buzz intact
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const wk1Threats = getActiveStaffPoachThreats(st);
  const wk1Metrics = computeStaffHeaderMetrics(st);
  checkInvariant(
    part,
    !isStaffPoachingCarouselWindowOpen(st) &&
      wk1Threats.totalCount === 0 &&
      (st.underlyingStaffCarouselAlerts || []).length === 0 &&
      st.activeCoachingPoachEvent === null,
    `Fresh Week 1 must have 0 active poach threats: windowOpen=${isStaffPoachingCarouselWindowOpen(st)}, threats=${wk1Threats.totalCount}, underlying=${(st.underlyingStaffCarouselAlerts || []).length}`
  );
  checkInvariant(
    part,
    wk1Metrics.poachRiskCount >= 1,
    `Expected passive Regular Season Poach Risk scouting count >= 1, got ${wk1Metrics.poachRiskCount}`
  );

  // 2. Simulate Weeks 1 through 10 (and full 18-week Regular Season): 0 active poach threats every week
  let maxRegSeasonThreats = 0;
  for (let wk = 1; wk <= 18; wk++) {
    const games = st.schedule[wk - 1] || [];
    const teamMap = new Map(st.owners.map((o) => [o.id, { ...o }]));
    const updatedGames = games.map((g) => {
      if (g.played) return g;
      const h = teamMap.get(g.homeId)!;
      const a = teamMap.get(g.awayId)!;
      const box = simulateGameMatchup(h, a, st.userTeamId, st.roster);
      if (box.homeScore > box.awayScore) {
        h.wins += 1;
        a.losses += 1;
      } else if (box.awayScore > box.homeScore) {
        a.wins += 1;
        h.losses += 1;
      } else {
        h.ties = (h.ties || 0) + 1;
        a.ties = (a.ties || 0) + 1;
      }
      return { ...g, played: true, homeScore: box.homeScore, awayScore: box.awayScore, boxScore: box };
    });
    const nextSchedule = st.schedule.map((wGames, idx) => (idx === wk - 1 ? updatedGames : wGames));
    st = reconcileMasterFranchiseLedger({
      ...st,
      phase: 'Regular Season',
      week: Math.min(18, wk + 1),
      owners: Array.from(teamMap.values()),
      schedule: nextSchedule,
    });
    const threats = getActiveStaffPoachThreats(st);
    maxRegSeasonThreats = Math.max(maxRegSeasonThreats, threats.totalCount);
    checkInvariant(
      part,
      threats.totalCount === 0 &&
        (st.underlyingStaffCarouselAlerts || []).length === 0 &&
        st.activeCoachingPoachEvent === null,
      `Regular Season Week ${wk} leaked active poach threats: count=${threats.totalCount}, underlying=${(st.underlyingStaffCarouselAlerts || []).length}`
    );
  }

  // 3. Stale Regular-Season Save Hydration Self-Heal: clears stale regular-season poach threats on load
  const staleRegState: LeagueState = {
    ...st,
    phase: 'Regular Season',
    week: 6,
    underlyingStaffCarouselAlerts: buildUnderlyingStaffCarouselAlerts(
      st.staff,
      st.owners,
      st.userTeamId,
      st.seasonYear,
      6,
      0
    ),
    cSuite: st.cSuite
      ? {
          ...st.cSuite,
          activePoachOffer: st.cSuite.activePoachOffer
            ? { ...st.cSuite.activePoachOffer, resolved: false }
            : null,
        }
      : st.cSuite,
  };
  const parsedStale = parseAndHydrateGameSave(
    JSON.stringify(serializeDynastyState(staleRegState))
  );
  const hydratedStale = parsedStale.ok ? parsedStale.state : null;
  const staleThreatsAfterLoad = hydratedStale
    ? getActiveStaffPoachThreats(hydratedStale).totalCount
    : -1;
  checkInvariant(
    part,
    Boolean(hydratedStale) &&
      staleThreatsAfterLoad === 0 &&
      (hydratedStale?.underlyingStaffCarouselAlerts || []).length === 0,
    `Stale Regular Season save must clear poach threats on load: afterLoad=${staleThreatsAfterLoad}, underlying=${hydratedStale?.underlyingStaffCarouselAlerts?.length}`
  );

  // 4. Playoff Anti-Tampering Window Granularity:
  //    (a) Wild Card Round 1 while user is alive -> CLOSED (0 threats)
  //    (b) User eliminated in Wild Card -> OPEN (>=2 threats)
  //    (c) Conference Championship Round 3 even while user is alive -> OPEN (>=2 threats)
  const bracket = buildPlayoffBracket(st.owners, st.userTeamId, false);
  const aliveWildCardState = enforceStaffPoachingAntiTamperingWindow({
    ...st,
    phase: 'Playoffs',
    week: 1,
    playoffRound: 1,
    playoffs: { ...bracket, round: 1, userQualified: true },
  });
  checkInvariant(
    part,
    !isStaffPoachingCarouselWindowOpen(aliveWildCardState) &&
      getActiveStaffPoachThreats(aliveWildCardState).totalCount === 0,
    `Alive user in Wild Card Rd 1 must have 0 poach threats, got ${getActiveStaffPoachThreats(aliveWildCardState).totalCount}`
  );

  const missedPlayoffsState = enforceStaffPoachingAntiTamperingWindow({
    ...st,
    phase: 'Playoffs',
    week: 1,
    playoffRound: 1,
    playoffs: { ...bracket, round: 1, userQualified: false },
  });
  const missedThreats = getActiveStaffPoachThreats(missedPlayoffsState);
  checkInvariant(
    part,
    isStaffPoachingCarouselWindowOpen(missedPlayoffsState) &&
      missedThreats.totalCount >= 2 &&
      missedThreats.underlying.length >= 1 &&
      Boolean(missedThreats.coaching),
    `Eliminated/missed-playoffs team must open Coaching Carousel (>=2 threats), got ${missedThreats.totalCount}`
  );

  const confChampAliveState = enforceStaffPoachingAntiTamperingWindow({
    ...st,
    phase: 'Playoffs',
    week: 3,
    playoffRound: 3,
    playoffs: { ...bracket, round: 3, userQualified: true },
  });
  const confChampThreats = getActiveStaffPoachThreats(confChampAliveState);
  checkInvariant(
    part,
    isStaffPoachingCarouselWindowOpen(confChampAliveState) &&
      confChampThreats.totalCount >= 2,
    `Conference Championship Round 3 must open Coaching Carousel even if user alive, got ${confChampThreats.totalCount}`
  );

  // 5. Offseason Stage 1 Coaching Carousel opens properly and fires rival interview requests
  const offseasonStage1State = reconcileMasterFranchiseLedger({
    ...st,
    phase: 'Offseason',
    week: 1,
    playoffs: null,
    playoffRound: undefined,
    activeCoachingPoachEvent: null,
    underlyingStaffCarouselAlerts: [],
  });
  const offseasonThreats = getActiveStaffPoachThreats(offseasonStage1State);
  checkInvariant(
    part,
    isStaffPoachingCarouselWindowOpen(offseasonStage1State) &&
      offseasonThreats.totalCount >= 2 &&
      offseasonThreats.underlying.length >= 1 &&
      Boolean(offseasonThreats.coaching),
    `Offseason Stage 1 must fire Coaching Carousel poach threats (>=2), got ${offseasonThreats.totalCount}`
  );

  console.log(
    `✓ Part 30 PASS (v7.7.3 Staff Poaching Anti-Tampering Window): Reg Season Wks 1–18 max threats=${maxRegSeasonThreats} (0 leaks, passive Poach Risk=${wk1Metrics.poachRiskCount}) · Stale load self-healed · Alive WC Rd1=0 · Eliminated/Missed=${missedThreats.totalCount} · Conf Champ Rd3=${confChampThreats.totalCount} · Offseason Stg1=${offseasonThreats.totalCount}`
  );
}

// ============================================================================
// PART 31: v7.7.4 FULL 40-SCENARIO RPG CHOICE ALIGNMENT, FIRST-PERSON OPENERS
// & ZERO POSITION-PREFIX DIALOGUE HYGIENE AUDIT
// ============================================================================
async function runPart31V774RpgScenarioChoiceAlignmentAndOpenerHygieneAudit() {
  const part = 'PART31_V774_RPG_SCENARIO_CHOICE_ALIGNMENT_HYGIENE';
  const { LIVING_WORLD_RPG_SCENARIO_REGISTRY, buildWeeklyDoorKnockScenarios } = await import(
    '../src/livingWorldRpgDeck'
  );
  const { classifyRpgMeetingScenarioCategory, stripPositionPrefix } = await import(
    '../src/narrative42Engine'
  );

  // Build rich state so injured RB, expiring star, and CMO all exist cleanly
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const rbIdx = Math.max(0, base.roster.findIndex((p) => p.pos === 'RB'));
  const rosterWithInjured = base.roster.map((p, idx) =>
    idx === rbIdx ? { ...p, injuryWeeks: 2, injuryType: 'High Ankle Sprain' } : p
  );
  const st: LeagueState = {
    ...base,
    phase: 'Regular Season',
    week: 5,
    roster: rosterWithInjured,
    ownerProfile: base.ownerProfile
      ? { ...base.ownerProfile, ownerName: 'Marcus Vance' }
      : {
          ownerName: 'Marcus Vance',
          avatarSeed: 'marcus_vance',
          backgroundId: 'SELF_MADE_TECH',
          netWorthB: 6.5,
          archetypeLabel: 'Tech Mogul',
          createdSeasonYear: 2026,
        } as unknown as LeagueState['ownerProfile'],
  };

  const posPrefixBeforeNameRe =
    /\b(?:QB|RB|FB|WR|TE|OL|OT|OG|DL|DE|DT|EDGE|LB|OLB|MLB|ILB|CB|FS|SS|DB|S|K|P|LS)\s+[A-Z][a-zA-Z'.-]+\s+[A-Z][a-zA-Z'.-]+/;
  const statCardSelfRefRe =
    /\((?:QB|RB|FB|WR|TE|OL|DL|LB|CB|S|K|P|EDGE|DE|DT|OT|OG|C)\s*,?\s*\d{2}\s*OVR\)/i;

  const cleanTag = (raw: string) => {
    let s = raw.trim().replace(/^\d+\.\s*/, '');
    if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1).trim();
    return s;
  };

  // 1) Scan ALL 40 Living-World scenarios (via both Door-Knock AND Inbox entry paths!)
  const injuredRb = st.roster[rbIdx];
  const cmo = st.staff.find((s) => s.id === 'cmo') || st.staff[0];
  let totalScanned = 0;

  // Trigger Door-Knock across 22 simulated cooldown-cleared passes to cover all 40 scenarios,
  // AND explicitly test all 40 scenarios directly from the registry as both Door-Knock and Inbox targets.
  const dkSample = buildWeeklyDoorKnockScenarios(st, 2);
  checkInvariant(
    part,
    dkSample.items.length >= 1,
    `Expected Door-Knock generator to produce >=1 scenario, got ${dkSample.items.length}`
  );

  for (const def of LIVING_WORLD_RPG_SCENARIO_REGISTRY) {
    // Build a realistic target for each scenario mirroring buildWeeklyDoorKnockScenarios & Inbox
    const isMedicalScenario =
      def.id === 'lr_injury_rushback_cmo' ||
      def.id === 'fo_cmo_equipment_request' ||
      def.id === 'ch_turf_safety_controversy';
    const isContractScenario =
      def.id === 'lr_contract_year_holdin' || def.id === 'fo_position_coach_raise';
    const isTradeScenario =
      def.id === 'lr_veteran_trade_request' || def.id === 'lr_star_roster_upgrade';
    const isPlayingTimeScenario = def.id === 'lr_captain_vs_rookie_snaps';

    const speakerEntity: Parameters<typeof buildRpgDialogueContext>[1] =
      def.id === 'lr_injury_rushback_cmo'
        ? {
            entityType: 'PLAYER',
            entityId: injuredRb.id,
            forcedTopicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
          }
        : def.id === 'lr_off_field_distraction'
        ? {
            entityType: 'PLAYER',
            entityId: st.roster[2].id,
            forcedTopicId: 'PLAYER_PR_CRISIS_CURFEW',
          }
        : def.pillar === 'LOCKER_ROOM' && def.id !== 'lr_captain_vs_rookie_snaps' && def.id !== 'lr_offense_vs_defense_turf'
        ? {
            entityType: 'PLAYER',
            entityId: st.roster[1].id,
            forcedTopicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
          }
        : def.id === 'fo_cmo_equipment_request' || def.id === 'ch_turf_safety_controversy'
        ? {
            entityType: 'STAFF',
            entityId: cmo.id,
            forcedTopicId: 'SPECIALIST_ANALYTICS_MEDICAL_SC',
          }
        : def.pillar === 'FRONT_OFFICE' || def.id === 'lr_captain_vs_rookie_snaps' || def.id === 'lr_offense_vs_defense_turf'
        ? {
            entityType: 'STAFF',
            entityId: def.id === 'fo_gm_vs_hc_clash' || def.id === 'fo_building_leak_alert' ? 'gm' : 'hc',
            forcedTopicId: 'HC_ALIGNMENT_AND_SCHEME_PACT',
          }
        : def.pillar === 'CITY_HALL'
        ? {
            entityType: 'COUNCIL_MAYOR',
            entityId: 'MAYOR',
            forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
          }
        : def.pillar === 'BOARDROOM'
        ? {
            entityType: 'COMMISSIONER',
            entityId: 'COMMISSIONER',
            forcedTopicId: 'COMMISSIONER_LEAGUE_AGENDA',
          }
        : {
            entityType: 'STAFF',
            entityId: 'ceo',
            forcedTopicId: 'CEO_STADIUM_NAMING_RIGHTS',
          };

    // Simulate worst-case third-person email body with owner greeting & position stat card to prove sanitizer defeats it!
    const worstCaseMemoBody = `Marcus Vance,\n\n${injuredRb.name} (${injuredRb.pos}, ${injuredRb.ovr} OVR) is demanding immediate action regarding ${def.title}.`;

    for (const sourceKind of ['ASSISTANT_QUEUE', 'INBOX'] as const) {
      const target: Parameters<typeof buildRpgDialogueContext>[1] = {
        ...speakerEntity,
        meetingContext: {
          sourceKind,
          sourceId: sourceKind === 'ASSISTANT_QUEUE' ? `lw_doorknock_${def.id}_y2026_w5` : undefined,
          sourceInboxId: sourceKind === 'INBOX' ? `lw_${def.id}_y2026_w5` : undefined,
          headline:
            def.id === 'lr_injury_rushback_cmo'
              ? `Medical Clearance Clash: ${injuredRb.name} Wants to Play`
              : def.title,
          summary: worstCaseMemoBody,
        },
      };

      const profile = buildRpgDialogueContext(st, target);
      totalScanned += 1;

      const opener = profile.openingDialogue;
      const cleanSpeaker = stripPositionPrefix(profile.name);

      // (a) Zero duplicate owner-name occurrences inside a single opener string
      const marcusMatches = opener.match(/\bMarcus(?:\s+Vance)?\b/gi) || [];
      checkInvariant(
        part,
        marcusMatches.length <= 1,
        `${def.id} (${sourceKind}): duplicate owner name (${marcusMatches.length}x) in opener: "${opener}"`
      );

      // (b) Zero third-person self-references ("Name (POS, 79 OVR)" or "Name is demanding") inside spoken dialogue
      const escapedSpeaker = cleanSpeaker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const thirdPersonSelfRe = new RegExp(
        `${escapedSpeaker}\\s*(?:\\((?:QB|RB|WR|TE|OL|DL|LB|CB|S|K|P)|is demanding|wants to)`,
        'i'
      );
      checkInvariant(
        part,
        !statCardSelfRefRe.test(opener) && !thirdPersonSelfRe.test(opener),
        `${def.id} (${sourceKind}): third-person self-reference leaked into opener: "${opener}"`
      );

      // (c) Zero position prefixes ("RB Cole Jennings", "QB ...", etc.) inside opener, stage2, or choice statement quotes
      checkInvariant(
        part,
        !posPrefixBeforeNameRe.test(opener),
        `${def.id} (${sourceKind}): position prefix leaked into opener: "${opener}"`
      );
      for (const ch of profile.choices) {
        checkInvariant(
          part,
          !posPrefixBeforeNameRe.test(ch.statementText) && !posPrefixBeforeNameRe.test(ch.tagLabel),
          `${def.id} (${sourceKind}): position prefix leaked into choice: "${ch.tagLabel}" -> "${ch.statementText}"`
        );
      }

      // (d) Strict scenario-to-choice category alignment (zero Captains Meeting / Conduct Line on medical, contract, trade, playing-time)
      const cat = classifyRpgMeetingScenarioCategory(st, target, profile.topicId);
      const labels = profile.choices.map((c) => cleanTag(c.tagLabel));
      const hasGenericLockerChoices =
        labels.includes('Hold a Captains Meeting') || labels.includes('Draw a Firm Conduct Line');

      if (isMedicalScenario) {
        checkInvariant(
          part,
          cat === 'medical_clearance' &&
            !hasGenericLockerChoices &&
            labels.includes('Back Medical Staff') &&
            labels.includes('Fund Extra Recovery Protocol') &&
            labels.includes('Limited Snap-Count Compromise') &&
            labels.includes('Push for Clearance'),
          `${def.id} (${sourceKind}): expected medical_clearance choices, got cat=${cat}, labels=${JSON.stringify(labels)}`
        );
      } else if (isContractScenario) {
        checkInvariant(
          part,
          cat === 'contract_extension' &&
            !hasGenericLockerChoices &&
            labels.includes('Open Extension Talks'),
          `${def.id} (${sourceKind}): expected contract_extension choices, got cat=${cat}, labels=${JSON.stringify(labels)}`
        );
      } else if (isTradeScenario) {
        checkInvariant(
          part,
          cat === 'trade_demand' &&
            !hasGenericLockerChoices &&
            labels.includes('Commit to Keeping Him'),
          `${def.id} (${sourceKind}): expected trade_demand choices, got cat=${cat}, labels=${JSON.stringify(labels)}`
        );
      } else if (isPlayingTimeScenario) {
        checkInvariant(
          part,
          cat === 'playing_time' &&
            !hasGenericLockerChoices &&
            labels.includes('Promise Package & Reps'),
          `${def.id} (${sourceKind}): expected playing_time choices, got cat=${cat}, labels=${JSON.stringify(labels)}`
        );
      }
    }
  }

  console.log(
    `✓ Part 31 PASS (v7.7.4 RPG Scenario Choice Alignment & Opener Hygiene): ${totalScanned}/80 Door-Knock+Inbox scenario renderings across all 40 Living-World scenarios verified · 0 duplicate owner names · 0 third-person self-refs · 0 position-prefix leaks · medical/contract/trade/playing-time strictly aligned`
  );
}

// ============================================================================
// PART 32: v7.7.5 TWO-TRACK RPG STAGE 2 & 3 BRANCHING DIALOGUE ENGINE AUDIT
// ============================================================================
async function runPart32V775TwoTrackStage2And3BranchingAudit() {
  const part = 'PART32_V775_TWO_TRACK_RPG_STAGE2_STAGE3';
  const {
    buildStage2ReactiveDialogueBranches,
    resolveRpgNegotiationTrack,
    resolveStage3ReactiveClimax,
  } = await import('../src/narrative42Engine');

  const base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const rbIdx = Math.max(0, base.roster.findIndex((p) => p.pos === 'RB'));
  const st: LeagueState = {
    ...base,
    phase: 'Regular Season',
    week: 5,
    roster: base.roster.map((p, idx) =>
      idx === rbIdx ? { ...p, injuryWeeks: 2, injuryType: 'High Ankle Sprain' } : p
    ),
    ownerProfile: base.ownerProfile
      ? { ...base.ownerProfile, ownerName: 'Marcus Vance' }
      : undefined,
  };
  const hc = st.staff.find((s) => s.id === 'hc') || st.staff[0];
  const injuredRb = st.roster[rbIdx];
  const star = [...st.roster].sort((a, b) => b.ovr - a.ovr)[0];

  // 1. Verify Non-Financial Track routing vs Financial Slider Track routing
  const postLossTarget: Parameters<typeof buildRpgDialogueContext>[1] = {
    entityType: 'STAFF',
    entityId: 'hc',
    forcedTopicId: 'HC_POST_LOSS_OR_GAMEPLAN',
    meetingContext: {
      sourceKind: 'ASSISTANT_QUEUE',
      headline: `Head Coach ${hc.name} Wants 5 Minutes After Tough Loss`,
      summary: `Post-loss tape adjustments ahead of Sunday.`,
    },
  };
  const medicalTarget: Parameters<typeof buildRpgDialogueContext>[1] = {
    entityType: 'PLAYER',
    entityId: injuredRb.id,
    forcedTopicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
    meetingContext: {
      sourceKind: 'ASSISTANT_QUEUE',
      sourceId: 'lw_doorknock_lr_injury_rushback_cmo_y2026_w5',
      headline: `Medical Clearance Clash: ${injuredRb.name} Wants to Play`,
      summary: `Injury rush-back dispute between player and Chief Medical Officer.`,
    },
  };
  const contractTarget: Parameters<typeof buildRpgDialogueContext>[1] = {
    entityType: 'PLAYER',
    entityId: star.id,
    forcedTopicId: 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
    meetingContext: {
      sourceKind: 'ASSISTANT_QUEUE',
      sourceId: 'lw_doorknock_lr_contract_year_holdin_y2026_w5',
      headline: `Contract-Year Holdout: ${star.name}`,
      summary: `Expiring starter seeking contract extension.`,
      financialAskM: 1.5,
    },
  };
  const ceoBudgetTarget: Parameters<typeof buildRpgDialogueContext>[1] = {
    entityType: 'STAFF',
    entityId: 'ceo',
    forcedTopicId: 'CEO_STADIUM_NAMING_RIGHTS',
    meetingContext: {
      sourceKind: 'ASSISTANT_QUEUE',
      headline: 'Stadium Naming Rights Bid',
      financialAskM: 2.0,
    },
  };

  const postLossProfile = buildRpgDialogueContext(st, postLossTarget);
  const medicalProfile = buildRpgDialogueContext(st, medicalTarget);
  const contractProfile = buildRpgDialogueContext(st, contractTarget);
  const ceoProfile = buildRpgDialogueContext(st, ceoBudgetTarget);

  const postLossTrack = resolveRpgNegotiationTrack(st, postLossTarget, postLossProfile.topicId);
  const medicalTrack = resolveRpgNegotiationTrack(st, medicalTarget, medicalProfile.topicId);
  const contractTrack = resolveRpgNegotiationTrack(st, contractTarget, contractProfile.topicId);
  const ceoTrack = resolveRpgNegotiationTrack(st, ceoBudgetTarget, ceoProfile.topicId);

  checkInvariant(
    part,
    postLossTrack.track === 'REACTIVE_DIALOGUE' && postLossTrack.category === 'post_loss_coach',
    `Expected post_loss_coach -> REACTIVE_DIALOGUE, got ${JSON.stringify(postLossTrack)}`
  );
  checkInvariant(
    part,
    medicalTrack.track === 'REACTIVE_DIALOGUE' && medicalTrack.category === 'medical_clearance',
    `Expected medical_clearance -> REACTIVE_DIALOGUE, got ${JSON.stringify(medicalTrack)}`
  );
  checkInvariant(
    part,
    contractTrack.track === 'FINANCIAL_SLIDERS' && contractTrack.category === 'contract_extension',
    `Expected contract_extension -> FINANCIAL_SLIDERS, got ${JSON.stringify(contractTrack)}`
  );
  checkInvariant(
    part,
    ceoTrack.track === 'FINANCIAL_SLIDERS',
    `Expected CEO budget/naming -> FINANCIAL_SLIDERS, got ${JSON.stringify(ceoTrack)}`
  );

  // 2. Step Stage 1 -> Stage 2 -> Stage 3 across post_loss_coach & medical_clearance (all 4 Turn 1 stances × 3 Turn 2 branches)
  const stances = ['EMPOWER', 'ACCOUNTABILITY', 'MAKE_DEAL', 'THREATEN'] as const;
  let checkedClimaxPaths = 0;

  for (const scenario of [
    { name: 'post_loss_coach', target: postLossTarget, profile: postLossProfile, requiredLabels: ['Lock In the Film Adjustments', 'Mandate Coordinator Alignment', 'Put Performance on the Clock'] },
    { name: 'medical_clearance', target: medicalTarget, profile: medicalProfile, requiredLabels: ['Confirm Medical Veto', 'Set Friday Re-Evaluation'] },
  ]) {
    for (const stanceId of stances) {
      const branches = buildStage2ReactiveDialogueBranches(
        st,
        scenario.target,
        scenario.profile.topicId,
        scenario.profile.name,
        stanceId
      );
      checkInvariant(
        part,
        branches.length === 3,
        `${scenario.name} (${stanceId}): expected 3 Stage 2 reactive branches, got ${branches.length}`
      );
      const branchLabels = branches.map((b) => b.label);
      for (const reqLabel of scenario.requiredLabels) {
        checkInvariant(
          part,
          branchLabels.includes(reqLabel),
          `${scenario.name} (${stanceId}): missing reactive branch "${reqLabel}", got ${JSON.stringify(branchLabels)}`
        );
      }

      for (const branch of branches) {
        // Test BOTH high-authority success AND low-authority backfire so every Stage 3 climax line is audited!
        for (const [authPow, npcLev] of [
          [92, 35],
          [20, 95],
        ]) {
          const climax = resolveStage3ReactiveClimax(
            st,
            scenario.target,
            scenario.profile.topicId,
            scenario.profile.name,
            branch,
            authPow,
            npcLev
          );
          checkedClimaxPaths += 1;
          const fullStage3Text = `${branch.label} ${branch.ownerFollowUpQuote} ${climax.title} ${climax.npcClimaxLine} ${climax.summaryTerms} ${climax.effectTag}`;
          checkInvariant(
            part,
            !/lowball|escrow|annual pay raise|staff hiring budget|authority bluff/i.test(fullStage3Text),
            `${scenario.name}/${stanceId}/${branch.id}: contract/slider string leaked into non-financial Stage 2/3: "${fullStage3Text}"`
          );
        }
      }
    }
  }

  console.log(
    `✓ Part 32 PASS (v7.7.5 Two-Track RPG Stage 2 & 3 Branching): Non-Financial (post_loss_coach, medical_clearance) -> REACTIVE_DIALOGUE (0 sliders/bluff) · Financial (contract_extension, CEO budget) -> FINANCIAL_SLIDERS · ${checkedClimaxPaths}/${checkedClimaxPaths} Stage 2->3 climax paths verified with 0 "lowball"/"Escrow" leaks`
  );
}

// ============================================================================
// PART 33 (v7.7.6): BYE WEEK LOCK, FOCUS DECISIONS & POST-BYE STATE OF THE TEAM EMAIL
// ============================================================================
function runPart33V776ByeWeekFocusAndReadinessEmailAudit(): void {
  const part = 'V776_BYE_WEEK_EXPERIENCE';
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const byeWeek = getUserScheduledByeWeek(base);

  checkInvariant(
    part,
    byeWeek >= 4 && byeWeek <= 15,
    `Expected user scheduled bye week in [4..15], got ${byeWeek}`
  );
  checkInvariant(
    part,
    !isUserTeamOnByeWeek({ ...base, week: 1, phase: 'Regular Season' }) &&
      isUserTeamOnByeWeek({ ...base, week: byeWeek, phase: 'Regular Season' }) &&
      !isUserTeamOnByeWeek({ ...base, week: byeWeek, phase: 'Offseason' }),
    `isUserTeamOnByeWeek must return true strictly on Regular Season Bye Week (wk ${byeWeek})`
  );

  // Seed injured & fatigued roster for realistic Bye Week testing
  const injuredRoster = base.roster.map((p, idx) =>
    idx === 0
      ? { ...p, injuryWeeks: 2, injuryType: 'Hamstring Strain', fatigue: 52 }
      : idx === 1
      ? { ...p, injuryWeeks: 3, injuryType: 'High Ankle Sprain', fatigue: 46 }
      : { ...p, fatigue: 44 }
  );
  const byeBaseState: LeagueState = {
    ...base,
    phase: 'Regular Season',
    week: byeWeek,
    roster: injuredRoster,
    lockerRoomChemistry: 72,
    fanMorale: 70,
  };
  const nextWeekNum = byeWeek + 1;

  // 1. EXTRA_RECOVERY: drops fatigue, accelerates injury recovery, generates Readiness Email
  const extraRecoveryState: LeagueState = {
    ...byeBaseState,
    byeWeekState: { selectedFocus: 'EXTRA_RECOVERY' },
  };
  const extraRes = applyByeWeekFocusOnAdvance({
    state: extraRecoveryState,
    rosterAfterStandardTick: injuredRoster,
    staff: extraRecoveryState.staff,
    ownersAfterTick: extraRecoveryState.owners,
    schedule: extraRecoveryState.schedule,
    nextWeekNum,
    baseChem: 72,
    baseFanMorale: 70,
    standardRecoveredNames: [],
  });
  const avgFatigueBefore =
    injuredRoster.reduce((sum, p) => sum + p.fatigue, 0) / injuredRoster.length;
  const avgFatigueAfter =
    extraRes.nextRoster.reduce((sum, p) => sum + p.fatigue, 0) / extraRes.nextRoster.length;
  checkInvariant(
    part,
    avgFatigueAfter <= avgFatigueBefore - 18 &&
      extraRes.acceleratedHealedNames.length >= 1 &&
      extraRes.nextRoster[0].injuryWeeks < injuredRoster[0].injuryWeeks,
    `EXTRA_RECOVERY must cut fatigue (${avgFatigueBefore.toFixed(1)}->${avgFatigueAfter.toFixed(1)}) and shave injury weeks (${extraRes.acceleratedHealedNames.join(', ')})`
  );
  checkInvariant(
    part,
    Boolean(extraRes.postByeEmail) &&
      extraRes.postByeEmail!.subject === `Post-Bye State of the Team — Week ${nextWeekNum} Readiness Report` &&
      extraRes.postByeEmail!.read === false &&
      extraRes.postByeEmail!.resolved === false &&
      extraRes.postByeEmail!.body.includes('EXTRA RECOVERY') &&
      extraRes.postByeEmail!.body.includes(extraRes.acceleratedHealedNames[0]) &&
      extraRes.postByeEmail!.body.includes('HEALTH & INJURY REPORT') &&
      extraRes.postByeEmail!.body.includes('LOCKER ROOM & PLAYOFF OUTLOOK'),
    `EXTRA_RECOVERY Post-Bye email failed subject/body checks: ${extraRes.postByeEmail?.subject}`
  );

  // Verify once-per-season no-duplicate guard
  const dupRes = applyByeWeekFocusOnAdvance({
    state: { ...extraRecoveryState, byeWeekState: extraRes.nextByeWeekState },
    rosterAfterStandardTick: extraRes.nextRoster,
    staff: extraRes.nextStaff,
    ownersAfterTick: extraRecoveryState.owners,
    schedule: extraRecoveryState.schedule,
    nextWeekNum,
    baseChem: extraRes.nextChem,
    baseFanMorale: extraRes.nextFanMorale,
    standardRecoveredNames: [],
  });
  checkInvariant(
    part,
    dupRes.postByeEmail === null,
    `Post-Bye State of the Team email must fire strictly once per season (duplicate guard failed)`
  );

  // 2. SELF_SCOUT_PREP: grants 1-game +3.5% tactical edge in evaluateCoachReport, boosts HC/OC/DC alignment & schemeFit
  const selfScoutState: LeagueState = {
    ...byeBaseState,
    byeWeekState: { selectedFocus: 'SELF_SCOUT_PREP' },
  };
  const scoutRes = applyByeWeekFocusOnAdvance({
    state: selfScoutState,
    rosterAfterStandardTick: injuredRoster,
    staff: selfScoutState.staff,
    ownersAfterTick: selfScoutState.owners,
    schedule: selfScoutState.schedule,
    nextWeekNum,
    baseChem: 72,
    baseFanMorale: 70,
    standardRecoveredNames: [],
  });
  const hcBefore = selfScoutState.staff.find((s) => s.id === 'hc')!.ownerRelationship ?? 0;
  const hcAfter = scoutRes.nextStaff.find((s) => s.id === 'hc')!.ownerRelationship ?? 0;
  const nextWeekGame = (selfScoutState.schedule[nextWeekNum - 1] || []).find(
    (g) => g.homeId === selfScoutState.userTeamId || g.awayId === selfScoutState.userTeamId
  );
  const nextOpp = nextWeekGame
    ? selfScoutState.owners.find(
        (o) => o.id === (nextWeekGame.homeId === selfScoutState.userTeamId ? nextWeekGame.awayId : nextWeekGame.homeId)
      ) || null
    : null;
  const postByeStateWithoutBoost: LeagueState = {
    ...selfScoutState,
    week: nextWeekNum,
    staff: scoutRes.nextStaff,
    roster: scoutRes.nextRoster,
    byeWeekState: { ...scoutRes.nextByeWeekState, postByeTacticalBoostWeek: null, postByeTacticalBoostPct: 0 },
  };
  const postByeStateWithBoost: LeagueState = {
    ...postByeStateWithoutBoost,
    byeWeekState: scoutRes.nextByeWeekState,
  };
  const reportBase = evaluateCoachReport(postByeStateWithoutBoost, nextOpp);
  const reportBoosted = evaluateCoachReport(postByeStateWithBoost, nextOpp);
  const edgeDelta = round2(reportBoosted.simAdvantagePct - reportBase.simAdvantagePct);
  checkInvariant(
    part,
    scoutRes.nextByeWeekState.postByeTacticalBoostWeek === nextWeekNum &&
      scoutRes.nextByeWeekState.postByeTacticalBoostPct === 3.5 &&
      edgeDelta >= 3.4 &&
      hcAfter > hcBefore &&
      Boolean(scoutRes.postByeEmail?.body.includes('+3.5%')),
    `SELF_SCOUT_PREP must grant +3.5% one-game tactical edge (delta=${edgeDelta}), boost HC alignment (${hcBefore}->${hcAfter}), and report it in email`
  );

  // 3. LOCKER_ROOM_RESET: boosts Chemistry (+7), Fan Pulse (+6), and player morale
  const resetState: LeagueState = {
    ...byeBaseState,
    byeWeekState: { selectedFocus: 'LOCKER_ROOM_RESET' },
  };
  const resetRes = applyByeWeekFocusOnAdvance({
    state: resetState,
    rosterAfterStandardTick: injuredRoster,
    staff: resetState.staff,
    ownersAfterTick: resetState.owners,
    schedule: resetState.schedule,
    nextWeekNum,
    baseChem: 72,
    baseFanMorale: 70,
    standardRecoveredNames: [],
  });
  const avgMoraleBefore =
    injuredRoster.reduce((sum, p) => sum + p.morale, 0) / injuredRoster.length;
  const avgMoraleAfter =
    resetRes.nextRoster.reduce((sum, p) => sum + p.morale, 0) / resetRes.nextRoster.length;
  checkInvariant(
    part,
    resetRes.nextChem === 79 &&
      resetRes.nextFanMorale === 76 &&
      avgMoraleAfter > avgMoraleBefore &&
      Boolean(resetRes.postByeEmail?.body.includes('LOCKER ROOM RESET')),
    `LOCKER_ROOM_RESET must boost Chemistry (72->${resetRes.nextChem}), Fan Pulse (70->${resetRes.nextFanMorale}), and morale (${avgMoraleBefore.toFixed(1)}->${avgMoraleAfter.toFixed(1)})`
  );

  // 4. Verify Inbox notification badge increments for unread Post-Bye email and clears when read
  const notifBefore = getTabNotifications(byeBaseState).inbox.reduce((s, n) => s + n.count, 0);
  const stateWithUnreadEmail: LeagueState = {
    ...byeBaseState,
    week: nextWeekNum,
    inbox: [extraRes.postByeEmail!, ...byeBaseState.inbox],
  };
  const notifUnread = getTabNotifications(stateWithUnreadEmail).inbox.reduce((s, n) => s + n.count, 0);
  const stateWithReadEmail: LeagueState = {
    ...stateWithUnreadEmail,
    inbox: stateWithUnreadEmail.inbox.map((m) =>
      m.id === extraRes.postByeEmail!.id ? { ...m, read: true } : m
    ),
  };
  const notifRead = getTabNotifications(stateWithReadEmail).inbox.reduce((s, n) => s + n.count, 0);
  checkInvariant(
    part,
    notifUnread === notifBefore + 1 && notifRead === notifBefore,
    `Inbox notification badge must increment on unread Post-Bye email (${notifBefore}->${notifUnread}) and clear when read (->${notifRead})`
  );

  // Sanity check all 3 focus metadata entries exist
  checkInvariant(
    part,
    Object.keys(BYE_WEEK_FOCUS_META).length === 3,
    `Expected 3 BYE_WEEK_FOCUS_META entries`
  );

  console.log(
    `✓ Part 33 PASS (v7.7.6 Bye Week Experience): Bye detection wk ${byeWeek} · EXTRA_RECOVERY (-fatigue, -1w rehab) · SELF_SCOUT_PREP (+${edgeDelta}% next-game edge) · LOCKER_ROOM_RESET (+7% chem, +6% pulse) · Post-Bye Readiness Email once-per-season + Inbox badge (+1 unread -> 0 read)`
  );
}

// ============================================================================
// PART 34 (v7.7.6): NEW-FRANCHISE MAYOR'S WELCOME LETTER & DAY-1 INBOX ARCHIVE
// ============================================================================
function runPart34V776MayorsWelcomeAndDeedPersistenceAudit(): void {
  const part = 'V776_MAYOR_WELCOME_DEED';
  const freshBase = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
  const unsignedFranchise: LeagueState = {
    ...freshBase,
    hasSignedFranchiseDeed: false,
  };
  const preSignInboxCount = unsignedFranchise.inbox.length;
  const preSignIds = unsignedFranchise.inbox.map((m) => m.id);

  // 1. Build welcome letter and verify dynamic team, owner, stadium, mayor, and 4-item CoS briefing
  const letter = buildMayorsWelcomeLetterInboxMessage(unsignedFranchise);
  const userTeam = unsignedFranchise.owners.find((o) => o.id === unsignedFranchise.userTeamId)!;
  checkInvariant(
    part,
    letter.subject.includes(userTeam.city) &&
      letter.body.includes(unsignedFranchise.stadium.name) &&
      letter.body.includes('CHIEF OF STAFF — DAY 1 BRIEFING') &&
      letter.body.includes('Roster & Salary Cap') &&
      letter.body.includes('Owner Mandates') &&
      letter.body.includes('Staff & Game Plan') &&
      letter.body.includes('Inbox & League Wire'),
    `Mayor's Welcome Letter missing required city/stadium/4-item briefing copy: ${letter.subject}`
  );

  // 2. Sign Franchise Deed: flips hasSignedFranchiseDeed -> true, appends Mayor letter WITHOUT overwriting existing Day-1 emails
  const signedState = signFranchiseDeedAndArchiveMayorWelcome(unsignedFranchise);
  const allPreSignPreserved = preSignIds.every((id) => signedState.inbox.some((m) => m.id === id));
  const archivedLetter = signedState.inbox.find((m) => m.id === letter.id);
  checkInvariant(
    part,
    signedState.hasSignedFranchiseDeed === true &&
      allPreSignPreserved &&
      signedState.inbox.length === preSignInboxCount + 1 &&
      Boolean(archivedLetter),
    `Signing deed must preserve all ${preSignInboxCount} Day-1 emails and archive 1 Mayor letter (got ${signedState.inbox.length}, preserved=${allPreSignPreserved})`
  );

  // 3. Re-signing / idempotency guard: never duplicates the Mayor's Welcome Letter
  const signedAgain = signFranchiseDeedAndArchiveMayorWelcome(signedState);
  checkInvariant(
    part,
    signedAgain.inbox.length === signedState.inbox.length,
    `Re-calling signFranchiseDeedAndArchiveMayorWelcome must not duplicate the archived letter`
  );

  // 4. Legacy/existing save migration defaults hasSignedFranchiseDeed -> true so loaded saves NEVER re-open modal
  const legacyRaw = { ...(serializeDynastyState(freshBase) as unknown as Record<string, unknown>) };
  delete legacyRaw.hasSignedFranchiseDeed;
  const migrated = migrateSaveState(legacyRaw, '7.1.0', { skipBackup: true });
  checkInvariant(
    part,
    migrated.migratedSave.hasSignedFranchiseDeed === true,
    `migrateSaveState must default hasSignedFranchiseDeed=true on loaded/legacy saves`
  );

  console.log(
    `✓ Part 34 PASS (v7.7.6 Mayor's Welcome Deed & Inbox Archive): Dynamic ${userTeam.city} / ${unsignedFranchise.stadium.name} letter + 4-item CoS briefing · Preserved ${preSignInboxCount}/${preSignInboxCount} Day-1 emails (+1 archived, 0 dupes) · Legacy save migration defaults hasSignedFranchiseDeed=true`
  );
}

// ============================================================================
// PART 35 (v7.7.7): RPG STRICT FINANCIAL ALLOWLIST, COMMISSIONER WELCOME TRACK,
//                   COMMISSIONER PAYROLL BADGE FIX & METRO CITY MAPPING
// ============================================================================
async function runPart35V777RpgFallbackLockdownCommissionerAndMetroAudit(): Promise<void> {
  const part = 'V777_RPG_ALLOWLIST_COMMISSIONER_METRO';
  const {
    buildPersonCareerDossierBundle,
    buildStage2ReactiveDialogueBranches,
    buildTopicLockedDialogueBundle,
    resolveRpgNegotiationTrack,
    resolveStage3ReactiveClimax,
  } = await import('../src/narrative42Engine');

  const minState = reconcileMasterFranchiseLedger(createNewLeagueState('MIN'));
  const carState = reconcileMasterFranchiseLedger(createNewLeagueState('CAR'));

  // 1. Official Welcome: Franchise Transfer Approved with Commissioner Arthur Vance
  const commishWelcomeMail =
    minState.inbox.find((m) => /Official Welcome: Franchise Transfer Approved/i.test(m.subject)) || {
      id: 'mail_welcome_commish_min',
      subject: 'Official Welcome: Franchise Transfer Approved for Minnesota Norse',
      body: 'Welcome to the NFU.',
    };
  const commishTarget: RpgNpcTarget = {
    entityType: 'COMMISSIONER',
    entityId: 'commissioner',
    forcedTopicId: 'COMMISSIONER_LEAGUE_AGENDA',
    contextPayload: { mailSubject: commishWelcomeMail.subject },
    meetingContext: {
      sourceKind: 'INBOX',
      sourceInboxId: commishWelcomeMail.id,
      headline: commishWelcomeMail.subject,
      summary: commishWelcomeMail.body,
    },
  };

  const commishTrack = resolveRpgNegotiationTrack(
    minState,
    commishTarget,
    'COMMISSIONER_LEAGUE_AGENDA'
  );
  checkInvariant(
    part,
    commishTrack.track === 'REACTIVE_DIALOGUE' && commishTrack.category === 'commissioner_welcome',
    `Commissioner Welcome must route to REACTIVE_DIALOGUE / commissioner_welcome, got ${JSON.stringify(commishTrack)}`
  );

  const commishBundle = buildTopicLockedDialogueBundle(
    minState,
    commishTarget,
    'COMMISSIONER_LEAGUE_AGENDA',
    'Commissioner Arthur Vance'
  );
  const stage1Dump = `${commishBundle.topicBadgeLabel} ${commishBundle.modalTitle} ${commishBundle.openingDialogue} ${commishBundle.choices.map((c) => `${c.tagLabel} ${c.statementText}`).join(' ')}`;
  checkInvariant(
    part,
    !/CAPITAL BRIEFING|Project Budget|ROI Proof|\$0\.25M/i.test(stage1Dump) &&
      commishBundle.choices.length === 4 &&
      commishBundle.choices.every((c) => (c.cashCostM || 0) === 0) &&
      commishBundle.choices.some((c) => /Commit to League Leadership/i.test(c.tagLabel)),
    `Commissioner Welcome Stage 1 leaked CAPITAL BRIEFING/budget copy or missed executive stances: ${stage1Dump.slice(0, 220)}`
  );

  // Verify all 4 stances × 3 branches × 2 leverage extremes produce 0 "lowball"/"escrow" strings
  const stances = ['EMPOWER', 'ACCOUNTABILITY', 'MAKE_DEAL', 'THREATEN'] as const;
  let commishPathsChecked = 0;
  for (const stanceId of stances) {
    const branches = buildStage2ReactiveDialogueBranches(
      minState,
      commishTarget,
      'COMMISSIONER_LEAGUE_AGENDA',
      'Commissioner Arthur Vance',
      stanceId
    );
    checkInvariant(
      part,
      branches.length === 3 && branches.every((b) => b.cashCostM === 0),
      `Commissioner Welcome Stage 2 (${stanceId}) must have 3 zero-cash reactive branches`
    );
    for (const branch of branches) {
      for (const [authPow, npcLev] of [
        [92, 35],
        [20, 95],
      ]) {
        const climax = resolveStage3ReactiveClimax(
          minState,
          commishTarget,
          'COMMISSIONER_LEAGUE_AGENDA',
          'Commissioner Arthur Vance',
          branch,
          authPow,
          npcLev
        );
        commishPathsChecked += 1;
        const climaxText = `${branch.label} ${branch.ownerFollowUpQuote} ${climax.title} ${climax.npcClimaxLine} ${climax.summaryTerms} ${climax.effectTag}`;
        checkInvariant(
          part,
          climax.cashCostM === 0 && !/lowball|escrow|annual pay raise|project budget/i.test(climaxText),
          `Commissioner Stage 2/3 leaked lowball/escrow/cash copy: ${climaxText}`
        );
      }
    }
  }

  // 2. Commissioner & Mayor payroll badge fix (NEVER "ACTIVE [TEAM] STAFF ($3.50M/yr)")
  const commishDossier = buildPersonCareerDossierBundle(minState, commishTarget);
  const commishBadge = commishDossier.employmentStatusPill.badgeLabel;
  checkInvariant(
    part,
    /NFU LEAGUE OFFICE/i.test(commishBadge) &&
      /COMMISSIONER/i.test(commishBadge) &&
      !/ACTIVE\s+\w+\s+STAFF|\$3\.50M/i.test(commishBadge),
    `Commissioner badge must show NFU LEAGUE OFFICE · COMMISSIONER (never team payroll): got "${commishBadge}"`
  );
  const mayorDossier = buildPersonCareerDossierBundle(minState, {
    entityType: 'COUNCIL_MAYOR',
    entityId: 'MAYOR',
  });
  checkInvariant(
    part,
    /OFFICE OF THE MAYOR/i.test(mayorDossier.employmentStatusPill.badgeLabel) &&
      !/ACTIVE\s+\w+\s+STAFF/i.test(mayorDossier.employmentStatusPill.badgeLabel),
    `Mayor badge must show OFFICE OF THE MAYOR · CIVIC (never team payroll): got "${mayorDossier.employmentStatusPill.badgeLabel}"`
  );

  // 3. Safe Default Fallback for unrecognized/informational Inbox topics
  const unknownTarget: RpgNpcTarget = {
    entityType: 'SPONSOR_CEO',
    entityId: 'charity_partner_intro',
    meetingContext: {
      sourceKind: 'INBOX',
      sourceInboxId: 'mail_unrecognized_intro_note',
      headline: 'Seasonal Community Reception Note',
      summary: 'Looking forward to seeing your club represent the city this fall.',
    },
  };
  const unknownTrack = resolveRpgNegotiationTrack(
    minState,
    unknownTarget,
    'RIVAL_OWNER_DIPLOMACY_VENDETTA'
  );
  const unknownBundle = buildTopicLockedDialogueBundle(
    minState,
    unknownTarget,
    'RIVAL_OWNER_DIPLOMACY_VENDETTA',
    'Community Partner'
  );
  checkInvariant(
    part,
    unknownTrack.track === 'REACTIVE_DIALOGUE' &&
      unknownTrack.category === 'general_briefing' &&
      !/CAPITAL BRIEFING|Project Budget|ROI Proof/i.test(
        `${unknownBundle.topicBadgeLabel} ${unknownBundle.choices.map((c) => c.tagLabel).join(' ')}`
      ),
    `Unrecognized/informational Inbox topic must safely default to REACTIVE_DIALOGUE / general_briefing, got ${JSON.stringify(unknownTrack)}`
  );

  // 4. Metro City Mapping for state-named franchises in Mayor's Welcome Letter
  const expectedMetroPairs: Array<[string, string]> = [
    ['Minnesota', 'Minneapolis'],
    ['Carolina', 'Charlotte'],
    ['Arizona', 'Phoenix'],
    ['Tennessee', 'Nashville'],
    ['New England', 'Boston'],
    ['Colorado', 'Denver'],
    ['Indiana', 'Indianapolis'],
    ['Miami', 'Miami'],
  ];
  for (const [rawCity, expectedMetro] of expectedMetroPairs) {
    const resolved = resolveMetroCityName(rawCity);
    checkInvariant(
      part,
      resolved === expectedMetro,
      `resolveMetroCityName("${rawCity}") expected "${expectedMetro}", got "${resolved}"`
    );
  }
  const minMayorLetter = buildMayorsWelcomeLetterInboxMessage(minState);
  const carMayorLetter = buildMayorsWelcomeLetterInboxMessage(carState);
  checkInvariant(
    part,
    minMayorLetter.body.includes('City of Minneapolis') &&
      minMayorLetter.role.includes('City of Minneapolis') &&
      !minMayorLetter.body.includes('City of Minnesota') &&
      carMayorLetter.body.includes('City of Charlotte') &&
      !carMayorLetter.body.includes('City of Carolina'),
    `State-named Mayor Welcome Letter failed metro mapping: MIN="${minMayorLetter.role}", CAR="${carMayorLetter.role}"`
  );

  console.log(
    `✓ Part 35 PASS (v7.7.7 RPG Allowlist, Commissioner Welcome & Metro Cities): Commish Welcome -> REACTIVE_DIALOGUE (${commishPathsChecked}/24 paths, 0 lowball/escrow/CAPITAL BRIEFING) · Badge="${commishBadge}" · Unrecognized -> general_briefing · MIN->Minneapolis & CAR->Charlotte verified`
  );
}

// ============================================================================
// PART 36 (v7.7.8): ROLE-FIRST RPG ROUTER (RIVAL/ALLY OWNERS HARD-LOCKED OUT OF
//                   MEDIA/TEAM SCRIPTS + OWNER-TO-OWNER BADGES & TRACKS)
// ============================================================================
async function runPart36V778RoleFirstRivalAndAllyOwnerRpgAudit(): Promise<void> {
  const part = 'V778_ROLE_FIRST_OWNER_RPG';
  const {
    buildPersonCareerDossierBundle,
    buildStage2ReactiveDialogueBranches,
    buildTopicLockedDialogueBundle,
    resolveRpgNegotiationTrack,
    resolveStage3ReactiveClimax,
  } = await import('../src/narrative42Engine');

  const bufState = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
  const miaOwner = bufState.owners.find((o) => o.id === 'MIA')!;
  const rivalMail =
    bufState.inbox.find((m) => m.id === 'mail_welcome_arch_rival_2026') || {
      id: 'mail_welcome_arch_rival_2026',
      senderOwnerId: 'MIA',
      subject: 'Welcome to the AGC East — From Miami Sharks Ownership',
      body: 'Enjoy the introductory press conference—we already have both BUF vs. MIA matchups circled in red ink.',
    };

  // Explicitly ensure "press conference" keyword is in the Rival Owner email body!
  const rivalBodyWithPressConference = rivalMail.body.includes('press conference')
    ? rivalMail.body
    : `${rivalMail.body} Enjoy the introductory press conference.`;

  const rivalTarget: RpgNpcTarget = {
    entityType: 'RIVAL_OWNER',
    entityId: 'MIA',
    forcedTopicId: 'RIVAL_OWNER_BOARDROOM_VOTE',
    contextPayload: { mailSubject: rivalMail.subject, mailBody: rivalBodyWithPressConference },
    meetingContext: {
      sourceKind: 'INBOX',
      sourceInboxId: rivalMail.id,
      headline: rivalMail.subject,
      summary: rivalBodyWithPressConference,
    },
  };

  // 1. Role-first routing: Rival Owner email containing "press conference" MUST route to rival_owner_trash_talk (NEVER media_crisis!)
  const rivalTrack = resolveRpgNegotiationTrack(bufState, rivalTarget, 'RIVAL_OWNER_BOARDROOM_VOTE');
  checkInvariant(
    part,
    rivalTrack.track === 'REACTIVE_DIALOGUE' && rivalTrack.category === 'rival_owner_trash_talk',
    `Rival Owner email with "press conference" must route to REACTIVE_DIALOGUE / rival_owner_trash_talk (never media_crisis): got ${JSON.stringify(rivalTrack)}`
  );

  const rivalBundle = buildTopicLockedDialogueBundle(
    bufState,
    rivalTarget,
    'RIVAL_OWNER_BOARDROOM_VOTE',
    miaOwner.ownerName
  );
  const rivalStage1Dump = `${rivalBundle.topicBadgeLabel} ${rivalBundle.modalTitle} ${rivalBundle.openingDialogue} ${rivalBundle.choices.map((c) => `${c.tagLabel} ${c.statementText}`).join(' ')}`;
  checkInvariant(
    part,
    !/MEDIA & PR BRIEFING|CAPITAL BRIEFING|Project Budget|Control the Message Publicly/i.test(
      rivalStage1Dump
    ) &&
      rivalBundle.choices.length === 4 &&
      rivalBundle.choices.every((c) => (c.cashCostM || 0) === 0) &&
      rivalBundle.choices.some((c) => /Fire Back Publicly/i.test(c.tagLabel)) &&
      rivalBundle.choices.some((c) => /Keep It Cold & Calculated/i.test(c.tagLabel)) &&
      rivalBundle.choices.some((c) => /Propose a Friendly Sideline Wager/i.test(c.tagLabel)) &&
      rivalBundle.choices.some((c) => /Dismiss Him & Walk Out/i.test(c.tagLabel)),
    `Rival Owner Stage 1 leaked Media/Capital script or missed 4 Owner-to-Owner stances: ${rivalStage1Dump.slice(0, 220)}`
  );

  // Verify Rival Owner Stage 2 & 3 across all 4 stances × 3 branches
  const stances = ['EMPOWER', 'ACCOUNTABILITY', 'MAKE_DEAL', 'THREATEN'] as const;
  let ownerPathsChecked = 0;
  for (const stanceId of stances) {
    const branches = buildStage2ReactiveDialogueBranches(
      bufState,
      rivalTarget,
      'RIVAL_OWNER_BOARDROOM_VOTE',
      miaOwner.ownerName,
      stanceId
    );
    checkInvariant(
      part,
      branches.length === 3 && branches.every((b) => b.cashCostM === 0),
      `Rival Owner Stage 2 (${stanceId}) must have 3 zero-cash reactive branches`
    );
    for (const branch of branches) {
      const climax = resolveStage3ReactiveClimax(
        bufState,
        rivalTarget,
        'RIVAL_OWNER_BOARDROOM_VOTE',
        miaOwner.ownerName,
        branch,
        85,
        65
      );
      ownerPathsChecked += 1;
      const fullTxt = `${branch.label} ${climax.title} ${climax.npcClimaxLine} ${climax.summaryTerms}`;
      checkInvariant(
        part,
        climax.cashCostM === 0 && !/lowball|escrow|MEDIA & PR/i.test(fullTxt),
        `Rival Owner Stage 2/3 leaked financial/media copy: ${fullTxt}`
      );
    }
  }

  // Verify Rival Owner dossier badge shows MIA (NEVER ACTIVE BUF STAFF)
  const rivalDossier = buildPersonCareerDossierBundle(bufState, rivalTarget);
  const rivalBadge = rivalDossier.employmentStatusPill.badgeLabel;
  checkInvariant(
    part,
    /RIVAL FRANCHISE OWNER/i.test(rivalBadge) &&
      /\(MIA\)/i.test(rivalBadge) &&
      !/ACTIVE\s+BUF\s+STAFF|\$3\.50M/i.test(rivalBadge),
    `Rival Owner badge must display RIVAL FRANCHISE OWNER · MIAMI SHARKS (MIA) (never ACTIVE BUF STAFF): got "${rivalBadge}"`
  );

  // 2. Allied Owner Voting Alliance Pact Invitation -> ally_owner_alliance
  const allyMail = bufState.inbox.find((m) => m.id === 'mail_welcome_boardroom_ally_2026');
  const allyOwner =
    (allyMail?.senderOwnerId
      ? bufState.owners.find((o) => o.id === allyMail.senderOwnerId)
      : null) || bufState.owners.find((o) => o.conf !== 'AGC')!;
  const allyTarget: RpgNpcTarget = {
    entityType: 'RIVAL_OWNER',
    entityId: allyOwner.id,
    forcedTopicId: 'RIVAL_OWNER_BOARDROOM_VOTE',
    contextPayload: { mailSubject: allyMail?.subject || 'Palm Beach Owners Summit: Voting Alliance Pact Invitation' },
    meetingContext: {
      sourceKind: 'INBOX',
      sourceInboxId: allyMail?.id || 'mail_welcome_boardroom_ally_2026',
      headline: allyMail?.subject || 'Palm Beach Owners Summit: Voting Alliance Pact Invitation',
      summary: allyMail?.body || 'Form a Voting Alliance Pact before the Palm Beach Owners Summit.',
    },
  };
  const allyTrack = resolveRpgNegotiationTrack(bufState, allyTarget, 'RIVAL_OWNER_BOARDROOM_VOTE');
  const allyBundle = buildTopicLockedDialogueBundle(
    bufState,
    allyTarget,
    'RIVAL_OWNER_BOARDROOM_VOTE',
    allyOwner.ownerName
  );
  const allyDossier = buildPersonCareerDossierBundle(bufState, allyTarget);
  checkInvariant(
    part,
    allyTrack.track === 'REACTIVE_DIALOGUE' &&
      allyTrack.category === 'ally_owner_alliance' &&
      allyBundle.choices.some((c) => /Seal the Voting Alliance/i.test(c.tagLabel)) &&
      /ALLIED FRANCHISE OWNER/i.test(allyDossier.employmentStatusPill.badgeLabel) &&
      !/ACTIVE\s+BUF\s+STAFF/i.test(allyDossier.employmentStatusPill.badgeLabel),
    `Ally Owner invitation failed alliance routing or badge check: track=${JSON.stringify(allyTrack)}, badge="${allyDossier.employmentStatusPill.badgeLabel}"`
  );

  console.log(
    `✓ Part 36 PASS (v7.7.8 Role-First Owner RPG): Rival email w/ "press conference" -> rival_owner_trash_talk (${ownerPathsChecked}/12 paths, 0 MEDIA & PR/CAPITAL/lowball) · Rival Badge="${rivalBadge}" · Ally Pact -> ally_owner_alliance ("${allyDossier.employmentStatusPill.badgeLabel}")`
  );
}

// ============================================================================
// PART 37 (v7.7.9): DERIVED ADVANCED ANALYTICS (EPA, DVOA, GVA GRADES) &
//                   ANALYTICS-DRIVEN GM/COACH RPG BRIEFINGS (NON-FINANCIAL TRACK)
// ============================================================================
async function runPart37V779AdvancedAnalyticsAndRpgBriefingsAudit(): Promise<void> {
  const part = 'V779_ADVANCED_ANALYTICS_AND_RPG';
  const {
    buildLeagueAdvancedAnalytics,
    findAnalyticsMoveOnCandidate,
    findAnalyticsUpgradeTarget,
  } = await import('../src/advancedAnalyticsEngine');
  const {
    buildStage2ReactiveDialogueBranches,
    buildTopicLockedDialogueBundle,
    resolveRpgNegotiationTrack,
    resolveStage3ReactiveClimax,
    stripPositionPrefix,
  } = await import('../src/narrative42Engine');
  const { LIVING_WORLD_RPG_SCENARIO_REGISTRY } = await import('../src/livingWorldRpgDeck');

  // (a1) Week 1 (0-0) Clean Zero/Baseline Fallbacks — ZERO NaN / Infinity
  const wk1State = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
  const wk1Report = buildLeagueAdvancedAnalytics(wk1State);

  checkInvariant(
    part,
    wk1Report.isPreKickoffZeroGames &&
      wk1Report.teams.length === 32 &&
      wk1Report.players.length > 500,
    `Week 1 analytics report malformed (teams=${wk1Report.teams.length}, players=${wk1Report.players.length})`
  );

  for (const t of wk1Report.teams) {
    const finiteOk =
      Number.isFinite(t.epaPerPlay) &&
      Number.isFinite(t.passEpaPerPlay) &&
      Number.isFinite(t.rushEpaPerPlay) &&
      Number.isFinite(t.offDvoaPct) &&
      Number.isFinite(t.defDvoaPct) &&
      Number.isFinite(t.totalDvoaPct);
    checkInvariant(
      part,
      finiteOk &&
        t.epaPerPlay === 0 &&
        t.passEpaPerPlay === 0 &&
        t.rushEpaPerPlay === 0 &&
        t.offDvoaPct === 0 &&
        t.defDvoaPct === 0 &&
        t.totalDvoaPct === 0 &&
        t.totalDvoaRank >= 1 &&
        t.totalDvoaRank <= 32,
      `Week 1 team ${t.team.abbr} failed 0.00 / 0.0% fallback: ${JSON.stringify({
        epa: t.epaPerPlay,
        off: t.offDvoaPct,
        def: t.defDvoaPct,
        tot: t.totalDvoaPct,
      })}`
    );
  }

  for (const pl of wk1Report.players) {
    checkInvariant(
      part,
      Number.isFinite(pl.gvaGrade) && pl.gvaGrade === 65.0 && pl.tier.label === 'Average',
      `Week 1 player ${pl.player.name} failed 65.0 baseline fallback (got ${pl.gvaGrade})`
    );
  }

  // Week 1 (0-0) must NOT trigger midseason analytics RPG scenarios
  checkInvariant(
    part,
    findAnalyticsMoveOnCandidate(wk1State, wk1Report) === null &&
      findAnalyticsUpgradeTarget(wk1State, wk1Report) === null,
    `Week 1 (0-0) should not trigger regular-season analytics RPG scenarios`
  );

  // (a2) Simulate 5 full weeks -> Week 6 live EPA/DVOA & GVA Grades — ZERO NaN / Infinity
  let wk6State = wk1State;
  for (let w = 0; w < 5; w++) {
    const teamMap = new Map(wk6State.owners.map((o) => [o.id, { ...o }]));
    const updatedWeek = wk6State.schedule[w].map((g) => {
      const home = teamMap.get(g.homeId)!;
      const away = teamMap.get(g.awayId)!;
      const box = simulateGameMatchup(home, away, wk6State.userTeamId, wk6State.roster);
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
      return { ...g, played: true, homeScore: box.homeScore, awayScore: box.awayScore, boxScore: box };
    });
    const nextSchedule = wk6State.schedule.map((wk, idx) => (idx === w ? updatedWeek : wk));
    wk6State = {
      ...wk6State,
      week: w + 2,
      owners: Array.from(teamMap.values()),
      schedule: nextSchedule,
    };
  }
  wk6State = reconcileMasterFranchiseLedger(wk6State);
  const wk6Report = buildLeagueAdvancedAnalytics(wk6State);

  const uniqueTotalDvoaRanks = new Set<number>();
  const uniqueEpaRanks = new Set<number>();
  let nonZeroEpaCount = 0;
  for (const t of wk6Report.teams) {
    const finiteOk =
      Number.isFinite(t.epaPerPlay) &&
      Number.isFinite(t.passEpaPerPlay) &&
      Number.isFinite(t.rushEpaPerPlay) &&
      Number.isFinite(t.offDvoaPct) &&
      Number.isFinite(t.defDvoaPct) &&
      Number.isFinite(t.totalDvoaPct);
    checkInvariant(
      part,
      finiteOk &&
        t.epaRank >= 1 &&
        t.epaRank <= 32 &&
        t.offDvoaRank >= 1 &&
        t.offDvoaRank <= 32 &&
        t.defDvoaRank >= 1 &&
        t.defDvoaRank <= 32 &&
        t.totalDvoaRank >= 1 &&
        t.totalDvoaRank <= 32,
      `Week 6 team ${t.team.abbr} produced non-finite EPA/DVOA or invalid rank`
    );
    uniqueTotalDvoaRanks.add(t.totalDvoaRank);
    uniqueEpaRanks.add(t.epaRank);
    if (Math.abs(t.epaPerPlay) > 0.001) nonZeroEpaCount += 1;
  }
  checkInvariant(
    part,
    uniqueTotalDvoaRanks.size === 32 && uniqueEpaRanks.size === 32 && nonZeroEpaCount >= 20,
    `Week 6 ranks must span 1..32 cleanly with live EPA spread (dvoaRanks=${uniqueTotalDvoaRanks.size}, nonZeroEpa=${nonZeroEpaCount})`
  );

  let activePlayersWk6 = 0;
  let highGvaCount = 0;
  for (const pl of wk6Report.players) {
    checkInvariant(
      part,
      Number.isFinite(pl.gvaGrade) && pl.gvaGrade >= 0 && pl.gvaGrade <= 99,
      `Week 6 player ${pl.player.name} produced invalid GVA grade: ${pl.gvaGrade}`
    );
    if (pl.gp > 0) {
      activePlayersWk6 += 1;
      if (pl.gvaGrade >= 80) highGvaCount += 1;
    }
  }
  checkInvariant(
    part,
    activePlayersWk6 >= 300 && highGvaCount >= 25,
    `Week 6 GVA grades did not populate realistic active league spread (active=${activePlayersWk6}, >=80=${highGvaCount})`
  );

  // (b) Both analytics_move_on & analytics_target_upgrade trigger on real thresholds & route strictly
  //     to the Non-Financial Reactive Dialogue Track (0 sliders, 0 lowball/escrow, 0 third-person self-refs)
  const moveOnDef = LIVING_WORLD_RPG_SCENARIO_REGISTRY.find((d) => d.id === 'analytics_move_on');
  const upgradeDef = LIVING_WORLD_RPG_SCENARIO_REGISTRY.find((d) => d.id === 'analytics_target_upgrade');
  checkInvariant(
    part,
    Boolean(moveOnDef && upgradeDef),
    `Expected analytics_move_on and analytics_target_upgrade in LIVING_WORLD_RPG_SCENARIO_REGISTRY`
  );

  // Craft a Week 6 struggling-unit state to deterministically trigger BOTH threshold detectors
  const strugglingState: LeagueState = {
    ...wk6State,
    owners: wk6State.owners.map((o) =>
      o.id === wk6State.userTeamId
        ? { ...o, wins: 1, losses: 4, pf: 68, pa: 146, off: 68, def: 69 }
        : o
    ),
    roster: wk6State.roster.map((p, idx) =>
      idx === 0 ? { ...p, ovr: 62, morale: 52, schemeFit: 60 } : p
    ),
  };
  const strugglingReport = buildLeagueAdvancedAnalytics(strugglingState);
  const moveOnCand = findAnalyticsMoveOnCandidate(strugglingState, strugglingReport);
  const upgradeCand = findAnalyticsUpgradeTarget(strugglingState, strugglingReport);
  checkInvariant(
    part,
    Boolean(moveOnCand && upgradeCand),
    `Threshold detectors failed on struggling Week 6 club (moveOn=${Boolean(moveOnCand)}, upgrade=${Boolean(upgradeCand)})`
  );

  const gmStaff = strugglingState.staff.find((s) => s.id === 'gm') || strugglingState.staff[0];
  const hcStaff = strugglingState.staff.find((s) => s.id === 'hc') || strugglingState.staff[0];
  const stances = ['EMPOWER', 'ACCOUNTABILITY', 'MAKE_DEAL', 'THREATEN'] as const;
  const statCardSelfRefRe = /\((?:QB|RB|FB|WR|TE|OL|DL|LB|CB|S|K|P)\s*,\s*\d{2}\s*OVR\)/i;

  const scenariosToAudit = [
    {
      id: 'analytics_move_on' as const,
      topicId: 'ANALYTICS_MOVE_ON_BRIEFING' as const,
      speakerStaff: moveOnCand?.speakerRole === 'hc' ? hcStaff : gmStaff,
      target: {
        entityType: 'STAFF' as const,
        entityId: (moveOnCand?.speakerRole === 'hc' ? 'hc' : 'gm') as string,
        forcedTopicId: 'ANALYTICS_MOVE_ON_BRIEFING' as const,
        contextPayload: {
          analyticsScenarioId: 'analytics_move_on',
          targetPlayerId: moveOnCand!.player.id,
          targetPlayerName: moveOnCand!.player.name,
          targetPlayerPos: moveOnCand!.player.pos,
          gvaGrade: moveOnCand!.gva.gvaGrade,
          unitLabel: moveOnCand!.unitLabel,
          unitMetricSummary: moveOnCand!.unitMetricSummary,
        },
        meetingContext: {
          sourceKind: 'INBOX' as const,
          sourceInboxId: 'lw_analytics_move_on_y2026_w6',
          headline: `Analytics Personnel Review: ${moveOnCand!.player.name}`,
          summary: `Updated GVA grade review.`,
        },
      },
      expectedStancePatterns: [
        /Back the Analytics & Shop Him/i,
        /Give Him a 2-Week Prove-It Window/i,
        /Trust Film Over Spreadsheets/i,
        /Fix the Coaching Scheme First/i,
      ],
    },
    {
      id: 'analytics_target_upgrade' as const,
      topicId: 'ANALYTICS_TARGET_UPGRADE_BRIEFING' as const,
      speakerStaff: gmStaff,
      target: {
        entityType: 'STAFF' as const,
        entityId: 'gm',
        forcedTopicId: 'ANALYTICS_TARGET_UPGRADE_BRIEFING' as const,
        contextPayload: {
          analyticsScenarioId: 'analytics_target_upgrade',
          targetPlayerId: upgradeCand!.targetPlayer.id,
          targetPlayerName: upgradeCand!.targetPlayer.name,
          targetPlayerPos: upgradeCand!.weakPosGroup,
          targetGvaGrade: upgradeCand!.targetGvaGrade,
          sourceClubLabel: upgradeCand!.sourceClubLabel,
          weakUnitLabel: upgradeCand!.weakUnitLabel,
          weakUnitMetricSummary: upgradeCand!.weakUnitMetricSummary,
        },
        meetingContext: {
          sourceKind: 'INBOX' as const,
          sourceInboxId: 'lw_analytics_target_upgrade_y2026_w6',
          headline: `GM Analytics Pitch: ${upgradeCand!.targetPlayer.name}`,
          summary: `League-wide EPA and DVOA acquisition pitch.`,
        },
      },
      expectedStancePatterns: [
        /Green-Light Trade \/ FA Inquiry/i,
        /Promote From Within \/ Practice Squad/i,
        /Hold Draft Capital for the Offseason/i,
        /Make GM & HC Align Before Moving/i,
      ],
    },
  ];

  let analyticsPathsAudited = 0;
  for (const sc of scenariosToAudit) {
    const trackRes = resolveRpgNegotiationTrack(strugglingState, sc.target, sc.topicId);
    checkInvariant(
      part,
      trackRes.track === 'REACTIVE_DIALOGUE' && trackRes.category === sc.id,
      `${sc.id} MUST route strictly to REACTIVE_DIALOGUE / ${sc.id} (got ${JSON.stringify(trackRes)})`
    );

    const bundle = buildTopicLockedDialogueBundle(
      strugglingState,
      sc.target,
      sc.topicId,
      sc.speakerStaff.name
    );
    const cleanSpeaker = stripPositionPrefix(sc.speakerStaff.name);
    const escapedSpeaker = cleanSpeaker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const speakerSelfRefRe = new RegExp(
      `\\b${escapedSpeaker}\\b\\s+(?:is|wants|flags|pulled|pushed|recommends)`,
      'i'
    );

    const stage1AllText = `${bundle.topicBadgeLabel} ${bundle.modalTitle} ${bundle.openingDialogue} ${bundle.choices
      .map((c) => `${c.tagLabel} ${c.statementText} ${c.previewEffectsLabel}`)
      .join(' ')}`;

    checkInvariant(
      part,
      bundle.choices.length === 4 &&
        bundle.choices.every((c) => (c.cashCostM || 0) === 0) &&
        sc.expectedStancePatterns.every((re) => bundle.choices.some((c) => re.test(c.tagLabel))) &&
        !/lowball|escrow|\$0\.25M|CAPITAL BRIEFING/i.test(stage1AllText) &&
        !statCardSelfRefRe.test(bundle.openingDialogue) &&
        !speakerSelfRefRe.test(bundle.openingDialogue),
      `${sc.id} Stage 1 failed non-financial / stance / first-person hygiene check: ${stage1AllText.slice(0, 260)}`
    );

    for (const stanceId of stances) {
      const branches = buildStage2ReactiveDialogueBranches(
        strugglingState,
        sc.target,
        sc.topicId,
        sc.speakerStaff.name,
        stanceId
      );
      checkInvariant(
        part,
        branches.length === 3 && branches.every((b) => b.cashCostM === 0),
        `${sc.id} Stage 2 (${stanceId}) must provide 3 zero-cash reactive branches`
      );
      for (const br of branches) {
        const climax = resolveStage3ReactiveClimax(
          strugglingState,
          sc.target,
          sc.topicId,
          sc.speakerStaff.name,
          br,
          82,
          64
        );
        analyticsPathsAudited += 1;
        const fullTxt = `${br.label} ${br.ownerFollowUpQuote} ${climax.title} ${climax.npcClimaxLine} ${climax.summaryTerms}`;
        checkInvariant(
          part,
          climax.cashCostM === 0 &&
            !/lowball|escrow|\$0\.25M|CAPITAL BRIEFING/i.test(fullTxt) &&
            !statCardSelfRefRe.test(fullTxt) &&
            !speakerSelfRefRe.test(fullTxt),
          `${sc.id} Stage 2/3 (${stanceId}/${br.id}) leaked financial or third-person copy: ${fullTxt}`
        );
      }
    }
  }

  console.log(
    `✓ Part 37 PASS (v7.7.9 Advanced Analytics & GM/Coach RPG Briefings): Wk1 (0-0 -> 0.00/0.0%/65.0, 0 NaN) · Wk6 (32 teams ranked 1..32, ${activePlayersWk6} active GVA grades, 0 NaN) · analytics_move_on & analytics_target_upgrade -> REACTIVE_DIALOGUE (${analyticsPathsAudited}/24 paths, 0 sliders/lowball/escrow/3rd-person)`
  );
}

// ============================================================================
// PART 38 (v7.7.10): ANALYTICS RPG PACING & COOLDOWN GUARDRAILS
//   (Week 4+ Gate, Non-Zero Metric Check, 4-Week Cooldown, 3/Season Cap, Organic Roll)
// ============================================================================
async function runPart38V7710AnalyticsRpgPacingAndCooldownAudit(): Promise<void> {
  const part = 'V7710_ANALYTICS_RPG_PACING';
  const {
    ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
    ANALYTICS_BRIEFING_MAX_PER_SEASON,
    ANALYTICS_BRIEFING_MIN_WEEK,
    buildLeagueAdvancedAnalytics,
    findAnalyticsMoveOnCandidate,
    findAnalyticsUpgradeTarget,
    getAnalyticsBriefingWeeklyProbability,
  } = await import('../src/advancedAnalyticsEngine');
  const {
    buildWeeklyDoorKnockScenarios,
    evaluateAndGenerateWeeklyRpgScenarios,
    isAnalyticsBriefingScenarioId,
  } = await import('../src/livingWorldRpgDeck');

  // 1) Verify probability curve: Wks 1-3 = 0, Normal Wks 4-6 & 10-18 = 25%-30%, Trade Deadline Wks 7-9 = ~40%
  for (let w = 1; w <= 18; w++) {
    const prob = getAnalyticsBriefingWeeklyProbability(w);
    if (w < ANALYTICS_BRIEFING_MIN_WEEK) {
      checkInvariant(part, prob === 0, `Week ${w} analytics trigger prob must be 0, got ${prob}`);
    } else if (w >= 7 && w <= 9) {
      checkInvariant(
        part,
        prob >= 0.38 && prob <= 0.42,
        `Trade Deadline Week ${w} analytics trigger prob should be ~40%, got ${prob}`
      );
    } else {
      checkInvariant(
        part,
        prob >= 0.25 && prob <= 0.3,
        `Regular Season Week ${w} analytics trigger prob should be 25%-30%, got ${prob}`
      );
    }
  }

  // Helper to build a struggling club and simulate 18 full regular-season weeks
  const run18WeekAnalyticsPacingSeason = (opts: {
    analyticsRollOverride?: number;
    analyticsRollSalt?: number;
  }) => {
    let simState = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
    // Give the user club struggling ratings + a low-OVR starter so analytics thresholds are consistently met
    simState = {
      ...simState,
      owners: simState.owners.map((o) =>
        o.id === simState.userTeamId ? { ...o, off: 64, def: 65, ovr: 65 } : o
      ),
      roster: simState.roster.map((p, idx) =>
        idx === 0 ? { ...p, ovr: 58, morale: 48, schemeFit: 58 } : p
      ),
    };

    const firedEvents: { week: number; scenarioId: string; channel: 'DOORKNOCK' | 'INBOX' }[] = [];
    const weeks1to3Triggers: string[] = [];

    for (let wk = 1; wk <= 18; wk++) {
      // Simulate Week wk games
      const teamMap = new Map(simState.owners.map((o) => [o.id, { ...o }]));
      const weekIdx = wk - 1;
      const updatedWeek = (simState.schedule[weekIdx] || []).map((g) => {
        const home = teamMap.get(g.homeId)!;
        const away = teamMap.get(g.awayId)!;
        const box = simulateGameMatchup(home, away, simState.userTeamId, simState.roster);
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
        return { ...g, played: true, homeScore: box.homeScore, awayScore: box.awayScore, boxScore: box };
      });
      const nextSchedule = simState.schedule.map((wArr, idx) => (idx === weekIdx ? updatedWeek : wArr));
      const postGameState: LeagueState = {
        ...simState,
        week: wk,
        phase: 'Regular Season',
        owners: Array.from(teamMap.values()),
        schedule: nextSchedule,
      };

      // Verify detectors NEVER trigger in Weeks 1-3 even after games are played
      if (wk < ANALYTICS_BRIEFING_MIN_WEEK) {
        const moveCand = findAnalyticsMoveOnCandidate(postGameState);
        const upgCand = findAnalyticsUpgradeTarget(postGameState);
        checkInvariant(
          part,
          moveCand === null && upgCand === null,
          `Week ${wk} must NOT produce analytics candidates (move=${Boolean(moveCand)}, upgrade=${Boolean(upgCand)})`
        );
      } else {
        // Week 4+: if a candidate is returned, its flagged metric must be strictly non-zero
        const moveCand = findAnalyticsMoveOnCandidate(postGameState);
        const upgCand = findAnalyticsUpgradeTarget(postGameState);
        if (moveCand) {
          checkInvariant(
            part,
            Number.isFinite(moveCand.unitMetricValue) &&
              Math.abs(moveCand.unitMetricValue) >= 0.005 &&
              !/\(0\.00\)|\(0\.0%\)/.test(moveCand.unitMetricSummary),
            `Week ${wk} analytics_move_on cited zero metric: ${moveCand.unitMetricSummary}`
          );
        }
        if (upgCand) {
          checkInvariant(
            part,
            Number.isFinite(upgCand.weakUnitMetricValue) &&
              Math.abs(upgCand.weakUnitMetricValue) >= 0.005 &&
              !/\(0\.00\)|\(0\.0%\)/.test(upgCand.weakUnitMetricSummary),
            `Week ${wk} analytics_target_upgrade cited zero metric: ${upgCand.weakUnitMetricSummary}`
          );
        }
      }

      // Mirror App.tsx synced Door-Knock -> Inbox weekly evaluation
      const dkSnap = buildWeeklyDoorKnockScenarios(simState, 2, opts);
      const nextDoorKnockCooldowns = {
        ...(simState.doorKnockCooldowns || {}),
        ...dkSnap.nextDoorKnockCooldowns,
      };
      const evalRes = evaluateAndGenerateWeeklyRpgScenarios(
        {
          ...postGameState,
          doorKnockCooldowns: nextDoorKnockCooldowns,
        },
        wk,
        2,
        opts
      );

      const dkAnalytics = dkSnap.scenarioIds.filter((id) => isAnalyticsBriefingScenarioId(id));
      const inboxAnalytics = evalRes.triggeredIds.filter((id) => isAnalyticsBriefingScenarioId(id));

      checkInvariant(
        part,
        dkAnalytics.length + inboxAnalytics.length <= 1,
        `Week ${wk} double-fired analytics briefings across Door-Knock (${dkAnalytics.join(',')}) and Inbox (${inboxAnalytics.join(',')})`
      );

      for (const id of dkAnalytics) {
        if (wk < ANALYTICS_BRIEFING_MIN_WEEK) weeks1to3Triggers.push(`W${wk}:DK:${id}`);
        firedEvents.push({ week: wk, scenarioId: id, channel: 'DOORKNOCK' });
      }
      for (const id of inboxAnalytics) {
        if (wk < ANALYTICS_BRIEFING_MIN_WEEK) weeks1to3Triggers.push(`W${wk}:INBOX:${id}`);
        firedEvents.push({ week: wk, scenarioId: id, channel: 'INBOX' });
      }

      simState = {
        ...postGameState,
        week: wk + 1,
        rpgScenarioCooldowns: evalRes.nextCooldowns,
        doorKnockCooldowns: nextDoorKnockCooldowns,
      };
    }

    // Verify Offseason / Playoffs phase blocks analytics briefings completely
    const offseasonState: LeagueState = { ...simState, phase: 'Offseason', week: 6 };
    checkInvariant(
      part,
      findAnalyticsMoveOnCandidate(offseasonState) === null &&
        findAnalyticsUpgradeTarget(offseasonState) === null,
      `Offseason phase must never trigger analytics briefing detectors`
    );

    return { firedEvents, weeks1to3Triggers, finalState: simState };
  };

  // 2) Forced-100%-roll 18-Week Stress Season (worst-case cooldown & season-cap proof)
  const stressRun = run18WeekAnalyticsPacingSeason({ analyticsRollOverride: 0.0 });
  checkInvariant(
    part,
    stressRun.weeks1to3Triggers.length === 0,
    `Weeks 1-3 must fire 0 analytics briefings even at 100% roll, got: ${stressRun.weeks1to3Triggers.join(', ')}`
  );
  checkInvariant(
    part,
    stressRun.firedEvents.length >= 2 &&
      stressRun.firedEvents.length <= ANALYTICS_BRIEFING_MAX_PER_SEASON,
    `18-week stress season must fire between 2 and ${ANALYTICS_BRIEFING_MAX_PER_SEASON} analytics briefings, got ${stressRun.firedEvents.length}`
  );
  for (let i = 1; i < stressRun.firedEvents.length; i++) {
    const gap = stressRun.firedEvents[i].week - stressRun.firedEvents[i - 1].week;
    checkInvariant(
      part,
      gap >= ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
      `Cooldown violated between W${stressRun.firedEvents[i - 1].week} (${stressRun.firedEvents[i - 1].scenarioId}) and W${stressRun.firedEvents[i].week} (${stressRun.firedEvents[i].scenarioId}): gap=${gap} < ${ANALYTICS_BRIEFING_COOLDOWN_WEEKS}`
    );
  }

  // 3) Non-zero metric guard: synthetic Week 6 state with zeroed EPA/DVOA report must return null
  const wk6Base = { ...stressRun.finalState, phase: 'Regular Season' as const, week: 6 };
  const baseReport = buildLeagueAdvancedAnalytics(wk6Base);
  const zeroedUserTeam = {
    ...baseReport.teamById[wk6Base.userTeamId],
    epaPerPlay: 0,
    passEpaPerPlay: 0,
    rushEpaPerPlay: 0,
    offDvoaPct: 0,
    defDvoaPct: 0,
    totalDvoaPct: 0,
    offDvoaRank: 28,
    defDvoaRank: 28,
    passEpaRank: 28,
    rushEpaRank: 28,
  };
  const zeroedReport = {
    ...baseReport,
    teams: baseReport.teams.map((t) => (t.teamId === wk6Base.userTeamId ? zeroedUserTeam : t)),
    teamById: { ...baseReport.teamById, [wk6Base.userTeamId]: zeroedUserTeam },
  };
  checkInvariant(
    part,
    findAnalyticsMoveOnCandidate(wk6Base, zeroedReport) === null &&
      findAnalyticsUpgradeTarget(wk6Base, zeroedReport) === null,
    `Zeroed 0.00 EPA / 0.0% DVOA team metrics must NOT trigger analytics briefings even in Week 6`
  );

  // 4) Organic deterministic multi-season pacing check (6 full 18-week seasons)
  let totalOrganicFires = 0;
  for (let salt = 0; salt < 6; salt++) {
    const orgRun = run18WeekAnalyticsPacingSeason({ analyticsRollSalt: salt });
    checkInvariant(
      part,
      orgRun.weeks1to3Triggers.length === 0,
      `Organic season salt=${salt} fired analytics briefing in Weeks 1-3: ${orgRun.weeks1to3Triggers.join(', ')}`
    );
    checkInvariant(
      part,
      orgRun.firedEvents.length <= ANALYTICS_BRIEFING_MAX_PER_SEASON,
      `Organic season salt=${salt} exceeded ${ANALYTICS_BRIEFING_MAX_PER_SEASON}/season cap (got ${orgRun.firedEvents.length})`
    );
    for (let i = 1; i < orgRun.firedEvents.length; i++) {
      const gap = orgRun.firedEvents[i].week - orgRun.firedEvents[i - 1].week;
      checkInvariant(
        part,
        gap >= ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
        `Organic season salt=${salt} violated 4-week cooldown (gap=${gap})`
      );
    }
    totalOrganicFires += orgRun.firedEvents.length;
  }
  checkInvariant(
    part,
    totalOrganicFires >= 4 && totalOrganicFires <= 18,
    `Expected realistic organic trigger volume across 6 struggling seasons (4..18), got ${totalOrganicFires}`
  );

  console.log(
    `✓ Part 38 PASS (v7.7.10 Analytics RPG Pacing & Cooldown Guardrails): Wks 1-3 = 0 fires · Zero-metric guard OK · 100%-roll stress = ${stressRun.firedEvents.length}/3 cap (${stressRun.firedEvents.map((e) => `W${e.week}`).join(',')}, min gap >=4w) · 6 organic 18-wk seasons = ${totalOrganicFires} total briefings (avg ${(totalOrganicFires / 6).toFixed(1)}/season)`
  );
}

// ============================================================================
// PART 39 (v7.7.11): SAVE QUOTA COMPACTION (< 1200 KB) & FINANCIAL BRIEF CEO ROUTING
// ============================================================================
async function runPart39V7711SaveQuotaCompactionAndFinancialBriefRoutingAudit(): Promise<void> {
  const part = 'V7711_SAVE_COMPACTION_AND_FINANCE_BRIEF';
  const {
    buildWeeklyChiefOfStaffFinancialBrief,
    compactDynastyStateForStorage,
    ensureExtendedGameBoxScore,
    serializeDynastyState,
  } = await import('../src/engine');
  const {
    buildTopicLockedDialogueBundle,
    classifyRpgMeetingScenarioCategory,
    resolveEffectiveRpgTopicId,
  } = await import('../src/narrative42Engine');

  // 1) Simulate a bloated 18-week season (attaching full 8.4KB extended58 to ALL 272 games + bloated wire/inbox/ticker/registry)
  let bloated = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
  for (let w = 0; w < 18; w++) {
    const tm = new Map(bloated.owners.map((o) => [o.id, { ...o }]));
    const wk = bloated.schedule[w].map((g) => {
      const h = tm.get(g.homeId)!;
      const a = tm.get(g.awayId)!;
      const box = simulateGameMatchup(h, a, bloated.userTeamId, bloated.roster);
      const baseGame = { ...g, played: true, homeScore: box.homeScore, awayScore: box.awayScore, boxScore: box };
      const ext58 = ensureExtendedGameBoxScore(bloated, baseGame);
      return { ...baseGame, boxScore: { ...box, extended58: ext58 } };
    });
    bloated = {
      ...bloated,
      week: w + 1,
      owners: Array.from(tm.values()),
      schedule: bloated.schedule.map((x, idx) => (idx === w ? wk : x)),
    };
  }
  bloated = {
    ...bloated,
    newsFeed: Array.from({ length: 120 }, (_, i) => ({
      id: `news_bloat_${i}`,
      week: (i % 18) + 1,
      category: 'League',
      headline: `Bloat Headline ${i}`,
      body: 'X'.repeat(600),
      dateLabel: `Week ${(i % 18) + 1}`,
    })) as unknown as LeagueState['newsFeed'],
    ticker: Array.from({ length: 90 }, (_, i) => `Ticker Line ${i}: ${'Y'.repeat(80)}`),
    worldEntityRegistry: {
      ...(bloated.worldEntityRegistry || {
        usedFullNames: [],
        historicalRetiredFullNames: [],
        retiredBroadcastAnalysts: [],
        retiredPlayerCoachesTotal: 0,
        lastDeclusteredSeason: 2026,
        nameBankFirstCount: 997,
        nameBankSurnameCount: 2023,
        collegeDatabaseCount: 134,
      }),
      usedFullNames: Array.from({ length: 3500 }, (_, i) => `Player Name ${i}`),
    },
  };

  const rawKb = Math.round(Buffer.byteLength(JSON.stringify(bloated), 'utf8') / 1024);
  const compacted = compactDynastyStateForStorage(bloated);
  const serialized = serializeDynastyState(bloated);
  const compactedSaveKb = Math.round(Buffer.byteLength(JSON.stringify(serialized), 'utf8') / 1024);

  checkInvariant(
    part,
    rawKb > 2000 && compactedSaveKb < 1200,
    `Expected compaction to shrink bloated 18-wk save (${rawKb} KB) well below 1200 KB, got ${compactedSaveKb} KB`
  );
  // Compact box scores (scores, quarter linescores, teamStats) MUST stay intact for all 18 weeks
  const wk1Game0 = compacted.schedule[0][0];
  checkInvariant(
    part,
    Boolean(
      wk1Game0.played &&
        wk1Game0.boxScore &&
        wk1Game0.boxScore.teamStats &&
        wk1Game0.boxScore.homeQ.length >= 4 &&
        (compacted.newsFeed || []).length <= 40 &&
        compacted.ticker.length <= 30
    ),
    `Compaction must preserve compact box scores while bounding transient feeds (news=${(compacted.newsFeed || []).length}, ticker=${compacted.ticker.length})`
  );

  // 2) Weekly Financial Brief -> CEO / BUSINESS & FINANCE BRIEFING (NEVER HC / COACHING TALK)
  const sampleLedger = {
    week: 4,
    opponent: 'MIA',
    isHome: true,
    attendance: 67500,
    gateReceipts: 16.4,
    broadcastRev: 12.8,
    ancillaryRev: 4.1,
    sponsorRev: 3.2,
    totalRevenue: 36.5,
    weeklyPlayerPayroll: 14.2,
    weeklyStaffPayroll: 1.9,
    weeklyMaint: 1.4,
    weeklyPerksCost: 0.6,
    debtServiceOutflow: 1.15,
    totalExpenses: 19.25,
    netIncome: 17.25,
    endingCash: 198.4,
  } as unknown as LeagueState['ledger'][number];
  const briefMail = buildWeeklyChiefOfStaffFinancialBrief(bloated, sampleLedger, 4);
  checkInvariant(
    part,
    briefMail.senderStaffId === 'ceo' && /Week 4 Financial Brief · Revenue Grade/i.test(briefMail.subject),
    `Weekly Financial Brief must target senderStaffId="ceo" (got "${briefMail.senderStaffId}")`
  );
  const ceoTarget = {
    entityType: 'STAFF' as const,
    entityId: 'ceo',
    contextPayload: { mailSubject: briefMail.subject, senderName: briefMail.sender },
    meetingContext: {
      sourceKind: 'INBOX' as const,
      sourceInboxId: briefMail.id,
      headline: briefMail.subject,
      summary: briefMail.body,
    },
  };
  const resolvedTopic = resolveEffectiveRpgTopicId(bloated, ceoTarget);
  const cat = classifyRpgMeetingScenarioCategory(bloated, ceoTarget, resolvedTopic);
  const bundle = buildTopicLockedDialogueBundle(bloated, ceoTarget, resolvedTopic, 'Victoria Sterling');
  checkInvariant(
    part,
    resolvedTopic.startsWith('CEO_') &&
      cat === 'budget_project' &&
      /BUSINESS & FINANCE BRIEFING/i.test(bundle.topicBadgeLabel) &&
      !/COACHING TALK/i.test(bundle.topicBadgeLabel),
    `Financial Brief must route to CEO / BUSINESS & FINANCE BRIEFING, got topic=${resolvedTopic}, cat=${cat}, badge="${bundle.topicBadgeLabel}"`
  );

  console.log(
    `✓ Part 39 PASS (v7.7.11 Save Quota Compaction & Financial Brief Routing): 18-wk bloated ${rawKb} KB -> ${compactedSaveKb} KB (<1200 KB) · Weekly Financial Brief -> CEO (${resolvedTopic} / "${bundle.topicBadgeLabel}", 0 COACHING TALK leak)`
  );
}

// ============================================================================
// PART 40 (v7.7.12): ASSISTANT CARD EXACT-TOPIC LOCK (CBA 89% FLOOR NON-HIJACK)
// ============================================================================
async function runPart40V7712AssistantCardExactTopicLockAudit(): Promise<void> {
  const part = 'V7712_ASSISTANT_CARD_EXACT_TOPIC_LOCK';
  const { generateAssistantBriefings } = await import('../src/engine');
  const {
    buildTopicLockedDialogueBundle,
    resolveEffectiveRpgTopicId,
  } = await import('../src/narrative42Engine');

  // Craft an Offseason Stage 1 state where BOTH:
  //  (1) Stadium Lease has only 3 years remaining (leaseCrisis = true)
  //  (2) Active payroll is far below the 89% CBA Cash Floor (cbaFloorCompliant = false)
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
  const underFloorState: LeagueState = {
    ...base,
    phase: 'Offseason',
    week: 1,
    cbaFloorCompliant: false,
    liquidCash: 95,
    stadium: {
      ...base.stadium,
      leaseYearsRemaining: 3,
    },
    stadiumMasterPlan: base.stadiumMasterPlan
      ? {
          ...base.stadiumMasterPlan,
          leaseYearsRemaining: 3,
        }
      : base.stadiumMasterPlan,
    // Keep only 20 minimum-salary players so activeCap is guaranteed well below 89% CBA floor
    roster: base.roster.slice(0, 20).map((p) => ({
      ...p,
      salary: 1.5,
      guaranteedSalary: 0,
      signingBonusProrated: 0,
    })),
  };

  const payload = generateAssistantBriefings(underFloorState);
  const leaseCard = payload.briefings.find((b) =>
    /City Hall Alert:\s*Only 3 Yr\(s\) Left on Stadium Lease/i.test(b.headline)
  );
  checkInvariant(
    part,
    Boolean(leaseCard),
    `Expected "City Hall Alert: Only 3 Yr(s) Left on Stadium Lease" card when leaseYearsRemaining=3 & cbaFloorCompliant=false`
  );

  const leaseRpgAction = leaseCard?.actions.find((a) => a.kind === 'RPG_MEETING' && a.rpgTarget);
  checkInvariant(
    part,
    Boolean(
      leaseRpgAction?.rpgTarget &&
        leaseRpgAction.rpgTarget.entityType === 'COUNCIL_MAYOR' &&
        leaseRpgAction.rpgTarget.forcedTopicId === 'MAYOR_STADIUM_LEASE_AND_BONDS' &&
        /Meet Mayor/i.test(leaseRpgAction.label) &&
        !/GM \/ Cap Floor/i.test(leaseRpgAction.label)
    ),
    `Stadium Lease card MUST route strictly to COUNCIL_MAYOR / MAYOR_STADIUM_LEASE_AND_BONDS even when cbaFloorCompliant=false, got ${JSON.stringify(leaseRpgAction)}`
  );

  if (leaseRpgAction?.rpgTarget) {
    const effectiveTopic = resolveEffectiveRpgTopicId(underFloorState, leaseRpgAction.rpgTarget);
    const bundle = buildTopicLockedDialogueBundle(
      underFloorState,
      leaseRpgAction.rpgTarget,
      effectiveTopic,
      underFloorState.cityHall.mayorName
    );
    const combinedModalText = `${bundle.topicBadgeLabel} ${bundle.modalTitle} ${bundle.openingDialogue} ${bundle.choices
      .map((c) => `${c.tagLabel} ${c.statementText}`)
      .join(' ')}`;

    checkInvariant(
      part,
      effectiveTopic === 'MAYOR_STADIUM_LEASE_AND_BONDS' &&
        /STADIUM LEASE/i.test(bundle.topicBadgeLabel) &&
        /stadium lease/i.test(bundle.openingDialogue) &&
        bundle.choices.some((c) => /stadium lease/i.test(`${c.tagLabel} ${c.statementText}`)) &&
        !/Mandatory 89% CBA Cash Floor|GM_CBA_FLOOR_COMPLIANCE/i.test(combinedModalText),
      `Clicking Stadium Lease card when cbaFloorCompliant=false must open Stadium Lease dialogue (never CBA Cash Floor), got topic=${effectiveTopic}, badge="${bundle.topicBadgeLabel}"`
    );
  }

  // Also verify when CBA Floor is the active alert (e.g., lease is healthy at 10 yrs), the CBA Cash Floor card routes to GM / GM_CBA_FLOOR_COMPLIANCE
  const cbaOnlyPayload = generateAssistantBriefings({
    ...underFloorState,
    seasonYear: 2028, // dynamicQueueCap=6 so CBA alert is cleanly visible alongside stage briefings
    stadium: { ...underFloorState.stadium, leaseYearsRemaining: 10 },
    stadiumMasterPlan: underFloorState.stadiumMasterPlan
      ? { ...underFloorState.stadiumMasterPlan, leaseYearsRemaining: 10 }
      : underFloorState.stadiumMasterPlan,
  });
  const cbaCard =
    payload.briefings.find(
      (b) => b.id === 'cba_cash_floor_alert' || /CBA 89% Cash Floor Alert/i.test(b.headline)
    ) ||
    cbaOnlyPayload.briefings.find(
      (b) => b.id === 'cba_cash_floor_alert' || /CBA 89% Cash Floor Alert/i.test(b.headline)
    );
  const cbaRpgAction = cbaCard?.actions.find((a) => a.kind === 'RPG_MEETING' && a.rpgTarget);
  checkInvariant(
    part,
    Boolean(
      cbaCard &&
        cbaRpgAction?.rpgTarget?.entityType === 'STAFF' &&
        cbaRpgAction.rpgTarget.entityId === 'gm' &&
        cbaRpgAction.rpgTarget.forcedTopicId === 'GM_CBA_FLOOR_COMPLIANCE'
    ),
    `Dedicated CBA Cash Floor card must route independently to GM / GM_CBA_FLOOR_COMPLIANCE, got ${JSON.stringify(cbaRpgAction)}`
  );

  console.log(
    `✓ Part 40 PASS (v7.7.12 Assistant Card Exact-Topic Lock): Offseason Stg1 w/ cbaFloorCompliant=false + 3-yr lease -> Stadium Lease card routes strictly to COUNCIL_MAYOR / MAYOR_STADIUM_LEASE_AND_BONDS (0 CBA Floor hijack) · Dedicated CBA Floor card routes independently to GM`
  );
}

async function runPart41V7714UdfaDossierAndDraftOvrCurveAudit(): Promise<void> {
  const part = 'PART41_V7714_UDFA_DOSSIER_AND_DRAFT_OVR_CURVE';
  const { generatePostDraftUdfaFrenzy25 } = await import('../src/offseason41Engine');
  const { buildRpgDialogueContext, buildPersonCareerDossierBundle } = await import('../src/engine');

  const bootState = reconcileMasterFranchiseLedger(createNewLeagueState('CHI'));
  const draftSources: Array<{ label: string; list: typeof bootState.customDraftClass }> = [
    { label: 'ProceduralBootDraftClass320', list: bootState.customDraftClass || [] },
    { label: 'CustomDraftClass2027', list: generateCustomDraftClass(2027, 320) },
    { label: 'CustomDraftClass2028', list: generateCustomDraftClass(2028, 320) },
  ];

  for (const src of draftSources) {
    const cls = src.list || [];
    checkInvariant(part, cls.length >= 224, `${src.label}: expected >=224 prospects, got ${cls.length}`);
    const maxOvr = Math.max(...cls.map((p) => p.ovr));
    checkInvariant(part, maxOvr <= 80, `${src.label}: max rookie OVR must be <=80, got ${maxOvr}`);

    const top10 = cls.filter((p) => p.rank >= 1 && p.rank <= 10);
    const midLateRd1 = cls.filter((p) => p.rank >= 11 && p.rank <= 32);
    const rds2To3 = cls.filter((p) => p.rank >= 33 && p.rank <= 96);
    const rds4To5 = cls.filter((p) => p.rank >= 97 && p.rank <= 160);
    const rds6To7 = cls.filter((p) => p.rank >= 161 && p.rank <= 224);
    const rd7All = cls.filter((p) => p.projectedRound === 7);

    for (const p of top10) {
      checkInvariant(
        part,
        p.ovr >= 74 && p.ovr <= 80 && p.pot >= 84 && p.pot <= 95,
        `${src.label} Top-10 #${p.rank} out of bounds: ${p.ovr} OVR / ${p.pot} POT`
      );
    }
    for (const p of midLateRd1) {
      checkInvariant(
        part,
        p.ovr >= 70 && p.ovr <= 75 && p.pot >= 78 && p.pot <= 89,
        `${src.label} Mid-Late Rd1 #${p.rank} out of bounds: ${p.ovr} OVR / ${p.pot} POT`
      );
    }
    for (const p of rds2To3) {
      checkInvariant(
        part,
        p.ovr >= 66 && p.ovr <= 71 && p.pot >= 73 && p.pot <= 85,
        `${src.label} Rd2-3 #${p.rank} out of bounds: ${p.ovr} OVR / ${p.pot} POT`
      );
    }
    for (const p of rds4To5) {
      checkInvariant(
        part,
        p.ovr >= 61 && p.ovr <= 66 && p.pot >= 67 && p.pot <= 80,
        `${src.label} Rd4-5 #${p.rank} out of bounds: ${p.ovr} OVR / ${p.pot} POT`
      );
    }
    for (const p of rds6To7) {
      checkInvariant(
        part,
        p.ovr >= 56 && p.ovr <= 62 && p.pot >= 62 && p.pot <= 75,
        `${src.label} Rd6-7 #${p.rank} out of bounds: ${p.ovr} OVR / ${p.pot} POT`
      );
    }
    const rd7Avg = rd7All.reduce((sum, p) => sum + p.ovr, 0) / Math.max(1, rd7All.length);
    checkInvariant(
      part,
      rd7Avg >= 56 && rd7Avg <= 62,
      `${src.label}: Round 7 average OVR must be 56-62, got ${rd7Avg.toFixed(2)}`
    );
  }

  // UDFA OVR/POT curve + 3-distinct-UDFA dossier lookup (zero veteran fallback)
  const udfaPool = generatePostDraftUdfaFrenzy25(bootState);
  checkInvariant(part, udfaPool.length >= 25, `Expected >=25 UDFAs, got ${udfaPool.length}`);
  const hiddenGemCount = udfaPool.filter((u) => (u.pot || 0) >= 78 && (u.pot || 0) <= 82).length;
  for (const u of udfaPool) {
    const pot = u.pot ?? 0;
    checkInvariant(
      part,
      u.ovr >= 52 && u.ovr <= 60 && pot >= 60 && pot <= 82 && u.age >= 21 && u.age <= 23,
      `UDFA ${u.name} out of bounds: ${u.ovr} OVR / ${pot} POT / Age ${u.age}`
    );
  }
  checkInvariant(
    part,
    hiddenGemCount >= 1 && hiddenGemCount <= Math.ceil(udfaPool.length * 0.25),
    `Expected a small % of UDFA hidden gems at 78-82 POT, got ${hiddenGemCount}/${udfaPool.length}`
  );

  const stage6State: LeagueState = {
    ...bootState,
    phase: 'Offseason',
    week: 6,
    postDraftUdfaFrenzyPool: udfaPool,
  };
  const firstVetName = stage6State.roster[0]?.name || '';
  const sample3 = udfaPool.slice(0, 3);
  const resolvedNames = new Set<string>();

  for (const u of sample3) {
    const target = {
      entityType: 'PLAYER' as const,
      entityId: u.id,
      udfaCandidate: u,
      contextPayload: {
        isUdfa: true,
        playerName: u.name,
        playerPos: u.pos,
        playerOvr: u.ovr,
        playerPot: u.pot,
        playerAge: u.age,
        college: u.college,
        scoutedTag: u.scoutedTag,
        hiddenDevTrait: u.hiddenDevTrait,
      },
    };
    const ctx = buildRpgDialogueContext(stage6State, target);
    const dossier = buildPersonCareerDossierBundle(stage6State, target);
    // Also verify bare entityId-only lookup (without contextPayload) NEVER falls back to roster[0]
    const bareCtx = buildRpgDialogueContext(stage6State, { entityType: 'PLAYER', entityId: u.id });
    const bareDossier = buildPersonCareerDossierBundle(stage6State, { entityType: 'PLAYER', entityId: u.id });

    checkInvariant(
      part,
      ctx.modalTitle.includes(u.name) &&
        ctx.modalTitle.includes(u.pos) &&
        !ctx.modalTitle.includes(firstVetName) &&
        bareCtx.modalTitle.includes(u.name),
      `UDFA dossier title mismatch for ${u.name}: got "${ctx.modalTitle}" / bare "${bareCtx.modalTitle}"`
    );
    checkInvariant(
      part,
      /UNDRAFTED ROOKIE SCOUTING DOSSIER/i.test(ctx.topicBadgeLabel) &&
        !/RIVAL PLAYER SCOUTING DOSSIER/i.test(ctx.topicBadgeLabel),
      `UDFA badge must say UNDRAFTED ROOKIE SCOUTING DOSSIER, got "${ctx.topicBadgeLabel}"`
    );
    checkInvariant(
      part,
      dossier.careerSnapshotStrip.seasonsCount === 0 &&
        dossier.careerSnapshotStrip.ringsCount === 0 &&
        dossier.careerStatsTable.rows.length === 0 &&
        bareDossier.careerSnapshotStrip.seasonsCount === 0,
      `UDFA ${u.name} must have 0 seasons, 0 rings, 0 pro stat rows, got seasons=${dossier.careerSnapshotStrip.seasonsCount}, rings=${dossier.careerSnapshotStrip.ringsCount}, rows=${dossier.careerStatsTable.rows.length}`
    );
    resolvedNames.add(ctx.modalTitle);
  }
  checkInvariant(part, resolvedNames.size === 3, `Expected 3 distinct UDFA dossiers, got ${resolvedNames.size}`);

  console.log(
    `✓ Part 41 PASS (v7.7.14 UDFA Dossier & Draft OVR Curve): 3/3 draft classes max OVR <=80 & Rd7 avg 56-62 · ${udfaPool.length} UDFAs in 52-60 OVR (${hiddenGemCount} hidden gems 78-82 POT) · 3 distinct UDFA dossiers verified (0 veteran fallbacks, 0 pro seasons)`
  );
}

async function runPart42V7715LeagueRosterPyramidAndOvrEquilibriumAudit(): Promise<void> {
  const part = 'PART42_V7715_ROSTER_PYRAMID_AND_OVR_EQUILIBRIUM';
  const { applyAnnualPlayerAndStaffAgingCurve, computeUserTeamRatings } = await import('../src/engine');

  const computeDistribution = (st: LeagueState) => {
    const allPlayers: Player[] = [];
    const starters: Player[] = [];
    const backups: Player[] = [];
    let superstarTeamsValid = 0;
    let pyramidCountsValid = 0;

    for (const o of st.owners) {
      const clubRoster =
        o.id === st.userTeamId
          ? st.roster
          : st.allTeamsLeagueRosters?.[o.id]?.roster || o.rivalRoster || [];
      allPlayers.push(...clubRoster);
      const sorted = [...clubRoster].sort((a, b) => b.ovr - a.ovr);
      starters.push(...sorted.slice(0, 22));
      backups.push(...sorted.slice(22));

      const ss = clubRoster.filter((p) => p.ovr >= 90 && p.ovr <= 97).length;
      const imp = clubRoster.filter((p) => p.ovr >= 82 && p.ovr <= 89).length;
      const sol = clubRoster.filter((p) => p.ovr >= 74 && p.ovr <= 81).length;
      const brg = clubRoster.filter((p) => p.ovr >= 68 && p.ovr <= 73).length;
      const bkp = clubRoster.filter((p) => p.ovr >= 62 && p.ovr <= 67).length;
      const dpt = clubRoster.filter((p) => p.ovr >= 55 && p.ovr <= 61).length;
      if (ss >= 1 && ss <= 2) superstarTeamsValid += 1;
      if (
        ss >= 1 && ss <= 2 &&
        imp >= 4 && imp <= 6 &&
        sol >= 14 && sol <= 16 &&
        brg >= 10 && brg <= 12 &&
        bkp >= 12 && bkp <= 14 &&
        dpt >= 6 && dpt <= 8
      ) {
        pyramidCountsValid += 1;
      }
    }

    const totalPlayers = allPlayers.length;
    const count90Plus = allPlayers.filter((p) => p.ovr >= 90).length;
    const avgAllOvr = allPlayers.reduce((s, p) => s + p.ovr, 0) / Math.max(1, totalPlayers);
    const avgStarterOvr = starters.reduce((s, p) => s + p.ovr, 0) / Math.max(1, starters.length);
    const avgBackupOvr = backups.reduce((s, p) => s + p.ovr, 0) / Math.max(1, backups.length);

    const faOvrs = (st.proceduralFreeAgentPool || []).map((p) => p.ovr).sort((a, b) => a - b);
    const faMedian = faOvrs.length > 0 ? faOvrs[Math.floor(faOvrs.length / 2)] : 0;
    const fa71To75 = faOvrs.filter((v) => v >= 71 && v <= 75).length;
    const faAbove75 = faOvrs.filter((v) => v > 75).length;

    return {
      totalPlayers,
      count90Plus,
      avgAllOvr,
      avgStarterOvr,
      avgBackupOvr,
      faMedian,
      fa71To75,
      faAbove75,
      superstarTeamsValid,
      pyramidCountsValid,
    };
  };

  // 1. Year 1 Fresh 32-Team League Audit
  let simSt = reconcileMasterFranchiseLedger(createNewLeagueState('CHI'));
  const yr1 = computeDistribution(simSt);

  checkInvariant(part, yr1.totalPlayers === 1696, `Year 1: expected 1,696 active players (32x53), got ${yr1.totalPlayers}`);
  checkInvariant(
    part,
    yr1.pyramidCountsValid === 32 && yr1.superstarTeamsValid === 32,
    `Year 1: all 32 teams must match exact 6-tier slot pyramid, got ${yr1.pyramidCountsValid}/32 valid`
  );
  checkInvariant(
    part,
    yr1.count90Plus >= 35 && yr1.count90Plus <= 55,
    `Year 1: league-wide >=90 OVR count must be 35-55, got ${yr1.count90Plus}`
  );
  checkInvariant(
    part,
    yr1.avgAllOvr >= 70.0 && yr1.avgAllOvr <= 74.0,
    `Year 1: avg active-roster OVR must be 70-74, got ${yr1.avgAllOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr1.avgStarterOvr >= 76.0 && yr1.avgStarterOvr <= 79.5,
    `Year 1: avg starter OVR must be ~76-79, got ${yr1.avgStarterOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr1.avgBackupOvr >= 63.0 && yr1.avgBackupOvr <= 69.0,
    `Year 1: avg backup OVR must be ~63-69, got ${yr1.avgBackupOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr1.faMedian <= 68 && yr1.fa71To75 <= 10 && yr1.faAbove75 === 0,
    `Year 1: FA pool out of bounds: median=${yr1.faMedian}, 71-75=${yr1.fa71To75}, >75=${yr1.faAbove75}`
  );

  // Verify 32-team starting archetype Team OVR spread: 5 Contenders (81-84), 10 Bubble (76-80), 11 Middle (72-75), 6 Rebuilders (67-71)
  const contenders = simSt.owners.filter((o) => o.ovr >= 81 && o.ovr <= 84).length;
  const bubble = simSt.owners.filter((o) => o.ovr >= 76 && o.ovr <= 80).length;
  const middle = simSt.owners.filter((o) => o.ovr >= 72 && o.ovr <= 75).length;
  const rebuilders = simSt.owners.filter((o) => o.ovr >= 67 && o.ovr <= 71).length;
  checkInvariant(
    part,
    contenders === 5 && bubble === 10 && middle === 11 && rebuilders === 6,
    `Year 1: expected 5/10/11/6 Team OVR spread (81-84 / 76-80 / 72-75 / 67-71), got ${contenders}/${bubble}/${middle}/${rebuilders} (OVRs: ${simSt.owners.map((o) => o.ovr).sort((a, b) => b - a).join(',')})`
  );

  // 2. 5-Season Simulated Progression vs. Age-30+ Regression Equilibrium Audit
  for (let yr = 1; yr <= 5; yr++) {
    const nextCap = round2(simSt.salaryCap * 1.07);
    const aged = applyAnnualPlayerAndStaffAgingCurve({
      ...simSt,
      seasonYear: simSt.seasonYear + 1,
      salaryCap: nextCap,
    });

    // Replace retiring user veterans with realistic v7.7.14 draft-weighted rookies (same as AI clubs)
    let uSeq = 0;
    const nextUserRoster = aged.roster.map((p, idx) => {
      const shouldRetire =
        (p.pos === 'RB' && p.age >= 32) ||
        (p.pos !== 'QB' && p.pos !== 'K' && p.pos !== 'P' && p.age >= 35) ||
        p.age >= 39 ||
        p.ovr <= 54;
      if (!shouldRetire) return p;
      uSeq += 1;
      const roll = (aged.seasonYear * 29 + idx * 13 + uSeq * 7) % 100;
      const rookieOvr =
        roll < 10 ? 73 + (roll % 6) : roll < 32 ? 66 + (roll % 6) : roll < 68 ? 61 + (roll % 6) : 55 + (roll % 7);
      const rookiePot =
        roll < 10
          ? Math.min(93, rookieOvr + 11 + (roll % 5))
          : roll < 32
          ? Math.min(84, rookieOvr + 8 + (roll % 5))
          : Math.min(76, rookieOvr + 6 + (roll % 6));
      return {
        ...p,
        id: `rk_usr_${aged.seasonYear}_${idx}_${uSeq}`,
        age: 21 + ((idx + uSeq) % 3),
        accruedSeasons: 0,
        ovr: rookieOvr,
        pot: rookiePot,
        yearsLeft: 4,
        baseSalary: round2(0.88 + Math.max(0, rookieOvr - 62) * 0.12),
        signingBonusProrated: round2(0.12 + Math.max(0, rookieOvr - 65) * 0.08),
      };
    });

    const userRatings = computeUserTeamRatings(nextUserRoster, aged.staff);
    simSt = {
      ...aged,
      roster: nextUserRoster,
      allTeamsLeagueRosters: aged.allTeamsLeagueRosters
        ? {
            ...aged.allTeamsLeagueRosters,
            [aged.userTeamId]: {
              ...aged.allTeamsLeagueRosters[aged.userTeamId],
              roster: nextUserRoster,
            },
          }
        : aged.allTeamsLeagueRosters,
      owners: aged.owners.map((o) => (o.id === aged.userTeamId ? { ...o, ...userRatings } : o)),
    };
  }

  const yr5 = computeDistribution(simSt);
  checkInvariant(part, yr5.totalPlayers === 1696, `Year 5: expected 1,696 active players, got ${yr5.totalPlayers}`);
  checkInvariant(
    part,
    yr5.count90Plus >= 30 && yr5.count90Plus <= 65,
    `Year 5: league-wide >=90 OVR count must stay in [30, 65], got ${yr5.count90Plus}`
  );
  checkInvariant(
    part,
    yr5.avgAllOvr >= 70.0 && yr5.avgAllOvr <= 74.0,
    `Year 5: avg active-roster OVR must stay in [70, 74], got ${yr5.avgAllOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr5.avgStarterOvr >= 75.5 && yr5.avgStarterOvr <= 79.5,
    `Year 5: avg starter OVR drifted outside ~76-79: ${yr5.avgStarterOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr5.avgBackupOvr >= 63.0 && yr5.avgBackupOvr <= 69.5,
    `Year 5: avg backup OVR drifted outside ~63-69: ${yr5.avgBackupOvr.toFixed(2)}`
  );
  checkInvariant(
    part,
    yr5.faMedian <= 68,
    `Year 5: FA pool median OVR must stay <= 68, got ${yr5.faMedian}`
  );

  console.log(
    `✓ Part 42 PASS (v7.7.15 32-Team Roster Pyramid & 5-Yr OVR Equilibrium): Yr1(1696 pl · >=90=${yr1.count90Plus} · Avg=${yr1.avgAllOvr.toFixed(2)} · Start=${yr1.avgStarterOvr.toFixed(1)} · Bkp=${yr1.avgBackupOvr.toFixed(1)} · FAmed=${yr1.faMedian} · Teams 5/10/11/6) -> Yr5(>=90=${yr5.count90Plus} · Avg=${yr5.avgAllOvr.toFixed(2)} · Start=${yr5.avgStarterOvr.toFixed(1)} · Bkp=${yr5.avgBackupOvr.toFixed(1)} · FAmed=${yr5.faMedian})`
  );
}

// Layer 3 Deep Domain, RPG, Cap Math & 6-Stage Offseason Suites
runLayer3RosterAndDepthAudit();
runLayer3RpgMoraleAndPodiumAudit();
runLayer3TradeAndFaCapMathAudit();
runLayer3MultiSeasonOffseasonAudit();
runPart7OffseasonSixBookLedgerAudit();
await runPart8OffseasonPass2RpgAudit();
runPart9Book7WorldRippleAudit();
runPart10OwnerSuiteCityHallAndCivicDisruptionAudit();
runPart11RpgBalanceAudit();
runPart12ThreeSeasonBalanceBenchmark();
runPart13DraftPolishBannersAndCampUdfaAudit();
runPart14NflScheduleRotationAndSelfRepAgentAudit();
runPart15UnifiedStaffAndSuffixAudit();
await runPart16V752LegislationDraftAndFinanceBriefAudit();
await runPart17V753TrajectoryAndGmBriefAudit();
await runPart18V754LivingWorldRpgAndEqualizationAudit();
await runPart19V755RpgTopicLockAndDoorKnockAudit();
await runPart20V756GamecastFieldCrewsNewsAndSummitAudit();
await runPart21V758NetworkBrandingAudit();
await runPart22V757EspnGamecastSvgAudit();
await runPart23V759ContractCapsAndTradeFinderAudit();
await runPart24V760TradeFinderFuturePickAndPreApprovalAudit();
await runPart25V762GamecastPrngAntiScriptAudit();
await runPart26V764DynamicVipSuiteEngineAudit();
await runPart27V765DynamicNewsRadioInsiderAudit();
await runPart28V766DynamicFanPulseSocialAndBeatDeskAudit();
await runPart29V768RpgDialogueFirstPersonAndContextualChoicesAudit();
runPart30V773StaffPoachingAntiTamperingAudit();
await runPart31V774RpgScenarioChoiceAlignmentAndOpenerHygieneAudit();
await runPart32V775TwoTrackStage2And3BranchingAudit();
runPart33V776ByeWeekFocusAndReadinessEmailAudit();
runPart34V776MayorsWelcomeAndDeedPersistenceAudit();
await runPart35V777RpgFallbackLockdownCommissionerAndMetroAudit();
await runPart36V778RoleFirstRivalAndAllyOwnerRpgAudit();
await runPart37V779AdvancedAnalyticsAndRpgBriefingsAudit();
await runPart38V7710AnalyticsRpgPacingAndCooldownAudit();
await runPart39V7711SaveQuotaCompactionAndFinancialBriefRoutingAudit();
await runPart40V7712AssistantCardExactTopicLockAudit();
await runPart41V7714UdfaDossierAndDraftOvrCurveAudit();
await runPart42V7715LeagueRosterPyramidAndOvrEquilibriumAudit();

const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);
if (failures.length > 0) {
  console.error(`\n❌ SIM INVARIANT SUITE DETECTED ${failures.length} FAILURE(S) in ${elapsedSec}s:`);
  failures.slice(0, 40).forEach((f, idx) => {
    console.error(`  ${idx + 1}. [${f.part}] ${f.message}`);
  });
  process.exit(1);
}

console.log(`\nALL LAYERS 2+3 SIM INVARIANTS PASSED (0 FAILURES) in ${elapsedSec}s.`);
