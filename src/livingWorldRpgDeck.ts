import {
  AssistantBriefingItem,
  FranchiseOwner,
  InboxMessage,
  LeagueState,
  MailChoice,
  Player,
  RpgNpcTarget,
  StaffMember,
  StaffRoleId,
} from './types';
import {
  getLivingWorldMediaDirectory,
  getOwnerDialogueName,
  normalizeStaffRolesAndTiers,
  resolveLiveChiefOfStaffName,
} from './engine';
import {
  ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
  ANALYTICS_BRIEFING_MAX_PER_SEASON,
  ANALYTICS_BRIEFING_MIN_WEEK,
  buildLeagueAdvancedAnalytics,
  findAnalyticsMoveOnCandidate,
  findAnalyticsUpgradeTarget,
  getAnalyticsBriefingWeeklyProbability,
} from './advancedAnalyticsEngine';

// ============================================================================
// v7.5.4: LIVING-WORLD RPG SCENARIO DECK (40 STATE-TRIGGERED SCENARIOS)
// 5 Pillars x 8 Distinct Scenarios Each = 40 Unique Master-Ledger Dilemmas
// Delivered via existing Inbox, 3-Stage RPG Modal & Promise/Grudge Ledger.
// ============================================================================

export type LivingWorldPillarId =
  | 'LOCKER_ROOM'
  | 'FRONT_OFFICE'
  | 'CITY_HALL'
  | 'BOARDROOM'
  | 'MEDIA_SPONSORS';

export interface LivingWorldScenarioContext {
  state: LeagueState;
  week: number;
  absWeek: number;
  ownerGreeting: string;
  cosName: string;
  userTeam: FranchiseOwner;
  wins: number;
  losses: number;
  winPct: number;
  isLosingSkid: boolean;
  isHotStreak: boolean;
  starPlayer: Player;
  agingCaptain: Player;
  youngRookie: Player;
  expiringStar: Player;
  injuredPlayer: Player | null;
  veteranPlayer: Player;
  offenseCaptain: Player;
  defenseCaptain: Player;
  hc: StaffMember;
  gm: StaffMember;
  oc: StaffMember;
  dc: StaffMember;
  cmo: StaffMember;
  scout: StaffMember;
  posCoach: StaffMember;
  mayorName: string;
  stadiumName: string;
  sponsorName: string;
  rivalOwner: FranchiseOwner;
  megaRival: FranchiseOwner;
  smallRival: FranchiseOwner;
  beatWriterName: string;
  beatWriterId: string;
  beatWriterOutlet: string;
  radioHostName: string;
  radioHostId: string;
  radioHostOutlet: string;
  nationalInsiderName: string;
  nationalInsiderId: string;
  franchiseLegendName: string;
}

export interface LivingWorldScenarioDef {
  id: string;
  pillar: LivingWorldPillarId;
  title: string;
  cooldownWeeks: number;
  score: (ctx: LivingWorldScenarioContext) => number;
  buildMail: (ctx: LivingWorldScenarioContext) => InboxMessage;
}

const DEFAULT_COOLDOWN_WEEKS = 18;

function pickStaffById(staff: StaffMember[], id: StaffRoleId, fallbackRole: string): StaffMember {
  return (
    staff.find((s) => s.id === id) ||
    staff[0] || {
      id,
      role: fallbackRole,
      dept: 'Coaching',
      name: `Coach ${fallbackRole}`,
      rating: 78,
      teachingRating: 78,
      schemeAdaptation: 78,
      ownerRelationship: 20,
      salary: 3.0,
      yearsLeft: 2,
      scheme: 'Pro Style',
      morale: 75,
    }
  );
}

function buildScenarioContext(state: LeagueState, completedWeek: number): LivingWorldScenarioContext {
  const owners = state.owners || [];
  const userTeam = owners.find((o) => o.isUser || o.id === state.userTeamId) || owners[0];
  const nonUserOwners = owners.filter((o) => !o.isUser && o.id !== userTeam?.id);
  const wins = userTeam?.wins || 0;
  const losses = userTeam?.losses || 0;
  const gamesPlayed = Math.max(1, wins + losses);
  const winPct = wins / gamesPlayed;

  const activeRoster = [...(state.roster || [])];
  const sortedByOvr = [...activeRoster].sort((a, b) => b.ovr - a.ovr);
  const starPlayer = sortedByOvr[0] || state.roster[0];
  const agingCaptain =
    [...activeRoster]
      .filter((p) => p.age >= 29 && p.ovr >= 78)
      .sort((a, b) => b.ovr - a.ovr)[0] ||
    sortedByOvr[1] ||
    starPlayer;
  const youngRookie =
    [...activeRoster]
      .filter((p) => p.age <= 24)
      .sort((a, b) => (b.pot || b.ovr) - (a.pot || a.ovr))[0] ||
    sortedByOvr[Math.min(4, sortedByOvr.length - 1)] ||
    starPlayer;
  const expiringStar =
    [...activeRoster]
      .filter((p) => p.yearsLeft <= 1 && p.ovr >= 78)
      .sort((a, b) => b.ovr - a.ovr)[0] ||
    [...activeRoster].sort((a, b) => a.yearsLeft - b.yearsLeft || b.ovr - a.ovr)[0] ||
    starPlayer;
  const injuredPlayer =
    activeRoster.find((p) => p.injuryWeeks > 0) ||
    state.roster.find((p) => p.injuryWeeks > 0) ||
    null;
  const veteranPlayer =
    [...activeRoster]
      .filter((p) => p.age >= 28 && p.id !== starPlayer?.id)
      .sort((a, b) => b.ovr - a.ovr)[0] ||
    sortedByOvr[2] ||
    starPlayer;
  const offPos = new Set(['QB', 'RB', 'WR', 'TE', 'OL', 'LT', 'LG', 'C', 'RG', 'RT']);
  const offenseCaptain =
    sortedByOvr.find((p) => offPos.has(p.pos)) || starPlayer;
  const defenseCaptain =
    sortedByOvr.find((p) => !offPos.has(p.pos) && p.pos !== 'K' && p.pos !== 'P') ||
    sortedByOvr[1] ||
    starPlayer;

  const normStaff = normalizeStaffRolesAndTiers(state.staff || []);
  const hc = pickStaffById(normStaff, 'hc', 'Head Coach');
  const gm = pickStaffById(normStaff, 'gm', 'General Manager');
  const oc = pickStaffById(normStaff, 'oc', 'Offensive Coordinator');
  const dc = pickStaffById(normStaff, 'dc', 'Defensive Coordinator');
  const cmo = pickStaffById(normStaff, 'cmo', 'Chief Medical Officer');
  const scout = pickStaffById(normStaff, 'scout', 'Head Scout');
  const posCoach =
    normStaff.find((s) => s.dept === 'Position Coach' && s.rating >= 76) ||
    pickStaffById(normStaff, 'qb_coach', 'QB Coach');

  const rivalIdx = (completedWeek * 3 + (state.seasonYear % 7)) % Math.max(1, nonUserOwners.length);
  const rivalOwner = nonUserOwners[rivalIdx] || nonUserOwners[0] || userTeam;
  const megaRival =
    nonUserOwners.find((o) => o.market === 'Mega') ||
    nonUserOwners.find((o) => o.market === 'Large') ||
    rivalOwner;
  const smallRival =
    nonUserOwners.find((o) => o.market === 'Small') ||
    nonUserOwners.find((o) => o.market === 'Medium') ||
    rivalOwner;

  const mediaDir = getLivingWorldMediaDirectory(state);
  const beatWriter =
    mediaDir.find((m) => /Beat|Columnist/i.test(m.mediaRole)) || mediaDir[0];
  const radioHost =
    mediaDir.find((m) => /Radio|Shock/i.test(m.mediaRole)) || mediaDir[1] || mediaDir[0];
  const nationalInsider =
    mediaDir.find((m) => /National|Insider|TV/i.test(m.mediaRole)) || mediaDir[2] || mediaDir[0];

  const sponsorName =
    state.namingRights?.activeStadiumDeal?.companyName ||
    state.activeStadiumSponsor ||
    state.namingRights?.availableOffers?.[0]?.companyName ||
    'Apex Horizon Financial';

  const hofLegend =
    state.retiredJerseys?.[0]?.playerName ||
    `${userTeam?.city || 'Metro'} Legend Marcus Vance`;

  return {
    state,
    week: completedWeek,
    absWeek: (state.seasonYear || 2026) * 25 + completedWeek,
    ownerGreeting: getOwnerDialogueName(state),
    cosName: resolveLiveChiefOfStaffName(state),
    userTeam,
    wins,
    losses,
    winPct,
    isLosingSkid: losses >= 2 && winPct < 0.45,
    isHotStreak: wins >= 2 && winPct >= 0.6,
    starPlayer,
    agingCaptain,
    youngRookie,
    expiringStar,
    injuredPlayer,
    veteranPlayer,
    offenseCaptain,
    defenseCaptain,
    hc,
    gm,
    oc,
    dc,
    cmo,
    scout,
    posCoach,
    mayorName: state.cityHall?.mayorName || 'Mayor Elena Alvarez',
    stadiumName: state.stadium?.name || 'Franchise Stadium',
    sponsorName,
    rivalOwner,
    megaRival,
    smallRival,
    beatWriterName: beatWriter?.name || 'Marcus Delgado',
    beatWriterId: beatWriter?.id || 'media_beat_1',
    beatWriterOutlet: beatWriter?.outletName || 'Metro Chronicle',
    radioHostName: radioHost?.name || 'Vinny Rizzo',
    radioHostId: radioHost?.id || 'media_radio_1',
    radioHostOutlet: radioHost?.outletName || '98.7 The Blitz',
    nationalInsiderName: nationalInsider?.name || 'Dante Sterling',
    nationalInsiderId: nationalInsider?.id || 'media_nat_1',
    franchiseLegendName: hofLegend,
  };
}

function makeMemo(
  ctx: LivingWorldScenarioContext,
  scenarioId: string,
  pillar: LivingWorldPillarId,
  params: {
    sender: string;
    role: string;
    category: InboxMessage['category'];
    subject: string;
    body: string;
    choices: MailChoice[];
    senderStaffId?: string;
    senderOwnerId?: string;
    senderPlayerId?: string;
  }
): InboxMessage {
  const nextWeek = ctx.week + 1;
  return {
    id: `lw_${scenarioId}_y${ctx.state.seasonYear}_w${ctx.week}`,
    week: nextWeek,
    stageLabel: `Regular Season Week ${nextWeek}`,
    sender: params.sender,
    role: params.role,
    category: params.category,
    subject: params.subject,
    body: params.body,
    read: false,
    resolved: false,
    choices: params.choices,
    senderStaffId: params.senderStaffId,
    senderOwnerId: params.senderOwnerId,
    senderPlayerId: params.senderPlayerId,
    scenarioId,
    scenarioPillar: pillar,
  };
}

// ============================================================================
// 40 UNIQUE SCENARIOS (8 PER PILLAR)
// ============================================================================

