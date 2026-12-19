/**
 * Gridiron Mogul v7.4.5 — Custom League / Roster JSON Modding Engine
 *
 * Provides:
 *   1. `exportCustomLeagueTemplate(state)` — exports a clean, human-readable JSON template
 *      containing all 32 teams (branding, colors, stadium, roofType), 53-man rosters (1,696 players),
 *      and 6-role leadership coaching staffs (192 coaches).
 *   2. `validateAndHydrateCustomLeague(input, options)` — strict validator + auto-healer that
 *      enforces 32-team structure, unique IDs, valid positions, non-negative salaries/cap hits,
 *      zero NaN/null fields, and exact 53-man roster compliance while auto-healing minor omissions
 *      so community JSON files never crash the engine.
 */

import type {
  FranchiseOwner,
  LeagueState,
  MarketSize,
  OwnerCreatorLaunchConfig,
  Player,
  StaffMember,
  TeamFullOrganization,
} from './types';
import {
  SAVE_SCHEMA_VERSION,
  buildDepthChart,
  calculateMarketScaledPlayerAavM,
  computeUserTeamRatings,
  createNewLeagueState,
  generateSchedule,
  reconcileMasterFranchiseLedger,
  sanitizeAndSelfHealLeagueState,
} from './engine';

export const CUSTOM_LEAGUE_FORMAT_VERSION = 'GRIDIRON_MOGUL_CUSTOM_LEAGUE_V1';
export const CUSTOM_LEAGUE_TEMPLATE_FILENAME = 'gridiron-mogul-league-template.json';

export type CustomLeagueRoofType =
  | 'Open-Air'
  | 'Fixed Dome'
  | 'Retractable Roof'
  | 'Translucent Canopy';

export type CustomLeagueCoachRole = 'HC' | 'OC' | 'DC' | 'STC' | 'GM' | 'CEO';

export interface CustomLeaguePlayerTemplate {
  id: string;
  name: string;
  pos: Player['pos'];
  age: number;
  ovr: number;
  pot: number;
  jerseyNumber?: number;
  baseSalary: number;
  signingBonusProrated: number;
  guaranteedRemaining?: number;
  yearsLeft: number;
  morale?: number;
  durability?: number;
  schemeFit?: number;
}

export interface CustomLeagueCoachTemplate {
  id: string;
  role: CustomLeagueCoachRole;
  name: string;
  age?: number;
  rating: number;
  salaryM?: number;
  yearsLeft?: number;
}

export interface CustomLeagueTeamTemplate {
  id: string;
  city: string;
  name: string;
  abbr: string;
  conf: 'AGC' | 'NGC';
  div: string;
  primaryColor: string;
  secondaryColor: string;
  stadiumName: string;
  roofType: CustomLeagueRoofType;
  ownerName?: string;
  market?: MarketSize;
  roster: CustomLeaguePlayerTemplate[];
  coachingStaff: CustomLeagueCoachTemplate[];
}

export interface CustomLeagueTemplate {
  format: typeof CUSTOM_LEAGUE_FORMAT_VERSION;
  exportedAtIso: string;
  schemaVersion: string;
  leagueName: string;
  seasonYear: number;
  userTeamId: string;
  teams: CustomLeagueTeamTemplate[];
}

export interface CustomLeagueValidationSummary {
  leagueName: string;
  seasonYear: number;
  teamCount: number;
  playerCount: number;
  coachCount: number;
  autoHealedCount: number;
  headline: string;
  teamOptions: Array<{
    id: string;
    city: string;
    name: string;
    abbr: string;
    primaryColor: string;
    ovr: number;
  }>;
}

export interface CustomLeagueValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  summary: CustomLeagueValidationSummary | null;
  hydratedState?: LeagueState;
  defaultUserTeamId?: string;
}

const VALID_POSITIONS: ReadonlySet<Player['pos']> = new Set([
  'QB',
  'RB',
  'WR',
  'TE',
  'OL',
  'DL',
  'LB',
  'CB',
  'S',
  'K',
  'P',
]);

const VALID_ROOF_TYPES: ReadonlySet<CustomLeagueRoofType> = new Set([
  'Open-Air',
  'Fixed Dome',
  'Retractable Roof',
  'Translucent Canopy',
]);

const VALID_MARKETS: ReadonlySet<MarketSize> = new Set(['Small', 'Medium', 'Large', 'Mega']);

const CORE_COACH_ROLES: readonly CustomLeagueCoachRole[] = ['HC', 'OC', 'DC', 'STC', 'GM', 'CEO'];

