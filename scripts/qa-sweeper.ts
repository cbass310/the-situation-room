/**
 * Gridiron Mogul v7.4.0 — Layer 5 Global NaN / Null / Duplicate-ID State & DOM Sweeper
 * + Shared Headless Chrome CDP Harness (`scripts/qa-sweeper.ts`)
 *
 * Wired into sim-invariant-test, edge-case-fuzzer, stat-drift-20yr, saveload-torture,
 * chaos-monkey, and gamecast-visual-qa.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUTOSAVE_STORAGE_KEY,
  serializeDynastyState,
} from '../src/engine';
import {
  isFemaleFirstName,
  resolvePortraitAssetForPerson,
} from '../src/portraitPackManifest';
import {
  normalizeStadiumRoofType,
  resolveFranchiseStadiumVisual,
} from '../src/stadiumVisualManifest';
import { buildUnifiedLeagueMediaRoster } from '../src/leagueMediaRoster';
import type { LeagueState } from '../src/types';

export const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000';
export const FOUNDER_LICENSE_KEY = 'gridiron_mogul_founder_dev_license_override';

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface SweeperViolation {
  layer: 'STATE_SWEEPER' | 'DOM_SWEEPER';
  context: string;
  rule: string;
  detail: string;
}

/**
 * Recursively sweeps a live LeagueState tree for:
 *  - Any NaN, Infinity, -Infinity numbers
 *  - Any rendered/leaked "NaN", "undefined", or "[object Object]" strings
 *  - Any negative or impossible player age (< 18 or > 65)
 *  - Active roster > 53 in Regular Season / Playoffs (or > 90 in Offseason)
 *  - Duplicate player IDs across active roster + other 31 clubs + practice squad
 *  - Out-of-bounds live momentum meters or non-finite Master Ledger figures
 */
