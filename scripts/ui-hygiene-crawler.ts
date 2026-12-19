/**
 * Gridiron Mogul v7.1.1 — Layers 4 & 5 Automated UI Hygiene & Layout Crawler (`npm run test:crawl`)
 *
 * Launches headless Chrome via CDP against TARGET_URL (default http://localhost:3000) and crawls:
 *   - All 21 main navigation tabs
 *   - Key modals: Sign-In, Pre-Game Gate, Gamecast 3.0, Play Chalkboard, Post-Game Podium/Box Score,
 *     Prospect Combine Card, and RPG Meeting Modal
 *   - Regular Season, Playoffs (Divisional Round), and all 6 Offseason stages
 *   - Viewports: 1280x720 and 1440x900
 *   - Themes: Obsidian Dark, Midnight Slate, and Broadcast Daylight
 *
 * Layer 4 (Text, Copy & Context Hygiene):
 *   a) Consecutive duplicate words (e.g. "Primetime Primetime", "Week Week")
 *   b) Raw JS/template leaks (undefined, NaN, [object Object], null, {{, ${)
 *   c) Stale phase/calendar leaks (Week N / Sim Full Week appearing during Playoffs or Offseason)
 *   d) Leaked developer strings in player-facing views (SUPABASE_URL, SUPABASE_ANON_KEY, CREATE TABLE,
 *      Continue with Discord, SYSTEM 2.0)
 *
 * Layer 5 (Layout, Clipping & Offseason Presentation Guard):
 *   a) Horizontal page overflow (scrollWidth > innerWidth)
 *   b) Clipped non-scrolling text/buttons (el.scrollWidth > el.clientWidth + 4 with hidden/clip & no title)
 *   c) Cut-off modals (modal box extending outside viewport without internal scroll) & overlapping primary buttons
 *   d) Offseason 6-stage & 4-zone Draft Stage layout breaks
 */

import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUTOSAVE_STORAGE_KEY,
  buildDepthChart,
  buildExpiringContractPoolFromPlayers,
  buildPlayoffBracket,
  buildTeamDraftPicks,
  createNewLeagueState,
  generateCustomDraftClass,
  reconcileMasterFranchiseLedger,
  serializeDynastyState,
  simulateGameMatchup,
} from '../src/engine';
import type { LeagueState } from '../src/types';

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000';
const FOUNDER_LICENSE_KEY = 'gridiron_mogul_founder_dev_license_override';

