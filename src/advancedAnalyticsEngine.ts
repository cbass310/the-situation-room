import { FranchiseOwner, LeagueState, Player } from './types';
import {
  buildMadden08LeagueStatsSuite,
  SynthesizedPlayerSeasonStats,
  SynthesizedTeamSeasonStats,
} from './leagueStatsSuite';

// ============================================================================
// v7.7.9 DERIVED ADVANCED ANALYTICS ENGINE (ZERO SIM-MATH RISK)
// Pure, deterministic utility derived strictly from existing team/player stats.
// Handles Week 1 (0-0) cleanly with 0.00 / 0.0% / 65.0 baseline fallbacks.
// NEVER mutates core game-sim math or save schemas.
// ============================================================================

export type GvaTierId = 'ELITE' | 'BLUE_CHIP' | 'SOLID' | 'AVERAGE' | 'LIABILITY';

export interface GvaTierInfo {
  id: GvaTierId;
  label: 'Elite' | 'Blue-Chip' | 'Solid' | 'Average' | 'Liability';
  badgeClasses: string;
  textClass: string;
  barClass: string;
}

export interface TeamAdvancedAnalytics {
  teamId: string;
  team: FranchiseOwner;
  isUserTeam: boolean;
  gp: number;
  wins: number;
  losses: number;
  ties: number;
  // Core EPA & DVOA metrics (0.00 / 0.0% cleanly when gp === 0)
  epaPerPlay: number;
  passEpaPerPlay: number;
  rushEpaPerPlay: number;
  offDvoaPct: number;
  defDvoaPct: number; // Negative = better defense (standard NFL DVOA convention)
  totalDvoaPct: number; // offDvoaPct - defDvoaPct
  // League ranks (1st-32nd)
  epaRank: number;
  passEpaRank: number;
  rushEpaRank: number;
  offDvoaRank: number;
  defDvoaRank: number;
  totalDvoaRank: number;
  // Context stats used in derivation
  ptsPerGame: number;
  ptsAllowedPerGame: number;
  passYpg: number;
  rushYpg: number;
  ydsPerPlay: number;
  turnoverMargin: number;
}

export interface PlayerGvaAnalytics {
  playerId: string;
  player: Player;
  team: FranchiseOwner;
  isUserTeam: boolean;
  isStarter: boolean;
  gp: number;
  gvaGrade: number; // 0-99 scale (65.0 baseline fallback at 0-0 / gp === 0)
  tier: GvaTierInfo;
  posRank: number; // 1..N within position group
  posTotal: number;
  productionScore: number;
  efficiencyScore: number;
  schemeFitScore: number;
  keyStatSnippet: string;
  stats: SynthesizedPlayerSeasonStats;
}

export interface LeagueAdvancedAnalyticsReport {
  seasonYear: number;
  week: number;
  isPreKickoffZeroGames: boolean;
  teams: TeamAdvancedAnalytics[];
  teamById: Record<string, TeamAdvancedAnalytics>;
  players: PlayerGvaAnalytics[];
  playerById: Record<string, PlayerGvaAnalytics>;
}

export const ANALYTICS_BRIEFING_MIN_WEEK = 4;
export const ANALYTICS_BRIEFING_MIN_GAMES_PLAYED = 3;
export const ANALYTICS_BRIEFING_COOLDOWN_WEEKS = 4;
export const ANALYTICS_BRIEFING_MAX_PER_SEASON = 3;
export const ANALYTICS_BRIEFING_BASE_TRIGGER_PROB = 0.28; // 25%-30% organic weekly chance
export const ANALYTICS_BRIEFING_DEADLINE_TRIGGER_PROB = 0.4; // ~40% during Trade Deadline Weeks 7-9
export const ANALYTICS_BRIEFING_DEADLINE_MIN_WEEK = 7;
export const ANALYTICS_BRIEFING_DEADLINE_MAX_WEEK = 9;

export function getAnalyticsBriefingWeeklyProbability(week: number): number {
  const w = Math.max(1, Math.round(safeFinite(week, 1)));
  if (w < ANALYTICS_BRIEFING_MIN_WEEK) return 0;
  if (w >= ANALYTICS_BRIEFING_DEADLINE_MIN_WEEK && w <= ANALYTICS_BRIEFING_DEADLINE_MAX_WEEK) {
    return ANALYTICS_BRIEFING_DEADLINE_TRIGGER_PROB;
  }
  return ANALYTICS_BRIEFING_BASE_TRIGGER_PROB;
}

export interface AnalyticsMoveOnCandidate {
  player: Player;
  gva: PlayerGvaAnalytics;
  speakerRole: 'gm' | 'hc';
  unitLabel: string;
  unitRank: number;
  unitMetricValue: number;
  unitMetricSummary: string;
  reasonTag: 'LOW_GVA_STARTER' | 'BOTTOM_10_UNIT_DRAG';
}

export interface AnalyticsUpgradeTargetCandidate {
  targetPlayer: Player;
  targetGvaGrade: number;
  targetGvaTier: GvaTierInfo;
  isFreeAgent: boolean;
  sourceTeamId: string | null;
  sourceTeamAbbr: string;
  sourceClubLabel: string;
  weakUnitLabel: string;
  weakUnitRank: number;
  weakUnitMetricValue: number;
  weakUnitMetricSummary: string;
  weakPosGroup: Player['pos'];
  currentStarterName: string;
  currentStarterGva: number;
}

