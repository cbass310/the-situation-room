import {
  CSuiteArchetype,
  CSuiteState,
  CaptainSlotId,
  CityCouncilMember,
  DefensiveGamePlanId,
  DraftProspect,
  FranchiseBlueprintId,
  FranchiseOwner,
  LeagueState,
  MarketSize,
  BusinessVenueBlueprintId,
  LocalMediaRightsState,
  OffensiveGamePlanId,
  Player,
  PlayerPersonalityArchetype,
  StaffMember,
  StadiumMasterPlanState,
  TeamFullOrganization,
  UniverseGenerationMode,
} from './types';
import {
  BUSINESS_VENUE_BLUEPRINT_ORDER,
  buildProceduralTeamBusinessAndVenueBundle,
} from './ProceduralBusinessAndVenueGenerator';
import {
  COLLEGE_NAMES_134,
  LIVING_WORLD_FEMALE_FIRST_NAMES,
  LIVING_WORLD_MALE_FIRST_NAMES,
  LIVING_WORLD_SURNAMES,
  pickHometownForCollege,
  pickPositionWeightedCollege,
} from './LivingWorldEntityDatabase';

// ============================================================================
// SYSTEM UPDATE 3.4: 32-TEAM PROCEDURAL UNIVERSE ENGINE
// 420+ First Names × 610+ Surnames × Suffixes × 108 Fictional Colleges
// Zero Duplicate Full Names Across ~4,000 Entities & 8 Franchise Blueprints
// ============================================================================

export interface SeededRng {
  next: () => number; // [0, 1)
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  chance: (prob: number) => boolean;
  shuffle: <T>(arr: readonly T[]) => T[];
}

function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export function createSeededRng(seedStr: string): SeededRng {
  let [a, b, c, d] = cyrb128(seedStr || 'NFU-UNIVERSE-2026');
  const next = () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => {
    if (max <= min) return min;
    return Math.floor(next() * (max - min + 1)) + min;
  };
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length) % arr.length];
  const chance = (prob: number) => next() < prob;
  const shuffle = <T,>(arr: readonly T[]): T[] => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  };
  return { next, int, pick, chance, shuffle };
}

export function generateFreshUniverseSeed(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1679616)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0');
  return `NFU-${ts}-${rand}`;
}

export const CANONICAL_DEFAULT_UNIVERSE_SEED = 'NFU-CANONICAL-2026-ALPHA';

// SYSTEM UPDATE 4.8: Massive 640+ First Names x 840+ Surnames & 134-School Collegiate Football Database
const PLAYER_FIRST_NAMES: readonly string[] = LIVING_WORLD_MALE_FIRST_NAMES;
const EXEC_FEMALE_FIRST_NAMES: readonly string[] = LIVING_WORLD_FEMALE_FIRST_NAMES;
const SURNAMES: readonly string[] = LIVING_WORLD_SURNAMES;
const NAME_SUFFIXES: readonly string[] = ['Jr.', 'II', 'III', 'IV'];
export const PROCEDURAL_COLLEGES: readonly string[] = COLLEGE_NAMES_134;

export interface FranchiseBlueprintMeta {
  id: FranchiseBlueprintId;
  title: string;
  shortTag: string;
  summary: string;
  targetTeamOvrRange: [number, number];
  targetPayrollRangeM: [number, number];
  qbOvrRange: [number, number];
  qbAgeRange: [number, number];
  qbPotBoost: number;
  offSkillBias: number;
  olBias: number;
  defFrontBias: number;
  defBackBias: number;
  chemistryBase: number;
  divaBoost: boolean;
  extraDraftPicksCount: number;
  preferredOffSchemes: OffensiveGamePlanId[];
  preferredDefSchemes: DefensiveGamePlanId[];
}

export const FRANCHISE_BLUEPRINTS_META: Record<FranchiseBlueprintId, FranchiseBlueprintMeta> = {
  GRIDIRON_BOWL_JUGGERNAUT: {
    id: 'GRIDIRON_BOWL_JUGGERNAUT',
    title: 'Gridiron Bowl Juggernaut',
    shortTag: 'Juggernaut',
    summary: '81-84 Team OVR title contender led by a 91+ OVR franchise superstar core on a razor-thin cap sheet.',
    targetTeamOvrRange: [81, 84],
    targetPayrollRangeM: [251, 263], // Tight -$8M to +$4M cap space
    qbOvrRange: [89, 95],
    qbAgeRange: [27, 32],
    qbPotBoost: 1,
    offSkillBias: 4,
    olBias: 3,
    defFrontBias: 4,
    defBackBias: 3,
    chemistryBase: 86,
    divaBoost: false,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['vertical_pa', 'west_coast'],
    preferredDefSchemes: ['two_high_shell', 'bracket_wr'],
  },
  ROOKIE_QB_WINDOW: {
    id: 'ROOKIE_QB_WINDOW',
    title: 'Rookie-Contract QB Window',
    shortTag: 'Rookie QB Window',
    summary: '78-82 Team OVR rising powerhouse with a 23-yr-old 82-86 OVR / 91+ POT QB on a $5M rookie deal and $42M-$58M open cap.',
    targetTeamOvrRange: [78, 82],
    targetPayrollRangeM: [197, 213], // +$42M to +$58M cap space
    qbOvrRange: [82, 86],
    qbAgeRange: [22, 23],
    qbPotBoost: 7,
    offSkillBias: 2,
    olBias: 2,
    defFrontBias: 2,
    defBackBias: 2,
    chemistryBase: 88,
    divaBoost: false,
    extraDraftPicksCount: 1,
    preferredOffSchemes: ['west_coast', 'vertical_pa'],
    preferredDefSchemes: ['two_high_shell', 'stuff_run'],
  },
  ELITE_DEF_QB_NEEDY: {
    id: 'ELITE_DEF_QB_NEEDY',
    title: 'Elite Defense / QB-Needy Contender',
    shortTag: 'Elite DEF / Bridge QB',
    summary: '73-77 Team OVR wrecking-crew defense waiting on a franchise QB upgrade.',
    targetTeamOvrRange: [73, 77],
    targetPayrollRangeM: [231, 239], // +$16M to +$24M cap space
    qbOvrRange: [71, 75],
    qbAgeRange: [28, 34],
    qbPotBoost: 1,
    offSkillBias: -3,
    olBias: -1,
    defFrontBias: 6,
    defBackBias: 5,
    chemistryBase: 83,
    divaBoost: false,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['trench_run', 'max_protect'],
    preferredDefSchemes: ['zero_blitz', 'bracket_wr'],
  },
  AGING_DYNASTY_CAP_HELL: {
    id: 'AGING_DYNASTY_CAP_HELL',
    title: 'Aging Dynasty in Cap Hell',
    shortTag: 'Cap Hell Dynasty',
    summary: '73-76 Team OVR former powerhouse saddled with aging 31+ megastars on heavy deals and tight cap.',
    targetTeamOvrRange: [73, 76],
    targetPayrollRangeM: [267, 274], // -$12M to -$19M over cap
    qbOvrRange: [82, 88],
    qbAgeRange: [32, 36],
    qbPotBoost: 0,
    offSkillBias: 2,
    olBias: 2,
    defFrontBias: 2,
    defBackBias: 1,
    chemistryBase: 76,
    divaBoost: false,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['west_coast', 'max_protect'],
    preferredDefSchemes: ['two_high_shell', 'stuff_run'],
  },
  YOUTH_REBUILD_HOARDER: {
    id: 'YOUTH_REBUILD_HOARDER',
    title: 'Youth Rebuild & Draft Pick Hoarder',
    shortTag: 'Youth Rebuild',
    summary: '67-71 Team OVR high-upside young core with +$80M to +$100M open cap space and a war chest of extra draft capital.',
    targetTeamOvrRange: [67, 71],
    targetPayrollRangeM: [156, 174], // +$81M to +$99M cap space
    qbOvrRange: [69, 75],
    qbAgeRange: [21, 24],
    qbPotBoost: 10,
    offSkillBias: -4,
    olBias: -4,
    defFrontBias: -4,
    defBackBias: -4,
    chemistryBase: 79,
    divaBoost: false,
    extraDraftPicksCount: 4,
    preferredOffSchemes: ['west_coast', 'trench_run'],
    preferredDefSchemes: ['two_high_shell', 'stuff_run'],
  },
  OFFENSIVE_TRACK_TEAM: {
    id: 'OFFENSIVE_TRACK_TEAM',
    title: 'Offensive Track Team / Glass Cannon',
    shortTag: 'Track Team OFF',
    summary: '76-80 Team OVR aerial fireworks led by an explosive QB/WR core paired with a bend-don’t-break defense.',
    targetTeamOvrRange: [76, 80],
    targetPayrollRangeM: [234, 244], // +$11M to +$21M cap space
    qbOvrRange: [84, 92],
    qbAgeRange: [25, 29],
    qbPotBoost: 2,
    offSkillBias: 6,
    olBias: 3,
    defFrontBias: -4,
    defBackBias: -5,
    chemistryBase: 81,
    divaBoost: true,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['vertical_pa', 'west_coast'],
    preferredDefSchemes: ['zero_blitz', 'two_high_shell'],
  },
  BLUE_COLLAR_TRENCH: {
    id: 'BLUE_COLLAR_TRENCH',
    title: 'Blue-Collar Trench Contender',
    shortTag: 'Trench Contender',
    summary: '76-80 Team OVR maulers with dominant OL/DL depth, elite locker room cohesion, and +$25M cap flexibility.',
    targetTeamOvrRange: [76, 80],
    targetPayrollRangeM: [226, 234], // +$21M to +$29M cap space
    qbOvrRange: [76, 82],
    qbAgeRange: [25, 30],
    qbPotBoost: 2,
    offSkillBias: 0,
    olBias: 5,
    defFrontBias: 5,
    defBackBias: 1,
    chemistryBase: 93,
    divaBoost: false,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['trench_run', 'max_protect'],
    preferredDefSchemes: ['stuff_run', 'two_high_shell'],
  },
  BIG_MARKET_DIVA_CIRCUS: {
    id: 'BIG_MARKET_DIVA_CIRCUS',
    title: 'Big-Market Diva Circus',
    shortTag: 'Diva Circus',
    summary: '70-75 Team OVR tabloid magnet featuring superstar Spotlight Divas, volatile ego clashes, and tense coach alignment.',
    targetTeamOvrRange: [70, 75],
    targetPayrollRangeM: [238, 248], // +$7M to +$17M cap space
    qbOvrRange: [74, 80],
    qbAgeRange: [25, 31],
    qbPotBoost: 2,
    offSkillBias: 3,
    olBias: -2,
    defFrontBias: -1,
    defBackBias: 1,
    chemistryBase: 58,
    divaBoost: true,
    extraDraftPicksCount: 0,
    preferredOffSchemes: ['vertical_pa', 'west_coast'],
    preferredDefSchemes: ['zero_blitz', 'bracket_wr'],
  },
};

