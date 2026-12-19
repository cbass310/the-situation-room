import React from 'react';
import { ModalPortal } from './ModalPortal';
import { Crown, X, ShieldCheck, DollarSign } from 'lucide-react';
import { BroadcastSlotId, FranchiseOwner, LeagueState } from './types';
import { formatMayorDisplayName } from './engine';
import { dispatchWorldEvent } from './worldRippleEngine';
import { createGamecastSessionSeed, createGamecastSnapRng } from './gamecastPrng';
import { LEAGUE_MEDIA_ROSTER } from './leagueMediaRoster';

/**
 * 12 Canonical v7.6.4 Matchday VIP Suite Scenarios (+ 2 legacy aliases preserved for backwards-compatible callers).
 */
export type VipSuiteDeckScenarioId =
  | 'MAYOR_ARRIVAL'
  | 'SPONSOR_CEO_AUDIENCE'
  | 'RIVAL_OWNER_DROPIN'
  | 'BROADCAST_EXEC_FLEX'
  | 'FRANCHISE_LEGEND_ALUMNI'
  | 'STAR_AGENT_HALFTIME'
  | 'BILLIONAIRE_SUITE_BUYER'
  | 'STADIUM_OPS_POS_OUTAGE'
  | 'LOCAL_CHARITY_AUCTION'
  | 'NATIONAL_BEAT_OFFRECORD'
  | 'TECH_ANALYTICS_TELEMETRY'
  | 'WEATHER_ROOF_TURF_CHECK';

export type GamecastVipRpgEventId =
  | VipSuiteDeckScenarioId
  | 'HALFTIME_LOCKER_ROOM'
  | 'Q4_SIDELINE_CHECKIN';

export const VIP_SUITE_12_SCENARIO_IDS: readonly VipSuiteDeckScenarioId[] = [
  'MAYOR_ARRIVAL',
  'SPONSOR_CEO_AUDIENCE',
  'RIVAL_OWNER_DROPIN',
  'BROADCAST_EXEC_FLEX',
  'FRANCHISE_LEGEND_ALUMNI',
  'STAR_AGENT_HALFTIME',
  'BILLIONAIRE_SUITE_BUYER',
  'STADIUM_OPS_POS_OUTAGE',
  'LOCAL_CHARITY_AUCTION',
  'NATIONAL_BEAT_OFFRECORD',
  'TECH_ANALYTICS_TELEMETRY',
  'WEATHER_ROOF_TURF_CHECK',
] as const;

export const VIP_SUITE_HOME_ONLY_IDS: ReadonlySet<VipSuiteDeckScenarioId> = new Set([
  'MAYOR_ARRIVAL',
  'STADIUM_OPS_POS_OUTAGE',
  'WEATHER_ROOF_TURF_CHECK',
]);

export const VIP_SUITE_COOLDOWN_GAMES = 6;

export interface GamecastVipRpgChoice {
  id: string;
  label: string;
  description: string;
  shortEffect: string;
  cashDeltaM: number;
  mayorApprovalDelta?: number;
  fanMoraleDelta?: number;
  chemistryDelta?: number;
  playerMoraleDelta?: number;
  hcRelationshipDelta?: number;
  commishApprovalDelta?: number;
  tone: 'gold' | 'emerald' | 'sky' | 'rose';
}

export interface GamecastVipRpgEvent {
  id: GamecastVipRpgEventId;
  windowLabel: string;
  triggerQuarter: 1 | 2 | 3 | 4;
  homeOnly?: boolean;
  badgeLabel: string;
  title: string;
  speakerName: string;
  speakerRole: string;
  prompt: string;
  choices: GamecastVipRpgChoice[];
  autoResolveChoice: GamecastVipRpgChoice;
}

export type VipSuiteTriggerMode = 'PLAY_WINDOW' | 'HALFTIME' | 'BIG_MARGIN' | 'CLOSE_Q4';

export interface ScheduledMatchdayVipAlert {
  id: VipSuiteDeckScenarioId;
  mode: VipSuiteTriggerMode;
  /** Minimum playSeq (strictly >= 8; NEVER Play #1) */
  triggerPlaySeq: number;
  /** Optional preferred quarter for HALFTIME (3) or CLOSE_Q4 (4) */
  targetQuarter?: 1 | 2 | 3 | 4;
  /** Play window after triggering before Chief of Staff auto-resolves */
  expireAfterPlays: number;
}

export interface MatchdayVipScheduleParams {
  seasonYear: number;
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  isHomeGame: boolean;
  broadcastSlot?: BroadcastSlotId | string;
  recentVipSuiteIds?: readonly string[];
  /** Optional explicit seed ONLY for deterministic unit tests */
  seed?: number;
  /** Optional override ONLY for QA harness testing (live gameplay leaves unset so 0-2 rolls naturally) */
  minAlertsOverride?: number;
}

const PRIMETIME_SLOTS = new Set([
  'SNF',
  'MNF',
  'TNF',
  'THANKSGIVING_EARLY_CBS',
  'THANKSGIVING_LATE_FOX',
  'THANKSGIVING_NIGHT_NBC',
  'THANKSGIVING_EVE_NETFLIX',
  'BLACK_FRIDAY_PRIME',
  'CHRISTMAS_NETFLIX',
  'WEEK18_NETFLIX_SAT',
  'WEEK18_GAME272',
  'NATIONAL_425PM',
]);

/**
 * v7.6.4 Dynamic Matchday VIP Suite Scheduler:
 * - Uses true per-game PRNG entropy (no static Q1 Play #1 Mayor trigger).
 * - Rolls 0 to 2 alerts per game (weighted slightly higher for Home & Primetime; 0-alert games allowed).
 * - Enforces Home-only eligibility and a strict 6-game rolling cooldown (`recentVipSuiteIds`).
 * - Assigns each alert to a randomized play window (Play #8–#65) or dynamic moment (Halftime, 14+ pt margin, Close Q4).
 */
