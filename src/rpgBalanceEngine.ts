/**
 * Gridiron Mogul v7.4.7 — Core RPG Negotiation & Consequence Balance Engine
 *
 * Pure, zero-circular-dependency balance resolvers wired into the Master Ledger & Book VII bus:
 *   1. Leverage-Weighted Stage 2 Pushback (`computeNpcLeverageProfile`, `evaluateStage2NegotiationBalance`)
 *   2. Broken Promise Reputation Scars (`recordBrokenPromiseScar`, `evaluateExpiredPromisesForScars`, `decayReputationScarsOnWeekAdvance`, `offsetReputationScarOnKeptPromise`)
 *   3. Role-Weighted Social-Web Ripple Matrix (`classifySocialWebTier`, `applySocialWebNegotiationRipple`)
 *   4. Cash Diminishing Returns & "Winning Cures All" Valve (`computeCashPayoutDiminishingMultiplier`, `computeWinningCuresAllValve`)
 */

import type {
  LeagueState,
  OwnerPromiseOrGrudgeEntry,
  Player,
  RecentCashPayoutRecord,
  ReputationScarDomain,
  ReputationScarEntry,
  RpgNpcTarget,
  WorldRippleLedgerState,
} from './types';

const clampInt = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

const clampFloat = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

function ensureRippleLedger(state: LeagueState): WorldRippleLedgerState {
  const prev = state.worldRippleLedger;
  return {
    recentRipples: Array.isArray(prev?.recentRipples) ? prev.recentRipples.slice(0, 5) : [],
    jerseyHypeMult: typeof prev?.jerseyHypeMult === 'number' ? prev.jerseyHypeMult : 1.0,
    jerseyHypeWeeksLeft: typeof prev?.jerseyHypeWeeksLeft === 'number' ? prev.jerseyHypeWeeksLeft : 0,
    mediaHeat: typeof prev?.mediaHeat === 'number' ? prev.mediaHeat : 42,
    unresolvedClashPenaltyOvr:
      typeof prev?.unresolvedClashPenaltyOvr === 'number' ? prev.unresolvedClashPenaltyOvr : 0,
    lastTicketHikeRippleWeek: prev?.lastTicketHikeRippleWeek,
    reputationScars: Array.isArray(prev?.reputationScars) ? prev.reputationScars.slice(0, 4) : [],
    recentCashPayoutWeeks: Array.isArray(prev?.recentCashPayoutWeeks)
      ? prev.recentCashPayoutWeeks.slice(-12)
      : [],
    lastMeterReasons: prev?.lastMeterReasons ? { ...prev.lastMeterReasons } : {},
  };
}

// ============================================================================
// 1. LEVERAGE-WEIGHTED STAGE 2 PUSHBACK (KILL THE "ALWAYS YES" LOOPHOLE)
// ============================================================================

export interface NpcLeverageProfile {
  npcLeverageScore: number; // 0-100
  tier: 'HIGH' | 'MEDIUM' | 'LOW';
  summaryLabel: string; // Authentic boardroom/football label (zero dev jargon)
  demandsEscrow: boolean;
  requiresConcreteTradeOff: boolean;
}

const POSITIONAL_SCARCITY_BONUS: Record<Player['pos'], number> = {
  QB: 14,
  OL: 9,
  DL: 9,
  CB: 8,
  WR: 7,
  LB: 5,
  S: 5,
  TE: 5,
  RB: 2,
  K: 1,
  P: 1,
};

function isPlayerStarterAtPos(state: LeagueState, player: Player): boolean {
  const samePos = (state.roster || [])
    .filter((p) => p.pos === player.pos)
    .sort((a, b) => b.ovr - a.ovr);
  const starterCount =
    player.pos === 'OL' ? 5 : player.pos === 'DL' || player.pos === 'WR' || player.pos === 'LB' ? 3 : player.pos === 'CB' || player.pos === 'S' ? 2 : 1;
  const idx = samePos.findIndex((p) => p.id === player.id);
  return idx >= 0 && idx < starterCount;
}