export const FRANCHISE_BLUEPRINT_ORDER: readonly FranchiseBlueprintId[] = [
  'GRIDIRON_BOWL_JUGGERNAUT',
  'ROOKIE_QB_WINDOW',
  'ELITE_DEF_QB_NEEDY',
  'AGING_DYNASTY_CAP_HELL',
  'YOUTH_REBUILD_HOARDER',
  'OFFENSIVE_TRACK_TEAM',
  'BLUE_COLLAR_TRENCH',
  'BIG_MARKET_DIVA_CIRCUS',
];

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round2Num(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Generates a globally unique full name using the shared `usedFullNames` set.
 * Guarantees 0 duplicates across all ~4,000+ entities in the league universe.
 */
export function generateUniquePersonName(
  rng: SeededRng,
  usedFullNames: Set<string>,
  options?: { allowFemaleFirst?: boolean; allowSuffix?: boolean; prefix?: string }
): string {
  const allowFemale = options?.allowFemaleFirst ?? false;
  const allowSuffix = options?.allowSuffix ?? true;
  const prefix = options?.prefix ? `${options.prefix} ` : '';

  for (let attempt = 0; attempt < 80; attempt++) {
    const first =
      allowFemale && rng.chance(0.28)
        ? rng.pick(EXEC_FEMALE_FIRST_NAMES)
        : rng.pick(PLAYER_FIRST_NAMES);
    const last = rng.pick(SURNAMES);
    const suffix =
      allowSuffix && !allowFemale && rng.chance(0.08) ? ` ${rng.pick(NAME_SUFFIXES)}` : '';
    const candidate = `${prefix}${first} ${last}${suffix}`.trim();
    const key = candidate.toLowerCase();
    if (!usedFullNames.has(key)) {
      usedFullNames.add(key);
      return candidate;
    }
  }

  // Patch 3.6.1: Strict unbounded while-loop with middle-initial & suffix tie-breakers (0% collision probability)
  const middleLetters = 'ABCDEFGHJKLMNPQRSTVWXYZ';
  const tieBreakSuffixes = ['', ' Jr.', ' II', ' III', ' IV', ' V', ' VI'];
  let guard = 0;
  let candidate = '';
  let key = '';
  do {
    const first =
      allowFemale && guard % 3 === 0
        ? rng.pick(EXEC_FEMALE_FIRST_NAMES)
        : rng.pick(PLAYER_FIRST_NAMES);
    const mid = middleLetters[(guard + rng.int(0, middleLetters.length - 1)) % middleLetters.length];
    const last = rng.pick(SURNAMES);
    const sfx =
      guard < 250
        ? ''
        : tieBreakSuffixes[Math.floor(guard / 250) % tieBreakSuffixes.length];
    candidate = `${prefix}${first} ${mid}. ${last}${sfx}`.trim();
    key = candidate.toLowerCase();
    guard += 1;
    if (guard > 4000) {
      candidate = `${prefix}${first} ${mid}. ${last}-${guard}`.trim();
      key = candidate.toLowerCase();
    }
  } while (usedFullNames.has(key));

  usedFullNames.add(key);
  return candidate;
}

interface PositionPhysicalProfile {
  heightInRange: [number, number];
  weightRange: [number, number];
  subRoles: readonly string[];
  speedBase: [number, number];
  strengthBase: [number, number];
}

const POSITION_PROFILES: Record<Player['pos'], PositionPhysicalProfile> = {
  QB: {
    heightInRange: [72, 78],
    weightRange: [204, 242],
    subRoles: ['Pocket General', 'Dual-Threat Playmaker', 'West-Coast Distributor', 'Gunslinger Cannon'],
    speedBase: [66, 91],
    strengthBase: [64, 80],
  },
  RB: {
    heightInRange: [68, 74],
    weightRange: [195, 236],
    subRoles: ['Power Bruiser', 'Elusive Space Back', '3-Down Dual Threat', 'Outside Zone Slasher'],
    speedBase: [84, 96],
    strengthBase: [72, 88],
  },
  WR: {
    heightInRange: [69, 77],
    weightRange: [178, 224],
    subRoles: ['Deep Threat Burner', 'Route Virtuoso', 'Contested-Catch Alpha', 'Slot YAC Specialist'],
    speedBase: [86, 98],
    strengthBase: [58, 78],
  },
  TE: {
    heightInRange: [75, 79],
    weightRange: [242, 268],
    subRoles: ['Seam Stretcher', 'In-Line Mauler', 'Move H-Back', 'Red-Zone Mismatch'],
    speedBase: [74, 86],
    strengthBase: [78, 92],
  },
  OL: {
    heightInRange: [75, 80],
    weightRange: [300, 348],
    subRoles: ['Pass-Pro Blindside Anchor', 'Power Mauler', 'Zone Technician', 'Pulling Road Grader'],
    speedBase: [54, 70],
    strengthBase: [84, 97],
  },
  DL: {
    heightInRange: [74, 79],
    weightRange: [255, 338],
    subRoles: ['Speed Edge Rusher', 'Interior Penetrator', 'Two-Gap Nose Anchor', 'Power Bull-Rusher'],
    speedBase: [66, 86],
    strengthBase: [83, 97],
  },
  LB: {
    heightInRange: [72, 76],
    weightRange: [226, 255],
    subRoles: ['Sideline-to-Sideline Mike', 'Coverage Sam', 'Blitzing Will', 'Run-Thumper'],
    speedBase: [78, 90],
    strengthBase: [76, 90],
  },
  CB: {
    heightInRange: [70, 75],
    weightRange: [182, 208],
    subRoles: ['Press-Man Island', 'Zone Ballhawk', 'Nickel Slot Shadow', 'Physical Boundary Corner'],
    speedBase: [88, 98],
    strengthBase: [56, 74],
  },
  S: {
    heightInRange: [71, 75],
    weightRange: [196, 218],
    subRoles: ['Single-High Centerfielder', 'Box Enforcer', 'Hybrid Slot Eraser', 'Two-High Quarterback'],
    speedBase: [84, 94],
    strengthBase: [68, 85],
  },
  K: {
    heightInRange: [70, 75],
    weightRange: [185, 215],
    subRoles: ['Big-Leg Bomber', 'Clutch Precision Kicker'],
    speedBase: [58, 72],
    strengthBase: [62, 78],
  },
  P: {
    heightInRange: [72, 77],
    weightRange: [198, 224],
    subRoles: ['Hang-Time Specialist', 'Directional Coffin-Corner'],
    speedBase: [60, 74],
    strengthBase: [64, 79],
  },
};

function formatHeightInches(inches: number): string {
  const ft = Math.floor(inches / 12);
  const rem = inches % 12;
  return `${ft}'${rem}"`;
}

function rollPositionWeightedPersonality(
  pos: Player['pos'],
  isStar: boolean,
  rng: SeededRng,
  forceDiva = false
): { personality: PlayerPersonalityArchetype; leadership: number; egoVolatility: number } {
  if (forceDiva) {
    return {
      personality: 'Spotlight Diva',
      leadership: rng.int(54, 76),
      egoVolatility: rng.int(86, 99),
    };
  }

  const r = rng.next();
  // Position-Weighted Personality Distribution (System Update 3.4)
  if (pos === 'WR' || pos === 'CB') {
    if (r < (isStar ? 0.42 : 0.24)) {
      return {
        personality: 'Spotlight Diva',
        leadership: rng.int(52, 78),
        egoVolatility: rng.int(78, 98),
      };
    }
    if (r < 0.68) {
      return {
        personality: 'Mercenary Bag-Chaser',
        leadership: rng.int(55, 76),
        egoVolatility: rng.int(70, 90),
      };
    }
    if (r < 0.80) {
      return {
        personality: 'Volatile Hothead',
        leadership: rng.int(48, 70),
        egoVolatility: rng.int(80, 96),
      };
    }
    return {
      personality: 'Quiet Lunch-Pail Pro',
      leadership: rng.int(66, 86),
      egoVolatility: rng.int(24, 52),
    };
  }

  if (pos === 'DL') {
    if (r < (isStar ? 0.34 : 0.18)) {
      return {
        personality: 'Spotlight Diva',
        leadership: rng.int(58, 82),
        egoVolatility: rng.int(76, 95),
      };
    }
    if (r < 0.64) {
      return {
        personality: 'Trench Enforcer / Alpha',
        leadership: rng.int(74, 95),
        egoVolatility: rng.int(54, 80),
      };
    }
    if (r < 0.82) {
      return {
        personality: 'Mercenary Bag-Chaser',
        leadership: rng.int(56, 76),
        egoVolatility: rng.int(68, 88),
      };
    }
    return {
      personality: 'Quiet Lunch-Pail Pro',
      leadership: rng.int(68, 88),
      egoVolatility: rng.int(26, 52),
    };
  }

  if (pos === 'OL' || pos === 'TE') {
    if (r < 0.52) {
      return {
        personality: 'Trench Enforcer / Alpha',
        leadership: rng.int(76, 95),
        egoVolatility: rng.int(44, 72),
      };
    }
    if (r < 0.86) {
      return {
        personality: 'Quiet Lunch-Pail Pro',
        leadership: rng.int(70, 90),
        egoVolatility: rng.int(20, 48),
      };
    }
    return {
      personality: 'Mercenary Bag-Chaser',
      leadership: rng.int(58, 76),
      egoVolatility: rng.int(58, 78),
    };
  }

  if (pos === 'QB' || pos === 'LB' || pos === 'S') {
    if (r < (isStar ? 0.62 : 0.44)) {
      return {
        personality: 'Ring-First Field General',
        leadership: rng.int(80, 98),
        egoVolatility: rng.int(34, 62),
      };
    }
    if (r < 0.72 && pos === 'LB') {
      return {
        personality: 'Trench Enforcer / Alpha',
        leadership: rng.int(76, 93),
        egoVolatility: rng.int(50, 76),
      };
    }
    if (r < 0.86) {
      return {
        personality: 'Quiet Lunch-Pail Pro',
        leadership: rng.int(68, 86),
        egoVolatility: rng.int(24, 50),
      };
    }
    return {
      personality: 'Mercenary Bag-Chaser',
      leadership: rng.int(60, 78),
      egoVolatility: rng.int(64, 84),
    };
  }

  // RB, K, P
  if (r < 0.45) {
    return {
      personality: 'Quiet Lunch-Pail Pro',
      leadership: rng.int(64, 86),
      egoVolatility: rng.int(22, 50),
    };
  }
  if (r < 0.75) {
    return {
      personality: 'Mercenary Bag-Chaser',
      leadership: rng.int(56, 76),
      egoVolatility: rng.int(62, 84),
    };
  }
  return {
    personality: 'Ring-First Field General',
    leadership: rng.int(72, 90),
    egoVolatility: rng.int(36, 60),
  };
}

function buildProceduralPlayer(params: {
  id: string;
  pos: Player['pos'];
  unit: Player['unit'];
  ovr: number;
  pot: number;
  age: number;
  rawCapM: number;
  yearsLeft: number;
  isStar: boolean;
  isStarter: boolean;
  forceDiva?: boolean;
  rng: SeededRng;
  usedFullNames: Set<string>;
  blueprintChemistryBoost?: number;
}): Player {
  const {
    id,
    pos,
    unit,
    ovr,
    pot,
    age,
    rawCapM,
    yearsLeft,
    isStar,
    isStarter,
    forceDiva,
    rng,
    usedFullNames,
    blueprintChemistryBoost = 0,
  } = params;

  const profile = POSITION_PROFILES[pos];
  const heightIn = rng.int(profile.heightInRange[0], profile.heightInRange[1]);
  const weightLbs = rng.int(profile.weightRange[0], profile.weightRange[1]);
  const subRoleArchetype = rng.pick(profile.subRoles);
  const college = pickPositionWeightedCollege(pos, rng);
  const hometown = pickHometownForCollege(college, rng);
  const speedRating = clampNum(
    rng.int(profile.speedBase[0], profile.speedBase[1]) + Math.round((ovr - 78) * 0.25),
    48,
    99
  );
  const strengthRating = clampNum(
    rng.int(profile.strengthBase[0], profile.strengthBase[1]) + Math.round((ovr - 78) * 0.25),
    48,
    99
  );
  const awarenessRating = clampNum(
    ovr + rng.int(-5, 6) + Math.min(6, Math.max(0, age - 24)),
    55,
    99
  );
  const durability = clampNum(rng.int(66, 97) - Math.max(0, age - 30) * 2, 52, 99);
  const injuryProneRating = clampNum(100 - durability + rng.int(-6, 6), 5, 92);

  const pers = rollPositionWeightedPersonality(pos, isStar, rng, Boolean(forceDiva));

  const signingBonusProrated = round2Num(rawCapM * (isStar ? 0.34 : isStarter ? 0.24 : 0.14));
  const baseSalary = round2Num(Math.max(0.75, rawCapM - signingBonusProrated));
  const guaranteedRemaining = round2Num(
    baseSalary * (isStar ? 0.65 : isStarter ? 0.35 : 0.08) * Math.min(2.2, yearsLeft * 0.65)
  );

  const ltbeIncentiveM =
    isStar && (pos === 'QB' || pos === 'OL' || pos === 'CB') && rng.chance(0.55)
      ? round2Num(rng.int(2, 6) * 0.5)
      : isStarter && rng.chance(0.18)
      ? 0.75
      : 0;
  const nltbeIncentiveM =
    isStar && (pos === 'WR' || pos === 'DL' || pos === 'LB') && rng.chance(0.6)
      ? round2Num(rng.int(3, 8) * 0.5)
      : isStarter && (pos === 'RB' || pos === 'TE') && rng.chance(0.35)
      ? round2Num(rng.int(2, 5) * 0.5)
      : 0;

  const incentiveMetric =
    pos === 'QB'
      ? '4,300 Pass Yds + Playoff Berth (LTBE)'
      : pos === 'WR'
      ? '1,250 Rec Yds / 10+ TDs (NLTBE)'
      : pos === 'DL' || pos === 'LB'
      ? '12.5+ Sacks / All-Union Selection (NLTBE)'
      : pos === 'RB'
      ? '1,150 Scrimmage Yds (NLTBE)'
      : pos === 'CB' || pos === 'S'
      ? '65% Defensive Snaps + All-Union Showcase (LTBE)'
      : '80% Offensive Snaps Threshold';

  return {
    id,
    name: generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: false, allowSuffix: true }),
    pos,
    unit,
    age,
    accruedSeasons: Math.max(0, age - 22),
    ovr,
    pot,
    footballIq: awarenessRating,
    durability,
    morale: clampNum(
      (forceDiva ? rng.int(54, 70) : rng.int(72, 94)) + blueprintChemistryBoost,
      38,
      98
    ),
    fatigue: isStarter ? rng.int(6, 20) : rng.int(2, 12),
    schemeFit: isStar ? rng.int(80, 97) : isStarter ? rng.int(70, 91) : rng.int(62, 86),
    xp: rng.int(10, 68),
    pitchCount: durability < 72,
    medicalTentForced: false,
    leadership: pers.leadership,
    egoVolatility: pers.egoVolatility,
    personalityArchetype: pers.personality,
    captainSlot: null,
    captainStars: 0,
    suspendedGames: 0,
    suspensionReason: null,
    injuryWeeks: 0,
    injuryType: null,
    baseSalary,
    signingBonusProrated,
    guaranteedRemaining,
    yearsLeft,
    onTradeBlock: false,
    ltbeIncentiveM,
    nltbeIncentiveM,
    incentiveMetric,
    incentiveProgressPct: isStar ? rng.int(72, 92) : isStarter ? rng.int(54, 84) : rng.int(20, 58),
    incentiveEarned: false,
    incentiveBenchedByOwner: false,
    priorSeasonGamesPlayed: durability < 74 ? rng.int(10, 14) : 17,
    perGameRosterBonusM: durability < 74 && isStarter ? 0.85 : 0,
    cantonHofScore: isStar ? rng.int(28, 72) : isStarter ? rng.int(8, 28) : rng.int(0, 8),
    cfaCompPickPoints: isStar ? rng.int(44, 74) : isStarter ? rng.int(24, 45) : rng.int(6, 22),
    allProTier: null,
    college,
    almaMaterCollege: college,
    hometownCity: hometown.hometownCity,
    hometownState: hometown.hometownState,
    heightStr: formatHeightInches(heightIn),
    weightLbs,
    subRoleArchetype,
    speedRating,
    strengthRating,
    awarenessRating,
    injuryProneRating,
  };
}

