/**
 * Terminal Mogul Core — Layer 2: Financial & Resource Ledger Engine
 * Pure TypeScript budget, upkeep, appropriations, and transaction log.
 */

export type LedgerEntryType = 'APPROPRIATION' | 'UPKEEP' | 'OPERATION' | 'R_AND_D' | 'ADJUSTMENT';

export interface LedgerEntry {
  id: string;
  week: number;
  type: LedgerEntryType;
  label: string;
  amount: number;
  balanceAfter: number;
}

export interface LedgerState {
  /** Current liquid balance (in domain currency units, e.g. $ Billions). */
  balance: number;
  /** Recurring quarterly revenue/appropriation baseline. */
  quarterlyAllocation: number;
  /** Most recent weekly upkeep burn. */
  lastWeeklyUpkeep: number;
  /** Cumulative lifetime inflow. */
  totalInflow: number;
  /** Cumulative lifetime outflow. */
  totalOutflow: number;
  /** Minimum reserve warning threshold. */
  reserveFloor: number;
  /** Rolling ledger history (newest first). */
  entries: LedgerEntry[];
  /** Monotonic transaction counter for deterministic IDs. */
  seq: number;
}

export interface CreateLedgerOptions {
  initialBalance: number;
  quarterlyAllocation: number;
  reserveFloor?: number;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;
const MAX_LEDGER_ENTRIES = 120;

export function createLedgerState(options: CreateLedgerOptions): LedgerState {
  return {
    balance: round2(options.initialBalance),
    quarterlyAllocation: round2(options.quarterlyAllocation),
    lastWeeklyUpkeep: 0,
    totalInflow: round2(Math.max(0, options.initialBalance)),
    totalOutflow: 0,
    reserveFloor: round2(options.reserveFloor ?? 0),
    entries: [
      {
        id: 'ledger-0',
        week: 1,
        type: 'APPROPRIATION',
        label: 'Initial Treasury Appropriation',
        amount: round2(options.initialBalance),
        balanceAfter: round2(options.initialBalance),
      },
    ],
    seq: 1,
  };
}

export function canAfford(state: LedgerState, cost: number): boolean {
  return state.balance >= round2(cost);
}

export function applyLedgerTransaction(
  state: LedgerState,
  input: {
    week: number;
    type: LedgerEntryType;
    label: string;
    amount: number;
  }
): LedgerState {
  const delta = round2(input.amount);
  const nextBalance = round2(state.balance + delta);
  const entry: LedgerEntry = {
    id: `ledger-${state.seq}`,
    week: input.week,
    type: input.type,
    label: input.label,
    amount: delta,
    balanceAfter: nextBalance,
  };

  return {
    ...state,
    balance: nextBalance,
    totalInflow: delta > 0 ? round2(state.totalInflow + delta) : state.totalInflow,
    totalOutflow: delta < 0 ? round2(state.totalOutflow + Math.abs(delta)) : state.totalOutflow,
    entries: [entry, ...state.entries].slice(0, MAX_LEDGER_ENTRIES),
    seq: state.seq + 1,
  };
}

export function processWeeklyUpkeep(
  state: LedgerState,
  week: number,
  upkeepCost: number,
  label = 'Weekly Force Readiness & Sustainment'
): LedgerState {
  const cost = round2(Math.max(0, upkeepCost));
  const updated = applyLedgerTransaction(state, {
    week,
    type: 'UPKEEP',
    label,
    amount: -cost,
  });
  return {
    ...updated,
    lastWeeklyUpkeep: cost,
  };
}

export function processQuarterlyAppropriation(
  state: LedgerState,
  week: number,
  multiplier = 1.0,
  label = 'Quarterly Congressional Defense Appropriation'
): LedgerState {
  const payout = round2(Math.max(0, state.quarterlyAllocation * multiplier));
  return applyLedgerTransaction(state, {
    week,
    type: 'APPROPRIATION',
    label,
    amount: payout,
  });
}

export function isBelowReserveFloor(state: LedgerState): boolean {
  return state.balance < state.reserveFloor;
}