function resolveChromeBinary(): string {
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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class CDPClient {
  private ws: WebSocket;
  private id = 0;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  private listeners = new Map<string, Array<(params: any) => void>>();
  public ready: Promise<void>;

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (err) => reject(new Error(String(err))));
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id)!;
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

  async send(method: string, params: Record<string, unknown> = {}): Promise<any> {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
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

async function launchBrowser(): Promise<{ cdp: CDPClient; proc: ChildProcess; cleanup: () => void }> {
  const chromePath = resolveChromeBinary();
  const port = 9322 + Math.floor(Math.random() * 400);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gm-crawl-'));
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

type FindingSeverity = 'P0' | 'P1' | 'P2';
interface CrawlFinding {
  severity: FindingSeverity;
  layer: 'L4_TEXT' | 'L5_LAYOUT' | 'RUNTIME';
  category: string;
  phase: string;
  view: string;
  viewport: string;
  theme: string;
  selector: string;
  snippet: string;
}

const ALL_21_TABS = [
  { id: 'desk', testId: 'sidebar-nav-desk', label: 'Dashboard' },
  { id: 'standings', testId: 'sidebar-nav-standings', label: 'Standings' },
  { id: 'playoffs', testId: 'sidebar-nav-playoffs', label: 'Playoffs' },
  { id: 'schedule', testId: 'sidebar-nav-schedule', label: 'Schedule' },
  { id: 'stats', testId: 'nav-stats', label: 'Stats' },
  { id: 'league_news', testId: 'sidebar-nav-league_news', label: 'News' },
  { id: 'media', testId: 'sidebar-nav-media', label: 'Media' },
  { id: 'inbox', testId: 'sidebar-nav-inbox', label: 'Inbox' },
  { id: 'history', testId: 'sidebar-nav-history', label: 'History' },
  { id: 'roster', testId: 'sidebar-nav-roster', label: 'Roster' },
  { id: 'staff', testId: 'sidebar-nav-staff', label: 'Staff' },
  { id: 'finance', testId: 'sidebar-nav-finance', label: 'Finances' },
  { id: 'stadium', testId: 'sidebar-nav-stadium', label: 'Stadium' },
  { id: 'suite', testId: 'nav-suite', label: 'Suite' },
  { id: 'resigning', testId: 'sidebar-nav-resigning', label: 'Re-signing' },
  { id: 'draft_preview', testId: 'sidebar-nav-draft_preview', label: 'Draft Preview' },
  { id: 'draft', testId: 'sidebar-nav-draft', label: 'Draft' },
  { id: 'free_agency', testId: 'sidebar-nav-free_agency', label: 'Free Agency' },
  { id: 'trades_waivers', testId: 'sidebar-nav-trades_waivers', label: 'Trades' },
  { id: 'commissioner', testId: 'sidebar-nav-commissioner', label: 'Expansion' },
  { id: 'league_settings', testId: 'sidebar-nav-league_settings', label: 'Settings' },
];

const THEMES = [
  { id: 'OBSIDIAN_DARK', attr: 'dark', cls: 'dark theme-dark theme-obsidian-dark bg-[#060911] text-slate-200' },
  { id: 'MIDNIGHT_SLATE', attr: 'slate', cls: 'dark theme-slate theme-midnight-slate bg-[#0f172a] text-slate-100' },
  { id: 'BROADCAST_DAYLIGHT', attr: 'light', cls: 'light-mode theme-light theme-broadcast-daylight bg-slate-100 text-slate-900' },
] as const;

const VIEWPORTS = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

async function setViewport(cdp: CDPClient, width: number, height: number): Promise<void> {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(140);
}

async function applyThemeDom(cdp: CDPClient, theme: (typeof THEMES)[number]): Promise<void> {
  await cdp.eval(`(() => {
    document.documentElement.setAttribute('data-theme', '${theme.attr}');
    const root = document.getElementById('gridiron-app-root');
    if (root) {
      root.setAttribute('data-theme', '${theme.attr}');
      root.className = root.className
        .replace(/\\b(light-mode|theme-light|theme-broadcast-daylight|dark|theme-dark|theme-obsidian-dark|theme-slate|theme-midnight-slate|bg-\\[#060911\\]|bg-\\[#0f172a\\]|bg-slate-100|text-slate-900|text-slate-100|text-slate-200)\\b/g, '')
        .replace(/\\s+/g, ' ')
        .trim() + ' ${theme.cls}';
    }
  })()`);
  await sleep(100);
}

async function dismissIntroIfPresent(cdp: CDPClient): Promise<void> {
  await sleep(800);
  await cdp.eval(`(() => {
    const closeTitle = document.querySelector('[data-testid="title-screen-close-btn"]');
    if (closeTitle) closeTitle.click();
    const continueBtn = document.querySelector('[data-testid="home-continue-dynasty-card"] button, [data-testid="title-continue-btn"]');
    if (continueBtn) continueBtn.click();
    const skipTour = document.querySelector('[data-testid="coachmark-skip-btn"]');
    if (skipTour) skipTour.click();
  })()`);
  await sleep(450);
}

async function injectDynastyStateAndReload(cdp: CDPClient, state: LeagueState): Promise<void> {
  const payload = JSON.stringify(serializeDynastyState(state));
  await cdp.eval(`(async () => {
    try {
      await new Promise((res) => {
        const req = indexedDB.deleteDatabase('GridironMogulDB');
        req.onsuccess = () => res(true);
        req.onerror = () => res(false);
        req.onblocked = () => res(false);
      });
    } catch {}
    localStorage.setItem(${JSON.stringify(FOUNDER_LICENSE_KEY)}, '1');
    localStorage.setItem(${JSON.stringify(AUTOSAVE_STORAGE_KEY)}, ${JSON.stringify(payload)});
  })()`, true);
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(2000);
  await dismissIntroIfPresent(cdp);
}

function buildPlayoffsDivisionalState(): LeagueState {
  let st = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));
  // Simulate 18 weeks quickly to populate realistic records & stats
  for (let w = 0; w < st.schedule.length; w++) {
    const teamMap = new Map(st.owners.map((o) => [o.id, { ...o }]));
    const updatedWeek = st.schedule[w].map((g) => {
      const h = teamMap.get(g.homeId)!;
      const a = teamMap.get(g.awayId)!;
      const box = simulateGameMatchup(h, a, st.userTeamId, st.roster);
      h.pf += box.homeScore;
      h.pa += box.awayScore;
      a.pf += box.awayScore;
      a.pa += box.homeScore;
      if (box.homeScore > box.awayScore) {
        h.wins += 1;
        a.losses += 1;
      } else if (box.awayScore > box.homeScore) {
        a.wins += 1;
        h.losses += 1;
      } else {
        h.ties = (h.ties || 0) + 1;
        a.ties = (a.ties || 0) + 1;
      }
      return { ...g, played: true, homeScore: box.homeScore, awayScore: box.awayScore, boxScore: box };
    });
    st = {
      ...st,
      schedule: st.schedule.map((wk, idx) => (idx === w ? updatedWeek : wk)),
      owners: st.owners.map((o) => teamMap.get(o.id) || o),
    };
  }
  // Guarantee user is #1 seed so Divisional Round (playoffRound = 2, week = 2) has user active
  const userOwner = st.owners.find((o) => o.id === st.userTeamId)!;
  st = {
    ...st,
    owners: st.owners.map((o) =>
      o.id === userOwner.id ? { ...o, wins: 15, losses: 2, ties: 0, pf: 510, pa: 280 } : o
    ),
  };
  const bracket = buildPlayoffBracket(st.owners, st.userTeamId, false);
  return reconcileMasterFranchiseLedger({
    ...st,
    phase: 'Playoffs',
    week: 2,
    playoffRound: 2,
    playoffs: {
      ...bracket,
      round: 2,
    },
  });
}

function buildOffseasonStageState(stage: number): LeagueState {
  const base = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));
  const userTeam = base.owners.find((o) => o.id === base.userTeamId) || base.owners[0];
  const expiringPlayers = base.roster.slice(0, 10);
  const keptRoster = base.roster.slice(10);
  const expiringPool = buildExpiringContractPoolFromPlayers(
    expiringPlayers,
    base.owners,
    base.userTeamId,
    275
  );
  const draftClass250 = generateCustomDraftClass(base.seasonYear + 1, 250);
  const draftPicks = buildTeamDraftPicks(userTeam.abbr, 14, base.seasonYear + 1);
  return reconcileMasterFranchiseLedger({
    ...base,
    seasonYear: base.seasonYear + 1,
    phase: 'Offseason',
    week: stage,
    salaryCap: 275,
    roster: stage >= 6 ? base.roster : keptRoster,
    depthChart: buildDepthChart(stage >= 6 ? base.roster : keptRoster),
    expiringContractsPool: stage <= 2 ? expiringPool : [],
    proceduralFreeAgentPool: stage >= 3 ? expiringPlayers : [],
    customDraftClass: draftClass250,
    draftPicks,
    playoffs: null,
  });
}

interface RawDomAudit {
  textIssues: Array<{ category: string; selector: string; snippet: string }>;
  docOverflowX: number;
  mainOverflowX: number;
  clipped: Array<{ selector: string; snippet: string; diffX: number }>;
  cutOffModals: Array<{ selector: string; snippet: string }>;
  overlappingButtons: Array<{ selector: string; snippet: string }>;
  draftStageLayout?: {
    mounted: boolean;
    threeColsSideBySide: boolean;
    tickerMounted: boolean;
    overflowX: number;
  };
}

