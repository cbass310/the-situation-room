/**
 * Backwards-compatible re-export of the unified Master Ledger Engine.
 * All mutations should route through `applyMasterLedgerTransaction` in `masterLedger.ts`.
 */

export * from './masterLedger';