export function computeNpcLeverageProfile(
  state: LeagueState,
  target: RpgNpcTarget
): NpcLeverageProfile {
  const scars = getActiveReputationScarModifiers(state);

  if (target.entityType === 'PLAYER') {
    const player = (state.roster || []).find((p) => p.id === target.entityId);
    if (!player) {
      return {
        npcLeverageScore: 45,
        tier: 'MEDIUM',
        summaryLabel: 'Standard Bargaining Position',
        demandsEscrow: false,
        requiresConcreteTradeOff: false,
      };
    }

    let score = 20;
    if (player.ovr >= 90) score += 36;
    else if (player.ovr >= 88) score += 32;
    else if (player.ovr >= 82) score += 20;
    else if (player.ovr >= 76) score += 10;
    else score -= 4;

    const isContractYear = (player.yearsLeft ?? 2) <= 1;
    const isCaptain = Boolean(player.captainSlot || (player.captainStars || 0) > 0);
    const isStarter = isPlayerStarterAtPos(state, player);

    if (isContractYear) score += 18;
    if (isCaptain) score += 14;
    else if (isStarter) score += 10;
    else score -= 6;

    score += POSITIONAL_SCARCITY_BONUS[player.pos] ?? 4;

    const finalScore = clampInt(score, 12, 98);
    const tier: NpcLeverageProfile['tier'] =
      finalScore >= 74 ? 'HIGH' : finalScore >= 46 ? 'MEDIUM' : 'LOW';
    const summaryLabel =
      tier === 'HIGH'
        ? isContractYear
          ? 'Contract-Year Star Leverage'
          : 'Franchise Cornerstone Leverage'
        : tier === 'MEDIUM'
        ? 'Starter Bargaining Position'
        : 'Depth Roster Standing';

    return {
      npcLeverageScore: finalScore,
      tier,
      summaryLabel,
      demandsEscrow: tier === 'HIGH' && isContractYear,
      requiresConcreteTradeOff: tier === 'HIGH',
    };
  }

  if (target.entityType === 'SUPER_AGENT') {
    const relMap = state.agentRelationships || {};
    const agentEntry = relMap[target.entityId];
    const rosterClients = (state.roster || []).filter(
      (p) => (p as Player & { agentId?: string }).agentId === target.entityId
    );
    // Estimate active clients represented by this agency if explicit agentId isn't stamped on all players
    const clientCount =
      rosterClients.length > 0
        ? rosterClients.length
        : Math.max(2, Math.min(8, (agentEntry?.dealsClosedCount || 0) + 3));
    const starClients = rosterClients.filter((p) => p.ovr >= 85).length;
    const grudgeBoost = (agentEntry?.grudgesCount || 0) * 8;
    const raw = 44 + clientCount * 6 + starClients * 8 + grudgeBoost + scars.agentAskingPricePremiumPct;
    const finalScore = clampInt(raw, 38, 96);
    const tier: NpcLeverageProfile['tier'] =
      finalScore >= 74 ? 'HIGH' : finalScore >= 52 ? 'MEDIUM' : 'LOW';

    return {
      npcLeverageScore: finalScore,
      tier,
      summaryLabel: tier === 'HIGH' ? 'Powerhouse Agency Clout' : 'Established Agency Clout',
      demandsEscrow: tier === 'HIGH' || scars.activeAgentScars > 0,
      requiresConcreteTradeOff: tier === 'HIGH',
    };
  }

  if (target.entityType === 'COUNCIL_MAYOR') {
    const council = state.cityHall?.council || [];
    const yesVotes = council.filter((c) => (c.supportScore || 50) >= 55).length;
    const oppositionVotes = Math.max(0, 7 - yesVotes);
    const leaseYrs =
      state.stadiumMasterPlan?.leaseYearsRemaining ?? state.stadium?.leaseYearsRemaining ?? 8;
    const mayorApproval = state.cityHall?.mayorApproval ?? 65;

    // More council opposition + longer ironclad lease = stronger City Hall leverage
    let score = 34 + oppositionVotes * 7;
    if (leaseYrs >= 10) score += 18;
    else if (leaseYrs >= 5) score += 8;
    else score -= 10; // Short lease gives the club relocation leverage

    if (mayorApproval < 50) score += 12;
    if (scars.civicRequiresUpfrontEscrow) score += 10;

    const finalScore = clampInt(score, 25, 96);
    const tier: NpcLeverageProfile['tier'] =
      finalScore >= 72 ? 'HIGH' : finalScore >= 48 ? 'MEDIUM' : 'LOW';

    return {
      npcLeverageScore: finalScore,
      tier,
      summaryLabel: scars.civicRequiresUpfrontEscrow
        ? 'City Hall Escrow Demand'
        : tier === 'HIGH'
        ? 'Firm Municipal Leverage'
        : 'Open Council Dialogue',
      demandsEscrow: scars.civicRequiresUpfrontEscrow || tier === 'HIGH',
      requiresConcreteTradeOff: tier === 'HIGH' || scars.civicRequiresUpfrontEscrow,
    };
  }

  if (target.entityType === 'STAFF') {
    const staffMember = (state.staff || []).find((s) => s.id === target.entityId);
    const isExec = target.entityId === 'ceo' || target.entityId === 'team_president';
    const isTopCoach =
      target.entityId === 'hc' || target.entityId === 'gm' || target.entityId === 'oc' || target.entityId === 'dc';
    const rating = staffMember?.rating ?? 80;
    const raw = (isExec ? 64 : isTopCoach ? 58 : 34) + (rating - 75) * 1.1;
    const finalScore = clampInt(raw, 24, 92);
    const tier: NpcLeverageProfile['tier'] =
      finalScore >= 72 ? 'HIGH' : finalScore >= 48 ? 'MEDIUM' : 'LOW';
    return {
      npcLeverageScore: finalScore,
      tier,
      summaryLabel:
        tier === 'HIGH'
          ? 'Proven Executive Standing'
          : tier === 'MEDIUM'
          ? 'Coordinator Leverage'
          : 'Staff Role Standing',
      demandsEscrow: false,
      requiresConcreteTradeOff: tier === 'HIGH',
    };
  }

  // RIVAL_OWNER / COMMISSIONER / MEDIA_PERSONALITY
  const baseScore =
    target.entityType === 'COMMISSIONER' ? 82 : target.entityType === 'RIVAL_OWNER' ? 72 : 56;
  const tier: NpcLeverageProfile['tier'] = baseScore >= 74 ? 'HIGH' : 'MEDIUM';
  return {
    npcLeverageScore: baseScore,
    tier,
    summaryLabel:
      target.entityType === 'COMMISSIONER'
        ? 'League Office Authority'
        : target.entityType === 'RIVAL_OWNER'
        ? 'Boardroom Peer Leverage'
        : 'Media Platform Leverage',
    demandsEscrow: false,
    requiresConcreteTradeOff: tier === 'HIGH',
  };
}