export function sweepLeagueState(
  state: LeagueState,
  contextLabel: string,
  opts?: { allowCampRosterLimit?: boolean }
): SweeperViolation[] {
  const violations: SweeperViolation[] = [];
  const push = (rule: string, detail: string) => {
    if (violations.length < 40) {
      violations.push({ layer: 'STATE_SWEEPER', context: contextLabel, rule, detail });
    }
  };

  // 1. Recursive NaN / Infinity / stringified-bug walker
  const seen = new WeakSet<object>();
  let badNums = 0;
  let badStrs = 0;
  const walk = (val: unknown, keyPath: string, depth: number) => {
    if (depth > 14 || badNums + badStrs >= 15) return;
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) {
        badNums++;
        push('NON_FINITE_NUMBER', `${keyPath} = ${String(val)}`);
      }
      return;
    }
    if (typeof val === 'string') {
      if (/\bNaN\b|\[object Object\]|\bundefined\b/.test(val)) {
        badStrs++;
        push('CORRUPT_STRING_TOKEN', `${keyPath} = "${val.slice(0, 80)}"`);
      }
      return;
    }
    if (!val || typeof val !== 'object') return;
    if (seen.has(val as object)) return;
    seen.add(val as object);

    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        walk(val[i], `${keyPath}[${i}]`, depth + 1);
      }
      return;
    }
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      walk(v, keyPath ? `${keyPath}.${k}` : k, depth + 1);
    }
  };
  walk(state, 'state', 0);

  // 2. Active roster limit check
  const maxActive =
    opts?.allowCampRosterLimit || state.phase === 'Offseason' ? 90 : 53;
  const activeCount = (state.roster || []).length;
  if (activeCount > maxActive) {
    push(
      'ROSTER_OVER_LIMIT',
      `Active roster has ${activeCount} players (max ${maxActive} in ${state.phase})`
    );
  }

  // 3. Player age bounds & duplicate player ID sweep across all active teams + PS
  const globalIds = new Map<string, string>();
  const checkPlayerList = (list: Array<{ id?: string; name?: string; age?: number }> | undefined, bucket: string) => {
    if (!Array.isArray(list)) return;
    for (const p of list) {
      if (!p) continue;
      if (typeof p.age !== 'number' || !Number.isFinite(p.age) || p.age < 18 || p.age > 65) {
        push('INVALID_PLAYER_AGE', `${bucket}: ${p.name || p.id} has invalid age=${String(p.age)}`);
      }
      if (p.id) {
        const prev = globalIds.get(p.id);
        if (prev) {
          push('DUPLICATE_PLAYER_ID', `Player ID "${p.id}" (${p.name || ''}) duplicated in ${prev} and ${bucket}`);
        } else {
          globalIds.set(p.id, bucket);
        }
      }
    }
  };

  checkPlayerList(state.roster, `userRoster(${state.userTeamId})`);
  checkPlayerList(state.practiceSquad, `practiceSquad(${state.userTeamId})`);
  if (state.allTeamsLeagueRosters) {
    for (const [teamId, teamBucket] of Object.entries(state.allTeamsLeagueRosters)) {
      if (teamId === state.userTeamId) continue;
      checkPlayerList(teamBucket?.roster, `leagueRoster(${teamId})`);
    }
  }

  // 4. Master Ledger & core meters sanity
  if (!Number.isFinite(state.liquidCash)) {
    push('INVALID_CASH', `liquidCash=${String(state.liquidCash)}`);
  }
  if (!Number.isFinite(state.fanMorale) || state.fanMorale < 0 || state.fanMorale > 100) {
    push('METER_OUT_OF_BOUNDS', `fanMorale=${String(state.fanMorale)}`);
  }
  if (!Number.isFinite(state.commishApproval) || state.commishApproval < 0 || state.commishApproval > 100) {
    push('METER_OUT_OF_BOUNDS', `commishApproval=${String(state.commishApproval)}`);
  }
  if (
    !Number.isFinite(state.lockerRoomChemistry) ||
    state.lockerRoomChemistry < 0 ||
    state.lockerRoomChemistry > 100
  ) {
    push('METER_OUT_OF_BOUNDS', `lockerRoomChemistry=${String(state.lockerRoomChemistry)}`);
  }

  // 5. v7.4.1 Context-Parity Assertions: Portrait Gender Parity + 32-Team Stadium Roof Parity
  const assetViolations = auditAssetContextParity(state, contextLabel);
  for (const av of assetViolations) {
    if (violations.length < 40) violations.push(av);
  }

  return violations;
}

const FEMALE_PORTRAIT_CANARIES: readonly string[] = [
  'Francesca Homan',
  'Felicia Vance',
  'Diana Brooks',
  'Camille Hargrove',
  'Chelsea Morgan',
  'Caroline Mercer',
  'Bethany Holloway',
  'Elizabeth Grant',
  'Brenda Sterling',
  'Victoria Chen',
  'Mayor Tishaura Sterling-Vance',
  'Brooke Callahan',
];

/**
 * v7.4.1 Permanent Fortress Context-Parity Auditor:
 *  (a) Portrait Gender Parity: Every female staffer, Chief of Staff, Mayor, Owner,
 *      and Media Analyst across all 32 clubs resolves strictly to /portraits/exec_f_01..04.webp.
 *  (b) Stadium Roof Parity: Every one of the 32 franchises' resolved stadium WebP
 *      matches its stadium.roofType metadata (plus MirageCoin Dome at Miami + City Hall Paths 1-3).
 */
