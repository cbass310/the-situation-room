/**
 * Gridiron Mogul v7.4.8 — Gameplay & Simulation Engine Balance Module
 *
 * Pure, deterministic, zero-circular-dependency engine calibration shared by Quick-Sim,
 * Gamecast 3.0, Offseason Aging/Development, and Multi-Season AI GM Roster/Cap Sanity:
 *   1. Pro-Football Stat Calibration & Star Separation (PPG ~22.5-23.5, Pass ~220-230 YPG, Rush ~110-120 YPG, .0/.5 sacks)
 *   2. Stadium Roof Type & Weather Impact (Open-Air Wind/Snow vs. Controlled Dome)
 *   3. Coaching Staff & Scheme Fit Modifiers (Ideal Fit vs. Mismatch without overriding OVR)
 *   4. Position-Specific Aging Windows & U-25 Snap-Share / POT / Practice HQ Development
 *   5. Multi-Season AI GM Position Caps, 89%-100% Salary Cap Sanity & Contender/Rebuilder Logic
 */

import type {
  FranchiseOwner,
  LeagueState,
  Player,
  StaffMember,
} from './types';

const clampInt = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

const clampFloat = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

const round2 = (v: number): number => Math.round(v * 100) / 100;

// ============================================================================
// 1. STADIUM ROOF TYPE & WEATHER BIOME IMPACT
// ============================================================================

export interface StadiumWeatherImpact {
  conditionLabel: string;
  isControlledDome: boolean;
  isSevereOutdoorWeather: boolean;
  deepPassYdsMult: number; // 0.91 in heavy wind/snow, 1.00 clear, 1.03 dome
  rushYdsMult: number; // 1.07 in heavy wind/snow, 1.00 clear, 0.99 dome
  fgAccuracyBonusPct: number; // -8 wind/snow, 0 clear, +3 dome
  totalPointsShift: number; // -2.2 severe outdoor, 0 clear, +0.8 dome
  gamecastPassDeltaYds: number; // -1 severe outdoor, 0 clear, +1 dome (for deep passes)
  gamecastRunDeltaYds: number; // +1 severe outdoor, 0 otherwise
}

const COLD_OR_WINDY_CITIES = new Set([
  'BUF',
  'CHI',
  'CLE',
  'GB',
  'NE',
  'NYG',
  'NJT',
  'PIT',
  'DEN',
  'KC',
  'CIN',
  'BAL',
  'PHI',
  'SEA',
  'WAS',
]);

export function computeStadiumWeatherImpact(
  homeTeam: Pick<FranchiseOwner, 'id' | 'abbr' | 'roofType'>,
  week = 1
): StadiumWeatherImpact {
  const roof = homeTeam.roofType || 'Open-Air';
  if (roof === 'Fixed Dome' || roof === 'Retractable Roof') {
    return {
      conditionLabel: roof === 'Fixed Dome' ? 'Controlled Dome' : 'Retractable Roof (Closed)',
      isControlledDome: true,
      isSevereOutdoorWeather: false,
      deepPassYdsMult: 1.03,
      rushYdsMult: 0.99,
      fgAccuracyBonusPct: 3,
      totalPointsShift: 0.8,
      gamecastPassDeltaYds: 1,
      gamecastRunDeltaYds: 0,
    };
  }

  const isColdWindyMarket =
    COLD_OR_WINDY_CITIES.has((homeTeam.abbr || homeTeam.id || '').toUpperCase());
  const isLateSeason = week >= 11;
  // Deterministic weather seed per venue + week so cold open-air games late in the year feel authentic
  const weatherHash = ((homeTeam.abbr || 'MIA').charCodeAt(0) * 13 + week * 7) % 10;
  const isHeavyWindOrSnow =
    roof === 'Open-Air' &&
    ((isColdWindyMarket && isLateSeason && weatherHash < 6) ||
      (isColdWindyMarket && weatherHash === 0));

  if (isHeavyWindOrSnow) {
    return {
      conditionLabel: week >= 13 ? 'Heavy Snow & Gusty Wind' : 'Heavy Crosswind (Open-Air)',
      isControlledDome: false,
      isSevereOutdoorWeather: true,
      deepPassYdsMult: 0.91,
      rushYdsMult: 1.07,
      fgAccuracyBonusPct: -8,
      totalPointsShift: -2.2,
      gamecastPassDeltaYds: -1,
      gamecastRunDeltaYds: 1,
    };
  }

  return {
    conditionLabel: roof === 'Translucent Canopy' ? 'Canopy Stadium' : 'Clear Open-Air',
    isControlledDome: false,
    isSevereOutdoorWeather: false,
    deepPassYdsMult: 1.0,
    rushYdsMult: 1.0,
    fgAccuracyBonusPct: 0,
    totalPointsShift: 0,
    gamecastPassDeltaYds: 0,
    gamecastRunDeltaYds: 0,
  };
}

