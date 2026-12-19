// ============================================================================
// MULTI-BIOME STADIUM VISUAL MANIFEST (12 WIDE-AERIAL 16:9 ESTABLISHING SHOTS)
// v7.4.1 — STRICT ROOF-TYPE FIRST RESOLVER
// ----------------------------------------------------------------------------
// All assets live in /public/assets/stadiums/*.webp (1280x720, zero save bloat).
// Every asset is tagged with explicit { roofType, biome, tier } metadata.
// Resolution strictly filters by `stadium.roofType` FIRST before scoring
// City Hall construction path, franchise biome, or stadium age/tier so a
// Fixed Dome can NEVER render an Open-Air stadium image.
// ============================================================================

export type StadiumVisualArchetypeId =
  | 'classic_open_air'
  | 'retro_brick'
  | 'aging_dome'
  | 'canopy_renovation'
  | 'suburban_retractable'
  | 'downtown_megaplex'
  | 'snowy_riverfront'
  | 'coastal_waterfront'
  | 'desert_dome'
  | 'mountain_bowl'
  | 'euro_international'
  | 'modern_glass_dome';

export type StadiumCanonicalRoofType = 'Fixed Dome' | 'Retractable' | 'Open-Air' | 'Canopy';

export type StadiumBiomeTag =
  | 'temperate'
  | 'urban'
  | 'cold'
  | 'coastal'
  | 'desert'
  | 'mountain'
  | 'suburban'
  | 'downtown'
  | 'international';

export type StadiumVisualTier = 'legacy' | 'standard' | 'modern' | 'flagship';

export interface StadiumVisualMeta {
  id: StadiumVisualArchetypeId;
  url: string;
  label: string;
  climateTag: string;
  roofType: StadiumCanonicalRoofType;
  biome: StadiumBiomeTag;
  tier: StadiumVisualTier;
  roofCategory: 'Open-Air' | 'Translucent Canopy' | 'Retractable Roof' | 'Fixed Dome';
}

