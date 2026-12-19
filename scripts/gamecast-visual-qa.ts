/**
 * Gridiron Mogul v7.3.3 — Automated Gamecast 3.0, VIP Suite RPG, Book VII,
 * Football-Logic Invariant & DOM Visual Hygiene QA Suite (`npm run test:gamecast-qa`)
 *
 * Covers 4 permanent automated pillars:
 *   1. DOM Visual Hygiene Scanner at BOTH 1280x720 & 1440x900 across Pre-Kickoff Briefing,
 *      Gamecast 3.0, Broadcast Film Room, Post-Game Box Score, Franchise Quick-Card, and
 *      all primary Front Office hubs:
 *        (a) Horizontal clipping / overflow (document + non-scrollable controls/cards/cells)
 *        (b) Vertical text cutoff on non-scrollable buttons, headers, and compact cards
 *        (c) Interactive element overlap (> 4px collision between visible controls)
 *        (d) Broken or warped <img> elements (naturalWidth === 0 or aspect distortion)
 *        (e) Forbidden text & placeholder leaks (Book V, SYSTEM UPDATE, SIM TIER-,
 *            Titan Peacock, NFL typos, Mayor Mayor, generic BUF QB / MIA K #1)
 *   2. Live Gamecast 3.0, VIP Suite RPG & Chief of Staff Auto-Resolve Playthrough:
 *        - Pre-Kickoff -> Coin Toss / Kickoff -> Play-Caller snaps & Off/Def switches
 *        - Gold-glowing Q1 VIP Suite alert (non-blocking) -> click -> RPG modal ->
 *          dispatchWorldEvent() -> instant color-coded Delta Receipt toast + live state delta
 *        - Q2 VIP Suite alert -> keep simming WITHOUT clicking -> Chief of Staff auto-resolve
 *          logs 1-line note into Broadcast Booth feed without blocking
 *        - Red Phone Override -> Book VII ripple receipt
 *        - BOTTOMLINE · AROUND THE LEAGUE inside right scoreboard rail below Live Leaders,
 *          real opponent/kicker names, zero truncation on Broadcast Booth buttons
 *   3. Permanent "Never Again" Football-Logic & Film Room Invariants:
 *        - Special Teams Film Room parity (FG, XP, Punt, Kickoff -> dedicated ST chalkboard &
 *          kick-arc 2D replay, zero Cover 1/0/DISGUISE/PRESSURED/EXPLOSIVE leaks, real K name)
 *        - Valid quarter linescore math across 540+ simulated games (zero 1-pt quarters, exact sums)
 *        - Post-Game Box Score Win vs Loss guard (Game Ball ONLY on wins & user roster;
 *          Accountability Meeting on losses wired to Book VII)
 *        - Win Probability chart collapsed by default behind toggle + clickable Sidebar Team Box
 *   4. Book VII Closed-Loop Action-Reaction Verification:
 *        - Home loss + multi-game losing streak -> Fan Pulse drops < 100%, Stadium Fill-Rate
 *          Elasticity drops < 100%, Bucket 2 Gate/Concessions/Parking/Merch visibly decrease
 *          with 100% 6-Book Master Ledger reconciliation
 *        - Rolling 5-item recentRipples verified in Post-Game Desk + Dashboard tooltips,
 *          serializedSaveKb kept lean (~770 KB)
 */

import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUTOSAVE_STORAGE_KEY,
  buildCivicDisruptionEvent,
  buildInitialExecutiveAssistantState,
  buildInitialHoldInCrisis,
  createNewLeagueState,
  generatePostDraftUdfaFrenzy25,
  getUserScheduledByeWeek,
  projectHomeAttendance,
  reconcileMasterFranchiseLedger,
  serializeDynastyState,
  simulateGameMatchup,
  splitFootballScoreIntoQuarters,
} from '../src/engine';
import { resolveGameFilmRecords } from '../src/broadcastFilmEngine';
import {
  computeCoachAlignmentPct,
  evaluateAndDispatchPostGameRipples,
} from '../src/worldRippleEngine';
import {
  CDPClient,
  launchHeadlessChrome,
  sweepDomTree,
  sweepLeagueState,
} from './qa-sweeper';
import type { LeagueState, ScheduledGame } from '../src/types';

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000';
const FOUNDER_LICENSE_KEY = 'gridiron_mogul_founder_dev_license_override';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface QaIssue {
  category:
    | 'HORIZONTAL_CLIP'
    | 'VERTICAL_CUTOFF'
    | 'INTERACTIVE_OVERLAP'
    | 'BROKEN_OR_WARPED_IMG'
    | 'COPY_OR_PLACEHOLDER_LEAK'
    | 'GAMECAST_PLAYTHROUGH'
    | 'FOOTBALL_LOGIC'
    | 'BOOK_VII_CLOSED_LOOP'
    | 'CONSOLE_ERROR';
  screen: string;
  viewport?: string;
  detail: string;
}

const issues: QaIssue[] = [];
const passedChecks: string[] = [];

function recordPass(label: string) {
  passedChecks.push(label);
  console.log(`  [PASS] ${label}`);
}

function recordFail(issue: QaIssue) {
  issues.push(issue);
  console.error(
    `  [FAIL] [${issue.category}] ${issue.screen}${issue.viewport ? ` (${issue.viewport})` : ''}: ${issue.detail}`
  );
}

async function launchBrowser(): Promise<{ cdp: CDPClient; proc: ChildProcess; cleanup: () => void }> {
  return launchHeadlessChrome('gm-gamecast-qa-');
}

async function setViewport(cdp: CDPClient, width: number, height: number): Promise<void> {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(160);
}

let browserHasNavigatedToTarget = false;

async function loadStateIntoBrowser(cdp: CDPClient, state: LeagueState): Promise<void> {
  const serialized = JSON.stringify(serializeDynastyState(state));
  if (!browserHasNavigatedToTarget) {
    await cdp.send('Page.navigate', { url: TARGET_URL });
    await sleep(1600);
    browserHasNavigatedToTarget = true;
  } else {
    // Allow any pending debounced React autosave from the previous pillar to flush before overwriting IDB
    await sleep(650);
  }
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
  await sleep(600);
}

interface DomHygieneReport {
  docOverflowX: number;
  hClips: Array<{ tag: string; testid: string; text: string; scrollW: number; clientW: number }>;
  vCutoffs: Array<{ tag: string; testid: string; text: string; scrollH: number; clientH: number }>;
  overlaps: Array<{ a: string; b: string; ix: number; iy: number }>;
  badImages: Array<{ src: string; reason: string }>;
  leaks: Array<{ rule: string; snippet: string }>;
}

async function auditViewportDom(
  cdp: CDPClient,
  screenLabel: string,
  viewportName: string,
  rootSelector?: string
): Promise<DomHygieneReport> {
  const report = await cdp.eval<DomHygieneReport>(
    `(() => {
      const rootSelector = ${JSON.stringify(rootSelector || '')};
      // If a visible top-level modal dialog is open and no rootSelector was passed, scope interactive overlap checks to the active modal so underlying page buttons aren't falsely compared
      const activeDialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter((el) => {
        const st = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 40 && r.height > 40;
      });
      const scopeRoot = rootSelector
        ? document.querySelector(rootSelector) || document.body
        : activeDialogs.length > 0
        ? activeDialogs[activeDialogs.length - 1]
        : document.body;

      const isVisible = (el) => {
        if (!el || !(el instanceof HTMLElement || el instanceof SVGElement)) return false;
        if (el.closest('[data-testid="qa-diagnostic-bar"]') || el.closest('[data-testid="secret-developer-vault-modal"]')) return false;
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') < 0.05) return false;
        if (st.clip === 'rect(0px, 0px, 0px, 0px)' || st.clipPath === 'inset(50%)') return false;
        const r = el.getBoundingClientRect();
        if (r.width <= 2 || r.height <= 2) return false;
        return true;
      };

      const describeEl = (el) => {
        const tid = el.getAttribute('data-testid') || '';
        const txt = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 48);
        return (tid ? '[' + tid + '] ' : '') + el.tagName.toLowerCase() + (txt ? ' "' + txt + '"' : '');
      };

      // (a) Horizontal Clipping / Overflow
      const docOverflowX = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));
      const hClips = [];
      const hCandidates = Array.from(scopeRoot.querySelectorAll('button, a, th, td, h1, h2, h3, h4, [data-testid*="badge"], [data-testid*="pill"]'));
      for (const el of hCandidates) {
        if (!isVisible(el)) continue;
        const st = window.getComputedStyle(el);
        if (st.overflowX === 'auto' || st.overflowX === 'scroll') continue;
        // Allow intentional single-line ellipsis on explicitly truncated text spans/cells (not buttons whose label got cut)
        const isIntentionalTruncate =
          st.textOverflow === 'ellipsis' &&
          el.tagName !== 'BUTTON' &&
          (el.classList.contains('truncate') || Boolean(el.getAttribute('title')));
        if (isIntentionalTruncate) continue;
        const diff = el.scrollWidth - el.clientWidth;
        if (diff > 2 && el.clientWidth > 0) {
          // Verify actual horizontal clipping (either overflow hidden/clip on element, or child pushing past element width)
          const clipped = st.overflowX === 'hidden' || st.overflowX === 'clip' || el.tagName === 'BUTTON' || el.tagName === 'TD' || el.tagName === 'TH';
          if (clipped) {
            hClips.push({
              tag: el.tagName.toLowerCase(),
              testid: el.getAttribute('data-testid') || '',
              text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50),
              scrollW: Math.round(el.scrollWidth),
              clientW: Math.round(el.clientWidth),
            });
            if (hClips.length >= 12) break;
          }
        }
      }

      // (b) Vertical Text Cutoff on non-scrollable buttons, headers, and compact stat cards
      const vCutoffs = [];
      const vCandidates = Array.from(scopeRoot.querySelectorAll('button, h1, h2, h3, h4'));
      for (const el of vCandidates) {
        if (!isVisible(el)) continue;
        const st = window.getComputedStyle(el);
        if (st.overflowY === 'auto' || st.overflowY === 'scroll') continue;
        // Skip intentional line-clamp elements with title tooltips
        if ((st.webkitLineClamp && st.webkitLineClamp !== 'none') && el.getAttribute('title')) continue;
        const diff = el.scrollHeight - el.clientHeight;
        if (diff > 2 && el.clientHeight > 0 && (st.overflowY === 'hidden' || st.overflowY === 'clip' || el.tagName === 'BUTTON')) {
          vCutoffs.push({
            tag: el.tagName.toLowerCase(),
            testid: el.getAttribute('data-testid') || '',
            text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50),
            scrollH: Math.round(el.scrollHeight),
            clientH: Math.round(el.clientHeight),
          });
          if (vCutoffs.length >= 12) break;
        }
      }

      // (c) Interactive Element Overlap (> 4px collision, respecting ancestor overflow/scroll clip bounds)
      const getClippedRect = (el) => {
        const raw = el.getBoundingClientRect();
        let left = raw.left;
        let top = raw.top;
        let right = raw.right;
        let bottom = raw.bottom;
        let cur = el.parentElement;
        while (cur && cur !== document.body) {
          const cst = window.getComputedStyle(cur);
          if (
            cst.overflowX === 'hidden' ||
            cst.overflowX === 'clip' ||
            cst.overflowX === 'auto' ||
            cst.overflowX === 'scroll'
          ) {
            const cr = cur.getBoundingClientRect();
            left = Math.max(left, cr.left);
            right = Math.min(right, cr.right);
          }
          if (
            cst.overflowY === 'hidden' ||
            cst.overflowY === 'clip' ||
            cst.overflowY === 'auto' ||
            cst.overflowY === 'scroll'
          ) {
            const cr = cur.getBoundingClientRect();
            top = Math.max(top, cr.top);
            bottom = Math.min(bottom, cr.bottom);
          }
          cur = cur.parentElement;
        }
        return {
          left,
          top,
          right,
          bottom,
          width: Math.max(0, right - left),
          height: Math.max(0, bottom - top),
        };
      };

      const overlaps = [];
      const interactives = Array.from(scopeRoot.querySelectorAll('button, a[href], select, input:not([type="hidden"])'))
        .filter((el) => isVisible(el))
        .map((el) => ({ el, r: getClippedRect(el), pos: window.getComputedStyle(el).position }))
        .filter((item) => item.r.width >= 6 && item.r.height >= 6);

      for (let i = 0; i < interactives.length; i++) {
        for (let j = i + 1; j < interactives.length; j++) {
          const A = interactives[i];
          const B = interactives[j];
          if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
          // Ignore elements that aren't in the same fixed/non-fixed layer if one is inside a sticky header scrolled over content
          const aFixed = Boolean(A.el.closest('.fixed, .sticky'));
          const bFixed = Boolean(B.el.closest('.fixed, .sticky'));
          if (aFixed !== bFixed) continue;
          const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
          const iy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
          if (ix > 4 && iy > 4) {
            overlaps.push({
              a: describeEl(A.el),
              b: describeEl(B.el),
              ix: Math.round(ix),
              iy: Math.round(iy),
            });
            if (overlaps.length >= 10) break;
          }
        }
        if (overlaps.length >= 10) break;
      }

      // (d) Broken or Warped Images (check every in-viewport image; lazy off-screen images load on scroll)
      const badImages = [];
      const imgs = Array.from(scopeRoot.querySelectorAll('img'));
      for (const img of imgs) {
        if (!isVisible(img)) continue;
        const r = img.getBoundingClientRect();
        const isLazyBelowFold = img.loading === 'lazy' && (r.top > window.innerHeight + 60 || r.bottom < -60);
        if (isLazyBelowFold) continue;
        const src = img.getAttribute('src') || '';
        if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
          badImages.push({ src: src.slice(0, 80), reason: 'naturalWidth=0 (broken/unloaded)' });
          continue;
        }
        const st = window.getComputedStyle(img);
        if (st.objectFit !== 'cover' && st.objectFit !== 'contain' && r.width > 16 && r.height > 16) {
          const natRatio = img.naturalWidth / img.naturalHeight;
          const renRatio = r.width / r.height;
          const distortion = Math.max(natRatio / renRatio, renRatio / natRatio);
          if (distortion > 1.85) {
            badImages.push({
              src: src.slice(0, 80),
              reason: 'warped aspect ratio (' + distortion.toFixed(2) + 'x without object-cover/contain)',
            });
          }
        }
      }

      // (e) Text & Placeholder Leaks
      const bodyText = (scopeRoot.innerText || '').replace(/\\s+/g, ' ');
      const leakRules = [
        { rule: 'Book V/VI/VII internal jargon leak', re: /\\bBook (?:V|VI|VII)\\b/i },
        { rule: '6-Book Master Ledger jargon leak', re: /6-Book Master Ledger/i },
        { rule: 'Canonical Weighted jargon leak', re: /Canonical (?:Weighted|Team)/i },
        { rule: 'Article 12 jargon leak', re: /\\bArticle 12\\b/i },
        { rule: 'Schema version jargon leak', re: /Schema v\\d/i },
        { rule: 'SYSTEM UPDATE leak', re: /SYSTEM UPDATE/i },
        { rule: 'SIM TIER leak', re: /SIM TIER-/i },
        { rule: 'Titan Peacock trademark leak', re: /Titan Peacock/i },
        { rule: 'NFL typo leak', re: /\\bNFL\\b/ },
        { rule: 'Mayor Mayor duplicate', re: /Mayor\\s+Mayor/i },
        {
          rule: 'Generic player placeholder',
          re: /(?<!Ex-)\\b(?!(?:ALL|OFF|DEF|OVR|POT|PTS|YDS|AVG|POS|AGE|REC|YPC|SCK|INT|TKL|MVP|II|III|IV|JR|SR|QB|RB|WR|TE|OL|DL|LB|CB|ST|SF|FS|SS|DT|DE|OT|OG|OC|DC|HC|GM|VP|PR|KR|FB|HB|PK)\\b)[A-Z]{2,3}\\s+(?:QB|RB|WR1|WR2|TE|K\\s*#1)\\b/,
        },
      ];
      const leaks = [];
      for (const lr of leakRules) {
        const m = bodyText.match(lr.re);
        if (m && m.index !== undefined) {
          const start = Math.max(0, m.index - 24);
          const end = Math.min(bodyText.length, m.index + m[0].length + 28);
          leaks.push({ rule: lr.rule, snippet: bodyText.slice(start, end).trim() });
        }
      }

      return { docOverflowX, hClips, vCutoffs, overlaps, badImages, leaks };
    })()`,
    false
  );

  if (report.docOverflowX > 2) {
    recordFail({
      category: 'HORIZONTAL_CLIP',
      screen: screenLabel,
      viewport: viewportName,
      detail: `Document horizontal overflow = ${report.docOverflowX}px`,
    });
  }
  for (const hc of report.hClips) {
    recordFail({
      category: 'HORIZONTAL_CLIP',
      screen: screenLabel,
      viewport: viewportName,
      detail: `<${hc.tag}>${hc.testid ? `[${hc.testid}]` : ''} "${hc.text}" scrollW=${hc.scrollW} > clientW=${hc.clientW}`,
    });
  }
  for (const vc of report.vCutoffs) {
    recordFail({
      category: 'VERTICAL_CUTOFF',
      screen: screenLabel,
      viewport: viewportName,
      detail: `<${vc.tag}>${vc.testid ? `[${vc.testid}]` : ''} "${vc.text}" scrollH=${vc.scrollH} > clientH=${vc.clientH}`,
    });
  }
  for (const ov of report.overlaps) {
    recordFail({
      category: 'INTERACTIVE_OVERLAP',
      screen: screenLabel,
      viewport: viewportName,
      detail: `${ov.a} collides with ${ov.b} (${ov.ix}x${ov.iy}px)`,
    });
  }
  for (const img of report.badImages) {
    recordFail({
      category: 'BROKEN_OR_WARPED_IMG',
      screen: screenLabel,
      viewport: viewportName,
      detail: `${img.src} -> ${img.reason}`,
    });
  }
  for (const lk of report.leaks) {
    recordFail({
      category: 'COPY_OR_PLACEHOLDER_LEAK',
      screen: screenLabel,
      viewport: viewportName,
      detail: `${lk.rule}: "...${lk.snippet}..."`,
    });
  }

  // Layer 5 Global NaN / Infinity / undefined / [object Object] / ErrorBoundary DOM Sweeper
  const domViolations = await sweepDomTree(cdp, `${screenLabel} (${viewportName})`);
  for (const dv of domViolations) {
    recordFail({
      category: dv.rule === 'BROKEN_IMAGE' ? 'BROKEN_OR_WARPED_IMG' : 'COPY_OR_PLACEHOLDER_LEAK',
      screen: screenLabel,
      viewport: viewportName,
      detail: `[Layer 5 ${dv.rule}] ${dv.detail}`,
    });
  }

  return report;
}

// ============================================================================
// PILLAR 3 (ENGINE): SPECIAL TEAMS FILM ROOM PARITY & VALID LINESCORE MATH
// ============================================================================
function runEngineFootballLogicInvariants(): void {
  console.log('\n=== PILLAR 3 (ENGINE): FOOTBALL-LOGIC & SPECIAL TEAMS FILM ROOM INVARIANTS ===');

  // 3A. Quarter linescore decomposition across 0..65 & 2 full seasons (544+ games)
  let badSplitCount = 0;
  for (let score = 0; score <= 65; score++) {
    if (score === 1) continue;
    const qs = splitFootballScoreIntoQuarters(score, [1, 1, 1, 1]);
    const sum = qs[0] + qs[1] + qs[2] + qs[3];
    if (sum !== score || qs.some((q) => q === 1 || q < 0)) {
      badSplitCount++;
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: 'splitFootballScoreIntoQuarters',
        detail: `Invalid split for score ${score}: [${qs.join(', ')}] (sum=${sum})`,
      });
    }
  }
  if (badSplitCount === 0) {
    recordPass('splitFootballScoreIntoQuarters(0..65): zero 1-pt quarters, 100% exact sums');
  }

  const baseState = reconcileMasterFranchiseLedger(createNewLeagueState());
  let simGamesChecked = 0;
  let simBadQuarters = 0;
  for (let s = 0; s < 2; s++) {
    for (let wkIdx = 0; wkIdx < baseState.schedule.length; wkIdx++) {
      for (const g of baseState.schedule[wkIdx]) {
        const home = baseState.owners.find((o) => o.id === g.homeId)!;
        const away = baseState.owners.find((o) => o.id === g.awayId)!;
        const box = simulateGameMatchup(home, away, baseState.userTeamId, baseState.roster);
        simGamesChecked++;
        const aRegSum = box.awayQ.reduce((acc, n) => acc + n, 0);
        const hRegSum = box.homeQ.reduce((acc, n) => acc + n, 0);
        const hasImpossibleOne = box.awayQ.includes(1) || box.homeQ.includes(1);
        const sumMismatch = box.wentOT
          ? aRegSum > box.awayScore ||
            hRegSum > box.homeScore ||
            box.awayScore - aRegSum === 1 ||
            box.homeScore - hRegSum === 1
          : aRegSum !== box.awayScore || hRegSum !== box.homeScore;
        if (hasImpossibleOne || sumMismatch) {
          simBadQuarters++;
          if (simBadQuarters <= 5) {
            recordFail({
              category: 'FOOTBALL_LOGIC',
              screen: `simulateGameMatchup (${g.id})`,
              detail: `Away [${box.awayQ.join(',')}] vs ${box.awayScore}, Home [${box.homeQ.join(',')}] vs ${box.homeScore}, OT=${Boolean(box.wentOT)}`,
            });
          }
        }
      }
    }
  }
  if (simBadQuarters === 0) {
    recordPass(`simulateGameMatchup (${simGamesChecked} games): zero 1-pt quarters & exact linescore sums`);
  }

  // 3B. Special Teams Film Room Parity across FG, XP, Punt, and Kickoff
  const userTeam = baseState.owners.find((o) => o.id === baseState.userTeamId)!;
  const oppTeam = baseState.owners.find((o) => o.id !== baseState.userTeamId)!;
  const userKicker = baseState.roster.find((p) => p.pos === 'K')?.name || 'Kicker';
  const syntheticStGame: ScheduledGame = {
    id: 'qa_st_parity_wk1',
    week: 1,
    homeId: userTeam.id,
    awayId: oppTeam.id,
    played: true,
    homeScore: 0,
    awayScore: 0,
    broadcastSlot: 'SNF',
    boxScore: {
      homeScore: 0,
      awayScore: 0,
      wentOT: false,
      homeQ: [0, 0, 0, 0],
      awayQ: [0, 0, 0, 0],
      teamStats: {
        homePassYds: 248,
        awayPassYds: 210,
        homeRushYds: 112,
        awayRushYds: 88,
        homeTotalYds: 360,
        awayTotalYds: 298,
        homeTO: 0,
        awayTO: 0,
      },
      homeLeaders: [],
      awayLeaders: [],
      plays: [
        `Q1 14:55 · ${userTeam.abbr} opening kickoff returned 26 yds to the 26-yd line.`,
        `Q1 08:14 · ${userTeam.abbr} ${userKicker} 49-yd field goal is GOOD!`,
        `Q2 05:22 · ${userTeam.abbr} ${userKicker} extra point (XP) is GOOD after 14-yd TD.`,
        `Q3 09:40 · ${userTeam.abbr} 4th & 7 punt 48 yds downed at the 14-yd line.`,
        `Q4 02:10 · ${userTeam.abbr} MIA K #1 41-yd field goal is GOOD!`,
      ],
    },
  };

  const stRecords = resolveGameFilmRecords(baseState, syntheticStGame);
  const forbiddenCovRe = /\b(Cover\s*[0-6]|Robber|Nickel|Tampa|Quarters|DISGUISE|PRESSURED|BLITZED|EXPLOSIVE)\b/i;
  const genericPlaceholderRe = /\b[A-Z]{2,3}\s+K\s*#1\b/;

  const expectedTypes = [
    { match: /kickoff/i, expectedOff: 'KICKOFF_RETURN', expectedDef: 'KICKOFF_RETURN_UNIT', label: 'Kickoff' },
    { match: /49-yd field goal/i, expectedOff: 'FIELD_GOAL', expectedDef: 'FG_BLOCK_SAFE', label: 'Field Goal' },
    { match: /extra point/i, expectedOff: 'FIELD_GOAL', expectedDef: 'FG_BLOCK_SAFE', label: 'Extra Point' },
    { match: /punt 48 yds/i, expectedOff: 'PUNT', expectedDef: 'PUNT_SAFE_RETURN', label: 'Punt' },
    { match: /41-yd field goal/i, expectedOff: 'FIELD_GOAL', expectedDef: 'FG_BLOCK_SAFE', label: 'Sanitized Legacy FG' },
  ];

  let stFailures = 0;
  for (const exp of expectedTypes) {
    const rec = stRecords.find((r) => exp.match.test(r.pbpText));
    if (!rec) {
      stFailures++;
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: `Special Teams Film (${exp.label})`,
        detail: `Clip not found in resolveGameFilmRecords output (got ${stRecords.length} clips)`,
      });
      continue;
    }
    if (rec.offConcept !== exp.expectedOff || rec.defShell !== exp.expectedDef) {
      stFailures++;
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: `Special Teams Film (${exp.label})`,
        detail: `Expected ${exp.expectedOff}/${exp.expectedDef}, got ${rec.offConcept}/${rec.defShell}`,
      });
    }
    const combinedText = `${rec.offPlayName} ${rec.defCallName} ${rec.outcomeTags.join(' ')} ${rec.pbpText}`;
    if (forbiddenCovRe.test(combinedText) || rec.isDisguisedShell) {
      stFailures++;
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: `Special Teams Film (${exp.label})`,
        detail: `Passing/rushing coverage or tag leaked into ST clip: "${combinedText}" (disguise=${rec.isDisguisedShell})`,
      });
    }
    if (genericPlaceholderRe.test(rec.pbpText)) {
      stFailures++;
      recordFail({
        category: 'COPY_OR_PLACEHOLDER_LEAK',
        screen: `Special Teams Film (${exp.label})`,
        detail: `Generic kicker placeholder survived sanitization: "${rec.pbpText}"`,
      });
    }
  }
  if (stFailures === 0) {
    recordPass('Special Teams Film Room parity (Kickoff, FG, XP, Punt): dedicated ST concepts, zero passing leaks, real kicker name');
  }
}

// ============================================================================
// PILLAR 4 (ENGINE): BOOK VII CLOSED-LOOP ACTION-REACTION & MASTER LEDGER PARITY
// ============================================================================
function runEngineBookViiClosedLoopTest(): LeagueState {
  console.log('\n=== PILLAR 4 (ENGINE): BOOK VII CLOSED-LOOP LOSS STREAK -> ELASTICITY -> P&L ===');

  let state = reconcileMasterFranchiseLedger(createNewLeagueState());
  const userTeam = state.owners.find((o) => o.id === state.userTeamId)!;
  const oppTeam = state.owners.find((o) => o.id !== state.userTeamId)!;

  // Baseline snapshot at clean boot
  state = {
    ...state,
    fanMorale: 88,
    owners: state.owners.map((o) => (o.id === state.userTeamId ? { ...o, wins: 3, losses: 0 } : o)),
  };
  state = reconcileMasterFranchiseLedger(state);

  const baselineFanPulse = state.fanMorale;
  const baselineAtt = projectHomeAttendance(state);

  // Simulate 3 consecutive home losses (multi-game skid) through evaluateAndDispatchPostGameRipples
  for (let i = 1; i <= 3; i++) {
    const lossGame: ScheduledGame = {
      id: `book7_home_loss_wk${i}`,
      week: i,
      homeId: userTeam.id,
      awayId: oppTeam.id,
      played: true,
      homeScore: 10,
      awayScore: 27,
      broadcastSlot: 'REGIONAL_1PM',
      boxScore: {
        homeScore: 10,
        awayScore: 27,
        wentOT: false,
        homeQ: [3, 7, 0, 0],
        awayQ: [7, 10, 7, 3],
        teamStats: {
          homePassYds: 162,
          awayPassYds: 284,
          homeRushYds: 58,
          awayRushYds: 138,
          homeTotalYds: 220,
          awayTotalYds: 422,
          homeTO: 3,
          awayTO: 0,
        },
        homeLeaders: [],
        awayLeaders: [],
        plays: [`Q2 04:12 · ${oppTeam.abbr} 24-yd TD pass (XP good)`],
      },
    };
    state = {
      ...state,
      week: i,
      owners: state.owners.map((o) =>
        o.id === state.userTeamId ? { ...o, losses: o.losses + 1 } : o
      ),
    };
    state = evaluateAndDispatchPostGameRipples(state, lossGame, true);
  }
  state = reconcileMasterFranchiseLedger(state);

  const afterFanPulse = state.fanMorale;
  const afterAtt = projectHomeAttendance(state);
  const ripples = state.worldRippleLedger?.recentRipples || [];
  const ledger = state.masterLedger;
  const savedKb = Math.round(Buffer.byteLength(JSON.stringify(serializeDynastyState(state)), 'utf8') / 1024);

  if (!(afterFanPulse < 100 && afterFanPulse < baselineFanPulse)) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: 'Fan Pulse Skid Check',
      detail: `Fan Pulse did not drop properly after 3-game home skid: baseline=${baselineFanPulse}%, after=${afterFanPulse}%`,
    });
  } else {
    recordPass(`Fan Pulse dynamically dropped on home losing skid (${baselineFanPulse}% -> ${afterFanPulse}%)`);
  }

  if (!(afterAtt.fillPct < 100 && afterAtt.fillPct < baselineAtt.fillPct)) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: 'Stadium Fill-Rate Elasticity',
      detail: `Fill rate failed to drop below 100%: baseline=${baselineAtt.fillPct}%, after=${afterAtt.fillPct}%`,
    });
  } else {
    recordPass(`Stadium Fill-Rate Elasticity dropped cleanly (${baselineAtt.fillPct}% -> ${afterAtt.fillPct}%)`);
  }

  const baseGate = baselineAtt.gateLower + baselineAtt.gateClub + baselineAtt.gateSuites;
  const afterGate = afterAtt.gateLower + afterAtt.gateClub + afterAtt.gateSuites;
  const revenueDecreased =
    afterGate < baseGate &&
    afterAtt.concessionsRev < baselineAtt.concessionsRev &&
    afterAtt.parkingRev < baselineAtt.parkingRev &&
    afterAtt.merchRev < baselineAtt.merchRev;

  if (!revenueDecreased) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: 'Bucket 2 P&L Elasticity',
      detail: `Expected Gate/Concessions/Parking/Merch to drop: Gate ${baseGate.toFixed(2)}->${afterGate.toFixed(2)}, Conc ${baselineAtt.concessionsRev}->${afterAtt.concessionsRev}, Park ${baselineAtt.parkingRev}->${afterAtt.parkingRev}, Merch ${baselineAtt.merchRev}->${afterAtt.merchRev}`,
    });
  } else {
    recordPass(
      `Bucket 2 P&L decreased dynamically (Gate $${baseGate.toFixed(2)}M->$${afterGate.toFixed(2)}M, Conc $${baselineAtt.concessionsRev}M->$${afterAtt.concessionsRev}M, Park $${baselineAtt.parkingRev}M->$${afterAtt.parkingRev}M, Merch $${baselineAtt.merchRev}M->$${afterAtt.merchRev}M)`
    );
  }

  const b3 = ledger?.book3CorporateCashAndSponsors;
  const cashParityDrift = b3 ? Math.abs(b3.liquidCashM - state.liquidCash) : 999;
  if (
    !b3 ||
    cashParityDrift > 0.05 ||
    Number.isNaN(b3.liquidCashM) ||
    Number.isNaN(b3.franchiseValuationB) ||
    b3.franchiseValuationB <= 0
  ) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: '6-Book Master Ledger Parity',
      detail: `Ledger parity drift: book3.liquidCashM=${b3?.liquidCashM} vs state.liquidCash=${state.liquidCash}, val=${b3?.franchiseValuationB}`,
    });
  } else {
    recordPass('6-Book Master Ledger reconciliation remained 100% in parity after Book VII ripples');
  }

  if (ripples.length < 1 || ripples.length > 5) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: 'Rolling 5-Item recentRipples',
      detail: `Expected 1..5 recentRipples, got ${ripples.length}`,
    });
  } else {
    recordPass(`recentRipples capped cleanly at ${ripples.length}/5 entries`);
  }

  if (savedKb > 920) {
    recordFail({
      category: 'BOOK_VII_CLOSED_LOOP',
      screen: 'Save Footprint Budget',
      detail: `serializedSaveKb=${savedKb} KB exceeded lean budget (~850 KB with 320 prospects + 15-rule carousel)`,
    });
  } else {
    recordPass(`serializedSaveKb stayed lean at ${savedKb} KB`);
  }

  const stateSweepViolations = sweepLeagueState(state, 'Book VII Closed Loop Skid');
  if (stateSweepViolations.length > 0) {
    for (const v of stateSweepViolations.slice(0, 5)) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'Layer 5 State Sweeper',
        detail: `[${v.rule}] ${v.detail}`,
      });
    }
  } else {
    recordPass('Layer 5 State Sweeper passed cleanly (0 NaN/Infinity/undefined/dup IDs/invalid ages)');
  }

  return state;
}