export interface Stage2NegotiationBalanceResult {
  leverage: NpcLeverageProfile;
  dealAcceptancePct: number;
  bluffWinProbabilityPct: number;
  civicEscrowRequired: boolean;
  civicEscrowMinimumM: number;
  agentTrustPremiumPct: number;
  patiencePenalty: number;
  pushbackNote: string | null;
}

/**
 * Evaluates Stage 2 acceptance and bluff odds weighted strictly by real-time counterparty leverage,
 * active Reputation Scars, and concrete trade-offs (preventing the "polite opener = auto-yes" loophole).
 */
export function evaluateStage2NegotiationBalance(
  state: LeagueState,
  target: RpgNpcTarget,
  params: {
    generosityScore: number;
    stanceId?: string;
    cashCostM: number;
    relationship: number;
    hasBrokenGrudge?: boolean;
  }
): Stage2NegotiationBalanceResult {
  const leverage = computeNpcLeverageProfile(state, target);
  const scars = getActiveReputationScarModifiers(state);
  const ownerCredibility = state.ownerCredibilityScore ?? 80;
  const ownerLegacy = state.ownerLegacyScore ?? 52;

  // Polite opener & high credibility give a realistic edge (+4 to +10), never an automatic fold
  const stanceEdge =
    params.stanceId === 'EMPOWER'
      ? 6
      : params.stanceId === 'MAKE_DEAL'
      ? 4
      : params.stanceId === 'THREATEN'
      ? -12
      : -3;
  const credibilityEdge = clampFloat((ownerCredibility - 70) * 0.28, -10, 10);

  // Leverage resistance scales strongly above 50
  const leverageResistance = (leverage.npcLeverageScore - 50) * 0.65;

  // Reputation scar penalties
  const isAgentOrPlayer = target.entityType === 'PLAYER' || target.entityType === 'SUPER_AGENT';
  const isCivic = target.entityType === 'COUNCIL_MAYOR';
  const agentScarPenalty = isAgentOrPlayer ? scars.agentAskingPricePremiumPct * 1.4 : 0;

  const civicEscrowMinimumM = isCivic && scars.civicRequiresUpfrontEscrow ? 1.5 : 0;
  const failsCivicEscrow = civicEscrowMinimumM > 0 && params.cashCostM < civicEscrowMinimumM;
  const civicEscrowPenalty = failsCivicEscrow ? 28 : 0;

  let rawAccept =
    54 +
    params.generosityScore +
    stanceEdge +
    credibilityEdge +
    params.relationship * 0.16 -
    leverageResistance -
    (params.hasBrokenGrudge ? 14 : 0) -
    agentScarPenalty -
    civicEscrowPenalty;

  // High-leverage counterparties refuse to fold on $0 verbal-only offers without strong concrete terms
  if (leverage.tier === 'HIGH' && params.cashCostM <= 0 && params.generosityScore < 18) {
    rawAccept = Math.min(rawAccept, 56);
  }
  if (failsCivicEscrow) {
    rawAccept = Math.min(rawAccept, 42);
  }

  const dealAcceptancePct = clampInt(rawAccept, 14, 96);

  // Bluff odds: high-leverage stars / City Hall / Commissioner are hard to strong-arm
  const ownerPower = ownerLegacy * 0.5 + ownerCredibility * 0.5;
  let rawBluff =
    48 +
    (ownerPower - leverage.npcLeverageScore) * 0.95 -
    (params.hasBrokenGrudge ? 12 : 0) -
    (failsCivicEscrow ? 20 : 0);
  if (leverage.tier === 'HIGH') {
    rawBluff = Math.min(rawBluff, 48);
  }
  const bluffWinProbabilityPct = clampInt(rawBluff, 10, 86);

  let pushbackNote: string | null = null;
  if (failsCivicEscrow) {
    pushbackNote = `City Hall requires at least $${civicEscrowMinimumM.toFixed(1)}M in upfront escrow after an unfulfilled civic pledge.`;
  } else if (isAgentOrPlayer && scars.agentAskingPricePremiumPct > 0) {
    pushbackNote = `Recent broken promise carries a +${scars.agentAskingPricePremiumPct}% trust premium and tighter patience.`;
  } else if (leverage.tier === 'HIGH' && params.cashCostM <= 0 && params.generosityScore < 18) {
    pushbackNote = `${leverage.summaryLabel} — verbal goodwill alone won't close this without concrete terms.`;
  }

  return {
    leverage,
    dealAcceptancePct,
    bluffWinProbabilityPct,
    civicEscrowRequired: civicEscrowMinimumM > 0,
    civicEscrowMinimumM,
    agentTrustPremiumPct: isAgentOrPlayer ? scars.agentAskingPricePremiumPct : 0,
    patiencePenalty: isAgentOrPlayer ? scars.agentPatiencePenalty : 0,
    pushbackNote,
  };
}