async function runLayer4And5DomAudit(
  cdp: CDPClient,
  phase: 'Regular Season' | 'Playoffs' | 'Offseason',
  viewLabel: string,
  checkDraftStage: boolean
): Promise<RawDomAudit> {
  return await cdp.eval<RawDomAudit>(`(() => {
    const phase = ${JSON.stringify(phase)};
    const viewLabel = ${JSON.stringify(viewLabel)};
    const checkDraftStage = ${JSON.stringify(checkDraftStage)};
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const describeEl = (el) => {
      if (!el || !el.tagName) return 'unknown';
      const tid = el.getAttribute?.('data-testid');
      if (tid) return el.tagName.toLowerCase() + '[data-testid="' + tid + '"]';
      const id = el.id ? '#' + el.id : '';
      const cls = typeof el.className === 'string'
        ? el.className.trim().split(/\\s+/).slice(0, 3).join('.')
        : '';
      return el.tagName.toLowerCase() + id + (cls ? '.' + cls : '');
    };

    const isVisible = (el) => {
      if (!el || el.nodeType !== 1) return false;
      if (el.classList?.contains('sr-only') || el.closest?.('.sr-only')) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      if (el.closest('[data-testid="secret-developer-vault-modal"], [data-testid="qa-diagnostic-bar"]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    // ==================== LAYER 4: TEXT, COPY & CONTEXT HYGIENE ====================
    const textIssues = [];
    const seenTextKeys = new Set();
    const pushTextIssue = (category, el, snippet) => {
      const sel = describeEl(el);
      const clean = snippet.replace(/\\s+/g, ' ').trim().slice(0, 120);
      const key = category + '|' + sel + '|' + clean;
      if (seenTextKeys.has(key)) return;
      seenTextKeys.add(key);
      textIssues.push({ category, selector: sel, snippet: clean });
    };

    const dupWordRe = /\\b([A-Za-z]{2,})\\s+\\1\\b/i;
    const jsLeakRe = /(\\bundefined\\b|\\bNaN\\b|\\[object Object\\]|\\bnull\\b|\\{\\{|\\$\\{)/;
    const devLeakRe = /(SUPABASE_URL|SUPABASE_ANON_KEY|CREATE TABLE|Continue with Discord|SYSTEM 2\\.0)/i;
    const staleWeekRe = /(\\bSim Full Week\\b|\\bWeek\\s+\\d+\\b|\\bWk\\s+\\d+\\b)/i;

    // Historical tables / schedules / game logs legitimately reference past regular season weeks
    const isHistoricalScheduleContext = (el) => {
      if (viewLabel === 'Schedule' || viewLabel === 'History' || viewLabel === 'Stats' || viewLabel === 'News') return true;
      return Boolean(el.closest('table, [data-testid*="schedule"], [data-testid*="history"], [data-testid*="ticker"], [data-testid*="log"]'));
    };

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const raw = (node.nodeValue || '').trim();
      if (!raw || raw.length < 2) continue;
      const parent = node.parentElement;
      if (!parent || !isVisible(parent)) continue;
      if (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE' || parent.tagName === 'CODE') continue;

      const dupMatch = raw.match(dupWordRe);
      if (dupMatch) {
        pushTextIssue('DUPLICATE_WORD', parent, dupMatch[0] + ' -> "' + raw.slice(0, 90) + '"');
      }

      const leakMatch = raw.match(jsLeakRe);
      if (leakMatch) {
        pushTextIssue('RAW_JS_LEAK', parent, leakMatch[0] + ' -> "' + raw.slice(0, 90) + '"');
      }

      const devMatch = raw.match(devLeakRe);
      if (devMatch) {
        pushTextIssue('DEV_STRING_LEAK', parent, devMatch[0] + ' -> "' + raw.slice(0, 90) + '"');
      }

      if (phase === 'Playoffs' || phase === 'Offseason') {
        const wkMatch = raw.match(staleWeekRe);
        if (wkMatch && !isHistoricalScheduleContext(parent)) {
          // Allow "Stage X (Week X)" if explicitly labeled Stage, or flag standalone Week N / Sim Full Week
          const isExplicitOffseasonStage = phase === 'Offseason' && /Stage\\s+\\d+/i.test(raw);
          if (!isExplicitOffseasonStage) {
            pushTextIssue('STALE_PHASE_WEEK_LEAK', parent, '[' + phase + '] ' + wkMatch[0] + ' -> "' + raw.slice(0, 90) + '"');
          }
        }
      }
    }

    // Also check combined textContent of headers / buttons for split-span duplicate words or stale week leaks
    const headerButtons = document.querySelectorAll('h1, h2, h3, button');
    for (const el of headerButtons) {
      if (!isVisible(el)) continue;
      const txt = (el.textContent || '').replace(/\\s+/g, ' ').trim();
      if (!txt || txt.length < 3 || txt.length > 180) continue;
      const dupMatch = txt.match(dupWordRe);
      if (dupMatch) {
        pushTextIssue('DUPLICATE_WORD', el, dupMatch[0] + ' -> "' + txt.slice(0, 90) + '"');
      }
      if ((phase === 'Playoffs' || phase === 'Offseason') && !isHistoricalScheduleContext(el)) {
        const wkMatch = txt.match(staleWeekRe);
        if (wkMatch && !(phase === 'Offseason' && /Stage\\s+\\d+/i.test(txt))) {
          pushTextIssue('STALE_PHASE_WEEK_LEAK', el, '[' + phase + '] ' + wkMatch[0] + ' -> "' + txt.slice(0, 90) + '"');
        }
      }
    }

    // ==================== LAYER 5: LAYOUT, CLIPPING & OVERLAPS ====================
    const main = document.querySelector('main') || document.body;
    const docOverflowX = Math.round(document.documentElement.scrollWidth - window.innerWidth);
    const mainOverflowX = main ? Math.round(main.scrollWidth - main.clientWidth) : 0;

    // 5b. Clipped non-scrolling text / buttons (scrollWidth > clientWidth + 4, overflow-x hidden/clip, no title)
    const clipped = [];
    const seenClipped = new Set();
    const candidates = document.querySelectorAll('button, h1, h2, h3, h4, th, td, a, span, p, div');
    for (const el of candidates) {
      if (!isVisible(el)) continue;
      if (el.children.length > 2) continue;
      if (el.getAttribute('title')) continue;
      if (el.className && String(el.className).includes('sr-only')) continue;
      const txt = (el.textContent || '').replace(/\\s+/g, ' ').trim();
      if (!txt || txt.length < 3) continue;
      const cs = getComputedStyle(el);
      if (cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') continue;
      if (el.closest('[data-testid="gamecast-bottomline-ticker"], .animate-marquee')) continue;
      const diffX = el.scrollWidth - el.clientWidth;
      if (diffX > 4 && el.clientWidth > 16) {
        const tag = el.tagName.toLowerCase();
        // Prioritize buttons, headers, table cells, links, and explicit labels
        if (tag === 'button' || tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'a' || tag === 'th' || tag === 'td') {
          const sel = describeEl(el);
          const key = sel + '|' + txt.slice(0, 40);
          if (!seenClipped.has(key)) {
            seenClipped.add(key);
            clipped.push({ selector: sel, snippet: txt.slice(0, 80), diffX: Math.round(diffX) });
          }
        }
      }
    }

    // 5c. Cut-off modals (modal box extending outside viewport without internal scroll)
    const cutOffModals = [];
    const modals = document.querySelectorAll('[role="dialog"], [data-testid$="-modal"]');
    for (const m of modals) {
      if (!isVisible(m)) continue;
      const r = m.getBoundingClientRect();
      // If it's a backdrop wrapper filling full screen, inspect its inner card child
      const target = (r.width >= vw - 2 && r.height >= vh - 2 && m.firstElementChild) ? m.firstElementChild : m;
      const tr = target.getBoundingClientRect();
      const cs = getComputedStyle(target);
      const hasScroll =
        cs.overflowY === 'auto' ||
        cs.overflowY === 'scroll' ||
        Array.from(target.querySelectorAll('*')).some((ch) => {
          const ccs = getComputedStyle(ch);
          return (ccs.overflowY === 'auto' || ccs.overflowY === 'scroll') && ch.scrollHeight > ch.clientHeight + 2;
        });
      const extendsH = tr.right > vw + 4 || tr.left < -4;
      const extendsV = (tr.bottom > vh + 4 || tr.top < -4) && !hasScroll;
      if (extendsH || extendsV) {
        cutOffModals.push({
          selector: describeEl(m),
          snippet: 'rect=(' + Math.round(tr.left) + ',' + Math.round(tr.top) + ',' + Math.round(tr.right) + ',' + Math.round(tr.bottom) + ') vs vp=(' + vw + 'x' + vh + ') hasScroll=' + hasScroll,
        });
      }
    }

    // 5c-ii. Overlapping primary action buttons (header buttons, FAB vs bottom-blocked interactives)
    const overlappingButtons = [];
    const fab = document.querySelector('[data-testid="walk-building-fab"]');
    if (fab && isVisible(fab)) {
      const scrollEl = (main && main.scrollHeight > main.clientHeight + 20) ? main : document.scrollingElement;
      const origScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
      const fr = fab.getBoundingClientRect();
      const interactives = main.querySelectorAll('button, a, input, select');
      for (const el of interactives) {
        if (!isVisible(el) || fab.contains(el) || el.contains(fab)) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
        const ox = Math.max(0, Math.min(fr.right, r.right) - Math.max(fr.left, r.left));
        const oy = Math.max(0, Math.min(fr.bottom, r.bottom) - Math.max(fr.top, r.top));
        if (ox > 4 && oy > 4) {
          overlappingButtons.push({
            selector: describeEl(el),
            snippet: 'Walk-Building FAB overlaps "' + (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 50) + '" at bottom scroll (' + Math.round(ox) + 'x' + Math.round(oy) + 'px)',
          });
        }
      }
      if (scrollEl) scrollEl.scrollTop = origScrollTop;
    }

    // Check topbar primary buttons for overlap with each other
    const header = document.querySelector('header');
    if (header && isVisible(header)) {
      const hBtns = Array.from(header.querySelectorAll('button')).filter(isVisible);
      for (let i = 0; i < hBtns.length; i++) {
        const a = hBtns[i].getBoundingClientRect();
        for (let j = i + 1; j < hBtns.length; j++) {
          const b = hBtns[j].getBoundingClientRect();
          const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
          const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          if (ox > 4 && oy > 4) {
            overlappingButtons.push({
              selector: describeEl(hBtns[i]) + ' <> ' + describeEl(hBtns[j]),
              snippet: 'Header button overlap: "' + (hBtns[i].textContent || '').trim().slice(0, 25) + '" & "' + (hBtns[j].textContent || '').trim().slice(0, 25) + '"',
            });
          }
        }
      }
    }

    // 5d. Optional 4-Zone Draft Stage check
    let draftStageLayout = undefined;
    if (checkDraftStage) {
      const l = document.querySelector('[data-testid="draft-stage-left-rail"]')?.getBoundingClientRect();
      const c = document.querySelector('[data-testid="draft-stage-center-reveal"]')?.getBoundingClientRect();
      const r = document.querySelector('[data-testid="draft-stage-best-available"]')?.getBoundingClientRect();
      const t = document.querySelector('[data-testid="draft-stage-round-ticker"]')?.getBoundingClientRect();
      draftStageLayout = {
        mounted: Boolean(l && c && r),
        threeColsSideBySide: Boolean(l && c && r && l.right <= c.left + 6 && c.right <= r.left + 6 && Math.abs(l.top - r.top) < 30),
        tickerMounted: Boolean(t && t.height >= 24),
        overflowX: docOverflowX,
      };
    }

    return {
      textIssues: textIssues.slice(0, 30),
      docOverflowX,
      mainOverflowX,
      clipped: clipped.slice(0, 20),
      cutOffModals: cutOffModals.slice(0, 10),
      overlappingButtons: overlappingButtons.slice(0, 10),
      draftStageLayout,
    };
  })()`);
}

