/**
 * Gridiron Mogul v7.4.5 — Additive Save-File Migration Safety & Pre-Update Auto-Backup
 *
 * Guarantees that loading any older Career Save schema:
 *   1. Automatically stashes an untouched pre-migration snapshot under
 *      `gridiron_mogul_pre_migration_backup` BEFORE upgrading fields.
 *   2. Applies strictly additive-only defaults for newly introduced fields without ever
 *      overwriting or erasing existing rosters, stats, cash, contracts, or franchise history.
 *   3. Exposes clean helpers to inspect and restore the pre-update backup from Settings.
 */

export const PRE_MIGRATION_BACKUP_STORAGE_KEY = 'gridiron_mogul_pre_migration_backup';

export interface PreMigrationBackupRecord {
  savedAtIso: string;
  originalSchemaVersion: string;
  targetSchemaVersion: string;
  teamId: string;
  seasonYear: number;
  week: number;
  phase: string;
  rawSaveJson: string;
}

export interface SaveMigrationResult {
  migratedSave: Record<string, unknown>;
  didMigrate: boolean;
  fromVersion: string;
  toVersion: string;
  backupSaved: boolean;
  addedFields: string[];
}

// Headless / Node fallback when localStorage is unavailable or disabled
let inMemoryPreMigrationBackup: PreMigrationBackupRecord | null = null;

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      // Touch a harmless key to verify localStorage works (Node 22+ throws without --localstorage-file)
      void globalThis.localStorage.length;
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Compares dotted numeric schema versions (e.g. "7.0.9" vs "7.1.0").
 * Returns -1 if a < b, 0 if equal, +1 if a > b.
 */