// ============================================================================
// 2. BROKEN PROMISE REPUTATION SCARS (MASTER LEDGER INTEGRATION)
// ============================================================================

export interface ActiveReputationScarModifiers {
  agentAskingPricePremiumPct: number; // 0 or 5..12
  agentPatiencePenalty: number; // 0..2
  civicRequiresUpfrontEscrow: boolean;
  activeAgentScars: number;
  activeCivicScars: number;
  scars: ReputationScarEntry[];
}

export function getActiveReputationScarModifiers(
  state?: LeagueState | null
): ActiveReputationScarModifiers {
  const scars = (state?.worldRippleLedger?.reputationScars || []).filter(
    (s) => (s.weeksRemaining || 0) > 0
  );
  const agentScars = scars.filter((s) => s.domain === 'AGENT_PLAYER');
  const civicScars = scars.filter((s) => s.domain === 'CIVIC');

  const rawPremium = agentScars.reduce((sum, s) => sum + (s.askingPricePremiumPct || 6), 0);
  const agentAskingPricePremiumPct =
    agentScars.length > 0 ? clampInt(rawPremium, 5, 12) : 0;
  const agentPatiencePenalty = Math.min(2, agentScars.reduce((sum, s) => sum + (s.patiencePenalty || 1), 0));

  return {
    agentAskingPricePremiumPct,
    agentPatiencePenalty,
    civicRequiresUpfrontEscrow: civicScars.some((s) => s.requiresUpfrontEscrow),
    activeAgentScars: agentScars.length,
    activeCivicScars: civicScars.length,
    scars,
  };
}

export function recordBrokenPromiseScar(
  state: LeagueState,
  promise: Pick<
    OwnerPromiseOrGrudgeEntry,
    'id' | 'targetName' | 'entityType' | 'category' | 'promiseText'
  >
): LeagueState {
  const ledger = ensureRippleLedger(state);
  const domain: ReputationScarDomain =
    promise.entityType === 'COUNCIL_MAYOR' || promise.category === 'CITY_HALL_CHARITY_PACT'
      ? 'CIVIC'
      : 'AGENT_PLAYER';

  const existing = (ledger.reputationScars || []).filter((s) => s.weeksRemaining > 0);
  const sameDomainCount = existing.filter((s) => s.domain === domain).length;

  const newScar: ReputationScarEntry = {
    id: `scar_${state.seasonYear}_w${state.week}_${promise.id}`,
    domain,
    reason:
      domain === 'CIVIC'
        ? `Unfulfilled civic commitment to ${promise.targetName}`
        : `Broken pledge to ${promise.targetName}`,
    targetName: promise.targetName,
    createdWeek: state.week,
    weeksRemaining: 8, // Decays over 8 weeks unless offset by kept promises
    askingPricePremiumPct: domain === 'AGENT_PLAYER' ? clampInt(6 + sameDomainCount * 3, 5, 12) : 0,
    patiencePenalty: 1,
    requiresUpfrontEscrow: domain === 'CIVIC',
  };

  const nextScars = [
    newScar,
    ...existing.filter((s) => s.id !== newScar.id),
  ].slice(0, 4);

  const rippleNote =
    domain === 'CIVIC'
      ? `City Hall now demands upfront cash escrow (${newScar.weeksRemaining} wks)`
      : `Agents added +${newScar.askingPricePremiumPct}% trust premium (${newScar.weeksRemaining} wks)`;

  const scarRipple = {
    id: `rip_scar_${state.seasonYear}_${state.week}_${Date.now().toString(36)}`,
    week: state.week,
    eventType: 'OWNER_RPG_NEGOTIATION' as const,
    label: `Broken Promise: ${promise.targetName}`,
    reasonTag: rippleNote,
    deltas: {
      ownerApproval: -4,
      mediaHeat: 6,
      ...(domain === 'CIVIC' ? { mayorApproval: -6 } : { teamChemistry: -3 }),
    },
    receiptLine: rippleNote,
  };

  return {
    ...state,
    ownerCredibilityScore: clampInt((state.ownerCredibilityScore ?? 80) - 6, 10, 99),
    worldRippleLedger: {
      ...ledger,
      mediaHeat: clampInt((ledger.mediaHeat ?? 42) + 6, 5, 99),
      reputationScars: nextScars,
      recentRipples: [scarRipple, ...ledger.recentRipples].slice(0, 5),
      lastMeterReasons: {
        ...ledger.lastMeterReasons,
        ownerApproval: `-4: ${newScar.reason}`,
      },
    },
  };
}

