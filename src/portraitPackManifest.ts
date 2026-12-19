// ============================================================================
// CURATED COMIC-NOIR WEBP PORTRAIT PACK MANIFEST (3-STAGE DYNAMIC AGING)
// ----------------------------------------------------------------------------
// Asset convention inside /public/portraits/:
//   /portraits/family_XX_rookie.webp  -> Draft Prospects, Draft Day, Age <= 26
//   /portraits/family_XX_prime.webp   -> Active Players Age 27-37
//   /portraits/family_XX_exec.webp    -> Age 38+, Coaches, GMs, CEOs, Owners,
//                                        Commissioner, Media Booth & HOF
//   /portraits/exec_f_01..05.webp     -> Female Executive Assistants, Staff &
//                                        Front Office Executives
//
// Zero database/save-file changes required (0 KB added to serializedSaveKb).
// ============================================================================

import {
  LIVING_WORLD_FEMALE_FIRST_NAMES,
  LIVING_WORLD_MALE_FIRST_NAMES,
} from './LivingWorldEntityDatabase';

declare const __AVAILABLE_FEMALE_EXEC_PORTRAITS__: string[] | undefined;
declare const __AVAILABLE_PUBLIC_BANNERS__: string[] | undefined;

export type PortraitStage = 'rookie' | 'prime' | 'exec';
export type CharacterGender = 'female' | 'male';

export interface PortraitFamilyEntry {
  id: string;
  stages: Record<PortraitStage, string>;
}

export interface ResolvedPortraitAssignment {
  familyId: string;
  entry: PortraitFamilyEntry;
  mirrored: boolean;
}

export interface PortraitStageResolutionInput {
  age: number;
  roleCategory?: string;
  entityType?: string;
  roleLabel?: string;
  wardrobeMode?: string;
  isRetired?: boolean;
  isHallOfFame?: boolean;
}

/**
 * Active male/player-arc portrait families (19 families x 3 aging stages = 57 WebPs / 38 mirrored looks).
 */
export const ACTIVE_PORTRAIT_FAMILY_IDS: readonly string[] = [
  'family_01',
  'family_02',
  'family_03',
  'family_04',
  'family_05',
  'family_06',
  'family_07',
  'family_08',
  'family_09',
  'family_10',
  'family_11',
  'family_12',
  'family_13',
  'family_14',
  'family_15',
  'family_16',
  'family_17',
  'family_18',
  'family_19',
  // Drop family_20_{rookie,prime,exec}.webp into public/portraits/ and uncomment to enable 20th family:
  // 'family_20',
] as const;

/**
 * Female Executive portrait pool for ALL female Chief of Staff, Executive, Owner, Mayor,
 * Medical, Agent, and Media NPCs (strictly committed exec_f_01..04.webp).
 */
export const FEMALE_EXEC_PORTRAITS: readonly string[] = [
  '/portraits/exec_f_01.webp',
  '/portraits/exec_f_02.webp',
  '/portraits/exec_f_03.webp',
  '/portraits/exec_f_04.webp',
] as const;

const COMMITTED_FEMALE_EXEC_PORTRAITS: readonly string[] = FEMALE_EXEC_PORTRAITS;

/**
 * Unified 6-Stage Offseason Hero Banner asset slots inside /public/banners/.
 */
export const OFFSEASON_STAGE_BANNER_SLOTS: Readonly<Record<1 | 3 | 4 | 5 | 6, string>> = {
  1: '/banners/offseason_stage_1_staff.webp',
  3: '/banners/offseason_stage_3_combine.webp',
  4: '/banners/offseason_stage_4_fa.webp',
  5: '/banners/offseason_stage_5_draft.webp',
  6: '/banners/offseason_stage_6_camp.webp',
} as const;

const COMMITTED_PUBLIC_BANNERS: readonly string[] = [
  '/banners/offseason_stage_1_staff.webp',
  '/banners/offseason_stage_3_combine.webp',
  '/banners/offseason_stage_4_fa.webp',
  '/banners/offseason_stage_5_draft.webp',
  '/banners/offseason_stage_6_camp.webp',
  '/banners/standings_hero.webp',
  '/banners/playoffs_hero.webp',
  '/banners/schedule_hero.webp',
  '/banners/stats_hero.webp',
  '/banners/news_hero.webp',
  '/banners/media_hero.webp',
] as const;