// ============================================================================
// 2. COACHING STAFF & SCHEME FIT MODIFIER (BALANCED, OVR REMAINS KING)
// ============================================================================

export interface CoachingAndSchemeFitImpact {
  avgStarterSchemeFit: number; // 60-99
  schemeFitTier: 'IDEAL_FIT' | 'SOLID_FIT' | 'MISMATCH';
  schemeOvrModifier: number; // -1.8 to +1.8 OVR-equivalent
  coachingOvrModifier: number; // -2.0 to +2.2 OVR-equivalent
  totalCombinedModifier: number; // Clamped [-3.2, +3.6] so coaching/scheme helps without overriding OVR
  playSuccessShiftPct: number; // -4% to +4% for Gamecast 3.0 & Quick-Sim parity
}

export function computeCoachingAndSchemeFitModifier(
  roster: Player[],
  staff?: StaffMember[] | null,
  coachRatingFallback = 78
): CoachingAndSchemeFitImpact {
  const starters = [...(roster || [])]
    .filter((p) => (p.injuryWeeks || 0) === 0)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 22);

  const avgStarterSchemeFit =
    starters.length > 0
      ? Math.round(
          starters.reduce((sum, p) => sum + (Number.isFinite(p.schemeFit) ? p.schemeFit : 78), 0) /
            starters.length
        )
      : 78;

  const schemeFitTier: CoachingAndSchemeFitImpact['schemeFitTier'] =
    avgStarterSchemeFit >= 85
      ? 'IDEAL_FIT'
      : avgStarterSchemeFit >= 72
      ? 'SOLID_FIT'
      : 'MISMATCH';

  const schemeOvrModifier = round2(
    clampFloat((avgStarterSchemeFit - 78) * 0.12, -1.8, 1.8)
  );

  let coachAvg = coachRatingFallback;
  if (Array.isArray(staff) && staff.length > 0) {
    const hc = staff.find((s) => s.id === 'hc' && !s.isVacant)?.rating ?? coachRatingFallback;
    const oc = staff.find((s) => s.id === 'oc' && !s.isVacant)?.rating ?? coachRatingFallback;
    const dc = staff.find((s) => s.id === 'dc' && !s.isVacant)?.rating ?? coachRatingFallback;
    coachAvg = hc * 0.45 + oc * 0.275 + dc * 0.275;
  }
  const coachingOvrModifier = round2(clampFloat((coachAvg - 78) * 0.14, -2.0, 2.2));
  const totalCombinedModifier = round2(
    clampFloat(schemeOvrModifier + coachingOvrModifier, -3.2, 3.6)
  );
  const playSuccessShiftPct = clampInt(totalCombinedModifier * 1.15, -4, 4);

  return {
    avgStarterSchemeFit,
    schemeFitTier,
    schemeOvrModifier,
    coachingOvrModifier,
    totalCombinedModifier,
    playSuccessShiftPct,
  };
}

// ============================================================================
// 3. PRO-FOOTBALL STATISTICAL CALIBRATION & STAR SEPARATION
//    (PPG ~22.5-23.5 | Pass ~220-230 YPG | Rush ~110-120 YPG | .0/.5 Sacks)
// ============================================================================

export interface CalibratedTeamBoxInput {
  offOvr: number;
  oppDefOvr: number;
  score: number;
  starterQbOvr: number;
  starterRbOvr: number;
  starterWrOvr: number;
  topPassRusherOvr: number;
  weather: StadiumWeatherImpact;
  schemeShiftPct: number;
  rng?: () => number;
}

export interface CalibratedTeamBoxOutput {
  passYds: number;
  rushYds: number;
  completions: number;
  attempts: number;
  passTD: number;
  rushTD: number;
  wr1Yds: number;
  wr1Rec: number;
  rb1Yds: number;
  rb1Car: number;
  topRusherSacks: number; // Strictly .0 or .5 increments
}

