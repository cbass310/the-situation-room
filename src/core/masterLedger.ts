/**
 * Terminal Mogul Core — Layer 2: Unified Master Ledger (Single Source of Truth)
 * Pure TypeScript atomic state-mutation hub for budget, political capital,
 * allied trust, DEFCON, stakeholders, branches, intel, War Powers, and audit history.
 * Zero DOM, Canvas, React, Three.js, or Supabase imports.
 */

export type LedgerEntryType = 'APPROPRIATION' | 'UPKEEP' | 'OPERATION' | 'R_AND_D' | 'ADJUSTMENT';

export type LedgerSource =
  | 'DILEMMA'
  | 'LIVE_OP'
  | 'E_RING'
  | 'WILDCARD'
  | 'HISTORICAL'
  | 'QUARTERLY_APPROPRIATION'
  | 'UPKEEP'
  | 'R_AND_D'
  | 'LOBBY'
  | 'AUMF'
  | 'SYSTEM';

export type MasterStakeholderKey = 'POTUS' | 'VP' | 'SEC_STATE' | 'HOUSE' | 'SENATE';

export interface BranchDeltaSpec {
  readiness?: number;
  fatigue?: number;
  techLevel?: number;
  upkeepMod?: number;
}

export interface LedgerTransaction {
  week: number;
  stamp?: string;
  source: LedgerSource;
  label: string;
  budgetDeltaB?: number;
  politicalCapitalDelta?: number;
  alliedTrustDelta?: number;
  publicConfidenceDelta?: number;
  legacyScoreDelta?: number;
  defconDelta?: number;
  cabinetInstabilityDelta?: number;
  impeachmentPressureDelta?: number;
  stakeholderDeltas?: Partial<Record<MasterStakeholderKey, number>>;
  breachRedLines?: MasterStakeholderKey[];
  /** Apply readiness/fatigue/techLevel/upkeepMod to specific branches or 'ALL'. */
  branchDeltas?: Record<string, BranchDeltaSpec | undefined>;
  /** Apply intel % delta to specific syndicates or 'ALL' active syndicates. */
  intelDeltas?: Record<string, number | undefined>;
  warPowersDaysDelta?: number;
  tags?: string[];
}

export interface LedgerEntry {
  id: string;
  week: number;
  type: LedgerEntryType;
  label: string;
  amount: number;
  balanceAfter: number;
}

export interface LedgerAuditRecord {
  id: string;
  week: number;
  stamp: string;
  source: LedgerSource;
  label: string;
  budgetDeltaB: number;
  politicalCapitalDelta: number;
  alliedTrustDelta: number;
  defconDelta: number;
  summaryParts: string[];
  tags: string[];
  balanceAfterB: number;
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
  /** Rolling financial ledger history (newest first). */
  entries: LedgerEntry[];
  /** Unified atomic audit trail across ALL simulation mutations (last 100 transactions). */
  ledgerHistory?: LedgerAuditRecord[];
  /** Monotonic transaction counter for deterministic IDs. */
  seq: number;
}

export interface CreateLedgerOptions {
  initialBalance: number;
  quarterlyAllocation: number;
  reserveFloor?: number;
}

export interface MasterLedgerMutableState {
  calendar: { totalWeek: number; term: number; yearInTerm: number; weekInYear: number };
  ledger: LedgerState;
  defcon: 5 | 4 | 3 | 2 | 1;
  politicalCapital: number;
  alliedTrust: number;
  publicConfidence: number;
  legacyScore: number;
  administration: {
    cabinetInstability: number;
    impeachmentPressure: number;
    stakeholders: Record<MasterStakeholderKey, { approval: number; redLineBreached: boolean }>;
  };
  branches: Record<
    string,
    {
      readiness: number;
      fatigue: number;
      techLevel: number;
      weeklyUpkeepB: number;
    }
  >;
  syndicates: Record<
    string,
    {
      intelPct: number;
      dismantled: boolean;
      threatRating: number;
      nodes: Array<{
        unlockIntelPct: number;
        unlocked: boolean;
        neutralized: boolean;
        tier: string;
      }>;
    }
  >;
  warPowers: {
    active: boolean;
    daysElapsed: number;
  };
}