export const STADIUM_VISUAL_MANIFEST: Readonly<Record<StadiumVisualArchetypeId, StadiumVisualMeta>> = {
  classic_open_air: {
    id: 'classic_open_air',
    url: '/assets/stadiums/classic_open_air.webp',
    label: 'Classic Open-Air Bowl',
    climateTag: 'Temperate Primetime',
    roofType: 'Open-Air',
    biome: 'temperate',
    tier: 'standard',
    roofCategory: 'Open-Air',
  },
  retro_brick: {
    id: 'retro_brick',
    url: '/assets/stadiums/retro_brick.webp',
    label: 'Retro Brick Urban Bowl',
    climateTag: 'Heritage Metro',
    roofType: 'Open-Air',
    biome: 'urban',
    tier: 'legacy',
    roofCategory: 'Open-Air',
  },
  aging_dome: {
    id: 'aging_dome',
    url: '/assets/stadiums/aging_dome.webp',
    label: 'Classic Concrete Dome',
    climateTag: 'Indoor Turf',
    roofType: 'Fixed Dome',
    biome: 'urban',
    tier: 'legacy',
    roofCategory: 'Fixed Dome',
  },
  canopy_renovation: {
    id: 'canopy_renovation',
    url: '/assets/stadiums/canopy_renovation.webp',
    label: 'Translucent Canopy Renovation',
    climateTag: 'Weather-Shielded',
    roofType: 'Canopy',
    biome: 'coastal',
    tier: 'modern',
    roofCategory: 'Translucent Canopy',
  },
  suburban_retractable: {
    id: 'suburban_retractable',
    url: '/assets/stadiums/suburban_retractable.webp',
    label: 'Suburban Retractable Village',
    climateTag: 'Climate-Controlled',
    roofType: 'Retractable',
    biome: 'suburban',
    tier: 'modern',
    roofCategory: 'Retractable Roof',
  },
  downtown_megaplex: {
    id: 'downtown_megaplex',
    url: '/assets/stadiums/downtown_megaplex.webp',
    label: 'Downtown Retractable Megaplex',
    climateTag: 'Skyline Showcase',
    roofType: 'Retractable',
    biome: 'downtown',
    tier: 'flagship',
    roofCategory: 'Retractable Roof',
  },
  snowy_riverfront: {
    id: 'snowy_riverfront',
    url: '/assets/stadiums/snowy_riverfront.webp',
    label: 'Snowy Riverfront Fortress',
    climateTag: 'Cold-Weather Elements',
    roofType: 'Open-Air',
    biome: 'cold',
    tier: 'standard',
    roofCategory: 'Open-Air',
  },
  coastal_waterfront: {
    id: 'coastal_waterfront',
    url: '/assets/stadiums/coastal_waterfront.webp',
    label: 'Coastal Waterfront Harbor',
    climateTag: 'Ocean Breeze',
    roofType: 'Open-Air',
    biome: 'coastal',
    tier: 'standard',
    roofCategory: 'Open-Air',
  },
  desert_dome: {
    id: 'desert_dome',
    url: '/assets/stadiums/desert_dome.webp',
    label: 'Desert Copper Dome',
    climateTag: 'Arid Climate-Controlled',
    roofType: 'Fixed Dome',
    biome: 'desert',
    tier: 'modern',
    roofCategory: 'Fixed Dome',
  },
  mountain_bowl: {
    id: 'mountain_bowl',
    url: '/assets/stadiums/mountain_bowl.webp',
    label: 'High-Altitude Mountain Bowl',
    climateTag: 'Mile-High Elevation',
    roofType: 'Open-Air',
    biome: 'mountain',
    tier: 'standard',
    roofCategory: 'Open-Air',
  },
  euro_international: {
    id: 'euro_international',
    url: '/assets/stadiums/euro_international.webp',
    label: 'European International Arena',
    climateTag: 'Global Series Showcase',
    roofType: 'Canopy',
    biome: 'international',
    tier: 'flagship',
    roofCategory: 'Translucent Canopy',
  },
  modern_glass_dome: {
    id: 'modern_glass_dome',
    url: '/assets/stadiums/modern_glass_dome.webp',
    label: 'Modern Arched Glass Dome',
    climateTag: 'Indoor Showcase',
    roofType: 'Fixed Dome',
    biome: 'cold',
    tier: 'modern',
    roofCategory: 'Fixed Dome',
  },
} as const;

export const ALL_STADIUM_VISUAL_URLS: readonly string[] = Object.values(STADIUM_VISUAL_MANIFEST).map(
  (m) => m.url
);

/**
 * Canonical 32-Team NFU Franchise Stadium Visual Preference (used ONLY when matching roofType).
 */
export const FRANCHISE_STADIUM_VISUAL_MAP: Readonly<Record<string, StadiumVisualArchetypeId>> = {
  // AGC East
  NYE: 'classic_open_air',
  BOS: 'snowy_riverfront',
  MIA: 'coastal_waterfront',
  BUF: 'snowy_riverfront',
  // AGC North
  PIT: 'snowy_riverfront',
  BAL: 'retro_brick',
  CLE: 'retro_brick',
  CIN: 'snowy_riverfront',
  // AGC South
  HOU: 'suburban_retractable',
  JAX: 'coastal_waterfront',
  NSH: 'classic_open_air',
  IND: 'modern_glass_dome',
  // AGC West
  KCA: 'classic_open_air',
  DEN: 'mountain_bowl',
  LAS: 'desert_dome',
  LAC: 'suburban_retractable',
  // NGC East
  DAL: 'suburban_retractable',
  PHI: 'retro_brick',
  WAS: 'retro_brick',
  NJT: 'classic_open_air',
  // NGC North
  CHI: 'snowy_riverfront',
  DET: 'modern_glass_dome',
  MIN: 'modern_glass_dome',
  GBY: 'snowy_riverfront',
  // NGC South
  ATL: 'downtown_megaplex',
  NOR: 'aging_dome',
  CAR: 'classic_open_air',
  TPA: 'coastal_waterfront',
  // NGC West
  SFO: 'coastal_waterfront',
  SEA: 'coastal_waterfront',
  PHX: 'desert_dome',
  LAR: 'downtown_megaplex',
} as const;

