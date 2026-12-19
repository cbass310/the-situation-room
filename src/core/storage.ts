/**
 * Terminal Mogul Core — Layer 7: Persistence & Save/Load Engine
 * Pure TypeScript JSON envelope serialization, KeyValue storage abstraction,
 * runtime-safe localStorage adapter (zero DOM imports), and optional Supabase
 * client shell interface (zero Supabase SDK imports).
 */

export interface SaveEnvelope<T> {
  appId: string;
  schemaVersion: number;
  savedAtIso: string;
  checksum: string;
  payload: T;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CloudSyncConfig {
  endpointUrl: string;
  anonKey: string;
  tableName?: string;
}

export interface CloudSyncClient {
  readonly enabled: boolean;
  saveSnapshot<T>(slotId: string, envelope: SaveEnvelope<T>): Promise<{ ok: boolean; error?: string }>;
  loadSnapshot<T>(slotId: string): Promise<{ ok: boolean; envelope?: SaveEnvelope<T>; error?: string }>;
}

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function serializeSaveEnvelope<T>(
  appId: string,
  schemaVersion: number,
  payload: T
): string {
  const payloadJson = JSON.stringify(payload);
  const envelope: SaveEnvelope<T> = {
    appId,
    schemaVersion,
    savedAtIso: new Date().toISOString(),
    checksum: fnv1aHex(payloadJson),
    payload,
  };
  return JSON.stringify(envelope, null, 2);
}

export interface ParseSaveResult<T> {
  ok: boolean;
  envelope?: SaveEnvelope<T>;
  error?: string;
}

export function parseSaveEnvelope<T>(
  rawJson: string,
  expectedAppId: string,
  minSchemaVersion = 1
): ParseSaveResult<T> {
  try {
    const parsed = JSON.parse(rawJson) as Partial<SaveEnvelope<T>>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Save payload is not a JSON object.' };
    }
    if (parsed.appId !== expectedAppId) {
      return {
        ok: false,
        error: `Incompatible save appId "${String(parsed.appId)}" (expected "${expectedAppId}").`,
      };
    }
    if (
      typeof parsed.schemaVersion !== 'number' ||
      parsed.schemaVersion < minSchemaVersion
    ) {
      return {
        ok: false,
        error: `Unsupported save schemaVersion "${String(parsed.schemaVersion)}".`,
      };
    }
    if (parsed.payload === undefined) {
      return { ok: false, error: 'Missing payload in save file.' };
    }
    const recomputed = fnv1aHex(JSON.stringify(parsed.payload));
    if (typeof parsed.checksum === 'string' && parsed.checksum !== recomputed) {
      return { ok: false, error: 'Save checksum mismatch — file may be corrupted.' };
    }
    return {
      ok: true,
      envelope: parsed as SaveEnvelope<T>,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse save JSON.',
    };
  }
}

export function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

/**
 * Resolves the runtime global `localStorage` if present without importing DOM globals.
 * Falls back cleanly to an in-memory store in headless/Node environments.
 */
export function resolveDefaultKeyValueStore(): KeyValueStore {
  try {
    const g = globalThis as unknown as { localStorage?: KeyValueStore };
    if (
      g.localStorage &&
      typeof g.localStorage.getItem === 'function' &&
      typeof g.localStorage.setItem === 'function'
    ) {
      return g.localStorage;
    }
  } catch {
    // Restricted sandbox — fall back to memory store
  }
  return createMemoryStore();
}

export function saveToStore<T>(
  store: KeyValueStore,
  storageKey: string,
  appId: string,
  schemaVersion: number,
  payload: T
): { ok: boolean; serialized?: string; error?: string } {
  try {
    const serialized = serializeSaveEnvelope(appId, schemaVersion, payload);
    store.setItem(storageKey, serialized);
    return { ok: true, serialized };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to persist save state.',
    };
  }
}

export function loadFromStore<T>(
  store: KeyValueStore,
  storageKey: string,
  expectedAppId: string,
  minSchemaVersion = 1
): ParseSaveResult<T> {
  try {
    const raw = store.getItem(storageKey);
    if (!raw) {
      return { ok: false, error: 'No saved campaign found in slot.' };
    }
    return parseSaveEnvelope<T>(raw, expectedAppId, minSchemaVersion);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to read save slot.',
    };
  }
}

/**
 * Pure optional Supabase REST client shell (zero @supabase/* package dependency).
 * When no endpoint/key is supplied, runs as a clean disabled shell.
 */
export function createOptionalSupabaseShell(
  config?: CloudSyncConfig | null
): CloudSyncClient {
  if (!config || !config.endpointUrl || !config.anonKey) {
    return {
      enabled: false,
      async saveSnapshot() {
        return { ok: false, error: 'Cloud sync not configured (local persistence active).' };
      },
      async loadSnapshot() {
        return { ok: false, error: 'Cloud sync not configured (local persistence active).' };
      },
    };
  }

  const baseUrl = config.endpointUrl.replace(/\/+$/, '');
  const table = config.tableName ?? 'command_saves';

  return {
    enabled: true,
    async saveSnapshot<T>(slotId: string, envelope: SaveEnvelope<T>) {
      try {
        const res = await fetch(`${baseUrl}/rest/v1/${table}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: config.anonKey,
            Authorization: `Bearer ${config.anonKey}`,
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify({ slot_id: slotId, envelope }),
        });
        if (!res.ok) {
          return { ok: false, error: `Cloud save failed (HTTP ${res.status}).` };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error during cloud save.',
        };
      }
    },
    async loadSnapshot<T>(slotId: string) {
      try {
        const res = await fetch(
          `${baseUrl}/rest/v1/${table}?slot_id=eq.${encodeURIComponent(slotId)}&select=envelope`,
          {
            headers: {
              apikey: config.anonKey,
              Authorization: `Bearer ${config.anonKey}`,
            },
          }
        );
        if (!res.ok) {
          return { ok: false, error: `Cloud load failed (HTTP ${res.status}).` };
        }
        const rows = (await res.json()) as Array<{ envelope?: SaveEnvelope<T> }>;
        if (!rows || rows.length === 0 || !rows[0].envelope) {
          return { ok: false, error: 'No cloud save found for slot.' };
        }
        return { ok: true, envelope: rows[0].envelope };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error during cloud load.',
        };
      }
    },
  };
}