export function auditAssetContextParity(
  state: LeagueState,
  contextLabel: string
): SweeperViolation[] {
  const violations: SweeperViolation[] = [];
  const push = (rule: string, detail: string) => {
    if (violations.length < 25) {
      violations.push({ layer: 'STATE_SWEEPER', context: contextLabel, rule, detail });
    }
  };

  // (a) Portrait Gender Parity across all 32 clubs, Mayors, Owners, Chiefs of Staff & Media
  const checkFemaleNpc = (name: string | undefined, roleLabel: string, entityType: string) => {
    if (!name || !isFemaleFirstName(name)) return;
    const resolved = resolvePortraitAssetForPerson({
      personKey: `person::${name.trim().toLowerCase()}`,
      name,
      age: 42,
      entityType,
      roleLabel,
    });
    if (resolved.gender !== 'female' || !/^\/portraits\/exec_f_0[1-4]\.webp$/.test(resolved.url)) {
      push(
        'PORTRAIT_GENDER_PARITY',
        `Female NPC "${name}" (${roleLabel}) resolved to ${resolved.url} (gender=${resolved.gender}); expected /portraits/exec_f_01..04.webp`
      );
    }
  };

  for (const canary of FEMALE_PORTRAIT_CANARIES) {
    checkFemaleNpc(canary, 'Chief of Staff', 'STAFF');
  }
  if (state.executiveAssistant?.name) {
    checkFemaleNpc(state.executiveAssistant.name, 'Chief of Staff', 'STAFF');
  }
  for (const st of state.staff || []) {
    checkFemaleNpc(st.name, st.role || 'Staff', 'STAFF');
  }
  if (state.cityHall?.mayorName) {
    checkFemaleNpc(state.cityHall.mayorName, 'City Mayor', 'MAYOR');
  }
  for (const cm of state.cityHall?.council || []) {
    checkFemaleNpc(cm.name, 'City Councilor', 'COUNCIL');
  }
  for (const hm of state.hungryMarkets || []) {
    checkFemaleNpc(hm.mayorName, 'Relocation Market Mayor', 'MAYOR');
  }
  for (const owner of state.owners || []) {
    checkFemaleNpc(owner.ownerName, 'Franchise Owner', 'RIVAL_OWNER');
    const club = state.allTeamsLeagueRosters?.[owner.id];
    for (const st of club?.staff || []) {
      checkFemaleNpc(st.name, st.role || 'Club Staff', 'STAFF');
    }
  }
  for (const media of buildUnifiedLeagueMediaRoster(state)) {
    checkFemaleNpc(media.name, media.mediaRole || 'Media Analyst', 'MEDIA_PERSONALITY');
  }

  // (b) Stadium Roof Parity across all 32 franchises + MirageCoin Dome & City Hall Paths 1-3
  for (const owner of state.owners || []) {
    const isUser = owner.id === state.userTeamId;
    const club = state.allTeamsLeagueRosters?.[owner.id];
    const stadiumName = isUser ? state.stadium?.name : club?.stadiumName || owner.stadiumName;
    const rawRoof = isUser
      ? state.stadium?.roofType
      : club?.roofType || owner.roofType;
    const ageYears = isUser
      ? state.stadiumMasterPlan?.stadiumAgeYears
      : club?.stadiumMasterPlan?.stadiumAgeYears;
    const completedPath =
      isUser && state.stadiumMasterPlan?.activeConstructionProject?.stage === 'GRAND_OPENING_COMPLETE'
        ? state.stadiumMasterPlan.selectedPath
        : null;

    const expectedRoof = normalizeStadiumRoofType(rawRoof, stadiumName, completedPath);
    const visual = resolveFranchiseStadiumVisual({
      teamId: owner.id,
      teamAbbr: owner.abbr,
      city: owner.city,
      stadiumName,
      roofType: rawRoof,
      stadiumAgeYears: ageYears,
      market: owner.market,
      completedConstructionPath: completedPath,
    });

    if (visual.roofType !== expectedRoof) {
      push(
        'STADIUM_ROOF_PARITY',
        `${owner.abbr} (${stadiumName || owner.city}, roof="${rawRoof || 'Open-Air'}") resolved to ${visual.id} (${visual.roofType}); expected ${expectedRoof}`
      );
    }
  }

  // Explicit regression canaries: MirageCoin Dome at Miami + City Hall Paths 1, 2, 3
  const miamiDome = resolveFranchiseStadiumVisual({
    teamId: 'MIA',
    teamAbbr: 'MIA',
    city: 'Miami',
    stadiumName: 'MirageCoin Dome at Miami',
    roofType: 'Fixed Dome',
    stadiumAgeYears: 12,
  });
  if (miamiDome.roofType !== 'Fixed Dome' || miamiDome.id === 'coastal_waterfront') {
    push(
      'STADIUM_ROOF_PARITY',
      `MirageCoin Dome at Miami (Fixed Dome) resolved to ${miamiDome.id} (${miamiDome.roofType})`
    );
  }
  const pathChecks: Array<{ pathId: string; expectedRoof: string; expectedId: string }> = [
    { pathId: 'PATH_1_TRANSLUCENT_CANOPY_RENO', expectedRoof: 'Canopy', expectedId: 'canopy_renovation' },
    { pathId: 'PATH_2_SUBURBAN_DOME_VILLAGE', expectedRoof: 'Retractable', expectedId: 'suburban_retractable' },
    { pathId: 'PATH_3_DOWNTOWN_MEGA_DOME', expectedRoof: 'Retractable', expectedId: 'downtown_megaplex' },
  ];
  for (const pc of pathChecks) {
    const v = resolveFranchiseStadiumVisual({
      teamId: 'MIA',
      teamAbbr: 'MIA',
      city: 'Miami',
      stadiumName: 'Miami Upgraded Venue',
      completedConstructionPath: pc.pathId,
      stadiumAgeYears: 0,
    });
    if (v.roofType !== pc.expectedRoof || v.id !== pc.expectedId) {
      push(
        'STADIUM_ROOF_PARITY',
        `City Hall ${pc.pathId} resolved to ${v.id} (${v.roofType}); expected ${pc.expectedId} (${pc.expectedRoof})`
      );
    }
  }

  return violations;
}

