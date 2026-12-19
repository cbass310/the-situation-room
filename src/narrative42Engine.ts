import {
  LeagueState,
  MediaPersonalityProfile,
  PhaseAwareMediaStory,
  Player,
  RpgNpcTarget,
  RpgTopicId,
  StaffMember,
  UdfaHiddenDevCandidate,
} from './types';
import { generatePostDraftUdfaFrenzy25 } from './offseason41Engine';

import {
  buildUnifiedLeagueMediaRoster,
  getCityMediaProfile,
} from './leagueMediaRoster';
import {
  buildLeagueAdvancedAnalytics,
  findAnalyticsMoveOnCandidate,
  findAnalyticsUpgradeTarget,
  formatOrdinalRank,
  formatSignedEpa,
  formatSignedPct,
} from './advancedAnalyticsEngine';
export {
  LEAGUE_MEDIA_ROSTER,
  CITY_MEDIA_DIRECTORY,
  buildUnifiedLeagueMediaRoster,
  getCityMediaProfile,
  type CanonicalMediaPersona,
  type MediaRosterCategory,
} from './leagueMediaRoster';

// ============================================================================
// SYSTEM UPDATE 5.5: LIVING WORLD MEDIA PERSONALITIES DIRECTORY & POSITION ROOM TELEMETRY
// ============================================================================

export function getLivingWorldMediaDirectory(state: LeagueState): MediaPersonalityProfile[] {
  return buildUnifiedLeagueMediaRoster(state);
}

export interface PositionCoachRoomTelemetry {
  unitPositions: Player['pos'][];
  primaryPos: Player['pos'];
  unitName: string;
  players: Player[];
  starter1: Player | null;
  backup2: Player | null;
  backup3: Player | null;
  unitAvgOvr: number;
  specialtyDrill: string;
  book5UnitStatLine: string;
}

export function getPositionCoachRoomTelemetry(
  state: LeagueState,
  staff: StaffMember
): PositionCoachRoomTelemetry {
  const idLow = (staff.id || '').toLowerCase();
  const roleLow = (staff.role || '').toLowerCase();
  const combined = `${idLow} ${roleLow}`;

  let unitPositions: Player['pos'][] = ['RB'];
  let primaryPos: Player['pos'] = 'RB';
  let unitName = 'Running Backs';
  let specialtyDrill = 'Zone Vision, Ball Security & Blitz Pickup';

  if (/\bqb\b|quarterback/.test(combined) && !/wr/.test(combined)) {
    unitPositions = ['QB'];
    primaryPos = 'QB';
    unitName = 'Quarterbacks';
    specialtyDrill = 'Pocket Timing, Progression Reads & Red-Zone Anticipation';
  } else if (/\brb\b|running back/.test(combined)) {
    unitPositions = ['RB'];
    primaryPos = 'RB';
    unitName = 'Running Backs';
    specialtyDrill = 'Zone Vision, Ball Security & Blitz Pickup';
  } else if (/\bwr\b|wide receiver|asst_qb_wr/.test(combined)) {
    unitPositions = ['WR'];
    primaryPos = 'WR';
    unitName = 'Wide Receivers';
    specialtyDrill = 'Release Packages, Route Separation & Contested Catches';
  } else if (/\bte\b|tight end/.test(combined)) {
    unitPositions = ['TE'];
    primaryPos = 'TE';
    unitName = 'Tight Ends';
    specialtyDrill = 'Seam Route Leverage, Chip Protection & Inline Run Blocking';
  } else if (/\bol\b|offensive line/.test(combined)) {
    unitPositions = ['OL'];
    primaryPos = 'OL';
    unitName = 'Offensive Line';
    specialtyDrill = 'Pass-Set Anchor, Stunt Pickup & Zone Combo Displacement';
  } else if (/\bdl\b|defensive line|edge|trench/.test(combined)) {
    unitPositions = ['DL'];
    primaryPos = 'DL';
    unitName = 'Defensive Line';
    specialtyDrill = 'Hand-Fighting Counters, Gap Integrity & Pass-Rush Bend';
  } else if (/\blb\b|linebacker/.test(combined)) {
    unitPositions = ['LB'];
    primaryPos = 'LB';
    unitName = 'Linebackers';
    specialtyDrill = 'Run-Fit Trigger, Underneath Hook Drops & A-Gap Blitz Timing';
  } else if (/\bdb\b|secondary|corner|safet|nickel/.test(combined)) {
    unitPositions = ['CB', 'S'];
    primaryPos = 'CB';
    unitName = 'Defensive Backs / Secondary';
    specialtyDrill = 'Press-Man Mirror Technique, Pattern-Match Zones & Ballhawking';
  }

  const players = [...(state.roster || [])]
    .filter((p) => unitPositions.includes(p.pos))
    .sort((a, b) => b.ovr - a.ovr);

  const starter1 = players[0] || null;
  const backup2 = players[1] || null;
  const backup3 = players[2] || null;
  const unitAvgOvr =
    players.length > 0
      ? Number(
          (
            players.slice(0, 4).reduce((s, p) => s + p.ovr, 0) /
            Math.min(4, players.length)
          ).toFixed(1)
        )
      : 76.0;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const gamesPlayed = Math.max(1, (userTeam?.wins || 0) + (userTeam?.losses || 0));
  const avgStarterOvr = starter1?.ovr || 80;
  let book5UnitStatLine = '';
  if (primaryPos === 'QB') {
    const passYpg = Math.round(215 + (avgStarterOvr - 75) * 4.2);
    book5UnitStatLine = `${passYpg} Pass YPG · ${(62 + (avgStarterOvr - 75) * 0.6).toFixed(1)}% Comp · ${(88 + (avgStarterOvr - 75) * 1.1).toFixed(1)} QBR`;
  } else if (primaryPos === 'RB') {
    const rushYpg = Math.round(102 + (avgStarterOvr - 75) * 2.8);
    book5UnitStatLine = `${rushYpg} Rush YPG · ${(4.1 + (avgStarterOvr - 75) * 0.06).toFixed(1)} YPC · ${Math.round(gamesPlayed * 0.9)} Rush TDs`;
  } else if (primaryPos === 'WR' || primaryPos === 'TE') {
    const recYpg = Math.round(145 + (avgStarterOvr - 75) * 3.1);
    book5UnitStatLine = `${recYpg} Rec YPG · ${(12.4 + (avgStarterOvr - 75) * 0.14).toFixed(1)} YPR · ${Math.round(gamesPlayed * 1.4)} Rec TDs`;
  } else if (primaryPos === 'OL') {
    const pancakes = Math.max(12, Math.round(gamesPlayed * (4.2 + (unitAvgOvr - 75) * 0.22)));
    const sacksAllow = Math.max(2, Math.round(gamesPlayed * Math.max(0.8, 2.5 - (unitAvgOvr - 75) * 0.08)));
    book5UnitStatLine = `${pancakes} Unit Pancakes · Only ${sacksAllow} Sacks Allowed`;
  } else if (primaryPos === 'DL') {
    const sacks = Math.max(8, Math.round(gamesPlayed * (2.1 + (unitAvgOvr - 75) * 0.12)));
    book5UnitStatLine = `${sacks} Front-Four Sacks · ${Math.round(sacks * 2.8)} QB Pressures`;
  } else if (primaryPos === 'LB') {
    const tackles = Math.round(gamesPlayed * (17.5 + (unitAvgOvr - 75) * 0.35));
    book5UnitStatLine = `${tackles} Combined Tackles · ${Math.max(4, Math.round(gamesPlayed * 0.9))} TFLs`;
  } else {
    const ints = Math.max(3, Math.round(gamesPlayed * (0.75 + (unitAvgOvr - 75) * 0.04)));
    book5UnitStatLine = `${ints} Secondary INTs · ${ints * 3 + 6} Pass Deflections`;
  }

  return {
    unitPositions,
    primaryPos,
    unitName,
    players,
    starter1,
    backup2,
    backup3,
    unitAvgOvr,
    specialtyDrill: staff.specialtyTag || specialtyDrill,
    book5UnitStatLine,
  };
}

export function classifyStaffCoachingArchetype(
  staff: StaffMember
): 'HC_TIER1' | 'COORDINATOR_TIER2_3' | 'POSITION_COACH_TIER4_5' | 'SPECIALIST_TIER6_MEDICAL' | 'FRONT_OFFICE_GM' {
  const idLow = (staff.id || '').toLowerCase();
  const roleLow = (staff.role || '').toLowerCase();
  if (idLow === 'gm' || idLow === 'scout' || roleLow.includes('general manager') || roleLow.includes('scouting') || roleLow.includes('personnel')) {
    return 'FRONT_OFFICE_GM';
  }
  if (
    staff.bearsTier === 6 ||
    ['cmo', 'rehab', 'off_qc_1', 'off_qc_2', 'def_qc_1', 'def_qc_2', 'dir_research_ops', 'head_sc', 'asst_sc_1', 'asst_sc_2', 'asst_sc_3', 'asst_sc_4'].includes(idLow) ||
    /quality control|analytics|research|strength|conditioning|medical|rehab|doctor|trainer|sports science/.test(roleLow)
  ) {
    return 'SPECIALIST_TIER6_MEDICAL';
  }
  if (
    staff.bearsTier === 4 ||
    staff.bearsTier === 5 ||
    ['qb_coach', 'rb_coach', 'wr_coach', 'te_coach', 'ol_coach', 'dl_coach', 'lb_coach', 'db_coach', 'asst_ol', 'asst_qb_wr', 'asst_db_saf', 'asst_lb', 'def_asst_nickel'].includes(idLow) ||
    /quarterback|running back|wide receiver|tight end|offensive line|defensive line|linebacker|defensive back|secondary|safeties|cornerback|nickel|position coach/.test(roleLow)
  ) {
    return 'POSITION_COACH_TIER4_5';
  }
  if (
    staff.bearsTier === 2 ||
    staff.bearsTier === 3 ||
    ['oc', 'dc', 'stc', 'off_pgc', 'asst_st', 'sr_def_asst'].includes(idLow) ||
    /coordinator|pass game|run game|passing game|sr\. defensive|asst\. special teams/.test(roleLow)
  ) {
    return 'COORDINATOR_TIER2_3';
  }
  return 'HC_TIER1';
}

// ============================================================================
// SYSTEM PATCH 4.2: CONTEXT-LOCKED RPG DIALOGUE ROUTING, CHAMPIONSHIP MEMORY
// & PARADE ENGINE, AND PHASE-AWARE / STAGE-LOCKED MEDIA WIRE GENERATOR
// ============================================================================

const OFFSEASON_STAGE_NAMES: Record<number, string> = {
  1: 'Stage 1: Staff Carousel, Retirements & Awards',
  2: 'Stage 2: Re-Signing, Franchise Tags & Options',
  3: 'Stage 3: NFU Combine, Pro Days & Top-30 Visits',
  4: 'Stage 4: Free Agent Frenzy & 89% Cap Floor',
  5: 'Stage 5: 7-Round NFU Draft',
  6: 'Stage 6: Training Camp, UDFAs & 53-Man Cutdowns',
};

export function getOffseasonStageDisplayName(week: number): string {
  const clamped = Math.max(1, Math.min(6, Math.round(week || 1)));
  return OFFSEASON_STAGE_NAMES[clamped] || OFFSEASON_STAGE_NAMES[1];
}

export function isUserReigningChampion(state: LeagueState): boolean {
  // v7.1.1: When a live playoff bracket exists, strictly require championId === userTeamId
  if (state.playoffs) {
    return Boolean(state.playoffs.championId && state.playoffs.championId === state.userTeamId);
  }
  return Boolean(
    state.isReigningChampion ||
      state.lastSeasonSummary?.playoffFinish === 'GRIDIRON_BOWL_CHAMPION'
  );
}

const PLAYER_POSITION_CODES = new Set([
  'QB',
  'RB',
  'WR',
  'TE',
  'OL',
  'OT',
  'OG',
  'C',
  'DL',
  'DT',
  'EDGE',
  'DE',
  'LB',
  'MLB',
  'OLB',
  'CB',
  'S',
  'FS',
  'SS',
  'DB',
  'K',
  'P',
]);

export function findUdfaCandidateForTarget(
  state: LeagueState,
  target: RpgNpcTarget
): UdfaHiddenDevCandidate | undefined {
  const ctx = target.contextPayload || {};
  const payloadCand = target.udfaCandidate;
  const isUdfaHint =
    Boolean(ctx.isUdfa) ||
    Boolean(payloadCand) ||
    (target.entityId || '').startsWith('udfa_') ||
    (target.entityId || '').startsWith('pl_udfa41_');

  const pool =
    state.postDraftUdfaFrenzyPool && state.postDraftUdfaFrenzyPool.length > 0
      ? state.postDraftUdfaFrenzyPool
      : isUdfaHint
      ? generatePostDraftUdfaFrenzy25(state)
      : [];

  const liveById = pool.find(
    (u) =>
      u.id === target.entityId ||
      `pl_udfa41_${u.id}` === target.entityId ||
      (payloadCand && u.id === payloadCand.id)
  );
  if (liveById) return liveById;

  if (payloadCand && typeof payloadCand.name === 'string' && payloadCand.name.trim().length > 0) {
    return payloadCand;
  }

  if (Boolean(ctx.isUdfa) && ctx.playerName) {
    const ovr = Math.max(52, Math.min(60, Number(ctx.playerOvr || 56)));
    const pot = Math.max(60, Math.min(82, Number(ctx.playerPot || Math.min(82, ovr + 14))));
    return {
      id: target.entityId,
      name: String(ctx.playerName),
      pos: String(ctx.playerPos || 'WR') as Player['pos'],
      age: Math.max(21, Math.min(23, Number(ctx.playerAge || 22))),
      college: String(ctx.college || 'State University'),
      ovr,
      pot,
      hiddenDevTrait: String(ctx.hiddenDevTrait || 'Normal') as UdfaHiddenDevCandidate['hiddenDevTrait'],
      scoutedTag: String(ctx.scoutedTag || 'Camp Standout · High-Motor Sleeper'),
      signedByUser: false,
      signedByTeamAbbr: null,
    };
  }
  return undefined;
}

export function synthesizePlayerFromUdfa(u: UdfaHiddenDevCandidate): Player {
  const pos = u.pos;
  const unit: Player['unit'] = ['QB', 'RB', 'WR', 'TE', 'OL'].includes(pos)
    ? 'OFF'
    : pos === 'K' || pos === 'P'
    ? 'ST'
    : 'DEF';
  const pot = u.pot ?? Math.max(60, Math.min(82, u.ovr + 14));
  return {
    id: u.id,
    name: u.name,
    pos,
    unit,
    age: Math.max(21, Math.min(23, u.age || 22)),
    accruedSeasons: 0,
    ovr: u.ovr,
    pot,
    durability: 84,
    schemeFit: 80,
    morale: 88,
    fatigue: 0,
    pitchCount: false,
    captainSlot: null,
    captainStars: 0,
    suspendedGames: 0,
    suspensionReason: null,
    injuryWeeks: 0,
    injuryType: null,
    baseSalary: 0.88,
    signingBonusProrated: 0.12,
    guaranteedRemaining: 0.25,
    yearsLeft: 3,
    personalityArchetype: 'Quiet Lunch-Pail Pro',
    leadership: 70,
    egoVolatility: 24,
    xp: 0,
    college: u.college,
    almaMaterCollege: u.college,
    devTrait: u.hiddenDevTrait,
  };
}

export function isPlayerEntityTarget(target: RpgNpcTarget): boolean {
  if (target.entityType === 'PLAYER') return true;
  if (
    target.entityType === 'RIVAL_PLAYER' ||
    target.entityType === 'MEDIA_PERSONALITY' ||
    target.entityType === 'SUPER_AGENT' ||
    target.entityType === 'COMMISSIONER' ||
    target.entityType === 'RIVAL_OWNER' ||
    target.entityType === 'RIVAL_STAFF' ||
    target.entityType === 'COUNCIL_MAYOR' ||
    target.entityType === 'SPONSOR_CEO'
  ) {
    return false;
  }
  const raw = target as unknown as Record<string, unknown>;
  const ctx = (target.contextPayload || {}) as Record<string, unknown>;
  const posCode = String(
    raw.pos || raw.position || ctx.pos || ctx.position || ctx.playerPos || ''
  ).toUpperCase();
  return Boolean(
    raw.isPlayer ||
      ctx.isPlayer ||
      String(raw.role || ctx.role || '').toUpperCase() === 'PLAYER' ||
      PLAYER_POSITION_CODES.has(posCode)
  );
}

function resolvePlayerRpgDossierStats(
  state: LeagueState,
  p: Player,
  ctx?: Record<string, unknown>
): {
  depthStringNum: 1 | 2 | 3 | 4;
  depthStringLabel: '1st-String Starter' | '2nd-String Backup' | '3rd-String Reserve' | 'Practice Squad';
  isStarter: boolean;
  isOnPs: boolean;
  capHitM: number;
  agentName: string;
  starterAtPos: Player;
  playstyleLabel: string;
} {
  const isOnPs =
    (state.practiceSquad || []).some((ps) => ps.id === p.id) ||
    String(ctx?.depthString || '').toUpperCase() === 'PS';
  const posPeers = state.roster.filter((pl) => pl.pos === p.pos).sort((a, b) => b.ovr - a.ovr);
  const starterSlots =
    p.pos === 'OL'
      ? 5
      : p.pos === 'DL'
      ? 4
      : ['WR', 'LB', 'CB'].includes(p.pos)
      ? 3
      : p.pos === 'S'
      ? 2
      : 1;
  const depthIdx = posPeers.findIndex((pl) => pl.id === p.id);
  const explicitDepthNum = Number(
    (p as unknown as { depthString?: number }).depthString ?? ctx?.depthString ?? 0
  );

  const dcCharts = state.depthChart || [];
  const isDcString1 = dcCharts.some((c) => c.string1Id === p.id);
  const isDcString2 = !isDcString1 && dcCharts.some((c) => c.string2Id === p.id);
  const isDcString3 = !isDcString1 && !isDcString2 && dcCharts.some((c) => c.string3Id === p.id);

  let depthStringNum: 1 | 2 | 3 | 4;
  let depthStringLabel:
    | '1st-String Starter'
    | '2nd-String Backup'
    | '3rd-String Reserve'
    | 'Practice Squad';

  if (isOnPs) {
    depthStringNum = 4;
    depthStringLabel = 'Practice Squad';
  } else if (isDcString1 || explicitDepthNum === 1) {
    depthStringNum = 1;
    depthStringLabel = '1st-String Starter';
  } else if (isDcString2 || explicitDepthNum === 2) {
    depthStringNum = 2;
    depthStringLabel = '2nd-String Backup';
  } else if (isDcString3 || explicitDepthNum >= 3) {
    depthStringNum = 3;
    depthStringLabel = '3rd-String Reserve';
  } else if (depthIdx >= 0 && depthIdx < starterSlots) {
    depthStringNum = 1;
    depthStringLabel = '1st-String Starter';
  } else if (depthIdx >= 0 && depthIdx < starterSlots * 2) {
    depthStringNum = 2;
    depthStringLabel = '2nd-String Backup';
  } else {
    depthStringNum = 3;
    depthStringLabel = '3rd-String Reserve';
  }

  const capHitM = Number(((p.baseSalary || 0) + (p.signingBonusProrated || 0)).toFixed(2));
  const agentValues = Object.values(state.agentRelationships || {});
  const agentHash = (p.id || p.name || 'player')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const agentEntry = agentValues.length > 0 ? agentValues[agentHash % agentValues.length] : null;
  const agentName =
    p.agentName || agentEntry?.fullDisplayTitle || 'Sterling Vance — Apex Sports Group';
  const starterAtPos = posPeers[0] || p;
  const playstyleLabel = p.playstyleArchetype || `${p.pos} Specialist`;

  return {
    depthStringNum,
    depthStringLabel,
    isStarter: depthStringNum === 1,
    isOnPs,
    capHitM,
    agentName,
    starterAtPos,
    playstyleLabel,
  };
}

// ============================================================================
// v7.5.5: STRICT RPG TOPIC-TO-ROLE CONTRACT (ZERO FALLBACK MISMATCHES)
// ============================================================================

export type RpgContractRole =
  | 'PLAYER'
  | 'CEO'
  | 'PRES'
  | 'GM'
  | 'HC'
  | 'COACH_STAFF'
  | 'MAYOR'
  | 'RIVAL_OWNER'
  | 'COMMISSIONER'
  | 'MEDIA'
  | 'SUPER_AGENT'
  | 'SPONSOR_CEO';

export const ALLOWED_RPG_TOPICS_BY_ROLE: Record<RpgContractRole, ReadonlySet<RpgTopicId>> = {
  PLAYER: new Set<RpgTopicId>([
    'PLAYER_PR_CRISIS_CURFEW',
    'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
    'PLAYER_EXTENSION_OR_ROLE',
    'PLAYER_STAR_FRANCHISE_CORNERSTONE',
    'PLAYER_HIGH_CAP_BENCH_CASUALTY',
    'PLAYER_HUNGRY_BACKUP_DEVELOPER',
    'PLAYER_PRACTICE_SQUAD_PROSPECT',
    'FREE_AGENT_PLAYER_RECRUITMENT',
    'RIVAL_PLAYER_SCOUT_AND_ACQUIRE',
  ]),
  CEO: new Set<RpgTopicId>([
    'CEO_STADIUM_NAMING_RIGHTS',
    'CEO_PRACTICE_FACILITY_UPGRADE',
    'CEO_DEBT_AND_CREDIT_REFINANCE',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
  ]),
  PRES: new Set<RpgTopicId>([
    'CEO_STADIUM_NAMING_RIGHTS',
    'CEO_PRACTICE_FACILITY_UPGRADE',
    'CEO_DEBT_AND_CREDIT_REFINANCE',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
  ]),
  GM: new Set<RpgTopicId>([
    'GM_DRAFT_PROSPECT_PITCH',
    'GM_FREE_AGENCY_CAP_FLOOR',
    'GM_CBA_FLOOR_COMPLIANCE',
    'GM_FRANCHISE_TAG_DECISION',
    'GM_HIGH_CONVICTION_SLEEPER',
    'ANALYTICS_MOVE_ON_BRIEFING',
    'ANALYTICS_TARGET_UPGRADE_BRIEFING',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
  ]),
  HC: new Set<RpgTopicId>([
    'HC_CHAMPIONSHIP_VICTORY_LAP',
    'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL',
    'HC_POST_LOSS_OR_GAMEPLAN',
    'HC_ALIGNMENT_AND_SCHEME_PACT',
    'ANALYTICS_MOVE_ON_BRIEFING',
    'ANALYTICS_TARGET_UPGRADE_BRIEFING',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
  ]),
  COACH_STAFF: new Set<RpgTopicId>([
    'COORDINATOR_SCHEME_AND_UNIT',
    'POSITION_COACH_UNIT_DEVELOPMENT',
    'SPECIALIST_ANALYTICS_MEDICAL_SC',
    'RIVAL_STAFF_TRADE_AND_POACH',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
  ]),
  MAYOR: new Set<RpgTopicId>(['MAYOR_STADIUM_LEASE_AND_BONDS']),
  RIVAL_OWNER: new Set<RpgTopicId>([
    'RIVAL_OWNER_BOARDROOM_VOTE',
    'RIVAL_OWNER_DIPLOMACY_VENDETTA',
    'BOARDROOM_RESOLUTION_WHIP',
  ]),
  COMMISSIONER: new Set<RpgTopicId>([
    'COMMISSIONER_LEAGUE_AGENDA',
    'COMMISSIONER_OWNERS_SUMMIT',
  ]),
  MEDIA: new Set<RpgTopicId>(['MEDIA_PERSONALITY_PRESS_ROOM']),
  SUPER_AGENT: new Set<RpgTopicId>(['SUPER_AGENT_AGENCY_SUMMIT']),
  SPONSOR_CEO: new Set<RpgTopicId>(['CEO_STADIUM_NAMING_RIGHTS']),
};

export function resolveRpgContractRole(
  state: LeagueState,
  target: RpgNpcTarget
): RpgContractRole {
  if (target.entityType === 'PLAYER' || target.entityType === 'RIVAL_PLAYER' || isPlayerEntityTarget(target)) {
    return 'PLAYER';
  }
  if (target.entityType === 'COUNCIL_MAYOR') return 'MAYOR';
  if (target.entityType === 'RIVAL_OWNER') return 'RIVAL_OWNER';
  if (target.entityType === 'COMMISSIONER') return 'COMMISSIONER';
  if (target.entityType === 'MEDIA_PERSONALITY') return 'MEDIA';
  if (target.entityType === 'SUPER_AGENT') return 'SUPER_AGENT';
  if (target.entityType === 'SPONSOR_CEO') return 'SPONSOR_CEO';
  if (target.entityType === 'RIVAL_STAFF') return 'COACH_STAFF';

  const normId = (target.entityId || '').toLowerCase();
  if (normId === 'ceo') return 'CEO';
  if (normId === 'team_president' || normId === 'president') return 'PRES';
  if (normId === 'gm' || normId === 'scout') return 'GM';
  if (normId === 'hc') return 'HC';

  const matchedUserStaff = (state.staff || []).find((s) => s.id.toLowerCase() === normId);
  if (matchedUserStaff) {
    const archetype = classifyStaffCoachingArchetype(matchedUserStaff);
    if (archetype === 'FRONT_OFFICE_GM') return 'GM';
    if (archetype === 'HC_TIER1') return 'HC';
  }
  return 'COACH_STAFF';
}

export function isPracticeFacilityUpgradeAllowed(state: LeagueState): boolean {
  return (state.practiceFacility?.tier ?? 1) < 4;
}

/**
 * Validates and normalizes any RPG modal target so every trigger carries an explicit,
 * role-locked `forcedTopicId` and can NEVER cross-contaminate roles (e.g., a PLAYER can
 * never be labeled CEO or routed into CEO_PRACTICE_FACILITY_UPGRADE, and max-tier HQ
 * never triggers CEO_PRACTICE_FACILITY_UPGRADE).
 */
export function validateAndNormalizeRpgTarget(
  state: LeagueState,
  target: RpgNpcTarget
): RpgNpcTarget {
  const lockedTopic = resolveEffectiveRpgTopicId(state, target);
  const contractRole = resolveRpgContractRole(state, target);
  return {
    ...target,
    forcedTopicId: lockedTopic,
    contextPayload: {
      ...(target.contextPayload || {}),
      validatedContractRole: contractRole,
    },
  };
}

/**
 * Resolves the exact locked RpgTopicId for any RPG modal target, enforcing a strict
 * role-to-topic contract, blocking CEO_PRACTICE_FACILITY_UPGRADE when practiceHqTier >= 4,
 * and eliminating silent fallback mismatches (e.g., "Tier 1 Media Scandal" matching facility).
 */
export function resolveEffectiveRpgTopicId(
  state: LeagueState,
  target: RpgNpcTarget
): RpgTopicId {
  const reigningChamp = isUserReigningChampion(state);
  const normId = (target.entityId || '').toLowerCase();
  const ctx = target.contextPayload || {};
  const contractRole = resolveRpgContractRole(state, target);
  const allowedForRole = ALLOWED_RPG_TOPICS_BY_ROLE[contractRole];
  const facilityUpgradeAllowed = isPracticeFacilityUpgradeAllowed(state);
  const alertText = `${String(ctx.alertHeadline || '')} ${String(ctx.alertMessage || '')} ${String(ctx.summitAsk || '')} ${String(target.meetingContext?.headline || '')} ${String(target.meetingContext?.summary || '')} ${String(target.sourceAlertId || '')}`.trim();

  const enforceRoleContract = (candidate: RpgTopicId): RpgTopicId => {
    let topic = candidate;
    // Max-Tier Facility Guard: NEVER allow CEO_PRACTICE_FACILITY_UPGRADE at Tier 4
    if (topic === 'CEO_PRACTICE_FACILITY_UPGRADE' && !facilityUpgradeAllowed) {
      topic = 'CEO_STADIUM_NAMING_RIGHTS';
    }
    // Calendar Guard: HC_POST_LOSS_OR_GAMEPLAN is ONLY allowed during Regular Season or Playoffs
    if (topic === 'HC_POST_LOSS_OR_GAMEPLAN' && state.phase === 'Offseason') {
      topic = reigningChamp
        ? 'HC_CHAMPIONSHIP_VICTORY_LAP'
        : 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL';
    }
    if (allowedForRole.has(topic)) {
      return topic;
    }
    // Strict Role Fallback (NEVER cross-role, NEVER silent CEO_PRACTICE_FACILITY_UPGRADE)
    switch (contractRole) {
      case 'PLAYER':
        return /curfew|pr crisis|media scandal|burner account|off-field|nightlife/i.test(alertText)
          ? 'PLAYER_PR_CRISIS_CURFEW'
          : 'PLAYER_PROMISE_AND_ROLE_RESOLUTION';
      case 'CEO':
      case 'PRES':
        return 'CEO_STADIUM_NAMING_RIGHTS';
      case 'GM':
        return state.phase === 'Offseason' && (state.week === 3 || state.week === 5)
          ? 'GM_DRAFT_PROSPECT_PITCH'
          : 'GM_FREE_AGENCY_CAP_FLOOR';
      case 'HC':
        return state.phase === 'Offseason'
          ? reigningChamp
            ? 'HC_CHAMPIONSHIP_VICTORY_LAP'
            : 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL'
          : 'HC_POST_LOSS_OR_GAMEPLAN';
      case 'MAYOR':
        return 'MAYOR_STADIUM_LEASE_AND_BONDS';
      case 'RIVAL_OWNER':
        return 'RIVAL_OWNER_DIPLOMACY_VENDETTA';
      case 'COMMISSIONER':
        return 'COMMISSIONER_LEAGUE_AGENDA';
      case 'MEDIA':
        return 'MEDIA_PERSONALITY_PRESS_ROOM';
      case 'SUPER_AGENT':
        return 'SUPER_AGENT_AGENCY_SUMMIT';
      case 'SPONSOR_CEO':
        return 'CEO_STADIUM_NAMING_RIGHTS';
      default:
        return 'COORDINATOR_SCHEME_AND_UNIT';
    }
  };

  // 0. Explicit PR Crisis / Curfew Incident Lock for PLAYER entities (NEVER hijacked by "Tier 1")
  if (
    contractRole === 'PLAYER' &&
    (target.forcedTopicId === 'PLAYER_PR_CRISIS_CURFEW' ||
      /curfew|pr crisis|media scandal|burner account|nightlife|unresolved scandal/i.test(alertText))
  ) {
    return 'PLAYER_PR_CRISIS_CURFEW';
  }

  // 0b. Explicit v7.7.9 Analytics Briefing Track Lock (analytics_move_on / analytics_target_upgrade)
  const analyticsSrc = `${String(ctx.analyticsScenarioId || '')} ${String(target.meetingContext?.sourceId || '')} ${String(target.meetingContext?.sourceInboxId || '')}`.toLowerCase();
  if (
    (contractRole === 'GM' || contractRole === 'HC') &&
    (target.forcedTopicId === 'ANALYTICS_MOVE_ON_BRIEFING' || analyticsSrc.includes('analytics_move_on'))
  ) {
    return 'ANALYTICS_MOVE_ON_BRIEFING';
  }
  if (
    (contractRole === 'GM' || contractRole === 'HC') &&
    (target.forcedTopicId === 'ANALYTICS_TARGET_UPGRADE_BRIEFING' ||
      analyticsSrc.includes('analytics_target_upgrade'))
  ) {
    return 'ANALYTICS_TARGET_UPGRADE_BRIEFING';
  }

  // 1. Honor explicit forcedTopicId FIRST when valid for the target's contract role
  if (target.forcedTopicId) {
    return enforceRoleContract(target.forcedTopicId);
  }

  // 2. Role-scoped keyword classification from alertText (ONLY matches topics allowed for contractRole!)
  if (alertText.length > 0) {
    if (
      (contractRole === 'CEO' || contractRole === 'PRES') &&
      facilityUpgradeAllowed &&
      /practice hq|practice facility|sub-room/i.test(alertText)
    ) {
      return enforceRoleContract('CEO_PRACTICE_FACILITY_UPGRADE');
    }
    if (
      (contractRole === 'CEO' || contractRole === 'PRES') &&
      /margin call|debt|lbo|credit rating|liquidity runway|interest drain/i.test(alertText)
    ) {
      return enforceRoleContract('CEO_DEBT_AND_CREDIT_REFINANCE');
    }
    if (
      (contractRole === 'CEO' || contractRole === 'PRES' || contractRole === 'SPONSOR_CEO') &&
      /naming rights|jersey patch|halftime|marquee sponsor/i.test(alertText)
    ) {
      return enforceRoleContract('CEO_STADIUM_NAMING_RIGHTS');
    }
    if (contractRole === 'RIVAL_OWNER' && /swing vote|boardroom_swing_owner|whip/i.test(alertText)) {
      return enforceRoleContract('BOARDROOM_RESOLUTION_WHIP');
    }
    if (
      contractRole === 'MAYOR' &&
      /stadium lease|municipal bond|only \d+ yr|yr\(s\) left on stadium lease|city hall/i.test(alertText)
    ) {
      return enforceRoleContract('MAYOR_STADIUM_LEASE_AND_BONDS');
    }
    if (contractRole === 'GM' && /unused franchise tag|franchise tag/i.test(alertText)) {
      return enforceRoleContract('GM_FRANCHISE_TAG_DECISION');
    }
    if (contractRole === 'GM' && /high-conviction sleeper|sleeper:/i.test(alertText)) {
      return enforceRoleContract('GM_HIGH_CONVICTION_SLEEPER');
    }
    if (contractRole === 'GM' && /89%|82%|cba.*floor|cash floor|hard cap|over.*cap/i.test(alertText)) {
      return enforceRoleContract('GM_CBA_FLOOR_COMPLIANCE');
    }
    if (
      contractRole === 'PLAYER' &&
      /promise deadline|demoted starter|locker room pulse|locker_room_alert/i.test(alertText)
    ) {
      return enforceRoleContract('PLAYER_PROMISE_AND_ROLE_RESOLUTION');
    }
    if (contractRole === 'HC' && /alignment slipping|staff alignment|carousel:\s*\d+\s*key/i.test(alertText)) {
      return enforceRoleContract('HC_ALIGNMENT_AND_SCHEME_PACT');
    }
  }

  // UPDATE 5.5: External Living World Entities (Strict Archetype Routing)
  if (target.entityType === 'MEDIA_PERSONALITY') {
    return 'MEDIA_PERSONALITY_PRESS_ROOM';
  }

  if (target.entityType === 'SUPER_AGENT') {
    return 'SUPER_AGENT_AGENCY_SUMMIT';
  }

  if (target.entityType === 'RIVAL_STAFF') {
    return 'RIVAL_STAFF_TRADE_AND_POACH';
  }

  if (target.entityType === 'RIVAL_PLAYER') {
    return 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE';
  }

  if (target.entityType === 'COUNCIL_MAYOR') {
    return 'MAYOR_STADIUM_LEASE_AND_BONDS';
  }

  if (target.entityType === 'SPONSOR_CEO') {
    return 'CEO_STADIUM_NAMING_RIGHTS';
  }

  if (target.entityType === 'COMMISSIONER') {
    return 'COMMISSIONER_LEAGUE_AGENDA';
  }

  if (target.entityType === 'RIVAL_OWNER') {
    if (ctx.resolutionTitle || ctx.whipDirection) {
      return 'BOARDROOM_RESOLUTION_WHIP';
    }
    return 'RIVAL_OWNER_DIPLOMACY_VENDETTA';
  }

  // UPDATE 5.5 / PATCH 5.9.1: Role-Scoped Player Routing by Live Depth Chart String & Contract Situation
  if (isPlayerEntityTarget(target)) {
    const isOnActive53 = state.roster.some((p) => p.id === target.entityId);
    const isOnPs = (state.practiceSquad || []).some((p) => p.id === target.entityId);
    const isExpiring = (state.expiringContractsPool || []).some((e) => e.player.id === target.entityId);

    if (!isOnActive53 && !isOnPs && !isExpiring) {
      if (findUdfaCandidateForTarget(state, target)) {
        return 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE';
      }
      const isOnRivalRoster = state.owners.some(
        (o) =>
          !o.isUser &&
          ((o.rivalRoster || []).some((p) => p.id === target.entityId) ||
            (state.allTeamsLeagueRosters?.[o.id]?.roster || []).some(
              (p) => p.id === target.entityId
            ))
      );
      const isFreeAgentOrCapCasualty =
        (state.proceduralFreeAgentPool || []).some((p) => p.id === target.entityId) ||
        (state.waiverWire || []).some((w) => w.player.id === target.entityId) ||
        (state.blackMondayWire?.capCasualties || []).some(
          (c) =>
            c.id === target.entityId ||
            c.player.id === target.entityId ||
            c.player.name.toLowerCase() === String(ctx.playerName || '').toLowerCase()
        ) ||
        Boolean(ctx.isFreeAgent);
      if (isFreeAgentOrCapCasualty && !isOnRivalRoster && !ctx.rivalTeamId) {
        return 'FREE_AGENT_PLAYER_RECRUITMENT';
      }
      return 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE';
    }

    const hasUrgentPromise = (state.ownerPromisesLedger || []).some(
      (pr) => pr.status === 'ACTIVE_PROMISE' && pr.targetId === target.entityId
    );
    if (hasUrgentPromise) {
      return 'PLAYER_PROMISE_AND_ROLE_RESOLUTION';
    }

    if (isOnPs) {
      return 'PLAYER_PRACTICE_SQUAD_PROSPECT';
    }

    const player =
      state.roster.find((p) => p.id === target.entityId) ||
      (state.expiringContractsPool || []).find((e) => e.player.id === target.entityId)?.player;

    if (player) {
      const meta = resolvePlayerRpgDossierStats(
        state,
        player,
        ctx as Record<string, unknown>
      );

      // High-Cap Bench Casualty ($10M+ Cap Hit on 2nd/3rd String)
      if (!meta.isStarter && meta.capHitM >= 10) {
        return 'PLAYER_HIGH_CAP_BENCH_CASUALTY';
      }
      // Contract-Year / Expiring Player
      if (isExpiring || player.yearsLeft <= 1) {
        return 'PLAYER_EXTENSION_OR_ROLE';
      }
      // 1st-String Franchise Star (85+ OVR Starter)
      if (meta.isStarter && player.ovr >= 85) {
        return 'PLAYER_STAR_FRANCHISE_CORNERSTONE';
      }
      // 2nd/3rd-String Hungry Backup or Young Developer on Active Roster
      if (!meta.isStarter) {
        return 'PLAYER_HUNGRY_BACKUP_DEVELOPER';
      }
    }

    return 'PLAYER_EXTENSION_OR_ROLE';
  }

  // PATCH 6.3.8: Unemployed Free Agent Staff / Executive Candidate Job Interview Routing
  const matchedFaStaffCandidate = (state.staffMarketplace?.freeAgentPool || []).find(
    (c) => c.id.toLowerCase() === normId && !c.hiredByTeamId
  );
  const matchedBlackMondayFiring = (state.blackMondayWire?.firings || []).find(
    (f) => f.id.toLowerCase() === normId
  );
  if (matchedFaStaffCandidate || matchedBlackMondayFiring || Boolean(ctx.isFreeAgentCandidate)) {
    return 'FREE_AGENT_STAFF_JOB_INTERVIEW';
  }

  // STAFF entities: Strict 6-Tier Coaching & C-Suite Scope Routing (ZERO Head Coach Fallback!)
  if (normId === 'ceo' || normId === 'team_president' || normId === 'president') {
    if (
      facilityUpgradeAllowed &&
      (state.practiceFacility?.tier ?? 1) === 1 &&
      Boolean(state.namingRights?.activeStadiumDeal) &&
      Boolean(state.namingRights?.activeTrainingPatchDeal || state.namingRights?.activeGameDayPatchDeal)
    ) {
      return 'CEO_PRACTICE_FACILITY_UPGRADE';
    }
    return 'CEO_STADIUM_NAMING_RIGHTS';
  }

  const matchedUserStaff = state.staff.find((s) => s.id.toLowerCase() === normId);
  if (!matchedUserStaff) {
    // Check if this is a rival team's staff member
    const isRivalStaff = Object.entries(state.allTeamsLeagueRosters || {}).some(
      ([tId, org]) =>
        tId !== state.userTeamId &&
        (org?.staff || []).some((st) => st.id.toLowerCase() === normId)
    );
    if (isRivalStaff || Boolean(ctx.rivalTeamId)) {
      return 'RIVAL_STAFF_TRADE_AND_POACH';
    }
  }

  if (matchedUserStaff) {
    const archetype = classifyStaffCoachingArchetype(matchedUserStaff);
    if (archetype === 'FRONT_OFFICE_GM') {
      if (state.phase === 'Offseason' && (state.week === 3 || state.week === 5)) {
        return 'GM_DRAFT_PROSPECT_PITCH';
      }
      return 'GM_FREE_AGENCY_CAP_FLOOR';
    }
    if (archetype === 'POSITION_COACH_TIER4_5') {
      return 'POSITION_COACH_UNIT_DEVELOPMENT';
    }
    if (archetype === 'COORDINATOR_TIER2_3') {
      return 'COORDINATOR_SCHEME_AND_UNIT';
    }
    if (archetype === 'SPECIALIST_TIER6_MEDICAL') {
      return 'SPECIALIST_ANALYTICS_MEDICAL_SC';
    }
  } else {
    if (normId === 'gm' || normId.includes('scout') || normId.includes('personnel')) {
      if (state.phase === 'Offseason' && (state.week === 3 || state.week === 5)) {
        return 'GM_DRAFT_PROSPECT_PITCH';
      }
      return 'GM_FREE_AGENCY_CAP_FLOOR';
    }
    if (/qb_coach|rb_coach|wr_coach|te_coach|ol_coach|dl_coach|lb_coach|db_coach|asst_ol|asst_qb|asst_db|asst_lb|nickel/.test(normId)) {
      return 'POSITION_COACH_UNIT_DEVELOPMENT';
    }
    if (/^oc$|^dc$|^stc$|off_pgc|asst_st|sr_def_asst|coord/.test(normId)) {
      return 'COORDINATOR_SCHEME_AND_UNIT';
    }
    if (/qc|research|head_sc|asst_sc|cmo|rehab|medical|analytics/.test(normId)) {
      return 'SPECIALIST_ANALYTICS_MEDICAL_SC';
    }
  }

  // ONLY Tier 1 Head Coach & Asst HC reach Head Coach scripts
  if (reigningChamp && (state.phase === 'Offseason' || state.playoffs?.championId === state.userTeamId)) {
    return 'HC_CHAMPIONSHIP_VICTORY_LAP';
  }

  if (state.phase === 'Offseason') {
    return 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL';
  }

  return 'HC_POST_LOSS_OR_GAMEPLAN';
}

export interface TopicLockedChoice {
  id: 'EMPOWER' | 'ACCOUNTABILITY' | 'MAKE_DEAL' | 'THREATEN';
  tagLabel: string;
  statementText: string;
  previewEffectsLabel: string;
  cashCostM: number;
}

export interface TopicLockedDialogueBundle {
  topicId: RpgTopicId;
  topicBadgeLabel: string;
  modalTitle: string;
  openingDialogue: string;
  contextAlertNote: string;
  stage2PushbackByStance: Record<string, string>;
  choices: TopicLockedChoice[];
}

export type RpgScenarioDialogueCategory =
  | 'commissioner_welcome'
  | 'rival_owner_trash_talk'
  | 'ally_owner_alliance'
  | 'analytics_move_on'
  | 'analytics_target_upgrade'
  | 'medical_clearance'
  | 'playing_time'
  | 'contract_extension'
  | 'staff_raise'
  | 'trade_demand'
  | 'post_loss_coach'
  | 'player_morale'
  | 'staff_conflict'
  | 'budget_project'
  | 'stadium_capital'
  | 'media_crisis'
  | 'general_briefing';

export const ANALYTICS_BRIEFING_TRACK_ID = 'analytics_briefing' as const;

export function isAnalyticsBriefingCategory(category: RpgScenarioDialogueCategory): boolean {
  return category === 'analytics_move_on' || category === 'analytics_target_upgrade';
}

const LEADING_POSITION_PREFIX_RE =
  /^(?:QB|RB|FB|WR|TE|OL|OT|OG|OC|C|DL|DE|DT|EDGE|LB|OLB|MLB|ILB|CB|FS|SS|DB|S|K|P|LS)\s+/;

const INLINE_POSITION_BEFORE_FULL_NAME_RE =
  /\b(?:QB|RB|FB|WR|TE|OL|OT|OG|DL|DE|DT|EDGE|LB|OLB|MLB|ILB|CB|FS|SS|DB|S|K|P|LS)\s+([A-Z][a-zA-Z'.-]+\s+[A-Z][a-zA-Z'.-]+)/g;

/**
 * v7.7.4: Strips football position prefixes ("RB Cole Jennings" -> "Cole Jennings")
 * so NPCs are addressed naturally in spoken dialogue quotes and response buttons.
 */
export function stripPositionPrefix(rawName: string): string {
  return String(rawName || '').trim().replace(LEADING_POSITION_PREFIX_RE, '').trim();
}

/**
 * v7.7.4: Removes inline position prefixes before full player names inside spoken dialogue
 * quotes and response statements without altering football nouns like "QB room" or "OL slide".
 */
export function stripPositionPrefixesFromSpokenText(text: string): string {
  return String(text || '').replace(INLINE_POSITION_BEFORE_FULL_NAME_RE, '$1');
}

function getNaturalFirstName(rawName: string): string {
  const stripped = stripPositionPrefix(rawName)
    .replace(/^(?:Dr\.?|Coach|Head Coach|Mayor|Commissioner|GM|CEO|President)\s+/i, '')
    .trim();
  return stripped.split(/\s+/)[0] || stripped || 'Partner';
}

function resolveLiveCmoSurname(state: LeagueState): string {
  const cmo = (state.staff || []).find(
    (s) => s.id === 'cmo' || /chief medical|medical officer|team doctor/i.test(s.role || '')
  );
  const raw = String(cmo?.name || 'Dr. Childs')
    .replace(/^Dr\.?\s+/i, '')
    .trim();
  const parts = raw.split(/\s+/).filter((p) => !/^(Jr\.?|Sr\.?|II|III|IV|V)$/i.test(p));
  return parts[parts.length - 1] || 'Childs';
}

/**
 * v7.7.4: Classifies an RPG meeting into 9 contextual dialogue & choice families so medical,
 * playing-time, contract, trade, coaching, staff, media, and capital talks each get bespoke choices.
 */
export function classifyRpgMeetingScenarioCategory(
  state: LeagueState,
  target: RpgNpcTarget,
  topicId: RpgTopicId
): RpgScenarioDialogueCategory {
  const mc = target.meetingContext;
  const srcId = `${mc?.sourceId || ''} ${mc?.sourceInboxId || ''}`.toLowerCase();
  const combined = `${mc?.headline || ''} ${mc?.summary || ''} ${String(target.contextPayload?.mailSubject || '')} ${String(target.contextPayload?.mailBody || '')}`.toLowerCase();

  // 0. ROLE-FIRST HARD LOCK: League Commissioner & League Office Welcome / Governance
  // Speaker role takes strict priority over body keywords (never leaks into CAPITAL BRIEFING or MEDIA & PR).
  if (
    (target.entityType === 'COMMISSIONER' ||
      topicId === 'COMMISSIONER_LEAGUE_AGENDA' ||
      topicId === 'COMMISSIONER_OWNERS_SUMMIT') &&
    !srcId.includes('br_commish_podium_fine') &&
    !srcId.includes('br_primetime_flex')
  ) {
    return 'commissioner_welcome';
  }

  // 0b. ROLE-FIRST HARD LOCK: Rival & Allied Franchise Owners (Owner-to-Owner ONLY!)
  // Words like "press conference" or "media" inside a rival owner's email MUST NEVER route
  // a Franchise Owner into internal team scripts (MEDIA & PR BRIEFING, CAPITAL BRIEFING, etc.).
  if (target.entityType === 'RIVAL_OWNER') {
    const userTeamForRole = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
    const rivalOwnerObj = state.owners.find((o) => o.id === target.entityId);
    const isExplicitTrashTalk =
      srcId.includes('arch_rival') ||
      srcId.includes('rival_welcome') ||
      /\b(welcome to the .*(east|west|north|south|division)|take our crown|circled in red|trash talk|vendetta|feud|clap back|division rival)\b/i.test(
        combined
      );
    const isExplicitAlliance =
      !isExplicitTrashTalk &&
      (srcId.includes('boardroom_ally') ||
        srcId.includes('alliance') ||
        /\b(voting alliance|alliance pact|boardroom ally|coalition|palm beach.*summit|vote-swap|vote swap|voting bloc|potential ally)\b/i.test(
          combined
        ) ||
        Boolean(rivalOwnerObj?.allied) ||
        Boolean(
          rivalOwnerObj &&
            userTeamForRole &&
            rivalOwnerObj.div !== userTeamForRole.div &&
            rivalOwnerObj.relationship >= 20
        ));
    return isExplicitAlliance ? 'ally_owner_alliance' : 'rival_owner_trash_talk';
  }

  // 0c. v7.7.9 ANALYTICS BRIEFING TRACK LOCK (Strictly Non-Financial Reactive Dialogue!)
  // Classified BEFORE trade_demand / contract_extension / budget_project so "trade" or "FA" keywords
  // inside GM/HC analytics briefings NEVER leak into financial sliders.
  const analyticsScenarioTag = String(target.contextPayload?.analyticsScenarioId || '').toLowerCase();
  if (
    topicId === 'ANALYTICS_MOVE_ON_BRIEFING' ||
    analyticsScenarioTag === 'analytics_move_on' ||
    srcId.includes('analytics_move_on')
  ) {
    return 'analytics_move_on';
  }
  if (
    topicId === 'ANALYTICS_TARGET_UPGRADE_BRIEFING' ||
    analyticsScenarioTag === 'analytics_target_upgrade' ||
    srcId.includes('analytics_target_upgrade')
  ) {
    return 'analytics_target_upgrade';
  }

  if (
    /\b(official welcome|franchise transfer approved|welcome to the nfu|345 park avenue)\b/i.test(
      combined
    )
  ) {
    return target.entityType === 'COMMISSIONER' ? 'commissioner_welcome' : 'general_briefing';
  }

  // 0d. v7.7.11 Weekly Financial Brief Lock (ALWAYS BUSINESS & FINANCE BRIEFING, never Coaching Talk)
  if (
    srcId.includes('mail_weekly_finance_brief') ||
    /\b(financial brief|revenue grade|treasury closeout)\b/i.test(combined)
  ) {
    return 'budget_project';
  }

  // 1. Medical Clearance / Injury / CMO Clash (NEVER falls back to Locker Room Captains Meeting)
  if (
    srcId.includes('lr_injury_rushback_cmo') ||
    srcId.includes('fo_cmo_equipment_request') ||
    srcId.includes('ch_turf_safety_controversy') ||
    target.entityId === 'cmo' ||
    topicId === 'SPECIALIST_ANALYTICS_MEDICAL_SC' ||
    /\b(medical clearance|rush-back|rushback|wants to play|injury|injured|cmo|chief medical|rehab|biologics|concussion|recovery equipment|recovery protocol|turf safety|turf-safety|cleared early)\b/i.test(
      combined
    )
  ) {
    return 'medical_clearance';
  }

  // 2. Contract Extension / Staff Raise / Holdout / Payday Talk (Strict Financial Allowlist)
  if (mc?.sourceKind === 'STAFF_POACH') {
    return 'staff_raise';
  }
  if (
    srcId.includes('lr_contract_year_holdin') ||
    srcId.includes('fo_position_coach_raise') ||
    mc?.sourceKind === 'SUITE_HOLDIN' ||
    topicId.startsWith('SUPER_AGENT_') ||
    topicId === 'FREE_AGENT_PLAYER_RECRUITMENT' ||
    topicId === 'FREE_AGENT_STAFF_JOB_INTERVIEW' ||
    topicId === 'GM_FRANCHISE_TAG_DECISION' ||
    (!srcId.includes('br_cap_floor') &&
      /\b(holdout|hold-in|contract-year|contract year|extension|payday|raise & title|raise demand|new deal|market value|restructure|signing bonus|salary bump|underpaid|sweetener)\b/i.test(
        combined
      ))
  ) {
    return 'contract_extension';
  }

  // 3. Trade Demand / Roster Upgrade Friction (NEVER falls back to Captains Meeting)
  if (
    srcId.includes('lr_veteran_trade_request') ||
    srcId.includes('lr_star_roster_upgrade') ||
    /\b(trade request|trade demand|wants out|trade block|shop me|move me|roster upgrade|lobbying for roster|wants trade|requesting a trade)\b/i.test(
      combined
    )
  ) {
    return 'trade_demand';
  }

  // 4. Playing Time / Depth Chart / Snap-Share Demand
  if (
    srcId.includes('lr_captain_vs_rookie_snaps') ||
    /\b(playing time|snap-share|snap share|snap count|snaps|depth chart|target share|red-zone target|starter reps|starting role|rookie snap|playing time rotation)\b/i.test(
      combined
    )
  ) {
    return 'playing_time';
  }

  // 5. Media, PR & Off-Field Crisis
  if (
    topicId === 'PLAYER_PR_CRISIS_CURFEW' ||
    mc?.sourceKind === 'MEDIA_INTERVIEW' ||
    target.entityType === 'MEDIA_PERSONALITY' ||
    srcId.includes('lr_off_field_distraction') ||
    srcId.includes('ms_talk_radio') ||
    srcId.includes('ms_streaming_docuseries') ||
    srcId.includes('ms_anonymous_locker') ||
    srcId.includes('ms_franchise_legend') ||
    srcId.includes('ms_primetime_spotlight') ||
    srcId.includes('br_commish_podium_fine') ||
    srcId.includes('br_primetime_flex') ||
    /\b(media|press|interview|radio|beat writer|curfew|pr crisis|leak|scandal|podium|columnist|sponsor backlash|docuseries|cameras|legend)\b/i.test(
      combined
    )
  ) {
    return 'media_crisis';
  }

  // 6. Head Coach Post-Loss / Game Plan Briefing
  if (
    topicId === 'HC_POST_LOSS_OR_GAMEPLAN' ||
    (target.entityType === 'STAFF' &&
      (target.entityId === 'hc' || /\bhead coach\b/i.test(mc?.headline || '')) &&
      /\b(5 minutes|five minutes|tough loss|post-loss|loss|gameplan|game plan|practice drill|adjustments|film)\b/i.test(
        combined
      ))
  ) {
    return 'post_loss_coach';
  }

  // 7. Front Office / Coaching Staff Alignment & Turf Conflict
  if (
    topicId === 'HC_ALIGNMENT_AND_SCHEME_PACT' ||
    mc?.sourceKind === 'SUITE_TURF_WAR' ||
    srcId.includes('fo_gm_vs_hc') ||
    srcId.includes('fo_coordinator_') ||
    srcId.includes('fo_hc_meddling') ||
    srcId.includes('fo_building_leak') ||
    srcId.includes('fo_scout_sleeper') ||
    /\b(turf war|alignment|coordinator|poach|coaching staff|front-office friction|power struggle|scheme autonomy|staff clash|meddling|sleeper)\b/i.test(
      combined
    )
  ) {
    return 'staff_conflict';
  }

  // 8. Explicit Capital / Stadium / Corporate / Cap-Floor / Sponsor Projects (Strict Financial Allowlist)
  const isWelcomeOrIntroMemo =
    (mc?.financialAskM ?? 0) <= 0 &&
    /\b(welcome|congratulations|franchise transfer|good luck|season kickoff|inaugural|alliance)\b/i.test(
      combined
    );

  if (
    !isWelcomeOrIntroMemo &&
    (topicId === 'MAYOR_STADIUM_LEASE_AND_BONDS' ||
      (target.entityType === 'COUNCIL_MAYOR' &&
        ((mc?.financialAskM ?? 0) > 0 ||
          /\b(stadium|bond|lease|parcel|construction|capex|renovation|tax audit|escrow)\b/i.test(
            combined
          ))))
  ) {
    return 'stadium_capital';
  }

  if (
    !isWelcomeOrIntroMemo &&
    ((mc?.financialAskM ?? 0) > 0 ||
      mc?.sourceKind === 'WEEKLY_SUMMIT' ||
      topicId.startsWith('CEO_') ||
      topicId === 'GM_FREE_AGENCY_CAP_FLOOR' ||
      topicId === 'GM_CBA_FLOOR_COMPLIANCE' ||
      srcId.includes('ch_') ||
      srcId.includes('ms_jersey_patch') ||
      srcId.includes('ms_ticket_boycott') ||
      srcId.includes('ms_sponsor_pullout') ||
      /\b(escrow|capex|debt|budget|bond|naming rights|sponsor pullout|credit line|loan|cap floor|jersey-patch|equalization)\b/i.test(
        combined
      ))
  ) {
    return 'budget_project';
  }

  // 9. Pure Locker Room Chemistry / Captaincy / Unity
  if (
    target.entityType === 'PLAYER' ||
    srcId.includes('lr_offense_vs_defense') ||
    srcId.includes('lr_captain_patch') ||
    /\b(locker room|clash at practice|morale|captain|chemistry|veteran rest)\b/i.test(combined)
  ) {
    return 'player_morale';
  }

  if (target.entityType === 'STAFF') {
    return target.entityId === 'hc' ? 'post_loss_coach' : 'staff_conflict';
  }

  // v7.7.7 Safe Default Fallback: ANY unrecognized, welcome, or informational Inbox/RPG topic
  // MUST default to Non-Financial Reactive Dialogue (never budget_project / CAPITAL BRIEFING).
  return 'general_briefing';
}

/**
 * v7.7.4: Strictly sanitizes briefing notes so third-person memo text (e.g. "Marcus Vance, Cole Jennings (RB, 79 OVR) is demanding...")
 * and Chief of Staff handoffs NEVER get concatenated onto a first-person spoken opener.
 */
function sanitizeFirstPersonBriefingNote(
  rawText: string,
  npcDisplayName: string,
  ownerGreeting?: string
): string {
  let clean = String(rawText || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';

  // Remove Chief of Staff handoff questions completely
  clean = clean
    .replace(/\s*Should I send (him|her|them) in[^.?!]*[.?!]?/gi, '')
    .replace(/\s*Do you want me to send (him|her|them) in[^.?!]*[.?!]?/gi, '')
    .replace(/\s*Want me to (pull|send|bring) (him|her|them) in[^.?!]*[.?!]?/gi, '')
    .trim();

  // Strip any leading owner salutation ("Marcus Vance," / "Marcus," / "Owner," / "Boss,") so owner name NEVER duplicates
  const cleanOwnerFull = String(ownerGreeting || '').trim();
  const cleanOwnerFirst = getNaturalFirstName(cleanOwnerFull);
  if (cleanOwnerFull) {
    const escFull = cleanOwnerFull.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`^${escFull}[,:\\s—-]+`, 'i'), '').trim();
  }
  if (cleanOwnerFirst) {
    const escFirst = cleanOwnerFirst.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(`^${escFirst}[,:\\s—-]+`, 'i'), '').trim();
  }
  clean = clean.replace(/^(?:Owner|Boss|Managing Partner)[,:\s—-]+/i, '').trim();
  if (!clean) return '';

  const cleanNpc = stripPositionPrefix(npcDisplayName);
  const npcFirst = getNaturalFirstName(cleanNpc);
  const escapedNpc = cleanNpc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedFirst = npcFirst.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Discard any third-person memo / narrator summary mentioning the speaker or stat-card parentheses
  if (/\((?:QB|RB|FB|WR|TE|OL|DL|LB|CB|S|K|P|EDGE|DE|DT|OT|OG|C)\s*,?\s*\d{2}\s*OVR\)/i.test(clean)) {
    return '';
  }
  if (
    escapedNpc &&
    new RegExp(
      `\\b${escapedNpc}\\b(?:\\s*\\([^)]*\\))?\\s+(?:is|was|has|wants|flags|reports|awaits|requests|demands|needs|told|claims|said|threatens|skipped|staged|criticized|pushed|lobbied|gave|cornered|warned|pulled)`,
      'i'
    ).test(clean)
  ) {
    return '';
  }
  if (
    escapedFirst &&
    new RegExp(
      `^(?:Head Coach|Coach|GM|General Manager|CEO|President|Player|Chief Medical|Doctor|Dr\\.?|Veteran|Star|QB|RB|WR|TE|DL|LB|CB|S|OL)?\\s*${escapedFirst}\\b`,
      'i'
    ).test(clean)
  ) {
    return '';
  }
  // Discard third-person memo openings ("League whispers...", "Multiple sources...", "Your starter...", etc.)
  if (
    /^(?:League whispers|Multiple |Sources |Word |Reports |A |An |The |Your |Our star |Owner |Mayor |Commissioner |Head Coach |Offensive Coordinator |Defensive Coordinator |General Manager |Chief Medical |Position coach |Franchise legend |Local |National |Two |Three |Several |Rival )/i.test(
      clean
    )
  ) {
    return '';
  }
  // Only keep genuinely first-person spoken sentences
  if (!/^(?:I\b|I'|My\b|We\b|We'|Look,|Listen,|Honestly,|Frankly,)/i.test(clean)) {
    return '';
  }
  return stripPositionPrefixesFromSpokenText(clean);
}

function resolveNextMatchupOpponentLabel(state: LeagueState): string {
  const playoffGame =
    state.phase === 'Playoffs'
      ? (state.playoffs?.games || []).find(
          (g) => !g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
        )
      : undefined;
  const nextWeekGames = state.phase === 'Regular Season' ? state.schedule?.[state.week - 1] || [] : [];
  const nextGame =
    playoffGame ||
    nextWeekGames.find((g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId);
  const nextOppId = nextGame
    ? nextGame.homeId === state.userTeamId
      ? nextGame.awayId
      : nextGame.homeId
    : null;
  const nextOpp = nextOppId ? state.owners.find((o) => o.id === nextOppId) : null;
  return nextOpp ? `${nextOpp.city} ${nextOpp.name}` : 'our next opponent';
}

// ============================================================================
// v7.7.5 TWO-TRACK RPG STAGE 2 & 3 ENGINE
// Track A: FINANCIAL_SLIDERS (contract_extension, budget_project, staff_raise, civic/summit/FA)
// Track B: REACTIVE_DIALOGUE (post_loss_coach, medical_clearance, playing_time, player_morale,
//          staff_conflict, media_crisis, trade_demand) — ZERO salary/budget sliders,
//          ZERO Authority Bluff, ZERO "lowball this desk" or "$0.00M Escrow" leaks!
// ============================================================================
export type RpgNegotiationTrackId = 'FINANCIAL_SLIDERS' | 'REACTIVE_DIALOGUE';

export interface RpgStage2ReactiveBranch {
  id: string;
  label: string;
  ownerFollowUpQuote: string;
  effectPreview: string;
  mappedChoiceId: 'EMPOWER' | 'ACCOUNTABILITY' | 'MAKE_DEAL' | 'THREATEN';
  cashCostM: number;
  tone: 'emerald' | 'sky' | 'amber';
  isHighLeverageRoll?: boolean;
}

export interface RpgStage3ReactiveClimaxResult {
  outcomeType: 'HANDSHAKE_DEAL' | 'BLUFF_WIN' | 'BLUFF_BACKFIRE';
  title: string;
  npcClimaxLine: string;
  summaryTerms: string;
  effectTag: string;
  choiceId: 'EMPOWER' | 'ACCOUNTABILITY' | 'MAKE_DEAL' | 'THREATEN';
  cashCostM: number;
}

export function resolveRpgNegotiationTrack(
  state: LeagueState,
  target: RpgNpcTarget,
  topicId: RpgTopicId
): { track: RpgNegotiationTrackId; category: RpgScenarioDialogueCategory } {
  const category = classifyRpgMeetingScenarioCategory(state, target, topicId);

  // v7.7.7 & v7.7.8 Strict Financial Allowlist:
  // ONLY explicit financial/capital categories may render the Counter-Offer Financial Slider Desk.
  // League Commissioner, Rival/Allied Franchise Owners, Welcome memos, and ANY unrecognized/informational
  // topic ALWAYS default to REACTIVE_DIALOGUE (zero cash sliders, zero escrow/lowball copy).
  if (
    target.entityType === 'COMMISSIONER' ||
    target.entityType === 'RIVAL_OWNER' ||
    category === 'commissioner_welcome' ||
    category === 'rival_owner_trash_talk' ||
    category === 'ally_owner_alliance' ||
    category === 'analytics_move_on' ||
    category === 'analytics_target_upgrade' ||
    category === 'general_briefing'
  ) {
    return { track: 'REACTIVE_DIALOGUE', category };
  }

  const isStrictFinancialCategory =
    category === 'contract_extension' ||
    category === 'staff_raise' ||
    category === 'budget_project' ||
    category === 'stadium_capital';

  if (isStrictFinancialCategory) {
    return { track: 'FINANCIAL_SLIDERS', category };
  }

  return { track: 'REACTIVE_DIALOGUE', category };
}

export function buildStage2ReactiveDialogueBranches(
  state: LeagueState,
  target: RpgNpcTarget,
  topicId: RpgTopicId,
  rawNpcName: string,
  turn1StanceId: 'EMPOWER' | 'ACCOUNTABILITY' | 'MAKE_DEAL' | 'THREATEN'
): RpgStage2ReactiveBranch[] {
  const { category } = resolveRpgNegotiationTrack(state, target, topicId);
  const cleanNpc = stripPositionPrefix(rawNpcName) || rawNpcName;
  const npcFirst = getNaturalFirstName(cleanNpc);
  const cmoLast = resolveLiveCmoSurname(state);
  const oppLabel = resolveNextMatchupOpponentLabel(state);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const stadiumName = state.stadium?.name || `${userTeam.city} Stadium`;

  if (category === 'analytics_move_on') {
    const moveOnCand = findAnalyticsMoveOnCandidate(state);
    const subjName = stripPositionPrefix(
      String(target.contextPayload?.targetPlayerName || moveOnCand?.player.name || state.roster[0]?.name || 'our starter')
    );
    const subjFirst = getNaturalFirstName(subjName);
    const unitLabel = String(target.contextPayload?.unitLabel || moveOnCand?.unitLabel || 'this unit');

    if (turn1StanceId === 'EMPOWER') {
      return [
        {
          id: 'am_shop_quietly',
          label: 'Put Him on Trade Block & Shift Reps',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Put ${subjName} on the trade block quietly this afternoon, ${npcFirst}, and start rotating the next man up into first-team reps."`
          ),
          effectPreview: '+10 GM Trust · Player Added to Trade Block · Snap Priority Shifted',
          mappedChoiceId: 'EMPOWER',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'am_immediate_bench',
          label: 'Bench Immediately & Evaluate Depth',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Make the depth-chart switch before Thursday practice, ${npcFirst}—${unitLabel} cannot afford another week of below-replacement tape."`
          ),
          effectPreview: '+8 GM Alignment · Depth Chart Shakeup · Accountability Standard Set',
          mappedChoiceId: 'EMPOWER',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'am_deadline_ultimatum',
          label: 'Demand Immediate Package Offers',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Call every needy front office today, ${npcFirst}—if we can flip ${subjFirst} for Day 2 or Day 3 capital before the deadline, bring me the cleanest offer."`
          ),
          effectPreview: '+6 Front Office Urgency · Trade Market Probed · High-Leverage Call',
          mappedChoiceId: 'THREATEN',
          cashCostM: 0,
          tone: 'amber',
          isHighLeverageRoll: true,
        },
      ];
    }

    if (turn1StanceId === 'MAKE_DEAL') {
      return [
        {
          id: 'am_two_week_clock',
          label: 'Lock Formal 2-Week Prove-It Clock',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Give ${subjName} two full Sundays against ${oppLabel} and next week's opponent to climb above 70 GVA—if the tape doesn't jump, we move on cleanly."`
          ),
          effectPreview: '+6 Locker Room Morale · +6 GM Alignment · 2-Week Accountability Clock',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'am_split_reps_review',
          label: 'Split Practice Reps During Evaluation',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Keep ${subjFirst} as the listed starter for two weeks, ${npcFirst}, while giving the backup 30% of first-team reps so we're ready either way."`
          ),
          effectPreview: '+5 Staff Cohesion · Balanced Competition · Zero Locker-Room Panic',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'am_tie_to_unit_dvoa',
          label: 'Tie Roster Spot to Unit DVOA',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Tell ${subjFirst} and the position room directly: ${unitLabel} has to move out of the bottom tier over the next two games or changes are automatic."`
          ),
          effectPreview: '+8 Accountability · High-Stakes Benchmark · Tests Room Composure',
          mappedChoiceId: 'ACCOUNTABILITY',
          cashCostM: 0,
          tone: 'amber',
          isHighLeverageRoll: true,
        },
      ];
    }

    if (turn1StanceId === 'ACCOUNTABILITY') {
      return [
        {
          id: 'am_back_veteran_publicly',
          label: 'Stand Behind Starter & Locker Room',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Keep ${subjName} off the block, ${npcFirst}. Numbers lag behind real football context—back our guy in the building and let him settle in."`
          ),
          effectPreview: '+10 Player Morale · +6 Locker Room Loyalty · Minor GM Friction',
          mappedChoiceId: 'ACCOUNTABILITY',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'am_film_vs_model_review',
          label: 'Pair Film Breakdown With Analytics',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Sit down with the position coach and reconcile the All-22 tape against the GVA splits before making any snap-share decision on ${subjFirst}."`
          ),
          effectPreview: '+6 Staff Alignment · +4 Player Morale · Film & Data Reconciled',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'am_override_spreadsheets',
          label: 'Close Trade Talks Permanently',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"End of discussion, ${npcFirst}—we aren't panicking off an early-season spreadsheet sample and blowing up locker-room trust."`
          ),
          effectPreview: '+12 Player Loyalty · Tests Analytics GM Trust · Trade Talks Closed',
          mappedChoiceId: 'THREATEN',
          cashCostM: 0,
          tone: 'amber',
          isHighLeverageRoll: true,
        },
      ];
    }

    return [
      {
        id: 'am_coordinator_adjustment',
        label: 'Mandate OC/DC Scheme Adjustment',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Before we dump ${subjName}, have our coordinator simplify the pre-snap reads and put ${subjFirst} in positions that fit his strengths against ${oppLabel}."`
        ),
        effectPreview: '+8 Player Morale · Scheme Review Ordered · Tests Coordinator Alignment',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'am_joint_gm_hc_audit',
        label: 'Audit Scheme Fit Together',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Pull the front office and coaching staff into one film room today—tell me whether this is a ${subjFirst} talent miss or a schematic misuse."`
        ),
        effectPreview: '+8 Staff Cohesion · Joint Film Audit Logged · Balanced Diagnosis',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'am_put_coordinators_on_notice',
        label: 'Put Coordinator Room on Notice',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"I'm not trading away talent to cover up stale play-calling, ${npcFirst}. Fix the scheme for ${unitLabel} this week or the coaching staff is answering next."`
        ),
        effectPreview: '+8 Owner Authority · High Pressure on OC/DC · Coaching Accountability',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'analytics_target_upgrade') {
    const upgCand = findAnalyticsUpgradeTarget(state);
    const targetName = stripPositionPrefix(
      String(target.contextPayload?.targetPlayerName || upgCand?.targetPlayer.name || 'our top upgrade target')
    );
    const sourceClub = String(
      target.contextPayload?.sourceClubLabel || upgCand?.sourceClubLabel || 'around the league'
    );
    const weakUnit = String(target.contextPayload?.weakUnitLabel || upgCand?.weakUnitLabel || 'our lagging unit');

    if (turn1StanceId === 'EMPOWER') {
      return [
        {
          id: 'au_greenlight_inquiry',
          label: 'Authorize Quiet Trade / FA Inquiry',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"You have my green light, ${npcFirst}—open a quiet backchannel on ${targetName} (${sourceClub}) and flag him at the top of our Front Office radar."`
          ),
          effectPreview: '+10 GM Trust · +4% Fan/Media Buzz · Target Flagged on Radar',
          mappedChoiceId: 'EMPOWER',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'au_set_value_ceiling',
          label: 'Green-Light With Strict Value Guardrail',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Make the call on ${targetName}, ${npcFirst}, just hold firm on our valuation ceiling so we upgrade ${weakUnit} without mortgaging next April's board."`
          ),
          effectPreview: '+8 GM Trust · +5 Front Office Discipline · Guardrail Logged',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'au_aggressive_win_now',
          label: 'Push Hard to Close Before Sunday',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Don't let a contender beat us to ${targetName}, ${npcFirst}—push aggressively this week so we fix ${weakUnit} before ${oppLabel}."`
          ),
          effectPreview: '+6% Fan/Media Buzz · High-Urgency Front Office Push',
          mappedChoiceId: 'THREATEN',
          cashCostM: 0,
          tone: 'amber',
          isHighLeverageRoll: true,
        },
      ];
    }

    if (turn1StanceId === 'MAKE_DEAL') {
      return [
        {
          id: 'au_elevate_young_depth',
          label: 'Promote Young Talent From Within',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Keep our picks and cap intact, ${npcFirst}—elevate our youngest high-upside depth off the bench and practice squad and coach them up for ${weakUnit}."`
          ),
          effectPreview: '+15 Young Player Dev XP · +8 Youth Morale · Capital Preserved',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'au_internal_competition',
          label: 'Run Open Practice Competition This Week',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Let our in-house depth compete all week in practice before we look outside at ${targetName}—earn the snaps right here in our building."`
          ),
          effectPreview: '+6 Locker Room Chemistry · +6 Coaching Buy-In · Internal Audit',
          mappedChoiceId: 'EMPOWER',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'au_revisit_at_deadline',
          label: 'Elevate Now, Revisit Before Deadline',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Give our internal depth two weeks to spark ${weakUnit}, ${npcFirst}, and keep ${targetName}'s file warm in case we still need help before the trade deadline."`
          ),
          effectPreview: '+6 Young Player Morale · +4 GM Alignment · Optionality Preserved',
          mappedChoiceId: 'ACCOUNTABILITY',
          cashCostM: 0,
          tone: 'amber',
        },
      ];
    }

    if (turn1StanceId === 'ACCOUNTABILITY') {
      return [
        {
          id: 'au_protect_draft_board',
          label: 'Lock Long-Term Draft Discipline',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Hold every pick for the offseason, ${npcFirst}. Championship windows are built through the draft, not midseason rental panics."`
          ),
          effectPreview: '+8 Long-Term Discipline · Draft Capital Protected · Minor Win-Now Friction',
          mappedChoiceId: 'ACCOUNTABILITY',
          cashCostM: 0,
          tone: 'emerald',
        },
        {
          id: 'au_offseason_target_board',
          label: 'Add Target to Offseason Shortlist',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"Keep ${targetName} circled on our March offseason board, ${npcFirst}, while we stay patient with our draft war chest right now."`
          ),
          effectPreview: '+6 GM Alignment · Offseason Radar Logged · Picks Intact',
          mappedChoiceId: 'MAKE_DEAL',
          cashCostM: 0,
          tone: 'sky',
        },
        {
          id: 'au_stand_pat_directive',
          label: 'Mandate Roster Patience Publicly',
          ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
            `"We're standing pat and trusting the long-term blueprint—tell the scouting department to stay locked on April."`
          ),
          effectPreview: '+6 Owner Discipline · Tests Win-Now Patience · Directive Logged',
          mappedChoiceId: 'THREATEN',
          cashCostM: 0,
          tone: 'amber',
          isHighLeverageRoll: true,
        },
      ];
    }

    return [
      {
        id: 'au_gm_hc_alignment_summit',
        label: 'Require Joint GM + HC Sign-Off',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Before we pick up the phone on ${targetName}, sit down with our Head Coach and bring me one unified scheme-and-personnel recommendation."`
        ),
        effectPreview: '+10 Front Office Cohesion · +8 Staff Alignment · Unified Sign-Off',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'au_verify_scheme_fit',
        label: 'Verify Scheme Fit With Coordinators',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Have the coordinator sign off that ${targetName} fits what we actually call on Sunday—no more acquiring players the staff doesn't deploy."`
        ),
        effectPreview: '+8 Staff Cohesion · +6 Scheme Precision · Zero Turf War',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'au_zero_silo_mandate',
        label: 'Enforce One-Voice Front Office Rule',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Scouting and coaching either move in lockstep on ${weakUnit} or nobody moves at all—get aligned by tomorrow morning."`
        ),
        effectPreview: '+8 Owner Authority · Cohesion Mandate · Tests Executive Ego',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'commissioner_welcome') {
    return [
      {
        id: 'comm_join_leadership',
        label: 'Commit to League Committee',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Count ${userTeam.city} in on the Competition and Governance Committees, ${npcFirst}—we're here to raise the standard of the entire league."`
        ),
        effectPreview: '+10 League Office Standing · +6 Owner Credibility · Committee Ally',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'comm_gridiron_bowl_bid',
        label: 'Register Gridiron Bowl Interest',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Put ${stadiumName} on your shortlist for a future Gridiron Bowl and NFU Draft—we'll deliver a marquee showcase for 345 Park Avenue."`
        ),
        effectPreview: '+8 Commish Approval · Logs Host Venue Interest · +5% Fan Pulse',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'comm_independent_voice',
        label:
          turn1StanceId === 'THREATEN'
            ? 'Press Revenue-Split Reform'
            : 'Keep Focus Strictly on Football',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          turn1StanceId === 'THREATEN'
            ? `"I'll play strictly by the CBA rulebook, ${npcFirst}, but ${userTeam.city} will speak up whenever local market economics get squeezed in Palm Beach."`
            : `"We'll respect every CBA and anti-tampering rule to the letter, ${npcFirst}—right now my full energy is inside our football building."`
        ),
        effectPreview:
          turn1StanceId === 'THREATEN'
            ? 'High-Leverage Stance · Signals Reform Bloc or Logs League Office Friction'
            : '+6 HC Alignment · +4 League Compliance Standing',
        mappedChoiceId: turn1StanceId === 'THREATEN' ? 'THREATEN' : 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: turn1StanceId === 'THREATEN',
      },
    ];
  }

  if (category === 'rival_owner_trash_talk') {
    const rivalClub =
      state.owners.find((o) => o.id === target.entityId) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      userTeam;
    return [
      {
        id: 'rival_double_down_rivalry',
        label: 'Circle Both Division Dates',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Keep talking, ${npcFirst}—${userTeam.city} already circled both ${userTeam.abbr} vs. ${rivalClub.abbr} Sundays in red ink. See you on the field."`
        ),
        effectPreview: '+6% Fan Pulse · Ignites Division Rivalry · -6 Rival Rel',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
      },
      {
        id: 'rival_ice_cold_scoreboard',
        label: 'Let the Scoreboard Talk',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Save the headlines for your hometown beat, ${npcFirst}. The ${userTeam.div} crown gets decided in December, not in a hallway."`
        ),
        effectPreview: '+6 Owner Credibility · +4 Locker Room Focus · Cold Standoff',
        mappedChoiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'rival_friendly_bragging_rights',
        label: 'Shake on Bragging Rights',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Winner of the ${userTeam.abbr}–${rivalClub.abbr} season series hosts the losing owner in their luxury box in Palm Beach—deal, ${npcFirst}?"`
        ),
        effectPreview: 'High-Leverage Owner Banter · +6 Rival Respect · +5% Fan Pulse',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'emerald',
        isHighLeverageRoll: turn1StanceId === 'THREATEN',
      },
    ];
  }

  if (category === 'ally_owner_alliance') {
    const allyClub =
      state.owners.find((o) => o.id === target.entityId) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      userTeam;
    return [
      {
        id: 'ally_seal_voting_bloc',
        label: 'Lock In Palm Beach Voting Bloc',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Consider it done, ${npcFirst}. ${userTeam.city} and ${allyClub.city} will coordinate our floor votes together at the Palm Beach Owners Summit."`
        ),
        effectPreview: '+14 Allied Owner Rel · Forms Boardroom Voting Bloc · +6 Credibility',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'ally_gridiron_bowl_reciprocity',
        label: 'Swap Gridiron Bowl Host Support',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Back ${stadiumName}'s Gridiron Bowl host bid when it hits the floor, ${npcFirst}, and ${userTeam.city} backs ${allyClub.city}'s legislative agenda."`
        ),
        effectPreview: '+10 Allied Owner Rel · Host-City Reciprocity Logged · +4% Fan Pulse',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'ally_keep_informal_channel',
        label: 'Keep an Informal Backchannel',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"I value the outreach, ${npcFirst}, and we'll stay in close touch on revenue sharing—while keeping ${userTeam.city}'s vote independent until the docket drops."`
        ),
        effectPreview: '+6 Owner Autonomy · +5 Allied Rel · Flexible Boardroom Stance',
        mappedChoiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'amber',
      },
    ];
  }

  if (category === 'general_briefing') {
    return [
      {
        id: 'gen_affirm_partnership',
        label: 'Affirm Partnership & Move Forward',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Appreciate the candor, ${npcFirst}. Let's keep communication open all season and handle business cleanly."`
        ),
        effectPreview: '+8 Relationship · +6 Alignment · Logs Executive Understanding',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'gen_set_follow_up',
        label: 'Schedule Mid-Season Check-In',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Let's revisit this once we see a few Sundays on tape, ${npcFirst}—keep me posted directly."`
        ),
        effectPreview: '+6 Alignment · +4 Credibility · Follow-Up Logged',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'gen_hold_firm_line',
        label: 'Keep Focus on Sunday Football',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Noted, ${npcFirst}—right now every ounce of our attention is locked on winning games for ${userTeam.city}."`
        ),
        effectPreview: '+5 Owner Focus · Preserves Autonomy',
        mappedChoiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'amber',
      },
    ];
  }

  if (category === 'medical_clearance') {
    const recoveryCost = turn1StanceId === 'MAKE_DEAL' ? 0.35 : 0;
    return [
      {
        id: 'med_confirm_veto',
        label: 'Confirm Medical Veto',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Dr. ${cmoLast}'s clinical hold stands, ${npcFirst}—we're shutting down early clearance talk and protecting your long-term season."`
        ),
        effectPreview: '+10 Medical Trust · Protects Health · -3 Short-Term Morale',
        mappedChoiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'med_friday_reeval',
        label: 'Set Friday Re-Evaluation',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          recoveryCost > 0
            ? `"Work Dr. ${cmoLast}'s accelerated recovery plan all week ($${recoveryCost.toFixed(2)}M protocol), ${npcFirst}, and we'll re-evaluate Friday morning."`
            : `"Stick to Dr. ${cmoLast}'s rehab checklist all week, ${npcFirst}, and we'll schedule a final clinical re-evaluation Friday morning."`
        ),
        effectPreview:
          recoveryCost > 0
            ? `-$${recoveryCost.toFixed(2)}M Recovery Protocol · +8 Morale · +8 Medical Trust`
            : '+6 Morale · +6 Medical Trust · Structured Friday Check',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: recoveryCost,
        tone: 'sky',
      },
      {
        id: 'med_pitch_count',
        label:
          turn1StanceId === 'THREATEN'
            ? 'Push Friday Clearance Check'
            : 'Approve Pitch-Count Compromise',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          turn1StanceId === 'THREATEN'
            ? `"If you pass Friday's workload check, ${npcFirst}, we're suiting you up against ${oppLabel}—we need you on the field."`
            : `"If Dr. ${cmoLast} clears your Friday workout, ${npcFirst}, you get a strict pitch-count limit against ${oppLabel}—zero extra snaps."`
        ),
        effectPreview: 'High-Risk Medical Roll · Morale Surge vs. Re-Injury & CMO Friction',
        mappedChoiceId: turn1StanceId === 'THREATEN' ? 'THREATEN' : 'EMPOWER',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'post_loss_coach') {
    const filmQuote =
      turn1StanceId === 'ACCOUNTABILITY'
        ? `"I like the Q4 and protection fixes you put on the board for ${oppLabel}, ${npcFirst}—lock those film adjustments in and own the sideline."`
        : `"You have my backing on these tape corrections for ${oppLabel}, ${npcFirst}—get the locker room humming this week."`;
    return [
      {
        id: 'hc_lock_film',
        label: 'Lock In the Film Adjustments',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(filmQuote),
        effectPreview: '+12 Trust · +10 Alignment · Backs Q4 & Protection Fixes',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'hc_mandate_coords',
        label: 'Mandate Coordinator Alignment',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"I want the OC and DC signing off on one clean weekly script before Thursday's walk-through—zero mixed signals against ${oppLabel}."`
        ),
        effectPreview: '+10 Staff Cohesion · +3 Scheme Precision · Unified Sideline Script',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'hc_perf_clock',
        label: 'Put Performance on the Clock',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"I'm setting a firm Sunday benchmark against ${oppLabel}, ${npcFirst}—clean execution on the scoreboard, no more Q4 collapses."`
        ),
        effectPreview: 'High-Leverage Roll · Sparks Focus Surge or Logs Coaching Tension',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'playing_time') {
    return [
      {
        id: 'pt_confirm_pkg',
        label: 'Confirm Package Expansion',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"I'll make sure the staff builds a dedicated situational package for you against ${oppLabel}, ${npcFirst}—now go make plays with it."`
        ),
        effectPreview: '+12 Player Morale · +6 Trust · -3 HC Autonomy',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'pt_coord_review',
        label: 'Hold Coordinator Film Review',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Let's get the coordinator in the film room with you after practice, ${npcFirst}, so everyone agrees on where your reps help us beat ${oppLabel}."`
        ),
        effectPreview: '+8 Chemistry · +8 Coaching Alignment · Clear Role Plan',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'pt_practice_bench',
        label: 'Set Practice-Rep Benchmark',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Win your reps cleanly all week on practice tape, ${npcFirst}, and the depth chart takes care of itself—no shortcuts."`
        ),
        effectPreview: 'High-Leverage Roll · Sparks Practice Surge or Logs Depth Friction',
        mappedChoiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'staff_conflict') {
    return [
      {
        id: 'sc_back_authority',
        label: 'Back Department Authority',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"You have clear authority to make the call in your room, ${npcFirst}—no second-guessing from across the hallway."`
        ),
        effectPreview: '+12 Staff Trust · +8 Alignment · Settles Chain of Command',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'sc_joint_protocol',
        label: 'Lock Shared Weekly Protocol',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"We're putting Football Ops and Front Office on one shared weekly sign-off schedule starting tomorrow, ${npcFirst}."`
        ),
        effectPreview: '+12 Staff Cohesion · +6 Chemistry · Ends Departmental Drift',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'sc_both_notice',
        label: 'Put Both Rooms on Notice',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Every department pulls in one direction starting today, ${npcFirst}—any more turf politics and leadership changes."`
        ),
        effectPreview: 'High-Leverage Mandate · Clears Politics or Logs Executive Friction',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'media_crisis') {
    return [
      {
        id: 'mc_unified_statement',
        label: 'Approve Unified Statement',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Let's get ahead of the microphones with one confident, team-first statement before tonight's news cycle, ${npcFirst}."`
        ),
        effectPreview: '+6% Fan Pulse · +8 Trust · Controls Media Narrative',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'mc_pr_shield',
        label: 'Coordinate PR & Sponsor Shield',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Align with our communications desk today, ${npcFirst}, so ownership, coaches, and sponsors stay on one disciplined message."`
        ),
        effectPreview: '+5% Fan Pulse · +8 Alignment · Protects Locker Room',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'mc_bunker_lockdown',
        label: 'Enforce Media Bunker Lockdown',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Shut down all extra interviews until after ${oppLabel}, ${npcFirst}—zero bulletin-board material from this building."`
        ),
        effectPreview: 'High-Leverage Directive · Locks Bunker Focus or Draws Press Heat',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  if (category === 'trade_demand') {
    return [
      {
        id: 'td_reaffirm_core',
        label: 'Reaffirm Franchise Core Role',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"We're building to win with you in ${userTeam.city}, ${npcFirst}—you're staying part of our core."`
        ),
        effectPreview: '+12 Player Morale · +6 Chemistry · Cools Trade Rumors',
        mappedChoiceId: 'EMPOWER',
        cashCostM: 0,
        tone: 'emerald',
      },
      {
        id: 'td_gm_summit',
        label: 'Bring GM Into Roster Summit',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Let's pull our GM into this office today, ${npcFirst}, and walk through our exact roster roadmap together."`
        ),
        effectPreview: '+8 Trust · +8 Front-Office Alignment · Transparent Plan',
        mappedChoiceId: 'MAKE_DEAL',
        cashCostM: 0,
        tone: 'sky',
      },
      {
        id: 'td_hold_roster_line',
        label: 'Stand Firm on Roster Commitment',
        ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
          `"Keep trade talk out of the locker room, ${npcFirst}—suit up, compete, and we'll evaluate everything cleanly with the GM."`
        ),
        effectPreview: 'High-Leverage Stance · Earns Authority or Logs Roster Friction',
        mappedChoiceId: 'THREATEN',
        cashCostM: 0,
        tone: 'amber',
        isHighLeverageRoll: true,
      },
    ];
  }

  // Default Non-Financial: `player_morale` (Locker Room Unity & Captaincy)
  return [
    {
      id: 'pm_rally_captains',
      label: 'Rally Behind Captain Leadership',
      ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
        `"I'm counting on your leadership in that locker room, ${npcFirst}—keep the guys locked in ahead of ${oppLabel}."`
      ),
      effectPreview: '+12 Player Morale · +8 Team Chemistry · Strengthens Unity',
      mappedChoiceId: 'EMPOWER',
      cashCostM: 0,
      tone: 'emerald',
    },
    {
      id: 'pm_players_reset',
      label: 'Schedule Players-Only Reset',
      ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
        `"Pull the captains together after practice, ${npcFirst}, and get every position group pulling in one direction."`
      ),
      effectPreview: '+10 Team Chemistry · +6 Alignment · Resets Locker Room',
      mappedChoiceId: 'MAKE_DEAL',
      cashCostM: 0,
      tone: 'sky',
    },
    {
      id: 'pm_enforce_standard',
      label: 'Enforce Locker-Room Standard',
      ownerFollowUpQuote: stripPositionPrefixesFromSpokenText(
        `"Leave individual noise at the door, ${npcFirst}—every guy in that room answers to the crest on Sunday."`
      ),
      effectPreview: 'High-Leverage Roll · Sparks Discipline Surge or Logs Room Tension',
      mappedChoiceId: 'THREATEN',
      cashCostM: 0,
      tone: 'amber',
      isHighLeverageRoll: true,
    },
  ];
}

export function resolveStage3ReactiveClimax(
  state: LeagueState,
  target: RpgNpcTarget,
  topicId: RpgTopicId,
  rawNpcName: string,
  branch: RpgStage2ReactiveBranch,
  ownerAuthorityPower: number,
  npcLeverageScore: number
): RpgStage3ReactiveClimaxResult {
  const { category } = resolveRpgNegotiationTrack(state, target, topicId);
  const ownerFirst = getNaturalFirstName((state.ownerProfile?.ownerName || '').trim() || 'Owner');
  const cmoLast = resolveLiveCmoSurname(state);
  const oppLabel = resolveNextMatchupOpponentLabel(state);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const stadiumName = state.stadium?.name || `${userTeam.city} Stadium`;

  // High-leverage roll for Option 3 branches (never produces contract "lowball" or "Escrow" copy!)
  const threshold = Math.max(
    28,
    Math.min(82, Math.round(52 + (ownerAuthorityPower - npcLeverageScore) * 0.45))
  );
  const rollSeed =
    ((state.week * 29 + state.seasonYear * 13 + branch.id.length * 17 + rawNpcName.length * 7) % 100) + 1;
  const rollSucceeded = !branch.isHighLeverageRoll || rollSeed <= threshold;

  if (category === 'analytics_move_on') {
    const moveOnCand = findAnalyticsMoveOnCandidate(state);
    const subjName = stripPositionPrefix(
      String(target.contextPayload?.targetPlayerName || moveOnCand?.player.name || state.roster[0]?.name || 'our starter')
    );
    const unitLabel = String(target.contextPayload?.unitLabel || moveOnCand?.unitLabel || 'the unit');

    if (branch.id === 'am_shop_quietly' || branch.id === 'am_immediate_bench') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'ANALYTICS ROSTER PACT LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Appreciate you trusting the data and the tape together, ${ownerFirst}. I'll place ${subjName} on the trade block quietly and work with the staff to re-balance snaps for ${unitLabel} before ${oppLabel}."`
        ),
        summaryTerms: `Front-Office Analytics Pact — ${subjName} Added to Trade Block & Snap Priority Shifted`,
        effectTag: '+10 GM Trust · Trade Block Updated · Snap Priority Shifted',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    if (branch.id === 'am_two_week_clock' || branch.id === 'am_split_reps_review') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: '2-WEEK PROVE-IT CLOCK LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"That's a fair, disciplined call, ${ownerFirst}. We'll set a clear two-week evaluation window for ${subjName}—it keeps the locker room steady while holding ${unitLabel} accountable."`
        ),
        summaryTerms: `Front-Office Accountability Clock — 2-Week Prove-It Window for ${subjName}`,
        effectTag: '+6 Locker Room Morale · +6 GM Alignment · 2-Week Evaluation Clock Active',
        choiceId: 'MAKE_DEAL',
        cashCostM: 0,
      };
    }
    if (branch.id === 'am_back_veteran_publicly' || branch.id === 'am_film_vs_model_review') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'FILM-FIRST BACKING PACT LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Understood, ${ownerFirst}—I still think the efficiency numbers are flashing red, but I'll respect your call to back ${subjName} and keep the locker room unified."`
        ),
        summaryTerms: `Ownership Backing Logged — ${subjName} Kept Off Trade Block (Film Over Spreadsheets)`,
        effectTag: '+10 Player Morale · +6 Locker Room Loyalty · Minor GM Analytics Friction',
        choiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
      };
    }
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'FRONT-OFFICE & STAFF FRICTION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Message received loud and clear, ${ownerFirst}. Turning up the heat on the room over ${subjName} puts real pressure across the second floor this week—we'll see how ${unitLabel} responds on Sunday."`
        ),
        summaryTerms: `High-Pressure Analytics Directive — Staff & Scheme Accountability Under Review`,
        effectTag: '-4 Staff Comfort · +6 Accountability Pressure · Scheme Audit Ordered',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'COACHING SCHEME AUDIT PACT LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Fair challenge, ${ownerFirst}—I'll pull the coordinators into the film room right now so we fix the schematic bottlenecks around ${subjName} before ${oppLabel}."`
      ),
      summaryTerms: `Front-Office & Scheme Pact — ${branch.label} (${unitLabel})`,
      effectTag: '+8 Coaching Accountability · +6 Player Morale · Scheme Adjustments Active',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'analytics_target_upgrade') {
    const upgCand = findAnalyticsUpgradeTarget(state);
    const targetName = stripPositionPrefix(
      String(target.contextPayload?.targetPlayerName || upgCand?.targetPlayer.name || 'our target')
    );
    const sourceClub = String(
      target.contextPayload?.sourceClubLabel || upgCand?.sourceClubLabel || 'the league market'
    );
    const weakUnit = String(target.contextPayload?.weakUnitLabel || upgCand?.weakUnitLabel || 'the unit');

    if (branch.id === 'au_greenlight_inquiry' || branch.id === 'au_set_value_ceiling') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'FRONT-OFFICE TARGET DIRECTIVE LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I'm on the phone this afternoon, ${ownerFirst}. I've flagged ${targetName} (${sourceClub}) at the top of our Front Office radar to upgrade ${weakUnit} without losing discipline."`
        ),
        summaryTerms: `Executive Directive Logged — Green-Lit Inquiry on ${targetName} (${sourceClub})`,
        effectTag: '+10 GM Trust · +4% Fan/Media Buzz · Target Flagged on Front Office Radar',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    if (
      branch.id === 'au_elevate_young_depth' ||
      branch.id === 'au_internal_competition' ||
      branch.id === 'au_revisit_at_deadline'
    ) {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'INTERNAL DEVELOPMENT DIRECTIVE LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Smart long-term restraint, ${ownerFirst}. Our young depth in the building will love getting the runway to spark ${weakUnit} while keeping our draft capital and cap completely intact."`
        ),
        summaryTerms: `Executive Directive Logged — Promote From Within & Elevate Young Depth (${weakUnit})`,
        effectTag: '+15 Young Player XP · +8 Youth Morale · Draft Capital & Cap Preserved',
        choiceId: 'MAKE_DEAL',
        cashCostM: 0,
      };
    }
    if (branch.id === 'au_protect_draft_board' || branch.id === 'au_offseason_target_board') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'DRAFT CAPITAL DISCIPLINE DIRECTIVE LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Respect the discipline, ${ownerFirst}. It's tough watching ${weakUnit} lag right now, though protecting our picks for April keeps our championship window open for years."`
        ),
        summaryTerms: `Executive Directive Logged — Hold Draft Capital for Offseason Board`,
        effectTag: '+6 Long-Term Discipline · Picks Protected · Minor Win-Now Friction',
        choiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
      };
    }
    if (branch.id === 'au_gm_hc_alignment_summit' || branch.id === 'au_verify_scheme_fit') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'GM & HC ALIGNMENT DIRECTIVE LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"That's how elite organizations operate, ${ownerFirst}. I'll meet with the Head Coach right after practice so scouting and coaching sign off together on ${targetName} before we make a single call."`
        ),
        summaryTerms: `Executive Directive Logged — Mandatory GM & HC Scheme Alignment Before Moving`,
        effectTag: '+10 Front Office Cohesion · +8 Staff Alignment · Unified Personnel Sign-Off',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'WIN-NOW FRONT-OFFICE TENSION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I hear your directive, ${ownerFirst}, though holding the line while ${weakUnit} is bleeding EPA creates real impatience on the scouting floor this week."`
        ),
        summaryTerms: `Executive Directive Logged — Tense Front-Office Stance on ${weakUnit}`,
        effectTag: '-4 GM Patience · +6 Owner Authority · Directive Recorded',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: 'BLUFF_WIN',
      title: 'UNIFIED PERSONNEL DIRECTIVE LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Consider it done, ${ownerFirst}—front office and coaching are locked onto one blueprint for ${weakUnit} starting today."`
      ),
      summaryTerms: `Executive Directive Logged — ${branch.label} (${weakUnit})`,
      effectTag: '+8 GM Trust · +8 Staff Cohesion · Directive Active',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'commissioner_welcome') {
    if (branch.id === 'comm_join_leadership') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'LEAGUE OFFICE LEADERSHIP PACT LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Welcome aboard, ${ownerFirst}. Having ${userTeam.city} engaged on league governance strengthens the entire NFU—my door at 345 Park Avenue is always open."`
        ),
        summaryTerms: `League Office Standing Pact — ${userTeam.city} Active on NFU Governance`,
        effectTag: '+10 Commish Approval · +6 Owner Credibility · League Ally',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    if (branch.id === 'comm_gridiron_bowl_bid') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'GRIDIRON BOWL HOST INTEREST REGISTERED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I've placed ${stadiumName} on the League Office host-venue watch list, ${ownerFirst}. Keep your venue condition sharp and ${userTeam.city} will be right in the mix at Palm Beach."`
        ),
        summaryTerms: `Host Venue Interest Registered — ${stadiumName} (${userTeam.city})`,
        effectTag: '+8 Commish Approval · +5% Fan Pulse · Host Watch List Active',
        choiceId: 'MAKE_DEAL',
        cashCostM: 0,
      };
    }
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'LEAGUE OFFICE REFORM FRICTION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I respect directness, ${ownerFirst}, though challenging the league's revenue-sharing framework on Day 1 will draw sharp eyes from the Finance Committee in Palm Beach."`
        ),
        summaryTerms: `League Reform Stance Logged — Revenue-Split Debate Flagged at 345 Park Ave`,
        effectTag: '-4 Commish Approval · +6 Independent Owner Clout · Reform Stance Logged',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'LEAGUE OFFICE STANDING CONFIRMED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Fair enough, ${ownerFirst}—every great franchise starts with clean CBA compliance and winning on Sunday. Good luck this season in ${userTeam.city}."`
      ),
      summaryTerms: `League Office Standing Confirmed — ${branch.label}`,
      effectTag: '+6 HC Alignment · +6 League Office Standing · Compliance Cleared',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'rival_owner_trash_talk') {
    const rivalClub =
      state.owners.find((o) => o.id === target.entityId) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      userTeam;
    if (branch.id === 'rival_double_down_rivalry') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'DIVISION RIVALRY IGNITED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Now we're talking, ${ownerFirst}! Both ${userTeam.abbr}–${rivalClub.abbr} Sundays are going to be prime-time wars—tell your roster to pack an extra mouthpiece."`
        ),
        summaryTerms: `Division Rivalry Ignited — ${userTeam.city} vs. ${rivalClub.city} (${userTeam.div})`,
        effectTag: '+6% Fan Pulse · +4 Locker Room Edge · Division Rivalry Heated',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    if (branch.id === 'rival_ice_cold_scoreboard') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'COLD STANDOFF IN THE DIVISION',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Ice cold, ${ownerFirst}—I respect an owner who doesn't take the bait in August. We'll settle who runs the ${userTeam.div} when the pads pop."`
        ),
        summaryTerms: `Owner-to-Owner Standoff Logged — ${userTeam.city} Keeps It Cold vs. ${rivalClub.city}`,
        effectTag: '+6 Owner Credibility · +4 Locker Room Focus · Composure Held',
        choiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: rollSucceeded ? 'HANDSHAKE_DEAL' : 'BLUFF_BACKFIRE',
      title: rollSucceeded ? 'SIDELINE BRAGGING-RIGHTS WAGER LOGGED' : 'RIVALRY BANTER BACKFIRED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        rollSucceeded
          ? `"You've got a handshake, ${ownerFirst}. When ${rivalClub.city} takes the season series, I expect the best table in Palm Beach."`
          : `"Big talk from a rookie owner in the ${userTeam.div}, ${ownerFirst}. Keep your luxury box ready—${rivalClub.city} isn't handing over this crown."`
      ),
      summaryTerms: `Owner-to-Owner Sideline Wager — ${userTeam.abbr} vs. ${rivalClub.abbr} Season Series`,
      effectTag: rollSucceeded
        ? '+6 Rival Respect · +5% Fan Pulse · Series Bragging Rights Set'
        : '+5% Fan Pulse · -8 Rival Rel · Bulletin-Board Fuel Logged',
      choiceId: rollSucceeded ? 'MAKE_DEAL' : 'THREATEN',
      cashCostM: 0,
    };
  }

  if (category === 'ally_owner_alliance') {
    const allyClub =
      state.owners.find((o) => o.id === target.entityId) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      userTeam;
    if (branch.id === 'ally_seal_voting_bloc') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'PALM BEACH VOTING ALLIANCE SEALED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Pleasure doing business, ${ownerFirst}. With ${userTeam.city} and ${allyClub.city} voting together, our coalition will carry real weight in Palm Beach."`
        ),
        summaryTerms: `Boardroom Voting Alliance Sealed — ${userTeam.city} & ${allyClub.city}`,
        effectTag: '+14 Allied Owner Rel · +6 Owner Credibility · Boardroom Coalition Active',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    if (branch.id === 'ally_gridiron_bowl_reciprocity') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'HOST-CITY & BOARDROOM RECIPROCITY LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Deal, ${ownerFirst}. You'll have ${allyClub.city}'s floor vote behind ${stadiumName}'s Gridiron Bowl bid when the committee meets."`
        ),
        summaryTerms: `Gridiron Bowl & Revenue-Sharing Reciprocity — ${userTeam.city} & ${allyClub.city}`,
        effectTag: '+10 Allied Owner Rel · +4% Fan Pulse · Host-City Support Logged',
        choiceId: 'MAKE_DEAL',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: 'HANDSHAKE_DEAL',
      title: 'INFORMAL OWNER BACKCHANNEL ESTABLISHED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Smart play keeping your powder dry early, ${ownerFirst}. Whenever revenue sharing or expansion hits the docket, ${allyClub.city}'s line is always open."`
      ),
      summaryTerms: `Informal Boardroom Backchannel — ${userTeam.city} & ${allyClub.city}`,
      effectTag: '+6 Owner Autonomy · +5 Allied Owner Rel · Backchannel Open',
      choiceId: 'ACCOUNTABILITY',
      cashCostM: 0,
    };
  }

  if (category === 'general_briefing') {
    return {
      outcomeType: 'HANDSHAKE_DEAL',
      title: 'EXECUTIVE UNDERSTANDING LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Appreciate the conversation, ${ownerFirst}. We know exactly where ownership stands—let's have a strong week in ${userTeam.city}."`
      ),
      summaryTerms: `Executive Understanding Logged — ${branch.label}`,
      effectTag: '+8 Relationship · +6 Alignment · Discussion Resolved',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'medical_clearance') {
    if (branch.id === 'med_confirm_veto') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'MEDICAL PROTOCOL ENFORCED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I hate watching from the sideline against ${oppLabel}, ${ownerFirst}, but I respect you backing Dr. ${cmoLast}'s call to protect my career. I'll attack rehab and come back 100%."`
        ),
        summaryTerms: `Medical Protocol Enforced — Dr. ${cmoLast}'s Clinical Hold Upheld`,
        effectTag: '+10 Medical Trust · Long-Term Health Protected · -3 Short-Term Morale',
        choiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
      };
    }
    if (branch.id === 'med_friday_reeval') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'FRIDAY CLINICAL RE-EVALUATION SCHEDULED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"That's fair, ${ownerFirst}. I'll live in the training room with Dr. ${cmoLast}'s staff all week and earn my green light on Friday morning."`
        ),
        summaryTerms: `Medical Protocol Scheduled — Rehab Plan & Friday Check with Dr. ${cmoLast}`,
        effectTag:
          branch.cashCostM > 0
            ? `-$${branch.cashCostM.toFixed(2)}M Recovery Protocol · +8 Morale · +8 Medical Trust`
            : '+6 Player Morale · +6 Medical Trust · Friday Check Logged',
        choiceId: 'MAKE_DEAL',
        cashCostM: branch.cashCostM,
      };
    }
    if (rollSucceeded) {
      return {
        outcomeType: 'BLUFF_WIN',
        title: 'STRICT SUNDAY PITCH COUNT AGREED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Deal, ${ownerFirst}—if Dr. ${cmoLast} signs off Friday, I'll honor the strict snap cap against ${oppLabel} and give you everything I've got on those reps."`
        ),
        summaryTerms: `Medical Snap-Count Compromise Logged for Sunday vs. ${oppLabel}`,
        effectTag: '+8 Player Morale · Controlled Snap Cap · Medical Monitoring Active',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: 'BLUFF_BACKFIRE',
      title: 'MEDICAL CLEARANCE TENSION LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Dr. ${cmoLast}'s staff is formally flagging this pushback on the injury report, ${ownerFirst}. Pushing the timetable before full clearance puts real strain between ownership and the medical room."`
      ),
      summaryTerms: `Medical Clearance Friction Logged — Re-Injury & Medical Staff Warning Recorded`,
      effectTag: '-10 Medical Trust · Re-Injury Risk Elevated · Protocol Friction Logged',
      choiceId: 'THREATEN',
      cashCostM: 0,
    };
  }

  if (category === 'post_loss_coach') {
    if (branch.id === 'hc_lock_film') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'ACCOUNTABILITY PACT LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Appreciate the clear backing, ${ownerFirst}. We're installing those exact Q4 and protection fixes on the practice field today—watch how sharp we look against ${oppLabel}."`
        ),
        summaryTerms: `Accountability Pact Logged — Film Adjustments & Protection Plan vs. ${oppLabel}`,
        effectTag: '+12 Trust · +10 Alignment · Weekly Script Locked',
        choiceId: 'EMPOWER',
        cashCostM: 0,
      };
    }
    if (branch.id === 'hc_mandate_coords') {
      return {
        outcomeType: 'HANDSHAKE_DEAL',
        title: 'COORDINATOR ALIGNMENT MANDATE LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Good call, ${ownerFirst}. I'll pull the OC and DC into my office right after lunch so all three of us sign off on one unified script before Thursday."`
        ),
        summaryTerms: `Coordinator Alignment Logged — Unified OC/DC Game Script for ${oppLabel}`,
        effectTag: '+10 Staff Cohesion · +3 Scheme Precision · Sideline Synced',
        choiceId: 'MAKE_DEAL',
        cashCostM: 0,
      };
    }
    if (rollSucceeded) {
      return {
        outcomeType: 'BLUFF_WIN',
        title: 'SUNDAY FOCUS SURGE TRIGGERED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Fair challenge, ${ownerFirst}—I welcome the heat. The staff and players know the exact standard heading into ${oppLabel}, and we're going to answer on Sunday."`
        ),
        summaryTerms: `Accountability Pact Logged — Sunday Performance Benchmark Accepted`,
        effectTag: '+8 Focus Surge · +6 Credibility · High-Intensity Practice Week',
        choiceId: 'ACCOUNTABILITY',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: 'BLUFF_BACKFIRE',
      title: 'COACHING ROOM TENSION LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"I hear the clock ticking loud and clear, ${ownerFirst}. Put the Sunday benchmark on the board—just know that coaching under an ultimatum puts real tension across the staff room this week."`
      ),
      summaryTerms: `Coaching Accountability Tension Logged — Firm Sunday Benchmark Under Review`,
      effectTag: '-10 Staff Relationship · -6 Trust · High-Pressure Sunday Mandate',
      choiceId: 'THREATEN',
      cashCostM: 0,
    };
  }

  if (category === 'playing_time') {
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'DEPTH CHART FRICTION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I heard you loud and clear, ${ownerFirst}—if practice tape isn't enough to move the needle, don't be surprised if frustration lingers in the position room."`
        ),
        summaryTerms: `Playing-Time Friction Logged — Depth Chart Stance Recorded`,
        effectTag: '-8 Player Morale · +6 Coaching Authority · Rotation Unchanged',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'DEPTH CHART & SNAP-SHARE PACT LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"That's all I asked for, ${ownerFirst}—a clear plan and a fair shot to help this team beat ${oppLabel}. Watch how hard I practice this week."`
      ),
      summaryTerms: `Snap-Share Plan Logged — ${branch.label} (${oppLabel})`,
      effectTag:
        branch.mappedChoiceId === 'EMPOWER'
          ? '+12 Player Morale · +6 Trust · Expanded Package'
          : '+8 Alignment · +6 Chemistry · Role Expectations Set',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'staff_conflict') {
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'EXECUTIVE ROOM TENSION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Understood, ${ownerFirst}—we'll drop the hallway back-and-forth, though putting both rooms on notice leaves frost on the second floor this week."`
        ),
        summaryTerms: `Front-Office Friction Logged — Chain-of-Command Warning Issued`,
        effectTag: '-8 Staff Relationship · +6 Owner Authority · Warning Logged',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'FRONT-OFFICE ALIGNMENT PACT LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Having one decisive standard from ownership clears the air immediately, ${ownerFirst}. We'll execute on the exact same page starting today."`
      ),
      summaryTerms: `Front-Office Alignment Logged — ${branch.label}`,
      effectTag: '+12 Staff Cohesion · +8 Alignment · Turf Friction Cleared',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'media_crisis') {
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'MEDIA BUNKER FRICTION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"Locking the press room down stops internal leaks, ${ownerFirst}, though local talk radio is already spinning the silence as a cover-up."`
        ),
        summaryTerms: `Media Lockdown Logged — Bunker Directive Active Amid Press Pushback`,
        effectTag: '+6 Bunker Focus · -5 Media Pulse · Press Tension Logged',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'MEDIA & COMMUNICATIONS DIRECTIVE LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Crystal clear, ${ownerFirst}. Our communications desk and locker room will speak with one disciplined voice ahead of ${oppLabel}."`
      ),
      summaryTerms: `Communications Directive Logged — ${branch.label}`,
      effectTag: '+6% Fan Pulse · +8 Alignment · Narrative Stabilized',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  if (category === 'trade_demand') {
    if (!rollSucceeded) {
      return {
        outcomeType: 'BLUFF_BACKFIRE',
        title: 'ROSTER FRICTION LOGGED',
        npcClimaxLine: stripPositionPrefixesFromSpokenText(
          `"I'll suit up because I'm a pro, ${ownerFirst}, but holding firm without a clear roster plan won't quiet the noise around my future in ${userTeam.city}."`
        ),
        summaryTerms: `Roster Tension Logged — Trade Request Denied; Player Restless`,
        effectTag: '-10 Player Morale · +6 Front-Office Authority · Friction Logged',
        choiceId: 'THREATEN',
        cashCostM: 0,
      };
    }
    return {
      outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
      title: 'ROSTER COMMITMENT PACT LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Hearing where ownership stands face-to-face means everything, ${ownerFirst}. Let's put the rumors behind us and win in ${userTeam.city}."`
      ),
      summaryTerms: `Roster Commitment Logged — ${branch.label}`,
      effectTag: '+10 Player Morale · +8 Trust · Roster Focus Restored',
      choiceId: branch.mappedChoiceId,
      cashCostM: 0,
    };
  }

  // `player_morale` (Locker Room Unity)
  if (!rollSucceeded) {
    return {
      outcomeType: 'BLUFF_BACKFIRE',
      title: 'LOCKER-ROOM TENSION LOGGED',
      npcClimaxLine: stripPositionPrefixesFromSpokenText(
        `"Message received on the standard, ${ownerFirst}. Guys will fall in line for practice, even if the locker room feels tight heading into ${oppLabel}."`
      ),
      summaryTerms: `Locker-Room Tension Logged — Conduct Standard Enforced`,
      effectTag: '-8 Player Morale · +6 Authority · Locker-Room Heat Logged',
      choiceId: 'THREATEN',
      cashCostM: 0,
    };
  }
  return {
    outcomeType: branch.isHighLeverageRoll ? 'BLUFF_WIN' : 'HANDSHAKE_DEAL',
    title: 'LOCKER-ROOM UNITY PACT LOGGED',
    npcClimaxLine: stripPositionPrefixesFromSpokenText(
      `"That's the spark this room needed, ${ownerFirst}. The captains will bring every unit together today—we'll be ready for ${oppLabel}."`
    ),
    summaryTerms: `Locker-Room Unity Logged — ${branch.label}`,
    effectTag: '+10 Team Chemistry · +10 Player Morale · Room Unified',
    choiceId: branch.mappedChoiceId,
    cashCostM: 0,
  };
}

export function buildTopicLockedDialogueBundle(
  state: LeagueState,
  target: RpgNpcTarget,
  topicId: RpgTopicId,
  rawNpcDisplayName: string
): TopicLockedDialogueBundle {
  const npcDisplayName = stripPositionPrefix(rawNpcDisplayName) || rawNpcDisplayName;
  const npcFirstName = getNaturalFirstName(npcDisplayName);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const ownerGreeting = (state.ownerProfile?.ownerName || '').trim() || 'Owner';
  const ownerFirst = getNaturalFirstName(ownerGreeting);
  const cmoLastName = resolveLiveCmoSurname(state);
  const ctx = target.contextPayload || {};
  const mc = target.meetingContext;
  const stageNum = Math.max(1, Math.min(6, Math.round(state.week || 1)));
  const stageName = getOffseasonStageDisplayName(stageNum);

  const playoffRoundNum = Math.max(1, state.playoffs?.round ?? state.playoffRound ?? state.week ?? 1);
  const playoffRoundLabel =
    state.playoffs?.championId || playoffRoundNum >= 5
      ? 'Postseason Championship'
      : playoffRoundNum === 1
      ? 'Wild Card Round'
      : playoffRoundNum === 2
      ? 'Divisional Round'
      : playoffRoundNum === 3
      ? 'Conference Championships'
      : 'Gridiron Bowl';
  const calendarLabel =
    state.phase === 'Offseason'
      ? `Offseason Stage ${stageNum}/6 (${stageName})`
      : state.phase === 'Playoffs'
      ? playoffRoundLabel
      : `Regular Season Week ${state.week}`;

  const activeCap = Number(
    (state.roster || [])
      .reduce((s, p) => s + (p.baseSalary || 0) + (p.signingBonusProrated || 0), 0)
      .toFixed(1)
  );
  const capSpace = Number(
    ((state.salaryCap || 255) - Math.max(0, activeCap + (state.deadCapThisYear || 0) - (state.capCreditsThisYear || 0))).toFixed(1)
  );
  const cbaFloor89 = Number(((state.salaryCap || 255) * 0.89).toFixed(1));

  // ============================================================================
  // v7.0.9 CONTEXT-FIRST STAGE 1 BUILDERS (ZERO GENERIC FALLBACKS)
  // ============================================================================
  const summitCardTag = mc?.summitCard || (ctx.summitCard ? String(ctx.summitCard) : '');

  // 0A. WEEKLY FOOTBALL OPS SUMMIT (GM/HC Weakest Unit & $3.0M/$5.0M Escrow Ruling)
  if (mc?.sourceKind === 'WEEKLY_SUMMIT' && summitCardTag === 'FOOTBALL_OPS') {
    const unit = mc.targetUnitOrPlayer || String(ctx.weakestPosGroup || 'Offensive Line');
    const escrowM = Number(mc.financialAskM ?? (state.phase === 'Offseason' ? 5.0 : 3.0));
    const halfEscrowM = Number((escrowM * 0.5).toFixed(2));
    const askLine =
      mc.summary ||
      String(ctx.summitAsk || '') ||
      `Our ${unit} needs immediate reinforcement and $${escrowM.toFixed(1)}M in Owner Signing Bonus Escrow liquidity.`;

    return {
      topicId,
      topicBadgeLabel: `WEEKLY FOOTBALL OPS SUMMIT · ${unit.toUpperCase()} & $${escrowM.toFixed(1)}M ESCROW`,
      modalTitle: `Football Ops Summit: ${unit} & $${escrowM.toFixed(1)}M Escrow — ${npcDisplayName}`,
      openingDialogue: `"${ownerGreeting}, thank you for convening our ${calendarLabel} Football Ops Summit. ${askLine} Authorize the $${escrowM.toFixed(1)}M Signing Bonus Escrow and ${unit} reinforcement directive today so our front office and coaching room move in lockstep."`,
      contextAlertNote: `Football Ops Summit Lock • ${calendarLabel} · Priority Unit: ${unit} · Escrow Ask: $${escrowM.toFixed(1)}M · Liquid Cash $${state.liquidCash.toFixed(1)}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Authorizing the full $${escrowM.toFixed(1)}M escrow gives us immediate flexibility to bolster ${unit} and lock in starter retention. Confirm the escrow & cap cushion allocation below."`,
        MAKE_DEAL: `"A targeted $${halfEscrowM.toFixed(1)}M escrow tranche paired with Dev Lab priority on ${unit} lets us upgrade without over-extending cash. Dial in the final numbers below."`,
        ACCOUNTABILITY: `"I hear you on coaching up our current ${unit} room first—set the autonomy and performance targets below so our position coaches deliver immediately."`,
        THREATEN: `"Holding the cash line on the $${escrowM.toFixed(1)}M escrow keeps our treasury intact, though our ${unit} margin for error stays razor-thin. Confirm your budget ceiling below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Authorize Full $${escrowM.toFixed(1)}M Escrow & ${unit} Reinforcement]`,
          statementText: `"Approved, ${npcDisplayName}—I'm wiring $${escrowM.toFixed(1)}M in Owner Signing Bonus Escrow today to reinforce ${unit} and unlock a +$2.5M Cap Credit cushion."`,
          previewEffectsLabel: `-$${escrowM.toFixed(1)}M Cash · +$2.5M Cap Cushion · +3% Chemistry · +10 Staff Alignment`,
          cashCostM: escrowM,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Approve $${halfEscrowM.toFixed(1)}M Targeted ${unit} Escrow & Apex Dev Lab Boost]`,
          statementText: `"Let's split the ask—here is $${halfEscrowM.toFixed(1)}M in targeted escrow strictly earmarked for ${unit} depth and extra Dev Lab reps."`,
          previewEffectsLabel: `-$${halfEscrowM.toFixed(1)}M Cash · +$1.25M Cap Cushion · +2% Chemistry · +8 Alignment`,
          cashCostM: halfEscrowM,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Demand Internal ${unit} Scheme Adjustments Before Spending Escrow]`,
          statementText: `"Coach up the ${unit} room we already pay first, ${npcDisplayName}—prove the scheme adjustments before I release $${escrowM.toFixed(1)}M in cash."`,
          previewEffectsLabel: `$0 Cash · +2 Scheme Adaptation · +2% ${unit} Focus · -4 Staff Alignment`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Hold Cash Line — Deny $${escrowM.toFixed(1)}M Escrow & Win With Current Budget]`,
          statementText: `"The treasury stays closed this week—win with the ${unit} personnel and budget already on our cap sheet."`,
          previewEffectsLabel: `Saves $${escrowM.toFixed(1)}M Cash · -6 Staff Alignment · Resolves Football Summit`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0B. WEEKLY BUSINESS & VENUE SUMMIT (CEO/Pres CapEx + Debt Paydown Ruling)
  if (mc?.sourceKind === 'WEEKLY_SUMMIT' && summitCardTag === 'BUSINESS_OPS') {
    const capExM = Number(mc.financialAskM ?? 4.5);
    const debtPayM = Number(mc.secondaryCashDeltaM ?? 2.5);
    const stadiumName = state.stadium?.name || `${userTeam.city} Stadium`;
    const askLine =
      mc.summary ||
      String(ctx.summitAsk || '') ||
      `We request $${capExM.toFixed(1)}M in ${stadiumName} CapEx and $${debtPayM.toFixed(1)}M debt retirement.`;

    return {
      topicId,
      topicBadgeLabel: `WEEKLY BUSINESS & VENUE SUMMIT · $${capExM.toFixed(1)}M CAPEX & -$${debtPayM.toFixed(1)}M DEBT`,
      modalTitle: `Business & Venue Summit: $${capExM.toFixed(1)}M CapEx & Debt Paydown — ${npcDisplayName}`,
      openingDialogue: `"${ownerGreeting}, welcome to our ${calendarLabel} Business & Venue Summit. ${askLine} Give us your capital allocation ruling today so we can schedule contractors at ${stadiumName} and notify our Wall Street syndicate."`,
      contextAlertNote: `Business Summit Lock • ${calendarLabel} · CapEx Ask: $${capExM.toFixed(1)}M · Debt Paydown: $${debtPayM.toFixed(1)}M · ${stadiumName} (${state.stadium?.condition ?? 78}% Cond)`,
      stage2PushbackByStance: {
        EMPOWER: `"Funding the full $${capExM.toFixed(1)}M package upgrades ${stadiumName} hospitality immediately and retires $${debtPayM.toFixed(1)}M in principal. Lock in the capital split below."`,
        MAKE_DEAL: `"Focusing cash on $${debtPayM.toFixed(1)}M debt retirement while pacing stadium maintenance protects our credit rating and liquid runway."`,
        ACCOUNTABILITY: `"I'll tighten vendor bids at ${stadiumName} so every CapEx dollar delivers maximum Fan Pulse and suite revenue ROI."`,
        THREATEN: `"Freezing business CapEx preserves 100% of our liquid cash war chest, though ${stadiumName} condition and suite momentum will stay flat this week."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Authorize Full $${capExM.toFixed(1)}M Package (-$${debtPayM.toFixed(1)}M Debt & ${stadiumName} Upgrade)]`,
          statementText: `"Approved, ${npcDisplayName}—execute the $${capExM.toFixed(1)}M Business & Venue package, retire $${debtPayM.toFixed(1)}M of debt, and lift ${stadiumName} condition."`,
          previewEffectsLabel: `-$${capExM.toFixed(1)}M Cash · -$${debtPayM.toFixed(1)}M Debt · +5% Venue Condition · +4% Fan Pulse`,
          cashCostM: capExM,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Prioritize $${debtPayM.toFixed(1)}M Debt Paydown Only & Defer Suite CapEx]`,
          statementText: `"Retire $${debtPayM.toFixed(1)}M in syndicate debt principal now and hold the remaining CapEx until next month's gate receipts clear."`,
          previewEffectsLabel: `-$${debtPayM.toFixed(1)}M Cash · -$${debtPayM.toFixed(1)}M Debt · +8 C-Suite Alignment`,
          cashCostM: debtPayM,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Audit ${stadiumName} Vendor Bids & Demand Higher Suite Margin First]`,
          statementText: `"Trim contractor waste at ${stadiumName} before I sign off on $${capExM.toFixed(1)}M—bring me sharper ROI numbers."`,
          previewEffectsLabel: `$0 Cash · +2% Venue Efficiency · Resolves Business Summit`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Freeze Business Spend — Preserve 100% Owner Liquid Cash]`,
          statementText: `"Hold all non-essential venue spend this week—every dollar of liquid cash stays reserved for football operations."`,
          previewEffectsLabel: `Preserves $${capExM.toFixed(1)}M Cash · Resolves Business Summit`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0C. 2ND-FLOOR BOARDROOM TURF WAR (Suite & Assistant Queue)
  if (mc?.sourceKind === 'SUITE_TURF_WAR') {
    const partyA = mc.partyAName || npcDisplayName;
    const partyB = mc.partyBName || 'Front Office Counterpart';
    const pitchA = mc.partyAPitch || 'Prioritize immediate win-now talent and on-field aggressiveness.';
    const pitchB = mc.partyBPitch || 'Protect long-term capital, draft assets, and balance-sheet flexibility.';
    const turfTitle = mc.headline || `2nd-Floor Boardroom Turf War: ${partyA} vs. ${partyB}`;

    return {
      topicId,
      topicBadgeLabel: '2ND-FLOOR BOARDROOM TURF WAR · OWNER ARBITRATION',
      modalTitle: `${turfTitle} — ${npcDisplayName}`,
      openingDialogue: `"${ownerGreeting}, this ${calendarLabel} turf war between ${partyA} and ${partyB} has reached your desk. ${partyA} is pushing: '${pitchA}' — while ${partyB} counters: '${pitchB}' We need your decisive executive ruling today so the 2nd floor stops pulling in opposite directions."`,
      contextAlertNote: `Boardroom Turf War Lock • ${partyA} vs. ${partyB} · ${turfTitle}`,
      stage2PushbackByStance: {
        EMPOWER: `"Backing ${partyA}'s plan settles the 2nd-floor deadlock immediately. Lock in the department authority and budget alignment below."`,
        MAKE_DEAL: `"Brokering an executive compromise lets both ${partyA} and ${partyB} save face while keeping franchise chemistry intact."`,
        ACCOUNTABILITY: `"Siding with ${partyB}'s discipline sends a clear signal across the front office—confirm the operational mandate below."`,
        THREATEN: `"Putting both sides on notice ends the turf war fast—make sure the chain of command terms below leave zero ambiguity."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Side With ${partyA} — Execute ${partyA}'s Pitch Immediately]`,
          statementText: `"I'm backing ${partyA} on this turf war—execute your pitch and align the building behind it."`,
          previewEffectsLabel: `+15 ${partyA} Alignment · Resolves 2nd-Floor Turf War`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Broker Executive Compromise Between ${partyA} & ${partyB}]`,
          statementText: `"Both ${partyA} and ${partyB} make valid points—we're splitting the priority so football ops and treasury both advance."`,
          previewEffectsLabel: `+8 Alignment Both Sides · +4 Chemistry · Resolves Turf War`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Side With ${partyB} — Enforce Long-Term Discipline]`,
          statementText: `"${partyB} has the sharper long-term view here—we're executing ${partyB}'s counter-proposal."`,
          previewEffectsLabel: `+15 ${partyB} Alignment · Resolves 2nd-Floor Turf War`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [End the 2nd-Floor Feud — Put Both Executives on Accountability Notice]`,
          statementText: `"Stop the hallway politics immediately, ${partyA} and ${partyB}—one unified front office or seats change."`,
          previewEffectsLabel: `+10 Owner Authority · Resolves Turf War`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0D. LOCKER ROOM HOLD-IN CRISIS (Suite Ecosystem A & Assistant Queue)
  if (mc?.sourceKind === 'SUITE_HOLDIN') {
    const escrowM = Number(mc.financialAskM ?? 4.0);
    const holdHeadline = mc.headline || `Locker Room Hold-In & Contract Escalator Demand`;
    const demandSummary =
      sanitizeFirstPersonBriefingNote(mc.summary || '', npcDisplayName, ownerGreeting) ||
      `My agent and I are staging a holdout until ownership puts a $${escrowM.toFixed(1)}M bonus escrow on the desk or lets us explore a trade.`;

    return {
      topicId,
      topicBadgeLabel: `LOCKER ROOM HOLDOUT CRISIS · $${escrowM.toFixed(1)}M ESCROW DEMAND`,
      modalTitle: `${holdHeadline} — ${npcDisplayName}`,
      openingDialogue: stripPositionPrefixesFromSpokenText(
        `"${ownerFirst}, I respect this franchise, which is why I came straight to your office during ${calendarLabel}. ${demandSummary} Put the $${escrowM.toFixed(1)}M restructure escrow on the desk or let's figure out my future right now."`
      ),
      contextAlertNote: `Hold-In Crisis Lock • ${holdHeadline} · Escrow Demand: $${escrowM.toFixed(1)}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Sweetening the deal with $${escrowM.toFixed(1)}M in bonus escrow ends this hold-in on the spot and energizes the entire locker room."`,
        MAKE_DEAL: `"An incentive-laden restructure with guaranteed snaps gives my agent the exact number we need to sign today."`,
        ACCOUNTABILITY: `"Levying CBA fines and backing the Head Coach might project discipline, Boss, but don't expect smiles in the locker room."`,
        THREATEN: `"If you want to put me on the Trade Block instead of paying market value, my agent already has three contenders waiting."`,
      },
      choices: [
        {
          id: 'MAKE_DEAL',
          tagLabel: `1. [Restructure & Sweeten Contract (-$${escrowM.toFixed(1)}M Bonus Escrow -> Ends Hold-In)]`,
          statementText: `"Done, ${npcDisplayName}—I'm authorizing $${escrowM.toFixed(1)}M in bonus escrow right now. Get back on the field and lead this locker room."`,
          previewEffectsLabel: `-$${escrowM.toFixed(1)}M Cash · Resolves Hold-In · +18 Morale · +12% Chemistry`,
          cashCostM: escrowM,
        },
        {
          id: 'EMPOWER',
          tagLabel: `2. [Guarantee 1st-String Role & Next-Offseason Extension Priority ($0 Now)]`,
          statementText: `"You're a cornerstone of this roster, ${npcDisplayName}—your starting role is locked and you're first in line for an extension."`,
          previewEffectsLabel: `$0 Cash · Resolves Hold-In · +12 Morale · Logs Owner Promise`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Back Head Coach & Enforce CBA Hold-In Discipline ($0 Cash)]`,
          statementText: `"Honor the contract you signed, ${npcDisplayName}—I'm backing our Head Coach and enforcing full CBA practice standards."`,
          previewEffectsLabel: `$0 Cash · +10 HC Authority · -12 Player Morale · Resolves Hold-In`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Grant Trade Block Permission — Shop Contract Around the League]`,
          statementText: `"If you won't suit up under your current deal, ${npcDisplayName}, I'm authorizing our GM to explore trade packages today."`,
          previewEffectsLabel: `Resolves Hold-In · Flags Player for Trade Evaluation`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0E. 6-TIER STAFF POACHING RAID ALERT
  if (mc?.sourceKind === 'STAFF_POACH') {
    const suitor = mc.suitorTeamName || 'a rival NFU franchise';
    const offeredRole = mc.offeredRoleTitle || 'Coordinator';
    const offeredSal = Number(mc.offeredSalaryM ?? 2.4);
    const retainBonusM = Number(Math.max(0.5, Math.min(2.5, offeredSal * 0.45)).toFixed(2));

    return {
      topicId,
      topicBadgeLabel: `6-TIER STAFF POACHING RAID · ${suitor.toUpperCase()}`,
      modalTitle: `Poaching Raid Defense: ${npcDisplayName} (${offeredRole} Offer) — ${suitor}`,
      openingDialogue: `"${ownerGreeting}, I wanted to be transparent with you before taking any flight. ${suitor} just offered me their ${offeredRole} job at $${offeredSal.toFixed(1)}M/yr. I love what we're building here in ${calendarLabel}—if you match the commitment or map out my internal promotion path, I'm staying."`,
      contextAlertNote: `Staff Poach Raid Lock • Suitor: ${suitor} · Offer: ${offeredRole} ($${offeredSal.toFixed(1)}M/yr)`,
      stage2PushbackByStance: {
        MAKE_DEAL: `"A $${retainBonusM.toFixed(2)}M retention bonus and raise shows me ownership values my work—I'll tell ${suitor} I'm staying home."`,
        EMPOWER: `"Locking in a clear internal promotion track here beats starting over with ${suitor}. Confirm my role expansion below."`,
        ACCOUNTABILITY: `"I appreciate you blessing my interview for a promotion—handling this with class strengthens our entire coaching tree."`,
        THREATEN: `"Blocking the lateral interview keeps me under contract this year, Boss, though I'll remember it when my deal expires."`,
      },
      choices: [
        {
          id: 'MAKE_DEAL',
          tagLabel: `1. [Authorize $${retainBonusM.toFixed(2)}M Retention Bonus & Raise — Block ${suitor} Poach]`,
          statementText: `"You're not going anywhere, ${npcDisplayName}—here's a $${retainBonusM.toFixed(2)}M retention bonus to turn down ${suitor}'s ${offeredRole} offer."`,
          previewEffectsLabel: `-$${retainBonusM.toFixed(2)}M Cash · Retains ${npcDisplayName} · +18 Staff Relationship`,
          cashCostM: retainBonusM,
        },
        {
          id: 'EMPOWER',
          tagLabel: `2. [Expand Play-Calling / Title Responsibilities & Promise Next Promotion]`,
          statementText: `"Stay with us through ${calendarLabel}, ${npcDisplayName}—we're expanding your unit authority and putting you first in line internally."`,
          previewEffectsLabel: `$0 Cash · Retains ${npcDisplayName} · +12 Trust`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Bless Interview With ${suitor} & Strengthen Coaching Tree Reputation]`,
          statementText: `"You earned this ${offeredRole} look from ${suitor}, ${npcDisplayName}—we won't stand in the way of a career promotion."`,
          previewEffectsLabel: `+8 League Reputation · Resolves Poach Raid Alert`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Enforce Active Contract Clause & Decline ${suitor}'s Request]`,
          statementText: `"We're in the middle of a championship push—I'm enforcing your active contract and denying ${suitor} permission."`,
          previewEffectsLabel: `Retains Staff Under Contract · -14 Staff Relationship`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0F. WEEKLY PLAYER MEDIA INTERVIEW REQUEST
  if (mc?.sourceKind === 'MEDIA_INTERVIEW') {
    const outlet = mc.mediaOutlet || 'National Sports Media';
    const topic = mc.mediaTopic || mc.headline || 'prime-time feature interview';

    return {
      topicId,
      topicBadgeLabel: `MEDIA INTERVIEW REQUEST · ${outlet.toUpperCase()}`,
      modalTitle: `Media Interview Directive (${outlet}) — ${npcDisplayName}`,
      openingDialogue: `"Boss, ${outlet} reached out to book me for a ${calendarLabel} feature on '${topic}'. Coach wants to keep distractions low, while my brand team says the national spotlight boosts jersey sales and Fan Pulse. How do you want me to play this interview?"`,
      contextAlertNote: `Media Interview Lock • Outlet: ${outlet} · Topic: ${topic}`,
      stage2PushbackByStance: {
        EMPOWER: `"Green-lighting the ${outlet} sit-down is huge for our brand—I'll put the franchise and our fans over on national air."`,
        MAKE_DEAL: `"Pairing the ${outlet} interview with a team-sponsored charity spotlight makes everyone look like winners."`,
        ACCOUNTABILITY: `"Got it—strictly team-first talking points and zero bulletin-board material for Sunday's opponent."`,
        THREATEN: `"Passing on ${outlet} keeps the bunker sealed tight, Boss—I'll stay locked in on the film room."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Approve ${outlet} Interview — Spotlight Franchise & Boost Fan Pulse]`,
          statementText: `"Take the ${outlet} interview on '${topic}', ${npcDisplayName}—represent the franchise with swagger and grow our national profile."`,
          previewEffectsLabel: `+5% Fan Pulse · +10 Player Morale · Resolves Media Request`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Co-Produce ${outlet} Feature With $0.20M Team PR & Merch Push]`,
          statementText: `"Let's pair your ${outlet} appearance with a $200K digital & jersey merch push so the whole club cashes in."`,
          previewEffectsLabel: `-$0.20M Cash · +7% Fan Pulse · +14 Morale · Resolves Media Request`,
          cashCostM: 0.2,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [Approve ${outlet} Interview With Strict Zero-Bulletin-Board Talking Points]`,
          statementText: `"You can talk to ${outlet} about '${topic}', ${npcDisplayName}, but keep every quote strictly team-first—no locker-room leaks."`,
          previewEffectsLabel: `+3% Fan Pulse · +4% Chemistry · Resolves Media Request`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Decline ${outlet} Request — Enforce Ironclad Bunker Focus]`,
          statementText: `"We're turning down ${outlet} this week—keep your focus strictly on practice and winning Sunday."`,
          previewEffectsLabel: `+6 HC Focus · -4 Player Morale · Resolves Media Request`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 0G / 0H. UNIFIED INBOX & ASSISTANT DOOR-KNOCK CONTEXTUAL BRIEFINGS
  // v7.7.4: 9 Scenario-Aligned Choice Categories (medical_clearance, playing_time, contract_extension,
  // trade_demand, post_loss_coach, player_morale, staff_conflict, media_crisis, budget_project),
  // pure first-person openers (zero concatenated third-person memos or duplicate owner names),
  // and zero position prefixes ("RB ", "QB ", etc.) inside spoken dialogue or response quotes.
  const dedicatedSpecializedTopics = new Set<RpgTopicId>([
    'PLAYER_PR_CRISIS_CURFEW',
    'HC_POST_LOSS_OR_GAMEPLAN',
    'HC_ALIGNMENT_AND_SCHEME_PACT',
    'CEO_PRACTICE_FACILITY_UPGRADE',
    'CEO_DEBT_AND_CREDIT_REFINANCE',
    'GM_FRANCHISE_TAG_DECISION',
    'GM_HIGH_CONVICTION_SLEEPER',
    'GM_CBA_FLOOR_COMPLIANCE',
    'MAYOR_STADIUM_LEASE_AND_BONDS',
    'BOARDROOM_RESOLUTION_WHIP',
    'COMMISSIONER_OWNERS_SUMMIT',
    'FREE_AGENT_STAFF_JOB_INTERVIEW',
    'FREE_AGENT_PLAYER_RECRUITMENT',
    'HC_CHAMPIONSHIP_VICTORY_LAP',
  ]);
  const isInboxContextual = Boolean(mc?.sourceKind === 'INBOX' && (mc.headline || ctx.mailSubject));
  const isLivingWorldDoorKnock = String(mc?.sourceId || '').startsWith('lw_');
  const isAssistantContextual = Boolean(
    (mc?.sourceKind === 'ASSISTANT_QUEUE' || mc?.sourceKind === 'ROSTER_ALERT') &&
      mc.headline &&
      ((isLivingWorldDoorKnock && topicId !== 'PLAYER_PR_CRISIS_CURFEW') ||
        !dedicatedSpecializedTopics.has(topicId))
  );

  if (isInboxContextual || isAssistantContextual) {
    const cleanHead = String(mc?.headline || ctx.mailSubject || 'Executive Dispatch')
      .replace(/^[\p{Emoji}\uFE0F\s]+/u, '')
      .trim();
    const shortBadge = cleanHead.slice(0, 44).toUpperCase();
    const scenarioCat = classifyRpgMeetingScenarioCategory(state, target, topicId);
    const oppLabel = resolveNextMatchupOpponentLabel(state);
    const isPlayerSpeaker = target.entityType === 'PLAYER';
    const noteLockLabel = isInboxContextual ? 'Inbox Dispatch Lock' : 'Executive Desk Lock';
    const rawNote = String(mc?.summary || ctx.mailBody || '');
    const safeFirstPersonNote = sanitizeFirstPersonBriefingNote(
      rawNote,
      npcDisplayName,
      ownerGreeting
    );
    const excerpt =
      safeFirstPersonNote.length > 180
        ? `${safeFirstPersonNote.slice(0, 177)}...`
        : safeFirstPersonNote;

    if (scenarioCat === 'analytics_move_on') {
      const moveOnCand = findAnalyticsMoveOnCandidate(state);
      const report = moveOnCand ? null : buildLeagueAdvancedAnalytics(state);
      const fallbackStarter =
        report?.players
          .filter((pl) => pl.isUserTeam && pl.isStarter)
          .sort((a, b) => a.gvaGrade - b.gvaGrade)[0] || null;
      const subjPlayer = moveOnCand?.player || fallbackStarter?.player || state.roster[0];
      const subjName = stripPositionPrefix(
        String(target.contextPayload?.targetPlayerName || subjPlayer?.name || 'our starter')
      );
      const subjPos = String(target.contextPayload?.targetPlayerPos || subjPlayer?.pos || 'starter');
      const gvaNum = Number(
        target.contextPayload?.gvaGrade ?? moveOnCand?.gva.gvaGrade ?? fallbackStarter?.gvaGrade ?? 59.4
      );
      const userTeamAn = report?.teamById[state.userTeamId];
      const unitSummary = String(
        target.contextPayload?.unitMetricSummary ||
          moveOnCand?.unitMetricSummary ||
          (userTeamAn
            ? `${formatOrdinalRank(userTeamAn.offDvoaRank)} Off DVOA (${formatSignedPct(userTeamAn.offDvoaPct)})`
            : '26th Off DVOA (-9.4%)')
      );
      const speakerRoleLabel = target.entityId === 'hc' ? 'HEAD COACH' : 'GENERAL MANAGER';
      return {
        topicId,
        topicBadgeLabel: `ANALYTICS BRIEFING · ${speakerRoleLabel} PERSONNEL REVIEW`,
        modalTitle: `Analytics Personnel Review — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, I pulled our updated GVA positional grades and unit efficiency splits this morning, and we have a hard call to make. ${subjName} is grading at just ${gvaNum.toFixed(1)} GVA at ${subjPos}, and the film backs up the numbers—those snaps are dragging us down to ${unitSummary}. I think we need to seriously consider benching or shopping him before this costs us another Sunday. How do you want to handle it?"`
        ),
        contextAlertNote: `Analytics Briefing • ${subjName} (${subjPos}) · ${gvaNum.toFixed(1)} GVA · Team ${unitSummary}`,
        stage2PushbackByStance: {
          EMPOWER: stripPositionPrefixesFromSpokenText(
            `"Glad we're reading the tape and the numbers the same way, ${ownerFirst}. Tell me how aggressively you want to shift ${subjName}'s snaps and test the trade market below."`
          ),
          MAKE_DEAL: stripPositionPrefixesFromSpokenText(
            `"A two-week prove-it window is fair, ${ownerFirst}—it protects the locker room while putting real accountability on ${subjName}. Let's lock in the exact evaluation terms below."`
          ),
          ACCOUNTABILITY: stripPositionPrefixesFromSpokenText(
            `"I respect backing your players, ${ownerFirst}, even if the ${gvaNum.toFixed(1)} GVA grade has our analytics room sweating. Confirm how you want me to handle the front-office posture below."`
          ),
          THREATEN: stripPositionPrefixesFromSpokenText(
            `"If you think the coaching scheme is putting ${subjName} in bad spots, ${ownerFirst}, I'll take that straight to the coordinators—just know it'll spark some real heat on the staff floor."`
          ),
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Back the Analytics & Shop Him]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"The ${gvaNum.toFixed(1)} GVA grade and ${unitSummary} tell the story, ${npcFirstName}—put ${subjName} on the trade block and shift snap priority."`
            ),
            previewEffectsLabel: '+10 GM Trust & Alignment · Adds to Trade Block · Shifts Snaps',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Give Him a 2-Week Prove-It Window]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Let's give ${subjName} a strict two-week prove-it window, ${npcFirstName}—keep the locker room steady, and if the grade doesn't climb, we make the move."`
            ),
            previewEffectsLabel: 'Balanced · Preserves Locker Room Morale · 2-Week Clock Set',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Trust Film Over Spreadsheets]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"I'm not bailing on ${subjName} over an early spreadsheet dip, ${npcFirstName}. Keep him off the block and back our locker room."`
            ),
            previewEffectsLabel: '+10 Player Morale & Loyalty · Minor GM Analytics Friction',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Fix the Coaching Scheme First]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Before we move off ${subjName}, ${npcFirstName}, look at our play-calling and scheme fit—put the pressure on the coordinators first."`
            ),
            previewEffectsLabel: 'Redirects Pressure to OC/DC · Tests Coaching Alignment',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'analytics_target_upgrade') {
      const upgCand = findAnalyticsUpgradeTarget(state);
      const report = upgCand ? null : buildLeagueAdvancedAnalytics(state);
      const userTeamAn = report?.teamById[state.userTeamId];
      const fallbackTarget =
        report?.players
          .filter((pl) => !pl.isUserTeam && pl.gvaGrade >= 75)
          .sort((a, b) => b.gvaGrade - a.gvaGrade)[0] || null;
      const targetName = stripPositionPrefix(
        String(
          target.contextPayload?.targetPlayerName ||
            upgCand?.targetPlayer.name ||
            fallbackTarget?.player.name ||
            'a high-grade veteran'
        )
      );
      const targetPos = String(
        target.contextPayload?.targetPlayerPos ||
          upgCand?.weakPosGroup ||
          fallbackTarget?.player.pos ||
          'WR'
      );
      const targetGva = Number(
        target.contextPayload?.targetGvaGrade ??
          upgCand?.targetGvaGrade ??
          fallbackTarget?.gvaGrade ??
          84.2
      );
      const sourceClub = String(
        target.contextPayload?.sourceClubLabel ||
          upgCand?.sourceClubLabel ||
          (fallbackTarget ? `${fallbackTarget.team.city} ${fallbackTarget.team.name}` : 'Open Free Agency')
      );
      const weakUnit = String(
        target.contextPayload?.weakUnitLabel || upgCand?.weakUnitLabel || 'Passing Attack'
      );
      const weakMetric = String(
        target.contextPayload?.weakUnitMetricSummary ||
          upgCand?.weakUnitMetricSummary ||
          (userTeamAn
            ? `${formatOrdinalRank(userTeamAn.passEpaRank)} Pass EPA/Play (${formatSignedEpa(userTeamAn.passEpaPerPlay)})`
            : '25th Pass EPA/Play (-0.09)')
      );
      return {
        topicId,
        topicBadgeLabel: 'ANALYTICS BRIEFING · GM ACQUISITION PITCH',
        modalTitle: `Analytics Upgrade Pitch — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, I just finished our league-wide EPA and DVOA audit, and we have a clear path to fix our biggest weak spot. Our ${weakUnit} sits at ${weakMetric}, and our pro-scouting model flagged ${targetName} at ${targetPos} (${targetGva.toFixed(1)} GVA · ${sourceClub}) as a realistic, high-impact upgrade who would immediately stabilize that room. Do you want me to open an inquiry?"`
        ),
        contextAlertNote: `Analytics Acquisition Pitch • ${weakUnit} (${weakMetric}) · Target: ${targetName} (${targetPos} · ${targetGva.toFixed(1)} GVA · ${sourceClub})`,
        stage2PushbackByStance: {
          EMPOWER: stripPositionPrefixesFromSpokenText(
            `"Love the aggressiveness, ${ownerFirst}—${targetName} grades out as a genuine difference-maker at ${targetGva.toFixed(1)} GVA. Let's set the exact inquiry directive below."`
          ),
          MAKE_DEAL: stripPositionPrefixesFromSpokenText(
            `"Developing from within protects our cap and draft board, ${ownerFirst}. Tell me how you want to structure the internal promotion for ${weakUnit} below."`
          ),
          ACCOUNTABILITY: stripPositionPrefixesFromSpokenText(
            `"I hear you on protecting next April's draft capital, ${ownerFirst}, even if our ${weakUnit} numbers are testing everyone's patience right now. Confirm the directive below."`
          ),
          THREATEN: stripPositionPrefixesFromSpokenText(
            `"Making sure the Head Coach and I sign off on ${targetName}'s scheme fit before a single phone call goes out is smart governance, ${ownerFirst}. Let's lock that process in below."`
          ),
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Green-Light Trade / FA Inquiry]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Green light, ${npcFirstName}—put ${targetName} on our Front Office radar and explore a smart deal to fix ${weakUnit}."`
            ),
            previewEffectsLabel: '+10 GM Trust · +4% Fan/Media Buzz · Flags Target on Radar',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Promote From Within / Practice Squad]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Hold off on outside moves, ${npcFirstName}—let's elevate our young depth from within and preserve our draft capital and cap."`
            ),
            previewEffectsLabel: 'Preserves Picks & Cap · +15 Young Player Dev XP & Morale',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Hold Draft Capital for the Offseason]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Stay disciplined and protect our draft board for the offseason, ${npcFirstName}—we build sustainable winners in April."`
            ),
            previewEffectsLabel: 'Long-Term Discipline · Draft Picks Protected · Minor Win-Now Friction',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Make GM & HC Align Before Moving]',
            statementText: stripPositionPrefixesFromSpokenText(
              `"Don't make a single call on ${targetName} until you and the Head Coach sit down and align on scheme fit, ${npcFirstName}."`
            ),
            previewEffectsLabel: '+10 Front Office Cohesion · +8 Staff Alignment',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'commissioner_welcome') {
      const stadiumName = state.stadium?.name || `${userTeam.city} Stadium`;
      const stadiumCond = state.stadium?.condition ?? 82;
      return {
        topicId,
        topicBadgeLabel: 'NFU LEAGUE OFFICE · COMMISSIONER BRIEFING',
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, welcome to the National Football Union. The Board of Governors has certified your acquisition of the ${userTeam.city} ${userTeam.name}. As you settle into the owner's chair, my office at 345 Park Avenue focuses on three standards: clean CBA cap compliance, strict anti-tampering discipline, and keeping ${stadiumName} (${stadiumCond}% condition) competitive for future Gridiron Bowl hosting. How do you want to establish your voice in the league?"`
        ),
        contextAlertNote: `NFU League Office • Standing ${state.commishApproval}% · ${stadiumName} (${stadiumCond}% Condition)`,
        stage2PushbackByStance: {
          EMPOWER: `"Strong ownership leadership elevates the entire league, ${ownerFirst}. Let's confirm how ${userTeam.city} wants to engage with the League Office below."`,
          MAKE_DEAL: `"${stadiumName} has real potential as a marquee showcase venue, ${ownerFirst}. Let's lock in your host-city interest and compliance roadmap below."`,
          ACCOUNTABILITY: `"Winning on Sunday while staying spotless on CBA and anti-tampering standards earns instant respect across all 32 rooms—confirm your approach below."`,
          THREATEN: `"You're not the first owner to question revenue sharing at 345 Park Avenue, ${ownerFirst}—just know that pushing reform early puts you squarely on the Boardroom radar."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Commit to League Leadership]',
            statementText: `"Count ${userTeam.city} in as a constructive voice on league committees and governance, ${npcFirstName}."`,
            previewEffectsLabel: '+10 League Standing · +6 Owner Credibility · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Ask About Gridiron Bowl Hosting]',
            statementText: `"Tell me what ${stadiumName} needs to land a future Gridiron Bowl and NFU Draft host bid, ${npcFirstName}."`,
            previewEffectsLabel: '+8 Commish Approval · Host Interest Logged · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Focus on Football Operations]',
            statementText: `"We'll uphold every CBA and anti-tampering rule cleanly—right now my focus is strictly on building a winner."`,
            previewEffectsLabel: '+6 HC Alignment · +4 League Standing · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Challenge Revenue Split]',
            statementText: `"I appreciate the welcome, ${npcFirstName}, and I intend to push hard in Palm Beach for fairer local revenue economics."`,
            previewEffectsLabel: '+6 Reform Clout · Tests League Standing · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'rival_owner_trash_talk') {
      const rival =
        state.owners.find((o) => o.id === target.entityId) ||
        state.owners.find((o) => o.id !== state.userTeamId) ||
        userTeam;
      return {
        topicId,
        topicBadgeLabel: `RIVAL OWNER · ${rival.city.toUpperCase()} ${rival.name.toUpperCase()} (${rival.abbr})`,
        modalTitle: `${cleanHead} — ${rival.ownerName} (${rival.abbr} Owner)`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"Welcome to the ${userTeam.div}, ${ownerFirst}—don't expect to walk in here and take our crown without a war. My ${rival.city} ${rival.name} (${rival.ovr} OVR) have set the physical standard in this division for years, and we already have both ${userTeam.abbr} vs. ${rival.abbr} Sundays circled in red ink. So what's your move, rookie owner?"`
        ),
        contextAlertNote: `Rival Franchise Owner • ${rival.ownerName} (${rival.city} ${rival.name} · ${rival.wins}-${rival.losses} · Rel ${rival.relationship >= 0 ? '+' : ''}${rival.relationship})`,
        stage2PushbackByStance: {
          THREATEN: `"Oh, you want to fire back in front of the whole ${userTeam.div}, ${ownerFirst}? Good—my locker room loves bulletin-board material."`,
          ACCOUNTABILITY: `"Staying ice cold and pointing to the standings, ${ownerFirst}? Smart—let's see if that composure holds up when ${rival.city} visits."`,
          MAKE_DEAL: `"A friendly owner-to-owner sideline wager on the ${userTeam.abbr}–${rival.abbr} season series? Now you're speaking my language, ${ownerFirst}."`,
          EMPOWER: `"Walking out before the kickoff coin even flips, ${ownerFirst}? Don't worry—we'll finish this conversation on the scoreboard."`,
        },
        choices: [
          {
            id: 'THREATEN',
            tagLabel: '1. [Fire Back Publicly]',
            statementText: `"Keep talking, ${npcFirstName}—enjoy the crown while you still have it, because ${userTeam.city} is coming straight for the ${userTeam.div}."`,
            previewEffectsLabel: '+6% Fan Pulse · Ignites Division Rivalry · -8 Rival Rel',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '2. [Keep It Cold & Calculated]',
            statementText: `"Save the speeches, ${npcFirstName}. We do our talking on Sunday, and we'll see who owns the ${userTeam.div} in December."`,
            previewEffectsLabel: '+6 Owner Credibility · +4 Locker Room Focus · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '3. [Propose a Friendly Sideline Wager]',
            statementText: `"Make it interesting, ${npcFirstName}—bragging rights and dinner in Palm Beach on the ${userTeam.abbr}–${rival.abbr} season series."`,
            previewEffectsLabel: '+6 Rival Respect · +5% Fan Pulse · Series Wager Set',
            cashCostM: 0,
          },
          {
            id: 'EMPOWER',
            tagLabel: '4. [Dismiss Him & Walk Out]',
            statementText: `"I've got a football team to run, ${npcFirstName}. Tell your staff we'll see them at kickoff."`,
            previewEffectsLabel: '+5 Owner Authority · +3 HC Focus · Cuts Noise Short',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'ally_owner_alliance') {
      const ally =
        state.owners.find((o) => o.id === target.entityId) ||
        state.owners.find((o) => o.id !== state.userTeamId) ||
        userTeam;
      const stadiumName = state.stadium?.name || `${userTeam.city} Stadium`;
      return {
        topicId,
        topicBadgeLabel: `ALLIED OWNER · ${ally.city.toUpperCase()} ${ally.name.toUpperCase()} (${ally.abbr})`,
        modalTitle: `${cleanHead} — ${ally.ownerName} (${ally.abbr} Owner)`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"Congratulations on assuming control of the ${userTeam.city} ${userTeam.name}, ${ownerFirst}. Watching from ${ally.city}, it's clear our clubs share a bold vision for revenue growth, stadium modernization, and smart league governance. Before the Palm Beach Owners Summit convenes, I'd like to align our two franchises into a Voting Alliance Pact on league votes, revenue sharing, and Gridiron Bowl host backing. Where do you stand?"`
        ),
        contextAlertNote: `Allied Franchise Owner • ${ally.ownerName} (${ally.city} ${ally.name} · ${ally.conf} · Rel ${ally.relationship >= 0 ? '+' : ''}${ally.relationship})`,
        stage2PushbackByStance: {
          EMPOWER: `"Locking in a formal ${userTeam.abbr}–${ally.abbr} voting bloc gives both of us real leverage before Palm Beach even opens."`,
          MAKE_DEAL: `"Coordinating on revenue-sharing reform and swapping Gridiron Bowl backing for ${stadiumName} makes complete strategic sense."`,
          ACCOUNTABILITY: `"Keeping an open backchannel while staying independent early is smart ownership—let's finalize how we want to stay connected below."`,
          THREATEN: `"Staying strictly solo on Day 1 is your prerogative, ${ownerFirst}—just know the major blocs in Palm Beach move fast."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Seal the Voting Alliance]',
            statementText: `"You've got a deal, ${npcFirstName}—let's align ${userTeam.city} and ${ally.city} into a formal Palm Beach voting coalition."`,
            previewEffectsLabel: '+15 Allied Owner Rel · Forms Voting Bloc · +6 Credibility',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Align on Revenue Sharing]',
            statementText: `"Let's coordinate on revenue-sharing policy first, ${npcFirstName}, so our markets protect local upside together."`,
            previewEffectsLabel: '+10 Allied Owner Rel · Revenue-Sharing Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Trade Gridiron Bowl Backing]',
            statementText: `"Back ${stadiumName} for a future Gridiron Bowl host vote, ${npcFirstName}, and we'll stand with ${ally.city} on the floor."`,
            previewEffectsLabel: '+10 Allied Owner Rel · +4% Fan Pulse · Host-City Reciprocity',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Stay Independent for Now]',
            statementText: `"Appreciate the call, ${npcFirstName}, but ${userTeam.city} is going to keep its boardroom vote independent this season."`,
            previewEffectsLabel: '+6 Owner Autonomy · Keeps Options Open · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'general_briefing') {
      return {
        topicId,
        topicBadgeLabel: `EXECUTIVE BRIEFING · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, appreciate you making time during ${calendarLabel}. ${excerpt || `I wanted to connect directly on where things stand for the ${userTeam.city} ${userTeam.name} and make sure we're aligned moving forward.`}"`
        ),
        contextAlertNote: `${noteLockLabel} • ${calendarLabel} · ${cleanHead}`,
        stage2PushbackByStance: {
          EMPOWER: `"Glad we're on the same page, ${ownerFirst}. Confirm how you'd like us to carry this forward below."`,
          MAKE_DEAL: `"Checking back in after a few weeks of tape makes complete sense—lock in the follow-up plan below."`,
          ACCOUNTABILITY: `"Clear standards from the top keep everyone sharp—confirm your closing message below."`,
          THREATEN: `"Point taken, ${ownerFirst}—let's finalize our footing before wrapping up."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Build Strong Alignment]',
            statementText: `"Appreciate the outreach, ${npcFirstName}—let's keep a direct line open all season."`,
            previewEffectsLabel: '+8 Relationship · +6 Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Schedule Mid-Season Check-In]',
            statementText: `"Let's circle back once the season takes shape, ${npcFirstName}—stay in touch directly."`,
            previewEffectsLabel: '+6 Alignment · +4 Credibility · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Keep Focus on Sunday]',
            statementText: `"Right now our entire building is locked on winning games for ${userTeam.city}."`,
            previewEffectsLabel: '+5 Focus · Preserves Autonomy · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Set Firm Boundaries]',
            statementText: `"We'll run ${userTeam.city} on our own terms, ${npcFirstName}—let's keep expectations clear."`,
            previewEffectsLabel: '+6 Owner Authority · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'medical_clearance') {
      const recoveryCostM = Number(Math.max(0.25, Math.min(0.6, mc?.financialAskM || 0.35)).toFixed(2));
      const medOpening = isPlayerSpeaker
        ? `"${ownerFirst}, thanks for closing the door. I feel ready to go Sunday against ${oppLabel}, and I know the team needs me—I want medical clearance ahead of schedule even if Dr. ${cmoLastName} is being cautious."`
        : `"${ownerFirst}, appreciate you making time right away. My medical staff has serious concerns ahead of ${oppLabel}—we cannot risk a season-ending setback without clear ownership backing on clinical protocol and recovery resources."`;
      return {
        topicId,
        topicBadgeLabel: `MEDICAL CLEARANCE · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(medOpening),
        contextAlertNote: `Medical Protocol Lock • ${calendarLabel} · CMO: Dr. ${cmoLastName} · ${cleanHead}`,
        stage2PushbackByStance: {
          ACCOUNTABILITY: `"I get that you trust Dr. ${cmoLastName}'s long-term call, ${ownerFirst}—it's tough sitting out against ${oppLabel}, but let's lock in the rehab timeline below."`,
          MAKE_DEAL: `"Funding an accelerated recovery protocol with Dr. ${cmoLastName}'s team gives us the safest path back onto the field—confirm the medical budget below."`,
          EMPOWER: `"A strict snap-count pitch limit on Sunday is a fair middle ground if Friday's medical check clears—set the guardrails below."`,
          THREATEN: `"Pushing for clearance ahead of schedule carries real re-injury and union risk, ${ownerFirst}—confirm your directive below if you want to roll the dice."`,
        },
        choices: [
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '1. [Back Medical Staff]',
            statementText: `"I'm siding with Dr. ${cmoLastName}—we're not risking a season-ending setback for one game."`,
            previewEffectsLabel: '+10 CMO & Staff Trust · Protects Long-Term Health · -4 Player Morale',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Fund Extra Recovery Protocol]',
            statementText: `"I'll put $${recoveryCostM.toFixed(2)}M behind an accelerated recovery protocol with Dr. ${cmoLastName}'s staff to get you back faster and safer, ${npcFirstName}."`,
            previewEffectsLabel: `-$${recoveryCostM.toFixed(2)}M Cash · Speeds Recovery · +10 Morale · +8 Medical Trust`,
            cashCostM: recoveryCostM,
          },
          {
            id: 'EMPOWER',
            tagLabel: '3. [Limited Snap-Count Compromise]',
            statementText: `"If medical signs off Friday, ${npcFirstName}, you get a strict pitch count on Sunday—not a single snap over the limit."`,
            previewEffectsLabel: '+6 Player Morale · Balanced Re-Injury Risk · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Push for Clearance]',
            statementText: `"We need every weapon against ${oppLabel}, ${npcFirstName}—tell medical we're pushing for clearance if you can pass Friday's test."`,
            previewEffectsLabel: '+10 Short-Term Morale · High Re-Injury & Medical Pushback Risk',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'playing_time') {
      const playTimeOpening = isPlayerSpeaker
        ? `"${ownerFirst}, thanks for sitting down with me. I've been stacking clean reps all week in practice and I know I can spark this lineup against ${oppLabel}—I want a bigger share of the snaps instead of watching key drives from the sideline."`
        : `"${ownerFirst}, thanks for closing the door before practice. We have real snap-share friction heading into ${oppLabel}, and I want ownership aligned on whether we ride veteran experience or feed our younger legs more reps."`;
      return {
        topicId,
        topicBadgeLabel: `PLAYING TIME · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(playTimeOpening),
        contextAlertNote: `Depth Chart & Snaps • ${calendarLabel} · Next Opponent: ${oppLabel}`,
        stage2PushbackByStance: {
          EMPOWER: `"Hearing you back a bigger package for Sunday fires me up—let's lock in the exact role expectations below."`,
          MAKE_DEAL: `"Getting the coordinator in the room after practice so everyone sees the same package script makes total sense."`,
          ACCOUNTABILITY: `"Fair enough, ${ownerFirst}—put the practice benchmarks on the table and I'll let my tape earn every snap."`,
          THREATEN: `"Message received on the depth chart, ${ownerFirst}—I won't like sitting, but I hear where ownership stands."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Promise Package & Reps]',
            statementText: `"I'll talk to the coordinators, ${npcFirstName}—we're carving out a bigger package for you on Sunday against ${oppLabel}."`,
            previewEffectsLabel: '+12 Player Morale · +6 Trust · -3 HC Autonomy',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Loop in OC/DC Together]',
            statementText: `"Let's bring the coordinator into the room after practice, ${npcFirstName}, and map out the exact packages where you help us win."`,
            previewEffectsLabel: '+8 Alignment · +6 Chemistry · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Earn It in Practice]',
            statementText: `"Stack clean reps on the practice field this week, ${npcFirstName}, and let your film earn the extra snaps."`,
            previewEffectsLabel: '+6 HC Alignment · +4 Credibility · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Hold Firm on Depth Chart]',
            statementText: `"The coaches set the rotation off tape, ${npcFirstName}—accept your current role and stay ready when your number is called."`,
            previewEffectsLabel: '+8 Staff Authority · -8 Player Morale · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'contract_extension' || scenarioCat === 'staff_raise') {
      const incentiveM = Number(Math.max(0.5, Math.min(2.0, mc?.financialAskM || 1.0)).toFixed(2));
      const contractOpening = isPlayerSpeaker
        ? `"${ownerFirst}, I love playing for ${userTeam.city}, which is why I came straight to your office instead of letting my camp leak to insiders. I'm outplaying my current deal in ${calendarLabel}, and I want to know where ownership stands on an extension or performance bonus."`
        : `"${ownerFirst}, appreciate you closing the door. My room has produced all season and rival clubs are taking notice—I'd like to talk about a raise and long-term commitment here in ${userTeam.city}."`;
      return {
        topicId,
        topicBadgeLabel: `CONTRACT TALKS · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(contractOpening),
        contextAlertNote: `Contract & Payday Desk • ${calendarLabel} · Cap Space $${capSpace.toFixed(1)}M`,
        stage2PushbackByStance: {
          EMPOWER: `"Opening real extension talks with my camp shows ownership values what I bring every Sunday—let's outline the framework below."`,
          MAKE_DEAL: `"Tying $${incentiveM.toFixed(2)}M directly to on-field production is a bet I'll take every single time—confirm the incentive structure below."`,
          ACCOUNTABILITY: `"Deferring until the offseason means I'm carrying the injury risk this year, ${ownerFirst}, so I expect ownership to keep its word after the season."`,
          THREATEN: `"Drawing a hard line on my current deal tells me everything I need to know about how this front office operates—confirm your stance below."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Open Extension Talks]',
            statementText: `"You've earned a seat at the table, ${npcFirstName}—I'm instructing our GM to open extension talks with your camp."`,
            previewEffectsLabel: '+14 Morale · +10 Trust · Logs Extension Commitment',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Tie to Season Incentives]',
            statementText: `"Hit your production benchmarks down the stretch, ${npcFirstName}, and I'll authorize a $${incentiveM.toFixed(2)}M performance escalator."`,
            previewEffectsLabel: `-$${incentiveM.toFixed(2)}M Bonus Pool · +12 Morale · +8 Chemistry`,
            cashCostM: incentiveM,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Defer to Offseason]',
            statementText: `"Finish strong for us this season, ${npcFirstName}, and you'll be first in line when offseason contract talks open."`,
            previewEffectsLabel: '$0 Cash Now · +4 Cap Discipline · Logs Offseason Pledge',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Hold Firm on Current Deal]',
            statementText: `"You signed a binding contract, ${npcFirstName}—honor the deal on paper before asking ownership for another dollar."`,
            previewEffectsLabel: '+8 Cap Leverage · -10 Morale · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'trade_demand') {
      const tradeOpening = isPlayerSpeaker
        ? `"${ownerFirst}, I respect you enough to say this face-to-face instead of leaking to the media. I'm frustrated with where things are headed right now, and unless we have a real plan to contend with my role intact, I want you to consider moving me."`
        : `"${ownerFirst}, I wanted to address this roster friction behind closed doors before it hits the league wire. We need a clear stance from ownership on whether we're committing to this core or quietly gauging the trade market."`;
      return {
        topicId,
        topicBadgeLabel: `ROSTER & TRADE DESK · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(tradeOpening),
        contextAlertNote: `Roster & Trade Friction • ${calendarLabel} · ${cleanHead}`,
        stage2PushbackByStance: {
          EMPOWER: `"Hearing ownership commit to keeping me as part of the core means a lot—let's align on our roster direction below."`,
          MAKE_DEAL: `"Bringing the GM into the room so we lay out the exact plan together is the right move—confirm our terms below."`,
          ACCOUNTABILITY: `"If you're quietly gauging offers around the league, keep it professional and don't blindside my camp—confirm how we proceed below."`,
          THREATEN: `"Refusing to entertain a move while nothing changes on the field is going to linger in the locker room—confirm your stance below."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Commit to Keeping Him]',
            statementText: `"You're staying in ${userTeam.city}, ${npcFirstName}—you're part of our core and we're building to win with you right here."`,
            previewEffectsLabel: '+12 Player Morale · +6 Chemistry · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Involve the GM Today]',
            statementText: `"Let's bring the GM into this office today, ${npcFirstName}, so we lay out our roster plan and address your concerns directly."`,
            previewEffectsLabel: '+8 Front-Office Alignment · +6 Trust · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Quietly Gauge Market]',
            statementText: `"Keep this out of the press, ${npcFirstName}, and I'll have our GM quietly check what contenders are offering."`,
            previewEffectsLabel: '+6 Trade Flexibility · -3 Morale · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Hold Firm on Roster]',
            statementText: `"Trade demands don't run this front office, ${npcFirstName}—suit up and compete under your active contract."`,
            previewEffectsLabel: '+8 Owner Authority · -10 Player Morale · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'post_loss_coach') {
      return {
        topicId,
        topicBadgeLabel: `COACHING TALK · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, appreciate you giving me five minutes. ${excerpt || `I want to walk you through our tape corrections and adjustments for ${oppLabel} so our locker room responds on Sunday.`}"`
        ),
        contextAlertNote: `Coaching Talk • ${calendarLabel} · Next Opponent: ${oppLabel}`,
        stage2PushbackByStance: {
          EMPOWER: `"Thank you for trusting the coaching room, ${ownerFirst}. Confirm our autonomy below and we'll have the squad dialed in for ${oppLabel}."`,
          ACCOUNTABILITY: `"I own the tape—let's put the exact Q4 fixes and practice benchmarks on the table below."`,
          MAKE_DEAL: `"Getting both coordinators in lockstep before Thursday's walk-through sharpens every call against ${oppLabel}."`,
          THREATEN: `"Message received loud and clear, ${ownerFirst}—we know the standard heading into ${oppLabel}."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Back His Adjustments]',
            statementText: `"I trust your film work, ${npcFirstName}—get the room locked in for ${oppLabel}."`,
            previewEffectsLabel: '+14 Relationship · +10 Trust · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '2. [Press for Specific Changes]',
            statementText: `"Walk me through what failed on tape and how you're fixing it before ${oppLabel}."`,
            previewEffectsLabel: '+2 Scheme Precision · +4 Credibility · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '3. [Bring in the Coordinators]',
            statementText: `"I want you, the OC, and DC aligned on one clean script before Thursday's walk-through."`,
            previewEffectsLabel: '+12 Staff Cohesion · +8 Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Deliver a Firm Warning]',
            statementText: `"No excuses this week, ${npcFirstName}—ownership expects a response on Sunday against ${oppLabel}."`,
            previewEffectsLabel: 'High-Leverage Mandate · -10 Relationship · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'player_morale') {
      return {
        topicId,
        topicBadgeLabel: `LOCKER ROOM TALK · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, thanks for closing the door so we can talk straight. ${excerpt || `Things have been tense in the locker room this week and I want to make sure the guys are pulling together before we face ${oppLabel}.`}"`
        ),
        contextAlertNote: `Locker Room Talk • ${calendarLabel} · ${cleanHead}`,
        stage2PushbackByStance: {
          EMPOWER: `"Knowing ownership has my back makes all the difference in this locker room. Lock in our understanding below."`,
          MAKE_DEAL: `"Pulling the captains together resets the whole building before kickoff—confirm how we play it below."`,
          ACCOUNTABILITY: `"Fair enough, ${ownerFirst}—set clear benchmarks and I'll let my pads do the talking."`,
          THREATEN: `"I hear your warning loud and clear—confirm the discipline line below."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Back His Role Privately]',
            statementText: `"You're a key voice in this locker room, ${npcFirstName}—keep leading the guys into ${oppLabel}."`,
            previewEffectsLabel: '+12 Player Morale · +8 Chemistry · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Hold a Captains Meeting]',
            statementText: `"Let's gather the team captains after practice and make sure every unit is locked in together."`,
            previewEffectsLabel: '+10 Team Chemistry · +6 Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Set Clear Performance Goals]',
            statementText: `"Stack clean reps this week, ${npcFirstName}, and let production settle the debate."`,
            previewEffectsLabel: '+4 Credibility · +4 HC Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Draw a Firm Conduct Line]',
            statementText: `"Keep internal friction out of the locker room, ${npcFirstName}—team first, always."`,
            previewEffectsLabel: '+6 Owner Authority · -8 Morale · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'staff_conflict') {
      return {
        topicId,
        topicBadgeLabel: `STAFF ALIGNMENT · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, appreciate you bringing me in before this front-office tension spills downward. ${excerpt || `We need one clear chain of command so every department executes in sync during ${calendarLabel}.`}"`
        ),
        contextAlertNote: `Staff Alignment • ${calendarLabel} · ${cleanHead}`,
        stage2PushbackByStance: {
          EMPOWER: `"Backing my department's call settles the building immediately—confirm our mandate below."`,
          MAKE_DEAL: `"Sitting both leads down together locks in one shared script before the week gets away from us."`,
          ACCOUNTABILITY: `"Clear accountability benchmarks are all I ask for—put the targets on the desk below."`,
          THREATEN: `"Message received, ${ownerFirst}—we'll drop the turf politics and get back to winning."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Back His Department Lead]',
            statementText: `"You have my backing to make the final call here, ${npcFirstName}—move decisively."`,
            previewEffectsLabel: '+14 Relationship · +10 Trust · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Broker a Joint Protocol]',
            statementText: `"Let's pull both leads into one room today and align football ops with front-office priorities."`,
            previewEffectsLabel: '+12 Staff Cohesion · +8 Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Set Measurable Benchmarks]',
            statementText: `"Bring me clear results and disciplined execution across your department first, ${npcFirstName}."`,
            previewEffectsLabel: '+6 Credibility · +2 Precision · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [End Staff Friction Now]',
            statementText: `"Zero hallway politics on my watch, ${npcFirstName}—align immediately or seats change."`,
            previewEffectsLabel: 'High-Leverage Mandate · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    if (scenarioCat === 'media_crisis') {
      return {
        topicId,
        topicBadgeLabel: `MEDIA & PR BRIEFING · ${shortBadge}`,
        modalTitle: `${cleanHead} — ${npcDisplayName}`,
        openingDialogue: stripPositionPrefixesFromSpokenText(
          `"${ownerFirst}, glad we could get ahead of the microphones on this. ${excerpt || `Local talk radio and the beat writers are already circling—tell me how you want us to handle the message.`}"`
        ),
        contextAlertNote: `Media & PR Briefing • ${calendarLabel} · ${cleanHead}`,
        stage2PushbackByStance: {
          EMPOWER: `"Stepping out front with a unified message lets us control the narrative before Sunday."`,
          MAKE_DEAL: `"A joint statement with our PR desk keeps sponsors calm and the locker room shielded."`,
          ACCOUNTABILITY: `"Zero bulletin-board quotes—strictly football talk at the podium this week."`,
          THREATEN: `"Closing ranks and limiting extra interviews locks down the building immediately."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: '1. [Control the Message Publicly]',
            statementText: `"Get in front of the cameras with a confident, team-first message, ${npcFirstName}."`,
            previewEffectsLabel: '+6% Fan Pulse · +8 Relationship · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: '2. [Coordinate a Joint Statement]',
            statementText: `"Align with our communications desk today so ownership and football ops speak with one voice."`,
            previewEffectsLabel: '+5% Fan Pulse · +6 Alignment · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: '3. [Keep It Inside the Building]',
            statementText: `"Handle the real adjustments behind closed doors and starve the talk-radio noise."`,
            previewEffectsLabel: '+6 HC Focus · +4 Chemistry · Marks Resolved',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: '4. [Shut Down Media Access]',
            statementText: `"No side interviews this week, ${npcFirstName}—full bunker focus until after Sunday."`,
            previewEffectsLabel: '+6 Owner Authority · -5 Media Pulse · Marks Resolved',
            cashCostM: 0,
          },
        ],
      };
    }

    // Genuine Financial / Venue / City Hall / Boardroom Project (`budget_project`)
    const askM = Number(mc?.financialAskM || 0);
    const dealCostM = askM > 0 ? askM : isInboxContextual ? 0.25 : 0.4;
    const isBusinessFinanceBrief =
      String(mc?.sourceInboxId || '').startsWith('mail_weekly_finance_brief_') ||
      /\b(financial brief|revenue grade|treasury closeout)\b/i.test(`${cleanHead} ${rawNote}`);
    return {
      topicId,
      topicBadgeLabel: isBusinessFinanceBrief
        ? `BUSINESS & FINANCE BRIEFING · ${shortBadge}`
        : `CAPITAL BRIEFING · ${shortBadge}`,
      modalTitle: `${cleanHead} — ${npcDisplayName}`,
      openingDialogue: stripPositionPrefixesFromSpokenText(
        `"${ownerFirst}, thanks for reviewing this proposal with me during ${calendarLabel}. ${excerpt || `Our projections are ready on the desk—give me your ruling on budget and terms so we can move forward cleanly.`}"`
      ),
      contextAlertNote: `${noteLockLabel} • ${calendarLabel} · ${cleanHead}`,
      stage2PushbackByStance: {
        EMPOWER: `"With your green light, our department can execute immediately. Confirm the operational parameters below."`,
        MAKE_DEAL: `"Allocating $${dealCostM.toFixed(2)}M behind this initiative maximizes our upside right away. Lock in the final numbers below."`,
        ACCOUNTABILITY: `"Understood—we'll tighten vendor bids and hold the project to strict ROI benchmarks below."`,
        THREATEN: `"Message received on holding the cash line, ${ownerFirst}—lock in your ceiling below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Green-Light Recommended Plan]',
          statementText: `"Execute your recommended plan, ${npcFirstName}—you have ownership's full backing."`,
          previewEffectsLabel: '+14 Relationship · +10 Trust · Marks Resolved',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Authorize $${dealCostM.toFixed(2)}M Project Budget]`,
          statementText: `"I'm approving $${dealCostM.toFixed(2)}M to execute this at a championship standard, ${npcFirstName}."`,
          previewEffectsLabel: `-$${dealCostM.toFixed(2)}M Cash · +20 Relationship · +15 Trust · Marks Resolved`,
          cashCostM: dealCostM,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '3. [Demand Tighter ROI Proof]',
          statementText: `"Show me sharper ROI numbers before asking for additional capital, ${npcFirstName}."`,
          previewEffectsLabel: '+2 Precision · -5 Relationship · Marks Resolved',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Hold the Cash Line]',
          statementText: `"Work within your existing budget, ${npcFirstName}—ownership is protecting liquid reserves."`,
          previewEffectsLabel: 'Preserves Cash · Marks Resolved',
          cashCostM: 0,
        },
      ],
    };
  }

  // 0I. v7.5.5 DEDICATED PLAYER OFF-FIELD / CURFEW PR CRISIS 3-STAGE TREE (NEVER ROUTED TO CEO OR FACILITY!)
  if (topicId === 'PLAYER_PR_CRISIS_CURFEW') {
    const scandal = state.activeScandal;
    const matchedPlayer =
      state.roster.find((p) => p.id === target.entityId) ||
      (scandal
        ? state.roster.find(
            (p) => p.id === scandal.playerId || p.name === scandal.playerName
          )
        : undefined) ||
      state.roster[0];
    const pName = stripPositionPrefix(matchedPlayer?.name || scandal?.playerName || npcDisplayName);
    const pFirst = getNaturalFirstName(pName);
    const pPos = matchedPlayer?.pos || scandal?.playerPos || 'Player';
    const incidentDetail =
      scandal?.description ||
      mc?.summary ||
      `Viral clips involving ${pName} broke team curfew and triggered an urgent local media and sponsor firestorm.`;

    return {
      topicId: 'PLAYER_PR_CRISIS_CURFEW',
      topicBadgeLabel: `OFF-FIELD PR CRISIS · ${pPos.toUpperCase()} ${pName.toUpperCase()}`,
      modalTitle: `Off-Field PR & Curfew Crisis — ${pPos} ${pName}`,
      openingDialogue: `"${ownerFirst}, I know why you summoned me into your office. Breaking curfew and letting those clips blow up online was on me—emotions ran hot, and I put the locker room in a tough spot. Tell me how you want to handle the press and the team before kickoff."`,
      contextAlertNote: `PR & Curfew Crisis Lock • ${pPos} ${pName} · ${incidentDetail.slice(0, 140)}`,
      stage2PushbackByStance: {
        EMPOWER: `"I appreciate you standing behind me publicly, ${ownerFirst}. I'll keep my head down, lock in at practice, and prove it on Sunday—confirm our terms below."`,
        MAKE_DEAL: `"A joint apology statement and a community clinic takes the heat off our sponsors fast. Let's lock in the PR budget and conduct expectations below."`,
        ACCOUNTABILITY: `"I hear you—I'll pay the internal club fine and sign the strict curfew pact so this never happens again. Set the discipline terms below."`,
        THREATEN: `"Suspending me and threatening guarantees is harsh, ${ownerFirst}, and my agent is going to push back hard—confirm if you really want to go nuclear below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Shield Privately & Reset Room]',
          statementText: `"We're keeping this inside the building, ${pFirst}—I'm shielding you from the media pile-on, now repay that trust on Sunday."`,
          previewEffectsLabel: `+10 Player Morale · +4 Chemistry · -3% Fan Pulse · Resolves PR Crisis`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '2. [Joint Apology & $0.4M PR Push]',
          statementText: `"We get ahead of the story today, ${pFirst}—issue a joint apology and headline a $400K youth outreach event to calm sponsors and fans."`,
          previewEffectsLabel: `-$0.4M Cash · +5% Fan Pulse · +4 Mayor · Resolves PR Crisis`,
          cashCostM: 0.4,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '3. [Internal Fine & Curfew Pact]',
          statementText: `"Actions carry consequences, ${pFirst}. You're paying an internal club fine and signing a zero-tolerance curfew conduct pact."`,
          previewEffectsLabel: `+$0.25M Fine · +4 Commish · +6 HC Alignment · -6 Player Morale · Resolves PR Crisis`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Suspend 1 Game & Warn Agent]',
          statementText: `"No player is bigger than the crest, ${pFirst}. You're sitting out Sunday and your remaining conduct guarantees are on notice."`,
          previewEffectsLabel: `+6% Fan Pulse · +5 Commish · -16 Player Morale · Resolves PR Crisis`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 1. MAYOR_STADIUM_LEASE_AND_BONDS
  if (topicId === 'MAYOR_STADIUM_LEASE_AND_BONDS') {
    const leaseYrs =
      state.stadiumMasterPlan?.leaseYearsRemaining ?? state.stadium?.leaseYearsRemaining ?? 8;
    const condPct = state.stadium?.condition ?? 74;
    const stadiumName = state.stadium?.name || `${userTeam.city} Municipal Stadium`;
    const isSuburban = target.entityId.toUpperCase() === 'SUBURBAN_MAYOR';
    const yesVotes = (state.cityHall?.council || []).filter((c) => c.supportScore >= 55).length;

    return {
      topicId,
      topicBadgeLabel: 'STADIUM LEASE & MUNICIPAL BONDS',
      modalTitle: isSuburban
        ? `Suburban Dome Village & STAR-Bond Summit — ${npcDisplayName}`
        : `Stadium Lease & 50/50 Municipal Bond Summit — ${npcDisplayName}`,
      openingDialogue: isSuburban
        ? `"${ownerFirst}, with only ${leaseYrs} year(s) left on your stadium lease at ${stadiumName} (${condPct}% condition), our county is ready to fast-track a 250-acre Suburban Dome Village with STAR-bond infrastructure—zero league relocation fee and 100% owner-controlled retail revenue."`
        : `"${ownerFirst}, I've reviewed the engineering report on ${stadiumName}: ${condPct}% venue condition and ${leaseYrs} year(s) remaining on the municipal stadium lease. Downtown taxpayers want to keep the ${userTeam.city} ${userTeam.name} anchored here, but a 50/50 Municipal Stadium Bond split requires 4 of 7 Council votes (we currently hold ${yesVotes}/7). How are we structuring the stadium lease extension and bond package?"`,
      contextAlertNote: `Stadium Lease Topic Lock • ${stadiumName} (${condPct}% Condition · ${leaseYrs} Yr Lease Remaining · ${yesVotes}/7 Council Votes)`,
      stage2PushbackByStance: {
        EMPOWER: `"I appreciate your commitment to keeping the ${userTeam.city} ${userTeam.name} downtown, ${ownerFirst}. Before I put a 50/50 Municipal Stadium Bond referendum on the docket, dial in the exact Public Bond share, Tax Abatement window, and community turf grant below."`,
        ACCOUNTABILITY: `"Look, City Hall didn't let ${stadiumName} drop to ${condPct}% overnight, and voters remember every dollar of public stadium debt. Show me a concrete private-public split on the slider desk that won't blow up our municipal bond rating."`,
        MAKE_DEAL: `"Now we're talking real stadium finance. Lock in the Public Stadium Bond share, the property tax abatement term, and the civic infrastructure commitment below so I can whip the swing council seats for your new stadium lease."`,
        THREATEN: `"Floating a Suburban Dome Village or out-of-state relocation study while ${leaseYrs} years remain on the stadium lease will ignite a firestorm at City Hall. Put your actual bond terms on the table—let's see if you're bluffing."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Commit to Downtown Anchor & 50/50 Stadium Bond Partnership]',
          statementText: `"We want ${stadiumName} upgraded right here in ${userTeam.city}—pair a 25-year stadium lease renewal with a clean 50/50 Municipal Stadium Bond package."`,
          previewEffectsLabel: '+10 Mayor & Council Support · Strengthens Downtown Bond Coalition',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Cite Venue Condition & Demand Municipal Maintenance Parity]',
          statementText: `"At ${condPct}% condition with ${leaseYrs} years left on the lease, the city has to honor its infrastructure and transit obligations for ${stadiumName}."`,
          previewEffectsLabel: '+6 Stadium Bond Leverage · -4 Political Warmth',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '3. [Co-Fund $0.75M Stadium District Transit & Youth Complex Bond Sweetener]',
          statementText: `"I'll put $750K upfront into the ${userTeam.city} Stadium District transit corridor today if you fast-track our 50/50 Municipal Bond vote."`,
          previewEffectsLabel: '-$0.75M Owner Cash · +16 Council Support (Flips Swing Stadium Vote!)',
          cashCostM: 0.75,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Leverage Suburban Dome Village & Relocation Lease Exit]',
          statementText: `"If City Hall stalls our stadium bond vote with ${leaseYrs} years left on the lease, we're signing the Suburban Dome Village option 20 minutes outside downtown."`,
          previewEffectsLabel: '+14 Coerced Stadium Bond Leverage · -5% Local Fan Pulse',
          cashCostM: 0,
        },
      ],
    };
  }

  // 2. CEO_STADIUM_NAMING_RIGHTS
  if (topicId === 'CEO_STADIUM_NAMING_RIGHTS') {
    const activeDeal = state.namingRights?.activeStadiumDeal;
    const matchedOffer =
      state.namingRights?.availableOffers?.find((o) => o.id === target.entityId) ||
      state.namingRights?.availableOffers?.find((o) => o.assetType === 'STADIUM_MARQUEE') ||
      state.namingRights?.availableOffers?.[0];
    const sponsorName =
      String(ctx.sponsorName || '') ||
      activeDeal?.companyName ||
      matchedOffer?.companyName ||
      'Apex Global Holdings';
    const offerM =
      Number(ctx.annualCashM) ||
      activeDeal?.annualCashM ||
      matchedOffer?.annualCashM ||
      24.5;
    const jerseyOpen =
      !state.namingRights?.activeTrainingPatchDeal && !state.namingRights?.activeGameDayPatchDeal;

    return {
      topicId,
      topicBadgeLabel: 'STADIUM NAMING RIGHTS & SPONSOR BIDS',
      modalTitle: `Stadium Naming Rights & Jersey Patch Desk — ${npcDisplayName}`,
      openingDialogue: activeDeal
        ? `"Managing Partner, our active Stadium Naming Rights partnership with ${activeDeal.companyName} (${activeDeal.brandPrefix}) is delivering $${activeDeal.annualCashM.toFixed(1)}M/yr in unshared Bucket-3 cash. ${jerseyOpen ? 'Our Training & Game-Day Jersey Patch inventory is still open—signing a corporate patch deal adds another $10M–$28M/yr with zero cap hit.' : 'Both our stadium marquee and jersey patch assets are locked in and driving our Forbes valuation.'}"`
        : `"Managing Partner, ${state.stadium.name} is leaving massive unshared Bucket-3 cash on the table without a Stadium Naming Rights deal! Our lead corporate bid right now is ${sponsorName} at $${offerM.toFixed(1)}M/yr${matchedOffer ? ` over ${matchedOffer.totalYears} years (+$${matchedOffer.forbesBrandEquityBonusM}M Forbes Brand Equity)` : ''}, alongside open Jersey Patch ad slots. Should we counter-bid ${sponsorName} higher or close the marquee deal today?"`,
      contextAlertNote: `Naming Rights Lock • Lead Sponsor: ${sponsorName} ($${offerM.toFixed(1)}M/yr Unshared Cash) · ${jerseyOpen ? 'Jersey Patch Slot Vacant' : 'Patch Active'}`,
      stage2PushbackByStance: {
        EMPOWER: `"With your backing on the marquee valuation, I can press ${sponsorName} to lift their $${offerM.toFixed(1)}M/yr Naming Rights bid and bundle our Practice Jersey Patch inventory. Dial in the executive autonomy and deal-closing bonus below."`,
        ACCOUNTABILITY: `"Fair point—${sponsorName} and our competing corporate bidders are dragging their feet. Give me authority to set a 48-hour exclusivity deadline on the $${offerM.toFixed(1)}M/yr Naming Rights package."`,
        MAKE_DEAL: `"Hosting ${sponsorName}'s board in the 50-yard-line Founder's Suite almost always adds +$2M–$3M/yr to a Naming Rights or Jersey Patch contract. Set our budget terms on the desk below."`,
        THREATEN: `"If we play hardball with ${sponsorName}, we risk losing the $${offerM.toFixed(1)}M/yr marquee anchor—unless we pit a rival sector bidder against them right now."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Authorize Aggressive Counter-Bid on ${sponsorName} ($${offerM.toFixed(1)}M/yr)]`,
          statementText: `"Push ${sponsorName} above $${(offerM + 2.5).toFixed(1)}M/yr for ${state.stadium.name} Naming Rights and bundle our Jersey Patch rights."`,
          previewEffectsLabel: '+14 Relationship · +$1.5M–$2.5M/yr Naming Rights Leverage',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Set 48-Hour Deadline on Naming Rights & Jersey Patch Offers]',
          statementText: `"No more stalled decks—tell ${sponsorName} and every corporate bidder they have 48 hours to submit best-and-final Naming Rights numbers."`,
          previewEffectsLabel: '+8% Corporate Execution · -5 Relationship',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `3. [Fund $0.50M Founder's Suite Pitch Gala for ${sponsorName}]`,
          statementText: `"Here's $500K for a VIP Founder's Suite hospitality gala—close ${sponsorName} on a record Naming Rights & Jersey Patch package."`,
          previewEffectsLabel: '-$0.50M Owner Cash · +20 Relationship · +$3.0M/yr Offer Sweetener',
          cashCostM: 0.5,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Threaten Sector Rival Auction for Stadium Marquee]',
          statementText: `"Tell ${sponsorName} we'll hand the stadium roof and jersey patch to their biggest competitor if they don't raise their $${offerM.toFixed(1)}M/yr offer."`,
          previewEffectsLabel: 'High-Leverage Naming Rights Roll (+$3.5M/yr or Walkout Risk)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 3. HC_CHAMPIONSHIP_VICTORY_LAP
  if (topicId === 'HC_CHAMPIONSHIP_VICTORY_LAP') {
    const summary = state.lastSeasonSummary;
    const champYear = summary?.year || (state.phase === 'Offseason' ? state.seasonYear - 1 : state.seasonYear);
    const champOpp = summary?.championshipOpponent || 'our Gridiron Bowl opponent';
    const finalScore = summary?.finalScore || '31-24';
    const mvpName = summary?.mvpName || state.roster[0]?.name || 'our franchise leader';

    return {
      topicId,
      topicBadgeLabel: 'REIGNING GRIDIRON BOWL CHAMPIONS',
      modalTitle: `Championship Victory Lap & Repeat Strategy — ${npcDisplayName}`,
      openingDialogue: `"Managing Partner—WE DID IT! Bringing the ${champYear} Gridiron Bowl trophy home to ${userTeam.city} (${finalScore} over ${champOpp}, with ${mvpName} shining on the biggest stage) is a moment this city will never forget! The Championship Parade route is packed, the banner is going up, and rival owners are already trying to poach our coordinators. Let's lock in our staff retention plan and build a dynasty to repeat!"`,
      contextAlertNote: `Reigning ${champYear} Gridiron Bowl Champions (${finalScore} vs. ${champOpp}) • Parade, Ring Ceremony & Coordinator Poaching Defense Active`,
      stage2PushbackByStance: {
        EMPOWER: `"You gave this coaching staff everything we needed to hoist the Gridiron Bowl trophy! To defend our championship banner and fend off rival poaching interviews, lock in our coordinator autonomy and retention pool below."`,
        ACCOUNTABILITY: `"Zero championship hangover in this building, Boss—I promise you that. The minute the Championship Parade wraps, we're back on tape installing counters so nobody knocks us off the throne."`,
        MAKE_DEAL: `"Championship staffs always get raided on Black Monday. Set the retention raises and analytics budget below so we keep our Gridiron Bowl core intact for a back-to-back run."`,
        THREATEN: `"Whoa—we just won the Gridiron Bowl for ${userTeam.city}! I'm hungry to repeat too, Boss, so let's keep the championship chemistry unified while we lock down our staff terms."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Celebrate Gridiron Bowl Banner & Back Coordinator Retention]',
          statementText: `"Enjoy every second of the Championship Parade, ${npcDisplayName}—you earned full backing to keep our title staff together and run it back!"`,
          previewEffectsLabel: '+18 Coach Relationship · +15 Trust · +5% Championship Chemistry',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Guard Against Championship Hangover & Target Back-to-Back Title]',
          statementText: `"We'll raise the banner proudly, ${npcDisplayName}, then every team in the NFU has a bullseye on us—keep the locker room hungry to repeat."`,
          previewEffectsLabel: '+3 Scheme Focus · Protects Against Post-Title Complacency',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '3. [Authorize $0.75M Championship Ring & Coordinator Retention Bonus]',
          statementText: `"I'm putting $750K into our staff championship retention bonus pool right now—block the rival poachers and keep this dynasty humming."`,
          previewEffectsLabel: '-$0.75M Owner Cash · +24 Relationship · +15 Trust · +1 Staff OVR',
          cashCostM: 0.75,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Set Dynasty Standard: Repeat or Shake Up Coordinators]',
          statementText: `"One ring is great, ${npcDisplayName}, but this franchise expects a dynasty. Keep the coordinators sharp or we won't hesitate to upgrade."`,
          previewEffectsLabel: 'High-Expectation Dynasty Pressure (+2 Scheme or -15 Relationship)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 4. HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL
  if (topicId === 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL') {
    const stageBriefings: Record<number, string> = {
      1: `With ${stageName} underway, we need to evaluate our 35-man coaching staff on Black Monday, guard rising coordinators from rival poaching, and decide whether to fill any coordinator vacancies from the Free Agent Staff Market.`,
      2: `We're in ${stageName} with ${(state.expiringContractsPool || []).length} expiring contracts on the board and $${capSpace.toFixed(1)}M in cap space. Tell me which core starters we're locking up with extensions or the Franchise Tag before free agency opens.`,
      3: `The ${stageName} is rolling—our position coaches just finished grading 40-yard dash times and medical checks. Let's align our offensive and defensive scheme fits before locking in our Top-30 Pre-Draft Visits.`,
      4: `${stageName} is open and we have $${capSpace.toFixed(1)}M in cap room to attack our biggest roster holes. Give me the green light on scheme-fit veterans so our starting 22 is championship-ready.`,
      5: `Draft War Room week is here (${stageName})! My coordinators and I have our scheme-fit draft board ranked—tell me whether we're trading up for a blue-chip cornerstone or stockpiling trench depth.`,
      6: `Pads are popping in ${stageName}! We have ${state.roster.length} players competing in Training Camp position battles and Apex Performance Lab drills before we trim down to the final 53-man active roster.`,
    };

    return {
      topicId,
      topicBadgeLabel: `OFFSEASON · ${stageName.toUpperCase()}`,
      modalTitle: `Offseason Blueprint (${stageName}) — ${npcDisplayName}`,
      openingDialogue: `"Good to sit down in the ${state.seasonYear} Offseason, Managing Partner. ${stageBriefings[stageNum] || stageBriefings[1]}"`,
      contextAlertNote: `Offseason Stage ${stageNum}/6 Lock • ${stageName} · Active Roster ${state.roster.length}/90 · Cap Space $${capSpace.toFixed(1)}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Appreciate the offseason alignment, Boss. To execute our plan across ${stageName}, lock in our scheme autonomy, assistant coaching budget, and development priorities below."`,
        ACCOUNTABILITY: `"I hear you—no wasted days in ${stageName}. Give my staff the scheme autonomy and analytics support below and we'll enter Week 1 miles ahead of the division."`,
        MAKE_DEAL: `"Investing in our offseason staff and scheme installation right now pays dividends all autumn. Set the retention and resource terms on the desk below."`,
        THREATEN: `"Putting the staff on notice during ${stageName} sets a tense tone before camp even opens. Back up the expectations with clear roster and coaching resources below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Back Coach's ${stageName.split(':')[0]} Scheme & Roster Priorities]`,
          statementText: `"You and the GM have my full support across ${stageName}, ${npcDisplayName}—build the exact scheme-fit roster you need."`,
          previewEffectsLabel: '+14 Relationship · +10 Trust · +1 Teaching Rating',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Demand Sharper Offseason Scheme Installation & Staff Accountability]',
          statementText: `"This offseason is about closing the gap on the contenders—I want measurable OVR and scheme-fit jumps before Week 1."`,
          previewEffectsLabel: '+2 Scheme Adaptation · -6 Relationship',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '3. [Fund $0.40M Offseason Analytics & Coaching Clinic Budget]',
          statementText: `"I'm approving $400K for offseason scheme clinics and Dev Lab tape tools—make sure every position room levels up."`,
          previewEffectsLabel: '-$0.40M Owner Cash · +20 Relationship · +15 Trust · +1 Staff OVR',
          cashCostM: 0.4,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Issue Offseason Playoff-or-Bust Mandate]',
          statementText: `"We're investing heavily this offseason, ${npcDisplayName}. Anything short of a deep playoff run next year puts every coaching seat under review."`,
          previewEffectsLabel: 'High-Stakes Mandate (+2 Scheme or -20 Relationship Rift)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 5. HC_POST_LOSS_OR_GAMEPLAN (Regular Season / Playoffs only)
  if (topicId === 'HC_POST_LOSS_OR_GAMEPLAN') {
    const playoffGame =
      state.phase === 'Playoffs'
        ? (state.playoffs?.games || []).find(
            (g) => !g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
          )
        : undefined;
    const nextWeekGames = state.phase === 'Regular Season' ? state.schedule?.[state.week - 1] || [] : [];
    const nextGame =
      playoffGame ||
      nextWeekGames.find(
        (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
      );
    const nextOppId = nextGame
      ? nextGame.homeId === state.userTeamId
        ? nextGame.awayId
        : nextGame.homeId
      : null;
    const nextOpp = nextOppId ? state.owners.find((o) => o.id === nextOppId) : null;
    const oppLabel = nextOpp ? `${nextOpp.city} ${nextOpp.name}` : 'our upcoming opponent';

    const playedGames = (state.schedule || [])
      .flat()
      .filter((g) => g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId));
    const lastGame = playedGames[playedGames.length - 1];
    const lostLast = Boolean(
      lastGame &&
        ((lastGame.homeId === state.userTeamId && (lastGame.homeScore ?? 0) < (lastGame.awayScore ?? 0)) ||
          (lastGame.awayId === state.userTeamId && (lastGame.awayScore ?? 0) < (lastGame.homeScore ?? 0)))
    );

    const isPostLossTrigger =
      lostLast || /tough loss|5 minutes|five minutes|post-loss/i.test(mc?.headline || '');

    const periodTag = state.phase === 'Playoffs' ? playoffRoundLabel : `Week ${state.week}`;
    return {
      topicId,
      topicBadgeLabel: isPostLossTrigger
        ? `${periodTag.toUpperCase()} POST-LOSS FILM AUDIT`
        : `${periodTag.toUpperCase()} GAMEPLAN & PRACTICE PREP`,
      modalTitle: isPostLossTrigger
        ? `Post-Loss Accountability & ${periodTag} Adjustments — ${npcDisplayName}`
        : `${periodTag} Matchup Gameplan vs. ${oppLabel} — ${npcDisplayName}`,
      openingDialogue: isPostLossTrigger
        ? `"${ownerGreeting}, appreciate you giving me five minutes after last week's loss. We watched the All-22 at dawn and isolated where our protection and 4th-quarter coverage broke down. I want to walk you through our adjustments for ${oppLabel} and tighten the Mon–Fri practice script before Sunday."`
        : `"${ownerGreeting}, appreciate you making time as we install our ${calendarLabel} gameplan for ${oppLabel}. Our starters are dialed into the Mon–Fri practice script—I want to align with you on how aggressively we attack on Sunday."`,
      contextAlertNote: `${calendarLabel} • Preparing for ${oppLabel} · Team Record ${userTeam.wins}-${userTeam.losses}`,
      stage2PushbackByStance: {
        EMPOWER: `"Thank you for backing the coaching room ahead of ${oppLabel}, ${ownerGreeting}. Confirm our play-calling autonomy below and we'll get the squad locked in."`,
        ACCOUNTABILITY: `"Fair question—every coach in this building feels the urgency after watching Q4 on tape. Let's put the exact adjustments and accountability benchmarks on the table below."`,
        MAKE_DEAL: `"Pulling the OC and DC into one room before Thursday gets all three phases on the exact same script for ${oppLabel}. Confirm our coordination mandate below."`,
        THREATEN: `"Message received loud and clear, ${ownerGreeting}—no excuses heading into ${oppLabel}. Put your expectations on the board below."`,
      },
      choices: isPostLossTrigger
        ? [
            {
              id: 'EMPOWER',
              tagLabel: '1. [Back His Adjustments]',
              statementText: `"I trust your film work, ${npcDisplayName}—get the room locked in for ${oppLabel}."`,
              previewEffectsLabel: '+14 Owner Relationship · +10 Trust · +1 Teaching Rating',
              cashCostM: 0,
            },
            {
              id: 'ACCOUNTABILITY',
              tagLabel: '2. [Press for Specific Changes]',
              statementText: `"Walk me through what failed in Q4 and how you're fixing it before ${oppLabel}."`,
              previewEffectsLabel: '+2 Scheme Adaptation · +4 Credibility · -4 Relationship',
              cashCostM: 0,
            },
            {
              id: 'MAKE_DEAL',
              tagLabel: '3. [Bring in the Coordinators]',
              statementText: `"I want you, the OC, and DC aligned on one script before Thursday."`,
              previewEffectsLabel: '+12 Staff Cohesion · +8 Coach Alignment · +1 Teaching',
              cashCostM: 0,
            },
            {
              id: 'THREATEN',
              tagLabel: '4. [Deliver a Firm Warning]',
              statementText: `"No excuses this week, ${npcDisplayName}—ownership expects a response on Sunday against ${oppLabel}."`,
              previewEffectsLabel: 'High-Leverage Hot-Seat Roll (+2 Rating Surge or -24 Rift)',
              cashCostM: 0,
            },
          ]
        : [
            {
              id: 'EMPOWER',
              tagLabel: '1. [Back His Gameplan]',
              statementText: `"Trust your adjustments, ${npcDisplayName}—you have full play-calling authority against ${oppLabel}."`,
              previewEffectsLabel: '+14 Owner Relationship · +10 Trust · +1 Teaching Rating',
              cashCostM: 0,
            },
            {
              id: 'ACCOUNTABILITY',
              tagLabel: '2. [Press for Red-Zone Polish]',
              statementText: `"No blown coverages or stalled red-zone drives against ${oppLabel}, ${npcDisplayName}."`,
              previewEffectsLabel: '+2 Scheme Adaptation · -6 Owner Relationship',
              cashCostM: 0,
            },
            {
              id: 'MAKE_DEAL',
              tagLabel: '3. [Bring in the Coordinators]',
              statementText: `"Pull the OC and DC into film study tonight so all three phases run off one script for ${oppLabel}."`,
              previewEffectsLabel: '+12 Staff Cohesion · +8 Alignment · +1 Teaching',
              cashCostM: 0,
            },
            {
              id: 'THREATEN',
              tagLabel: '4. [Deliver a Firm Warning]',
              statementText: `"No flat starts this week, ${npcDisplayName}—ownership expects a sharp response against ${oppLabel}."`,
              previewEffectsLabel: 'High-Leverage Hot-Seat Roll (+2 Rating Surge or -24 Rift)',
              cashCostM: 0,
            },
          ],
    };
  }

  // 6. GM_DRAFT_PROSPECT_PITCH
  if (topicId === 'GM_DRAFT_PROSPECT_PITCH') {
    const topSleeper =
      [...(state.customDraftClass || [])].sort(
        (a, b) => (b.pot - b.ovr) * 2 + b.pot - ((a.pot - a.ovr) * 2 + a.pot)
      )[0];
    const pName = String(ctx.prospectName || (topSleeper ? `${topSleeper.pos} ${topSleeper.name}` : 'our top sleeper prospect'));
    const pCollege = String(ctx.prospectCollege || topSleeper?.college || 'State');
    const pPot = Number(ctx.prospectPot) || topSleeper?.pot || 90;

    return {
      topicId,
      topicBadgeLabel: 'DRAFT WAR ROOM & PROSPECT PITCH',
      modalTitle: `Draft Prospect War Room Pitch (${pName}) — ${npcDisplayName}`,
      openingDialogue: `"Managing Partner, my area scouts and I are pounding the table for ${pName} out of ${pCollege} (${pPot} POT ceiling). His All-22 film and Combine GPS metrics blow the rest of the class away—if we lock in a Top-30 Visit or authorize a draft-day trade-up package, we can land a decade-long cornerstone!"`,
      contextAlertNote: `Draft Prospect Lock • Target: ${pName} (${pCollege} · ${pPot} POT) · Draft Picks Held: ${(state.draftPicks || []).length}`,
      stage2PushbackByStance: {
        EMPOWER: `"Glad you see the upside on ${pName}! Give our scouting department autonomy to package a mid-round pick if ${pName} starts climbing past our slot."`,
        ACCOUNTABILITY: `"I'll stake my evaluation grade on ${pName}'s tape, Boss. Let's run a full Top-30 medical and private workout check—set our scouting budget and autonomy below."`,
        MAKE_DEAL: `"Funding an expanded private workout and pro-day scouting blitz for ${pName} gives us total conviction before we turn in the draft card."`,
        THREATEN: `"If you want to overrule the scouting board on ${pName}, it's your franchise—but don't say I didn't warn you when a division rival drafts a future All-Union star."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Green-Light ${pName} as Priority Draft Board Target]`,
          statementText: `"Put ${pName} at the top of our draft board, ${npcDisplayName}—you have authority to pursue him aggressively."`,
          previewEffectsLabel: '+14 GM Relationship · +10 Trust · Locks Draft Conviction',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `2. [Demand Full Top-30 Medical & Character Red-Flag Audit on ${pName}]`,
          statementText: `"Before we burn a premium pick on ${pName}, verify every MRI scan, interview, and scheme-fit metric."`,
          previewEffectsLabel: '+2 Scouting Precision · -5 GM Relationship',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `3. [Fund $0.40M Private Pro-Day & Top-30 Jet Visit for ${pName}]`,
          statementText: `"Charter the team jet ($400K) to bring ${pName} in for a private chalk-talk session with our coaches today."`,
          previewEffectsLabel: '-$0.40M Cash · +20 GM Relationship · +15 Trust',
          cashCostM: 0.4,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Warn GM: Miss on This Draft Class and Scouting Dept Gets Overhauled]',
          statementText: `"We can't afford another first-round bust, ${npcDisplayName}. Hit on ${pName} and this draft class or we're cleaning house."`,
          previewEffectsLabel: 'High-Pressure Front Office Roll (+2 GM Rating or -22 Rift)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 7. GM_FREE_AGENCY_CAP_FLOOR
  if (topicId === 'GM_FREE_AGENCY_CAP_FLOOR') {
    const floorGap = Number(Math.max(0, cbaFloor89 - activeCap).toFixed(1));
    const expCount = (state.expiringContractsPool || []).length;

    return {
      topicId,
      topicBadgeLabel: 'FREE AGENCY, CAP SPACE & 89% FLOOR',
      modalTitle: `Cap Sheet, Free Agency & 89% CBA Floor Strategy — ${npcDisplayName}`,
      openingDialogue: `"Managing Partner, here is our live CBA cap ledger: $${activeCap.toFixed(1)}M active cap used, $${capSpace.toFixed(1)}M open cap space${floorGap > 0 ? ` ($${floorGap.toFixed(1)}M below the mandatory 89% NFPG Cash Floor of $${cbaFloor89.toFixed(1)}M)` : ` (89% Cash Floor of $${cbaFloor89.toFixed(1)}M COMPLIANT)`}, and ${expCount} expiring contracts pending. Should we spend aggressively in Wave-1 Free Agent Frenzy or preserve rollover cap room?"`,
      contextAlertNote: `Cap & FA Lock • Cap Space $${capSpace.toFixed(1)}M · 89% Floor $${cbaFloor89.toFixed(1)}M · ${expCount} Expiring Contracts`,
      stage2PushbackByStance: {
        EMPOWER: `"With your green light on our $${capSpace.toFixed(1)}M cap budget, I'll structure front-loaded guarantees that satisfy the 89% CBA Cash Floor without creating dead-cap traps in Year 3."`,
        ACCOUNTABILITY: `"Noted—strict contract discipline. Dial in my personnel autonomy and analytics budget below so we only pay market-value deals."`,
        MAKE_DEAL: `"Backing our Free Agent Frenzy pitch with signing-bonus cash liquidity gives us an immediate edge over cash-strapped rival owners."`,
        THREATEN: `"If you squeeze our cap flexibility while demanding an instant contender, we'll lose bidding wars on Day 1 of Free Agent Frenzy."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Authorize Aggressive Wave-1 Free Agency & Core Re-Signing]',
          statementText: `"Use our $${capSpace.toFixed(1)}M cap room decisively, ${npcDisplayName}—lock up our core starters and attack our biggest Free Agency need."`,
          previewEffectsLabel: '+14 GM Relationship · +10 Trust · Aligns 89% Cap Floor Plan',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Enforce Cap Discipline & Avoid Dead-Cap Traps]',
          statementText: `"Hit the 89% CBA Cash Floor smartly without overpaying declining veterans or bloating future dead cap."`,
          previewEffectsLabel: '+2 Cap Management Precision · -5 Relationship',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '3. [Pre-Fund $0.50M Free Agent Recruiting & Escrow Pitch Budget]',
          statementText: `"Here's $500K for VIP free-agent recruiting visits—beat rival bidders on our top Wave-1 target."`,
          previewEffectsLabel: '-$0.50M Owner Cash · +20 GM Relationship · +15 Trust',
          cashCostM: 0.5,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Put GM on Notice Over Cap Health & Roster Construction]',
          statementText: `"Fix our cap sheet and roster balance this offseason, ${npcDisplayName}, or I'll bring in a new General Manager."`,
          previewEffectsLabel: 'High-Leverage GM Roll (+2 Rating or -22 Rift)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 8. PLAYER_EXTENSION_OR_ROLE
  if (topicId === 'PLAYER_EXTENSION_OR_ROLE') {
    const p =
      state.roster.find((pl) => pl.id === target.entityId) ||
      (state.practiceSquad || []).find((pl) => pl.id === target.entityId) ||
      (state.expiringContractsPool || []).find((e) => e.player.id === target.entityId)?.player ||
      state.roster[0];
    const { depthStringLabel, capHitM, agentName, playstyleLabel } = resolvePlayerRpgDossierStats(
      state,
      p,
      ctx as Record<string, unknown>
    );
    const champBonus = isUserReigningChampion(state);
    const roleSnippet = champBonus
      ? `Winning the Gridiron Bowl with ${userTeam.city} proved what ${p.pos} ${p.name} brings as your ${depthStringLabel} (${playstyleLabel} · ${p.ovr} OVR · $${capHitM.toFixed(1)}M cap hit · ${p.yearsLeft} yr left)—my Super-Agent (${agentName}) and I want an extension that matches my role for the repeat run.`
      : p.yearsLeft <= 1
      ? `As ${p.pos} ${p.name} (${p.ovr} OVR · ${playstyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit · ${p.yearsLeft} yr left), I'm entering a critical contract year. Before my Super-Agent (${agentName}) takes me to open Free Agency, I wanted to talk directly with ownership.`
      : `As ${p.pos} ${p.name} (${p.ovr} OVR · ${playstyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit · ${p.yearsLeft} yrs left), my Super-Agent (${agentName}) and I want clarity on my snap share and long-term future with the ${userTeam.city} ${userTeam.name}.`;

    return {
      topicId,
      topicBadgeLabel: `${depthStringLabel.toUpperCase()} · ${playstyleLabel.toUpperCase()} · $${capHitM.toFixed(1)}M CAP HIT`,
      modalTitle: `Contract Extension & Role Meeting — ${p.pos} ${p.name} (${depthStringLabel})`,
      openingDialogue: `"Managing Partner, thanks for pulling me into your office. ${roleSnippet}"`,
      contextAlertNote: `Player Role & Contract Lock • ${p.pos} ${p.name} (${depthStringLabel} · ${playstyleLabel} · ${p.ovr} OVR · $${capHitM.toFixed(1)}M Cap Hit · Agent: ${agentName})`,
      stage2PushbackByStance: {
        EMPOWER: `"Respect goes both ways, Boss—if I'm a cornerstone on this depth chart, lock in my snap/target share and extension benchmark on the slider desk right now."`,
        ACCOUNTABILITY: `"I never shy away from competition or Apex Performance Lab work. Put a clear performance bonus and development plan on the table and watch me earn every dime."`,
        MAKE_DEAL: `"Let's talk real numbers with ${agentName}—set my weekly role guarantee, restructure/extension bonus escrow, and target APY below so we can shake hands today."`,
        THREATEN: `"If we can't agree on my depth chart role or $${capHitM.toFixed(1)}M contract value, grant me permission to seek a trade on the Trade Block with ${agentName}."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Promote / Adjust Snap Share — Lock ${p.name}'s Featured Depth Chart Role]`,
          statementText: `"You're a pillar of our depth chart, ${p.name}—we're adjusting your snap share upward and backing your starting role."`,
          previewEffectsLabel: '+10 Morale · +14 Relationship · +8 XP Boost',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [Restructure / Extend Contract — $0.50M Loyalty Escrow w/ ${agentName}]`,
          statementText: `"I'm authorizing a $500K immediate loyalty bonus right now as good faith while we restructure or extend your $${capHitM.toFixed(1)}M contract with ${agentName}."`,
          previewEffectsLabel: '-$0.50M Owner Cash · +14 Morale · +18 Relationship',
          cashCostM: 0.5,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [🔬 Assign to Apex Performance Lab — Sharpen ${playstyleLabel} & Coordinator Scheme Fit]`,
          statementText: `"Earn every snap on the depth chart and attack the Apex Performance Lab first, ${p.name}, and the extension numbers will take care of themselves."`,
          previewEffectsLabel: '+3 Scheme Fit · +12 Apex Performance Lab XP · -2 Morale',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [Grant Trade / Shop on Trade Block — Hold Firm on Cap Structure]`,
          statementText: `"Nobody is bigger than the salary cap, ${p.name}. Play out your deal or I'll grant permission to shop you on the Trade Block."`,
          previewEffectsLabel: 'Places on Trade Block / High-Leverage Contract Standoff Roll',
          cashCostM: 0,
        },
      ],
    };
  }

  if (topicId === 'BOARDROOM_RESOLUTION_WHIP') {
    const ownerDisplayName =
      state.ownerProfile?.ownerName || userTeam.ownerName || 'Owner';
    const resTitle =
      String(target.contextPayload?.resolutionTitle || 'NFU Annual Owners Meetings Resolution');
    const whipDirection =
      String(target.contextPayload?.whipDirection || 'WHIP_YES') === 'BLOCK_NO'
        ? 'NO Blockade'
        : '24-Vote YES Supermajority';
    const rivalTeam = state.owners.find((o) => o.id === target.entityId);
    const rivalTeamLabel = rivalTeam ? `${rivalTeam.city} ${rivalTeam.name} (${rivalTeam.abbr})` : 'Swing Bloc';
    const currentYes = Number(target.contextPayload?.projectedYes || 21);
    return {
      topicId,
      topicBadgeLabel: 'PALM BEACH OWNERS MEETINGS · BACKROOM VOTE WHIP',
      modalTitle: `Palm Beach Backroom Whip — ${npcDisplayName} (${rivalTeamLabel})`,
      openingDialogue: `"Pull up a chair on the Breakers terrace, ${ownerDisplayName}. Commissioner Arthur Vance's roll call on '${resTitle}' is sitting right around ${currentYes} of 32 votes. My swing bloc hasn't committed yet—give me a real reason to flip our votes toward your ${whipDirection}."`,
      contextAlertNote: `Active Summit Docket: ${resTitle} · Requires 24/32 Supermajority · Target: Flip ${npcDisplayName}'s Swing Bloc (+2 Votes)`,
      stage2PushbackByStance: {
        EMPOWER: `"You're pitching the long-term franchise valuation upside for all 32 clubs, and my limited partners like the math. Put it on the record in committee and my bloc will swing with ${userTeam.abbr}."`,
        ACCOUNTABILITY: `"Fair point—waiting another CBA cycle leaves serious Bucket 1 money on the table. Hold the Mega-Market coalition to their word and I'll deliver my swing votes on the floor."`,
        MAKE_DEAL: `"A mutual committee alliance plus your backing on our next Gridiron Bowl host bid? Now you're speaking Palm Beach boardroom language. Consider our swing votes locked in."`,
        THREATEN: `"Careful threatening a revenue-sharing revolt in front of Arthur Vance's floor whips, ${ownerDisplayName}—though I admit you've got enough leveraged owners nervous to tilt the tally."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [Pitch Long-Term Valuation & Revenue-Sharing Upside for ${rivalTeam?.abbr || 'Swing Bloc'}]`,
          statementText: `"Look at the 10-year Forbes valuation math, ${npcDisplayName}—backing our ${whipDirection} on '${resTitle}' protects every owner's balance sheet across all 32 markets."`,
          previewEffectsLabel: '+2 Resolution Whip Votes · +10 Owner Relationship',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '2. [Challenge Their Faction to Lead the Competition Committee Floor Vote]',
          statementText: `"Sitting on the fence lets the Mega-Market moguls write the bylaws for us. Stand with ${userTeam.city} on the roll call and set the league's terms."`,
          previewEffectsLabel: '+2 Resolution Whip Votes · +6 Boardroom Credibility',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '3. [Seal Palm Beach Reciprocity Pact & Future Host-City Support]',
          statementText: `"Flip your swing bloc on '${resTitle}' today, and ${userTeam.city} will back your club's next marquee league initiative in the boardroom."`,
          previewEffectsLabel: '+2 Resolution Whip Votes · +14 Owner Relationship · Logs Reciprocity Pact',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [Warn of Small-Market / LBO Coalition Counter-Bloc Pressure]',
          statementText: `"If your bloc stalls '${resTitle}', we'll freeze your committee priorities at the fall meetings. Join the winning side of the 24-vote ledger now."`,
          previewEffectsLabel: 'High-Leverage Boardroom Pressure Roll (+2 Votes if Passed)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 7B. GM_FRANCHISE_TAG_DECISION (Patch 4.4.1 — Exact Named Expiring Star Franchise Tag vs. 3-Year Extension)
  if (topicId === 'GM_FRANCHISE_TAG_DECISION') {
    const expPool = state.expiringContractsPool || [];
    const matchedExpiring =
      expPool.find((e) => e.player.id === String(ctx.playerId || '')) ||
      [...expPool].sort((a, b) => b.player.ovr - a.player.ovr)[0];
    const pPos = String(ctx.playerPos || matchedExpiring?.player.pos || 'OL');
    const pName = String(ctx.playerName || matchedExpiring?.player.name || 'Core Free Agent');
    const pOvr = Number(ctx.playerOvr || matchedExpiring?.player.ovr || 86);
    const tagCostM = Number(ctx.tagCostM || matchedExpiring?.franchiseTagCost1YrM || 21.5);
    const marketAavM = Number(ctx.marketAavM || matchedExpiring?.marketAavDemandM || 18.5);
    const compTier = matchedExpiring?.compPickTierProjected || '3rd-Round Comp Pick';

    return {
      topicId,
      topicBadgeLabel: 'FRANCHISE TAG & EXPIRING CORE DECISION',
      modalTitle: `Exclusive Franchise & Transition Tag Decision — ${pPos} ${pName} (${pOvr} OVR)`,
      openingDialogue: `"Boss, ${pPos} ${pName} (${pOvr} OVR) is about to hit the open market. Applying the $${tagCostM.toFixed(1)}M Exclusive Franchise Tag locks him in for 1 year fully guaranteed, or we can negotiate a 3-year core extension (~$${marketAavM.toFixed(1)}M/yr with a lower Year-1 cap hit) or let him walk for a ${compTier}. What's your call?"`,
      contextAlertNote: `Franchise Tag Deadline • Target: ${pPos} ${pName} (${pOvr} OVR) · Exclusive Tag: $${tagCostM.toFixed(1)}M · Market Ask: $${marketAavM.toFixed(1)}M/yr · Open Cap: $${capSpace.toFixed(1)}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Applying the $${tagCostM.toFixed(1)}M Exclusive Franchise Tag on ${pPos} ${pName} keeps all 31 rival GMs off his doorstep. Confirm the tender terms on the slider desk and I'll file the tag paperwork with the NFU League Office immediately."`,
        MAKE_DEAL: `"Smart cap move—locking ${pPos} ${pName} into a 3-year front-office extension lowers his Year-1 cap hit compared to the $${tagCostM.toFixed(1)}M tag. Dial in the Extension Offer APY, Guaranteed Signing Bonus, and Contract Length below."`,
        THREATEN: `"Saving the Franchise Tag and letting ${pPos} ${pName} test the open market preserves $${tagCostM.toFixed(1)}M in cap room and puts us in line for a ${compTier}. Confirm on the desk if you want me to notify his agent."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🏷️ Apply Exclusive Franchise Tag to ${pName} ($${tagCostM.toFixed(1)}M 1-Yr Fully Guaranteed)`,
          statementText: `"File the Exclusive Franchise Tag tender on ${pPos} ${pName} at $${tagCostM.toFixed(1)}M for 1 year—he stays in ${userTeam.city} on our terms."`,
          previewEffectsLabel: `Applies 1-Yr $${tagCostM.toFixed(1)}M Tag to ${pPos} ${pName} · Moves to Active Roster · Clears Tag Alert`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `✍️ Offer ${pName} a 3-Year Front-Office Extension (Lower Year-1 Cap Hit)`,
          statementText: `"Skip the one-year tag standoff—let's structure a 3-year extension for ${pPos} ${pName} with prorated bonus relief so we keep our core intact."`,
          previewEffectsLabel: `Signs ${pPos} ${pName} to Multi-Year Extension · Lower Yr-1 Cap Hit · +18 Relationship`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `🚪 Save the Franchise Tag & Let ${pName} Test the Market (Target Comp Pick)`,
          statementText: `"Preserve our cap space and let ${pPos} ${pName} test free agency—we'll collect the ${compTier} and redeploy the money."`,
          previewEffectsLabel: `Saves $${tagCostM.toFixed(1)}M Cap Room · Awards ${compTier} · Clears Tag Alert`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 7C. GM_HIGH_CONVICTION_SLEEPER (Patch 4.4.1 — Exact Named Sleeper Prospect Dossier)
  if (topicId === 'GM_HIGH_CONVICTION_SLEEPER') {
    const topSleeper =
      (state.customDraftClass || []).find((p) => p.id === String(ctx.prospectId || '')) ||
      [...(state.customDraftClass || [])].sort(
        (a, b) => (b.pot - b.ovr) * 2 + b.pot - ((a.pot - a.ovr) * 2 + a.pot)
      )[0];
    const pPos = String(ctx.playerPos || topSleeper?.pos || 'WR');
    const pName = String(ctx.playerName || topSleeper?.name || 'Sleeper Target');
    const pCollege = String(ctx.prospectCollege || topSleeper?.college || 'State');
    const pOvr = Number(ctx.prospectOvr || topSleeper?.ovr || 77);
    const pPot = Number(ctx.prospectPot || topSleeper?.pot || 91);
    const projRd = Number(ctx.projectedRound || topSleeper?.projectedRound || 2);
    const sleeperCostM = Number(ctx.sleeperCostM || Math.max(1.2, (8 - projRd) * 1.4));

    return {
      topicId,
      topicBadgeLabel: 'HIGH-CONVICTION SLEEPER DOSSIER',
      modalTitle: `Scouting & Acquisition Dossier — Sleeper Target ${pPos} ${pName}`,
      openingDialogue: `"Managing Partner, my scouting department has flagged a massive market inefficiency: ${pPos} ${pName} out of ${pCollege} (${pOvr} OVR / ${pPot} POT ceiling, projected Round ${projRd}, ~$${sleeperCostM.toFixed(1)}M rookie slot). If you authorize a private Top-30 workout and prioritize ${pName} on our draft board right now, we can steal an All-Union starter ahead of our division rivals!"`,
      contextAlertNote: `Sleeper Dossier Lock • ${pPos} ${pName} (${pCollege} · ${pOvr} OVR / ${pPot} POT · Projected Rd ${projRd} · Est. $${sleeperCostM.toFixed(1)}M Slot)`,
      stage2PushbackByStance: {
        EMPOWER: `"Locking ${pPos} ${pName} as our priority sleeper target gives our scouts full clearance to map trade-up packages on Draft Night."`,
        ACCOUNTABILITY: `"I'll put my personal grade on ${pPos} ${pName}'s All-22 tape and medicals. Set our scouting investment and draft budget below."`,
        MAKE_DEAL: `"Flying ${pPos} ${pName} in on the team jet for a private chalk-talk strips all fog-of-war off his ${pPot} POT ceiling."`,
        THREATEN: `"Passing on ${pPos} ${pName} is your prerogative, Boss—just remember this tape when he's torching our secondary in October."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🎯 Lock ${pPos} ${pName} as Priority Sleeper & Authorize Top-30 Scout`,
          statementText: `"Put ${pPos} ${pName} at the top of our sleeper board, ${npcDisplayName}—authorize full scouting and target him on Draft Night."`,
          previewEffectsLabel: `Authorizes Scouting & Top-30 Visit for ${pPos} ${pName} · +14 GM Rel · Clears Alert`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `✈️ Charter Private Jet Workout for ${pPos} ${pName} ($0.40M)`,
          statementText: `"Bring ${pPos} ${pName} into the building on our private jet today—lock in full medical and scheme-fit clearance."`,
          previewEffectsLabel: `-$0.40M Cash · Full Fog-of-War Unlock on ${pPos} ${pName} · +20 GM Rel`,
          cashCostM: 0.4,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `📋 Demand Red-Flag & Combine Verification on ${pPos} ${pName}`,
          statementText: `"Verify every medical scan and GPS split on ${pPos} ${pName} before we spend draft capital moving up."`,
          previewEffectsLabel: `Logs Priority Scouting Audit on ${pPos} ${pName} · +2 Scouting Precision`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `🛑 Hold Draft Capital & Pass on Moving Up for ${pName}`,
          statementText: `"Do not reach or burn future picks for ${pPos} ${pName} unless he falls cleanly to our slot."`,
          previewEffectsLabel: `Preserves Draft Picks · Logs Discipline Directive`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 7D. COMMISSIONER_OWNERS_SUMMIT (Patch 4.4.1 — Palm Beach 24-Vote Docket RPG)
  if (topicId === 'COMMISSIONER_OWNERS_SUMMIT') {
    const activeCount =
      state.annualOwnersMeetings?.activeDocketIds?.filter((id) =>
        state.annualOwnersMeetings?.resolutions.some((r) => r.id === id && r.status === 'ON_DOCKET')
      ).length ?? Number(ctx.activeDocketCount || 3);

    return {
      topicId,
      topicBadgeLabel: 'PALM BEACH OWNERS SUMMIT · 24-VOTE DOCKET',
      modalTitle: `Annual NFU Owners Meetings — Commissioner Arthur Vance's 24-Vote Docket`,
      openingDialogue: `"Welcome to The Breakers in Palm Beach, Managing Partner. We have ${activeCount} landmark resolutions on the floor requiring a 24-of-32 supermajority: the 18-Game Schedule Expansion (+2 Byes), CBA 82% Floor & Soft Luxury Apron Reform, and the 20% Private Equity Cap Deregulation. Where does ${userTeam.city} stand before I call the roll?"`,
      contextAlertNote: `Palm Beach Summit Docket • ${activeCount} Active Resolutions · 24/32 Supermajority Required · Commish Approval: ${state.commishApproval}%`,
      stage2PushbackByStance: {
        EMPOWER: `"Having ${userTeam.city} co-sponsor the League Office's Palm Beach agenda gives our broadcast partners tremendous confidence heading into the 24-vote roll call."`,
        ACCOUNTABILITY: `"Fair enough—every club wants ironclad protections on player safety, cap parity, and revenue sharing before casting a YES ballot."`,
        MAKE_DEAL: `"If ${userTeam.city} helps whip the undecided swing owners to 24 votes, Park Avenue will back your club's next marquee host-city bid."`,
        THREATEN: `"Threatening a 9-owner blocking coalition will slow down the summit, though I respect that you're protecting ${userTeam.city}'s franchise economics."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '⚖️ Back the League Office 18-Game & Private Equity Growth Docket',
          statementText: `"Count ${userTeam.city} in as a lead sponsor on the Palm Beach floor, Commissioner—let's expand the league pie."`,
          previewEffectsLabel: '+12 Commish Approval · +10 Boardroom Sway · Clears Summit Alert',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '🤝 Trade Floor Support for Commissioner Whip Backing on Our Priority Bill',
          statementText: `"We'll deliver swing votes in Palm Beach if your office helps whip our priority resolution over the 24-vote line."`,
          previewEffectsLabel: '+15 Commish Approval · Unlocks Floor Leverage · Logs Summit Pact',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '📊 Demand Strict Cap-Parity & Competitive Balance Guardrails First',
          statementText: `"Before we sign off on 18 games or 20% PE stakes, guarantee small-market cap protections stay intact."`,
          previewEffectsLabel: '+8 Owner Credibility · +6 Rival Owner Respect',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🛑 Threaten a 9-Owner Blocking Coalition Against Unfavorable Bills',
          statementText: `"If Park Avenue pushes measures that hurt ${userTeam.city}'s balance sheet, I have 9 votes ready to kill them on the floor."`,
          previewEffectsLabel: 'High-Leverage Boardroom Standoff · +10 Authority or -12 Commish Approval',
          cashCostM: 0,
        },
      ],
    };
  }

  // 7E. CEO_PRACTICE_FACILITY_UPGRADE (Patch 4.5.1 — Practice HQ Modernization & NFPG Report Card)
  if (topicId === 'CEO_PRACTICE_FACILITY_UPGRADE') {
    const practiceFacilityTier = state.practiceFacility?.tier ?? 1;
    const liquidCashM = (state.liquidCash ?? 0).toFixed(1);
    const cleanCeoName = npcDisplayName.replace(/^CEO\s+/i, '').trim();
    const subRoomsCount = Object.values(state.practiceFacility?.subRooms || {}).filter(Boolean).length;

    return {
      topicId,
      topicBadgeLabel: 'PRACTICE FACILITY MODERNIZATION & NFPG REPORT CARD',
      modalTitle: `Practice Facility Modernization & NFPG Report Card — CEO ${cleanCeoName}`,
      openingDialogue: `"Managing Partner, our Practice HQ is still stuck at Tier ${practiceFacilityTier} and the NFPG Players Union annual survey just graded our training complex near the bottom of the league. It's hurting our Free Agent destination appeal and player recovery rates. With $${liquidCashM}M in Owner Liquid Cash available, how aggressively do you want to upgrade our headquarters today?"`,
      contextAlertNote: `Practice HQ Modernization Lock • Current Tier: Tier ${practiceFacilityTier}/4 (${subRoomsCount}/5 Sub-Rooms Owned) · Owner Liquid Cash: $${liquidCashM}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Authorizing a Tier 2 Modern Performance Complex immediately silences the NFPG Report Card critics and boosts weekly player stamina recovery. Confirm our Target Practice Facility Tier, Sports Science & Sub-Room CapEx, and Player Dining/Family Lounge Perks below."`,
        ACCOUNTABILITY: `"Building a Tier 3 Elite Biometric & Sports Science Campus puts ${userTeam.city} in the top tier of the entire NFU for Free Agent recruiting and Dev Lab growth. Lock in the final construction CapEx and player perks on the slider desk below."`,
        MAKE_DEAL: `"A targeted Cryo-Recovery & Hydrotherapy Sub-Room Wing is the highest-ROI facility upgrade we can deploy right now. Dial in the Target Practice Facility Tier, Sports Science CapEx, and Dining/Family perks below to finalize the work order."`,
        THREATEN: `"Adjusting our facility access policy between VIP Country Club and Ironclad Bunker while calibrating modest dining and family perks saves upfront CapEx—confirm the exact facility parameters below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '🏗️ Authorize Tier 2 Modern Performance Complex Upgrade (-$15.0M Cash -> Tier 2 HQ)',
          statementText: `"Authorize the $15.0M construction package right now, ${cleanCeoName}—upgrade our Practice HQ to a Tier 2 Modern Performance Complex and clear our NFPG Report Card risk."`,
          previewEffectsLabel: '+12% Player Recovery, +8 Free Agent Appeal, Resolves NFPG Risk',
          cashCostM: 15.0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '🏛️ Build Tier 3 Elite Biometric & Sports Science Campus (-$35.0M Cash -> Tier 3 HQ + Sub-Room)',
          statementText: `"Let's build a flagship training complex—commit $35.0M to construct a Tier 3 Elite Biometric & Sports Science Campus with a new recovery sub-room wing."`,
          previewEffectsLabel: '+22% Player Recovery, +15 Free Agent Appeal, +1 Dev Lab Slot, +14 CEO/Player Morale',
          cashCostM: 35.0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '🔬 Install Cryo-Recovery & Hydrotherapy Sub-Room Wing (-$6.0M Cash -> +1 Sub-Room)',
          statementText: `"Deploy $6.0M for a new Cryo-Recovery & Hydrotherapy Sub-Room Wing today while we step up our Practice HQ modernization tier."`,
          previewEffectsLabel: 'Targeted budget modernization: +1 Practice Sub-Room & +6% Stamina Recovery',
          cashCostM: 6.0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🔒 Hold at Current Tier & Shift Access Policy to VIP Country Club / Ironclad Bunker ($0 CapEx)',
          statementText: `"Hold off on major construction CapEx for now—shift our Practice HQ access policy and perks structure while preserving liquid cash."`,
          previewEffectsLabel: 'Saves Liquid Cash; adjusts facility access policy instead of major construction',
          cashCostM: 0,
        },
      ],
    };
  }

  // 7F. CEO_DEBT_AND_CREDIT_REFINANCE (Patch 4.5.1 — Debt Paydown, LBO Refinance & Margin Call Resolution)
  if (topicId === 'CEO_DEBT_AND_CREDIT_REFINANCE') {
    const cleanCeoName = npcDisplayName.replace(/^CEO\s+/i, '').trim();
    const totalDebtM = (state.creditDesk?.totalFranchiseDebtM ?? 0).toFixed(1);
    const creditRating = state.creditDesk?.creditRating || 'AA';
    const liquidCashM = (state.liquidCash ?? 0).toFixed(1);
    const weeklyDebtM = (state.creditDesk?.weeklyDebtServiceOutflowM ?? 0).toFixed(2);

    return {
      topicId,
      topicBadgeLabel: 'FRANCHISE DEBT, LBO REFINANCE & CREDIT DESK',
      modalTitle: `Franchise Debt Paydown & Credit Rating Summit — CEO ${cleanCeoName}`,
      openingDialogue: `"Managing Partner, our balance sheet carries $${totalDebtM}M in Total Franchise Debt (${creditRating} credit rating, -$${weeklyDebtM}M/wk interest service) against $${liquidCashM}M in Owner Liquid Cash. How aggressively should we sweep liquid cash to retire debt principal and upgrade our Wall Street syndicate rating today?"`,
      contextAlertNote: `Debt & Credit Lock • Total Debt: $${totalDebtM}M (${creditRating}) · Weekly Debt Service: -$${weeklyDebtM}M/wk · Liquid Cash: $${liquidCashM}M`,
      stage2PushbackByStance: {
        EMPOWER: `"Sweeping surplus liquid cash to retire high-APR debt principal immediately cuts our weekly debt service and clears any NFU Debt Ceiling pressure. Dial in the exact Debt Principal Paydown below."`,
        ACCOUNTABILITY: `"Restructuring our syndicate covenants and locking an interest-rate reduction will boost our credit rating toward AAA. Set the paydown and reserve buffer on the desk below."`,
        MAKE_DEAL: `"A balanced principal paydown paired with a dedicated signing-bonus escrow reserve keeps both Wall Street and our Football Ops department happy. Confirm the numbers below."`,
        THREATEN: `"Playing hardball with the Wall Street Syndicate requires demonstrating real liquidity discipline—lock in our refinance terms below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '🏦 Execute Aggressive Debt Principal Paydown Sweep (-$50.0M Cash -> -$50.0M Debt)',
          statementText: `"Sweep $50.0M of our liquid cash right now to retire syndicate debt principal, upgrade our credit rating, and slash weekly interest drain."`,
          previewEffectsLabel: 'Retires up to $50M Franchise Debt · Clears Margin Call · Upgrades Credit Rating',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '⚖️ Authorize Targeted $25.0M Debt Paydown & Syndicate Rate Refinance',
          statementText: `"Pay down $25.0M in debt principal today and refinance our remaining facility at a lower annual interest rate."`,
          previewEffectsLabel: 'Retires $25M Franchise Debt · Lowers Weekly Interest Service · +12 CEO Trust',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '📊 Enforce Strict C-Suite Cash Flow & Escrow Reserve Discipline',
          statementText: `"Ring-fence our operating cash reserve and dedicate all excess non-CBA stadium revenue to automatic debt amortization."`,
          previewEffectsLabel: 'Retires $15M Debt · +8 Credit Stability · Resolves Liquidity Alert',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🔒 Demand Syndicate Covenant Waiver & Preserve Liquid Cash War Chest',
          statementText: `"Tell our syndicate bankers to waive the covenant tightening—we're keeping our liquid cash ready for player acquisitions."`,
          previewEffectsLabel: 'Preserves Liquid Cash · Logs Syndicate Refinance Directive',
          cashCostM: 0,
        },
      ],
    };
  }

  // 7G. GM_CBA_FLOOR_COMPLIANCE (Patch 4.5.1 — 89% / 82% CBA Cash Floor & Hard Cap Resolution)
  if (topicId === 'GM_CBA_FLOOR_COMPLIANCE') {
    const floorPct = state.rules?.cbaFloorPct || 0.89;
    const floorPctLabel = `${Math.round(floorPct * 100)}%`;
    const floorTargetM = Number(((state.salaryCap || 255) * floorPct).toFixed(1));
    const floorShortfallM = Number(Math.max(0, floorTargetM - activeCap).toFixed(1));

    return {
      topicId,
      topicBadgeLabel: `CBA ${floorPctLabel} CASH FLOOR & CAP COMPLIANCE`,
      modalTitle: `Mandatory ${floorPctLabel} CBA Cash Floor & Cap Sheet Compliance — ${npcDisplayName}`,
      openingDialogue: `"Managing Partner, the NFPG Players Union audit shows our active payroll at $${activeCap.toFixed(1)}M against the mandatory ${floorPctLabel} CBA Cash Floor of $${floorTargetM.toFixed(1)}M (${floorShortfallM > 0 ? `$${floorShortfallM.toFixed(1)}M shortfall remaining` : 'currently compliant'}, with $${capSpace.toFixed(1)}M open cap space). Authorize me to front-load veteran bonuses or sign impact veterans today so we satisfy the CBA floor without a union surcharge!"`,
      contextAlertNote: `CBA Cap Floor Lock • Active Payroll: $${activeCap.toFixed(1)}M · ${floorPctLabel} Floor Target: $${floorTargetM.toFixed(1)}M · Shortfall: $${floorShortfallM.toFixed(1)}M`,
      stage2PushbackByStance: {
        EMPOWER: `"With your authorization, I'll immediately allocate front-loaded roster bonuses and veteran signings to bring us 100% compliant with the ${floorPctLabel} CBA Cash Floor today."`,
        MAKE_DEAL: `"Converting base salaries and accelerating veteran guarantees satisfies the ${floorPctLabel} floor immediately while protecting future cap flexibility."`,
        ACCOUNTABILITY: `"I'll target high-OVR scheme fits so every dollar spent reaching the ${floorPctLabel} CBA floor upgrades our starting 22."`,
        THREATEN: `"Understood—we'll satisfy the ${floorPctLabel} NFPG floor cleanly right now so the League Office never touches our cap ledger."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `✅ Authorize GM to Reach ${floorPctLabel} CBA Cash Floor via Veteran Signings & Front-Loaded Bonuses`,
          statementText: `"Bring our payroll above the $${floorTargetM.toFixed(1)}M (${floorPctLabel}) CBA Cash Floor immediately, ${npcDisplayName}—sign impact veterans and front-load core bonuses."`,
          previewEffectsLabel: `Satisfies ${floorPctLabel} CBA Cash Floor Immediately · +14 GM Relationship · Clears Floor Alert`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `💵 Issue Immediate Front-Loaded Roster Bonus Distribution to Active Starters`,
          statementText: `"Distribute front-loaded current-year cap bonuses across our core starters today so we clear the ${floorPctLabel} NFPG Cash Floor cleanly."`,
          previewEffectsLabel: `Lifts Active Cap to ${floorPctLabel} Floor · +8 Locker Room Chemistry · Clears Alert`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '📋 Target High-OVR Free Agents Only (Zero Dead-Cap Bloat)',
          statementText: `"Spend the remaining $${floorShortfallM.toFixed(1)}M floor gap strictly on high-grade starters who fit our scheme."`,
          previewEffectsLabel: `Satisfies ${floorPctLabel} CBA Floor · +2 Cap Discipline · Clears Alert`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '⏳ Acknowledge CBA Floor Audit & Defer Final Payroll Settlement',
          statementText: `"Log our CBA compliance plan with the League Office now and finalize our remaining signings before the deadline."`,
          previewEffectsLabel: 'Acknowledges & Clears Current Stage CBA Floor Alert',
          cashCostM: 0,
        },
      ],
    };
  }

  // 8B. PLAYER_PROMISE_AND_ROLE_RESOLUTION (Patch 4.5.1 / 5.9.1 — Exact Named Player Promise Deadline / Morale Resolution)
  if (topicId === 'PLAYER_PROMISE_AND_ROLE_RESOLUTION') {
    const p =
      state.roster.find((pl) => pl.id === target.entityId) ||
      (state.practiceSquad || []).find((pl) => pl.id === target.entityId) ||
      state.roster.find((pl) => pl.name === String(ctx.playerName || '')) ||
      state.roster[0];
    const meta = p ? resolvePlayerRpgDossierStats(state, p, ctx as Record<string, unknown>) : null;
    const activePromise =
      (state.ownerPromisesLedger || []).find(
        (pr) =>
          pr.status === 'ACTIVE_PROMISE' &&
          (pr.id === String(ctx.promiseId || '') || pr.targetId === p?.id)
      ) ||
      (state.ownerPromisesLedger || []).find((pr) => pr.status === 'ACTIVE_PROMISE');
    const pName = p?.name || activePromise?.targetName || String(ctx.playerName || 'Franchise Star');
    const pPos = p?.pos || String(ctx.playerPos || 'QB');
    const pOvr = p?.ovr || 88;
    const depthStringLabel = meta?.depthStringLabel || '1st-String Starter';
    const capHitM = meta?.capHitM ?? 12.0;
    const agentName = meta?.agentName || 'Sterling Vance — Apex Sports Group';
    const promiseText =
      activePromise?.promiseText ||
      `Honor ${pPos} ${pName}'s starting role, target/snap share, and contract extension commitment`;

    return {
      topicId,
      topicBadgeLabel: `OWNER PROMISE LEDGER · ${depthStringLabel.toUpperCase()}`,
      modalTitle: `Owner Promise & Locker Room Commitment — ${pPos} ${pName} (${pOvr} OVR)`,
      openingDialogue: `"Managing Partner, as ${pPos} ${pName} (${pOvr} OVR · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit), my Super-Agent (${agentName}) and I shook hands with you on a direct commitment: '${promiseText}'. The deadline is right here, my morale is sitting at ${p?.morale ?? 72}%, and the locker room is watching to see if ownership keeps its word!"`,
      contextAlertNote: `Owner Promise Resolution Lock • ${pPos} ${pName} (${pOvr} OVR · ${depthStringLabel} · $${capHitM.toFixed(1)}M Cap Hit · Agent: ${agentName})`,
      stage2PushbackByStance: {
        EMPOWER: `"Hearing you back your word 100% means everything to me and the guys in that locker room. Lock in my role and incentive terms below and consider our pact fulfilled!"`,
        MAKE_DEAL: `"Putting real restructure/extension guarantees behind your promise proves ownership stands by its stars. Confirm the terms with ${agentName} below."`,
        ACCOUNTABILITY: `"I respect straight talk, Boss—assign me to the Apex Performance Lab and lock in my snap share benchmarks below so I can deliver on the field."`,
        THREATEN: `"If we're backing off our handshake agreement, grant ${agentName} permission to shop me on the Trade Block today."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🤝 Promote / Adjust Snap Share — Honor Promise to ${pPos} ${pName} in Full`,
          statementText: `"My word is ironclad, ${pName}—we're honoring our promise in full today, locking your ${depthStringLabel} snap share, and backing you as a franchise leader."`,
          previewEffectsLabel: `Marks Promise KEPT · +15 Player Morale · +6 Locker Room Chemistry · +5 Legacy`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `💰 Restructure / Extend Contract — Fulfill Promise w/ $0.50M Loyalty Escalator`,
          statementText: `"Not only am I keeping my promise to you, ${pName}—I'm authorizing a $500K immediate restructure/loyalty bonus with ${agentName} today to seal it."`,
          previewEffectsLabel: `-$0.50M Cash · Marks Promise KEPT · +20 Player Morale · +8 Chemistry`,
          cashCostM: 0.5,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🔬 Assign to Apex Performance Lab — Tie Snap Share & Extension to Execution`,
          statementText: `"Your role is locked in, ${pName}—let's pair your snap share with priority Apex Performance Lab reps to elevate your game."`,
          previewEffectsLabel: `Marks Promise KEPT · +15 Player Morale · +12 Apex Performance Lab XP`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `⇄ Grant Trade / Shop on Trade Block — Reset Cap & Depth Chart Terms`,
          statementText: `"We're settling this promise ledger today—if this role doesn't fit, I'll grant ${agentName} permission to shop you on the Trade Block."`,
          previewEffectsLabel: `Resolves Promise Deadline Alert · Trade Block Option`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 8C. HC_ALIGNMENT_AND_SCHEME_PACT (Patch 4.5.1 — Head Coach Alignment & Staff Autonomy Pact)
  if (topicId === 'HC_ALIGNMENT_AND_SCHEME_PACT') {
    const offPlan = state.gamePlan?.offensivePlan || 'BALANCED_PRO';
    const defPlan = state.gamePlan?.defensivePlan || 'NICKEL_425_MATCH';

    return {
      topicId,
      topicBadgeLabel: 'HEAD COACH ALIGNMENT & STAFF AUTONOMY PACT',
      modalTitle: `Coaching Staff Alignment & Scheme Autonomy Summit — ${npcDisplayName}`,
      openingDialogue: `"${ownerGreeting}, front-office friction and conflicting mandates have pulled our coaching staff alignment down. My coordinators and I need clarity on our ${offPlan} / ${defPlan} scheme autonomy, depth-chart control, and assistant staff backing so our room pulls in one direction."`,
      contextAlertNote: `Coaching Alignment Lock • ${npcDisplayName} · Schemes: ${offPlan} / ${defPlan} · Restores Staff Alignment & Trust`,
      stage2PushbackByStance: {
        EMPOWER: `"Having ownership publicly back our coaching staff restores instant alignment across every position room. Confirm our scheme autonomy below."`,
        MAKE_DEAL: `"Pulling the coordinators and GM into one room eliminates the friction immediately. Lock in the coordination pact below."`,
        ACCOUNTABILITY: `"Clear expectations and unified chain of command—that's all a Head Coach asks for. Confirm the terms on the slider desk below."`,
        THREATEN: `"We hear the urgency loud and clear, ${ownerGreeting}. Set our autonomy and performance benchmarks below and we'll get to work."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '1. [Reaffirm Scheme Autonomy]',
          statementText: `"You and your coordinators have my full trust, ${npcDisplayName}—run your scheme and depth chart without interference."`,
          previewEffectsLabel: '+18 Coach Alignment · +15 Trust · Resolves Staff Alignment Alert',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '2. [Bring in the Coordinators]',
          statementText: `"Let's pull you, the GM, and both coordinators together today so the entire staff is locked in on one script."`,
          previewEffectsLabel: '+20 Coach Alignment · +14 Staff Cohesion · Clears Alert',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '3. [Unify GM-HC Chain of Command]',
          statementText: `"Let's lock in a formal weekly protocol between you and the GM so every roster move and practice script aligns."`,
          previewEffectsLabel: '+14 Coach Alignment · +2 Scheme Adaptation · Clears Alert',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '4. [End Staff Friction Immediately]',
          statementText: `"End the staff friction today, ${npcDisplayName}—I expect unified execution from every coordinator in this building."`,
          previewEffectsLabel: '+12 Coach Alignment · High-Urgency Mandate Logged',
          cashCostM: 0,
        },
      ],
    };
  }

  // ============================================================================
  // SYSTEM UPDATE 5.5: STRICT 20-ARCHETYPE ROLE-SCOPED DIALOGUE BUNDLES
  // ============================================================================

  // 9A. TIER 4 & TIER 5 POSITION COACHES & ASST POSITION COACHES
  if (topicId === 'POSITION_COACH_UNIT_DEVELOPMENT') {
    const coach =
      state.staff.find((s) => s.id === target.entityId) ||
      state.staff.find((s) => s.bearsTier === 4 || s.bearsTier === 5) ||
      state.staff[0];
    const room = getPositionCoachRoomTelemetry(state, coach);
    const s1 = room.starter1;
    const b2 = room.backup2;
    const b3 = room.backup3;
    const s1Label = s1 ? `${s1.pos}1 ${s1.name} (${s1.ovr} OVR)` : `our 1st-string ${room.primaryPos}1`;
    const b2Label = b2 ? `${b2.pos}2 ${b2.name} (${b2.ovr} OVR)` : `our rotational ${room.primaryPos}2`;
    const b3Snippet = b3 ? ` and 3rd-string ${b3.pos}3 ${b3.name} (${b3.ovr} OVR)` : '';
    const ambitionLabel = coach.ambition || 'aspiring Coordinator';
    const nextTierGoal =
      (coach.bearsTier ?? 4) === 5
        ? coach.id === 'asst_qb_wr'
          ? 'Seeking Promotion to Full QB Coach — 2 Rival Teams Monitoring'
          : coach.id === 'asst_ol'
          ? 'Seeking Promotion to Full OL Coach — 2 Rival Teams Monitoring'
          : 'Seeking Promotion to Full Tier-4 Position Coach — 2 Rival Teams Monitoring'
        : coach.side === 'DEF'
        ? 'Career Goal: Defensive Pass-Game Coordinator / Play-Calling DC — 2 Rival Teams Monitoring'
        : 'Career Goal: Passing Game Coordinator / Play-Calling Offensive Coordinator — 2 Rival Teams Monitoring';

    return {
      topicId,
      topicBadgeLabel: `TIER ${coach.bearsTier ?? 4} POSITION ROOM · ${room.unitName.toUpperCase()}`,
      modalTitle: `${coach.role} Room Film Session — ${coach.name} (${room.unitName} · ${room.unitAvgOvr} Avg OVR)`,
      openingDialogue: `"Managing Partner, I've been breaking down All-22 film on our ${room.unitName} Room (${room.unitAvgOvr} Avg OVR · ${room.book5UnitStatLine}), led by 1st-string starter ${s1Label}, backup ${b2Label}${b3Snippet}. My drill block right now is laser-focused on ${room.specialtyDrill}. As an ${ambitionLabel} (${nextTierGoal}), I want to push our ${room.unitName} group to an All-Union leap and earn a promotion up our 6-tier ladder."`,
      contextAlertNote: `Career Ambition: ${nextTierGoal} • Book I & V Unit Telemetry: ${room.unitName} Room (${room.unitAvgOvr} Avg OVR) · ${s1Label} · ${b2Label} · ${room.book5UnitStatLine}`,
      stage2PushbackByStance: {
        EMPOWER: `"Authorizing a dedicated ${room.unitName} mini-camp for ${s1?.name || 'our starter'} and ${b2?.name || 'our backup'} will jump their technique grades immediately. Confirm the camp terms below."`,
        MAKE_DEAL: `"Knowing ownership is grooming me and promising a next-tier promotion keeps me 100% locked in here—I'll turn down rival poaching calls and double down on teaching our room. Lock in our terms below."`,
        ACCOUNTABILITY: `"Expanding my weekly Passing & Red-Zone gameplan responsibilities gives me real schematic ownership on Sunday and adds an immediate +1.5% sim edge. Confirm below."`,
        THREATEN: `"I hear the urgency loud and clear, Boss. Give me the drill reps and scouting alignment below and our ${room.unitName} room will answer on Sunday."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🏈 Fund Intensive ${room.unitName} Position-Group Mini-Camp (-$0.50M Cash -> +1 to +2 OVR & +Dev XP to ${s1?.name || room.primaryPos + '1'}, ${b2?.name || room.primaryPos + '2'} & All ${room.primaryPos}s)`,
          statementText: `"I'm funding a $500K intensive ${room.unitName} mini-camp right now, ${coach.name}—push ${s1?.name || 'our starter'}, ${b2?.name || 'our backup'}, and every ${room.primaryPos} on our depth chart to an All-Union leap."`,
          previewEffectsLabel: `-$0.50M Cash · +1 to +2 OVR & +20 Dev XP to All ${room.primaryPos} Players in Book I`,
          cashCostM: 0.5,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🔼 Groom & Promise Next-Tier Promotion (+20 Loyalty & +2 Unit Teaching)`,
          statementText: `"Keep developing this ${room.unitName} room, ${coach.name}—I'm formally grooming you and promising our next-tier internal promotion so you stay right here."`,
          previewEffectsLabel: '+20 Loyalty · +2 Unit Teaching · Blocks Rival Poaching (Auto-Promotes if Open)',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `📈 Expand Weekly Gameplan Passing/Red-Zone Responsibilities (+1.5% Sim Edge)`,
          statementText: `"I'm expanding your weekly Passing & Red-Zone gameplan install voice right now, ${coach.name}, and instructing our GM to reinforce ${room.unitName} depth."`,
          previewEffectsLabel: `+1.5% Weekly Sim Edge · +2 Scheme Adapt · +6% FA & Scouting Pull on ${room.primaryPos}`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `🔥 Demand Immediate ${room.unitName} Room Execution & Ball/Trench Discipline (+10 Accountability, -8 Coach Morale if Room Underperforms)`,
          statementText: `"No missed assignments or sloppy ${room.specialtyDrill} reps, ${coach.name}—this ${room.unitName} room needs to dominate immediately."`,
          previewEffectsLabel: `+10 Unit Accountability · +2 Scheme Focus · -8 Coach Relationship`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 9B. TIER 2 & TIER 3 COORDINATORS (OC, DC, STC, Pass Game Coord, Run Game Coord)
  if (topicId === 'COORDINATOR_SCHEME_AND_UNIT') {
    const coord =
      state.staff.find((s) => s.id === target.entityId) ||
      state.staff.find((s) => s.bearsTier === 2 || s.bearsTier === 3) ||
      state.staff[0];
    const idLow = (coord.id || '').toLowerCase();
    const roleLow = (coord.role || '').toLowerCase();
    const sideOfBall: 'Offense' | 'Defense' | 'Special Teams' =
      idLow === 'dc' || idLow === 'sr_def_asst' || roleLow.includes('defen')
        ? 'Defense'
        : idLow === 'stc' || idLow === 'asst_st' || roleLow.includes('special')
        ? 'Special Teams'
        : 'Offense';
    const sideUnit: Player['unit'] =
      sideOfBall === 'Defense' ? 'DEF' : sideOfBall === 'Special Teams' ? 'ST' : 'OFF';
    const sidePlayers = [...(state.roster || [])]
      .filter((p) => p.unit === sideUnit)
      .sort((a, b) => b.ovr - a.ovr);
    const highestStarter = sidePlayers[0] || state.roster[0];
    const lowestStarter = sidePlayers[Math.min(10, Math.max(0, sidePlayers.length - 1))] || state.roster[0];

    const gamesPlayed = Math.max(1, (userTeam.wins || 0) + (userTeam.losses || 0));
    const sortedPf = [...state.owners].sort((a, b) => b.pf - a.pf);
    const sortedPa = [...state.owners].sort((a, b) => a.pa - b.pa);
    const pfRank = Math.max(1, sortedPf.findIndex((o) => o.id === userTeam.id) + 1);
    const paRank = Math.max(1, sortedPa.findIndex((o) => o.id === userTeam.id) + 1);
    const ppg = ((userTeam.pf || gamesPlayed * 23) / gamesPlayed).toFixed(1);
    const papg = ((userTeam.pa || gamesPlayed * 21) / gamesPlayed).toFixed(1);
    const ypg = Math.round(318 + ((state.userTeam?.offOvr ?? 82) - 76) * 6.5);
    const ypgAllowed = Math.round(352 - ((state.userTeam?.defOvr ?? 82) - 76) * 6.0);

    const telemetryLine =
      sideOfBall === 'Offense'
        ? `Season Offense: ${ppg} PPG (#${pfRank} in NFU) · ${ypg} YPG · Top Star: ${highestStarter?.pos} ${highestStarter?.name} (${highestStarter?.ovr} OVR) · Weakest Starter: ${lowestStarter?.pos} ${lowestStarter?.name} (${lowestStarter?.ovr} OVR)`
        : sideOfBall === 'Defense'
        ? `Season Defense: ${papg} PA/G (#${paRank} in NFU) · ${ypgAllowed} Yds Allowed/G · Anchor: ${highestStarter?.pos} ${highestStarter?.name} (${highestStarter?.ovr} OVR) · Target Spot: ${lowestStarter?.pos} ${lowestStarter?.name} (${lowestStarter?.ovr} OVR)`
        : `Season Special Teams: ${(86.5 + ((highestStarter?.ovr || 80) - 75) * 0.5).toFixed(1)}% FG Accuracy · 26.4 Kick Return Avg · Led by ${highestStarter?.pos} ${highestStarter?.name} (${highestStarter?.ovr} OVR)`;

    const isTier3RisingCoord = (coord.bearsTier ?? 2) === 3;
    const careerGoalTag = isTier3RisingCoord
      ? sideOfBall === 'Defense'
        ? 'Career Goal: Play-Calling Defensive Coordinator — 2 Rival Teams Monitoring'
        : 'Career Goal: Play-Calling Offensive Coordinator — 2 Rival Teams Monitoring'
      : 'Career Goal: NFU Head Coach — Rival Franchises Monitoring';

    return {
      topicId,
      topicBadgeLabel: `TIER ${coord.bearsTier ?? 2} COORDINATOR · ${sideOfBall.toUpperCase()}`,
      modalTitle: `${coord.role} Scheme & Unit Strategy — ${coord.name} (${sideOfBall})`,
      openingDialogue: `"Managing Partner, looking at our live ${sideOfBall} numbers—${telemetryLine}. ${highestStarter?.pos} ${highestStarter?.name} (${highestStarter?.ovr} OVR) is playing lights-out, while we need to scheme around ${lowestStarter?.pos} ${lowestStarter?.name} (${lowestStarter?.ovr} OVR). ${isTier3RisingCoord ? `Rival clubs are already circling me for a full play-calling ${sideOfBall === 'Defense' ? 'Defensive Coordinator' : 'Offensive Coordinator'} chair` : 'Rival owners have been floating my name for Head Coach interviews'}, but give me the playbook backing here and we'll make ${userTeam.city}'s ${sideOfBall} unstoppable."`,
      contextAlertNote: `${careerGoalTag} • ${telemetryLine}`,
      stage2PushbackByStance: {
        EMPOWER: `"Expanding my weekly ${sideOfBall} Passing & Red-Zone gameplan responsibilities gives us an immediate sim edge on Sunday. Confirm our playbook autonomy below."`,
        MAKE_DEAL: `"Grooming me with a protected next-tier promotion pledge and retention raise puts every rival poaching rumor to bed immediately. Lock in our commitment below."`,
        ACCOUNTABILITY: `"Shaking up the ${sideOfBall} depth chart to start our highest-OVR playmakers sends a clear message across the locker room. Confirm the mandate below."`,
        THREATEN: `"A 4-week performance ultimatum puts my play-sheet under the microscope—fine. Watch how this ${sideOfBall} responds over the next month."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: isTier3RisingCoord
            ? `📈 Expand Weekly Gameplan Passing/Red-Zone Responsibilities (+1.5% to +3.5% ${sideOfBall} Sim Edge)`
            : `📋 Authorize Aggressive ${sideOfBall} Scheme Install & Playbook Expansion (+3.5% ${sideOfBall} Sim Edge)`,
          statementText: `"Open up the full ${sideOfBall} playbook and passing/red-zone installs, ${coord.name}—build our weekly gameplan around ${highestStarter?.name || 'our star'} and attack downfield."`,
          previewEffectsLabel: `+3.5% ${sideOfBall} Sim Edge · +14 Coordinator Relationship · +2 Scheme Rating`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: isTier3RisingCoord
            ? `🔼 Groom & Promise Next-Tier Promotion (+20 Loyalty & +2 Unit Teaching · -$1.5M Retention)`
            : `💰 Lock Coordinator Retention Raise & Associate HC Title (-$1.5M Cash -> +20 Loyalty & Shields Against Rival Poaching)`,
          statementText: `"I'm investing $1.5M in a retention raise and locking in your next-tier internal promotion track right now, ${coord.name}—you're staying in ${userTeam.city}."`,
          previewEffectsLabel: '-$1.50M Cash · +20 Loyalty · +2 Unit Teaching · Shields Against Rival Poaching',
          cashCostM: 1.5,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🔄 Mandate Depth Chart Shakeup on ${sideOfBall} (Auto-Promotes Highest-OVR Backups on That Side of the Ball)`,
          statementText: `"No loyalty to underperforming veterans on ${sideOfBall}—re-rank the ${sideOfBall} depth chart strictly by top OVR and upside right now."`,
          previewEffectsLabel: `Auto-Optimizes ${sideOfBall} Depth Chart & Boosts Top Backups (+1 OVR / +15 XP)`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `⚠️ Put Coordinator on 4-Week Performance Ultimatum`,
          statementText: `"You have 4 weeks to move our ${sideOfBall} ranking into the top tier, ${coord.name}, or I'm handing the play-sheet to someone else."`,
          previewEffectsLabel: '4-Week Performance Ultimatum · +3 Urgency Focus · -15 Coach Relationship',
          cashCostM: 0,
        },
      ],
    };
  }

  // 9C. TIER 6 SPECIALISTS & MEDICAL (QC, Analytics, Strength & Conditioning, Chief Medical, Rehab)
  if (topicId === 'SPECIALIST_ANALYTICS_MEDICAL_SC') {
    const spec =
      state.staff.find((s) => s.id === target.entityId) ||
      state.staff.find((s) => s.bearsTier === 6 || s.id === 'cmo' || s.id === 'rehab') ||
      state.staff[0];
    const idLow = (spec.id || '').toLowerCase();
    const roleLow = (spec.role || '').toLowerCase();
    const isMedicalOrSc =
      ['cmo', 'rehab', 'head_sc', 'asst_sc_1', 'asst_sc_2', 'asst_sc_3', 'asst_sc_4'].includes(idLow) ||
      /medical|rehab|strength|conditioning|doctor|trainer|sports science/.test(roleLow);

    const injuredPlayers = (state.roster || []).filter((p) => p.injuryWeeks > 0);
    const avgFatigue =
      state.roster.length > 0
        ? Math.round(state.roster.reduce((sum, p) => sum + (p.fatigue || 15), 0) / state.roster.length)
        : 18;
    const avgStamina = Math.max(40, 100 - avgFatigue);
    const subRoomsCount = state.practiceFacilitySubRoomsOwned ?? 2;

    const nextWeekGames = state.schedule?.[state.week - 1] || [];
    const nextGame = nextWeekGames.find((g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId);
    const nextOppId = nextGame ? (nextGame.homeId === state.userTeamId ? nextGame.awayId : nextGame.homeId) : null;
    const nextOpp = nextOppId ? state.owners.find((o) => o.id === nextOppId) : null;
    const oppLabel = nextOpp ? `${nextOpp.city} ${nextOpp.name}` : 'our next opponent';
    const oppWeakness = nextOpp?.defWeakness ? nextOpp.defWeakness.replace(/_/g, ' ') : '3rd-down nickel blitz';

    return {
      topicId,
      topicBadgeLabel: isMedicalOrSc
        ? `SPORTS SCIENCE, S&C & MEDICAL DESK`
        : `TIER 6 QUALITY CONTROL & ANALYTICS LAB`,
      modalTitle: isMedicalOrSc
        ? `${spec.role} Readiness & Recovery Audit — ${spec.name}`
        : `${spec.role} Advance Scouting & EPA Model — ${spec.name}`,
      openingDialogue: isMedicalOrSc
        ? `"Managing Partner, our Catapult GPS & recovery telemetry shows average roster stamina at ${avgStamina}% with ${injuredPlayers.length} injured/red-flagged player(s)${injuredPlayers[0] ? ` (led by ${injuredPlayers[0].pos} ${injuredPlayers[0].name}, OUT ${injuredPlayers[0].injuryWeeks} wks)` : ''}. With ${subRoomsCount}/5 Practice HQ Sports Science sub-rooms online, we can run an accelerated cryo-recovery protocol or taper Thursday contact loads to protect soft-tissue durability."`
        : `"Managing Partner, I spent all night charting ${oppLabel}'s All-22 tendencies and 4th-down EPA win-probability matrices! They expose a clear ${oppWeakness} vulnerability on early downs, and going for it on 4th-and-2 adds +4.2% win probability. As a Tier-6 specialist, I'm grinding to earn a promotion to Tier-5 Assistant Position Coach."`,
      contextAlertNote: isMedicalOrSc
        ? `Medical & S&C Telemetry • Avg Stamina ${avgStamina}% · ${injuredPlayers.length} Injured · Practice HQ Tier ${state.practiceFacility?.tier ?? 2} (${subRoomsCount} Sub-Rooms)`
        : `Career Goal: Full Position Coach / Asst Position Coach — 2 Rival Teams Monitoring • QC & Analytics Lab • Next Target: ${oppLabel} (${oppWeakness}) · 4th-Down EPA Edge +4.2%`,
      stage2PushbackByStance: {
        EMPOWER: `"Activating this protocol immediately gives our active 53 a tangible edge before Sunday kickoff. Lock in the resource directive below."`,
        MAKE_DEAL: `"Investing directly in our recovery/analytics desk pays off across all 18 weeks and keeps our top starters fresh in Q4. Confirm below."`,
        ACCOUNTABILITY: `"Promoted reps and clear measurable benchmarks—that's how Tier-6 specialists climb the coaching ladder. Confirm below."`,
        THREATEN: `"Understood—zero soft-tissue excuses and razor-sharp weekly prep. Confirm our directive below."`,
      },
      choices: isMedicalOrSc
        ? [
            {
              id: 'EMPOWER',
              tagLabel: '⚡ Run Full-Roster Cryo & Stamina Restoration Protocol (+8% Team Stamina & -8 Fatigue Across Active 53)',
              statementText: `"Deploy the full recovery suite immediately, ${spec.name}—get every starter's legs back to peak stamina before kickoff."`,
              previewEffectsLabel: '+8% Roster Stamina (-8 Fatigue All Players) · +14 Medical Trust',
              cashCostM: 0,
            },
            {
              id: 'MAKE_DEAL',
              tagLabel: `💉 Authorize $0.35M Hyperbaric & Biologics Rehab Blitz (-1 Week Off ${injuredPlayers[0]?.name || 'Top Injured Starter'} Recovery Timeline)`,
              statementText: `"Spare no expense ($350K) on specialized rehab protocols, ${spec.name}—shave a full week off our injury recovery timeline."`,
              previewEffectsLabel: '-$0.35M Cash · -1 Week Injury Recovery · +10 Locker Room Morale',
              cashCostM: 0.35,
            },
            {
              id: 'ACCOUNTABILITY',
              tagLabel: '🔬 Integrate Practice HQ Sports Science Load Caps (+3 Durability Across Active Starters)',
              statementText: `"Sync your GPS load thresholds with our Head Coach's practice script so we prevent soft-tissue injuries all season."`,
              previewEffectsLabel: '+3 Roster Durability · +10 Staff Alignment',
              cashCostM: 0,
            },
            {
              id: 'THREATEN',
              tagLabel: '⚠️ Demand Zero Preventable Soft-Tissue Injuries Mandate',
              statementText: `"Our injury report has to stay cleaner than the rest of the division, ${spec.name}—tighten up hydration and conditioning standards now."`,
              previewEffectsLabel: '+2 Conditioning Rigor · -6 Relationship',
              cashCostM: 0,
            },
          ]
        : [
            {
              id: 'EMPOWER',
              tagLabel: `📈 Expand Weekly Gameplan Passing/Red-Zone Responsibilities & ${oppLabel} Counter-Sheet (+1.5% to +3% Sim Edge)`,
              statementText: `"Send your ${oppWeakness} counter-sheet and red-zone tendencies straight to the coordinators' headsets, ${spec.name}—we're exploiting that matchup Sunday."`,
              previewEffectsLabel: `+3% Next-Opponent Scouting Edge vs. ${oppLabel} · +14 Relationship`,
              cashCostM: 0,
            },
            {
              id: 'MAKE_DEAL',
              tagLabel: `🔼 Groom & Promise Next-Tier Promotion (Tier 6 -> Tier 5 Asst Position Coach · +20 Loyalty & +2 Unit Teaching)`,
              statementText: `"Your film work speaks for itself, ${spec.name}—I'm grooming and promoting you up our 6-tier coaching tree to Tier-5 Assistant Position Coach."`,
              previewEffectsLabel: 'Promotes Coach to Tier 5 · +2 Rating · +22 Loyalty · +15 Trust',
              cashCostM: 0,
            },
            {
              id: 'ACCOUNTABILITY',
              tagLabel: '💻 Fund $0.30M Custom Computer-Vision Film & 4th-Down Model (+3% Analytics Edge)',
              statementText: `"Here's $300K for custom tracking data and automated blitz-tendency software—stay two steps ahead of every coordinator in the NFU."`,
              previewEffectsLabel: '-$0.30M Cash · +3% Analytics Edge · +2 Scheme Adaptation',
              cashCostM: 0.3,
            },
            {
              id: 'THREATEN',
              tagLabel: '🔥 Demand Deeper Red-Zone & 3rd-Down Self-Scouting Audit',
              statementText: `"Audit our own offensive and defensive tells by Friday morning, ${spec.name}—don't let ${oppLabel} jump a single route."`,
              previewEffectsLabel: '+2 Self-Scouting Discipline · -6 Relationship',
              cashCostM: 0,
            },
          ],
    };
  }

  // 9D. ROLE-SCOPED PLAYER ARCHETYPES (STAR / HIGH-CAP BENCH CASUALTY / HUNGRY BACKUP / PRACTICE SQUAD)
  if (
    topicId === 'PLAYER_STAR_FRANCHISE_CORNERSTONE' ||
    topicId === 'PLAYER_HIGH_CAP_BENCH_CASUALTY' ||
    topicId === 'PLAYER_HUNGRY_BACKUP_DEVELOPER' ||
    topicId === 'PLAYER_PRACTICE_SQUAD_PROSPECT'
  ) {
    const p =
      state.roster.find((pl) => pl.id === target.entityId) ||
      (state.practiceSquad || []).find((pl) => pl.id === target.entityId) ||
      (state.expiringContractsPool || []).find((e) => e.player.id === target.entityId)?.player ||
      state.roster[0];
    const { depthStringLabel, capHitM, agentName, starterAtPos } = resolvePlayerRpgDossierStats(
      state,
      p,
      ctx as Record<string, unknown>
    );
    const almaMater = p.almaMaterCollege || p.college || 'State University';

    const playerStyleLabel = p.playstyleArchetype || `${p.pos} Specialist`;

    if (topicId === 'PLAYER_HIGH_CAP_BENCH_CASUALTY') {
      return {
        topicId,
        topicBadgeLabel: `HIGH-CAP BENCH CASUALTY · ${depthStringLabel.toUpperCase()} · $${capHitM.toFixed(1)}M CAP HIT`,
        modalTitle: `Bench Casualty Confrontation — ${p.pos} ${p.name} (${p.ovr} OVR · $${capHitM.toFixed(1)}M Cap Hit)`,
        openingDialogue: `"Let's not dance around it, Managing Partner: I'm ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel}), carrying a $${capHitM.toFixed(1)}M cap hit on your books while buried as a ${depthStringLabel} behind 1st-String Starter ${starterAtPos.pos} ${starterAtPos.name} (${starterAtPos.ovr} OVR)! My Super-Agent (${agentName}) already has contenders calling. Promote my snap share, restructure my deal, or shop me on the Trade Block right now!"`,
        contextAlertNote: `High-Cap Bench Alert • ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M Cap Hit · Agent: ${agentName})`,
        stage2PushbackByStance: {
          EMPOWER: `"If you're putting me back in the starting lineup, I'll prove on Sunday why I'm worth every cent of this $${capHitM.toFixed(1)}M cap number."`,
          MAKE_DEAL: `"If you want me to restructure or extend my $${capHitM.toFixed(1)}M deal while we chase a ring, put a cash guarantee on the desk for ${agentName}."`,
          ACCOUNTABILITY: `"I'll put in Apex Performance Lab work to sharpen my technique, but I didn't sign here to hold a clipboard while ${starterAtPos.name} takes 100% of the snaps."`,
          THREATEN: `"Fine—put me on the Trade Block today and let ${agentName} find a contender who actually wants a $${capHitM.toFixed(1)}M veteran starting!"`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: `⬆️ Promote / Adjust Snap Share — Reinstall ${p.name} into 1st-String Competition (+14 Morale)`,
            statementText: `"We're adjusting snap shares and splitting 1st-string reps between you and ${starterAtPos.name} this week, ${p.name}—go win the starting job back on the grass."`,
            previewEffectsLabel: '+14 Player Morale · +10 Relationship · Clears Bench Friction',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: `💰 Restructure / Extend Contract — Rework $${capHitM.toFixed(1)}M Deal w/ ${agentName} (+$3.5M Cap Relief)`,
            statementText: `"Let's restructure and extend your $${capHitM.toFixed(1)}M deal with ${agentName} to free up cap flexibility while locking in your guaranteed incentive bonus."`,
            previewEffectsLabel: '+$3.5M Cap Space Relief · +12 Morale · +10 Agent Relationship',
            cashCostM: 0.5,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: `🔬 Assign to Apex Performance Lab — Rebuild Technique & Sharpen ${playerStyleLabel} Fit (+14 Dev XP)`,
            statementText: `"${starterAtPos.name} holds the 1st-string spot today, ${p.name}—attack the Apex Performance Lab to reclaim peak form and earn your snaps back."`,
            previewEffectsLabel: '+14 Apex Performance Lab XP · +4 Locker Room Discipline · -4 Morale',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: `⇄ Grant Trade / Shop on Trade Block — Place ${p.name} on Active Trade Block`,
            statementText: `"I respect your desire to start, ${p.name}—I'm granting permission to shop you on the Trade Block so ${agentName} and our GM can find a landing spot."`,
            previewEffectsLabel: 'Places Player on Active Trade Block · Preserves Locker Room Chemistry',
            cashCostM: 0,
          },
        ],
      };
    }

    if (topicId === 'PLAYER_STAR_FRANCHISE_CORNERSTONE') {
      return {
        topicId,
        topicBadgeLabel: `${depthStringLabel.toUpperCase()} · ${playerStyleLabel.toUpperCase()} · $${capHitM.toFixed(1)}M CAP HIT`,
        modalTitle: `Franchise Cornerstone Summit — ${p.pos} ${p.name} (${p.ovr} OVR · ${p.pot} POT)`,
        openingDialogue: `"Managing Partner, as ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit), I came to ${userTeam.city} to hoist the Gridiron Bowl trophy and chase First-Team All-Union honors. At ${p.schemeFit}% scheme fit, I'm ready to carry this unit—keep featuring my snap share in high-leverage moments and keep my Super-Agent (${agentName}) in the loop on our championship window."`,
        contextAlertNote: `Franchise Cornerstone • ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M Cap Hit · Rep: ${agentName})`,
        stage2PushbackByStance: {
          EMPOWER: `"Building the gameplan around my skill set and launching an All-Union media push? That's why players love playing for you, Boss."`,
          MAKE_DEAL: `"An upfront restructure/extension escalator with ${agentName} shows the whole locker room that ownership rewards elite production."`,
          ACCOUNTABILITY: `"I welcome the Apex Performance Lab challenge and the pressure—put the game on my shoulders in the 4th quarter and watch me deliver."`,
          THREATEN: `"Careful floating trade rumors on your franchise cornerstone when ${agentName} knows every contender in the league would back up the Brinks truck for me."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: `🏆 Promote / Adjust Snap Share — Feature ${p.name} as Primary Gameplan Focal Point (+12 Morale)`,
            statementText: `"You're the heartbeat of ${userTeam.city} ${userTeam.name}, ${p.name}—we're expanding your featured snap share and backing your All-Union campaign."`,
            previewEffectsLabel: '+12 Morale · +5% Locker Room Chemistry · +All-Union Media Buzz',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: `💰 Restructure / Extend Contract — $0.50M Championship Incentive w/ ${agentName}`,
            statementText: `"I'm authorizing a $500K championship performance escalator and opening extension talks with ${agentName}—bring ${userTeam.city} a ring!"`,
            previewEffectsLabel: '-$0.50M Cash · +18 Morale · +15 Super-Agent Relationship',
            cashCostM: 0.5,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: `🔬 Assign to Apex Performance Lab — Lead Position Room & Sharpen 4th-Quarter Mastery (+10 Unit XP)`,
            statementText: `"Great players put up stats, legends elevate the entire position room—lead our Apex Performance Lab sessions and mentor the backups, ${p.name}."`,
            previewEffectsLabel: '+10 Apex Performance Lab XP Across Position Group · +3 Leadership',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: `⇄ Grant Trade / Shop on Trade Block — Test League Trade Market Value`,
            statementText: `"We're protecting our $${capHitM.toFixed(1)}M cap structure, ${p.name}—if you want out, I'll let ${agentName} gauge Trade Block offers."`,
            previewEffectsLabel: 'Places Star on Trade Block · +3 Cap Leverage · -10 Morale',
            cashCostM: 0,
          },
        ],
      };
    }

    if (topicId === 'PLAYER_PRACTICE_SQUAD_PROSPECT') {
      return {
        topicId,
        topicBadgeLabel: `${depthStringLabel.toUpperCase()} PROSPECT · $${capHitM.toFixed(1)}M CAP HIT`,
        modalTitle: `${depthStringLabel} Call-Up Check-In — ${p.pos} ${p.name} (${p.ovr} OVR / ${p.pot} POT)`,
        openingDialogue: `"Thank you for stopping by the practice field, Managing Partner! I'm ${p.pos} ${p.name} (${p.ovr} OVR / ${p.pot} POT · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit) out of ${almaMater}, repped by ${agentName}. Give me a shot at an Active-53 snap promotion or an Apex Performance Lab slot and I promise I'll make an impact!"`,
        contextAlertNote: `Prospect Development • ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M Cap Hit · Agent: ${agentName})`,
        stage2PushbackByStance: {
          EMPOWER: `"Hearing ownership actually watches my practice tape fires me up like crazy! I'll work twice as hard for that Active-53 jersey."`,
          MAKE_DEAL: `"A futures extension and private skill camp with ${agentName}'s blessing will jump my technique grades fast—thank you, Boss!"`,
          ACCOUNTABILITY: `"Put me in the Apex Performance Lab and I'll master every protection check and special-teams lane until the coaches call me up."`,
          THREATEN: `"If there's no path on this depth chart, let ${agentName} find a trade or practice-squad poaching landing spot."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: `⬆️ Promote / Adjust Snap Share — Call Up ${p.name} & Elevate Practice Reps (+14 Morale)`,
            statementText: `"We love your ${almaMater} tape and motor, ${p.name}—we're elevating your snap share and grooming you for Active-53 game-day reps."`,
            previewEffectsLabel: '+20 Dev XP · +1 OVR Breakout Progress · +14 Morale',
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: `💰 Restructure / Extend Contract — $0.20M Futures Protection Bonus w/ ${agentName}`,
            statementText: `"Here's $200K in guaranteed futures protection with ${agentName}—we're locking down your rights against rival poaching."`,
            previewEffectsLabel: '-$0.20M Cash · +2 OVR Development Boost · +18 Loyalty',
            cashCostM: 0.2,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: `🔬 Assign to Apex Performance Lab — Priority Technique & Scheme-Fit Track (+25 Dev XP)`,
            statementText: `"Dominate the Apex Performance Lab and special-teams coverage reps first, ${p.name}, and you'll earn your helmet on Sunday."`,
            previewEffectsLabel: '+25 Apex Performance Lab XP · +3 Scheme Fit · +6 Morale',
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: `⇄ Grant Trade / Shop on Trade Block — Float Prospect on Trade Wire`,
            statementText: `"Every roster slot is earned weekly, ${p.name}—if a rival wants to trade for your upside, we'll let ${agentName} explore the Trade Block."`,
            previewEffectsLabel: 'Places Prospect on Trade Block · +10 Urgency XP · -8 Morale',
            cashCostM: 0,
          },
        ],
      };
    }

    // PLAYER_HUNGRY_BACKUP_DEVELOPER
    return {
      topicId,
      topicBadgeLabel: `${depthStringLabel.toUpperCase()} · ${playerStyleLabel.toUpperCase()} · ${p.ovr} OVR`,
      modalTitle: `Rotational Snap Share & Apex Lab Pitch — ${p.pos} ${p.name} (Behind ${starterAtPos.pos}1 ${starterAtPos.name})`,
      openingDialogue: `"Managing Partner, I'm ${p.pos} ${p.name} (${p.ovr} OVR / ${p.pot} POT · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M cap hit), represented by ${agentName}. I respect 1st-String Starter ${starterAtPos.pos} ${starterAtPos.name} (${starterAtPos.ovr} OVR), but I've been grinding behind him every day—give me a rotational snap share or an Apex Performance Lab slot so I can prove I belong on the 1st string!"`,
      contextAlertNote: `Hungry Backup • ${p.pos} ${p.name} (${p.ovr} OVR · ${playerStyleLabel} · ${depthStringLabel} · $${capHitM.toFixed(1)}M Cap Hit · Agent: ${agentName})`,
      stage2PushbackByStance: {
        EMPOWER: `"Getting 25% rotational snaps behind ${starterAtPos.name} is all I need to show out on tape!"`,
        MAKE_DEAL: `"A team-friendly extension and incentive bump with ${agentName} lets me lock in and develop right here in ${userTeam.city}."`,
        ACCOUNTABILITY: `"Put me in the Apex Performance Lab and I'll push ${starterAtPos.name} every single day in practice—iron sharpens iron."`,
        THREATEN: `"I'm not content riding the bench forever, Boss—if I'm blocked here, let ${agentName} explore Trade Block offers."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `⬆️ Promote / Adjust Snap Share — Grant 25% Rotational Package Behind ${starterAtPos.name}`,
          statementText: `"You've earned a rotational snap package behind ${starterAtPos.name}, ${p.name}—go make plays when your number is called."`,
          previewEffectsLabel: '+20 Dev XP · +1 OVR Boost · +14 Morale',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `💰 Restructure / Extend Contract — $0.25M Early Extension & Mentorship Bonus w/ ${agentName}`,
          statementText: `"I'm funding a $250K early extension incentive with ${agentName} so we keep your ${p.pot} POT upside locked in."`,
          previewEffectsLabel: '-$0.25M Cash · +16 Morale · +4 Scheme Fit · +15 XP',
          cashCostM: 0.25,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🔬 Assign to Apex Performance Lab — Fast-Track ${p.pot} POT Upside & ${playerStyleLabel} Mastery`,
          statementText: `"Hit the Apex Performance Lab hard and out-work ${starterAtPos.name} on Wednesday and Thursday—the depth chart will open up for you."`,
          previewEffectsLabel: '+22 Apex Performance Lab XP · +2 Scheme Fit',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `⇄ Grant Trade / Shop on Trade Block — Gauge Trade Value for ${p.name}`,
          statementText: `"Right now ${starterAtPos.name} is our starter, ${p.name}—if you want immediate starting snaps elsewhere, we'll shop you on the Trade Block."`,
          previewEffectsLabel: 'Places Player on Trade Block · Preserves 1st-String Stability',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10A. MEDIA PERSONALITIES, COLUMNISTS, TV BROADCASTERS & RADIO HOSTS
  if (topicId === 'MEDIA_PERSONALITY_PRESS_ROOM') {
    const dir = getLivingWorldMediaDirectory(state);
    const matchedDir =
      dir.find((m) => m.id === target.entityId) ||
      dir.find((m) => m.name.toLowerCase() === String(ctx.mediaName || '').toLowerCase());
    const mediaPerson =
      matchedDir ||
      (ctx.mediaName
        ? {
            id: target.entityId,
            name: String(ctx.mediaName),
            outletName: String(ctx.mediaOutlet || 'National Broadcast Booth'),
            mediaRole: String(ctx.mediaRole || 'Broadcast Analyst'),
            editorialStance: 'Fair Analyst' as const,
            audienceReachLabel: 'National Prime-Time Broadcast',
            baseRelationship: 58,
            signatureCatchphrase: 'Prime-time tape never lies.',
          }
        : dir[0]);
    const starPlayer = [...(state.roster || [])].sort((a, b) => b.ovr - a.ovr)[0];
    const starLabel = starPlayer ? `${starPlayer.pos} ${starPlayer.name} (${starPlayer.ovr} OVR)` : 'our franchise star';

    return {
      topicId,
      topicBadgeLabel: `${mediaPerson.mediaRole.toUpperCase()} · ${mediaPerson.outletName.toUpperCase()}`,
      modalTitle: `Press Box & Media Strategy — ${mediaPerson.name} (${mediaPerson.outletName})`,
      openingDialogue: `"${mediaPerson.editorialStance === 'Hostile Critic' ? `Managing Partner, our ${mediaPerson.audienceReachLabel} audience on ${mediaPerson.outletName} isn't buying polite press releases—they want hard answers on your ${userTeam.wins}-${userTeam.losses} record and front-office direction!` : `Good to catch up off the record, Managing Partner. My ${mediaPerson.audienceReachLabel} audience on ${mediaPerson.outletName} is glued to every move the ${userTeam.city} ${userTeam.name} make—got an exclusive scoop, an All-Union pitch for ${starLabel}, or a trade smoke signal for tonight's broadcast?`}"`,
      contextAlertNote: `Media Dossier • ${mediaPerson.outletName} (${mediaPerson.mediaRole}) · Stance: ${mediaPerson.editorialStance} · Reach: ${mediaPerson.audienceReachLabel}`,
      stage2PushbackByStance: {
        EMPOWER: `"Give me an exclusive front-office leak to break on ${mediaPerson.outletName} and I'll drive the national trade/FA narrative right into your hands."`,
        MAKE_DEAL: `"An exclusive sit-down in the Owner's Box? That's ratings gold for ${mediaPerson.outletName}—my tone on your franchise will warm up immediately."`,
        ACCOUNTABILITY: `"I'll put ${starLabel} front-and-center in our national All-Union & MVP voting segment this week."`,
        THREATEN: `"Revoking ${mediaPerson.outletName}'s facility press pass? Fine—watch how loudly we cover your locker room bunker on air!"`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '🤫 Plant Strategic Front-Office Leak / Trade Smoke (+15 Media Access & +10% CPU Trade / FA Leverage)',
          statementText: `"Off the record for ${mediaPerson.outletName}, ${mediaPerson.name}—leak that we have three competing suitors driving up our trade and free-agency leverage."`,
          previewEffectsLabel: '+15 Media Relationship · +10% CPU Trade / FA Leverage',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🥂 Host Exclusive Owner's Box Sit-Down Interview (-$0.25M Cash -> Flips Hostile Reporter to Friendly & +5% Fan Pulse)`,
          statementText: `"Join me in the 50-yard-line Owner's Box for an unfiltered exclusive interview ($250K production & hospitality), ${mediaPerson.name}."`,
          previewEffectsLabel: '-$0.25M Cash · Flips Stance to Insider Ally · +5% Fan Pulse',
          cashCostM: 0.25,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🏆 Pitch All-Union / MVP Media Campaign for ${starLabel} (+Award Voting Momentum)`,
          statementText: `"Look at ${starLabel}'s All-22 tape and season stats—put him at the top of your All-Union and MVP ballot on ${mediaPerson.outletName}."`,
          previewEffectsLabel: `+Award Voting Momentum for ${starPlayer?.name || 'Star'} · +6 Fan Pulse`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🚫 Revoke Facility Press Credentials & Issue Media Blackout (+8 HC Bunker Focus, -15 Reporter Relationship)',
          statementText: `"Effective immediately, ${mediaPerson.outletName}'s facility credentials are pulled—no more locker room circus."`,
          previewEffectsLabel: '+8 HC Bunker Focus · +4% Chemistry · -15 Media Relationship',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10B. THE NFU COMMISSIONER & LEAGUE OFFICE (EXACT UPDATE 5.5 4-CHOICE SUITE)
  if (topicId === 'COMMISSIONER_LEAGUE_AGENDA') {
    const stadiumName = state.stadiumName || state.stadium?.name || `${userTeam.city} Stadium`;
    const stadiumCond = state.stadiumCondition ?? state.stadium?.condition ?? 82;
    const activeRes =
      state.annualOwnersMeetings?.resolutions?.find((r) => r.status === 'ON_DOCKET') ||
      state.annualOwnersMeetings?.resolutions?.[0];

    return {
      topicId,
      topicBadgeLabel: '345 PARK AVENUE · NFU COMMISSIONER OFFICE',
      modalTitle: `League Office & CBA Executive Summit — Commissioner Arthur Vance`,
      openingDialogue: `"Welcome to 345 Park Avenue, ${ownerFirst}. Your League Office approval stands at ${state.commishApproval}%, ${stadiumName} is graded at ${stadiumCond}% venue condition, and our Boardroom docket centers on '${activeRes?.title || 'Global Revenue & CBA Governance'}'. Are you bidding to host the next Gridiron Bowl, filing an Article-19 tampering grievance, or lobbying my office to whip undecided owners?"`,
      contextAlertNote: `League Office Standing • Approval ${state.commishApproval}% · ${stadiumName} (${stadiumCond}% Condition · 85%+ Unlocks Gridiron Bowl Host Bid)`,
      stage2PushbackByStance: {
        EMPOWER: `"Hosting the Gridiron Bowl or NFU Draft at ${stadiumName} delivers a massive +$20M unshared event guarantee—provided your venue meets our 85% condition standard."`,
        ACCOUNTABILITY: `"An Article-19 Tampering Grievance triggers an immediate League Office audit of rival poaching emails and can award compensatory draft capital or fines."`,
        MAKE_DEAL: `"Working with my floor whips in Palm Beach can swing +3 undecided owners toward your Boardroom resolution immediately."`,
        THREATEN: `"Petitioning the League Office for a cap or roster exemption review puts our compliance attorneys on alert—let's finalize your request below."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🏟️ Bid to Host Next Gridiron Bowl / NFU Draft at ${stadiumName} (+$20M Unshared Event Guarantee if Condition >= 85%)`,
          statementText: `"We're formally submitting ${stadiumName} to host the next Gridiron Bowl and NFU Draft—our hospitality and stadium infrastructure are league-best."`,
          previewEffectsLabel:
            stadiumCond >= 85
              ? '+$20.0M Unshared Host Guarantee · +8% Commish Approval · +6% Fan Pulse'
              : `Logs Official Host Bid (+6% Commish Approval · Upgrade Venue to 85%+ for +$20M Bonus)`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: '⚖️ File Formal Article-19 Tampering Grievance Against Rival Team (Audits Rival Poaching & Awards Comp Pick / Fine)',
          statementText: `"I'm filing a formal Article-19 Tampering Grievance with 345 Park Avenue—audit rival poaching violations and award our franchise compensation."`,
          previewEffectsLabel: 'Audits Rival Poaching · +$3.5M Tampering Fine Payout & Comp Pick Credit',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: '🗳️ Lobby Commissioner to Whip +3 Undecided Owners on Next Boardroom Resolution',
          statementText: `"Help whip +3 undecided owners onto our side of '${activeRes?.shortLabel || 'the active Boardroom resolution'}', Arthur, and we'll champion the League's global roadmap."`,
          previewEffectsLabel: '+3 Whipped Boardroom Votes on Active Resolution · +8% Commish Approval',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🛡️ Petition League Office for Cap / Roster Exemption Review',
          statementText: `"We're petitioning 345 Park Avenue for an emergency cap credit and roster-exemption audit under CBA Article 14."`,
          previewEffectsLabel: '+$4.0M CBA Cap Credit Relief Review · +4 Owner Credibility',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10C. 31 RIVAL TEAM OWNERS (DIPLOMACY, VOTE SWAP, $5M WAGER, VENDETTA & RIVALRY FEUD)
  if (topicId === 'RIVAL_OWNER_DIPLOMACY_VENDETTA' || topicId === 'RIVAL_OWNER_BOARDROOM_VOTE') {
    const rival = state.owners.find((o) => o.id === target.entityId) || state.owners[1];
    const vendetta = (state.rivalOwnerVendettas || []).find((v) => v.rivalTeamId === rival.id);

    return {
      topicId,
      topicBadgeLabel: `RIVAL OWNER · ${rival.city.toUpperCase()} ${rival.name.toUpperCase()} (${rival.wins}-${rival.losses})`,
      modalTitle: `Billionaire Owner Diplomacy — ${rival.ownerName} (${rival.city} ${rival.name})`,
      openingDialogue: `"Welcome to the Owner's Lounge, Managing Partner. ${rival.city} (${rival.wins}-${rival.losses}, $${rival.netWorthB.toFixed(1)}B net worth) doesn't give away favors cheaply${vendetta ? `—especially with our vendetta score sitting at ${vendetta.vendettaScore}/100` : ''}. Are you here to cut a Palm Beach vote-swap pact, put $5.0M on our next head-to-head matchup, or open a trade pipeline?"`,
      contextAlertNote: `Rival Owner • ${rival.ownerName} (${rival.city} ${rival.name} · ${rival.archetype}) · Cap Space $${rival.capSpaceM.toFixed(1)}M · Rel ${rival.relationship >= 0 ? '+' : ''}${rival.relationship}`,
      stage2PushbackByStance: {
        EMPOWER: `"Flip my Palm Beach roll-call vote to YES in exchange for committee reciprocity? Put it on the boardroom ledger and we have a deal."`,
        MAKE_DEAL: `"A $5.0M Owner's Suite side-wager on our next head-to-head showdown? Now that's billionaire football—shake on it!"`,
        ACCOUNTABILITY: `"Burying the hatchet and opening a clean GM-to-GM trade pipeline benefits both franchises. Let's shake hands."`,
        THREATEN: `"You want to ignite a front-page rivalry feud between ${userTeam.city} and ${rival.city}? Our fans will sell out every single seat!"`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: '🗳️ Cut Backroom Vote-Swap Pact for Annual Owners Summit (Flips Rival Owner\'s Boardroom Vote to YES)',
          statementText: `"Let's lock in a Palm Beach vote-swap pact, ${rival.ownerName}—flip your Boardroom vote to YES and you'll have ${userTeam.city}'s committee backing."`,
          previewEffectsLabel: 'Flips Rival Boardroom Vote (+2 YES Votes) · +14 Rival Owner Relationship',
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🥃 Lock High-Stakes $5.0M Owner's Suite Wager on Next Head-to-Head Matchup`,
          statementText: `"Put your money where your roster is, ${rival.ownerName}—$5.0M straight up on the next ${userTeam.abbr} vs. ${rival.abbr} showdown!"`,
          previewEffectsLabel: 'Locks $5.0M Suite Wager · +6% Fan Pulse · +8 Media Hype',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🕊️ Settle Billionaire Vendetta & Open Friendly Trade Pipeline with ${rival.city}`,
          statementText: `"Let's put the front-office grudge behind us, ${rival.ownerName}, and open a friendly GM-to-GM trade pipeline."`,
          previewEffectsLabel: 'Clears Rival Vendetta (-35 Vendetta) · +18 Relationship · Unlocks Trade Discount',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: '🔥 Ignite Public Rivalry Feud in the Newspapers (+7% Home Gate & Fan Pulse)',
          statementText: `"Tell the beat writers ${rival.city} can't survive in our building—let's turn our next matchup into a standing-room-only blood feud!"`,
          previewEffectsLabel: '+7% Home Gate & Fan Pulse · +$2.5M Rivalry Ticket Boost · -18 Rival Relationship',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10D. RIVAL GMs & RIVAL COACHES
  if (topicId === 'RIVAL_STAFF_TRADE_AND_POACH') {
    const rivalTeamId = String(ctx.rivalTeamId || '');
    let rivalTeam = state.owners.find((o) => o.id === rivalTeamId && !o.isUser);
    let rivalStaff: StaffMember | undefined;

    for (const [tId, org] of Object.entries(state.allTeamsLeagueRosters || {})) {
      if (tId === state.userTeamId) continue;
      const found = (org?.staff || []).find(
        (st) =>
          st.id === target.entityId ||
          st.name.toLowerCase() === String(ctx.staffName || '').toLowerCase()
      );
      if (found) {
        rivalStaff = found;
        rivalTeam = state.owners.find((o) => o.id === tId) || rivalTeam;
        break;
      }
    }
    if (!rivalTeam) {
      rivalTeam = state.owners.find((o) => !o.isUser) || state.owners[1];
    }
    const staffName = rivalStaff?.name || String(ctx.staffName || npcDisplayName || `${rivalTeam.city} Football Exec`);
    const staffRole = rivalStaff?.role || String(ctx.staffRole || 'General Manager / Head Coach');
    const staffOvr = rivalStaff?.rating || Number(ctx.staffRating || 84);

    return {
      topicId,
      topicBadgeLabel: `RIVAL ${staffRole.toUpperCase()} · ${rivalTeam.city.toUpperCase()} ${rivalTeam.name.toUpperCase()}`,
      modalTitle: `Rival Front Office & Scouting Desk — ${staffName} (${rivalTeam.abbr} ${staffRole} · ${staffOvr} OVR)`,
      openingDialogue: `"Managing Partner, ${staffName} here from the ${rivalTeam.city} ${rivalTeam.name} (${rivalTeam.wins}-${rivalTeam.losses}) football operations desk. Whether you're calling to talk a GM-to-GM blockbuster trade, feeling out offseason coaching-carousel interest, or trading film notes, you have my line—what's on your board?"`,
      contextAlertNote: `Rival Staff • ${staffName} (${staffRole}, ${staffOvr} OVR) · Franchise: ${rivalTeam.city} ${rivalTeam.name} (${rivalTeam.abbr})`,
      stage2PushbackByStance: {
        EMPOWER: `"Our trade board is open right now—jump straight into the GM-to-GM Trade Machine with ${rivalTeam.city} pre-loaded."`,
        MAKE_DEAL: `"Keep this strictly off the League Office tampering wire, Managing Partner... if ${userTeam.city} has an opening this offseason, I'll take the interview."`,
        ACCOUNTABILITY: `"Running deep All-22 tendency charts on my playbook gives your coordinators a measurable matchup edge against ${rivalTeam.abbr}."`,
        THREATEN: `"We'll settle it on the scoreboard when ${userTeam.abbr} lines up against ${rivalTeam.abbr}."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `⇄ Open Direct GM-to-GM Trade Desk with ${rivalTeam.city} ${rivalTeam.name} →`,
          statementText: `"Let's skip the rumors, ${staffName}—open up our direct GM-to-GM trade desk with ${rivalTeam.city} ${rivalTeam.name} right now."`,
          previewEffectsLabel: `Opens 🔄 Trades Tab Pre-Loaded With ${rivalTeam.city} ${rivalTeam.name} (+Trade Rapport)`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🕵️ Quietly Backchannel / Gauge Interest in Poaching ${staffName} (+25% Offseason Hire Odds)`,
          statementText: `"Purely hypothetical between football people, ${staffName}—if a premier seat opens in ${userTeam.city} this offseason, you're at the top of my list."`,
          previewEffectsLabel: `+25% Offseason Coaching Carousel Poach Odds for ${staffName}`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🎬 Study ${staffName}'s Film & Scheme Tendencies (+3% Sim Edge vs. ${rivalTeam.abbr})`,
          statementText: `"I'm assigning our QC staff to dissect every tendency and formation tell on ${staffName}'s ${rivalTeam.abbr} tape."`,
          previewEffectsLabel: `+3% Matchup Sim Edge vs. ${rivalTeam.city} ${rivalTeam.name} (${rivalTeam.abbr})`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `🔥 Challenge ${rivalTeam.abbr}'s Roster Philosophy Publicly (+4% Locker Room Fire)`,
          statementText: `"We're built to out-physical ${rivalTeam.city} in the trenches every time we meet."`,
          previewEffectsLabel: '+4% Locker Room Fire · Logs Rivalry Bulletin Board Material',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10E. RIVAL TEAM PLAYERS & FREE AGENTS / DRAFT PROSPECTS / UNDRAFTED ROOKIES (UDFAs)
  if (topicId === 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE') {
    const udfaCand = findUdfaCandidateForTarget(state, target);
    if (udfaCand) {
      const pot = udfaCand.pot ?? Math.min(82, Math.max(60, udfaCand.ovr + 14));
      return {
        topicId,
        topicBadgeLabel: `UNDRAFTED ROOKIE SCOUTING DOSSIER · ${udfaCand.pos} ${udfaCand.ovr} OVR`,
        modalTitle: `${udfaCand.pos} ${udfaCand.name} (${udfaCand.ovr} OVR / ${pot} POT) — Undrafted Rookie (${udfaCand.college})`,
        openingDialogue: `"Managing Partner, thank you for taking a look at my film out of ${udfaCand.college}. Going undrafted lit a fire under me—scouts flagged my ${udfaCand.scoutedTag.toLowerCase()}, and at age ${udfaCand.age} with 0 pro seasons on my legs, I'm ready to battle for a spot on the ${userTeam.city} ${userTeam.name} Active Roster or Practice Squad today."`,
        contextAlertNote: `Undrafted Rookie Scouting Dossier • ${udfaCand.pos} ${udfaCand.name} (${udfaCand.ovr} OVR / ${pot} POT) · Age ${udfaCand.age} · 0 Pro Seasons · ${udfaCand.college} · ${udfaCand.scoutedTag}`,
        stage2PushbackByStance: {
          EMPOWER: `"A shot on the 53-man Active Roster in ${userTeam.city} is everything I've worked for—put the standard 3-year rookie minimum contract in front of me and I'll sign right now!"`,
          MAKE_DEAL: `"Developing on the ${userTeam.name} Practice Squad with your coaching staff gives me the reps to hit my ${pot} POT ceiling—I'm in!"`,
          ACCOUNTABILITY: `"I welcome the toughest camp competition in the building—watch my tape on special teams and positional drills."`,
          THREATEN: `"Understood—several other clubs have called my phone since the draft wrapped, so I'll keep my options open."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: `✍️ Pitch Active Roster Opportunity to ${udfaCand.name} (3-Yr Rookie Min)`,
            statementText: `"We love your ${udfaCand.college} tape, ${udfaCand.name}. Come compete for a spot on our Active Roster right now."`,
            previewEffectsLabel: `Signals Immediate Active Roster Interest in ${udfaCand.name} (${udfaCand.ovr} OVR / ${pot} POT)`,
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: `🧪 Pitch Practice Squad Development Plan (${pot} POT Ceiling)`,
            statementText: `"Join our Practice Squad and Dev Lab pipeline, ${udfaCand.name}—our position coaches will unlock your full upside."`,
            previewEffectsLabel: `Highlights Practice Squad + Dev Lab Path for ${udfaCand.name}`,
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: `📋 Run Extra Camp Film Audit (${udfaCand.scoutedTag})`,
            statementText: `"Our scouting staff wants to verify your ${udfaCand.scoutedTag} traits against pro-speed blitzes before we commit."`,
            previewEffectsLabel: `Logs Scouting Notes on ${udfaCand.name} (0 Pro Seasons)`,
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: `👀 Keep ${udfaCand.name} on Camp Watchlist Only`,
            statementText: `"Keep working out—we'll track your availability through final roster cuts."`,
            previewEffectsLabel: 'No Signing Committed Yet',
            cashCostM: 0,
          },
        ],
      };
    }

    const draftPr = (state.customDraftClass || []).find((pr) => pr.id === target.entityId);
    if (draftPr) {
      return {
        topicId,
        topicBadgeLabel: `DRAFT PROSPECT SCOUTING DOSSIER · ${draftPr.pos} ${draftPr.ovr} OVR`,
        modalTitle: `${draftPr.pos} ${draftPr.name} (${draftPr.ovr} OVR / ${draftPr.pot} POT) — ${draftPr.college}`,
        openingDialogue: `"Managing Partner, it's an honor meeting with the ${userTeam.city} ${userTeam.name} ahead of the draft. Out of ${draftPr.college} (Age ${draftPr.age}, 0 pro seasons), I'm ready to bring immediate impact to your locker room on Day 1."`,
        contextAlertNote: `Draft Prospect Scouting Dossier • ${draftPr.pos} ${draftPr.name} (${draftPr.ovr} OVR / ${draftPr.pot} POT) · Projected Rd ${draftPr.projectedRound} · ${draftPr.college}`,
        stage2PushbackByStance: {
          EMPOWER: `"Hearing that ${userTeam.city} sees me as a cornerstone target fires me up—I'll be ready if you call my name on draft night."`,
          MAKE_DEAL: `"I'm ready to learn your playbook from Day 1 and earn every snap."`,
          ACCOUNTABILITY: `"Ask me anything on the whiteboard—my football IQ and tape speak for themselves."`,
          THREATEN: `"Fair enough—every club has its own draft board."`,
        },
        choices: [
          {
            id: 'EMPOWER',
            tagLabel: `🎯 Flag ${draftPr.name} as High-Priority Draft Board Target`,
            statementText: `"You're high on our ${state.seasonYear} draft board, ${draftPr.name}—we love your fit in ${userTeam.city}."`,
            previewEffectsLabel: `Logs Priority Scouting Interest on ${draftPr.name}`,
            cashCostM: 0,
          },
          {
            id: 'ACCOUNTABILITY',
            tagLabel: `🎬 Whiteboard Scheme Audit (${draftPr.college} Tape)`,
            statementText: `"Walk our coordinators through your red-zone reads and coverage adjustments from ${draftPr.college}."`,
            previewEffectsLabel: `Completes Prospect Football IQ Evaluation`,
            cashCostM: 0,
          },
          {
            id: 'MAKE_DEAL',
            tagLabel: `🤝 Express Top-30 Visit Interest`,
            statementText: `"Keep our facility in mind—we want you in ${userTeam.city} for a full Top-30 evaluation."`,
            previewEffectsLabel: `Builds Prospect Rapport Ahead of Draft Night`,
            cashCostM: 0,
          },
          {
            id: 'THREATEN',
            tagLabel: `📋 Keep ${draftPr.name} on Standard Scouting Watchlist`,
            statementText: `"Thank you for your time—we'll evaluate the full class before draft weekend."`,
            previewEffectsLabel: 'Standard Scouting File Logged',
            cashCostM: 0,
          },
        ],
      };
    }

    let foundPlayer: Player | undefined;
    let rivalTeam = state.owners.find((o) => o.id === String(ctx.rivalTeamId || '') && !o.isUser);
    let isFreeAgent = false;

    const faMatch =
      (state.proceduralFreeAgentPool || []).find((p) => p.id === target.entityId) ||
      state.waiverWire.find((w) => w.player.id === target.entityId)?.player;
    if (faMatch) {
      foundPlayer = faMatch;
      isFreeAgent = true;
    }

    if (!foundPlayer) {
      for (const o of state.owners) {
        if (o.isUser) continue;
        const m = (o.rivalRoster || []).find((p) => p.id === target.entityId);
        if (m) {
          foundPlayer = m;
          rivalTeam = o;
          break;
        }
      }
    }
    if (!foundPlayer) {
      for (const [tId, org] of Object.entries(state.allTeamsLeagueRosters || {})) {
        if (tId === state.userTeamId) continue;
        const m = [...(org?.roster || []), ...(org?.practiceSquad || [])].find(
          (p) => p.id === target.entityId
        );
        if (m) {
          foundPlayer = m;
          rivalTeam = state.owners.find((o) => o.id === tId) || rivalTeam;
          break;
        }
      }
    }

    const pName = foundPlayer?.name || String(ctx.playerName || npcDisplayName || 'League Star');
    const pPos = foundPlayer?.pos || String(ctx.playerPos || 'WR');
    const pOvr = foundPlayer?.ovr || Number(ctx.playerOvr || 86);
    const pCap = foundPlayer
      ? Number(((foundPlayer.baseSalary || 0) + (foundPlayer.signingBonusProrated || 0)).toFixed(1))
      : 14.5;
    const almaMater = foundPlayer?.almaMaterCollege || foundPlayer?.college || 'State University';
    const agentValues = Object.values(state.agentRelationships || {});
    const agentHash = (target.entityId || pName).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const agentEntry = agentValues.length > 0 ? agentValues[agentHash % agentValues.length] : null;
    const agentName = agentEntry?.agentName || 'Sterling Vance';
    const teamLabel = isFreeAgent
      ? 'Unrestricted Free Agent Pool'
      : rivalTeam
      ? `${rivalTeam.city} ${rivalTeam.name} (${rivalTeam.abbr})`
      : 'Rival NFU Club';

    return {
      topicId,
      topicBadgeLabel: isFreeAgent
        ? `FREE AGENT SCOUTING DOSSIER · ${pPos} ${pOvr} OVR`
        : `RIVAL PLAYER SCOUTING DOSSIER · ${rivalTeam?.abbr || 'NFU'} ${pPos} ${pOvr} OVR`,
      modalTitle: `${pPos} ${pName} (${pOvr} OVR) — ${teamLabel}`,
      openingDialogue: isFreeAgent
        ? `"Managing Partner, my representative (${agentName}) told me ${userTeam.city} ${userTeam.name} were looking closely at my film out of ${almaMater}. At ${pOvr} OVR, I'm ready to sign with a contender that values my impact—want to open contract talks right now?"`
        : `"Scouting Dossier on ${teamLabel} ${pPos} ${pName} (${pOvr} OVR · $${pCap.toFixed(1)}M Cap Hit · ${almaMater} · Rep: ${agentName}). Our pro personnel desk confirms you can open trade talks directly with ${rivalTeam?.city || 'their GM'}, send a backchannel free-agency signal via ${agentName}, or flag ${pName} as our #1 defensive/offensive gameplan focus!"`,
      contextAlertNote: `External Player Intel • ${pPos} ${pName} (${pOvr} OVR) · ${teamLabel} · Agent: ${agentName} · Alma Mater: ${almaMater}`,
      stage2PushbackByStance: {
        EMPOWER: isFreeAgent
          ? `"Opening a direct contract offer sheet right now puts ${userTeam.city} in the driver's seat to sign ${pName}."`
          : `"Jumping into the Trade Machine with ${rivalTeam?.city || 'their club'} pre-loaded lets your GM build a real package for ${pName}."`,
        MAKE_DEAL: `"${agentName} received your backchannel signal loud and clear—${pName}'s Free Agency interest in ${userTeam.city} just jumped +15%!"`,
        ACCOUNTABILITY: `"Our coordinators have locked ${pName} onto the whiteboard as our #1 matchup gameplan focus."`,
        THREATEN: `"Noted—we'll track ${pName}'s market value from afar."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: isFreeAgent
            ? `✍️ Make Contract Offer to ${pName} — Open Free Agency Negotiation Desk →`
            : `⇄ Acquire ${pName} — Open Trade Machine with ${rivalTeam?.city || 'Rival'} ${rivalTeam?.name || 'Team'} Pre-Loaded →`,
          statementText: isFreeAgent
            ? `"Put a competitive Free Agency contract offer on the table for ${pPos} ${pName} right now!"`
            : `"Open the Trade Machine with ${rivalTeam?.city || 'their GM'} pre-loaded—let's see what it takes to land ${pPos} ${pName}!"`,
          previewEffectsLabel: isFreeAgent
            ? `Opens Free Agency Desk & Signals Priority Interest in ${pName}`
            : `Jumps to 🔄 Trades Pre-Loaded With ${rivalTeam?.city || 'Rival Team'}`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🛩️ Send Backchannel Free-Agency Signal via Super-Agent ${agentName} (+15% FA Interest When Contract Expires)`,
          statementText: `"Let ${agentName} know privately that ${userTeam.city} views ${pName} as a marquee Free Agency target when his deal expires."`,
          previewEffectsLabel: `+15% Future Free Agency Pull on ${pName} · +8 Agent Relationship`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `🎯 Flag ${pName} as Primary Defensive/Offensive Gameplan Focus for Matchup`,
          statementText: `"Double-bracket and scheme-key ${pPos} ${pName} every snap we face ${rivalTeam?.abbr || 'him'}—do not let him beat us!"`,
          previewEffectsLabel: `Locks ${pName} as #1 Matchup Gameplan Key (+3% Counter Sim Edge)`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `📋 Keep ${pName} on Pro Scouting Watchlist Only`,
          statementText: `"Keep updated injury and contract alerts on ${pName}, no formal move yet."`,
          previewEffectsLabel: 'Logs Pro Scouting Watchlist Note',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10F. THE 10 NAMED POWER SUPER-AGENTS (AGENCY REPRESENTATION DOSSIER + VIP SUMMIT)
  if (topicId === 'SUPER_AGENT_AGENCY_SUMMIT') {
    const agentRelMap = state.agentRelationships || {};
    const matchedAgent =
      agentRelMap[target.entityId] ||
      Object.values(agentRelMap).find(
        (a) =>
          a.agentId === target.entityId ||
          a.agentName.toLowerCase() === String(ctx.agentName || '').toLowerCase()
      ) ||
      Object.values(agentRelMap)[0];

    const agentDisplay = matchedAgent?.fullDisplayTitle || 'Agent Sterling Vance — Apex Sports Group';
    const agencyName = matchedAgent?.agencyName || 'Apex Sports Group';
    const relScore = matchedAgent?.relationshipScore ?? 12;
    const discountActive = relScore >= 20;

    return {
      topicId,
      topicBadgeLabel: `POWER SUPER-AGENT · ${agencyName.toUpperCase()}`,
      modalTitle: `Agency Representation Summit — ${agentDisplay}`,
      openingDialogue: `"Managing Partner, always a pleasure talking high-stakes contracts. ${agencyName} represents elite playmakers across all 32 NFU locker rooms—and right now our agency relationship sits at ${relScore >= 0 ? `+${relScore}` : relScore}/100 (${discountActive ? '5% Home-Team Agency Discount ACTIVE' : 'Reach +20 Relationship to unlock a 5% discount across ALL our clients'}). Ready to host a VIP Agency Summit or talk preferred extension terms?"`,
      contextAlertNote: `Agency Dossier • ${agentDisplay} · Specialty: ${matchedAgent?.specialtyTag || 'Record-Setting Guarantees'} · Rel: ${relScore >= 0 ? `+${relScore}` : relScore} (${discountActive ? '-5% Discount Active' : 'Standard Market'})`,
      stage2PushbackByStance: {
        EMPOWER: `"A $1.0M VIP Agency Summit with ${agencyName}'s partners immediately cements a +15 relationship jump and unlocks our -5% preferred-partner discount across every single client we represent!"`,
        MAKE_DEAL: `"Locking in a preferred extension pipeline ensures my clients give ${userTeam.city} first look before testing Free Agent Frenzy."`,
        ACCOUNTABILITY: `"I'll share private market-value intel on upcoming unrestricted free agents across ${agencyName}'s book."`,
        THREATEN: `"Playing hardball with ${agencyName} is a dangerous strategy—we control the market for top-tier starters."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `🍽️ VIP Agency Summit (-$1.0M -> +15 Agent Relationship & -5% Discount Across All ${agencyName} Clients)`,
          statementText: `"Let's host ${agencyName}'s executive partners for a $1.0M VIP Agency Summit in ${userTeam.city}—make our franchise your clients' #1 destination."`,
          previewEffectsLabel: `-$1.00M Cash · +15 Agent Relationship · Unlocks -5% Contract Discount Across All ${agencyName} Clients`,
          cashCostM: 1.0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `🤝 Lock Preferred Extension Pipeline for ${agencyName} Roster Clients (+8 Agent Relationship)`,
          statementText: `"Keep ${userTeam.city} first in line on every ${agencyName} client extension and we'll move fast with clean signing-bonus escrow."`,
          previewEffectsLabel: '+8 Agent Relationship · +5% Locker Room Contract Confidence',
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `📡 Request Backchannel Free-Agency Market Intel (+10% FA Scouting Edge)`,
          statementText: `"Give our GM an early read on which ${agencyName} stars are looking to switch teams next March."`,
          previewEffectsLabel: '+10% Free Agency Leverage · +5 Agent Relationship',
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `⚖️ Push Back on Inflated Guarantee Demands (+3 Cap Leverage, -10 Agent Relationship)`,
          statementText: `"We don't overpay market-resetting fluff guarantees, ${matchedAgent?.agentName || 'Agent'}—bring realistic cap structures to my desk."`,
          previewEffectsLabel: '+3 Cap Discipline · -10 Agent Relationship (Grudge Risk)',
          cashCostM: 0,
        },
      ],
    };
  }

  // 10G. PATCH 6.3.8: UNEMPLOYED FREE AGENT STAFF / C-SUITE EXECUTIVE JOB INTERVIEW & CONTRACT NEGOTIATION
  if (topicId === 'FREE_AGENT_STAFF_JOB_INTERVIEW') {
    const faCand = (state.staffMarketplace?.freeAgentPool || []).find(
      (c) => c.id.toLowerCase() === target.entityId.toLowerCase()
    );
    const bmFiring = (state.blackMondayWire?.firings || []).find(
      (f) => f.id.toLowerCase() === target.entityId.toLowerCase()
    );
    const candName = faCand?.name || bmFiring?.name || npcDisplayName;
    const roleId = faCand?.roleId || bmFiring?.roleId || String(ctx.roleId || 'hc');
    const roleLabel = faCand?.roleLabel || bmFiring?.roleLabel || String(ctx.roleLabel || 'Head Coach');
    const candOvr = faCand?.rating || bmFiring?.rating || Number(ctx.rating || 82);
    const teachingRating = faCand?.teachingRating || Math.max(70, candOvr - 1);
    const schemeFit = faCand?.schemeFit || 'Pro-Style Balanced';
    const specialtyTrait = faCand?.specialtyTrait || 'Program Turnaround Architect';
    const formerTeamAbbr = faCand?.formerTeamAbbr || bmFiring?.formerTeamAbbr || 'NFU';
    const askM = Number((faCand?.desiredSalaryM || Number(ctx.desiredSalaryM || 4.2)).toFixed(2));
    const askYrs = 3;
    const discountAskM = Number((askM * 0.85).toFixed(2));
    const isCSuite = roleId === 'ceo' || roleId === 'team_president';
    const isGmOrScout = roleId === 'gm' || /scout|personnel/i.test(roleId);
    const isCoord =
      roleId === 'oc' ||
      roleId === 'dc' ||
      roleId === 'stc' ||
      /coord|pgc|research|qc/i.test(roleId);
    const isRedemption = Boolean(faCand?.seekingRedemption || bmFiring);
    const isFormerPlayer = Boolean(faCand?.isFormerNfuPlayer);

    let interviewOpener = '';
    if (isCSuite) {
      interviewOpener = `"Thank you for inviting me to ${userTeam.city} for this executive interview, Managing Partner. I've audited the ${userTeam.name}'s commercial P&L, Naming Rights inventory, and 24-Vote Boardroom footprint. If you hire me as your new ${roleLabel} ($${askM.toFixed(2)}M/yr · ${askYrs} Yrs), my ${specialtyTrait} strategy will immediately lift unshared Bucket-3 sponsor revenue and corporate alignment."`;
    } else if (isRedemption) {
      interviewOpener = `"Thank you for bringing me into the ${userTeam.city} suite for this interview, Owner. Look, everyone saw how things ended in ${formerTeamAbbr} on Black Monday—our roster was decimated by injuries and dead-cap rebuild pressure. Give me the ${roleLabel} seat here with the ${userTeam.name}, and I'll install my ${schemeFit} system on Day 1 and prove my ${candOvr} OVR championship pedigree."`;
    } else if (isFormerPlayer) {
      interviewOpener = `"Appreciate the formal ${roleLabel} interview with the ${userTeam.city} ${userTeam.name}, Owner. After ${faCand?.formerNfuCareerSeasons || 9} seasons on the turf as an NFU starter (${faCand?.formerNfuPlayerBadge || `Ex-${formerTeamAbbr}`}), I know exactly how modern locker rooms respond. My ${schemeFit} teaching progressions add +${faCand?.formerPlayerLockerRoomBonusPct || 10}% immediate locker room credibility. Let's sign a deal and get to work."`;
    } else if (isGmOrScout) {
      interviewOpener = `"Owner, thank you for hosting this Front Office interview. I've mapped out ${userTeam.city}'s $${capSpace.toFixed(1)}M cap sheet and draft board—as your new ${roleLabel} (${candOvr} OVR), my ${specialtyTrait} scouting model and ${schemeFit} roster architecture will maximize every draft pick and contract restructure."`;
    } else if (isCoord) {
      interviewOpener = `"It's an honor to interview for the ${userTeam.city} ${userTeam.name} ${roleLabel} opening, Managing Partner. During my tenure with ${formerTeamAbbr} (${candOvr} OVR · ${teachingRating} Teaching), our ${schemeFit} packages ranked near the top of the league in situational efficiency. I'm seeking $${askM.toFixed(2)}M/yr over ${askYrs} years to run this unit."`;
    } else {
      interviewOpener = `"Thank you for inviting me to interview for the ${userTeam.city} ${userTeam.name} ${roleLabel} position, Owner. I've broken down your position room on All-22 film—my ${specialtyTrait} drills and ${teachingRating} Teaching rating will accelerate your starters and backups in the Apex Performance Lab."`;
    }

    return {
      topicId,
      topicBadgeLabel: `EXECUTIVE / COACHING JOB INTERVIEW · ${roleLabel.toUpperCase()}`,
      modalTitle: `🎙️ Executive / Coaching Job Interview & Contract Negotiation — ${roleLabel} Candidate ${candName} (${candOvr} OVR)`,
      openingDialogue: interviewOpener,
      contextAlertNote: `Unemployed Free Agent Candidate • Former ${formerTeamAbbr} · Natural Role: ${roleLabel} (${candOvr} OVR) · Scheme: ${schemeFit} · Ask: $${askM.toFixed(2)}M/yr (${askYrs} Yrs)`,
      stage2PushbackByStance: {
        EMPOWER: `"We have a deal, Managing Partner! I'm thrilled to sign with the ${userTeam.city} ${userTeam.name} as your new ${roleLabel} at $${askM.toFixed(2)}M/yr over ${askYrs} years. My binder is open—let's get to work immediately!"`,
        MAKE_DEAL: `"A $${discountAskM.toFixed(2)}M/yr base salary with playoff performance incentives shows real championship commitment from ownership. I accept—consider the ${roleLabel} seat officially filled!"`,
        ACCOUNTABILITY: `"Here is my complete 3-year scheme installation blueprint for the ${userTeam.name} roster. My ${schemeFit} system adds +2 Scheme Adaptation right out of the gate—dial in my contract terms below and let's make it official."`,
        THREATEN: `"Understood, Owner. My agent will keep my phone line open while you finish interviewing your shortlist—just know two other clubs have inquired about my availability this week."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [✍️ Hire Immediately at Full Asking Price ($${askM.toFixed(2)}M/yr · ${askYrs} Yrs)]`,
          statementText: `"Welcome to the ${userTeam.city} ${userTeam.name}, ${candName}. I'm authorizing your full $${askM.toFixed(2)}M/yr contract over ${askYrs} years to take over as our ${roleLabel} effective immediately."`,
          previewEffectsLabel: `Hires ${candName} (${candOvr} OVR) into ${roleLabel} Seat · Clears Vacancy · Logs Official STAFF_HIRE`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [💼 Counter-Offer Team-Friendly Incentive Contract ($${discountAskM.toFixed(2)}M/yr + Playoff Bonus)]`,
          statementText: `"We want you in ${userTeam.city}, ${candName}, on a team-friendly $${discountAskM.toFixed(2)}M/yr base salary (-15% discount) paired with postseason incentive escalators."`,
          previewEffectsLabel: `Negotiates -15% Discount ($${discountAskM.toFixed(2)}M/yr) & Hires ${candName} as ${roleLabel}`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [🎯 Grill Candidate on ${userTeam.name} Roster Scheme Fit & 3-Year Mandate Vision]`,
          statementText: `"Walk me through your All-22 installation plan for our current depth chart and prove why your ${schemeFit} philosophy fits our 3-year championship mandate."`,
          previewEffectsLabel: `Deep Chalk-Talk Audit (+2 Scheme Adaptation & Reveals Scheme Fit Synergy)`,
          cashCostM: 0,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [📋 Conclude Interview & Keep ${candName} on Active Shortlist]`,
          statementText: `"Thank you for coming in and presenting your dossier, ${candName}. We're keeping your file on our active executive shortlist while we complete our interviews."`,
          previewEffectsLabel: `Logs Formal Interview Note on Shortlist Without Hiring Yet`,
          cashCostM: 0,
        },
      ],
    };
  }

  // 10H. PATCH 6.3.8: UNRESTRICTED FREE AGENT PLAYER RECRUITMENT & CONTRACT BIDDING
  if (topicId === 'FREE_AGENT_PLAYER_RECRUITMENT') {
    const matchedFaPlayer =
      (state.proceduralFreeAgentPool || []).find((p) => p.id === target.entityId) ||
      (state.waiverWire || []).find((w) => w.player.id === target.entityId)?.player;
    const capCas = (state.blackMondayWire?.capCasualties || []).find(
      (c) => c.id === target.entityId || c.player.id === target.entityId
    );
    const pName = matchedFaPlayer?.name || capCas?.player.name || npcDisplayName;
    const pPos = matchedFaPlayer?.pos || capCas?.player.pos || (String(ctx.playerPos || 'WR') as Player['pos']);
    const pOvr = matchedFaPlayer?.ovr || capCas?.player.ovr || Number(ctx.playerOvr || 81);
    const pAge = matchedFaPlayer?.age || capCas?.player.age || 27;
    const askApyM = Number(
      Math.max(
        1.5,
        matchedFaPlayer?.baseSalary
          ? matchedFaPlayer.baseSalary + (matchedFaPlayer.signingBonusProrated || 0)
          : (pOvr - 64) * 0.95
      ).toFixed(2)
    );
    const askYrs = pAge >= 31 ? 2 : 3;
    const discountApyM = Number((askApyM * 0.88).toFixed(2));
    const archetype =
      matchedFaPlayer?.playstyleArchetype ||
      (pPos === 'QB'
        ? 'Pocket Field General'
        : pPos === 'RB'
        ? '3-Down Workhorse'
        : pPos === 'WR'
        ? 'Alpha X Deep Threat'
        : 'All-Union Playmaker');
    const dealbreaker =
      matchedFaPlayer?.personalityArchetype === 'Ring-First Field General'
        ? 'Ring Chaser (Contender Priority)'
        : matchedFaPlayer?.personalityArchetype === 'Mercenary Bag-Chaser'
        ? 'Max Guaranteed Bag'
        : pOvr >= 82
        ? '1st-String Starter Promise'
        : 'Scheme Fit & Snap Opportunity';
    const agentValues = Object.values(state.agentRelationships || {});
    const agentHash = (target.entityId || pName)
      .split('')
      .reduce((acc: number, ch: string) => acc + ch.charCodeAt(0), 0);
    const agentEntry = agentValues.length > 0 ? agentValues[agentHash % agentValues.length] : null;
    const agentName = agentEntry?.agentName || 'Sterling Vance';

    return {
      topicId,
      topicBadgeLabel: `FREE AGENT RECRUITMENT & CONTRACT BIDDING · ${pPos} ${pOvr} OVR`,
      modalTitle: `✍️ Free Agent Recruitment & Contract Negotiation — ${pPos} ${pName} (${pOvr} OVR · ${archetype})`,
      openingDialogue: `"Managing Partner, my Super-Agent (${agentName}) and I appreciate you hosting this Free Agent recruitment visit in ${userTeam.city}. As an unrestricted free agent (${pOvr} OVR ${archetype} ${pPos}), I have competing bids on the table—my primary focus is '${dealbreaker}' with a market ask of $${askApyM.toFixed(2)}M/yr over ${askYrs} years. Show me how I fit into the ${userTeam.name}'s game plan and cap sheet!"`,
      contextAlertNote: `Unrestricted Free Agent • ${pPos} ${pName} (${pOvr} OVR · Age ${pAge} · ${archetype}) · Dealbreaker: ${dealbreaker} · Ask: $${askApyM.toFixed(2)}M/yr · Agent: ${agentName}`,
      stage2PushbackByStance: {
        EMPOWER: `"Put the pen on the desk! At $${askApyM.toFixed(2)}M/yr over ${askYrs} years, I'm ready to sign with the ${userTeam.city} ${userTeam.name} today and suit up in your locker room!"`,
        MAKE_DEAL: `"Guaranteeing a starting role and championship snaps makes a $${discountApyM.toFixed(2)}M/yr home-team structure work for both sides. Let's lock it in!"`,
        ACCOUNTABILITY: `"Sending the Owner's Private Jet and rolling out the VIP stadium suite tour blew me and ${agentName} away (+25% Free Agency Interest). Finalize the contract numbers below!"`,
        THREATEN: `"Front-loading the signing bonus cash while trimming Year-2/3 cap liability is a smart structure—${agentName} is reviewing the final term sheet now."`,
      },
      choices: [
        {
          id: 'EMPOWER',
          tagLabel: `1. [✍️ Sign Player Immediately to Active Roster ($${askApyM.toFixed(2)}M/yr · ${askYrs} Yrs)]`,
          statementText: `"We're meeting your full $${askApyM.toFixed(2)}M/yr asking price over ${askYrs} years, ${pName}—sign the contract and join the ${userTeam.city} ${userTeam.name} today!"`,
          previewEffectsLabel: `Signs ${pPos} ${pName} (${pOvr} OVR) to ${userTeam.abbr} Active Roster · Updates Cap Space & Depth Chart`,
          cashCostM: 0,
        },
        {
          id: 'MAKE_DEAL',
          tagLabel: `2. [🏆 Pitch Championship Role + Home-Team Discount ($${discountApyM.toFixed(2)}M/yr · ${askYrs} Yrs)]`,
          statementText: `"Come compete for a Gridiron Bowl ring as a featured ${archetype} in our scheme at $${discountApyM.toFixed(2)}M/yr (-12% contender discount)!"`,
          previewEffectsLabel: `Signs ${pPos} ${pName} at Discounted $${discountApyM.toFixed(2)}M/yr APY (+8 Morale)`,
          cashCostM: 0,
        },
        {
          id: 'ACCOUNTABILITY',
          tagLabel: `3. [🛩️ Deploy Owner's Private Jet VIP Pitch (+25% Free Agency Interest & Agent Goodwill)]`,
          statementText: `"I'm flying you and ${agentName} in on the Owner's Private Jet ($250K VIP hospitality) for a private stadium suite dinner and film session."`,
          previewEffectsLabel: `-$0.25M Cash · +25% Player Signing Interest · +10 Super-Agent Relationship`,
          cashCostM: 0.25,
        },
        {
          id: 'THREATEN',
          tagLabel: `4. [💼 Counter with Front-Loaded Signing Bonus & Keep on FA Target Board]`,
          statementText: `"Tell ${agentName} our best offer is a front-loaded bonus structure—take 24 hours to compare our contender trajectory against the market."`,
          previewEffectsLabel: `Logs Official Front-Office Counter-Offer on Free Agency Board`,
          cashCostM: 0,
        },
      ],
    };
  }

  // Fallback for any unexpected topic
  const fallbackHeadline = String(ctx.alertHeadline || '').trim();
  const fallbackMessage = String(ctx.alertMessage || '').trim();
  return {
    topicId,
    topicBadgeLabel: '32-OWNER BOARDROOM COALITION',
    modalTitle: fallbackHeadline
      ? `${fallbackHeadline} — ${npcDisplayName}`
      : `Boardroom Coalition & Trade Desk — ${npcDisplayName}`,
    openingDialogue: fallbackMessage
      ? `"Managing Partner, ${fallbackMessage} Let's settle our position right now."`
      : `"Managing Partner, welcome to the League Boardroom table. Where does ${userTeam.city} stand on today's coalition vote and revenue-sharing docket?"`,
    contextAlertNote: fallbackHeadline ? `Agenda Brief: ${fallbackHeadline}` : 'League Office & 32-Owner Boardroom Lock',
    stage2PushbackByStance: {
      EMPOWER: `"Backing the coalition position strengthens ${userTeam.city}'s standing across all 32 owners. Confirm the terms below."`,
      ACCOUNTABILITY: `"Fair point—every franchise wants transparent revenue-sharing and cap governance. Lock in your terms below."`,
      MAKE_DEAL: `"A reciprocal boardroom pact works for both sides. Confirm the deal parameters on the slider desk below."`,
      THREATEN: `"Playing hardball on the boardroom floor gets everyone's attention. Confirm your final position below."`,
    },
    choices: [
      {
        id: 'EMPOWER',
        tagLabel: '1. [Co-Sponsor the Coalition Initiative & Strengthen League Ties]',
        statementText: `"Count ${userTeam.city} in as a full coalition partner on this initiative."`,
        previewEffectsLabel: '+12 Relationship · +8 Boardroom Credibility',
        cashCostM: 0,
      },
      {
        id: 'ACCOUNTABILITY',
        tagLabel: '2. [Demand Equitable Revenue-Sharing & Competitive Safeguards]',
        statementText: `"We'll back the measure provided our market's cap and revenue interests are protected."`,
        previewEffectsLabel: '+8 Authority · +6 Relationship',
        cashCostM: 0,
      },
      {
        id: 'MAKE_DEAL',
        tagLabel: '3. [Seal Reciprocal Boardroom Vote & Committee Alliance]',
        statementText: `"Let's lock in a mutual voting alliance for the upcoming league roll call."`,
        previewEffectsLabel: '+15 Relationship · +2 Whip Votes',
        cashCostM: 0,
      },
      {
        id: 'THREATEN',
        tagLabel: '4. [Hold Firm & Threaten Counter-Coalition Veto]',
        statementText: `"Adjust these terms in ${userTeam.city}'s favor or we'll organize a blocking bloc."`,
        previewEffectsLabel: 'High-Leverage Boardroom Standoff',
        cashCostM: 0,
      },
    ],
  };
}

// ============================================================================
// 2. CHAMPIONSHIP VICTORY PARADE & RING CEREMONY DATA BUILDER
// ============================================================================

export interface ChampionshipParadeQuote {
  speaker: string;
  role: string;
  quote: string;
}

export interface ChampionshipParadeSummary {
  seasonYear: number;
  teamFullName: string;
  city: string;
  record: string;
  finalScore: string;
  opponentName: string;
  mvpName: string;
  merchWindfallM: number;
  fanPulseBonusPct: number;
  alreadyClaimed: boolean;
  quotes: ChampionshipParadeQuote[];
}

export function buildChampionshipParadeData(state: LeagueState): ChampionshipParadeSummary | null {
  if (!isUserReigningChampion(state)) return null;
  // Patch 4.6.1: Strict single-trigger guard — once hosted/dismissed, or once advancing past Offseason Stage 1, return null immediately
  if (state.victoryParadeHosted === true) return null;
  if (state.isReigningChampionBannerVisible === false) return null;
  if (
    state.paradeCompletedForSeason != null &&
    (state.paradeCompletedForSeason === state.seasonYear ||
      state.paradeCompletedForSeason === state.seasonYear - 1)
  ) {
    return null;
  }
  if (
    state.championshipParadeClaimedYear != null &&
    (state.championshipParadeClaimedYear === state.seasonYear ||
      state.championshipParadeClaimedYear === state.seasonYear - 1)
  ) {
    return null;
  }
  if (state.phase === 'Offseason' && (state.week || 1) > 1) return null;
  if (state.phase === 'Regular Season' && state.week > 2) return null;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const hc = state.staff.find((s) => s.id === 'hc') || state.staff[0];
  const qb1 =
    state.roster.find((p) => p.pos === 'QB') ||
    [...state.roster].sort((a, b) => b.ovr - a.ovr)[0];
  const assistantName = state.executiveAssistant?.name || 'Elena Rostova';
  const mayorName = (state.cityHall?.mayorName || 'Mayor Sterling').replace(/^(Mayor\s+)+/i, 'Mayor ');
  const summary = state.lastSeasonSummary;
  const champYear =
    summary?.year || (state.phase === 'Offseason' ? state.seasonYear - 1 : state.seasonYear);
  const record = summary?.record || `${userTeam.wins}-${userTeam.losses}`;
  const opponentName = summary?.championshipOpponent || 'Conference Champion';
  const finalScore = summary?.finalScore || '31-24';
  const mvpName = summary?.mvpName || (qb1 ? `${qb1.pos} ${qb1.name}` : 'Franchise MVP');

  return {
    seasonYear: champYear,
    teamFullName: `${userTeam.city} ${userTeam.name}`,
    city: userTeam.city,
    record,
    finalScore,
    opponentName,
    mvpName,
    merchWindfallM: 18.0,
    fanPulseBonusPct: 15,
    alreadyClaimed: false,
    quotes: [
      {
        speaker: hc?.name || 'Head Coach',
        role: 'Head Coach',
        quote: `"This championship banner belongs to every player, assistant, and fan in ${userTeam.city}. Enjoy the parade—then we reload to repeat!"`,
      },
      {
        speaker: qb1 ? `${qb1.pos} ${qb1.name}` : 'QB1',
        role: 'Franchise Quarterback',
        quote: `"Lifting the Gridiron Bowl trophy after beating ${opponentName} (${finalScore}) is surreal. Ring ceremony at ${state.stadium.name} is going to shake the stadium!"`,
      },
      {
        speaker: /^Mayor\s/i.test(mayorName) ? mayorName : `Mayor ${mayorName}`,
        role: `Mayor of ${userTeam.city}`,
        quote: `"Half a million fans are lining downtown for the ${userTeam.city} ${userTeam.name} Victory Parade! City Hall is proud to hand the franchise the keys to the city."`,
      },
      {
        speaker: assistantName,
        role: 'Chief of Staff',
        quote: `"Boss, Championship merch orders and next season's suite renewals just exploded—+$18.0M in unshared deposit cash and +15% Fan Pulse are ready to book."`,
      },
    ],
  };
}

// ============================================================================
// 3. PHASE-AWARE & STAGE-LOCKED MEDIA WIRE / NEWS FEED GENERATOR
// ============================================================================

export function generatePhaseAwareNewsFeed(state: LeagueState): PhaseAwareMediaStory[] {
  const core = buildCorePhaseAwareNewsFeed(state);
  const voteLog = state.annualOwnersMeetings?.historicVoteLog || [];
  if (voteLog.length === 0) return core;
  const stageNum = Math.max(1, Math.min(6, Math.round(state.week || 1)));
  const phaseLock =
    state.phase === 'Offseason'
      ? `OFFSEASON_STAGE_${stageNum}`
      : `${state.phase.toUpperCase()}_W${state.week}`;
  const voteStories: PhaseAwareMediaStory[] = voteLog.slice(0, 2).map((entry, idx) => ({
    id: `wire_owners_summit_${entry.seasonYear}_${entry.resolutionId}_${idx}`,
    category: 'PALM BEACH OWNERS MEETINGS',
    outlet: 'NFU Boardroom & Competition Wire',
    headline: `OWNERS MEETINGS ROLL CALL — ${entry.passed ? 'PASSED' : 'DEFEATED'} ${entry.yesVotes}-${entry.noVotes}: ${entry.resolutionTitle}`,
    subhead: `Commissioner Arthur Vance closed the 32-owner roll call at Palm Beach Resort (Your Vote: ${entry.userVote}).`,
    body: entry.effectSummary,
    tag: entry.passed ? 'BYLAW RATIFIED' : 'SUPERMAJORITY BLOCKED',
    phaseLock,
  }));
  return [...voteStories, ...core];
}

function buildCorePhaseAwareNewsFeed(state: LeagueState): PhaseAwareMediaStory[] {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const hc = state.staff.find((s) => s.id === 'hc') || state.staff[0];
  const gm = state.staff.find((s) => s.id === 'gm') || state.staff[1] || state.staff[0];
  const reigningChamp = isUserReigningChampion(state);
  const summary = state.lastSeasonSummary;
  const stageNum = Math.max(1, Math.min(6, Math.round(state.week || 1)));
  const stageName = getOffseasonStageDisplayName(stageNum);

  const awards = state.endOfSeasonAwards;
  const mvpWinner = awards?.majorTrophies?.find((t) => t.id === 'MVP')?.winner;
  const firstAllUnion = awards?.firstTeamAllUnion?.[0];
  const secondAllUnion = awards?.secondTeamAllUnion?.[0];
  const bmWire = state.blackMondayWire;
  const topFiring = bmWire?.firings?.[0];
  const topRetiree = bmWire?.retirements?.[0];
  const topCasualty = bmWire?.capCasualties?.[0];
  const topExpiring = [...(state.expiringContractsPool || [])].sort(
    (a, b) => b.player.ovr - a.player.ovr
  )[0];
  const topProspect = (state.customDraftClass || [])[0];
  const sleeperProspect = [...(state.customDraftClass || [])].sort(
    (a, b) => (b.pot - b.ovr) - (a.pot - a.ovr)
  )[0];
  const topFa = [...(state.proceduralFreeAgentPool || [])].sort((a, b) => b.ovr - a.ovr)[0];

  if (state.phase === 'Offseason') {
    const phaseLock = `OFFSEASON_STAGE_${stageNum}`;

    // STAGE 1: Staff Carousel, Retirements & Awards
    if (stageNum === 1) {
      const stories: PhaseAwareMediaStory[] = [];
      if (reigningChamp) {
        stories.push({
          id: `wire_s1_champ_parade_${state.seasonYear}`,
          category: 'GRIDIRON BOWL CHAMPIONS',
          outlet: 'NFU Championship Network',
          headline: `${userTeam.city.toUpperCase()} EXPLODES FOR ${userTeam.name.toUpperCase()} VICTORY PARADE & RING CEREMONY!`,
          subhead: `Reigning champions (${summary?.finalScore || '31-24'} over ${summary?.championshipOpponent || 'Conference Champs'}) plot back-to-back dynasty run under Coach ${hc.name}.`,
          body: `Confetti blanketed downtown ${userTeam.city} today as Managing Partner leadership, Coach ${hc.name}, and MVP standout ${summary?.mvpName || state.roster[0]?.name} celebrated hoisting the Gridiron Bowl trophy. League sources say rival teams are already circling ${userTeam.abbr}'s coordinators ahead of the Staff Carousel.`,
          tag: 'VICTORY PARADE',
          phaseLock,
        });
      } else {
        stories.push({
          id: `wire_s1_awards_gala_${state.seasonYear}`,
          category: 'NFU HONORS GALA',
          outlet: 'Gridiron Gazette',
          headline: mvpWinner
            ? `NFU Honors Gala: ${mvpWinner.name} (${mvpWinner.teamAbbr}) Captures MVP; 1st & 2nd-Team All-Union Unveiled`
            : `${state.seasonYear} NFU Honors Gala Crowns League MVP & 50 All-Union Stars`,
          subhead: `25 positional starters named 1st-Team All-Union (led by ${firstAllUnion?.playerName || 'league elites'}) alongside 25 2nd-Team honorees (${secondAllUnion?.playerName || 'runner-up stars'}).`,
          body: `The red carpet rolled out for the annual NFU Honors & All-Union Awards Ceremony, recognizing 14 major trophies and all 25 positional spots across both 1st-Team and 2nd-Team All-Union rosters as clubs officially pivot into Offseason Stage 1.`,
          tag: 'ALL-UNION GALA',
          phaseLock,
        });
      }

      stories.push({
        id: `wire_s1_black_monday_${state.seasonYear}`,
        category: 'BLACK MONDAY WIRE',
        outlet: 'APEX Front Office Insider',
        headline: topFiring
          ? `Black Monday Shakeup: ${topFiring.formerTeamAbbr} Parts Ways With ${topFiring.roleLabel} ${topFiring.name}`
          : `Black Monday Carousel Opens Across All 32 NFU Coaching & GM Desks`,
        subhead: `${bmWire?.firings?.length || 8} head coaches, coordinators, and executives hit the 350+ Free Agent Staff Marketplace on Day 1.`,
        body: topFiring
          ? `Following ${topFiring.firingReason}, ${topFiring.formerTeamName} opened a prime coaching vacancy—setting off a 32-team poaching scramble. ${userTeam.city} GM ${gm.name} and Coach ${hc.name} are actively reviewing top coordinator candidates.`
          : `Franchises across both the AGC and NGC are aggressively interviewing coordinators and executives as Stage 1 of the Offseason opens.`,
        tag: 'STAFF CAROUSEL',
        phaseLock,
      });

      const casualtySavingsM = topCasualty
        ? Math.max(0.5, (topCasualty.priorSalaryM || 0) - (topCasualty.deadCapHitM || 0))
        : 0;
      stories.push({
        id: `wire_s1_retirements_${state.seasonYear}`,
        category: 'RETIREMENTS & HOF',
        outlet: 'GBN Gridiron Desk',
        headline: topRetiree
          ? `End of an Era: ${topRetiree.posOrRole} ${topRetiree.name} (${topRetiree.teamAbbr}) Announces Retirement After ${topRetiree.seasonsPlayed} Seasons`
          : `Veteran Legends Hang Up Cleats as Ring of Honor & Gridiron Pantheon Ballots Open`,
        subhead: topRetiree
          ? `${topRetiree.name} (${topRetiree.ovr} OVR · ${topRetiree.careerStatLine}) enters Gridiron Pantheon Hall of Fame discussion.`
          : `Owners have one final window to pitch retiring veterans on One More Run or induct franchise icons into the Ring of Honor.`,
        body: `Stage 1 Retirements and Black Monday cap-casualty releases (${topCasualty ? `${topCasualty.player.pos} ${topCasualty.player.name} freed $${casualtySavingsM.toFixed(1)}M` : 'veteran cap resets'}) are reshaping rosters before the Stage 2 Re-Signing window opens.`,
        tag: 'RETIREMENT WIRE',
        phaseLock,
      });

      return stories;
    }

    // STAGE 2: Re-Signing, Franchise Tags & Options
    if (stageNum === 2) {
      return [
        {
          id: `wire_s2_tag_deadline_${state.seasonYear}`,
          category: 'FRANCHISE TAG DEADLINE',
          outlet: 'APEX Cap & Contract Desk',
          headline: topExpiring
            ? `Tag Watch in ${userTeam.city}: Will ${userTeam.abbr} Franchise-Tag ${topExpiring.player.pos} ${topExpiring.player.name} ($${(topExpiring.franchiseTagCost1YrM || 18).toFixed(1)}M)?`
            : `NFU Franchise & Transition Tag Window Reaches 4:00 PM Deadline`,
          subhead: `${(state.expiringContractsPool || []).length} pending free agents await final extension or tag rulings before Stage 3 Combine.`,
          body: `With $${Math.max(0, state.salaryCap - state.roster.reduce((s, p) => s + p.baseSalary + p.signingBonusProrated, 0)).toFixed(1)}M in projected cap flexibility, GM ${gm.name} faces high-stakes extension negotiations and Club Option exercises before unsigned veterans hit the open market.`,
          tag: 'RE-SIGN & TAGS',
          phaseLock,
        },
        {
          id: `wire_s2_cap_casualties_${state.seasonYear}`,
          category: 'CAP CASUALTIES & OPTIONS',
          outlet: 'Gridiron Gazette',
          headline: topCasualty
            ? `Cap-Casualty Wave: ${topCasualty.formerTeamAbbr} Releases ${topCasualty.player.pos} ${topCasualty.player.name} (${topCasualty.player.ovr} OVR)`
            : `Team Option Exercises & Veteran Cap Cuts Sweep League Ahead of Free Agency`,
          subhead: `Clubs exercising 10% buyouts and Post-June 1 designations to clear room for Wave-1 bidding.`,
          body: `Front offices across the NFU are auditing every veteran contract with Team or Player Options on the books. Any unsigned expiring contracts not re-signed or tagged before Stage 3 will flush directly into the Free Agent Frenzy pool.`,
          tag: 'CBA CAP WIRE',
          phaseLock,
        },
        {
          id: `wire_s2_holdouts_${state.seasonYear}`,
          category: 'CONTRACT NEGOTIATIONS',
          outlet: 'SBC Pro Football Wire',
          headline: `${reigningChamp ? `Reigning Champion ${userTeam.city}` : `${userTeam.city} ${userTeam.name}`} Agents Pushing for Top-of-Market Guarantees in Stage 2`,
          subhead: `Compensatory pick projections (CBA Appendix V) loom large if high-AAV veterans walk to rival bidders.`,
          body: `Player representatives are leveraging the rising $${state.salaryCap.toFixed(1)}M NFU salary cap to demand multi-year guarantees. Letting a premier starter walk can return a 3rd- or 4th-round Comp Pick—if ownership stays disciplined in Stage 4 Free Agency.`,
          tag: 'STAGE 2 BUZZ',
          phaseLock,
        },
      ];
    }

    // STAGE 3: Combine, Pro Days & Top-30 Visits
    if (stageNum === 3) {
      return [
        {
          id: `wire_s3_combine_freaks_${state.seasonYear}`,
          category: 'NFU COMBINE WIRE',
          outlet: 'ESN Draft Lab',
          headline: topProspect
            ? `Combine Shocker: ${topProspect.pos} ${topProspect.name} (${topProspect.college}) Blazes Track, Cements #1 Overall Buzz!`
            : `40-Yard Dash Freaks & Broad-Jump Phenoms Steal Spotlight at the NFU Combine`,
          subhead: `Scouts across all 32 teams scrambling to re-grade board after electric on-field workouts.`,
          body: topProspect
            ? `${topProspect.name} (${topProspect.archetype}, projected Round ${topProspect.projectedRound}) turned heads in every positional drill. ${userTeam.city} has ${state.offseasonScoutingHoursRemaining ?? 150} scouting hours left to unlock All-22 tape and Top-30 Visits.`
            : `Speed and explosiveness scores at this year's Combine are forcing front offices to rethink Day-1 draft tiers.`,
          tag: 'COMBINE 40-YARD',
          phaseLock,
        },
        {
          id: `wire_s3_mri_flags_${state.seasonYear}`,
          category: 'TOP-30 MEDICAL CHECKS',
          outlet: 'APEX Scouting Insider',
          headline: `Combine Medical Alert: Top-30 MRI Re-Checks Trigger Late-Round Draft Slides & Sleeper Value`,
          subhead: sleeperProspect
            ? `GM ${gm.name} eyeing high-upside sleeper ${sleeperProspect.pos} ${sleeperProspect.name} (${sleeperProspect.college}) for private Top-30 visit.`
            : `Medical teams working overtime as clubs spend their 30 official facility visit slots.`,
          body: `Every year a handful of projected first-rounders slide due to shoulder or knee MRI flags revealed at the Combine—giving sharp owners who spend their Top-30 Visit slots a massive draft-weekend advantage.`,
          tag: 'TOP-30 VISITS',
          phaseLock,
        },
        {
          id: `wire_s3_no1_rumors_${state.seasonYear}`,
          category: 'DRAFT RUMOR MILL',
          outlet: 'Gridiron Gazette',
          headline: `#1 Overall Pick Smokescreens Intensify as Quarterback-Needy Clubs Explore Trade-Up Packages`,
          subhead: `Private Pro-Day dinners and Coach ${hc.name}'s scheme-fit evaluations dominating league chatter.`,
          body: `Rival GMs are already floating multi-pick trade frameworks ahead of Stage 5. Keep an eye on your team's positional needs before Stage 4 Free Agent Frenzy reshapes the draft board.`,
          tag: 'PRO DAY BUZZ',
          phaseLock,
        },
      ];
    }

    // STAGE 4: Free Agent Frenzy & 89% Cap Floor
    if (stageNum === 4) {
      return [
        {
          id: `wire_s4_wave1_frenzy_${state.seasonYear}`,
          category: 'FREE AGENT FRENZY',
          outlet: 'APEX Free Agency Live',
          headline: topFa
            ? `Wave-1 Frenzy Erupts: 32 Teams Bidding War Over ${topFa.pos} ${topFa.name} (${topFa.ovr} OVR) & Top UFAs!`
            : `Legal Tampering & Wave-1 Free Agent Frenzy Trigger Record Multi-Year Bidding Wars`,
          subhead: `State income tax perks, Championship Contender status, and Practice HQ tiers tipping 100-point Player Interest battles.`,
          body: `Free agents are weighing far more than raw AAV in Stage 4—evaluating signing bonus cash escrow, Coach ${hc.name}'s scheme fit, and ${userTeam.city}'s Practice Facility grade before putting pen to paper.`,
          tag: 'WAVE-1 UFA',
          phaseLock,
        },
        {
          id: `wire_s4_cap_floor_${state.seasonYear}`,
          category: 'CBA 89% CASH FLOOR',
          outlet: 'NFPG Union Ledger',
          headline: `89% CBA Cash Floor Tracker: Cap-Rich Franchises Racing to Hit $${(state.salaryCap * 0.89).toFixed(1)}M Spend Minimum`,
          subhead: `Clubs failing to reach the 89% threshold face automatic NFPG union cash-shortfall penalties.`,
          body: `With the league salary cap at $${state.salaryCap.toFixed(1)}M, GM ${gm.name} and ownership are balancing blockbuster Wave-1 signings against keeping clean rollover flexibility for rookie pool contracts in Stage 5.`,
          tag: '89% CAP FLOOR',
          phaseLock,
        },
        {
          id: `wire_s4_comp_balance_${state.seasonYear}`,
          category: 'COMP PICK FORMULA',
          outlet: 'Gridiron Gazette',
          headline: `Smart Front Offices Watching CBA Appendix V Compensatory Formula During Wave-2 Bargain Hunting`,
          subhead: `Signing released cap casualties does NOT cancel outgoing qualifying free agent comp picks.`,
          body: `Savvy GMs are targeting veteran cap casualties cut on Black Monday to bolster starting depth without sacrificing next year's compensatory draft haul.`,
          tag: 'FREE AGENCY',
          phaseLock,
        },
      ];
    }

    // STAGE 5: 7-Round Draft & UDFA Frenzy
    if (stageNum === 5) {
      const draftedCount = state.offseasonDraftState?.userDraftedRookies?.length || 0;
      const latestDrafted = state.offseasonDraftState?.userDraftedRookies?.[0];
      return [
        {
          id: `wire_s5_draft_grades_${state.seasonYear}`,
          category: '7-ROUND NFU DRAFT',
          outlet: 'ESN Draft War Room',
          headline: latestDrafted
            ? `Instant Draft Grade: ${userTeam.city} Lands ${latestDrafted.prospect.pos} ${latestDrafted.prospect.name} at Pick #${latestDrafted.pickNo}!`
            : `${state.seasonYear} NFU Draft On The Clock: Round 1 Trade-Up Phones Ringing Off the Hook!`,
          subhead: `${draftedCount > 0 ? `${draftedCount} rookies added to ${userTeam.abbr}'s rookie class so far.` : `GM ${gm.name} fielding live trade-up offers on the War Room phone.`}`,
          body: `Draft rooms across all 32 cities are lighting up with blockbuster trade-up proposals, surprise Day-2 positional runs, and high-ceiling sleeper steals that could define the next five seasons.`,
          tag: 'DRAFT WAR ROOM',
          phaseLock,
        },
        {
          id: `wire_s5_udfa_frenzy_${state.seasonYear}`,
          category: 'POST-DRAFT UDFA FRENZY',
          outlet: 'APEX Rookie Wire',
          headline: `Undrafted Free Agent (UDFA) Gems Ready for Post-Round 7 Recruiting Blitz`,
          subhead: `25 hungry undrafted standouts eyeing roster depth charts and guaranteed signing bonuses.`,
          body: `Once Round 7 wraps, franchises immediately pivot to the Post-Draft UDFA Frenzy—offering signing bonuses and clear paths to the 53-man roster or 17-man Practice Squad.`,
          tag: 'UDFA GEMS',
          phaseLock,
        },
        {
          id: `wire_s5_trade_blockbusters_${state.seasonYear}`,
          category: 'DRAFT DAY TRADES',
          outlet: 'SBC Draft Night',
          headline: `Trade-Chart Chaos: Contenders Packaging Future 1sts to Leapfrog Division Rivals`,
          subhead: `Incoming phone offers giving owners real-time leverage to trade back and accumulate draft capital.`,
          body: `Every time a blue-chip prospect falls three spots past projections, the trade phones explode. Watch the incoming War Room Trade-Up Offers panel before locking in your card.`,
          tag: 'TRADE BLOCKBUSTER',
          phaseLock,
        },
      ];
    }

    // STAGE 6: Training Camp, Dev Lab & 53-Man Cutdowns
    return [
      {
        id: `wire_s6_camp_battles_${state.seasonYear}`,
        category: 'TRAINING CAMP BATTLES',
        outlet: 'Gridiron Camp Beat',
        headline: `Pads Popping at ${state.practiceFacility?.campusName || `${userTeam.city} Training Camp`}: Starting Position Battles Heat Up!`,
        subhead: `Coach ${hc.name} evaluating rookies vs. entrenched veterans ahead of the 90-to-53 roster cutdown deadline.`,
        body: `Joint practice scuffles, red-zone 7-on-7 drills, and special teams standouts are deciding the final spots on ${userTeam.city}'s active roster (${state.roster.length} currently in camp).`,
        tag: 'TRAINING CAMP',
        phaseLock,
      },
      {
        id: `wire_s6_dev_lab_${state.seasonYear}`,
        category: 'APEX PERFORMANCE LAB',
        outlet: 'APEX Performance Science',
        headline: `Apex Performance Lab Results: Young Stars Posting Explosive OVR & Dev Trait Breakthroughs!`,
        subhead: `Biomechanical QB mechanics, pass-rush bend, and strength cycles transforming rookie potential into Week 1 readiness.`,
        body: `Front offices investing in elite Practice Facility tiers and targeted 6-week Apex Performance Lab curricula are seeing dramatic leaps from young starters before kickoff.`,
        tag: 'DEV LAB',
        phaseLock,
      },
      {
        id: `wire_s6_cutdowns_${state.seasonYear}`,
        category: 'FINAL 53-MAN CUTDOWNS',
        outlet: 'NFU Transaction Wire',
        headline: `Cutdown Clock Ticking: All 32 Clubs Trimming 90-Man Camp Rosters Down to 53 Active + 17 Practice Squad`,
        subhead: `Waiver claims and surprise veteran releases creating last-minute roster upgrades before Week 1.`,
        body: `Once your roster is locked at 53 active players, click Advance to kick off the ${state.seasonYear} Regular Season!`,
        tag: '53-MAN CUTDOWN',
        phaseLock,
      },
    ];
  }

  // REGULAR SEASON & PLAYOFFS MEDIA WIRE
  const phaseLock = state.phase === 'Playoffs' ? `PLAYOFFS_RD_${state.week}` : `REGULAR_SEASON_WK_${state.week}`;
  const playedGames = (state.schedule || [])
    .flat()
    .filter((g) => g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId));
  const lastGame = playedGames[playedGames.length - 1];
  const injuredStar = (state.roster || [])
    .filter((p) => p.injuryWeeks > 0)
    .sort((a, b) => b.ovr - a.ovr)[0];
  const nextWeekGames = state.schedule?.[state.week - 1] || [];
  const nextGame = nextWeekGames.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const nextOppId = nextGame
    ? nextGame.homeId === state.userTeamId
      ? nextGame.awayId
      : nextGame.homeId
    : null;
  const nextOpp = nextOppId ? state.owners.find((o) => o.id === nextOppId) : null;

  const stories: PhaseAwareMediaStory[] = [];

  if (state.phase === 'Playoffs' && state.playoffs?.championId === state.userTeamId) {
    stories.push({
      id: `wire_po_champ_${state.seasonYear}`,
      category: 'GRIDIRON BOWL CHAMPIONS',
      outlet: 'NFU Championship Network',
      headline: `WORLD CHAMPIONS! ${userTeam.city.toUpperCase()} ${userTeam.name.toUpperCase()} WIN THE ${state.seasonYear} GRIDIRON BOWL!`,
      subhead: `Coach ${hc.name} and ownership celebrate an unforgettable title run — Parade preparations already underway in ${userTeam.city}.`,
      body: `Confetti fell under the stadium lights as ${userTeam.city} clinched the ${state.seasonYear} Gridiron Bowl crown! Advance into Offseason Stage 1 to launch the Awards Gala, Victory Parade, and Dynasty Repeat campaign.`,
      tag: 'CHAMPIONS',
      phaseLock,
    });
  } else if (lastGame) {
    const isHome = lastGame.homeId === state.userTeamId;
    const uScore = isHome ? lastGame.homeScore ?? 0 : lastGame.awayScore ?? 0;
    const oScore = isHome ? lastGame.awayScore ?? 0 : lastGame.homeScore ?? 0;
    const oppTeam = state.owners.find(
      (o) => o.id === (isHome ? lastGame.awayId : lastGame.homeId)
    );
    const won = uScore >= oScore;
    stories.push({
      id: `wire_rs_recap_${state.seasonYear}_${state.week}`,
      category: state.phase === 'Playoffs' ? 'PLAYOFF RECAP' : 'WEEKLY GAME RECAP',
      outlet: 'SBC Sunday Recap',
      headline: won
        ? `${userTeam.city} ${userTeam.name} Roll Past ${oppTeam?.city || 'Rival'} ${uScore}-${oScore}, Move to ${userTeam.wins}-${userTeam.losses}`
        : `Tough ${oScore}-${uScore} Loss to ${oppTeam?.city || 'Rival'} Leaves ${userTeam.city} (${userTeam.wins}-${userTeam.losses}) Seeking Answers`,
      subhead: nextOpp
        ? `Quick turnaround ahead: Week ${state.week} showdown against ${nextOpp.city} ${nextOpp.name} (${nextOpp.wins}-${nextOpp.losses}).`
        : `Playoff seeding battles tightening across both the AGC and NGC.`,
      body: won
        ? `Coach ${hc.name}'s game plan delivered in crunch time as ${userTeam.abbr} protected the football and boosted Locker Room Chemistry (${state.lockerRoomChemistry}%).`
        : `Beat writers are scrutinizing 4th-quarter play-calling and trench execution as Coach ${hc.name} revamps the Mon–Fri practice script.`,
      tag: won ? 'VICTORY RECAP' : 'POST-GAME PULSE',
      phaseLock,
    });
  } else {
    stories.push({
      id: `wire_rs_preview_${state.seasonYear}_${state.week}`,
      category: `${state.phase.toUpperCase()} KICKOFF`,
      outlet: 'GBN GameDay Wire',
      headline: nextOpp
        ? `Week ${state.week} Preview: ${userTeam.city} ${userTeam.name} (${userTeam.wins}-${userTeam.losses}) Set to Clash With ${nextOpp.city} ${nextOpp.name}`
        : `${state.seasonYear} ${state.phase} Underway: ${userTeam.city} ${userTeam.name} Eyes Postseason Push`,
      subhead: `${reigningChamp ? 'Defending Gridiron Bowl Champions' : `${userTeam.city}`} enter Week ${state.week} at ${userTeam.ovr} Team OVR.`,
      body: `Coaching staffs have finalized their Week ${state.week} depth charts and gameplan counters. Watch live in the Luxury Box or simulate Sunday's slate from the Top Bar.`,
      tag: `WEEK ${state.week} PREVIEW`,
      phaseLock,
    });
  }

  stories.push({
    id: `wire_rs_injury_trade_${state.seasonYear}_${state.week}`,
    category: injuredStar ? 'INJURY REPORT' : 'TRADE DEADLINE & PLAYOFF RACE',
    outlet: 'APEX League Insider',
    headline: injuredStar
      ? `Injury Wire: ${userTeam.abbr} ${injuredStar.pos} ${injuredStar.name} (${injuredStar.ovr} OVR) Out ${injuredStar.injuryWeeks} Wk(s) (${injuredStar.injuryType || 'Lower Body'})`
      : state.week <= (state.rules?.tradeDeadlineWeek || 9)
      ? `Week ${state.rules?.tradeDeadlineWeek || 9} Trade Deadline Heating Up as Buyers Target Impact Starters`
      : `Playoff Seeding Race: Division Leaders Battling for #1 Seed & First-Round Bye`,
    subhead: injuredStar
      ? `Training room & depth chart adjustments underway ahead of Week ${state.week} kickoff.`
      : `GM ${gm.name} monitoring rival Trade Blocks and waiver claims across all 32 rosters.`,
    body: injuredStar
      ? `Medical staff is monitoring ${injuredStar.name}'s recovery timeline closely. Check the Visual Depth Chart to confirm backup chemistry tethers and snap loads.`
      : `Standings tiebreakers and conference records are tightening fast—every divisional win carries double leverage in the 14-team playoff bracket.`,
    tag: injuredStar ? 'INJURY REPORT' : 'LEAGUE BUZZ',
    phaseLock,
  });

  return stories;
}

// ============================================================================
// PATCH 6.3.8: OOTP / MADDEN 3-TAB CAREER STATS, YEAR-BY-YEAR W-L LEDGER &
// TROPHY RESUME GENERATOR FOR ALL PLAYERS, COACHES & EXECUTIVES
// ============================================================================

export interface PersonCareerDossierBundle {
  employmentStatusPill: {
    statusKind:
      | 'ACTIVE_USER'
      | 'FREE_AGENT_CANDIDATE'
      | 'BLACK_MONDAY_REDEMPTION'
      | 'RIVAL_TARGET';
    badgeLabel: string;
    tone: 'emerald' | 'amber' | 'rose' | 'sky';
    isFreeAgentCandidate: boolean;
    isRivalTarget: boolean;
    candidateRoleId?: string;
    candidateAskSalaryM?: number;
  };
  careerSnapshotStrip: {
    seasonsCount: number;
    primaryRecordLabel: string;
    playoffBerthsLabel: string;
    ringsCount: number;
    ringsLabel: string;
    majorAwardsLabel: string;
  };
  careerStatsTable: {
    tableKind: 'PLAYER' | 'COACH' | 'EXECUTIVE';
    tableTitle: string;
    formerPlayerCareerBanner?: string;
    columns: string[];
    rows: {
      year: number;
      teamAbbr: string;
      cells: string[];
      isCurrentSeason?: boolean;
      isChampionshipYear?: boolean;
    }[];
    totalsLabel: string;
    totalsCells: string[];
  };
  accomplishmentsBundle: {
    championshipRings: {
      year: number;
      teamAbbr: string;
      titleLabel: string;
      scoreNote: string;
    }[];
    majorAwards: {
      year: number;
      awardTitle: string;
      teamAbbr: string;
      detailNote: string;
    }[];
    draftAndAlmaMaterPedigree: {
      draftYear: number;
      roundLabel: string;
      overallPickLabel: string;
      draftedByTeamAbbr: string;
      almaMaterCollege: string;
      hometownLabel: string;
      careerEarningsM: number;
    };
    transactionHistory: {
      year: number;
      dateOrPhaseLabel: string;
      typeBadge: string;
      summaryText: string;
    }[];
  };
  cSuiteExecutivePillars?: {
    roleTitle: string;
    archetype: string;
    almaMaterCollege: string;
    hometownLabel: string;
    salaryM: number;
    yearsRemaining: number;
    buyoutM: number;
    pillars: { code: string; label: string; val: number }[];
  };
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

const DOSSIER_COLLEGES = [
  'Ohio State',
  'Alabama',
  'Georgia',
  'Michigan',
  'LSU',
  'Texas',
  'USC',
  'Notre Dame',
  'Penn State',
  'Oregon',
  'Clemson',
  'Florida State',
  'Miami (FL)',
  'Stanford',
  'Iowa',
  'Wisconsin',
];

const DOSSIER_HOMETOWNS = [
  'Atlanta, GA',
  'Dallas, TX',
  'Miami, FL',
  'Los Angeles, CA',
  'Chicago, IL',
  'Houston, TX',
  'Cleveland, OH',
  'Detroit, MI',
  'New Orleans, LA',
  'Philadelphia, PA',
  'Charlotte, NC',
  'Pittsburgh, PA',
];

export function buildPersonCareerDossierBundle(
  state: LeagueState,
  target: RpgNpcTarget
): PersonCareerDossierBundle {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const allTeamAbbrs = state.owners.map((o) => o.abbr);
  const seed = deterministicHash(`${target.entityType}_${target.entityId}`);
  const pickAbbr = (offset: number) =>
    allTeamAbbrs[(seed + offset * 7) % Math.max(1, allTeamAbbrs.length)] || 'NJT';

  // --------------------------------------------------------------------------
  // CASE 1: PLAYER OR RIVAL_PLAYER
  // --------------------------------------------------------------------------
  if (
    target.entityType === 'PLAYER' ||
    target.entityType === 'RIVAL_PLAYER' ||
    isPlayerEntityTarget(target)
  ) {
    const isOnActive53 = state.roster.some((p) => p.id === target.entityId);
    const isOnPs = (state.practiceSquad || []).some((p) => p.id === target.entityId);
    const isExpiring = (state.expiringContractsPool || []).some(
      (e) => e.player.id === target.entityId
    );
    const rivalOwner = state.owners.find(
      (o) =>
        !o.isUser &&
        ((o.rivalRoster || []).some((p) => p.id === target.entityId) ||
          (state.allTeamsLeagueRosters?.[o.id]?.roster || []).some(
            (p) => p.id === target.entityId
          ))
    );
    const capCas = (state.blackMondayWire?.capCasualties || []).find(
      (c) => c.id === target.entityId || c.player.id === target.entityId
    );
    const udfaCand = findUdfaCandidateForTarget(state, target);
    const draftProspect = (state.customDraftClass || []).find((pr) => pr.id === target.entityId);

    const directPlayer: Player | undefined =
      state.roster.find((p) => p.id === target.entityId) ||
      (state.practiceSquad || []).find((p) => p.id === target.entityId) ||
      (state.expiringContractsPool || []).find((e) => e.player.id === target.entityId)?.player ||
      (state.proceduralFreeAgentPool || []).find((p) => p.id === target.entityId) ||
      (state.waiverWire || []).find((w) => w.player.id === target.entityId)?.player ||
      capCas?.player ||
      (rivalOwner
        ? (state.allTeamsLeagueRosters?.[rivalOwner.id]?.roster || rivalOwner.rivalRoster || []).find(
            (p) => p.id === target.entityId
          )
        : undefined);

    const player: Player | undefined =
      directPlayer || (udfaCand ? synthesizePlayerFromUdfa(udfaCand) : undefined);

    const isUnsignedUdfa = Boolean(udfaCand) && !isOnActive53 && !isOnPs && !isExpiring && !rivalOwner;
    const isUnsignedProspect = Boolean(draftProspect) && !isOnActive53 && !isOnPs && !isExpiring && !rivalOwner;

    const pAge = udfaCand?.age || draftProspect?.age || player?.age || Number(target.contextPayload?.playerAge || 22);
    const pOvr = udfaCand?.ovr || draftProspect?.ovr || player?.ovr || Number(target.contextPayload?.playerOvr || 56);
    const pPos = udfaCand?.pos || draftProspect?.pos || player?.pos || String(target.contextPayload?.playerPos || 'WR');
    const pName =
      udfaCand?.name ||
      draftProspect?.name ||
      player?.name ||
      String(target.contextPayload?.playerName || 'Undrafted Prospect');
    const salaryM = isUnsignedUdfa
      ? 0.88
      : Number(((player?.baseSalary || 0.88) + (player?.signingBonusProrated || 0.12)).toFixed(2));
    const yearsLeft = isUnsignedUdfa ? 3 : player?.yearsLeft ?? 2;

    const isFreeAgentPlayer =
      !isOnActive53 && !isOnPs && !isExpiring && !rivalOwner && !draftProspect && !isUnsignedUdfa;

    const employmentStatusPill: PersonCareerDossierBundle['employmentStatusPill'] =
      isOnActive53 || isOnPs || isExpiring
        ? {
            statusKind: 'ACTIVE_USER',
            badgeLabel: `🟢 ACTIVE ${userTeam.abbr} ROSTER ($${salaryM.toFixed(2)}M/yr · ${yearsLeft} Yrs Left)`,
            tone: 'emerald',
            isFreeAgentCandidate: false,
            isRivalTarget: false,
          }
        : isUnsignedUdfa && udfaCand
        ? {
            statusKind: 'FREE_AGENT_CANDIDATE',
            badgeLabel: `🎓 UNDRAFTED ROOKIE · CAMP STANDOUT (0 Pro Seasons · ${udfaCand.college})`,
            tone: 'emerald',
            isFreeAgentCandidate: true,
            isRivalTarget: false,
            candidateAskSalaryM: 0.88,
          }
        : capCas
        ? {
            statusKind: 'BLACK_MONDAY_REDEMPTION',
            badgeLabel: `🔥 CAP-CASUALTY FREE AGENT — SEEKING CONTENDER (Former ${capCas.formerTeamAbbr} · Seeking $${salaryM.toFixed(2)}M/yr)`,
            tone: 'rose',
            isFreeAgentCandidate: true,
            isRivalTarget: false,
            candidateAskSalaryM: salaryM,
          }
        : isFreeAgentPlayer || draftProspect
        ? {
            statusKind: 'FREE_AGENT_CANDIDATE',
            badgeLabel: draftProspect
              ? `🎓 ${state.seasonYear} DRAFT PROSPECT CANDIDATE (0 Pro Seasons · Projected 4-Yr Rookie Scale)`
              : `🔓 UNRESTRICTED FREE AGENT CANDIDATE (Seeking $${salaryM.toFixed(2)}M/yr · ${Math.min(4, Math.max(1, yearsLeft))} Yrs)`,
            tone: 'amber',
            isFreeAgentCandidate: !draftProspect,
            isRivalTarget: false,
            candidateAskSalaryM: salaryM,
          }
        : {
            statusKind: 'RIVAL_TARGET',
            badgeLabel: `🎯 RIVAL ${rivalOwner?.abbr || 'NFU'} ROSTER (Trade / Acquire Target · $${salaryM.toFixed(2)}M/yr)`,
            tone: 'sky',
            isFreeAgentCandidate: false,
            isRivalTarget: true,
          };

    const seasonsCount =
      isUnsignedUdfa || isUnsignedProspect
        ? 0
        : Math.max(
            0,
            Math.min(
              16,
              typeof player?.accruedSeasons === 'number'
                ? player.accruedSeasons
                : Math.max(1, pAge - 22)
            )
          );
    const startYear = seasonsCount > 0 ? state.seasonYear - seasonsCount + 1 : state.seasonYear;
    const draftedTeamAbbr =
      isUnsignedUdfa
        ? 'UDFA'
        : isUnsignedProspect
        ? 'DRAFT'
        : seasonsCount <= 4 && (isOnActive53 || isOnPs)
        ? userTeam.abbr
        : rivalOwner
        ? rivalOwner.abbr
        : pickAbbr(1);
    const currentTeamAbbr =
      isUnsignedUdfa
        ? 'UDFA'
        : isUnsignedProspect
        ? 'DRAFT'
        : isOnActive53 || isOnPs || isExpiring
        ? userTeam.abbr
        : rivalOwner
        ? rivalOwner.abbr
        : capCas?.formerTeamAbbr || pickAbbr(2);

    // Position category for stat columns
    const posGroup: 'QB' | 'RB' | 'WR_TE' | 'OL' | 'DEF' | 'KP' =
      pPos === 'QB'
        ? 'QB'
        : pPos === 'RB'
        ? 'RB'
        : pPos === 'WR' || pPos === 'TE'
        ? 'WR_TE'
        : pPos === 'OL'
        ? 'OL'
        : pPos === 'K' || pPos === 'P'
        ? 'KP'
        : 'DEF';

    const columns =
      posGroup === 'QB'
        ? ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'CMP/ATT', 'PASS YDS', 'TD / INT', 'RTG']
        : posGroup === 'RB'
        ? ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'RUSH ATT', 'RUSH YDS', 'YPC', 'RUSH TD', 'REC / YDS']
        : posGroup === 'WR_TE'
        ? ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'TGT', 'REC', 'REC YDS', 'YPR', 'REC TD']
        : posGroup === 'OL'
        ? ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'OFF SNAPS', 'PANCAKES', 'SACKS ALLOWED', 'BLOCK GRADE']
        : posGroup === 'KP'
        ? ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'FGM / FGA', 'FG%', 'LONG', 'XPM / XPA', 'PUNTS / AVG']
        : ['YEAR', 'TEAM', 'AGE', 'GP/GS', 'TACKLES', 'SACKS', 'TFL / QBH', 'INT / PD', 'FF'];

    const rows: PersonCareerDossierBundle['careerStatsTable']['rows'] = [];
    let totGp = 0;
    let totGs = 0;
    let totA = 0;
    let totB = 0;
    let totC = 0;
    let totD = 0;
    let totE = 0;
    let totF = 0;

    const liveStat = (player as unknown as { seasonStats?: Record<string, number> })?.seasonStats;

    for (let i = 0; i < seasonsCount; i++) {
      const yr = startYear + i;
      const ageAtYr = Math.max(21, pAge - (seasonsCount - 1 - i));
      const isCur = yr === state.seasonYear;
      const tm =
        i < Math.max(1, seasonsCount - 2) ? draftedTeamAbbr : currentTeamAbbr;
      const yrSeed = deterministicHash(`${player?.id || target.entityId}_${yr}`);
      const isStarterSeason = pOvr >= 77 || i >= 1;
      const gp = isCur && liveStat && liveStat.gamesPlayed > 0
        ? liveStat.gamesPlayed
        : isCur && state.phase === 'Regular Season'
        ? Math.max(1, state.week - 1)
        : 15 + (yrSeed % 3);
      const gs = isStarterSeason ? gp : Math.max(0, (yrSeed % 5));
      totGp += gp;
      totGs += gs;
      const scale = Math.max(0.25, gp / 17) * (isStarterSeason ? 1 : 0.38) * (pOvr / 82);

      if (posGroup === 'QB') {
        const att =
          isCur && liveStat && liveStat.passAttempts > 0
            ? liveStat.passAttempts
            : Math.round((460 + (yrSeed % 120)) * scale);
        const cmp =
          isCur && liveStat && liveStat.passAttempts > 0
            ? liveStat.passCompletions
            : Math.round(att * (0.62 + ((pOvr - 70) * 0.003)));
        const yds =
          isCur && liveStat && liveStat.passAttempts > 0
            ? liveStat.passYards
            : Math.round(cmp * (10.6 + (yrSeed % 18) * 0.1));
        const td =
          isCur && liveStat && liveStat.passAttempts > 0
            ? liveStat.passTds
            : Math.max(1, Math.round((24 + (yrSeed % 14)) * scale));
        const ints =
          isCur && liveStat && liveStat.passAttempts > 0
            ? liveStat.passInts
            : Math.max(1, Math.round((8 + (yrSeed % 7)) * Math.max(0.3, gp / 17)));
        const rtg = (84 + (pOvr - 72) * 0.85 + ((yrSeed % 9) - 4)).toFixed(1);
        totA += cmp;
        totB += att;
        totC += yds;
        totD += td;
        totE += ints;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            `${cmp}/${att}`,
            yds.toLocaleString(),
            `${td} TD / ${ints} INT`,
            rtg,
          ],
        });
      } else if (posGroup === 'RB') {
        const att =
          isCur && liveStat && liveStat.rushAttempts > 0
            ? liveStat.rushAttempts
            : Math.max(12, Math.round((215 + (yrSeed % 70)) * scale));
        const yds =
          isCur && liveStat && liveStat.rushAttempts > 0
            ? liveStat.rushYards
            : Math.round(att * (4.1 + ((pOvr - 72) * 0.035)));
        const ypc = (yds / Math.max(1, att)).toFixed(1);
        const td =
          isCur && liveStat && liveStat.rushAttempts > 0
            ? liveStat.rushTds
            : Math.max(1, Math.round((8 + (yrSeed % 7)) * scale));
        const rec =
          isCur && liveStat && liveStat.receptions > 0
            ? liveStat.receptions
            : Math.max(4, Math.round((34 + (yrSeed % 22)) * scale));
        const recYds =
          isCur && liveStat && liveStat.receptions > 0
            ? liveStat.receivingYards
            : Math.round(rec * 7.8);
        totA += att;
        totB += yds;
        totC += td;
        totD += rec;
        totE += recYds;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            String(att),
            yds.toLocaleString(),
            ypc,
            String(td),
            `${rec} / ${recYds} yds`,
          ],
        });
      } else if (posGroup === 'WR_TE') {
        const rec =
          isCur && liveStat && liveStat.receptions > 0
            ? liveStat.receptions
            : Math.max(8, Math.round(((pPos === 'TE' ? 58 : 74) + (yrSeed % 28)) * scale));
        const tgt =
          isCur && liveStat && liveStat.targets > 0
            ? liveStat.targets
            : Math.round(rec * 1.42);
        const yds =
          isCur && liveStat && liveStat.receptions > 0
            ? liveStat.receivingYards
            : Math.round(rec * ((pPos === 'TE' ? 10.8 : 13.2) + (yrSeed % 15) * 0.1));
        const ypr = (yds / Math.max(1, rec)).toFixed(1);
        const td =
          isCur && liveStat && liveStat.receptions > 0
            ? liveStat.receivingTds
            : Math.max(1, Math.round((6 + (yrSeed % 7)) * scale));
        totA += tgt;
        totB += rec;
        totC += yds;
        totD += td;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            String(tgt),
            String(rec),
            yds.toLocaleString(),
            ypr,
            String(td),
          ],
        });
      } else if (posGroup === 'OL') {
        const snaps =
          isCur && liveStat && liveStat.offensiveSnapsPlayed > 0
            ? liveStat.offensiveSnapsPlayed
            : Math.round(gp * (isStarterSeason ? 64 : 18));
        const pancakes =
          isCur && liveStat && liveStat.pancakeBlocks > 0
            ? liveStat.pancakeBlocks
            : Math.max(2, Math.round((22 + (yrSeed % 16)) * scale));
        const sacksAllowed =
          isCur && liveStat && liveStat.offensiveSnapsPlayed > 0
            ? liveStat.sacksAllowed
            : Math.max(0, Math.round((6 - (pOvr - 75) * 0.2 + (yrSeed % 3)) * Math.max(0.3, gp / 17)));
        const grade = (72 + (pOvr - 72) * 0.9 + ((yrSeed % 7) - 3)).toFixed(1);
        totA += snaps;
        totB += pancakes;
        totC += sacksAllowed;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            snaps.toLocaleString(),
            String(pancakes),
            String(sacksAllowed),
            `${grade} Grade`,
          ],
        });
      } else if (posGroup === 'KP') {
        const fga =
          isCur && liveStat && liveStat.fgAttempted > 0
            ? liveStat.fgAttempted
            : Math.max(4, Math.round(32 * Math.max(0.3, gp / 17)));
        const fgm =
          isCur && liveStat && liveStat.fgAttempted > 0
            ? liveStat.fgMade
            : Math.min(fga, Math.round(fga * (0.84 + (pOvr - 75) * 0.004)));
        const fgPct = ((fgm / Math.max(1, fga)) * 100).toFixed(1) + '%';
        const lng = 51 + (yrSeed % 11);
        const xpa = Math.max(5, Math.round(42 * Math.max(0.3, gp / 17)));
        const xpm = Math.min(xpa, xpa - (yrSeed % 2));
        const punts = Math.round(56 * Math.max(0.3, gp / 17));
        totA += fgm;
        totB += fga;
        totC += Math.max(totC, lng);
        totD += xpm;
        totE += xpa;
        totF += punts;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            `${fgm}/${fga}`,
            fgPct,
            `${lng} yds`,
            `${xpm}/${xpa}`,
            `${punts} (47.${yrSeed % 9} avg)`,
          ],
        });
      } else {
        const isDb = pPos === 'CB' || pPos === 'S';
        const isDl = pPos === 'DL';
        const tkl =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.totalTackles
            : Math.max(10, Math.round(((isDb ? 58 : isDl ? 48 : 96) + (yrSeed % 24)) * scale));
        const sacks =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.sacks
            : Number((((isDl ? 7.5 : isDb ? 1.0 : 3.5) + (yrSeed % 5)) * scale).toFixed(1));
        const tfl =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.tacklesForLoss
            : Math.max(1, Math.round(((isDl ? 12 : 7) + (yrSeed % 6)) * scale));
        const qbh = Math.round(sacks * 2.1 + (yrSeed % 5));
        const ints =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.interceptionsDef
            : isDb
            ? Math.max(1, Math.round((3 + (yrSeed % 4)) * scale))
            : yrSeed % 2;
        const pd =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.passesDefended
            : Math.max(ints, Math.round(((isDb ? 11 : 3) + (yrSeed % 6)) * scale));
        const ff =
          isCur && liveStat && liveStat.totalTackles > 0
            ? liveStat.forcedFumbles
            : Math.max(0, Math.round((1 + (yrSeed % 3)) * scale));
        totA += tkl;
        totB = Number((totB + sacks).toFixed(1));
        totC += tfl;
        totD += qbh;
        totE += ints;
        totF += pd;
        rows.push({
          year: yr,
          teamAbbr: tm,
          isCurrentSeason: isCur,
          cells: [
            String(yr),
            tm,
            String(ageAtYr),
            `${gp}/${gs}`,
            String(tkl),
            sacks.toFixed(1),
            `${tfl} TFL / ${qbh} QBH`,
            `${ints} INT / ${pd} PD`,
            String(ff),
          ],
        });
      }
    }

    const totalsCells =
      seasonsCount === 0
        ? [
            'CAREER TOTALS',
            '0 Yrs',
            String(pAge),
            '0/0',
            ...Array.from({ length: Math.max(0, columns.length - 4) }, () => '—'),
          ]
        : posGroup === 'QB'
        ? [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            `${totA}/${totB}`,
            totC.toLocaleString(),
            `${totD} TD / ${totE} INT`,
            (86 + (pOvr - 72) * 0.8).toFixed(1),
          ]
        : posGroup === 'RB'
        ? [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            totA.toLocaleString(),
            totB.toLocaleString(),
            (totB / Math.max(1, totA)).toFixed(1),
            String(totC),
            `${totD} / ${totE.toLocaleString()} yds`,
          ]
        : posGroup === 'WR_TE'
        ? [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            totA.toLocaleString(),
            totB.toLocaleString(),
            totC.toLocaleString(),
            (totC / Math.max(1, totB)).toFixed(1),
            String(totD),
          ]
        : posGroup === 'OL'
        ? [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            totA.toLocaleString(),
            String(totB),
            String(totC),
            `${(74 + (pOvr - 72) * 0.85).toFixed(1)} Career Grade`,
          ]
        : posGroup === 'KP'
        ? [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            `${totA}/${totB}`,
            `${((totA / Math.max(1, totB)) * 100).toFixed(1)}%`,
            `${totC} yds`,
            `${totD}/${totE}`,
            `${totF} Punts`,
          ]
        : [
            'CAREER TOTALS',
            `${seasonsCount} Yrs`,
            '—',
            `${totGp}/${totGs}`,
            totA.toLocaleString(),
            totB.toFixed(1),
            `${totC} TFL / ${totD} QBH`,
            `${totE} INT / ${totF} PD`,
            `${Math.max(1, Math.round(seasonsCount * 1.2))} FF`,
          ];

    const ringsCount =
      seasonsCount === 0 || isUnsignedUdfa || isUnsignedProspect
        ? 0
        : (isOnActive53 && state.isReigningChampion ? 1 : 0) +
          (seasonsCount >= 5 && pOvr >= 82 ? (seed % 2) + 1 : seasonsCount >= 4 && pOvr >= 86 ? 1 : 0);
    const championshipRings: PersonCareerDossierBundle['accomplishmentsBundle']['championshipRings'] =
      [];
    for (let r = 0; r < ringsCount; r++) {
      const ringYr =
        r === 0 && isOnActive53 && state.isReigningChampion
          ? state.seasonYear - 1
          : Math.max(startYear, state.seasonYear - 2 - r * 2);
      championshipRings.push({
        year: ringYr,
        teamAbbr: r === 0 ? currentTeamAbbr : draftedTeamAbbr,
        titleLabel: `🏆 ${ringYr} Gridiron Bowl World Champion`,
        scoreNote: `Defeated ${pickAbbr(r + 5)} ${27 + ((seed + r) % 10)}-${17 + ((seed + r) % 7)}`,
      });
    }

    const majorAwards: PersonCareerDossierBundle['accomplishmentsBundle']['majorAwards'] = [];
    if (seasonsCount > 0 && !isUnsignedUdfa && !isUnsignedProspect) {
      if (pOvr >= 88) {
        majorAwards.push({
          year: state.seasonYear - 1,
          awardTitle:
            posGroup === 'DEF'
              ? '🛡️ All-Union Defensive Player of the Year Finalist & 1st-Team All-Union'
              : '🏅 1st-Team All-Union Selection',
          teamAbbr: currentTeamAbbr,
          detailNote: `Voted top-tier ${pPos} across the 32-club NFU ballot`,
        });
      }
      if (pOvr >= 80) {
        majorAwards.push({
          year: Math.max(startYear, state.seasonYear - 1),
          awardTitle: '⭐ All-Union 2nd-Team / Pro Showcase Selection',
          teamAbbr: currentTeamAbbr,
          detailNote: `Recognized for elite positional efficiency (${pOvr} OVR)`,
        });
      }
      if (seasonsCount >= 2) {
        majorAwards.push({
          year: startYear,
          awardTitle: '🎓 NFU All-Rookie Team Honoree',
          teamAbbr: draftedTeamAbbr,
          detailNote: `Breakout rookie campaign (${startYear} Draft Class)`,
        });
      }
    }

    const draftRound = pOvr >= 84 ? 1 : pOvr >= 78 ? 2 : pOvr >= 73 ? 3 : 4 + (seed % 4);
    const overallPick = (draftRound - 1) * 32 + 1 + (seed % 32);
    const almaMater =
      udfaCand?.college ||
      draftProspect?.almaMaterCollege ||
      draftProspect?.college ||
      player?.almaMaterCollege ||
      player?.college ||
      DOSSIER_COLLEGES[seed % DOSSIER_COLLEGES.length];
    const hometown =
      [player?.hometownCity, player?.hometownState].filter(Boolean).join(', ') ||
      DOSSIER_HOMETOWNS[seed % DOSSIER_HOMETOWNS.length];

    const playoffBerths =
      seasonsCount === 0
        ? 0
        : Math.min(
            seasonsCount,
            Math.max(ringsCount, Math.round(seasonsCount * (pOvr >= 80 ? 0.55 : 0.35)))
          );

    return {
      employmentStatusPill,
      careerSnapshotStrip: {
        seasonsCount,
        primaryRecordLabel:
          seasonsCount === 0
            ? 'Career GP/GS: 0 GP / 0 GS (Rookie)'
            : `Career GP/GS: ${totGp} GP / ${totGs} GS`,
        playoffBerthsLabel: `Playoff Berths: ${playoffBerths}`,
        ringsCount,
        ringsLabel:
          ringsCount > 0
            ? `Gridiron Bowl Rings: ${ringsCount} 🏆 (${championshipRings.map((c) => c.year).join(', ')})`
            : 'Gridiron Bowl Rings: 0 🏆',
        majorAwardsLabel: isUnsignedUdfa
          ? `Undrafted Rookie · ${udfaCand?.scoutedTag || 'Camp Standout'}`
          : isUnsignedProspect
          ? `Collegiate Draft Prospect · ${almaMater}`
          : majorAwards.length > 0
          ? `${majorAwards.length}× Career Honors (${majorAwards[0].awardTitle.replace(/^[^\w]+/, '').split(' ')[0]}...)`
          : 'Active NFU Contributor',
      },
      careerStatsTable: {
        tableKind: 'PLAYER',
        tableTitle:
          seasonsCount === 0
            ? `Rookie Scouting Profile (${pPos} ${pName} · 0 Pro Seasons)`
            : `Year-by-Year NFU Player Statistics (${pPos} ${pName} · ${seasonsCount} Seasons)`,
        columns,
        rows,
        totalsLabel: `CAREER TOTALS (${seasonsCount} Seasons)`,
        totalsCells,
      },
      accomplishmentsBundle: {
        championshipRings,
        majorAwards,
        draftAndAlmaMaterPedigree: {
          draftYear: startYear,
          roundLabel: isUnsignedUdfa
            ? 'Undrafted (UDFA)'
            : isUnsignedProspect
            ? `Projected Rd ${draftProspect?.projectedRound || 1}`
            : `Round ${draftRound}`,
          overallPickLabel: isUnsignedUdfa
            ? 'Undrafted Free Agent'
            : isUnsignedProspect
            ? `Draft Rank #${draftProspect?.rank || 1}`
            : `Pick #${overallPick} Overall`,
          draftedByTeamAbbr: draftedTeamAbbr,
          almaMaterCollege: almaMater,
          hometownLabel: hometown,
          careerEarningsM:
            seasonsCount === 0 ? 0 : Number((seasonsCount * salaryM * 0.85).toFixed(2)),
        },
        transactionHistory: isUnsignedUdfa
          ? [
              {
                year: state.seasonYear,
                dateOrPhaseLabel: `${state.seasonYear} Post-Draft`,
                typeBadge: 'UDFA',
                summaryText: `Entered ${state.seasonYear} NFU Undrafted Free Agent pool out of ${almaMater} (${udfaCand?.scoutedTag || 'Camp Standout'}).`,
              },
            ]
          : isUnsignedProspect
          ? [
              {
                year: state.seasonYear,
                dateOrPhaseLabel: `${state.seasonYear} Draft Class`,
                typeBadge: 'PROSPECT',
                summaryText: `Declared for the ${state.seasonYear} NFU Draft out of ${almaMater}.`,
              },
            ]
          : [
              {
                year: startYear,
                dateOrPhaseLabel: `${startYear} NFU Draft`,
                typeBadge: 'DRAFTED',
                summaryText: `Selected by ${draftedTeamAbbr} in Round ${draftRound} (Pick #${overallPick} Overall) out of ${almaMater}.`,
              },
              ...(seasonsCount > 4
                ? [
                    {
                      year: startYear + 4,
                      dateOrPhaseLabel: `${startYear + 4} Offseason`,
                      typeBadge: 'EXTENSION / FA',
                      summaryText: `Signed multi-year veteran contract with ${currentTeamAbbr} ($${salaryM.toFixed(2)}M/yr AAV).`,
                    },
                  ]
                : []),
              ...(isFreeAgentPlayer
                ? [
                    {
                      year: state.seasonYear,
                      dateOrPhaseLabel: `${state.seasonYear} Market`,
                      typeBadge: 'FREE AGENT',
                      summaryText: `Entered Unrestricted Free Agency seeking $${salaryM.toFixed(2)}M/yr.`,
                    },
                  ]
                : []),
            ],
      },
    };
  }

  // --------------------------------------------------------------------------
  // CASE 2: STAFF / COACH / C-SUITE EXECUTIVE / OTHER WORLD ENTITIES
  // --------------------------------------------------------------------------
  const normId = (target.entityId || '').toLowerCase();
  const faCand = (state.staffMarketplace?.freeAgentPool || []).find(
    (c) => c.id.toLowerCase() === normId
  );
  const bmFiring = (state.blackMondayWire?.firings || []).find(
    (f) => f.id.toLowerCase() === normId
  );
  const userStaff = state.staff.find((s) => s.id.toLowerCase() === normId);
  const isUserCSuite =
    normId === 'ceo' || normId === 'team_president' || normId === 'president';
  const userCSuiteExec = isUserCSuite
    ? normId === 'ceo'
      ? state.cSuite?.ceo
      : state.cSuite?.president
    : undefined;

  let rivalTeamOwner = state.owners.find(
    (o) => !o.isUser && o.id === String(target.contextPayload?.rivalTeamId || '')
  );
  let rivalStaffMember: StaffMember | undefined;
  for (const [tId, org] of Object.entries(state.allTeamsLeagueRosters || {})) {
    if (tId === state.userTeamId) continue;
    const found = (org?.staff || []).find((st) => st.id.toLowerCase() === normId);
    if (found) {
      rivalStaffMember = found;
      rivalTeamOwner = state.owners.find((o) => o.id === tId) || rivalTeamOwner;
      break;
    }
  }

  const effectiveRoleId =
    faCand?.roleId ||
    bmFiring?.roleId ||
    (isUserCSuite ? normId : userStaff?.id || rivalStaffMember?.id || normId);
  const isExecutiveEntity =
    effectiveRoleId === 'ceo' ||
    effectiveRoleId === 'team_president' ||
    effectiveRoleId === 'president' ||
    effectiveRoleId === 'gm' ||
    /scout|personnel|medical|cmo|rehab|research/i.test(effectiveRoleId) ||
    target.entityType === 'RIVAL_OWNER' ||
    target.entityType === 'COMMISSIONER' ||
    target.entityType === 'SUPER_AGENT' ||
    target.entityType === 'MEDIA_PERSONALITY' ||
    target.entityType === 'COUNCIL_MAYOR' ||
    target.entityType === 'SPONSOR_CEO';

  const personName =
    faCand?.name ||
    bmFiring?.name ||
    userCSuiteExec?.name ||
    userStaff?.name ||
    rivalStaffMember?.name ||
    'NFU Executive';
  const personRoleLabel =
    faCand?.roleLabel ||
    bmFiring?.roleLabel ||
    userCSuiteExec?.roleTitle ||
    userStaff?.role ||
    rivalStaffMember?.role ||
    'Executive / Coach';
  const personAge =
    faCand?.age || userCSuiteExec?.age || userStaff?.age || rivalStaffMember?.age || 48;
  const personOvr =
    faCand?.rating ||
    bmFiring?.rating ||
    userCSuiteExec?.capitalMarketsRating ||
    userCSuiteExec?.corporatePartnerships ||
    userStaff?.rating ||
    rivalStaffMember?.rating ||
    82;
  const salaryM = Number(
    (
      faCand?.desiredSalaryM ||
      userCSuiteExec?.salaryM ||
      userStaff?.salary ||
      rivalStaffMember?.salary ||
      3.5
    ).toFixed(2)
  );
  const yearsLeft = userCSuiteExec?.yearsRemaining || userStaff?.years || 3;
  const formerTeamAbbr = faCand?.formerTeamAbbr || bmFiring?.formerTeamAbbr || pickAbbr(1);

  const isFreeAgentStaff = Boolean((faCand && !faCand.hiredByTeamId) || bmFiring);
  const isRedemptionStaff = Boolean(faCand?.seekingRedemption || bmFiring);
  const isRivalStaff = Boolean(
    !isFreeAgentStaff &&
      !userStaff &&
      !isUserCSuite &&
      (target.entityType === 'RIVAL_STAFF' || rivalStaffMember || rivalTeamOwner)
  );

  const isMediaPersonality = target.entityType === 'MEDIA_PERSONALITY';
  const matchedMediaForDossier = isMediaPersonality
    ? buildUnifiedLeagueMediaRoster(state).find(
        (m) =>
          m.id === target.entityId ||
          m.name.toLowerCase() === String(target.contextPayload?.mediaName || '').toLowerCase()
      )
    : null;
  const mediaOutletDisplay =
    matchedMediaForDossier?.outletName ||
    String(target.contextPayload?.mediaOutlet || 'NFU National Media Desk');
  const mediaRoleDisplay =
    matchedMediaForDossier?.mediaRole ||
    String(target.contextPayload?.mediaRole || 'Media Personality');

  const isCommissionerEntity = target.entityType === 'COMMISSIONER';
  const isMayorCivicEntity = target.entityType === 'COUNCIL_MAYOR';
  const isRivalOwnerEntity = target.entityType === 'RIVAL_OWNER';
  const isSponsorCeoEntity = target.entityType === 'SPONSOR_CEO';
  const isSuperAgentEntity = target.entityType === 'SUPER_AGENT';

  const employmentStatusPill: PersonCareerDossierBundle['employmentStatusPill'] = isCommissionerEntity
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: '🏛️ NFU LEAGUE OFFICE · COMMISSIONER',
        tone: 'amber',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      }
    : isMayorCivicEntity
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: '🏛️ OFFICE OF THE MAYOR · CIVIC',
        tone: 'amber',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      }
    : isRivalOwnerEntity
    ? (() => {
        const resolvedOwnerClub =
          rivalTeamOwner || state.owners.find((o) => o.id === target.entityId);
        const mcText = `${target.meetingContext?.sourceId || ''} ${target.meetingContext?.sourceInboxId || ''} ${target.meetingContext?.headline || ''}`.toLowerCase();
        const isAlliedOwner =
          !mcText.includes('arch_rival') &&
          !/welcome to the .*(east|west|north|south|division)|division rival|vendetta|feud/i.test(
            mcText
          ) &&
          (Boolean(resolvedOwnerClub?.allied) ||
            mcText.includes('ally') ||
            mcText.includes('alliance') ||
            Boolean(
              resolvedOwnerClub &&
                resolvedOwnerClub.div !== userTeam.div &&
                resolvedOwnerClub.relationship >= 20
            ));
        const teamLabel = resolvedOwnerClub
          ? `${resolvedOwnerClub.city.toUpperCase()} ${resolvedOwnerClub.name.toUpperCase()} (${resolvedOwnerClub.abbr})`
          : 'NFU CLUB';
        return {
          statusKind: 'RIVAL_TARGET' as const,
          badgeLabel: isAlliedOwner
            ? `🤝 ALLIED FRANCHISE OWNER · ${teamLabel}`
            : `👑 RIVAL FRANCHISE OWNER · ${teamLabel}`,
          tone: isAlliedOwner ? ('emerald' as const) : ('sky' as const),
          isFreeAgentCandidate: false,
          isRivalTarget: !isAlliedOwner,
        };
      })()
    : isSponsorCeoEntity
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: '💼 CORPORATE PARTNER · SPONSOR CEO',
        tone: 'sky',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      }
    : isSuperAgentEntity
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: '🤝 PLAYER REPRESENTATION · SUPER-AGENT',
        tone: 'amber',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      }
    : isMediaPersonality
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: `🎙️ ${mediaOutletDisplay} · ${mediaRoleDisplay}`,
        tone: 'sky',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      }
    : isFreeAgentStaff
    ? isRedemptionStaff
      ? {
          statusKind: 'BLACK_MONDAY_REDEMPTION',
          badgeLabel: `🔥 FIRED BLACK MONDAY FREE AGENT — SEEKING REDEMPTION (Former ${formerTeamAbbr} · Ask $${salaryM.toFixed(2)}M/yr)`,
          tone: 'rose',
          isFreeAgentCandidate: true,
          isRivalTarget: false,
          candidateRoleId: effectiveRoleId,
          candidateAskSalaryM: salaryM,
        }
      : {
          statusKind: 'FREE_AGENT_CANDIDATE',
          badgeLabel: `🔓 UNRESTRICTED FREE AGENT CANDIDATE (Seeking $${salaryM.toFixed(2)}M/yr · 3 Yrs)`,
          tone: 'amber',
          isFreeAgentCandidate: true,
          isRivalTarget: false,
          candidateRoleId: effectiveRoleId,
          candidateAskSalaryM: salaryM,
        }
    : isRivalStaff
    ? {
        statusKind: 'RIVAL_TARGET',
        badgeLabel: `🎯 RIVAL ${rivalTeamOwner?.abbr || 'NFU'} STAFF (Promotion Poach Target · $${salaryM.toFixed(2)}M/yr)`,
        tone: 'sky',
        isFreeAgentCandidate: false,
        isRivalTarget: true,
      }
    : {
        statusKind: 'ACTIVE_USER',
        badgeLabel: `🟢 ACTIVE ${userTeam.abbr} STAFF ($${salaryM.toFixed(2)}M/yr · ${yearsLeft} Yrs Left)`,
        tone: 'emerald',
        isFreeAgentCandidate: false,
        isRivalTarget: false,
      };

  const seasonsCount = Math.max(3, Math.min(14, Math.round((personAge - 30) * 0.55)));
  const startYear = state.seasonYear - seasonsCount + 1;
  const activeClubAbbr = isFreeAgentStaff
    ? formerTeamAbbr
    : isRivalStaff
    ? rivalTeamOwner?.abbr || pickAbbr(2)
    : userTeam.abbr;
  const prevClubAbbr = pickAbbr(3);

  let careerWins = 0;
  let careerLosses = 0;
  let playoffWins = 0;
  let playoffLosses = 0;
  let playoffBerths = 0;
  let ringsCount = 0;

  const championshipRings: PersonCareerDossierBundle['accomplishmentsBundle']['championshipRings'] =
    [];
  const rows: PersonCareerDossierBundle['careerStatsTable']['rows'] = [];

  for (let i = 0; i < seasonsCount; i++) {
    const yr = startYear + i;
    const isCur = yr === state.seasonYear;
    const tm = i < Math.floor(seasonsCount / 2) ? prevClubAbbr : activeClubAbbr;
    const yrSeed = deterministicHash(`${target.entityId}_${yr}`);
    const baseWins =
      isCur && !isFreeAgentStaff && !isRivalStaff
        ? userTeam.wins
        : Math.min(
            15,
            Math.max(4, Math.round(6 + ((personOvr - 72) * 0.35) + ((yrSeed % 7) - 3)))
          );
    const baseLosses =
      isCur && !isFreeAgentStaff && !isRivalStaff
        ? userTeam.losses
        : Math.max(2, 17 - baseWins);
    careerWins += baseWins;
    careerLosses += baseLosses;

    const totalGames = Math.max(1, baseWins + baseLosses);
    const winPct = (baseWins / totalGames).toFixed(3).replace(/^0/, '');
    const unitRank = Math.max(
      1,
      Math.min(32, Math.round(24 - (personOvr - 72) * 0.95 + ((yrSeed % 9) - 4)))
    );

    let postseasonFinish = 'Missed Playoffs';
    let wonRingThisYr = false;
    if (isCur && state.phase === 'Regular Season') {
      postseasonFinish = 'In Progress';
    } else if (baseWins >= 13 && (yrSeed % 3 === 0 || (isCur && state.isReigningChampion))) {
      postseasonFinish = '🏆 Won Gridiron Bowl';
      playoffBerths += 1;
      playoffWins += 3 + (yrSeed % 2);
      ringsCount += 1;
      wonRingThisYr = true;
      championshipRings.push({
        year: yr,
        teamAbbr: tm,
        titleLabel: `🏆 ${yr} Gridiron Bowl Champion (${personRoleLabel})`,
        scoreNote: `${tm} finished ${baseWins}-${baseLosses} (#${unitRank} Unit Rank)`,
      });
    } else if (baseWins >= 12) {
      postseasonFinish = 'Conf. Championship';
      playoffBerths += 1;
      playoffWins += 2;
      playoffLosses += 1;
    } else if (baseWins >= 10) {
      postseasonFinish = yrSeed % 2 === 0 ? 'Divisional Round' : 'Wild Card Round';
      playoffBerths += 1;
      playoffWins += yrSeed % 2;
      playoffLosses += 1;
    }

    if (!isExecutiveEntity) {
      const starPos = ['QB', 'WR', 'EDGE', 'CB', 'LT', 'LB'][yrSeed % 6];
      const starOvr = Math.min(97, Math.max(82, personOvr + 3 + (yrSeed % 6)));
      rows.push({
        year: yr,
        teamAbbr: tm,
        isCurrentSeason: isCur,
        isChampionshipYear: wonRingThisYr,
        cells: [
          String(yr),
          tm,
          personRoleLabel,
          `${baseWins}-${baseLosses}`,
          winPct,
          `#${unitRank} in NFU`,
          postseasonFinish,
          `Developed ${starPos} (${starOvr} OVR)`,
        ],
      });
    } else {
      const ebitdaOrCapM = (18.5 + (personOvr - 72) * 1.4 + (yrSeed % 14)).toFixed(1);
      const yieldMetric =
        effectiveRoleId === 'gm' || /scout/i.test(effectiveRoleId)
          ? `${68 + (yrSeed % 22)}% Draft Hit Rate`
          : `+$${(14 + (yrSeed % 18)).toFixed(1)}M Sponsor/Suite Yield`;
      const milestone = wonRingThisYr
        ? '🏆 Gridiron Bowl Title & Record Revenue'
        : baseWins >= 10
        ? 'Playoff Berth & Top-10 Cap/P&L Efficiency'
        : 'Roster & Cap Sheet Restructuring';
      rows.push({
        year: yr,
        teamAbbr: tm,
        isCurrentSeason: isCur,
        isChampionshipYear: wonRingThisYr,
        cells: [
          String(yr),
          tm,
          personRoleLabel,
          `${baseWins}-${baseLosses}`,
          `+$${ebitdaOrCapM}M`,
          yieldMetric,
          milestone,
        ],
      });
    }
  }

  const totalCareerGames = Math.max(1, careerWins + careerLosses);
  const careerWinPct = (careerWins / totalCareerGames).toFixed(3).replace(/^0/, '');

  const almaMater =
    faCand?.almaMaterCollege ||
    userCSuiteExec?.almaMaterCollege ||
    userStaff?.almaMaterCollege ||
    rivalStaffMember?.almaMaterCollege ||
    DOSSIER_COLLEGES[seed % DOSSIER_COLLEGES.length];
  const hometown =
    [
      faCand?.hometownCity || userCSuiteExec?.hometownCity || userStaff?.hometownCity,
      faCand?.hometownState || userCSuiteExec?.hometownState || userStaff?.hometownState,
    ]
      .filter(Boolean)
      .join(', ') || DOSSIER_HOMETOWNS[seed % DOSSIER_HOMETOWNS.length];

  const isFormerPlayer = Boolean(faCand?.isFormerNfuPlayer || userStaff?.isFormerNfuPlayer);
  const formerPlayerBadge =
    faCand?.formerNfuPlayerBadge ||
    userStaff?.formerNfuPlayerBadge ||
    (isFormerPlayer
      ? `🏈 Former NFU Player (${formerTeamAbbr} · ${
          faCand?.formerNfuCareerSeasons || userStaff?.formerNfuCareerSeasons || 8
        } Seasons)`
      : undefined);

  const majorAwards: PersonCareerDossierBundle['accomplishmentsBundle']['majorAwards'] = [];
  if (personOvr >= 85) {
    majorAwards.push({
      year: state.seasonYear - 1,
      awardTitle: isExecutiveEntity
        ? '🏆 NFU Executive of the Year Honoree'
        : '🏆 NFU Coach / Coordinator of the Year Finalist',
      teamAbbr: activeClubAbbr,
      detailNote: `Recognized for ${personOvr} OVR leadership & top-tier franchise performance`,
    });
  }
  if (ringsCount > 0) {
    majorAwards.push({
      year: championshipRings[0].year,
      awardTitle: `💍 Gridiron Bowl Championship Staff Ring (${championshipRings[0].teamAbbr})`,
      teamAbbr: championshipRings[0].teamAbbr,
      detailNote: championshipRings[0].scoreNote,
    });
  }
  if (isFormerPlayer && formerPlayerBadge) {
    majorAwards.push({
      year: startYear - 2,
      awardTitle: formerPlayerBadge,
      teamAbbr: formerTeamAbbr,
      detailNote: 'Transitioned from active NFU player to the coaching & executive ranks',
    });
  }

  const cSuiteExecutivePillars: PersonCareerDossierBundle['cSuiteExecutivePillars'] =
    effectiveRoleId === 'ceo' ||
    effectiveRoleId === 'team_president' ||
    effectiveRoleId === 'president'
      ? {
          roleTitle: personRoleLabel,
          archetype:
            userCSuiteExec?.archetype ||
            faCand?.specialtyTrait ||
            'Capital Markets & Stadium Revenue Architect',
          almaMaterCollege: almaMater,
          hometownLabel: hometown,
          salaryM,
          yearsRemaining: yearsLeft,
          buyoutM: Number((userCSuiteExec?.goldenParachuteBuyoutM || salaryM * 2).toFixed(2)),
          pillars: [
            {
              code: 'FIN',
              label: 'Cap/Finance Mastery',
              val: userCSuiteExec?.capitalMarketsRating || userCSuiteExec?.escrowDiscipline || personOvr,
            },
            {
              code: 'TAL',
              label: 'Draft/Talent Eval',
              val: Math.min(99, Math.max(72, personOvr - 2 + (seed % 5))),
            },
            {
              code: 'COM',
              label: 'Commercial/Sponsor Lift',
              val: userCSuiteExec?.corporatePartnerships || Math.min(99, personOvr + 1),
            },
            {
              code: 'CIV',
              label: 'Civic/Venue Ops',
              val:
                userCSuiteExec?.civicLobbying ||
                userCSuiteExec?.venueOperations ||
                userCSuiteExec?.boardroomInfluence ||
                Math.min(99, personOvr),
            },
          ],
        }
      : undefined;

  return {
    employmentStatusPill,
    careerSnapshotStrip: {
      seasonsCount,
      primaryRecordLabel: `Career W-L: ${careerWins}-${careerLosses} (${careerWinPct})`,
      playoffBerthsLabel: `Playoff Berths: ${playoffBerths} (${playoffWins}-${playoffLosses} Postseason)`,
      ringsCount,
      ringsLabel:
        ringsCount > 0
          ? `Gridiron Bowl Rings: ${ringsCount} 🏆 (${championshipRings.map((c) => c.year).join(', ')})`
          : 'Gridiron Bowl Rings: 0 🏆',
      majorAwardsLabel:
        majorAwards.length > 0
          ? `${majorAwards.length}× Career Honors (${personOvr} OVR Pedigree)`
          : `${seasonsCount} NFU Seasons`,
    },
    careerStatsTable: !isExecutiveEntity
      ? {
          tableKind: 'COACH',
          tableTitle: `Year-by-Year Coaching Record & Unit Rankings (${personName} · ${personRoleLabel})`,
          formerPlayerCareerBanner: formerPlayerBadge,
          columns: [
            'YEAR',
            'TEAM',
            'COACHING ROLE',
            'TEAM W-L',
            'WIN %',
            'UNIT RANK (#1-#32)',
            'POSTSEASON FINISH',
            'KEY STAR DEVELOPED',
          ],
          rows,
          totalsLabel: `LIFETIME COACHING RECORD (${careerWins}-${careerLosses} Regular Season · ${playoffWins}-${playoffLosses} Postseason)`,
          totalsCells: [
            'LIFETIME RECORD',
            `${seasonsCount} Seasons`,
            personRoleLabel,
            `${careerWins}-${careerLosses}`,
            careerWinPct,
            `${playoffBerths} Playoff Berths`,
            `${playoffWins}-${playoffLosses} Postseason`,
            `${ringsCount} Gridiron Bowl Ring(s) 🏆`,
          ],
        }
      : {
          tableKind: 'EXECUTIVE',
          tableTitle: `Year-by-Year Front-Office & Executive Track Record (${personName} · ${personRoleLabel})`,
          formerPlayerCareerBanner: formerPlayerBadge,
          columns: [
            'YEAR',
            'CLUB',
            'EXECUTIVE ROLE',
            'CLUB W-L',
            'CAP / EBITDA LIFT',
            'DRAFT / SPONSOR YIELD',
            'MAJOR FRANCHISE MILESTONE',
          ],
          rows,
          totalsLabel: `LIFETIME EXECUTIVE RECORD (${careerWins}-${careerLosses} Club W-L · ${playoffBerths} Playoff Berths)`,
          totalsCells: [
            'LIFETIME RECORD',
            `${seasonsCount} Seasons`,
            personRoleLabel,
            `${careerWins}-${careerLosses}`,
            `+$${(seasonsCount * 24.5).toFixed(1)}M Value`,
            `${playoffBerths} Postseason Runs`,
            `${ringsCount} Gridiron Bowl Ring(s) 🏆`,
          ],
        },
    accomplishmentsBundle: {
      championshipRings,
      majorAwards,
      draftAndAlmaMaterPedigree: {
        draftYear: startYear,
        roundLabel: isFormerPlayer ? 'Former NFU Draft Pick' : 'Coaching / Front-Office Tree',
        overallPickLabel: isFormerPlayer ? formerPlayerBadge || 'NFU Veteran' : `${seasonsCount} Seasons Experience`,
        draftedByTeamAbbr: prevClubAbbr,
        almaMaterCollege: almaMater,
        hometownLabel: hometown,
        careerEarningsM: Number((seasonsCount * salaryM * 0.9).toFixed(2)),
      },
      transactionHistory: [
        {
          year: startYear,
          dateOrPhaseLabel: `${startYear} Offseason`,
          typeBadge: 'APPOINTED',
          summaryText: `Joined ${prevClubAbbr} staff out of ${almaMater}, launching ${seasonsCount}-season NFU career.`,
        },
        ...(seasonsCount >= 4
          ? [
              {
                year: startYear + Math.floor(seasonsCount / 2),
                dateOrPhaseLabel: `${startYear + Math.floor(seasonsCount / 2)} Carousel`,
                typeBadge: 'PROMOTED',
                summaryText: `Hired by ${activeClubAbbr} as ${personRoleLabel} ($${salaryM.toFixed(2)}M/yr contract).`,
              },
            ]
          : []),
        ...(isFreeAgentStaff
          ? [
              {
                year: state.seasonYear,
                dateOrPhaseLabel: `${state.seasonYear} Black Monday / Carousel`,
                typeBadge: isRedemptionStaff ? 'BLACK MONDAY' : 'FREE AGENT',
                summaryText: isRedemptionStaff
                  ? `Parted ways with ${formerTeamAbbr} on Black Monday; actively interviewing for ${personRoleLabel} vacancies.`
                  : `Available on the open Coaching & Executive Free Agent Market (Seeking $${salaryM.toFixed(2)}M/yr).`,
              },
            ]
          : []),
      ],
    },
    cSuiteExecutivePillars,
  };
}