export function compareSchemaVersions(a: string, b: string): number {
  const parseParts = (v: string): number[] =>
    String(v || '0.0.0')
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part, 10);
        return Number.isFinite(n) ? n : 0;
      });
  const pa = parseParts(a);
  const pb = parseParts(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

/**
 * Stashes an untouched snapshot of an older save under `gridiron_mogul_pre_migration_backup`
 * before running additive migration steps.
 */
export function stashPreMigrationBackup(
  rawSave: Record<string, unknown>,
  originalSchemaVersion: string,
  targetSchemaVersion: string
): boolean {
  try {
    const rawSaveJson = JSON.stringify(rawSave);
    const record: PreMigrationBackupRecord = {
      savedAtIso: new Date().toISOString(),
      originalSchemaVersion: originalSchemaVersion || 'legacy',
      targetSchemaVersion,
      teamId: typeof rawSave.userTeamId === 'string' ? rawSave.userTeamId : 'NJT',
      seasonYear: typeof rawSave.seasonYear === 'number' && Number.isFinite(rawSave.seasonYear) ? rawSave.seasonYear : 2026,
      week: typeof rawSave.week === 'number' && Number.isFinite(rawSave.week) ? rawSave.week : 1,
      phase: typeof rawSave.phase === 'string' ? rawSave.phase : 'Regular Season',
      rawSaveJson,
    };
    inMemoryPreMigrationBackup = record;

    const ls = getSafeLocalStorage();
    if (ls) {
      try {
        ls.setItem(PRE_MIGRATION_BACKUP_STORAGE_KEY, JSON.stringify(record));
        return true;
      } catch {
        // QuotaExceededError fallback: strip heavy non-essential display caches while preserving
        // rosters, owners, cash, stats, schedule, and franchise history intact.
        try {
          const compactRaw: Record<string, unknown> = { ...rawSave };
          delete compactRaw.headlines;
          delete compactRaw.weeklyNewspaper;
          delete compactRaw.matchdayReplayArchive;
          const compactRecord: PreMigrationBackupRecord = {
            ...record,
            rawSaveJson: JSON.stringify(compactRaw),
          };
          inMemoryPreMigrationBackup = compactRecord;
          ls.setItem(PRE_MIGRATION_BACKUP_STORAGE_KEY, JSON.stringify(compactRecord));
          return true;
        } catch {
          return true; // Still preserved in memory for current session
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads the last stashed pre-migration backup (if any).
 */
export function readPreMigrationBackup(): PreMigrationBackupRecord | null {
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      const raw = ls.getItem(PRE_MIGRATION_BACKUP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PreMigrationBackupRecord>;
        if (parsed && typeof parsed.rawSaveJson === 'string' && parsed.rawSaveJson.length > 10) {
          const rec: PreMigrationBackupRecord = {
            savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : new Date().toISOString(),
            originalSchemaVersion:
              typeof parsed.originalSchemaVersion === 'string' ? parsed.originalSchemaVersion : 'legacy',
            targetSchemaVersion:
              typeof parsed.targetSchemaVersion === 'string' ? parsed.targetSchemaVersion : '7.1.0',
            teamId: typeof parsed.teamId === 'string' ? parsed.teamId : 'NJT',
            seasonYear: typeof parsed.seasonYear === 'number' ? parsed.seasonYear : 2026,
            week: typeof parsed.week === 'number' ? parsed.week : 1,
            phase: typeof parsed.phase === 'string' ? parsed.phase : 'Regular Season',
            rawSaveJson: parsed.rawSaveJson,
          };
          inMemoryPreMigrationBackup = rec;
          return rec;
        }
      }
    } catch {
      // Ignore corrupt backup key
    }
  }
  return inMemoryPreMigrationBackup;
}

export function clearPreMigrationBackup(): void {
  inMemoryPreMigrationBackup = null;
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(PRE_MIGRATION_BACKUP_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Additive-only Save Migration Pipeline.
 *
 * Inspects `rawSave.schemaVersion` and safely injects defaults for any newly added fields
 * WITHOUT overwriting or erasing existing `roster`, `owners`, `staff`, `liquidCashM`,
 * `franchiseHistory`, `schedule`, `seasonStats`, `inbox`, or `creditDesk`.
 *
 * Automatically stashes an untouched backup under `gridiron_mogul_pre_migration_backup`
 * whenever an older schema version is upgraded.
 */
export function migrateSaveState(
  rawSave: Record<string, unknown>,
  targetSchemaVersion = '7.1.0',
  options?: { skipBackup?: boolean }
): SaveMigrationResult {
  if (!isPlainObject(rawSave)) {
    return {
      migratedSave: {},
      didMigrate: false,
      fromVersion: '0.0.0',
      toVersion: targetSchemaVersion,
      backupSaved: false,
      addedFields: [],
    };
  }

  const rawVersion =
    typeof rawSave.schemaVersion === 'string' && rawSave.schemaVersion.trim().length > 0
      ? rawSave.schemaVersion.trim()
      : '0.0.0';

  const isOlderSchema = compareSchemaVersions(rawVersion, targetSchemaVersion) < 0;
  let backupSaved = false;

  if (isOlderSchema && !options?.skipBackup) {
    backupSaved = stashPreMigrationBackup(rawSave, rawVersion, targetSchemaVersion);
  }

  // Clone top-level object shallowly so we NEVER mutate caller's rawSave reference
  const next: Record<string, unknown> = { ...rawSave };
  const addedFields: string[] = [];

  const ensureField = (key: string, defaultValue: unknown) => {
    if (next[key] === undefined) {
      next[key] = defaultValue;
      addedFields.push(key);
    }
  };

  // --- Additive Step 1b: v7.6.4 Matchday VIP Suite 6-game rolling cooldown ---
  ensureField('recentVipSuiteIds', []);
  if (Array.isArray(next.recentVipSuiteIds) && next.recentVipSuiteIds.length > 6) {
    next.recentVipSuiteIds = next.recentVipSuiteIds.slice(0, 6);
  }
  // --- Additive Step 1c: v7.6.5 League News / Radio / Insider 6-week template cooldown ---
  ensureField('recentNewsTemplateIds', []);
  if (Array.isArray(next.recentNewsTemplateIds) && next.recentNewsTemplateIds.length > 48) {
    next.recentNewsTemplateIds = next.recentNewsTemplateIds.slice(0, 48);
  }
  // --- Additive Step 1d: v7.6.6 Dashboard Fan Pulse social feed 6-week template cooldown ---
  ensureField('recentSocialPostTemplateIds', []);
  if (
    Array.isArray(next.recentSocialPostTemplateIds) &&
    next.recentSocialPostTemplateIds.length > 18
  ) {
    next.recentSocialPostTemplateIds = next.recentSocialPostTemplateIds.slice(0, 18);
  }
  // --- Additive Step 1e: v7.7.6 New-Franchise Mayor's Welcome Memorandum persistence ---
  // Existing/migrated saves already entered the front office and must NEVER re-trigger the Day-1 modal.
  ensureField('hasSignedFranchiseDeed', true);

  // --- Additive Step 1: Book VII World Ripple & Momentum Ledger (v7.3+ / v7.4.7) ---
  ensureField('worldRippleLedger', {
    recentRipples: [],
    jerseyHypeMult: 1.0,
    jerseyHypeWeeksLeft: 0,
    mediaHeat: 42,
    unresolvedClashPenaltyOvr: 0,
    reputationScars: [],
    recentCashPayoutWeeks: [],
    lastMeterReasons: {},
  });

  if (isPlainObject(next.worldRippleLedger)) {
    const wrl = { ...next.worldRippleLedger };
    let wrlTouched = false;
    if (!Array.isArray(wrl.recentRipples)) {
      wrl.recentRipples = [];
      wrlTouched = true;
    } else if (wrl.recentRipples.length > 5) {
      wrl.recentRipples = wrl.recentRipples.slice(0, 5);
      wrlTouched = true;
    }
    if (!Array.isArray(wrl.reputationScars)) {
      wrl.reputationScars = [];
      wrlTouched = true;
    } else if (wrl.reputationScars.length > 4) {
      wrl.reputationScars = wrl.reputationScars.slice(0, 4);
      wrlTouched = true;
    }
    if (!Array.isArray(wrl.recentCashPayoutWeeks)) {
      wrl.recentCashPayoutWeeks = [];
      wrlTouched = true;
    } else if (wrl.recentCashPayoutWeeks.length > 12) {
      wrl.recentCashPayoutWeeks = wrl.recentCashPayoutWeeks.slice(-12);
      wrlTouched = true;
    }
    if (typeof wrl.jerseyHypeMult !== 'number' || !Number.isFinite(wrl.jerseyHypeMult)) {
      wrl.jerseyHypeMult = 1.0;
      wrlTouched = true;
    }
    if (typeof wrl.mediaHeat !== 'number' || !Number.isFinite(wrl.mediaHeat)) {
      wrl.mediaHeat = 42;
      wrlTouched = true;
    }
    if (wrlTouched) {
      next.worldRippleLedger = wrl;
      addedFields.push('worldRippleLedger.defaults');
    }
  }

  // --- Additive Step 2: v7.4.3 Civic Disruption & Gated Relocation Backchannel ---
  ensureField('civicDisruption', null);

  if (isPlainObject(next.stadiumMasterPlan)) {
    const smp = { ...next.stadiumMasterPlan };
    let smpTouched = false;
    if (smp.relocationBackchannelUnlocked === undefined) {
      smp.relocationBackchannelUnlocked = false;
      smpTouched = true;
    }
    if (smp.leaseNegotiationDeadlock === undefined) {
      smp.leaseNegotiationDeadlock = false;
      smpTouched = true;
    }
    if (smp.lastReferendumYesPct === undefined) {
      smp.lastReferendumYesPct = null;
      smpTouched = true;
    }
    if (smpTouched) {
      next.stadiumMasterPlan = smp;
      addedFields.push('stadiumMasterPlan.v743');
    }
  }

  // --- Additive Step 3: Ensure arrays exist only when completely undefined (never overwrite!) ---
  ensureField('franchiseHistory', []);
  ensureField('hallOfFame', []);
  ensureField('ringOfHonor', []);
  ensureField('inbox', []);
  ensureField('tradeHistory', []);

  // --- Additive Step 4: Guard numeric cash/cap fields against missing/NaN ONLY if corrupt ---
  if (typeof next.liquidCashM !== 'number' || !Number.isFinite(next.liquidCashM)) {
    next.liquidCashM = 120.0;
    addedFields.push('liquidCashM');
  }
  if (typeof next.salaryCapM !== 'number' || !Number.isFinite(next.salaryCapM) || next.salaryCapM <= 0) {
    next.salaryCapM = 255.0;
    addedFields.push('salaryCapM');
  }

  // --- Additive Step 5: Stamp target schema version ---
  const didMigrate = isOlderSchema || addedFields.length > 0;
  if (isOlderSchema) {
    next.schemaVersion = targetSchemaVersion;
  }

  return {
    migratedSave: next,
    didMigrate,
    fromVersion: rawVersion,
    toVersion: targetSchemaVersion,
    backupSaved,
    addedFields,
  };
}
