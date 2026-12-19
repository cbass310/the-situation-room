import {
  CivicDisruptionResolutionPath,
  InboxMessage,
  LeagueState,
  ScheduledGame,
  WorldEventType,
  WorldRippleDeltaSummary,
  WorldRippleEntry,
  WorldRippleLedgerState,
} from './types';
import {
  buildInitialStadiumMasterPlan,
  reconcileMasterFranchiseLedger,
} from './engine';
import {
  computeCashPayoutDiminishingMultiplier,
  computeWinningCuresAllValve,
  decayReputationScarsOnWeekAdvance,
  evaluateExpiredPromisesForScars,
} from './rpgBalanceEngine';

const clampMeter = (v: number, lo = 5, hi = 99) =>
  Math.max(lo, Math.min(hi, Math.round(v)));

const clampRange = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Math.round(v)));

const round2 = (v: number) => Math.round(v * 100) / 100;

export function buildInitialWorldRippleLedger(): WorldRippleLedgerState {
  return {
    recentRipples: [],
    jerseyHypeMult: 1.0,
    jerseyHypeWeeksLeft: 0,
    mediaHeat: 42,
    unresolvedClashPenaltyOvr: 0,
    reputationScars: [],
    recentCashPayoutWeeks: [],
    lastMeterReasons: {},
  };
}

/**
 * Canonical dynamic Coach Alignment percentage (5% - 99%, never hard-coded 100%).
 */
export function computeCoachAlignmentPct(state: LeagueState): number {
  const hc = state.staff.find((s) => s.id === 'hc' || s.role === 'Head Coach');
  const oc = state.staff.find((s) => s.id === 'oc' || s.role === 'Offensive Coordinator');
  const dc = state.staff.find((s) => s.id === 'dc' || s.role === 'Defensive Coordinator');
  const raw = Math.round(
    50 +
      ((hc?.ownerRelationship ?? 40) +
        (oc?.ownerRelationship ?? 40) +
        (dc?.ownerRelationship ?? 40)) /
        6
  );
  return clampMeter(raw, 5, 99);
}