export const CONSTRUCTION_PATH_STADIUM_VISUAL_MAP: Readonly<
  Record<string, StadiumVisualArchetypeId>
> = {
  PATH_1_TRANSLUCENT_CANOPY_RENO: 'canopy_renovation',
  PATH_2_SUBURBAN_DOME_VILLAGE: 'suburban_retractable',
  PATH_3_DOWNTOWN_MEGA_DOME: 'downtown_megaplex',
  PATH_4_OUT_OF_MARKET_RELOCATION: 'downtown_megaplex',
} as const;

/**
 * Normalizes any raw roofType string (or venue name / City Hall path fallback)
 * into one of the 4 canonical roof buckets:
 *   'Fixed Dome' | 'Retractable' | 'Open-Air' | 'Canopy'
 */
export function normalizeStadiumRoofType(
  rawRoofType?: string | null,
  stadiumName?: string | null,
  completedConstructionPath?: string | null
): StadiumCanonicalRoofType {
  const pathKey = (completedConstructionPath || '').trim();
  if (pathKey === 'PATH_1_TRANSLUCENT_CANOPY_RENO') return 'Canopy';
  if (pathKey === 'PATH_3_DOWNTOWN_MEGA_DOME') return 'Retractable';
  if (pathKey === 'PATH_2_SUBURBAN_DOME_VILLAGE') {
    if (rawRoofType && /fixed/i.test(rawRoofType)) return 'Fixed Dome';
    return 'Retractable';
  }

  const r = (rawRoofType || '').trim();
  if (r) {
    if (/canopy/i.test(r)) return 'Canopy';
    if (/retract/i.test(r)) return 'Retractable';
    if (/fixed|dome|indoor|enclosed/i.test(r)) return 'Fixed Dome';
    if (/open/i.test(r)) return 'Open-Air';
  }

  const name = (stadiumName || '').trim();
  if (name) {
    if (/canopy/i.test(name)) return 'Canopy';
    if (/retract/i.test(name)) return 'Retractable';
    if (/dome/i.test(name)) return 'Fixed Dome';
  }

  return 'Open-Air';
}

export function resolveCityBiomeTag(cityOrVenue?: string): StadiumBiomeTag {
  const s = (cityOrVenue || '').toLowerCase();
  if (/london|wembley|tottenham|munich|allianz|madrid|bernabeu|paris|stade|frankfurt|dublin|berlin|rome|barcelona/.test(s)) {
    return 'international';
  }
  if (/denver|salt lake|mexico|azteca|calgary|albuquerque|boise/.test(s)) {
    return 'mountain';
  }
  if (/phoenix|arizona|las vegas|vegas|tucson|el paso|san antonio|austin/.test(s)) {
    return 'desert';
  }
  if (/miami|tampa|jacksonville|san diego|seattle|san francisco|oakland|honolulu|orlando|rio|maracana|vancouver|portland|new york harbor/.test(s)) {
    return 'coastal';
  }
  if (/buffalo|green bay|chicago|pittsburgh|cincinnati|boston|new england|toronto|montreal|edmonton|winnipeg|ottawa|minneapolis|minnesota|detroit|indianapolis/.test(s)) {
    return 'cold';
  }
  if (/baltimore|philadelphia|cleveland|washington|st\.?\s*louis|columbus|louisville|birmingham|memphis|new orleans|superdome|syracuse/.test(s)) {
    return 'urban';
  }
  if (/atlanta|los angeles|new york|manhattan|downtown/.test(s)) {
    return 'downtown';
  }
  if (/dallas|houston|arlington|inglewood|sacramento|oklahoma|suburb/.test(s)) {
    return 'suburban';
  }
  return 'temperate';
}