export function scheduleMatchdayVipSuiteAlerts(
  params: MatchdayVipScheduleParams
): ScheduledMatchdayVipAlert[] {
  const seed = createGamecastSessionSeed({
    seasonYear: params.seasonYear,
    week: params.week,
    homeTeamId: params.homeTeamId,
    awayTeamId: params.awayTeamId,
    seed: params.seed,
  });
  const rng = createGamecastSnapRng(seed ^ 0x4b1d9f3a);
  const isPrimetime = Boolean(
    params.broadcastSlot && PRIMETIME_SLOTS.has(String(params.broadcastSlot).toUpperCase())
  );

  // Roll 0, 1, or 2 alerts weighted by Home & Primetime prestige
  const countRoll = rng.nextFloat();
  let zeroThreshold = 0.28;
  let oneThreshold = 0.76;
  if (params.isHomeGame && isPrimetime) {
    zeroThreshold = 0.12;
    oneThreshold = 0.50;
  } else if (params.isHomeGame || isPrimetime) {
    zeroThreshold = 0.18;
    oneThreshold = 0.62;
  }

  let alertCount = countRoll < zeroThreshold ? 0 : countRoll < oneThreshold ? 1 : 2;
  if (typeof params.minAlertsOverride === 'number' && params.minAlertsOverride > alertCount) {
    alertCount = Math.min(2, Math.max(0, Math.floor(params.minAlertsOverride)));
  }
  if (alertCount === 0) return [];

  // Filter eligible scenarios: Home-only guard + strict 6-game rolling cooldown
  const cooldownSet = new Set(
    (params.recentVipSuiteIds || []).slice(0, VIP_SUITE_COOLDOWN_GAMES)
  );
  const homeFiltered = VIP_SUITE_12_SCENARIO_IDS.filter(
    (id) => params.isHomeGame || !VIP_SUITE_HOME_ONLY_IDS.has(id)
  );
  let pool = homeFiltered.filter((id) => !cooldownSet.has(id));
  if (pool.length < alertCount) {
    // Safety fallback only if caller passed an oversized custom cooldown list
    pool = homeFiltered.filter((id) => id !== (params.recentVipSuiteIds || [])[0]);
  }

  // Fisher-Yates shuffle on eligible pool using true per-game PRNG
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const chosen = shuffled.slice(0, alertCount);
  const scheduled: ScheduledMatchdayVipAlert[] = [];

  for (let idx = 0; idx < chosen.length; idx++) {
    const id = chosen[idx];
    const modeRoll = rng.nextFloat();

    // Halftime-themed scenarios naturally favor Halftime window (~55%) or mid-game Play #18..#46
    const prefersHalftime =
      id === 'STAR_AGENT_HALFTIME' || id === 'SPONSOR_CEO_AUDIENCE';

    let mode: VipSuiteTriggerMode = 'PLAY_WINDOW';
    let triggerPlaySeq =
      idx === 0 ? rng.nextInt(8, 34) : rng.nextInt(36, 65);
    let targetQuarter: 1 | 2 | 3 | 4 | undefined = undefined;

    if (prefersHalftime && modeRoll < 0.5) {
      mode = 'HALFTIME';
      targetQuarter = 3;
      triggerPlaySeq = rng.nextInt(16, 40);
    } else if (modeRoll < 0.62) {
      mode = 'PLAY_WINDOW';
      triggerPlaySeq = idx === 0 ? rng.nextInt(8, 34) : rng.nextInt(38, 65);
    } else if (modeRoll < 0.77) {
      mode = 'HALFTIME';
      targetQuarter = 3;
      triggerPlaySeq = rng.nextInt(18, 42);
    } else if (modeRoll < 0.9) {
      mode = 'BIG_MARGIN';
      triggerPlaySeq = idx === 0 ? rng.nextInt(10, 32) : rng.nextInt(34, 58);
    } else {
      mode = 'CLOSE_Q4';
      targetQuarter = 4;
      triggerPlaySeq = rng.nextInt(40, 65);
    }

    // Ensure strict >= 8 play floor (NEVER Play #1) and clean spacing between 2 alerts
    triggerPlaySeq = Math.max(8, Math.min(65, triggerPlaySeq));
    if (idx === 1 && scheduled[0]) {
      const minSecond = Math.min(65, scheduled[0].triggerPlaySeq + 14);
      if (triggerPlaySeq < minSecond) {
        triggerPlaySeq = minSecond;
      }
    }

    scheduled.push({
      id,
      mode,
      triggerPlaySeq,
      targetQuarter,
      expireAfterPlays: 14,
    });
  }

  return scheduled;
}

/**
 * Evaluates whether a scheduled matchday VIP Suite alert should activate on the current snap.
 * Strictly guarantees Play #1 (and any playSeq < 8) NEVER fires a VIP Suite alert.
 */
export function shouldTriggerScheduledVipAlert(
  alert: ScheduledMatchdayVipAlert,
  live: {
    playSeq: number;
    quarter: number;
    scoreDiffAbs: number;
    isFinal: boolean;
  }
): boolean {
  if (live.isFinal || live.playSeq < 8) return false;
  if (alert.mode === 'PLAY_WINDOW') {
    return live.playSeq >= alert.triggerPlaySeq;
  }
  if (alert.mode === 'HALFTIME') {
    return (live.quarter >= 3 && live.playSeq >= 8) || live.playSeq >= alert.triggerPlaySeq + 12;
  }
  if (alert.mode === 'BIG_MARGIN') {
    return live.scoreDiffAbs >= 14 && live.playSeq >= alert.triggerPlaySeq;
  }
  if (alert.mode === 'CLOSE_Q4') {
    return live.quarter >= 4 && live.scoreDiffAbs <= 8 && live.playSeq >= 12;
  }
  return false;
}

export function resolveChiefOfStaffName(state: LeagueState): string {
  return (
    state.executiveAssistant?.name ||
    state.staff.find((s) => s.role === 'Chief of Staff')?.name ||
    'Chief of Staff'
  );
}