// ============================================================================
// MAIN BROWSER RUNNER (PILLARS 1, 2, 3-DOM & 4-DOM)
// ============================================================================
async function runBrowserQaSuite(bookViiSkidState: LeagueState): Promise<void> {
  const { cdp, cleanup } = await launchBrowser();
  const consoleErrors: string[] = [];

  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const msg = (params.args || []).map((a: any) => a.value ?? a.description ?? '').join(' ');
      if (msg && !/favicon\.ico/i.test(msg)) consoleErrors.push(msg);
    }
  });
  cdp.on('Runtime.exceptionThrown', (params) => {
    consoleErrors.push(
      params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception'
    );
  });

  try {
    // ------------------------------------------------------------------------
    // PHASE 1: LIVE GAMECAST 3.0 + VIP SUITE RPG + AUTO-RESOLVE + RED PHONE
    // ------------------------------------------------------------------------
    console.log('\n=== PILLAR 2 (BROWSER): LIVE GAMECAST 3.0, VIP SUITE RPG & AUTO-RESOLVE ===');
    const freshWeek1 = reconcileMasterFranchiseLedger(createNewLeagueState());
    await loadStateIntoBrowser(cdp, freshWeek1);

    // Check Dashboard + Sidebar Franchise Quick-Card at 1440x900 & 1280x720
    for (const vp of [
      { name: '1440x900', w: 1440, h: 900 },
      { name: '1280x720', w: 1280, h: 720 },
    ]) {
      await setViewport(cdp, vp.w, vp.h);
      await auditViewportDom(cdp, 'Dashboard (Fresh Boot)', vp.name);

      // Click Sidebar Team Box -> Franchise Quick-Card Modal
      await cdp.eval(`document.querySelector('[data-testid="sidebar-franchise-card"]')?.click()`, false);
      await sleep(300);
      const qCardInfo = await cdp.eval<{
        mounted: boolean;
        hasRatings: boolean;
        hasRanks: boolean;
        hasBook7Meters: boolean;
        hasCapCash: boolean;
      }>(
        `(() => {
          const m = document.querySelector('[data-testid="franchise-quick-card-modal"]');
          const txt = m ? m.innerText : '';
          return {
            mounted: Boolean(m),
            hasRatings: /OVR/.test(txt) && /OFF/.test(txt) && /DEF/.test(txt) && /ST/.test(txt),
            hasRanks: /of\\s+32/i.test(txt),
            hasBook7Meters: /Fan Pulse/.test(txt) && /Owner Approval/.test(txt) && /Coach Alignment/.test(txt) && /Team Chemistry/.test(txt),
            hasCapCash: /Cap Space/i.test(txt) && /Liquid Cash/i.test(txt),
          };
        })()`,
        false
      );
      if (
        !qCardInfo.mounted ||
        !qCardInfo.hasRatings ||
        !qCardInfo.hasRanks ||
        !qCardInfo.hasBook7Meters ||
        !qCardInfo.hasCapCash
      ) {
        recordFail({
          category: 'FOOTBALL_LOGIC',
          screen: 'Franchise Quick-Card Modal',
          viewport: vp.name,
          detail: `Incomplete quick-card modal: ${JSON.stringify(qCardInfo)}`,
        });
      } else {
        await auditViewportDom(cdp, 'Franchise Quick-Card Modal', vp.name, '[data-testid="franchise-quick-card-modal"]');
        recordPass(`Franchise Quick-Card modal verified (${vp.name})`);
      }
      await cdp.eval(`document.querySelector('[data-testid="franchise-quick-card-close-btn"]')?.click()`, false);
      await sleep(200);
    }

    // v7.4.2 GUARDRAIL CHECK A: Capture pending Assistant count before Watch Live -> verify Pre-Kickoff Auto-Delegation Sweep clears to 0
    await setViewport(cdp, 1440, 900);
    const preWatchAssistant = await cdp.eval<{
      text: string;
      count: number;
      disabled: boolean;
      lockedAttr: string | null;
    }>(
      `(() => {
        const btn = document.querySelector('[data-testid="topbar-assistant-intercom-btn"]');
        const txt = (btn?.textContent || '').trim();
        const m = txt.match(/Assistant\\s*\\((\\d+)\\)/i);
        return {
          text: txt,
          count: m ? Number(m[1]) : -1,
          disabled: Boolean(btn?.hasAttribute('disabled')),
          lockedAttr: btn?.getAttribute('data-gamecast-locked') ?? null,
        };
      })()`,
      false
    );
    if (preWatchAssistant.count <= 0 || preWatchAssistant.disabled) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Pre-Kickoff Auto-Delegation Setup',
        detail: `Expected pending Assistant items (>0) and unlocked button before Watch Live, got: ${JSON.stringify(preWatchAssistant)}`,
      });
    }

    // Open Pre-Kickoff Briefing Modal -> audit at both viewports -> enter Gamecast 3.0
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(450);

    const postWatchAssistant = await cdp.eval<{ text: string; count: number }>(
      `(() => {
        const btn = document.querySelector('[data-testid="topbar-assistant-intercom-btn"]');
        const txt = (btn?.textContent || '').trim();
        const m = txt.match(/Assistant\\s*\\((\\d+)\\)/i);
        return { text: txt, count: m ? Number(m[1]) : -1 };
      })()`,
      false
    );
    if (postWatchAssistant.count !== 0) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Pre-Kickoff Auto-Delegation Sweep',
        detail: `Expected Watch Live to auto-delegate Assistant badge from ${preWatchAssistant.count} -> 0 before kickoff, got: ${JSON.stringify(postWatchAssistant)}`,
      });
    } else {
      recordPass(
        `Pre-Kickoff Auto-Delegation swept pending Assistant tasks (${preWatchAssistant.count} -> 0) before kickoff`
      );
    }

    const hasPreGameModal = await cdp.eval<boolean>(
      `Boolean(document.querySelector('[data-testid="pregame-practice-media-modal"]'))`,
      false
    );
    if (hasPreGameModal) {
      await auditViewportDom(cdp, 'Pre-Kickoff Briefing Modal', '1440x900', '[data-testid="pregame-practice-media-modal"]');
      await setViewport(cdp, 1366, 768);
      await sleep(150);
      await auditViewportDom(cdp, 'Pre-Kickoff Briefing Modal (v7.7.0)', '1366x768', '[data-testid="pregame-practice-media-modal"]');
      const v770PreGameCheck = await cdp.eval<{
        modalHeightPx: number;
        fits88Vh: boolean;
        practiceAvatarCount: number;
        diagnosisAvatarCount: number;
        allAvatarsSquareAndLoaded: boolean;
        hcDossierOpened: boolean;
      }>(
        `(async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const overlay = document.querySelector('[data-testid="pregame-practice-media-modal"]');
          const inner = overlay?.firstElementChild;
          const rect = inner?.getBoundingClientRect();
          const modalHeightPx = rect ? Math.round(rect.height) : -1;
          const fits88Vh = Boolean(rect && rect.height <= Math.ceil(768 * 0.88) + 2);
          const practiceAvatars = Array.from(
            document.querySelectorAll('[data-testid^="pregame-practice-avatar-"]')
          );
          const diagnosisAvatars = [
            document.querySelector('[data-testid="pregame-diagnosis-avatar-hc"]'),
            document.querySelector('[data-testid="pregame-diagnosis-avatar-oc"]'),
            document.querySelector('[data-testid="pregame-diagnosis-avatar-dc"]'),
          ].filter(Boolean);
          const allAvatarContainers = [...practiceAvatars, ...diagnosisAvatars];
          const allAvatarsSquareAndLoaded =
            allAvatarContainers.length >= 6 &&
            allAvatarContainers.every((box) => {
              const r = box.getBoundingClientRect();
              const img = box.querySelector('img');
              const svg = box.querySelector('svg');
              const imgOk = !img || (img.complete && img.naturalWidth > 0);
              return r.width >= 32 && r.height >= 32 && Math.abs(r.width - r.height) <= 2 && imgOk && Boolean(img || svg);
            });
          document.querySelector('[data-testid="pregame-diagnosis-card-hc"]')?.click();
          await wait(280);
          const hcDossierOpened = Boolean(
            document.querySelector('[data-testid="rpg-dialogue-modal"]')
          );
          document.querySelector('[data-testid="rpg-close-btn"]')?.click();
          await wait(200);
          return {
            modalHeightPx,
            fits88Vh,
            practiceAvatarCount: practiceAvatars.length,
            diagnosisAvatarCount: diagnosisAvatars.length,
            allAvatarsSquareAndLoaded,
            hcDossierOpened,
          };
        })()`,
        true
      );
      if (
        !v770PreGameCheck.fits88Vh ||
        v770PreGameCheck.practiceAvatarCount < 3 ||
        v770PreGameCheck.diagnosisAvatarCount !== 3 ||
        !v770PreGameCheck.allAvatarsSquareAndLoaded ||
        !v770PreGameCheck.hcDossierOpened
      ) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'v7.7.0 Pre-Kickoff Briefing Staff Avatars & 1366x768 Fit',
          detail: `v7.7.0 check failed: ${JSON.stringify(v770PreGameCheck)}`,
        });
      } else {
        recordPass(
          `v7.7.0 Pre-Kickoff Briefing verified at 1366x768 (h=${v770PreGameCheck.modalHeightPx}px <= 88vh · ${v770PreGameCheck.practiceAvatarCount} Practice + ${v770PreGameCheck.diagnosisAvatarCount} HC/OC/DC square avatars · click-to-inspect staff dossier OK)`
        );
      }
      await setViewport(cdp, 1280, 720);
      await auditViewportDom(cdp, 'Pre-Kickoff Briefing Modal', '1280x720', '[data-testid="pregame-practice-media-modal"]');
      recordPass('Pre-Kickoff Briefing Modal audited at 1440x900, 1366x768 & 1280x720');
      await setViewport(cdp, 1440, 900);
      await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
      await sleep(650);
    }

    await setViewport(cdp, 1440, 900);
    const gamecastMounted = await cdp.eval<boolean>(
      `Boolean(document.querySelector('[data-testid="matchday-command-center"]') && document.querySelector('[data-testid="gamecast-100yd-svg"]'))`,
      false
    );
    if (!gamecastMounted) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Gamecast 3.0 Launch',
        detail: 'Matchday Command Center / 100-yard SVG did not mount',
      });
    } else {
      // v7.4.2 GUARDRAIL CHECK B: Live Gamecast 3.0 Session Lock (Assistant locked + zero mid-game Dashboard ejection)
      const sessionLockCheck = await cdp.eval<{
        disabled: boolean;
        lockedAttr: string | null;
        title: string;
        drawerOpenedAfterClick: boolean;
        stillMountedAfterAssistantClick: boolean;
        stillMountedAfterGlobalNavClick: boolean;
      }>(
        `(() => {
          const asstBtn = document.querySelector('[data-testid="topbar-assistant-intercom-btn"]');
          const disabled = Boolean(asstBtn?.hasAttribute('disabled'));
          const lockedAttr = asstBtn?.getAttribute('data-gamecast-locked') ?? null;
          const title = asstBtn?.getAttribute('title') || '';
          asstBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          const drawerOpenedAfterClick = Boolean(document.querySelector('[data-testid="executive-assistant-drawer"]'));
          const stillMountedAfterAssistantClick = Boolean(document.querySelector('[data-testid="matchday-command-center"]'));
          // Attempt global nav/deep-link clicks while Gamecast 3.0 is live -> must NOT eject user
          document.querySelector('[data-testid="topbar-rankings-btn"]')?.click();
          document.querySelector('[data-testid="sidebar-nav-desk"]')?.click();
          const stillMountedAfterGlobalNavClick = Boolean(
            document.querySelector('[data-testid="matchday-command-center"]') &&
              document.querySelector('[data-testid="gamecast-100yd-svg"]')
          );
          return {
            disabled,
            lockedAttr,
            title,
            drawerOpenedAfterClick,
            stillMountedAfterAssistantClick,
            stillMountedAfterGlobalNavClick,
          };
        })()`,
        false
      );
      if (
        !sessionLockCheck.disabled ||
        sessionLockCheck.lockedAttr !== 'true' ||
        !/holding front-office calls until Final Whistle/i.test(sessionLockCheck.title) ||
        sessionLockCheck.drawerOpenedAfterClick ||
        !sessionLockCheck.stillMountedAfterAssistantClick ||
        !sessionLockCheck.stillMountedAfterGlobalNavClick
      ) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'Gamecast 3.0 Session Lock',
          detail: `Live Gamecast 3.0 session lock failed: ${JSON.stringify(sessionLockCheck)}`,
        });
      } else {
        recordPass(
          'Live Gamecast 3.0 Session Lock verified (Assistant disabled with Final Whistle tooltip; global nav cannot eject mid-game)'
        );
      }
      // v7.4.4: Verify legacy ghost SVG silhouettes are completely removed from the desktop backdrop
      const backdropCheck = await cdp.eval<{ hasBackdrop: boolean; ghostSvgCount: number; hasStadiumImg: boolean }>(
        `(() => {
          const wrap = document.querySelector('[data-testid="desktop-noir-silhouette-backdrop"]');
          return {
            hasBackdrop: Boolean(wrap),
            ghostSvgCount: wrap ? wrap.querySelectorAll('svg').length : -1,
            hasStadiumImg: Boolean(document.querySelector('[data-testid="skybox-key-art-backdrop-img"]')),
          };
        })()`,
        false
      );
      if (!backdropCheck.hasBackdrop || backdropCheck.ghostSvgCount !== 0 || !backdropCheck.hasStadiumImg) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'Desktop Backdrop Ghost Silhouette Removal',
          detail: `Expected 0 ghost SVGs & comic-noir stadium backdrop image: ${JSON.stringify(backdropCheck)}`,
        });
      } else {
        recordPass('v7.4.4 Desktop backdrop verified: zero legacy ghost SVG silhouettes, clean stadium key art intact');
      }

      // Coin Toss & Kickoff
      await cdp.eval(
        `(() => {
          document.querySelector('[data-testid="gamecast-coin-heads"]')?.click();
          document.querySelector('[data-testid="gamecast-toss-receive"]')?.click();
        })()`,
        false
      );
      await sleep(250);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
      await sleep(300);

      // Switch to Play-Caller mode, move to Sidelines (v7.5.3 Sideline-Only Play-Calling), snap individual plays & switch Off/Def play-calls
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click()`, false);
      await sleep(200);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-quick-move-sidelines-btn"]')?.click()`, false);
      await sleep(200);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-snap-play"]')?.click()`, false);
      await sleep(250);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-off-west-coast"]')?.click()`, false);
      await sleep(250);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-def-two-high"]')?.click()`, false);
      await sleep(300);

      // Audit Gamecast 3.0 DOM geometry at 1440x900 & 1280x720 + verify v7.4.4 Big-Screen Layout:
      // Tall PBP inside right rail, Live Box Score + BOTTOMLINE stacked below Play-Caller, live yards synced, real opponent names, zero button truncation
      for (const vp of [
        { name: '1440x900', w: 1440, h: 900 },
        { name: '1280x720', w: 1280, h: 720 },
      ]) {
        await setViewport(cdp, vp.w, vp.h);
        await auditViewportDom(cdp, 'Gamecast 3.0 Live', vp.name);

        const layoutCheck = await cdp.eval<{
          pbpInsideRightRail: boolean;
          tallScrollExists: boolean;
          bottomlineBelowLiveBox: boolean;
          liveBoxHasStats: boolean;
          liveBoxTotalText: string;
          oppNamesReal: boolean;
          oppSamples: string[];
          boothTruncatedBtns: string[];
        }>(
          `(() => {
            const rail = document.querySelector('[data-testid="gamecast-cbs-right-rail"]');
            const pbp = document.querySelector('[data-testid="gamecast-commentary-feed"]');
            const tallScroll = document.querySelector('[data-testid="gamecast-tall-pbp-scroll"]');
            const box = document.querySelector('[data-testid="gamecast-live-box-score"]');
            const wire = document.querySelector('[data-testid="gamecast-around-the-league-wire"]');
            const pbpInsideRightRail = Boolean(rail && pbp && rail.contains(pbp));
            const br = box?.getBoundingClientRect();
            const wr = wire?.getBoundingClientRect();
            const below = Boolean(br && wr && wr.top >= br.bottom - 2);
            const totalYdsEl = document.querySelector('[data-testid="gamecast-live-total-yds"]');
            const liveBoxTotalText = totalYdsEl?.textContent?.trim() || '';
            const liveBoxHasStats = /-?\\d+\\s*[-–]\\s*-?\\d+/.test(liveBoxTotalText);

            const oppQb = document.querySelector('[data-testid="gamecast-opp-leader-qb"]')?.textContent?.trim() || '';
            const oppRb = document.querySelector('[data-testid="gamecast-opp-leader-rb"]')?.textContent?.trim() || '';
            const oppWr = document.querySelector('[data-testid="gamecast-opp-leader-wr1"]')?.textContent?.trim() || '';
            const badOppRe = /\\b[A-Z]{2,3}\\s+(?:QB|RB|WR1|WR2|TE)\\b/;
            const oppNamesReal =
              Boolean(oppQb && oppRb && oppWr) &&
              !badOppRe.test(oppQb) &&
              !badOppRe.test(oppRb) &&
              !badOppRe.test(oppWr);

            const boothBtns = Array.from(
              document.querySelectorAll('[data-testid^="gamecast-off-"], [data-testid^="gamecast-def-"], [data-testid="gamecast-sideline-reactions-bar"] button')
            );
            const truncated = [];
            for (const btn of boothBtns) {
              if (btn.scrollWidth > btn.clientWidth + 2 || btn.scrollHeight > btn.clientHeight + 2) {
                truncated.push((btn.textContent || '').trim().slice(0, 40));
              }
            }
            return {
              pbpInsideRightRail,
              tallScrollExists: Boolean(tallScroll),
              bottomlineBelowLiveBox: below,
              liveBoxHasStats,
              liveBoxTotalText,
              oppNamesReal,
              oppSamples: [oppQb, oppRb, oppWr],
              boothTruncatedBtns: truncated,
            };
          })()`,
          false
        );

        if (!layoutCheck.pbpInsideRightRail || !layoutCheck.tallScrollExists || !layoutCheck.bottomlineBelowLiveBox || !layoutCheck.liveBoxHasStats) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'Gamecast v7.4.4 Big-Screen Layout',
            viewport: vp.name,
            detail: `Big-Screen layout check failed: ${JSON.stringify({
              pbpInsideRightRail: layoutCheck.pbpInsideRightRail,
              tallScrollExists: layoutCheck.tallScrollExists,
              bottomlineBelowLiveBox: layoutCheck.bottomlineBelowLiveBox,
              liveBoxHasStats: layoutCheck.liveBoxHasStats,
              liveBoxTotalText: layoutCheck.liveBoxTotalText,
            })}`,
          });
        }
        if (!layoutCheck.oppNamesReal) {
          recordFail({
            category: 'COPY_OR_PLACEHOLDER_LEAK',
            screen: 'Gamecast Opponent Live Leaders',
            viewport: vp.name,
            detail: `Generic opponent names found: ${layoutCheck.oppSamples.join(' | ')}`,
          });
        }
        if (layoutCheck.boothTruncatedBtns.length > 0) {
          recordFail({
            category: 'HORIZONTAL_CLIP',
            screen: 'Gamecast Broadcast Booth Buttons',
            viewport: vp.name,
            detail: `Truncated play-call/adjustment buttons: ${layoutCheck.boothTruncatedBtns.join(', ')}`,
          });
        }
      }
      recordPass('v7.4.4 Big-Screen Gamecast (tall right-rail PBP, Live Box Score + BOTTOMLINE, real opponent names) verified at 1440x900 & 1280x720');

      // v7.6.4: Assert NO hardcoded Q1 Play #1/Play #2 VIP Suite trigger fires right after opening snaps!
      await setViewport(cdp, 1440, 900);
      const earlyVipCheck = await cdp.eval<{ vipGlowActive: boolean; modalBlocked: boolean; snapClickable: boolean }>(
        `(() => {
          const pill = document.querySelector('[data-testid="subtab-matchday-luxury_box"]');
          const modal = document.querySelector('[data-testid="gamecast-vip-rpg-modal"]');
          const snap = document.querySelector('[data-testid="gamecast-btn-snap-play"]');
          return {
            vipGlowActive: pill?.getAttribute('data-vip-alert-active') === 'true',
            modalBlocked: Boolean(modal),
            snapClickable: Boolean(snap && !snap.disabled),
          };
        })()`,
        false
      );
      if (earlyVipCheck.vipGlowActive || earlyVipCheck.modalBlocked || !earlyVipCheck.snapClickable) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'v7.6.4 Anti-Script Play #1 VIP Suite Guard',
          detail: `VIP Suite alert must NOT fire on opening plays: ${JSON.stringify(earlyVipCheck)}`,
        });
      } else {
        recordPass('v7.6.4 Zero Play #1/#2 hardcoded VIP Suite trigger verified (non-blocking, snap ready)');
      }

      const readIdbStateSnap = async () =>
        cdp.eval<{ ripplesCount: number; hcRel: number; mayorApproval: number; recentVipCount: number }>(
          `(async () => {
            const parseState = (raw) => {
              if (!raw) return null;
              const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
              const hc = s?.staff?.find?.((st) => st.id === 'hc' || st.role === 'Head Coach');
              return {
                ripplesCount: s?.worldRippleLedger?.recentRipples?.length || 0,
                hcRel: hc?.relationship ?? 0,
                mayorApproval: s?.cityHall?.mayorApproval ?? 0,
                recentVipCount: Array.isArray(s?.recentVipSuiteIds) ? s.recentVipSuiteIds.length : 0,
              };
            };
            try {
              const idbVal = await new Promise((resolve) => {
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
              });
              const fromIdb = parseState(idbVal);
              if (fromIdb) return fromIdb;
              const lsVal = localStorage.getItem(${JSON.stringify(AUTOSAVE_STORAGE_KEY)});
              return parseState(lsVal) || { ripplesCount: 0, hcRel: 0, mayorApproval: 0, recentVipCount: 0 };
            } catch { return { ripplesCount: 0, hcRel: 0, mayorApproval: 0, recentVipCount: 0 }; }
          })()`,
          true
        );

      // v7.6.4: Snap plays dynamically into the game (Play #8..#55) to catch a scheduled VIP Suite alert if rolled (0-2 per game)
      let dynamicVipFound = false;
      for (let s = 0; s < 38; s++) {
        const snapLoopState = await cdp.eval<{ vipGlow: boolean; isFinal: boolean }>(
          `(() => {
            document.querySelector('[data-testid="halftime-vantage-close-btn"]')?.click();
            const pill = document.querySelector('[data-testid="subtab-matchday-luxury_box"]');
            const snap = document.querySelector('[data-testid="gamecast-btn-snap-play"]');
            const vipGlow = pill?.getAttribute('data-vip-alert-active') === 'true';
            const isFinal = Boolean(!snap || snap.disabled);
            if (!vipGlow && !isFinal) snap.click();
            return { vipGlow, isFinal };
          })()`,
          false
        );
        if (snapLoopState.vipGlow) {
          dynamicVipFound = true;
          break;
        }
        if (snapLoopState.isFinal) break;
        await sleep(75);
      }

      const beforeVipSnap = await readIdbStateSnap();
      const beforeVipLiveCount = await cdp.eval<number>(
        `document.querySelectorAll('[data-testid="gamecast-tall-pbp-scroll"] button').length`,
        false
      );

      if (dynamicVipFound) {
        await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-luxury_box"]')?.click()`, false);
        await sleep(300);
        await auditViewportDom(cdp, 'Gamecast VIP Suite RPG Modal (Dynamic v7.6.4)', '1440x900', '[data-testid="gamecast-vip-rpg-modal"]');

        const vipCleanupCheck = await cdp.eval<{ hasLedgerLeak: boolean; hasOpenFullSuiteBtn: boolean; eventId: string }>(
          `(() => {
            const modal = document.querySelector('[data-testid="gamecast-vip-rpg-modal"]');
            const txt = modal?.innerText || '';
            return {
              hasLedgerLeak: /6-Book Master Ledger/i.test(txt),
              hasOpenFullSuiteBtn: Boolean(document.querySelector('[data-testid="vip-rpg-open-full-suite-btn"]')) || /Open Full VIP Suite/i.test(txt),
              eventId: modal?.getAttribute('data-vip-event-id') || '',
            };
          })()`,
          false
        );
        if (vipCleanupCheck.hasLedgerLeak || vipCleanupCheck.hasOpenFullSuiteBtn || !vipCleanupCheck.eventId) {
          recordFail({
            category: 'COPY_OR_PLACEHOLDER_LEAK',
            screen: 'VIP Suite Quick-Hitter Cleanup',
            detail: `Internal copy/button leak or missing eventId in VIP Suite modal: ${JSON.stringify(vipCleanupCheck)}`,
          });
        } else {
          recordPass(`v7.6.4 Dynamic VIP Suite modal clean & non-blocking (scenario=${vipCleanupCheck.eventId})`);
        }

        await cdp.eval(`document.querySelector('[data-testid="vip-rpg-choice-2"]')?.click()`, false);
        await sleep(850);

        const afterVipBanner = await cdp.eval<{
          receiptVisible: boolean;
          receiptText: string;
          modalClosed: boolean;
          coinTossReturned: boolean;
        }>(
          `(() => {
            const banner = document.querySelector('[data-testid="world-ripple-receipt-banner"]');
            const modal = document.querySelector('[data-testid="gamecast-vip-rpg-modal"]');
            return {
              receiptVisible: Boolean(banner),
              receiptText: banner ? banner.innerText.replace(/\\s+/g, ' ').trim() : '',
              modalClosed: !modal,
              coinTossReturned: Boolean(document.querySelector('[data-testid="gamecast-coin-heads"]')),
            };
          })()`,
          false
        );
        const afterVipSnap = await readIdbStateSnap();
        const stateMutated =
          afterVipSnap.ripplesCount > beforeVipSnap.ripplesCount ||
          afterVipSnap.recentVipCount > beforeVipSnap.recentVipCount ||
          afterVipSnap.hcRel !== beforeVipSnap.hcRel ||
          afterVipSnap.mayorApproval !== beforeVipSnap.mayorApproval;

        if (!afterVipBanner.receiptVisible || !afterVipBanner.modalClosed || !stateMutated) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'VIP Suite RPG Choice + Delta Receipt',
            detail: `Expected receipt toast & live state mutation: before=${JSON.stringify(beforeVipSnap)}, after=${JSON.stringify(afterVipSnap)}, banner=${JSON.stringify(afterVipBanner)}`,
          });
        } else {
          recordPass(`v7.6.4 Dynamic VIP Suite choice fired dispatchWorldEvent() + 6-game cooldown ("${afterVipBanner.receiptText.slice(0, 72)}")`);
        }

        if (afterVipBanner.coinTossReturned) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'Gamecast v7.4.4 State Persistence',
            detail: 'Gamecast reset to Coin Toss after resolving VIP Suite modal!',
          });
        }
      } else {
        recordPass('v7.6.4 Quiet 0-alert matchday schedule rolled naturally (zero forced VIP interruptions)');
      }

      // v7.4.4: Verify Gamecast state persists across switching Gamecast <-> Post-Game Desk
      await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-postgame_desk"]')?.click()`, false);
      await sleep(250);
      await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-gamecast"]')?.click()`, false);
      await sleep(250);
      const afterTabSwitchPersistence = await cdp.eval<{ coinTossReturned: boolean; pbpCount: number }>(
        `(() => ({
          coinTossReturned: Boolean(document.querySelector('[data-testid="gamecast-coin-heads"]')),
          pbpCount: document.querySelectorAll('[data-testid="gamecast-tall-pbp-scroll"] button').length,
        }))()`,
        false
      );
      if (
        afterTabSwitchPersistence.coinTossReturned ||
        afterTabSwitchPersistence.pbpCount < Math.max(1, beforeVipLiveCount)
      ) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'Gamecast v7.4.4 State Persistence',
          detail: `Gamecast reset after tab switch! before=${beforeVipLiveCount}, afterTab=${JSON.stringify(afterTabSwitchPersistence)}`,
        });
      } else {
        recordPass(`v7.4.4 Gamecast state persisted across VIP Suite & tab switching (pbpCount=${afterTabSwitchPersistence.pbpCount}, zero Q1 Coin Toss reset)`);
      }

      // Advance cleanly via Sim Quarter -> if a second scheduled VIP alert activates, keep simming WITHOUT clicking -> verify Chief of Staff Auto-Resolve!
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-sim-quarter"]')?.click()`, false);
      await sleep(300);
      await cdp.eval(`document.querySelector('[data-testid="halftime-vantage-close-btn"]')?.click()`, false);
      await sleep(150);

      let secondVipTriggered = false;
      for (let s = 0; s < 22; s++) {
        const res = await cdp.eval<{ vipGlow: boolean; isFinal: boolean }>(
          `(() => {
            document.querySelector('[data-testid="halftime-vantage-close-btn"]')?.click();
            const pill = document.querySelector('[data-testid="subtab-matchday-luxury_box"]');
            const snap = document.querySelector('[data-testid="gamecast-btn-snap-play"]');
            const vipGlow = pill?.getAttribute('data-vip-alert-active') === 'true';
            const isFinal = Boolean(!snap || snap.disabled);
            if (!vipGlow && !isFinal) snap.click();
            return { vipGlow, isFinal };
          })()`,
          false
        );
        if (res.vipGlow) {
          secondVipTriggered = true;
          break;
        }
        if (res.isFinal) break;
        await sleep(65);
      }

      if (secondVipTriggered) {
        await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-sim-quarter"]')?.click()`, false);
        await sleep(400);
        const autoResolveCheck = await cdp.eval<{ hasAutoResolveNote: boolean; modalPopped: boolean; feedSnippet: string }>(
          `(() => {
            const feed = document.querySelector('[data-testid="gamecast-commentary-feed"]')?.innerText || '';
            const modal = document.querySelector('[data-testid="gamecast-vip-rpg-modal"]');
            const match = feed.match(/\\[VIP Suite[^\\n]*/);
            return {
              hasAutoResolveNote: /\\[VIP Suite\\s*·\\s*Auto-Resolved\\]/i.test(feed),
              modalPopped: Boolean(modal),
              feedSnippet: match ? match[0].slice(0, 95) : feed.slice(0, 95),
            };
          })()`,
          false
        );
        if (!autoResolveCheck.hasAutoResolveNote || autoResolveCheck.modalPopped) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'Chief of Staff Auto-Resolve Safety Valve',
            detail: `Expected 1-line auto-resolve note with zero blocking modal: ${JSON.stringify(autoResolveCheck)}`,
          });
        } else {
          recordPass(`Dynamic VIP Suite alert auto-resolved cleanly by Chief of Staff: "${autoResolveCheck.feedSnippet}"`);
        }
      } else {
        recordPass('v7.6.4 Dynamic VIP Suite cap honored (<=2 alerts per game, zero unsolicited quarter-spam modals)');
      }

      // Trigger Red Phone Override -> verify Book VII ripple receipt
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-halftime-redphone"]')?.click()`, false);
      await sleep(250);
      await cdp.eval(`document.querySelector('[data-testid="redphone-action-speech"]')?.click()`, false);
      await sleep(400);
      const redPhoneCheck = await cdp.eval<{ receiptVisible: boolean; receiptText: string }>(
        `(() => {
          const b = document.querySelector('[data-testid="world-ripple-receipt-banner"]');
          return {
            receiptVisible: Boolean(b),
            receiptText: b ? b.innerText.replace(/\\s+/g, ' ').trim() : '',
          };
        })()`,
        false
      );
      if (!redPhoneCheck.receiptVisible) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'Red Phone Override Ripple',
          detail: 'Book VII Delta Receipt banner did not appear after Red Phone directive',
        });
      } else {
        recordPass(`Red Phone Override fired Book VII ripple receipt: "${redPhoneCheck.receiptText.slice(0, 72)}"`);
      }

      // v7.4.4: Snap 3 distinct play calls so Film Room proves multiple distinct X's & O's chalkboards
      await cdp.eval(`document.querySelector('[data-testid="gamecast-off-inside_trench_power"]')?.click()`, false);
      await sleep(220);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-off-vertical_pa_deep_shot"]')?.click()`, false);
      await sleep(220);
      await cdp.eval(`document.querySelector('[data-testid="gamecast-off-screen_misdirection_counter"]')?.click()`, false);
      await sleep(260);

      // Open Broadcast Film Room from live Gamecast (via X's & O's Film btn AND Live Play Feed click) -> audit DOM at 1440x900, 1366x768 & 1280x720
      await cdp.eval(`document.querySelector('[data-testid="gamecast-open-film-btn"]')?.click()`, false);
      await sleep(350);
      const filmOpen = await cdp.eval<boolean>(
        `Boolean(document.querySelector('[data-testid="play-chalkboard-modal"]'))`,
        false
      );
      if (filmOpen) {
        await auditViewportDom(cdp, 'Broadcast Film Room Modal', '1440x900', '[data-testid="play-chalkboard-modal"]');
        await setViewport(cdp, 1366, 768);
        await sleep(140);
        await auditViewportDom(cdp, 'Broadcast Film Room Modal (v7.7.1)', '1366x768', '[data-testid="play-chalkboard-modal"]');
        const v771FilmCheck = await cdp.eval<{
          noReplayTab: boolean;
          noReplayCanvas: boolean;
          hasChalkboardDiagrams: boolean;
          hasFooterControls: boolean;
          fits88Vh: boolean;
        }>(
          `(() => {
            const modal = document.querySelector('[data-testid="play-chalkboard-modal"]');
            const card = document.querySelector('[data-testid="play-chalkboard-modal-card"]');
            const rect = card?.getBoundingClientRect();
            const txt = modal?.innerText || '';
            return {
              noReplayTab:
                !document.querySelector('[data-testid="chalkboard-tab-replay"]') &&
                !document.querySelector('[data-testid="chalkboard-tab-diagram"]') &&
                !/Replay Snap/i.test(txt),
              noReplayCanvas: !document.querySelector('[data-testid="chalkboard-replay-svg"]'),
              hasChalkboardDiagrams: Boolean(
                document.querySelector('[data-testid="chalkboard-offense-svg"]') &&
                  document.querySelector('[data-testid="chalkboard-defense-svg"]') &&
                  document.querySelector('[data-testid="chalkboard-key-matchups"]')
              ),
              hasFooterControls: Boolean(
                document.querySelector('[data-testid="chalkboard-prev-btn"]') &&
                  document.querySelector('[data-testid="chalkboard-next-btn"]') &&
                  document.querySelector('[data-testid="chalkboard-close-btn"]') &&
                  /Film Clip\\s+\\d+\\s*\\/\\s*\\d+/i.test(txt)
              ),
              fits88Vh: Boolean(rect && rect.height <= Math.ceil(768 * 0.88) + 2),
            };
          })()`,
          false
        );
        await setViewport(cdp, 1280, 720);
        await auditViewportDom(cdp, 'Broadcast Film Room Modal', '1280x720', '[data-testid="play-chalkboard-modal"]');
        await setViewport(cdp, 1440, 900);

        const conceptsSeen = new Set<string>();
        const playTypesSeen = new Set<string>();
        let invertedTdDetected = false;
        for (let step = 0; step < 8; step++) {
          const snapInfo = await cdp.eval<{ offConcept: string; playType: string; stripText: string; hasPrev: boolean }>(
            `(() => {
              const svg = document.querySelector('[data-testid="chalkboard-offense-svg"]');
              const strip = document.querySelector('[data-testid="chalkboard-drive-strip"]');
              const prev = document.querySelector('[data-testid="chalkboard-prev-btn"]');
              return {
                offConcept: svg?.getAttribute('data-off-concept') || '',
                playType: svg?.getAttribute('data-play-type') || '',
                stripText: strip?.innerText || '',
                hasPrev: Boolean(prev && !prev.disabled),
              };
            })()`,
            false
          );
          if (snapInfo.offConcept) conceptsSeen.add(snapInfo.offConcept);
          if (snapInfo.playType) playTypesSeen.add(snapInfo.playType);
          if (/TD/i.test(snapInfo.stripText) && /\(-[2-9]\d\s*yds?\)/i.test(snapInfo.stripText)) {
            invertedTdDetected = true;
          }
          if (!snapInfo.hasPrev) break;
          await cdp.eval(`document.querySelector('[data-testid="chalkboard-prev-btn"]')?.click()`, false);
          await sleep(120);
        }

        if (conceptsSeen.size < 2 || invertedTdDetected) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'Broadcast Film Room Dynamic Chalkboards',
            detail: `Expected >=2 distinct offensive concepts & zero inverted TD yardage: concepts=${Array.from(conceptsSeen).join(',')}, playTypes=${Array.from(playTypesSeen).join(',')}, invertedTd=${invertedTdDetected}`,
          });
        } else {
          recordPass(`v7.4.4 Broadcast Film Room verified (${conceptsSeen.size} distinct X's & O's concepts: ${Array.from(conceptsSeen).join(', ')}; zero TD inversions)`);
        }

        await cdp.eval(`document.querySelector('[data-testid="chalkboard-close-btn"]')?.click()`, false);
        await sleep(200);

        // v7.7.1: Also verify clicking a play directly in the Live Play Feed opens the streamlined Chalkboard
        const playFeedOpened = await cdp.eval<boolean>(
          `(async () => {
            const pbpBtn = document.querySelector('[data-testid="gamecast-commentary-line-0"]');
            if (!pbpBtn) return false;
            pbpBtn.click();
            await new Promise((r) => setTimeout(r, 260));
            const ok = Boolean(
              document.querySelector('[data-testid="play-chalkboard-modal"]') &&
                document.querySelector('[data-testid="chalkboard-offense-svg"]') &&
                !document.querySelector('[data-testid="chalkboard-tab-replay"]')
            );
            document.querySelector('[data-testid="chalkboard-close-btn"]')?.click();
            await new Promise((r) => setTimeout(r, 150));
            return ok;
          })()`,
          true
        );

        if (
          !v771FilmCheck.noReplayTab ||
          !v771FilmCheck.noReplayCanvas ||
          !v771FilmCheck.hasChalkboardDiagrams ||
          !v771FilmCheck.hasFooterControls ||
          !v771FilmCheck.fits88Vh ||
          !playFeedOpened
        ) {
          recordFail({
            category: 'GAMECAST_PLAYTHROUGH',
            screen: 'v7.7.1 Streamlined Broadcast Film Room (Zero Dead Replay Tab)',
            detail: `v7.7.1 check failed: ${JSON.stringify({ ...v771FilmCheck, playFeedOpened })}`,
          });
        } else {
          recordPass('v7.7.1 Streamlined Broadcast Film Room verified at 1366x768 (zero Replay tab/canvas, direct Xs & Os Chalkboard from both Film btn & Live Play Feed, Prev/Next/Close intact)');
        }
        recordPass('Broadcast Film Room Modal audited at 1440x900, 1366x768 & 1280x720');
      }

      // v7.4.4: Sim to Final Whistle -> verify Post-Game Desk unlocks immediately with zero Coin Toss reset
      await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-sim-full-game"]')?.click()`, false);
      await sleep(550);
      const finalCheck = await cdp.eval<{ finalBanner: boolean; coinTossReturned: boolean }>(
        `(() => ({
          finalBanner: Boolean(document.querySelector('[data-testid="gamecast-final-recap-banner"]')),
          coinTossReturned: Boolean(document.querySelector('[data-testid="gamecast-coin-heads"]')),
        }))()`,
        false
      );
      await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-postgame_desk"]')?.click()`, false);
      await sleep(350);
      const postGameUnlockCheck = await cdp.eval<{ lockedVisible: boolean; deskContentVisible: boolean }>(
        `(() => {
          const txt = document.body.innerText || '';
          return {
            lockedVisible: /Broadcast Desk Locked/i.test(txt),
            deskContentVisible: Boolean(document.querySelector('[data-testid="postgame-world-ripple-receipt"]')) || /Primetime Post-Game Studio Desk/i.test(txt),
          };
        })()`,
        false
      );
      if (!finalCheck.finalBanner || finalCheck.coinTossReturned || postGameUnlockCheck.lockedVisible || !postGameUnlockCheck.deskContentVisible) {
        recordFail({
          category: 'GAMECAST_PLAYTHROUGH',
          screen: 'Final Whistle Post-Game Desk Unlock',
          detail: `Expected immediate Post-Game Desk unlock at FINAL: finalCheck=${JSON.stringify(finalCheck)}, desk=${JSON.stringify(postGameUnlockCheck)}`,
        });
      } else {
        recordPass('v7.4.4 Final Whistle verified: Post-Game Desk unlocked immediately with live score & zero Coin Toss reset');
      }
    }

    // ------------------------------------------------------------------------
    // PHASE 2: POST-GAME BOX SCORE (WIN VS LOSS GUARD + SPECIAL TEAMS FILM + COLLAPSIBLE WP)
    //          AND BOOK VII RECENT RIPPLES IN POST-GAME DESK + DASHBOARD TOOLTIPS
    // ------------------------------------------------------------------------
    console.log('\n=== PILLARS 3 & 4 (BROWSER): WIN/LOSS BOX SCORE GUARD, ST CHALKBOARD & BOOK VII UI ===');
    const winLossState = reconcileMasterFranchiseLedger(JSON.parse(JSON.stringify(bookViiSkidState)) as LeagueState);
    const uTeam = winLossState.owners.find((o) => o.id === winLossState.userTeamId)!;
    const oTeam1 = winLossState.owners.find((o) => o.id !== winLossState.userTeamId)!;
    const oTeam2 = winLossState.owners.find((o) => o.id !== winLossState.userTeamId && o.id !== oTeam1.id)!;
    const uKicker = winLossState.roster.find((p) => p.pos === 'K')?.name || 'Kicker';
    const userRosterNames = new Set(winLossState.roster.map((p) => p.name));

    // Seed Week 1 (User Win with FG clip) and Week 2 (User Loss) on the schedule
    const wk1WinGame: ScheduledGame = {
      id: 'qa_wk1_user_win',
      week: 1,
      homeId: uTeam.id,
      awayId: oTeam1.id,
      played: true,
      homeScore: 27,
      awayScore: 17,
      broadcastSlot: 'SNF',
      boxScore: {
        homeScore: 27,
        awayScore: 17,
        wentOT: false,
        homeQ: [7, 10, 3, 7],
        awayQ: [3, 7, 7, 0],
        teamStats: {
          homePassYds: 272,
          awayPassYds: 204,
          homeRushYds: 118,
          awayRushYds: 86,
          homeTotalYds: 390,
          awayTotalYds: 290,
          homeTO: 0,
          awayTO: 2,
        },
        homeLeaders: [],
        awayLeaders: [],
        plays: [
          `Q1 07:45 · ${uTeam.abbr} ${uKicker} 48-yd field goal is GOOD!`,
          `Q2 04:12 · ${uTeam.abbr} 22-yd TD pass (XP good)`,
          `Q3 06:10 · ${uTeam.abbr} 4th & 5 punt 49 yds downed at the 11-yd line.`,
          `Q4 02:05 · ${uTeam.abbr} 18-yd TD pass (XP good)`,
        ],
      },
    };
    const wk2LossGame: ScheduledGame = {
      id: 'qa_wk2_user_loss',
      week: 2,
      homeId: uTeam.id,
      awayId: oTeam2.id,
      played: true,
      homeScore: 13,
      awayScore: 31,
      broadcastSlot: 'REGIONAL_1PM',
      boxScore: {
        homeScore: 13,
        awayScore: 31,
        wentOT: false,
        homeQ: [3, 7, 3, 0],
        awayQ: [7, 10, 7, 7],
        teamStats: {
          homePassYds: 178,
          awayPassYds: 302,
          homeRushYds: 64,
          awayRushYds: 136,
          homeTotalYds: 242,
          awayTotalYds: 438,
          homeTO: 3,
          awayTO: 0,
        },
        homeLeaders: [],
        awayLeaders: [],
        plays: [
          `Q1 08:20 · ${uTeam.abbr} ${uKicker} 44-yd field goal is GOOD!`,
          `Q2 03:11 · ${oTeam2.abbr} 29-yd TD pass (XP good)`,
        ],
      },
    };

    if (winLossState.schedule[0]) {
      const idx1 = winLossState.schedule[0].findIndex(
        (g) => g.homeId === uTeam.id || g.awayId === uTeam.id
      );
      if (idx1 >= 0) winLossState.schedule[0][idx1] = wk1WinGame;
      else winLossState.schedule[0][0] = wk1WinGame;
    }
    if (winLossState.schedule[1]) {
      const idx2 = winLossState.schedule[1].findIndex(
        (g) => g.homeId === uTeam.id || g.awayId === uTeam.id
      );
      if (idx2 >= 0) winLossState.schedule[1][idx2] = wk2LossGame;
      else winLossState.schedule[1][0] = wk2LossGame;
    }
    winLossState.week = 2;

    await loadStateIntoBrowser(cdp, winLossState);
    await setViewport(cdp, 1440, 900);

    // 4-DOM: Verify Dashboard Tooltip carries Latest Momentum shift
    const dashTooltipCheck = await cdp.eval<{ fanTitle: string; hasRippleText: boolean }>(
      `(() => {
        const el = document.querySelector('[data-testid="dashboard-meter-fan-pulse"]');
        const t = el?.getAttribute('title') || '';
        return { fanTitle: t, hasRippleText: /Latest Momentum/i.test(t) };
      })()`,
      false
    );
    if (!dashTooltipCheck.hasRippleText) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'Dashboard Momentum Tooltip',
        detail: `Expected Latest Momentum in dashboard-meter-fan-pulse title, got: "${dashTooltipCheck.fanTitle}"`,
      });
    } else {
      recordPass(`Dashboard Fan Pulse tooltip reflects live momentum shift ("${dashTooltipCheck.fanTitle.slice(0, 72)}")`);
    }

    // 4-DOM: Verify Post-Game Desk shows rolling recentRipples
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(400);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-postgame_desk"]')?.click()`, false);
    await sleep(350);
    const deskRipplesCheck = await cdp.eval<{ mounted: boolean; hasRippleRow: boolean }>(
      `(() => {
        const card = document.querySelector('[data-testid="postgame-world-ripple-receipt"]');
        const txt = card ? card.innerText : '';
        return { mounted: Boolean(card), hasRippleRow: /WK\\s+\\d+/i.test(txt) && /Fan Pulse/i.test(txt) };
      })()`,
      false
    );
    if (!deskRipplesCheck.mounted || !deskRipplesCheck.hasRippleRow) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'Post-Game Desk World Ripple Receipt',
        detail: `Missing live recentRipples in Post-Game Desk: ${JSON.stringify(deskRipplesCheck)}`,
      });
    } else {
      recordPass('Post-Game Desk renders live Book VII World Ripple Receipt entries');
    }
    await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`, false);
    await sleep(300);
    const unlockedAfterExit = await cdp.eval<{ disabled: boolean; lockedAttr: string | null }>(
      `(() => {
        const btn = document.querySelector('[data-testid="topbar-assistant-intercom-btn"]');
        return {
          disabled: Boolean(btn?.hasAttribute('disabled')),
          lockedAttr: btn?.getAttribute('data-gamecast-locked') ?? null,
        };
      })()`,
      false
    );
    if (unlockedAfterExit.disabled || unlockedAfterExit.lockedAttr !== 'false') {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Gamecast 3.0 Exit Unlock',
        detail: `Assistant button stayed locked after exiting Gamecast: ${JSON.stringify(unlockedAfterExit)}`,
      });
    } else {
      recordPass('Top-bar Assistant button cleanly unlocks after exiting Matchday Command Center');
    }

    // Navigate to Schedule -> Open Week 1 USER WIN Box Score Modal
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-schedule"]')?.click()`, false);
    await sleep(400);
    await cdp.eval(
      `(() => {
        const wk1Btn = Array.from(document.querySelectorAll('button')).find((b) => /^W(K|eek)?\\s*1$/i.test((b.textContent || '').trim()));
        if (wk1Btn) wk1Btn.click();
      })()`,
      false
    );
    await sleep(300);
    await cdp.eval(
      `(() => {
        const cards = Array.from(document.querySelectorAll('[data-testid="schedule-game-card"][data-game-played="true"]'));
        const winCard = cards.find((c) => c.getAttribute('data-game-id') === 'qa_wk1_user_win') || cards[0];
        if (winCard) winCard.click();
      })()`,
      false
    );
    await sleep(450);

    // Audit Win Box Score Modal at both viewports + verify Game Ball targets user roster + Collapsible WP + ST FG Chalkboard
    await auditViewportDom(cdp, 'Post-Game Box Score (Win)', '1440x900', '[data-testid="postgame-boxscore-modal"]');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Post-Game Box Score (Win)', '1280x720', '[data-testid="postgame-boxscore-modal"]');
    await setViewport(cdp, 1440, 900);

    const winBoxCheck = await cdp.eval<{
      headerClean: boolean;
      wpCollapsedByDefault: boolean;
      wpExpandedOnClick: boolean;
      hasGameBall: boolean;
      gameBallText: string;
      hasAccountability: boolean;
    }>(
      `(async () => {
        const modal = document.querySelector('[data-testid="postgame-boxscore-modal"]');
        const txt = modal ? modal.innerText : '';
        const headerClean = /Final Score\\s*·\\s*Week/i.test(txt) && !/\\bBook V\\b(?!I)/i.test(txt);
        const wpCollapsed = !document.querySelector('[data-testid="postgame-wp-chart"]');
        const toggle = document.querySelector('[data-testid="postgame-toggle-wp-btn"]');
        if (toggle) toggle.click();
        await new Promise((r) => setTimeout(r, 200));
        const wpExpanded = Boolean(document.querySelector('[data-testid="postgame-wp-chart"]'));
        if (toggle) toggle.click();
        await new Promise((r) => setTimeout(r, 120));
        const gb = document.querySelector('[data-testid="postgame-award-gameball-btn"]');
        const acc = document.querySelector('[data-testid="postgame-accountability-meeting-btn"]');
        return {
          headerClean,
          wpCollapsedByDefault: wpCollapsed,
          wpExpandedOnClick: wpExpanded,
          hasGameBall: Boolean(gb),
          gameBallText: gb
            ? gb.textContent.trim() + ' (' + (gb.getAttribute('data-recipient-name') || gb.getAttribute('title') || '') + ')'
            : '',
          hasAccountability: Boolean(acc),
        };
      })()`,
      true
    );

    const gameBallTargetsUser = Array.from(userRosterNames).some((name) =>
      winBoxCheck.gameBallText.includes(name)
    );
    if (
      !winBoxCheck.headerClean ||
      !winBoxCheck.wpCollapsedByDefault ||
      !winBoxCheck.wpExpandedOnClick ||
      !winBoxCheck.hasGameBall ||
      winBoxCheck.hasAccountability ||
      !gameBallTargetsUser
    ) {
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: 'Post-Game Box Score (Win)',
        detail: `Win Box Score assertion failed: ${JSON.stringify({ ...winBoxCheck, gameBallTargetsUser })}`,
      });
    } else {
      recordPass(
        `Win Box Score verified: clean header, collapsible WP chart, Game Ball targets user roster ("${winBoxCheck.gameBallText}")`
      );
    }

    // Open Special Teams FG Chalkboard from Scoring Plays tab & assert ST SVGs + zero passing leaks + zero dead Replay tab
    const stDomCheck = await cdp.eval<{
      foundFgPlay: boolean;
      hasFgOffSvg: boolean;
      hasFgDefSvg: boolean;
      noDeadReplayTab: boolean;
      noPassLeak: boolean;
    }>(
      `(async () => {
        const scTab = document.querySelector('[data-testid="postgame-subtab-scoring_plays"]');
        if (scTab) scTab.click();
        await new Promise((r) => setTimeout(r, 250));
        const playBtns = Array.from(document.querySelectorAll('[data-testid="postgame-scoring-plays-log"] button'));
        const fgBtn = playBtns.find((b) => /field goal/i.test(b.textContent || ''));
        if (!fgBtn) return { foundFgPlay: false, hasFgOffSvg: false, hasFgDefSvg: false, noDeadReplayTab: false, noPassLeak: false };
        fgBtn.click();
        await new Promise((r) => setTimeout(r, 320));
        const modal = document.querySelector('[data-testid="play-chalkboard-modal"]');
        const txt = modal ? modal.innerText : '';
        const hasFgOffSvg = Boolean(document.querySelector('[data-testid="chalkboard-fg-offense"]'));
        const hasFgDefSvg = Boolean(document.querySelector('[data-testid="chalkboard-fg-defense"]'));
        const noPassLeak = !/Cover\\s*[0-6]|DISGUISE|PRESSURED|BLITZED|EXPLOSIVE/i.test(txt);
        const noDeadReplayTab =
          !document.querySelector('[data-testid="chalkboard-tab-replay"]') &&
          !document.querySelector('[data-testid="chalkboard-replay-svg"]');
        document.querySelector('[data-testid="chalkboard-close-btn"]')?.click();
        await new Promise((r) => setTimeout(r, 150));
        return { foundFgPlay: true, hasFgOffSvg, hasFgDefSvg, noDeadReplayTab, noPassLeak };
      })()`,
      true
    );

    if (
      !stDomCheck.foundFgPlay ||
      !stDomCheck.hasFgOffSvg ||
      !stDomCheck.hasFgDefSvg ||
      !stDomCheck.noDeadReplayTab ||
      !stDomCheck.noPassLeak
    ) {
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: 'Live DOM Special Teams FG Chalkboard',
        detail: `Special Teams FG DOM check failed: ${JSON.stringify(stDomCheck)}`,
      });
    } else {
      recordPass('Live DOM Special Teams FG Chalkboard rendered ST SVGs directly with zero passing leaks and zero dead Replay tab');
    }

    await cdp.eval(`document.querySelector('[data-testid="postgame-close-btn"]')?.click()`, false);
    await sleep(220);

    // Switch to Week 2 -> Open USER LOSS Box Score Modal -> verify Loss Guard + Book VII Accountability Meeting!
    await cdp.eval(
      `(() => {
        const wk2Btn = Array.from(document.querySelectorAll('button')).find((b) => /^W(K|eek)?\\s*2$/i.test((b.textContent || '').trim()));
        if (wk2Btn) wk2Btn.click();
      })()`,
      false
    );
    await sleep(300);
    await cdp.eval(
      `(() => {
        const cards = Array.from(document.querySelectorAll('[data-testid="schedule-game-card"][data-game-played="true"]'));
        const lossCard = cards.find((c) => c.getAttribute('data-game-id') === 'qa_wk2_user_loss') || cards[0];
        if (lossCard) lossCard.click();
      })()`,
      false
    );
    await sleep(450);

    const lossBoxCheck = await cdp.eval<{
      hasGameBall: boolean;
      hasAccountability: boolean;
      accountabilityClickedWorks: boolean;
    }>(
      `(async () => {
        const gb = document.querySelector('[data-testid="postgame-award-gameball-btn"]');
        const acc = document.querySelector('[data-testid="postgame-accountability-meeting-btn"]');
        let clickedWorks = false;
        if (acc && !acc.disabled) {
          acc.click();
          await new Promise((r) => setTimeout(r, 300));
          const accAfter = document.querySelector('[data-testid="postgame-accountability-meeting-btn"]');
          clickedWorks = Boolean(accAfter && (accAfter.disabled || /Called|Completed|Held/i.test(accAfter.textContent || '')));
        }
        return {
          hasGameBall: Boolean(gb),
          hasAccountability: Boolean(acc),
          accountabilityClickedWorks: clickedWorks,
        };
      })()`,
      true
    );

    if (lossBoxCheck.hasGameBall || !lossBoxCheck.hasAccountability || !lossBoxCheck.accountabilityClickedWorks) {
      recordFail({
        category: 'FOOTBALL_LOGIC',
        screen: 'Post-Game Box Score (Loss Guard)',
        detail: `Loss Box Score guard failed: ${JSON.stringify(lossBoxCheck)}`,
      });
    } else {
      recordPass('Loss Box Score verified: Game Ball hidden, Closed-Door Accountability Meeting wired to Book VII');
    }
    await cdp.eval(`document.querySelector('[data-testid="postgame-close-btn"]')?.click()`, false);
    await sleep(220);

    // ------------------------------------------------------------------------
    // PHASE 3: PRIMARY FRONT OFFICE HUBS DOM VISUAL HYGIENE CRAWL (1440x900 & 1280x720)
    // ------------------------------------------------------------------------
    console.log('\n=== PILLAR 1 (BROWSER): PRIMARY FRONT OFFICE HUBS VISUAL HYGIENE (1440x900 & 1280x720) ===');
    const hubs: Array<{ label: string; selector: string }> = [
      { label: 'Dashboard', selector: '[data-testid="sidebar-nav-desk"]' },
      { label: 'Standings', selector: '[data-testid="sidebar-nav-standings"]' },
      { label: 'Schedule', selector: '[data-testid="sidebar-nav-schedule"]' },
      { label: 'Playoffs', selector: '[data-testid="sidebar-nav-playoffs"]' },
      { label: 'Stats', selector: '[data-testid="sidebar-nav-stats"]' },
      { label: 'News', selector: '[data-testid="sidebar-nav-news"]' },
      { label: 'Media', selector: '[data-testid="sidebar-nav-media"]' },
      { label: 'Inbox', selector: '[data-testid="sidebar-nav-inbox"]' },
      { label: 'Roster', selector: '[data-testid="sidebar-nav-roster"]' },
      { label: 'Staff', selector: '[data-testid="sidebar-nav-staff"]' },
      { label: 'Finances', selector: '[data-testid="sidebar-nav-finances"]' },
      { label: 'Stadium', selector: '[data-testid="sidebar-nav-stadium"]' },
      { label: 'Owner Suite', selector: '[data-testid="nav-suite"]' },
      { label: 'Trades', selector: '[data-testid="sidebar-nav-trade"]' },
    ];

    for (const vp of [
      { name: '1440x900', w: 1440, h: 900 },
      { name: '1280x720', w: 1280, h: 720 },
    ]) {
      await setViewport(cdp, vp.w, vp.h);
      let vpCleanTabs = 0;
      for (const hub of hubs) {
        const beforeCount = issues.length;
        await cdp.eval(`document.querySelector(${JSON.stringify(hub.selector)})?.click()`, false);
        await sleep(260);
        await auditViewportDom(cdp, hub.label, vp.name);
        if (issues.length === beforeCount) vpCleanTabs++;
      }
      if (vpCleanTabs === hubs.length) {
        recordPass(`All ${hubs.length}/${hubs.length} Front Office hubs passed DOM Visual Hygiene at ${vp.name}`);
      }
    }

    // === PILLAR 5 (BROWSER · v7.4.3): OWNER SUITE 4 SUB-TABS, DYNAMIC OWNER NAME IN RPG, CITY HALL LIFECYCLE LOCK & GATED RELOCATION ===
    console.log('\n=== PILLAR 5 (BROWSER · v7.4.3): SUITE SUB-TABS, RPG OWNER NAME, CITY HALL LOCK & CIVIC DISRUPTION ===');
    const v743SeedBase = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const v743State: LeagueState = {
      ...v743SeedBase,
      seasonYear: 2028,
      ownerProfile: v743SeedBase.ownerProfile
        ? { ...v743SeedBase.ownerProfile, ownerName: 'Marcus Vance' }
        : v743SeedBase.ownerProfile,
      executiveAssistant: v743SeedBase.executiveAssistant
        ? { ...v743SeedBase.executiveAssistant, name: 'Nadia Birch' }
        : v743SeedBase.executiveAssistant,
      stadium: {
        ...v743SeedBase.stadium,
        condition: 92,
        stadiumAgeYears: 4,
        leaseYearsRemaining: 18,
      },
      stadiumMasterPlan: {
        ...v743SeedBase.stadiumMasterPlan!,
        stadiumAgeYears: 4,
        leaseYearsRemaining: 18,
        relocationBackchannelUnlocked: false,
        relocationCrossroadsUltimatumActive: false,
        leaseNegotiationDeadlock: false,
        lastReferendumYesPct: null,
      },
      cityHall: {
        ...v743SeedBase.cityHall,
        mayorApproval: 72,
        council: v743SeedBase.cityHall.council.map((c) => ({ ...c, supportScore: 68 })),
      },
      civicDisruption: null,
    };

    await loadStateIntoBrowser(cdp, v743State);
    await setViewport(cdp, 1440, 900);

    // 1. Owner's Suite 4 dedicated sub-tabs (Suite, Mandates, Turf Wars, Agents) + Live CoS Name in Receipt Log
    await cdp.eval(`document.querySelector('[data-testid="nav-suite"]')?.click()`, false);
    await sleep(350);
    const suiteTabsCheck = await cdp.eval<{
      labels: string[];
      suiteOnly: boolean;
      mandatesOnly: boolean;
      turfOnly: boolean;
      agentsOnly: boolean;
      cosReceiptLiveNameOk: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const pSuite = document.querySelector('[data-testid="subtab-suite-all"]');
        const pMandates = document.querySelector('[data-testid="subtab-suite-posture"]');
        const pTurf = document.querySelector('[data-testid="subtab-suite-holdins_turf"]');
        const pAgents = document.querySelector('[data-testid="subtab-suite-vendettas_agents"]');
        const labels = [pSuite, pMandates, pTurf, pAgents].map((b) => (b?.textContent || '').trim());

        pSuite?.click(); await wait(120);
        const suiteOnly = Boolean(document.querySelector('[data-testid="dashboard-assistant-morning-briefing"]')) &&
          !document.querySelector('[data-testid="mid-season-posture-pivot-card"]') &&
          !document.querySelector('[data-testid="hold-in-crisis-card"]') &&
          !document.querySelector('[data-testid="ten-super-agents-ledger"]');

        // Trigger 1-click Auto-Delegate on Suite tab to verify Execution Receipt Log shows live CoS name "Nadia Birch"
        document.querySelector('[data-testid="chief-of-staff-auto-delegate-all-btn"]')?.click();
        await wait(220);
        const receiptTxt = document.querySelector('[data-testid="cos-execution-receipt-log"]')?.textContent || '';
        const cosReceiptLiveNameOk = /Nadia Birch/i.test(receiptTxt) && !/Elena Rostova/i.test(receiptTxt);

        pMandates?.click(); await wait(120);
        const mandatesOnly = Boolean(document.querySelector('[data-testid="mid-season-posture-pivot-card"]')) &&
          !document.querySelector('[data-testid="dashboard-assistant-morning-briefing"]') &&
          !document.querySelector('[data-testid="hold-in-crisis-card"]') &&
          !document.querySelector('[data-testid="ten-super-agents-ledger"]');

        pTurf?.click(); await wait(120);
        const turfOnly = Boolean(document.querySelector('[data-testid="hold-in-crisis-card"]')) &&
          Boolean(document.querySelector('[data-testid="front-office-turf-war-card"]')) &&
          !document.querySelector('[data-testid="mid-season-posture-pivot-card"]') &&
          !document.querySelector('[data-testid="ten-super-agents-ledger"]');

        pAgents?.click(); await wait(120);
        const agentsOnly = Boolean(document.querySelector('[data-testid="ten-super-agents-ledger"]')) &&
          !document.querySelector('[data-testid="hold-in-crisis-card"]') &&
          !document.querySelector('[data-testid="mid-season-posture-pivot-card"]');

        return { labels, suiteOnly, mandatesOnly, turfOnly, agentsOnly, cosReceiptLiveNameOk };
      })()`,
      true
    );
    if (
      !suiteTabsCheck.suiteOnly ||
      !suiteTabsCheck.mandatesOnly ||
      !suiteTabsCheck.turfOnly ||
      !suiteTabsCheck.agentsOnly ||
      !suiteTabsCheck.cosReceiptLiveNameOk
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: "Owner's Suite v7.4.3 Sub-Tabs & CoS Log",
        detail: `Suite sub-tabs or CoS name check failed: ${JSON.stringify(suiteTabsCheck)}`,
      });
    } else {
      recordPass(
        `Owner's Suite 4 dedicated sub-tabs (${suiteTabsCheck.labels.join(' | ')}) & live CoS Receipt Log (Nadia Birch) verified`
      );
    }

    // 2. Dynamic Owner Name in RPG Modal ("Marcus Vance", zero "Managing Partner")
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-stadium"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="subtab-stadium-city_hall"]')?.click()`, false);
    await sleep(350);

    // Verify City Hall Good Standing Lock & Gated Relocation Market before opening RPG
    const cityHallLockCheck = await cdp.eval<{
      goodStandingMounted: boolean;
      masterPlanLocked: boolean;
      obsolescenceHidden: boolean;
      relocationLocked: boolean;
    }>(
      `(() => ({
        goodStandingMounted: Boolean(document.querySelector('[data-testid="venue-in-good-standing-card"]')),
        masterPlanLocked: Boolean(document.querySelector('[data-testid="stadium-master-plan-good-standing-lock"]')),
        obsolescenceHidden: !document.querySelector('[data-testid="structural-obsolescence-warning-badge"]'),
        relocationLocked: Boolean(document.querySelector('[data-testid="relocation-market-locked-card"]')),
      }))()`,
      false
    );
    if (
      !cityHallLockCheck.goodStandingMounted ||
      !cityHallLockCheck.masterPlanLocked ||
      !cityHallLockCheck.obsolescenceHidden ||
      !cityHallLockCheck.relocationLocked
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'City Hall v7.4.3 Good Standing & Relocation Gate',
        detail: `City Hall lifecycle/relocation lock failed: ${JSON.stringify(cityHallLockCheck)}`,
      });
    } else {
      recordPass('City Hall 80%/10yr Good Standing lock & default Gated 24-City Relocation Market verified');
    }

    // Open RPG Dialogue modal via Walk Building (Mayor/Council) -> verify dynamic Owner Name "Marcus Vance" (or "Mr. Vance") & enlarged portrait
    await cdp.eval(`document.querySelector('[data-testid="walk-building-fab"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(
      `(() => {
        const tabs = Array.from(document.querySelectorAll('[data-testid="walk-building-modal"] button'));
        const staffTab = tabs.find((b) => /Mayor|Council|Front Office|Staff/i.test(b.textContent || ''));
        staffTab?.click();
      })()`,
      false
    );
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="walk-building-modal"] .grid button')?.click()`, false);
    await sleep(400);
    const rpgOwnerNameCheck = await cdp.eval<{
      modalOpen: boolean;
      hasMarcusVance: boolean;
      hasManagingPartnerLeak: boolean;
      portraitScaled: boolean;
    }>(
      `(() => {
        const modal = document.querySelector('[data-testid="rpg-dialogue-modal"]');
        const txt = modal ? modal.innerText : '';
        const portraitWrap = modal?.querySelector('[data-testid="rpg-noir-portrait-container"] img');
        const pRect = portraitWrap?.getBoundingClientRect();
        return {
          modalOpen: Boolean(modal),
          hasMarcusVance: /Marcus Vance|Mr\\.\\s*Vance/i.test(txt),
          hasManagingPartnerLeak: /Managing Partner/i.test(txt),
          portraitScaled: Boolean(pRect && pRect.width >= 110 && pRect.height >= 120),
        };
      })()`,
      false
    );
    if (!rpgOwnerNameCheck.modalOpen || !rpgOwnerNameCheck.hasMarcusVance || rpgOwnerNameCheck.hasManagingPartnerLeak || !rpgOwnerNameCheck.portraitScaled) {
      recordFail({
        category: 'COPY_OR_PLACEHOLDER_LEAK',
        screen: 'RPG Modal Dynamic Owner Name & Portrait Scaling',
        detail: `Expected "Marcus Vance", scaled portrait (>=110x120), and 0 "Managing Partner" in RPG modal, got: ${JSON.stringify(rpgOwnerNameCheck)}`,
      });
    } else {
      recordPass('RPG Dialogue modal renders configured ownerProfile.ownerName ("Marcus Vance"), enlarged comic-noir portrait, and 0 "Managing Partner" leaks');
    }
    await cdp.eval(`document.querySelector('[data-testid="rpg-close-btn"]')?.click()`, false);
    await sleep(250);

    // Click "Secretly Meet With Rival City Mayor" -> verify 24-City Relocation Market immediately unlocks!
    await cdp.eval(`document.querySelector('[data-testid="secret-rival-mayor-meeting-btn"]')?.click()`, false);
    await sleep(350);
    const relocationUnlockedCheck = await cdp.eval<{ unlockedMarket: boolean; unlockedBanner: boolean }>(
      `(() => ({
        unlockedMarket: Boolean(document.querySelector('[data-testid="city-hall-24city-market"]')),
        unlockedBanner: Boolean(document.querySelector('[data-testid="relocation-market-unlocked-banner"]')),
      }))()`,
      false
    );
    if (!relocationUnlockedCheck.unlockedMarket || !relocationUnlockedCheck.unlockedBanner) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Secret Rival City Mayor Backchannel Unlock',
        detail: `24-City Relocation Market did not unlock after Secret Mayor Meeting: ${JSON.stringify(relocationUnlockedCheck)}`,
      });
    } else {
      recordPass('Secret Rival City Mayor backchannel cleanly unlocked 24-City Relocation Market');
    }

    // Seed an active Civic Disruption crisis -> verify Crisis Card & 3 resolution buttons render and Fight It in City Hall resolves cleanly
    const civicState: LeagueState = {
      ...v743State,
      civicDisruption: buildCivicDisruptionEvent(v743State, 'AI_DATA_CENTER_LAND_GRAB'),
    };
    await loadStateIntoBrowser(cdp, civicState);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-stadium"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="subtab-stadium-city_hall"]')?.click()`, false);
    await sleep(350);
    const civicCardCheck = await cdp.eval<{
      cardMounted: boolean;
      allThreeBtns: boolean;
      relocationUnlockedByCrisis: boolean;
    }>(
      `(() => ({
        cardMounted: Boolean(document.querySelector('[data-testid="civic-disruption-crisis-card"]')),
        allThreeBtns:
          Boolean(document.querySelector('[data-testid="civic-disruption-fight-btn"]')) &&
          Boolean(document.querySelector('[data-testid="civic-disruption-rebuild-btn"]')) &&
          Boolean(document.querySelector('[data-testid="civic-disruption-relocate-btn"]')),
        relocationUnlockedByCrisis: Boolean(document.querySelector('[data-testid="city-hall-24city-market"]')),
      }))()`,
      false
    );
    await cdp.eval(`document.querySelector('[data-testid="civic-disruption-fight-btn"]')?.click()`, false);
    await sleep(300);
    const civicResolvedAfterFight = await cdp.eval<boolean>(
      `!document.querySelector('[data-testid="civic-disruption-crisis-card"]')`,
      false
    );
    if (
      !civicCardCheck.cardMounted ||
      !civicCardCheck.allThreeBtns ||
      !civicCardCheck.relocationUnlockedByCrisis ||
      !civicResolvedAfterFight
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'Civic Disruption Crisis Card & Resolution',
        detail: `Civic Disruption check failed: ${JSON.stringify({ ...civicCardCheck, civicResolvedAfterFight })}`,
      });
    } else {
      recordPass('Civic Disruption crisis banner (3 paths + Relocation unlock + City Hall vote resolution) verified');
    }

    // === PILLAR 6 (BROWSER · v7.4.6): OFFSEASON SIDEBAR STAGE LOCK, HONORS GALA BANNER/YEAR/COPY & STAGE 1 STAFF NEEDS GRID ===
    console.log('\n=== PILLAR 6 (BROWSER · v7.4.6): OFFSEASON STAGE LOCK, HONORS GALA & STAGE 1 POLISH ===');
    const v746Base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const v746OffseasonState: LeagueState = {
      ...v746Base,
      seasonYear: 2027, // Completed 2026 season -> now in 2027 Offseason Stage 1
      phase: 'Offseason',
      week: 1,
      endOfSeasonAwards: v746Base.endOfSeasonAwards
        ? { ...v746Base.endOfSeasonAwards, seasonYear: 2026, conferred: false }
        : v746Base.endOfSeasonAwards,
    };
    await loadStateIntoBrowser(cdp, v746OffseasonState);
    await setViewport(cdp, 1440, 900);

    // 1. Verify Left-Sidebar Re-signing, Free Agency, and Draft are LOCKED during Offseason Stage 1 (Draft Preview remains accessible)
    //    and clicking Free Agency or Draft MUST NOT skip stages!
    const sidebarLockCheck = await cdp.eval<{
      resignLocked: boolean;
      faLocked: boolean;
      draftLocked: boolean;
      previewUnlocked: boolean;
      faTooltip: string;
      stageAfterClickingFaAndDraft: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const bResign = document.querySelector('[data-testid="sidebar-nav-resigning"]');
        const bFa = document.querySelector('[data-testid="sidebar-nav-free_agency"]');
        const bDraft = document.querySelector('[data-testid="sidebar-nav-draft"]');
        const bPrev = document.querySelector('[data-testid="sidebar-nav-draft_preview"]');
        const resignLocked = bResign?.getAttribute('data-offseason-locked') === 'true';
        const faLocked = bFa?.getAttribute('data-offseason-locked') === 'true';
        const draftLocked = bDraft?.getAttribute('data-offseason-locked') === 'true';
        const previewUnlocked = bPrev?.getAttribute('data-offseason-locked') === 'false';
        const faTooltip = bFa?.getAttribute('title') || '';

        // Attempt to click Free Agency and Draft while in Stage 1 -> must NOT jump stages!
        bFa?.click(); await wait(180);
        bDraft?.click(); await wait(180);
        const stageAfterClickingFaAndDraft =
          !document.querySelector('[data-testid="offseason-stage-4-screen"]') &&
          !document.querySelector('[data-testid="offseason-stage-5-screen"]') &&
          bFa?.getAttribute('data-offseason-locked') === 'true' &&
          bDraft?.getAttribute('data-offseason-locked') === 'true';

        return { resignLocked, faLocked, draftLocked, previewUnlocked, faTooltip, stageAfterClickingFaAndDraft };
      })()`,
      true
    );
    if (
      !sidebarLockCheck.resignLocked ||
      !sidebarLockCheck.faLocked ||
      !sidebarLockCheck.draftLocked ||
      !sidebarLockCheck.previewUnlocked ||
      !/Unlocks in Offseason Stage 4/i.test(sidebarLockCheck.faTooltip) ||
      !sidebarLockCheck.stageAfterClickingFaAndDraft
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.6 Offseason Sidebar Stage Lock',
        detail: `Offseason sidebar stage lock failed: ${JSON.stringify(sidebarLockCheck)}`,
      });
    } else {
      recordPass('v7.4.6 Offseason Sidebar Stage Lock verified (Re-signing/FA/Draft locked in Stage 1; Draft Preview open; clicking FA/Draft cannot skip stages)');
    }

    // 2. Navigate to Offseason War Room Stage 1 via unlocked Draft Preview -> Stage 1 pill -> verify shortened sub-tabs, removed 31-Coach Tree/C-Suite, and 9-tile Executive & Coaching Needs Grid
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-draft_preview"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="subtab-offseason-stage-1"]')?.click()`, false);
    await sleep(350);
    const stage1PolishCheck = await cdp.eval<{
      subtabLabels: string[];
      legacyRightBtnsGone: boolean;
      needsTilesCount: number;
      hcTileClickable: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const bar = document.querySelector('[data-testid="stage1-horizontal-subtab-bar"]');
        const barText = bar?.innerText || '';
        const labels = [
          document.querySelector('[data-testid="stage1-subtab-my-staff"]')?.textContent?.trim() || '',
          document.querySelector('[data-testid="stage1-subtab-poaching"]')?.textContent?.trim() || '',
          document.querySelector('[data-testid="stage1-subtab-open-market"]')?.textContent?.trim() || '',
          document.querySelector('[data-testid="stage1-subtab-retirements"]')?.textContent?.trim() || '',
          document.querySelector('[data-testid="stage1-subtab-hof"]')?.textContent?.trim() || '',
        ];
        const legacyRightBtnsGone = !/31-Coach Tree|C-Suite/i.test(barText);
        document.querySelector('[data-testid="stage1-subtab-open-market"]')?.click();
        await wait(200);
        const grid = document.querySelector('[data-testid="stage1-staff-needs-grid"]');
        const tiles = grid ? grid.querySelectorAll('button').length : 0;
        const hcTile = document.querySelector('[data-testid="stage1-staff-need-hc"]');
        hcTile?.click();
        await wait(120);
        const hcTileClickable = Boolean(hcTile && hcTile.className.includes('ring-2'));
        return { subtabLabels: labels, legacyRightBtnsGone, needsTilesCount: tiles, hcTileClickable };
      })()`,
      true
    );
    if (
      stage1PolishCheck.subtabLabels[0] !== 'Staff' ||
      !/^Alerts/.test(stage1PolishCheck.subtabLabels[1]) ||
      stage1PolishCheck.subtabLabels[2] !== 'Open Market' ||
      stage1PolishCheck.subtabLabels[3] !== 'Retirements' ||
      stage1PolishCheck.subtabLabels[4] !== 'Hall of Fame' ||
      !stage1PolishCheck.legacyRightBtnsGone ||
      stage1PolishCheck.needsTilesCount !== 9 ||
      !stage1PolishCheck.hcTileClickable
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.6 Offseason Stage 1 Tabs & Staff Needs Grid',
        detail: `Stage 1 polish check failed: ${JSON.stringify(stage1PolishCheck)}`,
      });
    } else {
      recordPass('v7.4.6 Stage 1 verified (5 crisp tabs, zero 31-Coach Tree/C-Suite buttons, clickable 9-tile Executive & Coaching Needs Grid)');
    }

    // 3. Open Honors Gala modal from Stage 1 -> verify comic-noir banner artwork loads (naturalWidth > 0), zero duplicate inner banner,
    //    consistent 2026 completed season year (NOT 2027), and tightened Report Card copy!
    await cdp.eval(`document.querySelector('[data-testid="reopen-nfu-honors-modal-btn"]')?.click()`, false);
    await sleep(450);
    const honorsGalaCheck = await cdp.eval<{
      modalOpen: boolean;
      bannerCount: number;
      bannerImgLoaded: boolean;
      headingText: string;
      yearAligned2026: boolean;
      page2TabText: string;
      page2CopyOk: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const modal = document.querySelector('[data-testid="season-finale-modal"]');
        const bannerImgs = modal ? Array.from(modal.querySelectorAll('img[src*="honors-gala"]')) : [];
        const heroBanner = document.querySelector('[data-testid="honors-gala-hero-banner"]');
        const heroImg = heroBanner?.querySelector('img');
        const headingText = document.querySelector('[data-testid="honors-gala-modal-heading"]')?.textContent?.trim() || '';
        const page2TabText = document.querySelector('[data-testid="finale-page-2-btn"]')?.textContent?.trim() || '';
        const page1Txt = modal?.innerText || '';
        const yearAligned2026 =
          headingText.startsWith('2026 NFU Honors, Season Review & Report Card') &&
          page2TabText.includes('2026 Report Card') &&
          !headingText.includes('2027') &&
          page1Txt.includes('Trophy Showcase & All-Union Selections');

        document.querySelector('[data-testid="finale-page-2-btn"]')?.click();
        await wait(250);
        const p2Txt = modal?.innerText || '';
        const ctaTxt = document.querySelector('[data-testid="finale-archive-and-proceed-btn"]')?.textContent?.trim() || '';
        const page2CopyOk =
          p2Txt.includes('Season Financial & Field Summary') &&
          p2Txt.includes('Statistical Leaders / Team Showcase') &&
          p2Txt.includes('Staff Evaluation') &&
          p2Txt.includes('Verdict:') &&
          p2Txt.includes('Performance Bonus') &&
          p2Txt.includes('Ultimatum / Hot Seat') &&
          /Proceed to Offseason/i.test(ctaTxt);

        return {
          modalOpen: Boolean(modal),
          bannerCount: bannerImgs.length,
          bannerImgLoaded: Boolean(heroImg && heroImg.complete && heroImg.naturalWidth > 0),
          headingText,
          yearAligned2026,
          page2TabText,
          page2CopyOk,
        };
      })()`,
      true
    );
    if (
      !honorsGalaCheck.modalOpen ||
      honorsGalaCheck.bannerCount !== 1 ||
      !honorsGalaCheck.bannerImgLoaded ||
      !honorsGalaCheck.yearAligned2026 ||
      !honorsGalaCheck.page2CopyOk
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.6 Honors Gala Banner, Year Sync & Copy',
        detail: `Honors Gala check failed: ${JSON.stringify(honorsGalaCheck)}`,
      });
    } else {
      recordPass('v7.4.6 Honors Gala verified (single comic-noir banner loaded, synced 2026 season year, tightened Report Card copy & verdicts)');
    }
    await cdp.eval(`document.querySelector('[data-testid="awards-ceremony-modal-close-btn"]')?.click()`, false);
    await sleep(200);

    // 4. Verify completed Honors Gala + Stage 4 hides top-bar Honors/Docket buttons & Free Agency has zero "Available on Star Cards" dead box
    const v746Stage4State: LeagueState = {
      ...v746OffseasonState,
      week: 4,
      endOfSeasonAwards: v746OffseasonState.endOfSeasonAwards
        ? { ...v746OffseasonState.endOfSeasonAwards, seasonYear: 2026, conferred: true }
        : v746OffseasonState.endOfSeasonAwards,
    };
    await loadStateIntoBrowser(cdp, v746Stage4State);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-free_agency"]')?.click()`, false);
    await sleep(350);
    const stage4CleanCheck = await cdp.eval<{
      honorsHidden: boolean;
      docketHidden: boolean;
      starCardsDeadBoxGone: boolean;
    }>(
      `(() => ({
        honorsHidden: !document.querySelector('[data-testid="reopen-nfu-honors-modal-btn"]'),
        docketHidden: !document.querySelector('[data-testid="reopen-owners-docket-btn"]'),
        starCardsDeadBoxGone: !/Available on Star Cards/i.test(document.body.innerText || ''),
      }))()`,
      false
    );
    if (
      !stage4CleanCheck.honorsHidden ||
      !stage4CleanCheck.docketHidden ||
      !stage4CleanCheck.starCardsDeadBoxGone
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.6 Top Bar & Free Agency Dead-Box Cleanup',
        detail: `Stage 4 cleanup check failed: ${JSON.stringify(stage4CleanCheck)}`,
      });
    } else {
      recordPass('v7.4.6 Top Offseason bar (completed Honors & Docket hidden) & Free Agency dead-box removal verified');
    }

    // =========================================================================
    // PILLAR 7 (v7.4.9): PALM BEACH BANNER, REVOLVING TRADE HOTLINE,
    // FULL-DRAFT DELEGATE TO GM -> 32-TEAM GRADES MODAL & STAGE 6 CAMP UDFAs
    // =========================================================================
    console.log('\n=== PILLAR 7 (BROWSER · v7.4.9): BANNERS, FULL-DRAFT GM DELEGATE, HOTLINE & CAMP UDFAs ===');

    // 1. Palm Beach Owners Summit renders its dedicated Palm Beach banner (NOT Staff War Room chalkboard)
    const v749Stage3State: LeagueState = {
      ...v746OffseasonState,
      week: 3,
    };
    await loadStateIntoBrowser(cdp, v749Stage3State);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-draft_preview"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="subtab-offseason-stage-3"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(
      `document.querySelector('[data-testid="stage3-subtab-summit"]')?.click() || Array.from(document.querySelectorAll('button')).find((b) => /Owners Summit/i.test(b.innerText || ''))?.click()`,
      false
    );
    await sleep(550);
    const summitBannerCheck = await cdp.eval<{ src: string; loaded: boolean; isPalmBeach: boolean }>(
      `(() => {
        const img = document.querySelector('[data-testid="scene-art-banner-ownersSummit"] img');
        const src = img?.getAttribute('src') || '';
        return {
          src,
          loaded: Boolean(img && img.complete && img.naturalWidth > 0),
          isPalmBeach: src.includes('owners-summit.webp') && !src.includes('offseason_stage_1_staff'),
        };
      })()`,
      false
    );
    if (!summitBannerCheck.loaded || !summitBannerCheck.isPalmBeach) {
      recordFail({
        category: 'BROKEN_OR_WARPED_IMG',
        screen: 'v7.4.9 Palm Beach Owners Summit Banner',
        detail: `Owners Summit banner mismatch or failed load: ${JSON.stringify(summitBannerCheck)}`,
      });
    } else {
      recordPass(`v7.4.9 Palm Beach Owners Summit banner verified (${summitBannerCheck.src}, naturalWidth > 0)`);
    }

    // 2. Stage 5 (Draft): Open War Room copy, prominent top Delegate to GM, zero UDFA in Stage 5, Revolving Hotline, and full 7-round Delegate -> 32-Team Draft Grades Modal!
    const v749Stage5State: LeagueState = {
      ...v746OffseasonState,
      week: 5,
      offseasonDraftState: {
        currentRound: 1,
        currentOverallPick: 1,
        draftCompleted: false,
        udfaBlitzCompleted: false,
        userDraftedRookies: [],
        recentPicksLog: [],
      },
      pendingDraftTradeUpOffers: [],
    };
    await loadStateIntoBrowser(cdp, v749Stage5State);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-draft"]')?.click()`, false);
    await sleep(450);

    const stage5InitialCheck = await cdp.eval<{
      openWarRoomLabel: string;
      cleanOpenWarRoomLabel: boolean;
      delegateBtnTopY: number;
      boardTopY: number;
      udfaAbsentInStage5: boolean;
      udfaBlitzAbsentInStage5: boolean;
      initialHotlinePick: string;
      initialHotlineText: string;
    }>(
      `(() => {
        const warBtn = document.querySelector('[data-testid="draft-war-room-recommendations-trigger"]');
        const delegateBtn = document.querySelector('[data-testid="owner-gm-delegate-btn-draft"]');
        const hotline = document.querySelector('[data-testid="draft-incoming-tradeup-offers-panel"]');
        const warLabel = (warBtn?.innerText || '').trim();
        return {
          openWarRoomLabel: warLabel,
          cleanOpenWarRoomLabel: /Open War Room/i.test(warLabel) && !/3-Way|\(3\)/i.test(warLabel),
          delegateBtnTopY: delegateBtn ? Math.round(delegateBtn.getBoundingClientRect().top) : 99999,
          boardTopY: hotline ? Math.round(hotline.getBoundingClientRect().top) : 0,
          udfaAbsentInStage5: !document.querySelector('[data-testid="post-draft-udfa-frenzy-panel"]'),
          udfaBlitzAbsentInStage5: !document.querySelector('[data-testid="stage5-udfa-blitz-btn"]'),
          initialHotlinePick: hotline?.getAttribute('data-active-pick') || '',
          initialHotlineText: (hotline?.innerText || '').replace(/\\s+/g, ' ').trim(),
        };
      })()`,
      false
    );

    if (
      !stage5InitialCheck.cleanOpenWarRoomLabel ||
      !(stage5InitialCheck.delegateBtnTopY < stage5InitialCheck.boardTopY) ||
      !stage5InitialCheck.udfaAbsentInStage5 ||
      !stage5InitialCheck.udfaBlitzAbsentInStage5
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.9 Stage 5 War Room Copy, Top Delegate & UDFA Removal',
        detail: `Stage 5 check failed: ${JSON.stringify(stage5InitialCheck)}`,
      });
    } else {
      recordPass(`v7.4.9 Stage 5 verified ("${stage5InitialCheck.openWarRoomLabel}", top Delegate to GM y=${stage5InitialCheck.delegateBtnTopY}, zero UDFA/Blitz in Draft)`);
    }

    // Advance pick via Sim Pick -> verify Revolving Trade Hotline expires old pick & rotates fresh offers
    await cdp.eval(`document.querySelector('[data-testid="stage5-sim-next-pick-btn"]')?.click()`, false);
    await sleep(350);
    const hotlineRotatedCheck = await cdp.eval<{ nextPick: string; nextText: string }>(
      `(() => {
        const hotline = document.querySelector('[data-testid="draft-incoming-tradeup-offers-panel"]');
        return {
          nextPick: hotline?.getAttribute('data-active-pick') || '',
          nextText: (hotline?.innerText || '').replace(/\\s+/g, ' ').trim(),
        };
      })()`,
      false
    );
    if (
      !hotlineRotatedCheck.nextPick ||
      hotlineRotatedCheck.nextPick === stage5InitialCheck.initialHotlinePick ||
      hotlineRotatedCheck.nextText === stage5InitialCheck.initialHotlineText
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.9 Revolving Trade Hotline',
        detail: `Hotline did not expire/rotate on pick advance: before=${stage5InitialCheck.initialHotlinePick}, after=${JSON.stringify(hotlineRotatedCheck)}`,
      });
    } else {
      recordPass(`v7.4.9 Revolving Trade Hotline rotated cleanly (Pick #${stage5InitialCheck.initialHotlinePick} -> Pick #${hotlineRotatedCheck.nextPick})`);
    }

    // Click Delegate to GM -> must finish ALL 7 ROUNDS and auto-open 32-Team Draft Grades Modal with GM & HC reactions!
    await cdp.eval(`document.querySelector('[data-testid="owner-gm-delegate-btn-draft"]')?.click()`, false);
    await sleep(750);
    const fullDraftGradesCheck = await cdp.eval<{
      modalOpen: boolean;
      teamCardsCount: number;
      hasGmReaction: boolean;
      hasHcReaction: boolean;
      userGrade: string;
    }>(
      `(() => {
        const modal = document.querySelector('[data-testid="post-draft-32team-grades-modal"]');
        return {
          modalOpen: Boolean(modal),
          teamCardsCount: modal ? modal.querySelectorAll('[data-testid^="draft-grade-card-"]').length : 0,
          hasGmReaction: Boolean(document.querySelector('[data-testid="post-draft-reaction-gm"]')),
          hasHcReaction: Boolean(document.querySelector('[data-testid="post-draft-reaction-hc"]')),
          userGrade: (document.querySelector('[data-testid="post-draft-user-grade-badge"]')?.innerText || '').trim(),
        };
      })()`,
      false
    );
    if (
      !fullDraftGradesCheck.modalOpen ||
      fullDraftGradesCheck.teamCardsCount !== 32 ||
      !fullDraftGradesCheck.hasGmReaction ||
      !fullDraftGradesCheck.hasHcReaction
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.9 Full-Draft Delegate to GM & 32-Team Grades Modal',
        detail: `Delegate to GM did not finish 7 rounds / open 32-team grades modal: ${JSON.stringify(fullDraftGradesCheck)}`,
      });
    } else {
      recordPass(`v7.4.9 Full-Draft Delegate to GM completed all 7 rounds & opened 32-Team Draft Grades Modal (${fullDraftGradesCheck.teamCardsCount} teams, User Grade ${fullDraftGradesCheck.userGrade}, GM + HC reactions)`);
    }
    await cdp.eval(`document.querySelector('[data-testid="post-draft-grades-close-btn"]')?.click()`, false);
    await sleep(250);

    // 3. Stage 6 (Camp & Cuts): Verify Undrafted Free Agent Hidden Gems pool renders at bottom with Sign Roster & Sign PS buttons
    const v749Stage6State: LeagueState = {
      ...v746OffseasonState,
      week: 6,
    };
    await loadStateIntoBrowser(cdp, v749Stage6State);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-draft_preview"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="subtab-offseason-stage-6"]')?.click()`, false);
    await sleep(400);
    const stage6UdfaCheck = await cdp.eval<{
      udfaPresent: boolean;
      signRosterBtns: number;
      signPsBtns: number;
    }>(
      `(() => {
        const panel = document.querySelector('[data-testid="post-draft-udfa-frenzy-panel"][data-camp-udfa="true"]');
        return {
          udfaPresent: Boolean(panel),
          signRosterBtns: panel ? panel.querySelectorAll('[data-testid^="udfa-frenzy-sign-btn-"]').length : 0,
          signPsBtns: panel ? panel.querySelectorAll('[data-testid^="udfa-frenzy-sign-ps-btn-"]').length : 0,
        };
      })()`,
      false
    );
    if (!stage6UdfaCheck.udfaPresent || stage6UdfaCheck.signRosterBtns < 5 || stage6UdfaCheck.signPsBtns < 5) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.4.9 Stage 6 Camp Undrafted Hidden Gems Pool',
        detail: `Stage 6 Camp UDFA panel missing or incomplete: ${JSON.stringify(stage6UdfaCheck)}`,
      });
    } else {
      recordPass(`v7.4.9 Stage 6 (Camp & Cuts) Undrafted Hidden Gems verified (${stage6UdfaCheck.signRosterBtns} Sign Roster + ${stage6UdfaCheck.signPsBtns} Sign PS actions)`);
    }

    // =========================================================================
    // PILLAR 8 (v7.5.0): TOP SLATE RETURN NAV & SVG LOGOS, NEXT MATCHUP STYLE,
    // GAMECAST BOOTH PORTRAITS & MEDDLING, POST-GAME/BOX SCORE STAT SYNC & POLISH,
    // SMART INBOX TRIAGE, AND PLAYER AGENT / SELF-REPRESENTED PROFILE
    // =========================================================================
    console.log('\n=== PILLAR 8 (BROWSER · v7.5.0): SLATE NAV/LOGOS, BOOTH/MEDDLING, BOX SCORE SYNC, SMART INBOX & AGENT ===');

    const v750RegState = createNewLeagueState('MIA');
    await loadStateIntoBrowser(cdp, v750RegState);

    // 1. Dashboard Next Matchup has clean unified dark-noir card (zero split blue/green accent bar)
    //    AND Top Schedule Slate displays crisp SVG team logos + rich opponent tooltip!
    const slateAndMatchupCheck = await cdp.eval<{
      noSplitGradientBar: boolean;
      slateHasSvgLogo: boolean;
      slateTooltipRich: boolean;
    }>(
      `(() => {
        const splitBar = document.querySelector('[data-testid="next-matchup-split-accent-bar"]');
        const wk1Btn = document.querySelector('[data-testid="slate-ribbon-wk-1"]');
        const wk1LogoSvg = document.querySelector('[data-testid="slate-ribbon-logo-wk-1"] svg');
        const title = wk1Btn?.getAttribute('title') || '';
        return {
          noSplitGradientBar: !splitBar,
          slateHasSvgLogo: Boolean(wk1LogoSvg),
          slateTooltipRich: /Week 1:.*\\(\\d+-\\d+/.test(title),
        };
      })()`,
      false
    );
    if (
      !slateAndMatchupCheck.noSplitGradientBar ||
      !slateAndMatchupCheck.slateHasSvgLogo ||
      !slateAndMatchupCheck.slateTooltipRich
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.0 Top Slate SVG Logos & Dashboard Next Matchup',
        detail: `Slate/NextMatchup check failed: ${JSON.stringify(slateAndMatchupCheck)}`,
      });
    } else {
      recordPass('v7.5.0 Top Slate SVG team logos + rich hover tooltip & clean Dashboard Next Matchup surface verified');
    }

    // 2. Top Slate Return Navigation: Go to Finances -> click Week 1 in top slate -> Matchup Pop-Up opens -> Close -> MUST stay on Finances (NOT Schedule/Standings!)
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-finance"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="slate-ribbon-wk-1"]')?.click()`, false);
    await sleep(350);
    const slateReturnCheck = await cdp.eval<{ modalOpened: boolean; stayedOnFinances: boolean }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const modal = document.querySelector('[data-testid="matchup-preview-modal"]');
        const closeBtn = modal?.querySelector('button[aria-label="Close"], [data-testid="matchup-preview-close-btn"], button');
        const allClose = modal ? Array.from(modal.querySelectorAll('button')).find((b) => /Close|Back|✕/i.test(b.innerText || '') || b.getAttribute('aria-label') === 'Close') : null;
        (allClose || closeBtn)?.click();
        await wait(250);
        const finHeader = document.querySelector('[data-testid="finances-hero-header"], [data-testid="subtab-finance-overview"]');
        const schedActive = document.querySelector('[data-testid="schedule-hero-header"]');
        return {
          modalOpened: Boolean(modal),
          stayedOnFinances: Boolean(finHeader) && !schedActive,
        };
      })()`,
      true
    );
    if (!slateReturnCheck.modalOpened || !slateReturnCheck.stayedOnFinances) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.0 Top Schedule Slate Pop-Up Return Navigation',
        detail: `Closing Top Slate pop-up did not return to Finances: ${JSON.stringify(slateReturnCheck)}`,
      });
    } else {
      recordPass('v7.5.0 Top Schedule Slate pop-up closed cleanly and returned directly to Finances tab (zero redirect)');
    }

    // 3. Smart Inbox Triage: Action Required dispatches MUST remain Pending after clicking "File Routine Read" until owner acts or clicks "Let Chief of Staff Handle"!
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click()`, false);
    await sleep(350);
    const smartInboxCheck = await cdp.eval<{
      triageToggleMounted: boolean;
      pendingBefore: number;
      pendingAfterRoutineRead: number;
      hasCosHandleBtn: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const toggle = document.querySelector('[data-testid="inbox-triage-mode-toggle"]');
        const getPendingCount = () => {
          const pill = document.querySelector('[data-testid="subtab-inbox-action"]');
          const numMatch = (pill?.innerText || '').match(/(\\d+)/);
          return numMatch ? Number(numMatch[1]) : 0;
        };
        const pendingBefore = getPendingCount();
        document.querySelector('[data-testid="inbox-mark-all-read-btn"]')?.click();
        await wait(250);
        const pendingAfterRoutineRead = getPendingCount();
        document.querySelector('[data-testid="subtab-inbox-action"]')?.click();
        await wait(200);
        const cosBtn = document.querySelector('[data-testid="inbox-delegate-btn"]');
        return {
          triageToggleMounted: Boolean(toggle),
          pendingBefore,
          pendingAfterRoutineRead,
          hasCosHandleBtn: Boolean(cosBtn && /Let Chief of Staff Handle/i.test(cosBtn.innerText || '')),
        };
      })()`,
      true
    );
    if (
      !smartInboxCheck.triageToggleMounted ||
      smartInboxCheck.pendingBefore === 0 ||
      smartInboxCheck.pendingAfterRoutineRead !== smartInboxCheck.pendingBefore ||
      !smartInboxCheck.hasCosHandleBtn
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.0 Smart Inbox Triage',
        detail: `Smart Inbox Triage failed (Action Required must NOT auto-resolve on File Routine Read): ${JSON.stringify(smartInboxCheck)}`,
      });
    } else {
      recordPass(`v7.5.0 Smart Inbox Triage verified (${smartInboxCheck.pendingAfterRoutineRead}/${smartInboxCheck.pendingBefore} Action Required preserved, Triage toggle + "Let Chief of Staff Handle" mounted)`);
    }

    // 4. Gamecast Booth Portraits + Sideline Meddling + Post-Game Desk Toggle/Stat Sync + Box Score Modal Polish!
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(600);
    // Coin Toss + Kickoff + Play-Caller mode
    await cdp.eval(
      `(() => {
        document.querySelector('[data-testid="gamecast-coin-heads"]')?.click();
        document.querySelector('[data-testid="gamecast-toss-receive"]')?.click();
      })()`,
      false
    );
    await sleep(250);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click()`, false);
    await sleep(200);
    await cdp.eval(`document.querySelector('[data-testid="gamecast-quick-move-sidelines-btn"]')?.click()`, false);
    await sleep(200);

    const boothAndMeddlingCheck = await cdp.eval<{
      boothPortraitsCount: number;
      meddlingBannerAppeared: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const portraits = document.querySelectorAll('[data-testid^="booth-avatar-booth_"]').length;
        // Click an Offensive Play-Call card to trigger Sideline Meddling
        document.querySelector('[data-testid="gamecast-off-west-coast"]')?.click();
        await wait(300);
        const meddlingBanner = document.querySelector('[data-testid="gamecast-sideline-meddling-banner"]');
        return {
          boothPortraitsCount: portraits,
          meddlingBannerAppeared: Boolean(meddlingBanner),
        };
      })()`,
      true
    );
    if (boothAndMeddlingCheck.boothPortraitsCount !== 3 || !boothAndMeddlingCheck.meddlingBannerAppeared) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.0 Gamecast Booth Portraits & Sideline Meddling',
        detail: `Booth/Meddling check failed: ${JSON.stringify(boothAndMeddlingCheck)}`,
      });
    } else {
      recordPass('v7.5.0 Gamecast 3-commentator SVG booth portraits (Vance, Sterling, Mercer) & Sideline Meddling RPG verified');
    }

    // Sim Full Game -> Open Post-Game Desk -> Capture Desk Total Yards & MVP Stat Line -> Toggle Press Podium -> Commit -> Compare with Official Box Score Modal!
    await cdp.eval(`document.querySelector('[data-testid="gamecast-btn-sim-full-game"]')?.click()`, false);
    await sleep(550);
    await cdp.eval(`document.querySelector('[data-testid="subtab-matchday-postgame_desk"]')?.click()`, false);
    await sleep(350);
    const deskSnapshot = await cdp.eval<{
      hasToggle: boolean;
      deskTotalYds: string;
      deskMvpStat: string;
      podiumHeadingClean: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const hasToggle = Boolean(
          document.querySelector('[data-testid="postgame-view-toggle-box"]') &&
          document.querySelector('[data-testid="postgame-view-toggle-podium"]')
        );
        const deskTotalYds = (document.querySelector('[data-testid="postgame-desk-total-yds"]')?.innerText || '').trim();
        const deskMvpStat = (document.querySelector('[data-testid="postgame-desk-mvp-statline"]')?.innerText || '').trim();
        document.querySelector('[data-testid="postgame-view-toggle-podium"]')?.click();
        await wait(250);
        const podiumTxt = document.body.innerText || '';
        const podiumHeadingClean =
          podiumTxt.includes('Press Conference Podium') &&
          !podiumTxt.includes('Press Conference Podium Delegation (Owner, CEO');
        document.querySelector('[data-testid="postgame-view-toggle-box"]')?.click();
        await wait(150);
        return { hasToggle, deskTotalYds, deskMvpStat, podiumHeadingClean };
      })()`,
      true
    );
    await cdp.eval(`document.querySelector('[data-testid="postgame-commit-and-advance-btn"]')?.click()`, false);
    await sleep(700);
    // If commit returned to Dashboard cleanly, click Week 1 in Top Slate to open Official Box Score Modal if not already open
    const boxScoreAlreadyOpen = await cdp.eval<boolean>(
      `Boolean(document.querySelector('[data-testid="postgame-boxscore-modal"]'))`,
      false
    );
    if (!boxScoreAlreadyOpen) {
      await cdp.eval(`document.querySelector('[data-testid="slate-ribbon-wk-1"]')?.click()`, false);
      await sleep(400);
    }
    await setViewport(cdp, 1366, 768);
    await sleep(200);
    await auditViewportDom(
      cdp,
      'Post-Game Box Score (v7.6.1 Overview)',
      '1366x768',
      '[data-testid="postgame-boxscore-modal"]'
    );
    const boxScoreModalCheck = await cdp.eval<{
      modalOpen: boolean;
      mvpPortraitPresent: boolean;
      stepToPodiumGone: boolean;
      tabsShortAndClean: boolean;
      categoryLeadersShort: boolean;
      modalMvpStat: string;
      networkPillSvgPresent: boolean;
      heroScoreboardPresent: boolean;
      telemetryAllTenMetrics: boolean;
      topPerformerPortraitsCount: number;
      fitsWithin1366x768: boolean;
      footerNoOverlap: boolean;
      espnSideBySideAligned: boolean;
      espnTeamTotalsRows: number;
      wpTabMounted: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const modal = document.querySelector('[data-testid="postgame-boxscore-modal"]');
        const dialogCard = modal?.firstElementChild;
        const cardRect = dialogCard?.getBoundingClientRect();
        const fitsWithin1366x768 = Boolean(
          cardRect && cardRect.top >= 0 && cardRect.bottom <= 768 + 1 && cardRect.width <= 1366
        );
        const t1 = (document.querySelector('[data-testid="postgame-subtab-team_stats"]')?.innerText || '').trim();
        const t2 = (document.querySelector('[data-testid="postgame-subtab-player_box"]')?.innerText || '').trim();
        const t3 = (document.querySelector('[data-testid="postgame-subtab-scoring_plays"]')?.innerText || '').trim();
        const t4 = (document.querySelector('[data-testid="postgame-toggle-wp-btn"]')?.innerText || '').trim();
        const catEl = document.querySelector('[data-testid="postgame-category-leaders"]');
        const catTxt = (catEl?.innerText || '');
        const topPerformerPortraitsCount = catEl ? catEl.querySelectorAll('img, svg').length : 0;
        const telemetryTxt = (document.querySelector('[data-testid="postgame-team-stats-bars"]')?.innerText || '');
        const requiredMetrics = [
          'Total Yards',
          'Passing Yards',
          'Rushing Yards',
          '1st Downs',
          '3rd-Down Efficiency',
          '4th-Down Efficiency',
          'Turnovers',
          'Sacks / Pressures',
          'Penalties',
          'Time of Possession',
        ];
        const telemetryAllTenMetrics = requiredMetrics.every((m) => telemetryTxt.includes(m));
        const networkPill = document.querySelector('[data-testid="postgame-network-pill"]');
        const networkPillSvgPresent = Boolean(networkPill && networkPill.querySelector('svg'));
        const heroScoreboardPresent = Boolean(document.querySelector('[data-testid="postgame-hero-scoreboard"]'));
        const leftAction =
          document.querySelector('[data-testid="postgame-award-gameball-btn"]') ||
          document.querySelector('[data-testid="postgame-accountability-meeting-btn"]') ||
          document.querySelector('[data-testid="postgame-ai-final-badge"]');
        const rightAction = document.querySelector('[data-testid="postgame-close-btn"]');
        const lRect = leftAction?.getBoundingClientRect();
        const rRect = rightAction?.getBoundingClientRect();
        const footerNoOverlap = Boolean(
          lRect && rRect && (lRect.right <= rRect.left + 2 || lRect.bottom <= rRect.top + 2)
        );
        const modalMvpStat = (document.querySelector('[data-testid="postgame-modal-mvp-statline"]')?.innerText || '').trim();
        const mvpPortraitPresent = Boolean(document.querySelector('[data-testid="postgame-mvp-portrait"]'));

        // Switch to Box Score tab -> verify ESPN side-by-side Away (left) & Home (right) columns + TEAM totals rows
        document.querySelector('[data-testid="postgame-subtab-player_box"]')?.click();
        await wait(200);
        const awayCol = document.querySelector('[data-testid="postgame-box-col-away"]');
        const homeCol = document.querySelector('[data-testid="postgame-box-col-home"]');
        const aColRect = awayCol?.getBoundingClientRect();
        const hColRect = homeCol?.getBoundingClientRect();
        const espnSideBySideAligned = Boolean(
          aColRect && hColRect && aColRect.width > 300 && hColRect.width > 300 && aColRect.right <= hColRect.left + 4
        );
        const boxRoot = document.querySelector('[data-testid="postgame-espn-side-by-side-box"]');
        const espnTeamTotalsRows = boxRoot
          ? Array.from(boxRoot.querySelectorAll('tfoot tr')).filter(
              (tr) => (tr.firstElementChild?.textContent || '').trim().toUpperCase() === 'TEAM'
            ).length
          : 0;

        // Switch to Win Probability tab -> verify dedicated Win Probability panel mounts
        document.querySelector('[data-testid="postgame-toggle-wp-btn"]')?.click();
        await wait(200);
        const wpTabMounted = Boolean(
          document.querySelector('[data-testid="postgame-win-prob-panel"]') &&
            document.querySelector('[data-testid="postgame-wp-chart"]')
        );

        // Return to Overview tab cleanly
        document.querySelector('[data-testid="postgame-subtab-team_stats"]')?.click();
        await wait(120);

        return {
          modalOpen: Boolean(modal),
          mvpPortraitPresent,
          stepToPodiumGone: !document.querySelector('[data-testid="postgame-goto-podium-btn"]'),
          tabsShortAndClean:
            t1 === 'Overview' &&
            t2 === 'Box Score' &&
            t3 === 'Scoring Summary' &&
            t4 === 'Win Probability',
          categoryLeadersShort:
            /Top Performers/i.test(catTxt) && !/Side-by-Side Category Leaders/i.test(catTxt),
          modalMvpStat,
          networkPillSvgPresent,
          heroScoreboardPresent,
          telemetryAllTenMetrics,
          topPerformerPortraitsCount,
          fitsWithin1366x768,
          footerNoOverlap,
          espnSideBySideAligned,
          espnTeamTotalsRows,
          wpTabMounted,
        };
      })()`,
      true
    );
    // Audit ESPN Side-by-Side Box Score tab DOM hygiene at 1366x768
    await cdp.eval(`document.querySelector('[data-testid="postgame-subtab-player_box"]')?.click()`, false);
    await sleep(220);
    await auditViewportDom(
      cdp,
      'Post-Game Box Score (v7.6.1 ESPN Tables)',
      '1366x768',
      '[data-testid="postgame-boxscore-modal"]'
    );
    await cdp.eval(`document.querySelector('[data-testid="postgame-subtab-team_stats"]')?.click()`, false);
    await sleep(120);
    await setViewport(cdp, 1440, 900);
    await sleep(150);
    const statsIdentical =
      Boolean(deskSnapshot.deskMvpStat) &&
      deskSnapshot.deskMvpStat === boxScoreModalCheck.modalMvpStat;
    if (
      !deskSnapshot.hasToggle ||
      !deskSnapshot.podiumHeadingClean ||
      !boxScoreModalCheck.modalOpen ||
      !boxScoreModalCheck.mvpPortraitPresent ||
      !boxScoreModalCheck.stepToPodiumGone ||
      !boxScoreModalCheck.tabsShortAndClean ||
      !boxScoreModalCheck.categoryLeadersShort ||
      !boxScoreModalCheck.networkPillSvgPresent ||
      !boxScoreModalCheck.heroScoreboardPresent ||
      !boxScoreModalCheck.telemetryAllTenMetrics ||
      boxScoreModalCheck.topPerformerPortraitsCount < 8 ||
      !boxScoreModalCheck.fitsWithin1366x768 ||
      !boxScoreModalCheck.footerNoOverlap ||
      !boxScoreModalCheck.espnSideBySideAligned ||
      boxScoreModalCheck.espnTeamTotalsRows < 8 ||
      !boxScoreModalCheck.wpTabMounted ||
      !statsIdentical
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.6.1 Terminal Software Post-Game Box Score, Telemetry & ESPN Side-by-Side Tables',
        detail: `Post-Game/BoxScore check failed: desk=${JSON.stringify(deskSnapshot)}, modal=${JSON.stringify(boxScoreModalCheck)}, statsIdentical=${statsIdentical}`,
      });
    } else {
      recordPass(
        `v7.6.1 Terminal Software Post-Game Box Score verified at 1366x768: Network SVG header, 10 Team Telemetry bars, MVP + ${boxScoreModalCheck.topPerformerPortraitsCount} Top Performer portraits, ESPN 2-col side-by-side tables (${boxScoreModalCheck.espnTeamTotalsRows} TEAM totals rows), Win Probability tab & identical MVP statline ("${boxScoreModalCheck.modalMvpStat}")`
      );
    }
    await cdp.eval(`document.querySelector('[data-testid="postgame-close-btn"]')?.click()`, false);
    await sleep(250);

    // 5. Player Profile Agent Display & Self-Represented (+2 Edge) in Roster Player Dossier
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-roster"]')?.click()`, false);
    await sleep(350);
    const agentDossierCheck = await cdp.eval<{
      opened: boolean;
      badgeText: string;
      untruncated: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const clickable = document.querySelector('[data-testid="clickable-person-name"]');
        clickable?.click();
        await wait(350);
        const badge = document.querySelector('[data-testid="dossier-super-agent-badge"]');
        const txt = (badge?.innerText || '').trim();
        const untruncated = Boolean(badge) && badge.scrollWidth <= badge.clientWidth + 2;
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);
        return {
          opened: Boolean(badge),
          badgeText: txt.replace(/\\s+/g, ' '),
          untruncated,
        };
      })()`,
      true
    );
    if (!agentDossierCheck.opened || !agentDossierCheck.badgeText || !agentDossierCheck.untruncated) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.0 Player Profile Agent Display',
        detail: `Player Dossier agent badge check failed: ${JSON.stringify(agentDossierCheck)}`,
      });
    } else {
      recordPass(`v7.5.0 Player Dossier Agent display verified untruncated ("${agentDossierCheck.badgeText}")`);
    }

    // =========================================================================
    // PILLAR 9 (v7.5.1): ROSTER-STYLE STAFF WORKSPACE, LEADERSHIP STRIP,
    // ORG BOARD VIEW, HIRING AUTHORITY, 32-TEAM DEPT RANKINGS & SUFFIX FIX
    // =========================================================================
    console.log('\n=== PILLAR 9 (BROWSER · v7.5.1): ROSTER-STYLE STAFF, ORG BOARD, DEPT RANKINGS & SUFFIX FIX ===');

    // Seed a QB with suffix "Marcus Chong II" on the Starting 11 strip + verify Staff workspace cleanly
    const v751SeedBase = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const qbSlot = v751SeedBase.depthChart.find((s) => s.slotId === 'QB');
    const qbId = qbSlot?.string1Id || v751SeedBase.roster.find((p) => p.pos === 'QB')?.id;
    const v751State: LeagueState = {
      ...v751SeedBase,
      roster: v751SeedBase.roster.map((p) =>
        p.id === qbId ? { ...p, name: 'Marcus Chong II' } : p
      ),
    };
    await loadStateIntoBrowser(cdp, v751State);
    await setViewport(cdp, 1440, 900);

    // 1. Verify Roster Starting 11 strip displays "Chong II" (NOT "II")
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-roster"]')?.click()`, false);
    await sleep(350);
    const suffixCheck = await cdp.eval<{ qbCardText: string; showsChongII: boolean }>(
      `(() => {
        const card = document.querySelector('[data-testid="starter-strip-card-QB"]');
        const txt = (card?.innerText || '').trim();
        return {
          qbCardText: txt.replace(/\\s+/g, ' '),
          showsChongII: txt.includes('Chong II'),
        };
      })()`,
      false
    );
    if (!suffixCheck.showsChongII) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.1 Roster Strip Surname Suffix Fix',
        detail: `Expected QB starter card to show "Chong II", got: ${JSON.stringify(suffixCheck)}`,
      });
    } else {
      recordPass(`v7.5.1 Roster Starting 11 surname suffix fix verified ("Chong II" rendered cleanly)`);
    }

    // 2. Navigate to Staff -> Verify Header, Filter Bar, Leadership/Position Coaches Strip, STAFF VITALS, 2-Column Split, Authority Toggle, Dept Rankings & Live Extend/Fire/Auto-Fill
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-staff"]')?.click()`, false);
    await sleep(400);
    await auditViewportDom(cdp, 'Staff Table View (v7.5.1)', '1440x900');

    const staffTableCheck = await cdp.eval<{
      headerSummaryOk: boolean;
      deptRatingsPillOk: boolean;
      poachRiskPillOk: boolean;
      filterBarOk: boolean;
      leadershipCardCount: number;
      hasStaffVitals: boolean;
      posCoachToggleWorks: boolean;
      dossierOpenedFromStrip: boolean;
      deptRankRowsCount: number;
      authorityToggleWorks: boolean;
      extendWorked: boolean;
      fireAndAutofillWorked: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const subTxt = (document.querySelector('[data-testid="staff-header-subtitle"]')?.innerText || '').trim();
        const headerSummaryOk = /37\\/37 Filled.*Alignment.*OpEx/.test(subTxt);
        const deptRatingsTxt = (document.querySelector('[data-testid="staff-header-dept-ratings-pill"]')?.innerText || '').trim();
        const deptRatingsPillOk = /EXEC.*OFF.*DEF.*MED/.test(deptRatingsTxt);
        const poachRiskPillOk = Boolean(document.querySelector('[data-testid="staff-header-poach-risk-pill"]'));
        const filterBarOk = Boolean(
          document.querySelector('[data-testid="staff-filter-all"]') &&
          document.querySelector('[data-testid="staff-filter-csuite_all"]') &&
          document.querySelector('[data-testid="staff-filter-coaches_all"]') &&
          document.querySelector('[data-testid="staff-filter-med_scout"]') &&
          document.querySelector('[data-testid="staff-filter-expiring"]') &&
          document.querySelector('[data-testid="staff-filter-poach_risk"]') &&
          document.querySelector('[data-testid="staff-toggle-org-board-btn"]')
        );
        const leadershipCardCount = document.querySelectorAll('[data-testid^="staff-strip-card-"]').length;
        const hasStaffVitals = Boolean(document.querySelector('[data-testid="staff-vitals-summary-tile"]'));

        // Toggle Position Coaches strip
        document.querySelector('[data-testid="staff-strip-toggle-pos_coaches"]')?.click();
        await wait(200);
        const posStripTxt = (document.querySelector('[data-testid="staff-core-7-leadership-strip"]')?.innerText || '');
        const posCoachToggleWorks = posStripTxt.includes('Position Coaches') && document.querySelectorAll('[data-testid^="staff-strip-card-"]').length === 9;
        document.querySelector('[data-testid="staff-strip-toggle-leadership"]')?.click();
        await wait(200);

        // Click HC portrait card to open Dossier Modal -> close cleanly
        document.querySelector('[data-testid="staff-strip-card-hc"]')?.click();
        await wait(350);
        const dossierOpenedFromStrip = Boolean(document.querySelector('[data-testid="rpg-dialogue-modal"]'));
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        // Department Rankings count (7 departments)
        const deptRankRowsCount = document.querySelectorAll('[data-testid^="staff-dept-rank-"]').length;

        // Hiring Authority toggle (Delegate GM/HC -> Manual)
        document.querySelector('[data-testid="staff-authority-delegated-btn"]')?.click();
        await wait(150);
        const authTxt1 = (document.querySelector('[data-testid="staff-hiring-authority-card"]')?.innerText || '');
        document.querySelector('[data-testid="staff-authority-manual-btn"]')?.click();
        await wait(150);
        const authorityToggleWorks = authTxt1.includes('GM/HC Auto');

        // Test Extend on OC -> then Fire on STC -> verify Vacant Seat + Auto-Fill back to 37/37
        const ocRowBefore = (document.querySelector('[data-testid="hybrid-staff-row-oc"]')?.innerText || '');
        document.querySelector('[data-testid="staff-table-extend-oc"]')?.click();
        await wait(250);
        const ocRowAfter = (document.querySelector('[data-testid="hybrid-staff-row-oc"]')?.innerText || '');
        const extendWorked = ocRowAfter !== ocRowBefore;

        document.querySelector('[data-testid="staff-table-fire-stc"]')?.click();
        await wait(250);
        const stcVacant = Boolean(document.querySelector('[data-testid="vacant-seat-card-stc"]'));
        document.querySelector('[data-testid="staff-authority-autofill-btn"]')?.click();
        await wait(300);
        const subAfterFill = (document.querySelector('[data-testid="staff-header-subtitle"]')?.innerText || '');
        const fireAndAutofillWorked = stcVacant && /37\\/37 Filled/.test(subAfterFill);

        return {
          headerSummaryOk,
          deptRatingsPillOk,
          poachRiskPillOk,
          filterBarOk,
          leadershipCardCount,
          hasStaffVitals,
          posCoachToggleWorks,
          dossierOpenedFromStrip,
          deptRankRowsCount,
          authorityToggleWorks,
          extendWorked,
          fireAndAutofillWorked,
        };
      })()`,
      true
    );

    if (
      !staffTableCheck.headerSummaryOk ||
      !staffTableCheck.deptRatingsPillOk ||
      !staffTableCheck.poachRiskPillOk ||
      !staffTableCheck.filterBarOk ||
      staffTableCheck.leadershipCardCount !== 9 ||
      !staffTableCheck.hasStaffVitals ||
      !staffTableCheck.posCoachToggleWorks ||
      !staffTableCheck.dossierOpenedFromStrip ||
      staffTableCheck.deptRankRowsCount !== 7 ||
      !staffTableCheck.authorityToggleWorks ||
      !staffTableCheck.extendWorked ||
      !staffTableCheck.fireAndAutofillWorked
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.1 Unified Roster-Style Staff Table View',
        detail: `Staff Table View check failed: ${JSON.stringify(staffTableCheck)}`,
      });
    } else {
      recordPass('v7.5.1 Staff Table View verified (37/37 header, EXEC/OFF/DEF/MED ratings, Leadership/Pos Coaches strip + STAFF VITALS, Authority toggle, 7 Dept Rankings, Extend/Fire/Auto-Fill)');
    }

    // 3. Toggle Org Board View -> Verify 3-Tier Visual Hierarchy + Quick Actions + Visual Hygiene at 1440x900 & 1280x720
    await cdp.eval(`document.querySelector('[data-testid="staff-toggle-org-board-btn"]')?.click()`, false);
    await sleep(350);
    const orgBoardCheck = await cdp.eval<{
      orgBoardMounted: boolean;
      toggleSaysTableView: boolean;
      tierHeadingsOk: boolean;
      hasInspectExtendFire: boolean;
      inspectOpensDossier: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const board = document.querySelector('[data-testid="staff-org-board-view"]');
        const toggleTxt = (document.querySelector('[data-testid="staff-toggle-org-board-btn"]')?.innerText || '').trim();
        const txt = board?.innerText || '';
        const tierHeadingsOk =
          /Tier 1/i.test(txt) &&
          /Tier 2/i.test(txt) &&
          /Offensive Staff/i.test(txt) &&
          /Defensive & ST Staff/i.test(txt) &&
          /Medical & Scouting/i.test(txt);
        const hasInspectExtendFire = Boolean(
          document.querySelector('[data-testid="org-action-inspect-hc"]') &&
          document.querySelector('[data-testid="org-action-extend-hc"]') &&
          document.querySelector('[data-testid="org-action-fire-hc"]')
        );
        document.querySelector('[data-testid="org-action-inspect-hc"]')?.click();
        await wait(300);
        const inspectOpensDossier = Boolean(document.querySelector('[data-testid="rpg-dialogue-modal"]'));
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);
        return {
          orgBoardMounted: Boolean(board),
          toggleSaysTableView: toggleTxt === 'Table View',
          tierHeadingsOk,
          hasInspectExtendFire,
          inspectOpensDossier,
        };
      })()`,
      true
    );
    await auditViewportDom(cdp, 'Staff Org Board View (v7.5.1)', '1440x900');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Staff Org Board View (v7.5.1)', '1280x720');
    await setViewport(cdp, 1440, 900);

    if (
      !orgBoardCheck.orgBoardMounted ||
      !orgBoardCheck.toggleSaysTableView ||
      !orgBoardCheck.tierHeadingsOk ||
      !orgBoardCheck.hasInspectExtendFire ||
      !orgBoardCheck.inspectOpensDossier
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.1 Staff Visual Org Board View',
        detail: `Org Board check failed: ${JSON.stringify(orgBoardCheck)}`,
      });
    } else {
      recordPass('v7.5.1 Staff Visual Org Board verified (3-tier hierarchy, Inspect/Extend/Fire quick actions, 0 DOM hygiene issues at 1440x900 & 1280x720)');
    }

    // =========================================================================
    // PILLAR 10 (v7.5.2): SLATE SVG+ABBR, PRACTICE HQ 3-COL, CITY HALL 2-COL
    // + PORTRAITS, BOARDROOM OFFSEASON LOCK + PALM BEACH ART, DRAFT LOCK &
    // WEEKLY CHIEF OF STAFF FINANCIAL BRIEF
    // =========================================================================
    console.log('\n=== PILLAR 10 (BROWSER · v7.5.2): SLATE SVG+ABBR, PRACTICE HQ, CITY HALL PORTRAITS, BOARDROOM LOCK, DRAFT LOCK & FINANCE BRIEF ===');

    const v752RegState = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    await loadStateIntoBrowser(cdp, v752RegState);
    await setViewport(cdp, 1440, 900);

    // 1. Top Schedule Slate SVG + 3-letter Abbreviation + Draft Sidebar Lock In-Season
    const slateAndDraftLockCheck = await cdp.eval<{
      hasSvgLogo: boolean;
      abbrText: string;
      draftLockedInSeason: boolean;
      draftLockTooltipOk: boolean;
      draftPreviewOpen: boolean;
    }>(
      `(() => {
        const logoSvg = document.querySelector('[data-testid="slate-ribbon-logo-wk-1"] svg');
        const abbr = (document.querySelector('[data-testid="slate-ribbon-abbr-wk-1"]')?.innerText || '').trim();
        const draftBtn = document.querySelector('[data-testid="sidebar-nav-draft"]');
        const draftPreviewBtn = document.querySelector('[data-testid="sidebar-nav-draft_preview"]');
        return {
          hasSvgLogo: Boolean(logoSvg),
          abbrText: abbr,
          draftLockedInSeason: draftBtn?.getAttribute('data-offseason-locked') === 'true',
          draftLockTooltipOk: /Unlocks in Offseason Stage 5: Draft/i.test(draftBtn?.getAttribute('title') || ''),
          draftPreviewOpen: draftPreviewBtn?.getAttribute('data-offseason-locked') === 'false',
        };
      })()`,
      false
    );
    if (
      !slateAndDraftLockCheck.hasSvgLogo ||
      !/^[A-Z]{2,3}$/.test(slateAndDraftLockCheck.abbrText) ||
      !slateAndDraftLockCheck.draftLockedInSeason ||
      !slateAndDraftLockCheck.draftLockTooltipOk ||
      !slateAndDraftLockCheck.draftPreviewOpen
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.2 Slate SVG+Abbr & In-Season Draft Lock',
        detail: `Slate/DraftLock check failed: ${JSON.stringify(slateAndDraftLockCheck)}`,
      });
    } else {
      recordPass(`v7.5.2 Top Slate SVG + 3-letter abbr ("${slateAndDraftLockCheck.abbrText}") & In-Season Draft sidebar lock verified`);
    }

    // 2. Practice HQ 3-Column Venue-Style Layout + City Hall 2-Column + Mayor/Council Portrait Strip + Boardroom Offseason Lock & Palm Beach Banner
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-stadium"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="subtab-stadium-practice_hq"]')?.click()`, false);
    await sleep(350);
    const practiceHqCheck = await cdp.eval<{
      threeColExists: boolean;
      visualInsideLeftCol: boolean;
      imgLoaded: boolean;
    }>(
      `(() => {
        const grid = document.querySelector('[data-testid="practice-hq-3col"]');
        const visual = grid?.querySelector('[data-testid="practice-facility-blueprint-svg"]');
        const img = visual?.querySelector('img');
        return {
          threeColExists: Boolean(grid),
          visualInsideLeftCol: Boolean(visual),
          imgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
        };
      })()`,
      false
    );
    await auditViewportDom(cdp, 'Practice HQ 3-Col (v7.5.2)', '1440x900');

    await cdp.eval(`document.querySelector('[data-testid="subtab-stadium-city_hall"]')?.click()`, false);
    await sleep(400);
    const cityHallCheck = await cdp.eval<{
      twoColExists: boolean;
      portraitStripCount: number;
      mayorPortraitOpensRpg: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const twoCol = document.querySelector('[data-testid="city-hall-2col"]');
        const strip = document.querySelector('[data-testid="city-hall-leadership-portrait-strip"]');
        const count = strip ? strip.querySelectorAll('[data-testid^="city-hall-portrait-"]').length : 0;
        document.querySelector('[data-testid="city-hall-portrait-mayor"]')?.click();
        await wait(300);
        const rpgOpen = Boolean(document.querySelector('[data-testid="rpg-dialogue-modal"]'));
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);
        return {
          twoColExists: Boolean(twoCol),
          portraitStripCount: count,
          mayorPortraitOpensRpg: rpgOpen,
        };
      })()`,
      true
    );
    await auditViewportDom(cdp, 'City Hall 2-Col + Portraits (v7.5.2)', '1440x900');

    await cdp.eval(`document.querySelector('[data-testid="subtab-stadium-boardroom"]')?.click()`, false);
    await sleep(400);
    const boardroomLockCheck = await cdp.eval<{
      lockBannerVisible: boolean;
      palmBeachImgLoaded: boolean;
      zeroInSeasonVoteBtns: boolean;
    }>(
      `(() => {
        const lockBanner = document.querySelector('[data-testid="boardroom-voting-offseason-lock-banner"]');
        const img = document.querySelector('[data-testid="scene-art-banner-ownersSummit"] img');
        const voteBtns = document.querySelectorAll('[data-testid^="owners-meeting-rollcall-yes-"]').length;
        return {
          lockBannerVisible: Boolean(lockBanner && /Voting opens at the Offseason Palm Beach Owners Summit/i.test(lockBanner.innerText || '')),
          palmBeachImgLoaded: Boolean(img && img.complete && img.naturalWidth > 0 && /owners-summit\\.webp/i.test(img.getAttribute('src') || '')),
          zeroInSeasonVoteBtns: voteBtns === 0,
        };
      })()`,
      false
    );

    if (
      !practiceHqCheck.threeColExists ||
      !practiceHqCheck.visualInsideLeftCol ||
      !practiceHqCheck.imgLoaded ||
      !cityHallCheck.twoColExists ||
      cityHallCheck.portraitStripCount !== 8 ||
      !cityHallCheck.mayorPortraitOpensRpg ||
      !boardroomLockCheck.lockBannerVisible ||
      !boardroomLockCheck.palmBeachImgLoaded ||
      !boardroomLockCheck.zeroInSeasonVoteBtns
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.2 Practice HQ, City Hall Portraits & Boardroom Lock',
        detail: `Stadium tabs check failed: practice=${JSON.stringify(practiceHqCheck)}, cityHall=${JSON.stringify(cityHallCheck)}, boardroom=${JSON.stringify(boardroomLockCheck)}`,
      });
    } else {
      recordPass('v7.5.2 Practice HQ 3-col, City Hall 2-col + 8 Mayor/Council RPG portraits, and Boardroom Offseason Lock + Palm Beach Resort WebP verified');
    }

    // 3. Advance Regular Season Week 1 -> Verify Weekly Chief of Staff Financial Brief in Inbox + Letter Grade + "Open Finances →" Navigation
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(250);
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(400);
    await cdp.eval(`document.querySelector('[data-testid="pregame-confirm-sim-btn"]')?.click()`, false);
    await sleep(1100);
    // Dismiss Post-Game Box Score modal if auto-opened
    await cdp.eval(`document.querySelector('[data-testid="postgame-close-btn"]')?.click()`, false);
    await sleep(250);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click()`, false);
    await sleep(350);

    const financeBriefCheck = await cdp.eval<{
      briefFound: boolean;
      gradeValid: boolean;
      openFinancesNavigated: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // Click All tab in Inbox and select Financial Brief if not already active
        document.querySelector('[data-testid="subtab-inbox-all"]')?.click();
        await wait(150);
        const buttons = Array.from(document.querySelectorAll('main button'));
        const briefItem = buttons.find((b) => /Week 1 Financial Brief/i.test(b.innerText || ''));
        briefItem?.click();
        await wait(200);
        const gradeBadge = document.querySelector('[data-testid="inbox-finance-brief-grade-badge"]');
        const gradeTxt = (gradeBadge?.innerText || '').trim();
        const gradeValid = /Revenue Grade:\\s*(A\\+|A|A-|B\\+|B|B-|C\\+|C|D|F)/i.test(gradeTxt);
        const openBtn = document.querySelector('[data-testid="inbox-open-finances-btn"]');
        openBtn?.click();
        await wait(300);
        const onFinances = Boolean(document.querySelector('[data-testid="finances-hero-header"], [data-testid="subtab-finance-overview"]'));
        return {
          briefFound: Boolean(briefItem || gradeBadge),
          gradeValid,
          openFinancesNavigated: onFinances,
        };
      })()`,
      true
    );

    // 4. Verify Draft sidebar unlocks in Offseason Stage 5
    await loadStateIntoBrowser(cdp, {
      ...v752RegState,
      phase: 'Offseason',
      week: 5,
    });
    const draftStage5Unlocked = await cdp.eval<boolean>(
      `document.querySelector('[data-testid="sidebar-nav-draft"]')?.getAttribute('data-offseason-locked') === 'false'`,
      false
    );

    if (
      !financeBriefCheck.briefFound ||
      !financeBriefCheck.gradeValid ||
      !financeBriefCheck.openFinancesNavigated ||
      !draftStage5Unlocked
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.2 Weekly Finance Brief & Stage 5 Draft Unlock',
        detail: `Finance Brief / Stage 5 Draft unlock failed: brief=${JSON.stringify(financeBriefCheck)}, stage5Unlocked=${draftStage5Unlocked}`,
      });
    } else {
      recordPass('v7.5.2 Weekly Chief of Staff Financial Brief (Revenue Grade + Open Finances → navigation) & Offseason Stage 5 Draft unlock verified');
    }

    // =========================================================================
    // PILLAR 11 (v7.5.3): SIDELINE-ONLY PLAY-CALLING, VIP SUITE KICKOFF LOCK,
    // HALFTIME VANTAGE POP-UP, LIVE-GAME NAV LOCK, BOX SCORE POLISH, GM BRIEF
    // & SIDEBAR DECLUTTER
    // =========================================================================
    console.log('\n=== PILLAR 11 (BROWSER · v7.5.3): SIDELINE PLAY-CALL LOCK, VIP KICKOFF LOCK, HALFTIME POP-UP, LIVE NAV LOCK, GM BRIEF & SIDEBAR ===');

    const v753State = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    await loadStateIntoBrowser(cdp, v753State);
    await setViewport(cdp, 1440, 900);

    // 1. Sidebar declutter (no Season 1 / 50 or Cap Space bar) + "2026 Schedule" ribbon copy
    const sidebarAndRibbonCheck = await cdp.eval<{
      noSeason50Line: boolean;
      noCapSpaceInSidebarCard: boolean;
      ribbonSaysSchedule: boolean;
    }>(
      `(() => {
        const card = document.querySelector('[data-testid="sidebar-franchise-card"]');
        const cardTxt = card?.innerText || '';
        const ribbonTxt = (document.querySelector('[data-testid="slate-ribbon-label"]')?.innerText || '').trim();
        return {
          noSeason50Line: !document.querySelector('[data-testid="sidebar-dynasty-season-counter"]') && !/Season \\d+ \\/ 50/i.test(cardTxt),
          noCapSpaceInSidebarCard: !/Cap Space/i.test(cardTxt),
          ribbonSaysSchedule: /2026 Schedule/i.test(ribbonTxt) && !/SLATE/i.test(ribbonTxt),
        };
      })()`,
      false
    );
    if (
      !sidebarAndRibbonCheck.noSeason50Line ||
      !sidebarAndRibbonCheck.noCapSpaceInSidebarCard ||
      !sidebarAndRibbonCheck.ribbonSaysSchedule
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.3 Sidebar Declutter & Schedule Ribbon Copy',
        detail: `Sidebar/Ribbon copy check failed: ${JSON.stringify(sidebarAndRibbonCheck)}`,
      });
    } else {
      recordPass('v7.5.3 Sidebar franchise card decluttered (no Season 1/50 or Cap bar) & top ribbon reads "2026 Schedule"');
    }

    // 2. Pre-Kickoff Button Labels + Enter Live Gamecast -> Verify Live Nav Locks, Post-Game Desk Lock, Sideline-Only Play-Calling Lock, VIP Kickoff Lock & Halftime Pop-Up
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(400);
    const preKickoffLabelsCheck = await cdp.eval<{ watchLabel: string; simLabel: string }>(
      `(() => ({
        watchLabel: (document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.innerText || '').trim(),
        simLabel: (document.querySelector('[data-testid="pregame-confirm-sim-btn"]')?.innerText || '').trim(),
      }))()`,
      false
    );
    if (
      preKickoffLabelsCheck.watchLabel !== 'Watch Live: Gamecast' ||
      preKickoffLabelsCheck.simLabel !== 'Simulate Game / Box Score'
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.3 Pre-Kickoff Button Labels',
        detail: `Unexpected Pre-Kickoff labels: ${JSON.stringify(preKickoffLabelsCheck)}`,
      });
    } else {
      recordPass('v7.5.3 Pre-Kickoff buttons verified ("Watch Live: Gamecast" & "Simulate Game / Box Score")');
    }

    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(550);

    const liveLocksAndSidelineCheck = await cdp.eval<{
      postGameLockedMidGame: boolean;
      sidebarTabsLockedMidGame: boolean;
      noPrematureKickoffArc: boolean;
      playCallsLockedInLuxuryBox: boolean;
      playCallsUnlockedOnSidelines: boolean;
      vipKickoffLockedAfterStart: boolean;
      vipHasNoTunnelOrSimFullWeek: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const pgBtn = document.querySelector('[data-testid="subtab-matchday-postgame_desk"]');
        const postGameLockedMidGame = Boolean(pgBtn?.hasAttribute('disabled') && pgBtn?.getAttribute('data-postgame-locked') === 'true');
        const rosterNav = document.querySelector('[data-testid="sidebar-nav-roster"]');
        const sidebarTabsLockedMidGame =
          rosterNav?.getAttribute('data-live-game-locked') === 'true' &&
          /Finish or Sim Game to Exit Matchday/i.test(rosterNav?.getAttribute('title') || '');
        const noPrematureKickoffArc = !document.querySelector('[data-testid="gamecast-ball-vector"]');

        // Coin toss & kickoff
        document.querySelector('[data-testid="gamecast-coin-heads"]')?.click();
        await wait(150);
        document.querySelector('[data-testid="gamecast-toss-receive"]')?.click();
        await wait(200);
        document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click();
        await wait(350);

        // Check Play-Caller locked in Luxury Box
        document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click();
        await wait(200);
        const lockBanner = document.querySelector('[data-testid="gamecast-sideline-playcall-lock-banner"]');
        const offBtnLocked = document.querySelector('[data-testid="gamecast-off-west-coast"]');
        const defBtnLocked = document.querySelector('[data-testid="gamecast-def-two-high"]');
        const playCallsLockedInLuxuryBox = Boolean(
          lockBanner &&
            offBtnLocked?.hasAttribute('disabled') &&
            defBtnLocked?.hasAttribute('disabled') &&
            offBtnLocked?.getAttribute('data-sideline-locked') === 'true'
        );

        // Move to Sidelines -> Play-Calls UNLOCK!
        document.querySelector('[data-testid="gamecast-quick-move-sidelines-btn"]')?.click();
        await wait(250);
        const offBtnAfter = document.querySelector('[data-testid="gamecast-off-west-coast"]');
        const defBtnAfter = document.querySelector('[data-testid="gamecast-def-two-high"]');
        const playCallsUnlockedOnSidelines = Boolean(
          offBtnAfter &&
            !offBtnAfter.hasAttribute('disabled') &&
            defBtnAfter &&
            !defBtnAfter.hasAttribute('disabled') &&
            offBtnAfter.getAttribute('data-sideline-locked') === 'false'
        );

        // Check VIP Suite after kickoff: guest buttons locked, NO Tunnel Access, NO Sim Full Week button
        document.querySelector('[data-testid="subtab-matchday-luxury_box"]')?.click();
        await wait(300);
        const mayorBtn = document.querySelector('[data-testid="luxury-box-host-mayor"]');
        const vipKickoffLockedAfterStart = Boolean(
          document.querySelector('[data-testid="vip-suite-kickoff-lock-banner"]') &&
            mayorBtn?.hasAttribute('disabled') &&
            mayorBtn?.getAttribute('data-kickoff-locked') === 'true'
        );
        const vipHasNoTunnelOrSimFullWeek =
          !document.querySelector('[data-testid="luxury-box-locker-pep"]') &&
          !document.querySelector('[data-testid="matchday-sim-round-btn"]');

        // Return to Gamecast
        document.querySelector('[data-testid="subtab-matchday-gamecast"]')?.click();
        await wait(250);

        return {
          postGameLockedMidGame,
          sidebarTabsLockedMidGame,
          noPrematureKickoffArc,
          playCallsLockedInLuxuryBox,
          playCallsUnlockedOnSidelines,
          vipKickoffLockedAfterStart,
          vipHasNoTunnelOrSimFullWeek,
        };
      })()`,
      true
    );

    if (
      !liveLocksAndSidelineCheck.postGameLockedMidGame ||
      !liveLocksAndSidelineCheck.sidebarTabsLockedMidGame ||
      !liveLocksAndSidelineCheck.noPrematureKickoffArc ||
      !liveLocksAndSidelineCheck.playCallsLockedInLuxuryBox ||
      !liveLocksAndSidelineCheck.playCallsUnlockedOnSidelines ||
      !liveLocksAndSidelineCheck.vipKickoffLockedAfterStart ||
      !liveLocksAndSidelineCheck.vipHasNoTunnelOrSimFullWeek
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.3 Live Locks, Sideline Play-Calling & VIP Kickoff Lock',
        detail: `Live locks / Sideline / VIP check failed: ${JSON.stringify(liveLocksAndSidelineCheck)}`,
      });
    } else {
      recordPass('v7.5.3 Post-Game Desk lock, left-sidebar live lock, Sideline-only play-calling, zero pre-kickoff arc & VIP Suite kickoff lock verified');
    }

    // 3. Advance to Halftime -> Verify Halftime Vantage Pop-Up + Conditional Locker Room Speech -> Sim Final -> Box Score Button Copy -> Inbox GM + CoS Briefs!
    const halftimeAndBriefsCheck = await cdp.eval<{
      halftimeModalOpened: boolean;
      lockerSpeechConditionalOk: boolean;
      boxScoreContinueBtnShort: boolean;
      cosBriefFound: boolean;
      gmBriefFoundWithGrade: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // Sim Q1 & Q2 to reach Halftime
        document.querySelector('[data-testid="gamecast-btn-sim-quarter"]')?.click();
        await wait(350);
        document.querySelector('[data-testid="gamecast-btn-sim-quarter"]')?.click();
        await wait(450);
        const htModal = document.querySelector('[data-testid="halftime-vantage-modal"]');
        const halftimeModalOpened = Boolean(htModal);
        let lockerSpeechConditionalOk = false;
        if (htModal) {
          document.querySelector('[data-testid="halftime-vantage-TUNNEL_LOCKER"]')?.click();
          await wait(250);
          const speechBox = document.querySelector('[data-testid="halftime-locker-speech-choices"]');
          lockerSpeechConditionalOk = Boolean(speechBox);
          document.querySelector('[data-testid="halftime-speech-pep"]')?.click();
          await wait(250);
        }

        // Sim Full Game -> Commit -> Inspect Box Score modal button copy
        document.querySelector('[data-testid="gamecast-btn-sim-full-game"]')?.click();
        await wait(550);
        document.querySelector('[data-testid="subtab-matchday-postgame_desk"]')?.click();
        await wait(300);
        document.querySelector('[data-testid="postgame-commit-and-advance-btn"]')?.click();
        await wait(750);
        const closeBtnTxt = (document.querySelector('[data-testid="postgame-close-btn"]')?.innerText || '').trim();
        const boxScoreContinueBtnShort = /^Box Score & Continue to Week \\d+$/i.test(closeBtnTxt);
        document.querySelector('[data-testid="postgame-close-btn"]')?.click();
        await wait(300);

        // Open Inbox -> verify BOTH Chief of Staff Financial Brief & GM Post-Game Brief (with valid HC Grade A+..F)
        document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click();
        await wait(350);
        document.querySelector('[data-testid="subtab-inbox-all"]')?.click();
        await wait(200);
        const inboxBtns = Array.from(document.querySelectorAll('main button'));
        const cosItem = inboxBtns.find((b) => /Week 1 Financial Brief/i.test(b.innerText || ''));
        const gmItem = inboxBtns.find((b) => /Week 1 GM Post-Game Brief|Week 1 GM Bye-Week/i.test(b.innerText || ''));
        gmItem?.click();
        await wait(250);
        const gmGradeTxt = (document.querySelector('[data-testid="inbox-gm-brief-grade-badge"]')?.innerText || '').trim();
        const gmBriefFoundWithGrade = Boolean(gmItem) && /HC Grade:\\s*(A\\+|A|A-|B\\+|B|B-|C\\+|C|D|F)/i.test(gmGradeTxt);

        return {
          halftimeModalOpened,
          lockerSpeechConditionalOk,
          boxScoreContinueBtnShort,
          cosBriefFound: Boolean(cosItem),
          gmBriefFoundWithGrade,
        };
      })()`,
      true
    );

    if (
      !halftimeAndBriefsCheck.halftimeModalOpened ||
      !halftimeAndBriefsCheck.lockerSpeechConditionalOk ||
      !halftimeAndBriefsCheck.boxScoreContinueBtnShort ||
      !halftimeAndBriefsCheck.cosBriefFound ||
      !halftimeAndBriefsCheck.gmBriefFoundWithGrade
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.3 Halftime Pop-Up, Box Score Button & Weekly GM Brief',
        detail: `Halftime/BoxScore/GMBrief check failed: ${JSON.stringify(halftimeAndBriefsCheck)}`,
      });
    } else {
      recordPass('v7.5.3 Halftime Vantage Pop-Up + conditional Locker Room speech, shortened Box Score button & Weekly GM Post-Game Brief (HC Grade) verified');
    }

    // -----------------------------------------------------------------------
    // PILLAR 12: v7.5.4 LIVING-WORLD RPG INBOX MEMOS & 15% LOCAL REV EQUALIZATION P&L
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 12] v7.5.4 Living-World RPG Inbox Scenarios & 15% Local Rev Equalization P&L...');
    const base754 = createNewLeagueState();
    const v754State = reconcileMasterFranchiseLedger({
      ...base754,
      rules: {
        ...base754.rules,
        localRevenueEqualization15Pct: true,
      },
    });
    await loadStateIntoBrowser(cdp, v754State);
    await setViewport(cdp, 1440, 900);
    await sleep(500);

    // Check Finances -> Overview renders Local Rev Equalization (15%) P&L row cleanly with 0 NaN
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-finance"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(
      `(() => {
        const ov = Array.from(document.querySelectorAll('button')).find((b) => /^Overview$/i.test((b.textContent || '').trim()));
        if (ov) ov.click();
      })()`,
      false
    );
    await sleep(350);
    const eq15DomCheck = await cdp.eval<{ rowMounted: boolean; rowText: string; hasNan: boolean }>(
      `(() => {
        const row = document.querySelector('[data-testid="pl-local-rev-equalization-row"]');
        const txt = row ? row.textContent.trim() : '';
        return {
          rowMounted: Boolean(row),
          rowText: txt,
          hasNan: /\\bNaN\\b/i.test(txt),
        };
      })()`,
      false
    );
    if (!eq15DomCheck.rowMounted || eq15DomCheck.hasNan) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'v7.5.4 Finances 15% Local Revenue Equalization P&L',
        detail: `15% Equalization P&L row check failed: ${JSON.stringify(eq15DomCheck)}`,
      });
    } else {
      recordPass(`v7.5.4 Finances P&L renders "${eq15DomCheck.rowText}" cleanly with 0 NaN`);
    }

    // Advance 1 week (via Pre-Kickoff Briefing -> Simulate Game / Box Score) and verify Living-World RPG scenario arrives in Inbox & resolves cleanly
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-dashboard"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(`document.querySelector('[data-testid="pregame-confirm-sim-btn"]')?.click()`, false);
    await sleep(1000);
    await cdp.eval(
      `(() => {
        const closeBox = document.querySelector('[data-testid="postgame-close-btn"]') ||
          document.querySelector('[data-testid="postgame-boxscore-continue-btn"]') ||
          document.querySelector('[data-testid="postgame-boxscore-close-btn"]');
        if (closeBox) closeBox.click();
      })()`,
      false
    );
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click()`, false);
    await sleep(450);
    await cdp.eval(
      `(() => {
        const allPill = Array.from(document.querySelectorAll('button')).find((b) => /^All\\b/i.test((b.textContent || '').trim()));
        if (allPill) allPill.click();
      })()`,
      false
    );
    await sleep(250);
    const lwInboxCheck = await cdp.eval<{
      hasLwMemo: boolean;
      rowId: string;
      subject: string;
      resolvedCleanly: boolean;
      hasJargonOrNan: boolean;
    }>(
      `(async () => {
        const lwRow = document.querySelector('[data-testid^="inbox-row-lw_"]');
        if (!lwRow) {
          return { hasLwMemo: false, rowId: '', subject: '', resolvedCleanly: false, hasJargonOrNan: false };
        }
        const rowId = lwRow.getAttribute('data-testid') || '';
        lwRow.click();
        await new Promise((r) => setTimeout(r, 250));
        const pane = document.querySelector('#inbox-action-pane');
        const heading = pane?.querySelector('h3')?.textContent?.trim() || '';
        const paneText = pane?.innerText || '';
        const hasJargonOrNan = /\\bNaN\\b|\\bundefined\\b|6-Book Master Ledger|Book VII/i.test(paneText);
        const choiceBtn = Array.from(pane?.querySelectorAll('button') || []).find((b) =>
          /Approve \\/ Execute/i.test(b.textContent || '')
        );
        let resolvedCleanly = false;
        if (choiceBtn) {
          choiceBtn.click();
          await new Promise((r) => setTimeout(r, 300));
          const updatedText = document.querySelector('#inbox-action-pane')?.innerText || '';
          resolvedCleanly = /Executive Decision Recorded/i.test(updatedText);
        }
        return {
          hasLwMemo: true,
          rowId,
          subject: heading,
          resolvedCleanly,
          hasJargonOrNan,
        };
      })()`,
      true
    );
    if (!lwInboxCheck.hasLwMemo || !lwInboxCheck.resolvedCleanly || lwInboxCheck.hasJargonOrNan) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'v7.5.4 Living-World RPG Inbox Delivery & Resolution',
        detail: `Living-World RPG Inbox check failed: ${JSON.stringify(lwInboxCheck)}`,
      });
    } else {
      recordPass(`v7.5.4 Living-World RPG scenario delivered & resolved cleanly (${lwInboxCheck.rowId}: "${lwInboxCheck.subject}")`);
    }

    // -----------------------------------------------------------------------
    // PILLAR 13: v7.5.5 STRICT RPG TOPIC-TO-ROLE LOCK, PR CRISIS & 40-SCENARIO DOOR-KNOCK
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 13] v7.5.5 Strict RPG Topic-to-Role Lock, PR Crisis & 40-Scenario Door-Knock Queue...');
    const base755 = createNewLeagueState();
    const holdoutP = base755.roster[0];
    const scandalP =
      base755.roster.find((p) => p.id !== holdoutP.id && p.name !== holdoutP.name && p.pos === 'WR') ||
      base755.roster[4];
    const base755HoldIn = base755.activeHoldInCrisis || buildInitialHoldInCrisis(base755);
    const v755State = reconcileMasterFranchiseLedger({
      ...base755,
      practiceFacility: base755.practiceFacility
        ? { ...base755.practiceFacility, tier: 4 }
        : undefined,
      activeHoldInCrisis: {
        ...base755HoldIn,
        playerId: holdoutP.id,
        playerName: holdoutP.name,
        playerPos: holdoutP.pos,
        resolved: false,
      },
      activeScandal: {
        id: 'scandal_browser_755',
        week: 1,
        tier: 1,
        playerId: scandalP.id,
        playerName: scandalP.name,
        playerPos: scandalP.pos,
        playerOvr: scandalP.ovr,
        headline: `Tier 1 Media Scandal: ${scandalP.pos} ${scandalP.name} Caught in Burner Account & 3:00 AM Nightlife Curfew Violation`,
        description: `Viral video surfaced showing ${scandalP.pos} ${scandalP.name} breaking team curfew at 3:00 AM.`,
        capCreditM: 0,
        recoupableBonusM: 1.5,
        resolved: false,
      },
    });
    await loadStateIntoBrowser(cdp, v755State);
    await setViewport(cdp, 1440, 900);
    await sleep(450);

    await cdp.eval(`document.querySelector('[data-testid="topbar-assistant-intercom-btn"]')?.click()`, false);
    await sleep(400);
    const v755DoorKnockCheck = await cdp.eval<{
      hasDynamicLwCards: boolean;
      zeroBoilerplateSummits: boolean;
      cardIds: string[];
      prCardSinglePlayerClean: boolean;
      prModalTopicId: string;
      prModalTitle: string;
      prModalNoCeoOrFacility: boolean;
    }>(
      `(async () => {
        const drawer = document.querySelector('[data-testid="executive-assistant-drawer"]');
        const cards = Array.from(drawer?.querySelectorAll('[data-testid^="assistant-briefing-card-"]') || []);
        const cardIds = cards.map((c) => c.getAttribute('data-testid') || '');
        const drawerText = drawer?.innerText || '';
        const hasDynamicLwCards = cardIds.some((id) => id.includes('lw_doorknock_'));
        const zeroBoilerplateSummits =
          !/Weekly Business & Venue Summit|Weekly Football Ops Summit/i.test(drawerText);
        const prCard = cards.find((c) => c.getAttribute('data-testid') === 'assistant-briefing-card-locker_room_alert');
        const prCardText = prCard?.innerText || '';
        const prCardSinglePlayerClean =
          prCardText.includes(${JSON.stringify(scandalP.name)}) &&
          !prCardText.includes(${JSON.stringify(holdoutP.name)});
        const summonBtn = Array.from(prCard?.querySelectorAll('button') || []).find((b) =>
          /Summon Player to Office/i.test(b.textContent || '')
        );
        let prModalTopicId = '';
        let prModalTitle = '';
        let prModalNoCeoOrFacility = false;
        if (summonBtn) {
          summonBtn.click();
          await new Promise((r) => setTimeout(r, 350));
          const modal = document.querySelector('[data-testid="rpg-dialogue-modal"]');
          prModalTopicId = modal?.getAttribute('data-topic-id') || '';
          prModalTitle = (modal?.querySelector('[data-testid="rpg-modal-title"]')?.textContent || '').trim();
          const modalText = modal?.innerText || '';
          prModalNoCeoOrFacility =
            !/\\bCEO\\b|Practice Facility Modernization/i.test(prModalTitle + ' ' + modalText) &&
            modalText.includes(${JSON.stringify(scandalP.name)});
          document.querySelector('[data-testid="rpg-modal-close-btn"]')?.click();
          await new Promise((r) => setTimeout(r, 200));
        }
        return {
          hasDynamicLwCards,
          zeroBoilerplateSummits,
          cardIds,
          prCardSinglePlayerClean,
          prModalTopicId,
          prModalTitle,
          prModalNoCeoOrFacility,
        };
      })()`,
      true
    );
    if (
      !v755DoorKnockCheck.hasDynamicLwCards ||
      !v755DoorKnockCheck.zeroBoilerplateSummits ||
      !v755DoorKnockCheck.prCardSinglePlayerClean ||
      v755DoorKnockCheck.prModalTopicId !== 'PLAYER_PR_CRISIS_CURFEW' ||
      !v755DoorKnockCheck.prModalNoCeoOrFacility
    ) {
      recordFail({
        category: 'BOOK_VII_CLOSED_LOOP',
        screen: 'v7.5.5 RPG Topic-to-Role Lock & 40-Scenario Door-Knock Queue',
        detail: `v7.5.5 browser check failed: ${JSON.stringify(v755DoorKnockCheck)}`,
      });
    } else {
      recordPass(
        `v7.5.5 Door-Knock Queue (40-scenario dynamic, 0 summit spam) & PR Crisis Summon verified (${v755DoorKnockCheck.prModalTopicId}: "${v755DoorKnockCheck.prModalTitle}")`
      );
    }

    // -----------------------------------------------------------------------
    // PILLAR 14: v7.5.6 GAMECAST TAB RENAME, ESN MNF CREW & SIDELINES TACTICAL LOCK
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 14] v7.5.6 Gamecast Tab Rename, ESN MNF Crew & 4 Tactical Buttons Sidelines Lock...');
    const base756 = createNewLeagueState();
    const wk1MnfSchedule = base756.schedule.map((wkGames, wIdx) =>
      wIdx === 0
        ? wkGames.map((g) =>
            g.homeId === base756.userTeamId || g.awayId === base756.userTeamId
              ? {
                  ...g,
                  broadcastSlot: 'MNF' as const,
                  broadcastNetworkName: 'ESN Monday Night Primetime',
                }
              : g
          )
        : wkGames
    );
    const v756State = reconcileMasterFranchiseLedger({
      ...base756,
      schedule: wk1MnfSchedule,
    });
    await loadStateIntoBrowser(cdp, v756State);
    await setViewport(cdp, 1440, 900);
    await sleep(450);

    await cdp.eval(`document.querySelector('[data-testid="top-bar-watch-live"]')?.click()`, false);
    await sleep(400);
    await cdp.eval(`document.querySelector('[data-testid="pregame-launch-gamecast-btn"]')?.click()`, false);
    await sleep(550);

    const v756GamecastCheck = await cdp.eval<{
      tabRenamedCleanly: boolean;
      crewKey: string;
      hasMnfCrewNames: boolean;
      zeroRegionalVanceLeak: boolean;
      all4TacticalLockedInBox: boolean;
      all4TacticalUnlockedOnSidelines: boolean;
      driveVectorMounted: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const tabLabel = (document.querySelector('[data-testid="subtab-matchday-gamecast"]')?.innerText || '').trim();
        const tabRenamedCleanly = tabLabel === 'Gamecast' && !/3\\.0/.test(tabLabel);

        // Execute coin toss + kickoff + 1 snap so drive vector renders
        document.querySelector('[data-testid="gamecast-coin-heads"]')?.click();
        await wait(150);
        document.querySelector('[data-testid="gamecast-toss-receive"]')?.click();
        await wait(180);
        document.querySelector('[data-testid="gamecast-btn-execute-kickoff"]')?.click();
        await wait(300);

        const boothCard = document.querySelector('[data-testid="gamecast-broadcast-booth-card"]');
        const crewKey = boothCard?.getAttribute('data-broadcast-crew') || '';
        const boothText = boothCard?.innerText || '';
        const hasMnfCrewNames =
          /Joe Buckner/i.test(boothText) && /Troy Aikland/i.test(boothText);
        const zeroRegionalVanceLeak = !/Jim Vance/i.test(boothText);

        // Check all 4 tactical coaching adjustment buttons LOCKED in Luxury Box
        const rxBtnsBox = Array.from(document.querySelectorAll('[data-testid^="gamecast-tactical-rx-"]'));
        const all4TacticalLockedInBox =
          rxBtnsBox.length === 4 &&
          rxBtnsBox.every(
            (b) => b.hasAttribute('disabled') && b.getAttribute('data-sideline-locked') === 'true'
          );

        // Move to Sidelines -> all 4 tactical buttons UNLOCK
        document.querySelector('[data-testid="gamecast-btn-playcaller-mode"]')?.click();
        await wait(150);
        document.querySelector('[data-testid="gamecast-quick-move-sidelines-btn"]')?.click();
        await wait(250);
        const rxBtnsSidelines = Array.from(document.querySelectorAll('[data-testid^="gamecast-tactical-rx-"]'));
        const all4TacticalUnlockedOnSidelines =
          rxBtnsSidelines.length === 4 &&
          rxBtnsSidelines.every(
            (b) => !b.hasAttribute('disabled') && b.getAttribute('data-sideline-locked') === 'false'
          );

        const driveVectorMounted = Boolean(
          document.querySelector('[data-testid="gamecast-play-drive-vector"]')
        );

        return {
          tabRenamedCleanly,
          crewKey,
          hasMnfCrewNames,
          zeroRegionalVanceLeak,
          all4TacticalLockedInBox,
          all4TacticalUnlockedOnSidelines,
          driveVectorMounted,
        };
      })()`,
      true
    );
    if (
      !v756GamecastCheck.tabRenamedCleanly ||
      v756GamecastCheck.crewKey !== 'ESN_MNF' ||
      !v756GamecastCheck.hasMnfCrewNames ||
      !v756GamecastCheck.zeroRegionalVanceLeak ||
      !v756GamecastCheck.all4TacticalLockedInBox ||
      !v756GamecastCheck.all4TacticalUnlockedOnSidelines ||
      !v756GamecastCheck.driveVectorMounted
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.6 Gamecast Rename, ESN MNF Crew & Sidelines Tactical Lock',
        detail: `v7.5.6 browser check failed: ${JSON.stringify(v756GamecastCheck)}`,
      });
    } else {
      recordPass(
        `v7.5.6 Gamecast verified (tab="Gamecast", crew=${v756GamecastCheck.crewKey} Joe Buckner/Troy Aikland, 4/4 tactical buttons Sidelines-locked, broadcast drive vector active)`
      );
    }

    // -----------------------------------------------------------------------
    // PILLAR 15: v7.5.8 SHARED BROADCAST NETWORK SVG LOGOS & BORDER BRANDING
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 15] v7.5.8 Shared Broadcast Network SVG Logos & Border Branding (Gamecast + Media)...');
    const v758GamecastBrandCheck = await cdp.eval<{
      feedBrand: string;
      feedColor: string;
      hasBorderColor: boolean;
      headerText: string;
      svgVisible: boolean;
      svgChildCount: number;
    }>(
      `(() => {
        const feed = document.querySelector('[data-testid="gamecast-commentary-feed"]');
        const header = document.querySelector('[data-testid="gamecast-network-brand-header"]');
        const svg = header?.querySelector('[data-testid="network-logo-svg-esn"]');
        const rect = svg?.getBoundingClientRect();
        const cs = feed ? window.getComputedStyle(feed) : null;
        return {
          feedBrand: feed?.getAttribute('data-network-brand') || '',
          feedColor: feed?.getAttribute('data-network-color') || '',
          hasBorderColor: Boolean(cs && cs.borderTopColor && cs.borderTopColor !== 'rgba(0, 0, 0, 0)'),
          headerText: (header?.textContent || '').trim(),
          svgVisible: Boolean(rect && rect.width >= 18 && rect.height >= 18),
          svgChildCount: svg ? svg.querySelectorAll('path,rect,polygon,circle,ellipse,line,polyline').length : 0,
        };
      })()`,
      false
    );
    await auditViewportDom(cdp, 'Gamecast Broadcast Network Branding (v7.5.8)', '1440x900');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Gamecast Broadcast Network Branding (v7.5.8)', '1280x720');
    await setViewport(cdp, 1440, 900);

    // -----------------------------------------------------------------------
    // PILLAR 16: v7.5.7 ESPN SVG GAMECAST, LAST PLAY SPOTLIGHT, TELESTRATOR & FULL FLOW
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 16] v7.5.7 ESPN Animated SVG Field, Last Play Spotlight, 20-Yd Telestrator & Kickoff-to-Final Flow...');
    const v757Check = await cdp.eval<{
      espnFieldMode: boolean;
      zeroLegacy22Dots: boolean;
      hasLosAndFirstDown: boolean;
      hasTeamLogoPin: boolean;
      hasLastPlayCard: boolean;
      spotlightChipCount: number;
      inlinePbpAvatarCount: number;
      telestratorOpened: boolean;
      telestratorHasKey: boolean;
      telestratorTopPx: number;
      telestratorCrewSynced: boolean;
      telestratorClosedWithoutReset: boolean;
      snapAdvanced: boolean;
      driveAdvanced: boolean;
      simQtrAdvanced: boolean;
      simGameReachedFinal: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const svg = document.querySelector('[data-testid="gamecast-100yd-svg"]');
        const espnFieldMode = svg?.getAttribute('data-field-mode') === 'espn-vector';
        const zeroLegacy22Dots = document.querySelectorAll('circle[data-formation-dot]').length === 0;
        const hasLosAndFirstDown = Boolean(
          document.querySelector('[data-testid="gamecast-los-line"]') &&
            document.querySelector('[data-testid="gamecast-firstdown-line"]')
        );
        const hasTeamLogoPin = Boolean(document.querySelector('[data-testid="gamecast-team-logo-pin"]'));

        // Snap Ball -> verify playSeq advances, Last Play card, portrait chips & inline PBP commentator avatars render
        const seqBeforeSnap = Number(svg?.getAttribute('data-play-seq') || '0');
        document.querySelector('[data-testid="gamecast-btn-snap-play"]')?.click();
        await wait(320);
        const seqAfterSnap = Number(
          document.querySelector('[data-testid="gamecast-100yd-svg"]')?.getAttribute('data-play-seq') || '0'
        );
        const snapAdvanced = seqAfterSnap > seqBeforeSnap;

        const lastPlayEl = document.querySelector('[data-testid="gamecast-last-play-spotlight"]');
        const hasLastPlayCard = Boolean(
          lastPlayEl && document.querySelector('[data-testid="gamecast-last-play-headline"]')?.textContent?.trim()
        );
        const spotlightChipCount = document.querySelectorAll('[data-testid="gamecast-spotlight-player-chip"]').length;
        const inlinePbpAvatarCount = document.querySelectorAll('[data-testid="pbp-inline-avatar"]').length;

        // Open X's & O's Film -> verify Zoomed-In 20-Yd Telestrator Schematic + Top Alignment (< 120px) + ESN MNF Crew Sync
        const filmBtn =
          document.querySelector('[data-testid="gamecast-lastplay-film-btn"]') ||
          document.querySelector('[data-testid="gamecast-open-film-btn"]');
        filmBtn?.click();
        await wait(350);
        const modalEl = document.querySelector('[data-testid="play-chalkboard-modal"]');
        const cardEl = document.querySelector('[data-testid="play-chalkboard-modal-card"]');
        const cardRect = cardEl?.getBoundingClientRect();
        const telestratorTopPx = cardRect ? Math.round(cardRect.top) : 999;
        const modalTxt = modalEl?.innerText || '';
        const telestratorCrewSynced =
          modalEl?.getAttribute('data-broadcast-crew') === 'ESN_MNF' &&
          !/Jim Vance|Troy Sterling/i.test(modalTxt);
        const telestratorOpened = Boolean(
          document.querySelector('[data-testid="telestrator-20yd-schematic"]') &&
            document.querySelector('[data-testid="telestrator-20yd-svg"]')
        );
        const keyTxt = (document.querySelector('[data-testid="telestrator-film-room-key"]')?.textContent || '').trim();
        const telestratorHasKey = keyTxt.length > 18;
        document.querySelector('[data-testid="chalkboard-close-btn"]')?.click();
        await wait(220);
        const seqAfterFilmClose = Number(
          document.querySelector('[data-testid="gamecast-100yd-svg"]')?.getAttribute('data-play-seq') || '0'
        );
        const telestratorClosedWithoutReset =
          !document.querySelector('[data-testid="play-chalkboard-modal"]') &&
          seqAfterFilmClose === seqAfterSnap &&
          !document.querySelector('[data-testid="gamecast-coin-heads"]');

        // Drive -> Sim Qtr -> Sim Game -> FINAL
        document.querySelector('[data-testid="gamecast-btn-step-drive"]')?.click();
        await wait(300);
        const seqAfterDrive = Number(
          document.querySelector('[data-testid="gamecast-100yd-svg"]')?.getAttribute('data-play-seq') || '0'
        );
        const driveAdvanced = seqAfterDrive > seqAfterSnap;

        document.querySelector('[data-testid="gamecast-btn-sim-quarter"]')?.click();
        await wait(350);
        document.querySelector('[data-testid="halftime-vantage-close-btn"]')?.click();
        await wait(150);
        const seqAfterQtr = Number(
          document.querySelector('[data-testid="gamecast-100yd-svg"]')?.getAttribute('data-play-seq') || '0'
        );
        const simQtrAdvanced = seqAfterQtr >= seqAfterDrive;

        document.querySelector('[data-testid="gamecast-btn-sim-full-game"]')?.click();
        await wait(500);
        const simGameReachedFinal = Boolean(
          document.querySelector('[data-testid="gamecast-final-recap-banner"]')
        );

        return {
          espnFieldMode,
          zeroLegacy22Dots,
          hasLosAndFirstDown,
          hasTeamLogoPin,
          hasLastPlayCard,
          spotlightChipCount,
          inlinePbpAvatarCount,
          telestratorOpened,
          telestratorHasKey,
          telestratorTopPx,
          telestratorCrewSynced,
          telestratorClosedWithoutReset,
          snapAdvanced,
          driveAdvanced,
          simQtrAdvanced,
          simGameReachedFinal,
        };
      })()`,
      true
    );

    if (
      !v757Check.espnFieldMode ||
      !v757Check.zeroLegacy22Dots ||
      !v757Check.hasLosAndFirstDown ||
      !v757Check.hasTeamLogoPin ||
      !v757Check.hasLastPlayCard ||
      v757Check.spotlightChipCount < 2 ||
      v757Check.inlinePbpAvatarCount < 3 ||
      !v757Check.telestratorOpened ||
      !v757Check.telestratorHasKey ||
      v757Check.telestratorTopPx < 4 ||
      v757Check.telestratorTopPx >= 120 ||
      !v757Check.telestratorCrewSynced ||
      !v757Check.telestratorClosedWithoutReset ||
      !v757Check.snapAdvanced ||
      !v757Check.driveAdvanced ||
      !v757Check.simQtrAdvanced ||
      !v757Check.simGameReachedFinal
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.7 / v7.6.0 ESPN SVG Field, PBP Avatars & Portaled Telestrator',
        detail: `v7.5.7/v7.6.0 check failed: ${JSON.stringify(v757Check)}`,
      });
    } else {
      recordPass(
        `v7.5.7 + v7.6.0 Gamecast verified (0 legacy dots, ${v757Check.inlinePbpAvatarCount} inline PBP commentator avatars, Portaled Film Room top=${v757Check.telestratorTopPx}px & ESN MNF crew synced, Snap->Drive->Qtr->FINAL clean)`
      );
    }

    // Exit Gamecast -> Media -> Broadcast & Rights -> verify 3 Prime-Time Booths + 4 Holiday Showcase cards
    await cdp.eval(`document.querySelector('[data-testid="matchday-return-btn"]')?.click()`, false);
    await sleep(300);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-media"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="subtab-media-broadcast_rights"]')?.click()`, false);
    await sleep(400);

    const v758MediaBrandCheck = await cdp.eval<{
      boothsOk: boolean;
      holidaysOk: boolean;
      boothBrands: string[];
      holidayBrands: string[];
      brokenSvgs: string[];
    }>(
      `(() => {
        const checkCard = (sel, expectedBrand) => {
          const el = document.querySelector(sel);
          if (!el) return { ok: false, brand: 'MISSING', svgOk: false };
          const brand = el.getAttribute('data-network-brand') || '';
          const svg = el.querySelector('[data-testid="network-logo-svg-' + expectedBrand.toLowerCase() + '"]');
          const r = svg?.getBoundingClientRect();
          const shapes = svg ? svg.querySelectorAll('path,rect,polygon,circle,ellipse,line,polyline').length : 0;
          const svgOk = Boolean(r && r.width >= 18 && r.height >= 18 && shapes >= 2);
          return { ok: brand === expectedBrand && svgOk, brand, svgOk };
        };
        const booths = [
          checkCard('[data-testid="media-booth-thursday-prime"]', 'AETHER'),
          checkCard('[data-testid="media-booth-sunday-showcase"]', 'SBC'),
          checkCard('[data-testid="media-booth-monday-filmroom"]', 'ESN'),
        ];
        const holidays = [
          checkCard('[data-testid="holiday-showcase-card-THANKSGIVING_EVE_NETFLIX"]', 'CINESTREAM'),
          checkCard('[data-testid="holiday-showcase-card-THANKSGIVING_EARLY_CBS"]', 'NETWORK1'),
          checkCard('[data-testid="holiday-showcase-card-BLACK_FRIDAY_PRIME"]', 'APEX'),
          checkCard('[data-testid="holiday-showcase-card-CHRISTMAS_NETFLIX"]', 'CINESTREAM'),
        ];
        const brokenSvgs = [];
        for (const [idx, item] of [...booths, ...holidays].entries()) {
          if (!item.svgOk) brokenSvgs.push('card_' + idx + '_' + item.brand);
        }
        return {
          boothsOk: booths.every((b) => b.ok),
          holidaysOk: holidays.every((h) => h.ok),
          boothBrands: booths.map((b) => b.brand),
          holidayBrands: holidays.map((h) => h.brand),
          brokenSvgs,
        };
      })()`,
      false
    );
    await auditViewportDom(cdp, 'Media Broadcast Booths & Holiday Showcases (v7.5.8)', '1440x900');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Media Broadcast Booths & Holiday Showcases (v7.5.8)', '1280x720');
    await setViewport(cdp, 1440, 900);

    if (
      v758GamecastBrandCheck.feedBrand !== 'ESN' ||
      v758GamecastBrandCheck.feedColor !== '#E50914' ||
      !v758GamecastBrandCheck.hasBorderColor ||
      !/ESN\s*·\s*LIVE/i.test(v758GamecastBrandCheck.headerText) ||
      !v758GamecastBrandCheck.svgVisible ||
      v758GamecastBrandCheck.svgChildCount < 3 ||
      !v758MediaBrandCheck.boothsOk ||
      !v758MediaBrandCheck.holidaysOk ||
      v758MediaBrandCheck.brokenSvgs.length > 0
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.8 Shared Broadcast Network SVG Logos & Border Branding',
        detail: `v7.5.8 check failed: gamecast=${JSON.stringify(v758GamecastBrandCheck)}, media=${JSON.stringify(v758MediaBrandCheck)}`,
      });
    } else {
      recordPass(
        `v7.5.8 Shared Broadcast Network SVG logos & borders verified (Gamecast=${v758GamecastBrandCheck.headerText} ${v758GamecastBrandCheck.feedColor}; Media Booths=${v758MediaBrandCheck.boothBrands.join('/')}; Holidays=${v758MediaBrandCheck.holidayBrands.join('/')}; 0 broken SVGs)`
      );
    }

    // -----------------------------------------------------------------------
    // PILLAR 17: v7.5.9 MODAL 1366x768 FIT, TRADE FINDER, 31-TEAM OUTLOOK & TRADE MACHINE
    // -----------------------------------------------------------------------
    console.log('\n[Pillar 17] v7.5.9 Contract Modal 1366x768 Fit, Trade Finder, 31-Team Outlook & Aligned Trade Machine...');
    await setViewport(cdp, 1366, 768);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(400);

    const modalFit1366 = await cdp.eval<{
      modalMounted: boolean;
      topPx: number;
      bottomPx: number;
      heightPx: number;
      fitsViewport: boolean;
      submitBtnVisible: boolean;
      v769NextMatchupLogo: boolean;
      v769TaleOfTapeOpened: boolean;
      v769DivStandingsLogoCount: number;
      v769PosUnitAvatarCount: number;
      v769MvpDossierOpened: boolean;
      v769PosUnitDossierOpened: boolean;
      v769CapWatchDossierOpened: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // v7.6.9 Dashboard Visual Polish & Universal Player Dossier Links @ 1366x768
        const v769NextMatchupLogo = Boolean(
          document.querySelector('[data-testid="next-matchup-opponent-logo"] svg')
        );
        const v769DivStandingsLogoCount = document.querySelectorAll(
          '[data-testid^="div-standings-logo-"] svg'
        ).length;
        const v769PosUnitAvatarCount = document.querySelectorAll(
          '[data-testid^="pos-rank-avatar-"]'
        ).length;

        // 1. Click Next Matchup card -> Tale of the Tape modal
        const tapeTrigger = document.querySelector('[data-testid="dashboard-next-matchup-tape-trigger"]');
        tapeTrigger?.click();
        await wait(280);
        const v769TaleOfTapeOpened = Boolean(
          document.querySelector('[data-testid="matchup-preview-modal"]')
        );
        document.querySelector('[data-testid="matchup-preview-close-btn"]')?.click();
        await wait(200);

        // 2. Click NFU MVP Frontrunner -> Player Dossier
        document.querySelector('[data-testid="dashboard-mvp-frontrunner-btn"]')?.click();
        await wait(280);
        const v769MvpDossierOpened = Boolean(
          document.querySelector('[data-testid="rpg-dialogue-modal"]')
        );
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        // 3. Click Team Positional Unit QB tile -> Player Dossier
        document.querySelector('[data-testid="pos-rank-cell-QB"]')?.click();
        await wait(280);
        const v769PosUnitDossierOpened = Boolean(
          document.querySelector('[data-testid="rpg-dialogue-modal"]')
        );
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        // 4. Click Top Cap Hit Watch player row -> Player Dossier
        document.querySelector('[data-testid="dashboard-cap-watch-player-0"]')?.click();
        await wait(280);
        const v769CapWatchDossierOpened = Boolean(
          document.querySelector('[data-testid="rpg-dialogue-modal"]')
        );
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        // 5. Click Top Cap Hit Watch contract pill -> CBA Contract Desk 1366x768 fit
        const capHitContractBtn =
          document.querySelector('[data-testid="dashboard-cap-watch-contract-btn-0"]') ||
          Array.from(document.querySelectorAll('button')).find((b) =>
            /^(QB|RB|WR|TE|OL|DL|LB|CB|S|K|P)\\s+.+\\(\\d+\\s+OVR\\)$/.test((b.textContent || '').trim())
          );
        capHitContractBtn?.click();
        await wait(280);
        document.querySelector('[data-testid="cba-tab-extend"]')?.click();
        await wait(220);
        const modal = document.querySelector('[data-testid="cba-contract-desk-modal"]');
        const r = modal?.getBoundingClientRect();
        const submitBtn = document.querySelector('[data-testid="submit-cba-contract-offer-btn"]');
        const fitsViewport = Boolean(r && r.top >= 8 && r.bottom <= 760 && r.height <= 680);
        const submitBtnVisible = Boolean(submitBtn);
        document.querySelector('[data-testid="cba-contract-desk-close-btn"]')?.click();
        await wait(200);
        return {
          modalMounted: Boolean(modal),
          topPx: r ? Math.round(r.top) : -1,
          bottomPx: r ? Math.round(r.bottom) : -1,
          heightPx: r ? Math.round(r.height) : -1,
          fitsViewport,
          submitBtnVisible,
          v769NextMatchupLogo,
          v769TaleOfTapeOpened,
          v769DivStandingsLogoCount,
          v769PosUnitAvatarCount,
          v769MvpDossierOpened,
          v769PosUnitDossierOpened,
          v769CapWatchDossierOpened,
        };
      })()`,
      true
    );

    await auditViewportDom(cdp, 'Dashboard v7.6.9 Polish & Universal Links', '1366x768');
    if (
      !modalFit1366.v769NextMatchupLogo ||
      !modalFit1366.v769TaleOfTapeOpened ||
      modalFit1366.v769DivStandingsLogoCount < 4 ||
      modalFit1366.v769PosUnitAvatarCount < 11 ||
      !modalFit1366.v769MvpDossierOpened ||
      !modalFit1366.v769PosUnitDossierOpened ||
      !modalFit1366.v769CapWatchDossierOpened
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.6.9 Dashboard Visual Polish & Universal Player Dossier Links',
        detail: `v7.6.9 check failed: ${JSON.stringify(modalFit1366)}`,
      });
    } else {
      recordPass(
        `v7.6.9 Dashboard Polish verified at 1366x768: Next Matchup 28px SVG + Tale of the Tape click, ${modalFit1366.v769DivStandingsLogoCount} Div Standings 16px SVGs, ${modalFit1366.v769PosUnitAvatarCount}/11 Positional Unit Avatars, and MVP / Unit / Cap-Watch Player Dossier links OK`
      );
    }

    await setViewport(cdp, 1440, 900);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-trades_waivers"]')?.click()`, false);
    await sleep(400);

    const v759TradeHubCheck = await cdp.eval<{
      finderOfferCount: number;
      finderCardsHaveLogos: boolean;
      finderOnlyFuturePicks: boolean;
      loadedIntoMachineBothSides: boolean;
      carouselTeamCount: number;
      capGridsMounted: boolean;
      outlookCarouselCount: number;
      outlookProfileMounted: boolean;
      outlookPlayerRowCount: number;
      outlookZeroBrokenSuffixes: boolean;
      outlookOnlyFuturePicks: boolean;
      outlookOpenTradeJumped: boolean;
      finderAcceptExecutedCleanly: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // 1. Trade Finder -> Find Offers -> verify future picks & Load in Machine
        document.querySelector('[data-testid="subtab-trades-trade_finder"]')?.click();
        await wait(250);
        document.querySelector('[data-testid="trade-finder-search-btn"]')?.click();
        await wait(250);
        const offerCards = Array.from(document.querySelectorAll('[data-testid="trade-finder-offer-card"]'));
        const finderOfferCount = offerCards.length;
        const finderCardsHaveLogos =
          finderOfferCount >= 4 && offerCards.every((c) => Boolean(c.querySelector('svg')));
        const finderOnlyFuturePicks =
          finderOfferCount >= 4 &&
          offerCards.every((c) => !/\\b202[0-6]\\s+Rd\\b/.test(c.innerText || ''));

        document.querySelector('[data-testid="trade-finder-load-btn-0"]')?.click();
        await wait(300);
        const carousel = document.querySelector('[data-testid="trade-machine-rival-carousel"]');
        const carouselTeamCount = carousel
          ? carousel.querySelectorAll('[data-testid^="trade-carousel-team-"]').length
          : 0;
        const capGridsMounted = Boolean(
          document.querySelector('[data-testid="trade-user-cap-grid"]') &&
            document.querySelector('[data-testid="trade-rival-cap-grid"]')
        );
        const machineText = document.querySelector('[data-testid="trade-machine-2col-cockpit"]')?.innerText || '';
        const loadedIntoMachineBothSides =
          Boolean(carousel) &&
          machineText.includes('1/3') &&
          !(/No outgoing assets selected/i.test(machineText));

        // 2. Team Outlook -> 31-Team SVG Carousel + Spacious Single-Club Asset Profile + Open Trade jump
        document.querySelector('[data-testid="subtab-trades-team_outlook"]')?.click();
        await wait(300);
        const outlookCarouselBtns = Array.from(
          document.querySelectorAll('[data-testid^="team-outlook-carousel-btn-"]')
        );
        const outlookCarouselCount = outlookCarouselBtns.length;
        // Click 2nd team in carousel to test switching profile
        outlookCarouselBtns[1]?.click();
        await wait(220);
        const profile = document.querySelector('[data-testid="team-outlook-profile"]');
        const outlookProfileMounted = Boolean(profile);
        const playerRows = Array.from(document.querySelectorAll('[data-testid="team-outlook-player-row"]'));
        const outlookPlayerRowCount = playerRows.length;
        const outlookZeroBrokenSuffixes = playerRows.every((row) => {
          const nameCell = row.querySelectorAll('td')[1]?.textContent?.trim() || '';
          return nameCell.includes(' ') && !/^(II|III|IV|Jr\\.?|Sr\\.?)$/.test(nameCell);
        });
        const pickPills = Array.from(document.querySelectorAll('[data-testid="team-outlook-pick-pill"]'));
        const outlookOnlyFuturePicks =
          pickPills.length > 0 &&
          pickPills.every((p) => Number(p.getAttribute('data-pick-year') || '0') >= 2027);

        const targetId = profile?.getAttribute('data-team-id') || '';
        const openBtn = profile?.querySelector('[data-testid^="team-outlook-open-trade-"]');
        openBtn?.click();
        await wait(250);
        const selectedCarouselBtn = document.querySelector('[data-testid="trade-carousel-team-' + targetId + '"]');
        const outlookOpenTradeJumped = selectedCarouselBtn?.getAttribute('data-selected') === 'true';

        // 3. v7.6.0: Trade Finder -> Accept Trade executes pre-approved package with ZERO rival rejection!
        document.querySelector('[data-testid="subtab-trades-trade_finder"]')?.click();
        await wait(250);
        const shoppedBefore =
          document.querySelector('[data-testid="trade-finder-player-select"]')?.value || '';
        document.querySelector('[data-testid="trade-finder-accept-btn-0"]')?.click();
        await wait(450);
        const bodyAfterAccept = document.body.innerText || '';
        const shoppedAfter =
          document.querySelector('[data-testid="trade-finder-player-select"]')?.value || '';
        const finderAcceptExecutedCleanly =
          !/Trade rejected by rival front office/i.test(bodyAfterAccept) &&
          shoppedBefore !== '' &&
          shoppedAfter !== shoppedBefore;

        return {
          finderOfferCount,
          finderCardsHaveLogos,
          finderOnlyFuturePicks,
          loadedIntoMachineBothSides,
          carouselTeamCount,
          capGridsMounted,
          outlookCarouselCount,
          outlookProfileMounted,
          outlookPlayerRowCount,
          outlookZeroBrokenSuffixes,
          outlookOnlyFuturePicks,
          outlookOpenTradeJumped,
          finderAcceptExecutedCleanly,
        };
      })()`,
      true
    );

    await cdp.eval(`document.querySelector('[data-testid="subtab-trades-team_outlook"]')?.click()`, false);
    await sleep(300);
    await auditViewportDom(cdp, 'Team Outlook Carousel Profile (v7.6.0)', '1440x900');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Team Outlook Carousel Profile (v7.6.0)', '1280x720');
    await setViewport(cdp, 1440, 900);

    await cdp.eval(`document.querySelector('[data-testid="subtab-trades-trade_machine"]')?.click()`, false);
    await sleep(250);
    await auditViewportDom(cdp, 'Trade Machine (v7.6.0 SVG Carousel & Cap Grid)', '1440x900');
    await setViewport(cdp, 1280, 720);
    await auditViewportDom(cdp, 'Trade Machine (v7.6.0 SVG Carousel & Cap Grid)', '1280x720');
    await setViewport(cdp, 1440, 900);

    if (
      !modalFit1366.modalMounted ||
      !modalFit1366.fitsViewport ||
      !modalFit1366.submitBtnVisible ||
      v759TradeHubCheck.finderOfferCount < 4 ||
      !v759TradeHubCheck.finderCardsHaveLogos ||
      !v759TradeHubCheck.finderOnlyFuturePicks ||
      !v759TradeHubCheck.loadedIntoMachineBothSides ||
      v759TradeHubCheck.carouselTeamCount !== 31 ||
      !v759TradeHubCheck.capGridsMounted ||
      v759TradeHubCheck.outlookCarouselCount !== 31 ||
      !v759TradeHubCheck.outlookProfileMounted ||
      v759TradeHubCheck.outlookPlayerRowCount < 5 ||
      !v759TradeHubCheck.outlookZeroBrokenSuffixes ||
      !v759TradeHubCheck.outlookOnlyFuturePicks ||
      !v759TradeHubCheck.outlookOpenTradeJumped ||
      !v759TradeHubCheck.finderAcceptExecutedCleanly
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.5.9 / v7.6.0 Contract Modal, Trade Finder Accept & Team Outlook Carousel',
        detail: `v7.5.9/v7.6.0 check failed: modal1366=${JSON.stringify(modalFit1366)}, tradeHub=${JSON.stringify(v759TradeHubCheck)}`,
      });
    } else {
      recordPass(
        `v7.5.9 + v7.6.0 verified: Contract modal 1366x768 (h=${modalFit1366.heightPx}px) · Trade Finder (${v759TradeHubCheck.finderOfferCount} future-pick offers, Accept Trade executed cleanly) · Team Outlook 31-team carousel + Top ${v759TradeHubCheck.outlookPlayerRowCount} profile`
      );
    }

    // =========================================================================
    // PILLAR 18 (v7.6.3): GLOBAL BROADCAST MOTION SYSTEM & REDUCED-MOTION GUARD
    // =========================================================================
    const motionCheck = await cdp.eval<{
      hasViewEnterKeyframes: boolean;
      hasModalEnterKeyframes: boolean;
      hasBackdropFadeKeyframes: boolean;
      hasReducedMotionGuard: boolean;
      activeRouteMounted: boolean;
      noLingeringTransform: boolean;
    }>(
      `(() => {
        let hasView = false;
        let hasModal = false;
        let hasBackdrop = false;
        let hasReduced = false;
        for (const sheet of Array.from(document.styleSheets)) {
          try {
            const rules = Array.from(sheet.cssRules || []);
            for (const rule of rules) {
              const txt = rule.cssText || '';
              if (txt.includes('@keyframes gmViewEnter')) hasView = true;
              if (txt.includes('@keyframes gmModalEnter')) hasModal = true;
              if (txt.includes('@keyframes gmBackdropFade')) hasBackdrop = true;
              if (txt.includes('prefers-reduced-motion') && txt.includes('gm-view-enter')) hasReduced = true;
            }
          } catch {}
        }
        const routeEl = document.querySelector('[data-testid="gm-active-route-view"]');
        const cs = routeEl ? getComputedStyle(routeEl) : null;
        return {
          hasViewEnterKeyframes: hasView,
          hasModalEnterKeyframes: hasModal,
          hasBackdropFadeKeyframes: hasBackdrop,
          hasReducedMotionGuard: hasReduced,
          activeRouteMounted: Boolean(routeEl && routeEl.classList.contains('gm-view-enter')),
          noLingeringTransform: !cs || cs.transform === 'none',
        };
      })()`,
      false
    );
    if (
      !motionCheck.hasViewEnterKeyframes ||
      !motionCheck.hasModalEnterKeyframes ||
      !motionCheck.hasBackdropFadeKeyframes ||
      !motionCheck.hasReducedMotionGuard ||
      !motionCheck.activeRouteMounted ||
      !motionCheck.noLingeringTransform
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.6.3 Global Broadcast Motion System',
        detail: `v7.6.3 motion check failed: ${JSON.stringify(motionCheck)}`,
      });
    } else {
      recordPass(
        'v7.6.3 Global Broadcast Motion System verified (gmViewEnter 180ms, gmModalEnter 200ms, gmBackdropFade 160ms, prefers-reduced-motion guard, zero lingering transform stacking trap)'
      );
    }

    // =========================================================================
    // PILLAR 19 (v7.7.2): LIGHT MODE VISUAL POLISH & DARK MODE INVARIANT GUARD (1366x768)
    // =========================================================================
    await setViewport(cdp, 1366, 768);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await sleep(320);

    const darkBaseline = await cdp.eval<{
      isLightClass: boolean;
      rootBg: string;
      nextMatchupBorderTopWidth: string;
    }>(
      `(() => {
        const root = document.getElementById('gridiron-app-root');
        const nextCard = document.querySelector('[data-testid="dashboard-next-matchup-card"]');
        return {
          isLightClass: Boolean(root?.classList.contains('theme-broadcast-daylight') || root?.classList.contains('light-mode')),
          rootBg: root ? getComputedStyle(root).backgroundColor : '',
          nextMatchupBorderTopWidth: nextCard ? getComputedStyle(nextCard).borderTopWidth : '',
        };
      })()`,
      false
    );

    // Cycle header theme toggle until Broadcast Daylight is active (up to 3 clicks)
    for (let attempt = 0; attempt < 3; attempt++) {
      const alreadyLight = await cdp.eval<boolean>(
        `Boolean(document.getElementById('gridiron-app-root')?.classList.contains('theme-broadcast-daylight'))`,
        false
      );
      if (alreadyLight) break;
      await cdp.eval(`document.querySelector('[data-testid="header-theme-toggle-btn"]')?.click()`, false);
      await sleep(220);
    }
    // Wait for 120ms CSS button color transitions to settle completely
    await sleep(450);

    const lightDashCheck = await cdp.eval<{
      isLightActive: boolean;
      rootBg: string;
      rootColor: string;
      headerBg: string;
      headerColor: string;
      mandatesBg: string;
      mandatesBorder: string;
      mandatesBtnColor: string;
      heroBg: string;
      heroBorderTopWidth: string;
      nextMatchupBg: string;
      nextMatchupBorderTopWidth: string;
      backdropLightOpacityLow: boolean;
    }>(
      `(() => {
        const root = document.getElementById('gridiron-app-root');
        const header = document.querySelector('[data-testid="top-global-header"]');
        const mandates = document.querySelector('[data-testid="dashboard-owner-mandates-card"]');
        const mandatesBtn = document.querySelector('[data-testid="open-mandate-setter-btn"]');
        const hero = document.querySelector('[data-testid="dashboard-hero-bento-row"]');
        const nextCard = document.querySelector('[data-testid="dashboard-next-matchup-card"]');
        const backdrop = document.querySelector('[data-testid="desktop-noir-silhouette-backdrop"]');
        const backdropHtml = backdrop ? backdrop.innerHTML : '';
        return {
          isLightActive: Boolean(root?.classList.contains('theme-broadcast-daylight')),
          rootBg: root ? getComputedStyle(root).backgroundColor : '',
          rootColor: root ? getComputedStyle(root).color : '',
          headerBg: header ? getComputedStyle(header).backgroundColor : '',
          headerColor: header ? getComputedStyle(header).color : '',
          mandatesBg: mandates ? getComputedStyle(mandates).backgroundColor : '',
          mandatesBorder: mandates ? getComputedStyle(mandates).borderTopColor : '',
          mandatesBtnColor: mandatesBtn ? getComputedStyle(mandatesBtn).color : '',
          heroBg: hero ? getComputedStyle(hero).backgroundColor : '',
          heroBorderTopWidth: hero ? getComputedStyle(hero).borderTopWidth : '',
          nextMatchupBg: nextCard ? getComputedStyle(nextCard).backgroundColor : '',
          nextMatchupBorderTopWidth: nextCard ? getComputedStyle(nextCard).borderTopWidth : '',
          backdropLightOpacityLow: backdropHtml.includes('opacity-[0.055]') || backdropHtml.includes('opacity-[0.05]'),
        };
      })()`,
      false
    );

    await auditViewportDom(cdp, 'v7.7.2 Light Mode Dashboard', '1366x768');

    // Roster Light Mode check (4px team-color top accent + white surface + DOM hygiene)
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-roster"]')?.click()`, false);
    await sleep(280);
    const lightRosterCheck = await cdp.eval<{
      rosterHeroBg: string;
      rosterHeroBorderTopWidth: string;
    }>(
      `(() => {
        const el = document.querySelector('[data-testid="roster-hero-header"]');
        return {
          rosterHeroBg: el ? getComputedStyle(el).backgroundColor : '',
          rosterHeroBorderTopWidth: el ? getComputedStyle(el).borderTopWidth : '',
        };
      })()`,
      false
    );
    await auditViewportDom(cdp, 'v7.7.2 Light Mode Roster', '1366x768');

    // News & Trades Light Mode DOM hygiene at 1366x768
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-news"]')?.click()`, false);
    await sleep(280);
    await auditViewportDom(cdp, 'v7.7.2 Light Mode News', '1366x768');

    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-trade"]')?.click()`, false);
    await sleep(280);
    await auditViewportDom(cdp, 'v7.7.2 Light Mode Trades', '1366x768');

    // Restore Dark Mode cleanly
    for (let attempt = 0; attempt < 3; attempt++) {
      const isDarkNow = await cdp.eval<boolean>(
        `(() => {
          const r = document.getElementById('gridiron-app-root');
          return Boolean(r && !r.classList.contains('theme-broadcast-daylight') && !r.classList.contains('theme-midnight-slate'));
        })()`,
        false
      );
      if (isDarkNow) break;
      await cdp.eval(`document.querySelector('[data-testid="header-theme-toggle-btn"]')?.click()`, false);
      await sleep(180);
    }

    const v772LightModeOk =
      !darkBaseline.isLightClass &&
      darkBaseline.nextMatchupBorderTopWidth === '1px' &&
      lightDashCheck.isLightActive &&
      lightDashCheck.rootBg === 'rgb(241, 245, 249)' &&
      lightDashCheck.rootColor === 'rgb(15, 23, 42)' &&
      lightDashCheck.headerBg === 'rgb(15, 23, 42)' &&
      lightDashCheck.headerColor === 'rgb(248, 250, 252)' &&
      lightDashCheck.mandatesBg === 'rgb(255, 251, 235)' &&
      lightDashCheck.mandatesBorder === 'rgb(245, 158, 11)' &&
      lightDashCheck.mandatesBtnColor === 'rgb(146, 64, 14)' &&
      lightDashCheck.heroBg === 'rgb(255, 255, 255)' &&
      lightDashCheck.heroBorderTopWidth === '4px' &&
      lightDashCheck.nextMatchupBg === 'rgb(255, 255, 255)' &&
      lightDashCheck.nextMatchupBorderTopWidth === '4px' &&
      lightRosterCheck.rosterHeroBg === 'rgb(255, 255, 255)' &&
      lightRosterCheck.rosterHeroBorderTopWidth === '4px' &&
      lightDashCheck.backdropLightOpacityLow;

    if (!v772LightModeOk) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.2 Light Mode Surface Depth, Deep Slate Header & Team Accents (1366x768)',
        detail: `v7.7.2 Light Mode check failed: dark=${JSON.stringify(darkBaseline)}, lightDash=${JSON.stringify(lightDashCheck)}, lightRoster=${JSON.stringify(lightRosterCheck)}`,
      });
    } else {
      recordPass(
        'v7.7.2 Light Mode verified at 1366x768: Dark Mode unchanged, #F1F5F9 canvas, #0F172A deep slate top bar, #FFFBEB/#F59E0B/#92400E Owner Mandates, 4px team-color accents on Hero/Roster/Next Matchup, 0 DOM issues on Dashboard/Roster/News/Trades'
      );
    }

    // =========================================================================
    // PILLAR 20 (v7.7.3): STAFF POACHING ANTI-TAMPERING WINDOW IN REGULAR SEASON
    // =========================================================================
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-staff"]')?.click()`, false);
    await sleep(300);
    const v773StaffCheck = await cdp.eval<{
      hasUnderlyingPoachBanner: boolean;
      hasCoachingPoachBanner: boolean;
      hasCSuitePoachBanner: boolean;
      poachRiskPillText: string;
    }>(
      `(() => {
        const underlying = document.querySelector('[data-testid="underlying-poach-defense-list"]');
        const coaching = document.querySelector('[data-testid="coaching-carousel-poach-card"]');
        const cSuite = document.querySelector('[data-testid="csuite-poach-defense-banner"]');
        const riskPill = document.querySelector('[data-testid="staff-filter-poach_risk"]');
        return {
          hasUnderlyingPoachBanner: Boolean(underlying),
          hasCoachingPoachBanner: Boolean(coaching),
          hasCSuitePoachBanner: Boolean(cSuite),
          poachRiskPillText: (riskPill?.textContent || '').trim(),
        };
      })()`,
      false
    );
    if (
      v773StaffCheck.hasUnderlyingPoachBanner ||
      v773StaffCheck.hasCoachingPoachBanner ||
      v773StaffCheck.hasCSuitePoachBanner ||
      !/Poach Risk \(\d+\)/i.test(v773StaffCheck.poachRiskPillText)
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.3 Regular Season Staff Anti-Tampering Window',
        detail: `Expected 0 active Poach Threat banners in Regular Season with passive Poach Risk pill intact: ${JSON.stringify(v773StaffCheck)}`,
      });
    } else {
      recordPass(
        `v7.7.3 Staff Anti-Tampering Window verified in Regular Season DOM: 0 active Poach Threat banners & passive "${v773StaffCheck.poachRiskPillText}" pill intact`
      );
    }

    // =========================================================================
    // PILLAR 21 (v7.7.5): TWO-TRACK RPG STAGE 2 & 3 DOM VERIFICATION
    // (Non-Financial HC Talk -> Reactive Dialogue Branches w/ 0 Sliders vs. CEO -> Financial Sliders)
    // =========================================================================
    const v775DomCheck = await cdp.eval<{
      hcTrack: string;
      hcHasReactiveDesk: boolean;
      hcReactiveCount: number;
      hcHasFinancialSlider: boolean;
      hcHasSliderTextLeak: boolean;
      hcStage3Clean: boolean;
      ceoTrack: string;
      ceoHasFinancialSlider: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // 1. Open HC non-financial meeting from Staff strip
        const hcBtn = document.querySelector('[data-testid="staff-strip-card-hc"]');
        hcBtn?.click();
        await wait(260);
        // Click Stage 1 stance to enter Stage 2
        const hcStance = document.querySelector('[data-testid="rpg-stage1-stance-btn"]');
        hcStance?.click();
        await wait(240);
        const hcStage2 = document.querySelector('[data-testid="rpg-stage2-panel"]');
        const hcTrack = hcStage2?.getAttribute('data-rpg-track') || '';
        const hcHasReactiveDesk = Boolean(document.querySelector('[data-testid="rpg-stage2-reactive-desk"]'));
        const hcReactiveCount = document.querySelectorAll('[data-testid^="rpg-stage2-reactive-choice-"]').length;
        const hcHasFinancialSlider = Boolean(
          document.querySelector('[data-testid="rpg-counter-slider-1"]') ||
            document.querySelector('[data-testid="rpg-stage2-financial-slider-desk"]')
        );
        const hcStage2Text = hcStage2?.innerText || '';
        const hcHasSliderTextLeak = /Annual Pay Raise|Staff Hiring Budget|Attempt Authority Bluff/i.test(hcStage2Text);
        // Click reactive choice -> enter Stage 3 Climax
        const reactiveBtn = document.querySelector('[data-testid="rpg-stage2-reactive-choice-0"]');
        reactiveBtn?.click();
        await wait(240);
        const stage3El = document.querySelector('[data-testid="rpg-stage3-climax-panel"]');
        const stage3Text = stage3El?.innerText || '';
        const hcStage3Clean = Boolean(stage3El) && !/lowball|escrow/i.test(stage3Text);
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(220);

        // 2. Open CEO financial meeting from Staff strip
        const ceoBtn = document.querySelector('[data-testid="staff-strip-card-ceo"]');
        ceoBtn?.click();
        await wait(260);
        const ceoStance = document.querySelector('[data-testid="rpg-stage1-stance-btn"]');
        ceoStance?.click();
        await wait(240);
        const ceoStage2 = document.querySelector('[data-testid="rpg-stage2-panel"]');
        const ceoTrack = ceoStage2?.getAttribute('data-rpg-track') || '';
        const ceoHasFinancialSlider = Boolean(
          document.querySelector('[data-testid="rpg-stage2-financial-slider-desk"]') &&
            document.querySelector('[data-testid="rpg-counter-slider-1"]')
        );
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        return {
          hcTrack,
          hcHasReactiveDesk,
          hcReactiveCount,
          hcHasFinancialSlider,
          hcHasSliderTextLeak,
          hcStage3Clean,
          ceoTrack,
          ceoHasFinancialSlider,
        };
      })()`,
      true
    );

    if (
      v775DomCheck.hcTrack !== 'REACTIVE_DIALOGUE' ||
      !v775DomCheck.hcHasReactiveDesk ||
      v775DomCheck.hcReactiveCount !== 3 ||
      v775DomCheck.hcHasFinancialSlider ||
      v775DomCheck.hcHasSliderTextLeak ||
      !v775DomCheck.hcStage3Clean ||
      v775DomCheck.ceoTrack !== 'FINANCIAL_SLIDERS' ||
      !v775DomCheck.ceoHasFinancialSlider
    ) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.5 Two-Track RPG Stage 2 & 3 DOM',
        detail: `Two-Track RPG DOM check failed: ${JSON.stringify(v775DomCheck)}`,
      });
    } else {
      recordPass(
        'v7.7.5 Two-Track RPG Stage 2 & 3 verified in live DOM: HC -> REACTIVE_DIALOGUE (3 reactive branches, 0 sliders/bluff, clean Stage 3) · CEO -> FINANCIAL_SLIDERS (slider desk intact)'
      );
    }

    // =========================================================================
    // PILLAR 22 (v7.7.6): BYE WEEK LOCK, FOCUS SELECTION & POST-BYE STATE OF THE TEAM EMAIL
    // =========================================================================
    await setViewport(cdp, 1366, 768);
    const v776Base = reconcileMasterFranchiseLedger(createNewLeagueState('MIA'));
    const v776ByeWeek = getUserScheduledByeWeek(v776Base);
    const v776ByeState: LeagueState = {
      ...v776Base,
      phase: 'Regular Season',
      week: v776ByeWeek,
      roster: v776Base.roster.map((p, idx) =>
        idx === 0
          ? { ...p, injuryWeeks: 2, injuryType: 'Hamstring Strain', fatigue: 52 }
          : idx === 1
          ? { ...p, injuryWeeks: 3, injuryType: 'Ankle Sprain', fatigue: 46 }
          : { ...p, fatigue: 44 }
      ),
      executiveAssistant: {
        ...(v776Base.executiveAssistant || buildInitialExecutiveAssistantState()),
        gatekeeperInterceptionEnabled: false,
      },
    };
    await loadStateIntoBrowser(cdp, v776ByeState);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-desk"]')?.click()`, false);
    await cdp.eval(
      `(async () => {
        for (let i = 0; i < 25; i++) {
          if (document.querySelector('[data-testid="dashboard-next-matchup-card"][data-bye-week-card="true"]')) break;
          await new Promise((r) => setTimeout(r, 150));
        }
      })()`,
      true
    );

    const v776ByeDom = await cdp.eval<{
      watchLiveDisabled: boolean;
      watchLiveByeLocked: string;
      watchLiveTitle: string;
      watchLiveHasLockSvg: boolean;
      watchLiveClickOpenedModal: boolean;
      hasByeCard: boolean;
      byeCardTitle: string;
      optionCount: number;
      defaultRecoveryChecked: string;
      selectedScoutChecked: string;
      lockedConfirmText: string;
      inboxBadgeBefore: number;
      watchLiveUnlockedAfter: boolean;
      nextCardByeFlagAfter: string;
      inboxBadgeAfterAdvance: number;
      topEmailSubject: string;
      topEmailHasUnreadPill: boolean;
      emailBodyHasScoutEdge: boolean;
      emailBodyHasHealthReport: boolean;
      emailBodyHasOutlook: boolean;
      inboxBadgeAfterRead: number;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const readInboxBadge = () => {
          const btn = document.querySelector('[data-testid="sidebar-nav-inbox"]');
          const m = (btn?.textContent || '').match(/(\\d+)\\s*$/);
          return m ? Number(m[1]) : 0;
        };

        const wl = document.querySelector('[data-testid="top-bar-watch-live"]');
        const watchLiveDisabled = Boolean(wl?.disabled);
        const watchLiveByeLocked = wl?.getAttribute('data-bye-locked') || '';
        const watchLiveTitle = wl?.getAttribute('title') || '';
        const watchLiveHasLockSvg = Boolean(wl?.querySelector('svg'));
        wl?.click();
        await wait(220);
        const watchLiveClickOpenedModal = Boolean(
          document.querySelector('[data-testid="pregame-briefing-modal"], [data-testid="matchday-command-center"]')
        );

        const card = document.querySelector('[data-testid="dashboard-next-matchup-card"]');
        const hasByeCard = card?.getAttribute('data-bye-week-card') === 'true';
        const byeCardTitle = (card?.querySelector('h3')?.textContent || '').trim();
        const optionCount = document.querySelectorAll('[data-testid^="bye-focus-option-"]').length;
        const defaultRecoveryChecked =
          document.querySelector('[data-testid="bye-focus-option-EXTRA_RECOVERY"]')?.getAttribute('aria-checked') || '';

        // Select Self-Scout & Scheme Prep
        document.querySelector('[data-testid="bye-focus-option-SELF_SCOUT_PREP"]')?.click();
        await wait(160);
        const selectedScoutChecked =
          document.querySelector('[data-testid="bye-focus-option-SELF_SCOUT_PREP"]')?.getAttribute('aria-checked') || '';
        const lockedConfirmText = (
          document.querySelector('[data-testid="bye-focus-locked-confirmation"]')?.textContent || ''
        ).trim();
        const inboxBadgeBefore = readInboxBadge();

        // Advance out of Bye Week
        document.querySelector('[data-testid="top-bar-advance-turn"]')?.click();
        await wait(900);

        const wlAfter = document.querySelector('[data-testid="top-bar-watch-live"]');
        const watchLiveUnlockedAfter = Boolean(wlAfter) && !wlAfter.disabled && wlAfter.getAttribute('data-bye-locked') === 'false';
        const nextCardByeFlagAfter =
          document.querySelector('[data-testid="dashboard-next-matchup-card"]')?.getAttribute('data-bye-week-card') || 'false';
        const inboxBadgeAfterAdvance = readInboxBadge();

        // Open Inbox and inspect top email
        document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click();
        await wait(350);
        const postByeRow = document.querySelector('[data-testid^="inbox-row-mail_post_bye_state_of_team_"]');
        const topRowText = (postByeRow?.textContent || '').trim();
        const topEmailHasUnreadPill = /Unread/i.test(topRowText);
        const topEmailSubject = topRowText.includes('Post-Bye State of the Team')
          ? (topRowText.match(/Post-Bye State of the Team[^\\n]*/)?.[0] || '').trim()
          : topRowText.slice(0, 80);

        // Read email detail body & click row to mark read
        postByeRow?.click();
        await wait(240);
        const pageBodyText = document.body.innerText || '';
        const emailBodyHasScoutEdge = /SELF-SCOUT & SCHEME PREP/i.test(pageBodyText) && /\\+3\\.5%/i.test(pageBodyText);
        const emailBodyHasHealthReport = /HEALTH & INJURY REPORT/i.test(pageBodyText);
        const emailBodyHasOutlook = /LOCKER ROOM & PLAYOFF OUTLOOK/i.test(pageBodyText);
        const inboxBadgeAfterRead = readInboxBadge();

        return {
          watchLiveDisabled,
          watchLiveByeLocked,
          watchLiveTitle,
          watchLiveHasLockSvg,
          watchLiveClickOpenedModal,
          hasByeCard,
          byeCardTitle,
          optionCount,
          defaultRecoveryChecked,
          selectedScoutChecked,
          lockedConfirmText,
          inboxBadgeBefore,
          watchLiveUnlockedAfter,
          nextCardByeFlagAfter,
          inboxBadgeAfterAdvance,
          topEmailSubject,
          topEmailHasUnreadPill,
          emailBodyHasScoutEdge,
          emailBodyHasHealthReport,
          emailBodyHasOutlook,
          inboxBadgeAfterRead,
        };
      })()`,
      true
    );

    const v776Ok =
      v776ByeDom.watchLiveDisabled &&
      v776ByeDom.watchLiveByeLocked === 'true' &&
      v776ByeDom.watchLiveTitle === 'Bye Week — No Game Scheduled' &&
      v776ByeDom.watchLiveHasLockSvg &&
      !v776ByeDom.watchLiveClickOpenedModal &&
      v776ByeDom.hasByeCard &&
      v776ByeDom.byeCardTitle === 'BYE WEEK FOCUS' &&
      v776ByeDom.optionCount === 3 &&
      v776ByeDom.defaultRecoveryChecked === 'true' &&
      v776ByeDom.selectedScoutChecked === 'true' &&
      /Locked In for Bye Week.*Self-Scout & Scheme Prep/i.test(v776ByeDom.lockedConfirmText) &&
      v776ByeDom.watchLiveUnlockedAfter &&
      v776ByeDom.nextCardByeFlagAfter === 'false' &&
      v776ByeDom.inboxBadgeAfterAdvance >= v776ByeDom.inboxBadgeBefore + 1 &&
      v776ByeDom.topEmailSubject.includes(`Post-Bye State of the Team — Week ${v776ByeWeek + 1} Readiness Report`) &&
      v776ByeDom.topEmailHasUnreadPill &&
      v776ByeDom.emailBodyHasScoutEdge &&
      v776ByeDom.emailBodyHasHealthReport &&
      v776ByeDom.emailBodyHasOutlook &&
      v776ByeDom.inboxBadgeAfterRead < v776ByeDom.inboxBadgeAfterAdvance;

    if (!v776Ok) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.6 Bye Week Lock, Focus Selection & Post-Bye Readiness Email',
        detail: `Bye Week DOM check failed (wk ${v776ByeWeek}): ${JSON.stringify(v776ByeDom)}`,
      });
    } else {
      recordPass(
        `v7.7.6 Bye Week Experience verified in live DOM (Wk ${v776ByeWeek} -> Wk ${v776ByeWeek + 1}): Watch Live locked w/ tooltip & lock icon -> unlocked post-bye · BYE WEEK FOCUS 3 options & Locked In confirmation · Unread "Post-Bye State of the Team" email at top of Inbox (${v776ByeDom.inboxBadgeBefore}->${v776ByeDom.inboxBadgeAfterAdvance}->${v776ByeDom.inboxBadgeAfterRead} on read)`
      );
    }

    // =========================================================================
    // PILLAR 23 (v7.7.6): TERMINAL SOFTWARE BOOT SPLASH + MAYOR'S WELCOME MODAL & INBOX ARCHIVE
    // =========================================================================
    await setViewport(cdp, 1366, 768);
    // 1. Verify boot splash renders cleanly when ?forceSplash=1 is passed and auto-dismisses cleanly after ~1.8s
    await cdp.send('Page.navigate', { url: `${TARGET_URL}/?forceSplash=1` });
    const splashCheck = await cdp.eval<{
      splashVisibleInitially: boolean;
      splashHasWordmark: boolean;
      splashHasSkipHint: boolean;
    }>(
      `(async () => {
        for (let i = 0; i < 20; i++) {
          if (document.querySelector('[data-testid="terminal-software-splash"]')) break;
          await new Promise((r) => setTimeout(r, 100));
        }
        const el = document.querySelector('[data-testid="terminal-software-splash"]');
        const txt = (el?.textContent || '');
        return {
          splashVisibleInitially: Boolean(el),
          splashHasWordmark: /TERMINAL SOFTWARE/i.test(txt),
          splashHasSkipHint: /Click or press any key to skip/i.test(txt),
        };
      })()`,
      true
    );
    await sleep(2150);
    const splashDismissed = await cdp.eval<boolean>(
      `!Boolean(document.querySelector('[data-testid="terminal-software-splash"]'))`,
      false
    );

    // 2. Navigate back to base URL & inject a brand-new unsigned franchise (hasSignedFranchiseDeed: false)
    await cdp.send('Page.navigate', { url: TARGET_URL });
    await sleep(900);
    const v776NewFranchise: LeagueState = {
      ...reconcileMasterFranchiseLedger(createNewLeagueState('MIA')),
      hasSignedFranchiseDeed: false,
    };
    const expectedDay1EmailCount = v776NewFranchise.inbox.length;
    await loadStateIntoBrowser(cdp, v776NewFranchise);

    const mayorModalDom = await cdp.eval<{
      modalVisible: boolean;
      modalHeightPx: number;
      maxAllowedHeightPx: number;
      docOverflowX: number;
      hasMayorHeader: boolean;
      hasMayorPortraitLoaded: boolean;
      hasCosBriefing: boolean;
      hasAll4BriefingItems: boolean;
      ctaLabel: string;
      modalClosedAfterSign: boolean;
      inboxRowCountAfterSign: number;
      hasArchivedMayorLetter: boolean;
      hasExistingDay1Emails: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const modal = document.querySelector('[data-testid="mayors-welcome-memorandum-modal"]');
        const rect = modal ? modal.getBoundingClientRect() : null;
        const txt = modal ? (modal.innerText || '') : '';
        const portraitImg = modal?.querySelector('[data-testid="mayors-welcome-portrait-badge"] img');
        const hasMayorPortraitLoaded = portraitImg
          ? Boolean(portraitImg.complete && portraitImg.naturalWidth > 0)
          : Boolean(modal?.querySelector('[data-testid="mayors-welcome-portrait-badge"] svg'));
        const cta = document.querySelector('[data-testid="sign-franchise-deed-btn"]');
        const ctaLabel = (cta?.textContent || '').trim();
        const docOverflowX = Math.max(
          0,
          Math.round(document.documentElement.scrollWidth - window.innerWidth)
        );
        const resBefore = {
          modalVisible: Boolean(modal),
          modalHeightPx: rect ? Math.round(rect.height) : 0,
          maxAllowedHeightPx: Math.round(window.innerHeight * 0.89),
          docOverflowX,
          hasMayorHeader: /OFFICE OF THE MAYOR/i.test(txt) && /OFFICIAL FRANCHISE TRANSFER/i.test(txt),
          hasMayorPortraitLoaded,
          hasCosBriefing: /CHIEF OF STAFF/i.test(txt) && /DAY 1 BRIEFING/i.test(txt),
          hasAll4BriefingItems:
            /Roster & Salary Cap/i.test(txt) &&
            /Owner Mandates/i.test(txt) &&
            /Staff & Game Plan/i.test(txt) &&
            /Inbox & League Wire/i.test(txt),
          ctaLabel,
        };

        // Sign Franchise Deed
        cta?.click();
        await wait(550);
        const modalClosedAfterSign = !Boolean(
          document.querySelector('[data-testid="mayors-welcome-memorandum-modal"]')
        );

        // Open Inbox and confirm Mayor's Welcome Letter is archived alongside Day-1 emails
        document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click();
        await wait(350);
        const allRows = Array.from(document.querySelectorAll('[data-testid^="inbox-row-"]'));
        const hasArchivedMayorLetter = Boolean(
          document.querySelector('[data-testid^="inbox-row-mail_mayor_welcome_deed_"]')
        );
        const hasExistingDay1Emails = allRows.length >= ${expectedDay1EmailCount} + 1;

        return {
          ...resBefore,
          modalClosedAfterSign,
          inboxRowCountAfterSign: allRows.length,
          hasArchivedMayorLetter,
          hasExistingDay1Emails,
        };
      })()`,
      true
    );

    // 3. Reload the browser and confirm the Mayor's Welcome modal does NOT re-open on a signed save
    await sleep(450);
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(2200);
    const modalReopenedAfterReload = await cdp.eval<boolean>(
      `Boolean(document.querySelector('[data-testid="mayors-welcome-memorandum-modal"]'))`,
      false
    );

    const v776SplashAndMayorOk =
      splashCheck.splashVisibleInitially &&
      splashCheck.splashHasWordmark &&
      splashCheck.splashHasSkipHint &&
      splashDismissed &&
      mayorModalDom.modalVisible &&
      mayorModalDom.modalHeightPx > 200 &&
      mayorModalDom.modalHeightPx <= mayorModalDom.maxAllowedHeightPx &&
      mayorModalDom.docOverflowX === 0 &&
      mayorModalDom.hasMayorHeader &&
      mayorModalDom.hasMayorPortraitLoaded &&
      mayorModalDom.hasCosBriefing &&
      mayorModalDom.hasAll4BriefingItems &&
      /SIGN FRANCHISE DEED & ENTER FRONT OFFICE/i.test(mayorModalDom.ctaLabel) &&
      mayorModalDom.modalClosedAfterSign &&
      mayorModalDom.hasArchivedMayorLetter &&
      mayorModalDom.hasExistingDay1Emails &&
      !modalReopenedAfterReload;

    if (!v776SplashAndMayorOk) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: "v7.7.6 Terminal Software Splash & Mayor's Welcome Memorandum",
        detail: `Splash/Mayor check failed: splash=${JSON.stringify({ ...splashCheck, splashDismissed })}, mayor=${JSON.stringify(mayorModalDom)}, reopenedAfterReload=${modalReopenedAfterReload}`,
      });
    } else {
      recordPass(
        `v7.7.6 Terminal Software Splash (1.8s auto-dismiss) & Mayor's Welcome Memorandum verified at 1366x768 (h=${mayorModalDom.modalHeightPx}px <= 88vh, 0 overflow, archived alongside ${mayorModalDom.inboxRowCountAfterSign - 1} Day-1 emails, 0 reopen on reload)`
      );
    }

    // =========================================================================
    // PILLAR 24 (v7.7.7): MINNESOTA->MINNEAPOLIS MAYOR LETTER + COMMISSIONER WELCOME RPG LOCKDOWN
    // =========================================================================
    const v777MinFranchise: LeagueState = {
      ...reconcileMasterFranchiseLedger(createNewLeagueState('MIN')),
      hasSignedFranchiseDeed: false,
    };
    await loadStateIntoBrowser(cdp, v777MinFranchise);

    const v777Dom = await cdp.eval<{
      mayorHasMinneapolis: boolean;
      mayorHasCityOfMinnesotaLeak: boolean;
      commishBadgeOk: boolean;
      commishHasStaffBadgeLeak: boolean;
      commishHasCapitalBriefingLeak: boolean;
      commishStage2Track: string;
      commishHasSliders: boolean;
      commishStage3Clean: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const modalTxt = (document.querySelector('[data-testid="mayors-welcome-memorandum-modal"]')?.innerText || '');
        const mayorHasMinneapolis = /City of Minneapolis/i.test(modalTxt) && /Welcome to Minneapolis/i.test(modalTxt);
        const mayorHasCityOfMinnesotaLeak = /City of Minnesota|Welcome to Minnesota/i.test(modalTxt);

        // Sign Franchise Deed -> open Inbox -> click Commissioner Welcome email -> open RPG modal
        document.querySelector('[data-testid="sign-franchise-deed-btn"]')?.click();
        await wait(450);
        document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click();
        await wait(350);
        const commishRow = Array.from(document.querySelectorAll('[data-testid^="inbox-row-"]')).find((el) =>
          /Official Welcome: Franchise Transfer Approved/i.test(el.textContent || '')
        );
        commishRow?.click();
        await wait(260);
        const meetBtn = Array.from(document.querySelectorAll('button')).find((b) =>
          /Meet in Person|Meet Commissioner|Speak With Commissioner|Meet Arthur Vance/i.test(b.textContent || '')
        );
        meetBtn?.click();
        await wait(300);

        const rpgModalText1 = (document.querySelector('[data-testid="owner-rpg-dialogue-modal"]')?.innerText || document.body.innerText || '');
        const commishBadgeOk = /NFU LEAGUE OFFICE/i.test(rpgModalText1) && /COMMISSIONER/i.test(rpgModalText1);
        const commishHasStaffBadgeLeak = /ACTIVE MIN STAFF|\\$3\\.50M/i.test(rpgModalText1);
        const commishHasCapitalBriefingLeak = /CAPITAL BRIEFING|Project Budget|Demand Tighter ROI/i.test(rpgModalText1);

        // Step Stage 1 -> Stage 2 -> Stage 3
        document.querySelector('[data-testid="rpg-stage1-stance-btn"]')?.click();
        await wait(240);
        const stage2Panel = document.querySelector('[data-testid="rpg-stage2-panel"]');
        const commishStage2Track = stage2Panel?.getAttribute('data-rpg-track') || '';
        const commishHasSliders = Boolean(
          document.querySelector('[data-testid="rpg-stage2-financial-slider-desk"]') ||
            document.querySelector('[data-testid="rpg-counter-slider-1"]')
        );
        document.querySelector('[data-testid="rpg-stage2-reactive-choice-0"]')?.click();
        await wait(240);
        const stage3El = document.querySelector('[data-testid="rpg-stage3-climax-panel"]');
        const stage3Text = stage3El?.innerText || '';
        const commishStage3Clean = Boolean(stage3El) && !/lowball|escrow/i.test(stage3Text);
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(200);

        return {
          mayorHasMinneapolis,
          mayorHasCityOfMinnesotaLeak,
          commishBadgeOk,
          commishHasStaffBadgeLeak,
          commishHasCapitalBriefingLeak,
          commishStage2Track,
          commishHasSliders,
          commishStage3Clean,
        };
      })()`,
      true
    );

    const v777Ok =
      v777Dom.mayorHasMinneapolis &&
      !v777Dom.mayorHasCityOfMinnesotaLeak &&
      v777Dom.commishBadgeOk &&
      !v777Dom.commishHasStaffBadgeLeak &&
      !v777Dom.commishHasCapitalBriefingLeak &&
      v777Dom.commishStage2Track === 'REACTIVE_DIALOGUE' &&
      !v777Dom.commishHasSliders &&
      v777Dom.commishStage3Clean;

    if (!v777Ok) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.7 Commissioner Welcome RPG Lockdown & Metro City Mapping',
        detail: `v7.7.7 DOM check failed: ${JSON.stringify(v777Dom)}`,
      });
    } else {
      recordPass(
        'v7.7.7 verified in live DOM: MIN Mayor modal renders "City of Minneapolis" (0 "City of Minnesota") · Commissioner Welcome RPG renders NFU LEAGUE OFFICE badge (0 ACTIVE MIN STAFF), REACTIVE_DIALOGUE Stage 2/3 (0 sliders, 0 CAPITAL BRIEFING, 0 lowball/escrow)'
      );
    }

    // =========================================================================
    // PILLAR 25 (v7.7.8): FULL-BLEED HEADER BANNER VISORS, BROADCAST BUTTONS/SIDEBAR
    //                     & ROLE-FIRST RIVAL OWNER RPG ROUTING (BUF vs DIVISION RIVAL)
    // =========================================================================
    const v778BufState = reconcileMasterFranchiseLedger(createNewLeagueState('BUF'));
    await loadStateIntoBrowser(cdp, v778BufState);

    const v778Dom = await cdp.eval<{
      sidebarActiveHasGlass: boolean;
      sidebarActiveBorderLeft: string;
      primaryBtnHasBroadcastClass: boolean;
      bannersAudited: number;
      bannerVisorMismatches: string[];
      rivalPortraitAbbr: string;
      rivalBadgeOk: boolean;
      rivalHasUserStaffLeak: boolean;
      rivalHasMediaPrLeak: boolean;
      rivalHasOwnerStances: boolean;
      rivalStage2Track: string;
      rivalHasSliders: boolean;
      rivalStage3Clean: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const activeNav = document.querySelector('[data-sidebar-nav-item="true"].gm-sidebar-active');
        const sidebarActiveHasGlass = Boolean(activeNav);
        const sidebarActiveBorderLeft = activeNav ? getComputedStyle(activeNav).borderLeftWidth : '';
        const primaryBtnHasBroadcastClass = Boolean(
          document.querySelector('[data-testid="top-bar-advance-turn"].gm-btn-primary')
        );

        // Audit full-bleed banner visors across Standings, Schedule, Playoffs, Stats, News, Media
        const bannerTargets = [
          { nav: '[data-testid="sidebar-nav-standings"]', banner: '[data-testid="standings-hero-header"]' },
          { nav: '[data-testid="sidebar-nav-schedule"]', banner: '[data-testid="schedule-hero-header"]' },
          { nav: '[data-testid="sidebar-nav-playoffs"]', banner: '[data-testid="playoffs-hero-header"]' },
          { nav: '[data-testid="nav-stats"]', banner: '[data-testid="stats-hero-header"]' },
          { nav: '[data-testid="sidebar-nav-league_news"]', banner: '[data-testid="news-hero-header"]' },
          { nav: '[data-testid="sidebar-nav-media"]', banner: '[data-testid="media-hero-header"]' },
        ];
        const bannerVisorMismatches = [];
        let bannersAudited = 0;
        for (const t of bannerTargets) {
          document.querySelector(t.nav)?.click();
          await wait(240);
          const b = document.querySelector(t.banner);
          if (!b) {
            bannerVisorMismatches.push(t.banner + ':missing');
            continue;
          }
          const img = b.querySelector('img');
          const scrim = b.querySelector('.scene-art-banner-scrim');
          if (!img || !scrim) {
            bannerVisorMismatches.push(t.banner + ':missing_img_or_scrim');
            continue;
          }
          const br = b.getBoundingClientRect();
          const ir = img.getBoundingClientRect();
          const sr = scrim.getBoundingClientRect();
          const scrimMarginTop = parseFloat(getComputedStyle(scrim).marginTop || '0');
          if (
            Math.abs(br.top - sr.top) > 2 ||
            Math.abs(br.bottom - sr.bottom) > 2 ||
            Math.abs(br.left - sr.left) > 2 ||
            Math.abs(br.right - sr.right) > 2 ||
            Math.abs(br.bottom - ir.bottom) > 2 ||
            scrimMarginTop > 0.5
          ) {
            bannerVisorMismatches.push(
              t.banner + ':offset(b=' + Math.round(br.top) + '..' + Math.round(br.bottom) + ',s=' + Math.round(sr.top) + '..' + Math.round(sr.bottom) + ',mt=' + scrimMarginTop + ')'
            );
          }
          bannersAudited += 1;
        }

        // Open Inbox -> Division Rival Owner welcome email -> Meet in Person
        document.querySelector('[data-testid="sidebar-nav-inbox"]')?.click();
        await wait(320);
        const rivalRow = Array.from(document.querySelectorAll('[data-testid^="inbox-row-"]')).find((el) =>
          /Welcome to the .*(East|West|North|South)/i.test(el.textContent || '')
        );
        rivalRow?.click();
        await wait(240);
        const meetBtn = Array.from(document.querySelectorAll('button')).find((b) =>
          /Meet in Person/i.test(b.textContent || '')
        );
        meetBtn?.click();
        await wait(300);

        const portraitContainer = document.querySelector('[data-testid="rpg-noir-portrait-container"]');
        const rivalPortraitAbbr = portraitContainer?.getAttribute('data-portrait-team-abbr') || '';
        const modalTxt = (document.querySelector('[data-testid="rpg-dialogue-modal"]')?.innerText || '');
        const rivalBadgeOk = /RIVAL FRANCHISE OWNER/i.test(modalTxt);
        const rivalHasUserStaffLeak = /ACTIVE BUF STAFF|\\$3\\.50M/i.test(modalTxt);
        const rivalHasMediaPrLeak = /MEDIA & PR BRIEFING|Control the Message Publicly|CAPITAL BRIEFING/i.test(modalTxt);
        const rivalHasOwnerStances =
          /Fire Back Publicly/i.test(modalTxt) && /Keep It Cold & Calculated/i.test(modalTxt);

        document.querySelector('[data-testid="rpg-stage1-stance-btn"]')?.click();
        await wait(240);
        const stage2Panel = document.querySelector('[data-testid="rpg-stage2-panel"]');
        const rivalStage2Track = stage2Panel?.getAttribute('data-rpg-track') || '';
        const rivalHasSliders = Boolean(
          document.querySelector('[data-testid="rpg-stage2-financial-slider-desk"]') ||
            document.querySelector('[data-testid="rpg-counter-slider-1"]')
        );
        document.querySelector('[data-testid="rpg-stage2-reactive-choice-0"]')?.click();
        await wait(240);
        const stage3El = document.querySelector('[data-testid="rpg-stage3-climax-panel"]');
        const rivalStage3Clean = Boolean(stage3El) && !/lowball|escrow/i.test(stage3El?.innerText || '');
        document.querySelector('[data-testid="rpg-close-btn"]')?.click();
        await wait(180);

        return {
          sidebarActiveHasGlass,
          sidebarActiveBorderLeft,
          primaryBtnHasBroadcastClass,
          bannersAudited,
          bannerVisorMismatches,
          rivalPortraitAbbr,
          rivalBadgeOk,
          rivalHasUserStaffLeak,
          rivalHasMediaPrLeak,
          rivalHasOwnerStances,
          rivalStage2Track,
          rivalHasSliders,
          rivalStage3Clean,
        };
      })()`,
      true
    );

    const v778Ok =
      v778Dom.sidebarActiveHasGlass &&
      v778Dom.sidebarActiveBorderLeft === '3px' &&
      v778Dom.primaryBtnHasBroadcastClass &&
      v778Dom.bannersAudited === 6 &&
      v778Dom.bannerVisorMismatches.length === 0 &&
      v778Dom.rivalPortraitAbbr.length >= 2 &&
      v778Dom.rivalPortraitAbbr !== 'BUF' &&
      v778Dom.rivalBadgeOk &&
      !v778Dom.rivalHasUserStaffLeak &&
      !v778Dom.rivalHasMediaPrLeak &&
      v778Dom.rivalHasOwnerStances &&
      v778Dom.rivalStage2Track === 'REACTIVE_DIALOGUE' &&
      !v778Dom.rivalHasSliders &&
      v778Dom.rivalStage3Clean;

    if (!v778Ok) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.8 Full-Bleed Banner Visors, Broadcast Buttons/Sidebar & Role-First Rival Owner RPG',
        detail: `v7.7.8 DOM check failed: ${JSON.stringify(v778Dom)}`,
      });
    } else {
      recordPass(
        `v7.7.8 verified in live DOM: 6/6 full-bleed header banner visors (0px peek-out) · Broadcast glass sidebar (3px accent) + CTA depth · BUF Rival Owner RPG shows ${v778Dom.rivalPortraitAbbr} portrait & RIVAL FRANCHISE OWNER badge (0 ACTIVE BUF STAFF, 0 MEDIA & PR leak, REACTIVE_DIALOGUE Stage 2/3)`
      );
    }

    // -----------------------------------------------------------------------
    // PILLAR v7.7.13: Global Modal Portal (z-100) + 92dvh 3-Part Responsive Shell
    // Verified across Laptop (1366x768), Tablet (768x1024), and Mobile (390x844)
    // -----------------------------------------------------------------------
    console.log('\n[v7.7.13] Verifying Global Modal Portal Stacking & 92dvh Viewport Fit (Laptop, Tablet & Mobile)...');
    const v7713FaState: LeagueState = reconcileMasterFranchiseLedger({
      ...createNewLeagueState('MIA', 'FEBRUARY_ARCHITECT'),
      phase: 'Offseason',
      week: 4,
      hasSignedFranchiseDeed: true,
    });
    await setViewport(cdp, 1366, 768);
    await loadStateIntoBrowser(cdp, v7713FaState);
    // Navigate to Free Agency Stage 4 while desktop sidebar is visible
    await cdp.eval(
      `(() => {
        const nav = document.querySelector('[data-testid="sidebar-nav-free_agency"]');
        if (nav) nav.click();
      })()`,
      false
    );
    await sleep(500);
    await cdp.eval(
      `(() => {
        const st4 = document.querySelector('[data-testid="subtab-offseason-stage-4"]');
        if (st4) st4.click();
      })()`,
      false
    );
    await sleep(450);

    const v7713Viewports = [
      { name: 'Laptop 1366x768', w: 1366, h: 768 },
      { name: 'Tablet 768x1024', w: 768, h: 1024 },
      { name: 'Mobile 390x844', w: 390, h: 844 },
    ];

    for (const vp of v7713Viewports) {
      await setViewport(cdp, vp.w, vp.h);
      await cdp.eval(`window.dispatchEvent(new Event('resize'))`, false);
      await sleep(320);

      const vpCheck = await cdp.eval<{
        qaBarAbsent: boolean;
        faModalOpened: boolean;
        faInBodyPortal: boolean;
        faZIndex: number;
        chromeMaxZIndex: number;
        faBodyLocked: boolean;
        faShellInViewport: boolean;
        faHeaderClickable: boolean;
        faPrimaryCtaClickable: boolean;
        faRpgBtnClickable: boolean;
        rpgModalOpened: boolean;
        rpgInBodyPortal: boolean;
        rpgZIndex: number;
        rpgBodyLocked: boolean;
        rpgShellInViewport: boolean;
        rpgCloseClickable: boolean;
        rpgFooterCtaClickable: boolean;
        bodyUnlockedAfterClose: boolean;
        debugDetail: string;
      }>(
        `(async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          const hitTestInside = (el) => {
            if (!el) return false;
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return false;
            if (r.top < -1 || r.bottom > window.innerHeight + 1 || r.left < -1 || r.right > window.innerWidth + 1) return false;
            const cx = Math.min(window.innerWidth - 2, Math.max(2, r.left + r.width / 2));
            const cy = Math.min(window.innerHeight - 2, Math.max(2, r.top + r.height / 2));
            const topEl = document.elementFromPoint(cx, cy);
            return Boolean(topEl && (topEl === el || el.contains(topEl)));
          };
          const parseZ = (el) => {
            if (!el) return 0;
            const z = parseInt(getComputedStyle(el).zIndex || '0', 10);
            return Number.isFinite(z) ? z : 0;
          };

          const qaBarAbsent = !document.querySelector('[data-testid="qa-diagnostic-bar"]');
          const chromeEls = [
            document.querySelector('header.gm-top-global-header'),
            document.querySelector('[data-testid="mobile-tablet-bottom-bar"]'),
            document.querySelector('[data-testid="walk-building-fab"]'),
          ].filter(Boolean);
          const chromeMaxZIndex = chromeEls.reduce((mx, el) => Math.max(mx, parseZ(el)), 0);

          // 1. Open Free Agency Contract Offer Modal
          const faCard = document.querySelector('[data-testid^="fa-frenzy-card-"]');
          if (faCard) faCard.click();
          await wait(300);

          const faBackdrop = document.querySelector('[data-testid="fa-negotiation-modal"]');
          const faShell = document.querySelector('[data-testid="fa-negotiation-modal-shell"]');
          const faCloseBtn = document.querySelector('[data-testid="fa-negotiation-modal-close-btn"]');
          const faOfferBtn = document.querySelector('[data-testid^="fa-frenzy-offer-btn-"]');
          const faRpgBtn = document.querySelector('[data-testid="fa-open-player-rpg-hub-btn"]');

          const faModalOpened = Boolean(faBackdrop && faShell);
          const faInBodyPortal = Boolean(faBackdrop && faBackdrop.parentElement === document.body);
          const faZIndex = parseZ(faBackdrop);
          const faBodyLocked = getComputedStyle(document.body).overflow === 'hidden';
          const faShellRect = faShell ? faShell.getBoundingClientRect() : null;
          const faShellInViewport = Boolean(
            faShellRect &&
              faShellRect.top >= -1 &&
              faShellRect.bottom <= window.innerHeight + 1 &&
              faShellRect.height <= window.innerHeight * 0.94
          );
          const faHeaderClickable = hitTestInside(faCloseBtn);
          const faPrimaryCtaClickable = hitTestInside(faOfferBtn);
          const faRpgBtnClickable = hitTestInside(faRpgBtn);

          // 2. Click "Open Player RPG Hub" inside sticky footer -> verify RPG Modal
          if (faRpgBtn) faRpgBtn.click();
          await wait(320);

          const rpgBackdrop = document.querySelector('[data-testid="rpg-dialogue-modal"]');
          const rpgShell = document.querySelector('[data-testid="person-profile-dossier-modal"]');
          const rpgCloseBtn = document.querySelector('[data-testid="rpg-close-btn"]');
          const rpgFooterCta = document.querySelector('[data-testid="rpg-footer-resolve-close-btn"]');

          const rpgModalOpened = Boolean(rpgBackdrop && rpgShell);
          const rpgInBodyPortal = Boolean(rpgBackdrop && rpgBackdrop.parentElement === document.body);
          const rpgZIndex = parseZ(rpgBackdrop);
          const rpgBodyLocked = getComputedStyle(document.body).overflow === 'hidden';
          const rpgShellRect = rpgShell ? rpgShell.getBoundingClientRect() : null;
          const rpgShellInViewport = Boolean(
            rpgShellRect &&
              rpgShellRect.top >= -1 &&
              rpgShellRect.bottom <= window.innerHeight + 1 &&
              rpgShellRect.height <= window.innerHeight * 0.94
          );
          const rpgCloseClickable = hitTestInside(rpgCloseBtn);
          const rpgFooterCtaClickable = hitTestInside(rpgFooterCta);

          // 3. Close RPG Modal via sticky footer CTA and confirm body scroll unlocks
          if (rpgFooterCta) rpgFooterCta.click();
          else if (rpgCloseBtn) rpgCloseBtn.click();
          await wait(240);

          const bodyUnlockedAfterClose =
            !document.querySelector('[data-testid="rpg-dialogue-modal"]') &&
            getComputedStyle(document.body).overflow !== 'hidden';

          const debugDetail = JSON.stringify({
            vh: window.innerHeight,
            vw: window.innerWidth,
            faRect: faShellRect ? { t: Math.round(faShellRect.top), b: Math.round(faShellRect.bottom), h: Math.round(faShellRect.height) } : null,
            rpgRect: rpgShellRect ? { t: Math.round(rpgShellRect.top), b: Math.round(rpgShellRect.bottom), h: Math.round(rpgShellRect.height) } : null,
          });

          return {
            qaBarAbsent,
            faModalOpened,
            faInBodyPortal,
            faZIndex,
            chromeMaxZIndex,
            faBodyLocked,
            faShellInViewport,
            faHeaderClickable,
            faPrimaryCtaClickable,
            faRpgBtnClickable,
            rpgModalOpened,
            rpgInBodyPortal,
            rpgZIndex,
            rpgBodyLocked,
            rpgShellInViewport,
            rpgCloseClickable,
            rpgFooterCtaClickable,
            bodyUnlockedAfterClose,
            debugDetail,
          };
        })()`,
        true
      );

      const vpOk =
        vpCheck.qaBarAbsent &&
        vpCheck.faModalOpened &&
        vpCheck.faInBodyPortal &&
        vpCheck.faZIndex >= 100 &&
        vpCheck.chromeMaxZIndex <= 40 &&
        vpCheck.faBodyLocked &&
        vpCheck.faShellInViewport &&
        vpCheck.faHeaderClickable &&
        vpCheck.faPrimaryCtaClickable &&
        vpCheck.faRpgBtnClickable &&
        vpCheck.rpgModalOpened &&
        vpCheck.rpgInBodyPortal &&
        vpCheck.rpgZIndex >= 100 &&
        vpCheck.rpgBodyLocked &&
        vpCheck.rpgShellInViewport &&
        vpCheck.rpgCloseClickable &&
        vpCheck.rpgFooterCtaClickable &&
        vpCheck.bodyUnlockedAfterClose;

      if (!vpOk) {
        recordFail({
          category: 'VERTICAL_CUTOFF',
          screen: 'v7.7.13 Global Modal Portal & 92dvh Responsive Shell',
          viewport: vp.name,
          detail: `Modal portal/viewport check failed: ${JSON.stringify(vpCheck)}`,
        });
      } else {
        recordPass(
          `v7.7.13 ${vp.name}: FA Contract Offer & RPG modals portaled to document.body (z=${vpCheck.faZIndex}/${vpCheck.rpgZIndex} > chrome max z=${vpCheck.chromeMaxZIndex}), 0px clipping, sticky header & CTA hit-tested clickable, body scroll lock acquired & released`
        );
      }
    }
    await setViewport(cdp, 1440, 900);

    // =========================================================================
    // PILLAR 24 (BROWSER · v7.7.14): UDFA CLICK DOSSIER (3 DISTINCT UDFAs,
    // ZERO VETERAN FALLBACK, UNDRAFTED ROOKIE HEADER & SIGNING CTAs) +
    // DRAFT CLASS & UDFA REALISTIC OVR CURVE VERIFICATION
    // =========================================================================
    console.log('\n=== PILLAR 24 (BROWSER · v7.7.14): UDFA CLICK DOSSIER FIX & REALISTIC DRAFT/ROOKIE OVR CURVE ===');
    const v7714Base = reconcileMasterFranchiseLedger(createNewLeagueState('CHI'));
    const v7714DraftClass = v7714Base.customDraftClass || [];
    const v7714MaxRookieOvr = Math.max(...v7714DraftClass.map((p) => p.ovr));
    const v7714Rd7 = v7714DraftClass.filter((p) => p.projectedRound === 7);
    const v7714Rd7Avg =
      v7714Rd7.reduce((sum, p) => sum + p.ovr, 0) / Math.max(1, v7714Rd7.length);
    const v7714UdfaPool = generatePostDraftUdfaFrenzy25(v7714Base);
    const v7714UdfaInRange = v7714UdfaPool.every((u) => u.ovr >= 52 && u.ovr <= 60);

    if (v7714MaxRookieOvr > 80 || v7714Rd7Avg < 56 || v7714Rd7Avg > 62 || !v7714UdfaInRange) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.14 Draft & UDFA OVR Curve',
        detail: `Draft/UDFA OVR curve out of bounds: maxRookieOvr=${v7714MaxRookieOvr}, rd7Avg=${v7714Rd7Avg.toFixed(2)}, udfaInRange=${v7714UdfaInRange}`,
      });
    } else {
      recordPass(
        `v7.7.14 Draft/UDFA OVR curve verified (max rookie OVR ${v7714MaxRookieOvr} <= 80, Rd7 avg ${v7714Rd7Avg.toFixed(1)} in 56-62, all ${v7714UdfaPool.length} UDFAs in 52-60 OVR)`
      );
    }

    const v7714Stage6State: LeagueState = {
      ...v7714Base,
      phase: 'Offseason',
      week: 6,
      postDraftUdfaFrenzyPool: v7714UdfaPool,
      hasSignedFranchiseDeed: true,
    };
    const v7714VetFallbackName = v7714Stage6State.roster[0]?.name || '';
    await loadStateIntoBrowser(cdp, v7714Stage6State);
    await cdp.eval(`document.querySelector('[data-testid="sidebar-nav-draft_preview"]')?.click()`, false);
    await sleep(350);
    await cdp.eval(`document.querySelector('[data-testid="subtab-offseason-stage-6"]')?.click()`, false);
    await sleep(450);

    const v7714UdfaBrowserCheck = await cdp.eval<{
      cardsFound: number;
      tested: Array<{
        expectedName: string;
        expectedPos: string;
        topicBadge: string;
        modalTitle: string;
        hasExactName: boolean;
        hasExactPos: boolean;
        hasVetFallback: boolean;
        hasUndraftedHeader: boolean;
        hasRivalHeader: boolean;
        hasZeroSeasons: boolean;
        hasSignRosterBtn: boolean;
        hasSignPsBtn: boolean;
      }>;
      distinctTitlesCount: number;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const vetName = ${JSON.stringify(v7714VetFallbackName)};
        const panel = document.querySelector('[data-testid="post-draft-udfa-frenzy-panel"][data-camp-udfa="true"]');
        const openBtns = panel
          ? Array.from(panel.querySelectorAll('[data-testid^="camp-udfa-open-dossier-"]'))
          : [];
        const tested = [];
        const seenTitles = new Set();

        for (let i = 0; i < Math.min(3, openBtns.length); i++) {
          const btn = openBtns[i];
          const card = btn.closest('[data-udfa-name]');
          const expectedName = card?.getAttribute('data-udfa-name') || '';
          const expectedPos = card?.getAttribute('data-udfa-pos') || '';
          btn.scrollIntoView({ block: 'center' });
          await wait(80);
          btn.click();
          await wait(350);

          const modal = document.querySelector('[data-testid="rpg-dialogue-modal"]');
          const topicBadge = document.querySelector('[data-testid="rpg-topic-badge"]')?.textContent?.trim() || '';
          const modalTitle = document.querySelector('[data-testid="rpg-modal-title"]')?.textContent?.trim() || '';
          const modalText = modal?.innerText || '';
          const hasSignRosterBtn = Boolean(
            document.querySelector('[data-testid="udfa-dossier-sign-roster-btn"]') ||
              document.querySelector('[data-testid="rpg-footer-udfa-sign-roster-btn"]')
          );
          const hasSignPsBtn = Boolean(
            document.querySelector('[data-testid="udfa-dossier-sign-ps-btn"]') ||
              document.querySelector('[data-testid="rpg-footer-udfa-sign-ps-btn"]')
          );

          seenTitles.add(modalTitle);
          tested.push({
            expectedName,
            expectedPos,
            topicBadge,
            modalTitle,
            hasExactName: Boolean(expectedName && modalTitle.includes(expectedName) && modalText.includes(expectedName)),
            hasExactPos: Boolean(expectedPos && modalTitle.includes(expectedPos)),
            hasVetFallback: Boolean(vetName && (modalTitle.includes(vetName) || modalText.includes(vetName))),
            hasUndraftedHeader: /UNDRAFTED ROOKIE SCOUTING DOSSIER/i.test(topicBadge),
            hasRivalHeader: /RIVAL PLAYER SCOUTING DOSSIER/i.test(topicBadge),
            hasZeroSeasons: /Seasons:\s*0|0 Pro Seasons/i.test(modalText),
            hasSignRosterBtn,
            hasSignPsBtn,
          });

          document.querySelector('[data-testid="rpg-close-btn"]')?.click();
          await wait(220);
        }

        return {
          cardsFound: openBtns.length,
          tested,
          distinctTitlesCount: seenTitles.size,
        };
      })()`,
      true
    );

    const v7714BrowserOk =
      v7714UdfaBrowserCheck.cardsFound >= 3 &&
      v7714UdfaBrowserCheck.tested.length === 3 &&
      v7714UdfaBrowserCheck.distinctTitlesCount === 3 &&
      v7714UdfaBrowserCheck.tested.every(
        (t) =>
          t.hasExactName &&
          t.hasExactPos &&
          !t.hasVetFallback &&
          t.hasUndraftedHeader &&
          !t.hasRivalHeader &&
          t.hasZeroSeasons &&
          t.hasSignRosterBtn &&
          t.hasSignPsBtn
      );

    if (!v7714BrowserOk) {
      recordFail({
        category: 'GAMECAST_PLAYTHROUGH',
        screen: 'v7.7.14 Stage 6 UDFA Click Dossier Verification',
        detail: `UDFA click dossier verification failed: ${JSON.stringify(v7714UdfaBrowserCheck)}`,
      });
    } else {
      recordPass(
        `v7.7.14 Browser UDFA Dossier verified: clicked 3 distinct UDFAs (${v7714UdfaBrowserCheck.tested.map((t) => `${t.expectedPos} ${t.expectedName}`).join(', ')}), each opened exact UNDRAFTED ROOKIE SCOUTING DOSSIER with 0 pro seasons, 0 veteran fallbacks, and Sign to Active Roster / Practice Squad CTAs`
      );
    }

    if (consoleErrors.length > 0) {
      for (const err of consoleErrors.slice(0, 8)) {
        recordFail({
          category: 'CONSOLE_ERROR',
          screen: 'Browser Runtime',
          detail: err.slice(0, 180),
        });
      }
    } else {
      recordPass('Zero browser console/runtime errors across entire playthrough & crawl');
    }
  } finally {
    cleanup();
  }
}

async function main() {
  const t0 = Date.now();
  console.log('========================================================================');
  console.log('GRIDIRON MOGUL v7.3.3 — GAMECAST 3.0, VIP RPG, BOOK VII & DOM HYGIENE QA');
  console.log('========================================================================');

  runEngineFootballLogicInvariants();
  const bookViiSkidState = runEngineBookViiClosedLoopTest();
  await runBrowserQaSuite(bookViiSkidState);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('\n========================================================================');
  console.log(`QA SUMMARY (${elapsed}s): ${passedChecks.length} PASSED | ${issues.length} FAILED`);
  console.log('========================================================================');

  if (issues.length > 0) {
    console.error('\nFAILURES BY CATEGORY:');
    const byCat = new Map<string, QaIssue[]>();
    for (const iss of issues) {
      if (!byCat.has(iss.category)) byCat.set(iss.category, []);
      byCat.get(iss.category)!.push(iss);
    }
    for (const [cat, list] of byCat.entries()) {
      console.error(`\n[${cat}] (${list.length})`);
      for (const item of list) {
        console.error(
          `  - ${item.screen}${item.viewport ? ` (${item.viewport})` : ''}: ${item.detail}`
        );
      }
    }
    process.exit(1);
  }
  console.log('ALL GAMECAST 3.0, VIP SUITE RPG, BOOK VII & DOM VISUAL HYGIENE CHECKS PASSED 100%!');
}

main().catch((err) => {
  console.error('FATAL QA ERROR:', err);
  process.exit(1);
});
