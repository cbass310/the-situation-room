/**
 * Gridiron Mogul v7.6.2 — True Per-Game Entropy PRNG & Ratings-Driven Gamecast Roll Engine
 *
 * Eliminates static modulo play-by-play formulas (which previously produced identical opening
 * kickoffs and a guaranteed Play #2 fumble at Q1 14:30) while preserving an optional explicit
 * `seed` override strictly for deterministic headless unit tests.
 */

import type { SidelineTacticalReactionId } from './types';

export type GamecastOffPlayCardId =
  | 'INSIDE_TRENCH_POWER'
  | 'WEST_COAST_TIMING_RPO'
  | 'VERTICAL_PA_DEEP_SHOT'
  | 'SCREEN_MISDIRECTION_COUNTER';

export type GamecastDefPlayCardId =
  | 'STACK_BOX_RUN_BLITZ'
  | 'TWO_HIGH_COVER34_SHELL'
  | 'PRESS_MAN_ISLAND'
  | 'ZERO_BLITZ_ALL_OUT';

let monotonicSessionSalt = 0;

function fmix32(h: number): number {
  let x = h >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

function hashStringFnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function readCryptoEntropy32(): [number, number] {
  try {
    const g = globalThis as { crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array } };
    if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(2);
      g.crypto.getRandomValues(buf);
      return [buf[0] >>> 0, buf[1] >>> 0];
    }
  } catch {
    // Fallback to Math.random below if crypto is unavailable in a restricted runtime
  }
  return [
    Math.floor(Math.random() * 0xffffffff) >>> 0,
    Math.floor(Math.random() * 0xffffffff) >>> 0,
  ];
}

export interface GamecastSeedContext {
  seasonYear: number;
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  /** Optional explicit numeric seed — ONLY for headless unit tests that explicitly pass one. */
  seed?: number;
}

/**
 * Generates a fresh 32-bit unsigned PRNG seed for a live Gamecast session.
 * Mixes crypto.getRandomValues + Date.now() + high-res timer + monotonic session salt +
 * (seasonYear, week, homeTeamId, awayTeamId) so no two games ever roll the same opening script.
 */
export function createGamecastSessionSeed(ctx: GamecastSeedContext): number {
  if (typeof ctx.seed === 'number' && Number.isFinite(ctx.seed)) {
    const explicit = fmix32((ctx.seed >>> 0) ^ 0x9e3779b9);
    return explicit === 0 ? 0x6d2b79f5 : explicit;
  }

  monotonicSessionSalt = (monotonicSessionSalt + 1) >>> 0;
  const [c0, c1] = readCryptoEntropy32();
  const nowMs = Date.now();
  const nowLo = nowMs >>> 0;
  const nowHi = Math.floor(nowMs / 0x100000000) >>> 0;
  const perfBits =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? Math.floor(performance.now() * 1000) >>> 0
      : 0;
  const matchHash = hashStringFnv1a(
    `${ctx.seasonYear}|${ctx.week}|${ctx.homeTeamId}|${ctx.awayTeamId}|${monotonicSessionSalt}`
  );

  let mixed = c0;
  mixed = fmix32(mixed ^ c1 ^ 0x9e3779b9);
  mixed = fmix32(mixed ^ nowLo ^ (nowHi << 7));
  mixed = fmix32(mixed ^ perfBits ^ Math.imul(monotonicSessionSalt, 0x27d4eb2d));
  mixed = fmix32(mixed ^ matchHash);
  return mixed === 0 ? 0xa5a5a5a5 : mixed;
}

export interface GamecastSnapRng {
  /** Uniform float in [0, 1) */
  nextFloat: () => number;
  /** Uniform integer in [min, maxInclusive] */
  nextInt: (min: number, maxInclusive: number) => number;
  /** Uniform element selection */
  pick: <T>(items: readonly T[]) => T;
  /** Current advanced 32-bit state to persist back onto GamecastMatchState */
  getState: () => number;
}

/**
 * Pure Mulberry32 functional PRNG stream backed by a 32-bit unsigned integer state.
 */