function recordAuditFindings(
  findings: CrawlFinding[],
  raw: RawDomAudit,
  ctx: { phase: string; view: string; viewport: string; theme: string }
): void {
  for (const ti of raw.textIssues) {
    findings.push({
      severity: ti.category === 'RAW_JS_LEAK' || ti.category === 'DEV_STRING_LEAK' ? 'P1' : 'P1',
      layer: 'L4_TEXT',
      category: ti.category,
      ...ctx,
      selector: ti.selector,
      snippet: ti.snippet,
    });
  }
  if (raw.docOverflowX > 2) {
    findings.push({
      severity: 'P2',
      layer: 'L5_LAYOUT',
      category: 'PAGE_OVERFLOW_X',
      ...ctx,
      selector: 'html',
      snippet: `documentElement horizontal overflow +${raw.docOverflowX}px`,
    });
  }
  if (raw.mainOverflowX > 2) {
    findings.push({
      severity: 'P2',
      layer: 'L5_LAYOUT',
      category: 'MAIN_OVERFLOW_X',
      ...ctx,
      selector: 'main',
      snippet: `main container horizontal overflow +${raw.mainOverflowX}px`,
    });
  }
  for (const cl of raw.clipped) {
    findings.push({
      severity: 'P2',
      layer: 'L5_LAYOUT',
      category: 'CLIPPED_TEXT_OR_BUTTON',
      ...ctx,
      selector: cl.selector,
      snippet: `+${cl.diffX}px clipped: "${cl.snippet}"`,
    });
  }
  for (const cm of raw.cutOffModals) {
    findings.push({
      severity: 'P2',
      layer: 'L5_LAYOUT',
      category: 'CUTOFF_MODAL',
      ...ctx,
      selector: cm.selector,
      snippet: cm.snippet,
    });
  }
  for (const ov of raw.overlappingButtons) {
    findings.push({
      severity: 'P2',
      layer: 'L5_LAYOUT',
      category: 'OVERLAPPING_BUTTONS',
      ...ctx,
      selector: ov.selector,
      snippet: ov.snippet,
    });
  }
  if (raw.draftStageLayout) {
    if (!raw.draftStageLayout.mounted || !raw.draftStageLayout.threeColsSideBySide || !raw.draftStageLayout.tickerMounted) {
      findings.push({
        severity: 'P2',
        layer: 'L5_LAYOUT',
        category: 'DRAFT_4ZONE_LAYOUT_BREAK',
        ...ctx,
        selector: '[data-testid="draft-stage-left-rail"]',
        snippet: JSON.stringify(raw.draftStageLayout),
      });
    }
  }
}