export const LIVING_WORLD_RPG_SCENARIO_REGISTRY: LivingWorldScenarioDef[] = [
  // --------------------------------------------------------------------------
  // PILLAR 1: LOCKER ROOM & PLAYERS (8 SCENARIOS)
  // --------------------------------------------------------------------------
  {
    id: 'lr_star_roster_upgrade',
    pillar: 'LOCKER_ROOM',
    title: 'Star Lobbying for Roster Upgrade',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.starPlayer.ovr >= 85 ? (ctx.isLosingSkid ? 88 : 68) : 52),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_star_roster_upgrade', 'LOCKER_ROOM', {
        sender: ctx.starPlayer.name,
        role: `Franchise Star · ${ctx.starPlayer.pos} (${ctx.starPlayer.ovr} OVR)`,
        category: 'Roster / Agents',
        senderPlayerId: ctx.starPlayer.id,
        subject: `${ctx.starPlayer.name} Pushes for Roster Reinforcements`,
        body: `${ctx.ownerGreeting},\n\n${ctx.starPlayer.name} stopped by the executive floor after film review. He believes the ${ctx.userTeam.name} are one impact acquisition away from true championship contention and wants you to green-light aggressive trade-block spending with ${ctx.gm.name}.\n\nBacking his push fires up the locker room; preaching cap discipline keeps long-term flexibility intact.`,
        choices: [
          {
            id: 'back_push',
            label: 'Back Upgrade Push',
            cashDelta: -1.2,
            playerId: ctx.starPlayer.id,
            playerMorale: 10,
            chemistryDelta: 4,
            staffId: 'gm',
            staffRelDelta: -3,
            promiseEntry: {
              targetId: ctx.starPlayer.id,
              targetName: ctx.starPlayer.name,
              targetRole: `${ctx.starPlayer.pos} Captain`,
              entityType: 'PLAYER',
              category: 'PLAYER_TARGETS_REPS',
              promiseText: `Pledged active roster reinforcement push alongside ${ctx.gm.name}`,
              keptRewardSummary: '+10 Star Morale & +4 Locker Room Chemistry',
              brokenPenaltySummary: '-12 Star Trust & Media Sniping',
              dueWeeksOffset: 5,
            },
          },
          {
            id: 'trust_roster',
            label: 'Hold Cap Line',
            playerId: ctx.starPlayer.id,
            playerMorale: -5,
            staffId: 'gm',
            staffRelDelta: 6,
          },
          {
            id: 'meet_star',
            label: 'Meet in Person',
            playerId: ctx.starPlayer.id,
            playerMorale: 4,
            openRpgTarget: {
              entityType: 'PLAYER',
              entityId: ctx.starPlayer.id,
              forcedTopicId: 'PLAYER_STAR_FRANCHISE_CORNERSTONE',
            },
          },
        ],
      }),
  },
  {
    id: 'lr_captain_vs_rookie_snaps',
    pillar: 'LOCKER_ROOM',
    title: 'Aging Captain vs. Rookie Snap Clash',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.agingCaptain.age >= 29 && ctx.youngRookie.age <= 24 ? 76 : 54),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_captain_vs_rookie_snaps', 'LOCKER_ROOM', {
        sender: ctx.hc.name,
        role: 'Head Coach · Depth Chart Tension',
        category: 'Roster / Agents',
        senderStaffId: 'hc',
        subject: `Snap-Share Friction: ${ctx.agingCaptain.name} vs. ${ctx.youngRookie.name}`,
        body: `${ctx.ownerGreeting},\n\nVeteran leader ${ctx.agingCaptain.name} (${ctx.agingCaptain.age} yrs, ${ctx.agingCaptain.ovr} OVR) confronted the coaching staff over increased practice reps going to young standout ${ctx.youngRookie.name} (${ctx.youngRookie.age} yrs, ${ctx.youngRookie.pot} POT).\n\n${ctx.hc.name} wants your ownership posture before setting Sunday's snap rotation.`,
        choices: [
          {
            id: 'honor_vet',
            label: 'Back Veteran Snaps',
            playerId: ctx.agingCaptain.id,
            playerMorale: 10,
            chemistryDelta: 3,
            staffId: 'hc',
            staffRelDelta: 4,
          },
          {
            id: 'play_youth',
            label: 'Prioritize Youth',
            playerId: ctx.youngRookie.id,
            playerMorale: 12,
            chemistryDelta: -3,
            moraleDelta: 2,
          },
          {
            id: 'let_hc_decide',
            label: 'Defer to Coach',
            staffId: 'hc',
            staffRelDelta: 8,
            chemistryDelta: 2,
          },
        ],
      }),
  },
  {
    id: 'lr_contract_year_holdin',
    pillar: 'LOCKER_ROOM',
    title: 'Contract-Year Holdout',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.expiringStar.yearsLeft <= 1 ? 84 : 0),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_contract_year_holdin', 'LOCKER_ROOM', {
        sender: `${ctx.expiringStar.name}'s Representation`,
        role: `Player Agent · ${ctx.expiringStar.pos} ${ctx.expiringStar.name}`,
        category: 'Action Required',
        senderPlayerId: ctx.expiringStar.id,
        subject: `Contract-Year Holdout Threat: ${ctx.expiringStar.name}`,
        body: `${ctx.ownerGreeting},\n\nEntering the final year of his contract, ${ctx.expiringStar.name} (${ctx.expiringStar.ovr} OVR) is staging a holdout from full-contact prep and threatening to sit out Sunday unless the club delivers a $1.5M incentive bonus or a formal extension commitment.`,
        choices: [
          {
            id: 'pay_sweetener',
            label: 'Add $1.5M Bonus',
            cashDelta: -1.5,
            playerId: ctx.expiringStar.id,
            playerMorale: 14,
            chemistryDelta: 3,
          },
          {
            id: 'pledge_talks',
            label: 'Pledge Extension Talks',
            playerId: ctx.expiringStar.id,
            playerMorale: 6,
            promiseEntry: {
              targetId: ctx.expiringStar.id,
              targetName: ctx.expiringStar.name,
              targetRole: `${ctx.expiringStar.pos} Starter`,
              entityType: 'PLAYER',
              category: 'PLAYER_EXTENSION',
              promiseText: `Committed to priority extension talks with ${ctx.expiringStar.name}`,
              keptRewardSummary: '+12 Player Morale & Extension Discount',
              brokenPenaltySummary: '-18 Morale & Locker Room Backlash',
              dueWeeksOffset: 6,
            },
          },
          {
            id: 'fine_holdin',
            label: 'Enforce Contract',
            playerId: ctx.expiringStar.id,
            playerMorale: -10,
            staffId: 'gm',
            staffRelDelta: 5,
          },
        ],
      }),
  },
  {
    id: 'lr_off_field_distraction',
    pillar: 'LOCKER_ROOM',
    title: 'Off-Field Locker Room Distraction',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 3 ? 67 : 48),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_off_field_distraction', 'LOCKER_ROOM', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Player Conduct Desk',
        category: 'Action Required',
        senderPlayerId: ctx.veteranPlayer.id,
        subject: `Late-Night Viral Clip Involving ${ctx.veteranPlayer.name}`,
        body: `${ctx.ownerGreeting},\n\nA late-night club clip featuring ${ctx.veteranPlayer.name} (${ctx.veteranPlayer.pos}) is trending across local sports feeds 48 hours before game preparation wraps up. Sponsors are asking for a quick tone-setting statement, while ${ctx.hc.name} prefers keeping discipline in-house.`,
        choices: [
          {
            id: 'internal_fine',
            label: 'Fine Internally',
            cashDelta: 0.25,
            playerId: ctx.veteranPlayer.id,
            playerMorale: -7,
            commishDelta: 3,
            staffId: 'hc',
            staffRelDelta: 5,
          },
          {
            id: 'public_backing',
            label: 'Shield Player',
            playerId: ctx.veteranPlayer.id,
            playerMorale: 10,
            chemistryDelta: 4,
            moraleDelta: -2,
          },
          {
            id: 'community_service',
            label: 'Civic Appearance',
            cashDelta: -0.4,
            playerId: ctx.veteranPlayer.id,
            playerMorale: 2,
            mayorDelta: 4,
            moraleDelta: 3,
          },
        ],
      }),
  },
  {
    id: 'lr_injury_rushback_cmo',
    pillar: 'LOCKER_ROOM',
    title: 'Injury Rush-Back Dispute (Player vs. CMO)',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.injuredPlayer ? 92 : 0),
    buildMail: (ctx) => {
      const target = ctx.injuredPlayer || ctx.starPlayer;
      return makeMemo(ctx, 'lr_injury_rushback_cmo', 'LOCKER_ROOM', {
        sender: ctx.cmo.name,
        role: 'Chief Medical Officer · Medical Clearance',
        category: 'Action Required',
        senderStaffId: 'cmo',
        senderPlayerId: target.id,
        subject: `Medical Clearance Clash: ${target.name} Wants to Play`,
        body: `${ctx.ownerGreeting},\n\n${target.name} (${target.pos}, ${target.ovr} OVR) is demanding medical clearance ahead of schedule, insisting the club needs him on Sunday. ${ctx.cmo.name} warns that rushing him back without an extra recovery protocol risks a season-ending setback and union scrutiny.`,
        choices: [
          {
            id: 'back_cmo',
            label: 'Back Medical Staff',
            staffId: 'cmo',
            staffRelDelta: 10,
            playerId: target.id,
            playerMorale: -4,
            commishDelta: 3,
          },
          {
            id: 'fund_rehab',
            label: 'Fund Biologics Lab',
            cashDelta: -0.8,
            staffId: 'cmo',
            staffRelDelta: 8,
            playerId: target.id,
            playerMorale: 9,
            chemistryDelta: 3,
          },
          {
            id: 'clear_limited',
            label: 'Limited Snap Count',
            staffId: 'cmo',
            staffRelDelta: -8,
            playerId: target.id,
            playerMorale: 8,
            moraleDelta: 2,
          },
        ],
      });
    },
  },
  {
    id: 'lr_offense_vs_defense_turf',
    pillar: 'LOCKER_ROOM',
    title: 'Offense vs. Defense Locker-Room Turf War',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid ? 86 : 60),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_offense_vs_defense_turf', 'LOCKER_ROOM', {
        sender: ctx.hc.name,
        role: 'Head Coach · Locker Room Pulse',
        category: 'Roster / Agents',
        senderStaffId: 'hc',
        subject: `Sideline Friction: ${ctx.offenseCaptain.name} & ${ctx.defenseCaptain.name}`,
        body: `${ctx.ownerGreeting},\n\nTempers flared between offensive leader ${ctx.offenseCaptain.name} and defensive captain ${ctx.defenseCaptain.name} following a heated practice period. Each unit feels the other is leaving points on the field.\n\nA players-only team dinner funded by ownership could cool tensions fast.`,
        choices: [
          {
            id: 'host_dinner',
            label: 'Host Unity Dinner',
            cashDelta: -0.6,
            chemistryDelta: 7,
            playerId: ctx.offenseCaptain.id,
            playerMorale: 6,
            staffId: 'hc',
            staffRelDelta: 5,
          },
          {
            id: 'back_hc_discipline',
            label: 'Let HC Handle It',
            staffId: 'hc',
            staffRelDelta: 8,
            chemistryDelta: 2,
          },
          {
            id: 'address_room',
            label: 'Address Captains',
            chemistryDelta: -2,
            moraleDelta: 2,
            staffId: 'hc',
            staffRelDelta: -4,
          },
        ],
      }),
  },
  {
    id: 'lr_captain_patch_demand',
    pillar: 'LOCKER_ROOM',
    title: 'Veteran Captain Patch Demand',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week <= 12 ? 64 : 46),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_captain_patch_demand', 'LOCKER_ROOM', {
        sender: ctx.veteranPlayer.name,
        role: `Veteran Starter · ${ctx.veteranPlayer.pos}`,
        category: 'Roster / Agents',
        senderPlayerId: ctx.veteranPlayer.id,
        subject: `Leadership Request: Captain Patch for ${ctx.veteranPlayer.name}`,
        body: `${ctx.ownerGreeting},\n\n${ctx.veteranPlayer.name} (${ctx.veteranPlayer.age} yrs, ${ctx.veteranPlayer.ovr} OVR) requested an audience regarding locker-room leadership. He feels his tenure and production merit an official Captain "C" patch this month, though ${ctx.hc.name} insists captaincies must come from a locker-room vote.`,
        choices: [
          {
            id: 'endorse_vote',
            label: 'Hold Team Vote',
            playerId: ctx.veteranPlayer.id,
            playerMorale: -4,
            chemistryDelta: 4,
            staffId: 'hc',
            staffRelDelta: 6,
          },
          {
            id: 'grant_patch',
            label: 'Award Captaincy',
            playerId: ctx.veteranPlayer.id,
            playerMorale: 12,
            chemistryDelta: -2,
            staffId: 'hc',
            staffRelDelta: -5,
          },
          {
            id: 'defer_patch',
            label: 'Keep Current Captains',
            playerId: ctx.veteranPlayer.id,
            playerMorale: -6,
            staffId: 'hc',
            staffRelDelta: 4,
          },
        ],
      }),
  },
  {
    id: 'lr_veteran_trade_request',
    pillar: 'LOCKER_ROOM',
    title: 'Frustrated Veteran Trade Request',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid && ctx.week <= 11 ? 82 : 52),
    buildMail: (ctx) =>
      makeMemo(ctx, 'lr_veteran_trade_request', 'LOCKER_ROOM', {
        sender: ctx.veteranPlayer.name,
        role: `Veteran ${ctx.veteranPlayer.pos} · Representation Desk`,
        category: 'Action Required',
        senderPlayerId: ctx.veteranPlayer.id,
        subject: `Quiet Trade Inquiry from ${ctx.veteranPlayer.name}'s Camp`,
        body: `${ctx.ownerGreeting},\n\n${ctx.veteranPlayer.name}'s agent quietly notified ${ctx.gm.name} that his client would welcome a trade to a contender if the ${ctx.userTeam.name} don't commit to a featured role for him down the stretch.`,
        choices: [
          {
            id: 'reaffirm_role',
            label: 'Guarantee Featured Role',
            playerId: ctx.veteranPlayer.id,
            playerMorale: 10,
            chemistryDelta: 3,
            promiseEntry: {
              targetId: ctx.veteranPlayer.id,
              targetName: ctx.veteranPlayer.name,
              targetRole: `Veteran ${ctx.veteranPlayer.pos}`,
              entityType: 'PLAYER',
              category: 'PLAYER_TARGETS_REPS',
              promiseText: `Pledged featured snap role to keep ${ctx.veteranPlayer.name} off trade block`,
              keptRewardSummary: '+10 Veteran Loyalty & Chemistry Lift',
              brokenPenaltySummary: '-15 Player Morale & Public Trade Demand',
              dueWeeksOffset: 4,
            },
          },
          {
            id: 'shop_quietly',
            label: 'Authorize Trade Calls',
            playerId: ctx.veteranPlayer.id,
            playerMorale: -4,
            staffId: 'gm',
            staffRelDelta: 7,
          },
          {
            id: 'reject_request',
            label: 'Deny Request',
            playerId: ctx.veteranPlayer.id,
            playerMorale: -9,
            chemistryDelta: -2,
          },
        ],
      }),
  },

  // --------------------------------------------------------------------------
  // PILLAR 2: FRONT OFFICE & COACHING STAFF (8 SCENARIOS)
  // --------------------------------------------------------------------------
  {
    id: 'fo_gm_vs_hc_clash',
    pillar: 'FRONT_OFFICE',
    title: 'GM vs. HC Personnel Philosophy Clash',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 2 ? 78 : 56),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_gm_vs_hc_clash', 'FRONT_OFFICE', {
        sender: ctx.gm.name,
        role: 'General Manager · 2nd-Floor Alignment',
        category: 'Action Required',
        senderStaffId: 'gm',
        subject: `Front-Office Divide: ${ctx.gm.name} vs. ${ctx.hc.name}`,
        body: `${ctx.ownerGreeting},\n\n${ctx.gm.name} wants to preserve future draft capital and develop younger depth, while Head Coach ${ctx.hc.name} is pounding the table for veteran reinforcements right now to win Sunday's slate.\n\nBoth executives want clarity on which direction owns the tiebreaker this month.`,
        choices: [
          {
            id: 'back_gm',
            label: 'Back GM Strategy',
            staffId: 'gm',
            staffRelDelta: 10,
            chemistryDelta: -1,
            moraleDelta: 1,
          },
          {
            id: 'back_hc',
            label: 'Back Win-Now HC',
            staffId: 'hc',
            staffRelDelta: 10,
            chemistryDelta: 3,
            cashDelta: -0.75,
          },
          {
            id: 'broker_truce',
            label: 'Broker Joint Pact',
            cashDelta: -0.5,
            staffId: 'gm',
            staffRelDelta: -3,
            chemistryDelta: 3,
          },
        ],
      }),
  },
  {
    id: 'fo_coordinator_poach_alert',
    pillar: 'FRONT_OFFICE',
    title: 'Rival Coordinator Poaching Tamper Alert',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isHotStreak || ctx.oc.rating >= 80 ? 85 : 62),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_coordinator_poach_alert', 'FRONT_OFFICE', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Coaching Retention Desk',
        category: 'Action Required',
        senderStaffId: 'oc',
        subject: `${ctx.rivalOwner.city} Eyeing OC ${ctx.oc.name} for Future HC Job`,
        body: `${ctx.ownerGreeting},\n\nLeague whispers confirm the ${ctx.rivalOwner.city} ${ctx.rivalOwner.name} have placed Offensive Coordinator ${ctx.oc.name} (${ctx.oc.rating} OVR) at the top of their head-coaching shortlist. Offering an immediate retention bonus signals commitment before offseason poaching season opens.`,
        choices: [
          {
            id: 'retention_bonus',
            label: 'Pay $1.2M Retention',
            cashDelta: -1.2,
            staffId: 'oc',
            staffRelDelta: 15,
            chemistryDelta: 3,
          },
          {
            id: 'promise_succession',
            label: 'Promise Raise Later',
            staffId: 'oc',
            staffRelDelta: 6,
            promiseEntry: {
              targetId: 'oc',
              targetName: ctx.oc.name,
              targetRole: 'Offensive Coordinator',
              entityType: 'STAFF',
              category: 'STAFF_AUTONOMY_DEAL',
              promiseText: `Promised offseason salary bump to retain OC ${ctx.oc.name}`,
              keptRewardSummary: '+14 Coordinator Loyalty & Scheme Continuity',
              brokenPenaltySummary: '-16 Staff Trust & Poach Risk Spike',
              dueWeeksOffset: 6,
            },
          },
          {
            id: 'let_market_run',
            label: 'Hold Pay Scale',
            staffId: 'oc',
            staffRelDelta: -6,
          },
        ],
      }),
  },
  {
    id: 'fo_coordinator_public_credit',
    pillar: 'FRONT_OFFICE',
    title: 'Coordinator Taking Public Credit',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isHotStreak ? 79 : 54),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_coordinator_public_credit', 'FRONT_OFFICE', {
        sender: ctx.hc.name,
        role: 'Head Coach · Staff Discipline',
        category: 'Action Required',
        senderStaffId: 'hc',
        subject: `Media Spotlight Friction with DC ${ctx.dc.name}`,
        body: `${ctx.ownerGreeting},\n\nDefensive Coordinator ${ctx.dc.name} gave a lengthy national feature taking primary credit for the ${ctx.userTeam.name}'s tactical turnaround—without mentioning ${ctx.hc.name}'s staff adjustments. ${ctx.hc.name} wants a clear media-protocol reminder issued to coordinators.`,
        choices: [
          {
            id: 'enforce_chain',
            label: 'Back Head Coach',
            staffId: 'hc',
            staffRelDelta: 9,
            chemistryDelta: 2,
          },
          {
            id: 'praise_both',
            label: 'Praise Full Staff',
            staffId: 'dc',
            staffRelDelta: 7,
            moraleDelta: 2,
          },
          {
            id: 'stay_out',
            label: 'Stay Hands-Off',
            staffId: 'hc',
            staffRelDelta: -4,
          },
        ],
      }),
  },
  {
    id: 'fo_position_coach_raise',
    pillar: 'FRONT_OFFICE',
    title: 'Position Coach Raise & Title Demand',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 4 ? 66 : 48),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_position_coach_raise', 'FRONT_OFFICE', {
        sender: ctx.posCoach.name,
        role: `${ctx.posCoach.role} · Coaching Staff`,
        category: 'Action Required',
        senderStaffId: ctx.posCoach.id,
        subject: `Title & Pay Bump Request from ${ctx.posCoach.name}`,
        body: `${ctx.ownerGreeting},\n\n${ctx.posCoach.name} (${ctx.posCoach.role}, ${ctx.posCoach.rating} OVR) has drawn praise across the league for player development this season. He is requesting a $0.6M merit bonus and an Assistant Coordinator title to stay locked in long-term.`,
        choices: [
          {
            id: 'approve_raise',
            label: 'Grant $0.6M Raise',
            cashDelta: -0.6,
            staffId: ctx.posCoach.id,
            staffRelDelta: 14,
            chemistryDelta: 2,
          },
          {
            id: 'title_only',
            label: 'Add Title Only',
            staffId: ctx.posCoach.id,
            staffRelDelta: 6,
          },
          {
            id: 'decline_raise',
            label: 'Defer to Offseason',
            staffId: ctx.posCoach.id,
            staffRelDelta: -7,
          },
        ],
      }),
  },
  {
    id: 'fo_hc_meddling_pushback',
    pillar: 'FRONT_OFFICE',
    title: 'Head Coach Pushes Back on Ownership Meddling',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.hc.ownerRelationship < 40 ? 88 : 61),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_hc_meddling_pushback', 'FRONT_OFFICE', {
        sender: ctx.hc.name,
        role: 'Head Coach · Sideline Autonomy',
        category: 'Action Required',
        senderStaffId: 'hc',
        subject: `${ctx.hc.name} Requests Clear Sideline Autonomy`,
        body: `${ctx.ownerGreeting},\n\n${ctx.hc.name} asked for a direct closed-door word before practice. He believes the locker room responds sharpest when game-day calls and snap rotations flow cleanly through one voice without executive interference.`,
        choices: [
          {
            id: 'grant_autonomy',
            label: 'Grant Full Autonomy',
            staffId: 'hc',
            staffRelDelta: 14,
            chemistryDelta: 4,
          },
          {
            id: 'shared_review',
            label: 'Weekly Film Review',
            staffId: 'hc',
            staffRelDelta: 4,
            moraleDelta: 1,
          },
          {
            id: 'assert_owner',
            label: 'Assert Owner Prerogative',
            staffId: 'hc',
            staffRelDelta: -10,
            chemistryDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'fo_scout_sleeper_table',
    pillar: 'FRONT_OFFICE',
    title: 'Head Scout Pounding Table for Sleeper',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 3 ? 72 : 55),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_scout_sleeper_table', 'FRONT_OFFICE', {
        sender: ctx.scout.name,
        role: 'Head Scout · College & Pro Personnel',
        category: 'Roster / Agents',
        senderStaffId: 'scout',
        subject: `High-Conviction Scouting Dispatch from ${ctx.scout.name}`,
        body: `${ctx.ownerGreeting},\n\n${ctx.scout.name} just returned from an undercover regional scouting swing with glowing tape on an overlooked college sleeper and two undervalued pro-personnel targets. Funding an extra $0.8M private analytics & travel sweep gives our board a decisive edge ahead of the Combine.`,
        choices: [
          {
            id: 'fund_scouting',
            label: 'Fund $0.8M Sweep',
            cashDelta: -0.8,
            staffId: 'scout',
            staffRelDelta: 14,
            chemistryDelta: 2,
          },
          {
            id: 'standard_budget',
            label: 'Use Standard Budget',
            staffId: 'scout',
            staffRelDelta: -4,
          },
          {
            id: 'meet_scout',
            label: 'Review Board Live',
            staffId: 'scout',
            staffRelDelta: 5,
            openRpgTarget: {
              entityType: 'STAFF',
              entityId: 'scout',
              forcedTopicId: 'GM_HIGH_CONVICTION_SLEEPER',
            },
          },
        ],
      }),
  },
  {
    id: 'fo_building_leak_alert',
    pillar: 'FRONT_OFFICE',
    title: 'Front-Office Gameplan Leak Alert',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 4 ? 70 : 50),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_building_leak_alert', 'FRONT_OFFICE', {
        sender: ctx.gm.name,
        role: 'General Manager · Building Security',
        category: 'Action Required',
        senderStaffId: 'gm',
        subject: `Security Alert: Internal Trade Notes Leaked to ${ctx.beatWriterOutlet}`,
        body: `${ctx.ownerGreeting},\n\n${ctx.beatWriterName} at ${ctx.beatWriterOutlet} published confidential contract-tier notes that could only have come from inside team headquarters. ${ctx.gm.name} recommends either tightening facility digital access (-$0.5M security audit) or feeding a controlled counter-narrative.`,
        choices: [
          {
            id: 'security_audit',
            label: 'Run $0.5M Audit',
            cashDelta: -0.5,
            staffId: 'gm',
            staffRelDelta: 10,
            chemistryDelta: 3,
          },
          {
            id: 'counter_spin',
            label: 'Counter Narrative',
            moraleDelta: 2,
            staffId: 'gm',
            staffRelDelta: 3,
          },
          {
            id: 'ignore_leak',
            label: 'Ignore Noise',
            staffId: 'gm',
            staffRelDelta: -6,
            chemistryDelta: -2,
          },
        ],
      }),
  },
  {
    id: 'fo_cmo_equipment_request',
    pillar: 'FRONT_OFFICE',
    title: 'CMO Emergency Recovery Equipment Request',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.injuredPlayer ? 83 : 60),
    buildMail: (ctx) =>
      makeMemo(ctx, 'fo_cmo_equipment_request', 'FRONT_OFFICE', {
        sender: ctx.cmo.name,
        role: 'Chief Medical Officer · Sports Science',
        category: 'Action Required',
        senderStaffId: 'cmo',
        subject: `Emergency Recovery Suite Upgrade Request ($1.1M)`,
        body: `${ctx.ownerGreeting},\n\nSoft-tissue fatigue metrics spiked across the 53-man roster this week. ${ctx.cmo.name} is requesting $1.1M to install cryotherapy and GPS load-monitoring bays immediately to keep starters fresh through December.`,
        choices: [
          {
            id: 'approve_med',
            label: 'Approve $1.1M Gear',
            cashDelta: -1.1,
            staffId: 'cmo',
            staffRelDelta: 14,
            chemistryDelta: 4,
            playerId: ctx.starPlayer.id,
            playerMorale: 5,
          },
          {
            id: 'lease_basic',
            label: 'Lease Basic Pack',
            cashDelta: -0.4,
            staffId: 'cmo',
            staffRelDelta: 5,
            chemistryDelta: 1,
          },
          {
            id: 'deny_med',
            label: 'Defer Purchase',
            staffId: 'cmo',
            staffRelDelta: -8,
            chemistryDelta: -2,
          },
        ],
      }),
  },

  // --------------------------------------------------------------------------
  // PILLAR 3: CITY HALL & STADIUM (8 SCENARIOS)
  // --------------------------------------------------------------------------
  {
    id: 'ch_mayor_community_grant',
    pillar: 'CITY_HALL',
    title: 'Mayor Community-Grant Demand',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => ((ctx.state.cityHall?.mayorApproval ?? 55) < 65 ? 84 : 64),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_mayor_community_grant', 'CITY_HALL', {
        sender: ctx.mayorName,
        role: 'Mayor · City Hall Municipal Desk',
        category: 'Action Required',
        subject: `Youth Athletics & Transit Grant Match Request`,
        body: `${ctx.ownerGreeting},\n\nCity Hall is finalizing its quarterly municipal budget around ${ctx.stadiumName}. ${ctx.mayorName} is inviting the ${ctx.userTeam.name} to co-fund a $1.2M Youth Athletics & Transit Initiative—securing warm City Council backing for future stadium votes.`,
        choices: [
          {
            id: 'fund_grant',
            label: 'Fund $1.2M Grant',
            cashDelta: -1.2,
            mayorDelta: 9,
            moraleDelta: 4,
            commishDelta: 3,
          },
          {
            id: 'player_clinic',
            label: 'Host Free Clinic',
            cashDelta: -0.35,
            mayorDelta: 4,
            moraleDelta: 2,
          },
          {
            id: 'decline_grant',
            label: 'Decline Request',
            mayorDelta: -6,
            moraleDelta: -2,
          },
        ],
      }),
  },
  {
    id: 'ch_developer_stadium_parcel',
    pillar: 'CITY_HALL',
    title: 'Developer Eyeing Stadium-District Parcel',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.state.liquidCash >= 15 ? 74 : 58),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_developer_stadium_parcel', 'CITY_HALL', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Real Estate & District Ops',
        category: 'Boardroom',
        subject: `Rival Developer Bidding on Parcel Next to ${ctx.stadiumName}`,
        body: `${ctx.ownerGreeting},\n\nA commercial real-estate syndicate just filed an option to buy the prime parking & hospitality parcel bordering ${ctx.stadiumName}. Securing an exclusivity option now ($2.0M) preserves your mixed-use stadium district footprint; partnering splits upside with City Hall.`,
        choices: [
          {
            id: 'buy_option',
            label: 'Lock Parcel ($2.0M)',
            cashDelta: -2.0,
            mayorDelta: 5,
            moraleDelta: 3,
          },
          {
            id: 'joint_venture',
            label: 'Split Development',
            cashDelta: 1.0,
            mayorDelta: 3,
            moraleDelta: -1,
          },
          {
            id: 'pass_parcel',
            label: 'Pass on Parcel',
            mayorDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'ch_gameday_traffic_backlash',
    pillar: 'CITY_HALL',
    title: 'Gameday Traffic & Transit Backlash',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 2 ? 71 : 50),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_gameday_traffic_backlash', 'CITY_HALL', {
        sender: ctx.mayorName,
        role: 'City Hall · Transit & Gameday Operations',
        category: 'Action Required',
        subject: `Neighborhood Bottleneck Complaints Around ${ctx.stadiumName}`,
        body: `${ctx.ownerGreeting},\n\nCouncil members representing districts around ${ctx.stadiumName} are fielding angry calls over 75-minute post-game traffic gridlock. Funding dedicated express shuttles ($0.7M) wins immediate goodwill with fans and City Hall.`,
        choices: [
          {
            id: 'fund_shuttles',
            label: 'Add Express Shuttles',
            cashDelta: -0.7,
            mayorDelta: 7,
            moraleDelta: 4,
          },
          {
            id: 'stagger_lots',
            label: 'Re-Time Parking Lots',
            cashDelta: -0.15,
            mayorDelta: 3,
            moraleDelta: 1,
          },
          {
            id: 'city_problem',
            label: 'Leave to City',
            mayorDelta: -7,
            moraleDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'ch_turf_safety_controversy',
    pillar: 'CITY_HALL',
    title: 'Turf-Safety Controversy',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.state.stadium.condition < 82 || ctx.injuredPlayer ? 85 : 0),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_turf_safety_controversy', 'CITY_HALL', {
        sender: ctx.cmo.name,
        role: 'Chief Medical Officer · Field Surface Report',
        category: 'Action Required',
        senderStaffId: 'cmo',
        subject: `NFPG Safety Inquiry on ${ctx.stadiumName} Playing Surface`,
        body: `${ctx.ownerGreeting},\n\nPlayers and union reps raised concerns about seam traction on the ${ctx.stadiumName} surface after recent lower-body tweaks. Ordering an overnight turf-reconditioning crew ($1.4M) protects player health and quiets union criticism.`,
        choices: [
          {
            id: 'resurface_turf',
            label: 'Recondition Turf ($1.4M)',
            cashDelta: -1.4,
            chemistryDelta: 5,
            commishDelta: 4,
            staffId: 'cmo',
            staffRelDelta: 8,
          },
          {
            id: 'spot_patch',
            label: 'Patch High-Wear Zones',
            cashDelta: -0.4,
            chemistryDelta: 1,
            commishDelta: 1,
          },
          {
            id: 'defend_surface',
            label: 'Defend Current Field',
            chemistryDelta: -5,
            commishDelta: -4,
            moraleDelta: -2,
          },
        ],
      }),
  },
  {
    id: 'ch_naming_rights_hardball',
    pillar: 'CITY_HALL',
    title: 'Naming-Rights Partner Playing Hardball',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 5 ? 73 : 54),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_naming_rights_hardball', 'CITY_HALL', {
        sender: `${ctx.sponsorName} Executive Desk`,
        role: 'Stadium Naming Rights Partner',
        category: 'Boardroom',
        subject: `${ctx.sponsorName} Demands Expanded Stadium Signage Package`,
        body: `${ctx.ownerGreeting},\n\nExecutives at ${ctx.sponsorName} want expanded LED ribbon boards and VIP concourse branding at ${ctx.stadiumName} in exchange for an immediate $1.8M activation bonus—though purist fans complain about heavy stadium commercialization.`,
        choices: [
          {
            id: 'accept_signage',
            label: 'Accept +$1.8M Package',
            cashDelta: 1.8,
            moraleDelta: -3,
            mayorDelta: 2,
          },
          {
            id: 'balanced_deal',
            label: 'Negotiate Mid-Tier',
            cashDelta: 0.85,
            moraleDelta: 1,
          },
          {
            id: 'protect_brand',
            label: 'Protect Stadium Look',
            moraleDelta: 4,
            mayorDelta: 2,
          },
        ],
      }),
  },
  {
    id: 'ch_municipal_tax_audit',
    pillar: 'CITY_HALL',
    title: 'Municipal Luxury-Suite Tax Audit',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 4 ? 69 : 50),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_municipal_tax_audit', 'CITY_HALL', {
        sender: ctx.mayorName,
        role: 'City Hall · Municipal Revenue Office',
        category: 'Action Required',
        subject: `City Comptroller Review of ${ctx.stadiumName} Suite Receipts`,
        body: `${ctx.ownerGreeting},\n\nThe City Comptroller opened a routine municipal amusement-tax review of luxury suite hospitality packages at ${ctx.stadiumName}. Settling cleanly ($0.9M) closes the docket immediately; contesting it protects cash but cools relations with City Hall.`,
        choices: [
          {
            id: 'settle_audit',
            label: 'Settle Cleanly ($0.9M)',
            cashDelta: -0.9,
            mayorDelta: 7,
            commishDelta: 2,
          },
          {
            id: 'contest_audit',
            label: 'Contest Assessment',
            cashDelta: -0.25,
            mayorDelta: -6,
          },
          {
            id: 'meet_mayor',
            label: 'Meet Mayor Directly',
            mayorDelta: 3,
            openRpgTarget: {
              entityType: 'COUNCIL_MAYOR',
              entityId: 'MAYOR',
              forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
            },
          },
        ],
      }),
  },
  {
    id: 'ch_relocation_whisper',
    pillar: 'CITY_HALL',
    title: 'Rival-City Relocation Whisper',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => ((ctx.state.cityHall?.mayorApproval ?? 55) < 52 ? 86 : 56),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_relocation_whisper', 'CITY_HALL', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Civic Intelligence',
        category: 'Boardroom',
        subject: `Out-of-Market Civic Group Floats Stadium Inquiry`,
        body: `${ctx.ownerGreeting},\n\nA well-funded civic task force from an expansion-hungry metro privately reached out to gauge your long-term stadium satisfaction in ${ctx.userTeam.city}. Publicly reaffirming loyalty calms local fans; keeping quiet creates leverage over ${ctx.mayorName}.`,
        choices: [
          {
            id: 'reaffirm_city',
            label: 'Pledge City Loyalty',
            moraleDelta: 6,
            mayorDelta: 8,
            commishDelta: 3,
          },
          {
            id: 'use_leverage',
            label: 'Hold Leverage Quietly',
            mayorDelta: -5,
            moraleDelta: -4,
            cashDelta: 0.75,
          },
          {
            id: 'no_comment',
            label: 'Issue No Comment',
            mayorDelta: -2,
          },
        ],
      }),
  },
  {
    id: 'ch_weather_infra_repair',
    pillar: 'CITY_HALL',
    title: 'Stadium Weather & Infrastructure Emergency',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.state.stadium.condition < 85 ? 80 : 57),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ch_weather_infra_repair', 'CITY_HALL', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Stadium Facilities',
        category: 'Action Required',
        subject: `Urgent Drainage & Power Conduit Inspection at ${ctx.stadiumName}`,
        body: `${ctx.ownerGreeting},\n\nHeavy regional storms exposed a failing backup power conduit and upper-concourse drainage seal at ${ctx.stadiumName}. Authorizing an emergency engineering fix ($1.3M) prevents gameday outages and lifts fan experience.`,
        choices: [
          {
            id: 'full_repair',
            label: 'Authorize Full Fix',
            cashDelta: -1.3,
            moraleDelta: 4,
            mayorDelta: 4,
          },
          {
            id: 'temp_patch',
            label: 'Temporary Patch',
            cashDelta: -0.45,
            moraleDelta: -1,
          },
          {
            id: 'city_cost_share',
            label: 'Request City Co-Pay',
            cashDelta: -0.65,
            mayorDelta: -4,
            moraleDelta: 1,
          },
        ],
      }),
  },

  // --------------------------------------------------------------------------
  // PILLAR 4: BOARDROOM & RIVAL OWNERS (8 SCENARIOS)
  // --------------------------------------------------------------------------
  {
    id: 'br_local_rev_eq_war',
    pillar: 'BOARDROOM',
    title: 'Local Revenue Equalization (15% Split) Faction War',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.state.rules?.localRevenueEqualization15Pct ? 82 : 86),
    buildMail: (ctx) => {
      const isUserBig = ctx.userTeam.market === 'Mega' || ctx.userTeam.market === 'Large';
      const pitchOwner = isUserBig ? ctx.megaRival : ctx.smallRival;
      const blocLabel = isUserBig ? 'Mega-Market Moguls' : 'Small-Market Revenue-Sharers';
      return makeMemo(ctx, 'br_local_rev_eq_war', 'BOARDROOM', {
        sender: pitchOwner.ownerName,
        role: `Owner, ${pitchOwner.city} ${pitchOwner.name} · ${blocLabel}`,
        category: 'Boardroom',
        senderOwnerId: pitchOwner.id,
        subject: `Backroom Lobbying: 15% Local Revenue Equalization Pool`,
        body: `${ctx.ownerGreeting},\n\n${pitchOwner.ownerName} (${pitchOwner.city} ${pitchOwner.name}) called from Palm Beach regarding the 15% Local Revenue Equalization Pool battle dividing big-market and small-market clubs.\n\n${
          isUserBig
            ? `He wants the ${ctx.userTeam.name} to co-fund a Mega-Market legal & lobbying blockade to keep luxury suite and local sponsor dollars unshared.`
            : `He wants the ${ctx.userTeam.name} to sign onto the Small-Market coalition whipping votes for the 15% equalization split.`
        }`,
        choices: [
          {
            id: 'join_bloc',
            label: 'Join Coalition',
            cashDelta: -1.0,
            allyOwnerId: pitchOwner.id,
            setAllied: true,
            relDelta: 16,
            promiseEntry: {
              targetId: pitchOwner.id,
              targetName: pitchOwner.ownerName,
              targetRole: `${pitchOwner.city} ${pitchOwner.name} Owner`,
              entityType: 'RIVAL_OWNER',
              category: 'BOARDROOM_VOTE_IOU',
              promiseText: `Aligned with ${pitchOwner.ownerName}'s ${blocLabel} on 15% Local Revenue Equalization`,
              keptRewardSummary: '+16 Rival Alliance & Boardroom Favor',
              brokenPenaltySummary: '-18 Rival Trust & Coalition Backlash',
              dueWeeksOffset: 6,
            },
          },
          {
            id: 'stay_neutral',
            label: 'Stay Independent',
            ownerRelTargetId: pitchOwner.id,
            relDelta: -5,
            commishDelta: 4,
          },
          {
            id: 'meet_rival',
            label: 'Meet in Person',
            openRpgTarget: {
              entityType: 'RIVAL_OWNER',
              entityId: pitchOwner.id,
              forcedTopicId: 'RIVAL_OWNER_BOARDROOM_VOTE',
            },
          },
        ],
      });
    },
  },
  {
    id: 'br_tampering_accusation',
    pillar: 'BOARDROOM',
    title: 'Rival Owner Tampering Accusation',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 3 ? 74 : 52),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_tampering_accusation', 'BOARDROOM', {
        sender: ctx.rivalOwner.ownerName,
        role: `Owner, ${ctx.rivalOwner.city} ${ctx.rivalOwner.name}`,
        category: 'Boardroom',
        senderOwnerId: ctx.rivalOwner.id,
        subject: `Tampering Protest Filed by ${ctx.rivalOwner.city} Front Office`,
        body: `${ctx.ownerGreeting},\n\n${ctx.rivalOwner.ownerName} accuses your personnel staff of back-channel contact with an impending ${ctx.rivalOwner.city} free agent and threatened to escalate a formal grievance to Commissioner Arthur Vance.`,
        choices: [
          {
            id: 'settle_quietly',
            label: 'De-Escalate Privately',
            cashDelta: -0.5,
            ownerRelTargetId: ctx.rivalOwner.id,
            relDelta: 8,
            commishDelta: 3,
          },
          {
            id: 'deny_flatly',
            label: 'Deny Accusation',
            ownerRelTargetId: ctx.rivalOwner.id,
            relDelta: -10,
            staffId: 'gm',
            staffRelDelta: 6,
          },
          {
            id: 'call_commish',
            label: 'Call Commissioner',
            commishDelta: 2,
            openRpgTarget: {
              entityType: 'COMMISSIONER',
              entityId: 'commissioner',
              forcedTopicId: 'COMMISSIONER_LEAGUE_AGENDA',
            },
          },
        ],
      }),
  },
  {
    id: 'br_commish_podium_fine',
    pillar: 'BOARDROOM',
    title: 'Commissioner Fine Over Podium Remarks',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid ? 80 : 58),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_commish_podium_fine', 'BOARDROOM', {
        sender: 'Commissioner Arthur Vance',
        role: 'NFU Commissioner · League Office',
        category: 'League / CBA',
        subject: `League Office Conduct Notice: Officiating Remarks`,
        body: `${ctx.ownerGreeting},\n\nPost-game remarks criticizing late-game officiating drew an immediate review from the League Office. Commissioner Arthur Vance is offering a quiet $0.5M league-charity settlement before imposing a formal public conduct fine.`,
        choices: [
          {
            id: 'pay_charity',
            label: 'Pay $0.5M Charity',
            cashDelta: -0.5,
            commishDelta: 6,
            moraleDelta: 2,
          },
          {
            id: 'appeal_fine',
            label: 'Appeal Ruling',
            commishDelta: -7,
            moraleDelta: 4,
            chemistryDelta: 3,
          },
          {
            id: 'issue_apology',
            label: 'Issue Statement',
            commishDelta: 4,
            moraleDelta: -2,
          },
        ],
      }),
  },
  {
    id: 'br_palm_beach_coalition',
    pillar: 'BOARDROOM',
    title: 'Secret Palm Beach Coalition Pitch',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 2 ? 75 : 60),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_palm_beach_coalition', 'BOARDROOM', {
        sender: ctx.rivalOwner.ownerName,
        role: `Owner, ${ctx.rivalOwner.city} ${ctx.rivalOwner.name}`,
        category: 'Boardroom',
        senderOwnerId: ctx.rivalOwner.id,
        subject: `Confidential: Palm Beach Voting Coalition Invite`,
        body: `${ctx.ownerGreeting},\n\n${ctx.rivalOwner.ownerName} (${ctx.rivalOwner.city} ${ctx.rivalOwner.name}) is assembling a quiet voting alliance ahead of the offseason Palm Beach Owners Meetings. Co-hosting their executive hospitality dinner ($1.5M) locks in a formal alliance and future vote backing.`,
        choices: [
          {
            id: 'form_coalition',
            label: 'Form Alliance ($1.5M)',
            cashDelta: -1.5,
            allyOwnerId: ctx.rivalOwner.id,
            setAllied: true,
            relDelta: 20,
          },
          {
            id: 'decline_coalition',
            label: 'Keep Independence',
            commishDelta: 4,
            ownerRelTargetId: ctx.rivalOwner.id,
            relDelta: -4,
          },
        ],
      }),
  },
  {
    id: 'br_international_host_bid',
    pillar: 'BOARDROOM',
    title: 'International Series Showcase Pitch',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 3 ? 72 : 55),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_international_host_bid', 'BOARDROOM', {
        sender: 'Commissioner Arthur Vance',
        role: 'NFU Commissioner · Global Series Committee',
        category: 'Boardroom',
        subject: `Global Series Spotlight: Overseas Showcase Invitation`,
        body: `${ctx.ownerGreeting},\n\nThe League Office wants the ${ctx.userTeam.city} ${ctx.userTeam.name} to anchor an upcoming International Series broadcast showcase. Accepting brings a +$2.4M global sponsorship stipend and Commissioner goodwill, though local fans dislike losing home-market buzz.`,
        choices: [
          {
            id: 'accept_global',
            label: 'Accept +$2.4M Bid',
            cashDelta: 2.4,
            commishDelta: 8,
            moraleDelta: -3,
            mayorDelta: -3,
          },
          {
            id: 'road_only',
            label: 'Road Slot Only',
            cashDelta: 1.0,
            commishDelta: 4,
            moraleDelta: 1,
          },
          {
            id: 'protect_home',
            label: 'Keep Home Slate',
            commishDelta: -4,
            moraleDelta: 4,
            mayorDelta: 4,
          },
        ],
      }),
  },
  {
    id: 'br_cap_floor_lobbying',
    pillar: 'BOARDROOM',
    title: 'CBA Cash-Floor & Escrow Lobbying',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 5 ? 69 : 50),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_cap_floor_lobbying', 'BOARDROOM', {
        sender: ctx.smallRival.ownerName,
        role: `Finance Committee · ${ctx.smallRival.city} ${ctx.smallRival.name}`,
        category: 'Boardroom',
        senderOwnerId: ctx.smallRival.id,
        subject: `Finance Committee Straw Poll: CBA Cash Floor & Escrow`,
        body: `${ctx.ownerGreeting},\n\n${ctx.smallRival.ownerName} is polling owners on whether the Finance Committee should push for softer bonus-escrow rules or stricter cap-floor enforcement in the next CBA cycle.`,
        choices: [
          {
            id: 'soft_escrow',
            label: 'Back Escrow Relief',
            ownerRelTargetId: ctx.smallRival.id,
            relDelta: 12,
            commishDelta: 2,
          },
          {
            id: 'strict_parity',
            label: 'Back Strict Cap',
            ownerRelTargetId: ctx.megaRival.id,
            relDelta: -6,
            commishDelta: 5,
          },
          {
            id: 'abstain_poll',
            label: 'Abstain for Now',
            commishDelta: 1,
          },
        ],
      }),
  },
  {
    id: 'br_primetime_flex_dispute',
    pillar: 'BOARDROOM',
    title: 'Late-Season Primetime Flex Dispute',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 7 && ctx.isHotStreak ? 84 : 56),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_primetime_flex_dispute', 'BOARDROOM', {
        sender: 'Commissioner Arthur Vance',
        role: 'NFU Broadcast & Scheduling Committee',
        category: 'League / CBA',
        subject: `Broadcast Flex Alert: Short-Week Primetime Slot`,
        body: `${ctx.ownerGreeting},\n\nNational TV partners want to flex your upcoming marquee matchup into a short-week primetime showcase (+$1.6M broadcast & merch lift), but ${ctx.hc.name} warns the short turnaround stresses recovery.`,
        choices: [
          {
            id: 'embrace_flex',
            label: 'Accept Primetime',
            cashDelta: 1.6,
            moraleDelta: 4,
            commishDelta: 6,
            staffId: 'hc',
            staffRelDelta: -5,
          },
          {
            id: 'protest_flex',
            label: 'Protect Rest Days',
            commishDelta: -5,
            staffId: 'hc',
            staffRelDelta: 8,
            chemistryDelta: 3,
          },
        ],
      }),
  },
  {
    id: 'br_rival_stadium_vote_block',
    pillar: 'BOARDROOM',
    title: 'Rival Owner Threatening Stadium Vote Block',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 4 ? 73 : 54),
    buildMail: (ctx) =>
      makeMemo(ctx, 'br_rival_stadium_vote_block', 'BOARDROOM', {
        sender: ctx.megaRival.ownerName,
        role: `Owner, ${ctx.megaRival.city} ${ctx.megaRival.name}`,
        category: 'Boardroom',
        senderOwnerId: ctx.megaRival.id,
        subject: `Boardroom Warning from ${ctx.megaRival.ownerName} (${ctx.megaRival.abbr})`,
        body: `${ctx.ownerGreeting},\n\n${ctx.megaRival.ownerName} is quietly whipping opposition to your club's long-term stadium financing and Gridiron Bowl hosting ambitions unless you agree to align with his bloc on upcoming media-rights splits.`,
        choices: [
          {
            id: 'cut_deal',
            label: 'Cut Backroom Deal',
            ownerRelTargetId: ctx.megaRival.id,
            relDelta: 14,
            commishDelta: -2,
          },
          {
            id: 'stand_ground',
            label: 'Refuse Coercion',
            ownerRelTargetId: ctx.megaRival.id,
            relDelta: -10,
            commishDelta: 5,
            moraleDelta: 2,
          },
          {
            id: 'meet_mogul',
            label: 'Confront Owner',
            openRpgTarget: {
              entityType: 'RIVAL_OWNER',
              entityId: ctx.megaRival.id,
              forcedTopicId: 'RIVAL_OWNER_DIPLOMACY_VENDETTA',
            },
          },
        ],
      }),
  },

  // --------------------------------------------------------------------------
  // PILLAR 5: MEDIA & SPONSORS (8 SCENARIOS)
  // --------------------------------------------------------------------------
  {
    id: 'ms_sponsor_pullout_threat',
    pillar: 'MEDIA_SPONSORS',
    title: 'Sponsor Pullout Threat on Skid or Scandal',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid ? 89 : 58),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_sponsor_pullout_threat', 'MEDIA_SPONSORS', {
        sender: `${ctx.sponsorName} Brand Office`,
        role: 'Corporate Sponsor Partner',
        category: 'Action Required',
        subject: `${ctx.sponsorName} Reviewing Franchise Activation Commitment`,
        body: `${ctx.ownerGreeting},\n\nMarketing executives at ${ctx.sponsorName} expressed concern over recent media heat and on-field volatility. Hosting a private VIP hospitality summit ($0.8M) or granting bonus stadium assets locks in their $2.2M quarterly activation payout.`,
        choices: [
          {
            id: 'vip_summit',
            label: 'Host VIP Summit',
            cashDelta: 1.0,
            moraleDelta: 2,
            staffId: 'hc',
            staffRelDelta: -3,
          },
          {
            id: 'player_promo',
            label: 'Star Promo Shoot',
            cashDelta: 0.9,
            playerId: ctx.starPlayer.id,
            playerMorale: -4,
          },
          {
            id: 'call_bluff',
            label: 'Call Their Bluff',
            cashDelta: -0.6,
            moraleDelta: 1,
            chemistryDelta: 2,
          },
        ],
      }),
  },
  {
    id: 'ms_talk_radio_hit_campaign',
    pillar: 'MEDIA_SPONSORS',
    title: 'Local Talk-Radio Hit Campaign',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid ? 84 : 62),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_talk_radio_hit_campaign', 'MEDIA_SPONSORS', {
        sender: ctx.radioHostName,
        role: `Sports Talk Host · ${ctx.radioHostOutlet}`,
        category: 'Action Required',
        subject: `${ctx.radioHostOutlet} Launches Daily Ownership Critique`,
        body: `${ctx.ownerGreeting},\n\nShock-jock host ${ctx.radioHostName} spent three straight hours on ${ctx.radioHostOutlet} blasting front-office urgency and questioning ${ctx.hc.name}'s play-calling. Fans are flooding the phone lines ahead of Sunday.`,
        choices: [
          {
            id: 'go_on_air',
            label: 'Go On Air Live',
            moraleDelta: 5,
            staffId: 'hc',
            staffRelDelta: 4,
            openRpgTarget: {
              entityType: 'MEDIA_PERSONALITY',
              entityId: ctx.radioHostId,
              forcedTopicId: 'MEDIA_PERSONALITY_PRESS_ROOM',
            },
          },
          {
            id: 'freeze_access',
            label: 'Revoke Studio Access',
            moraleDelta: -3,
            chemistryDelta: 4,
            staffId: 'hc',
            staffRelDelta: 7,
          },
          {
            id: 'ignore_radio',
            label: 'Ignore Talk Radio',
            moraleDelta: -1,
            commishDelta: 2,
          },
        ],
      }),
  },
  {
    id: 'ms_streaming_docuseries_pitch',
    pillar: 'MEDIA_SPONSORS',
    title: 'Streaming Docuseries Pitch',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 2 ? 81 : 65),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_streaming_docuseries_pitch', 'MEDIA_SPONSORS', {
        sender: ctx.nationalInsiderName,
        role: 'National Broadcast & Streaming Producer',
        category: 'Boardroom',
        subject: `All-Access Streaming Docuseries Offer (+$3.5M Cash)`,
        body: `${ctx.ownerGreeting},\n\nA major streaming platform offered $3.5M upfront for all-access cameras inside the ${ctx.userTeam.name} locker room and draft war room. The exposure spikes national Fan Pulse (+7%), but ${ctx.hc.name} strongly opposes cameras distracting his meeting rooms.`,
        choices: [
          {
            id: 'sign_doc',
            label: 'Sign +$3.5M Deal',
            cashDelta: 3.5,
            moraleDelta: 7,
            staffId: 'hc',
            staffRelDelta: -10,
            chemistryDelta: -2,
          },
          {
            id: 'limited_access',
            label: 'Controlled Access',
            cashDelta: 1.5,
            moraleDelta: 3,
            staffId: 'hc',
            staffRelDelta: -2,
          },
          {
            id: 'decline_cameras',
            label: 'Decline Cameras',
            staffId: 'hc',
            staffRelDelta: 10,
            chemistryDelta: 4,
          },
        ],
      }),
  },
  {
    id: 'ms_anonymous_locker_leak',
    pillar: 'MEDIA_SPONSORS',
    title: 'Anonymous Locker-Room Quote Leak',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 3 ? 74 : 52),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_anonymous_locker_leak', 'MEDIA_SPONSORS', {
        sender: ctx.beatWriterName,
        role: `Beat Writer · ${ctx.beatWriterOutlet}`,
        category: 'Action Required',
        subject: `Press Inquiry: Anonymous Quote Questioning Coaching Scheme`,
        body: `${ctx.ownerGreeting},\n\n${ctx.beatWriterName} (${ctx.beatWriterOutlet}) is preparing to run an anonymous locker-room quote claiming players feel "predictable" on third down. Granting an on-the-record exclusive softens the angle; freezing them out keeps the locker room tight.`,
        choices: [
          {
            id: 'grant_exclusive',
            label: 'Grant Exclusive',
            moraleDelta: 3,
            staffId: 'oc',
            staffRelDelta: -4,
          },
          {
            id: 'back_coaches',
            label: 'Publicly Back Staff',
            staffId: 'hc',
            staffRelDelta: 9,
            chemistryDelta: 4,
            moraleDelta: 1,
          },
          {
            id: 'meet_writer',
            label: 'Meet Beat Writer',
            openRpgTarget: {
              entityType: 'MEDIA_PERSONALITY',
              entityId: ctx.beatWriterId,
              forcedTopicId: 'MEDIA_PERSONALITY_PRESS_ROOM',
            },
          },
        ],
      }),
  },
  {
    id: 'ms_jersey_patch_bidding',
    pillar: 'MEDIA_SPONSORS',
    title: 'Jersey-Patch Corporate Bidding War',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isHotStreak ? 82 : 66),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_jersey_patch_bidding', 'MEDIA_SPONSORS', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Commercial Partnerships',
        category: 'Boardroom',
        subject: `Bidding War for Practice Jersey Patch (+$2.6M)`,
        body: `${ctx.ownerGreeting},\n\nTwo blue-chip corporate brands are locked in a bidding war for the ${ctx.userTeam.name} practice-jersey patch. Taking the top fintech bid pays +$2.6M immediately; choosing the trusted hometown healthcare brand pays +$1.5M and boosts local civic goodwill.`,
        choices: [
          {
            id: 'take_top_bid',
            label: 'Take +$2.6M Bid',
            cashDelta: 2.6,
            moraleDelta: -2,
          },
          {
            id: 'hometown_brand',
            label: 'Pick Hometown Brand',
            cashDelta: 1.5,
            moraleDelta: 4,
            mayorDelta: 5,
          },
          {
            id: 'keep_clean',
            label: 'Keep Classic Look',
            moraleDelta: 3,
            chemistryDelta: 2,
          },
        ],
      }),
  },
  {
    id: 'ms_ticket_boycott_threat',
    pillar: 'MEDIA_SPONSORS',
    title: 'Ticket-Price Fan Boycott Threat',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.state.fanMorale < 68 || ctx.state.pricing.lowerTicket > 145 ? 85 : 58),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_ticket_boycott_threat', 'MEDIA_SPONSORS', {
        sender: ctx.cosName,
        role: 'Chief of Staff · Fan Experience Desk',
        category: 'Action Required',
        subject: `Season-Ticket Holders Organize Concession & Pricing Protest`,
        body: `${ctx.ownerGreeting},\n\nA vocal season-ticket holder coalition is threatening an empty-bowl protest during warmups over ticket and concession pricing at ${ctx.stadiumName}. Launching a Fan Appreciation voucher night (-$0.9M) immediately restores goodwill.`,
        choices: [
          {
            id: 'fan_vouchers',
            label: 'Issue Fan Vouchers',
            cashDelta: -0.9,
            moraleDelta: 9,
            mayorDelta: 3,
          },
          {
            id: 'town_hall',
            label: 'Host Fan Forum',
            cashDelta: -0.2,
            moraleDelta: 4,
          },
          {
            id: 'hold_prices',
            label: 'Hold Pricing Firm',
            moraleDelta: -7,
            mayorDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'ms_franchise_legend_critique',
    pillar: 'MEDIA_SPONSORS',
    title: 'Franchise Legend Criticizing Regime',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.isLosingSkid ? 83 : 57),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_franchise_legend_critique', 'MEDIA_SPONSORS', {
        sender: ctx.beatWriterName,
        role: `Columnist · ${ctx.beatWriterOutlet}`,
        category: 'Action Required',
        subject: `Franchise Icon ${ctx.franchiseLegendName} Questions Team Identity`,
        body: `${ctx.ownerGreeting},\n\nBeloved franchise icon ${ctx.franchiseLegendName} went on national television questioning the toughness and direction of the ${ctx.userTeam.name}. Inviting him into the Owner's Suite for Ring of Honor weekend can turn a critic into an ambassador.`,
        choices: [
          {
            id: 'invite_legend',
            label: 'Invite to Suite',
            cashDelta: -0.35,
            moraleDelta: 7,
            chemistryDelta: 3,
          },
          {
            id: 'defend_regime',
            label: 'Defend Current Era',
            staffId: 'hc',
            staffRelDelta: 8,
            moraleDelta: -2,
          },
          {
            id: 'no_response',
            label: 'Stay Silent',
            moraleDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'ms_primetime_spotlight_heat',
    pillar: 'MEDIA_SPONSORS',
    title: 'National Primetime Spotlight Pressure',
    cooldownWeeks: DEFAULT_COOLDOWN_WEEKS,
    score: (ctx) => (ctx.week >= 5 ? 72 : 54),
    buildMail: (ctx) =>
      makeMemo(ctx, 'ms_primetime_spotlight_heat', 'MEDIA_SPONSORS', {
        sender: ctx.nationalInsiderName,
        role: 'National Primetime Broadcast Desk',
        category: 'Boardroom',
        subject: `National TV Feature: Championship Window Under the Microscope`,
        body: `${ctx.ownerGreeting},\n\nNational studio analysts are running a primetime segment putting ${ctx.starPlayer.name} and ${ctx.hc.name} under heavy championship-or-bust scrutiny. Backing a high-energy fan rally lifts stadium electricity; tightening media availability keeps focus on the gameplan.`,
        choices: [
          {
            id: 'fan_rally',
            label: 'Stage Fan Rally',
            cashDelta: -0.5,
            moraleDelta: 7,
            playerId: ctx.starPlayer.id,
            playerMorale: 5,
          },
          {
            id: 'lock_down',
            label: 'Tighten Media Access',
            staffId: 'hc',
            staffRelDelta: 7,
            chemistryDelta: 4,
            moraleDelta: -2,
          },
          {
            id: 'embrace_stage',
            label: 'Talk to National Desk',
            moraleDelta: 4,
            commishDelta: 3,
            staffId: 'hc',
            staffRelDelta: -3,
          },
        ],
      }),
  },
  {
    id: 'analytics_move_on',
    pillar: 'FRONT_OFFICE',
    title: 'Analytics Review: Move On From Underperforming Starter',
    cooldownWeeks: ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
    score: (ctx) => {
      if (ctx.state.phase !== 'Regular Season' || ctx.week < ANALYTICS_BRIEFING_MIN_WEEK) return 0;
      const cand = findAnalyticsMoveOnCandidate({ ...ctx.state, week: ctx.week });
      if (!cand) return 0;
      return cand.reasonTag === 'LOW_GVA_STARTER' ? 98 : 92;
    },
    buildMail: (ctx) => {
      const weekSyncedState = { ...ctx.state, week: ctx.week };
      const report = buildLeagueAdvancedAnalytics(weekSyncedState);
      const cand = findAnalyticsMoveOnCandidate(weekSyncedState, report);
      const fallbackStarter =
        report.players
          .filter((pl) => pl.isUserTeam && pl.isStarter)
          .sort((a, b) => a.gvaGrade - b.gvaGrade)[0] || null;
      const targetPlayer = cand?.player || fallbackStarter?.player || ctx.veteranPlayer;
      const gvaGrade = cand?.gva.gvaGrade ?? fallbackStarter?.gvaGrade ?? 59.4;
      const unitLabel = cand?.unitLabel || 'Offense';
      const unitMetric = cand?.unitMetricSummary || '26th Off DVOA (-8.5%)';
      const speakerStaff = cand?.speakerRole === 'hc' ? ctx.hc : ctx.gm;
      const speakerId: StaffRoleId = cand?.speakerRole === 'hc' ? 'hc' : 'gm';
      return makeMemo(ctx, 'analytics_move_on', 'FRONT_OFFICE', {
        sender: speakerStaff.name,
        role: speakerStaff.role,
        senderStaffId: speakerId,
        category: 'Action Required',
        subject: `Analytics Briefing: ${targetPlayer.name} (${gvaGrade.toFixed(1)} GVA) Dragging ${unitLabel}`,
        body: `${ctx.ownerGreeting},\n\nI pulled our updated GVA positional grades and unit efficiency splits this morning. ${targetPlayer.name} is grading at ${gvaGrade.toFixed(1)} GVA at ${targetPlayer.pos}, and the tape backs it up—those snaps are contributing to our ${unitMetric}. Let's meet in your office to decide whether to shop him, set a 2-week prove-it window, back the film, or audit the coaching scheme first.`,
        choices: [
          {
            id: 'meet_analytics_move_on',
            label: 'Meet in Office',
            openRpgTarget: {
              entityType: 'STAFF',
              entityId: speakerId,
              forcedTopicId: 'ANALYTICS_MOVE_ON_BRIEFING',
              contextPayload: {
                analyticsScenarioId: 'analytics_move_on',
                targetPlayerId: targetPlayer.id,
                targetPlayerName: targetPlayer.name,
                targetPlayerPos: targetPlayer.pos,
                gvaGrade,
                unitLabel,
                unitMetricSummary: unitMetric,
              },
              meetingContext: {
                sourceKind: 'INBOX',
                sourceInboxId: `lw_analytics_move_on_y${ctx.state.seasonYear}_w${ctx.week}`,
                headline: `Analytics Personnel Review: ${targetPlayer.name} (${gvaGrade.toFixed(1)} GVA)`,
                summary: `I pulled our updated GVA grades—${targetPlayer.name} is grading at ${gvaGrade.toFixed(1)} GVA while our ${unitLabel} sits at ${unitMetric}.`,
                targetUnitOrPlayer: targetPlayer.name,
              },
            },
          },
          {
            id: 'back_analytics_quick',
            label: 'Back Analytics & Shop',
            staffId: speakerId,
            staffRelDelta: 8,
            playerId: targetPlayer.id,
            playerMorale: -6,
          },
          {
            id: 'two_week_window_quick',
            label: '2-Week Prove-It Clock',
            chemistryDelta: 4,
            staffId: speakerId,
            staffRelDelta: 4,
          },
        ],
      });
    },
  },
  {
    id: 'analytics_target_upgrade',
    pillar: 'FRONT_OFFICE',
    title: 'GM Pitch: Analytics-Backed Roster Acquisition',
    cooldownWeeks: ANALYTICS_BRIEFING_COOLDOWN_WEEKS,
    score: (ctx) => {
      if (ctx.state.phase !== 'Regular Season' || ctx.week < ANALYTICS_BRIEFING_MIN_WEEK) return 0;
      const cand = findAnalyticsUpgradeTarget({ ...ctx.state, week: ctx.week });
      if (!cand) return 0;
      return cand.weakUnitRank >= 24 ? 97 : 91;
    },
    buildMail: (ctx) => {
      const weekSyncedState = { ...ctx.state, week: ctx.week };
      const report = buildLeagueAdvancedAnalytics(weekSyncedState);
      const cand = findAnalyticsUpgradeTarget(weekSyncedState, report);
      const targetName = cand?.targetPlayer.name || 'Devon Brooks';
      const targetPos = cand?.weakPosGroup || 'WR';
      const targetGva = cand?.targetGvaGrade ?? 84.6;
      const sourceClub = cand?.sourceClubLabel || 'Open Free Agency';
      const weakUnit = cand?.weakUnitLabel || 'Passing Attack';
      const weakMetric = cand?.weakUnitMetricSummary || '25th Pass EPA/Play (-0.09)';
      return makeMemo(ctx, 'analytics_target_upgrade', 'FRONT_OFFICE', {
        sender: ctx.gm.name,
        role: ctx.gm.role,
        senderStaffId: 'gm',
        category: 'Action Required',
        subject: `GM Analytics Pitch: Target ${targetName} (${targetGva.toFixed(1)} GVA) to Fix ${weakUnit}`,
        body: `${ctx.ownerGreeting},\n\nI just finished our league-wide EPA and DVOA audit. Our ${weakUnit} sits at ${weakMetric}, and our pro-scouting model identified ${targetName} at ${targetPos} (${targetGva.toFixed(1)} GVA · ${sourceClub}) as a realistic high-impact upgrade. Step into the office so we can decide whether to green-light an inquiry, promote from within, hold draft capital, or align with the Head Coach first.`,
        choices: [
          {
            id: 'meet_analytics_upgrade',
            label: 'Meet in Office',
            openRpgTarget: {
              entityType: 'STAFF',
              entityId: 'gm',
              forcedTopicId: 'ANALYTICS_TARGET_UPGRADE_BRIEFING',
              contextPayload: {
                analyticsScenarioId: 'analytics_target_upgrade',
                targetPlayerId: cand?.targetPlayer.id || '',
                targetPlayerName: targetName,
                targetPlayerPos: targetPos,
                targetGvaGrade: targetGva,
                sourceClubLabel: sourceClub,
                weakUnitLabel: weakUnit,
                weakUnitMetricSummary: weakMetric,
              },
              meetingContext: {
                sourceKind: 'INBOX',
                sourceInboxId: `lw_analytics_target_upgrade_y${ctx.state.seasonYear}_w${ctx.week}`,
                headline: `GM Analytics Pitch: ${targetName} (${targetGva.toFixed(1)} GVA)`,
                summary: `I ran the league-wide EPA and DVOA splits—our ${weakUnit} is at ${weakMetric} and ${targetName} (${sourceClub}) grades at ${targetGva.toFixed(1)} GVA.`,
                targetUnitOrPlayer: targetName,
              },
            },
          },
          {
            id: 'greenlight_inquiry_quick',
            label: 'Green-Light Inquiry',
            staffId: 'gm',
            staffRelDelta: 8,
            moraleDelta: 4,
          },
          {
            id: 'promote_within_quick',
            label: 'Promote From Within',
            chemistryDelta: 5,
            playerId: ctx.youngRookie.id,
            playerMorale: 8,
          },
        ],
      });
    },
  },
];

// ============================================================================
// v7.7.10 ANALYTICS BRIEFING PACING, COOLDOWN & SEASON-CAP GUARDRAILS
// ============================================================================

export const ANALYTICS_BRIEFING_SCENARIO_IDS = new Set<string>([
  'analytics_move_on',
  'analytics_target_upgrade',
]);

export const ANALYTICS_BRIEFING_LAST_ABS_WEEK_KEY = '__analytics_briefing_last_abs_week';

export function isAnalyticsBriefingScenarioId(scenarioId: string): boolean {
  return ANALYTICS_BRIEFING_SCENARIO_IDS.has(scenarioId);
}

export function getAnalyticsBriefingCooldownKeyForWeek(seasonYear: number, week: number): string {
  return `__analytics_fired_y${seasonYear}_w${week}`;
}

export interface AnalyticsBriefingPacingStatus {
  eligible: boolean;
  reason: 'OK' | 'WRONG_PHASE' | 'BEFORE_WEEK_4' | 'SEASON_CAP_REACHED' | 'ON_COOLDOWN';
  seasonCount: number;
  lastAnalyticsAbsWeek: number | null;
  weeksSinceLast: number | null;
  triggerProbability: number;
}

export function getAnalyticsBriefingPacingStatus(
  state: LeagueState,
  week: number,
  cooldownMaps: Record<string, number>
): AnalyticsBriefingPacingStatus {
  const effectiveWeek = Math.max(1, Math.round(week || 1));
  const seasonYear = state.seasonYear || 2026;
  const absWeek = seasonYear * 25 + effectiveWeek;
  const seasonPrefix = `__analytics_fired_y${seasonYear}_w`;

  let seasonCount = 0;
  let lastAbs = -9999;

  for (const [key, val] of Object.entries(cooldownMaps || {})) {
    if (typeof val !== 'number' || !Number.isFinite(val)) continue;
    if (key.startsWith(seasonPrefix)) {
      seasonCount += 1;
      if (val > lastAbs) lastAbs = val;
    } else if (
      key === 'analytics_move_on' ||
      key === 'analytics_target_upgrade' ||
      key === ANALYTICS_BRIEFING_LAST_ABS_WEEK_KEY ||
      key.startsWith('__analytics_fired_y')
    ) {
      if (val > lastAbs) lastAbs = val;
    }
  }

  // Backward-compatible count for legacy saves that only stamped analytics scenario IDs
  if (seasonCount === 0) {
    const seasonStart = seasonYear * 25 + 1;
    const seasonEnd = seasonYear * 25 + 24;
    const legacyWeeks = new Set<number>();
    for (const id of ['analytics_move_on', 'analytics_target_upgrade']) {
      const v = cooldownMaps?.[id];
      if (typeof v === 'number' && v >= seasonStart && v <= seasonEnd) {
        legacyWeeks.add(v);
      }
    }
    seasonCount = legacyWeeks.size;
  }

  const hasLast = lastAbs > -9000;
  const weeksSinceLast = hasLast ? absWeek - lastAbs : null;
  const triggerProbability = getAnalyticsBriefingWeeklyProbability(effectiveWeek);

  if (state.phase !== 'Regular Season') {
    return {
      eligible: false,
      reason: 'WRONG_PHASE',
      seasonCount,
      lastAnalyticsAbsWeek: hasLast ? lastAbs : null,
      weeksSinceLast,
      triggerProbability: 0,
    };
  }

  if (effectiveWeek < ANALYTICS_BRIEFING_MIN_WEEK) {
    return {
      eligible: false,
      reason: 'BEFORE_WEEK_4',
      seasonCount,
      lastAnalyticsAbsWeek: hasLast ? lastAbs : null,
      weeksSinceLast,
      triggerProbability: 0,
    };
  }

  if (seasonCount >= ANALYTICS_BRIEFING_MAX_PER_SEASON) {
    return {
      eligible: false,
      reason: 'SEASON_CAP_REACHED',
      seasonCount,
      lastAnalyticsAbsWeek: hasLast ? lastAbs : null,
      weeksSinceLast,
      triggerProbability,
    };
  }

  if (weeksSinceLast !== null && weeksSinceLast < ANALYTICS_BRIEFING_COOLDOWN_WEEKS) {
    return {
      eligible: false,
      reason: 'ON_COOLDOWN',
      seasonCount,
      lastAnalyticsAbsWeek: hasLast ? lastAbs : null,
      weeksSinceLast,
      triggerProbability,
    };
  }

  return {
    eligible: true,
    reason: 'OK',
    seasonCount,
    lastAnalyticsAbsWeek: hasLast ? lastAbs : null,
    weeksSinceLast,
    triggerProbability,
  };
}

/**
 * Pure, deterministic weekly organic roll in [0, 1) shared across Inbox & Door-Knock for a given
 * (seasonYear, week, teamId) so:
 *  - React renders never flicker on Door-Knock
 *  - Combined weekly probability stays exact (28% normal Wks 4–6/10–18, 40% Trade Deadline Wks 7–9)
 */
export function computeAnalyticsBriefingWeeklyRoll(
  seasonYear: number,
  week: number,
  teamId: string,
  rollSalt = 0
): number {
  const input = `v7710_analytics_weekly_roll|${seasonYear}|${week}|${teamId}|${rollSalt}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Murmur3 fmix32 avalanche finalizer for uniform [0, 1) spread across consecutive weeks
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export interface WeeklyRpgEvalOptions {
  analyticsRollOverride?: number;
  analyticsRollSalt?: number;
}

// ============================================================================
// WEEKLY PACING & COOLDOWN EVALUATOR (1-2 DILEMMAS/WEEK, ZERO BACK-TO-BACK)
// ============================================================================

export function evaluateAndGenerateWeeklyRpgScenarios(
  state: LeagueState,
  completedWeek: number,
  maxPerWeek?: number,
  options?: WeeklyRpgEvalOptions
): {
  mails: InboxMessage[];
  nextCooldowns: Record<string, number>;
  triggeredIds: string[];
} {
  const ctx = buildScenarioContext(state, completedWeek);
  const existingCooldowns: Record<string, number> = {
    ...(state.rpgScenarioCooldowns || {}),
  };
  const mergedAnalyticsCooldowns: Record<string, number> = {
    ...(state.doorKnockCooldowns || {}),
    ...existingCooldowns,
  };
  const analyticsPacing = getAnalyticsBriefingPacingStatus(
    state,
    completedWeek,
    mergedAnalyticsCooldowns
  );
  const analyticsRoll =
    typeof options?.analyticsRollOverride === 'number'
      ? options.analyticsRollOverride
      : computeAnalyticsBriefingWeeklyRoll(
          state.seasonYear || 2026,
          completedWeek,
          state.userTeamId || 'BUF',
          options?.analyticsRollSalt || 0
        );
  const analyticsAllowedThisWeek =
    analyticsPacing.eligible && analyticsRoll < analyticsPacing.triggerProbability;

  // Pace 1-2 major dilemmas per week cleanly (2 on marquee cadence weeks, 1 on standard weeks)
  const targetCount =
    typeof maxPerWeek === 'number'
      ? Math.max(1, Math.min(2, maxPerWeek))
      : completedWeek % 3 === 0 || completedWeek === 1
      ? 2
      : 1;

  // Score all eligible scenarios respecting cooldown window
  const scored = LIVING_WORLD_RPG_SCENARIO_REGISTRY.map((def, idx) => {
    const isAnalytics = isAnalyticsBriefingScenarioId(def.id);
    if (isAnalytics && !analyticsAllowedThisWeek) return null;

    const lastAbs = existingCooldowns[def.id];
    const cooldown = def.cooldownWeeks || DEFAULT_COOLDOWN_WEEKS;
    const onCooldown = typeof lastAbs === 'number' && ctx.absWeek - lastAbs < cooldown;
    if (onCooldown) return null;

    const baseScore = def.score(ctx);
    if (baseScore <= 0) return null;

    // Deterministic variety jitter seeded by season + week + index so seasons feel fresh
    const jitter = ((ctx.state.seasonYear * 31 + completedWeek * 17 + idx * 13) % 19);
    // Favor pillars not triggered last week for crisp weekly variety
    const pillarUsedLastWeek = LIVING_WORLD_RPG_SCENARIO_REGISTRY.some(
      (other) =>
        other.pillar === def.pillar &&
        typeof existingCooldowns[other.id] === 'number' &&
        ctx.absWeek - existingCooldowns[other.id] <= 1
    );
    const totalScore = baseScore + jitter - (pillarUsedLastWeek ? 14 : 0);
    return { def, totalScore };
  })
    .filter((entry): entry is { def: LivingWorldScenarioDef; totalScore: number } => entry !== null)
    .sort((a, b) => b.totalScore - a.totalScore);

  const selected: LivingWorldScenarioDef[] = [];
  const usedPillars = new Set<LivingWorldPillarId>();
  let analyticsSelectedThisCall = false;

  for (const cand of scored) {
    if (selected.length >= targetCount) break;
    const isAnalytics = isAnalyticsBriefingScenarioId(cand.def.id);
    if (isAnalytics && analyticsSelectedThisCall) continue;
    // Never deliver two dilemmas from the same pillar in the same week
    if (usedPillars.has(cand.def.pillar)) continue;
    selected.push(cand.def);
    usedPillars.add(cand.def.pillar);
    if (isAnalytics) analyticsSelectedThisCall = true;
  }

  // Fallback if all scenarios are somehow on cooldown (e.g., 30-week stress test): pick oldest non-analytics scenario
  if (selected.length === 0) {
    const oldest = [...LIVING_WORLD_RPG_SCENARIO_REGISTRY]
      .filter((def) => !isAnalyticsBriefingScenarioId(def.id))
      .sort(
        (a, b) => (existingCooldowns[a.id] ?? -9999) - (existingCooldowns[b.id] ?? -9999)
      )[0];
    if (oldest) selected.push(oldest);
  }

  const nextCooldowns: Record<string, number> = { ...existingCooldowns };
  const mails: InboxMessage[] = [];
  const triggeredIds: string[] = [];

  for (const def of selected) {
    nextCooldowns[def.id] = ctx.absWeek;
    if (isAnalyticsBriefingScenarioId(def.id)) {
      nextCooldowns[ANALYTICS_BRIEFING_LAST_ABS_WEEK_KEY] = ctx.absWeek;
      nextCooldowns[
        getAnalyticsBriefingCooldownKeyForWeek(state.seasonYear || 2026, completedWeek)
      ] = ctx.absWeek;
    }
    triggeredIds.push(def.id);
    mails.push(def.buildMail(ctx));
  }

  return { mails, nextCooldowns, triggeredIds };
}

export function buildWeeklyDoorKnockScenarios(
  state: LeagueState,
  maxItems?: number,
  options?: WeeklyRpgEvalOptions
): {
  items: AssistantBriefingItem[];
  scenarioIds: string[];
  nextDoorKnockCooldowns: Record<string, number>;
} {
  const effectiveWeek = Math.max(1, Math.round(state.week || 1));
  const ctx = buildScenarioContext(state, effectiveWeek);
  const mergedCooldowns: Record<string, number> = {
    ...(state.rpgScenarioCooldowns || {}),
    ...(state.doorKnockCooldowns || {}),
  };
  const analyticsPacing = getAnalyticsBriefingPacingStatus(state, effectiveWeek, mergedCooldowns);
  const analyticsRoll =
    typeof options?.analyticsRollOverride === 'number'
      ? options.analyticsRollOverride
      : computeAnalyticsBriefingWeeklyRoll(
          state.seasonYear || 2026,
          effectiveWeek,
          state.userTeamId || 'BUF',
          options?.analyticsRollSalt || 0
        );
  const analyticsAllowedThisWeek =
    analyticsPacing.eligible && analyticsRoll < analyticsPacing.triggerProbability;

  // Pace 2 varied Living-World scenarios (distinct pillars) in the Door-Knock Queue each week
  const targetCount =
    typeof maxItems === 'number'
      ? Math.max(1, Math.min(2, maxItems))
      : 2;

  const scored = LIVING_WORLD_RPG_SCENARIO_REGISTRY.map((def, idx) => {
    const isAnalytics = isAnalyticsBriefingScenarioId(def.id);
    if (isAnalytics && !analyticsAllowedThisWeek) return null;

    const lastAbs = mergedCooldowns[def.id];
    const cooldown = def.cooldownWeeks || DEFAULT_COOLDOWN_WEEKS;
    const onCooldown = typeof lastAbs === 'number' && ctx.absWeek - lastAbs < cooldown;
    if (onCooldown) return null;

    const baseScore = def.score(ctx);
    if (baseScore <= 0) return null;

    // Distinct seed offset (+7) so Door-Knock scenarios complement Inbox scenarios with high variety
    const jitter = (ctx.state.seasonYear * 29 + effectiveWeek * 23 + idx * 11 + 7) % 19;
    const pillarUsedRecently = LIVING_WORLD_RPG_SCENARIO_REGISTRY.some(
      (other) =>
        other.pillar === def.pillar &&
        typeof mergedCooldowns[other.id] === 'number' &&
        ctx.absWeek - mergedCooldowns[other.id] <= 1
    );
    return { def, totalScore: baseScore + jitter - (pillarUsedRecently ? 14 : 0) };
  })
    .filter((entry): entry is { def: LivingWorldScenarioDef; totalScore: number } => entry !== null)
    .sort((a, b) => b.totalScore - a.totalScore);

  const selected: LivingWorldScenarioDef[] = [];
  const usedPillars = new Set<LivingWorldPillarId>();
  let analyticsSelectedThisCall = false;
  for (const cand of scored) {
    if (selected.length >= targetCount) break;
    const isAnalytics = isAnalyticsBriefingScenarioId(cand.def.id);
    if (isAnalytics && analyticsSelectedThisCall) continue;
    if (usedPillars.has(cand.def.pillar)) continue;
    selected.push(cand.def);
    usedPillars.add(cand.def.pillar);
    if (isAnalytics) analyticsSelectedThisCall = true;
  }

  const nextDoorKnockCooldowns: Record<string, number> = { ...(state.doorKnockCooldowns || {}) };
  const items: AssistantBriefingItem[] = [];
  const scenarioIds: string[] = [];

  for (const def of selected) {
    const mail = def.buildMail(ctx);
    nextDoorKnockCooldowns[def.id] = ctx.absWeek;
    if (isAnalyticsBriefingScenarioId(def.id)) {
      nextDoorKnockCooldowns[ANALYTICS_BRIEFING_LAST_ABS_WEEK_KEY] = ctx.absWeek;
      nextDoorKnockCooldowns[
        getAnalyticsBriefingCooldownKeyForWeek(state.seasonYear || 2026, effectiveWeek)
      ] = ctx.absWeek;
    }
    scenarioIds.push(def.id);

    const itemId = `lw_doorknock_${def.id}_y${state.seasonYear || 2026}_w${effectiveWeek}`;
    const firstCostChoice = (mail.choices || []).find((c) => typeof c.cashDelta === 'number' && c.cashDelta < 0);
    const askM = firstCostChoice?.cashDelta ? Math.abs(firstCostChoice.cashDelta) : undefined;

    // Resolve strict role-locked RpgNpcTarget matching the scenario's pillar & sender
    let rpgTarget: RpgNpcTarget;
    if (mail.senderPlayerId) {
      rpgTarget = {
        entityType: 'PLAYER',
        entityId: mail.senderPlayerId,
        forcedTopicId:
          def.id === 'lr_off_field_distraction'
            ? 'PLAYER_PR_CRISIS_CURFEW'
            : 'PLAYER_PROMISE_AND_ROLE_RESOLUTION',
        contextPayload: {
          playerName: mail.sender,
          openRpgTab: true,
        },
      };
    } else if (mail.senderOwnerId) {
      rpgTarget = {
        entityType: 'RIVAL_OWNER',
        entityId: mail.senderOwnerId,
        forcedTopicId:
          def.id === 'br_local_rev_eq_war' || def.id === 'br_palm_beach_coalition'
            ? 'RIVAL_OWNER_BOARDROOM_VOTE'
            : 'RIVAL_OWNER_DIPLOMACY_VENDETTA',
      };
    } else if (mail.senderStaffId) {
      const sid = mail.senderStaffId;
      const explicitStaffTarget = (mail.choices || []).find(
        (c) => c.openRpgTarget?.entityType === 'STAFF'
      )?.openRpgTarget;
      rpgTarget = {
        entityType: 'STAFF',
        entityId: sid,
        forcedTopicId:
          def.id === 'analytics_move_on'
            ? 'ANALYTICS_MOVE_ON_BRIEFING'
            : def.id === 'analytics_target_upgrade'
            ? 'ANALYTICS_TARGET_UPGRADE_BRIEFING'
            : sid === 'gm'
            ? 'GM_FREE_AGENCY_CAP_FLOOR'
            : sid === 'scout'
            ? 'GM_HIGH_CONVICTION_SLEEPER'
            : sid === 'hc'
            ? state.phase === 'Offseason'
              ? 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL'
              : 'HC_ALIGNMENT_AND_SCHEME_PACT'
            : sid === 'oc' || sid === 'dc'
            ? 'COORDINATOR_SCHEME_AND_UNIT'
            : sid === 'cmo'
            ? 'SPECIALIST_ANALYTICS_MEDICAL_SC'
            : 'POSITION_COACH_UNIT_DEVELOPMENT',
        contextPayload: explicitStaffTarget?.contextPayload,
      };
    } else if (def.pillar === 'CITY_HALL') {
      rpgTarget = {
        entityType: 'COUNCIL_MAYOR',
        entityId: 'MAYOR',
        forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
      };
    } else if (def.pillar === 'BOARDROOM') {
      rpgTarget = {
        entityType: 'COMMISSIONER',
        entityId: 'COMMISSIONER',
        forcedTopicId: 'COMMISSIONER_LEAGUE_AGENDA',
      };
    } else {
      const explicitMedia = (mail.choices || []).find((c) => c.openRpgTarget?.entityType === 'MEDIA_PERSONALITY');
      if (explicitMedia?.openRpgTarget) {
        rpgTarget = {
          entityType: 'MEDIA_PERSONALITY',
          entityId: explicitMedia.openRpgTarget.entityId,
          forcedTopicId: 'MEDIA_PERSONALITY_PRESS_ROOM',
        };
      } else {
        rpgTarget = {
          entityType: 'STAFF',
          entityId: 'ceo',
          forcedTopicId: 'CEO_STADIUM_NAMING_RIGHTS',
        };
      }
    }

    rpgTarget.meetingContext = {
      sourceKind: 'ASSISTANT_QUEUE',
      sourceId: itemId,
      headline: mail.subject,
      summary: mail.body.replace(/\s+/g, ' ').trim(),
      financialAskM: askM,
      targetUnitOrPlayer: mail.sender,
    };

    const categoryMap: Record<LivingWorldPillarId, AssistantBriefingItem['category']> = {
      LOCKER_ROOM: 'LOCKER_ROOM_ROSTER',
      FRONT_OFFICE: 'HEAD_COACH_OPS',
      CITY_HALL: 'CITY_HALL_FINANCE',
      BOARDROOM: 'BOARDROOM_POLITICS',
      MEDIA_SPONSORS: 'CEO_BUSINESS',
    };

    const delegateKeyMap: Record<
      LivingWorldPillarId,
      NonNullable<AssistantBriefingItem['actions'][number]['delegateKey']>
    > = {
      LOCKER_ROOM: 'DELEGATE_LOCKER_ROOM',
      FRONT_OFFICE: 'DELEGATE_HC_SCRIPT',
      CITY_HALL: 'DELEGATE_MAYOR_LOBBY',
      BOARDROOM: 'DELEGATE_CEO_BUSINESS',
      MEDIA_SPONSORS: 'DELEGATE_CEO_BUSINESS',
    };

    items.push({
      id: itemId,
      priority: 'MEETING_REQUEST',
      category: categoryMap[def.pillar],
      speakerName: mail.sender,
      speakerRole: mail.role,
      headline: mail.subject,
      message: mail.body.replace(/\n+/g, ' ').trim(),
      actions: [
        {
          id: `${itemId}_meet`,
          label: '💬 Meet in Office',
          kind: 'RPG_MEETING',
          rpgTarget,
        },
        {
          id: `${itemId}_delegate`,
          label: '🤖 Auto-Delegate',
          kind: 'DELEGATE',
          delegateKey: delegateKeyMap[def.pillar],
        },
      ],
    });
  }

  return { items, scenarioIds, nextDoorKnockCooldowns };
}

export function getLivingWorldRpgAuditSummary() {
  const pillars: LivingWorldPillarId[] = [
    'LOCKER_ROOM',
    'FRONT_OFFICE',
    'CITY_HALL',
    'BOARDROOM',
    'MEDIA_SPONSORS',
  ];
  const byPillar: Record<LivingWorldPillarId, number> = {
    LOCKER_ROOM: 0,
    FRONT_OFFICE: 0,
    CITY_HALL: 0,
    BOARDROOM: 0,
    MEDIA_SPONSORS: 0,
  };
  const uniqueIds = new Set<string>();
  const duplicateIds: string[] = [];

  for (const def of LIVING_WORLD_RPG_SCENARIO_REGISTRY) {
    byPillar[def.pillar] = (byPillar[def.pillar] || 0) + 1;
    if (uniqueIds.has(def.id)) {
      duplicateIds.push(def.id);
    } else {
      uniqueIds.add(def.id);
    }
  }

  return {
    totalScenarios: LIVING_WORLD_RPG_SCENARIO_REGISTRY.length,
    uniqueCount: uniqueIds.size,
    duplicateIds,
    byPillar,
    allPillarsAtLeast8: pillars.every((p) => byPillar[p] >= 8),
  };
}