export type LeagueStartingArchetypeId = 'CONTENDER' | 'PLAYOFF_BUBBLE' | 'MIDDLE' | 'REBUILDER';

export interface RosterPyramidTierSpec {
  archetypeId: LeagueStartingArchetypeId;
  targetTeamOvrRange: [number, number];
  superstarCount: number; // 1-2 per team (90-97 OVR)
  impactCount: number; // 4-6 per team (82-89 OVR)
  solidCount: number; // 14-16 per team (74-81 OVR)
  bridgeCount: number; // 10-12 per team (68-73 OVR)
  backupCount: number; // 12-14 per team (62-67 OVR)
  depthCount: number; // 6-8 per team (55-61 OVR)
  superstarRange: [number, number];
  impactRange: [number, number];
  solidRange: [number, number];
  bridgeRange: [number, number];
  backupRange: [number, number];
  depthRange: [number, number];
}

type PyramidSlotTier = 'SUPERSTAR' | 'IMPACT' | 'SOLID' | 'BRIDGE' | 'BACKUP' | 'DEPTH';

const PYRAMID_TIER_HARD_BOUNDS: Record<PyramidSlotTier, [number, number]> = {
  SUPERSTAR: [90, 97],
  IMPACT: [82, 89],
  SOLID: [74, 81],
  BRIDGE: [68, 73],
  BACKUP: [62, 67],
  DEPTH: [55, 61],
};

function getDefaultPyramidSpecForBlueprint(
  blueprintId: FranchiseBlueprintId,
  archetypeOverride?: LeagueStartingArchetypeId,
  superstarOverride?: 1 | 2
): RosterPyramidTierSpec {
  const arch: LeagueStartingArchetypeId =
    archetypeOverride ||
    (blueprintId === 'GRIDIRON_BOWL_JUGGERNAUT'
      ? 'CONTENDER'
      : blueprintId === 'ROOKIE_QB_WINDOW' ||
        blueprintId === 'BLUE_COLLAR_TRENCH' ||
        blueprintId === 'OFFENSIVE_TRACK_TEAM'
      ? 'PLAYOFF_BUBBLE'
      : blueprintId === 'YOUTH_REBUILD_HOARDER'
      ? 'REBUILDER'
      : 'MIDDLE');

  if (arch === 'CONTENDER') {
    const ss = superstarOverride ?? 2;
    return {
      archetypeId: 'CONTENDER',
      targetTeamOvrRange: [81, 84],
      superstarCount: ss,
      impactCount: 6,
      solidCount: 16,
      bridgeCount: ss === 2 ? 10 : 11,
      backupCount: 12,
      depthCount: 7,
      superstarRange: [90, 95],
      impactRange: [84, 88],
      solidRange: [76, 80],
      bridgeRange: [70, 73],
      backupRange: [64, 67],
      depthRange: [58, 61],
    };
  }
  if (arch === 'PLAYOFF_BUBBLE') {
    const ss = superstarOverride ?? 2;
    return {
      archetypeId: 'PLAYOFF_BUBBLE',
      targetTeamOvrRange: [76, 80],
      superstarCount: ss,
      impactCount: ss === 2 ? 5 : 6,
      solidCount: 15,
      bridgeCount: 11,
      backupCount: 13,
      depthCount: 7,
      superstarRange: [90, 94],
      impactRange: [82, 87],
      solidRange: [75, 79],
      bridgeRange: [69, 73],
      backupRange: [64, 67],
      depthRange: [57, 61],
    };
  }
  if (arch === 'MIDDLE') {
    const ss = superstarOverride ?? 1;
    return {
      archetypeId: 'MIDDLE',
      targetTeamOvrRange: [72, 75],
      superstarCount: ss,
      impactCount: ss === 2 ? 4 : 5,
      solidCount: 15,
      bridgeCount: 11,
      backupCount: 13,
      depthCount: 8,
      superstarRange: [90, 93],
      impactRange: [82, 85],
      solidRange: [74, 78],
      bridgeRange: [69, 73],
      backupRange: [64, 67],
      depthRange: [57, 61],
    };
  }
  // REBUILDER (67-71 Team OVR)
  return {
    archetypeId: 'REBUILDER',
    targetTeamOvrRange: [67, 71],
    superstarCount: 1,
    impactCount: 4,
    solidCount: 14,
    bridgeCount: 12,
    backupCount: 14,
    depthCount: 8,
    superstarRange: [90, 93],
    impactRange: [82, 85],
    solidRange: [74, 77],
    bridgeRange: [69, 72],
    backupRange: [63, 66],
    depthRange: [56, 60],
  };
}

/**
 * v7.7.15: Generates a unique 53-man roster built strictly on a realistic 6-tier
 * Depth-Chart Slot Pyramid (Superstars 1-2, Impact 4-6, Solid 14-16, Bridge 10-12,
 * Backup 12-14, Depth/ST 6-8) tailored to both Franchise Blueprint & League Archetype.
 */