export function computeCalibratedTeamBoxStats(
  input: CalibratedTeamBoxInput
): CalibratedTeamBoxOutput {
  const rand = input.rng || Math.random;
  const qbEdge = (input.starterQbOvr - 79) * 3.0;
  const wrEdge = (input.starterWrOvr - 79) * 0.9;
  const rbEdge = (input.starterRbOvr - 79) * 1.65;
  const matchupEdge = (input.offOvr - input.oppDefOvr) * 1.35;
  const schemeYds = input.schemeShiftPct * 2.0;

  // Net Passing Yards: league avg ~220-230 YPG; 92 QB ~270-290 YPG (4,500-5,000/17g); 72 QB ~170-190 YPG
  const passNoise = (rand() + rand() - 1.0) * 58;
  const rawPassYds =
    (208 + qbEdge + wrEdge + matchupEdge + (input.score - 22.5) * 1.5 + schemeYds + passNoise) *
    input.weather.deepPassYdsMult;
  const passYds = clampInt(rawPassYds, 115, 435);

  // Completion Rate: league avg ~64.5% (stars ~68-71%, backups ~58-61%)
  const attempts = clampInt(31 + (passYds - 220) / 14 + (rand() * 6 - 3), 21, 47);
  const compPct = clampFloat(
    0.646 +
      (input.starterQbOvr - 79) * 0.0042 +
      (input.weather.isControlledDome ? 0.012 : input.weather.isSevereOutdoorWeather ? -0.025 : 0) +
      (rand() * 0.08 - 0.04),
    0.46,
    0.82
  );
  const completions = Math.min(attempts, Math.max(10, Math.round(attempts * compPct)));

  // Rushing Yards: league avg ~110-120 YPG; 91+ RB1 (~71% share) ~1,450-1,780/17g
  const rushNoise = (rand() + rand() - 1.0) * 40;
  const rawRushYds =
    (112 + rbEdge + (input.offOvr - input.oppDefOvr) * 0.8 + schemeYds * 0.4 + rushNoise) *
    input.weather.rushYdsMult;
  const rushYds = clampInt(rawRushYds, 44, 230);

  const totalTds = Math.max(0, Math.floor(input.score / 7));
  const passTdBias = clampFloat(0.62 + (input.starterQbOvr - input.starterRbOvr) * 0.012, 0.35, 0.85);
  let passTD = totalTds > 0 ? Math.round(totalTds * passTdBias) : 0;
  if (totalTds >= 2 && passTD === 0) passTD = 1;
  passTD = Math.min(totalTds, Math.min(5, passTD));
  const rushTD = Math.max(0, totalTds - passTD);

  // Star WR1 & RB1 share separation
  const wrShare = clampFloat(0.32 + (input.starterWrOvr - 80) * 0.006 + rand() * 0.07, 0.24, 0.48);
  const wr1Yds = clampInt(passYds * wrShare, 24, Math.max(30, passYds - 25));
  const wr1Rec = clampInt(wr1Yds / (11.5 + rand() * 4), 2, Math.min(13, completions));

  const rbShare = clampFloat(0.62 + (input.starterRbOvr - 80) * 0.0065 + rand() * 0.06, 0.50, 0.76);
  const rb1Yds = clampInt(rushYds * rbShare, 20, Math.max(24, rushYds - 6));
  const rb1Car = clampInt(rb1Yds / (3.9 + (input.starterRbOvr - 80) * 0.05 + rand() * 0.8), 10, 27);

  // Star Pass Rusher sacks: strictly .0 or .5 increments!
  // 92 OVR star averages ~0.95 sacks/game (~15.5-18.5/17g); 72 OVR backup averages ~0.30 (~5.0/17g)
  const expectedSacks = clampFloat(
    0.52 + (input.topPassRusherOvr - 80) * 0.032 + (rand() * 0.84 - 0.41),
    0,
    3.0
  );
  const halfSteps = Math.max(0, Math.min(6, Math.round(expectedSacks * 2)));
  const topRusherSacks = halfSteps / 2;

  return {
    passYds,
    rushYds,
    completions,
    attempts,
    passTD,
    rushTD,
    wr1Yds,
    wr1Rec,
    rb1Yds,
    rb1Car,
    topRusherSacks,
  };
}

