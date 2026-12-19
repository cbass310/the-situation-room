// ============================================================================
// SAVE STORAGE & QUOTA SHIELD PATCH v7.0.4
// Dedicated Async IndexedDB Persistence Engine (`GridironMogulDB` -> `saves`)
// Keeps 50-season dynasties & checkpoints completely out of 5 MB `localStorage`
// so Chrome, Edge, Firefox & Safari never hit `QuotaExceededError`.
// ============================================================================

export const DYNASTY_IDB_NAME = 'GridironMogulDB';
export const DYNASTY_IDB_VERSION = 1;
export const DYNASTY_IDB_SAVES_STORE = 'saves';

export const DYNASTY_IDB_KEY_AUTOSAVE = 'autosave_primary';
export const DYNASTY_IDB_KEY_CHECKPOINTS = 'checkpoint_slots_v1';
export const DYNASTY_IDB_KEY_CLOUD_SLOTS = 'cloud_slots_mirror_v1';
export const DYNASTY_IDB_KEY_CLOUD_FALLBACK = 'cloud_fallback_primary_v1';

let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

function openDynastyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DYNASTY_IDB_NAME, DYNASTY_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DYNASTY_IDB_SAVES_STORE)) {
          db.createObjectStore(DYNASTY_IDB_SAVES_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => {
          cachedDbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        cachedDbPromise = null;
        resolve(null);
      };
      req.onblocked = () => {
        resolve(null);
      };
    } catch {
      cachedDbPromise = null;
      resolve(null);
    }
  });

  return cachedDbPromise;
}

export async function saveDynastyRecordToIdb<T>(key: string, value: T): Promise<boolean> {
  const db = await openDynastyDb();
  if (!db) return false;
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(DYNASTY_IDB_SAVES_STORE, 'readwrite');
      tx.objectStore(DYNASTY_IDB_SAVES_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function loadDynastyRecordFromIdb<T>(key: string): Promise<T | null> {
  const db = await openDynastyDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(DYNASTY_IDB_SAVES_STORE, 'readonly');
      const req = tx.objectStore(DYNASTY_IDB_SAVES_STORE).get(key);
      req.onsuccess = () => {
        resolve(req.result !== undefined ? (req.result as T) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteDynastyRecordFromIdb(key: string): Promise<void> {
  const db = await openDynastyDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(DYNASTY_IDB_SAVES_STORE, 'readwrite');
      tx.objectStore(DYNASTY_IDB_SAVES_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Boot-time migration helper:
 * 1. Reads primary autosave & checkpoint slots from `GridironMogulDB` -> `saves`.
 * 2. If legacy bulky save payloads still exist in `localStorage`, migrates them cleanly
 *    into `GridironMogulDB` -> `saves` and removes the heavy entries from `localStorage`
 *    so `localStorage` stays reserved strictly for tiny UI preferences.
 */
export async function loadAndMigrateDynastySavesFromIdb(opts: {
  autosaveLegacyKey: string;
  legacySaveKey: string;
  checkpointsLegacyKey: string;
}): Promise<{
  autosaveJson: string | null;
  checkpointsRaw: unknown[] | null;
  migratedFromLocalStorage: boolean;
}> {
  let migratedFromLocalStorage = false;

  // 1. Primary Autosave
  let autosaveJson = await loadDynastyRecordFromIdb<string>(DYNASTY_IDB_KEY_AUTOSAVE);
  if (!autosaveJson && typeof localStorage !== 'undefined') {
    try {
      const legacyRaw =
        localStorage.getItem(opts.autosaveLegacyKey) ||
        localStorage.getItem(opts.legacySaveKey);
      if (legacyRaw) {
        autosaveJson = legacyRaw;
        const wrote = await saveDynastyRecordToIdb(DYNASTY_IDB_KEY_AUTOSAVE, legacyRaw);
        if (wrote) {
          migratedFromLocalStorage = true;
          localStorage.removeItem(opts.autosaveLegacyKey);
          localStorage.removeItem(opts.legacySaveKey);
        }
      }
    } catch {
      // ignore storage errors
    }
  } else if (autosaveJson && typeof localStorage !== 'undefined') {
    // Clean up any leftover bulky legacy localStorage keys once IDB is authoritative
    try {
      if (localStorage.getItem(opts.autosaveLegacyKey)) {
        localStorage.removeItem(opts.autosaveLegacyKey);
      }
      if (localStorage.getItem(opts.legacySaveKey)) {
        localStorage.removeItem(opts.legacySaveKey);
      }
    } catch {
      // ignore
    }
  }

  // 2. Checkpoint Slots
  let checkpointsRaw = await loadDynastyRecordFromIdb<unknown[]>(DYNASTY_IDB_KEY_CHECKPOINTS);
  if (!checkpointsRaw && typeof localStorage !== 'undefined') {
    try {
      const legacyCpRaw = localStorage.getItem(opts.checkpointsLegacyKey);
      if (legacyCpRaw) {
        const parsed = JSON.parse(legacyCpRaw);
        if (Array.isArray(parsed)) {
          checkpointsRaw = parsed;
          const wrote = await saveDynastyRecordToIdb(DYNASTY_IDB_KEY_CHECKPOINTS, parsed);
          if (wrote) {
            migratedFromLocalStorage = true;
            localStorage.removeItem(opts.checkpointsLegacyKey);
          }
        }
      }
    } catch {
      // ignore
    }
  } else if (checkpointsRaw && typeof localStorage !== 'undefined') {
    try {
      if (localStorage.getItem(opts.checkpointsLegacyKey)) {
        localStorage.removeItem(opts.checkpointsLegacyKey);
      }
    } catch {
      // ignore
    }
  }

  return {
    autosaveJson,
    checkpointsRaw,
    migratedFromLocalStorage,
  };
}