export function buildBlueprintTeamRoster53(
  teamAbbr: string,
  blueprintId: FranchiseBlueprintId,
  rng: SeededRng,
  usedFullNames: Set<string>,
  pyramidSpec?: RosterPyramidTierSpec
): Player[] {
  const bp = FRANCHISE_BLUEPRINTS_META[blueprintId];
  const spec = pyramidSpec || getDefaultPyramidSpecForBlueprint(blueprintId);
  const slots: { pos: Player['pos']; unit: Player['unit']; count: number; starterSlots: number }[] = [
    { pos: 'QB', unit: 'OFF', count: 3, starterSlots: 1 },
    { pos: 'RB', unit: 'OFF', count: 4, starterSlots: 1 },
    { pos: 'WR', unit: 'OFF', count: 7, starterSlots: 3 },
    { pos: 'TE', unit: 'OFF', count: 3, starterSlots: 1 },
    { pos: 'OL', unit: 'OFF', count: 10, starterSlots: 5 },
    { pos: 'DL', unit: 'DEF', count: 8, starterSlots: 4 },
    { pos: 'LB', unit: 'DEF', count: 6, starterSlots: 3 },
    { pos: 'CB', unit: 'DEF', count: 6, starterSlots: 3 },
    { pos: 'S', unit: 'DEF', count: 4, starterSlots: 2 },
    { pos: 'K', unit: 'ST', count: 1, starterSlots: 1 },
    { pos: 'P', unit: 'ST', count: 1, starterSlots: 1 },
  ];

  // Expand all 53 depth-chart slots with realistic positional & blueprint priority
  interface ExpandedSlot {
    pos: Player['pos'];
    unit: Player['unit'];
    depthIdx: number;
    starterSlots: number;
    priorityScore: number;
    tier?: PyramidSlotTier;
  }

  const expanded: ExpandedSlot[] = [];
  for (const slot of slots) {
    let posBias = 0;
    if (slot.pos === 'WR' || slot.pos === 'RB' || slot.pos === 'TE') posBias = bp.offSkillBias;
    else if (slot.pos === 'OL') posBias = bp.olBias;
    else if (slot.pos === 'DL' || slot.pos === 'LB') posBias = bp.defFrontBias;
    else if (slot.pos === 'CB' || slot.pos === 'S') posBias = bp.defBackBias;

    for (let i = 0; i < slot.count; i++) {
      const isPrimaryStarter = i < slot.starterSlots;
      const isRotational = !isPrimaryStarter && i < slot.starterSlots + Math.max(1, Math.ceil((slot.count - slot.starterSlots) * 0.45));
      let priorityScore = 0;

      if (slot.pos === 'QB' && i === 0) {
        if (blueprintId === 'ELITE_DEF_QB_NEEDY' || blueprintId === 'YOUTH_REBUILD_HOARDER') {
          priorityScore = 66 + rng.next() * 4; // Bridge/Solid starter QB
        } else if (blueprintId === 'GRIDIRON_BOWL_JUGGERNAUT' || blueprintId === 'OFFENSIVE_TRACK_TEAM') {
          priorityScore = 108 + rng.next() * 3; // Marquee Superstar/Impact QB1
        } else if (blueprintId === 'ROOKIE_QB_WINDOW') {
          priorityScore = 96 + rng.next() * 3; // High Impact young QB1
        } else {
          priorityScore = 88 + rng.next() * 6;
        }
      } else if (slot.unit === 'ST') {
        // K and P land cleanly in Solid Starter / Bridge tier (70-80 OVR)
        priorityScore = 62 + rng.next() * 6;
      } else if (isPrimaryStarter) {
        const marqueeBonus =
          i === 0 && ['WR', 'DL', 'CB', 'OL', 'LB', 'TE', 'RB', 'S'].includes(slot.pos)
            ? 22 - (slot.pos === 'RB' || slot.pos === 'S' ? 4 : 0)
            : i === 1 && ['WR', 'DL', 'CB', 'OL'].includes(slot.pos)
            ? 10
            : 0;
        const divaWeight =
          blueprintId === 'BIG_MARKET_DIVA_CIRCUS' && i === 0 && (slot.pos === 'WR' || slot.pos === 'CB')
            ? 14
            : 0;
        const trackWrWeight =
          blueprintId === 'OFFENSIVE_TRACK_TEAM' && slot.pos === 'WR' && i < 2 ? 14 : 0;
        const trenchWeight =
          blueprintId === 'BLUE_COLLAR_TRENCH' && (slot.pos === 'OL' || slot.pos === 'DL') && i === 0
            ? 14
            : 0;
        priorityScore =
          72 + marqueeBonus + posBias * 1.4 + divaWeight + trackWrWeight + trenchWeight - i * 3 + rng.next() * 5;
      } else if (isRotational) {
        priorityScore = 44 + posBias * 0.5 - (i - slot.starterSlots) * 5 + rng.next() * 5;
      } else {
        // Backups & End-of-Roster Depth/ST
        const depthPenalty = i === slot.count - 1 ? -14 : -4;
        priorityScore = 24 + depthPenalty - (i - slot.starterSlots) * 4 + rng.next() * 5;
      }

      expanded.push({
        pos: slot.pos,
        unit: slot.unit,
        depthIdx: i,
        starterSlots: slot.starterSlots,
        priorityScore,
      });
    }
  }

  // Sort all 53 slots strictly by priorityScore descending and assign exact 6-tier pyramid counts
  expanded.sort((a, b) => b.priorityScore - a.priorityScore);
  const tierCutoffs: Array<{ tier: PyramidSlotTier; count: number }> = [
    { tier: 'SUPERSTAR', count: spec.superstarCount },
    { tier: 'IMPACT', count: spec.impactCount },
    { tier: 'SOLID', count: spec.solidCount },
    { tier: 'BRIDGE', count: spec.bridgeCount },
    { tier: 'BACKUP', count: spec.backupCount },
    { tier: 'DEPTH', count: spec.depthCount },
  ];
  let cursor = 0;
  for (const tc of tierCutoffs) {
    for (let k = 0; k < tc.count && cursor < expanded.length; k++) {
      expanded[cursor].tier = tc.tier;
      cursor += 1;
    }
  }
  while (cursor < expanded.length) {
    expanded[cursor].tier = 'DEPTH';
    cursor += 1;
  }

  // Restore clean positional order while preserving each slot's assigned pyramid tier
  const posOrder: Record<Player['pos'], number> = {
    QB: 0, RB: 1, WR: 2, TE: 3, OL: 4, DL: 5, LB: 6, CB: 7, S: 8, K: 9, P: 10,
  };
  expanded.sort((a, b) => posOrder[a.pos] - posOrder[b.pos] || a.depthIdx - b.depthIdx);

  const players: Player[] = [];
  let pid = 1;
  let agingMegastarsPlaced = 0;
  let divaStarsPlaced = 0;
  const chemBoost = Math.round((bp.chemistryBase - 80) * 0.4);

  for (const slot of expanded) {
    const tier: PyramidSlotTier = slot.tier || 'DEPTH';
    const isStar = tier === 'SUPERSTAR' || tier === 'IMPACT';
    const isStarter = tier === 'SUPERSTAR' || tier === 'IMPACT' || tier === 'SOLID' || slot.depthIdx < slot.starterSlots;

    const rangeByTier: Record<PyramidSlotTier, [number, number]> = {
      SUPERSTAR: spec.superstarRange,
      IMPACT: spec.impactRange,
      SOLID: spec.solidRange,
      BRIDGE: spec.bridgeRange,
      BACKUP: spec.backupRange,
      DEPTH: spec.depthRange,
    };
    const hardBounds = PYRAMID_TIER_HARD_BOUNDS[tier];
    const [rLo, rHi] = rangeByTier[tier];

    let ovr = clampNum(rng.int(rLo, rHi), hardBounds[0], hardBounds[1]);
    let age: number;
    let pot: number;
    let yearsLeft: number;
    let rawCapM: number;
    let forceDiva = false;

    if (slot.pos === 'QB' && slot.depthIdx === 0) {
      if (blueprintId === 'ROOKIE_QB_WINDOW') {
        age = rng.int(22, 23);
        ovr = clampNum(ovr, Math.max(hardBounds[0], 82), Math.min(hardBounds[1], 88));
        pot = clampNum(ovr + rng.int(5, 8), ovr, 94);
        yearsLeft = 3;
        rawCapM = round2Num(4.8 + rng.next() * 1.4);
      } else if (blueprintId === 'YOUTH_REBUILD_HOARDER') {
        age = rng.int(21, 24);
        pot = clampNum(ovr + rng.int(7, 12), ovr, 89);
        yearsLeft = 4;
        rawCapM = round2Num(3.2 + rng.next() * 2.5);
      } else if (blueprintId === 'ELITE_DEF_QB_NEEDY') {
        age = rng.int(28, 34);
        pot = clampNum(ovr + 1, ovr, Math.min(82, hardBounds[1]));
        yearsLeft = rng.int(1, 2);
        rawCapM = round2Num(7.5 + rng.next() * 5.0);
      } else if (blueprintId === 'AGING_DYNASTY_CAP_HELL') {
        age = rng.int(32, 36);
        pot = ovr;
        yearsLeft = rng.int(1, 3);
        rawCapM = round2Num(38.0 + rng.next() * 6.5);
        agingMegastarsPlaced += 1;
      } else {
        age = tier === 'SUPERSTAR' ? rng.int(25, 31) : rng.int(24, 31);
        pot = age <= 24 ? clampNum(ovr + rng.int(2, 6), ovr, 96) : clampNum(ovr + rng.int(0, 2), ovr, 97);
        yearsLeft = rng.int(2, 5);
        rawCapM = round2Num(22 + Math.max(0, ovr - 76) * 1.7);
      }
    } else {
      if (blueprintId === 'BIG_MARKET_DIVA_CIRCUS' && isStar && divaStarsPlaced < 2 && ['WR', 'CB', 'DL'].includes(slot.pos)) {
        forceDiva = true;
        divaStarsPlaced += 1;
      }
      if (blueprintId === 'AGING_DYNASTY_CAP_HELL' && isStar && agingMegastarsPlaced < 4) {
        age = rng.int(31, 35);
        agingMegastarsPlaced += 1;
      } else if (blueprintId === 'YOUTH_REBUILD_HOARDER') {
        age = tier === 'SUPERSTAR' || tier === 'IMPACT' ? rng.int(22, 25) : rng.int(21, 24);
      } else if (tier === 'SUPERSTAR') {
        age = rng.int(24, 30);
      } else if (tier === 'IMPACT') {
        age = rng.int(23, 30);
      } else if (tier === 'SOLID') {
        age = rng.int(23, 30);
      } else if (tier === 'BRIDGE') {
        age = rng.int(22, 30);
      } else if (tier === 'BACKUP') {
        age = rng.int(21, 28);
      } else {
        age = rng.int(21, 25);
      }

      // Realistic POT caps per tier so 5-season progression stays in equilibrium (~4-5 rising stars replace ~4-5 aging superstars per year)
      if (tier === 'SUPERSTAR') {
        pot = age <= 26 ? clampNum(ovr + rng.int(1, 3), ovr, 97) : ovr;
      } else if (tier === 'IMPACT') {
        const isAscendingBlueChip = age <= 24 && rng.chance(0.45);
        pot = isAscendingBlueChip
          ? clampNum(ovr + rng.int(4, 7), Math.max(ovr + 2, 90), 94)
          : age <= 26
          ? clampNum(ovr + rng.int(1, 3), ovr, 89)
          : clampNum(ovr + rng.int(0, 1), ovr, 89);
      } else if (tier === 'SOLID') {
        pot = age <= 23
          ? clampNum(ovr + rng.int(5, 9), ovr + 3, 88)
          : age <= 25
          ? clampNum(ovr + rng.int(2, 5), ovr, 85)
          : clampNum(ovr + rng.int(0, 2), ovr, 82);
      } else if (tier === 'BRIDGE') {
        pot = age <= 23
          ? clampNum(ovr + rng.int(5, 9), ovr + 3, 82)
          : age <= 25
          ? clampNum(ovr + rng.int(2, 5), ovr, 78)
          : clampNum(ovr + rng.int(0, 2), ovr, 75);
      } else if (tier === 'BACKUP') {
        pot = age <= 24 ? clampNum(ovr + rng.int(4, 9), ovr + 2, 76) : clampNum(ovr + rng.int(0, 2), ovr, 70);
      } else {
        pot = age <= 24 ? clampNum(ovr + rng.int(4, 9), ovr + 2, 72) : clampNum(ovr + rng.int(0, 2), ovr, 65);
      }

      yearsLeft = tier === 'SUPERSTAR' || tier === 'IMPACT' ? rng.int(2, 5) : rng.int(1, 4);
      if (slot.unit === 'ST') {
        rawCapM = round2Num(1.5 + rng.next() * 2.2);
      } else if (tier === 'SUPERSTAR') {
        rawCapM = round2Num(21 + (ovr - 90) * 1.9);
      } else if (tier === 'IMPACT') {
        rawCapM = round2Num(11 + (ovr - 82) * 1.25);
      } else if (tier === 'SOLID') {
        rawCapM = round2Num(3.4 + (ovr - 74) * 0.65);
      } else if (tier === 'BRIDGE') {
        rawCapM = round2Num(1.5 + (ovr - 68) * 0.25);
      } else {
        rawCapM = round2Num(0.85 + Math.max(0, ovr - 58) * 0.08);
      }
    }

    const builtPlayer = buildProceduralPlayer({
      id: `p_${teamAbbr}_${pid++}`,
      pos: slot.pos,
      unit: slot.unit,
      ovr,
      pot,
      age,
      rawCapM,
      yearsLeft,
      isStar,
      isStarter,
      forceDiva,
      rng,
      usedFullNames,
      blueprintChemistryBoost: chemBoost,
    });
    builtPlayer.devTrait =
      tier === 'SUPERSTAR'
        ? ovr >= 94
          ? 'X-Factor'
          : 'Superstar'
        : tier === 'IMPACT' && pot >= 90
        ? 'Superstar'
        : tier === 'IMPACT' || (tier === 'SOLID' && pot >= 85)
        ? 'Star'
        : 'Normal';
    players.push(builtPlayer);
  }

  // Assign 6 Official Team Captains ("C" Gold Patch: 2 OFF, 2 DEF, 1 ST, 1 AT_LARGE)
  const assignCaptain = (slot: CaptainSlotId, candidate: Player | undefined, stars: number) => {
    if (candidate) {
      candidate.captainSlot = slot;
      candidate.captainStars = stars;
    }
  };
  const offCands = players
    .filter((p) => p.unit === 'OFF')
    .sort((a, b) => b.leadership + b.ovr - (a.leadership + a.ovr));
  const defCands = players
    .filter((p) => p.unit === 'DEF')
    .sort((a, b) => b.leadership + b.ovr - (a.leadership + a.ovr));
  const stCands = players
    .filter((p) => p.unit === 'ST')
    .sort((a, b) => b.leadership + b.ovr - (a.leadership + a.ovr));

  assignCaptain('OFF1', offCands[0], 4);
  assignCaptain('OFF2', offCands[1], 3);
  assignCaptain('DEF1', defCands[0], 4);
  assignCaptain('DEF2', defCands[1], 2);
  assignCaptain('ST1', stCands[0], 3);
  const atLarge = players
    .filter((p) => !p.captainSlot)
    .sort((a, b) => b.leadership + b.ovr - (a.leadership + a.ovr))[0];
  assignCaptain('AT_LARGE', atLarge, 2);

  // Normalize total active cap hit across 53 players to match Blueprint's target payroll range!
  const targetPayrollM =
    bp.targetPayrollRangeM[0] +
    rng.next() * (bp.targetPayrollRangeM[1] - bp.targetPayrollRangeM[0]);

  // Keep Rookie QB's cheap $5M rookie deal protected when scaling
  const rookieQbId = blueprintId === 'ROOKIE_QB_WINDOW' ? players.find((p) => p.pos === 'QB')?.id : null;
  const currentSum = players.reduce(
    (s, p) => s + p.baseSalary + p.signingBonusProrated + (p.ltbeIncentiveM || 0),
    0
  );
  const scale = currentSum > 10 ? targetPayrollM / currentSum : 1;

  return players.map((p) => {
    if (p.id === rookieQbId) return p;
    return {
      ...p,
      baseSalary: round2Num(Math.max(0.75, p.baseSalary * scale)),
      signingBonusProrated: round2Num(p.signingBonusProrated * scale),
      guaranteedRemaining: round2Num(p.guaranteedRemaining * scale),
    };
  });
}

/**
 * Generates a unique 17-man (16+1) Practice Squad for a franchise.
 */