// ============================================================================
// 4. POSITION-SPECIFIC AGING WINDOWS & U-25 SNAP-SHARE DEVELOPMENT
// ============================================================================

export interface PositionAgingWindow {
  peakStart: number;
  peakEnd: number;
  plateauEnd: number;
  declineRate: number;
}

/**
 * Authentic pro-football positional aging windows:
 *  - RB: Peak 23-27, noticeable athletic decline starting at 28-29.
 *  - WR / CB / LB / DL (Edge): Peak 24-29, gradual decline starting at 30-31.
 *  - QB / OL / TE / K / P: Peak 26-33, slower decline into mid-to-late 30s.
 */
export function getPositionAgingWindow(pos: Player['pos']): PositionAgingWindow {
  switch (pos) {
    case 'RB':
      return { peakStart: 23, peakEnd: 27, plateauEnd: 27, declineRate: 1.35 };
    case 'WR':
    case 'CB':
    case 'LB':
    case 'DL':
    case 'S':
      return { peakStart: 24, peakEnd: 29, plateauEnd: 30, declineRate: 1.0 };
    case 'QB':
    case 'OL':
    case 'TE':
    case 'K':
    case 'P':
    default:
      return { peakStart: 26, peakEnd: 33, plateauEnd: 35, declineRate: 0.72 };
  }
}

/**
 * U-25 Development multiplier tied directly to:
 *  - Actual season snap share (starter status + games played)
 *  - Potential (POT) headroom
 *  - Coaching staff teaching rating + Practice HQ Tier (1-4)
 */
export function computeU25DevelopmentMultiplier(
  player: Player,
  state?: LeagueState | null
): {
  multiplier: number;
  snapShareFactor: number;
  hqTierFactor: number;
  potHeadroomBonus: number;
} {
  const games = player.priorSeasonGamesPlayed ?? (player.lastGameSnaps && player.lastGameSnaps >= 35 ? 14 : player.xp >= 50 ? 12 : 6);
  const snaps = player.lastGameSnaps ?? (games >= 12 ? 52 : games >= 6 ? 28 : 10);
  const roster = state?.roster || [];
  const samePos = roster.filter((p) => p.pos === player.pos).sort((a, b) => b.ovr - a.ovr);
  const starterSlots =
    player.pos === 'OL' ? 5 : player.pos === 'DL' || player.pos === 'WR' || player.pos === 'LB' ? 3 : player.pos === 'CB' || player.pos === 'S' ? 2 : 1;
  const depthIdx = samePos.findIndex((p) => p.id === player.id);
  const isStarter = depthIdx >= 0 && depthIdx < starterSlots;

  // Actual snap share proxy from starter role + games logged + lastGameSnaps
  const snapShareFactor =
    (isStarter && games >= 10) || snaps >= 50
      ? 1.28
      : isStarter || games >= 12 || snaps >= 32
      ? 1.15
      : games >= 5 || snaps >= 15
      ? 0.95
      : 0.72;

  const hqTier = state?.practiceFacility?.tier ?? 1;
  const hqTierFactor = hqTier >= 4 ? 1.24 : hqTier === 3 ? 1.14 : hqTier === 2 ? 1.05 : 0.96;

  const potGap = Math.max(0, (player.pot || player.ovr) - player.ovr);
  const potHeadroomBonus = potGap >= 10 ? 1.2 : potGap >= 5 ? 1.08 : 0.9;

  const multiplier = round2(
    clampFloat(snapShareFactor * hqTierFactor * potHeadroomBonus, 0.55, 1.75)
  );

  return { multiplier, snapShareFactor, hqTierFactor, potHeadroomBonus };
}

// ============================================================================
// 5. MULTI-SEASON AI GM ROSTER, POSITION CAP & SALARY CAP SANITY (YEARS 1-5+)
// ============================================================================

export const AI_POSITION_LIMITS: Record<Player['pos'], { min: number; max: number }> = {
  QB: { min: 2, max: 3 },
  RB: { min: 3, max: 4 },
  WR: { min: 5, max: 7 },
  TE: { min: 2, max: 4 },
  OL: { min: 8, max: 10 },
  DL: { min: 7, max: 10 },
  LB: { min: 6, max: 8 },
  CB: { min: 5, max: 7 },
  S: { min: 4, max: 5 },
  K: { min: 1, max: 1 },
  P: { min: 1, max: 1 },
};