export function getAvailableFemaleExecPortraits(): readonly string[] {
  const merged = new Set<string>(COMMITTED_FEMALE_EXEC_PORTRAITS);
  try {
    if (
      typeof __AVAILABLE_FEMALE_EXEC_PORTRAITS__ !== 'undefined' &&
      Array.isArray(__AVAILABLE_FEMALE_EXEC_PORTRAITS__)
    ) {
      for (const url of __AVAILABLE_FEMALE_EXEC_PORTRAITS__) {
        if (COMMITTED_FEMALE_EXEC_PORTRAITS.includes(url)) {
          merged.add(url);
        }
      }
    }
  } catch {
    // Non-Vite runtime (e.g. tsx CLI tests)
  }
  return Array.from(merged);
}

export function isPublicBannerAvailable(bannerUrl: string): boolean {
  if (COMMITTED_PUBLIC_BANNERS.includes(bannerUrl)) {
    return true;
  }
  try {
    if (
      typeof __AVAILABLE_PUBLIC_BANNERS__ !== 'undefined' &&
      Array.isArray(__AVAILABLE_PUBLIC_BANNERS__)
    ) {
      return __AVAILABLE_PUBLIC_BANNERS__.includes(bannerUrl);
    }
  } catch {
    // Non-Vite runtime
  }
  return false;
}

export function getPortraitImageUrl(familyId: string, stage: PortraitStage): string {
  return `/portraits/${familyId}_${stage}.webp`;
}

export function buildPortraitFamilyEntry(familyId: string): PortraitFamilyEntry {
  return {
    id: familyId,
    stages: {
      rookie: getPortraitImageUrl(familyId, 'rookie'),
      prime: getPortraitImageUrl(familyId, 'prime'),
      exec: getPortraitImageUrl(familyId, 'exec'),
    },
  };
}

export const ACTIVE_PORTRAIT_FAMILIES: readonly PortraitFamilyEntry[] =
  ACTIVE_PORTRAIT_FAMILY_IDS.map((id) => buildPortraitFamilyEntry(id));

export const PORTRAIT_PACK_MANIFEST: Readonly<Record<string, PortraitFamilyEntry>> =
  Object.fromEntries(ACTIVE_PORTRAIT_FAMILIES.map((entry) => [entry.id, entry]));

function fnv1a32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically maps a person identifier/seed to a registered portrait
 * family AND an uncorrelated ~50% horizontal mirror flag (doubling variety).
 */
export function resolvePortraitFamilyForPerson(
  personKey: string
): ResolvedPortraitAssignment | null {
  if (ACTIVE_PORTRAIT_FAMILIES.length === 0) return null;
  const normalizedKey = (personKey || 'person::default').trim().toLowerCase();
  const familyHash = fnv1a32(`portrait-family::${normalizedKey}`);
  const mirrorHash = fnv1a32(`portrait-mirror::${normalizedKey}::v1`);
  const entry = ACTIVE_PORTRAIT_FAMILIES[familyHash % ACTIVE_PORTRAIT_FAMILIES.length];
  const mirrored = ((mirrorHash >>> 13) & 1) === 1;
  return {
    familyId: entry.id,
    entry,
    mirrored,
  };
}

/**
 * Deterministically resolves a female executive portrait URL strictly from exec_f_01..04.webp.
 * Never returns null or falls back to the male family_01..19 pool.
 */
export function resolveFemaleExecPortraitForPerson(
  personKey: string
): { url: string; slotId: string; mirrored: boolean } {
  const activePool = COMMITTED_FEMALE_EXEC_PORTRAITS;
  const normalizedKey = (personKey || 'person::default').trim().toLowerCase();
  const hash = fnv1a32(`female-exec-portrait::${normalizedKey}`);
  const mirrorHash = fnv1a32(`portrait-mirror::${normalizedKey}::v1`);
  const url = activePool[hash % activePool.length];
  const slotId = url.replace(/^\/portraits\/|\.webp$/g, '');
  return {
    url,
    slotId,
    mirrored: ((mirrorHash >>> 13) & 1) === 1,
  };
}

// ============================================================================
// v7.4.1 GENDER- & ROLE-AWARE CENTRAL PORTRAIT RESOLVER
// ----------------------------------------------------------------------------
// Covers 100% of LIVING_WORLD_FEMALE_FIRST_NAMES plus every curated Mayor,
// Media, Owner, Agent, Chief of Staff, and Medical female first name across
// the codebase while avoiding false positives on male-pool names.
// ============================================================================