export function buildProceduralPracticeSquad17(
  teamAbbr: string,
  rng: SeededRng,
  usedFullNames: Set<string>
): Player[] {
  const templates: { pos: Player['pos']; unit: Player['unit'] }[] = [
    { pos: 'QB', unit: 'OFF' },
    { pos: 'RB', unit: 'OFF' },
    { pos: 'RB', unit: 'OFF' },
    { pos: 'WR', unit: 'OFF' },
    { pos: 'WR', unit: 'OFF' },
    { pos: 'WR', unit: 'OFF' },
    { pos: 'TE', unit: 'OFF' },
    { pos: 'OL', unit: 'OFF' },
    { pos: 'OL', unit: 'OFF' },
    { pos: 'OL', unit: 'OFF' },
    { pos: 'DL', unit: 'DEF' },
    { pos: 'DL', unit: 'DEF' },
    { pos: 'LB', unit: 'DEF' },
    { pos: 'LB', unit: 'DEF' },
    { pos: 'CB', unit: 'DEF' },
    { pos: 'CB', unit: 'DEF' },
    { pos: 'S', unit: 'DEF' },
  ];

  return templates.map((t, idx) => {
    const ovr = rng.int(56, 64);
    const age = rng.int(21, 24);
    const pot = clampNum(ovr + rng.int(5, 12), ovr, 78);
    return buildProceduralPlayer({
      id: `ps_${teamAbbr}_${idx + 1}`,
      pos: t.pos,
      unit: t.unit,
      ovr,
      pot,
      age,
      rawCapM: 0.79,
      yearsLeft: 1,
      isStar: false,
      isStarter: false,
      rng,
      usedFullNames,
    });
  });
}

/**
 * v7.7.15: Generates a 300-player Procedural Free Agent Pool with realistic OVR cap:
 * mostly 58-70 OVR (median ~63-64 <= 68), with at most 8 aging veterans at 71-75 OVR.
 */
export function buildProceduralFreeAgentPool300(
  rng: SeededRng,
  usedFullNames: Set<string>
): Player[] {
  const posList: { pos: Player['pos']; unit: Player['unit']; weight: number }[] = [
    { pos: 'QB', unit: 'OFF', weight: 18 },
    { pos: 'RB', unit: 'OFF', weight: 26 },
    { pos: 'WR', unit: 'OFF', weight: 44 },
    { pos: 'TE', unit: 'OFF', weight: 20 },
    { pos: 'OL', unit: 'OFF', weight: 48 },
    { pos: 'DL', unit: 'DEF', weight: 42 },
    { pos: 'LB', unit: 'DEF', weight: 32 },
    { pos: 'CB', unit: 'DEF', weight: 34 },
    { pos: 'S', unit: 'DEF', weight: 24 },
    { pos: 'K', unit: 'ST', weight: 6 },
    { pos: 'P', unit: 'ST', weight: 6 },
  ];

  // Exactly 8 aging veteran headliners (71-75 OVR, age 30-35) across 8 core positions
  const vetHeadlinerPositions = new Set<Player['pos']>(['QB', 'RB', 'WR', 'OL', 'DL', 'LB', 'CB', 'S']);
  const vetPlaced = new Set<Player['pos']>();

  const pool: Player[] = [];
  let idx = 1;
  posList.forEach((item) => {
    for (let i = 0; i < item.weight; i++) {
      const isAgingVetHeadliner =
        i === 0 && vetHeadlinerPositions.has(item.pos) && !vetPlaced.has(item.pos);
      if (isAgingVetHeadliner) {
        vetPlaced.add(item.pos);
      }
      const isRotationalDepth = !isAgingVetHeadliner && i < Math.floor(item.weight * 0.34);
      const ovr = isAgingVetHeadliner
        ? rng.int(71, 75)
        : isRotationalDepth
        ? rng.int(65, 70)
        : rng.int(58, 64);
      const age = isAgingVetHeadliner
        ? rng.int(30, 35)
        : isRotationalDepth
        ? rng.int(24, 31)
        : rng.int(22, 28);
      const pot = isAgingVetHeadliner
        ? ovr
        : age <= 24
        ? clampNum(ovr + rng.int(4, 10), ovr, 76)
        : ovr;
      const rawCapM = round2Num(
        isAgingVetHeadliner
          ? 2.8 + (ovr - 70) * 0.65
          : Math.max(0.85, (ovr - 58) * 0.22 + 0.85)
      );
      pool.push(
        buildProceduralPlayer({
          id: `fa_univ_${idx++}`,
          pos: item.pos,
          unit: item.unit,
          ovr,
          pot,
          age,
          rawCapM,
          yearsLeft: 1,
          isStar: false,
          isStarter: isAgingVetHeadliner,
          rng,
          usedFullNames,
        })
      );
    }
  });
  return pool;
}

const HC_SPECIALTIES = [
  'CEO Culture Builder & 4th-Down Aggressor',
  'Offensive Play-Calling Architect & Motion Guru',
  'Defensive Culture Tactician & Trench Leader',
  'Analytics-Driven Clock & Situational Master',
  'Players-First Locker Room Unifier',
];
const OC_SPECIALTIES = [
  'Motion West-Coast & Play-Action Sequencer',
  'Vertical Air-Raid & Deep Shot Architect',
  'Wide-Zone Outside Run & Bootleg Designer',
  'Power Gap-Scheme & Red-Zone Specialist',
  'Spread RPO & Tempo Innovator',
];
const DC_SPECIALTIES = [
  'Disguised Two-High & Creeping Sim-Pressures',
  'Aggressive Zero-Blitz & Press-Man Hunter',
  'Wide-9 Four-Man Rush & Cover-3 Shell',
  'Multiple 3-4 Two-Gap & Zone-Match Tactician',
  'Nickel Sub-Package & Quarters Coverage Guru',
];

/**
 * Generates a completely unique 35-person Coaching Staff & Front Office/Medical
 * roster for a team, preserving every exact `id` and `bearsTier` expected by the app.
 */
export function buildProceduralTeamStaff35(
  templateStaff35: StaffMember[],
  blueprintId: FranchiseBlueprintId,
  rng: SeededRng,
  usedFullNames: Set<string>,
  archetypeId?: LeagueStartingArchetypeId
): StaffMember[] {
  const bp = FRANCHISE_BLUEPRINTS_META[blueprintId];
  const staffQualityBias =
    archetypeId === 'CONTENDER'
      ? 5
      : archetypeId === 'PLAYOFF_BUBBLE'
      ? 1
      : archetypeId === 'MIDDLE'
      ? -3
      : archetypeId === 'REBUILDER'
      ? -7
      : blueprintId === 'GRIDIRON_BOWL_JUGGERNAUT'
      ? 4
      : blueprintId === 'BLUE_COLLAR_TRENCH' || blueprintId === 'ROOKIE_QB_WINDOW'
      ? 2
      : blueprintId === 'YOUTH_REBUILD_HOARDER'
      ? -5
      : 0;
  const volatileOwnerRel = blueprintId === 'BIG_MARKET_DIVA_CIRCUS';

  return templateStaff35.map((tpl) => {
    const isMedical = tpl.dept === 'Medical';
    const allowFemale = tpl.dept === 'Front Office' || isMedical || tpl.bearsTier === 6;
    const uniqueName = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: allowFemale,
      allowSuffix: !isMedical && rng.chance(0.1),
      prefix: isMedical ? 'Dr.' : undefined,
    });

    const rating = clampNum(tpl.rating + staffQualityBias + rng.int(-6, 6), 66, 97);
    const teachingRating = clampNum(tpl.teachingRating + staffQualityBias + rng.int(-6, 6), 65, 98);
    const schemeAdaptation = clampNum(tpl.schemeAdaptation + staffQualityBias + rng.int(-6, 6), 65, 98);
    const age = clampNum((tpl.age ?? 44) + rng.int(-7, 7), 27, 68);
    const ownerRelationship = volatileOwnerRel
      ? rng.int(-38, 35)
      : clampNum(bp.chemistryBase - 35 + rng.int(-20, 28), -40, 88);
    const trustScore = volatileOwnerRel
      ? rng.int(38, 68)
      : clampNum(bp.chemistryBase - 8 + rng.int(-12, 12), 45, 95);

    let specialtyTag = tpl.specialtyTag;
    if (tpl.id === 'hc') specialtyTag = rng.pick(HC_SPECIALTIES);
    else if (tpl.id === 'oc') specialtyTag = rng.pick(OC_SPECIALTIES);
    else if (tpl.id === 'dc') specialtyTag = rng.pick(DC_SPECIALTIES);

    const ambitions: StaffMember['ambition'][] = ['Loyal Veteran', 'Coordinator Track', 'HC Aspirant'];
    const ambition =
      tpl.id === 'hc' || tpl.id === 'gm' || isMedical
        ? 'Loyal Veteran'
        : rng.pick(ambitions);

    const staffCollege = pickPositionWeightedCollege(undefined, rng);
    const staffHometown = pickHometownForCollege(staffCollege, rng);

    return {
      ...tpl,
      name: uniqueName,
      age,
      rating,
      teachingRating,
      schemeAdaptation,
      ownerRelationship,
      trustScore,
      ambition,
      specialtyTag,
      salary: round2Num(Math.max(0.45, tpl.salary * (0.85 + rng.next() * 0.35))),
      years: rng.int(1, 4),
      almaMaterCollege: staffCollege,
      hometownCity: staffHometown.hometownCity,
      hometownState: staffHometown.hometownState,
    };
  });
}

const CSUITE_ARCHETYPES: readonly CSuiteArchetype[] = [
  'Wall Street Rainmaker',
  'Civic & Stadium MasterBuilder',
  'Football-First Cap Strategist',
  'Cost-Cutting Hatchet Man',
];

export function buildProceduralTeamCSuite(
  templateCSuite: CSuiteState,
  rng: SeededRng,
  usedFullNames: Set<string>
): CSuiteState {
  const ceoName = generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: true, allowSuffix: false });
  const presName = generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: true, allowSuffix: false });
  const ceoArch = rng.pick(CSUITE_ARCHETYPES);
  const presArch = rng.pick(CSUITE_ARCHETYPES);

  const ceoCollege = pickPositionWeightedCollege(undefined, rng);
  const ceoHt = pickHometownForCollege(ceoCollege, rng);
  const presCollege = pickPositionWeightedCollege(undefined, rng);
  const presHt = pickHometownForCollege(presCollege, rng);

  return {
    ...templateCSuite,
    ceo: {
      ...templateCSuite.ceo,
      name: ceoName,
      age: rng.int(42, 64),
      archetype: ceoArch,
      salaryM: round2Num(5.5 + rng.next() * 5.0),
      yearsRemaining: rng.int(2, 5),
      ownerRelationship: rng.int(35, 80),
      trust: rng.int(65, 92),
      capitalMarketsRating: rng.int(72, 96),
      boardroomInfluence: rng.int(70, 95),
      escrowDiscipline: rng.int(72, 95),
      almaMaterCollege: ceoCollege,
      hometownCity: ceoHt.hometownCity,
      hometownState: ceoHt.hometownState,
    },
    president: {
      ...templateCSuite.president,
      name: presName,
      age: rng.int(40, 62),
      archetype: presArch,
      salaryM: round2Num(4.2 + rng.next() * 4.2),
      yearsRemaining: rng.int(2, 5),
      ownerRelationship: rng.int(35, 82),
      trust: rng.int(66, 92),
      corporatePartnerships: rng.int(72, 96),
      civicLobbying: rng.int(70, 95),
      venueOperations: rng.int(72, 95),
      almaMaterCollege: presCollege,
      hometownCity: presHt.hometownCity,
      hometownState: presHt.hometownState,
    },
    candidatePool: templateCSuite.candidatePool.map((cand) => {
      const cCollege = pickPositionWeightedCollege(undefined, rng);
      const cHt = pickHometownForCollege(cCollege, rng);
      return {
        ...cand,
        name: generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: true, allowSuffix: false }),
        archetype: rng.pick(CSUITE_ARCHETYPES),
        almaMaterCollege: cCollege,
        hometownCity: cHt.hometownCity,
        hometownState: cHt.hometownState,
      };
    }),
  };
}

export function buildProceduralCityHall(
  cityName: string,
  templateCityHall: LeagueState['cityHall'],
  rng: SeededRng,
  usedFullNames: Set<string>
): LeagueState['cityHall'] {
  const mayorPerson = generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: true, allowSuffix: false });
  const council: CityCouncilMember[] = templateCityHall.council.map((c, idx) => {
    const titlePrefix = idx % 2 === 0 ? 'Councilman' : 'Councilwoman';
    const person = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: idx % 2 === 1,
      allowSuffix: false,
    });
    return {
      ...c,
      name: `${titlePrefix} ${person}`,
      supportScore: rng.int(34, 72),
    };
  });

  return {
    ...templateCityHall,
    mayorName: `Mayor ${mayorPerson} (${cityName})`,
    mayorApproval: rng.int(46, 74),
    council,
  };
}

