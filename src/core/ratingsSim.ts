/**
 * Terminal Mogul Core — Layer 3: Ratings-Driven Step-by-Step Live Simulation Engine
 * Pure TypeScript deterministic PRNG + phased operational resolution.
 */

export interface SeededRng {
  /** Uniform float in [0, 1). */
  nextFloat: () => number;
  /** Uniform integer in [min, maxInclusive]. */
  nextInt: (min: number, maxInclusive: number) => number;
  /** Deterministic pick from non-empty array. */
  pick: <T>(items: readonly T[]) => T;
  /** Current 32-bit unsigned PRNG state. */
  getState: () => number;
}

export function hashString32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h === 0 ? 0x6d2b79f5 : h >>> 0;
}

export function mixSeed32(seed: number, salt: number): number {
  let x = ((seed >>> 0) ^ (salt >>> 0) ^ 0x9e3779b9) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x === 0 ? 0xa5a5a5a5 : x >>> 0;
}

export function createSeededRng(initialState: number): SeededRng {
  let state = (initialState >>> 0) || 0x6d2b79f5;

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };

  const nextFloat = (): number => nextUint32() / 4294967296;

  const nextInt = (min: number, maxInclusive: number): number => {
    const lo = Math.ceil(Math.min(min, maxInclusive));
    const hi = Math.floor(Math.max(min, maxInclusive));
    if (hi <= lo) return lo;
    return lo + Math.floor(nextFloat() * (hi - lo + 1));
  };

  const pick = <T,>(items: readonly T[]): T => {
    if (items.length <= 1) return items[0];
    return items[Math.floor(nextFloat() * items.length)];
  };

  return {
    nextFloat,
    nextInt,
    pick,
    getState: () => state,
  };
}

export type SimStepStatus =
  | 'CRITICAL_SUCCESS'
  | 'SUCCESS'
  | 'PARTIAL'
  | 'FAILURE'
  | 'CRITICAL_FAILURE';

export type SimOverallOutcome =
  | 'DECISIVE_VICTORY'
  | 'MISSION_SUCCESS'
  | 'PYRRHIC_SUCCESS'
  | 'MISSION_FAILURE'
  | 'CATASTROPHIC_FAILURE';

export type SimRiskProfile = 'STRICT' | 'STANDARD' | 'AGGRESSIVE';

export interface SimModifier {
  label: string;
  delta: number;
}

export interface SimStepSpec {
  id: string;
  label: string;
  baseDifficulty: number;
  weight: number;
  variance?: number;
  successLine: string;
  partialLine: string;
  failureLine: string;
}

export interface SimStepResult {
  stepId: string;
  label: string;
  effectiveRating: number;
  difficulty: number;
  roll: number;
  margin: number;
  status: SimStepStatus;
  telemetryLine: string;
}

export interface SimResolutionInput {
  seed: number;
  baseRating: number;
  riskProfile: SimRiskProfile;
  modifiers: SimModifier[];
  steps: SimStepSpec[];
}

export interface SimResolutionResult {
  nextSeed: number;
  steps: SimStepResult[];
  weightedScore: number;
  outcome: SimOverallOutcome;
  casualtyIndex: number;
  collateralIndex: number;
  modifiersApplied: SimModifier[];
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export function resolveStepByStepSimulation(input: SimResolutionInput): SimResolutionResult {
  const rng = createSeededRng(input.seed);
  const modifierSum = input.modifiers.reduce((acc, m) => acc + m.delta, 0);

  // Risk profile adjusts offensive punch vs collateral/casualty volatility
  const riskBonus =
    input.riskProfile === 'AGGRESSIVE' ? 9 : input.riskProfile === 'STRICT' ? -6 : 0;
  const riskVarianceMult =
    input.riskProfile === 'AGGRESSIVE' ? 1.35 : input.riskProfile === 'STRICT' ? 0.78 : 1.0;

  let totalWeight = 0;
  let weightedMarginSum = 0;
  let failureCount = 0;
  let criticalFailureCount = 0;

  const stepResults: SimStepResult[] = input.steps.map((step) => {
    const variance = (step.variance ?? 16) * riskVarianceMult;
    // Approximate bell curve from average of two uniform rolls centered at 0
    const bell = (rng.nextFloat() + rng.nextFloat() - 1) * variance;
    const effectiveRating = clamp(Math.round(input.baseRating + modifierSum + riskBonus), 5, 130);
    const roll = Math.round(effectiveRating + bell);
    const margin = roll - step.baseDifficulty;

    let status: SimStepStatus;
    let telemetryLine: string;
    if (margin >= 20) {
      status = 'CRITICAL_SUCCESS';
      telemetryLine = step.successLine;
    } else if (margin >= 4) {
      status = 'SUCCESS';
      telemetryLine = step.successLine;
    } else if (margin >= -9) {
      status = 'PARTIAL';
      telemetryLine = step.partialLine;
    } else if (margin >= -22) {
      status = 'FAILURE';
      telemetryLine = step.failureLine;
      failureCount += 1;
    } else {
      status = 'CRITICAL_FAILURE';
      telemetryLine = step.failureLine;
      failureCount += 1;
      criticalFailureCount += 1;
    }

    totalWeight += step.weight;
    weightedMarginSum += margin * step.weight;

    return {
      stepId: step.id,
      label: step.label,
      effectiveRating,
      difficulty: step.baseDifficulty,
      roll,
      margin,
      status,
      telemetryLine,
    };
  });

  const weightedScore = totalWeight > 0 ? Math.round(weightedMarginSum / totalWeight) : 0;

  let outcome: SimOverallOutcome;
  if (weightedScore >= 16 && failureCount === 0) {
    outcome = 'DECISIVE_VICTORY';
  } else if (weightedScore >= 3 && criticalFailureCount === 0) {
    outcome = 'MISSION_SUCCESS';
  } else if (weightedScore >= -8) {
    outcome = 'PYRRHIC_SUCCESS';
  } else if (weightedScore >= -20) {
    outcome = 'MISSION_FAILURE';
  } else {
    outcome = 'CATASTROPHIC_FAILURE';
  }

  const baseCasualty =
    outcome === 'DECISIVE_VICTORY'
      ? 0
      : outcome === 'MISSION_SUCCESS'
      ? rng.nextInt(0, 2)
      : outcome === 'PYRRHIC_SUCCESS'
      ? rng.nextInt(3, 8)
      : outcome === 'MISSION_FAILURE'
      ? rng.nextInt(7, 16)
      : rng.nextInt(14, 28);

  const collateralBase =
    input.riskProfile === 'AGGRESSIVE'
      ? rng.nextInt(14, 34)
      : input.riskProfile === 'STANDARD'
      ? rng.nextInt(4, 15)
      : rng.nextInt(0, 5);

  const collateralPenalty = failureCount * 6 + criticalFailureCount * 10;

  return {
    nextSeed: rng.getState(),
    steps: stepResults,
    weightedScore,
    outcome,
    casualtyIndex: baseCasualty,
    collateralIndex: clamp(collateralBase + collateralPenalty, 0, 100),
    modifiersApplied: input.modifiers,
  };
}
