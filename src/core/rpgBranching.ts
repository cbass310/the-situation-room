/**
 * Terminal Mogul Core — Layer 4: RPG Branching & Delayed Ripple Engine
 * Pure TypeScript dilemma resolution, token injection, state-gated triggers,
 * and multi-week delayed ripple chains.
 */

export type TokenMap = Record<string, string | number>;

export type ConditionOperator = 'gte' | 'lte' | 'gt' | 'lt' | 'eq';

export interface StatCondition {
  stat: string;
  op: ConditionOperator;
  value: number;
}

export interface FlagCondition {
  flag: string;
  expected: boolean;
}

export interface DilemmaNetworkHeadlines {
  GNN?: string;
  PNN?: string;
  'MS-NOW'?: string;
}

export interface DilemmaChoiceEffect {
  /** Key-value numeric stat deltas applied by the domain adapter. */
  statDeltas: Record<string, number>;
  /** Ripple flags set to true upon selection. */
  setFlags?: string[];
  /** Ripple flags cleared upon selection. */
  clearFlags?: string[];
  /** Delayed follow-up event ID to schedule in the ripple queue. */
  followUpEventId?: string;
  /** Number of weeks until the follow-up event fires. */
  delayWeeks?: number;
  /** Classified ticker line emitted when chosen. */
  tickerMessage?: string;
  /** Optional contrasting 3-network cable headlines emitted upon choosing this option. */
  networkHeadlines?: DilemmaNetworkHeadlines;
  /** Outcome narrative receipt shown after choice resolution. */
  outcomeSummary?: string;
  /** Domain-specific side effect tags (e.g., 'ESCALATE_FLASHPOINT', 'TRIGGER_25TH_VOTE'). */
  actionTags?: string[];
}

export interface DilemmaChoice {
  id: string;
  label: string;
  subtitle: string;
  stance?: 'HAWK' | 'DOVE' | 'INSTITUTIONAL' | 'COVERT' | 'POLITICAL';
  effect: DilemmaChoiceEffect;
}

export type DilemmaUrgency = 'ROUTINE' | 'ELEVATED' | 'CRITICAL' | 'FLASHPOINT';

export interface DilemmaEvent {
  id: string;
  category: string;
  title: string;
  briefing: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  urgency: DilemmaUrgency;
  conditions?: StatCondition[];
  flagConditions?: FlagCondition[];
  unique?: boolean;
  /** Optional flashpoint theater or arc identifier. */
  arcId?: string;
  /** Optional 1..5 escalating stage number inside a flashpoint arc. */
  stage?: number;
  /** If true, this event only enters play via scheduled follow-up ripple. */
  rippleOnly?: boolean;
  /** Optional real-world 1940-2026 DoD historical inspiration label. */
  historicalInspiration?: string;
  /** If true, marks this dilemma as a rare Black Swan wildcard chaos event. */
  isBlackSwan?: boolean;
  /** Optional default 3-network cable headlines for the event. */
  networkHeadlines?: DilemmaNetworkHeadlines;
  choices: DilemmaChoice[];
}

export interface PendingRipple {
  id: string;
  eventId: string;
  triggerWeek: number;
  sourceEventId: string;
  sourceChoiceId: string;
  tokens?: TokenMap;
}

export interface DecisionRecord {
  week: number;
  eventId: string;
  title: string;
  choiceId: string;
  choiceLabel: string;
}

export interface RpgBranchingState {
  flags: Record<string, boolean>;
  triggeredEventIds: string[];
  pendingRipples: PendingRipple[];
  history: DecisionRecord[];
  rippleSeq: number;
}

export function createRpgBranchingState(): RpgBranchingState {
  return {
    flags: {},
    triggeredEventIds: [],
    pendingRipples: [],
    history: [],
    rippleSeq: 1,
  };
}

export function interpolateTokens(template: string, tokens: TokenMap): string {
  return template.replace(/\{([A-Z0-9_]+)\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(tokens, key)) {
      return String(tokens[key]);
    }
    return match;
  });
}

export function hydrateDilemmaEvent(event: DilemmaEvent, tokens: TokenMap): DilemmaEvent {
  const hydrateHeadlines = (h?: DilemmaNetworkHeadlines): DilemmaNetworkHeadlines | undefined => {
    if (!h) return undefined;
    return {
      GNN: h.GNN ? interpolateTokens(h.GNN, tokens) : undefined,
      PNN: h.PNN ? interpolateTokens(h.PNN, tokens) : undefined,
      'MS-NOW': h['MS-NOW'] ? interpolateTokens(h['MS-NOW'], tokens) : undefined,
    };
  };
  return {
    ...event,
    title: interpolateTokens(event.title, tokens),
    briefing: interpolateTokens(event.briefing, tokens),
    speakerName: interpolateTokens(event.speakerName, tokens),
    speakerRole: interpolateTokens(event.speakerRole, tokens),
    networkHeadlines: hydrateHeadlines(event.networkHeadlines),
    choices: event.choices.map((c) => ({
      ...c,
      label: interpolateTokens(c.label, tokens),
      subtitle: interpolateTokens(c.subtitle, tokens),
      effect: {
        ...c.effect,
        tickerMessage: c.effect.tickerMessage
          ? interpolateTokens(c.effect.tickerMessage, tokens)
          : undefined,
        networkHeadlines: hydrateHeadlines(c.effect.networkHeadlines),
        outcomeSummary: c.effect.outcomeSummary
          ? interpolateTokens(c.effect.outcomeSummary, tokens)
          : undefined,
      },
    })),
  };
}