const round2 = (v: number): number => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

export const MAX_LEDGER_ENTRIES = 120;
export const MAX_AUDIT_HISTORY = 100;

function formatCompactStamp(cal: MasterLedgerMutableState['calendar']): string {
  return `T${cal.term} Y${cal.yearInTerm} WK ${String(cal.weekInYear).padStart(2, '0')}`;
}

export function createLedgerState(options: CreateLedgerOptions): LedgerState {
  const initBal = round2(options.initialBalance);
  return {
    balance: initBal,
    quarterlyAllocation: round2(options.quarterlyAllocation),
    lastWeeklyUpkeep: 0,
    totalInflow: round2(Math.max(0, initBal)),
    totalOutflow: 0,
    reserveFloor: round2(options.reserveFloor ?? 0),
    entries: [
      {
        id: 'ledger-0',
        week: 1,
        type: 'APPROPRIATION',
        label: 'Initial Treasury Appropriation',
        amount: initBal,
        balanceAfter: initBal,
      },
    ],
    ledgerHistory: [
      {
        id: 'audit-0',
        week: 1,
        stamp: 'T1 Y1 WK 01',
        source: 'QUARTERLY_APPROPRIATION',
        label: 'Initial Treasury Appropriation',
        budgetDeltaB: initBal,
        politicalCapitalDelta: 0,
        alliedTrustDelta: 0,
        defconDelta: 0,
        summaryParts: [`+$${initBal.toFixed(1)}B Budget`],
        tags: ['INIT'],
        balanceAfterB: initBal,
      },
    ],
    seq: 1,
  };
}

export function canAfford(state: LedgerState, cost: number): boolean {
  return state.balance >= round2(cost);
}