const POSITIONAL_MINIMUMS: Record<Player['pos'], number> = {
  QB: 2,
  RB: 3,
  WR: 5,
  TE: 2,
  OL: 8,
  DL: 7,
  LB: 6,
  CB: 5,
  S: 4,
  K: 1,
  P: 1,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): { value: number; healed: boolean } {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const rounded = Math.round(val);
    if (rounded >= min && rounded <= max) {
      return { value: rounded, healed: false };
    }
    return { value: Math.max(min, Math.min(max, rounded)), healed: true };
  }
  return { value: fallback, healed: true };
}

function clampMoney(val: unknown, min: number, max: number, fallback: number): { value: number; healed: boolean } {
  if (typeof val === 'number' && Number.isFinite(val)) {
    const r = Math.round(val * 100) / 100;
    if (r >= min && r <= max) {
      return { value: r, healed: false };
    }
    return { value: Math.round(Math.max(min, Math.min(max, r)) * 100) / 100, healed: true };
  }
  return { value: Math.round(fallback * 100) / 100, healed: true };
}

function posToUnit(pos: Player['pos']): Player['unit'] {
  if (pos === 'K' || pos === 'P') return 'ST';
  if (pos === 'DL' || pos === 'LB' || pos === 'CB' || pos === 'S') return 'DEF';
  return 'OFF';
}

function deriveSecondaryColor(primaryHex: string): string {
  const safe = HEX_COLOR_RE.test(primaryHex) ? primaryHex : '#0f766e';
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  // Crisp metallic contrast tint
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 130 ? '#0f172a' : '#f59e0b';
}

function mapStaffToCore6(
  teamId: string,
  staffList: StaffMember[],
  ceoNameFallback: string,
  ceoRatingFallback: number
): CustomLeagueCoachTemplate[] {
  const byRole = new Map<string, StaffMember>();
  for (const s of staffList) {
    if (!byRole.has(s.role)) byRole.set(s.role, s);
  }
  return CORE_COACH_ROLES.map((role) => {
    const match = byRole.get(role);
    if (match) {
      return {
        id: match.id || `${teamId.toLowerCase()}_${role.toLowerCase()}`,
        role,
        name: match.name,
        age: match.age ?? 46,
        rating: Math.max(55, Math.min(99, Math.round(match.rating || 78))),
        salaryM: Math.round((match.salary || 3.5) * 100) / 100,
        yearsLeft: Math.max(1, Math.min(6, Math.round(match.years || 3))),
      };
    }
    if (role === 'CEO') {
      return {
        id: `${teamId.toLowerCase()}_ceo`,
        role: 'CEO',
        name: ceoNameFallback || `${teamId} Chief Executive`,
        age: 52,
        rating: Math.max(60, Math.min(99, Math.round(ceoRatingFallback || 80))),
        salaryM: 6.5,
        yearsLeft: 4,
      };
    }
    return {
      id: `${teamId.toLowerCase()}_${role.toLowerCase()}`,
      role,
      name: `${teamId} ${role} Coach`,
      age: 45,
      rating: 78,
      salaryM: role === 'HC' ? 8.5 : role === 'GM' ? 5.0 : 2.8,
      yearsLeft: 3,
    };
  });
}

function serializePlayerForTemplate(p: Player): CustomLeaguePlayerTemplate {
  return {
    id: p.id,
    name: p.name,
    pos: p.pos,
    age: p.age,
    ovr: p.ovr,
    pot: p.pot,
    jerseyNumber: p.jerseyNumber,
    baseSalary: Math.round(Math.max(0.79, Number.isFinite(p.baseSalary) ? p.baseSalary : 1.1) * 100) / 100,
    signingBonusProrated:
      Math.round(Math.max(0, Number.isFinite(p.signingBonusProrated) ? p.signingBonusProrated : 0) * 100) / 100,
    guaranteedRemaining:
      Math.round(Math.max(0, Number.isFinite(p.guaranteedRemaining) ? p.guaranteedRemaining : 0) * 100) / 100,
    yearsLeft: Math.max(1, Math.min(7, Math.round(p.yearsLeft || 2))),
    morale: Math.max(10, Math.min(99, Math.round(p.morale || 78))),
    durability: Math.max(40, Math.min(99, Math.round(p.durability || 82))),
    schemeFit: Math.max(50, Math.min(99, Math.round(p.schemeFit || 80))),
  };
}

/**
 * Exports the active 32-team league as a clean, human-readable Custom League Mod Template JSON.
 * Includes all 32 teams, 53-man rosters (1,696 players), and 6-role leadership coaching staffs (192 coaches).
 */