/**
 * Evaluates active promises whose `dueWeek <= state.week` and converts unfulfilled expired
 * pledges into `BROKEN_GRUDGE` entries with persistent Reputation Scars.
 */
export function evaluateExpiredPromisesForScars(state: LeagueState): {
  nextState: LeagueState;
  newlyBrokenCount: number;
} {
  const promises = state.ownerPromisesLedger || [];
  let newlyBrokenCount = 0;
  let working = state;

  const updatedPromises: OwnerPromiseOrGrudgeEntry[] = promises.map((pr) => {
    if (pr.status !== 'ACTIVE_PROMISE' || pr.dueWeek > state.week) {
      return pr;
    }

    // Check if fulfilled before expiring
    let fulfilled = false;
    if (pr.entityType === 'PLAYER' && pr.category === 'PLAYER_EXTENSION') {
      const pl = (state.roster || []).find((p) => p.id === pr.targetId);
      if (pl && pl.yearsLeft >= 2) fulfilled = true;
    } else if (pr.entityType === 'PLAYER' && pr.category === 'PLAYER_TARGETS_REPS') {
      const pl = (state.roster || []).find((p) => p.id === pr.targetId);
      if (pl && isPlayerStarterAtPos(state, pl)) fulfilled = true;
    }

    if (fulfilled) {
      working = offsetReputationScarOnKeptPromise(working, pr.entityType);
      return {
        ...pr,
        status: 'KEPT_PROMISE',
        resolvedWeek: state.week,
        resolutionNote: 'Commitment fulfilled on schedule.',
      };
    }

    newlyBrokenCount += 1;
    working = recordBrokenPromiseScar(working, pr);
    return {
      ...pr,
      status: 'BROKEN_GRUDGE',
      resolvedWeek: state.week,
      resolutionNote:
        pr.entityType === 'COUNCIL_MAYOR'
          ? 'Expired unfulfilled — City Hall now demands upfront escrow.'
          : 'Expired unfulfilled — agents applied a trust premium.',
    };
  });

  if (newlyBrokenCount === 0 && updatedPromises.every((p, i) => p === promises[i])) {
    return { nextState: working, newlyBrokenCount: 0 };
  }

  return {
    nextState: {
      ...working,
      ownerPromisesLedger: updatedPromises,
      activePromisesLedger: updatedPromises,
    },
    newlyBrokenCount,
  };
}

export function decayReputationScarsOnWeekAdvance(state: LeagueState): LeagueState {
  const ledger = ensureRippleLedger(state);
  const currentScars = ledger.reputationScars || [];
  const prunedPayouts = (ledger.recentCashPayoutWeeks || []).filter(
    (rec) => state.week - rec.week < 4 && rec.week <= state.week
  );

  if (currentScars.length === 0 && prunedPayouts.length === (ledger.recentCashPayoutWeeks || []).length) {
    return state;
  }

  const nextScars = currentScars
    .map((s) => ({ ...s, weeksRemaining: Math.max(0, (s.weeksRemaining || 0) - 1) }))
    .filter((s) => s.weeksRemaining > 0);

  return {
    ...state,
    worldRippleLedger: {
      ...ledger,
      reputationScars: nextScars,
      recentCashPayoutWeeks: prunedPayouts,
    },
  };
}

export function offsetReputationScarOnKeptPromise(
  state: LeagueState,
  entityType: OwnerPromiseOrGrudgeEntry['entityType']
): LeagueState {
  const ledger = ensureRippleLedger(state);
  const scars = ledger.reputationScars || [];
  if (scars.length === 0) return state;

  const targetDomain: ReputationScarDomain =
    entityType === 'COUNCIL_MAYOR' ? 'CIVIC' : 'AGENT_PLAYER';
  let offsetApplied = false;
  const nextScars = scars
    .map((s) => {
      if (!offsetApplied && s.domain === targetDomain) {
        offsetApplied = true;
        return { ...s, weeksRemaining: Math.max(0, s.weeksRemaining - 4) };
      }
      return s;
    })
    .filter((s) => s.weeksRemaining > 0);

  return {
    ...state,
    ownerCredibilityScore: clampInt((state.ownerCredibilityScore ?? 80) + 3, 10, 99),
    worldRippleLedger: {
      ...ledger,
      reputationScars: nextScars,
    },
  };
}