export type AiTeamStrategy = 'CONTENDER' | 'BALANCED' | 'REBUILDER';

export function classifyAiTeamStrategy(
  team: Pick<FranchiseOwner, 'wins' | 'losses' | 'ovr'>
): AiTeamStrategy {
  if (team.wins >= 10 || (team.wins > team.losses && team.ovr >= 79)) return 'CONTENDER';
  if (team.losses >= 11 || (team.losses >= team.wins + 4 && team.ovr <= 73)) return 'REBUILDER';
  return 'BALANCED';
}

function posToUnit(pos: Player['pos']): Player['unit'] {
  if (pos === 'K' || pos === 'P') return 'ST';
  if (pos === 'DL' || pos === 'LB' || pos === 'CB' || pos === 'S') return 'DEF';
  return 'OFF';
}

function safePlayerCapHit(p: Player): number {
  const base = Number.isFinite(p.baseSalary) && p.baseSalary >= 0 ? p.baseSalary : 1.0;
  const bonus =
    Number.isFinite(p.signingBonusProrated) && p.signingBonusProrated >= 0
      ? p.signingBonusProrated
      : 0;
  return round2(base + bonus);
}

/**
 * Enforces strict 53-man active roster compliance, positional caps (zero QB/RB hoarding),
 * Contender vs. Rebuilder roster priorities, and Salary Cap ceiling + 89% CBA Cash Floor
 * compliance for any AI franchise across multi-season offseasons.
 */