export function exportCustomLeagueTemplate(state: LeagueState): CustomLeagueTemplate {
  const owners32 = (state.owners || []).slice(0, 32);
  const teams: CustomLeagueTeamTemplate[] = owners32.map((o) => {
    const isUser = o.id === state.userTeamId;
    const org = state.allTeamsLeagueRosters?.[o.id];
    const sourceRoster: Player[] = isUser
      ? state.roster && state.roster.length > 0
        ? state.roster
        : org?.roster || o.rivalRoster || []
      : org?.roster && org.roster.length > 0
      ? org.roster
      : o.rivalRoster || [];

    const sourceStaff: StaffMember[] = isUser
      ? state.staff && state.staff.length > 0
        ? state.staff
        : org?.staff || []
      : org?.staff || [];

    const ceoObj = isUser ? state.cSuite?.ceo : org?.cSuite?.ceo;
    const roofType: CustomLeagueRoofType =
      isUser && VALID_ROOF_TYPES.has(state.stadium?.roofType as CustomLeagueRoofType)
        ? (state.stadium.roofType as CustomLeagueRoofType)
        : VALID_ROOF_TYPES.has(o.roofType as CustomLeagueRoofType)
        ? (o.roofType as CustomLeagueRoofType)
        : 'Open-Air';

    const stadiumName = isUser
      ? state.stadium?.name || o.stadiumName || `${o.city} Stadium`
      : o.stadiumName || `${o.city} Stadium`;

    const primaryColor = HEX_COLOR_RE.test(o.color) ? o.color : '#0f766e';

    return {
      id: o.id,
      city: o.city,
      name: o.name,
      abbr: o.abbr,
      conf: o.conf === 'NGC' ? 'NGC' : 'AGC',
      div: o.div,
      primaryColor,
      secondaryColor: deriveSecondaryColor(primaryColor),
      stadiumName,
      roofType,
      ownerName: o.ownerName,
      market: o.market,
      roster: sourceRoster.slice(0, 53).map(serializePlayerForTemplate),
      coachingStaff: mapStaffToCore6(
        o.id,
        sourceStaff,
        ceoObj?.name || `${o.city} CEO`,
        ceoObj?.capitalMarketsRating || 80
      ),
    };
  });

  return {
    format: CUSTOM_LEAGUE_FORMAT_VERSION,
    exportedAtIso: new Date().toISOString(),
    schemaVersion: SAVE_SCHEMA_VERSION,
    leagueName: state.leagueSettings?.branding?.leagueName || 'National Football Union',
    seasonYear: state.seasonYear || 2026,
    userTeamId: state.userTeamId,
    teams,
  };
}

export function serializeCustomLeagueTemplate(state: LeagueState): string {
  return JSON.stringify(exportCustomLeagueTemplate(state), null, 2);
}

/**
 * Strictly validates and hydrates a Custom League JSON file (string or parsed object),
 * auto-healing minor omissions (missing depth players, missing staff roles, out-of-range
 * attributes, duplicate IDs) so imperfect community mod files never crash the engine.
 */
