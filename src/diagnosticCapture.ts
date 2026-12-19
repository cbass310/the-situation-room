/**
 * Gridiron Mogul v7.4.0 — Layer 6 Lightweight In-Memory Diagnostic Console Ring Buffer
 * & 1-Click Diagnostic Save Exporter (`src/diagnosticCapture.ts`).
 *
 * Strictly kept in memory (never written to localStorage or LeagueState) so
 * serializedSaveKb stays 100% untouched.
 */

import { LeagueState } from './types';
import { SAVE_SCHEMA_VERSION, serializeDynastyState } from './engine';

export const DIAGNOSTIC_APP_VERSION = '7.4.0';
const MAX_CONSOLE_RING_ENTRIES = 10;

export interface DiagnosticConsoleEntry {
  level: 'warn' | 'error' | 'window_error' | 'unhandled_rejection';
  timestampIso: string;
  message: string;
}

export interface DiagnosticSaveBundle {
  diagnosticFormat: 'gridiron-mogul-diagnostic-v1';
  exportedAtIso: string;
  appVersion: string;
  schemaVersion: string;
  activeScreen: string;
  seasonYear: number;
  phase: string;
  week: number;
  userTeamId: string;
  viewport: { width: number; height: number } | null;
  recentConsoleWarningsAndErrors: DiagnosticConsoleEntry[];
  saveState: LeagueState;
}

const consoleRingBuffer: DiagnosticConsoleEntry[] = [];
let installed = false;

function formatArg(arg: unknown): string {
  if (typeof arg === 'string') return arg;
  if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

function pushRingEntry(level: DiagnosticConsoleEntry['level'], args: unknown[]): void {
  const joined = args.map(formatArg).join(' ').replace(/\s+/g, ' ').trim().slice(0, 320);
  if (!joined) return;
  consoleRingBuffer.push({
    level,
    timestampIso: new Date().toISOString(),
    message: joined,
  });
  while (consoleRingBuffer.length > MAX_CONSOLE_RING_ENTRIES) {
    consoleRingBuffer.shift();
  }
}

/**
 * Installs a lightweight in-memory capture hook on console.warn, console.error,
 * window error, and unhandledrejection. Idempotent; safe in SSR/Node.
 */
export function installDiagnosticConsoleCapture(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);

  console.warn = (...args: unknown[]) => {
    pushRingEntry('warn', args);
    origWarn(...args);
  };

  console.error = (...args: unknown[]) => {
    pushRingEntry('error', args);
    origError(...args);
  };

  window.addEventListener('error', (evt) => {
    pushRingEntry('window_error', [evt.message || evt.error || 'Window error']);
  });

  window.addEventListener('unhandledrejection', (evt) => {
    pushRingEntry('unhandled_rejection', [evt.reason || 'Unhandled rejection']);
  });
}

export function getRecentDiagnosticConsoleEntries(): DiagnosticConsoleEntry[] {
  return consoleRingBuffer.slice(-MAX_CONSOLE_RING_ENTRIES);
}

export function buildDiagnosticSaveBundle(params: {
  state: LeagueState;
  activeScreen: string;
}): DiagnosticSaveBundle {
  const serialized = serializeDynastyState(params.state);
  const viewport =
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : null;

  return {
    diagnosticFormat: 'gridiron-mogul-diagnostic-v1',
    exportedAtIso: new Date().toISOString(),
    appVersion: DIAGNOSTIC_APP_VERSION,
    schemaVersion: SAVE_SCHEMA_VERSION,
    activeScreen: params.activeScreen,
    seasonYear: serialized.seasonYear,
    phase: serialized.phase,
    week: serialized.week,
    userTeamId: serialized.userTeamId,
    viewport,
    recentConsoleWarningsAndErrors: getRecentDiagnosticConsoleEntries(),
    saveState: serialized,
  };
}

export function downloadDiagnosticSaveBundle(params: {
  state: LeagueState;
  activeScreen: string;
}): DiagnosticSaveBundle {
  const bundle = buildDiagnosticSaveBundle(params);
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__lastDiagnosticSaveBundle = bundle;
  }
  const userTeam =
    params.state.owners.find((o) => o.id === params.state.userTeamId) || params.state.owners[0];
  const abbr = (userTeam?.abbr || 'NFU').toLowerCase();
  const filename = `gridiron-mogul-diagnostic-${abbr}-s${params.state.seasonYear}-w${params.state.week}.json`;

  if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return bundle;
}