export function buildGamecastVipRpgEvents(
  state: LeagueState,
  awayTeam: FranchiseOwner | null,
  homeTeam: FranchiseOwner | null
): Record<GamecastVipRpgEventId, GamecastVipRpgEvent> {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const oppTeam =
    awayTeam && homeTeam
      ? awayTeam.id === state.userTeamId
        ? homeTeam
        : awayTeam
      : state.owners.find((o) => !o.isUser) || state.owners[1] || userTeam;

  const mayorDisplay = formatMayorDisplayName(
    state.cityHall?.mayorName || `Mayor of ${userTeam?.city || 'Metro'}`
  );
  const activeSponsor =
    state.namingRights?.activeStadiumDeal ||
    state.namingRights?.activeGameDayPatchDeal ||
    state.namingRights?.activeTrainingPatchDeal ||
    null;
  const sponsorCompany = activeSponsor?.companyName || `${userTeam?.city || 'Metro'} Apex Holdings`;
  const sponsorCeo = activeSponsor?.ceoName || 'Victor Sterling';
  const hcStaff =
    state.staff.find((s) => s.id === 'hc' || s.role === 'Head Coach') || state.staff[0];
  const hcName = hcStaff?.name || 'Head Coach';
  const starPlayer =
    [...state.roster].sort((a, b) => b.ovr - a.ovr)[0] || state.roster[0];
  const starCaptain =
    state.roster.find((p) => p.captainSlot !== null) || starPlayer;
  const captainLabel = starCaptain ? `${starCaptain.pos} ${starCaptain.name}` : 'Team Captain';
  const starLabel = starPlayer ? `${starPlayer.pos} ${starPlayer.name}` : 'Franchise Star';
  const opponentLabel = oppTeam ? `${oppTeam.city} ${oppTeam.name}` : 'the opponent';
  const rivalOwnerName = oppTeam?.ownerName || `${oppTeam?.city || 'Rival'} Ownership Group`;
  const rivalIsHostile = (oppTeam?.relationship ?? 50) < 42;
  const stadiumName = state.stadium?.name || `${userTeam?.city || 'Metro'} Stadium`;
  const roofLabel = state.stadium?.roofType || 'Open-Air';
  const legendName =
    state.ringOfHonorInductees?.[0]?.name || `${userTeam?.city || 'Franchise'} Ring of Honor QB`;
  const nationalInsider =
    LEAGUE_MEDIA_ROSTER.find((m) => m.category === 'NATIONAL_INSIDER') || LEAGUE_MEDIA_ROSTER[0];
  const beatWriter = nationalInsider?.name || 'Darius Chen';
  const beatOutlet = nationalInsider?.outletName || 'NFU Gridiron Wire National';

  return {
    // 1. Mayor & Transit Committee Glass Visit (Home only)
    MAYOR_ARRIVAL: {
      id: 'MAYOR_ARRIVAL',
      windowLabel: 'Suite Alert · City Hall',
      triggerQuarter: 1,
      homeOnly: true,
      badgeLabel: 'MAYOR IN SUITE',
      title: `${mayorDisplay} & Transit Committee Glass Visit`,
      speakerName: mayorDisplay,
      speakerRole: `${userTeam?.city || 'City'} Municipal Office`,
      prompt: `${mayorDisplay} arrives at your 50-yard glass suite with two transit committee chairs, hinting that a visible game-day hospitality gesture would accelerate future stadium district votes.`,
      choices: [
        {
          id: 'MAYOR_ROLL_OUT_RED_CARPET',
          label: 'Roll Out Red-Carpet Suite Hospitality',
          description: 'Pick up the private chef tab and pledge a joint civic photo-op at the suite glass.',
          shortEffect: '-$0.35M Cash · +7% Mayor Approval · +4% Fan Pulse',
          cashDeltaM: -0.35,
          mayorApprovalDelta: 7,
          fanMoraleDelta: 4,
          tone: 'gold',
        },
        {
          id: 'MAYOR_EXECUTIVE_HANDSHAKE',
          label: 'Warm Executive Handshake & Suite Seat',
          description: 'Welcome the Mayor warmly without committing extra franchise capital today.',
          shortEffect: '$0 Cash · +3% Mayor Approval · +2% Fan Pulse',
          cashDeltaM: 0,
          mayorApprovalDelta: 3,
          fanMoraleDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'MAYOR_KEEP_FOCUS_ON_FIELD',
          label: 'Keep Glass Quiet — Football Focus First',
          description: 'Politely excuse yourself to track live adjustments with your front office.',
          shortEffect: '$0 Cash · +4% HC Alignment · -2% Mayor Approval',
          cashDeltaM: 0,
          mayorApprovalDelta: -2,
          hcRelationshipDelta: 4,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'MAYOR_COS_AUTO',
        label: 'Chief of Staff Gracious Reception',
        description: 'Handled graciously by Chief of Staff with complimentary suite seating.',
        shortEffect: '+2% Mayor Approval · $0 Cash',
        cashDeltaM: 0,
        mayorApprovalDelta: 2,
        tone: 'emerald',
      },
    },

    // 2. Marquee Sponsor CEO Halftime Activation Pitch
    SPONSOR_CEO_AUDIENCE: {
      id: 'SPONSOR_CEO_AUDIENCE',
      windowLabel: 'Suite Alert · Sponsor',
      triggerQuarter: 2,
      homeOnly: false,
      badgeLabel: 'SPONSOR CEO',
      title: `${sponsorCompany} CEO Halftime Activation Pitch`,
      speakerName: sponsorCeo,
      speakerRole: `CEO, ${sponsorCompany}`,
      prompt: `${sponsorCeo} knocks on the owner's glass with four Fortune 500 executives, offering an instant matchday corporate suite buyout if you greenlight a quick halftime field-level hospitality tour.`,
      choices: [
        {
          id: 'SPONSOR_VIP_ACTIVATION',
          label: 'Approve Corporate Suite Buyout & Tunnel Tour',
          description: 'Close an immediate unshared matchday sponsorship activation on the spot.',
          shortEffect: '+$0.85M Cash · +3% Fan Pulse · -2% HC Alignment',
          cashDeltaM: 0.85,
          fanMoraleDelta: 3,
          hcRelationshipDelta: -2,
          tone: 'gold',
        },
        {
          id: 'SPONSOR_SUITE_ONLY_TOAST',
          label: 'Host Suite-Only Executive Toast',
          description: 'Close a mid-tier suite hospitality upgrade while keeping the tunnel closed.',
          shortEffect: '+$0.40M Cash · +2% Fan Pulse',
          cashDeltaM: 0.4,
          fanMoraleDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'SPONSOR_PROTECT_FOOTBALL_OPS',
          label: 'Decline Sideline Access — Protect Football Ops',
          description: `Keep the sideline sealed so your staff has zero distractions against ${opponentLabel}.`,
          shortEffect: '$0 Cash · +4% HC Alignment · +3% Chemistry',
          cashDeltaM: 0,
          hcRelationshipDelta: 4,
          chemistryDelta: 3,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'SPONSOR_COS_AUTO',
        label: 'Chief of Staff Suite Upgrade',
        description: 'Chief of Staff hosted the corporate guests inside the private dining annex.',
        shortEffect: '+$0.25M Cash · +1% Fan Pulse',
        cashDeltaM: 0.25,
        fanMoraleDelta: 1,
        tone: 'emerald',
      },
    },

    // 3. Rival Owner Friendly (or Hostile) Suite Drop-In
    RIVAL_OWNER_DROPIN: {
      id: 'RIVAL_OWNER_DROPIN',
      windowLabel: 'Suite Alert · Boardroom',
      triggerQuarter: 2,
      homeOnly: false,
      badgeLabel: 'RIVAL OWNER',
      title: `${rivalOwnerName} ${rivalIsHostile ? 'Hostile' : 'Friendly'} Suite Drop-In`,
      speakerName: rivalOwnerName,
      speakerRole: `Owner, ${opponentLabel}`,
      prompt: rivalIsHostile
        ? `${rivalOwnerName} strolls past your security glass with a smirk, proposing a high-stakes charity side wager and taking a veiled jab at your front office in front of league observers.`
        : `${rivalOwnerName} stops by your suite during a TV timeout to talk league revenue sharing, trade-deadline alignment, and a friendly charitable wager on today's finish.`,
      choices: [
        {
          id: 'RIVAL_OWNER_POUR_SCOTCH',
          label: 'Pour Top-Shelf Scotch & Talk Boardroom Alliances',
          description: 'Project billionaire composure and build quiet coalition capital for the Owners Meetings.',
          shortEffect: '-$0.15M Cash · +4% Commish Rep · +2% Fan Pulse',
          cashDeltaM: -0.15,
          commishApprovalDelta: 4,
          fanMoraleDelta: 2,
          tone: 'gold',
        },
        {
          id: 'RIVAL_OWNER_CHARITY_WAGER',
          label: 'Accept $250K Youth Football Charity Wager',
          description: 'Turn the visit into viral broadcast goodwill while firing up your sideline.',
          shortEffect: '-$0.25M Cash · +5% Fan Pulse · +3% Player Morale',
          cashDeltaM: -0.25,
          fanMoraleDelta: 5,
          playerMoraleDelta: 3,
          tone: 'emerald',
        },
        {
          id: 'RIVAL_OWNER_COLD_SHOULDER',
          label: 'Keep Glass Closed — Let the Scoreboard Talk',
          description: 'Send a sharp competitive message that galvanizes your coaching staff and locker room.',
          shortEffect: '$0 Cash · +4% Chemistry · +3% HC Alignment · -2% Commish Rep',
          cashDeltaM: 0,
          chemistryDelta: 4,
          hcRelationshipDelta: 3,
          commishApprovalDelta: -2,
          tone: 'rose',
        },
      ],
      autoResolveChoice: {
        id: 'RIVAL_OWNER_COS_AUTO',
        label: 'Chief of Staff Diplomatic Greeting',
        description: 'Chief of Staff exchanged formal ownership pleasantries in the suite foyer.',
        shortEffect: '+1% Commish Rep · $0 Cash',
        cashDeltaM: 0,
        commishApprovalDelta: 1,
        tone: 'emerald',
      },
    },

    // 4. Broadcast Network Executive Primetime Flex Talk
    BROADCAST_EXEC_FLEX: {
      id: 'BROADCAST_EXEC_FLEX',
      windowLabel: 'Suite Alert · Broadcast',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'NETWORK EXEC',
      title: 'Broadcast Network Executive Primetime Flex Talk',
      speakerName: 'Grant Callahan',
      speakerRole: 'EVP of Live Sports Programming',
      prompt: `The network's senior programming EVP enters your luxury box noting surging live ratings and asks if you'll commit to an all-access wired coach mic & suite camera package to earn future primetime flex priority.`,
      choices: [
        {
          id: 'BROADCAST_ALL_ACCESS_FLEX',
          label: 'Greenlight All-Access Suite & Mic Package',
          description: 'Collect an immediate broadcast feature stipend and surge national brand visibility.',
          shortEffect: '+$0.55M Cash · +5% Fan Pulse · +3% Commish Rep · -3% HC Alignment',
          cashDeltaM: 0.55,
          fanMoraleDelta: 5,
          commishApprovalDelta: 3,
          hcRelationshipDelta: -3,
          tone: 'gold',
        },
        {
          id: 'BROADCAST_OWNER_INTERVIEW_ONLY',
          label: 'Offer Live Owner Box Interview Only',
          description: 'Keep the coaching headset private while giving the broadcast booth a crisp soundbite.',
          shortEffect: '+$0.20M Cash · +3% Fan Pulse · +2% Commish Rep',
          cashDeltaM: 0.2,
          fanMoraleDelta: 3,
          commishApprovalDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'BROADCAST_PROTECT_SIDELINE',
          label: 'Decline Extra Cameras — Protect Gameplan Secrecy',
          description: 'Keep every sideline call sheet shielded from broadcast microphones.',
          shortEffect: '$0 Cash · +5% HC Alignment · +2% Chemistry · -2% Commish Rep',
          cashDeltaM: 0,
          hcRelationshipDelta: 5,
          chemistryDelta: 2,
          commishApprovalDelta: -2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'BROADCAST_EXEC_COS_AUTO',
        label: 'Chief of Staff Network Liaison',
        description: 'Chief of Staff coordinated a standard B-roll suite shot for the network crew.',
        shortEffect: '+2% Fan Pulse · +1% Commish Rep',
        cashDeltaM: 0,
        fanMoraleDelta: 2,
        commishApprovalDelta: 1,
        tone: 'emerald',
      },
    },

    // 5. Franchise Legend & Alumni Suite Appearance
    FRANCHISE_LEGEND_ALUMNI: {
      id: 'FRANCHISE_LEGEND_ALUMNI',
      windowLabel: 'Suite Alert · Alumni',
      triggerQuarter: 2,
      homeOnly: false,
      badgeLabel: 'TEAM LEGEND',
      title: 'Franchise Legend & Alumni Suite Appearance',
      speakerName: legendName,
      speakerRole: `${userTeam?.name || 'Franchise'} Alumni Icon`,
      prompt: `Club icon ${legendName} arrives at the Owner's Box surrounded by cheering fans, offering to fire up the crowd on the video board or speak briefly to the locker room captains.`,
      choices: [
        {
          id: 'LEGEND_JUMBOTRON_SALUTE',
          label: 'Stage Live Video-Board Salute & Alumni Grant',
          description: 'Fund an alumni endowment check and spotlight the legend during the next media timeout.',
          shortEffect: '-$0.20M Cash · +7% Fan Pulse · +3% Chemistry',
          cashDeltaM: -0.2,
          fanMoraleDelta: 7,
          chemistryDelta: 3,
          tone: 'gold',
        },
        {
          id: 'LEGEND_CAPTAINS_HUDDLE',
          label: 'Invite Legend to Address Captains in Tunnel',
          description: 'Channel championship pedigree directly into your current roster leaders.',
          shortEffect: '$0 Cash · +5% Player Morale · +4% Chemistry · -1% HC Alignment',
          cashDeltaM: 0,
          playerMoraleDelta: 5,
          chemistryDelta: 4,
          hcRelationshipDelta: -1,
          tone: 'emerald',
        },
        {
          id: 'LEGEND_PRIVATE_SUITE_HOST',
          label: 'Host Private Suite Tribute with Ownership',
          description: 'Honor the legend quietly behind glass while keeping sideline routines untouched.',
          shortEffect: '$0 Cash · +3% Fan Pulse · +2% HC Alignment',
          cashDeltaM: 0,
          fanMoraleDelta: 3,
          hcRelationshipDelta: 2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'LEGEND_COS_AUTO',
        label: 'Chief of Staff Alumni Reception',
        description: 'Chief of Staff welcomed the legend with framed game-day credentials.',
        shortEffect: '+2% Fan Pulse · +1% Chemistry',
        cashDeltaM: 0,
        fanMoraleDelta: 2,
        chemistryDelta: 1,
        tone: 'emerald',
      },
    },

    // 6. Star Player's Agent Cornering You at Halftime
    STAR_AGENT_HALFTIME: {
      id: 'STAR_AGENT_HALFTIME',
      windowLabel: 'Suite Alert · Agent',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'SUPER-AGENT',
      title: `${starLabel}'s Agent Corners You at Halftime`,
      speakerName: 'Marcus Thorne',
      speakerRole: `Representation for ${starLabel}`,
      prompt: `Outside the suite lounge, ${starLabel}'s powerhouse agent intercepts you with a tablet showing snap-share metrics, hinting his client expects priority touches and an early extension signal after today's game.`,
      choices: [
        {
          id: 'AGENT_WARM_EXTENSION_SIGNAL',
          label: 'Signal Priority Extension Talks After the Game',
          description: 'Boost your star player immediately without meddling in live play-calling.',
          shortEffect: '$0 Cash · +6% Player Morale · +2% Chemistry · -2% HC Alignment',
          cashDeltaM: 0,
          playerMoraleDelta: 6,
          chemistryDelta: 2,
          hcRelationshipDelta: -2,
          tone: 'gold',
        },
        {
          id: 'AGENT_DEFER_TO_GM_DESK',
          label: 'Hold Firm — "All Contract Talk Goes Through My GM"',
          description: 'Protect chain of command and reinforce front-office discipline.',
          shortEffect: '$0 Cash · +5% HC Alignment · +2% Commish Rep · -3% Player Morale',
          cashDeltaM: 0,
          hcRelationshipDelta: 5,
          commishApprovalDelta: 2,
          playerMoraleDelta: -3,
          tone: 'sky',
        },
        {
          id: 'AGENT_INCENTIVE_PERK_DINNER',
          label: 'Host Agent Suite Dinner — Keep Locker Room Calm',
          description: 'Smooth over tension privately with elite hospitality while keeping football ops untouched.',
          shortEffect: '-$0.18M Cash · +3% Player Morale · +2% HC Alignment',
          cashDeltaM: -0.18,
          playerMoraleDelta: 3,
          hcRelationshipDelta: 2,
          tone: 'emerald',
        },
      ],
      autoResolveChoice: {
        id: 'AGENT_COS_AUTO',
        label: 'Chief of Staff Scheduled Tuesday Call',
        description: 'Chief of Staff politely booked a formal Tuesday front-office meeting.',
        shortEffect: '+1% HC Alignment · $0 Cash',
        cashDeltaM: 0,
        hcRelationshipDelta: 1,
        tone: 'emerald',
      },
    },

    // 7. Billionaire Luxury-Suite Buyer Pitch
    BILLIONAIRE_SUITE_BUYER: {
      id: 'BILLIONAIRE_SUITE_BUYER',
      windowLabel: 'Suite Alert · Revenue',
      triggerQuarter: 2,
      homeOnly: false,
      badgeLabel: 'SUITE BUYER',
      title: 'Billionaire Luxury-Suite Buyer Pitch',
      speakerName: 'Elena Vance-Kessler',
      speakerRole: 'Managing Partner, Sovereign Capital',
      prompt: `A tech billionaire touring the club level wants to sign a multi-year 50-yard Founders Suite lease on the spot—provided you personally step away for 10 minutes to close the deal and include two locker-room tour passes.`,
      choices: [
        {
          id: 'BUYER_CLOSE_PREMIUM_LEASE',
          label: 'Close Founders Suite Lease & VIP Tour Passes',
          description: 'Lock in a lucrative upfront suite deposit immediately into liquid cash.',
          shortEffect: '+$0.95M Cash · +2% Fan Pulse · -3% Chemistry',
          cashDeltaM: 0.95,
          fanMoraleDelta: 2,
          chemistryDelta: -3,
          tone: 'gold',
        },
        {
          id: 'BUYER_STANDARD_SUITE_DEAL',
          label: 'Counter with Suite-Only Lease (No Locker Access)',
          description: 'Capture a clean mid-size upfront check while protecting player privacy.',
          shortEffect: '+$0.48M Cash · +2% Chemistry',
          cashDeltaM: 0.48,
          chemistryDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'BUYER_PASS_TO_CRO',
          label: 'Send to Revenue Desk — Stay Focused on the Field',
          description: 'Keep ownership eyes locked on the matchup while preserving locker room trust.',
          shortEffect: '$0 Cash · +4% HC Alignment · +2% Player Morale',
          cashDeltaM: 0,
          hcRelationshipDelta: 4,
          playerMoraleDelta: 2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'BUYER_COS_AUTO',
        label: 'Chief of Staff Deposit Hold',
        description: 'Chief of Staff secured a refundable Founders Suite reservation deposit.',
        shortEffect: '+$0.25M Cash · $0 Penalty',
        cashDeltaM: 0.25,
        tone: 'emerald',
      },
    },

    // 8. Stadium Ops Concessions / POS Outage Surge (Home only)
    STADIUM_OPS_POS_OUTAGE: {
      id: 'STADIUM_OPS_POS_OUTAGE',
      windowLabel: 'Suite Alert · Venue Ops',
      triggerQuarter: 2,
      homeOnly: true,
      badgeLabel: 'STADIUM OPS',
      title: `${stadiumName} Concessions & POS Outage Surge`,
      speakerName: 'Devon Ortiz',
      speakerRole: `VP of Venue Operations, ${stadiumName}`,
      prompt: `A payment-gateway spike just froze half the lower-bowl concessions terminals at ${stadiumName}. Lines are backing up fast and frustrated fans are lighting up social media.`,
      choices: [
        {
          id: 'POS_COMP_DRINKS_FOOD',
          label: 'Comp Drinks & Food Until Terminals Reboot',
          description: 'Absorb the concession loss to turn a PR headache into legendary home-crowd goodwill.',
          shortEffect: '-$0.45M Cash · +8% Fan Pulse · +3% Mayor Approval',
          cashDeltaM: -0.45,
          fanMoraleDelta: 8,
          mayorApprovalDelta: 3,
          tone: 'gold',
        },
        {
          id: 'POS_DISPATCH_MOBILE_SWAT',
          label: 'Deploy Backup Handheld POS & $10 Voucher',
          description: 'Authorize emergency IT dispatch and targeted fan credit vouchers.',
          shortEffect: '-$0.18M Cash · +3% Fan Pulse',
          cashDeltaM: -0.18,
          fanMoraleDelta: 3,
          tone: 'emerald',
        },
        {
          id: 'POS_HOLD_LINES_CASH_ONLY',
          label: 'Switch to Cash-Only & Protect Matchday Margin',
          description: 'Preserve every dollar of stadium margin despite grumbling in the concourse.',
          shortEffect: '$0 Cash · -6% Fan Pulse · -2% Mayor Approval',
          cashDeltaM: 0,
          fanMoraleDelta: -6,
          mayorApprovalDelta: -2,
          tone: 'rose',
        },
      ],
      autoResolveChoice: {
        id: 'POS_COS_AUTO',
        label: 'Chief of Staff Backup Failover',
        description: 'Chief of Staff authorized emergency backup terminals with minor delay.',
        shortEffect: '-$0.12M Cash · +1% Fan Pulse',
        cashDeltaM: -0.12,
        fanMoraleDelta: 1,
        tone: 'emerald',
      },
    },

    // 9. Local Charity Live-Auction Match Request
    LOCAL_CHARITY_AUCTION: {
      id: 'LOCAL_CHARITY_AUCTION',
      windowLabel: 'Suite Alert · Community',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'CHARITY MATCH',
      title: 'Local Charity Live-Auction Match Request',
      speakerName: 'Dr. Camille Ross',
      speakerRole: `${userTeam?.city || 'Metro'} Youth Foundation Director`,
      prompt: `The halftime stadium charity raffle just crossed $300K for local youth hospitals, and the foundation director asks if Ownership will match the pot live on the broadcast.`,
      choices: [
        {
          id: 'CHARITY_DOUBLE_MATCH',
          label: 'Match the Full $300K Live on Air',
          description: 'Deliver a massive community gesture that lifts the entire city and locker room.',
          shortEffect: '-$0.30M Cash · +6% Fan Pulse · +5% Mayor Approval · +3% Chemistry',
          cashDeltaM: -0.3,
          fanMoraleDelta: 6,
          mayorApprovalDelta: 5,
          chemistryDelta: 3,
          tone: 'gold',
        },
        {
          id: 'CHARITY_PARTIAL_MATCH',
          label: 'Contribute $100K + Signed Game Jersey Package',
          description: 'Support the cause responsibly while keeping cash reserves disciplined.',
          shortEffect: '-$0.10M Cash · +3% Fan Pulse · +2% Mayor Approval',
          cashDeltaM: -0.1,
          fanMoraleDelta: 3,
          mayorApprovalDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'CHARITY_DEFER_TO_GALA',
          label: 'Defer Pledge to Offseason Charity Gala',
          description: 'Hold cash today, risking minor local media pushback.',
          shortEffect: '$0 Cash · -3% Fan Pulse · -1% Mayor Approval',
          cashDeltaM: 0,
          fanMoraleDelta: -3,
          mayorApprovalDelta: -1,
          tone: 'rose',
        },
      ],
      autoResolveChoice: {
        id: 'CHARITY_COS_AUTO',
        label: 'Chief of Staff Foundation Gift',
        description: 'Chief of Staff issued a $50K franchise foundation matching check.',
        shortEffect: '-$0.05M Cash · +2% Fan Pulse',
        cashDeltaM: -0.05,
        fanMoraleDelta: 2,
        tone: 'emerald',
      },
    },

    // 10. National Beat Writer Seeking Off-the-Record Quote
    NATIONAL_BEAT_OFFRECORD: {
      id: 'NATIONAL_BEAT_OFFRECORD',
      windowLabel: 'Suite Alert · Press Box',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'BEAT WRITER',
      title: `National Beat Writer ${beatWriter} Seeks Off-the-Record Quote`,
      speakerName: beatWriter,
      speakerRole: `Senior Insider, ${beatOutlet}`,
      prompt: `${beatWriter} texts your suite desk mid-game asking for an off-the-record read on your coaching staff's aggressiveness and trade-deadline posture before filing their national post-game column.`,
      choices: [
        {
          id: 'BEAT_BACK_COACH_ON_RECORD',
          label: 'Go On-Record Backing Coach ' + hcName + ' 100%',
          description: 'Shut down national drama and send an unmistakable loyalty signal to your sideline.',
          shortEffect: '$0 Cash · +6% HC Alignment · +3% Chemistry · -1% Fan Pulse',
          cashDeltaM: 0,
          hcRelationshipDelta: 6,
          chemistryDelta: 3,
          fanMoraleDelta: -1,
          tone: 'emerald',
        },
        {
          id: 'BEAT_FEED_AGGRESSIVE_BUZZ',
          label: 'Hint at Aggressive Roster Moves to Spark Buzz',
          description: 'Ignite national headlines and excite fans, though the locker room may feel uneasy.',
          shortEffect: '$0 Cash · +5% Fan Pulse · -3% Chemistry · -2% Player Morale',
          cashDeltaM: 0,
          fanMoraleDelta: 5,
          chemistryDelta: -3,
          playerMoraleDelta: -2,
          tone: 'gold',
        },
        {
          id: 'BEAT_NO_COMMENT_WALL',
          label: 'Strict "No Comment Until Final Whistle"',
          description: 'Maintain airtight front-office discipline with zero leaks.',
          shortEffect: '$0 Cash · +3% HC Alignment · +2% Commish Rep',
          cashDeltaM: 0,
          hcRelationshipDelta: 3,
          commishApprovalDelta: 2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'BEAT_COS_AUTO',
        label: 'Chief of Staff Press Embargo',
        description: 'Chief of Staff steered the reporter politely to post-game podium availability.',
        shortEffect: '+2% HC Alignment · $0 Cash',
        cashDeltaM: 0,
        hcRelationshipDelta: 2,
        tone: 'emerald',
      },
    },

    // 11. Tech/Analytics Partner Live Telemetry Pitch
    TECH_ANALYTICS_TELEMETRY: {
      id: 'TECH_ANALYTICS_TELEMETRY',
      windowLabel: 'Suite Alert · Analytics',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'TECH PARTNER',
      title: 'Tech/Analytics Partner Live Telemetry Pitch',
      speakerName: 'Dr. Priya Raman',
      speakerRole: 'Founder, GridPulse Real-Time Telemetry',
      prompt: `A sports-AI founder in the executive club demonstrates live player-tracking fatigue telemetry on a tablet and pitches a pilot contract—either as a paid commercial sponsor or an in-house football-ops upgrade.`,
      choices: [
        {
          id: 'TECH_LICENSE_OPS_FEED',
          label: 'Fund In-House Live Telemetry Pilot (-$0.25M)',
          description: 'Arm your coaching staff and training room with live biometric tracking immediately.',
          shortEffect: '-$0.25M Cash · +5% HC Alignment · +4% Chemistry',
          cashDeltaM: -0.25,
          hcRelationshipDelta: 5,
          chemistryDelta: 4,
          tone: 'emerald',
        },
        {
          id: 'TECH_SELL_SPONSOR_RIGHTS',
          label: 'Flip Into Official Telemetry Sponsor Deal (+$0.50M)',
          description: 'Monetize their stadium signage rights immediately instead of paying for a software license.',
          shortEffect: '+$0.50M Cash · +2% Fan Pulse · -1% HC Alignment',
          cashDeltaM: 0.5,
          fanMoraleDelta: 2,
          hcRelationshipDelta: -1,
          tone: 'gold',
        },
        {
          id: 'TECH_OLD_SCHOOL_PASS',
          label: 'Pass — Trust Film & Sideline Instincts',
          description: 'Keep traditional coaching authority front and center.',
          shortEffect: '$0 Cash · +3% Player Morale · +2% HC Alignment',
          cashDeltaM: 0,
          playerMoraleDelta: 3,
          hcRelationshipDelta: 2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'TECH_COS_AUTO',
        label: 'Chief of Staff Demo Follow-Up',
        description: 'Chief of Staff collected the telemetry pitch deck for Wednesday review.',
        shortEffect: '+1% HC Alignment · $0 Cash',
        cashDeltaM: 0,
        hcRelationshipDelta: 1,
        tone: 'emerald',
      },
    },

    // 12. Weather / Retractable Roof or Turf Check-In (Home only)
    WEATHER_ROOF_TURF_CHECK: {
      id: 'WEATHER_ROOF_TURF_CHECK',
      windowLabel: 'Suite Alert · Field Ops',
      triggerQuarter: 3,
      homeOnly: true,
      badgeLabel: 'FIELD OPS',
      title: `${stadiumName} ${roofLabel === 'Retractable Roof' ? 'Retractable Roof' : 'Turf & Elements'} Check-In`,
      speakerName: 'Ray Kowalski',
      speakerRole: `Head Groundskeeper, ${stadiumName}`,
      prompt: `Shifting wind gusts and moisture are rolling across ${stadiumName} (${roofLabel}). Groundskeeper ops needs your call on deploying rapid turf-drying crews and climate adjustments before the next drive.`,
      choices: [
        {
          id: 'FIELD_RAPID_CREW_DEPLOY',
          label: 'Deploy Full Sideline Turf & Climate Crew',
          description: 'Spend emergency venue ops budget to guarantee pristine footing and player safety.',
          shortEffect: '-$0.22M Cash · +5% Player Morale · +4% Chemistry · +2% Fan Pulse',
          cashDeltaM: -0.22,
          playerMoraleDelta: 5,
          chemistryDelta: 4,
          fanMoraleDelta: 2,
          tone: 'gold',
        },
        {
          id: 'FIELD_LET_HC_CALL_IT',
          label: 'Defer Turf & Element Call to Coach ' + hcName,
          description: 'Let your Head Coach decide whether slick elements favor your defensive front.',
          shortEffect: '$0 Cash · +5% HC Alignment · +2% Chemistry',
          cashDeltaM: 0,
          hcRelationshipDelta: 5,
          chemistryDelta: 2,
          tone: 'emerald',
        },
        {
          id: 'FIELD_WEATHER_ADVANTAGE',
          label: 'Keep Stadium Raw — Home-Field Weather Edge',
          description: 'Embrace old-school gritty elements to rally the home bleachers.',
          shortEffect: '$0 Cash · +4% Fan Pulse · -2% Player Morale',
          cashDeltaM: 0,
          fanMoraleDelta: 4,
          playerMoraleDelta: -2,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'FIELD_COS_AUTO',
        label: 'Chief of Staff Standard Field Prep',
        description: 'Chief of Staff cleared routine halftime turf maintenance.',
        shortEffect: '+2% Player Morale · $0 Cash',
        cashDeltaM: 0,
        playerMoraleDelta: 2,
        tone: 'emerald',
      },
    },

    // Legacy aliases preserved strictly for backwards-compatible unit-test callers (excluded from 12-scenario deck)
    HALFTIME_LOCKER_ROOM: {
      id: 'HALFTIME_LOCKER_ROOM',
      windowLabel: 'Halftime VIP Suite Alert',
      triggerQuarter: 3,
      homeOnly: false,
      badgeLabel: 'HALFTIME SPEECH',
      title: 'Halftime Locker Room Speech & Captain Check-In',
      speakerName: `${hcName} & ${captainLabel}`,
      speakerRole: 'Locker Room Tunnel',
      prompt: `At the break against ${opponentLabel}, ${captainLabel} and Coach ${hcName} check in before the second half kicks off. How do you set the tone from the Owner's Suite?`,
      choices: [
        {
          id: 'HALFTIME_FIERY_SPEECH_INCENTIVE',
          label: 'Deliver Fiery Locker Room Speech & $250K Pool',
          description: 'Walk down the tunnel and pledge a $0.25M team performance bonus for closing strong.',
          shortEffect: '-$0.25M Cash · +6% Player Morale · +5% Chemistry',
          cashDeltaM: -0.25,
          playerMoraleDelta: 6,
          chemistryDelta: 5,
          tone: 'gold',
        },
        {
          id: 'HALFTIME_BACK_HEAD_COACH',
          label: 'Publicly Back Coach ' + hcName + "'s Adjustments",
          description: 'Let your Head Coach own the whiteboard and reinforce executive unity.',
          shortEffect: '$0 Cash · +6% HC Alignment · +3% Chemistry',
          cashDeltaM: 0,
          hcRelationshipDelta: 6,
          chemistryDelta: 3,
          tone: 'emerald',
        },
        {
          id: 'HALFTIME_SPOTLIGHT_CAPTAINS',
          label: 'Rally Captains in the Broadcast Tunnel',
          description: 'Hype up ' + captainLabel + ' on live cameras to ignite the home crowd.',
          shortEffect: '$0 Cash · +5% Fan Pulse · +3% Player Morale',
          cashDeltaM: 0,
          fanMoraleDelta: 5,
          playerMoraleDelta: 3,
          tone: 'sky',
        },
      ],
      autoResolveChoice: {
        id: 'HALFTIME_COS_AUTO',
        label: 'Chief of Staff Halftime Memo',
        description: 'Chief of Staff relayed your vote of confidence to the coaching staff.',
        shortEffect: '+2% HC Alignment · +2% Chemistry',
        cashDeltaM: 0,
        hcRelationshipDelta: 2,
        chemistryDelta: 2,
        tone: 'emerald',
      },
    },

    Q4_SIDELINE_CHECKIN: {
      id: 'Q4_SIDELINE_CHECKIN',
      windowLabel: 'Q4 Crunch-Time VIP Alert',
      triggerQuarter: 4,
      homeOnly: false,
      badgeLabel: 'Q4 CHECK-IN',
      title: '4th-Quarter Sideline & Broadcast Box Check-In',
      speakerName: 'Network Producer & League Observer',
      speakerRole: '4th-Quarter Broadcast Glass',
      prompt: `Crunch time is underway in the 4th quarter. Network cameras want a quick Owner's Box spotlight, while the sideline headset is open if you want to drop down to turf level.`,
      choices: [
        {
          id: 'Q4_BROADCAST_BOX_HOSTING',
          label: 'Host Broadcast Execs & League Observer in Suite',
          description: 'Deliver a poised primetime soundbite and close a broadcast hospitality partner perk.',
          shortEffect: '+$0.30M Cash · +4% Fan Pulse · +2% Commish Rep',
          cashDeltaM: 0.3,
          fanMoraleDelta: 4,
          commishApprovalDelta: 2,
          tone: 'gold',
        },
        {
          id: 'Q4_TURF_LEVEL_PRESENCE',
          label: 'Step Down to the Sideline for the Final Drive',
          description: 'Stand behind the bench to energize players during closing possessions.',
          shortEffect: '$0 Cash · +4% Player Morale · +4% Fan Pulse · -1% HC Alignment',
          cashDeltaM: 0,
          playerMoraleDelta: 4,
          fanMoraleDelta: 4,
          hcRelationshipDelta: -1,
          tone: 'rose',
        },
        {
          id: 'Q4_CALM_GLASS_COMMAND',
          label: 'Stay Locked In Behind the Suite Glass',
          description: 'Project calm executive poise and let your coordinators execute the 2-minute drill.',
          shortEffect: '$0 Cash · +4% HC Alignment · +3% Chemistry',
          cashDeltaM: 0,
          hcRelationshipDelta: 4,
          chemistryDelta: 3,
          tone: 'emerald',
        },
      ],
      autoResolveChoice: {
        id: 'Q4_COS_AUTO',
        label: 'Chief of Staff Broadcast Briefing',
        description: 'Chief of Staff handled the 4th-quarter network booth check-in cleanly.',
        shortEffect: '+2% Fan Pulse · +1% Commish Rep',
        cashDeltaM: 0,
        fanMoraleDelta: 2,
        commishApprovalDelta: 1,
        tone: 'emerald',
      },
    },
  };
}

/**
 * Pure Master Ledger resolver for Gamecast 3.0 live VIP Suite RPG choices & Assistant Auto-Resolve.
 * Updates `recentVipSuiteIds` rolling 6-game cooldown so scenarios never repeat back-to-back.
 */
export function applyGamecastVipRpgResolution(
  prev: LeagueState,
  event: GamecastVipRpgEvent,
  choice: GamecastVipRpgChoice,
  autoResolvedBy?: string | null
): LeagueState {
  const isAuto = Boolean(autoResolvedBy);
  const label = isAuto
    ? `VIP Suite Auto-Resolve (${autoResolvedBy})`
    : `VIP Suite: ${event.badgeLabel}`;
  const reasonTag = `${choice.label} (${choice.shortEffect})`;

  const res = dispatchWorldEvent(prev, {
    type: isAuto ? 'GAMECAST_VIP_AUTO_RESOLVE' : 'GAMECAST_VIP_SUITE_ACTION',
    label,
    reasonTag,
    deltas: {
      cashDeltaM: choice.cashDeltaM || undefined,
      mayorApproval: choice.mayorApprovalDelta,
      fanPulse: choice.fanMoraleDelta,
      teamChemistry: choice.chemistryDelta,
      playerMorale: choice.playerMoraleDelta,
      coachAlignment: choice.hcRelationshipDelta,
      ownerApproval: choice.commishApprovalDelta,
    },
  });

  const updatedCooldown = [
    event.id,
    ...(prev.recentVipSuiteIds || []).filter((id) => id !== event.id),
  ].slice(0, VIP_SUITE_COOLDOWN_GAMES);

  return {
    ...res.nextState,
    recentVipSuiteIds: updatedCooldown,
  };
}

interface GamecastVipRpgModalProps {
  event: GamecastVipRpgEvent;
  assistantName: string;
  liquidCashM: number;
  onSelectChoice: (choice: GamecastVipRpgChoice) => void;
  onDelegateToAssistant: () => void;
  onOpenFullVipTab: () => void;
  onDismiss: () => void;
}

export const GamecastVipRpgModal: React.FC<GamecastVipRpgModalProps> = ({
  event,
  assistantName,
  liquidCashM,
  onSelectChoice,
  onDelegateToAssistant,
  onOpenFullVipTab: _onOpenFullVipTab,
  onDismiss,
}) => {
  const toneClasses: Record<GamecastVipRpgChoice['tone'], string> = {
    gold: 'border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20',
    emerald: 'border-emerald-400/55 bg-emerald-500/10 hover:bg-emerald-500/20',
    sky: 'border-sky-400/55 bg-sky-500/10 hover:bg-sky-500/20',
    rose: 'border-rose-400/55 bg-rose-500/10 hover:bg-rose-500/20',
  };

  return (
    <ModalPortal
      data-testid="gamecast-vip-rpg-modal"
      data-vip-event-id={event.id}
      backdropClassName="bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
    >
      <div className="gm-modal-surface w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl border-2 border-amber-400/80 bg-[#0b101b] text-white shadow-[0_0_45px_rgba(251,191,36,0.28)]">
        {/* Gold-accented Luxury Suite Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-500/25 via-amber-400/10 to-slate-900 border-b border-amber-400/40 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-[#060911] font-mono text-[10px] font-black uppercase tracking-wider">
                <Crown className="w-3 h-3" />
                {event.windowLabel}
              </span>
              <span className="text-[11px] font-mono text-amber-200/90 font-semibold">
                {event.speakerName} · {event.speakerRole}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-white leading-snug">{event.title}</h3>
          </div>
          <button
            type="button"
            data-testid="vip-rpg-modal-close-btn"
            onClick={onDismiss}
            className="p-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            title="Return to Gamecast (Alert stays active until window closes)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scenario Brief */}
        <div className="px-5 py-4 space-y-3.5 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <p className="text-sm text-slate-200 leading-relaxed">{event.prompt}</p>

          <div className="flex items-center justify-between text-[11px] font-mono px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1f2b3e] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              Liquid Cash: <strong className="text-emerald-300">${liquidCashM.toFixed(2)}M</strong>
            </span>
            <span className="text-slate-400 text-[10px] uppercase tracking-wider">
              Live Matchday Decision
            </span>
          </div>

          {/* Decision Options */}
          <div className="space-y-2">
            {event.choices.map((choice, idx) => {
              const cantAfford = choice.cashDeltaM < 0 && liquidCashM + choice.cashDeltaM < 0;
              return (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`vip-rpg-choice-${idx}`}
                  disabled={cantAfford}
                  onClick={() => onSelectChoice(choice)}
                  className={`gm-interactive-card w-full text-left p-3 rounded-xl border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${toneClasses[choice.tone]}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-white">
                      {idx + 1}. {choice.label}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#060911]/80 border border-slate-700 text-amber-200">
                      {choice.shortEffect}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-snug">{choice.description}</p>
                  {cantAfford && (
                    <div className="text-[10px] font-mono text-rose-400 mt-1">
                      Insufficient Liquid Cash (requires ${Math.abs(choice.cashDeltaM).toFixed(2)}M)
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer: Delegate to Chief of Staff (fast in-game quick-hitter) */}
        <div className="px-5 py-3 bg-[#111827] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-testid="vip-rpg-delegate-btn"
            onClick={onDelegateToAssistant}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Let {assistantName} Handle ({event.autoResolveChoice.shortEffect})
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer"
          >
            Back to Field
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