// ============================================================================
// 3. SOCIAL-WEB RIPPLE MATRIX (CAPTAINS & STARS VS. DEPTH PLAYERS)
// ============================================================================

export type SocialWebInfluenceTier =
  | 'CAPTAIN_OR_STAR'
  | 'CORE_STARTER'
  | 'DEPTH_FRINGE'
  | 'STAFF_LEADER'
  | 'STAFF_SUPPORT';

export function classifySocialWebTier(
  state: LeagueState,
  target: RpgNpcTarget
): {
  tier: SocialWebInfluenceTier;
  unit?: Player['unit'];
  displayRole: string;
} {
  if (target.entityType === 'PLAYER') {
    const player = (state.roster || []).find((p) => p.id === target.entityId);
    if (!player) return { tier: 'DEPTH_FRINGE', displayRole: 'Depth Player' };
    const isCaptain = Boolean(player.captainSlot || (player.captainStars || 0) > 0);
    const isAllUnionStar = player.ovr >= 88;
    if (isCaptain || isAllUnionStar) {
      return {
        tier: 'CAPTAIN_OR_STAR',
        unit: player.unit,
        displayRole: isCaptain ? 'Team Captain' : 'Star Starter',
      };
    }
    if (player.ovr >= 78 && isPlayerStarterAtPos(state, player)) {
      return { tier: 'CORE_STARTER', unit: player.unit, displayRole: 'Starter' };
    }
    return { tier: 'DEPTH_FRINGE', unit: player.unit, displayRole: 'Depth Player' };
  }

  if (target.entityType === 'STAFF') {
    const staff = (state.staff || []).find((s) => s.id === target.entityId);
    const isMajorLeader =
      target.entityId === 'hc' ||
      target.entityId === 'oc' ||
      target.entityId === 'dc' ||
      target.entityId === 'gm' ||
      (staff && staff.rating >= 82);
    return {
      tier: isMajorLeader ? 'STAFF_LEADER' : 'STAFF_SUPPORT',
      unit: target.entityId === 'oc' ? 'OFF' : target.entityId === 'dc' ? 'DEF' : undefined,
      displayRole: staff?.role || 'Coach',
    };
  }

  return { tier: 'STAFF_SUPPORT', displayRole: 'Contact' };
}

export interface SocialWebRippleOutcome {
  nextState: LeagueState;
  tier: SocialWebInfluenceTier;
  individualMoraleDelta: number;
  unitTeammatesAffected: number;
  unitMoraleDelta: number;
  chemistryDelta: number;
  hcAlignmentDelta: number;
  summaryNote: string;
}

/**
 * Applies role-weighted negotiation fallout or goodwill through the locker-room social web:
 * - Depth/Fringe players (<78 OVR, non-captain): strictly isolated to that individual (0% team chemistry nuke).
 * - Captains, 88+ OVR Stars & Popular Coordinators: ripples across their unit & team chemistry.
 * - Automatically applies the "Winning Cures All" dampener/amplifier based on streak & record.
 */
