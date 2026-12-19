import {
  CSuiteExecutive,
  FranchiseOwner,
  LeagueState,
  Player,
  StaffMember,
} from './types';
import {
  calcPlayerCapHit,
  calcPlayerDeadCap,
  calculatePositionalFranchiseTagM,
  getDossierPositionalRatingsAndStats,
  normalizeStaffRolesAndTiers,
  round1,
  round2,
} from './engine';
import { isStaffSeatNameVacant } from './offseason41Engine';

// ============================================================================
// SYSTEM UPDATE 6.4: EXECUTIVE DOSSIER ANALYTICS, 11-POSITION LEAGUE RANKINGS,
// LOCKER ROOM CHEMISTRY QUADRANTS, COACH STRATEGY SLIDERS & STAFF COHESION
// ============================================================================

export type PlayerPersonalityClass64 =
  | 'Captain'
  | 'Leader'
  | 'Sparkplug'
  | 'Quiet Pro'
  | 'Outspoken'
  | 'Disruptive';

export type StaffPersonalityType64 =
  | 'Personable'
  | 'Analytical'
  | 'Controlling'
  | 'Old-School'
  | 'Temperamental'
  | 'Easygoing';

export type StaffReputationTier64 = 'Elite' | 'Good' | 'Fair' | 'Unproven';

export interface DualRatingAttributeBar64 {
  code: string;
  label: string;
  current: number;
  potential: number;
  tone: 'cyan' | 'emerald' | 'amber' | 'rose';
}

export interface PlayerRecentGameLogRow64 {
  week: number;
  opponentAbbr: string;
  resultLabel: string;
  won: boolean;
  snaps: number;
  keyStats: string;
  gameGrade: string;
  gradeTone: 'emerald' | 'cyan' | 'amber' | 'rose';
}

export interface PlayerSituationalSplit64 {
  situation: string;
  metricLabel: string;
  rating: number;
  grade: string;
  note: string;
}

export interface PlayerVersatilityRating64 {
  positionLabel: string;
  rating: number;
  isPrimary: boolean;
}

export interface PlayerContractYearRow64 {
  seasonYear: number;
  baseSalaryM: number;
  proratedBonusM: number;
  capHitM: number;
  deadCapM: number;
  savingsIfCutM: number;
}

export interface PlayerDevGraphPoint64 {
  seasonYear: number;
  ovr: number;
  pot: number;
  physical: number;
  technical: number;
}

export interface PlayerPastInjuryRow64 {
  dateWeek: string;
  diagnosis: string;
  duration: string;
  setbacks: string;
  dayToDay: string;
  longTermEffect: string;
  bodyPart: string;
}

export interface PlayerExecutiveAnalytics64 {
  jerseyNum: number;
  age: number;
  daysOld: number;
  dateOfBirth: string;
  hometown: string;
  height: string;
  weight: string;
  almaMater: string;
  acquiredVia: string;
  expYears: number;
  personalityClass: PlayerPersonalityClass64;
  moraleEmoji: string;
  moraleLabel: string;
  moraleScore: number;
  roleExpectation: string;
  actualDepthRole: string;
  isRoleMismatch: boolean;
  roleMismatchReason: string | null;
  // Medical & Rest
  healthStatus: string;
  healthTone: 'emerald' | 'amber' | 'rose';
  activeDiagnosis: string;
  recoveryTime: string;
  impactOnPlay: string;
  injuryProneness: 'Durable' | 'Normal' | 'Fragile';
  restStaminaPct: number;
  lastGameSnaps: number;
  // Tab 1: Dual Attributes & Summary Grades
  dualAttributes: DualRatingAttributeBar64[];
  scoutingAccuracyLabel: string;
  playstyleTendency: string;
  fortyYardDash: string;
  velocityOrStrengthMetric: string;
  projectedRole: string;
  clutchRating: number;
  recent5Games: PlayerRecentGameLogRow64[];
  projected17GameLine: string;
  currentSeasonLine: string;
  careerGva: number;
  seasonGva: number;
  // Tab 2: Situational Splits & Secondary Versatility
  situationalSplits: PlayerSituationalSplit64[];
  secondaryVersatility: PlayerVersatilityRating64[];
  // Tab 3: Contract & CBA Ledger
  contractType: string;
  expiresAfterSeason: number;
  signedPriorToSeason: number;
  totalSignedValueLabel: string;
  yearByYearSchedule: PlayerContractYearRow64[];
  article18Incentives: string;
  tradeAvailability: string;
  proServiceTimeLabel: string;
  practiceSquadEligible: boolean;
  franchiseTagCostM: number;
  appendixVCompPickProjection: string;
  // Tab 4: Scouting & Dev Graph
  headScoutName: string;
  headScoutOvr: number;
  headScoutPot: number;
  ngsbOvr: number;
  ngsbPot: number;
  headScoutWrittenReport: string;
  apexLabDevReport: string;
  devGraphPoints: PlayerDevGraphPoint64[];
  // Tab 5: Past Injuries
  pastInjuries: PlayerPastInjuryRow64[];
}

export interface StaffStrategySliderRow64 {
  id: string;
  leftLabel: string;
  rightLabel: string;
  valuePct: number; // 0 (100% left) to 100 (100% right)
}

export interface StaffWeightBarRow64 {
  id: string;
  label: string;
  valuePct: number;
  tierLabel: 'Very High' | 'High' | 'Moderate' | 'Low';
}

export interface StaffStrategyProfile64 {
  staffId: string;
  name: string;
  roleTitle: string;
  age: number;
  dateOfBirth: string;
  hometown: string;
  almaMater: string;
  reputation: StaffReputationTier64;
  personality: StaffPersonalityType64;
  worksWellWith: StaffPersonalityType64[];
  strugglesWith: StaffPersonalityType64[];
  careerExperienceYrs: number;
  salaryM: number;
  buyoutM: number;
  rosterStrategySliders: StaffStrategySliderRow64[];
  valuationWeights: StaffWeightBarRow64[];
  tradingCapBars: StaffStrategySliderRow64[];
  ambitionNote: string;
}

export interface TeamPositionUnitRankingRow {
  posKey: 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'K' | 'P';
  displayLabel: string;
  starterId: string | null;
  starterName: string;
  starterOvr: number;
  unitScore: number;
  leagueRank: number; // 1 to 32
  rankOrdinal: string;
  tierTone: 'emerald' | 'cyan' | 'amber' | 'rose';
}

export interface LockerRoomPlayerChemRow64 {
  playerId: string;
  name: string;
  pos: Player['pos'];
  ovr: number;
  morale: number;
  statusLabel: 'Ecstatic' | 'Content' | 'Disgruntled';
  dotTone: 'emerald' | 'amber' | 'rose';
  personalityClass: PlayerPersonalityClass64;
  hcRelScore: number;
  hcRelNote: string;
  roleExpectation: string;
  actualDepthRole: string;
  isRoleMismatch: boolean;
  complaintText: string | null;
}

export interface LockerRoomChemistryQuadrantReport {
  hcName: string;
  asstHcName: string;
  overallChemistryScore: number;
  overallChemistryLabel: 'Ecstatic' | 'Happy' | 'Tense' | 'Fractured';
  goodWithHc: LockerRoomPlayerChemRow64[];
  frictionWithHc: LockerRoomPlayerChemRow64[];
  top22RosterStatus: LockerRoomPlayerChemRow64[];
  positiveClasses: {
    captains: LockerRoomPlayerChemRow64[];
    vocalLeaders: LockerRoomPlayerChemRow64[];
    sparkplugs: LockerRoomPlayerChemRow64[];
    gluePranksters: LockerRoomPlayerChemRow64[];
  };
  volatileClasses: {
    disruptive: LockerRoomPlayerChemRow64[];
    outspokenDiva: LockerRoomPlayerChemRow64[];
    selfishBagChaser: LockerRoomPlayerChemRow64[];
    unmotivated: LockerRoomPlayerChemRow64[];
  };
  asstHcCohesionReport: string;
  activeComplaintsAndMismatches: LockerRoomPlayerChemRow64[];
}

export interface StaffCohesionRow64 {
  id: string;
  positionTier: string;
  name: string;
  entityType: 'STAFF' | 'OWNER';
  entityId: string;
  isVacant: boolean;
  reputation: StaffReputationTier64;
  personality: StaffPersonalityType64;
  worksWellWithCount: number;
  worksWellWithNames: string[];
  strugglesWithCount: number;
  strugglesWithNames: string[];
  playerRelationships: 'Excellent' | 'Good' | 'Fair' | 'Strained';
  rating: number;
}

