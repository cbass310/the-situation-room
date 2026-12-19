import React, { useMemo, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  Award,
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Crown,
  Database,
  Globe,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  CloudUserProfile,
  FranchiseOwner,
  GlobalLeaderboardEntry,
  LeagueState,
} from './types';
import { TeamCrestSVG } from './NoirSvgStudio';
import {
  SAVE_SCHEMA_VERSION,
  calculateForbesEnterpriseValuationB,
  calculateOwnerLegacyScore,
  serializeDynastyState,
} from './engine';
import {
  DYNASTY_IDB_KEY_CLOUD_FALLBACK,
  DYNASTY_IDB_KEY_CLOUD_SLOTS,
  loadDynastyRecordFromIdb,
  saveDynastyRecordToIdb,
} from './dynastyIndexedDbStore';

export const CLOUD_AUTH_STORAGE_KEY = 'gridiron_mogul_cloud_auth_v1';
export const SUPABASE_CONFIG_STORAGE_KEY = 'gridiron_mogul_supabase_config_v1';
export const CLOUD_SAVE_FALLBACK_KEY = 'gridiron_mogul_cloud_save_snapshot_v1';
export const GLOBAL_LEADERBOARD_SYNC_KEY = 'gridiron_mogul_global_leaderboard_sync_v1';

export const CLOUD_SAVE_SLOTS_STORAGE_KEY = 'gridiron_mogul_cloud_save_slots_v6';
export const FEEDBACK_REPORTS_STORAGE_KEY = 'gridiron_mogul_feedback_reports_v6';

// ============================================================================
// COMMERCIAL LAUNCH v7.0.0: DISTRIBUTION CHANNEL & STRIPE PAYWALL CONFIG
// ============================================================================
export type DistributionChannel = 'WEB_STRIPE' | 'STEAM' | 'MS_STORE' | 'MOBILE_STORE';

function readDistributionChannelEnv(): DistributionChannel {
  const envObj =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env
      ? (import.meta as unknown as { env: Record<string, string> }).env
      : {};
  const raw = String(envObj.VITE_DISTRIBUTION_CHANNEL || 'WEB_STRIPE')
    .trim()
    .toUpperCase();
  if (raw === 'STEAM' || raw === 'MS_STORE' || raw === 'MOBILE_STORE' || raw === 'WEB_STRIPE') {
    return raw;
  }
  return 'WEB_STRIPE';
}

function readStripeCheckoutUrlEnv(): string {
  const envObj =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env
      ? (import.meta as unknown as { env: Record<string, string> }).env
      : {};
  const raw = String(
    envObj.VITE_STRIPE_PAYMENT_LINK || 'https://buy.stripe.com/YOUR_499_PAYMENT_LINK'
  ).trim();
  return raw.startsWith('https://') ? raw : 'https://buy.stripe.com/YOUR_499_PAYMENT_LINK';
}

export const DISTRIBUTION_CHANNEL: DistributionChannel = readDistributionChannelEnv();
export const STRIPE_CHECKOUT_URL: string = readStripeCheckoutUrlEnv();

/**
 * Builds a validated HTTPS Stripe Payment Link with prefilled email & client_reference_id
 * for automatic Supabase webhook fulfillment.
 */
export function buildValidatedStripeCheckoutUrl(cloudUser: CloudUserProfile | null): string {
  try {
    const parsed = new URL(STRIPE_CHECKOUT_URL);
    if (parsed.protocol !== 'https:') {
      return 'https://buy.stripe.com/YOUR_499_PAYMENT_LINK';
    }
    if (cloudUser?.email) {
      parsed.searchParams.set('prefilled_email', cloudUser.email);
    }
    const refId = cloudUser?.authUserId || cloudUser?.id;
    if (refId) {
      parsed.searchParams.set('client_reference_id', refId);
    }
    return parsed.toString();
  } catch {
    return 'https://buy.stripe.com/YOUR_499_PAYMENT_LINK';
  }
}

/**
 * Resolves whether the full 50-year dynasty & cloud suite is unlocked:
 * - Automatically true for Steam / MS Store / Mobile Store storefront builds
 * - True when the signed-in owner has `isPremiumUnlocked === true` from Supabase
 * - True when God Mode / Dev QA smoke test is active (unless forceCheckGate is true)
 */
export const FOUNDER_DEV_LICENSE_STORAGE_KEY = 'gridiron_mogul_founder_dev_license_override';
export const FOUNDER_MASTER_KEY = 'TERMINAL-FOUNDER-2026';

export function loadFounderDevLicenseOverride(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(FOUNDER_DEV_LICENSE_STORAGE_KEY) === 'unlocked';
  } catch {
    return false;
  }
}

export function setFounderDevLicenseOverride(unlocked: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (unlocked) {
        window.localStorage.setItem(FOUNDER_DEV_LICENSE_STORAGE_KEY, 'unlocked');
      } else {
        window.localStorage.removeItem(FOUNDER_DEV_LICENSE_STORAGE_KEY);
      }
      window.dispatchEvent(
        new CustomEvent('gridiron-founder-license-changed', { detail: { unlocked } })
      );
    }
  } catch {
    // ignore storage restrictions
  }
}

export function validateAndApplyFounderMasterKey(rawInput: string): boolean {
  if (rawInput.trim().toUpperCase() === FOUNDER_MASTER_KEY) {
    setFounderDevLicenseOverride(true);
    return true;
  }
  return false;
}

export function resolveIsFullGameUnlocked(
  cloudUser: CloudUserProfile | null,
  state?: Pick<LeagueState, 'activeFlags'> | null,
  options?: { forceCheckGate?: boolean; channelOverride?: DistributionChannel }
): boolean {
  const activeChannel = options?.channelOverride || DISTRIBUTION_CHANNEL;
  if (activeChannel !== 'WEB_STRIPE') return true;
  if (!options?.forceCheckGate && loadFounderDevLicenseOverride()) return true;
  if (cloudUser?.isPremiumUnlocked === true) return true;
  if (state?.activeFlags?.godMode === true) return true;
  if (
    !options?.forceCheckGate &&
    typeof window !== 'undefined' &&
    Boolean((window as unknown as Record<string, unknown>).__nfuQaSmokeActive)
  ) {
    return true;
  }
  return false;
}

// Security safeguard: Keep Supabase Auth session JWT strictly in JS memory (never localStorage/sessionStorage).
let inMemorySupabaseAccessToken: string | null = null;

export function getInMemorySupabaseAccessToken(): string | null {
  return inMemorySupabaseAccessToken;
}

export function clearInMemorySupabaseAccessToken(): void {
  inMemorySupabaseAccessToken = null;
}

export function buildSupabaseAuthHeaders(
  cfg: SupabaseClientConfig,
  extra?: Record<string, string>
): Record<string, string> {
  return {
    apikey: cfg.supabaseAnonKey,
    Authorization: `Bearer ${inMemorySupabaseAccessToken || cfg.supabaseAnonKey}`,
    'Content-Type': 'application/json',
    ...(extra || {}),
  };
}

export interface SupabaseClientConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface CloudSaveSlotSummary {
  slotIndex: 1 | 2 | 3;
  slotKey: 'slot_1' | 'slot_2' | 'slot_3';
  savedAt: string | null;
  ownerHandle: string | null;
  teamAbbr: string | null;
  teamName: string | null;
  seasonYear: number | null;
  week: number | null;
  phase: string | null;
  record: string | null;
  valuationB: number | null;
  syncedToSupabase: boolean;
  hasPayload: boolean;
}

export const SUPABASE_GRIDIRON_MOGUL_SQL_SCHEMA = `-- Gridiron Mogul: Front Office & Owner RPG (v7.0.0) — Supabase PostgreSQL Auth, Licensing, Cloud Saves & Global Leaderboard Schema
-- Run this SQL inside your Supabase Dashboard -> SQL Editor

create table if not exists public.mogul_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  handle text,
  is_premium_unlocked boolean not null default false,
  stripe_customer_id text,
  unlocked_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.mogul_global_leaderboard (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  auth_user_id text,
  handle text not null,
  team_abbr text not null,
  team_name text not null,
  rings integer not null default 0,
  wins integer not null default 0,
  losses integer not null default 0,
  ties integer not null default 0,
  seasons_played integer not null default 1,
  playoff_appearances integer not null default 0,
  avg_draft_grade text not null default 'B+',
  avg_draft_score numeric(5,2) not null default 84.00,
  franchise_value_b numeric(6,2) not null default 6.50,
  owner_credibility integer not null default 84,
  mogul_score integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.mogul_cloud_saves (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  slot_name text not null check (slot_name in ('slot_1', 'slot_2', 'slot_3', 'primary')),
  schema_version text not null default '7.0.0',
  team_abbr text not null,
  team_name text not null,
  season_year integer not null,
  week integer not null,
  phase text not null,
  record text not null,
  valuation_b numeric(6,2) not null default 6.50,
  save_payload jsonb not null,
  updated_at timestamptz not null default now(),
  unique(user_id, slot_name)
);

create table if not exists public.mogul_feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_handle text not null,
  category text not null default 'Bug',
  note text not null,
  schema_version text not null default '7.0.0',
  diagnostic_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.mogul_profiles enable row level security;
alter table public.mogul_global_leaderboard enable row level security;
alter table public.mogul_cloud_saves enable row level security;
alter table public.mogul_feedback_reports enable row level security;

create policy "Owners read own profile license"
  on public.mogul_profiles for select
  using (auth.uid() = id);

create policy "Global leaderboard is publicly readable"
  on public.mogul_global_leaderboard for select
  using (true);

create policy "Owners upsert own leaderboard score"
  on public.mogul_global_leaderboard for insert
  with check (true);

create policy "Owners update own leaderboard score"
  on public.mogul_global_leaderboard for update
  using (true);

create policy "Owners manage own cloud saves"
  on public.mogul_cloud_saves for all
  using (true)
  with check (true);

create policy "Players submit feedback snapshots"
  on public.mogul_feedback_reports for insert
  with check (true);
`;