export function applySocialWebNegotiationRipple(
  state: LeagueState,
  params: {
    target: RpgNpcTarget;
    sentiment: 'POSITIVE' | 'NEGATIVE';
    magnitude?: number; // 1 = standard, 1.5 = severe clash/lowball
    reasonLabel?: string;
  }
): SocialWebRippleOutcome {
  const { tier, unit, displayRole } = classifySocialWebTier(state, params.target);
  const winningValve = computeWinningCuresAllValve(state);
  const mag = params.magnitude ?? 1.0;

  let individualMoraleDelta = 0;
  let unitMoraleDelta = 0;
  let chemistryDelta = 0;
  let hcAlignmentDelta = 0;

  if (params.sentiment === 'NEGATIVE') {
    const damp = winningValve.negativeMoraleDampener;
    if (tier === 'DEPTH_FRINGE') {
      // Strictly isolated to the individual — depth players cannot nuke locker-room chemistry
      individualMoraleDelta = -Math.max(2, Math.round(8 * mag * damp));
      unitMoraleDelta = 0;
      chemistryDelta = 0;
      hcAlignmentDelta = 0;
    } else if (tier === 'CORE_STARTER') {
      individualMoraleDelta = -Math.max(4, Math.round(10 * mag * damp));
      unitMoraleDelta = -Math.max(1, Math.round(2 * mag * damp));
      chemistryDelta = -Math.max(1, Math.round(2 * mag * damp));
      hcAlignmentDelta = 0;
    } else if (tier === 'CAPTAIN_OR_STAR') {
      // Captains & 88+ OVR stars ripple directly into their unit and locker room chemistry
      individualMoraleDelta = -Math.max(6, Math.round(14 * mag * damp));
      unitMoraleDelta = -Math.max(2, Math.round(5 * mag * damp));
      chemistryDelta = -Math.max(3, Math.round(6 * mag * damp));
      hcAlignmentDelta = -Math.max(1, Math.round(3 * mag * damp));
    } else if (tier === 'STAFF_LEADER') {
      individualMoraleDelta = 0;
      unitMoraleDelta = unit ? -Math.max(2, Math.round(4 * mag * damp)) : 0;
      chemistryDelta = -Math.max(2, Math.round(5 * mag * damp));
      hcAlignmentDelta = -Math.max(3, Math.round(6 * mag * damp));
    } else {
      individualMoraleDelta = 0;
      unitMoraleDelta = 0;
      chemistryDelta = 0;
      hcAlignmentDelta = -Math.max(1, Math.round(2 * mag * damp));
    }
  } else {
    if (tier === 'DEPTH_FRINGE') {
      individualMoraleDelta = Math.round(8 * mag);
      unitMoraleDelta = 0;
      chemistryDelta = 0;
    } else if (tier === 'CAPTAIN_OR_STAR') {
      individualMoraleDelta = Math.round(10 * mag);
      unitMoraleDelta = Math.round(3 * mag);
      chemistryDelta = Math.round(4 * mag);
      hcAlignmentDelta = Math.round(2 * mag);
    } else if (tier === 'STAFF_LEADER') {
      unitMoraleDelta = unit ? Math.round(2 * mag) : 0;
      chemistryDelta = Math.round(3 * mag);
      hcAlignmentDelta = Math.round(4 * mag);
    } else {
      individualMoraleDelta = Math.round(8 * mag);
      unitMoraleDelta = Math.round(1 * mag);
      chemistryDelta = Math.round(2 * mag);
    }
  }

  let unitTeammatesAffected = 0;
  const nextRoster = (state.roster || []).map((p) => {
    if (params.target.entityType === 'PLAYER' && p.id === params.target.entityId) {
      return { ...p, morale: clampInt((p.morale ?? 75) + individualMoraleDelta, 10, 99) };
    }
    if (unit && unitMoraleDelta !== 0 && p.unit === unit) {
      unitTeammatesAffected += 1;
      return { ...p, morale: clampInt((p.morale ?? 75) + unitMoraleDelta, 10, 99) };
    }
    return p;
  });

  const nextStaff =
    hcAlignmentDelta !== 0
      ? (state.staff || []).map((s) =>
          s.id === 'hc' || s.id === params.target.entityId
            ? { ...s, ownerRelationship: clampInt((s.ownerRelationship ?? 50) + hcAlignmentDelta * 2, -100, 100) }
            : s
        )
      : state.staff;

  const nextChemistry = clampInt((state.lockerRoomChemistry ?? 76) + chemistryDelta, 5, 99);
  const ledger = ensureRippleLedger(state);

  const summaryNote =
    tier === 'DEPTH_FRINGE'
      ? `${displayRole} reaction stayed isolated (${individualMoraleDelta >= 0 ? '+' : ''}${individualMoraleDelta} Morale · 0% Team Chemistry impact).`
      : unitTeammatesAffected > 0
      ? `${displayRole} reaction rippled across ${unit} unit (${unitTeammatesAffected} teammates ${unitMoraleDelta >= 0 ? '+' : ''}${unitMoraleDelta} Morale, ${chemistryDelta >= 0 ? '+' : ''}${chemistryDelta}% Chemistry).`
      : `${displayRole} outcome shifted leadership alignment (${hcAlignmentDelta >= 0 ? '+' : ''}${hcAlignmentDelta} HC Alignment, ${chemistryDelta >= 0 ? '+' : ''}${chemistryDelta}% Chemistry).`;

  const rippleEntry = {
    id: `rip_sw_${state.seasonYear}_${state.week}_${Date.now().toString(36)}`,
    week: state.week,
    eventType: 'OWNER_RPG_NEGOTIATION' as const,
    label: params.reasonLabel || `${displayRole} Meeting`,
    reasonTag: summaryNote,
    deltas: {
      playerMorale: individualMoraleDelta || undefined,
      teamChemistry: chemistryDelta || undefined,
      coachAlignment: hcAlignmentDelta || undefined,
    },
    receiptLine: summaryNote,
  };

  return {
    nextState: {
      ...state,
      roster: nextRoster,
      staff: nextStaff,
      lockerRoomChemistry: nextChemistry,
      worldRippleLedger: {
        ...ledger,
        recentRipples: [rippleEntry, ...ledger.recentRipples].slice(0, 5),
        lastMeterReasons: {
          ...ledger.lastMeterReasons,
          ...(chemistryDelta !== 0
            ? {
                teamChemistry: `${chemistryDelta > 0 ? '+' : ''}${chemistryDelta}%: ${params.reasonLabel || displayRole}`,
              }
            : {}),
        },
      },
    },
    tier,
    individualMoraleDelta,
    unitTeammatesAffected,
    unitMoraleDelta,
    chemistryDelta,
    hcAlignmentDelta,
    summaryNote,
  };
}