const EXTRA_CURATED_FEMALE_FIRST_NAMES: readonly string[] = [
  'Tishaura', 'Janet', 'Jean', 'Olivia', 'Valerie', 'Jyoti', 'Clara', 'Meredith',
  'Jessica', 'Megan', 'Madison', 'Nina', 'Veronica', 'Kimberly', 'Lisa', 'Karen',
  'Patricia', 'Maria', 'Paige', 'Molly', 'Tiffany', 'Stephanie', 'Elise', 'Adriana',
  'Alana', 'Julianna', 'Serena', 'Katherine', 'Lillian', 'Isabelle', 'Melissa',
  'Jennifer', 'Heather', 'Shannon', 'Kristen', 'Tara', 'Katrina', 'Sonia', 'Mei',
  'Lin', 'Stella', 'Nicole', 'Samantha', 'Sarah', 'Laura', 'Linda', 'Nancy',
  'Margaret', 'Dorothy', 'Carol', 'Ruth', 'Sharon', 'Kathleen', 'Amy', 'Shirley',
  'Pamela', 'Martha', 'Debra', 'Carolyn', 'Frances', 'Ann', 'Joyce', 'Alice',
  'Julie', 'Teresa', 'Doris', 'Joan', 'Judith', 'Rose', 'Janice', 'Judy', 'Kathy',
  'Theresa', 'Beverly', 'Tammy', 'Irene', 'Jane', 'Lori', 'Marilyn', 'Kathryn',
  'Louise', 'Sara', 'Anne', 'Jacqueline', 'Wanda', 'Bonnie', 'Julia', 'Ruby',
  'Lois', 'Tina', 'Phyllis', 'Norma', 'Paula', 'Annie', 'Peggy', 'Gladys', 'Rita',
  'Connie', 'Florence', 'Edna', 'Rosa', 'Wendy', 'Edith', 'Sherry', 'Sylvia',
  'Sheila', 'Ethel', 'Ellen', 'Elaine', 'Marjorie', 'Carrie', 'Esther', 'Pauline',
  'Emma', 'Juanita', 'Rhonda', 'Hazel', 'Eva', 'Debbie', 'April', 'Lucille',
  'Joanne', 'Suzanne', 'Michele', 'Bertha', 'Darlene', 'Jill', 'Geraldine',
  'Cathy', 'Joann', 'Lorraine', 'Lynn', 'Sally', 'Regina', 'Dolores', 'Bernice',
  'Yvonne', 'June', 'Stacey', 'Ana', 'Ida', 'Vivian', 'Roberta', 'Holly',
  'Loretta', 'Yolanda', 'Jeanette', 'Laurie', 'Katie', 'Alma', 'Sue', 'Elsie',
  'Beth', 'Jeanne', 'Vicki', 'Rosemary', 'Eileen', 'Terri', 'Gertrude', 'Lucy',
  'Tonya', 'Ella', 'Wilma', 'Kristin', 'Agnes', 'Vera', 'Charlene', 'Bessie',
  'Delores', 'Melinda', 'Pearl', 'Arlene', 'Maureen', 'Tamara', 'Georgia',
  'Constance', 'Lillie', 'Marcia', 'Nellie', 'Minnie', 'Marlene', 'Heidi',
  'Glenda', 'Viola', 'Dora', 'Sofia', 'Aisha', 'Zoe', 'Nora', 'Ava', 'Mia',
  'Amelia', 'Abigail', 'Scarlett', 'Aria', 'Layla', 'Violet', 'Aurora', 'Savannah',
  'Bella', 'Paisley', 'Everly', 'Anna', 'Emilia', 'Willow', 'Kinsley', 'Delilah',
  'Josephine', 'Autumn', 'Hailey', 'Madelyn', 'Cora', 'Brielle', 'Isla', 'Margot',
  'Sloane', 'Gwen', 'Whitney', 'Marissa', 'Shelby', 'Brie', 'Mandy', 'Kelli',
  'Kelsey', 'Susan', 'Chloe', 'Francesca', 'Felicia', 'Chelsea', 'Bethany',
  'Brenda', 'Brooke', 'Caroline', 'Elizabeth', 'Camille', 'Diana', 'Victoria',
  'Eleanor', 'Evelyn', 'Elena', 'Tessa', 'Claudia', 'Barbara', 'Natalie',
];