export function resolveCityBiomeArchetype(cityOrVenue?: string): StadiumVisualArchetypeId {
  const s = (cityOrVenue || '').toLowerCase();
  if (/london|wembley|tottenham|munich|allianz|madrid|bernabeu|paris|stade|frankfurt|dublin|berlin|rome|barcelona/.test(s)) {
    return 'euro_international';
  }
  if (/denver|salt lake|mexico|azteca|calgary|albuquerque|boise/.test(s)) {
    return 'mountain_bowl';
  }
  if (/phoenix|arizona|las vegas|vegas|tucson|el paso|san antonio|austin/.test(s)) {
    return 'desert_dome';
  }
  if (/miami|tampa|jacksonville|san diego|seattle|san francisco|oakland|honolulu|orlando|rio|maracana|vancouver|portland|new york harbor/.test(s)) {
    return 'coastal_waterfront';
  }
  if (/buffalo|green bay|chicago|pittsburgh|cincinnati|boston|new england|toronto|montreal|edmonton|winnipeg|ottawa|minneapolis/.test(s)) {
    return 'snowy_riverfront';
  }
  if (/baltimore|philadelphia|cleveland|washington|st\.?\s*louis|columbus|louisville|birmingham|memphis/.test(s)) {
    return 'retro_brick';
  }
  if (/new orleans|superdome|syracuse|dome/.test(s)) {
    return 'aging_dome';
  }
  if (/minnesota|detroit|indianapolis|melbourne/.test(s)) {
    return 'modern_glass_dome';
  }
  if (/dallas|houston|arlington|los angeles|inglewood|atlanta|sacramento|oklahoma/.test(s)) {
    return 'suburban_retractable';
  }
  return 'classic_open_air';
}

export function resolveInternationalVenueVisual(venueIdOrCity?: string): StadiumVisualMeta {
  const archetype = resolveCityBiomeArchetype(venueIdOrCity);
  return STADIUM_VISUAL_MANIFEST[archetype];
}

export function resolveConstructionPathStadiumVisual(
  pathId: string,
  relocationCity?: string,
  targetRoofType?: string
): StadiumVisualMeta {
  if (pathId === 'PATH_4_OUT_OF_MARKET_RELOCATION' && relocationCity) {
    return resolveFranchiseStadiumVisual({
      city: relocationCity,
      roofType: targetRoofType || 'Retractable Roof',
      stadiumAgeYears: 0,
    });
  }
  const archetype = CONSTRUCTION_PATH_STADIUM_VISUAL_MAP[pathId] || 'downtown_megaplex';
  return STADIUM_VISUAL_MANIFEST[archetype];
}

/**
 * STRICT ROOF-TYPE FIRST STADIUM RESOLVER (v7.4.1):
 *  1. Normalizes `roofType` (with City Hall completed path & venue name sync).
 *  2. Filters `STADIUM_VISUAL_MANIFEST` STRICTLY to candidates whose `roofType` matches.
 *  3. Scores matching candidates by:
 *       - Completed City Hall construction path (Path 1 Canopy / Path 2 Suburban Retractable / Path 3 Downtown Megaplex)
 *       - Canonical 32-team franchise map (ONLY when roofType matches!)
 *       - City / venue biome tag
 *       - Stadium age & tier (`ageYears >= 22` -> legacy; `ageYears <= 10` / Mega market -> modern/flagship)
 *
 * Guarantees a Fixed Dome (e.g. MirageCoin Dome at Miami) NEVER renders an Open-Air stadium shot.
 */