export function enforceAiTeamRosterAndCapSanity(params: {
  team: FranchiseOwner;
  roster: Player[];
  salaryCapM: number;
  seasonYear: number;
  seedOffset?: number;
}): {
  roster: Player[];
  capUsedM: number;
  capSpaceM: number;
  strategy: AiTeamStrategy;
  restructuresApplied: number;
  veteranCutsApplied: number;
} {
  const { team, salaryCapM, seasonYear } = params;
  const strategy = classifyAiTeamStrategy(team);
  let seed = (seasonYear * 97 + (params.seedOffset || 1) * 31 + team.abbr.charCodeAt(0) * 17) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let working: Player[] = (params.roster || []).map((p) => ({
    ...p,
    injuryWeeks: 0,
    fatigue: 5,
    baseSalary: round2(Math.max(0.85, Number.isFinite(p.baseSalary) ? p.baseSalary : 1.2)),
    signingBonusProrated: round2(
      Math.max(0, Number.isFinite(p.signingBonusProrated) ? p.signingBonusProrated : 0)
    ),
    yearsLeft: Math.max(1, Math.min(6, Math.round(p.yearsLeft || 2))),
  }));

  let seq = 0;
  const usedIds = new Set(working.map((p) => p.id));
  const makeReplacement = (pos: Player['pos'], preferYouth: boolean): Player => {
    seq += 1;
    let id = `ai_${seasonYear}_${team.abbr.toLowerCase()}_${pos.toLowerCase()}_${seq}`;
    while (usedIds.has(id)) {
      seq += 1;
      id = `ai_${seasonYear}_${team.abbr.toLowerCase()}_${pos.toLowerCase()}_${seq}`;
    }
    usedIds.add(id);
    const age = preferYouth ? 21 + Math.floor(rand() * 3) : 25 + Math.floor(rand() * 5);
    const ovr = preferYouth
      ? clampInt(58 + rand() * 12, 57, 70)
      : clampInt(61 + rand() * 9, 60, 70);
    const pot = preferYouth ? clampInt(ovr + 5 + rand() * 8, ovr, 80) : clampInt(ovr + 1, ovr, 72);
    const baseSalary = round2(Math.max(0.85, Math.min(3.4, (ovr - 58) * 0.16 + 0.85)));
    return {
      id,
      name: `${team.city.split(' ')[0]} ${pos} ${seasonYear % 100}-${seq}`,
      pos,
      unit: posToUnit(pos),
      jerseyNumber: ((seq * 7 + pos.charCodeAt(0)) % 98) + 1,
      age,
      accruedSeasons: Math.max(0, age - 22),
      ovr,
      pot,
      durability: clampInt(78 + rand() * 16, 72, 96),
      morale: 78,
      fatigue: 5,
      schemeFit: clampInt(74 + rand() * 18, 70, 95),
      xp: 0,
      pitchCount: false,
      leadership: 72,
      egoVolatility: 32,
      personalityArchetype: 'Quiet Lunch-Pail Pro',
      captainSlot: null,
      captainStars: 0,
      suspendedGames: 0,
      suspensionReason: null,
      injuryWeeks: 0,
      injuryType: null,
      baseSalary,
      signingBonusProrated: 0,
      guaranteedRemaining: baseSalary,
      yearsLeft: preferYouth ? 4 : 2,
      priorSeasonGamesPlayed: preferYouth ? 0 : 12,
    };
  };

  // 1. Enforce Position CAPS (eliminate hoarding e.g. 5 QBs or 7 RBs)
  for (const [pos, lim] of Object.entries(AI_POSITION_LIMITS) as Array<
    [Player['pos'], { min: number; max: number }]
  >) {
    const group = working.filter((p) => p.pos === pos);
    if (group.length > lim.max) {
      // Keep top-rated (or high-POT youth for rebuilders) up to max
      const ranked = [...group].sort((a, b) => {
        const aScore = strategy === 'REBUILDER' ? a.ovr * 0.55 + a.pot * 0.45 - Math.max(0, a.age - 28) * 2 : a.ovr;
        const bScore = strategy === 'REBUILDER' ? b.ovr * 0.55 + b.pot * 0.45 - Math.max(0, b.age - 28) * 2 : b.ovr;
        return bScore - aScore;
      });
      const keepIds = new Set(ranked.slice(0, lim.max).map((p) => p.id));
      working = working.filter((p) => p.pos !== pos || keepIds.has(p.id));
    }
  }

  // 2. Enforce Position MINIMUMS
  for (const [pos, lim] of Object.entries(AI_POSITION_LIMITS) as Array<
    [Player['pos'], { min: number; max: number }]
  >) {
    let count = working.filter((p) => p.pos === pos).length;
    while (count < lim.min) {
      working.push(makeReplacement(pos, strategy === 'REBUILDER'));
      count += 1;
    }
  }

  // 3. Rebuilder QB Upgrade / Youth Priority
  if (strategy === 'REBUILDER') {
    const qbs = working.filter((p) => p.pos === 'QB').sort((a, b) => b.ovr - a.ovr);
    if (qbs.length > 0 && qbs[0].ovr < 75 && qbs[0].age >= 27) {
      // Drafted young high-upside franchise QB (v7.7.14 Rd 1 curve: 72-78 OVR, 84-92 POT)
      const rookieQb = makeReplacement('QB', true);
      rookieQb.ovr = clampInt(72 + rand() * 6, 72, 78);
      rookieQb.pot = clampInt(84 + rand() * 8, 84, 92);
      rookieQb.age = 22;
      const dropOldestQbId = qbs[qbs.length - 1].id;
      working = working.map((p) => (p.id === dropOldestQbId ? rookieQb : p));
    }
  }

  // 4. Trim or Fill cleanly to EXACT 53 players while respecting [min, max] per position
  const fillOrder: Player['pos'][] = ['OL', 'DL', 'LB', 'WR', 'CB', 'S', 'TE', 'RB', 'QB'];
  while (working.length < 53) {
    let added = false;
    for (const pos of fillOrder) {
      const cnt = working.filter((p) => p.pos === pos).length;
      if (cnt < AI_POSITION_LIMITS[pos].max) {
        working.push(makeReplacement(pos, strategy !== 'CONTENDER'));
        added = true;
        break;
      }
    }
    if (!added) break;
  }

  while (working.length > 53) {
    const removable = working
      .filter((p) => working.filter((x) => x.pos === p.pos).length > AI_POSITION_LIMITS[p.pos].min)
      .sort((a, b) => a.ovr - b.ovr);
    if (removable.length === 0) break;
    const dropId = removable[0].id;
    working = working.filter((p) => p.id !== dropId);
  }

  // 5. Salary Cap Ceiling Compliance (Restructure stars first, then cut/replace overpaid aging veterans)
  let restructuresApplied = 0;
  let veteranCutsApplied = 0;
  const calcPayroll = () => round2(working.reduce((s, p) => s + safePlayerCapHit(p), 0));

  if (calcPayroll() > salaryCapM) {
    // Pass A: Restructure high-salary starters (convert 35% of base into multi-year bonus relief)
    const highBaseIdx = working
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.baseSalary >= 8.0 && p.ovr >= 78)
      .sort((a, b) => b.p.baseSalary - a.p.baseSalary);
    for (const { i } of highBaseIdx) {
      if (calcPayroll() <= salaryCapM * 0.97) break;
      const p = working[i];
      const cutBase = round2(p.baseSalary * 0.35);
      working[i] = {
        ...p,
        baseSalary: round2(Math.max(1.2, p.baseSalary - cutBase)),
        signingBonusProrated: round2(p.signingBonusProrated + cutBase * 0.35),
        yearsLeft: Math.max(2, p.yearsLeft),
      };
      restructuresApplied += 1;
    }

    // Pass B: Release overpaid aging vets & replace with cost-controlled depth if still over cap
    if (calcPayroll() > salaryCapM) {
      const cutCandidates = working
        .map((p, i) => ({ p, i, hit: safePlayerCapHit(p) }))
        .filter(({ p, hit }) => hit >= 5.5 && (p.age >= 29 || p.ovr < 82))
        .sort((a, b) => b.hit - a.hit);
      for (const { i, p } of cutCandidates) {
        if (calcPayroll() <= salaryCapM * 0.96) break;
        working[i] = makeReplacement(p.pos, true);
        veteranCutsApplied += 1;
      }
    }

    // Pass C: Final proportional scale-down safeguard if extreme legacy cap bloat remains
    const overPayroll = calcPayroll();
    if (overPayroll > salaryCapM) {
      const ratio = (salaryCapM * 0.96) / overPayroll;
      working = working.map((p) => ({
        ...p,
        baseSalary: round2(Math.max(0.85, p.baseSalary * ratio)),
        signingBonusProrated: round2(p.signingBonusProrated * ratio),
      }));
    }
  }

  // 6. 89% CBA Salary Floor Compliance (extend core starters if under floor)
  const cbaFloorM = round2(salaryCapM * 0.89);
  const currentPayroll = calcPayroll();
  if (currentPayroll < cbaFloorM) {
    const shortfall = round2(cbaFloorM - currentPayroll + 1.5);
    const coreTargets = working
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.ovr >= 78)
      .sort((a, b) => b.p.ovr - a.p.ovr)
      .slice(0, 6);
    const perPlayerBump = round2(shortfall / Math.max(1, coreTargets.length));
    for (const { i } of coreTargets) {
      working[i] = {
        ...working[i],
        baseSalary: round2(working[i].baseSalary + perPlayerBump),
        yearsLeft: Math.max(2, working[i].yearsLeft),
      };
    }
  }

  const finalCapUsed = calcPayroll();
  return {
    roster: working,
    capUsedM: finalCapUsed,
    capSpaceM: round2(salaryCapM - finalCapUsed),
    strategy,
    restructuresApplied,
    veteranCutsApplied,
  };
}