export function checkStatCondition(
  stats: Record<string, number>,
  cond: StatCondition
): boolean {
  const actual = stats[cond.stat] ?? 0;
  switch (cond.op) {
    case 'gte':
      return actual >= cond.value;
    case 'lte':
      return actual <= cond.value;
    case 'gt':
      return actual > cond.value;
    case 'lt':
      return actual < cond.value;
    case 'eq':
      return actual === cond.value;
    default:
      return false;
  }
}

export function isDilemmaEligible(
  event: DilemmaEvent,
  stats: Record<string, number>,
  state: RpgBranchingState
): boolean {
  if (event.rippleOnly) return false;
  if (event.unique !== false && state.triggeredEventIds.includes(event.id)) {
    return false;
  }
  if (event.conditions) {
    for (const cond of event.conditions) {
      if (!checkStatCondition(stats, cond)) return false;
    }
  }
  if (event.flagConditions) {
    for (const fc of event.flagConditions) {
      const val = Boolean(state.flags[fc.flag]);
      if (val !== fc.expected) return false;
    }
  }
  return true;
}

export function selectEligibleDilemmas(
  pool: readonly DilemmaEvent[],
  stats: Record<string, number>,
  state: RpgBranchingState
): DilemmaEvent[] {
  return pool.filter((e) => isDilemmaEligible(e, stats, state));
}

export function countWildcardsInTerm(
  pool: readonly DilemmaEvent[],
  state: RpgBranchingState,
  termStartWeek: number
): number {
  const wildcardIds = new Set(pool.filter((e) => e.isBlackSwan).map((e) => e.id));
  return state.history.filter(
    (rec) => rec.week >= termStartWeek && wildcardIds.has(rec.eventId)
  ).length;
}

export function selectEligibleWildcards(
  pool: readonly DilemmaEvent[],
  stats: Record<string, number>,
  state: RpgBranchingState,
  termStartWeek: number,
  maxPerTerm = 3
): DilemmaEvent[] {
  if (countWildcardsInTerm(pool, state, termStartWeek) >= maxPerTerm) return [];
  return pool.filter((e) => Boolean(e.isBlackSwan) && isDilemmaEligible(e, stats, state));
}

export interface ResolveDilemmaResult {
  nextState: RpgBranchingState;
  choice: DilemmaChoice;
  statDeltas: Record<string, number>;
  actionTags: string[];
  scheduledRipple: PendingRipple | null;
  tickerMessage: string;
  outcomeSummary: string;
}

export function resolveDilemmaChoice(
  state: RpgBranchingState,
  event: DilemmaEvent,
  choiceId: string,
  currentWeek: number,
  tokens: TokenMap = {}
): ResolveDilemmaResult {
  const choice = event.choices.find((c) => c.id === choiceId) ?? event.choices[0];
  const nextFlags: Record<string, boolean> = { ...state.flags };

  if (choice.effect.setFlags) {
    for (const f of choice.effect.setFlags) {
      nextFlags[f] = true;
    }
  }
  if (choice.effect.clearFlags) {
    for (const f of choice.effect.clearFlags) {
      nextFlags[f] = false;
    }
  }

  let scheduledRipple: PendingRipple | null = null;
  let nextRipples = [...state.pendingRipples];
  let nextSeq = state.rippleSeq;

  if (choice.effect.followUpEventId) {
    const delay = Math.max(1, choice.effect.delayWeeks ?? 2);
    scheduledRipple = {
      id: `ripple-${nextSeq}`,
      eventId: choice.effect.followUpEventId,
      triggerWeek: currentWeek + delay,
      sourceEventId: event.id,
      sourceChoiceId: choice.id,
      tokens,
    };
    nextRipples.push(scheduledRipple);
    nextSeq += 1;
  }

  const triggered = state.triggeredEventIds.includes(event.id)
    ? state.triggeredEventIds
    : [...state.triggeredEventIds, event.id];

  const record: DecisionRecord = {
    week: currentWeek,
    eventId: event.id,
    title: event.title,
    choiceId: choice.id,
    choiceLabel: choice.label,
  };

  return {
    nextState: {
      flags: nextFlags,
      triggeredEventIds: triggered,
      pendingRipples: nextRipples,
      history: [record, ...state.history].slice(0, 150),
      rippleSeq: nextSeq,
    },
    choice,
    statDeltas: { ...choice.effect.statDeltas },
    actionTags: [...(choice.effect.actionTags ?? [])],
    scheduledRipple,
    tickerMessage: interpolateTokens(
      choice.effect.tickerMessage ?? `${event.title}: ${choice.label}`,
      tokens
    ),
    outcomeSummary: interpolateTokens(
      choice.effect.outcomeSummary ?? `Directive issued: ${choice.label}.`,
      tokens
    ),
  };
}

export function popDueRipples(
  state: RpgBranchingState,
  currentWeek: number
): { dueRipples: PendingRipple[]; nextState: RpgBranchingState } {
  const dueRipples: PendingRipple[] = [];
  const remaining: PendingRipple[] = [];

  for (const r of state.pendingRipples) {
    if (r.triggerWeek <= currentWeek) {
      dueRipples.push(r);
    } else {
      remaining.push(r);
    }
  }

  return {
    dueRipples,
    nextState: {
      ...state,
      pendingRipples: remaining,
    },
  };
}