export function createGamecastSnapRng(initialState: number): GamecastSnapRng {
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

export interface GamecastCoinTossRoll {
  nextRngState: number;
  coinFlipResult: 'HEADS' | 'TAILS';
  userWonToss: boolean;
  cpuDefers: boolean;
}

export function rollGamecastCoinToss(
  rngState: number,
  call: 'HEADS' | 'TAILS'
): GamecastCoinTossRoll {
  const rng = createGamecastSnapRng(rngState);
  const coinFlipResult: 'HEADS' | 'TAILS' = rng.nextFloat() < 0.5 ? 'HEADS' : 'TAILS';
  const cpuDefers = rng.nextFloat() < 0.78;
  return {
    nextRngState: rng.getState(),
    coinFlipResult,
    userWonToss: coinFlipResult === call,
    cpuDefers,
  };
}

export interface GamecastKickoffRoll {
  nextRngState: number;
  outcome: 'TOUCHBACK' | 'RETURN_TD' | 'RETURN';
  returnSpot: number;
  returnYds: number;
  clockRunoffSec: number;
  isExplosive: boolean;
  targetY: number;
}

export function rollGamecastKickoffOutcome(rngState: number): GamecastKickoffRoll {
  const rng = createGamecastSnapRng(rngState);
  const roll = rng.nextFloat() * 100;

  if (roll < 42) {
    return {
      nextRngState: rng.getState(),
      outcome: 'TOUCHBACK',
      returnSpot: 25,
      returnYds: 25,
      clockRunoffSec: 0,
      isExplosive: false,
      targetY: 50,
    };
  }

  if (roll >= 98.4) {
    return {
      nextRngState: rng.getState(),
      outcome: 'RETURN_TD',
      returnSpot: 100,
      returnYds: rng.nextInt(94, 102),
      clockRunoffSec: rng.nextInt(10, 14),
      isExplosive: true,
      targetY: rng.nextInt(32, 68),
    };
  }

  const isExplosive = roll >= 90.5;
  const returnSpot = isExplosive ? rng.nextInt(39, 58) : rng.nextInt(17, 36);
  const catchYard = rng.nextInt(0, 6);
  const returnYds = Math.max(12, returnSpot - catchYard);
  const clockRunoffSec = rng.nextInt(4, 8);
  const targetY = rng.nextInt(26, 74);

  return {
    nextRngState: rng.getState(),
    outcome: 'RETURN',
    returnSpot,
    returnYds,
    clockRunoffSec,
    isExplosive,
    targetY,
  };
}

export type GamecastSnapOutcomeBucket =
  | 'TURNOVER'
  | 'SACK'
  | 'STOP_OR_INCOMPLETE'
  | 'SHORT_GAIN'
  | 'RHYTHM_GAIN'
  | 'EXPLOSIVE_CHUNK';

export interface GamecastSnapRollInput {
  rngState: number;
  offCard: GamecastOffPlayCardId;
  defCard: GamecastDefPlayCardId;
  down: 1 | 2 | 3 | 4;
  toGo: number;
  ballYardLine: number;
  offRating: number;
  defRating: number;
  schemeNetOvr: number;
  reaction?: SidelineTacticalReactionId;
}

export interface GamecastSnapRollResult {
  nextRngState: number;
  isRunCall: boolean;
  bucket: GamecastSnapOutcomeBucket;
  isTurnover: boolean;
  isFumble: boolean;
  isSack: boolean;
  isIncompleteStopClock: boolean;
  yardsDelta: number;
  runoffSec: number;
  targetYPct: number;
  receiverSlot: 'wr1' | 'wr2' | 'te';
  routeRoll: number;
  runDirection: 'RUN_INSIDE' | 'RUN_OUTSIDE';
  divaTargetTriggered: boolean;
  otCoinFlipRoll: number;
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Ratings-, scheme-, and situation-driven play outcome resolver backed by fresh per-game PRNG.
 * Zero hardcoded opening-drive scripts and zero forced Play #1–#3 turnovers.
 */
export function rollGamecastSnapOutcome(input: GamecastSnapRollInput): GamecastSnapRollResult {
  const rng = createGamecastSnapRng(input.rngState);

  const ovrDiff = input.offRating - input.defRating + input.schemeNetOvr * 0.6;
  const ovrEdge = clampNum(Math.round(ovrDiff * 0.14), -2, 3);

  const schemeEdge =
    (input.offCard === 'SCREEN_MISDIRECTION_COUNTER' &&
      (input.defCard === 'ZERO_BLITZ_ALL_OUT' || input.defCard === 'STACK_BOX_RUN_BLITZ')) ||
    (input.offCard === 'VERTICAL_PA_DEEP_SHOT' && input.defCard === 'STACK_BOX_RUN_BLITZ')
      ? 2
      : (input.offCard === 'INSIDE_TRENCH_POWER' && input.defCard === 'STACK_BOX_RUN_BLITZ') ||
        (input.offCard === 'VERTICAL_PA_DEEP_SHOT' && input.defCard === 'TWO_HIGH_COVER34_SHELL')
      ? -2
      : 0;

  // Authentic play-card + down-and-distance run/pass selection (no seq modulo!)
  let isRunCall = false;
  if (input.offCard === 'INSIDE_TRENCH_POWER') {
    isRunCall = true;
  } else if (
    input.offCard === 'VERTICAL_PA_DEEP_SHOT' ||
    input.offCard === 'SCREEN_MISDIRECTION_COUNTER'
  ) {
    isRunCall = false;
  } else {
    // WEST_COAST_TIMING_RPO: situational run-pass option read
    const runProb =
      input.down === 1
        ? 0.44
        : input.down === 2 && input.toGo <= 7
        ? 0.42
        : input.down === 3 && input.toGo <= 2
        ? 0.55
        : input.down === 3 && input.toGo >= 7
        ? 0.1
        : 0.28;
    isRunCall = rng.nextFloat() < runProb;
  }

  // Calibrated NFL per-snap probability bands tilted dynamically by team ratings & scheme matchup
  const turnoverPct = clampNum(
    (isRunCall ? 1.15 : 2.35) - ovrDiff * 0.045 - schemeEdge * 0.2,
    0.7,
    3.9
  );
  const sackPct = isRunCall
    ? 0
    : clampNum(
        3.6 - ovrDiff * 0.07 + (input.defCard === 'ZERO_BLITZ_ALL_OUT' ? 1.6 : 0),
        1.6,
        6.8
      );
  const stopOrIncPct = clampNum(
    (isRunCall ? 18.5 : 25.5) - ovrDiff * 0.3 - schemeEdge * 1.4,
    12.5,
    34.0
  );
  const shortGainPct = isRunCall ? 49.0 : 39.5;
  const rhythmGainPct = clampNum(
    (isRunCall ? 22.5 : 23.0) + ovrDiff * 0.24 + schemeEdge * 1.0,
    15.0,
    30.0
  );

  const roll = rng.nextFloat() * 100;
  let bucket: GamecastSnapOutcomeBucket = 'SHORT_GAIN';
  let yardsDelta = 0;
  let isTurnover = false;
  let isFumble = false;
  let isSack = false;
  let isIncompleteStopClock = false;

  const tTurnover = turnoverPct;
  const tSack = tTurnover + sackPct;
  const tStop = tSack + stopOrIncPct;
  const tShort = tStop + shortGainPct;
  const tRhythm = tShort + rhythmGainPct;

  if (roll < tTurnover) {
    bucket = 'TURNOVER';
    isTurnover = true;
    isFumble = isRunCall;
    yardsDelta = 0;
  } else if (roll < tSack) {
    bucket = 'SACK';
    isSack = true;
    yardsDelta = -rng.nextInt(4, 10);
  } else if (roll < tStop) {
    bucket = 'STOP_OR_INCOMPLETE';
    if (isRunCall) {
      yardsDelta = rng.nextInt(-4, 0);
    } else {
      yardsDelta = 0;
      isIncompleteStopClock = true;
    }
  } else if (roll < tShort) {
    bucket = 'SHORT_GAIN';
    const baseShort = rng.nextInt(1, 6);
    yardsDelta = clampNum(baseShort + Math.min(1, Math.max(0, ovrEdge)), 1, 7);
  } else if (roll < tRhythm) {
    bucket = 'RHYTHM_GAIN';
    const baseRhythm = rng.nextInt(7, 16);
    yardsDelta = clampNum(
      baseRhythm + ovrEdge + clampNum(schemeEdge, -1, 1),
      7,
      18
    );
  } else {
    bucket = 'EXPLOSIVE_CHUNK';
    const baseChunk = rng.nextInt(17, 36);
    yardsDelta = clampNum(baseChunk + Math.max(0, ovrEdge), 17, 42);
  }

  // Authentic NFL play-clock runoff with natural variance
  const normalRunoff =
    input.reaction === 'SLOW_TEMPO_CHEW_CLOCK'
      ? rng.nextInt(39, 45)
      : rng.nextInt(32, 43);
  const runoffSec = isTurnover
    ? rng.nextInt(18, 28)
    : isIncompleteStopClock
    ? rng.nextInt(11, 20)
    : normalRunoff;

  const recRoll = rng.nextFloat();
  const receiverSlot: 'wr1' | 'wr2' | 'te' =
    recRoll < 0.44 ? 'wr1' : recRoll < 0.76 ? 'wr2' : 'te';
  const routeRoll = rng.nextInt(0, 999);
  const targetYPct = isRunCall ? rng.nextInt(34, 66) : rng.nextInt(18, 82);
  const runDirection: 'RUN_INSIDE' | 'RUN_OUTSIDE' =
    input.offCard === 'INSIDE_TRENCH_POWER'
      ? rng.nextFloat() < 0.72
        ? 'RUN_INSIDE'
        : 'RUN_OUTSIDE'
      : rng.nextFloat() < 0.5
      ? 'RUN_INSIDE'
      : 'RUN_OUTSIDE';
  const divaTargetTriggered =
    !isRunCall && (receiverSlot === 'wr1' || input.offCard === 'VERTICAL_PA_DEEP_SHOT');
  const otCoinFlipRoll = rng.nextFloat();

  return {
    nextRngState: rng.getState(),
    isRunCall,
    bucket,
    isTurnover,
    isFumble,
    isSack,
    isIncompleteStopClock,
    yardsDelta,
    runoffSec,
    targetYPct,
    receiverSlot,
    routeRoll,
    runDirection,
    divaTargetTriggered,
    otCoinFlipRoll,
  };
}