export function resolveChromeBinary(): string {
  const candidates = [
    process.env.CHROME_PATH || '',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chromium/Chrome/Edge binary found. Set CHROME_PATH env var.');
}

export class CDPClient {
  private ws: WebSocket;
  private id = 0;
  private pending = new Map<
    number,
    { resolve: (v: any) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }
  >();
  private listeners = new Map<string, Array<(params: any) => void>>();
  public ready: Promise<void>;

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (err) => reject(new Error(String(err))));
    });
    this.ws.addEventListener('close', (evt) => {
      const err = new Error(`CDP WebSocket closed unexpectedly (code=${(evt as any)?.code ?? 'unknown'})`);
      for (const [id, entry] of this.pending.entries()) {
        clearTimeout(entry.timer);
        this.pending.delete(id);
        entry.reject(err);
      }
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id)!;
        clearTimeout(entry.timer);
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else entry.resolve(msg.result);
      } else if (msg.method) {
        const list = this.listeners.get(msg.method) || [];
        for (const fn of list) fn(msg.params);
      }
    });
  }

  on(method: string, fn: (params: any) => void): void {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method)!.push(fn);
  }

  async send(method: string, params: Record<string, unknown> = {}, timeoutMs = 30000): Promise<any> {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          const exprSnippet =
            typeof params.expression === 'string'
              ? ` expr=${params.expression.replace(/\s+/g, ' ').slice(0, 120)}`
              : '';
          reject(new Error(`CDP timeout after ${timeoutMs}ms on ${method}${exprSnippet}`));
        }
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval<T = any>(expression: string, awaitPromise = true): Promise<T> {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
    });
    if (res?.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          JSON.stringify(res.exceptionDetails)
      );
    }
    return res?.result?.value as T;
  }

  close(): void {
    try {
      this.ws.close();
    } catch {}
  }
}