export function validateAndHydrateCustomLeague(
  rawInput: string | Record<string, unknown>,
  options?: {
    selectedUserTeamId?: string;
    ownerCreatorConfig?: Partial<OwnerCreatorLaunchConfig>;
  }
): CustomLeagueValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  let autoHealedCount = 0;

  let parsed: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch (err) {
      return {
        ok: false,
        errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file'}`],
        warnings: [],
        summary: null,
      };
    }
  }

  if (!isPlainRecord(parsed)) {
    return {
      ok: false,
      errors: ['Root JSON payload must be an object containing a "teams" array.'],
      warnings: [],
      summary: null,
    };
  }

  if (!Array.isArray(parsed.teams) || parsed.teams.length === 0) {
    return {
      ok: false,
      errors: [
        'Missing required "teams" array. Export a template via Settings -> Export Custom League Template (.json) to view the expected schema.',
      ],
      warnings: [],
      summary: null,
    };
  }

  if (parsed.teams.length > 36) {
    errors.push(`Too many teams (${parsed.teams.length}); Gridiron Mogul supports a 32-team base league.`);
    return { ok: false, errors, warnings, summary: null };
  }

  // Validate basic structural integrity of incoming team entries
  const validRawTeams = parsed.teams.filter((t) => isPlainRecord(t));
  if (validRawTeams.length === 0) {
    return {
      ok: false,
      errors: ['"teams" array contains no valid team objects.'],
      warnings: [],
      summary: null,
    };
  }

  const rawSeasonYear =
    typeof parsed.seasonYear === 'number' && Number.isFinite(parsed.seasonYear)
      ? Math.max(1960, Math.min(2150, Math.round(parsed.seasonYear)))
      : 2026;
  const leagueName =
    typeof parsed.leagueName === 'string' && parsed.leagueName.trim().length > 0
      ? parsed.leagueName.trim().slice(0, 64)
      : 'National Football Union';

  // Build canonical 32-team baseline universe to inherit rich engine structures & auto-heal defaults
  const baseState = reconcileMasterFranchiseLedger(
    createNewLeagueState('MIA', 'AUGUST_FIELD_GENERAL', options?.ownerCreatorConfig)
  );
  const baseOwners32 = baseState.owners.slice(0, 32);
  const baseOwnerById = new Map<string, FranchiseOwner>();
  const baseOwnerByAbbr = new Map<string, FranchiseOwner>();
  for (const bo of baseOwners32) {
    baseOwnerById.set(bo.id.toUpperCase(), bo);
    baseOwnerByAbbr.set(bo.abbr.toUpperCase(), bo);
  }

  // Map incoming teams onto the 32 canonical slots (matching by id/abbr first, then positional)
  const incomingList = validRawTeams as Record<string, unknown>[];
  if (incomingList.length < 32) {
    const missingTeams = 32 - incomingList.length;
    autoHealedCount += missingTeams;
    warnings.push(
      `File provided ${incomingList.length}/32 teams — auto-healed ${missingTeams} missing franchise(s) using canonical league defaults.`
    );
  } else if (incomingList.length > 32) {
    autoHealedCount += incomingList.length - 32;
    warnings.push(`Trimmed ${incomingList.length - 32} extra team(s) beyond the 32-team league structure.`);
  }

  const assignedIncoming: Array<Record<string, unknown> | null> = new Array(32).fill(null);
  const usedIncomingIdx = new Set<number>();

  // Pass 1: exact ID or ABBR match
  for (let i = 0; i < 32; i++) {
    const bo = baseOwners32[i];
    const matchIdx = incomingList.findIndex((raw, idx) => {
      if (usedIncomingIdx.has(idx)) return false;
      const rid = typeof raw.id === 'string' ? raw.id.trim().toUpperCase() : '';
      const rabbr = typeof raw.abbr === 'string' ? raw.abbr.trim().toUpperCase() : '';
      return rid === bo.id.toUpperCase() || rabbr === bo.abbr.toUpperCase();
    });
    if (matchIdx >= 0) {
      assignedIncoming[i] = incomingList[matchIdx];
      usedIncomingIdx.add(matchIdx);
    }
  }
  // Pass 2: assign remaining incoming teams into open slots
  for (let idx = 0; idx < incomingList.length; idx++) {
    if (usedIncomingIdx.has(idx)) continue;
    const openSlot = assignedIncoming.findIndex((x) => x === null);
    if (openSlot >= 0) {
      assignedIncoming[openSlot] = incomingList[idx];
      usedIncomingIdx.add(idx);
    }
  }

  const usedTeamIds = new Set<string>();
  const usedTeamAbbrs = new Set<string>();
  const usedPlayerIds = new Set<string>();
  const nextOwners: FranchiseOwner[] = [];
  const nextAllOrgs: Record<string, TeamFullOrganization> = {};
  const salaryCapM = baseState.salaryCapM || 255.0;
  let totalCoachesValidated = 0;
  let totalPlayersValidated = 0;

  for (let slotIdx = 0; slotIdx < 32; slotIdx++) {
    const baseOwner = baseOwners32[slotIdx];
    const baseOrg = baseState.allTeamsLeagueRosters?.[baseOwner.id];
    const rawTeam = assignedIncoming[slotIdx];

    // Team ID & Abbr uniqueness enforcement
    let teamId =
      rawTeam && typeof rawTeam.id === 'string' && rawTeam.id.trim().length >= 2
        ? rawTeam.id.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 6)
        : baseOwner.id;
    if (!teamId || usedTeamIds.has(teamId)) {
      teamId = !usedTeamIds.has(baseOwner.id) ? baseOwner.id : `TM${slotIdx + 1}`;
      autoHealedCount += 1;
      warnings.push(`Deduplicated team ID collision -> assigned "${teamId}".`);
    }
    usedTeamIds.add(teamId);

    let abbr =
      rawTeam && typeof rawTeam.abbr === 'string' && rawTeam.abbr.trim().length >= 2
        ? rawTeam.abbr.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
        : teamId.slice(0, 3);
    if (!abbr || usedTeamAbbrs.has(abbr)) {
      abbr = !usedTeamAbbrs.has(baseOwner.abbr) ? baseOwner.abbr : `T${String(slotIdx + 1).padStart(2, '0')}`;
      autoHealedCount += 1;
      warnings.push(`Deduplicated team abbreviation -> assigned "${abbr}".`);
    }
    usedTeamAbbrs.add(abbr);

    const city =
      rawTeam && typeof rawTeam.city === 'string' && rawTeam.city.trim().length > 0
        ? rawTeam.city.trim().slice(0, 28)
        : baseOwner.city;
    const name =
      rawTeam && typeof rawTeam.name === 'string' && rawTeam.name.trim().length > 0
        ? rawTeam.name.trim().slice(0, 28)
        : baseOwner.name;
    const conf: 'AGC' | 'NGC' =
      rawTeam && (rawTeam.conf === 'AGC' || rawTeam.conf === 'NGC')
        ? rawTeam.conf
        : baseOwner.conf === 'NGC'
        ? 'NGC'
        : 'AGC';
    const div =
      rawTeam && typeof rawTeam.div === 'string' && rawTeam.div.trim().length > 0
        ? rawTeam.div.trim().slice(0, 24)
        : baseOwner.div;

    const rawColor = rawTeam && typeof rawTeam.primaryColor === 'string'
      ? rawTeam.primaryColor.trim()
      : rawTeam && typeof rawTeam.color === 'string'
      ? rawTeam.color.trim()
      : '';
    const primaryColor = HEX_COLOR_RE.test(rawColor) ? rawColor : baseOwner.color;
    if (rawTeam && rawColor && !HEX_COLOR_RE.test(rawColor)) {
      autoHealedCount += 1;
      warnings.push(`Auto-healed invalid hex color "${rawColor}" on ${abbr} -> ${primaryColor}.`);
    }

    const stadiumName =
      rawTeam && typeof rawTeam.stadiumName === 'string' && rawTeam.stadiumName.trim().length > 0
        ? rawTeam.stadiumName.trim().slice(0, 48)
        : baseOwner.stadiumName || `${city} Stadium`;
    const rawRoof = rawTeam && typeof rawTeam.roofType === 'string' ? rawTeam.roofType.trim() : '';
    const roofType: CustomLeagueRoofType = VALID_ROOF_TYPES.has(rawRoof as CustomLeagueRoofType)
      ? (rawRoof as CustomLeagueRoofType)
      : VALID_ROOF_TYPES.has(baseOwner.roofType as CustomLeagueRoofType)
      ? (baseOwner.roofType as CustomLeagueRoofType)
      : 'Open-Air';
    if (rawTeam && rawRoof && !VALID_ROOF_TYPES.has(rawRoof as CustomLeagueRoofType)) {
      autoHealedCount += 1;
      warnings.push(`Auto-healed invalid roofType "${rawRoof}" on ${abbr} -> ${roofType}.`);
    }

    const market: MarketSize =
      rawTeam && typeof rawTeam.market === 'string' && VALID_MARKETS.has(rawTeam.market as MarketSize)
        ? (rawTeam.market as MarketSize)
        : baseOwner.market;

    const ownerName =
      rawTeam && typeof rawTeam.ownerName === 'string' && rawTeam.ownerName.trim().length > 0
        ? rawTeam.ownerName.trim().slice(0, 40)
        : baseOwner.ownerName;

    // --- Roster Validation & 53-Man Auto-Healer ---
    const baselineRoster: Player[] =
      baseOrg?.roster && baseOrg.roster.length > 0 ? baseOrg.roster : baseOwner.rivalRoster || [];

    const rawRosterArr = rawTeam && Array.isArray(rawTeam.roster) ? rawTeam.roster : [];
    const hydratedRoster: Player[] = [];
    let teamNumericHeals = 0;

    for (let pIdx = 0; pIdx < rawRosterArr.length; pIdx++) {
      const rp = rawRosterArr[pIdx];
      if (!isPlainRecord(rp)) {
        teamNumericHeals += 1;
        continue;
      }
      const fallbackTemplate = baselineRoster[pIdx % Math.max(1, baselineRoster.length)];
      const rawPos = typeof rp.pos === 'string' ? rp.pos.trim().toUpperCase() : '';
      const pos: Player['pos'] = VALID_POSITIONS.has(rawPos as Player['pos'])
        ? (rawPos as Player['pos'])
        : fallbackTemplate?.pos || 'WR';
      if (rawPos && !VALID_POSITIONS.has(rawPos as Player['pos'])) {
        teamNumericHeals += 1;
      }

      const ageRes = clampInt(rp.age, 20, 46, fallbackTemplate?.age ?? 25);
      const ovrRes = clampInt(rp.ovr, 45, 99, fallbackTemplate?.ovr ?? 74);
      const potRes = clampInt(rp.pot, ovrRes.value, 99, Math.max(ovrRes.value, fallbackTemplate?.pot ?? 78));
      const defaultAav = Math.max(0.95, calculateMarketScaledPlayerAavM(pos, ovrRes.value, salaryCapM));
      const baseSalRes = clampMoney(rp.baseSalary, 0.79, 80.0, fallbackTemplate?.baseSalary ?? defaultAav * 0.75);
      const bonusRes = clampMoney(
        rp.signingBonusProrated,
        0,
        40.0,
        fallbackTemplate?.signingBonusProrated ?? defaultAav * 0.2
      );
      const guarRes = clampMoney(
        rp.guaranteedRemaining,
        0,
        250.0,
        fallbackTemplate?.guaranteedRemaining ?? baseSalRes.value + bonusRes.value
      );
      const yrsRes = clampInt(rp.yearsLeft, 1, 7, fallbackTemplate?.yearsLeft ?? 2);
      const moraleRes = clampInt(rp.morale, 10, 99, fallbackTemplate?.morale ?? 78);
      const durRes = clampInt(rp.durability, 40, 99, fallbackTemplate?.durability ?? 82);
      const schemeRes = clampInt(rp.schemeFit, 50, 99, fallbackTemplate?.schemeFit ?? 80);

      if (
        ageRes.healed ||
        ovrRes.healed ||
        potRes.healed ||
        baseSalRes.healed ||
        bonusRes.healed ||
        yrsRes.healed
      ) {
        teamNumericHeals += 1;
      }

      const rawName =
        typeof rp.name === 'string' && rp.name.trim().length > 0
          ? rp.name.trim().slice(0, 42)
          : fallbackTemplate?.name || `${city} ${pos} #${pIdx + 1}`;

      let pid =
        typeof rp.id === 'string' && rp.id.trim().length > 0
          ? rp.id.trim()
          : `${teamId.toLowerCase()}_mod_p_${pIdx + 1}`;
      if (usedPlayerIds.has(pid)) {
        pid = `${teamId.toLowerCase()}_mod_p_${pIdx + 1}_${slotIdx}`;
        let suffix = 1;
        while (usedPlayerIds.has(pid)) {
          pid = `${teamId.toLowerCase()}_mod_p_${pIdx + 1}_${slotIdx}_${suffix++}`;
        }
        teamNumericHeals += 1;
      }
      usedPlayerIds.add(pid);

      const jerseyNum =
        typeof rp.jerseyNumber === 'number' && Number.isFinite(rp.jerseyNumber) && rp.jerseyNumber >= 1 && rp.jerseyNumber <= 99
          ? Math.round(rp.jerseyNumber)
          : fallbackTemplate?.jerseyNumber ?? ((pIdx % 98) + 1);

      hydratedRoster.push({
        ...(fallbackTemplate || {
          accruedSeasons: Math.max(0, ageRes.value - 22),
          fatigue: 5,
          contractStyle: 'Balanced' as const,
          personality: 'Quiet Lunch-Pail Pro' as const,
          injuryWeeks: 0,
          stats: {
            games: 0,
            passYds: 0,
            passTD: 0,
            ints: 0,
            rushYds: 0,
            rushTD: 0,
            rec: 0,
            recYds: 0,
            recTD: 0,
            tackles: 0,
            sacks: 0,
            defInts: 0,
            fgMade: 0,
            fgAtt: 0,
          },
        }),
        id: pid,
        name: rawName,
        pos,
        unit: posToUnit(pos),
        jerseyNumber: jerseyNum,
        age: ageRes.value,
        accruedSeasons: Math.max(0, ageRes.value - 22),
        ovr: ovrRes.value,
        pot: potRes.value,
        durability: durRes.value,
        morale: moraleRes.value,
        fatigue: 5,
        schemeFit: schemeRes.value,
        baseSalary: baseSalRes.value,
        signingBonusProrated: bonusRes.value,
        guaranteedRemaining: guarRes.value,
        yearsLeft: yrsRes.value,
        injuryWeeks: 0,
      });
    }

    if (teamNumericHeals > 0) {
      autoHealedCount += teamNumericHeals;
      warnings.push(`Sanitized ${teamNumericHeals} out-of-range/duplicate player field(s) on ${abbr}.`);
    }

    // Ensure positional minimums first using baseline backups
    const posCounts = new Map<Player['pos'], number>();
    for (const p of hydratedRoster) {
      posCounts.set(p.pos, (posCounts.get(p.pos) || 0) + 1);
    }

    let healedPlayersForTeam = 0;
    const makeUniqueHealedPlayer = (template: Player, idxSeed: number): Player => {
      let pid = `${teamId.toLowerCase()}_heal_${template.pos.toLowerCase()}_${idxSeed}`;
      let guard = 1;
      while (usedPlayerIds.has(pid)) {
        pid = `${teamId.toLowerCase()}_heal_${template.pos.toLowerCase()}_${idxSeed}_${guard++}`;
      }
      usedPlayerIds.add(pid);
      return { ...template, id: pid, injuryWeeks: 0, fatigue: 5 };
    };

    for (const [reqPos, minCount] of Object.entries(POSITIONAL_MINIMUMS) as Array<[Player['pos'], number]>) {
      const current = posCounts.get(reqPos) || 0;
      if (current < minCount) {
        const needed = minCount - current;
        const candidates = baselineRoster.filter((bp) => bp.pos === reqPos);
        for (let k = 0; k < needed; k++) {
          const tpl = candidates[k % Math.max(1, candidates.length)] || baselineRoster[0];
          if (tpl) {
            hydratedRoster.push(makeUniqueHealedPlayer({ ...tpl, pos: reqPos, unit: posToUnit(reqPos) }, k + 1));
            posCounts.set(reqPos, (posCounts.get(reqPos) || 0) + 1);
            healedPlayersForTeam += 1;
          }
        }
      }
    }

    // Top off to exact 53 players if under 53
    if (hydratedRoster.length < 53) {
      let cursor = 0;
      while (hydratedRoster.length < 53 && baselineRoster.length > 0) {
        const tpl = baselineRoster[cursor % baselineRoster.length];
        hydratedRoster.push(makeUniqueHealedPlayer(tpl, 100 + cursor));
        healedPlayersForTeam += 1;
        cursor += 1;
      }
    }

    // Trim cleanly to 53 if over 53 while preserving positional minimums
    if (hydratedRoster.length > 53) {
      const excess = hydratedRoster.length - 53;
      const byLowestOvr = [...hydratedRoster].sort((a, b) => a.ovr - b.ovr);
      const dropIds = new Set<string>();
      for (const cand of byLowestOvr) {
        if (dropIds.size >= excess) break;
        const cnt = posCounts.get(cand.pos) || 0;
        if (cnt > POSITIONAL_MINIMUMS[cand.pos]) {
          dropIds.add(cand.id);
          posCounts.set(cand.pos, cnt - 1);
        }
      }
      const trimmed = hydratedRoster.filter((p) => !dropIds.has(p.id)).slice(0, 53);
      hydratedRoster.length = 0;
      hydratedRoster.push(...trimmed);
      autoHealedCount += excess;
      warnings.push(`Trimmed ${excess} excess player(s) on ${abbr} to enforce 53-man active roster.`);
    }

    if (healedPlayersForTeam > 0) {
      autoHealedCount += healedPlayersForTeam;
      warnings.push(`Auto-healed ${healedPlayersForTeam} missing depth player(s) on ${abbr} to reach 53-man compliance.`);
    }

    totalPlayersValidated += hydratedRoster.length;

    // --- Coaching Staff Validation & Auto-Healer (6 Core Roles merged into 35-man Org Staff) ---
    const rawCoaches = rawTeam && Array.isArray(rawTeam.coachingStaff) ? rawTeam.coachingStaff : [];
    const baseStaff35: StaffMember[] = (baseOrg?.staff || baseState.staff).map((s) => ({ ...s }));
    let baseCeo = baseOrg?.cSuite?.ceo ? { ...baseOrg.cSuite.ceo } : { ...baseState.cSuite!.ceo };
    let missingCoachRoles = 0;

    for (const coreRole of CORE_COACH_ROLES) {
      const match = rawCoaches.find(
        (rc) => isPlainRecord(rc) && typeof rc.role === 'string' && rc.role.trim().toUpperCase() === coreRole
      ) as Record<string, unknown> | undefined;

      if (!match) {
        missingCoachRoles += 1;
        continue;
      }
      const cName = typeof match.name === 'string' && match.name.trim().length > 0 ? match.name.trim().slice(0, 42) : null;
      const cRating = clampInt(match.rating, 55, 99, 78).value;
      const cAge = clampInt(match.age, 28, 78, 46).value;
      const cSalary = clampMoney(match.salaryM, 0.5, 25.0, coreRole === 'HC' ? 8.5 : 3.5).value;
      const cYears = clampInt(match.yearsLeft, 1, 6, 3).value;

      if (coreRole === 'CEO') {
        if (cName) baseCeo.name = cName;
        baseCeo.capitalMarketsRating = cRating;
        baseCeo.age = cAge;
        baseCeo.salaryM = cSalary;
        baseCeo.yearsRemaining = cYears;
      } else {
        const staffIdx = baseStaff35.findIndex((st) => st.role === coreRole);
        if (staffIdx >= 0) {
          baseStaff35[staffIdx] = {
            ...baseStaff35[staffIdx],
            name: cName || baseStaff35[staffIdx].name,
            rating: cRating,
            age: cAge,
            salary: cSalary,
            years: cYears,
          };
        }
      }
    }

    if (rawTeam && missingCoachRoles > 0) {
      autoHealedCount += missingCoachRoles;
      warnings.push(`Auto-healed ${missingCoachRoles} missing leadership coach role(s) on ${abbr}.`);
    }
    totalCoachesValidated += CORE_COACH_ROLES.length;

    const teamRatings = computeUserTeamRatings(hydratedRoster, baseStaff35);

    const updatedOwner: FranchiseOwner = {
      ...baseOwner,
      id: teamId,
      city,
      name,
      abbr,
      conf,
      div,
      market,
      color: primaryColor,
      ownerName,
      stadiumName,
      roofType,
      ovr: teamRatings.ovr,
      off: teamRatings.off,
      def: teamRatings.def,
      coachRating: teamRatings.coachRating,
      rivalRoster: hydratedRoster,
      wins: 0,
      losses: 0,
      ties: 0,
      pf: 0,
      pa: 0,
      streak: 0,
    };

    nextOwners.push(updatedOwner);
    const fallbackOrg = baseOrg || Object.values(baseState.allTeamsLeagueRosters || {})[0];
    nextAllOrgs[teamId] = {
      ...fallbackOrg,
      teamId,
      abbr,
      stadiumName,
      roofType,
      roster: hydratedRoster,
      staff: baseStaff35,
      cSuite: {
        ...(fallbackOrg?.cSuite || baseState.cSuite!),
        ceo: baseCeo,
      },
    };
  }

  // Pick controlled team ID
  const requestedTeamId = (options?.selectedUserTeamId || '').trim().toUpperCase();
  const templateTeamId = typeof parsed.userTeamId === 'string' ? parsed.userTeamId.trim().toUpperCase() : '';
  const resolvedUserTeamId =
    nextOwners.find((o) => o.id === requestedTeamId)?.id ||
    nextOwners.find((o) => o.id === templateTeamId)?.id ||
    nextOwners[0].id;

  const finalOwners = nextOwners.map((o) => ({
    ...o,
    isUser: o.id === resolvedUserTeamId,
    ownerName:
      o.id === resolvedUserTeamId && options?.ownerCreatorConfig?.ownerName?.trim()
        ? options.ownerCreatorConfig.ownerName.trim()
        : o.ownerName,
  }));

  const userOwner = finalOwners.find((o) => o.id === resolvedUserTeamId)!;
  const userOrg = nextAllOrgs[resolvedUserTeamId];
  const userRoster = userOrg.roster;
  const userStaff = userOrg.staff;
  const depthChart = buildDepthChart(userRoster);
  const schedule = generateSchedule(finalOwners);
  const oldToNewAbbr = new Map<string, string>();
  for (let i = 0; i < 32; i++) {
    oldToNewAbbr.set(baseOwners32[i].abbr, finalOwners[i].abbr);
  }
  const remappedDraftPicks = (baseState.draftPicks || []).map((pk) => ({
    ...pk,
    fromTeamAbbr: oldToNewAbbr.get(pk.fromTeamAbbr) || pk.fromTeamAbbr,
  }));

  const rawHydratedState: LeagueState = {
    ...baseState,
    schemaVersion: SAVE_SCHEMA_VERSION,
    seasonYear: rawSeasonYear,
    week: 1,
    phase: 'Regular Season',
    userTeamId: resolvedUserTeamId,
    owners: finalOwners,
    roster: userRoster,
    depthChart,
    staff: userStaff,
    cSuite: userOrg.cSuite,
    allTeamsLeagueRosters: nextAllOrgs,
    schedule,
    draftPicks: remappedDraftPicks,
    stadium: {
      ...baseState.stadium,
      name: userOwner.stadiumName || baseState.stadium.name,
      roofType: userOwner.roofType || baseState.stadium.roofType,
    },
    leagueSettings:
      baseState.leagueSettings && baseState.leagueSettings.branding
        ? {
            ...baseState.leagueSettings,
            branding: {
              ...baseState.leagueSettings.branding,
              leagueName,
            },
          }
        : baseState.leagueSettings,
  };

  const healed = reconcileMasterFranchiseLedger(
    sanitizeAndSelfHealLeagueState(rawHydratedState).healedState
  );

  const summary: CustomLeagueValidationSummary = {
    leagueName,
    seasonYear: rawSeasonYear,
    teamCount: finalOwners.length,
    playerCount: totalPlayersValidated,
    coachCount: totalCoachesValidated,
    autoHealedCount,
    headline: `${finalOwners.length} Teams · ${totalPlayersValidated.toLocaleString()} Players · ${totalCoachesValidated.toLocaleString()} Coaches — Ready to Launch`,
    teamOptions: finalOwners.map((o) => ({
      id: o.id,
      city: o.city,
      name: o.name,
      abbr: o.abbr,
      primaryColor: o.color,
      ovr: o.ovr,
    })),
  };

  return {
    ok: true,
    errors,
    warnings,
    summary,
    hydratedState: healed,
    defaultUserTeamId: resolvedUserTeamId,
  };
}