export function buildProceduralDraftClass250(
  seasonYear: number,
  rng: SeededRng,
  usedFullNames: Set<string>
): DraftProspect[] {
  const posPool: { pos: Player['pos']; unit: Player['unit'] }[] = [
    { pos: 'QB', unit: 'OFF' },
    { pos: 'RB', unit: 'OFF' },
    { pos: 'WR', unit: 'OFF' },
    { pos: 'WR', unit: 'OFF' },
    { pos: 'TE', unit: 'OFF' },
    { pos: 'OL', unit: 'OFF' },
    { pos: 'OL', unit: 'OFF' },
    { pos: 'DL', unit: 'DEF' },
    { pos: 'DL', unit: 'DEF' },
    { pos: 'LB', unit: 'DEF' },
    { pos: 'CB', unit: 'DEF' },
    { pos: 'CB', unit: 'DEF' },
    { pos: 'S', unit: 'DEF' },
  ];

  const prospects: DraftProspect[] = [];
  const medicalGrades: DraftProspect['medicalGrade'][] = [
    'Clean (A)',
    'Clean (A)',
    'Clean (A)',
    'Minor History (B)',
    'Red Flag Knee/Back (D)',
  ];
  for (let i = 1; i <= 320; i++) {
    const slot = rng.pick(posPool);
    const projectedRound = clampNum(Math.ceil(i / 32), 1, 7) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    // v7.7.14 Realistic Pro-League Entry OVR/POT Curve (Hard cap 80 OVR for rare generational Top-2 prospects)
    const rOvr = rng.next();
    const rPot = rng.next();
    const rGen = rng.next();
    let ovr: number;
    let pot: number;
    if (i <= 10) {
      // Top-10 / Elite Round 1: 74-79 OVR (rare generational cap 80 OVR), 84-95 POT
      const t = (i - 1) / 9;
      const isGenerational = i <= 2 && rGen < 0.25;
      ovr = isGenerational
        ? 80
        : clampNum(Math.round(78.8 - t * 4.4 + (rOvr * 2.4 - 1.2)), 74, 79);
      pot = clampNum(Math.round(93.5 - t * 6.5 + (rPot * 4.5 - 2.2)), Math.max(84, ovr + 6), 95);
    } else if (i <= 32) {
      // Mid-to-Late Round 1: 70-75 OVR, 78-89 POT
      const t = (i - 11) / 21;
      ovr = clampNum(Math.round(74.6 - t * 4.2 + (rOvr * 2.2 - 1.1)), 70, 75);
      pot = clampNum(Math.round(87.5 - t * 6.5 + (rPot * 5.0 - 2.5)), Math.max(78, ovr + 5), 89);
    } else if (i <= 96) {
      // Rounds 2-3: 66-71 OVR, 73-85 POT
      const t = (i - 33) / 63;
      ovr = clampNum(Math.round(70.7 - t * 4.4 + (rOvr * 2.2 - 1.1)), 66, 71);
      pot = clampNum(Math.round(83.5 - t * 7.5 + (rPot * 5.0 - 2.5)), Math.max(73, ovr + 5), 85);
    } else if (i <= 160) {
      // Rounds 4-5: 61-66 OVR, 67-80 POT
      const t = (i - 97) / 63;
      ovr = clampNum(Math.round(65.7 - t * 4.4 + (rOvr * 2.2 - 1.1)), 61, 66);
      pot = clampNum(Math.round(78.0 - t * 7.5 + (rPot * 6.0 - 3.0)), Math.max(67, ovr + 4), 80);
    } else if (i <= 224) {
      // Rounds 6-7: 56-62 OVR, 62-75 POT
      const t = (i - 161) / 63;
      ovr = clampNum(Math.round(61.5 - t * 4.8 + (rOvr * 2.2 - 1.1)), 56, 62);
      pot = clampNum(Math.round(73.5 - t * 8.0 + (rPot * 5.0 - 2.5)), Math.max(62, ovr + 4), 75);
    } else {
      // Post-Draft UDFA Sleepers (ranks 225-320): 56-60 OVR (keeps Rd 7 pool avg cleanly 56-62), 62-75 POT
      const t = (i - 225) / 95;
      ovr = clampNum(Math.round(59.4 - t * 2.8 + (rOvr * 2.0 - 1.0)), 56, 60);
      pot = clampNum(Math.round(71.0 - t * 5.0 + (rPot * 7.0 - 3.0)), Math.max(62, ovr + 4), 75);
    }
    const pers = rollPositionWeightedPersonality(slot.pos, projectedRound <= 2, rng, false);

    const prCollege = pickPositionWeightedCollege(slot.pos, rng);
    const prHometown = pickHometownForCollege(prCollege, rng);

    prospects.push({
      id: `draft_${seasonYear}_p${i}`,
      rank: i,
      name: generateUniquePersonName(rng, usedFullNames, { allowFemaleFirst: false, allowSuffix: true }),
      pos: slot.pos,
      college: prCollege,
      almaMaterCollege: prCollege,
      hometownCity: prHometown.hometownCity,
      hometownState: prHometown.hometownState,
      age: rng.int(21, 23),
      ovr,
      pot,
      archetype: pers.personality,
      fortyYardDash: Number(
        (slot.pos === 'WR' || slot.pos === 'CB'
          ? 4.28 + rng.next() * 0.24
          : slot.pos === 'OL' || slot.pos === 'DL'
          ? 4.78 + rng.next() * 0.45
          : 4.44 + rng.next() * 0.34
        ).toFixed(2)
      ),
      footballIq: clampNum(ovr + rng.int(-6, 10), 48, 96),
      medicalGrade: rng.pick(medicalGrades),
      projectedRound,
    });
  }
  return prospects;
}

export interface ProceduralLeagueUniverseResult {
  universeMode: UniverseGenerationMode;
  universeSeed: string;
  uniqueNamedEntitiesCount: number;
  allTeamsLeagueRosters: Record<string, TeamFullOrganization>;
  owners: FranchiseOwner[];
  proceduralFreeAgentPool: Player[];
  customDraftClass: DraftProspect[];
}

export interface GenerateUniverseInputs {
  rawOwners: FranchiseOwner[];
  userTeamId: string;
  seasonYear: number;
  salaryCapM: number;
  mode: UniverseGenerationMode;
  seed?: string;
  templateStaff35: StaffMember[];
  templateCSuite: CSuiteState;
  buildCityHallFn: (city: string) => LeagueState['cityHall'];
  buildStadiumMasterPlanFn: (city: string) => StadiumMasterPlanState;
  buildLocalMediaFn: (city: string, abbr: string) => LocalMediaRightsState;
  buildTeamDraftPicksFn: (abbr: string, priorRank: number, seasonYear: number) => FranchiseOwner['rivalPicks'];
  computeRatingsFn: (roster: Player[], staff: StaffMember[]) => { ovr: number; off: number; def: number; coachRating: number };
}

/**
 * Master 32-Team Procedural Universe Generator (`ProceduralLeagueGenerator` + `ProceduralBusinessAndVenueGenerator`).
 * Guarantees 0 cloned rosters, 0 shared business/venue states, 0 duplicate names across ~4,300+ entities,
 * 8 distinct Roster Blueprints, 8 distinct Business/Venue Blueprints, 160+ Corporate Sponsors, and 32 unique City Halls.
 */