export async function launchHeadlessChrome(prefix = 'gm-qa-'): Promise<{
  cdp: CDPClient;
  proc: ChildProcess;
  cleanup: () => void;
}> {
  const chromePath = resolveChromeBinary();
  const port = 9450 + Math.floor(Math.random() * 450);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1440,900',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let targets: any[] | null = null;
  for (let i = 0; i < 45; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json`);
      targets = (await r.json()) as any[];
      if (targets.some((t) => t.type === 'page')) break;
    } catch {}
    await sleep(250);
  }

  const pageTarget = targets?.find((t) => t.type === 'page');
  if (!pageTarget) {
    proc.kill();
    throw new Error('Could not connect to Chrome DevTools page target');
  }

  const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');

  const cleanup = () => {
    cdp.close();
    try {
      proc.kill();
    } catch {}
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  };
  return { cdp, proc, cleanup };
}

export async function seedStateIntoBrowserIdb(
  cdp: CDPClient,
  state: LeagueState | string
): Promise<void> {
  const serialized = typeof state === 'string' ? state : JSON.stringify(serializeDynastyState(state));
  await cdp.send('Page.navigate', { url: TARGET_URL });
  await sleep(1200);
  await cdp.eval(
    `(async () => {
      try {
        await new Promise((resolve) => {
          const req = indexedDB.open('GridironMogulDB', 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
          };
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('saves', 'readwrite');
            tx.objectStore('saves').put(${JSON.stringify(serialized)}, 'autosave_primary');
            tx.oncomplete = () => { db.close(); resolve(true); };
            tx.onerror = () => { db.close(); resolve(false); };
          };
          req.onerror = () => resolve(false);
          setTimeout(() => resolve(false), 1500);
        });
        localStorage.setItem(${JSON.stringify(FOUNDER_LICENSE_KEY)}, '1');
        localStorage.setItem(${JSON.stringify(AUTOSAVE_STORAGE_KEY)}, ${JSON.stringify(serialized)});
      } catch (e) {
        return String(e);
      }
      return 'OK';
    })()`,
    true
  );
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(2200);
  await dismissBootOverlays(cdp);
}

export async function dismissBootOverlays(cdp: CDPClient): Promise<void> {
  await cdp.eval(
    `(() => {
      const closeTitle = document.querySelector('[data-testid="title-screen-close-btn"]');
      if (closeTitle) closeTitle.click();
      const continueBtn = document.querySelector('[data-testid="home-continue-dynasty-card"] button, [data-testid="title-continue-btn"]');
      if (continueBtn) continueBtn.click();
      const skipTour = document.querySelector('[data-testid="coachmark-skip-btn"]');
      if (skipTour) skipTour.click();
    })()`,
    false
  );
  await sleep(500);
}

export async function readPrimaryStateFromBrowserIdb(cdp: CDPClient): Promise<LeagueState | null> {
  return cdp.eval<LeagueState | null>(
    `(async () => {
      const parse = (raw) => {
        if (!raw) return null;
        return typeof raw === 'string' ? JSON.parse(raw) : raw;
      };
      try {
        const val = await new Promise((resolve) => {
          const req = indexedDB.open('GridironMogulDB', 1);
          req.onsuccess = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('saves')) { db.close(); resolve(null); return; }
            const tx = db.transaction('saves', 'readonly');
            const g = tx.objectStore('saves').get('autosave_primary');
            g.onsuccess = () => { db.close(); resolve(g.result || null); };
            g.onerror = () => { db.close(); resolve(null); };
          };
          req.onerror = () => resolve(null);
          setTimeout(() => resolve(null), 1500);
        });
        const parsed = parse(val);
        if (parsed) return parsed;
        return parse(localStorage.getItem(${JSON.stringify(AUTOSAVE_STORAGE_KEY)}));
      } catch {
        return null;
      }
    })()`,
    true
  );
}

/**
 * Layer 5 DOM Sweeper: scans rendered text for NaN / Infinity / undefined / [object Object]
 * and scans all visible in-viewport <img> tags for naturalWidth === 0.
 */
export async function sweepDomTree(
  cdp: CDPClient,
  contextLabel: string
): Promise<SweeperViolation[]> {
  const raw = await cdp.eval<{
    textHits: Array<{ rule: string; snippet: string }>;
    brokenImgs: string[];
    errorBoundaryHit: boolean;
    femalePortraitMismatches: string[];
  }>(
    `(() => {
      const root = document.getElementById('gridiron-app-root') || document.body;
      const clone = root.cloneNode(true);
      clone.querySelectorAll('[data-testid="qa-diagnostic-bar"], [data-testid="secret-developer-vault-modal"]').forEach((n) => n.remove());
      const txt = (clone.innerText || clone.textContent || '').replace(/\\s+/g, ' ');
      const rules = [
        { rule: 'RENDERED_NAN', re: /\\bNaN\\b/ },
        { rule: 'RENDERED_INFINITY', re: /(?<![A-Za-z])-?Infinity\\b/ },
        { rule: 'RENDERED_UNDEFINED', re: /\\bundefined\\b/ },
        { rule: 'RENDERED_OBJECT_OBJECT', re: /\\[object Object\\]/ },
      ];
      const textHits = [];
      for (const r of rules) {
        const m = txt.match(r.re);
        if (m && m.index !== undefined) {
          const s = Math.max(0, m.index - 22);
          const e = Math.min(txt.length, m.index + m[0].length + 26);
          textHits.push({ rule: r.rule, snippet: txt.slice(s, e).trim() });
        }
      }

      const brokenImgs = [];
      const imgs = Array.from(document.querySelectorAll('img'));
      for (const img of imgs) {
        if (img.closest('[data-testid="qa-diagnostic-bar"]')) continue;
        const st = window.getComputedStyle(img);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') < 0.05) continue;
        const r = img.getBoundingClientRect();
        if (r.width <= 2 || r.height <= 2) continue;
        if (img.loading === 'lazy' && (r.top > window.innerHeight + 60 || r.bottom < -60)) continue;
        if (!img.complete || img.naturalWidth === 0) {
          brokenImgs.push((img.getAttribute('src') || 'inline').slice(0, 80));
        }
      }

      const errorBoundaryHit = /Something went wrong|ErrorBoundary|Unexpected Application Error/i.test(txt);

      // v7.4.1 DOM Portrait Gender Parity check: any rendered female avatar must use exec_f_ WebP
      const femalePortraitMismatches = [];
      const femaleAvatars = Array.from(
        document.querySelectorAll('[data-avatar-engine="comic-noir-v2"][data-avatar-gender="female"]')
      );
      for (const av of femaleAvatars) {
        const img = av.querySelector('img');
        const src = img?.getAttribute('src') || '';
        const name = av.getAttribute('data-avatar-name') || 'unknown';
        if (src && !/exec_f_0[1-4]\.webp/.test(src)) {
          femalePortraitMismatches.push(name + ' -> ' + src);
        }
      }

      return { textHits, brokenImgs, errorBoundaryHit, femalePortraitMismatches };
    })()`,
    false
  );

  const violations: SweeperViolation[] = [];
  for (const h of raw.textHits) {
    violations.push({
      layer: 'DOM_SWEEPER',
      context: contextLabel,
      rule: h.rule,
      detail: `"...${h.snippet}..."`,
    });
  }
  for (const src of raw.brokenImgs.slice(0, 10)) {
    violations.push({
      layer: 'DOM_SWEEPER',
      context: contextLabel,
      rule: 'BROKEN_IMAGE',
      detail: `naturalWidth=0 on ${src}`,
    });
  }
  if (raw.errorBoundaryHit) {
    violations.push({
      layer: 'DOM_SWEEPER',
      context: contextLabel,
      rule: 'ERROR_BOUNDARY',
      detail: 'React ErrorBoundary fallback text detected in DOM',
    });
  }
  for (const mm of (raw.femalePortraitMismatches || []).slice(0, 10)) {
    violations.push({
      layer: 'DOM_SWEEPER',
      context: contextLabel,
      rule: 'PORTRAIT_GENDER_PARITY',
      detail: `Rendered female avatar did not use exec_f_01..04.webp: ${mm}`,
    });
  }
  return violations;
}