export function formatRippleReceiptLine(deltas: WorldRippleDeltaSummary): string {
  const parts: string[] = [];
  if (deltas.cashDeltaM) {
    parts.push(
      `${deltas.cashDeltaM > 0 ? '+' : '-'}$${Math.abs(deltas.cashDeltaM).toFixed(2)}M Cash`
    );
  }
  if (deltas.simEdgePct) {
    parts.push(`${deltas.simEdgePct > 0 ? '+' : ''}${deltas.simEdgePct}% 2nd-Half Edge`);
  }
  if (deltas.fanPulse) {
    parts.push(`${deltas.fanPulse > 0 ? '+' : ''}${deltas.fanPulse}% Fan Pulse`);
  }
  if (deltas.teamChemistry) {
    parts.push(`${deltas.teamChemistry > 0 ? '+' : ''}${deltas.teamChemistry}% Chemistry`);
  }
  if (deltas.playerMorale) {
    parts.push(`${deltas.playerMorale > 0 ? '+' : ''}${deltas.playerMorale} Morale`);
  }
  if (deltas.coachAlignment) {
    parts.push(`${deltas.coachAlignment > 0 ? '+' : ''}${deltas.coachAlignment} HC Alignment`);
  }
  if (deltas.ownerApproval) {
    parts.push(`${deltas.ownerApproval > 0 ? '+' : ''}${deltas.ownerApproval} Owner Approval`);
  }
  if (deltas.mayorApproval) {
    parts.push(`${deltas.mayorApproval > 0 ? '+' : ''}${deltas.mayorApproval}% Mayor Rel`);
  }
  if (deltas.jerseyHypeMult && deltas.jerseyHypeMult > 0) {
    parts.push(`+${Math.round(deltas.jerseyHypeMult * 100)}% Jersey Hype`);
  }
  if (deltas.mediaHeat) {
    parts.push(`${deltas.mediaHeat > 0 ? '+' : ''}${deltas.mediaHeat} Media Heat`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Momentum logged';
}

export interface DispatchWorldEventInput {
  type: WorldEventType;
  label: string;
  reasonTag: string;
  deltas: WorldRippleDeltaSummary;
  targetPlayerId?: string;
  targetPlayerMoraleBonus?: number;
  headline?: string;
  jerseyHypeWeeks?: number;
  skipReconcile?: boolean;
  setUnresolvedClashPenaltyOvr?: number;
}

export interface DispatchWorldEventResult {
  nextState: LeagueState;
  entry: WorldRippleEntry;
  receiptLine: string;
  hcFrictionTriggered: boolean;
}

/**
 * BOOK VII CENTRAL BUS (`dispatchWorldEvent`):
 * Translates any gameplay action or matchday outcome into deterministic multi-layered deltas
 * across Owner/Boardroom, Coaching/Front Office, Roster/Locker Room, and Fans/Media.
 * Maintains a lean 5-item rolling `recentRipples` buffer and clamps all live meters [5..99].
 */
export function dispatchWorldEvent(
  state: LeagueState,
  input: DispatchWorldEventInput
): DispatchWorldEventResult {
  const prevLedger = state.worldRippleLedger || buildInitialWorldRippleLedger();
  const d = input.deltas || {};

  // Guard aggressive ticket hike spam (at most once per week)
  if (
    input.type === 'FRONT_OFFICE_TICKET_PRICING' &&
    prevLedger.lastTicketHikeRippleWeek === state.week
  ) {
    const noopEntry: WorldRippleEntry = {
      id: `rip_noop_${state.week}`,
      week: state.week,
      eventType: input.type,
      label: input.label,
      reasonTag: input.reasonTag,
      deltas: {},
      receiptLine: 'Ticket pricing elasticity updated',
    };
    return { nextState: state, entry: noopEntry, receiptLine: noopEntry.receiptLine, hcFrictionTriggered: false };
  }

  // 1. Cash mutation (1:1 Master Ledger safe) + v7.4.7 Diminishing Returns on repeated cash payouts
  const effectiveCashDelta =
    d.cashDeltaM && d.cashDeltaM < 0 && state.liquidCash + d.cashDeltaM < 0
      ? 0
      : d.cashDeltaM || 0;
  const nextCash = round2(state.liquidCash + effectiveCashDelta);

  const isCashHospitalityOrPerk =
    effectiveCashDelta < 0 &&
    (input.type === 'GAMECAST_VIP_SUITE_ACTION' ||
      input.type === 'OWNER_RPG_NEGOTIATION' ||
      input.type === 'CIVIC_DISRUPTION_RULING');
  const payoutCategory: 'HOSPITALITY' | 'PERK' | 'CIVIC_GRANT' | 'BONUS' =
    input.type === 'CIVIC_DISRUPTION_RULING' || (d.mayorApproval || 0) > 0
      ? 'CIVIC_GRANT'
      : input.type === 'OWNER_RPG_NEGOTIATION'
      ? 'BONUS'
      : 'HOSPITALITY';

  const cashDim = isCashHospitalityOrPerk
    ? computeCashPayoutDiminishingMultiplier(state, payoutCategory)
    : null;
  const winningValve = computeWinningCuresAllValve(state);

  const scalePositiveCashGain = (delta: number | undefined): number => {
    if (!delta) return 0;
    if (delta > 0 && cashDim) {
      return Math.max(1, Math.round(delta * cashDim.multiplier));
    }
    return delta;
  };
  const scaleMoraleDelta = (delta: number | undefined): number => {
    if (!delta) return 0;
    if (delta < 0 && input.type !== 'POSTGAME_MATCH_RESULT') {
      return -Math.max(1, Math.round(Math.abs(delta) * winningValve.negativeMoraleDampener));
    }
    return delta;
  };

  const effFanDelta = scalePositiveCashGain(d.fanPulse);
  const effOwnerDelta = scalePositiveCashGain(d.ownerApproval);
  const effChemDelta =
    (d.teamChemistry || 0) > 0
      ? scalePositiveCashGain(d.teamChemistry)
      : scaleMoraleDelta(d.teamChemistry);
  const effMayorDelta = scalePositiveCashGain(d.mayorApproval);
  const effPlayerMoraleDelta = scaleMoraleDelta(d.playerMorale);

  const cashMaxCap = cashDim ? cashDim.maxApprovalCap : 99;
  const chemHiCap = (effChemDelta > 0 && cashDim) ? Math.max(state.lockerRoomChemistry ?? 76, cashMaxCap) : 99;
  const mayorHiCap = (effMayorDelta > 0 && cashDim) ? Math.max(state.cityHall?.mayorApproval ?? 65, cashMaxCap) : 99;

  // 2. Pillar Deltas (all meters strictly dynamic [5..99], never locked at static 100%)
  const nextFanMorale = clampMeter((state.fanMorale ?? 72) + effFanDelta, 5, 99);
  const nextOwnerApproval = clampMeter(
    (state.commishApproval ?? 74) + effOwnerDelta,
    5,
    99
  );
  const nextChemistry = clampMeter(
    (state.lockerRoomChemistry ?? 76) + effChemDelta,
    5,
    chemHiCap
  );
  const nextMayorApproval = clampMeter(
    (state.cityHall?.mayorApproval ?? 65) + effMayorDelta,
    5,
    mayorHiCap
  );
  const nextMediaHeat = clampMeter((prevLedger.mediaHeat ?? 42) + (d.mediaHeat || 0), 5, 99);

  // 3. Coaching & Front Office pillar (HC Alignment moves HC ownerRelationship directly; scale x2 so -6 HC Alignment visibly moves the 50+(hc+oc+dc)/6 gauge!)
  const coachRelDelta = d.coachAlignment ? Math.round(d.coachAlignment * 2.2) : 0;
  const nextStaff =
    coachRelDelta !== 0
      ? state.staff.map((s) => {
          if (s.id === 'hc' || s.role === 'Head Coach') {
            return {
              ...s,
              ownerRelationship: clampRange((s.ownerRelationship ?? 60) + coachRelDelta, -95, 98),
            };
          }
          if (s.id === 'oc' || s.id === 'dc') {
            return {
              ...s,
              ownerRelationship: clampRange(
                (s.ownerRelationship ?? 55) + Math.round(coachRelDelta * 0.45),
                -95,
                98
              ),
            };
          }
          return s;
        })
      : state.staff;

  // 4. Roster & Locker Room morale pillar (team-wide + optional individual star breakout surge)
  const nextRoster =
    (effPlayerMoraleDelta && effPlayerMoraleDelta !== 0) ||
    (input.targetPlayerId && input.targetPlayerMoraleBonus)
      ? state.roster.map((p) => {
          let delta = effPlayerMoraleDelta || 0;
          if (input.targetPlayerId && p.id === input.targetPlayerId && input.targetPlayerMoraleBonus) {
            delta += input.targetPlayerMoraleBonus;
          }
          if (delta === 0) return p;
          return {
            ...p,
            morale: clampMeter((p.morale ?? 75) + delta, 5, 99),
          };
        })
      : state.roster;

  // 5. Five-Way Approval sync (dynamic [5..99])
  const prevFive = state.fiveWayApproval || {
    ownerTrust: 78,
    lockerRoomApproval: 80,
    coachingStaffApproval: 78,
    mediaApproval: 74,
    fanPulse: 76,
  };
  const nextCoachAlignPct = computeCoachAlignmentPct({ ...state, staff: nextStaff });
  const nextFiveWay = {
    ownerTrust: clampMeter(nextOwnerApproval, 5, 99),
    lockerRoomApproval: clampMeter(nextChemistry, 5, 99),
    coachingStaffApproval: clampMeter(nextCoachAlignPct, 5, 99),
    mediaApproval: clampMeter(
      prevFive.mediaApproval - Math.round((d.mediaHeat || 0) * 0.5) + Math.round((d.fanPulse || 0) * 0.3),
      5,
      99
    ),
    fanPulse: nextFanMorale,
  };

  // 6. Jersey Hype Multiplier (1.00 - 1.35)
  const nextJerseyHypeMult = d.jerseyHypeMult
    ? round2(Math.max(1.0, Math.min(1.35, (prevLedger.jerseyHypeMult || 1.0) + d.jerseyHypeMult)))
    : prevLedger.jerseyHypeMult || 1.0;
  const nextJerseyHypeWeeks =
    d.jerseyHypeMult && d.jerseyHypeMult > 0
      ? Math.max(prevLedger.jerseyHypeWeeksLeft || 0, input.jerseyHypeWeeks ?? 2)
      : prevLedger.jerseyHypeWeeksLeft || 0;

  // 7. Build lean rolling 5-item ripple entry + receipt line
  const receiptLine = formatRippleReceiptLine({
    ...d,
    cashDeltaM: effectiveCashDelta || undefined,
  });
  const entry: WorldRippleEntry = {
    id: `rip_${state.seasonYear}_w${state.week}_${input.type}_${Date.now().toString(36).slice(-4)}`,
    week: state.week,
    eventType: input.type,
    label: input.label,
    reasonTag: input.reasonTag,
    deltas: {
      ...d,
      cashDeltaM: effectiveCashDelta || undefined,
    },
    receiptLine,
  };

  const nextLastReasons = { ...(prevLedger.lastMeterReasons || {}) };
  if (d.fanPulse) {
    nextLastReasons.fanPulse = `${d.fanPulse > 0 ? '+' : ''}${d.fanPulse}%: ${input.reasonTag}`;
  }
  if (d.ownerApproval || d.mayorApproval) {
    const val = d.ownerApproval ?? d.mayorApproval ?? 0;
    nextLastReasons.ownerApproval = `${val > 0 ? '+' : ''}${val}%: ${input.reasonTag}`;
  }
  if (d.coachAlignment) {
    nextLastReasons.coachAlignment = `${d.coachAlignment > 0 ? '+' : ''}${d.coachAlignment}%: ${input.reasonTag}`;
  }
  if (d.teamChemistry || d.playerMorale) {
    const val = d.teamChemistry ?? d.playerMorale ?? 0;
    nextLastReasons.teamChemistry = `${val > 0 ? '+' : ''}${val}%: ${input.reasonTag}`;
  }

  const prunedCashPayouts = (prevLedger.recentCashPayoutWeeks || []).filter(
    (rec) => state.week - rec.week < 4 && rec.week <= state.week
  );
  const nextCashPayoutWeeks = isCashHospitalityOrPerk
    ? [...prunedCashPayouts, { week: state.week, category: payoutCategory }].slice(-12)
    : prunedCashPayouts;

  const nextWorldRippleLedger: WorldRippleLedgerState = {
    recentRipples: [entry, ...(prevLedger.recentRipples || [])].slice(0, 5),
    jerseyHypeMult: nextJerseyHypeMult,
    jerseyHypeWeeksLeft: nextJerseyHypeWeeks,
    mediaHeat: nextMediaHeat,
    unresolvedClashPenaltyOvr:
      input.setUnresolvedClashPenaltyOvr !== undefined
        ? input.setUnresolvedClashPenaltyOvr
        : prevLedger.unresolvedClashPenaltyOvr || 0,
    lastTicketHikeRippleWeek:
      input.type === 'FRONT_OFFICE_TICKET_PRICING'
        ? state.week
        : prevLedger.lastTicketHikeRippleWeek,
    reputationScars: (prevLedger.reputationScars || []).slice(0, 4),
    recentCashPayoutWeeks: nextCashPayoutWeeks,
    lastMeterReasons: nextLastReasons,
  };

  // 8. Automatic Beat-Writer Ripple + Monday Inbox Memo when Owner Intervention pushes HC Alignment < 65%
  let hcFrictionTriggered = false;
  let nextTicker = state.ticker || [];
  let nextInbox = state.inbox || [];
  const hcStaff = nextStaff.find((s) => s.id === 'hc' || s.role === 'Head Coach');
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  if (input.headline) {
    nextTicker = [input.headline, ...nextTicker.filter((t) => t !== input.headline)].slice(0, 20);
  }

  const isOwnerMeddleEvent =
    input.type === 'GAMECAST_TUNNEL_VISIT' ||
    input.type === 'GAMECAST_RED_PHONE_OVERRIDE' ||
    input.type === 'GAMECAST_VIP_SUITE_ACTION';

  if (isOwnerMeddleEvent && (d.coachAlignment || 0) < 0 && nextCoachAlignPct < 65) {
    const frictionMailId = `mail_book7_hc_friction_y${state.seasonYear}_w${state.week}`;
    const alreadySent = nextInbox.some((m) => m.id === frictionMailId);
    if (!alreadySent) {
      hcFrictionTriggered = true;
      const beatHeadline = `BEAT WIRE (${userTeam?.abbr || 'NFU'}): Sources say HC ${
        hcStaff?.name || 'Head Coach'
      } bristled at Ownership's matchday sideline/tunnel intervention (Coach Alignment dropped to ${nextCoachAlignPct}%).`;
      nextTicker = [beatHeadline, ...nextTicker].slice(0, 20);
      const mondayMemo: InboxMessage = {
        id: frictionMailId,
        week: state.week,
        sender: hcStaff?.name || 'Head Coach',
        role: `Head Coach, ${userTeam?.city || ''} ${userTeam?.name || ''}`.trim(),
        category: 'Action Required',
        subject: `Monday Headset Debrief: Boundaries Between Suite & Sideline (${nextCoachAlignPct}% Alignment)`,
        body: `Boss — I respect your passion in the building, but descending into the tunnel or overriding calls on the Red Phone undercuts my staff's voice in front of the 53-man locker room. Let's align on clear football-ops boundaries before next Sunday's gameplan install.`,
        read: false,
        resolved: false,
        choices: [
          {
            id: 'book7_hc_apologize_align',
            label: 'Back Head Coach Publicly (+8 HC Alignment, +3% Chemistry)',
            cashDelta: 0,
            moraleDelta: 2,
          },
          {
            id: 'book7_hc_assert_owner_box',
            label: 'Stand Firm — I Own the Building (-4 HC Alignment, +3% Fan Pulse)',
            cashDelta: 0,
            moraleDelta: 3,
          },
        ],
      };
      nextInbox = [mondayMemo, ...nextInbox].slice(0, 45);
    }
  }

  const mutated: LeagueState = {
    ...state,
    liquidCash: nextCash,
    fanMorale: nextFanMorale,
    commishApproval: nextOwnerApproval,
    lockerRoomChemistry: nextChemistry,
    fiveWayApproval: nextFiveWay,
    cityHall: {
      ...state.cityHall,
      mayorApproval: nextMayorApproval,
    },
    staff: nextStaff,
    roster: nextRoster,
    ticker: nextTicker,
    inbox: nextInbox,
    worldRippleLedger: nextWorldRippleLedger,
    lastMasterLedgerTxSummary: `Book VII (${input.label}): ${receiptLine}`,
  };

  return {
    nextState: input.skipReconcile ? mutated : reconcileMasterFranchiseLedger(mutated),
    entry,
    receiptLine,
    hcFrictionTriggered,
  };
}

/**
 * Automatically evaluates completed match results, individual 3-4+ TD star breakouts,
 * multi-turnover meltdowns, ticket friction, and unresolved locker room clashes,
 * dispatching Book VII ripples & decaying prior jersey hype cleanly.
 */
export function evaluateAndDispatchPostGameRipples(
  state: LeagueState,
  game: ScheduledGame | null,
  userIsHome: boolean,
  opts?: { skipReconcile?: boolean }
): LeagueState {
  let working = state;

  // 1. Decay prior Jersey Hype window week-by-week before adding fresh spikes
  const prevLedger = working.worldRippleLedger || buildInitialWorldRippleLedger();
  if ((prevLedger.jerseyHypeWeeksLeft || 0) > 0) {
    const nextWks = Math.max(0, prevLedger.jerseyHypeWeeksLeft - 1);
    working = {
      ...working,
      worldRippleLedger: {
        ...prevLedger,
        jerseyHypeWeeksLeft: nextWks,
        jerseyHypeMult: nextWks === 0 ? 1.0 : round2(Math.max(1.0, (prevLedger.jerseyHypeMult || 1.0) - 0.05)),
      },
    };
  }

  // 2. Check Unresolved Locker Room Clash Neglect (-1.5 OVR timing penalty until resolved!)
  if (working.activeClash && !working.activeClash.resolved) {
    working = dispatchWorldEvent(working, {
      type: 'FRONT_OFFICE_CLASH_NEGLECT',
      label: 'Unresolved Locker Room Clash',
      reasonTag: `Unresolved ${working.activeClash.instigatorName} Clash (-3% Chem, -1.5 OVR Edge)`,
      deltas: {
        teamChemistry: -3,
        playerMorale: -2,
        mediaHeat: 5,
      },
      setUnresolvedClashPenaltyOvr: -1.5,
      skipReconcile: true,
    }).nextState;
  } else if ((working.worldRippleLedger?.unresolvedClashPenaltyOvr || 0) !== 0) {
    working = {
      ...working,
      worldRippleLedger: {
        ...(working.worldRippleLedger || buildInitialWorldRippleLedger()),
        unresolvedClashPenaltyOvr: 0,
      },
    };
  }

  // v7.4.7: Decay active Reputation Scars + evaluate expired unfulfilled promises each week
  working = decayReputationScarsOnWeekAdvance(working);
  working = evaluateExpiredPromisesForScars(working).nextState;

  if (!game || !game.played) {
    return opts?.skipReconcile ? working : reconcileMasterFranchiseLedger(working);
  }

  const userTeam = working.owners.find((o) => o.id === working.userTeamId) || working.owners[0];
  const oppId = userIsHome ? game.awayId : game.homeId;
  const oppTeam = working.owners.find((o) => o.id === oppId);
  const userScore = userIsHome ? game.homeScore : game.awayScore;
  const oppScore = userIsHome ? game.awayScore : game.homeScore;
  const margin = userScore - oppScore;
  const userWon = margin > 0;
  const userLost = margin < 0;
  const wasFavored = Boolean(oppTeam && (userTeam?.ovr || 80) >= (oppTeam.ovr || 80) + 2);
  const wasUnderdog = Boolean(oppTeam && (oppTeam.ovr || 80) >= (userTeam?.ovr || 80) + 2);
  const streak = userTeam?.streak || 0;
  const aggressiveTickets =
    working.pricing.lowerTicket > 140 || working.pricing.clubTicket > 320;
  const ticketFrictionDelta = userIsHome && aggressiveTickets ? -1 : 0;

  // 3. Match Result Ripple (Wins / Losses, Home vs. Road, Favored Upset, Streaks, Ticket Friction)
  const reasons: string[] = [];
  let fanPulseDelta = 0;
  let ownerApprovalDelta = 0;
  let teamChemDelta = 0;
  let playerMoraleDelta = 0;
  let mediaHeatDelta = 0;
  let jerseySpike = 0;

  if (userLost) {
    if (userIsHome) {
      const baseHomeLoss = wasFavored ? -6 : -5;
      fanPulseDelta += baseHomeLoss;
      reasons.push(wasFavored ? `Favored Home Loss (${baseHomeLoss}%)` : `Home Loss (${baseHomeLoss}%)`);
      if (streak <= -2) {
        fanPulseDelta -= 2;
        reasons.push(`Losing Streak (-2%)`);
      }
      if (ticketFrictionDelta < 0) {
        fanPulseDelta += ticketFrictionDelta;
        reasons.push(`Ticket Friction (${ticketFrictionDelta}%)`);
      }
      ownerApprovalDelta = wasFavored ? -3 : -2;
      teamChemDelta = -2;
      playerMoraleDelta = -3;
      mediaHeatDelta = wasFavored ? 8 : 6;
    } else {
      const baseRoadLoss = margin <= -14 ? -4 : -2;
      fanPulseDelta += baseRoadLoss;
      reasons.push(margin <= -14 ? `Road Blowout Loss (${baseRoadLoss}%)` : `Road Loss (${baseRoadLoss}%)`);
      if (streak <= -2) {
        fanPulseDelta -= 2;
        reasons.push(`Losing Streak (-2%)`);
      }
      ownerApprovalDelta = -1;
      teamChemDelta = -1;
      playerMoraleDelta = -2;
      mediaHeatDelta = 4;
    }
    fanPulseDelta = Math.max(-8, fanPulseDelta);
  } else if (userWon) {
    if (!userIsHome && wasUnderdog) {
      fanPulseDelta += 6;
      reasons.push(`Road Upset Win (+6%)`);
      ownerApprovalDelta = 3;
      teamChemDelta = 4;
      playerMoraleDelta = 4;
      mediaHeatDelta = -5;
      jerseySpike = 0.08;
    } else if (margin >= 14) {
      fanPulseDelta += 5;
      reasons.push(`Statement Win (+5%)`);
      ownerApprovalDelta = 3;
      teamChemDelta = 3;
      playerMoraleDelta = 3;
      mediaHeatDelta = -4;
      jerseySpike = 0.06;
    } else {
      fanPulseDelta += 3;
      reasons.push(userIsHome ? `Home Victory (+3%)` : `Road Victory (+3%)`);
      ownerApprovalDelta = 2;
      teamChemDelta = 2;
      playerMoraleDelta = 2;
      mediaHeatDelta = -3;
    }
    if (streak >= 3) {
      fanPulseDelta += 1;
      reasons.push(`${streak}-Gm Win Streak (+1%)`);
      jerseySpike = round2(jerseySpike + 0.05);
    }
    if (ticketFrictionDelta < 0) {
      fanPulseDelta += ticketFrictionDelta;
      reasons.push(`Ticket Friction (${ticketFrictionDelta}%)`);
    }
  } else {
    fanPulseDelta = 0;
    reasons.push('OT Draw (0%)');
  }

  working = dispatchWorldEvent(working, {
    type: 'POSTGAME_MATCH_RESULT',
    label: `Week ${game.week} ${userWon ? 'Win' : userLost ? 'Loss' : 'Tie'} ${userIsHome ? 'vs' : '@'} ${oppTeam?.abbr || 'OPP'} (${userScore}-${oppScore})`,
    reasonTag: reasons.join(', '),
    deltas: {
      fanPulse: fanPulseDelta,
      ownerApproval: ownerApprovalDelta,
      teamChemistry: teamChemDelta,
      playerMorale: playerMoraleDelta,
      mediaHeat: mediaHeatDelta,
      jerseyHypeMult: jerseySpike > 0 ? jerseySpike : undefined,
    },
    jerseyHypeWeeks: jerseySpike > 0 ? 2 : 0,
    skipReconcile: true,
  }).nextState;

  // 4. Individual Star Breakout (3-4+ TD performance) OR Multi-Turnover Meltdown
  const ext = game.boxScore?.extended58;
  const userBoxPlayers = ext?.playerBoxScore
    ? userIsHome
      ? ext.playerBoxScore.home
      : ext.playerBoxScore.away
    : null;
  const teamStats = game.boxScore?.teamStats;
  const userTurnovers = teamStats ? (userIsHome ? teamStats.homeTO : teamStats.awayTO) : 0;

  let breakoutName: string | null = null;
  let breakoutPos = 'QB';
  let breakoutTds = 0;
  let breakoutPlayerId: string | undefined;

  if (userBoxPlayers) {
    const qbTop = userBoxPlayers.passing[0];
    if (qbTop && qbTop.td >= 3) {
      breakoutName = qbTop.name;
      breakoutPos = 'QB';
      breakoutTds = qbTop.td;
      breakoutPlayerId = working.roster.find((p) => p.name === qbTop.name)?.id;
    }
    const rbTop = userBoxPlayers.rushing[0];
    if (rbTop && rbTop.td >= 3 && rbTop.td > breakoutTds) {
      breakoutName = rbTop.name;
      breakoutPos = 'RB';
      breakoutTds = rbTop.td;
      breakoutPlayerId = working.roster.find((p) => p.name === rbTop.name)?.id;
    }
    const wrTop = userBoxPlayers.receiving[0];
    if (wrTop && wrTop.td >= 3 && wrTop.td > breakoutTds) {
      breakoutName = wrTop.name;
      breakoutPos = 'WR';
      breakoutTds = wrTop.td;
      breakoutPlayerId = working.roster.find((p) => p.name === wrTop.name)?.id;
    }
  } else if (userWon && userScore >= 34) {
    const qb1 = working.roster
      .filter((p) => p.pos === 'QB')
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (qb1) {
      breakoutName = qb1.name;
      breakoutPos = 'QB';
      breakoutTds = userScore >= 40 ? 4 : 3;
      breakoutPlayerId = qb1.id;
    }
  }

  if (breakoutName && breakoutTds >= 3) {
    const moraleJump = breakoutTds >= 4 ? 15 : 12;
    working = dispatchWorldEvent(working, {
      type: 'POSTGAME_PLAYER_MILESTONE',
      label: `${breakoutPos} ${breakoutName} ${breakoutTds}-TD Breakout!`,
      reasonTag: `${breakoutName} ${breakoutTds}-TD Explosion (+${moraleJump} Morale, +15% Jersey Hype)`,
      deltas: {
        teamChemistry: 3,
        fanPulse: 3,
        mediaHeat: -3,
        jerseyHypeMult: 0.15,
      },
      targetPlayerId: breakoutPlayerId,
      targetPlayerMoraleBonus: moraleJump,
      jerseyHypeWeeks: 2,
      headline: `🔥 BREAKOUT WIRE: ${userTeam?.city || ''} ${breakoutPos} ${breakoutName} erupts for ${breakoutTds} TDs vs ${oppTeam?.abbr || 'OPP'} — Pro Shop jersey demand surges +15%!`,
      skipReconcile: true,
    }).nextState;
  } else if (userTurnovers >= 3 || margin <= -17) {
    working = dispatchWorldEvent(working, {
      type: 'POSTGAME_PLAYER_MILESTONE',
      label:
        userTurnovers >= 3
          ? `Turnover Meltdown (${userTurnovers} TOs)`
          : `Blowout Meltdown (${userScore}-${oppScore})`,
      reasonTag:
        userTurnovers >= 3
          ? `${userTurnovers}-Turnover Collapse (-4% Chem, +9 Media Heat)`
          : `17+ Pt Blowout Loss (-4% Chem, +9 Media Heat)`,
      deltas: {
        teamChemistry: -4,
        fanPulse: -3,
        mediaHeat: 9,
      },
      headline: `🚨 HEAT CHECK: ${userTeam?.city || ''} ${userTeam?.name || ''} reeling after ${
        userTurnovers >= 3 ? `${userTurnovers}-turnover meltdown` : `lopsided ${oppScore}-${userScore} loss`
      } — talk radio lighting up the switchboards!`,
      skipReconcile: true,
    }).nextState;
  }

  return opts?.skipReconcile ? working : reconcileMasterFranchiseLedger(working);
}

// ============================================================================
// v7.4.3: CIVIC DISRUPTION RESOLUTION & SECRET RIVAL CITY MAYOR BACKCHANNEL
// (100% WIRED TO BOOK VII WORLD RIPPLE ENGINE & 6-BOOK MASTER LEDGER)
// ============================================================================

export function resolveCivicDisruptionEvent(
  state: LeagueState,
  path: CivicDisruptionResolutionPath
): {
  nextState: LeagueState;
  toastMsg: string;
  councilYesVotes?: number;
  councilPassed?: boolean;
} {
  const active = state.civicDisruption;
  if (!active || active.resolved) {
    return { nextState: state, toastMsg: 'No active Civic Disruption event to resolve.' };
  }
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const smp = state.stadiumMasterPlan || buildInitialStadiumMasterPlan(userTeam?.city || 'Metro');

  if (path === 'FIGHT_CITY_HALL') {
    const lobbyCost = Math.min(active.lobbyCostM, Math.max(0, round2(state.liquidCash - 5)));
    const nextCouncil = (state.cityHall?.council || []).map((c) => ({
      ...c,
      supportScore: clampRange(c.supportScore + 7, 5, 100),
    }));
    const councilYesVotes = nextCouncil.filter(
      (c) => c.supportScore + Math.round((smp.suburbanLeverageBonusPct || 0) * 0.4) >= 55
    ).length;
    const councilPassed = councilYesVotes >= 4;

    let working: LeagueState = {
      ...state,
      liquidCash: round2(state.liquidCash - lobbyCost),
      cityHall: {
        ...state.cityHall,
        council: nextCouncil,
      },
      stadiumMasterPlan: {
        ...smp,
        leaseNegotiationDeadlock: councilPassed ? smp.leaseNegotiationDeadlock : true,
      },
      civicDisruption: councilPassed
        ? {
            ...active,
            resolved: true,
            resolutionPath: 'FIGHT_CITY_HALL',
            resolutionSummary: `City Council voted ${councilYesVotes}-to-${7 - councilYesVotes} YES to block "${active.title}" (-$${lobbyCost.toFixed(1)}M lobbying spend).`,
          }
        : {
            ...active,
            resolutionSummary: `Emergency Council vote deadlocked ${councilYesVotes}-to-${7 - councilYesVotes} (needed 4/7 YES). Relocation Market unlocked; Privately Fund Rebuild or Emergency Relocation still available.`,
          },
    };

    const rippled = dispatchWorldEvent(working, {
      type: 'CIVIC_DISRUPTION_RULING',
      label: councilPassed
        ? `City Hall Victory (${councilYesVotes}/7 Council Votes)`
        : `City Hall Deadlock (${councilYesVotes}/7 Council Votes)`,
      reasonTag: councilPassed
        ? `Blocked ${active.title} in City Council (+5% Fan Pulse)`
        : `Council failed to block ${active.title} (-4% Fan Pulse, Relocation Unlocked)`,
      deltas: councilPassed
        ? { fanPulse: 5, ownerApproval: 4, mayorApproval: 4, mediaHeat: -4 }
        : { fanPulse: -4, ownerApproval: -3, mayorApproval: -5, mediaHeat: 6 },
      headline: councilPassed
        ? `🏛️ CITY HALL WIN: ${userTeam?.city || ''} Council votes ${councilYesVotes}-${7 - councilYesVotes} to block ${active.title} (-$${lobbyCost.toFixed(1)}M lobbying)!`
        : `⚠️ CITY HALL DEADLOCK: ${userTeam?.city || ''} Council falls short (${councilYesVotes}/7 YES) on ${active.title} — 24-City Relocation Market now UNLOCKED!`,
    }).nextState;

    const toastMsg = councilPassed
      ? `🏛️ City Council voted ${councilYesVotes}/7 YES! Blocked ${active.title} (-$${lobbyCost.toFixed(1)}M cash · +5% Fan Pulse).`
      : `⚠️ City Council deadlocked at ${councilYesVotes}/7 YES (needed 4). Lease deadlock triggered & 24-City Relocation Market UNLOCKED!`;

    return { nextState: rippled, toastMsg, councilYesVotes, councilPassed };
  }

  if (path === 'PRIVATE_REBUILD') {
    const totalCost = active.privateRebuildCostM;
    const cashPay = Math.min(round2(totalCost * 0.35), Math.max(0, round2(state.liquidCash - 15)));
    const debtAdded = round2(Math.max(0, totalCost - cashPay));
    const currentDebt = state.creditDesk?.totalFranchiseDebtM ?? 0;
    const currentBaseline = state.creditDesk?.baselineSyndicateDebtM ?? 120;

    let working: LeagueState = {
      ...state,
      liquidCash: round2(state.liquidCash - cashPay),
      creditDesk: state.creditDesk
        ? {
            ...state.creditDesk,
            baselineSyndicateDebtM: round2(currentBaseline + debtAdded),
            totalFranchiseDebtM: round2(currentDebt + debtAdded),
          }
        : state.creditDesk,
      stadium: {
        ...state.stadium,
        condition: 96,
        stadiumAgeYears: 0,
        leaseYearsRemaining: Math.max(25, state.stadium?.leaseYearsRemaining ?? 10),
      },
      stadiumMasterPlan: {
        ...smp,
        stadiumAgeYears: 0,
        leaseYearsRemaining: Math.max(25, smp.leaseYearsRemaining ?? 10),
        structuralMaxCondition: 100,
        leaseNegotiationDeadlock: false,
      },
      civicDisruption: {
        ...active,
        resolved: true,
        resolutionPath: 'PRIVATE_REBUILD',
        resolutionSummary: `Privately funded $${totalCost}M footprint & rebuild ($${cashPay.toFixed(1)}M Cash + $${debtAdded.toFixed(1)}M Stadium Debt · Venue reset to Age 0, 96% Condition).`,
      },
    };

    const rippled = dispatchWorldEvent(working, {
      type: 'CIVIC_DISRUPTION_RULING',
      label: `Privately Funded Rebuild ($${totalCost}M)`,
      reasonTag: `Secured ${state.stadium?.name || 'stadium'} footprint privately (+8% Fan Pulse)`,
      deltas: { fanPulse: 8, ownerApproval: 6, mayorApproval: 6, mediaHeat: -6 },
      headline: `🏗️ PRIVATE REBUILD: Ownership commits $${totalCost}M ($${cashPay.toFixed(1)}M cash + $${debtAdded.toFixed(1)}M debt) to defeat ${active.title} and modernize ${state.stadium?.name || 'the stadium'}!`,
    }).nextState;

    return {
      nextState: rippled,
      toastMsg: `🏗️ Privately Funded Rebuild committed ($${cashPay.toFixed(1)}M cash + $${debtAdded.toFixed(1)}M debt) — Venue reset to Age 0 & 96% Condition!`,
    };
  }

  // Path 3: EMERGENCY_RELOCATION
  const working: LeagueState = {
    ...state,
    stadiumMasterPlan: {
      ...smp,
      relocationBackchannelUnlocked: true,
      relocationCrossroadsUltimatumActive: true,
      leaseNegotiationDeadlock: true,
    },
    civicDisruption: {
      ...active,
      resolved: true,
      resolutionPath: 'EMERGENCY_RELOCATION',
      resolutionSummary: `Triggered Emergency Relocation due to "${active.title}". 24-City North American Relocation Market is now UNLOCKED.`,
    },
  };

  const rippled = dispatchWorldEvent(working, {
    type: 'CIVIC_DISRUPTION_RULING',
    label: 'Emergency Relocation Triggered',
    reasonTag: `Civic Disruption forced relocation talks (-9% Fan Pulse, -12% Mayor)`,
    deltas: { fanPulse: -9, ownerApproval: -2, mayorApproval: -12, mediaHeat: 14 },
    headline: `✈️ EMERGENCY RELOCATION: Ownership cites "${active.title}" and officially opens the 24-City North American Relocation Market!`,
  }).nextState;

  return {
    nextState: rippled,
    toastMsg: `✈️ Emergency Relocation triggered — 24-City North American Relocation Market is now UNLOCKED!`,
  };
}

export function executeSecretRivalMayorMeeting(
  state: LeagueState,
  forceLeakOutcome?: boolean
): {
  nextState: LeagueState;
  leakedToMedia: boolean;
  toastMsg: string;
} {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const smp = state.stadiumMasterPlan || buildInitialStadiumMasterPlan(userTeam?.city || 'Metro');

  // 45% Media Leak Risk (deterministic hash unless explicitly overridden for testing)
  const seedNum = Number(state.universeSeed) || 41;
  const rollSeed =
    (((state.seasonYear || 2026) * 197 + (state.week || 1) * 53 + seedNum) ^
      (state.cityHall?.mayorApproval || 60)) >>>
    0;
  const leakedToMedia = forceLeakOutcome !== undefined ? forceLeakOutcome : rollSeed % 100 < 45;

  let working: LeagueState = {
    ...state,
    stadiumMasterPlan: {
      ...smp,
      relocationBackchannelUnlocked: true,
      suburbanLeverageBonusPct: Math.min(35, (smp.suburbanLeverageBonusPct || 0) + 10),
    },
  };

  if (leakedToMedia) {
    const leakMsg: InboxMessage = {
      id: `secret_mayor_leak_${state.seasonYear}_w${state.week}_${Date.now()}`,
      sender: 'Beat Desk Breaking Wire',
      role: 'Investigative Reporter',
      category: 'Boardroom',
      subject: `LEAKED: ${userTeam?.city || ''} Owner Spotted in Secret Relocation Talks With Rival City Mayor!`,
      body: `Tail-number flight trackers caught your private jet landing for an off-the-books dinner with a hungry rival city Mayor. Local talk radio is erupting and City Hall is furious—though all 24 North American Relocation Markets are now actively courting your franchise.`,
      week: state.week,
      read: false,
      resolved: true,
      choices: null,
    };
    working = {
      ...working,
      inbox: [leakMsg, ...(working.inbox || [])],
    };
    const rippled = dispatchWorldEvent(working, {
      type: 'RELOCATION_BACKCHANNEL',
      label: 'Secret Rival Mayor Meeting LEAKED!',
      reasonTag: 'Backchannel relocation talks leaked to Beat Desk (-8% Fan Pulse, -10% Mayor)',
      deltas: { fanPulse: -8, mayorApproval: -10, ownerApproval: -4, mediaHeat: 14 },
      headline: `🚨 FLIGHT TRACKER LEAK: ${userTeam?.city || ''} ownership caught meeting secretly with a rival city Mayor — Fan Pulse & City Hall approval plunge!`,
    }).nextState;
    return {
      nextState: rippled,
      leakedToMedia: true,
      toastMsg:
        '🚨 LEAKED TO BEAT DESK! Secret rival Mayor meeting exposed (-8% Fan Pulse · -10% Mayor Approval) — 24-City Relocation Market UNLOCKED!',
    };
  }

  const reconciled = reconcileMasterFranchiseLedger(working);
  return {
    nextState: {
      ...reconciled,
      ticker: [
        `🕶️ BACKCHANNEL: Discreet off-the-record talks with rival city mayors stayed off the beat wire — 24-City Relocation Market unlocked.`,
        ...(reconciled.ticker || []),
      ].slice(0, 60),
    },
    leakedToMedia: false,
    toastMsg:
      '🕶️ Secret Rival City Mayor meeting stayed off the beat wire! 24-City Relocation Market is now UNLOCKED (+10% Leverage).',
  };
}