export function generateProceduralLeagueUniverse(
  inputs: GenerateUniverseInputs
): ProceduralLeagueUniverseResult {
  const universeMode: UniverseGenerationMode = inputs.mode || 'FRESH_RANDOMIZED';
  const universeSeed =
    universeMode === 'CANONICAL_SEEDED'
      ? (inputs.seed || '').trim() || CANONICAL_DEFAULT_UNIVERSE_SEED
      : (inputs.seed || '').trim() || generateFreshUniverseSeed();

  const rng = createSeededRng(universeSeed);
  const usedFullNames = new Set<string>();
  const usedActiveStadiumSponsors = new Set<string>();

  // v7.7.15: Distribute 32 teams across exact League Starting Archetypes:
  // 5 Contenders (81-84), 10 Playoff Bubble (76-80), 11 Middle (72-75), 6 Rebuilders (67-71)
  // paired cleanly with all 8 Franchise Blueprints (4 of each) + hard league cap of 46 Superstars (>=90 OVR, strictly inside 35-55)!
  const pairedSlots: Array<{
    blueprintId: FranchiseBlueprintId;
    archetypeId: LeagueStartingArchetypeId;
    superstarCount: 1 | 2;
  }> = [
    // 5 Contenders (5 x 2 = 10 Superstars)
    { blueprintId: 'GRIDIRON_BOWL_JUGGERNAUT', archetypeId: 'CONTENDER', superstarCount: 2 },
    { blueprintId: 'GRIDIRON_BOWL_JUGGERNAUT', archetypeId: 'CONTENDER', superstarCount: 2 },
    { blueprintId: 'GRIDIRON_BOWL_JUGGERNAUT', archetypeId: 'CONTENDER', superstarCount: 2 },
    { blueprintId: 'GRIDIRON_BOWL_JUGGERNAUT', archetypeId: 'CONTENDER', superstarCount: 2 },
    { blueprintId: 'ROOKIE_QB_WINDOW', archetypeId: 'CONTENDER', superstarCount: 2 },
    // 10 Playoff Bubble (6 x 2 + 4 x 1 = 16 Superstars)
    { blueprintId: 'ROOKIE_QB_WINDOW', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'ROOKIE_QB_WINDOW', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'ROOKIE_QB_WINDOW', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 1 },
    { blueprintId: 'BLUE_COLLAR_TRENCH', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'BLUE_COLLAR_TRENCH', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'BLUE_COLLAR_TRENCH', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 1 },
    { blueprintId: 'BLUE_COLLAR_TRENCH', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 1 },
    { blueprintId: 'OFFENSIVE_TRACK_TEAM', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'OFFENSIVE_TRACK_TEAM', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 2 },
    { blueprintId: 'OFFENSIVE_TRACK_TEAM', archetypeId: 'PLAYOFF_BUBBLE', superstarCount: 1 },
    // 11 Middle (3 x 2 + 8 x 1 = 14 Superstars)
    { blueprintId: 'OFFENSIVE_TRACK_TEAM', archetypeId: 'MIDDLE', superstarCount: 2 },
    { blueprintId: 'ELITE_DEF_QB_NEEDY', archetypeId: 'MIDDLE', superstarCount: 2 },
    { blueprintId: 'ELITE_DEF_QB_NEEDY', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'ELITE_DEF_QB_NEEDY', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'ELITE_DEF_QB_NEEDY', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'AGING_DYNASTY_CAP_HELL', archetypeId: 'MIDDLE', superstarCount: 2 },
    { blueprintId: 'AGING_DYNASTY_CAP_HELL', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'AGING_DYNASTY_CAP_HELL', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'AGING_DYNASTY_CAP_HELL', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'BIG_MARKET_DIVA_CIRCUS', archetypeId: 'MIDDLE', superstarCount: 1 },
    { blueprintId: 'BIG_MARKET_DIVA_CIRCUS', archetypeId: 'MIDDLE', superstarCount: 1 },
    // 6 Rebuilders (6 x 1 = 6 Superstars) -> Grand Total = 46 Superstars (>=90 OVR)
    { blueprintId: 'BIG_MARKET_DIVA_CIRCUS', archetypeId: 'REBUILDER', superstarCount: 1 },
    { blueprintId: 'BIG_MARKET_DIVA_CIRCUS', archetypeId: 'REBUILDER', superstarCount: 1 },
    { blueprintId: 'YOUTH_REBUILD_HOARDER', archetypeId: 'REBUILDER', superstarCount: 1 },
    { blueprintId: 'YOUTH_REBUILD_HOARDER', archetypeId: 'REBUILDER', superstarCount: 1 },
    { blueprintId: 'YOUTH_REBUILD_HOARDER', archetypeId: 'REBUILDER', superstarCount: 1 },
    { blueprintId: 'YOUTH_REBUILD_HOARDER', archetypeId: 'REBUILDER', superstarCount: 1 },
  ];

  const businessBlueprintPool: BusinessVenueBlueprintId[] = [];
  for (let rep = 0; rep < Math.ceil(inputs.rawOwners.length / BUSINESS_VENUE_BLUEPRINT_ORDER.length); rep++) {
    businessBlueprintPool.push(...BUSINESS_VENUE_BLUEPRINT_ORDER);
  }
  const shuffledPairedSlots = rng.shuffle(pairedSlots.slice(0, inputs.rawOwners.length));
  const shuffledBusinessBlueprints = rng.shuffle(businessBlueprintPool.slice(0, inputs.rawOwners.length));

  const allTeamsLeagueRosters: Record<string, TeamFullOrganization> = {};
  const syncedOwners: FranchiseOwner[] = [];

  inputs.rawOwners.forEach((rawOwner, idx) => {
    const slotCfg = shuffledPairedSlots[idx % shuffledPairedSlots.length];
    const blueprintId = slotCfg.blueprintId;
    const bp = FRANCHISE_BLUEPRINTS_META[blueprintId];
    const pyramidSpec = getDefaultPyramidSpecForBlueprint(
      blueprintId,
      slotCfg.archetypeId,
      slotCfg.superstarCount
    );
    const businessBlueprintId = shuffledBusinessBlueprints[idx % shuffledBusinessBlueprints.length];

    // Unique Rival Owner Name
    const uniqueOwnerName = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: true,
      allowSuffix: true,
    });

    // Unique 53-Man Roster (6-tier depth-chart pyramid) + Unique 17-Man PS + 35-Man Staff + C-Suite
    const roster53 = buildBlueprintTeamRoster53(
      rawOwner.abbr,
      blueprintId,
      rng,
      usedFullNames,
      pyramidSpec
    );
    const practiceSquad17 = buildProceduralPracticeSquad17(rawOwner.abbr, rng, usedFullNames);
    const staff35 = buildProceduralTeamStaff35(
      inputs.templateStaff35,
      blueprintId,
      rng,
      usedFullNames,
      slotCfg.archetypeId
    );
    const cSuite = buildProceduralTeamCSuite(inputs.templateCSuite, rng, usedFullNames);

    // Unique Business, Stadium, Practice Facility (T1-T4), 160+ Corporate Sponsorships, Debt & City Hall
    const biz = buildProceduralTeamBusinessAndVenueBundle({
      owner: rawOwner,
      blueprintId: businessBlueprintId,
      seasonYear: inputs.seasonYear,
      teamPresidentCorporateRating: cSuite.president.corporatePartnerships,
      rng,
      usedFullNames,
      usedActiveStadiumSponsors,
      generateUniquePersonName,
      templateCityHall: inputs.buildCityHallFn(rawOwner.city),
      templateStadiumMasterPlan: inputs.buildStadiumMasterPlanFn(rawOwner.city),
      templateLocalMedia: inputs.buildLocalMediaFn(rawOwner.city, rawOwner.abbr),
    });

    const offensiveScheme = rng.pick(bp.preferredOffSchemes);
    const defensiveScheme = rng.pick(bp.preferredDefSchemes);
    let ratings = inputs.computeRatingsFn(roster53, staff35);

    // Gentle within-tier OVR calibration so every team hits its exact archetype OVR band
    // (Contenders 81-84, Playoff Bubble 76-80, Middle 72-75, Rebuilders 67-71) without ever
    // violating any player's pyramid tier band or crushing backup/depth OVR!
    const [targetMinOvr, targetMaxOvr] = pyramidSpec.targetTeamOvrRange;
    for (let pass = 0; pass < 24; pass++) {
      if (ratings.ovr >= targetMinOvr && ratings.ovr <= targetMaxOvr) break;
      const dir = ratings.ovr < targetMinOvr ? 1 : -1;
      if (pass % 2 === 0) {
        // Gentle half-step on coaches + schemeFit (max ~0.5 OVR change per pass -> zero overshoot)
        for (const st of staff35) {
          if (st.id === 'hc' || st.id === 'oc' || st.id === 'dc' || st.bearsTier === 4) {
            st.rating = clampNum(st.rating + dir, 62, 97);
            st.schemeAdaptation = clampNum(st.schemeAdaptation + dir, 62, 97);
          }
        }
        for (const pl of roster53) {
          pl.schemeFit = clampNum(pl.schemeFit + dir * 2, 58, 97);
        }
      } else {
        // Gentle rotating sweep across ALL 53 slots strictly within each player's pyramid tier bounds
        let nudged = 0;
        const startOffset = (pass * 11) % roster53.length;
        for (let step = 0; step < roster53.length && nudged < 12; step++) {
          const pl = roster53[(startOffset + step) % roster53.length];
          const prev = pl.ovr;
          if (pl.ovr >= 90) {
            pl.ovr = clampNum(pl.ovr + dir, 90, 97);
          } else if (pl.ovr >= 82) {
            pl.ovr = clampNum(pl.ovr + dir, 82, 89);
          } else if (pl.ovr >= 74) {
            pl.ovr = clampNum(pl.ovr + dir, 74, 81);
          } else if (pl.ovr >= 68) {
            pl.ovr = clampNum(pl.ovr + dir, 68, 73);
          }
          if (pl.ovr !== prev) {
            nudged += 1;
            if (pl.pot < pl.ovr) pl.pot = pl.ovr;
          }
        }
      }
      ratings = inputs.computeRatingsFn(roster53, staff35);
    }

    const deadCapThisYear =
      blueprintId === 'AGING_DYNASTY_CAP_HELL'
        ? round2Num(8.5 + rng.next() * 5.0)
        : blueprintId === 'BIG_MARKET_DIVA_CIRCUS'
        ? round2Num(3.5 + rng.next() * 3.5)
        : round2Num(rng.next() * 2.5);

    // v7.3.1: Realistic Day-1 Cap Ceiling Guard — keep even Cap-Hell dynasties within a playable cap crunch (max -$14M over cap, never -$34M)
    let payrollM = round2Num(
      roster53.reduce(
        (sum, p) => sum + p.baseSalary + p.signingBonusProrated + (p.ltbeIncentiveM || 0),
        0
      )
    );
    const maxAllowedTotalCapM = round2Num(
      inputs.salaryCapM + (blueprintId === 'AGING_DYNASTY_CAP_HELL' ? 12.0 : 2.0)
    );
    if (payrollM + deadCapThisYear > maxAllowedTotalCapM) {
      let excessM = round2Num(payrollM + deadCapThisYear - maxAllowedTotalCapM);
      const vetOrder = roster53
        .map((p, i) => ({ i, hit: p.baseSalary }))
        .sort((a, b) => b.hit - a.hit);
      for (const item of vetOrder) {
        if (excessM <= 0.05) break;
        const p = roster53[item.i];
        const trim = Math.min(excessM, Math.max(0, round2Num(p.baseSalary - 1.2)));
        if (trim > 0) {
          p.baseSalary = round2Num(p.baseSalary - trim);
          excessM = round2Num(excessM - trim);
        }
      }
      payrollM = round2Num(
        roster53.reduce(
          (sum, p) => sum + p.baseSalary + p.signingBonusProrated + (p.ltbeIncentiveM || 0),
          0
        )
      );
    }
    const capSpaceM = round2Num(inputs.salaryCapM - payrollM - deadCapThisYear);

    const totalStadiumCap = biz.stadium.lowerCap + biz.stadium.clubCap + biz.stadium.suiteCap;

    allTeamsLeagueRosters[rawOwner.id] = {
      teamId: rawOwner.id,
      abbr: rawOwner.abbr,
      blueprintId,
      blueprintTitle: bp.title,
      blueprintSummary: bp.summary,
      businessBlueprintId: biz.businessBlueprintId,
      businessBlueprintTitle: biz.businessBlueprintTitle,
      businessBlueprintSummary: biz.businessBlueprintSummary,
      offensiveScheme,
      defensiveScheme,
      roster: roster53,
      practiceSquad: practiceSquad17,
      staff: staff35,
      cSuite,
      cityHall: biz.cityHall,
      deadCapThisYear,
      deadCapNextYear: blueprintId === 'AGING_DYNASTY_CAP_HELL' ? round2Num(6.0 + rng.next() * 5.0) : 0,
      liquidCashM: biz.liquidCashM,
      lockerRoomChemistry: clampNum(bp.chemistryBase + rng.int(-4, 4), 48, 96),
      fanMorale: biz.fanMorale,
      fanPulseLoyaltyFloorPct: biz.fanPulseLoyaltyFloorPct,
      stadiumName: biz.stadium.name,
      roofType: biz.stadium.roofType || 'Open-Air',
      stadium: biz.stadium,
      pricing: biz.pricing,
      stadiumMasterPlan: biz.stadiumMasterPlan,
      practiceFacility: biz.practiceFacility,
      namingRights: biz.namingRights,
      creditDesk: biz.creditDesk,
      ownerPerks: biz.ownerPerks,
      localMedia: biz.localMedia,
      ledger: [],
      localMedianIncomeK: biz.localMedianIncomeK,
      priceElasticityMult: biz.priceElasticityMult,
    };

    // Build rival picks (+ extra picks for Youth Rebuild & Rookie QB Window blueprints)
    const basePicks = inputs.buildTeamDraftPicksFn(
      rawOwner.abbr,
      rawOwner.priorStandingsRank || idx + 1,
      inputs.seasonYear
    );
    const extraPicks = [];
    for (let ep = 0; ep < bp.extraDraftPicksCount; ep++) {
      const rd = ((ep % 3) + 1) as 1 | 2 | 3;
      extraPicks.push({
        id: `pk_extra_${rawOwner.abbr}_${inputs.seasonYear + 1}_r${rd}_${ep}`,
        year: inputs.seasonYear + 1,
        round: rd,
        overallSlot: (rd - 1) * 32 + rng.int(4, 28),
        fromTeamAbbr: rawOwner.abbr,
        note: `Acquired ${inputs.seasonYear + 1} Rd ${rd} Blueprint Trade Asset (${bp.shortTag})`,
      });
    }

    // Tradeable core (top 14 stars + depth from that team's real 53-man roster!)
    const rivalRosterCore = [...roster53]
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 14)
      .map((pl, pIdx) => ({ ...pl, onTradeBlock: pIdx === 3 || pIdx === 9 }));

    syncedOwners.push({
      ...rawOwner,
      isUser: rawOwner.id === inputs.userTeamId,
      ownerName: uniqueOwnerName,
      ovr: ratings.ovr,
      off: ratings.off,
      def: ratings.def,
      coachRating: ratings.coachRating,
      capSpaceM,
      teamLiquidCashM: biz.liquidCashM,
      stadiumName: biz.stadium.name,
      stadiumCapacity: totalStadiumCap,
      roofType: biz.stadium.roofType || 'Open-Air',
      blueprintId,
      blueprintTitle: bp.title,
      businessBlueprintId: biz.businessBlueprintId,
      businessBlueprintTitle: biz.businessBlueprintTitle,
      rivalRoster: rivalRosterCore,
      rivalPicks: [...basePicks, ...extraPicks],
    });
  });

  // 300 Unique Procedural Free Agents + 250 Unique Draft Prospects
  const proceduralFreeAgentPool = buildProceduralFreeAgentPool300(rng, usedFullNames);
  const customDraftClass = buildProceduralDraftClass250(inputs.seasonYear, rng, usedFullNames);

  return {
    universeMode,
    universeSeed,
    uniqueNamedEntitiesCount: usedFullNames.size,
    allTeamsLeagueRosters,
    owners: syncedOwners,
    proceduralFreeAgentPool,
    customDraftClass,
  };
}

/**
 * Audit helper used by QA Smoke Tester 3.6.1 to verify 0 duplicate names across
 * all 32 teams' rosters & staffs, 32 independent roster arrays (zero shared refs or
 * matching roster[0].name), distinct team OVRs/Cap Spaces, and total unique entities.
 */