async function main(): Promise<void> {
  const t0 = Date.now();
  const findings: CrawlFinding[] = [];
  const consoleErrors: string[] = [];

  console.log(`=== GRIDIRON MOGUL LAYERS 4 & 5 UI HYGIENE & LAYOUT CRAWLER ===`);
  console.log(`Target: ${TARGET_URL}`);

  const { cdp, cleanup } = await launchBrowser();
  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const msg = (params.args || []).map((a: any) => a.value ?? a.description).join(' ');
      consoleErrors.push(msg);
    }
  });
  cdp.on('Runtime.exceptionThrown', (params) => {
    consoleErrors.push(
      params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Runtime exception'
    );
  });

  try {
    // ------------------------------------------------------------------------
    // PHASE 1: REGULAR SEASON — ALL 21 MAIN TABS (2 Viewports x 3 Themes)
    // ------------------------------------------------------------------------
    console.log('\n[1/4] Crawling Regular Season: All 21 Main Tabs across 1280x720 & 1440x900 x 3 Themes...');
    await cdp.send('Page.navigate', { url: TARGET_URL });
    await sleep(2200);
    const regState = reconcileMasterFranchiseLedger(createNewLeagueState('NJT'));
    await injectDynastyStateAndReload(cdp, regState);

    for (const vp of VIEWPORTS) {
      await setViewport(cdp, vp.width, vp.height);
      for (const th of THEMES) {
        await applyThemeDom(cdp, th);
        let cleanCount = 0;
        for (const tab of ALL_21_TABS) {
          const clicked = await cdp.eval<boolean>(`(async () => {
            const btn = document.querySelector('[data-testid="${tab.testId}"]');
            if (!btn) return false;
            btn.click();
            await new Promise(r => setTimeout(r, 170));
            return true;
          })()`, true);
          if (!clicked) {
            findings.push({
              severity: 'P0',
              layer: 'RUNTIME',
              category: 'MISSING_TAB_NAV',
              phase: 'Regular Season',
              view: tab.label,
              viewport: vp.name,
              theme: th.id,
              selector: `[data-testid="${tab.testId}"]`,
              snippet: `Sidebar nav button for ${tab.label} not found`,
            });
            continue;
          }
          const raw = await runLayer4And5DomAudit(cdp, 'Regular Season', tab.label, tab.id === 'draft');
          const beforeLen = findings.length;
          recordAuditFindings(findings, raw, {
            phase: 'Regular Season',
            view: tab.label,
            viewport: vp.name,
            theme: th.id,
          });
          if (findings.length === beforeLen) cleanCount += 1;
        }
        console.log(`  ${vp.name} | ${th.id.padEnd(18)} -> ${cleanCount}/${ALL_21_TABS.length} tabs clean`);
      }
    }

    // ------------------------------------------------------------------------
    // PHASE 2: KEY MODALS (Sign-In, Pre-Game Gate, Gamecast 3.0, Chalkboard, Post-Game Podium, Prospect Card, RPG Meeting)
    // ------------------------------------------------------------------------
    console.log('\n[2/4] Crawling Key Modals across 1280x720 & 1440x900 (Dark + Light)...');
    for (const vp of VIEWPORTS) {
      await setViewport(cdp, vp.width, vp.height);
      await applyThemeDom(cdp, vp.width === 1280 ? THEMES[0] : THEMES[2]);
      const themeId = vp.width === 1280 ? THEMES[0].id : THEMES[2].id;

      // 2a. Sign-In Modal
      const signInOpened = await cdp.eval<boolean>(`(async () => {
        const btn = document.querySelector('[data-testid="open-cloud-auth-btn"]');
        if (!btn) return false;
        btn.click();
        await new Promise(r => setTimeout(r, 250));
        return Boolean(document.querySelector('[data-testid="cloud-auth-modal"]'));
      })()`, true);
      if (signInOpened) {
        const raw = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Sign-In', false);
        recordAuditFindings(findings, raw, { phase: 'Regular Season', view: 'Modal: Sign-In', viewport: vp.name, theme: themeId });
        await cdp.eval(`document.querySelector('[data-testid="cloud-auth-close-btn"]')?.click()`);
        await sleep(180);
      }

      // 2b. RPG Meeting Modal (via Assistant Drawer)
      const rpgOpened = await cdp.eval<boolean>(`(async () => {
        const deskBtn = document.querySelector('[data-testid="sidebar-nav-desk"]');
        if (deskBtn) deskBtn.click();
        await new Promise(r => setTimeout(r, 200));
        const asstBtn = document.querySelector('[data-testid="topbar-assistant-intercom-btn"]');
        if (asstBtn) asstBtn.click();
        await new Promise(r => setTimeout(r, 320));
        const rpgBtn = Array.from(document.querySelectorAll('button')).find(b => /Meet .*\\(RPG\\)/i.test(b.textContent || ''));
        if (!rpgBtn) return false;
        rpgBtn.click();
        await new Promise(r => setTimeout(r, 320));
        return Boolean(document.querySelector('[data-testid="rpg-dialogue-modal"]'));
      })()`, true);
      if (rpgOpened) {
        const raw = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: RPG Meeting', false);
        recordAuditFindings(findings, raw, { phase: 'Regular Season', view: 'Modal: RPG Meeting', viewport: vp.name, theme: themeId });
        await cdp.eval(`document.querySelector('[data-testid="rpg-close-btn"]')?.click()`);
        await sleep(200);
      }
      // Close Assistant drawer cleanly via Escape + toggle button check
      await cdp.eval(`(async () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(r => setTimeout(r, 150));
        const closeBtn = Array.from(document.querySelectorAll('aside button, div.fixed button')).find(
          b => /Close|✕/i.test((b.textContent || '').trim()) && b.closest('[class*="drawer"], [class*="fixed"]')
        );
        if (closeBtn) closeBtn.click();
        await new Promise(r => setTimeout(r, 150));
      })()`, true);

      // 2c. Prospect Combine Card Modal (from Live Draft / Big Board tab)
      const prospectOpened = await cdp.eval<boolean>(`(async () => {
        const draftBtn = document.querySelector('[data-testid="sidebar-nav-draft"]');
        if (draftBtn) draftBtn.click();
        await new Promise(r => setTimeout(r, 320));
        const cardBtn = document.querySelector('[data-testid^="draft-prospect-open-card-"]');
        if (!cardBtn) return false;
        cardBtn.click();
        await new Promise(r => setTimeout(r, 280));
        return Boolean(document.querySelector('[data-testid="prospect-quick-inspect-modal"]'));
      })()`, true);
      if (prospectOpened) {
        const raw = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Prospect Combine Card', false);
        recordAuditFindings(findings, raw, { phase: 'Regular Season', view: 'Modal: Prospect Combine Card', viewport: vp.name, theme: themeId });
        await cdp.eval(`document.querySelector('[data-testid="prospect-modal-close-btn"]')?.click()`);
        await sleep(200);
      }

      // 2d + 2e. Pre-Game Gate -> Gamecast 3.0 -> Play Chalkboard -> Post-Game Podium
      const gateOpened = await cdp.eval<boolean>(`(async () => {
        const deskBtn = document.querySelector('[data-testid="sidebar-nav-desk"]');
        if (deskBtn) deskBtn.click();
        await new Promise(r => setTimeout(r, 200));
        const watchBtn = document.querySelector('[data-testid="top-bar-watch-live"]');
        if (watchBtn) watchBtn.click();
        await new Promise(r => setTimeout(r, 380));
        return Boolean(document.querySelector('[data-testid="pregame-practice-media-modal"]'));
      })()`, true);
      if (gateOpened) {
        const raw = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Pre-Game Gate', false);
        recordAuditFindings(findings, raw, { phase: 'Regular Season', view: 'Modal: Pre-Game Gate', viewport: vp.name, theme: themeId });
        // Launch Gamecast directly from the Pre-Game Gate modal
        await cdp.eval(`(async () => {
          const launchBtn = document.querySelector('[data-testid="pregame-launch-gamecast-btn"]');
          if (launchBtn) launchBtn.click();
          await new Promise(r => setTimeout(r, 420));
        })()`, true);
      }

      const gamecastOpened = await cdp.eval<boolean>(`(async () => {
        if (!document.querySelector('[data-testid="matchday-command-center"]')) {
          const watchBtn = document.querySelector('[data-testid="top-bar-watch-live"]');
          if (watchBtn) watchBtn.click();
          await new Promise(r => setTimeout(r, 420));
        }
        const gcTab = document.querySelector('[data-testid="subtab-matchday-gamecast"]');
        if (gcTab) gcTab.click();
        await new Promise(r => setTimeout(r, 280));
        return Boolean(document.querySelector('[data-testid="gamecast-100yd-svg"]'));
      })()`, true);
      let chalkboardOpened = false;
      let postGameOpened = false;
      if (gamecastOpened) {
        // Complete Coin Toss / Kickoff if active, then snap plays to generate clickable plays for Chalkboard
        await cdp.eval(`(async () => {
          const headsBtn = document.querySelector('[data-testid="gamecast-cointoss-heads-btn"], [data-testid="gamecast-coin-toss-heads-btn"]');
          if (headsBtn) { headsBtn.click(); await new Promise(r => setTimeout(r, 260)); }
          const recBtn = document.querySelector('[data-testid="gamecast-cointoss-receive-btn"], [data-testid="gamecast-coin-toss-receive-btn"], [data-testid="gamecast-kickoff-btn"]');
          if (recBtn) { recBtn.click(); await new Promise(r => setTimeout(r, 260)); }
          const kickBtn = Array.from(document.querySelectorAll('button')).find(b => /Kick Off|Start Kickoff|Receive Kickoff|Heads/i.test(b.textContent || ''));
          if (kickBtn) { kickBtn.click(); await new Promise(r => setTimeout(r, 260)); }
          for (let i = 0; i < 3; i++) {
            const snapBtn = document.querySelector('[data-testid="gamecast-btn-snap-play"]');
            if (snapBtn && !snapBtn.disabled) { snapBtn.click(); await new Promise(r => setTimeout(r, 280)); }
          }
        })()`, true);

        const rawGc = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Gamecast 3.0', false);
        recordAuditFindings(findings, rawGc, { phase: 'Regular Season', view: 'Modal: Gamecast 3.0', viewport: vp.name, theme: themeId });

        // Open Play Chalkboard Modal
        chalkboardOpened = await cdp.eval<boolean>(`(async () => {
          const btn = document.querySelector('[data-testid="gamecast-open-film-btn"], [data-testid^="gamecast-commentary-item-"]');
          if (!btn) return false;
          btn.click();
          await new Promise(r => setTimeout(r, 320));
          return Boolean(document.querySelector('[data-testid="play-chalkboard-modal"]'));
        })()`, true);
        if (chalkboardOpened) {
          const rawCb = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Play Chalkboard', false);
          recordAuditFindings(findings, rawCb, { phase: 'Regular Season', view: 'Modal: Play Chalkboard', viewport: vp.name, theme: themeId });
          await cdp.eval(`document.querySelector('[data-testid="chalkboard-close-btn"]')?.click()`);
          await sleep(180);
        }

        // Sim Full Game -> inspect Post-Game Podium Desk
        postGameOpened = await cdp.eval<boolean>(`(async () => {
          const simBtn = document.querySelector('[data-testid="gamecast-btn-sim-full-game"]');
          if (simBtn) { simBtn.click(); await new Promise(r => setTimeout(r, 520)); }
          const deskTab = document.querySelector('[data-testid="subtab-matchday-postgame_desk"]');
          if (deskTab) { deskTab.click(); await new Promise(r => setTimeout(r, 300)); }
          return Boolean(document.querySelector('[data-testid="press-podium-gatekeeper-panel"], [data-testid="postgame-boxscore-modal"]'));
        })()`, true);
        const rawPg = await runLayer4And5DomAudit(cdp, 'Regular Season', 'Modal: Post-Game Podium', false);
        recordAuditFindings(findings, rawPg, { phase: 'Regular Season', view: 'Modal: Post-Game Podium', viewport: vp.name, theme: themeId });

        await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`);
        await sleep(220);
      }
      console.log(`  ${vp.name} | Modals scanned (SignIn=${signInOpened}, RPG=${rpgOpened}, Prospect=${prospectOpened}, Gate=${gateOpened}, Gamecast=${gamecastOpened}, Chalkboard=${chalkboardOpened}, PostGame=${postGameOpened})`);
    }

    // ------------------------------------------------------------------------
    // PHASE 3: PLAYOFFS (DIVISIONAL ROUND) — STALE CALENDAR / PHASE LEAK SWEEP
    // ------------------------------------------------------------------------
    console.log('\n[3/4] Crawling Playoffs (Divisional Round) for Phase/Calendar Leaks & Layout...');
    const poState = buildPlayoffsDivisionalState();
    await injectDynastyStateAndReload(cdp, poState);
    await setViewport(cdp, 1280, 720);
    await applyThemeDom(cdp, THEMES[0]);

    const playoffViews = ['desk', 'playoffs', 'media', 'inbox', 'suite', 'roster', 'staff', 'stadium'];
    for (const tabId of playoffViews) {
      const tab = ALL_21_TABS.find((t) => t.id === tabId)!;
      await cdp.eval(`(async () => {
        document.querySelector('[data-testid="${tab.testId}"]')?.click();
        await new Promise(r => setTimeout(r, 220));
      })()`, true);
      const raw = await runLayer4And5DomAudit(cdp, 'Playoffs', tab.label, false);
      recordAuditFindings(findings, raw, { phase: 'Playoffs (Divisional)', view: tab.label, viewport: '1280x720', theme: THEMES[0].id });
    }
    // Also inspect Live Gamecast during Playoffs
    const poGcOpened = await cdp.eval<boolean>(`(async () => {
      const watchBtn = document.querySelector('[data-testid="top-bar-watch-live"]');
      if (watchBtn) watchBtn.click();
      await new Promise(r => setTimeout(r, 380));
      return Boolean(document.querySelector('[data-testid="matchday-command-center"]'));
    })()`, true);
    if (poGcOpened) {
      const raw = await runLayer4And5DomAudit(cdp, 'Playoffs', 'Playoffs Gamecast 3.0', false);
      recordAuditFindings(findings, raw, { phase: 'Playoffs (Divisional)', view: 'Playoffs Gamecast 3.0', viewport: '1280x720', theme: THEMES[0].id });
      await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`);
    }
    console.log(`  Playoffs Divisional Round scanned (${playoffViews.length + (poGcOpened ? 1 : 0)} views)`);

    // ------------------------------------------------------------------------
    // PHASE 4: ALL 6 OFFSEASON STAGES + 4-ZONE DRAFT STAGE (1280x720 & 1440x900)
    // ------------------------------------------------------------------------
    console.log('\n[4/4] Crawling All 6 Offseason Stages + 4-Zone Draft Stage across 1280x720 & 1440x900...');
    const stageTargetTab: Record<number, { testId: string; label: string; checkDraft: boolean }> = {
      1: { testId: 'sidebar-nav-staff', label: 'Offseason Stage 1/6 (Staff)', checkDraft: false },
      2: { testId: 'sidebar-nav-resigning', label: 'Offseason Stage 2/6 (Re-signing)', checkDraft: false },
      3: { testId: 'sidebar-nav-draft_preview', label: 'Offseason Stage 3/6 (Combine/Draft Preview)', checkDraft: false },
      4: { testId: 'sidebar-nav-free_agency', label: 'Offseason Stage 4/6 (Free Agency)', checkDraft: false },
      5: { testId: 'sidebar-nav-draft', label: 'Offseason Stage 5/6 (Live Draft 4-Zone)', checkDraft: true },
      6: { testId: 'sidebar-nav-roster', label: 'Offseason Stage 6/6 (Camp & 53-Man Cutdown)', checkDraft: false },
    };

    for (let stg = 1; stg <= 6; stg++) {
      const offState = buildOffseasonStageState(stg);
      await injectDynastyStateAndReload(cdp, offState);
      const target = stageTargetTab[stg];

      for (const vp of VIEWPORTS) {
        await setViewport(cdp, vp.width, vp.height);
        await applyThemeDom(cdp, vp.width === 1280 ? THEMES[0] : THEMES[1]);
        const themeId = vp.width === 1280 ? THEMES[0].id : THEMES[1].id;

        // First audit Dashboard in this Offseason stage (checks Offseason 6-stage banner & topbar)
        await cdp.eval(`(async () => {
          document.querySelector('[data-testid="sidebar-nav-desk"]')?.click();
          await new Promise(r => setTimeout(r, 220));
        })()`, true);
        const rawDesk = await runLayer4And5DomAudit(cdp, 'Offseason', `Offseason Stage ${stg}/6 Dashboard`, false);
        recordAuditFindings(findings, rawDesk, {
          phase: `Offseason Stage ${stg}/6`,
          view: `Stage ${stg}/6 Dashboard`,
          viewport: vp.name,
          theme: themeId,
        });

        // Then audit stage-specific War Room tab (including 4-zone Draft Stage in Stage 5)
        await cdp.eval(`(async () => {
          document.querySelector('[data-testid="${target.testId}"]')?.click();
          await new Promise(r => setTimeout(r, 280));
        })()`, true);
        const rawStage = await runLayer4And5DomAudit(cdp, 'Offseason', target.label, target.checkDraft);
        recordAuditFindings(findings, rawStage, {
          phase: `Offseason Stage ${stg}/6`,
          view: target.label,
          viewport: vp.name,
          theme: themeId,
        });
      }
      console.log(`  Offseason Stage ${stg}/6 scanned (${target.label})`);
    }

    if (consoleErrors.length > 0) {
      for (const err of Array.from(new Set(consoleErrors)).slice(0, 15)) {
        findings.push({
          severity: 'P0',
          layer: 'RUNTIME',
          category: 'CONSOLE_ERROR',
          phase: 'Runtime',
          view: 'Browser Console',
          viewport: 'all',
          theme: 'all',
          selector: 'window',
          snippet: err.slice(0, 160),
        });
      }
    }
  } finally {
    cleanup();
  }

  // Deduplicate findings by (severity + category + phase + view + selector + snippet) across viewports/themes
  const dedupMap = new Map<string, CrawlFinding & { occurrences: number; viewports: Set<string>; themes: Set<string> }>();
  for (const f of findings) {
    const key = `${f.severity}|${f.category}|${f.phase}|${f.view}|${f.selector}|${f.snippet}`;
    const existing = dedupMap.get(key);
    if (existing) {
      existing.occurrences += 1;
      existing.viewports.add(f.viewport);
      existing.themes.add(f.theme);
    } else {
      dedupMap.set(key, {
        ...f,
        occurrences: 1,
        viewports: new Set([f.viewport]),
        themes: new Set([f.theme]),
      });
    }
  }

  const uniqueFindings = Array.from(dedupMap.values());
  const p0 = uniqueFindings.filter((f) => f.severity === 'P0');
  const p1 = uniqueFindings.filter((f) => f.severity === 'P1');
  const p2 = uniqueFindings.filter((f) => f.severity === 'P2');

  const reportFile = path.join(os.tmpdir(), 'gridiron-mogul-ui-hygiene-report.json');
  fs.writeFileSync(
    reportFile,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        elapsedSec: Number(((Date.now() - t0) / 1000).toFixed(1)),
        counts: { totalUnique: uniqueFindings.length, p0: p0.length, p1: p1.length, p2: p2.length, consoleErrors: consoleErrors.length },
        findings: uniqueFindings.map((u) => ({
          ...u,
          viewports: Array.from(u.viewports),
          themes: Array.from(u.themes),
        })),
      },
      null,
      2
    )
  );

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\n=== LAYERS 4 & 5 CRAWL COMPLETE in ${elapsed}s ===`);
  console.log(`Unique Findings: P0=${p0.length} | P1=${p1.length} | P2=${p2.length} | Console Errors=${consoleErrors.length}`);
  console.log(`Full JSON Report: ${reportFile}`);

  const printGroup = (title: string, list: typeof uniqueFindings) => {
    console.log(`\n--- ${title} (${list.length}) ---`);
    if (list.length === 0) {
      console.log('  (None)');
      return;
    }
    list.forEach((item, idx) => {
      const vps = Array.from(item.viewports).join(',');
      const ths = Array.from(item.themes).join(',');
      console.log(
        `  ${idx + 1}. [${item.category}] ${item.phase} -> ${item.view} (${vps} | ${ths})\n` +
          `     selector: ${item.selector}\n` +
          `     snippet:  ${item.snippet}`
      );
    });
  };

  printGroup('P0 — Logic / Missing Nav / Runtime Errors', p0);
  printGroup('P1 — Layer 4 Text / Copy / Phase / Dev-String Leaks', p1);
  printGroup('P2 — Layer 5 Clipping / Overflow / Modal / Layout', p2);

  if (uniqueFindings.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('CRAWLER FATAL:', err);
  process.exit(1);
});