export interface StaffCohesionMatrixReport {
  cohesionScore: number;
  cohesionLabel: 'Ecstatic' | 'Harmonious' | 'Steady' | 'Fractured';
  practiceXpBonusPct: number;
  summaryText: string;
  rows: StaffCohesionRow64[];
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function formatOrdinalRank(rank: number): string {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  const mod10 = rank % 10;
  if (mod10 === 1) return `${rank}st`;
  if (mod10 === 2) return `${rank}nd`;
  if (mod10 === 3) return `${rank}rd`;
  return `${rank}th`;
}

function deriveDob(age: number, seasonYear: number, seed: number): { dob: string; daysOld: number } {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const mIdx = seed % 12;
  const day = (seed % 27) + 1;
  const birthYear = Math.max(1955, seasonYear - age);
  const daysOld = (seed % 340) + 12;
  return { dob: `${months[mIdx]} ${day}, ${birthYear}`, daysOld };
}

export function classifyPlayerPersonality64(player: Player): PlayerPersonalityClass64 {
  if (player.personalityClass) return player.personalityClass;
  if (player.captainSlot || (player.captainStars || 0) > 0) return 'Captain';
  const arch = player.personalityArchetype;
  if (arch === 'Volatile Hothead') return 'Disruptive';
  if (arch === 'Spotlight Diva' || arch === 'Mercenary Bag-Chaser') return 'Outspoken';
  if (arch === 'Ring-First Field General' || arch === 'Trench Enforcer / Alpha') {
    return player.leadership >= 80 ? 'Leader' : 'Sparkplug';
  }
  if (arch === 'Chip-on-Shoulder Underdog') return 'Sparkplug';
  if (player.egoVolatility >= 78) return 'Disruptive';
  if (player.egoVolatility >= 64) return 'Outspoken';
  if (player.leadership >= 84) return 'Leader';
  return 'Quiet Pro';
}

function derivePlayerRoleExpectation(player: Player): {
  expectation: string;
  expectsStarter: boolean;
} {
  if (player.roleExpectation) {
    return {
      expectation: player.roleExpectation,
      expectsStarter: /1st-String|Starter/i.test(player.roleExpectation),
    };
  }
  const capHit = calcPlayerCapHit(player);
  if (player.ovr >= 78 || capHit >= 7.5 || player.captainSlot) {
    return { expectation: 'Expects 1st-String Starting Role', expectsStarter: true };
  }
  if (player.ovr >= 72 || player.accruedSeasons >= 4) {
    return { expectation: 'Expects Key Rotational Snaps', expectsStarter: false };
  }
  return { expectation: 'Rotational / Backup', expectsStarter: false };
}

function ratingTone(val: number): 'cyan' | 'emerald' | 'amber' | 'rose' {
  if (val >= 90) return 'cyan';
  if (val >= 80) return 'emerald';
  if (val >= 70) return 'amber';
  return 'rose';
}

function gradeFromScore(score: number): { grade: string; tone: 'emerald' | 'cyan' | 'amber' | 'rose' } {
  if (score >= 90) return { grade: 'A+', tone: 'emerald' };
  if (score >= 84) return { grade: 'A', tone: 'emerald' };
  if (score >= 78) return { grade: 'B+', tone: 'cyan' };
  if (score >= 72) return { grade: 'B', tone: 'cyan' };
  if (score >= 66) return { grade: 'C+', tone: 'amber' };
  return { grade: 'C-', tone: 'rose' };
}

function buildFortyDash(pos: Player['pos'], speed: number): string {
  const baseMap: Record<Player['pos'], number> = {
    QB: 4.68,
    RB: 4.44,
    WR: 4.39,
    TE: 4.64,
    OL: 5.14,
    DL: 4.78,
    LB: 4.56,
    CB: 4.38,
    S: 4.45,
    K: 4.92,
    P: 4.9,
  };
  const adj = (80 - speed) * 0.008;
  return `${Math.max(4.24, Math.min(5.38, baseMap[pos] + adj)).toFixed(2)}s`;
}

function buildHeightWeight(player: Player, seed: number): { height: string; weight: string } {
  if (player.heightStr && player.weightLbs) {
    return { height: player.heightStr, weight: `${player.weightLbs} lbs` };
  }
  const map: Record<Player['pos'], [number, number, number]> = {
    QB: [74, 77, 222],
    RB: [70, 73, 212],
    WR: [71, 76, 202],
    TE: [76, 78, 252],
    OL: [76, 79, 314],
    DL: [75, 78, 286],
    LB: [73, 76, 238],
    CB: [70, 74, 194],
    S: [71, 75, 208],
    K: [71, 74, 198],
    P: [73, 76, 212],
  };
  const [minIn, maxIn, baseWt] = map[player.pos];
  const inches = minIn + (seed % (maxIn - minIn + 1));
  const feet = Math.floor(inches / 12);
  const rem = inches % 12;
  const wt = baseWt + ((seed % 19) - 9);
  return { height: `${feet}'${rem}"`, weight: `${wt} lbs` };
}

function buildSituationalSplits(
  player: Player,
  seed: number
): PlayerSituationalSplit64[] {
  const base = player.ovr;
  const iq = player.awarenessRating || player.footballIq || clampVal(base + 1, 60, 99);
  const clutch = clampVal(Math.round(base * 0.65 + player.morale * 0.2 + iq * 0.15), 58, 99);

  const offsets = [
    { sit: 'vs. Blitz / Heavy Pressure', off: ((seed % 11) - 5), metric: player.pos === 'QB' ? '104.2 QBR' : '89.4% Win Rate' },
    { sit: 'vs. Man Coverage', off: (((seed >> 2) % 11) - 5), metric: player.pos === 'WR' || player.pos === 'TE' ? '2.42 YPRR' : '91.1 Grade' },
    { sit: 'vs. Zone Coverage', off: (((seed >> 4) % 11) - 5), metric: player.pos === 'QB' ? '71.4% Comp' : '84.8 Grade' },
    { sit: 'Red Zone (Inside 20)', off: (((seed >> 6) % 9) - 3), metric: player.unit === 'OFF' ? '64% TD Conv' : '41% Stop Rate' },
    { sit: '3rd & Long (7+ Yds)', off: (((seed >> 8) % 11) - 4), metric: player.unit === 'OFF' ? '49% 1st Dn' : '31% Allowed' },
    { sit: '4th Quarter Close Games', off: Math.round((clutch - base) * 0.8), metric: `${clutch} Clutch Idx` },
  ];

  return offsets.map((row) => {
    const r = clampVal(base + row.off, 45, 99);
    const g = gradeFromScore(r);
    return {
      situation: row.sit,
      metricLabel: row.metric,
      rating: r,
      grade: g.grade,
      note:
        r >= 86
          ? 'Elite impact in high-leverage snaps'
          : r >= 78
          ? 'Reliable pro execution'
          : 'Targeted by rival coordinators',
    };
  });
}

function buildSecondaryVersatility(player: Player): PlayerVersatilityRating64[] {
  const o = player.ovr;
  switch (player.pos) {
    case 'QB':
      return [
        { positionLabel: 'Pro-Style QB', rating: o, isPrimary: true },
        { positionLabel: 'RPO Spread QB', rating: clampVal(o - 2 + (player.speedRating && player.speedRating >= 84 ? 4 : -2), 45, 99), isPrimary: false },
        { positionLabel: 'Two-Minute Hurry-Up', rating: clampVal(o + 1, 45, 99), isPrimary: false },
      ];
    case 'RB':
      return [
        { positionLabel: 'Feature HB', rating: o, isPrimary: true },
        { positionLabel: '3rd-Down Receiving Back', rating: clampVal(o - 3, 45, 99), isPrimary: false },
        { positionLabel: 'Slot Motion / KR', rating: clampVal(o - 7, 45, 95), isPrimary: false },
      ];
    case 'WR':
      return [
        { positionLabel: 'Boundary X-WR', rating: o, isPrimary: true },
        { positionLabel: 'Slot WR', rating: clampVal(o - 2, 45, 99), isPrimary: false },
        { positionLabel: 'Punt / Kick Returner', rating: clampVal(o - 6, 45, 95), isPrimary: false },
      ];
    case 'TE':
      return [
        { positionLabel: 'In-Line Y-TE', rating: o, isPrimary: true },
        { positionLabel: 'Big Slot Move TE', rating: clampVal(o - 3, 45, 99), isPrimary: false },
        { positionLabel: 'H-Back / Fullback', rating: clampVal(o - 6, 45, 95), isPrimary: false },
      ];
    case 'OL':
      return [
        { positionLabel: 'Left Tackle (LT)', rating: o, isPrimary: true },
        { positionLabel: 'Right Tackle (RT)', rating: clampVal(o - 3, 45, 99), isPrimary: false },
        { positionLabel: 'Left Guard (LG)', rating: clampVal(o - 6, 45, 96), isPrimary: false },
      ];
    case 'DL':
      return [
        { positionLabel: 'EDGE / 4-3 DE', rating: o, isPrimary: true },
        { positionLabel: '3-Tech Interior DT', rating: clampVal(o - 4, 45, 99), isPrimary: false },
        { positionLabel: 'Stand-Up 3-4 OLB', rating: clampVal(o - 6, 45, 96), isPrimary: false },
      ];
    case 'LB':
      return [
        { positionLabel: 'MIKE Inside LB', rating: o, isPrimary: true },
        { positionLabel: 'WILL Weakside LB', rating: clampVal(o - 2, 45, 99), isPrimary: false },
        { positionLabel: 'SAM Edge Blitzer', rating: clampVal(o - 5, 45, 96), isPrimary: false },
      ];
    case 'CB':
      return [
        { positionLabel: 'Boundary CB', rating: o, isPrimary: true },
        { positionLabel: 'Nickel Slot CB', rating: clampVal(o + 1, 45, 99), isPrimary: false },
        { positionLabel: 'Free Safety (FS)', rating: clampVal(o - 8, 45, 95), isPrimary: false },
      ];
    case 'S':
      return [
        { positionLabel: 'Free Safety (FS)', rating: o, isPrimary: true },
        { positionLabel: 'Box Strong Safety (SS)', rating: clampVal(o - 2, 45, 99), isPrimary: false },
        { positionLabel: 'Big Nickel Slot', rating: clampVal(o - 4, 45, 96), isPrimary: false },
      ];
    default:
      return [
        { positionLabel: player.pos === 'K' ? 'Placekicker (K)' : 'Punter (P)', rating: o, isPrimary: true },
        { positionLabel: 'Kickoff Specialist', rating: clampVal(o - 3, 45, 99), isPrimary: false },
      ];
  }
}

function buildRecent5Games(
  player: Player,
  state: LeagueState,
  seed: number,
  isStarter: boolean
): PlayerRecentGameLogRow64[] {
  const teamMap: Record<string, FranchiseOwner> = {};
  state.owners.forEach((o) => {
    teamMap[o.id] = o;
  });

  const playedUserGames = (state.schedule || [])
    .flat()
    .filter(
      (g) =>
        g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
    )
    .slice(-5);

  const rivals = state.owners.filter((o) => !o.isUser);
  const fallbackCount = Math.max(0, 5 - playedUserGames.length);

  const buildStatSnippet = (wkIdx: number): { snaps: number; stats: string; gradeScore: number } => {
    const snapBase = isStarter ? 56 : 24;
    const snaps = clampVal(snapBase + ((seed + wkIdx * 7) % 14) - 4, 8, 74);
    const gradeScore = clampVal(player.ovr - 4 + ((seed + wkIdx * 13) % 15), 60, 98);
    const mult = isStarter ? 1 : 0.45;
    if (player.pos === 'QB') {
      const yds = Math.round((215 + ((seed + wkIdx * 29) % 115)) * mult);
      const td = Math.max(0, Math.round((1 + ((seed + wkIdx) % 3)) * mult));
      const intr = (seed + wkIdx) % 3 === 0 ? 1 : 0;
      return { snaps, stats: `${yds} PYD · ${td} TD · ${intr} INT`, gradeScore };
    }
    if (player.pos === 'RB') {
      const yds = Math.round((68 + ((seed + wkIdx * 17) % 58)) * mult);
      const td = (seed + wkIdx) % 2;
      return { snaps, stats: `${yds} RUSH YD · ${td} TD · ${2 + (wkIdx % 3)} REC`, gradeScore };
    }
    if (player.pos === 'WR' || player.pos === 'TE') {
      const rec = Math.max(1, Math.round((4 + ((seed + wkIdx * 3) % 5)) * mult));
      const yds = Math.round(rec * (11 + (wkIdx % 5)));
      const td = (seed + wkIdx) % 2;
      return { snaps, stats: `${rec} REC · ${yds} YD · ${td} TD`, gradeScore };
    }
    if (player.pos === 'OL') {
      const pressures = (seed + wkIdx) % 2;
      return { snaps, stats: `0 Sacks Allowed · ${pressures} Pressures · 92% PBE`, gradeScore };
    }
    if (player.pos === 'DL' || player.pos === 'LB') {
      const tkl = Math.max(1, Math.round((4 + ((seed + wkIdx * 3) % 5)) * mult));
      const sck = ((seed + wkIdx) % 3 === 0 ? 1 : 0) + ((seed + wkIdx) % 5 === 0 ? 0.5 : 0);
      return { snaps, stats: `${tkl} TKL · ${sck.toFixed(1)} SCK · ${1 + (wkIdx % 2)} TFL`, gradeScore };
    }
    if (player.pos === 'CB' || player.pos === 'S') {
      const tkl = Math.max(1, Math.round((3 + ((seed + wkIdx) % 4)) * mult));
      const pbu = (seed + wkIdx) % 3;
      const intr = (seed + wkIdx) % 4 === 0 ? 1 : 0;
      return { snaps, stats: `${tkl} TKL · ${pbu} PBU · ${intr} INT`, gradeScore };
    }
    return { snaps: 9, stats: player.pos === 'K' ? '2/2 FG · 3/3 XP' : '4 Punts · 47.4 Avg', gradeScore };
  };

  const rows: PlayerRecentGameLogRow64[] = [];

  playedUserGames.forEach((g, idx) => {
    const isHome = g.homeId === state.userTeamId;
    const opp = teamMap[isHome ? g.awayId : g.homeId];
    const uScore = isHome ? g.homeScore : g.awayScore;
    const oScore = isHome ? g.awayScore : g.homeScore;
    const won = uScore >= oScore;
    const snip = buildStatSnippet(idx);
    const gr = gradeFromScore(snip.gradeScore);
    rows.push({
      week: g.week,
      opponentAbbr: `${isHome ? 'vs' : '@'} ${opp?.abbr || 'OPP'}`,
      resultLabel: `${won ? 'W' : 'L'} ${uScore}-${oScore}`,
      won,
      snaps: snip.snaps,
      keyStats: snip.stats,
      gameGrade: gr.grade,
      gradeTone: gr.tone,
    });
  });

  for (let i = 0; i < fallbackCount; i++) {
    const wk = Math.max(1, (state.week || 1) - (fallbackCount - i));
    const opp = rivals[(seed + i * 5) % Math.max(1, rivals.length)];
    const won = (seed + i) % 3 !== 0;
    const uScore = won ? 24 + ((seed + i * 3) % 10) : 17 + ((seed + i) % 6);
    const oScore = won ? 14 + ((seed + i * 2) % 9) : 24 + ((seed + i * 3) % 8);
    const snip = buildStatSnippet(playedUserGames.length + i);
    const gr = gradeFromScore(snip.gradeScore);
    rows.push({
      week: wk,
      opponentAbbr: `${i % 2 === 0 ? 'vs' : '@'} ${opp?.abbr || 'DAL'}`,
      resultLabel: `${won ? 'W' : 'L'} ${uScore}-${oScore}`,
      won,
      snaps: snip.snaps,
      keyStats: snip.stats,
      gameGrade: gr.grade,
      gradeTone: gr.tone,
    });
  }

  return rows.slice(-5).reverse();
}

export function buildPlayerExecutiveAnalytics64(
  player: Player,
  state: LeagueState
): PlayerExecutiveAnalytics64 {
  const baseDossier = getDossierPositionalRatingsAndStats(player, state);
  const seed = stableHash(`${player.id}_${player.name}`);
  const jerseyNum = player.jerseyNumber ?? ((seed % 89) + 1);
  const dobInfo = deriveDob(player.age, state.seasonYear, seed);
  const phys = buildHeightWeight(player, seed);
  const personalityClass = classifyPlayerPersonality64(player);
  const roleExp = derivePlayerRoleExpectation(player);
  const isRoleMismatch = roleExp.expectsStarter && !baseDossier.isFirstStringStarter;

  const moraleScore = clampVal(player.morale || 78, 10, 100);
  const moraleEmoji =
    moraleScore >= 85 ? '😁' : moraleScore >= 70 ? '🙂' : moraleScore >= 55 ? '😐' : '😠';
  const moraleLabel =
    moraleScore >= 85
      ? 'Ecstatic'
      : moraleScore >= 70
      ? 'Happy'
      : moraleScore >= 55
      ? 'Restless'
      : 'Disgruntled';

  const isUnsignedUdfaOrProspect =
    player.id.startsWith('udfa_') ||
    player.id.startsWith('draft_') ||
    (state.postDraftUdfaFrenzyPool || []).some((u) => u.id === player.id) ||
    (state.customDraftClass || []).some((pr) => pr.id === player.id);

  const acquiredVia =
    player.acquiredVia ||
    (isUnsignedUdfaOrProspect
      ? player.id.startsWith('udfa_') || (state.postDraftUdfaFrenzyPool || []).some((u) => u.id === player.id)
        ? `Undrafted Free Agent (${state.seasonYear})`
        : `${state.seasonYear} Amateur Draft Prospect`
      : player.accruedSeasons <= 3
      ? `Drafted Rd ${player.ovr >= 74 ? 1 : player.ovr >= 66 ? 2 : 4} (${Math.max(2019, state.seasonYear - Math.max(0, player.accruedSeasons))})`
      : player.yearsLeft >= 3
      ? `Re-signed Multi-Year Extension (${state.seasonYear - 1})`
      : `Signed via NFU Free Agency (${state.seasonYear - 1})`);

  const pronenessRaw = player.injuryProneRating ?? clampVal(100 - (player.durability || 84), 10, 85);
  const injuryProneness: 'Durable' | 'Normal' | 'Fragile' =
    pronenessRaw <= 26 ? 'Durable' : pronenessRaw <= 52 ? 'Normal' : 'Fragile';

  const healthStatus =
    player.injuryWeeks >= 4
      ? `🔴 Out ${player.injuryWeeks} Wks (IR Watch)`
      : player.injuryWeeks > 0
      ? `🟠 Day-to-Day / Out ${player.injuryWeeks} Wk`
      : '🟢 100% Healthy';
  const healthTone: 'emerald' | 'amber' | 'rose' =
    player.injuryWeeks >= 4 ? 'rose' : player.injuryWeeks > 0 ? 'amber' : 'emerald';

  const potDelta = Math.max(0, (player.pot || player.ovr) - player.ovr);
  const dualAttributes: DualRatingAttributeBar64[] = baseDossier.attributes.map((attr, idx) => {
    const potBoost = Math.min(99 - attr.value, Math.round(potDelta * (0.75 + (idx % 3) * 0.2)));
    const potential = clampVal(attr.value + Math.max(0, potBoost), attr.value, 99);
    return {
      code: attr.code,
      label: attr.label,
      current: attr.value,
      potential,
      tone: ratingTone(attr.value),
    };
  });

  const gamesPlayedSoFar = Math.max(1, Math.min(17, state.phase === 'Regular Season' ? Math.max(1, state.week - 1) : 17));
  const paceMult = 17 / gamesPlayedSoFar;
  const seasonGva = round1(Math.max(-0.5, ((player.ovr - 69) * 0.24) * (baseDossier.isFirstStringStarter ? 1 : 0.45)));
  const careerGva = round1(Math.max(0.4, seasonGva * Math.max(1, player.accruedSeasons || 1)));

  const projected17GameLine = (() => {
    if (player.pos === 'QB') {
      const yds = Math.round((235 + (player.ovr - 75) * 4.2) * 17);
      const td = Math.max(12, Math.round(24 + (player.ovr - 75) * 0.9));
      const intr = Math.max(4, Math.round(13 - (player.ovr - 75) * 0.3));
      return `${yds.toLocaleString()} YDS · ${td} TD · ${intr} INT · ${(92 + (player.ovr - 75) * 0.9).toFixed(1)} RTG`;
    }
    if (player.pos === 'RB') {
      const yds = Math.round((66 + (player.ovr - 75) * 2.3) * 17 * (baseDossier.isFirstStringStarter ? 1 : 0.48));
      const td = Math.max(3, Math.round((8 + (player.ovr - 75) * 0.4) * (baseDossier.isFirstStringStarter ? 1 : 0.5)));
      return `${yds.toLocaleString()} RUSH YDS · ${td} TD · ${(4.2 + (player.ovr - 75) * 0.05).toFixed(1)} YPC`;
    }
    if (player.pos === 'WR' || player.pos === 'TE') {
      const rec = Math.round((56 + (player.ovr - 75) * 2.4) * (baseDossier.isFirstStringStarter ? 1 : 0.52));
      const yds = Math.round(rec * (player.pos === 'WR' ? 13.4 : 11.2));
      const td = Math.max(2, Math.round(5 + (player.ovr - 75) * 0.35));
      return `${rec} REC · ${yds.toLocaleString()} YDS · ${td} TD`;
    }
    if (player.pos === 'DL' || player.pos === 'LB') {
      const tkl = Math.round((58 + (player.ovr - 75) * 2.2) * (baseDossier.isFirstStringStarter ? 1 : 0.5));
      const sck = round1(Math.max(1.5, (5.5 + (player.ovr - 75) * 0.45) * (player.pos === 'DL' ? 1.2 : 0.6)));
      return `${tkl} TKL · ${sck.toFixed(1)} SCK · ${Math.round(tkl * 0.16)} TFL`;
    }
    if (player.pos === 'CB' || player.pos === 'S') {
      const tkl = Math.round(48 + (player.ovr - 75) * 1.4);
      const pbu = Math.max(4, Math.round(9 + (player.ovr - 75) * 0.45));
      const intr = Math.max(1, Math.round(2 + (player.ovr - 75) * 0.2));
      return `${tkl} TKL · ${pbu} PBU · ${intr} INT`;
    }
    if (player.pos === 'OL') {
      return `1,045 Snaps · ${Math.max(1, Math.round(5 - (player.ovr - 75) * 0.2))} Sacks Allowed · ${clampVal(Math.round(82 + (player.ovr - 75) * 0.8), 68, 98)} PBE`;
    }
    return `${Math.round(paceMult * 18)} Total Ops · ${player.ovr} Specialist Grade`;
  })();

  const capHitM = calcPlayerCapHit(player);
  const yearsLeft = Math.max(1, player.yearsLeft || 1);
  const yearByYearSchedule: PlayerContractYearRow64[] = Array.from({ length: yearsLeft }, (_, idx) => {
    const yr = state.seasonYear + idx;
    const base = round2((player.baseSalary || 1.2) * (1 + idx * 0.06));
    const prorated = round2(player.signingBonusProrated || 0);
    const capHit = round2(base + prorated);
    const remYearsFromHere = yearsLeft - idx;
    const deadCap = round2(prorated * remYearsFromHere + (idx === 0 ? (player.guaranteedRemaining || 0) * 0.35 : 0));
    return {
      seasonYear: yr,
      baseSalaryM: base,
      proratedBonusM: prorated,
      capHitM: capHit,
      deadCapM: deadCap,
      savingsIfCutM: round2(capHit - deadCap),
    };
  });

  const totalSignedVal = round1(capHitM * Math.max(yearsLeft, 3));
  const franchiseTagCostM = round1(
    calculatePositionalFranchiseTagM(player.pos, state.salaryCap, state.roster, player.baseSalary)
  );

  const appendixVCompPickProjection =
    player.ovr >= 86 || capHitM >= 18
      ? 'Projected 3rd Rd Comp Pick (Appendix V)'
      : player.ovr >= 80 || capHitM >= 11
      ? 'Projected 4th Rd Comp Pick (Appendix V)'
      : player.ovr >= 75 || capHitM >= 6
      ? 'Projected 5th Rd Comp Pick (Appendix V)'
      : 'Non-Qualifying (Below CFA Threshold)';

  const headScout =
    state.staff.find((s) => s.id === 'scout') ||
    state.staff.find((s) => /scout/i.test(s.role)) || { name: 'Director of Scouting' };
  const scoutJitter = ((seed % 5) - 2);
  const headScoutOvr = clampVal(player.ovr, 45, 99);
  const headScoutPot = clampVal(player.pot || player.ovr, headScoutOvr, 99);
  const ngsbOvr = clampVal(player.ovr + scoutJitter, 45, 99);
  const ngsbPot = clampVal((player.pot || player.ovr) + ((seed % 3) - 1), ngsbOvr, 99);

  const topAttr = [...dualAttributes].sort((a, b) => b.current - a.current)[0];
  const lowAttr = [...dualAttributes].sort((a, b) => a.current - b.current)[0];

  const headScoutWrittenReport = `${headScout.name}'s Live Tape Evaluation: ${player.name} profiles as a ${baseDossier.playstyleArchetype} (${player.ovr} OVR / ${player.pot} POT) who currently projects as ${baseDossier.depthChartSlotLabel}. His standout trait on All-22 film is ${topAttr?.label || 'Field Awareness'} (${topAttr?.current || player.ovr}/99), giving him a ${baseDossier.schemeFitShortBadge} grade inside our ${baseDossier.coordinatorSchemeName} scheme. Primary developmental focus should center on sharpening ${lowAttr?.label || 'Consistency'} (${lowAttr?.current || 74}/99) against high-leverage blitz and coverage disguises.`;

  const apexLabDevReport = `Apex Performance Lab Biomechanics & Ceiling Outlook: At age ${player.age} (${phys.height}, ${phys.weight}, ${buildFortyDash(player.pos, player.speedRating || 80)} 40-yd), ${player.name} carries ${potDelta > 0 ? `+${potDelta} OVR of remaining technical growth` : 'fully realized prime efficiency'} with ${injuryProneness.toLowerCase()} soft-tissue resilience and ${baseDossier.staminaPct}% GPS recovery readiness.`;

  const devGraphPoints: PlayerDevGraphPoint64[] = [3, 2, 1, 0].map((yearsAgo) => {
    const yr = state.seasonYear - yearsAgo;
    const growthStep = yearsAgo * (player.age <= 26 ? 2.5 : player.age >= 31 ? -1.5 : 0.8);
    const ovrPt = clampVal(Math.round(player.ovr - growthStep), 58, 99);
    const potPt = clampVal(Math.round((player.pot || player.ovr) - (yearsAgo === 0 ? 0 : yearsAgo * 0.5)), ovrPt, 99);
    const physPt = clampVal(Math.round((player.speedRating || player.ovr) + (player.age >= 30 ? yearsAgo * 1.4 : -yearsAgo * 0.5)), 55, 99);
    const techPt = clampVal(Math.round((player.awarenessRating || player.ovr) - yearsAgo * 2.2), 55, 99);
    return {
      seasonYear: yr,
      ovr: ovrPt,
      pot: potPt,
      physical: physPt,
      technical: techPt,
    };
  });

  const pastInjuries: PlayerPastInjuryRow64[] = [];
  if (player.injuryWeeks > 0) {
    pastInjuries.push({
      dateWeek: `${state.seasonYear} · Wk ${state.week}`,
      diagnosis: player.injuryType || 'Grade 2 Soft-Tissue Strain',
      duration: `${player.injuryWeeks} Weeks`,
      setbacks: 'None',
      dayToDay: player.injuryWeeks <= 2 ? 'Yes (Pitch Count)' : 'No (Out)',
      longTermEffect: 'Minimal (Full Recovery Expected)',
      bodyPart: /knee|acl|mcl/i.test(player.injuryType || '') ? 'Knee' : /ankle/i.test(player.injuryType || '') ? 'Ankle' : 'Lower Body',
    });
  }
  const histPool = [
    { diag: 'Grade 1 Hamstring Tightness', dur: '1 Week', part: 'Hamstring', lt: 'None' },
    { diag: 'AC Joint Shoulder Sprain', dur: '2 Weeks', part: 'Shoulder', lt: 'None' },
    { diag: 'Mild High-Ankle Sprain', dur: '3 Weeks', part: 'Ankle', lt: 'Minimal' },
  ];
  if (player.accruedSeasons >= 2 || pronenessRaw > 35) {
    const h = histPool[seed % histPool.length];
    pastInjuries.push({
      dateWeek: `${Math.max(2021, state.seasonYear - 1)} · Wk ${4 + (seed % 11)}`,
      diagnosis: h.diag,
      duration: h.dur,
      setbacks: 'None',
      dayToDay: 'Yes',
      longTermEffect: h.lt,
      bodyPart: h.part,
    });
  }
  if (pastInjuries.length === 0) {
    pastInjuries.push({
      dateWeek: `${state.seasonYear - 1} Full Season`,
      diagnosis: 'Clean Ironman Medical Sheet',
      duration: '0 Weeks Missed',
      setbacks: 'None',
      dayToDay: 'No',
      longTermEffect: 'None — Durable Profile',
      bodyPart: 'Full Clearance',
    });
  }

  const recent5Games = isUnsignedUdfaOrProspect
    ? []
    : buildRecent5Games(
        player,
        state,
        seed,
        baseDossier.isFirstStringStarter
      );

  return {
    jerseyNum,
    age: player.age,
    daysOld: player.daysOld || dobInfo.daysOld,
    dateOfBirth: player.dateOfBirth || dobInfo.dob,
    hometown: baseDossier.hometownLabel,
    height: phys.height,
    weight: phys.weight,
    almaMater: baseDossier.almaMaterLabel,
    acquiredVia,
    expYears: Math.max(0, player.accruedSeasons || 0),
    personalityClass,
    moraleEmoji,
    moraleLabel,
    moraleScore,
    roleExpectation: roleExp.expectation,
    actualDepthRole: baseDossier.depthChartSlotLabel,
    isRoleMismatch,
    roleMismatchReason: isRoleMismatch
      ? `${player.name} expects a 1st-String starting role but is currently slotted as ${baseDossier.depthChartSlotLabel}.`
      : null,
    healthStatus,
    healthTone,
    activeDiagnosis: player.injuryWeeks > 0 ? player.injuryType || 'Soft-Tissue Strain' : 'None',
    recoveryTime: player.injuryWeeks > 0 ? `${player.injuryWeeks} Week(s)` : 'Cleared to Play',
    impactOnPlay:
      player.injuryWeeks >= 4
        ? 'Severe (Unavailable)'
        : player.injuryWeeks > 0
        ? 'Moderate (-4 Mobility / Burst)'
        : 'Minimal (Full Speed)',
    injuryProneness,
    restStaminaPct: baseDossier.staminaPct,
    lastGameSnaps: player.lastGameSnaps ?? (recent5Games[0]?.snaps || (baseDossier.isFirstStringStarter ? 58 : 22)),
    dualAttributes,
    scoutingAccuracyLabel:
      state.leagueSettings && state.leagueSettings.showPlayerExactOvr === false && !player.fogStripped
        ? 'Medium (82% Fog-of-War)'
        : 'High (100% Verified)',
    playstyleTendency: baseDossier.playstyleArchetype,
    fortyYardDash: buildFortyDash(player.pos, player.speedRating || clampVal(player.ovr - 2, 62, 97)),
    velocityOrStrengthMetric:
      player.pos === 'QB'
        ? `${56 + (seed % 7)} MPH Throw Velocity`
        : `${player.strengthRating || clampVal(player.ovr - 1, 60, 98)} Power / Leverage`,
    projectedRole:
      player.pot >= 86
        ? 'Franchise Cornerstone Starter'
        : player.pot >= 79
        ? 'Quality 1st-String Starter'
        : 'High-Value Rotational Depth',
    clutchRating: clampVal(Math.round(player.ovr * 0.6 + moraleScore * 0.25 + (player.leadership || 75) * 0.15), 55, 99),
    recent5Games,
    projected17GameLine,
    currentSeasonLine: baseDossier.seasonStatLineSummary,
    careerGva,
    seasonGva,
    situationalSplits: buildSituationalSplits(player, seed),
    secondaryVersatility: buildSecondaryVersatility(player),
    contractType:
      player.accruedSeasons <= 3
        ? 'Rookie Wage Scale (4-Yr CBA)'
        : capHitM >= 18
        ? 'Franchise Veteran Mega-Deal'
        : 'Standard Veteran NFU Contract',
    expiresAfterSeason: state.seasonYear + yearsLeft - 1,
    signedPriorToSeason: Math.max(2021, state.seasonYear - Math.min(3, Math.max(0, player.accruedSeasons))),
    totalSignedValueLabel: `$${totalSignedVal.toFixed(1)}M / ${Math.max(yearsLeft, 3)} Yrs`,
    yearByYearSchedule,
    article18Incentives: baseDossier.incentiveSummary,
    tradeAvailability: player.onTradeBlock
      ? 'On Trade Block (Active Offers)'
      : player.ovr >= 88
      ? 'Untouchable Franchise Core'
      : 'Available for Right Package',
    proServiceTimeLabel: `${Math.max(0, player.accruedSeasons || 0)} Accrued Season${player.accruedSeasons === 1 ? '' : 's'}`,
    practiceSquadEligible: (player.accruedSeasons || 0) <= 3 || player.ovr <= 74,
    franchiseTagCostM,
    appendixVCompPickProjection,
    headScoutName: headScout.name,
    headScoutOvr,
    headScoutPot,
    ngsbOvr,
    ngsbPot,
    headScoutWrittenReport,
    apexLabDevReport,
    devGraphPoints,
    pastInjuries,
  };
}

// ============================================================================
// 2. COACH & EXECUTIVE STRATEGY SLIDERS + PERSONALITY COMPATIBILITY
// ============================================================================

const STAFF_PERSONALITIES: StaffPersonalityType64[] = [
  'Personable',
  'Analytical',
  'Controlling',
  'Old-School',
  'Temperamental',
  'Easygoing',
];

const COMPATIBILITY_MAP: Record<
  StaffPersonalityType64,
  { well: StaffPersonalityType64[]; struggles: StaffPersonalityType64[] }
> = {
  Personable: { well: ['Easygoing', 'Analytical'], struggles: ['Temperamental', 'Controlling'] },
  Analytical: { well: ['Personable', 'Analytical'], struggles: ['Old-School', 'Temperamental'] },
  Controlling: { well: ['Old-School', 'Analytical'], struggles: ['Temperamental', 'Personable'] },
  'Old-School': { well: ['Controlling', 'Easygoing'], struggles: ['Analytical', 'Temperamental'] },
  Temperamental: { well: ['Old-School'], struggles: ['Personable', 'Easygoing', 'Analytical'] },
  Easygoing: { well: ['Personable', 'Old-School'], struggles: ['Controlling', 'Temperamental'] },
};

export function deriveStaffPersonality64(id: string, name: string): StaffPersonalityType64 {
  const h = stableHash(`${id}_${name}`);
  return STAFF_PERSONALITIES[h % STAFF_PERSONALITIES.length];
}

export function deriveStaffReputation64(rating: number): StaffReputationTier64 {
  if (rating >= 86) return 'Elite';
  if (rating >= 78) return 'Good';
  if (rating >= 70) return 'Fair';
  return 'Unproven';
}

function weightTier(v: number): 'Very High' | 'High' | 'Moderate' | 'Low' {
  if (v >= 80) return 'Very High';
  if (v >= 62) return 'High';
  if (v >= 40) return 'Moderate';
  return 'Low';
}

export function buildStaffStrategyProfile64(
  staff: StaffMember,
  state: LeagueState,
  cSuiteExec?: CSuiteExecutive | null
): StaffStrategyProfile64 {
  const seed = stableHash(`${staff.id}_${staff.name}`);
  const age = cSuiteExec?.age || staff.age || 46;
  const dobInfo = deriveDob(age, state.seasonYear, seed);
  const personality = deriveStaffPersonality64(staff.id, staff.name);
  const compat = COMPATIBILITY_MAP[personality];
  const rating = staff.rating || 80;
  const reputation = deriveStaffReputation64(rating);
  const expYrs = Math.max(3, Math.min(34, age - 26));
  const salaryM = cSuiteExec?.salaryM ?? staff.salary ?? 2.4;
  const buyoutM =
    cSuiteExec?.goldenParachuteBuyoutM ??
    round1(salaryM * Math.max(1, staff.years || 2));

  const isOffBias =
    staff.id === 'oc' ||
    staff.id === 'off_pgc' ||
    staff.id === 'qb_coach' ||
    staff.id === 'wr_coach' ||
    staff.side === 'OFF';
  const isDefBias =
    staff.id === 'dc' ||
    staff.id === 'dl_coach' ||
    staff.id === 'lb_coach' ||
    staff.id === 'db_coach' ||
    staff.side === 'DEF';

  const rosterStrategySliders: StaffStrategySliderRow64[] = [
    {
      id: 'vets_vs_youth',
      leftLabel: 'Favor Proven Veterans',
      rightLabel: 'Favor Young Prospects',
      valuePct: clampVal(30 + (seed % 55), 12, 92),
    },
    {
      id: 'def_vs_off',
      leftLabel: 'Favor Defense & Trenches',
      rightLabel: 'Favor Explosive Offense',
      valuePct: isOffBias
        ? clampVal(68 + (seed % 24), 60, 94)
        : isDefBias
        ? clampVal(14 + (seed % 26), 10, 42)
        : clampVal(35 + (seed % 40), 20, 82),
    },
    {
      id: 'speed_vs_tech',
      leftLabel: 'Favor Speed & Athleticism',
      rightLabel: 'Favor Technique & Awareness',
      valuePct: clampVal(25 + ((seed >> 3) % 58), 14, 90),
    },
    {
      id: 'pass_vs_run',
      leftLabel: 'Favor Pass-Heavy Air Raid',
      rightLabel: 'Favor Ground & Pound Run Game',
      valuePct: clampVal(22 + ((seed >> 5) % 62), 14, 90),
    },
  ];

  const valWeightsRaw = [
    { id: 'scouting', label: 'Scouting Ratings Weight', v: clampVal(55 + (seed % 38), 28, 95) },
    { id: 'current_stats', label: 'Current Season Stats Weight', v: clampVal(42 + ((seed >> 2) % 45), 25, 92) },
    { id: 'past_2yr', label: 'Past 2 Seasons Track Record Weight', v: clampVal(48 + ((seed >> 4) % 40), 25, 92) },
    { id: 'scheme_fit', label: 'Scheme Fit Priority', v: clampVal(58 + ((seed >> 6) % 36), 35, 96) },
  ];

  const valuationWeights: StaffWeightBarRow64[] = valWeightsRaw.map((w) => ({
    id: w.id,
    label: w.label,
    valuePct: w.v,
    tierLabel: weightTier(w.v),
  }));

  const tradingCapBars: StaffStrategySliderRow64[] = [
    {
      id: 'trade_freq',
      leftLabel: 'Conservative Trade Posture',
      rightLabel: 'Aggressive Deal-Maker',
      valuePct: clampVal(24 + ((seed >> 1) % 64), 12, 92),
    },
    {
      id: 'picks_vs_stars',
      leftLabel: 'Draft Pick Hoarding',
      rightLabel: 'Blockbuster Win-Now Deals',
      valuePct: clampVal(20 + ((seed >> 3) % 66), 12, 92),
    },
    {
      id: 'cap_vs_allin',
      leftLabel: 'Strict Cap Discipline',
      rightLabel: 'All-In Bonus Restructures',
      valuePct: clampVal(22 + ((seed >> 5) % 64), 12, 92),
    },
  ];

  const ambitionNote = (() => {
    if (cSuiteExec?.id === 'ceo') {
      return `CEO ${staff.name} prioritizes enterprise valuation growth, debt-service optimization, and stadium revenue escalators.`;
    }
    if (cSuiteExec?.id === 'team_president') {
      return `Team President ${staff.name} bridges corporate sponsorships with civic stadium lease politics and ownership alignment.`;
    }
    if (staff.id === 'gm') {
      return `General Manager ${staff.name} seeks multi-year roster autonomy and prefers retaining final say over 53-man draft & cap construction.`;
    }
    if (staff.id === 'hc') {
      return `Head Coach ${staff.name} prefers full 53-man roster input and tight coordinator alignment on Sunday play-calling.`;
    }
    if (staff.id === 'scout' || staff.id === 'dir_research_ops') {
      return `Assistant GM / Personnel Chief ${staff.name} is seeking a full General Manager promotion (JC-2A eligible if poached).`;
    }
    if (staff.bearsTier === 2) {
      return `${staff.role} ${staff.name} is an active Head Coach candidate on the 32-team carousel if the unit finishes Top 10.`;
    }
    if (staff.bearsTier === 3) {
      return `${staff.role} ${staff.name} is actively angling for a full Tier-2 play-calling Coordinator promotion.`;
    }
    return `${staff.role} ${staff.name} is climbing the 6-tier NFU coaching ladder toward a Passing/Run Game Coordinator or Position Lead seat.`;
  })();

  return {
    staffId: staff.id,
    name: staff.name,
    roleTitle: cSuiteExec?.roleTitle || staff.role,
    age,
    dateOfBirth: dobInfo.dob,
    hometown:
      [staff.hometownCity, staff.hometownState].filter(Boolean).join(', ') || 'Chicago, IL',
    almaMater: staff.almaMaterCollege || 'State University',
    reputation,
    personality,
    worksWellWith: compat.well,
    strugglesWith: compat.struggles,
    careerExperienceYrs: expYrs,
    salaryM,
    buyoutM,
    rosterStrategySliders,
    valuationWeights,
    tradingCapBars,
    ambitionNote,
  };
}

// ============================================================================
// 3. 11-POSITION 1ST-32ND NFU LEAGUE RANKING MATRIX
// ============================================================================

const ELEVEN_POSITIONS: {
  posKey: TeamPositionUnitRankingRow['posKey'];
  displayLabel: string;
  startersCount: number;
}[] = [
  { posKey: 'QB', displayLabel: 'QB', startersCount: 1 },
  { posKey: 'RB', displayLabel: 'RB', startersCount: 1 },
  { posKey: 'WR', displayLabel: 'WR', startersCount: 3 },
  { posKey: 'TE', displayLabel: 'TE', startersCount: 1 },
  { posKey: 'OL', displayLabel: 'OL', startersCount: 5 },
  { posKey: 'DL', displayLabel: 'EDGE/DL', startersCount: 4 },
  { posKey: 'LB', displayLabel: 'LB', startersCount: 3 },
  { posKey: 'CB', displayLabel: 'CB', startersCount: 2 },
  { posKey: 'S', displayLabel: 'S', startersCount: 2 },
  { posKey: 'K', displayLabel: 'K', startersCount: 1 },
  { posKey: 'P', displayLabel: 'P', startersCount: 1 },
];

export function computeTeam11PositionLeagueRankings(
  state: LeagueState,
  targetTeamId?: string
): TeamPositionUnitRankingRow[] {
  const focusTeamId = targetTeamId || state.userTeamId;
  const allTeamRosters: { teamId: string; roster: Player[] }[] = (state.owners || []).map(
    (owner) => {
      if (owner.id === state.userTeamId) {
        return { teamId: owner.id, roster: state.roster || [] };
      }
      const orgRoster = state.allTeamsLeagueRosters?.[owner.id]?.roster;
      return {
        teamId: owner.id,
        roster: orgRoster && orgRoster.length > 0 ? orgRoster : owner.rivalRoster || [],
      };
    }
  );

  return ELEVEN_POSITIONS.map((meta) => {
    const teamScores = allTeamRosters.map((tr) => {
      const group = tr.roster
        .filter((p) => p.pos === meta.posKey)
        .sort((a, b) => (b.ovr || 65) - (a.ovr || 65));
      const topN = group.slice(0, meta.startersCount);
      const unitScore =
        topN.length > 0
          ? round1(topN.reduce((sum, p) => sum + (p.ovr || 68), 0) / topN.length)
          : 64;
      return {
        teamId: tr.teamId,
        unitScore,
        topStarter: group[0] || null,
      };
    });

    teamScores.sort((a, b) => b.unitScore - a.unitScore);
    const focusIdx = teamScores.findIndex((t) => t.teamId === focusTeamId);
    const rank = focusIdx >= 0 ? focusIdx + 1 : 16;
    const focusEntry = teamScores[focusIdx >= 0 ? focusIdx : 0];
    const starter = focusEntry?.topStarter || null;
    const tierTone: TeamPositionUnitRankingRow['tierTone'] =
      rank <= 8 ? 'emerald' : rank <= 16 ? 'cyan' : rank <= 24 ? 'amber' : 'rose';

    return {
      posKey: meta.posKey,
      displayLabel: meta.displayLabel,
      starterId: starter?.id || null,
      starterName: starter ? starter.name : 'Open Competition',
      starterOvr: starter?.ovr || 68,
      unitScore: focusEntry?.unitScore || 70,
      leagueRank: rank,
      rankOrdinal: formatOrdinalRank(rank),
      tierTone,
    };
  });
}

// ============================================================================
// 4. 4-QUADRANT LOCKER ROOM CHEMISTRY, PERSONALITY CLASSES & HC RELATIONSHIPS
// ============================================================================

export function buildLockerRoomChemistryQuadrantReport(
  state: LeagueState
): LockerRoomChemistryQuadrantReport {
  const normStaff = normalizeStaffRolesAndTiers(state.staff);
  const hc = normStaff.find((s) => s.id === 'hc');
  const asstHc = normStaff.find((s) => s.id === 'asst_hc');
  const hcName =
    hc && !isStaffSeatNameVacant(hc.name, hc.years, hc.isVacant)
      ? hc.name
      : 'Interim Head Coach';
  const asstHcName =
    asstHc && !isStaffSeatNameVacant(asstHc.name, asstHc.years, asstHc.isVacant)
      ? asstHc.name
      : 'Assistant Head Coach';

  const rosterRows: LockerRoomPlayerChemRow64[] = (state.roster || [])
    .slice()
    .sort((a, b) => b.ovr - a.ovr)
    .map((p) => {
      const pClass = classifyPlayerPersonality64(p);
      const roleExp = derivePlayerRoleExpectation(p);
      const baseDossier = getDossierPositionalRatingsAndStats(p, state);
      const isRoleMismatch = roleExp.expectsStarter && !baseDossier.isFirstStringStarter;
      const morale = clampVal(p.morale || 76, 10, 100);
      const hcRelScore = clampVal(
        Math.round(
          morale * 0.6 +
            (p.schemeFit || 78) * 0.25 +
            (100 - (p.egoVolatility || 40)) * 0.15 -
            (isRoleMismatch ? 14 : 0)
        ),
        15,
        99
      );

      const statusLabel: 'Ecstatic' | 'Content' | 'Disgruntled' =
        morale >= 82 && !isRoleMismatch
          ? 'Ecstatic'
          : morale >= 64 && !isRoleMismatch
          ? 'Content'
          : 'Disgruntled';
      const dotTone: 'emerald' | 'amber' | 'rose' =
        statusLabel === 'Ecstatic'
          ? 'emerald'
          : statusLabel === 'Content'
          ? 'amber'
          : 'rose';

      let complaintText: string | null = null;
      if (isRoleMismatch) {
        complaintText = `Wants 1st-String starting reps — currently slotted at ${baseDossier.depthChartSlotLabel}.`;
      } else if (morale < 62) {
        complaintText =
          p.yearsLeft <= 1 && p.ovr >= 78
            ? 'Contract year frustration — seeking long-term extension talks.'
            : 'Unhappy with locker room role & weekly offensive/defensive touch share.';
      } else if ((p.schemeFit || 80) < 68) {
        complaintText = `Scheme friction (${p.schemeFit}% fit) with current coordinator playbook.`;
      }

      return {
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        ovr: p.ovr,
        morale,
        statusLabel,
        dotTone,
        personalityClass: pClass,
        hcRelScore,
        hcRelNote:
          hcRelScore >= 76
            ? 'Strong buy-in to scheme & meeting room voice'
            : hcRelScore >= 62
            ? 'Professional working alignment'
            : 'Clashing over snaps & sideline accountability',
        roleExpectation: roleExp.expectation,
        actualDepthRole: baseDossier.depthChartSlotLabel,
        isRoleMismatch,
        complaintText,
      };
    });

  const goodWithHc = rosterRows
    .filter((r) => r.hcRelScore >= 74)
    .sort((a, b) => b.hcRelScore - a.hcRelScore)
    .slice(0, 8);
  const frictionWithHc = rosterRows
    .filter((r) => r.hcRelScore < 68 || r.isRoleMismatch)
    .sort((a, b) => a.hcRelScore - b.hcRelScore)
    .slice(0, 8);

  const captains = rosterRows.filter((r) => r.personalityClass === 'Captain');
  const vocalLeaders = rosterRows.filter((r) => r.personalityClass === 'Leader');
  const sparkplugs = rosterRows.filter((r) => r.personalityClass === 'Sparkplug');
  const gluePranksters = rosterRows.filter((r) => r.personalityClass === 'Quiet Pro').slice(0, 8);

  const disruptive = rosterRows.filter((r) => r.personalityClass === 'Disruptive');
  const outspokenDiva = rosterRows.filter(
    (r) =>
      r.personalityClass === 'Outspoken' &&
      (state.roster.find((p) => p.id === r.playerId)?.personalityArchetype === 'Spotlight Diva')
  );
  const selfishBagChaser = rosterRows.filter(
    (r) =>
      r.personalityClass === 'Outspoken' &&
      (state.roster.find((p) => p.id === r.playerId)?.personalityArchetype !== 'Spotlight Diva')
  );
  const unmotivated = rosterRows.filter((r) => r.morale < 58 && r.personalityClass !== 'Disruptive');

  const overallChemistryScore = clampVal(Math.round(state.lockerRoomChemistry || 78), 10, 100);
  const overallChemistryLabel: 'Ecstatic' | 'Happy' | 'Tense' | 'Fractured' =
    overallChemistryScore >= 85
      ? 'Ecstatic'
      : overallChemistryScore >= 72
      ? 'Happy'
      : overallChemistryScore >= 55
      ? 'Tense'
      : 'Fractured';

  const positiveLeaderCount = captains.length + vocalLeaders.length + sparkplugs.length;
  const volatileCount = disruptive.length + outspokenDiva.length + selfishBagChaser.length;

  const asstHcCohesionReport = `${asstHcName}'s Locker Room Cohesion Report: Your ${captains.length} Captain(s) and ${vocalLeaders.length} Vocal Leader(s) ${
    positiveLeaderCount >= volatileCount * 2
      ? `firmly anchor the room, neutralizing ${volatileCount} high-maintenance voice(s) and keeping practice tempo championship-ready.`
      : `are working overtime to balance ${volatileCount} outspoken/disruptive personalities — consider resolving depth-chart complaints or empowering a veteran Captain.`
  }`;

  const activeComplaintsAndMismatches = rosterRows
    .filter((r) => Boolean(r.complaintText))
    .slice(0, 10);

  return {
    hcName,
    asstHcName,
    overallChemistryScore,
    overallChemistryLabel,
    goodWithHc,
    frictionWithHc,
    top22RosterStatus: rosterRows.slice(0, 22),
    positiveClasses: {
      captains,
      vocalLeaders,
      sparkplugs,
      gluePranksters,
    },
    volatileClasses: {
      disruptive,
      outspokenDiva,
      selfishBagChaser,
      unmotivated,
    },
    asstHcCohesionReport,
    activeComplaintsAndMismatches,
  };
}

// ============================================================================
// 5. FRONT-OFFICE & COACHING STAFF COHESION MATRIX
// ============================================================================

export function buildStaffCohesionMatrixReport(
  state: LeagueState
): StaffCohesionMatrixReport {
  const normStaff = normalizeStaffRolesAndTiers(state.staff);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const ownerName = state.ownerProfile?.ownerName || userTeam.ownerName || 'Managing Partner';

  interface RawMember {
    id: string;
    positionTier: string;
    name: string;
    entityType: 'STAFF' | 'OWNER';
    entityId: string;
    isVacant: boolean;
    rating: number;
    personality: StaffPersonalityType64;
    playerRelScore: number;
  }

  const rawList: RawMember[] = [
    {
      id: 'owner_self',
      positionTier: 'Tier 0 · Managing Partner / Owner',
      name: ownerName,
      entityType: 'OWNER',
      entityId: userTeam.id,
      isVacant: false,
      rating: clampVal(Math.round((state.ownerCredibilityScore ?? 84) * 0.5 + (state.ownerLegacyScore || 65) * 0.5), 65, 99),
      personality: deriveStaffPersonality64('owner', ownerName),
      playerRelScore: clampVal(state.lockerRoomChemistry || 80, 40, 99),
    },
  ];

  if (state.cSuite?.president) {
    const pres = state.cSuite.president;
    const vac = isStaffSeatNameVacant(pres.name, pres.yearsRemaining, pres.isVacant);
    rawList.push({
      id: 'team_president',
      positionTier: 'Tier 0 · Team President',
      name: vac ? 'VACANT — Team President' : pres.name,
      entityType: 'STAFF',
      entityId: 'team_president',
      isVacant: vac,
      rating: vac ? 0 : pres.corporatePartnerships || 82,
      personality: deriveStaffPersonality64('team_president', pres.name),
      playerRelScore: vac ? 50 : clampVal(pres.trust || 78, 40, 99),
    });
  }

  if (state.cSuite?.ceo) {
    const ceo = state.cSuite.ceo;
    const vac = isStaffSeatNameVacant(ceo.name, ceo.yearsRemaining, ceo.isVacant);
    rawList.push({
      id: 'ceo',
      positionTier: 'Tier 0 · Chief Executive Officer',
      name: vac ? 'VACANT — Chief Executive Officer' : ceo.name,
      entityType: 'STAFF',
      entityId: 'ceo',
      isVacant: vac,
      rating: vac ? 0 : ceo.capitalMarketsRating || 84,
      personality: deriveStaffPersonality64('ceo', ceo.name),
      playerRelScore: vac ? 50 : clampVal(ceo.trust || 78, 40, 99),
    });
  }

  const keyIdsOrder = [
    'gm',
    'hc',
    'asst_hc',
    'oc',
    'dc',
    'stc',
    'off_pgc',
    'off_rgc',
    'def_pgc',
    'qb_coach',
    'wr_coach',
    'ol_coach',
    'dl_coach',
    'lb_coach',
    'db_coach',
    'scout',
    'cmo',
  ];

  const addedIds = new Set<string>();
  keyIdsOrder.forEach((sid) => {
    const st = normStaff.find((s) => s.id === sid);
    if (!st) return;
    addedIds.add(st.id);
    const vac = isStaffSeatNameVacant(st.name, st.years, st.isVacant);
    const tierLabel =
      st.id === 'gm' || st.id === 'scout'
        ? `Front Office · ${st.role}`
        : st.id === 'cmo'
        ? `Medical · ${st.role}`
        : `Tier ${st.bearsTier || 4} · ${st.role}`;
    rawList.push({
      id: st.id,
      positionTier: tierLabel,
      name: vac ? `VACANT — ${st.role}` : st.name,
      entityType: 'STAFF',
      entityId: st.id,
      isVacant: vac,
      rating: vac ? 0 : st.rating || 78,
      personality: deriveStaffPersonality64(st.id, st.name),
      playerRelScore: vac
        ? 50
        : clampVal(Math.round((st.teachingRating || 78) * 0.6 + (st.trustScore || 76) * 0.4), 40, 99),
    });
  });

  const activeNonVacant = rawList.filter((m) => !m.isVacant);
  let totalHarmonyPairs = 0;
  let totalClashPairs = 0;

  const rows: StaffCohesionRow64[] = rawList.map((m) => {
    if (m.isVacant) {
      return {
        id: m.id,
        positionTier: m.positionTier,
        name: m.name,
        entityType: m.entityType,
        entityId: m.entityId,
        isVacant: true,
        reputation: 'Unproven',
        personality: m.personality,
        worksWellWithCount: 0,
        worksWellWithNames: [],
        strugglesWithCount: 0,
        strugglesWithNames: [],
        playerRelationships: 'Fair',
        rating: 0,
      };
    }
    const compat = COMPATIBILITY_MAP[m.personality];
    const wellNames = activeNonVacant
      .filter((other) => other.id !== m.id && compat.well.includes(other.personality))
      .map((o) => o.name);
    const struggleNames = activeNonVacant
      .filter((other) => other.id !== m.id && compat.struggles.includes(other.personality))
      .map((o) => o.name);

    totalHarmonyPairs += wellNames.length;
    totalClashPairs += struggleNames.length;

    const playerRelationships: StaffCohesionRow64['playerRelationships'] =
      m.playerRelScore >= 85
        ? 'Excellent'
        : m.playerRelScore >= 75
        ? 'Good'
        : m.playerRelScore >= 64
        ? 'Fair'
        : 'Strained';

    return {
      id: m.id,
      positionTier: m.positionTier,
      name: m.name,
      entityType: m.entityType,
      entityId: m.entityId,
      isVacant: false,
      reputation: deriveStaffReputation64(m.rating),
      personality: m.personality,
      worksWellWithCount: wellNames.length,
      worksWellWithNames: wellNames.slice(0, 4),
      strugglesWithCount: struggleNames.length,
      strugglesWithNames: struggleNames.slice(0, 4),
      playerRelationships,
      rating: m.rating,
    };
  });

  const alignBase = state.cSuite?.corporateToFootballAlignment ?? 78;
  const pairRatio =
    totalHarmonyPairs + totalClashPairs > 0
      ? (totalHarmonyPairs / (totalHarmonyPairs + totalClashPairs)) * 100
      : 72;
  const vacancyPenalty = rawList.filter((r) => r.isVacant).length * 7;
  const cohesionScore = clampVal(
    Math.round(alignBase * 0.55 + pairRatio * 0.45 - vacancyPenalty),
    20,
    99
  );
  const cohesionLabel: StaffCohesionMatrixReport['cohesionLabel'] =
    cohesionScore >= 86
      ? 'Ecstatic'
      : cohesionScore >= 74
      ? 'Harmonious'
      : cohesionScore >= 58
      ? 'Steady'
      : 'Fractured';
  const practiceXpBonusPct =
    cohesionScore >= 86 ? 5 : cohesionScore >= 74 ? 3 : cohesionScore >= 60 ? 1 : 0;

  const summaryText =
    cohesionLabel === 'Ecstatic' || cohesionLabel === 'Harmonious'
      ? `Building alignment is ${cohesionLabel.toLowerCase()} (${cohesionScore}/100), unlocking +${practiceXpBonusPct}% Weekly Practice XP & Scheme Execution across all 53 roster spots.`
      : `Front-office & coaching friction detected (${cohesionScore}/100) — resolve personality clashes or fill vacant seats to prevent 2nd-Floor Turf Wars.`;

  return {
    cohesionScore,
    cohesionLabel,
    practiceXpBonusPct,
    summaryText,
    rows,
  };
}