function sourceToEntryType(source: LedgerSource): LedgerEntryType {
  switch (source) {
    case 'QUARTERLY_APPROPRIATION':
      return 'APPROPRIATION';
    case 'UPKEEP':
      return 'UPKEEP';
    case 'LIVE_OP':
      return 'OPERATION';
    case 'R_AND_D':
      return 'R_AND_D';
    default:
      return 'ADJUSTMENT';
  }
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

/**
 * SINGLE ATOMIC STATE-MUTATION HUB:
 * Applies simultaneous deltas across budget, PC, Allied Trust, DEFCON,
 * stakeholders, military branches, syndicate intel, and War Powers days,
 * appending an auditable record to `state.ledger.ledgerHistory` (last 100 entries).
 */
export function applyMasterLedgerTransaction<T extends MasterLedgerMutableState>(
  state: T,
  tx: LedgerTransaction
): T {
  const summaryParts: string[] = [];
  const budgetDelta = round2(tx.budgetDeltaB ?? 0);

  // 1. Financial ledger update
  let nextLedger = state.ledger;
  if (budgetDelta !== 0) {
    nextLedger = applyLedgerTransaction(nextLedger, {
      week: tx.week,
      type: sourceToEntryType(tx.source),
      label: tx.label,
      amount: budgetDelta,
    });
    if (tx.source === 'UPKEEP') {
      nextLedger = { ...nextLedger, lastWeeklyUpkeep: Math.abs(budgetDelta) };
    }
    summaryParts.push(
      `${budgetDelta > 0 ? '+' : '-'}$${Math.abs(budgetDelta).toFixed(2)}B`
    );
  }

  // 2. Top-line strategic meters
  const pcDelta = Math.round(tx.politicalCapitalDelta ?? 0);
  const alliedDelta = Math.round(tx.alliedTrustDelta ?? 0);
  const publicDelta = Math.round(tx.publicConfidenceDelta ?? 0);
  const legacyDelta = Math.round(tx.legacyScoreDelta ?? 0);
  const defconDelta = Math.round(tx.defconDelta ?? 0);

  const nextPc = clamp(state.politicalCapital + pcDelta, 0, 100);
  const nextAllied = clamp(state.alliedTrust + alliedDelta, 0, 100);
  const nextPublic = clamp(state.publicConfidence + publicDelta, 0, 100);
  const nextLegacy = clamp(state.legacyScore + legacyDelta, 0, 100);
  const nextDefcon = clamp(state.defcon + defconDelta, 1, 5) as 5 | 4 | 3 | 2 | 1;

  if (pcDelta) summaryParts.push(`${pcDelta > 0 ? '+' : ''}${pcDelta} PC`);
  if (alliedDelta) summaryParts.push(`${alliedDelta > 0 ? '+' : ''}${alliedDelta}% Allies`);
  if (publicDelta) summaryParts.push(`${publicDelta > 0 ? '+' : ''}${publicDelta}% Public`);
  if (legacyDelta) summaryParts.push(`${legacyDelta > 0 ? '+' : ''}${legacyDelta} Legacy`);
  if (defconDelta) summaryParts.push(`DEFCON ${state.defcon}→${nextDefcon}`);

  // 3. Administration & Stakeholders
  const instabDelta = Math.round(tx.cabinetInstabilityDelta ?? 0);
  const impDelta = Math.round(tx.impeachmentPressureDelta ?? 0);
  const nextStakeholders = { ...state.administration.stakeholders };

  if (tx.stakeholderDeltas) {
    (Object.keys(tx.stakeholderDeltas) as MasterStakeholderKey[]).forEach((key) => {
      const delta = Math.round(tx.stakeholderDeltas?.[key] ?? 0);
      if (!delta || !nextStakeholders[key]) return;
      nextStakeholders[key] = {
        ...nextStakeholders[key],
        approval: clamp(nextStakeholders[key].approval + delta, 0, 100),
      };
      summaryParts.push(`${key} ${delta > 0 ? '+' : ''}${delta}`);
    });
  }
  if (tx.breachRedLines && tx.breachRedLines.length > 0) {
    tx.breachRedLines.forEach((key) => {
      if (!nextStakeholders[key]) return;
      nextStakeholders[key] = {
        ...nextStakeholders[key],
        redLineBreached: true,
      };
    });
  }
  if (instabDelta) {
    summaryParts.push(`25th Risk ${instabDelta > 0 ? '+' : ''}${instabDelta}`);
  }
  if (impDelta) {
    summaryParts.push(`Impeach ${impDelta > 0 ? '+' : ''}${impDelta}`);
  }

  const nextAdmin = {
    ...state.administration,
    cabinetInstability: clamp(state.administration.cabinetInstability + instabDelta, 0, 100),
    impeachmentPressure: clamp(state.administration.impeachmentPressure + impDelta, 0, 100),
    stakeholders: nextStakeholders,
  };

  // 4. Military Branches
  const nextBranches = { ...state.branches };
  if (tx.branchDeltas) {
    const allSpec = tx.branchDeltas.ALL;
    Object.keys(nextBranches).forEach((bId) => {
      const specific = tx.branchDeltas?.[bId];
      if (!allSpec && !specific) return;
      const b = nextBranches[bId];
      const rD = (allSpec?.readiness ?? 0) + (specific?.readiness ?? 0);
      const fD = (allSpec?.fatigue ?? 0) + (specific?.fatigue ?? 0);
      const tD = (allSpec?.techLevel ?? 0) + (specific?.techLevel ?? 0);
      const uD = (allSpec?.upkeepMod ?? 0) + (specific?.upkeepMod ?? 0);
      nextBranches[bId] = {
        ...b,
        readiness: clamp(b.readiness + rD, 10, 100),
        fatigue: clamp(b.fatigue + fD, 0, 100),
        techLevel: clamp(b.techLevel + tD, 1, 5),
        weeklyUpkeepB: round2(Math.max(0.2, b.weeklyUpkeepB + uD)),
      };
    });
    if (allSpec?.readiness) {
      summaryParts.push(`Ready ${allSpec.readiness > 0 ? '+' : ''}${allSpec.readiness}`);
    }
    if (allSpec?.fatigue) {
      summaryParts.push(`Fatigue ${allSpec.fatigue > 0 ? '+' : ''}${allSpec.fatigue}`);
    }
    Object.keys(tx.branchDeltas).forEach((k) => {
      if (k === 'ALL') return;
      const sp = tx.branchDeltas?.[k];
      if (sp?.techLevel) summaryParts.push(`${k} Tech +${sp.techLevel}`);
      if (sp?.readiness && !allSpec?.readiness) {
        summaryParts.push(`${k} Ready ${sp.readiness > 0 ? '+' : ''}${sp.readiness}`);
      }
      if (sp?.fatigue && !allSpec?.fatigue) {
        summaryParts.push(`${k} Fatigue ${sp.fatigue > 0 ? '+' : ''}${sp.fatigue}`);
      }
    });
  }

  // 5. Syndicate / Theater Intel penetration (with automatic 25/50/75/100 tier sync)
  const nextSyndicates = { ...state.syndicates };
  if (tx.intelDeltas) {
    const allIntel = tx.intelDeltas.ALL ?? 0;
    Object.keys(nextSyndicates).forEach((sId) => {
      const syn = nextSyndicates[sId];
      if (syn.dismantled) return;
      const delta = allIntel + (tx.intelDeltas?.[sId] ?? 0);
      if (!delta) return;
      const nextIntelPct = clamp(syn.intelPct + delta, 0, 100);
      const nextNodes = syn.nodes.map((node) =>
        !node.unlocked && nextIntelPct >= node.unlockIntelPct
          ? { ...node, unlocked: true }
          : node
      );
      nextSyndicates[sId] = {
        ...syn,
        intelPct: nextIntelPct,
        nodes: nextNodes,
      };
    });
    if (allIntel) summaryParts.push(`Intel ${allIntel > 0 ? '+' : ''}${allIntel}%`);
  }

  // 6. War Powers Clock delta
  let nextWarPowers = state.warPowers;
  const wpDelta = Math.round(tx.warPowersDaysDelta ?? 0);
  if (wpDelta !== 0) {
    nextWarPowers = {
      ...nextWarPowers,
      daysElapsed: Math.max(0, nextWarPowers.daysElapsed + wpDelta),
    };
    summaryParts.push(`WPR ${wpDelta > 0 ? '+' : ''}${wpDelta}d`);
  }

  // 7. Append auditable record to ledgerHistory (last 100 transactions)
  const prevHistory = nextLedger.ledgerHistory ?? [];
  const auditRecord: LedgerAuditRecord = {
    id: `audit-${nextLedger.seq}`,
    week: tx.week,
    stamp: tx.stamp ?? formatCompactStamp(state.calendar),
    source: tx.source,
    label: tx.label,
    budgetDeltaB: budgetDelta,
    politicalCapitalDelta: pcDelta,
    alliedTrustDelta: alliedDelta,
    defconDelta,
    summaryParts: summaryParts.length > 0 ? summaryParts : ['State checkpoint logged'],
    tags: tx.tags ?? [],
    balanceAfterB: nextLedger.balance,
  };

  nextLedger = {
    ...nextLedger,
    ledgerHistory: [auditRecord, ...prevHistory].slice(0, MAX_AUDIT_HISTORY),
    seq: nextLedger.seq + 1,
  };

  return {
    ...state,
    ledger: nextLedger,
    defcon: nextDefcon,
    politicalCapital: nextPc,
    alliedTrust: nextAllied,
    publicConfidence: nextPublic,
    legacyScore: nextLegacy,
    administration: nextAdmin,
    branches: nextBranches,
    syndicates: nextSyndicates,
    warPowers: nextWarPowers,
  };
}

export function getLedgerAuditHistory(
  ledger: LedgerState,
  limit = 100
): LedgerAuditRecord[] {
  return (ledger.ledgerHistory ?? []).slice(0, limit);
}