function safeFinite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clampNum(value: number, min: number, max: number, fallback: number): number {
  const v = safeFinite(value, fallback);
  return Math.max(min, Math.min(max, v));
}

function roundTo(value: number, decimals: number, fallback = 0): number {
  const v = safeFinite(value, fallback);
  const factor = Math.pow(10, decimals);
  const res = Math.round(v * factor) / factor;
  // Normalize -0 to 0
  return Object.is(res, -0) ? 0 : res;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function seededSignedUnit(seed: string): number {
  // Deterministic value in [-1, 1]
  return ((hashSeed(seed) % 2001) / 1000) - 1;
}

export function formatOrdinalRank(rank: number): string {
  const n = Math.max(1, Math.round(safeFinite(rank, 1)));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatSignedEpa(val: number): string {
  const n = roundTo(val, 2, 0);
  if (n === 0) return '0.00';
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}`;
}

export function formatSignedPct(val: number): string {
  const n = roundTo(val, 1, 0);
  if (n === 0) return '0.0%';
  return `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
}

export function getGvaTierInfo(gradeInput: number): GvaTierInfo {
  const grade = clampNum(gradeInput, 0, 99, 65.0);
  if (grade >= 90) {
    return {
      id: 'ELITE',
      label: 'Elite',
      badgeClasses: 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300',
      textClass: 'text-emerald-400',
      barClass: 'bg-emerald-400',
    };
  }
  if (grade >= 80) {
    return {
      id: 'BLUE_CHIP',
      label: 'Blue-Chip',
      badgeClasses: 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200',
      textClass: 'text-cyan-300',
      barClass: 'bg-cyan-400',
    };
  }
  if (grade >= 70) {
    return {
      id: 'SOLID',
      label: 'Solid',
      badgeClasses: 'bg-sky-500/18 border-sky-400/60 text-sky-200',
      textClass: 'text-sky-300',
      barClass: 'bg-sky-400',
    };
  }
  if (grade >= 60) {
    return {
      id: 'AVERAGE',
      label: 'Average',
      badgeClasses: 'bg-amber-500/18 border-amber-400/60 text-amber-200',
      textClass: 'text-amber-300',
      barClass: 'bg-amber-400',
    };
  }
  return {
    id: 'LIABILITY',
    label: 'Liability',
    badgeClasses: 'bg-rose-500/20 border-rose-400/70 text-rose-300',
    textClass: 'text-rose-400',
    barClass: 'bg-rose-500',
  };
}

function buildKeyStatSnippet(entry: SynthesizedPlayerSeasonStats): string {
  const pos = entry.player.pos;
  if (entry.gp <= 0) return '0 GP · Pre-Kickoff Baseline';
  switch (pos) {
    case 'QB':
      return `${entry.passYds.toLocaleString()} YDS · ${entry.passTd} TD · ${entry.passInt} INT · ${entry.qbr.toFixed(1)} QBR`;
    case 'RB':
      return `${entry.rushYds.toLocaleString()} YDS · ${entry.ypc.toFixed(1)} YPC · ${entry.rushTd} TD`;
    case 'WR':
    case 'TE':
      return `${entry.rec} REC · ${entry.recYds.toLocaleString()} YDS · ${entry.recTd} TD`;
    case 'OL':
      return `${entry.passBlockPct.toFixed(1)}% PBK · ${entry.sacksAllowed} SA · ${entry.pancakes} PAN`;
    case 'DL':
      return `${entry.sacks.toFixed(1)} SCK · ${entry.tfl} TFL · ${entry.qbHits} HITS`;
    case 'LB':
      return `${entry.totalTak} TAK · ${entry.sacks.toFixed(1)} SCK · ${entry.tfl} TFL`;
    case 'CB':
    case 'S':
      return `${entry.defInt} INT · ${entry.pd} PD · ${entry.totalTak} TAK`;
    case 'K':
      return `${entry.fgm}/${entry.fga} FG (${entry.fgPct.toFixed(1)}%) · ${entry.kickPts} PTS`;
    case 'P':
      return `${entry.netAvg.toFixed(1)} NET · ${entry.in20} IN20 · ${entry.punts} P`;
    default:
      return `${entry.gp} GP`;
  }
}

function computeRawPositionalProductionAndEfficiency(
  entry: SynthesizedPlayerSeasonStats
): { prod: number; eff: number } {
  const gp = Math.max(1, entry.gp);
  const pos = entry.player.pos;

  switch (pos) {
    case 'QB': {
      const ypg = entry.passYds / gp;
      const tdPg = entry.passTd / gp;
      const intPg = entry.passInt / gp;
      const sackPg = entry.sacked / gp;
      const prod = 58 + (ypg - 220) * 0.14 + (tdPg - 1.55) * 11.5 - (intPg - 0.72) * 13.5;
      const eff =
        60 +
        (entry.qbr - 88) * 0.65 +
        (entry.ypa - 7.1) * 8.5 +
        (entry.compPct - 63.5) * 1.15 -
        (sackPg - 2.1) * 3.2;
      return { prod, eff };
    }
    case 'RB': {
      const scrimYpg = (entry.rushYds + entry.recYds) / gp;
      const tdPg = (entry.rushTd + entry.recTd) / gp;
      const fumPg = entry.fum / gp;
      const prod = 60 + (scrimYpg - 68) * 0.34 + (tdPg - 0.52) * 18 - fumPg * 14;
      const eff = 62 + (entry.ypc - 4.25) * 14.5 + (entry.btk / gp - 1.1) * 4.5 - fumPg * 10;
      return { prod, eff };
    }
    case 'WR': {
      const ypg = entry.recYds / gp;
      const tdPg = entry.recTd / gp;
      const catchRate = entry.tgts > 0 ? (entry.rec / entry.tgts) * 100 : 62;
      const dropRate = entry.tgts > 0 ? (entry.drops / entry.tgts) * 100 : 4.5;
      const prod = 60 + (ypg - 56) * 0.36 + (tdPg - 0.42) * 18.5;
      const eff =
        62 +
        (catchRate - 64) * 0.75 +
        (entry.ypr - 12.2) * 2.4 -
        (dropRate - 4.5) * 1.8;
      return { prod, eff };
    }
    case 'TE': {
      const ypg = entry.recYds / gp;
      const tdPg = entry.recTd / gp;
      const catchRate = entry.tgts > 0 ? (entry.rec / entry.tgts) * 100 : 68;
      const prod = 62 + (ypg - 38) * 0.48 + (tdPg - 0.32) * 20;
      const eff = 64 + (catchRate - 68) * 0.8 + (entry.ypr - 10.6) * 2.5 - (entry.drops / gp) * 5;
      return { prod, eff };
    }
    case 'OL': {
      const sacksPg = entry.sacksAllowed / gp;
      const pressPg = entry.pressuresAllowed / gp;
      const panPg = entry.pancakes / gp;
      const prod = 56 + (entry.runBlockGrade - 72) * 0.85 + (panPg - 1.2) * 6.5;
      const eff =
        58 +
        (entry.passBlockGrade - 72) * 0.8 +
        (entry.passBlockPct - 94.5) * 2.6 -
        (sacksPg - 0.25) * 16 -
        (pressPg - 1.3) * 4.5;
      return { prod, eff };
    }
    case 'DL': {
      const sacksPg = entry.sacks / gp;
      const tflPg = entry.tfl / gp;
      const hitsPg = entry.qbHits / gp;
      const takPg = entry.totalTak / gp;
      const prod = 60 + (sacksPg - 0.42) * 24 + (tflPg - 0.58) * 14 + (takPg - 2.6) * 3.5;
      const eff = 62 + (hitsPg - 1.05) * 10 + (entry.ff / gp) * 16;
      return { prod, eff };
    }
    case 'LB': {
      const takPg = entry.totalTak / gp;
      const tflPg = entry.tfl / gp;
      const sacksPg = entry.sacks / gp;
      const covPg = (entry.defInt * 2 + entry.pd) / gp;
      const prod = 60 + (takPg - 5.8) * 4.6 + (tflPg - 0.55) * 12 + (sacksPg - 0.22) * 16;
      const eff = 62 + (covPg - 0.35) * 14 + (entry.ff / gp) * 14;
      return { prod, eff };
    }
    case 'CB':
    case 'S': {
      const intPg = entry.defInt / gp;
      const pdPg = entry.pd / gp;
      const takPg = entry.totalTak / gp;
      const targetTak = pos === 'S' ? 4.8 : 3.4;
      const prod = 61 + (intPg - 0.16) * 34 + (pdPg - 0.65) * 16 + (takPg - targetTak) * 3.2;
      const eff = 63 + (pdPg - 0.62) * 18 + (intPg - 0.15) * 26 + (entry.defTd / gp) * 24;
      return { prod, eff };
    }
    case 'K': {
      const prod = 64 + (entry.kickPts / gp - 7.5) * 4.5 + (entry.fgLong - 52) * 0.9;
      const eff = 64 + (entry.fgPct - 85.0) * 2.1 + (entry.xpPct - 95.5) * 1.4;
      return { prod, eff };
    }
    case 'P': {
      const in20Rate = entry.punts > 0 ? (entry.in20 / entry.punts) * 100 : 38;
      const prod = 64 + (entry.grossAvg - 46.5) * 3.6 + (entry.in20 / gp - 1.5) * 6;
      const eff = 64 + (entry.netAvg - 41.8) * 4.2 + (in20Rate - 38) * 0.7;
      return { prod, eff };
    }
    default:
      return { prod: 65, eff: 65 };
  }
}

export function buildLeagueAdvancedAnalytics(state: LeagueState): LeagueAdvancedAnalyticsReport {
  const { allPlayers, teamStats } = buildMadden08LeagueStatsSuite(state);
  const isPreKickoffZeroGames = teamStats.every((t) => (t.gp || 0) <= 0);

  // Build quick lookup of player stats by team for pass/rush EPA granularity
  const playersByTeam = new Map<string, SynthesizedPlayerSeasonStats[]>();
  for (const ps of allPlayers) {
    const arr = playersByTeam.get(ps.team.id) || [];
    arr.push(ps);
    playersByTeam.set(ps.team.id, arr);
  }

  // Compute league averages across teams with gp > 0
  const activeTeams = teamStats.filter((t) => t.gp > 0);
  const activeCount = Math.max(1, activeTeams.length);
  const avgPts =
    activeTeams.reduce((s, t) => s + safeFinite(t.ptsPerGame, 21.5), 0) / activeCount || 21.5;
  const avgPtsAllowed =
    activeTeams.reduce((s, t) => s + safeFinite(t.ptsAllowedPerGame, 21.5), 0) / activeCount || 21.5;
  const avgPassYpg =
    activeTeams.reduce((s, t) => s + safeFinite(t.passYpg, 225), 0) / activeCount || 225;
  const avgRushYpg =
    activeTeams.reduce((s, t) => s + safeFinite(t.rushYpg, 112), 0) / activeCount || 112;
  const avgPassYpgAllowed =
    activeTeams.reduce((s, t) => s + safeFinite(t.passYpgAllowed, 225), 0) / activeCount || 225;
  const avgRushYpgAllowed =
    activeTeams.reduce((s, t) => s + safeFinite(t.rushYpgAllowed, 112), 0) / activeCount || 112;
  const avgYpp =
    activeTeams.reduce((s, t) => s + safeFinite(t.ydsPerPlay, 5.4), 0) / activeCount || 5.4;
  const avg3rd =
    activeTeams.reduce((s, t) => s + safeFinite(t.thirdDownPct, 40.5), 0) / activeCount || 40.5;
  const avgRz =
    activeTeams.reduce((s, t) => s + safeFinite(t.redZoneTdPct, 57.5), 0) / activeCount || 57.5;
  const avgSacksPerG =
    activeTeams.reduce((s, t) => s + safeFinite(t.defSacks / Math.max(1, t.gp), 2.4), 0) /
      activeCount || 2.4;
  const avgTakeawaysPerG =
    activeTeams.reduce((s, t) => s + safeFinite(t.takeaways / Math.max(1, t.gp), 1.3), 0) /
      activeCount || 1.3;
  const avgGiveawaysPerG =
    activeTeams.reduce((s, t) => s + safeFinite(t.giveaways / Math.max(1, t.gp), 1.3), 0) /
      activeCount || 1.3;

  const teams: TeamAdvancedAnalytics[] = teamStats.map((ts: SynthesizedTeamSeasonStats) => {
    const gp = Math.max(0, ts.gp || 0);
    if (gp === 0) {
      return {
        teamId: ts.team.id,
        team: ts.team,
        isUserTeam: ts.isUserTeam,
        gp: 0,
        wins: ts.team.wins || 0,
        losses: ts.team.losses || 0,
        ties: ts.team.ties || 0,
        epaPerPlay: 0.0,
        passEpaPerPlay: 0.0,
        rushEpaPerPlay: 0.0,
        offDvoaPct: 0.0,
        defDvoaPct: 0.0,
        totalDvoaPct: 0.0,
        epaRank: 1,
        passEpaRank: 1,
        rushEpaRank: 1,
        offDvoaRank: 1,
        defDvoaRank: 1,
        totalDvoaRank: 1,
        ptsPerGame: 0,
        ptsAllowedPerGame: 0,
        passYpg: 0,
        rushYpg: 0,
        ydsPerPlay: 0,
        turnoverMargin: 0,
      };
    }

    const tPlayers = playersByTeam.get(ts.team.id) || [];
    const qb1 = tPlayers.find((p) => p.player.pos === 'QB' && p.att > 0);
    const rb1 = tPlayers.find((p) => p.player.pos === 'RB' && p.rushAtt > 0);

    const sacksAllowedPerG = ts.sacksAllowed / gp;
    const giveawaysPerG = ts.giveaways / gp;
    const takeawaysPerG = ts.takeaways / gp;
    const defSacksPerG = ts.defSacks / gp;
    const toMarginPerG = ts.turnoverMargin / gp;

    const qbYpaDelta = qb1 ? qb1.ypa - 7.15 : (ts.team.off - 76) * 0.04;
    const qbIntPerG = qb1 ? qb1.passInt / gp : 0.75;
    const qbTdPerG = qb1 ? qb1.passTd / gp : 1.5;

    const rawPassEpa =
      (ts.passYpg - avgPassYpg) * 0.0024 +
      qbYpaDelta * 0.068 +
      (qbTdPerG - 1.5) * 0.048 -
      (qbIntPerG - 0.72) * 0.078 -
      (sacksAllowedPerG - 2.3) * 0.022 +
      (ts.thirdDownPct - avg3rd) * 0.0065;
    const passEpaPerPlay = roundTo(clampNum(rawPassEpa, -0.35, 0.38, 0), 2, 0);

    const rbYpcDelta = rb1 ? rb1.ypc - 4.25 : (ts.team.off - 76) * 0.03;
    const rushFumPerG = tPlayers.reduce((s, p) => s + p.fum, 0) / gp;
    const rawRushEpa =
      (ts.rushYpg - avgRushYpg) * 0.0022 +
      rbYpcDelta * 0.072 +
      (ts.redZoneTdPct - avgRz) * 0.0025 -
      Math.max(0, rushFumPerG - 0.45) * 0.055;
    const rushEpaPerPlay = roundTo(clampNum(rawRushEpa, -0.28, 0.26, 0), 2, 0);

    const rawEpa =
      passEpaPerPlay * 0.58 +
      rushEpaPerPlay * 0.36 +
      (ts.ptsPerGame - avgPts) * 0.0045 +
      toMarginPerG * 0.022;
    const epaPerPlay = roundTo(clampNum(rawEpa, -0.32, 0.34, 0), 2, 0);

    // Offensive DVOA % (positive = above league average)
    const rawOffDvoa =
      (ts.ptsPerGame - avgPts) * 1.95 +
      (ts.ydsPerPlay - avgYpp) * 11.5 +
      (ts.thirdDownPct - avg3rd) * 0.85 +
      (ts.redZoneTdPct - avgRz) * 0.42 -
      (giveawaysPerG - avgGiveawaysPerG) * 6.8;
    const offDvoaPct = roundTo(clampNum(rawOffDvoa, -36.0, 42.0, 0), 1, 0);

    // Defensive DVOA % (NEGATIVE = better defense, standard NFL DVOA convention)
    const rawDefDvoa =
      (ts.ptsAllowedPerGame - avgPtsAllowed) * 1.95 +
      (ts.passYpgAllowed - avgPassYpgAllowed) * 0.16 +
      (ts.rushYpgAllowed - avgRushYpgAllowed) * 0.19 -
      (defSacksPerG - avgSacksPerG) * 3.8 -
      (takeawaysPerG - avgTakeawaysPerG) * 6.4;
    const defDvoaPct = roundTo(clampNum(rawDefDvoa, -34.0, 36.0, 0), 1, 0);

    const totalDvoaPct = roundTo(clampNum(offDvoaPct - defDvoaPct, -65.0, 68.0, 0), 1, 0);

    return {
      teamId: ts.team.id,
      team: ts.team,
      isUserTeam: ts.isUserTeam,
      gp,
      wins: ts.team.wins || 0,
      losses: ts.team.losses || 0,
      ties: ts.team.ties || 0,
      epaPerPlay,
      passEpaPerPlay,
      rushEpaPerPlay,
      offDvoaPct,
      defDvoaPct,
      totalDvoaPct,
      epaRank: 1,
      passEpaRank: 1,
      rushEpaRank: 1,
      offDvoaRank: 1,
      defDvoaRank: 1,
      totalDvoaRank: 1,
      ptsPerGame: ts.ptsPerGame,
      ptsAllowedPerGame: ts.ptsAllowedPerGame,
      passYpg: ts.passYpg,
      rushYpg: ts.rushYpg,
      ydsPerPlay: ts.ydsPerPlay,
      turnoverMargin: ts.turnoverMargin,
    };
  });

  // Assign deterministic 1..32 league ranks across all 6 team advanced metrics
  const assignTeamRanks = (
    sorted: TeamAdvancedAnalytics[],
    setter: (item: TeamAdvancedAnalytics, rank: number) => void
  ) => {
    sorted.forEach((item, idx) => setter(item, idx + 1));
  };

  assignTeamRanks(
    [...teams].sort(
      (a, b) => b.epaPerPlay - a.epaPerPlay || b.team.off - a.team.off || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.epaRank = r;
    }
  );
  assignTeamRanks(
    [...teams].sort(
      (a, b) =>
        b.passEpaPerPlay - a.passEpaPerPlay || b.team.off - a.team.off || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.passEpaRank = r;
    }
  );
  assignTeamRanks(
    [...teams].sort(
      (a, b) =>
        b.rushEpaPerPlay - a.rushEpaPerPlay || b.team.off - a.team.off || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.rushEpaRank = r;
    }
  );
  assignTeamRanks(
    [...teams].sort(
      (a, b) => b.offDvoaPct - a.offDvoaPct || b.team.off - a.team.off || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.offDvoaRank = r;
    }
  );
  // Lower / more negative Def DVOA = better defense (#1)
  assignTeamRanks(
    [...teams].sort(
      (a, b) => a.defDvoaPct - b.defDvoaPct || b.team.def - a.team.def || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.defDvoaRank = r;
    }
  );
  assignTeamRanks(
    [...teams].sort(
      (a, b) => b.totalDvoaPct - a.totalDvoaPct || b.team.ovr - a.team.ovr || a.teamId.localeCompare(b.teamId)
    ),
    (t, r) => {
      t.totalDvoaRank = r;
    }
  );

  const teamById: Record<string, TeamAdvancedAnalytics> = {};
  for (const t of teams) {
    teamById[t.teamId] = t;
  }

  // Compute Player GVA Grades (0-99 scale; clean 65.0 baseline fallback when gp === 0)
  const rawPlayers: PlayerGvaAnalytics[] = allPlayers.map((entry) => {
    const p = entry.player;
    const fitScore = clampNum(p.schemeFit ?? 76, 55, 99, 76);

    if (entry.gp <= 0) {
      const baseline = 65.0;
      return {
        playerId: p.id,
        player: p,
        team: entry.team,
        isUserTeam: entry.isUserTeam,
        isStarter: entry.isStarter,
        gp: 0,
        gvaGrade: baseline,
        tier: getGvaTierInfo(baseline),
        posRank: 1,
        posTotal: 1,
        productionScore: baseline,
        efficiencyScore: baseline,
        schemeFitScore: roundTo(fitScore, 1, 75),
        keyStatSnippet: buildKeyStatSnippet(entry),
        stats: entry,
      };
    }

    const { prod, eff } = computeRawPositionalProductionAndEfficiency(entry);
    const prodClamped = clampNum(prod, 34, 99, 65);
    const effClamped = clampNum(eff, 34, 99, 65);
    const ovrBaseline = clampNum(p.ovr, 45, 99, 74);
    const schemeNormalized = clampNum(52 + (fitScore - 60) * 1.05, 50, 96, 72);

    // Subtle deterministic season form swing + morale/fatigue nuance so real breakouts & slumps occur
    const formSwing = seededSignedUnit(`gva_${state.seasonYear}_${p.id}`) * 5.2;
    const moraleAdj = clampNum(((p.morale ?? 78) - 75) * 0.12, -3.5, 3.0, 0);
    const teamAnalytics = teamById[entry.team.id];
    const teamContextAdj = teamAnalytics
      ? clampNum(
          p.unit === 'DEF'
            ? -teamAnalytics.defDvoaPct * 0.08
            : p.unit === 'OFF'
            ? teamAnalytics.offDvoaPct * 0.08
            : 0,
          -3.0,
          3.0,
          0
        )
      : 0;

    const rawGva =
      prodClamped * 0.34 +
      effClamped * 0.24 +
      ovrBaseline * 0.3 +
      schemeNormalized * 0.12 +
      formSwing +
      moraleAdj +
      teamContextAdj;

    const gvaGrade = roundTo(clampNum(rawGva, 38.0, 98.8, 65.0), 1, 65.0);

    return {
      playerId: p.id,
      player: p,
      team: entry.team,
      isUserTeam: entry.isUserTeam,
      isStarter: entry.isStarter,
      gp: entry.gp,
      gvaGrade,
      tier: getGvaTierInfo(gvaGrade),
      posRank: 1,
      posTotal: 1,
      productionScore: roundTo(prodClamped, 1, 65),
      efficiencyScore: roundTo(effClamped, 1, 65),
      schemeFitScore: roundTo(fitScore, 1, 75),
      keyStatSnippet: buildKeyStatSnippet(entry),
      stats: entry,
    };
  });

  // Assign positional GVA ranks (among active players first, then baseline players)
  const byPos = new Map<string, PlayerGvaAnalytics[]>();
  for (const pl of rawPlayers) {
    const arr = byPos.get(pl.player.pos) || [];
    arr.push(pl);
    byPos.set(pl.player.pos, arr);
  }
  byPos.forEach((group) => {
    group.sort(
      (a, b) =>
        (b.gp > 0 ? 1 : 0) - (a.gp > 0 ? 1 : 0) ||
        b.gvaGrade - a.gvaGrade ||
        b.player.ovr - a.player.ovr ||
        a.playerId.localeCompare(b.playerId)
    );
    const total = group.length;
    group.forEach((item, idx) => {
      item.posRank = idx + 1;
      item.posTotal = total;
    });
  });

  const playerById: Record<string, PlayerGvaAnalytics> = {};
  for (const pl of rawPlayers) {
    playerById[pl.playerId] = pl;
  }

  return {
    seasonYear: state.seasonYear,
    week: state.week,
    isPreKickoffZeroGames,
    teams,
    teamById,
    players: rawPlayers,
    playerById,
  };
}

/**
 * Convenience lookup for a single user or league player (returns clean 65.0 fallback if not found,
 * such as a free agent who hasn't played yet).
 */
export function computeStandalonePlayerGvaFallback(player: Player): {
  gvaGrade: number;
  tier: GvaTierInfo;
} {
  const grade = roundTo(clampNum(65.0 + (player.ovr - 74) * 0.72, 45.0, 94.0, 65.0), 1, 65.0);
  return { gvaGrade: grade, tier: getGvaTierInfo(grade) };
}

/**
 * Scenario 1 Detector (`analytics_move_on`):
 * v7.7.10: Gated strictly to Regular Season Week 4+ with >= 3 games played and a genuinely
 * non-zero flagged unit EPA/DVOA metric so early-season 0.00 noise never triggers briefings.
 * Triggered if a user starter has GVA < 63.0 OR drags down a bottom-10 unit DVOA/EPA rank (rank >= 23).
 */
export function findAnalyticsMoveOnCandidate(
  state: LeagueState,
  precomputed?: LeagueAdvancedAnalyticsReport
): AnalyticsMoveOnCandidate | null {
  if (state.phase !== 'Regular Season') return null;
  const effectiveWeek = Math.max(1, Math.round(state.week || 1));
  if (effectiveWeek < ANALYTICS_BRIEFING_MIN_WEEK) return null;
  const report = precomputed || buildLeagueAdvancedAnalytics(state);
  const userTeam = report.teamById[state.userTeamId];
  if (!userTeam || userTeam.gp < ANALYTICS_BRIEFING_MIN_GAMES_PLAYED) return null;

  const userStarters = report.players
    .filter((pl) => pl.isUserTeam && pl.isStarter && pl.gp > 0 && pl.player.injuryWeeks === 0)
    .sort((a, b) => a.gvaGrade - b.gvaGrade || a.player.ovr - b.player.ovr);

  if (userStarters.length === 0) return null;

  const lowestStarter = userStarters[0];
  const hasBottom10Off = userTeam.offDvoaRank >= 23 || userTeam.passEpaRank >= 23 || userTeam.rushEpaRank >= 23;
  const hasBottom10Def = userTeam.defDvoaRank >= 23;

  // Prefer a starter literally under 63.0 GVA
  let chosen: PlayerGvaAnalytics | null = lowestStarter.gvaGrade < 63.0 ? lowestStarter : null;
  let reasonTag: 'LOW_GVA_STARTER' | 'BOTTOM_10_UNIT_DRAG' = 'LOW_GVA_STARTER';

  if (!chosen && (hasBottom10Off || hasBottom10Def)) {
    const unitPool = userStarters.filter((pl) => {
      if (hasBottom10Off && pl.player.unit === 'OFF') return true;
      if (hasBottom10Def && pl.player.unit === 'DEF') return true;
      return false;
    });
    const drag = unitPool[0] || lowestStarter;
    if (drag && drag.gvaGrade < 72.0) {
      chosen = drag;
      reasonTag = 'BOTTOM_10_UNIT_DRAG';
    }
  }

  if (!chosen) return null;

  const pos = chosen.player.pos;
  let unitLabel = 'Total Offense';
  let unitRank = userTeam.offDvoaRank;
  let unitMetricValue = userTeam.offDvoaPct;
  let minNonZeroAbs = 0.05;
  let unitMetricSummary = `${formatOrdinalRank(userTeam.offDvoaRank)} Off DVOA (${formatSignedPct(userTeam.offDvoaPct)})`;

  if (pos === 'QB' || pos === 'WR' || pos === 'TE') {
    unitLabel = 'Passing Offense';
    unitRank = userTeam.passEpaRank;
    unitMetricValue = userTeam.passEpaPerPlay;
    minNonZeroAbs = 0.005;
    unitMetricSummary = `${formatOrdinalRank(userTeam.passEpaRank)} Pass EPA/Play (${formatSignedEpa(userTeam.passEpaPerPlay)})`;
  } else if (pos === 'RB' || pos === 'OL') {
    unitLabel = 'Ground & Trench Unit';
    unitRank = userTeam.rushEpaRank;
    unitMetricValue = userTeam.rushEpaPerPlay;
    minNonZeroAbs = 0.005;
    unitMetricSummary = `${formatOrdinalRank(userTeam.rushEpaRank)} Rush EPA/Play (${formatSignedEpa(userTeam.rushEpaPerPlay)})`;
  } else if (chosen.player.unit === 'DEF') {
    unitLabel = 'Defense';
    unitRank = userTeam.defDvoaRank;
    unitMetricValue = userTeam.defDvoaPct;
    minNonZeroAbs = 0.05;
    unitMetricSummary = `${formatOrdinalRank(userTeam.defDvoaRank)} Def DVOA (${formatSignedPct(userTeam.defDvoaPct)})`;
  }

  // Require the flagged team metric (EPA/Play or Unit DVOA) to be genuinely non-zero
  if (!Number.isFinite(unitMetricValue) || Math.abs(unitMetricValue) < minNonZeroAbs) {
    const fallbackMetric =
      chosen.player.unit === 'DEF' ? userTeam.defDvoaPct : userTeam.offDvoaPct;
    if (!Number.isFinite(fallbackMetric) || Math.abs(fallbackMetric) < 0.05) {
      return null;
    }
    unitLabel = chosen.player.unit === 'DEF' ? 'Defense' : 'Total Offense';
    unitRank = chosen.player.unit === 'DEF' ? userTeam.defDvoaRank : userTeam.offDvoaRank;
    unitMetricValue = fallbackMetric;
    unitMetricSummary =
      chosen.player.unit === 'DEF'
        ? `${formatOrdinalRank(userTeam.defDvoaRank)} Def DVOA (${formatSignedPct(userTeam.defDvoaPct)})`
        : `${formatOrdinalRank(userTeam.offDvoaRank)} Off DVOA (${formatSignedPct(userTeam.offDvoaPct)})`;
  }

  const speakerRole: 'gm' | 'hc' =
    reasonTag === 'LOW_GVA_STARTER' && (state.week % 2 === 1) ? 'gm' : 'hc';

  return {
    player: chosen.player,
    gva: chosen,
    speakerRole,
    unitLabel,
    unitRank,
    unitMetricValue,
    unitMetricSummary,
    reasonTag,
  };
}

/**
 * Scenario 2 Detector (`analytics_target_upgrade`):
 * v7.7.10: Gated strictly to Regular Season Week 4+ with >= 3 games played and a genuinely
 * non-zero flagged unit EPA/DVOA metric.
 * Triggered when the user team has a glaring unit weakness (bottom-12 Pass/Rush EPA or
 * Off/Def DVOA -> rank >= 21) AND a realistic high-GVA target exists on another club or Free Agency.
 */
export function findAnalyticsUpgradeTarget(
  state: LeagueState,
  precomputed?: LeagueAdvancedAnalyticsReport
): AnalyticsUpgradeTargetCandidate | null {
  if (state.phase !== 'Regular Season') return null;
  const effectiveWeek = Math.max(1, Math.round(state.week || 1));
  if (effectiveWeek < ANALYTICS_BRIEFING_MIN_WEEK) return null;
  const report = precomputed || buildLeagueAdvancedAnalytics(state);
  const userTeam = report.teamById[state.userTeamId];
  if (!userTeam || userTeam.gp < ANALYTICS_BRIEFING_MIN_GAMES_PLAYED) return null;

  // Identify glaring bottom-12 unit weakness (rank >= 21) with genuinely non-zero metric
  const rawWeaknesses: {
    unitLabel: string;
    rank: number;
    metricValue: number;
    minAbsThreshold: number;
    metricSummary: string;
    positions: Player['pos'][];
  }[] = [
    {
      unitLabel: 'Passing Attack',
      rank: userTeam.passEpaRank,
      metricValue: userTeam.passEpaPerPlay,
      minAbsThreshold: 0.005,
      metricSummary: `${formatOrdinalRank(userTeam.passEpaRank)} Pass EPA/Play (${formatSignedEpa(userTeam.passEpaPerPlay)})`,
      positions: ['WR', 'TE', 'QB'],
    },
    {
      unitLabel: 'Run Game & Trenches',
      rank: userTeam.rushEpaRank,
      metricValue: userTeam.rushEpaPerPlay,
      minAbsThreshold: 0.005,
      metricSummary: `${formatOrdinalRank(userTeam.rushEpaRank)} Rush EPA/Play (${formatSignedEpa(userTeam.rushEpaPerPlay)})`,
      positions: ['OL', 'RB'],
    },
    {
      unitLabel: 'Defensive Unit',
      rank: userTeam.defDvoaRank,
      metricValue: userTeam.defDvoaPct,
      minAbsThreshold: 0.05,
      metricSummary: `${formatOrdinalRank(userTeam.defDvoaRank)} Def DVOA (${formatSignedPct(userTeam.defDvoaPct)})`,
      positions: ['CB', 'DL', 'LB', 'S'],
    },
    {
      unitLabel: 'Offensive Efficiency',
      rank: userTeam.offDvoaRank,
      metricValue: userTeam.offDvoaPct,
      minAbsThreshold: 0.05,
      metricSummary: `${formatOrdinalRank(userTeam.offDvoaRank)} Off DVOA (${formatSignedPct(userTeam.offDvoaPct)})`,
      positions: ['WR', 'OL', 'TE', 'RB'],
    },
  ];
  const weaknessCandidates = rawWeaknesses
    .filter(
      (w) =>
        w.rank >= 21 &&
        Number.isFinite(w.metricValue) &&
        Math.abs(w.metricValue) >= w.minAbsThreshold
    )
    .sort((a, b) => b.rank - a.rank);

  if (weaknessCandidates.length === 0) return null;
  const worstWeakness = weaknessCandidates[0];

  // Find weakest user starter among those positions
  const userStartersInWeakness = report.players
    .filter(
      (pl) =>
        pl.isUserTeam &&
        pl.isStarter &&
        worstWeakness.positions.includes(pl.player.pos)
    )
    .sort((a, b) => a.gvaGrade - b.gvaGrade || a.player.ovr - b.player.ovr);

  const weakestStarter = userStartersInWeakness[0];
  const targetPos: Player['pos'] = weakestStarter?.player.pos || worstWeakness.positions[0];

  // Search rival clubs for realistic high-GVA target (GVA >= 78.0, ideally on a sub-.550 or tradeable club)
  const rivalCandidates = report.players
    .filter(
      (pl) =>
        !pl.isUserTeam &&
        pl.player.pos === targetPos &&
        pl.gp > 0 &&
        pl.gvaGrade >= 78.0 &&
        pl.player.injuryWeeks === 0
    )
    .sort((a, b) => {
      // Prefer strong GVA on non-contender / tradeable roster first
      const aTradeable = a.team.losses >= a.team.wins ? 1 : 0;
      const bTradeable = b.team.losses >= b.team.wins ? 1 : 0;
      return bTradeable - aTradeable || b.gvaGrade - a.gvaGrade;
    });

  if (rivalCandidates.length > 0) {
    const pick = rivalCandidates[0];
    return {
      targetPlayer: pick.player,
      targetGvaGrade: pick.gvaGrade,
      targetGvaTier: pick.tier,
      isFreeAgent: false,
      sourceTeamId: pick.team.id,
      sourceTeamAbbr: pick.team.abbr,
      sourceClubLabel: `${pick.team.city} ${pick.team.name}`,
      weakUnitLabel: worstWeakness.unitLabel,
      weakUnitRank: worstWeakness.rank,
      weakUnitMetricValue: worstWeakness.metricValue,
      weakUnitMetricSummary: worstWeakness.metricSummary,
      weakPosGroup: targetPos,
      currentStarterName: weakestStarter?.player.name || 'our current starter',
      currentStarterGva: weakestStarter?.gvaGrade ?? 65.0,
    };
  }

  // Fallback: check Free Agency pool for a high-projection target at the needed position
  const faMatches = (state.proceduralFreeAgentPool || [])
    .filter((fa: Player) => worstWeakness.positions.includes(fa.pos) && (fa.injuryWeeks || 0) === 0)
    .sort((a: Player, b: Player) => b.ovr - a.ovr);

  if (faMatches.length > 0) {
    const fa = faMatches[0];
    const faGva = computeStandalonePlayerGvaFallback(fa);
    if (faGva.gvaGrade >= 70.0) {
      return {
        targetPlayer: fa,
        targetGvaGrade: faGva.gvaGrade,
        targetGvaTier: faGva.tier,
        isFreeAgent: true,
        sourceTeamId: null,
        sourceTeamAbbr: 'FA',
        sourceClubLabel: 'Open Free Agency',
        weakUnitLabel: worstWeakness.unitLabel,
        weakUnitRank: worstWeakness.rank,
        weakUnitMetricValue: worstWeakness.metricValue,
        weakUnitMetricSummary: worstWeakness.metricSummary,
        weakPosGroup: fa.pos,
        currentStarterName: weakestStarter?.player.name || 'our current starter',
        currentStarterGva: weakestStarter?.gvaGrade ?? 65.0,
      };
    }
  }

  return null;
}