export function audit32TeamUniverseUniqueness(state: LeagueState): {
  teamCount: number;
  duplicateNamesFound: number;
  sharedRosterRefOrLeadFound: number;
  sampleTeamSummaries: { abbr: string; ovr: number; capSpaceM: number; blueprint: string; qb1: string; hc: string }[];
  distinctOvrCount: number;
  distinctCapCount: number;
  totalUniqueEntities: number;
  passed: boolean;
} {
  const orgMap = state.allTeamsLeagueRosters || {};
  const teamIds = Object.keys(orgMap);
  const seenNames = new Set<string>();
  const seenRosterRefs = new Set<Player[]>();
  const seenLeadPlayerNames = new Set<string>();
  const seenRosterChecksums = new Set<string>();
  let duplicateNamesFound = 0;
  let sharedRosterRefOrLeadFound = 0;

  const track = (name: string | undefined) => {
    if (!name) return;
    const key = name.trim().toLowerCase();
    if (!key) return;
    if (seenNames.has(key)) {
      duplicateNamesFound += 1;
    } else {
      seenNames.add(key);
    }
  };

  teamIds.forEach((tid) => {
    const org = orgMap[tid];
    if (!org || !Array.isArray(org.roster) || org.roster.length === 0) {
      sharedRosterRefOrLeadFound += 1;
      return;
    }
    if (seenRosterRefs.has(org.roster)) {
      sharedRosterRefOrLeadFound += 1;
    } else {
      seenRosterRefs.add(org.roster);
    }
    const leadKey = (org.roster[0]?.name || '').trim().toLowerCase();
    if (!leadKey || seenLeadPlayerNames.has(leadKey)) {
      sharedRosterRefOrLeadFound += 1;
    } else {
      seenLeadPlayerNames.add(leadKey);
    }
    const checksum = org.roster
      .slice(0, 5)
      .map((p) => `${p.name}:${p.ovr}`)
      .join('|');
    if (seenRosterChecksums.has(checksum)) {
      sharedRosterRefOrLeadFound += 1;
    } else {
      seenRosterChecksums.add(checksum);
    }

    org.roster.forEach((p) => track(p.name));
    (org.practiceSquad || []).forEach((p) => track(p.name));
    (org.staff || []).forEach((s) => track(s.name));
    if (org.cSuite?.ceo?.name) track(org.cSuite.ceo.name);
    if (org.cSuite?.president?.name) track(org.cSuite.president.name);
  });

  (state.proceduralFreeAgentPool || []).forEach((p) => track(p.name));
  (state.customDraftClass || []).forEach((d) => track(d.name));

  const ovrSet = new Set<number>();
  const capSet = new Set<number>();
  const sampleTeamSummaries: {
    abbr: string;
    ovr: number;
    capSpaceM: number;
    blueprint: string;
    qb1: string;
    hc: string;
  }[] = [];

  (state.owners || []).forEach((o) => {
    ovrSet.add(o.ovr);
    capSet.add(Math.round(o.capSpaceM));
    if (sampleTeamSummaries.length < 4) {
      const org = orgMap[o.id];
      const qb1 = org?.roster.find((p) => p.pos === 'QB')?.name || 'N/A';
      const hc = org?.staff.find((s) => s.id === 'hc')?.name || 'N/A';
      sampleTeamSummaries.push({
        abbr: o.abbr,
        ovr: o.ovr,
        capSpaceM: o.capSpaceM,
        blueprint: org?.blueprintTitle || o.blueprintTitle || 'Standard',
        qb1,
        hc,
      });
    }
  });

  const totalUniqueEntities = Math.max(seenNames.size, state.uniqueNamedEntitiesCount || 0);
  const passed =
    teamIds.length >= 32 &&
    duplicateNamesFound === 0 &&
    sharedRosterRefOrLeadFound === 0 &&
    ovrSet.size >= 6 &&
    capSet.size >= 10 &&
    totalUniqueEntities >= 3200;

  return {
    teamCount: teamIds.length,
    duplicateNamesFound,
    sharedRosterRefOrLeadFound,
    sampleTeamSummaries,
    distinctOvrCount: ovrSet.size,
    distinctCapCount: capSet.size,
    totalUniqueEntities,
    passed,
  };
}

/**
 * Patch 3.6.1 Self-Heal: Guarantees 32 independent 53-man rosters + 17-man practice squads,
 * eliminates 100% of player/coach/executive/owner/mayor/FA/draft name & ID collisions across
 * legacy or mid-season saves, and syncs distinct Team OVRs & Cap Spaces onto `owners`.
 */
export function repairAndDeduplicate32TeamUniverse(
  state: LeagueState,
  computeRatingsFn: (roster: Player[], staff: StaffMember[]) => { ovr: number; off: number; def: number; coachRating: number }
): {
  nextState: LeagueState;
  duplicatesRepaired: number;
  teamsRegenerated: number;
} {
  const seed = `${state.universeSeed || CANONICAL_DEFAULT_UNIVERSE_SEED}-DEDUP`;
  const rng = createSeededRng(seed);
  const usedFullNames = new Set<string>();
  const usedIds = new Set<string>();
  let duplicatesRepaired = 0;
  let teamsRegenerated = 0;

  const orgMap: Record<string, TeamFullOrganization> = { ...(state.allTeamsLeagueRosters || {}) };

  const claimUniqueName = (
    currentName: string | undefined,
    opts?: { allowFemaleFirst?: boolean; allowSuffix?: boolean; prefix?: string }
  ): string => {
    const trimmed = (currentName || '').trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !usedFullNames.has(key)) {
      usedFullNames.add(key);
      return trimmed;
    }
    duplicatesRepaired += 1;
    return generateUniquePersonName(rng, usedFullNames, opts);
  };

  const claimUniqueId = (currentId: string | undefined, fallbackPrefix: string): string => {
    const trimmed = (currentId || '').trim();
    if (trimmed && !usedIds.has(trimmed)) {
      usedIds.add(trimmed);
      return trimmed;
    }
    let idx = 1;
    let candidate = `${fallbackPrefix}_${idx}`;
    while (usedIds.has(candidate)) {
      idx += 1;
      candidate = `${fallbackPrefix}_${idx}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  // First process the active USER team so its live players/staff take priority in `usedFullNames`
  const orderedTeamIds = [
    state.userTeamId,
    ...state.owners.map((o) => o.id).filter((id) => id !== state.userTeamId),
  ];

  const seenRosterRefs = new Set<Player[]>();
  const seenLeadNames = new Set<string>();

  // Keep user team's root roster & staff synced into orgMap[userTeamId] before deduplicating
  if (orgMap[state.userTeamId]) {
    orgMap[state.userTeamId] = {
      ...orgMap[state.userTeamId],
      roster: state.roster,
      practiceSquad: state.practiceSquad || orgMap[state.userTeamId].practiceSquad || [],
      staff: state.staff,
      cSuite: state.cSuite || orgMap[state.userTeamId].cSuite,
      cityHall: state.cityHall || orgMap[state.userTeamId].cityHall,
    };
  }

  orderedTeamIds.forEach((tid, teamOrderIdx) => {
    const owner = state.owners.find((o) => o.id === tid);
    const existing = orgMap[tid];
    if (!owner || !existing) return;

    const isUser = tid === state.userTeamId;
    const bpKeys = Object.keys(FRANCHISE_BLUEPRINTS_META) as FranchiseBlueprintId[];
    const blueprintId: FranchiseBlueprintId =
      existing.blueprintId ||
      owner.blueprintId ||
      bpKeys[teamOrderIdx % bpKeys.length];

    // Check if this AI team shares a roster array reference, shares roster[0], or has an invalid roster size
    const rawRoster = Array.isArray(existing.roster) ? existing.roster : [];
    const leadKey = (rawRoster[0]?.name || '').trim().toLowerCase();
    const needsFreshAiRoster =
      !isUser &&
      (rawRoster.length < 40 ||
        seenRosterRefs.has(rawRoster) ||
        !leadKey ||
        seenLeadNames.has(leadKey));

    let cleanRoster: Player[];
    if (needsFreshAiRoster) {
      cleanRoster = buildBlueprintTeamRoster53(owner.abbr, blueprintId, rng, usedFullNames);
      teamsRegenerated += 1;
    } else {
      cleanRoster = rawRoster.map((p, idx) => {
        const uniqueName = claimUniqueName(p.name, { allowFemaleFirst: false, allowSuffix: true });
        const uniqueId = claimUniqueId(p.id, `p_${owner.abbr}_${idx + 1}`);
        if (uniqueName === p.name && uniqueId === p.id) return { ...p };
        return { ...p, id: uniqueId, name: uniqueName };
      });
    }

    seenRosterRefs.add(cleanRoster);
    if (cleanRoster[0]?.name) {
      seenLeadNames.add(cleanRoster[0].name.trim().toLowerCase());
    }

    // Practice squad (independent 17-man array per team)
    const rawPs = Array.isArray(existing.practiceSquad) ? existing.practiceSquad : [];
    const cleanPracticeSquad: Player[] =
      !isUser && rawPs.length < 12
        ? buildProceduralPracticeSquad17(owner.abbr, rng, usedFullNames)
        : rawPs.map((p, idx) => {
            const uniqueName = claimUniqueName(p.name, { allowFemaleFirst: false, allowSuffix: true });
            const uniqueId = claimUniqueId(p.id, `ps_${owner.abbr}_${idx + 1}`);
            return uniqueName === p.name && uniqueId === p.id ? { ...p } : { ...p, id: uniqueId, name: uniqueName };
          });

    // Staff (35 unique coaches/execs per team)
    const cleanStaff: StaffMember[] = (existing.staff || []).map((s) => {
      const isMedicalOrAnalytics =
        s.dept === 'Medical' || s.dept === 'Strength & Analytics' || s.dept === 'Front Office';
      const uniqueName = claimUniqueName(s.name, {
        allowFemaleFirst: isMedicalOrAnalytics,
        allowSuffix: false,
      });
      return uniqueName === s.name ? { ...s } : { ...s, name: uniqueName };
    });

    // C-Suite
    const cleanCSuite = existing.cSuite
      ? {
          ...existing.cSuite,
          ceo: {
            ...existing.cSuite.ceo,
            name: claimUniqueName(existing.cSuite.ceo.name, { allowFemaleFirst: true, allowSuffix: false }),
          },
          president: {
            ...existing.cSuite.president,
            name: claimUniqueName(existing.cSuite.president.name, { allowFemaleFirst: true, allowSuffix: false }),
          },
        }
      : existing.cSuite;

    orgMap[tid] = {
      ...existing,
      blueprintId,
      roster: cleanRoster,
      practiceSquad: cleanPracticeSquad,
      staff: cleanStaff,
      cSuite: cleanCSuite,
    };
  });

  // Deduplicate Procedural Free Agent Pool (removing any name already on a roster/staff/PS)
  const cleanFaPool = (state.proceduralFreeAgentPool || []).map((p, idx) => {
    const uniqueName = claimUniqueName(p.name, { allowFemaleFirst: false, allowSuffix: true });
    const uniqueId = claimUniqueId(p.id, `fa_univ_${idx + 1}`);
    return uniqueName === p.name && uniqueId === p.id ? p : { ...p, id: uniqueId, name: uniqueName };
  });

  // Deduplicate Draft Class (removing any name already on a roster/staff/FA pool)
  const cleanDraftClass = (state.customDraftClass || []).map((d, idx) => {
    const uniqueName = claimUniqueName(d.name, { allowFemaleFirst: false, allowSuffix: true });
    const uniqueId = claimUniqueId(d.id, `pr_${state.seasonYear}_${idx + 1}`);
    return uniqueName === d.name && uniqueId === d.id ? d : { ...d, id: uniqueId, name: uniqueName };
  });

  // Sync owners' OVR / OFF / DEF / CapSpaceM & unique ownerName so all 32 teams maintain distinct spread
  const cleanOwners = state.owners.map((o) => {
    const org = orgMap[o.id];
    const cleanOwnerName = claimUniqueName(o.ownerName, { allowFemaleFirst: true, allowSuffix: false });
    if (!org) return { ...o, ownerName: cleanOwnerName };
    const ratings = computeRatingsFn(org.roster, org.staff);
    const payrollM = round2Num(
      org.roster.reduce(
        (sum, p) => sum + p.baseSalary + p.signingBonusProrated + (p.ltbeIncentiveM || 0),
        0
      )
    );
    const capSpaceM = round2Num(state.salaryCap - payrollM - (org.deadCapThisYear || 0));
    return {
      ...o,
      ownerName: cleanOwnerName,
      ovr: ratings.ovr,
      off: ratings.off,
      def: ratings.def,
      coachRating: ratings.coachRating,
      capSpaceM: o.id === state.userTeamId ? Math.max(0, capSpaceM) : capSpaceM,
      rivalRoster:
        o.id === state.userTeamId
          ? o.rivalRoster
          : [...org.roster].sort((a, b) => b.ovr - a.ovr).slice(0, 14),
    };
  });

  const userOrg = orgMap[state.userTeamId];
  return {
    nextState: {
      ...state,
      roster: userOrg ? userOrg.roster : state.roster,
      practiceSquad: userOrg ? userOrg.practiceSquad : state.practiceSquad,
      staff: userOrg ? userOrg.staff : state.staff,
      cSuite: userOrg ? userOrg.cSuite : state.cSuite,
      owners: cleanOwners,
      proceduralFreeAgentPool: cleanFaPool,
      customDraftClass: cleanDraftClass,
      allTeamsLeagueRosters: orgMap,
      uniqueNamedEntitiesCount: Math.max(usedFullNames.size, state.uniqueNamedEntitiesCount || 0),
    },
    duplicatesRepaired,
    teamsRegenerated,
  };
}