/**
 * Automatically promotes healthy depth / Practice Squad players when starters are injured
 * so AI teams and the user never play with missing starters.
 */
export function promoteBackupsForInjuredStarters(
  roster: Player[],
  practiceSquad: Player[] = []
): { roster: Player[]; practiceSquad: Player[]; promotedCount: number } {
  const nextRoster = [...roster];
  const nextPs = [...practiceSquad];
  let promotedCount = 0;

  const criticalPositions: Player['pos'][] = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'];
  for (const pos of criticalPositions) {
    const healthyAtPos = nextRoster.filter((p) => p.pos === pos && (p.injuryWeeks || 0) === 0);
    if (healthyAtPos.length > 0) continue;
    // Try promoting from Practice Squad first
    const psIdx = nextPs.findIndex((p) => p.pos === pos && (p.injuryWeeks || 0) === 0);
    if (psIdx >= 0) {
      const promoted = { ...nextPs[psIdx], injuryWeeks: 0 };
      nextPs.splice(psIdx, 1);
      // Swap with most injured backup at same pos if roster >= 53
      const injIdx = nextRoster.findIndex((p) => p.pos === pos && (p.injuryWeeks || 0) > 0);
      if (nextRoster.length >= 53 && injIdx >= 0) {
        nextPs.push(nextRoster[injIdx]);
        nextRoster[injIdx] = promoted;
      } else {
        nextRoster.push(promoted);
      }
      promotedCount += 1;
    }
  }

  return { roster: nextRoster, practiceSquad: nextPs, promotedCount };
}