export function resolveFranchiseStadiumVisual(params: {
  teamId?: string;
  teamAbbr?: string;
  city?: string;
  stadiumName?: string;
  roofType?: string;
  stadiumAgeYears?: number;
  market?: string;
  completedConstructionPath?: string | null;
  selectedPath?: string | null;
}): StadiumVisualMeta {
  const targetRoof = normalizeStadiumRoofType(
    params.roofType,
    params.stadiumName,
    params.completedConstructionPath
  );

  // STEP 1: STRICT ROOF-TYPE FILTER FIRST
  const candidates = Object.values(STADIUM_VISUAL_MANIFEST).filter(
    (meta) => meta.roofType === targetRoof
  );
  const safeCandidates =
    candidates.length > 0 ? candidates : [STADIUM_VISUAL_MANIFEST.classic_open_air];

  // STEP 2: SCORE WITHIN ROOF-MATCHING CANDIDATES BY PATH, FRANCHISE PREF, BIOME & AGE/TIER
  const pathArchetype = params.completedConstructionPath
    ? CONSTRUCTION_PATH_STADIUM_VISUAL_MAP[params.completedConstructionPath] || null
    : null;
  const teamKey = (params.teamAbbr || params.teamId || '').toUpperCase().trim();
  const teamPreferredArchetype = teamKey ? FRANCHISE_STADIUM_VISUAL_MAP[teamKey] || null : null;
  const cityBiome = resolveCityBiomeTag(`${params.city || ''} ${params.stadiumName || ''}`);
  const ageYears =
    typeof params.stadiumAgeYears === 'number' && Number.isFinite(params.stadiumAgeYears)
      ? params.stadiumAgeYears
      : 16;
  const isLegacyVenue =
    ageYears >= 22 ||
    /aging|classic|historic|old|superdome|memorial/i.test(params.stadiumName || '');
  const isMegaOrDowntown =
    params.market === 'Mega' ||
    cityBiome === 'downtown' ||
    /mega|downtown|flagship|tower|metro|skyline/i.test(params.stadiumName || '');
  const isSuburbanVenue =
    cityBiome === 'suburban' ||
    /suburb|village|park|ranch|valley|arlington|inglewood/i.test(params.stadiumName || '');

  let best = safeCandidates[0];
  let bestScore = -9999;

  for (const cand of safeCandidates) {
    let score = 0;

    // Explicit completed City Hall Master Plan upgrade takes top priority within its roof bucket
    if (pathArchetype && cand.id === pathArchetype) {
      score += 120;
    }

    // Canonical franchise signature match (ONLY applies when roofType agrees!)
    if (teamPreferredArchetype && cand.id === teamPreferredArchetype) {
      score += 45;
    }

    // Biome match
    if (cand.biome === cityBiome) {
      score += 35;
    }

    // Age & Tier scoring
    if (targetRoof === 'Fixed Dome') {
      if (isLegacyVenue && cand.tier === 'legacy') score += 28;
      if (!isLegacyVenue && cand.tier === 'modern') score += 22;
      if (cand.id === 'modern_glass_dome') score += 6; // Clean default modern fixed dome for coastal/temperate domes
      if (cityBiome === 'desert' && cand.id === 'desert_dome') score += 30;
    } else if (targetRoof === 'Retractable') {
      if (isMegaOrDowntown && cand.id === 'downtown_megaplex') score += 24;
      if (isSuburbanVenue && cand.id === 'suburban_retractable') score += 24;
      if (!isMegaOrDowntown && cand.id === 'suburban_retractable') score += 8;
    } else if (targetRoof === 'Canopy') {
      if (cityBiome === 'international' && cand.id === 'euro_international') score += 40;
      if (cityBiome !== 'international' && cand.id === 'canopy_renovation') score += 25;
    } else if (targetRoof === 'Open-Air') {
      if (isLegacyVenue && cand.tier === 'legacy') score += 12;
      if (cand.id === 'classic_open_air') score += 4;
    }

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}