function stripDiacriticsLower(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const MALE_FIRST_NAME_LOOKUP = new Set<string>(
  LIVING_WORLD_MALE_FIRST_NAMES.map((n) => stripDiacriticsLower(n))
);

export const FEMALE_FIRST_NAME_SET: ReadonlySet<string> = (() => {
  const set = new Set<string>();
  for (const n of LIVING_WORLD_FEMALE_FIRST_NAMES) {
    set.add(stripDiacriticsLower(n));
  }
  for (const n of EXTRA_CURATED_FEMALE_FIRST_NAMES) {
    const key = stripDiacriticsLower(n);
    if (!MALE_FIRST_NAME_LOOKUP.has(key)) {
      set.add(key);
    }
  }
  return set;
})();

const HONORIFIC_PREFIX_RE =
  /^(?:head\s+of\s+gov\.?|mayor|dr\.?|coach|agent|owner|commissioner|councilwoman|councilmember|councilman|councilor|ms\.?|mrs\.?|miss|mr\.?|ceo|president|vp|chief\s+of\s+staff)\s+/i;

export function extractNormalizedFirstName(fullName?: string): string {
  if (!fullName) return '';
  let cleaned = fullName.replace(/\([^)]*\)/g, ' ').replace(/["'`]/g, ' ').trim();
  // Strip stacked prefixes (e.g., "Mayor Dr. Evelyn ...")
  for (let i = 0; i < 3; i++) {
    const next = cleaned.replace(HONORIFIC_PREFIX_RE, '').trim();
    if (next === cleaned) break;
    cleaned = next;
  }
  const firstToken = cleaned.split(/[\s,–—-]+/)[0] || '';
  return stripDiacriticsLower(firstToken);
}

export function isFemaleFirstName(fullName?: string): boolean {
  const first = extractNormalizedFirstName(fullName);
  return first.length >= 2 && FEMALE_FIRST_NAME_SET.has(first);
}

export interface CharacterGenderInput {
  name?: string;
  gender?: CharacterGender;
  entityType?: string;
  roleCategory?: string;
  roleLabel?: string;
  wardrobeMode?: string;
}

/**
 * Authoritative gender resolver:
 *  1. Honors explicit `gender: 'female' | 'male'` whenever provided.
 *  2. Keeps active/draft pro football players (`PLAYER` / `RIVAL_PLAYER` / `JERSEY` / `DRAFT_CAP`)
 *     in the male player family pool unless explicit `gender: 'female'` is passed.
 *  3. Falls back to `FEMALE_FIRST_NAME_SET` (covering all 90+ LIVING_WORLD_FEMALE_FIRST_NAMES
 *     and all curated female Mayors, Owners, Media, Medical, Agents, and Chiefs of Staff).
 */
export function resolveCharacterGender(input: CharacterGenderInput): CharacterGender {
  if (input.gender === 'female' || input.gender === 'male') {
    return input.gender;
  }
  const isPlayerSlot =
    input.roleCategory === 'PLAYER' ||
    input.entityType === 'PLAYER' ||
    input.entityType === 'RIVAL_PLAYER' ||
    input.wardrobeMode === 'JERSEY' ||
    input.wardrobeMode === 'DRAFT_CAP';
  if (isPlayerSlot) {
    return 'male';
  }
  if (input.roleLabel && /\bcouncilwoman\b/i.test(input.roleLabel)) {
    return 'female';
  }
  return isFemaleFirstName(input.name) ? 'female' : 'male';
}

export interface ResolvedPortraitAsset {
  gender: CharacterGender;
  stage: PortraitStage;
  url: string;
  familyId: string;
  mirrored: boolean;
}

/**
 * Central Gender- & Role-Aware Portrait Resolver:
 *  - Female NPCs -> EXCLUSIVELY exec_f_01..exec_f_04.webp (never male family_01..19).
 *  - Male characters -> family_01..family_19 matched strictly to rookie / prime / exec stage.
 */
export function resolvePortraitAssetForPerson(
  input: PortraitStageResolutionInput & {
    personKey: string;
    name?: string;
    gender?: CharacterGender;
  }
): ResolvedPortraitAsset {
  const gender = resolveCharacterGender({
    name: input.name,
    gender: input.gender,
    entityType: input.entityType,
    roleCategory: input.roleCategory,
    roleLabel: input.roleLabel,
    wardrobeMode: input.wardrobeMode,
  });
  const stage = resolvePortraitStageForPerson(input);

  if (gender === 'female') {
    const f = resolveFemaleExecPortraitForPerson(input.personKey);
    return {
      gender: 'female',
      stage: 'exec',
      url: f.url,
      familyId: f.slotId,
      mirrored: f.mirrored,
    };
  }

  const m = resolvePortraitFamilyForPerson(input.personKey);
  if (!m) {
    return {
      gender: 'male',
      stage,
      url: `/portraits/family_01_${stage}.webp`,
      familyId: 'family_01',
      mirrored: false,
    };
  }
  return {
    gender: 'male',
    stage,
    url: m.entry.stages[stage],
    familyId: m.familyId,
    mirrored: m.mirrored,
  };
}

const EXEC_ROLE_RE =
  /\b(hc|oc|dc|stc|gm|ceo|cfo|coo|cto|exec|executive|owner|commissioner|president|mayor|councilor|coach|coordinator|scout|agent|medical|doctor|physician|trainer|analyst|anchor|insider|broadcaster|host|booth|columnist|reporter|press|hall of fame|hof|chief of staff|assistant|fixer|gatekeeper|whisperer|pantheon)\b/i;

const ROOKIE_ROLE_RE = /\b(prospect|draftee|draft class|draft day|rookie|combine|udfa)\b/i;

/**
 * Hard, non-overridable portrait stage routing:
 *  1. Draft Prospects, Combine prospects, Draft Day snapshots -> ALWAYS 'rookie' (_rookie.webp)
 *  2. Retired / Hall of Fame / HOF_GOLD_JACKET -> ALWAYS 'exec' (_exec.webp)
 *  3. Coaches, Coordinators, GMs, CEOs, Presidents, Owners, Commissioner, Media, Staff -> ALWAYS 'exec' (_exec.webp)
 *  4. Active Players:
 *       age <= 26  -> ALWAYS 'rookie' (_rookie.webp)
 *       age 27-37  -> ALWAYS 'prime'  (_prime.webp)
 *       age >= 38  -> ALWAYS 'exec'   (_exec.webp)
 */
export function resolvePortraitStageForPerson(
  input: PortraitStageResolutionInput
): PortraitStage {
  const {
    age,
    roleCategory,
    entityType,
    roleLabel = '',
    wardrobeMode = 'AUTO',
    isRetired = false,
    isHallOfFame = false,
  } = input;

  // Rule 1: Draft Prospects / Combine / Draft Day snapshots ALWAYS render _rookie.webp
  if (wardrobeMode === 'DRAFT_CAP' || ROOKIE_ROLE_RE.test(roleLabel)) {
    return 'rookie';
  }

  // Rule 2: Retired / HOF ALWAYS render _exec.webp
  if (
    wardrobeMode === 'HOF_GOLD_JACKET' ||
    wardrobeMode === 'HOF_JACKET' ||
    isHallOfFame ||
    isRetired
  ) {
    return 'exec';
  }

  // Rule 3: Explicit executive / coach / media / medical wardrobe or non-player entity ALWAYS render _exec.webp
  if (
    wardrobeMode === 'COACH_HEADSET' ||
    wardrobeMode === 'EXEC_SUIT' ||
    wardrobeMode === 'MEDIA_STUDIO' ||
    wardrobeMode === 'MEDICAL_COAT'
  ) {
    return 'exec';
  }

  const isPlayerEntity =
    entityType === 'PLAYER' ||
    entityType === 'RIVAL_PLAYER' ||
    wardrobeMode === 'JERSEY';

  if (!isPlayerEntity) {
    if (roleCategory && roleCategory !== 'PLAYER') {
      return 'exec';
    }
    if (entityType) {
      return 'exec';
    }
    if (EXEC_ROLE_RE.test(roleLabel)) {
      return 'exec';
    }
  } else {
    // Even if entityType === 'PLAYER', an explicit coach/exec/HOF role label routes to exec
    if (EXEC_ROLE_RE.test(roleLabel)) {
      return 'exec';
    }
  }

  // Rule 4: Active Players — hard age brackets
  const safeAge = Number.isFinite(age) ? age : 25;
  if (safeAge <= 26) return 'rookie';
  if (safeAge <= 37) return 'prime';
  return 'exec';
}