// ============================================================================
// 4. CASH DIMINISHING RETURNS & "WINNING CURES ALL" MORALE VALVE
// ============================================================================

export interface CashDiminishingResult {
  multiplier: number; // 1.0, 0.6, 0.35, 0.15
  priorPayoutsIn4Weeks: number;
  losingSeasonCapActive: boolean;
  maxApprovalCap: number; // 99 normally, 82 during a losing season for pure cash hospitality
  note: string | null;
}

/**
 * Evaluates diminishing returns on repeated cash hospitality/perks within a rolling 4-week window
 * so players cannot brute-force 99% Mayor Approval or Chemistry with cash alone during a losing skid.
 */
export function computeCashPayoutDiminishingMultiplier(
  state: LeagueState,
  category: RecentCashPayoutRecord['category']
): CashDiminishingResult {
  const ledger = ensureRippleLedger(state);
  const windowPayouts = (ledger.recentCashPayoutWeeks || []).filter(
    (rec) => state.week - rec.week < 4 && rec.week <= state.week
  );
  const sameCategoryCount = windowPayouts.filter((r) => r.category === category).length;
  const totalRecentCount = windowPayouts.length;
  const priorPayoutsIn4Weeks = Math.max(sameCategoryCount, Math.floor(totalRecentCount * 0.75));

  const multiplier =
    priorPayoutsIn4Weeks === 0
      ? 1.0
      : priorPayoutsIn4Weeks === 1
      ? 0.6
      : priorPayoutsIn4Weeks === 2
      ? 0.35
      : 0.15;

  const userTeam = (state.owners || []).find((o) => o.id === state.userTeamId);
  const losingSeasonCapActive = Boolean(
    userTeam && userTeam.losses >= 3 && userTeam.losses > userTeam.wins
  );
  const maxApprovalCap = losingSeasonCapActive ? 82 : 99;

  const note =
    priorPayoutsIn4Weeks >= 1
      ? `Cash impact softened (${Math.round(multiplier * 100)}% effect after ${priorPayoutsIn4Weeks} recent payout${priorPayoutsIn4Weeks > 1 ? 's' : ''}).`
      : null;

  return {
    multiplier,
    priorPayoutsIn4Weeks,
    losingSeasonCapActive,
    maxApprovalCap,
    note,
  };
}

export function recordCashPayoutForDiminishingReturns(
  state: LeagueState,
  category: RecentCashPayoutRecord['category']
): LeagueState {
  const ledger = ensureRippleLedger(state);
  const pruned = (ledger.recentCashPayoutWeeks || []).filter(
    (rec) => state.week - rec.week < 4 && rec.week <= state.week
  );
  const nextPayouts = [...pruned, { week: state.week, category }].slice(-12);
  return {
    ...state,
    worldRippleLedger: {
      ...ledger,
      recentCashPayoutWeeks: nextPayouts,
    },
  };
}

export interface WinningCuresAllValve {
  tier: 'SURGING' | 'STEADY' | 'SPIRAL';
  winStreak: number;
  negativeMoraleDampener: number; // 0.45 when surging (3+ streak), 1.0 steady, 1.45 in spiral
  passiveMoraleHeal: number; // +2 surging, 0 steady, -2 spiral
  mediaHeatShift: number; // -3 surging, 0 steady, +5 spiral
  label: string;
}

/**
 * "Winning Cures All" Valve:
 * - 3+ game win streaks or strong playoff contention absorb 55% of minor locker-room friction.
 * - 3+ game losing skids or 3-14 spirals amplify morale friction (+45%) and media heat.
 */
export function computeWinningCuresAllValve(state: LeagueState): WinningCuresAllValve {
  const userTeam = (state.owners || []).find((o) => o.id === state.userTeamId);
  const streak = userTeam?.streak ?? 0;
  const wins = userTeam?.wins ?? 0;
  const losses = userTeam?.losses ?? 0;

  if (streak >= 3 || (wins >= 8 && wins >= losses + 4)) {
    return {
      tier: 'SURGING',
      winStreak: Math.max(0, streak),
      negativeMoraleDampener: 0.45,
      passiveMoraleHeal: 2,
      mediaHeatShift: -3,
      label: streak >= 3 ? `${streak}-Game Win Streak Momentum` : 'Playoff Contender Momentum',
    };
  }

  if (streak <= -3 || (losses >= 6 && losses >= wins + 5)) {
    return {
      tier: 'SPIRAL',
      winStreak: 0,
      negativeMoraleDampener: 1.45,
      passiveMoraleHeal: -2,
      mediaHeatShift: 5,
      label: streak <= -3 ? `${Math.abs(streak)}-Game Skid Pressure` : 'Losing Spiral Pressure',
    };
  }

  return {
    tier: 'STEADY',
    winStreak: Math.max(0, streak),
    negativeMoraleDampener: 1.0,
    passiveMoraleHeal: 0,
    mediaHeatShift: 0,
    label: 'Steady Locker Room Pulse',
  };
}