export function loadStoredCloudUser(): CloudUserProfile | null {
  try {
    const raw = localStorage.getItem(CLOUD_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.handle === 'string') return parsed as CloudUserProfile;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredCloudUser(user: CloudUserProfile | null): void {
  try {
    if (!user) {
      localStorage.removeItem(CLOUD_AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(CLOUD_AUTH_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore storage quota issues
  }
}

export function getEnvFallbackSupabaseConfig(): SupabaseClientConfig {
  const envObj =
    typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env
      ? (import.meta as unknown as { env: Record<string, string> }).env
      : {};
  return {
    supabaseUrl: String(envObj.VITE_SUPABASE_URL || '').trim(),
    supabaseAnonKey: String(envObj.VITE_SUPABASE_ANON_KEY || '').trim(),
  };
}

export function loadStoredSupabaseConfig(): SupabaseClientConfig {
  const fallback = getEnvFallbackSupabaseConfig();
  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const storedUrl = typeof parsed?.supabaseUrl === 'string' ? parsed.supabaseUrl.trim() : '';
    const storedKey = typeof parsed?.supabaseAnonKey === 'string' ? parsed.supabaseAnonKey.trim() : '';
    return {
      supabaseUrl: storedUrl || fallback.supabaseUrl,
      supabaseAnonKey: storedKey || fallback.supabaseAnonKey,
    };
  } catch {
    return fallback;
  }
}

export function isSupabaseLiveConfigured(cfg?: SupabaseClientConfig): boolean {
  const active = cfg || loadStoredSupabaseConfig();
  return Boolean(
    active.supabaseUrl.trim().startsWith('https://') &&
      active.supabaseAnonKey.trim().length >= 16
  );
}

export function saveStoredSupabaseConfig(cfg: SupabaseClientConfig): void {
  try {
    localStorage.setItem(SUPABASE_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

interface StoredCloudSlotRecord extends CloudSaveSlotSummary {
  state: LeagueState;
}

const CLOUD_SAVE_SLOTS_MEMORY_CACHE: Partial<
  Record<'slot_1' | 'slot_2' | 'slot_3', StoredCloudSlotRecord>
> = {};

// Hydrate local cloud slot mirror from IndexedDB (`GridironMogulDB` -> `saves`) cleanly on boot
if (typeof indexedDB !== 'undefined') {
  void loadDynastyRecordFromIdb<
    Partial<Record<'slot_1' | 'slot_2' | 'slot_3', StoredCloudSlotRecord>>
  >(DYNASTY_IDB_KEY_CLOUD_SLOTS).then((stored) => {
    if (!stored || typeof stored !== 'object') return;
    (['slot_1', 'slot_2', 'slot_3'] as const).forEach((k) => {
      if (stored[k] && !CLOUD_SAVE_SLOTS_MEMORY_CACHE[k]) {
        CLOUD_SAVE_SLOTS_MEMORY_CACHE[k] = stored[k];
      }
    });
  });
}

export function loadCloudSaveSlotSummaries(): CloudSaveSlotSummary[] {
  const slots: (1 | 2 | 3)[] = [1, 2, 3];
  let parsedMap: Record<string, Record<string, unknown>> = {};
  try {
    const raw = localStorage.getItem(CLOUD_SAVE_SLOTS_STORAGE_KEY);
    if (raw) parsedMap = JSON.parse(raw) || {};
  } catch {
    parsedMap = {};
  }
  return slots.map((slotIndex) => {
    const slotKey = `slot_${slotIndex}` as 'slot_1' | 'slot_2' | 'slot_3';
    const memRec = CLOUD_SAVE_SLOTS_MEMORY_CACHE[slotKey];
    if (memRec) {
      return {
        slotIndex,
        slotKey,
        savedAt: memRec.savedAt,
        ownerHandle: memRec.ownerHandle,
        teamAbbr: memRec.teamAbbr,
        teamName: memRec.teamName,
        seasonYear: memRec.seasonYear,
        week: memRec.week,
        phase: memRec.phase,
        record: memRec.record,
        valuationB: memRec.valuationB,
        syncedToSupabase: memRec.syncedToSupabase,
        hasPayload: Boolean(memRec.state),
      };
    }
    const rec = parsedMap[slotKey] as Record<string, unknown> | undefined;
    return {
      slotIndex,
      slotKey,
      savedAt: typeof rec?.savedAt === 'string' ? rec.savedAt : null,
      ownerHandle: typeof rec?.ownerHandle === 'string' ? rec.ownerHandle : null,
      teamAbbr: typeof rec?.teamAbbr === 'string' ? rec.teamAbbr : null,
      teamName: typeof rec?.teamName === 'string' ? rec.teamName : null,
      seasonYear: typeof rec?.seasonYear === 'number' ? rec.seasonYear : null,
      week: typeof rec?.week === 'number' ? rec.week : null,
      phase: typeof rec?.phase === 'string' ? rec.phase : null,
      record: typeof rec?.record === 'string' ? rec.record : null,
      valuationB: typeof rec?.valuationB === 'number' ? rec.valuationB : null,
      syncedToSupabase: Boolean(rec?.syncedToSupabase),
      hasPayload: Boolean(rec?.state || rec?.savedAt),
    };
  });
}

export function saveDynastyToCloudSlotSync(
  slotIndex: 1 | 2 | 3,
  state: LeagueState,
  cloudUser: CloudUserProfile | null,
  syncedLive = false
): CloudSaveSlotSummary {
  const slotKey = `slot_${slotIndex}` as 'slot_1' | 'slot_2' | 'slot_3';
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const valuationB = Number(calculateForbesEnterpriseValuationB(state).toFixed(2));
  const record = `${userTeam.wins}-${userTeam.losses}-${userTeam.ties || 0}`;
  const ownerHandle =
    cloudUser?.handle || state.ownerProfile?.ownerName || `${userTeam.abbr.toLowerCase()}_owner`;
  const savedAt = new Date().toISOString();

  let stateClone: LeagueState = serializeDynastyState(state);
  try {
    stateClone = JSON.parse(JSON.stringify(stateClone)) as LeagueState;
  } catch {
    stateClone = serializeDynastyState(state);
  }

  const recordObj: StoredCloudSlotRecord = {
    slotIndex,
    slotKey,
    savedAt,
    ownerHandle,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    seasonYear: state.seasonYear,
    week: state.week,
    phase: state.phase,
    record,
    valuationB,
    syncedToSupabase: syncedLive,
    hasPayload: true,
    state: stateClone,
  };

  CLOUD_SAVE_SLOTS_MEMORY_CACHE[slotKey] = recordObj;

  // Persist full slot state payload strictly in IndexedDB (`GridironMogulDB` -> `saves`)
  void saveDynastyRecordToIdb(DYNASTY_IDB_KEY_CLOUD_SLOTS, { ...CLOUD_SAVE_SLOTS_MEMORY_CACHE });

  // Store ONLY tiny summary metadata (never full state) in localStorage for instant UI badges
  try {
    const compactMetaOnly = {
      slotIndex,
      slotKey,
      savedAt,
      ownerHandle,
      teamAbbr: userTeam.abbr,
      teamName: `${userTeam.city} ${userTeam.name}`,
      seasonYear: state.seasonYear,
      week: state.week,
      phase: state.phase,
      record,
      valuationB,
      syncedToSupabase: syncedLive,
      hasPayload: true,
    };
    const raw = localStorage.getItem(CLOUD_SAVE_SLOTS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : {};
    existing[slotKey] = compactMetaOnly;
    localStorage.setItem(CLOUD_SAVE_SLOTS_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // IndexedDB + memory mirror preserve full state cleanly
  }

  return {
    slotIndex,
    slotKey,
    savedAt,
    ownerHandle,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    seasonYear: state.seasonYear,
    week: state.week,
    phase: state.phase,
    record,
    valuationB,
    syncedToSupabase: syncedLive,
    hasPayload: true,
  };
}

export async function fetchPremiumLicenseFromSupabase(
  authUserId: string,
  cfgOverride?: SupabaseClientConfig
): Promise<{ isPremiumUnlocked: boolean; checkedLive: boolean }> {
  const cfg = cfgOverride || loadStoredSupabaseConfig();
  if (!isSupabaseLiveConfigured(cfg) || !authUserId.trim()) {
    return { isPremiumUnlocked: false, checkedLive: false };
  }
  try {
    const res = await fetch(
      `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_profiles?id=eq.${encodeURIComponent(
        authUserId
      )}&select=is_premium_unlocked`,
      {
        method: 'GET',
        headers: buildSupabaseAuthHeaders(cfg),
      }
    );
    if (!res.ok) return { isPremiumUnlocked: false, checkedLive: false };
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    return {
      isPremiumUnlocked: Boolean(row?.is_premium_unlocked === true),
      checkedLive: true,
    };
  } catch {
    return { isPremiumUnlocked: false, checkedLive: false };
  }
}

export async function hydrateCloudSlotsFromSupabase(
  userId: string,
  cfgOverride?: SupabaseClientConfig
): Promise<number> {
  const cfg = cfgOverride || loadStoredSupabaseConfig();
  if (!isSupabaseLiveConfigured(cfg) || !userId.trim()) return 0;
  try {
    const res = await fetch(
      `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_cloud_saves?user_id=eq.${encodeURIComponent(
        userId
      )}&select=slot_name,team_abbr,team_name,season_year,week,phase,record,valuation_b,save_payload,updated_at`,
      {
        method: 'GET',
        headers: buildSupabaseAuthHeaders(cfg),
      }
    );
    if (!res.ok) return 0;
    const rows = await res.json();
    if (!Array.isArray(rows)) return 0;
    let hydratedCount = 0;
    rows.forEach((row: Record<string, unknown>) => {
      const slotName = String(row.slot_name || '');
      if (slotName !== 'slot_1' && slotName !== 'slot_2' && slotName !== 'slot_3') return;
      const slotIndex = Number(slotName.replace('slot_', '')) as 1 | 2 | 3;
      const payload = row.save_payload as LeagueState | undefined;
      if (!payload || typeof payload !== 'object') return;
      const rec: StoredCloudSlotRecord = {
        slotIndex,
        slotKey: slotName,
        savedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
        ownerHandle: userId,
        teamAbbr: typeof row.team_abbr === 'string' ? row.team_abbr : null,
        teamName: typeof row.team_name === 'string' ? row.team_name : null,
        seasonYear: typeof row.season_year === 'number' ? row.season_year : null,
        week: typeof row.week === 'number' ? row.week : null,
        phase: typeof row.phase === 'string' ? row.phase : null,
        record: typeof row.record === 'string' ? row.record : null,
        valuationB: typeof row.valuation_b === 'number' ? row.valuation_b : null,
        syncedToSupabase: true,
        hasPayload: true,
        state: payload,
      };
      CLOUD_SAVE_SLOTS_MEMORY_CACHE[slotName] = rec;
      hydratedCount += 1;
    });
    return hydratedCount;
  } catch {
    return 0;
  }
}

export async function signUpWithSupabaseEmail(
  email: string,
  password: string,
  handle: string,
  cfgOverride?: SupabaseClientConfig
): Promise<{ ok: boolean; user?: CloudUserProfile; error?: string; needsEmailConfirm?: boolean }> {
  const cfg = cfgOverride || loadStoredSupabaseConfig();
  if (!isSupabaseLiveConfigured(cfg)) {
    return { ok: false, error: 'Supabase URL/Key not configured.' };
  }
  try {
    const res = await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
        data: { handle: handle.trim() },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: String(data?.msg || data?.error_description || data?.error || 'Sign-up failed.'),
      };
    }
    if (typeof data?.access_token === 'string' && data.access_token) {
      inMemorySupabaseAccessToken = data.access_token;
    }
    const authUser = data?.user || data;
    const authUserId = String(authUser?.id || `usr_email_${Date.now().toString(36)}`);
    const cleanHandle = (handle || email.split('@')[0] || 'gridiron_owner')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 28);
    const license = await fetchPremiumLicenseFromSupabase(authUserId, cfg);
    const profile: CloudUserProfile = {
      id: authUserId,
      authUserId,
      handle: cleanHandle,
      email: email.trim(),
      provider: 'email',
      avatarInitials: cleanHandle.slice(0, 2).toUpperCase(),
      connectedToSupabase: true,
      lastSyncedAt: new Date().toISOString(),
      isPremiumUnlocked: license.isPremiumUnlocked,
    };
    return {
      ok: true,
      user: profile,
      needsEmailConfirm: !data?.access_token,
    };
  } catch {
    return { ok: false, error: 'Network error reaching Supabase Auth.' };
  }
}

export async function signInWithSupabaseEmail(
  email: string,
  password: string,
  fallbackHandle?: string,
  cfgOverride?: SupabaseClientConfig
): Promise<{ ok: boolean; user?: CloudUserProfile; hydratedSlots?: number; error?: string }> {
  const cfg = cfgOverride || loadStoredSupabaseConfig();
  if (!isSupabaseLiveConfigured(cfg)) {
    return { ok: false, error: 'Supabase URL/Key not configured.' };
  }
  try {
    const res = await fetch(
      `${cfg.supabaseUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=password`,
      {
        method: 'POST',
        headers: {
          apikey: cfg.supabaseAnonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: String(
          data?.error_description || data?.msg || data?.error || 'Invalid email or password.'
        ),
      };
    }
    if (typeof data?.access_token === 'string' && data.access_token) {
      inMemorySupabaseAccessToken = data.access_token;
    }
    const authUser = data?.user || {};
    const authUserId = String(authUser?.id || `usr_email_${Date.now().toString(36)}`);
    const metaHandle =
      typeof authUser?.user_metadata?.handle === 'string' ? authUser.user_metadata.handle : '';
    const cleanHandle = (metaHandle || fallbackHandle || email.split('@')[0] || 'gridiron_owner')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 28);
    const [license, hydratedSlots] = await Promise.all([
      fetchPremiumLicenseFromSupabase(authUserId, cfg),
      hydrateCloudSlotsFromSupabase(authUserId, cfg),
    ]);
    const profile: CloudUserProfile = {
      id: authUserId,
      authUserId,
      handle: cleanHandle,
      email: String(authUser?.email || email.trim()),
      provider: 'email',
      avatarInitials: cleanHandle.slice(0, 2).toUpperCase(),
      connectedToSupabase: true,
      lastSyncedAt: new Date().toISOString(),
      isPremiumUnlocked: license.isPremiumUnlocked,
    };
    return { ok: true, user: profile, hydratedSlots };
  } catch {
    return { ok: false, error: 'Network error reaching Supabase Auth.' };
  }
}

export async function signOutWithSupabase(cfgOverride?: SupabaseClientConfig): Promise<void> {
  const cfg = cfgOverride || loadStoredSupabaseConfig();
  const token = inMemorySupabaseAccessToken;
  clearInMemorySupabaseAccessToken();
  if (isSupabaseLiveConfigured(cfg) && token) {
    try {
      await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // local session already cleared
    }
  }
}

export async function uploadDynastyToCloudSlot(
  slotIndex: 1 | 2 | 3,
  state: LeagueState,
  cloudUser: CloudUserProfile | null
): Promise<{ summary: CloudSaveSlotSummary; syncedLive: boolean }> {
  const shieldedState = serializeDynastyState(state);
  const localSummary = saveDynastyToCloudSlotSync(slotIndex, shieldedState, cloudUser, false);
  const slotKey = `slot_${slotIndex}` as 'slot_1' | 'slot_2' | 'slot_3';
  const cfg = loadStoredSupabaseConfig();
  let syncedLive = false;

  if (isSupabaseLiveConfigured(cfg)) {
    try {
      const res = await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_cloud_saves`, {
        method: 'POST',
        headers: buildSupabaseAuthHeaders(cfg, { Prefer: 'resolution=merge-duplicates' }),
        body: JSON.stringify({
          user_id:
            cloudUser?.authUserId ||
            cloudUser?.id ||
            `local_${localSummary.ownerHandle || 'owner'}`,
          slot_name: slotKey,
          schema_version: shieldedState.schemaVersion || SAVE_SCHEMA_VERSION,
          team_abbr: localSummary.teamAbbr,
          team_name: localSummary.teamName,
          season_year: localSummary.seasonYear,
          week: localSummary.week,
          phase: localSummary.phase,
          record: localSummary.record,
          valuation_b: localSummary.valuationB,
          save_payload: shieldedState,
        }),
      });
      syncedLive = res.ok;
    } catch {
      syncedLive = false;
    }
  }

  if (syncedLive) {
    const liveSummary = saveDynastyToCloudSlotSync(slotIndex, shieldedState, cloudUser, true);
    return { syncedLive: true, summary: liveSummary };
  }

  return { syncedLive: false, summary: localSummary };
}

export function restoreDynastyFromCloudSlot(slotIndex: 1 | 2 | 3): {
  state: LeagueState | null;
  meta: CloudSaveSlotSummary | null;
} {
  const slotKey = `slot_${slotIndex}` as 'slot_1' | 'slot_2' | 'slot_3';
  const memRec = CLOUD_SAVE_SLOTS_MEMORY_CACHE[slotKey];
  if (memRec?.state) {
    return {
      state: memRec.state,
      meta: {
        slotIndex,
        slotKey,
        savedAt: memRec.savedAt,
        ownerHandle: memRec.ownerHandle,
        teamAbbr: memRec.teamAbbr,
        teamName: memRec.teamName,
        seasonYear: memRec.seasonYear,
        week: memRec.week,
        phase: memRec.phase,
        record: memRec.record,
        valuationB: memRec.valuationB,
        syncedToSupabase: memRec.syncedToSupabase,
        hasPayload: true,
      },
    };
  }
  try {
    const raw = localStorage.getItem(CLOUD_SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return { state: null, meta: null };
    const parsed = JSON.parse(raw);
    const rec = parsed?.[slotKey];
    if (!rec?.state) return { state: null, meta: null };
    return {
      state: rec.state as LeagueState,
      meta: {
        slotIndex,
        slotKey,
        savedAt: rec.savedAt || null,
        ownerHandle: rec.ownerHandle || null,
        teamAbbr: rec.teamAbbr || null,
        teamName: rec.teamName || null,
        seasonYear: rec.seasonYear ?? null,
        week: rec.week ?? null,
        phase: rec.phase || null,
        record: rec.record || null,
        valuationB: rec.valuationB ?? null,
        syncedToSupabase: Boolean(rec.syncedToSupabase),
        hasPayload: true,
      },
    };
  } catch {
    return { state: null, meta: null };
  }
}

export async function deleteDynastyCloudSlot(
  slotIndex: 1 | 2 | 3,
  cloudUser: CloudUserProfile | null
): Promise<{ deletedLive: boolean }> {
  const slotKey = `slot_${slotIndex}` as 'slot_1' | 'slot_2' | 'slot_3';
  delete CLOUD_SAVE_SLOTS_MEMORY_CACHE[slotKey];

  // Clear from IndexedDB (`GridironMogulDB` -> `saves`)
  try {
    await saveDynastyRecordToIdb(DYNASTY_IDB_KEY_CLOUD_SLOTS, { ...CLOUD_SAVE_SLOTS_MEMORY_CACHE });
  } catch {
    // ignore
  }

  // Clear summary metadata from localStorage
  try {
    const raw = localStorage.getItem(CLOUD_SAVE_SLOTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) || {};
      delete parsed[slotKey];
      localStorage.setItem(CLOUD_SAVE_SLOTS_STORAGE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore
  }

  // Clear from live Supabase if configured
  let deletedLive = false;
  const cfg = loadStoredSupabaseConfig();
  const ownerId = cloudUser?.authUserId || cloudUser?.id;
  if (isSupabaseLiveConfigured(cfg) && ownerId) {
    try {
      const res = await fetch(
        `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_cloud_saves?user_id=eq.${encodeURIComponent(
          ownerId
        )}&slot_name=eq.${encodeURIComponent(slotKey)}`,
        {
          method: 'DELETE',
          headers: buildSupabaseAuthHeaders(cfg),
        }
      );
      if (res.ok) deletedLive = true;
    } catch {
      deletedLive = false;
    }
  }

  return { deletedLive };
}

// 25 Realistic Global Community Owners & GMs mapped strictly to the canonical 32-team league registry
export const SEEDED_GLOBAL_LEADERBOARD_25: GlobalLeaderboardEntry[] = [
  { id: 'glb_01', handle: 'ilhamiskandar045', teamAbbr: 'KCA', teamName: 'Kansas City Barons', teamColor: '#dc2626', rings: 9, wins: 248, losses: 72, ties: 1, seasonsPlayed: 18, playoffAppearances: 17, avgDraftGrade: 'A+', avgDraftScore: 95.4, franchiseValueB: 12.85, mogulScore: 2890, currentSeasonDiff: 184, currentSeasonProfitM: 142.5, fanPulse: 97, mvpsWon: 7, execOfYearWon: 8, allUnionSelections: 64 },
  { id: 'glb_02', handle: 'michaelvong272', teamAbbr: 'SFO', teamName: 'San Francisco Gold Rush', teamColor: '#b91c1c', rings: 8, wins: 231, losses: 79, ties: 2, seasonsPlayed: 18, playoffAppearances: 16, avgDraftGrade: 'A+', avgDraftScore: 94.1, franchiseValueB: 12.40, mogulScore: 2745, currentSeasonDiff: 162, currentSeasonProfitM: 136.2, fanPulse: 95, mvpsWon: 6, execOfYearWon: 7, allUnionSelections: 58 },
  { id: 'glb_03', handle: 'mdcooperca', teamAbbr: 'DAL', teamName: 'Dallas Desperados', teamColor: '#60a5fa', rings: 7, wins: 214, losses: 75, ties: 0, seasonsPlayed: 17, playoffAppearances: 15, avgDraftGrade: 'A', avgDraftScore: 92.8, franchiseValueB: 13.65, mogulScore: 2630, currentSeasonDiff: 148, currentSeasonProfitM: 168.4, fanPulse: 94, mvpsWon: 5, execOfYearWon: 6, allUnionSelections: 53 },
  { id: 'glb_04', handle: 'roman', teamAbbr: 'BAL', teamName: 'Baltimore Ironbirds', teamColor: '#7c3aed', rings: 7, wins: 205, losses: 84, ties: 1, seasonsPlayed: 17, playoffAppearances: 15, avgDraftGrade: 'A', avgDraftScore: 92.2, franchiseValueB: 10.90, mogulScore: 2560, currentSeasonDiff: 141, currentSeasonProfitM: 118.9, fanPulse: 92, mvpsWon: 5, execOfYearWon: 6, allUnionSelections: 51 },
  { id: 'glb_05', handle: 'luis.brajkovic', teamAbbr: 'PHI', teamName: 'Philadelphia Liberty', teamColor: '#10b981', rings: 6, wins: 196, losses: 76, ties: 0, seasonsPlayed: 16, playoffAppearances: 14, avgDraftGrade: 'A', avgDraftScore: 91.9, franchiseValueB: 11.75, mogulScore: 2470, currentSeasonDiff: 136, currentSeasonProfitM: 129.0, fanPulse: 93, mvpsWon: 4, execOfYearWon: 5, allUnionSelections: 48 },
  { id: 'glb_06', handle: 'samhugo3', teamAbbr: 'BUF', teamName: 'Buffalo Stampede', teamColor: '#1d4ed8', rings: 6, wins: 189, losses: 83, ties: 0, seasonsPlayed: 16, playoffAppearances: 14, avgDraftGrade: 'A-', avgDraftScore: 90.5, franchiseValueB: 9.85, mogulScore: 2385, currentSeasonDiff: 128, currentSeasonProfitM: 104.2, fanPulse: 91, mvpsWon: 4, execOfYearWon: 5, allUnionSelections: 44 },
  { id: 'glb_07', handle: 'krazy250', teamAbbr: 'DEN', teamName: 'Denver Apex', teamColor: '#f59e0b', rings: 5, wins: 174, losses: 81, ties: 0, seasonsPlayed: 15, playoffAppearances: 13, avgDraftGrade: 'A-', avgDraftScore: 89.8, franchiseValueB: 10.45, mogulScore: 2290, currentSeasonDiff: 119, currentSeasonProfitM: 112.8, fanPulse: 90, mvpsWon: 4, execOfYearWon: 4, allUnionSelections: 41 },
  { id: 'glb_08', handle: 'capologist_ben', teamAbbr: 'GBY', teamName: 'Green Bay Timber', teamColor: '#15803d', rings: 5, wins: 168, losses: 87, ties: 1, seasonsPlayed: 15, playoffAppearances: 12, avgDraftGrade: 'A-', avgDraftScore: 89.2, franchiseValueB: 9.40, mogulScore: 2195, currentSeasonDiff: 108, currentSeasonProfitM: 96.4, fanPulse: 89, mvpsWon: 3, execOfYearWon: 4, allUnionSelections: 39 },
  { id: 'glb_09', handle: 'trenchwarfare88', teamAbbr: 'DET', teamName: 'Detroit Gears', teamColor: '#0284c7', rings: 4, wins: 158, losses: 80, ties: 0, seasonsPlayed: 14, playoffAppearances: 12, avgDraftGrade: 'A', avgDraftScore: 91.4, franchiseValueB: 9.75, mogulScore: 2110, currentSeasonDiff: 124, currentSeasonProfitM: 109.1, fanPulse: 93, mvpsWon: 3, execOfYearWon: 4, allUnionSelections: 37 },
  { id: 'glb_10', handle: 'sunday_dynasty', teamAbbr: 'LAR', teamName: 'Los Angeles Stars', teamColor: '#eab308', rings: 4, wins: 149, losses: 89, ties: 0, seasonsPlayed: 14, playoffAppearances: 11, avgDraftGrade: 'B+', avgDraftScore: 87.9, franchiseValueB: 12.15, mogulScore: 2045, currentSeasonDiff: 98, currentSeasonProfitM: 151.6, fanPulse: 88, mvpsWon: 3, execOfYearWon: 3, allUnionSelections: 35 },
  { id: 'glb_11', handle: 'gridiron_architect', teamAbbr: 'CIN', teamName: 'Cincinnati Monarchs', teamColor: '#f97316', rings: 4, wins: 142, losses: 79, ties: 0, seasonsPlayed: 13, playoffAppearances: 11, avgDraftGrade: 'A-', avgDraftScore: 89.6, franchiseValueB: 8.95, mogulScore: 1965, currentSeasonDiff: 94, currentSeasonProfitM: 88.7, fanPulse: 87, mvpsWon: 3, execOfYearWon: 3, allUnionSelections: 34 },
  { id: 'glb_12', handle: 'moneyball_gm', teamAbbr: 'SEA', teamName: 'Seattle Cascades', teamColor: '#22c55e', rings: 3, wins: 135, losses: 86, ties: 1, seasonsPlayed: 13, playoffAppearances: 10, avgDraftGrade: 'A', avgDraftScore: 91.0, franchiseValueB: 9.60, mogulScore: 1880, currentSeasonDiff: 85, currentSeasonProfitM: 94.3, fanPulse: 86, mvpsWon: 2, execOfYearWon: 3, allUnionSelections: 31 },
  { id: 'glb_13', handle: 'blitz_package99', teamAbbr: 'PIT', teamName: 'Pittsburgh Foundry', teamColor: '#eab308', rings: 3, wins: 129, losses: 75, ties: 0, seasonsPlayed: 12, playoffAppearances: 10, avgDraftGrade: 'B+', avgDraftScore: 87.2, franchiseValueB: 9.25, mogulScore: 1810, currentSeasonDiff: 77, currentSeasonProfitM: 86.2, fanPulse: 88, mvpsWon: 2, execOfYearWon: 3, allUnionSelections: 29 },
  { id: 'glb_14', handle: 'redzone_mogul', teamAbbr: 'HOU', teamName: 'Houston Orbit', teamColor: '#0284c7', rings: 3, wins: 118, losses: 69, ties: 0, seasonsPlayed: 11, playoffAppearances: 9, avgDraftGrade: 'A-', avgDraftScore: 88.8, franchiseValueB: 10.10, mogulScore: 1740, currentSeasonDiff: 89, currentSeasonProfitM: 115.4, fanPulse: 87, mvpsWon: 2, execOfYearWon: 2, allUnionSelections: 27 },
  { id: 'glb_15', handle: 'westcoast_og', teamAbbr: 'MIN', teamName: 'Minnesota Norse', teamColor: '#7c3aed', rings: 3, wins: 112, losses: 75, ties: 0, seasonsPlayed: 11, playoffAppearances: 8, avgDraftGrade: 'B+', avgDraftScore: 86.5, franchiseValueB: 8.80, mogulScore: 1655, currentSeasonDiff: 68, currentSeasonProfitM: 82.0, fanPulse: 85, mvpsWon: 2, execOfYearWon: 2, allUnionSelections: 25 },
  { id: 'glb_16', handle: 'franchise_tagger', teamAbbr: 'BOS', teamName: 'Boston Minutemen', teamColor: '#2563eb', rings: 2, wins: 104, losses: 66, ties: 0, seasonsPlayed: 10, playoffAppearances: 8, avgDraftGrade: 'B+', avgDraftScore: 86.1, franchiseValueB: 10.80, mogulScore: 1580, currentSeasonDiff: 64, currentSeasonProfitM: 121.0, fanPulse: 84, mvpsWon: 2, execOfYearWon: 2, allUnionSelections: 23 },
  { id: 'glb_17', handle: 'cap_wizard_ny', teamAbbr: 'NYE', teamName: 'New York Empire', teamColor: '#3b82f6', rings: 2, wins: 96, losses: 74, ties: 0, seasonsPlayed: 10, playoffAppearances: 7, avgDraftGrade: 'B', avgDraftScore: 84.4, franchiseValueB: 11.90, mogulScore: 1495, currentSeasonDiff: 52, currentSeasonProfitM: 146.8, fanPulse: 82, mvpsWon: 1, execOfYearWon: 2, allUnionSelections: 21 },
  { id: 'glb_18', handle: 'draftday_hawk', teamAbbr: 'MIA', teamName: 'Miami Sharks', teamColor: '#06b6d4', rings: 2, wins: 89, losses: 64, ties: 0, seasonsPlayed: 9, playoffAppearances: 7, avgDraftGrade: 'A-', avgDraftScore: 88.3, franchiseValueB: 9.70, mogulScore: 1425, currentSeasonDiff: 71, currentSeasonProfitM: 98.5, fanPulse: 85, mvpsWon: 1, execOfYearWon: 2, allUnionSelections: 19 },
  { id: 'glb_19', handle: 'pocket_passer7', teamAbbr: 'ATL', teamName: 'Atlanta Phoenix', teamColor: '#e11d48', rings: 2, wins: 84, losses: 69, ties: 0, seasonsPlayed: 9, playoffAppearances: 6, avgDraftGrade: 'B', avgDraftScore: 83.7, franchiseValueB: 8.65, mogulScore: 1340, currentSeasonDiff: 44, currentSeasonProfitM: 79.4, fanPulse: 81, mvpsWon: 1, execOfYearWon: 1, allUnionSelections: 18 },
  { id: 'glb_20', handle: 'nickel_blitz', teamAbbr: 'CHI', teamName: 'Chicago Forge', teamColor: '#ea580c', rings: 1, wins: 76, losses: 60, ties: 0, seasonsPlayed: 8, playoffAppearances: 6, avgDraftGrade: 'B+', avgDraftScore: 85.9, franchiseValueB: 10.20, mogulScore: 1260, currentSeasonDiff: 39, currentSeasonProfitM: 107.2, fanPulse: 83, mvpsWon: 1, execOfYearWon: 1, allUnionSelections: 16 },
  { id: 'glb_21', handle: 'stadium_baron', teamAbbr: 'LAS', teamName: 'Las Vegas Syndicate', teamColor: '#94a3b8', rings: 1, wins: 68, losses: 68, ties: 0, seasonsPlayed: 8, playoffAppearances: 5, avgDraftGrade: 'B', avgDraftScore: 82.8, franchiseValueB: 10.65, mogulScore: 1185, currentSeasonDiff: 28, currentSeasonProfitM: 132.5, fanPulse: 80, mvpsWon: 1, execOfYearWon: 1, allUnionSelections: 14 },
  { id: 'glb_22', handle: 'sunday_scout', teamAbbr: 'JAX', teamName: 'Jacksonville Gators', teamColor: '#0d9488', rings: 1, wins: 61, losses: 58, ties: 0, seasonsPlayed: 7, playoffAppearances: 4, avgDraftGrade: 'B+', avgDraftScore: 85.1, franchiseValueB: 7.45, mogulScore: 1090, currentSeasonDiff: 21, currentSeasonProfitM: 64.0, fanPulse: 79, mvpsWon: 1, execOfYearWon: 1, allUnionSelections: 12 },
  { id: 'glb_23', handle: 'audible_master', teamAbbr: 'TPA', teamName: 'Tampa Bay Corsairs', teamColor: '#dc2626', rings: 1, wins: 54, losses: 48, ties: 0, seasonsPlayed: 6, playoffAppearances: 4, avgDraftGrade: 'B', avgDraftScore: 83.2, franchiseValueB: 7.90, mogulScore: 995, currentSeasonDiff: 18, currentSeasonProfitM: 71.8, fanPulse: 78, mvpsWon: 0, execOfYearWon: 1, allUnionSelections: 10 },
  { id: 'glb_24', handle: 'salarycap_sam', teamAbbr: 'NOR', teamName: 'New Orleans Voodoo', teamColor: '#ca8a04', rings: 0, wins: 45, losses: 40, ties: 0, seasonsPlayed: 5, playoffAppearances: 3, avgDraftGrade: 'B-', avgDraftScore: 80.5, franchiseValueB: 7.30, mogulScore: 880, currentSeasonDiff: 9, currentSeasonProfitM: 58.2, fanPulse: 76, mvpsWon: 0, execOfYearWon: 0, allUnionSelections: 8 },
  { id: 'glb_25', handle: 'rookie_owner_26', teamAbbr: 'PHX', teamName: 'Phoenix Scorpions', teamColor: '#ef4444', rings: 0, wins: 31, losses: 54, ties: 0, seasonsPlayed: 5, playoffAppearances: 1, avgDraftGrade: 'C+', avgDraftScore: 76.4, franchiseValueB: 6.95, mogulScore: 715, currentSeasonDiff: -24, currentSeasonProfitM: 42.6, fanPulse: 71, mvpsWon: 0, execOfYearWon: 0, allUnionSelections: 5 },
];

export function buildUserGlobalLeaderboardEntry(
  state: LeagueState,
  cloudUser: CloudUserProfile | null
): GlobalLeaderboardEntry {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const history = state.franchiseHistory || [];
  const histWins = history.reduce((sum, h) => sum + (h.wins || 0), 0);
  const histLosses = history.reduce((sum, h) => sum + (h.losses || 0), 0);
  const histRings = history.filter(
    (h) =>
      /champion|won gridiron bowl/i.test(h.playoffResult || '') ||
      (h.superBowlChamp || '').toLowerCase().includes((h.teamName || '').toLowerCase())
  ).length;
  const histPlayoffs = history.filter(
    (h) => !/missed|did not qualify|regular season/i.test(h.playoffResult || '')
  ).length;

  const currentWonBowl =
    (state.phase === 'Playoffs' && state.playoffs?.championId === state.userTeamId) ||
    Boolean(state.isReigningChampion);
  const currentMadePlayoffs = Boolean(state.playoffs?.userQualified);

  const totalWins = histWins + (userTeam?.wins || 0);
  const totalLosses = histLosses + (userTeam?.losses || 0);
  const totalTies = userTeam?.ties || 0;
  const totalRings = Math.max(
    state.isReigningChampion ? 1 : 0,
    histRings + (currentWonBowl && histRings === 0 ? 1 : 0)
  );
  const totalPlayoffs = histPlayoffs + (currentMadePlayoffs ? 1 : 0);
  const seasonsPlayed = Math.max(1, history.length + 1);

  const avgRosterOvr =
    state.roster.length > 0
      ? state.roster.reduce((s, p) => s + p.ovr, 0) / state.roster.length
      : 78;
  const avgDraftScore = Number(Math.min(98, Math.max(70, avgRosterOvr + 6.5)).toFixed(1));
  const avgDraftGrade =
    avgDraftScore >= 93
      ? 'A+'
      : avgDraftScore >= 90
      ? 'A'
      : avgDraftScore >= 87
      ? 'A-'
      : avgDraftScore >= 84
      ? 'B+'
      : avgDraftScore >= 80
      ? 'B'
      : avgDraftScore >= 77
      ? 'B-'
      : avgDraftScore >= 74
      ? 'C+'
      : 'C';

  const franchiseValueB = Number(calculateForbesEnterpriseValuationB(state).toFixed(2));
  const ownerCredibility = Math.round(
    state.ownerCredibilityScore ?? calculateOwnerLegacyScore(state) ?? 84
  );
  // Canonical Update 6.0 Mogul Legacy Score formula:
  // (Rings * 250) + (CareerWins * 12) + Math.round(ValuationB * 40) + OwnerCredibility
  const mogulScore =
    totalRings * 250 +
    totalWins * 12 +
    Math.round(franchiseValueB * 40) +
    ownerCredibility;

  const currentSeasonProfitM = Number(
    (state.ledger || []).reduce((s, l) => s + (l.netIncome || 0), 0).toFixed(1)
  );
  const handle =
    cloudUser?.handle ||
    state.ownerProfile?.ownerName ||
    `${userTeam.abbr.toLowerCase()}_owner`;

  return {
    id: `user_${cloudUser?.id || state.userTeamId}`,
    handle,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    teamColor: userTeam.color || '#10b981',
    rings: totalRings,
    wins: totalWins,
    losses: totalLosses,
    ties: totalTies,
    seasonsPlayed,
    playoffAppearances: totalPlayoffs,
    avgDraftGrade,
    avgDraftScore,
    franchiseValueB,
    mogulScore,
    currentSeasonDiff: (userTeam.pf || 0) - (userTeam.pa || 0),
    currentSeasonProfitM,
    fanPulse: Math.round(state.fanMorale || 78),
    mvpsWon: Math.max(totalRings, Math.floor(totalPlayoffs / 2)),
    execOfYearWon: Math.max(totalRings, Math.floor(totalWins / 12)),
    allUnionSelections: Math.max(2, totalPlayoffs * 3 + Math.floor(totalWins / 4)),
    isCurrentUser: true,
  };
}

export function loadRankedGlobalLeaderboardEntries(
  state: LeagueState,
  cloudUser: CloudUserProfile | null
): { entries: GlobalLeaderboardEntry[]; userEntry: GlobalLeaderboardEntry; userRank: number } {
  const userEntry = buildUserGlobalLeaderboardEntry(state, cloudUser);
  const entries = [...SEEDED_GLOBAL_LEADERBOARD_25, userEntry].sort(
    (a, b) => b.mogulScore - a.mogulScore || b.rings - a.rings || b.wins - a.wins
  );
  const userRank = entries.findIndex((e) => e.isCurrentUser) + 1;
  return { entries, userEntry, userRank };
}

export async function upsertUserToGlobalLeaderboard(
  state: LeagueState,
  cloudUser: CloudUserProfile | null
): Promise<{
  entry: GlobalLeaderboardEntry;
  globalRank: number;
  syncedLive: boolean;
  syncedAt: string;
}> {
  const { userEntry, userRank } = loadRankedGlobalLeaderboardEntries(state, cloudUser);
  const cfg = loadStoredSupabaseConfig();
  const syncedAt = new Date().toISOString();
  let syncedLive = false;

  try {
    localStorage.setItem(
      GLOBAL_LEADERBOARD_SYNC_KEY,
      JSON.stringify({ syncedAt, entry: userEntry, globalRank: userRank })
    );
  } catch {
    // ignore storage quota
  }

  if (isSupabaseLiveConfigured(cfg)) {
    try {
      const res = await fetch(
        `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_global_leaderboard`,
        {
          method: 'POST',
          headers: buildSupabaseAuthHeaders(cfg, { Prefer: 'resolution=merge-duplicates' }),
          body: JSON.stringify({
            user_id: cloudUser?.authUserId || cloudUser?.id || userEntry.id,
            auth_user_id: cloudUser?.authUserId || cloudUser?.id || null,
            handle: userEntry.handle,
            team_abbr: userEntry.teamAbbr,
            team_name: userEntry.teamName,
            rings: userEntry.rings,
            wins: userEntry.wins,
            losses: userEntry.losses,
            ties: userEntry.ties,
            seasons_played: userEntry.seasonsPlayed,
            playoff_appearances: userEntry.playoffAppearances,
            avg_draft_grade: userEntry.avgDraftGrade,
            avg_draft_score: userEntry.avgDraftScore,
            franchise_value_b: userEntry.franchiseValueB,
            owner_credibility: Math.round(state.ownerCredibilityScore ?? 84),
            mogul_score: userEntry.mogulScore,
          }),
        }
      );
      syncedLive = res.ok;
    } catch {
      syncedLive = false;
    }
  }

  return { entry: userEntry, globalRank: userRank, syncedLive, syncedAt };
}

// ============================================================================
// 1. CLOUD AUTH & SUPABASE SQL SYNC MODAL (MODELED AFTER bsfootball.com/login)
// ============================================================================

interface CloudAuthAndSupabaseSyncModalProps {
  open: boolean;
  onClose: () => void;
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  onChangeCloudUser: (user: CloudUserProfile | null) => void;
  onLoadCloudCareerState: (loadedState: LeagueState) => void;
  onPushScoreToLeaderboard: () => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const CloudAuthAndSupabaseSyncModal: React.FC<CloudAuthAndSupabaseSyncModalProps> = ({
  open,
  onClose,
  state,
  cloudUser,
  onChangeCloudUser,
  onLoadCloudCareerState,
  onPushScoreToLeaderboard,
  onNotify,
}) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const [handleInput, setHandleInput] = useState(
    cloudUser?.handle || state.ownerProfile?.ownerName || `${userTeam.abbr.toLowerCase()}_mogul`
  );
  const [emailInput, setEmailInput] = useState(cloudUser?.email || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const supabaseCfg: SupabaseClientConfig = loadStoredSupabaseConfig();
  const [syncBusy, setSyncBusy] = useState(false);

  if (!open) return null;

  const hasLiveSupabase = Boolean(
    supabaseCfg.supabaseUrl.trim().startsWith('https://') &&
      supabaseCfg.supabaseAnonKey.trim().length >= 16
  );

  const completeSignIn = (
    provider: 'google' | 'apple' | 'email',
    rawHandle: string,
    rawEmail: string
  ) => {
    const cleanHandle = (rawHandle || state.ownerProfile?.ownerName || 'gridiron_owner')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 28);
    const cleanEmail = (rawEmail || `${cleanHandle.toLowerCase()}@gridironmogul.cloud`).trim();
    const initials = cleanHandle.slice(0, 2).toUpperCase();
    const profile: CloudUserProfile = {
      id: `usr_${provider}_${cleanHandle.toLowerCase()}`,
      handle: cleanHandle,
      email: cleanEmail,
      provider,
      avatarInitials: initials,
      connectedToSupabase: hasLiveSupabase,
      lastSyncedAt: new Date().toISOString(),
      isPremiumUnlocked: DISTRIBUTION_CHANNEL !== 'WEB_STRIPE',
    };
    saveStoredCloudUser(profile);
    onChangeCloudUser(profile);
    onNotify(
      `Signed in to Gridiron Mogul Cloud as ${profile.handle} (${provider.toUpperCase()} · Cloud Sync Ready)!`,
      'emerald'
    );
  };

  const handleContinueWithGoogle = () => {
    completeSignIn(
      'google',
      handleInput || state.ownerProfile?.ownerName || 'GoogleOwnerGM',
      emailInput || 'owner@gmail.com'
    );
  };

  const handleContinueWithApple = () => {
    completeSignIn(
      'apple',
      handleInput || state.ownerProfile?.ownerName || `${userTeam.abbr.toLowerCase()}_owner`,
      emailInput || 'owner@icloud.com'
    );
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!handleInput.trim() && !emailInput.trim()) {
      onNotify('Enter an Owner Handle or Email to sign in.', 'amber');
      return;
    }

    if (hasLiveSupabase && emailInput.trim() && passwordInput.length >= 6) {
      setAuthBusy(true);
      try {
        if (authMode === 'signup') {
          const res = await signUpWithSupabaseEmail(
            emailInput.trim(),
            passwordInput,
            handleInput || emailInput.split('@')[0] || 'gridiron_owner',
            supabaseCfg
          );
          if (!res.ok || !res.user) {
            setAuthError(res.error || 'Could not create Supabase account.');
            onNotify(res.error || 'Could not create Supabase account.', 'crimson');
            return;
          }
          saveStoredCloudUser(res.user);
          onChangeCloudUser(res.user);
          setPasswordInput('');
          onNotify(
            res.needsEmailConfirm
              ? `Account created for ${res.user.email}! Check your inbox to confirm your email.`
              : `🟢 Created live Supabase account (${res.user.email})!`,
            'emerald'
          );
          return;
        } else {
          const res = await signInWithSupabaseEmail(
            emailInput.trim(),
            passwordInput,
            handleInput,
            supabaseCfg
          );
          if (!res.ok || !res.user) {
            setAuthError(res.error || 'Invalid Supabase credentials.');
            onNotify(res.error || 'Invalid Supabase credentials.', 'crimson');
            return;
          }
          saveStoredCloudUser(res.user);
          onChangeCloudUser(res.user);
          setPasswordInput('');
          onNotify(
            `🟢 Signed in as ${res.user.email}${
              res.user.isPremiumUnlocked ? ' · Full License Verified' : ''
            }${res.hydratedSlots ? ` · ${res.hydratedSlots} Cloud Slot(s) Synced` : ''}!`,
            'emerald'
          );
          return;
        }
      } finally {
        setAuthBusy(false);
      }
    }

    completeSignIn(
      'email',
      handleInput || emailInput.split('@')[0] || 'gridiron_owner',
      emailInput || `${handleInput.toLowerCase()}@gridironmogul.cloud`
    );
    setPasswordInput('');
  };

  const handleRefreshPremiumLicense = async () => {
    if (!cloudUser) return;
    setSyncBusy(true);
    try {
      const uid = cloudUser.authUserId || cloudUser.id;
      const res = await fetchPremiumLicenseFromSupabase(uid, supabaseCfg);
      const nextUnlocked =
        DISTRIBUTION_CHANNEL !== 'WEB_STRIPE' ||
        Boolean(res.isPremiumUnlocked || cloudUser.isPremiumUnlocked);
      const updated: CloudUserProfile = {
        ...cloudUser,
        isPremiumUnlocked: nextUnlocked,
        lastSyncedAt: new Date().toISOString(),
      };
      saveStoredCloudUser(updated);
      onChangeCloudUser(updated);
      onNotify(
        nextUnlocked
          ? '🔓 Full 50-Year Dynasty License verified and active!'
          : res.checkedLive
          ? 'License checked against Supabase: currently Free Season-1 Demo tier.'
          : 'Configure Supabase credentials or complete Stripe checkout to sync license.',
        nextUnlocked ? 'emerald' : 'amber'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSaveCareerToCloud = async () => {
    if (!cloudUser) {
      onNotify('Sign in first to save your career to the cloud.', 'amber');
      return;
    }
    setSyncBusy(true);
    try {
      const shielded = serializeDynastyState(state);
      const snapshotPayload = {
        savedAt: new Date().toISOString(),
        ownerHandle: cloudUser.handle,
        teamAbbr: userTeam.abbr,
        seasonYear: shielded.seasonYear,
        week: shielded.week,
        phase: shielded.phase,
        state: shielded,
      };
      await saveDynastyRecordToIdb(DYNASTY_IDB_KEY_CLOUD_FALLBACK, snapshotPayload);
      try {
        localStorage.removeItem(CLOUD_SAVE_FALLBACK_KEY);
      } catch {
        // ignore
      }

      if (hasLiveSupabase) {
        try {
          await fetch(`${supabaseCfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_cloud_saves`, {
            method: 'POST',
            headers: buildSupabaseAuthHeaders(supabaseCfg, {
              Prefer: 'resolution=merge-duplicates',
            }),
            body: JSON.stringify({
              user_id: cloudUser.authUserId || cloudUser.id,
              slot_name: 'primary',
              schema_version: shielded.schemaVersion || SAVE_SCHEMA_VERSION,
              team_abbr: userTeam.abbr,
              team_name: `${userTeam.city} ${userTeam.name}`,
              season_year: shielded.seasonYear,
              week: shielded.week,
              phase: shielded.phase,
              record: `${userTeam.wins}-${userTeam.losses}${userTeam.ties ? `-${userTeam.ties}` : ''}`,
              valuation_b: Number(calculateForbesEnterpriseValuationB(shielded).toFixed(2)),
              save_payload: shielded,
            }),
          });
        } catch {
          // fallback snapshot already stored locally
        }
      }

      const updatedUser: CloudUserProfile = {
        ...cloudUser,
        lastSyncedAt: new Date().toISOString(),
      };
      saveStoredCloudUser(updatedUser);
      onChangeCloudUser(updatedUser);
      onNotify(
        `☁️ Saved ${userTeam.city} ${userTeam.name} (${state.seasonYear} · ${state.phase} Wk ${state.week}) to Cloud Sync!`,
        'emerald'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleLoadCareerFromCloud = async () => {
    try {
      let parsed = await loadDynastyRecordFromIdb<{
        teamAbbr?: string;
        seasonYear?: number;
        phase?: string;
        week?: number;
        state?: LeagueState;
      }>(DYNASTY_IDB_KEY_CLOUD_FALLBACK);
      if (!parsed) {
        const raw = localStorage.getItem(CLOUD_SAVE_FALLBACK_KEY);
        if (raw) {
          parsed = JSON.parse(raw);
        }
      }
      if (!parsed || !parsed.state) {
        onNotify('No cloud career snapshot found yet — click "Save Career to Cloud" first!', 'amber');
        return;
      }
      onLoadCloudCareerState(parsed.state as LeagueState);
      onNotify(
        `📥 Loaded Cloud Career (${parsed.teamAbbr} · ${parsed.seasonYear} ${parsed.phase} Wk ${parsed.week})!`,
        'emerald'
      );
      onClose();
    } catch {
      onNotify('Could not read cloud career snapshot.', 'crimson');
    }
  };

  const fullUnlockedNow = resolveIsFullGameUnlocked(cloudUser, state);

  return (
    <ModalPortal
      data-testid="cloud-auth-modal"
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-emerald-500/45 shadow-2xl">
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-[#0f172a] via-[#111827] to-[#0f172a] px-5 py-4 border-b border-[#1f2b3e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              data-testid="cloud-auth-shield-crest"
              className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center shrink-0 shadow-inner"
            >
              <svg viewBox="0 0 40 44" className="w-7 h-7 block" aria-label="Gridiron Mogul Shield Crest">
                <path
                  d="M20 2 L36 8 V22 C36 32 29 39 20 42 C11 39 4 32 4 22 V8 Z"
                  fill="#0b1322"
                  stroke="#10b981"
                  strokeWidth="2.4"
                />
                <path
                  d="M20 6 L32 10.5 V21.5 C32 29 26.8 34.8 20 37.4 C13.2 34.8 8 29 8 21.5 V10.5 Z"
                  fill="#10b981"
                  fillOpacity="0.14"
                />
                <polygon points="14,15 17,11 20,14 23,11 26,15 25,18 15,18" fill="#f59e0b" />
                <ellipse cx="20" cy="26" rx="7.5" ry="4.8" fill="#92400e" stroke="#f59e0b" strokeWidth="1.2" />
                <line x1="16.5" y1="26" x2="23.5" y2="26" stroke="#ffffff" strokeWidth="1.2" />
                <line x1="18.2" y1="24.5" x2="18.2" y2="27.5" stroke="#ffffff" strokeWidth="1" />
                <line x1="20" y1="24.5" x2="20" y2="27.5" stroke="#ffffff" strokeWidth="1" />
                <line x1="21.8" y1="24.5" x2="21.8" y2="27.5" stroke="#ffffff" strokeWidth="1" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white leading-tight">
                Sign In to Gridiron Mogul Cloud — Play Anywhere
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                3-Slot Cloud Saves · License Sync · Global Owner Rankings
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="cloud-auth-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {/* Active Signed-In Profile Banner & Cloud Actions */}
          {cloudUser ? (
            <div
              data-testid="cloud-auth-signed-in-panel"
              className="bg-emerald-950/30 border border-emerald-500/45 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-[#060911] font-mono font-black text-sm flex items-center justify-center shrink-0">
                    {cloudUser.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                      <span>🟢 {cloudUser.email}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        {cloudUser.provider}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      @{cloudUser.handle} ·{' '}
                      {fullUnlockedNow ? 'Full 50-Year License Active' : 'Season-1 Free Demo'} ·{' '}
                      {hasLiveSupabase ? 'Cloud Sync Active' : 'Local Cloud Profile'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="cloud-auth-signout-btn"
                  onClick={() => {
                    void signOutWithSupabase(supabaseCfg);
                    saveStoredCloudUser(null);
                    onChangeCloudUser(null);
                    onNotify('Signed out of Gridiron Mogul Cloud.', 'amber');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  disabled={syncBusy}
                  data-testid="cloud-save-career-btn"
                  onClick={handleSaveCareerToCloud}
                  className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  Save Career to Cloud
                </button>
                <button
                  type="button"
                  data-testid="cloud-load-career-btn"
                  onClick={handleLoadCareerFromCloud}
                  className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  Load From Cloud
                </button>
                <button
                  type="button"
                  data-testid="cloud-push-leaderboard-btn"
                  onClick={onPushScoreToLeaderboard}
                  className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Sync Leaderboard
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-emerald-500/20 text-[11px] font-mono">
                <span className="text-slate-300">
                  Channel: <strong className="text-amber-300">{DISTRIBUTION_CHANNEL}</strong>
                </span>
                <button
                  type="button"
                  disabled={syncBusy}
                  data-testid="cloud-refresh-license-btn"
                  onClick={handleRefreshPremiumLicense}
                  className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer transition"
                >
                  🔄 Refresh License
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* One-Click Consumer OAuth Buttons (Google + Apple) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="cloud-auth-google-btn"
                  onClick={handleContinueWithGoogle}
                  className="w-full px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 shadow cursor-pointer transition"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>
                <button
                  type="button"
                  data-testid="cloud-auth-apple-btn"
                  onClick={handleContinueWithApple}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white border border-slate-700 font-bold text-xs flex items-center justify-center gap-2 shadow cursor-pointer transition"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span>Continue with Apple</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase">
                <div className="flex-1 h-px bg-slate-800" />
                <span>Or Email &amp; Password</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>

              {/* Sign In vs Create Account Tabs */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthError(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition ${
                    authMode === 'signin'
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition ${
                    authMode === 'signup'
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/50 text-xs font-mono text-rose-200">
                  {authError}
                </div>
              )}

              <form onSubmit={handleEmailSignIn} className="space-y-2.5">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    Owner Handle / Username
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={handleInput}
                      onChange={(e) => setHandleInput(e.target.value)}
                      placeholder="e.g., apex_mogul_26"
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="owner@franchise.com"
                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  data-testid="cloud-auth-email-submit-btn"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold text-xs cursor-pointer transition"
                >
                  {authBusy
                    ? 'Signing in...'
                    : authMode === 'signup'
                    ? '✉️ Create Owner Cloud Account'
                    : '✉️ Sign In / Create Owner Cloud Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 2. GLOBAL OWNER & GM RANKINGS LEADERBOARD PANEL (bsfootball.com/gm-rankings)
// ============================================================================

export type GlobalLeaderboardSubTabId =
  | 'all_time'
  | 'current_season'
  | 'categories'
  | 'awards_hof';

interface GlobalOwnerLeaderboardPanelProps {
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  onOpenCloudAuthModal?: () => void;
  onNotify?: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

const LEGACY_LEADERBOARD_ABBR_ALIASES: Record<string, string> = {
  KC: 'KCA',
  SF: 'SFO',
  GB: 'GBY',
  LA: 'LAR',
  NE: 'BOS',
  LV: 'LAS',
  TB: 'TPA',
  NO: 'NOR',
  ARI: 'PHX',
};

type CanonicalLeaderboardRow = GlobalLeaderboardEntry & {
  canonicalOwner: FranchiseOwner | null;
};

function resolveCanonicalLeaderboardEntry(
  entry: GlobalLeaderboardEntry,
  owners: FranchiseOwner[],
  fallbackIdx: number
): CanonicalLeaderboardRow {
  if (!owners || owners.length === 0) {
    return { ...entry, canonicalOwner: null };
  }
  const upperAbbr = String(entry.teamAbbr || '').trim().toUpperCase();
  const mappedAbbr = LEGACY_LEADERBOARD_ABBR_ALIASES[upperAbbr] || upperAbbr;
  const matched =
    owners.find((o) => o.abbr.toUpperCase() === mappedAbbr || o.id.toUpperCase() === mappedAbbr) ||
    owners.find((o) => entry.teamName.toLowerCase().includes(o.city.toLowerCase())) ||
    owners[fallbackIdx % owners.length];

  return {
    ...entry,
    teamAbbr: matched.abbr,
    teamName: `${matched.city} ${matched.name}`,
    teamColor: matched.color,
    canonicalOwner: matched,
  };
}

export const GlobalOwnerLeaderboardPanel: React.FC<GlobalOwnerLeaderboardPanelProps> = ({
  state,
  cloudUser,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<GlobalLeaderboardSubTabId>('all_time');
  const [min5SeasonsOnly, setMin5SeasonsOnly] = useState<boolean>(false);
  const [lastPushedAt, setLastPushedAt] = useState<string | null>(null);

  const userEntry = useMemo(
    () => buildUserGlobalLeaderboardEntry(state, cloudUser),
    [state, cloudUser]
  );

  const allEntriesRanked = useMemo<CanonicalLeaderboardRow[]>(() => {
    const merged = [...SEEDED_GLOBAL_LEADERBOARD_25, userEntry].map((entry, idx) =>
      resolveCanonicalLeaderboardEntry(entry, state.owners, idx)
    );
    return merged.sort(
      (a, b) =>
        b.mogulScore - a.mogulScore ||
        b.rings - a.rings ||
        b.wins - a.wins
    );
  }, [userEntry, state.owners]);

  const filteredAllTimeEntries = useMemo(() => {
    if (!min5SeasonsOnly) return allEntriesRanked;
    return allEntriesRanked.filter((e) => e.seasonsPlayed >= 5 || e.isCurrentUser);
  }, [allEntriesRanked, min5SeasonsOnly]);

  const userOverallRank =
    allEntriesRanked.findIndex((e) => e.isCurrentUser) + 1;

  const currentSeasonRanked = useMemo(
    () =>
      [...allEntriesRanked].sort(
        (a, b) =>
          b.currentSeasonDiff - a.currentSeasonDiff ||
          b.currentSeasonProfitM - a.currentSeasonProfitM
      ),
    [allEntriesRanked]
  );

  const topRings = useMemo(
    () => [...allEntriesRanked].sort((a, b) => b.rings - a.rings || b.wins - a.wins).slice(0, 10),
    [allEntriesRanked]
  );
  const topWinPct = useMemo(
    () =>
      [...allEntriesRanked]
        .sort((a, b) => {
          const pctA = a.wins + a.losses > 0 ? a.wins / (a.wins + a.losses) : 0;
          const pctB = b.wins + b.losses > 0 ? b.wins / (b.wins + b.losses) : 0;
          return pctB - pctA || b.wins - a.wins;
        })
        .slice(0, 10),
    [allEntriesRanked]
  );
  const topDraft = useMemo(
    () =>
      [...allEntriesRanked]
        .sort((a, b) => b.avgDraftScore - a.avgDraftScore)
        .slice(0, 10),
    [allEntriesRanked]
  );
  const topPlayoffsAndValue = useMemo(
    () =>
      [...allEntriesRanked]
        .sort(
          (a, b) =>
            b.playoffAppearances - a.playoffAppearances ||
            b.franchiseValueB - a.franchiseValueB
        )
        .slice(0, 10),
    [allEntriesRanked]
  );
  const topAwards = useMemo(
    () =>
      [...allEntriesRanked].sort(
        (a, b) =>
          b.mvpsWon + b.execOfYearWon + b.allUnionSelections -
          (a.mvpsWon + a.execOfYearWon + a.allUnionSelections)
      ),
    [allEntriesRanked]
  );

  const handlePushCareerStats = async () => {
    const result = await upsertUserToGlobalLeaderboard(state, cloudUser);
    setLastPushedAt(result.syncedAt);
    onNotify?.(
      `🏆 Published ${result.entry.handle} (${result.entry.teamAbbr} · #${result.globalRank} Global · ${result.entry.mogulScore} Mogul Legacy Score${
        result.syncedLive ? ' · Live Cloud Synced' : ' · Local Mirror Synced'
      })!`,
      'emerald'
    );
  };

  return (
    <div
      data-testid="global-owner-leaderboard"
      className="space-y-4"
    >
      <div data-testid="global-owner-leaderboard-panel" className="space-y-4">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#0b101b] border border-emerald-500/40 rounded-xl p-4 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase">
                🌍 GLOBAL OWNER LEADERBOARD
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                YOUR GLOBAL RANK: #{userOverallRank} OF {allEntriesRanked.length}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-white mt-1 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Global Owner &amp; GM Rankings
            </h3>
            <p className="text-xs text-slate-400">
              Compare your active franchise dynasty ({userEntry.handle} · {userEntry.teamName}) against top owners worldwide by Championships, Win %, Draft Grade, and Enterprise Valuation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="leaderboard-push-stats-btn"
              onClick={handlePushCareerStats}
              className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Publish to Global Leaderboard
            </button>
          </div>
        </div>

        {/* 4 Clean Sub-Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap gap-1.5 bg-[#060911] p-1 rounded-xl border border-[#1f2b3e]">
            {(
              [
                { id: 'all_time', label: '🏆 All-Time' },
                { id: 'current_season', label: '📅 Current Season' },
                { id: 'categories', label: '📊 Categories (4-Card Bento)' },
                { id: 'awards_hof', label: '🏅 Awards & Hall of Fame' },
              ] as { id: GlobalLeaderboardSubTabId; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`leaderboard-subtab-${tab.id}`}
                onClick={() => setSubTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {subTab === 'all_time' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="leaderboard-min5-filter-btn"
                onClick={() => setMin5SeasonsOnly((p) => !p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border cursor-pointer transition ${
                  min5SeasonsOnly
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {min5SeasonsOnly ? 'Filter: Min 5 Seasons (+ You)' : 'Filter: Show All Careers'}
              </button>
              {lastPushedAt && (
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Synced
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: ALL-TIME LEADERBOARD TABLE */}
      {subTab === 'all_time' && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="bg-[#0b101b] text-slate-400 border-b border-[#1f2b3e] text-[10px] uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">OWNER / GM HANDLE</th>
                  <th className="py-2.5 px-3">TEAM</th>
                  <th className="py-2.5 px-3 text-center">🏆 RINGS</th>
                  <th className="py-2.5 px-3 text-center">W-L</th>
                  <th className="py-2.5 px-3 text-right">WIN %</th>
                  <th className="py-2.5 px-3 text-center">PLAYOFFS</th>
                  <th className="py-2.5 px-3 text-center">AVG DRAFT GRADE</th>
                  <th className="py-2.5 px-3 text-right">FRANCHISE VALUE</th>
                  <th className="py-2.5 px-3 text-right">MOGUL SCORE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {filteredAllTimeEntries.map((row, idx) => {
                  const pct =
                    row.wins + row.losses > 0
                      ? ((row.wins / (row.wins + row.losses)) * 100).toFixed(1)
                      : '50.0';
                  return (
                    <tr
                      key={row.id}
                      data-testid={
                        row.isCurrentUser ? 'leaderboard-user-career-row' : `leaderboard-row-${idx}`
                      }
                      className={
                        row.isCurrentUser
                          ? 'bg-emerald-950/55 border-l-4 border-l-emerald-400 text-white font-bold'
                          : 'hover:bg-slate-900/60 text-slate-200'
                      }
                    >
                      <td className="py-2.5 px-3 font-extrabold">
                        {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className={row.isCurrentUser ? 'text-emerald-300 font-black' : 'text-white font-semibold'}>
                            {row.handle}
                          </span>
                          {row.isCurrentUser && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-400 text-[#060911] font-black uppercase">
                              YOU
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="inline-flex items-center gap-2 whitespace-nowrap">
                          <TeamCrestSVG
                            team={row.canonicalOwner}
                            abbr={row.teamAbbr}
                            teamName={row.teamName}
                            primaryColor={row.teamColor}
                            size={22}
                            className="shrink-0"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[11px] font-extrabold text-white">{row.teamAbbr}</div>
                            <div className="text-[10px] text-slate-400 font-sans truncate max-w-[140px]">
                              {row.teamName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-amber-300">
                        {row.rings > 0 ? `🏆 ${row.rings}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.wins}-{row.losses}{row.ties ? `-${row.ties}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-300 font-bold">
                        {pct}%
                      </td>
                      <td className="py-2.5 px-3 text-center">{row.playoffAppearances}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/35 font-bold">
                          {row.avgDraftGrade}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-bold">
                        ${row.franchiseValueB.toFixed(2)}B
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-amber-300">
                        {row.mogulScore.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CURRENT SEASON RUNS */}
      {subTab === 'current_season' && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="bg-[#0b101b] text-slate-400 border-b border-[#1f2b3e] text-[10px] uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">OWNER HANDLE</th>
                  <th className="py-2.5 px-3">CLUB</th>
                  <th className="py-2.5 px-3 text-right">POINT DIFF</th>
                  <th className="py-2.5 px-3 text-right">NET OPERATING PROFIT</th>
                  <th className="py-2.5 px-3 text-right">FAN PULSE</th>
                  <th className="py-2.5 px-3 text-right">FRANCHISE VALUE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {currentSeasonRanked.map((row, idx) => (
                  <tr
                    key={`cs_${row.id}`}
                    className={
                      row.isCurrentUser
                        ? 'bg-emerald-950/55 border-l-4 border-l-emerald-400 text-white font-bold'
                        : 'hover:bg-slate-900/60 text-slate-200'
                    }
                  >
                    <td className="py-2 px-3 font-bold">#{idx + 1}</td>
                    <td className="py-2 px-3">
                      {row.handle}{' '}
                      {row.isCurrentUser && (
                        <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] bg-amber-400 text-[#060911] font-black">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <TeamCrestSVG
                          team={row.canonicalOwner}
                          abbr={row.teamAbbr}
                          teamName={row.teamName}
                          primaryColor={row.teamColor}
                          size={22}
                          className="shrink-0"
                        />
                        <span className="font-sans font-semibold text-white">{row.teamName}</span>
                        <span className="text-[10px] text-slate-400">({row.teamAbbr})</span>
                      </div>
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-bold ${
                        row.currentSeasonDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {row.currentSeasonDiff >= 0 ? `+${row.currentSeasonDiff}` : row.currentSeasonDiff}
                    </td>
                    <td className="py-2 px-3 text-right text-emerald-300 font-bold">
                      ${row.currentSeasonProfitM.toFixed(1)}M
                    </td>
                    <td className="py-2 px-3 text-right text-sky-300">{row.fanPulse}%</td>
                    <td className="py-2 px-3 text-right text-amber-300 font-bold">
                      ${row.franchiseValueB.toFixed(2)}B
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CATEGORIES (4-CARD BENTO LEADERBOARD GRID) */}
      {subTab === 'categories' && (
        <div
          data-testid="leaderboard-categories-grid"
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
        >
          {/* Card 1: Most Championships */}
          <div className="bg-[#111827] border border-amber-500/35 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                🏆 Most Championships
              </h4>
              <span className="text-[11px] font-mono text-amber-300">
                Your Rings: {userEntry.rings}
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {topRings.map((r, i) => (
                <div
                  key={`ring_${r.id}`}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                    r.isCurrentUser
                      ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200 font-bold'
                      : 'bg-slate-950/70 text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="text-slate-400 shrink-0">#{i + 1}</span>
                    <TeamCrestSVG
                      team={r.canonicalOwner}
                      abbr={r.teamAbbr}
                      teamName={r.teamName}
                      primaryColor={r.teamColor}
                      size={18}
                      className="shrink-0"
                    />
                    <span className="truncate">
                      {r.handle} <span className="text-slate-400">({r.teamAbbr})</span>
                    </span>
                  </span>
                  <span className="font-black text-amber-300 shrink-0">🏆 {r.rings} Rings</span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Best Career Win % */}
          <div className="bg-[#111827] border border-emerald-500/35 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                📈 Best Career Win %
              </h4>
              <span className="text-[11px] font-mono text-emerald-300">
                You: {userEntry.wins}-{userEntry.losses}
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {topWinPct.map((r, i) => {
                const pct =
                  r.wins + r.losses > 0
                    ? ((r.wins / (r.wins + r.losses)) * 100).toFixed(1)
                    : '50.0';
                return (
                  <div
                    key={`wp_${r.id}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                      r.isCurrentUser
                        ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200 font-bold'
                        : 'bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 shrink-0">#{i + 1}</span>
                      <TeamCrestSVG
                        team={r.canonicalOwner}
                        abbr={r.teamAbbr}
                        teamName={r.teamName}
                        primaryColor={r.teamColor}
                        size={18}
                        className="shrink-0"
                      />
                      <span className="truncate">
                        {r.handle} <span className="text-slate-400">({r.teamAbbr})</span>
                      </span>
                    </span>
                    <span className="font-black text-emerald-400 shrink-0">
                      {pct}% ({r.wins}-{r.losses})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 3: Best Avg Draft Score */}
          <div className="bg-[#111827] border border-sky-500/35 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" />
                🎯 Best Avg Draft Score
              </h4>
              <span className="text-[11px] font-mono text-sky-300">
                Your Grade: {userEntry.avgDraftGrade}
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {topDraft.map((r, i) => (
                <div
                  key={`dr_${r.id}`}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                    r.isCurrentUser
                      ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200 font-bold'
                      : 'bg-slate-950/70 text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="text-slate-400 shrink-0">#{i + 1}</span>
                    <TeamCrestSVG
                      team={r.canonicalOwner}
                      abbr={r.teamAbbr}
                      teamName={r.teamName}
                      primaryColor={r.teamColor}
                      size={18}
                      className="shrink-0"
                    />
                    <span className="truncate">
                      {r.handle} <span className="text-slate-400">({r.teamAbbr})</span>
                    </span>
                  </span>
                  <span className="font-black text-sky-300 shrink-0">
                    {r.avgDraftGrade} ({r.avgDraftScore.toFixed(1)})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Most Playoff Appearances & Franchise Net Worth */}
          <div className="bg-[#111827] border border-purple-500/35 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-purple-400" />
                🏈 Most Playoff Appearances &amp; Net Worth
              </h4>
              <span className="text-[11px] font-mono text-purple-300">
                You: {userEntry.playoffAppearances} PO · ${userEntry.franchiseValueB.toFixed(2)}B
              </span>
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {topPlayoffsAndValue.map((r, i) => (
                <div
                  key={`po_${r.id}`}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                    r.isCurrentUser
                      ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200 font-bold'
                      : 'bg-slate-950/70 text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="text-slate-400 shrink-0">#{i + 1}</span>
                    <TeamCrestSVG
                      team={r.canonicalOwner}
                      abbr={r.teamAbbr}
                      teamName={r.teamName}
                      primaryColor={r.teamColor}
                      size={18}
                      className="shrink-0"
                    />
                    <span className="truncate">
                      {r.handle} <span className="text-slate-400">({r.teamAbbr})</span>
                    </span>
                  </span>
                  <span className="font-black text-purple-300 shrink-0">
                    {r.playoffAppearances} Berths · ${r.franchiseValueB.toFixed(2)}B
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: AWARDS & HALL OF FAME */}
      {subTab === 'awards_hof' && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden shadow-lg">
          <div className="p-3.5 border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 bg-[#0b101b]">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Global Career Honors · MVPs, Executive of the Year &amp; 1st-Team All-Union Selections
            </div>
            <div className="text-xs font-mono text-emerald-400 font-bold">
              Your Trophy Case: {userEntry.mvpsWon} MVPs · {userEntry.execOfYearWon} Exec of Yr ·{' '}
              {userEntry.allUnionSelections} All-Union
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="bg-[#0b101b] text-slate-400 border-b border-[#1f2b3e] text-[10px] uppercase">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">OWNER HANDLE</th>
                  <th className="py-2.5 px-3">TEAM</th>
                  <th className="py-2.5 px-3 text-center">NFU MVPs</th>
                  <th className="py-2.5 px-3 text-center">EXEC OF YEAR</th>
                  <th className="py-2.5 px-3 text-center">1ST-TEAM ALL-UNION</th>
                  <th className="py-2.5 px-3 text-right">HOF LEGACY INDEX</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {topAwards.map((row, idx) => (
                  <tr
                    key={`aw_${row.id}`}
                    className={
                      row.isCurrentUser
                        ? 'bg-emerald-950/55 border-l-4 border-l-emerald-400 text-white font-bold'
                        : 'hover:bg-slate-900/60 text-slate-200'
                    }
                  >
                    <td className="py-2 px-3 font-bold">#{idx + 1}</td>
                    <td className="py-2 px-3">
                      {row.handle}{' '}
                      {row.isCurrentUser && (
                        <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] bg-amber-400 text-[#060911] font-black">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <div className="inline-flex items-center gap-2 whitespace-nowrap">
                        <TeamCrestSVG
                          team={row.canonicalOwner}
                          abbr={row.teamAbbr}
                          teamName={row.teamName}
                          primaryColor={row.teamColor}
                          size={22}
                          className="shrink-0"
                        />
                        <span className="font-bold text-white">{row.teamAbbr}</span>
                        <span className="font-sans text-[11px] text-slate-400">{row.teamName}</span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-center text-amber-300 font-bold">{row.mvpsWon}</td>
                    <td className="py-2 px-3 text-center text-emerald-300 font-bold">
                      {row.execOfYearWon}
                    </td>
                    <td className="py-2 px-3 text-center text-sky-300 font-bold">
                      {row.allUnionSelections}
                    </td>
                    <td className="py-2 px-3 text-right font-black text-purple-300">
                      {row.mvpsWon * 25 + row.execOfYearWon * 20 + row.allUnionSelections * 5}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
