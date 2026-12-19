import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bug,
  Check,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  GraduationCap,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
  Wifi,
  X,
} from 'lucide-react';
import { CloudUserProfile, LeagueState } from './types';
import {
  SAVE_SCHEMA_VERSION,
  calculateForbesEnterpriseValuationB,
  calculateOwnerLegacyScore,
  estimateSerializedStateBytes,
  formatRecordWLT,
  getDynastySeasonNumber,
  getMaxRosterLimitForPhase,
  playMogulSfx,
  TERMINAL_MOGUL_ENGINE_MANIFEST,
} from './engine';
import {
  CloudSaveSlotSummary,
  DISTRIBUTION_CHANNEL,
  FEEDBACK_REPORTS_STORAGE_KEY,
  SUPABASE_GRIDIRON_MOGUL_SQL_SCHEMA,
  buildSupabaseAuthHeaders,
  buildValidatedStripeCheckoutUrl,
  deleteDynastyCloudSlot,
  fetchPremiumLicenseFromSupabase,
  isSupabaseLiveConfigured,
  loadCloudSaveSlotSummaries,
  loadRankedGlobalLeaderboardEntries,
  loadStoredSupabaseConfig,
  resolveIsFullGameUnlocked,
  restoreDynastyFromCloudSlot,
  saveDynastyToCloudSlotSync,
  saveStoredCloudUser,
  saveStoredSupabaseConfig,
  uploadDynastyToCloudSlot,
  upsertUserToGlobalLeaderboard,
} from './GlobalRankingsAndCloudSyncPanel';
import type { NavTabId } from './BentoDashboardAndCoachingHub';
import { SceneArtBanner } from './SceneArtBanner';
import { ModalPortal } from './ModalPortal';

// ============================================================================
// 1. INTERACTIVE 4-TAB OWNER'S MANUAL & NFU CBA RULEBOOK MODAL
// ============================================================================

export type OwnersManualTabId = 'revenue' | 'cba' | 'staff' | 'rpg';

interface OwnersManualAndCbaRulebookModalProps {
  isOpen: boolean;
  state: LeagueState;
  onClose: () => void;
  onStartQuickStartTour?: () => void;
  onNavigateTab?: (tab: NavTabId) => void;
}

export const OwnersManualAndCbaRulebookModal: React.FC<OwnersManualAndCbaRulebookModalProps> = ({
  isOpen,
  state,
  onClose,
  onStartQuickStartTour,
  onNavigateTab,
}) => {
  const [activeTab, setActiveTab] = useState<OwnersManualTabId>('revenue');

  const userTeam = useMemo(
    () => state.owners.find((o) => o.id === state.userTeamId) || state.owners[0],
    [state.owners, state.userTeamId]
  );
  const valuationB = useMemo(() => calculateForbesEnterpriseValuationB(state), [state]);
  const cbaFloor89M = Number(((state.salaryCap || 255) * 0.89).toFixed(1));
  const isLightMode = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';

  if (!isOpen) return null;

  const manualTabs: { id: OwnersManualTabId; label: string; shortLabel: string }[] = [
    {
      id: 'revenue',
      label: '💰 3-Bucket Revenue & Debt/Equity',
      shortLabel: '3-Bucket Revenue',
    },
    {
      id: 'cba',
      label: '⚖️ NFU Salary Cap, 89% Floor & Comp Picks',
      shortLabel: 'CBA Cap & Comp Picks',
    },
    {
      id: 'staff',
      label: '👔 6-Tier Coaching Tree, Postures & TCR',
      shortLabel: '6-Tier Staff & Postures',
    },
    {
      id: 'rpg',
      label: '🗣️ 20-Archetype RPG, Super-Agents & Chief of Staff',
      shortLabel: '20-Archetype RPG & Agents',
    },
  ];

  return (
    <ModalPortal
      data-testid="owners-manual-modal"
      data-theme={isLightMode ? 'light' : 'dark'}
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/40 shadow-2xl">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 bg-[#0f172a] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                Owner&apos;s Manual &amp; NFU CBA Rulebook
              </h2>
              <div className="text-xs font-mono text-slate-400">
                {userTeam.city} {userTeam.name} · Season {state.seasonYear} · Terminal Mogul Engine v
                {TERMINAL_MOGUL_ENGINE_MANIFEST.engineVersion}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onStartQuickStartTour && (
              <button
                type="button"
                data-testid="manual-launch-tour-btn"
                onClick={() => {
                  onClose();
                  onStartQuickStartTour();
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold whitespace-nowrap cursor-pointer transition"
              >
                🎓 3-Step Quick-Start Tour
              </button>
            )}
            <button
              type="button"
              data-testid="owners-manual-close-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer transition"
              title="Close Owner's Manual (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Segmented Tab Controls */}
        <div
          role="tablist"
          aria-label="Owner Manual Sections"
          className="shrink-0 px-5 py-2.5 bg-[#060911] border-b border-[#1f2b3e] flex flex-wrap gap-1.5"
        >
          {manualTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`subtab-manual-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white hover:bg-[#182235]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5 text-sm text-slate-200">
          {activeTab === 'revenue' && (
            <div data-testid="manual-panel-revenue" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <h3 className="text-base font-bold text-white">
                  The 3-Bucket Franchise Revenue Model, Venue Lifecycle &amp; Private Equity
                </h3>
                <span className="text-xs font-mono text-amber-300 tabular-nums">
                  Your Forbes Value: ${valuationB.toFixed(2)}B · Cash: ${state.liquidCash.toFixed(1)}M · Credit:{' '}
                  {state.creditDesk?.creditRating || 'AA'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="text-xs font-mono font-bold text-cyan-300">
                    BUCKET 1 · NATIONAL SHARED POOL
                  </div>
                  <div className="text-sm font-bold text-white">60/40 Broadcast &amp; Gate Split</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Every NFU club shares national TV/streaming rights equally and contributes 40% of
                    general-admission ticket receipts into the Visiting Team Pool. Bucket 1 keeps small
                    markets competitive while setting the league-wide Salary Cap floor.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-300">
                    BUCKET 2 · MUNICIPAL STADIUM &amp; ISD BONDS
                  </div>
                  <div className="text-sm font-bold text-white">
                    30–50 Yr Obsolescence &amp; City Hall
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Stadiums depreciate over a 30–50 year structural arc. Negotiate lease renewals,
                    ISD Tax Bonds for your Practice HQ Campus, and 7-seat City Council co-funding — or
                    leverage suburban dome land to protect condition and attendance.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="text-xs font-mono font-bold text-emerald-300">
                    BUCKET 3 · 100% UNSHARED OWNER CASH
                  </div>
                  <div className="text-sm font-bold text-white">
                    Suites, Sponsors, District Real Estate &amp; Merch
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Luxury Suites, Stadium Naming Rights, Jersey Patches, Offseason Concerts,
                    Surrounding Stadium District Real Estate (Hotel / Sportsbook / Mixed-Use), and
                    pro-shop merch bypass revenue sharing 100% — funding your Signing Bonus Escrow.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0e1524] border border-[#1f2b3e] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="font-bold text-white">
                    4-Lender Credit Desk (AAA to CCC) &amp; Surplus Debt Sweep
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Borrow strategically from the NFU G-4 Stadium Fund, Wall Street Syndicate, Sovereign
                    Wealth Bridge, or High-Yield Mezzanine desk. Keep Debt-to-Value healthy to hold an{' '}
                    <span className="font-mono text-emerald-300">AAA/AA</span> rating and sweep surplus
                    cash to crush interest drag before a Margin Call triggers below -$75M.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-bold text-white">
                    10% Private Equity Minority Stakes &amp; Mogul Legacy Score
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    You may sell up to a 10% passive Private Equity stake in your franchise to unlock
                    hundreds of millions in non-debt escrow liquidity. Career Global Rankings score your
                    dynasty via:{' '}
                    <span className="font-mono text-amber-300">
                      (Rings × 250) + (Wins × 12) + round(Valuation$B × 40) + Credibility
                    </span>
                    .
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cba' && (
            <div data-testid="manual-panel-cba" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <h3 className="text-base font-bold text-white">
                  NFU Salary Cap, 89% Cash Floor, Prorated Restructures &amp; Compensatory Picks
                </h3>
                <span className="text-xs font-mono text-emerald-300 tabular-nums">
                  Current Cap: ${(state.salaryCap || 255).toFixed(1)}M · Mandatory 89% Floor: $
                  {cbaFloor89M.toFixed(1)}M
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#1f2b3e]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#060911] text-slate-400 font-mono border-b border-[#1f2b3e]">
                    <tr>
                      <th className="p-3">CBA Mechanism</th>
                      <th className="p-3">Rule &amp; Master Ledger Impact</th>
                      <th className="p-3">Executive Strategy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2b3e] bg-[#111827]">
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">Hard Salary Cap</td>
                      <td className="p-3 text-slate-300">
                        Active 53-man cap hits + Dead Money cannot exceed the league cap ($
                        {(state.salaryCap || 255).toFixed(1)}M). Every dollar carries over cleanly year
                        to year.
                      </td>
                      <td className="p-3 text-emerald-300">
                        Balance rookie deals with 1–2 elite veteran cornerstones.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        Dead Money Acceleration
                      </td>
                      <td className="p-3 text-slate-300">
                        Cutting or trading a player accelerates all remaining unamortized signing bonus
                        proration onto your cap immediately.
                      </td>
                      <td className="p-3 text-amber-300">
                        Audit dead-cap hit before waiving high-bonus veterans.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        89% CBA Cash Floor
                      </td>
                      <td className="p-3 text-slate-300">
                        Teams must spend at least 89% of the cap (${cbaFloor89M.toFixed(1)}M) in cash
                        payroll or face mandatory NFPG Players Guild shortfall rebates.
                      </td>
                      <td className="p-3 text-cyan-300">
                        Front-load extensions or sign impact FAs in Offseason Stage 4.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        Signing Bonus Restructure
                      </td>
                      <td className="p-3 text-slate-300">
                        Converts base salary into a prorated signing bonus to free current-year Cap
                        Space — funded immediately out of Owner Liquid Cash Escrow!
                      </td>
                      <td className="p-3 text-emerald-300">
                        Cash-rich owners turn Bucket 3 profit into on-field cap space.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        Franchise &amp; Transition Tags
                      </td>
                      <td className="p-3 text-slate-300">
                        One guaranteed 1-year tag per offseason (Stage 2) retains a star expiring FA at
                        top-5 positional salary while negotiating a long-term deal.
                      </td>
                      <td className="p-3 text-amber-300">
                        Tag high-value QBs/EDGEs before Stage 4 Free Agency opens.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        3rd–5th Rd Comp Picks
                      </td>
                      <td className="p-3 text-slate-300">
                        Losing net qualifying 82+ OVR Free Agents to rival clubs automatically awards
                        bonus 3rd, 4th, and 5th Round Compensatory Draft Picks in Book IV.
                      </td>
                      <td className="p-3 text-cyan-300">
                        Let overpriced vets walk in Stage 4 to farm extra Day-2 draft capital.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'staff' && (
            <div data-testid="manual-panel-staff" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <h3 className="text-base font-bold text-white">
                  6-Tier Coaching Tree (35 Staff), Dynamic Team Postures &amp; Snap-Weighted TCR
                </h3>
                <span className="text-xs font-mono text-cyan-300">
                  Offseason Stage 1 Carousel · Living Player-to-Coach Pipeline
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2 text-xs">
                  <div className="font-mono font-bold text-amber-300">
                    6-TIER COACHING &amp; FRONT OFFICE HIERARCHY
                  </div>
                  <ul className="space-y-1.5 text-slate-300">
                    <li>
                      <strong className="text-white">Tier 1 — Executive &amp; HC:</strong> CEO, Team
                      President, General Manager, Head Coach &amp; Assistant Head Coach.
                    </li>
                    <li>
                      <strong className="text-white">Tier 2 — Coordinators:</strong> Offensive,
                      Defensive &amp; Special Teams Coordinators (drive weekly scheme bonuses).
                    </li>
                    <li>
                      <strong className="text-white">Tier 3 — Pass/Run Game Coordinators:</strong>{' '}
                      Coordinators-in-waiting for instant internal promotions when poached.
                    </li>
                    <li>
                      <strong className="text-white">Tiers 4 &amp; 5 — Position &amp; Asst Coaches:</strong>{' '}
                      Directly boost unit XP, snap development, and Apex Performance Lab outcomes.
                    </li>
                    <li>
                      <strong className="text-white">Tier 6 — Analytics, QC &amp; S&amp;C:</strong>{' '}
                      Cut soft-tissue injury fatigue, add 4th-down win probability, and scout opponent
                      tells.
                    </li>
                  </ul>
                  <p className="text-slate-400 pt-1">
                    Rival teams poach rising coordinators in Offseason Stage 1, while retiring NFU
                    legends automatically enter the coach free-agent pool with career badges.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2.5 text-xs">
                  <div className="font-mono font-bold text-emerald-300">
                    DYNAMIC IN-SEASON POSTURES &amp; INTERIM HEAD COACHES
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Every franchise in the 32-team league dynamically shifts between five postures
                    visible in <strong className="text-white">Standings → On-Field Power</strong> and
                    controllable for your club inside <strong className="text-white">👑 Suite</strong>:
                  </p>
                  <div className="grid grid-cols-1 gap-1 font-mono text-[11px]">
                    <div className="text-emerald-300">
                      🟢 ALL-IN BUYER — Aggressively bids draft capital for win-now stars
                    </div>
                    <div className="text-sky-300">
                      🔵 PLAYOFF BUBBLE — Balanced approach holding cap &amp; picks
                    </div>
                    <div className="text-amber-300">
                      🟠 HOT-SEAT PANIC — Front office under pressure; high trade urgency
                    </div>
                    <div className="text-rose-300">
                      🔴 FIRE-SALE SELLER — 20% trade discount to stockpile future picks
                    </div>
                    <div className="text-teal-300">
                      🌱 YOUTH EVALUATION — Prioritizes young backup snaps &amp; TCR growth
                    </div>
                  </div>
                  <p className="text-slate-300 pt-1 leading-relaxed">
                    <strong className="text-white">Interim HC Spark &amp; Snap-Weighted TCR:</strong>{' '}
                    Firing your HC mid-season promotes an Interim HC with a 3-week{' '}
                    <span className="font-mono text-amber-300">+4%</span> adrenaline spark. Meanwhile,
                    Talent Change Randomness (TCR) rewards young players earning live game snaps and
                    models realistic positional aging curves.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rpg' && (
            <div data-testid="manual-panel-rpg" className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <h3 className="text-base font-bold text-white">
                  20-Archetype Universal RPG, Super-Agents, Suite Turf Wars &amp; Chief of Staff
                </h3>
                <span className="text-xs font-mono text-amber-300">
                  4,800+ Clickable Living-World Humans
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="font-mono font-bold text-cyan-300">
                    EVERY NAMED PERSON IS CLICKABLE
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Click any player, position coach, coordinator, C-Suite exec, rival owner, rival GM,
                    media broadcaster, NFU Commissioner, municipal Mayor, or Super-Agent across all 21
                    tabs to open their interactive Dossier &amp; Executive Summit. Every choice
                    commits real cash, cap, morale, and chemistry outcomes across your franchise.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="font-mono font-bold text-amber-300">
                    MATHEMATICAL FRICTION &amp; 👑 OWNER&apos;S SUITE
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Underpaid 88+ OVR stars, high-cap veterans buried on 2nd string, or broken promises
                    automatically trigger Locker Room Hold-Ins and 2nd-Floor GM vs. HC / CEO Turf Wars
                    inside <strong className="text-white">👑 Suite</strong>.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="font-mono font-bold text-emerald-300">
                    THE 10 NAMED POWER SUPER-AGENTS
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Each agent represents dozens of NFU stars. Building elite relationships unlocks a{' '}
                    <strong className="text-emerald-300">5% Home-Team Discount</strong> on extensions
                    and Free Agency; burning bridges with fines or lowballs triggers a{' '}
                    <strong className="text-rose-300">+12% Grudge Tax</strong> across their entire
                    client roster.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2">
                  <div className="font-mono font-bold text-purple-300">
                    CHIEF OF STAFF (AUTO-DELEGATE &amp; AUTO-PILOT)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Your Chief of Staff (<strong className="text-white">Elena Rostova</strong>,{' '}
                    <strong className="text-white">Victor Thorne</strong>, or{' '}
                    <strong className="text-white">Marcus Vance</strong>) briefs you on urgent weekly
                    deadlines. Handle summits personally for maximum upside, click{' '}
                    <strong className="text-white">Auto-Delegate All</strong> for instant resolution, or
                    toggle <strong className="text-white">Auto-Pilot</strong> to fast-sim multi-year
                    dynasties.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 py-3 bg-[#060911] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="text-slate-400">
            Tip: Press <strong className="text-slate-200">Esc</strong> anytime to close modals.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateTab('suite');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#182235] border border-[#1f2b3e] text-amber-300 font-bold cursor-pointer"
              >
                Open 👑 Suite &rarr;
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold cursor-pointer"
            >
              Got It — Back to Boardroom
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 2. SKIPPABLE 3-STEP "FIRST 60 SECONDS" OWNER QUICK-START COACHMARK BAR
// ============================================================================

interface OwnerQuickStartCoachmarkBarProps {
  step: 1 | 2 | 3 | null;
  onChangeStep: (next: 1 | 2 | 3 | null) => void;
  onNavigateTab: (tab: NavTabId) => void;
  onOpenOwnersManual: () => void;
}

export const OwnerQuickStartCoachmarkBar: React.FC<OwnerQuickStartCoachmarkBarProps> = ({
  step,
  onChangeStep,
  onNavigateTab,
  onOpenOwnersManual,
}) => {
  if (!step) return null;

  const stepsMeta = {
    1: {
      pillLabel: 'Step 1/3: Chief of Staff & C-Suite Summit',
      title: 'Step 1/3: Chief of Staff & C-Suite Summit',
      body: 'Review weekly reports from your GM, Head Coach, CEO, and Team President. Meet personally for high-leverage RPG bonuses or click Auto-Delegate All to clear routine desk items in one click.',
      primaryLabel: 'Go to Dashboard',
      primaryTab: 'desk' as NavTabId,
      secondaryActions: [] as { label: string; tab: NavTabId }[],
    },
    2: {
      pillLabel: 'Step 2/3: Roster Depth Chart, 6-Tier Staff & Luxury Suite',
      title: 'Step 2/3: Roster Depth Chart, 6-Tier Staff & Luxury Suite',
      body: 'Drag-and-drop starters on your 3-deep Visual Depth Chart, manage all 35 staff across 6 tiers, and pivot your in-season posture or resolve hold-ins and 2nd-floor turf wars inside 👑 Suite.',
      primaryLabel: 'Open 👑 Suite',
      primaryTab: 'suite' as NavTabId,
      secondaryActions: [
        { label: 'Roster', tab: 'roster' as NavTabId },
        { label: 'Staff', tab: 'staff' as NavTabId },
      ],
    },
    3: {
      pillLabel: 'Step 3/3: Pre-Game Practice/Media Gate & Post-Game Box Score',
      title: 'Step 3/3: Pre-Game Practice/Media Gate & Post-Game Box Score',
      body: 'Click any matchup on the Schedule for Tale-of-the-Tape previews. Hit Sim Wk or Watch Live to inspect your Friday Practice Report & 3 Media Predictions, then award the Owner Game Ball in the Post-Game Box Score.',
      primaryLabel: 'Open Schedule',
      primaryTab: 'schedule' as NavTabId,
      secondaryActions: [],
    },
  };

  const current = stepsMeta[step];

  return (
    <div
      data-testid="onboarding-coachmark-bar"
      className="bg-[#0e172a] border border-cyan-500/45 rounded-xl px-4 py-3 shadow-lg space-y-2.5"
    >
      {/* All 3 Interactive Step Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {([1, 2, 3] as const).map((idx) => {
            const active = step === idx;
            return (
              <button
                key={idx}
                type="button"
                data-testid={`tour-step-${idx}`}
                onClick={() => onChangeStep(idx)}
                className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-400 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white border border-slate-700/80'
                }`}
              >
                {stepsMeta[idx].pillLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="coachmark-skip-btn"
          onClick={() => onChangeStep(null)}
          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-mono text-[11px] font-bold cursor-pointer whitespace-nowrap"
          title="Dismiss Quick-Start Tour"
        >
          ✕ Dismiss Tour
        </button>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-cyan-300">
              <span>{current.title}</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">First-Time Owner Quick-Start Tour</span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{current.body}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono text-xs">
          {current.secondaryActions.map((act) => (
            <button
              key={act.tab}
              type="button"
              onClick={() => onNavigateTab(act.tab)}
              className="px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#182235] border border-[#1f2b3e] text-slate-200 font-bold cursor-pointer whitespace-nowrap"
            >
              {act.label}
            </button>
          ))}
          <button
            type="button"
            data-testid="coachmark-jump-tab-btn"
            onClick={() => onNavigateTab(current.primaryTab)}
            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 font-bold cursor-pointer whitespace-nowrap"
          >
            {current.primaryLabel}
          </button>
          <button
            type="button"
            onClick={onOpenOwnersManual}
            className="px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#182235] border border-amber-500/35 text-amber-300 font-bold cursor-pointer whitespace-nowrap"
          >
            📖 Manual
          </button>
          {step > 1 && (
            <button
              type="button"
              data-testid="coachmark-prev-btn"
              onClick={() => onChangeStep((step - 1) as 1 | 2)}
              className="px-2.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#182235] border border-[#1f2b3e] text-slate-300 font-bold cursor-pointer whitespace-nowrap"
            >
              Back
            </button>
          )}
          {step < 3 ? (
            <button
              type="button"
              data-testid="coachmark-next-btn"
              onClick={() => onChangeStep((step + 1) as 2 | 3)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              Next Step &rarr;
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="coachmark-finish-btn"
              onClick={() => onChangeStep(null)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold cursor-pointer whitespace-nowrap"
            >
              Finish Tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PUBLIC ACCOUNT & DYNASTY SAVES CARD + DEVELOPER VAULT SUPABASE BACKEND DESK
// ============================================================================

export const SupabaseBackendVaultPanel: React.FC<{
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}> = ({ onNotify }) => {
  const [supabaseUrl, setSupabaseUrl] = useState<string>(
    () => loadStoredSupabaseConfig().supabaseUrl
  );
  const [supabaseAnonKey, setSupabaseAnonKey] = useState<string>(
    () => loadStoredSupabaseConfig().supabaseAnonKey
  );
  const [connectionStatus, setConnectionStatus] = useState<
    'IDLE' | 'TESTING' | 'LIVE_CONNECTED' | 'LOCAL_MIRROR'
  >(() => (isSupabaseLiveConfigured() ? 'LIVE_CONNECTED' : 'LOCAL_MIRROR'));
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  const handleTestAndConnectSupabase = async () => {
    const cleanUrl = supabaseUrl.trim();
    const cleanKey = supabaseAnonKey.trim();
    saveStoredSupabaseConfig({ supabaseUrl: cleanUrl, supabaseAnonKey: cleanKey });

    if (!cleanUrl.startsWith('https://') || cleanKey.length < 16) {
      setConnectionStatus('LOCAL_MIRROR');
      setStatusMessage(
        'No external Supabase project key entered — operating cleanly on IndexedDB Local Saves.'
      );
      onNotify('Saved backend preferences (IndexedDB local save engine active).', 'amber');
      return;
    }

    setConnectionStatus('TESTING');
    try {
      const res = await fetch(
        `${cleanUrl.replace(/\/$/, '')}/rest/v1/mogul_global_leaderboard?select=handle,mogul_score&limit=10`,
        {
          method: 'GET',
          headers: {
            apikey: cleanKey,
            Authorization: `Bearer ${cleanKey}`,
          },
        }
      );
      if (res.ok) {
        setConnectionStatus('LIVE_CONNECTED');
        setStatusMessage(
          `Connected live to ${cleanUrl} (HTTP ${res.status} · mogul_global_leaderboard reachable).`
        );
        onNotify('🟢 Connected to Live Supabase REST API!', 'emerald');
      } else {
        setConnectionStatus('LOCAL_MIRROR');
        setStatusMessage(
          `Credentials saved — endpoint returned HTTP ${res.status}. Run the SQL schema below in Supabase or continue using IndexedDB.`
        );
        onNotify(
          `Supabase credentials saved (HTTP ${res.status}) — Local IndexedDB fallback active.`,
          'amber'
        );
      }
    } catch {
      setConnectionStatus('LOCAL_MIRROR');
      setStatusMessage(
        'Credentials saved — offline/sandbox network fallback active (zero data lost).'
      );
      onNotify(
        'Supabase credentials saved — using offline IndexedDB fallback cleanly.',
        'amber'
      );
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_GRIDIRON_MOGUL_SQL_SCHEMA);
    } catch {
      // clipboard blocked in iframe
    }
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2400);
    onNotify('Copied Supabase PostgreSQL Schema (mogul_profiles, mogul_global_leaderboard, mogul_cloud_saves, mogul_feedback_reports + RLS).', 'emerald');
  };

  const isLive = connectionStatus === 'LIVE_CONNECTED';

  return (
    <div
      data-testid="vault-supabase-backend-panel"
      className="p-4 rounded-2xl bg-[#0b101b] border border-sky-500/35 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-400" />
            <span>Supabase Cloud Backend &amp; PostgreSQL Schema</span>
          </h3>
          <p className="text-[11px] font-mono text-slate-400 mt-0.5">
            Developer-only backend credentials (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY fallback). Hidden from public Settings.
          </p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold ${
            isLive
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
          }`}
        >
          {isLive ? '🟢 Live Supabase Connected' : '🟡 Local IndexedDB Mode'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-mono font-bold text-slate-300 mb-1">
            Supabase Project URL (VITE_SUPABASE_URL fallback)
          </label>
          <input
            type="url"
            data-testid="settings-supabase-url-input"
            value={supabaseUrl}
            onChange={(e) => setSupabaseUrl(e.target.value)}
            placeholder="https://your-project-ref.supabase.co"
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 text-xs font-mono text-white placeholder:text-slate-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-mono font-bold text-slate-300 mb-1">
            Supabase Public Anon Key (VITE_SUPABASE_ANON_KEY fallback)
          </label>
          <input
            type="text"
            data-testid="settings-supabase-anon-key-input"
            value={supabaseAnonKey}
            onChange={(e) => setSupabaseAnonKey(e.target.value)}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 text-xs font-mono text-white placeholder:text-slate-500 outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          data-testid="supabase-connect-btn"
          disabled={connectionStatus === 'TESTING'}
          onClick={handleTestAndConnectSupabase}
          className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#060911] font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
        >
          <Wifi className="w-3.5 h-3.5" />
          {connectionStatus === 'TESTING'
            ? 'Testing REST API...'
            : '🔌 Test & Connect Live Supabase REST API'}
        </button>
        <button
          type="button"
          data-testid="settings-copy-supabase-sql-btn"
          onClick={handleCopySql}
          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
        >
          {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedSql ? 'Copied SQL Schema!' : 'Copy Supabase SQL Schema'}
        </button>
      </div>

      {statusMessage && (
        <div
          data-testid="supabase-connect-status"
          className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center gap-2"
        >
          <Database className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="text-[11px] font-mono font-bold text-slate-400">
          Tables: mogul_profiles · mogul_global_leaderboard · mogul_cloud_saves · mogul_feedback_reports
        </div>
        <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-300 overflow-x-auto max-h-56 overflow-y-auto">
          {SUPABASE_GRIDIRON_MOGUL_SQL_SCHEMA}
        </pre>
      </div>
    </div>
  );
};

interface SupabaseCloudConfigAndSlotsDeskProps {
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  onRestoreCloudState: (loadedState: LeagueState) => void;
  onOpenCloudAuthModal: () => void;
  onRequirePaywall?: (featureLabel: string) => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
  onLeaderboardSynced?: () => void;
}

export const SupabaseCloudConfigAndSlotsDesk: React.FC<SupabaseCloudConfigAndSlotsDeskProps> = ({
  state,
  cloudUser,
  onRestoreCloudState,
  onOpenCloudAuthModal,
  onRequirePaywall,
  onNotify,
  onLeaderboardSynced,
}) => {
  const [cloudSlots, setCloudSlots] = useState<CloudSaveSlotSummary[]>(() =>
    loadCloudSaveSlotSummaries()
  );
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [syncingLeaderboard, setSyncingLeaderboard] = useState<boolean>(false);

  const rankedPreview = useMemo(
    () => loadRankedGlobalLeaderboardEntries(state, cloudUser),
    [state, cloudUser]
  );

  const formatSlotRecordWLT = (rawRecord: string | null): string => {
    if (!rawRecord) return '0-0-0';
    const parts = rawRecord.split('-');
    if (parts.length === 2) return `${parts[0]}-${parts[1]}-0`;
    return rawRecord;
  };

  const handleUploadSlot = async (slotIndex: 1 | 2 | 3) => {
    if (!resolveIsFullGameUnlocked(cloudUser, state) && onRequirePaywall) {
      onRequirePaywall('Dynasty Save Slots');
      return;
    }
    const sfxEnabled = !state.soundMuted && (state.leagueSettings?.soundEffectsEnabled ?? true);
    const sfxVol = state.leagueSettings?.sfxVolumePct ?? 75;
    setConfirmDeleteSlot(null);
    const syncSummary = saveDynastyToCloudSlotSync(slotIndex, state, cloudUser, false);
    setCloudSlots(loadCloudSaveSlotSummaries());
    playMogulSfx('LEDGER_COMMIT', { enabled: sfxEnabled, volumePct: sfxVol });

    setBusySlot(slotIndex);
    try {
      const res = await uploadDynastyToCloudSlot(slotIndex, state, cloudUser);
      setCloudSlots(loadCloudSaveSlotSummaries());
      onNotify(
        `Saved ${res.summary.teamName} (${res.summary.seasonYear} ${res.summary.phase} Wk ${res.summary.week}) to Save Slot ${slotIndex}!`,
        'emerald'
      );
    } catch {
      onNotify(`Saved ${syncSummary.teamName} to Save Slot ${slotIndex}.`, 'emerald');
    } finally {
      setBusySlot(null);
    }
  };

  const handleRestoreSlot = (slotIndex: 1 | 2 | 3) => {
    setConfirmDeleteSlot(null);
    const restored = restoreDynastyFromCloudSlot(slotIndex);
    if (!restored.state) {
      onNotify(`Save Slot ${slotIndex} is empty — save your current dynasty first.`, 'amber');
      return;
    }
    const sfxEnabled = !state.soundMuted && (state.leagueSettings?.soundEffectsEnabled ?? true);
    playMogulSfx('LEDGER_COMMIT', {
      enabled: sfxEnabled,
      volumePct: state.leagueSettings?.sfxVolumePct ?? 75,
    });
    onRestoreCloudState(restored.state);
    onNotify(
      `Loaded ${restored.meta?.teamName || 'Dynasty'} (${restored.meta?.seasonYear} ${
        restored.meta?.phase
      } Wk ${restored.meta?.week}) from Save Slot ${slotIndex}!`,
      'emerald'
    );
  };

  const handleDeleteSlot = async (slotIndex: 1 | 2 | 3) => {
    if (confirmDeleteSlot !== slotIndex) {
      setConfirmDeleteSlot(slotIndex);
      return;
    }
    setBusySlot(slotIndex);
    try {
      await deleteDynastyCloudSlot(slotIndex, cloudUser);
      setCloudSlots(loadCloudSaveSlotSummaries());
      setConfirmDeleteSlot(null);
      onNotify(`Deleted Dynasty Save Slot ${slotIndex}.`, 'amber');
    } finally {
      setBusySlot(null);
    }
  };

  const handlePublishGlobalScore = async () => {
    setSyncingLeaderboard(true);
    try {
      const res = await upsertUserToGlobalLeaderboard(state, cloudUser);
      const sfxEnabled = !state.soundMuted && (state.leagueSettings?.soundEffectsEnabled ?? true);
      playMogulSfx('LEDGER_COMMIT', {
        enabled: sfxEnabled,
        volumePct: state.leagueSettings?.sfxVolumePct ?? 75,
      });
      onLeaderboardSynced?.();
      onNotify(
        `Synced ${res.entry.handle} (#${res.globalRank} Global · ${res.entry.mogulScore} Legacy Score)!`,
        'emerald'
      );
    } finally {
      setSyncingLeaderboard(false);
    }
  };

  const isCloudLive = isSupabaseLiveConfigured();

  return (
    <section
      id="settings-section-account-saves"
      data-testid="supabase-cloud-config-desk"
      className="scroll-mt-28 bg-[#111827] border border-slate-800/80 rounded-2xl p-5 shadow-xl space-y-4"
    >
      {/* Clean Public Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Cloud className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              Account &amp; Dynasty Saves
            </h3>
          </div>
          <div className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-2">
            <span className={isCloudLive ? 'text-emerald-400 font-bold' : 'text-sky-300 font-bold'}>
              {isCloudLive ? 'Cloud Sync Active' : 'Local IndexedDB Saves Active'}
            </span>
            <span>·</span>
            <span>
              Owner: <strong className="text-white">{cloudUser?.handle || 'Local Owner'}</strong>
            </span>
            <span>·</span>
            <span>
              Legacy Score:{' '}
              <strong className="text-amber-300 tabular-nums">
                {rankedPreview.userEntry.mogulScore} (#{rankedPreview.userRank} Global)
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCloudAuthModal}
            className="px-3 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {cloudUser ? `Account: ${cloudUser.handle}` : 'Sign In / Switch Account'}
          </button>
          <button
            type="button"
            data-testid="settings-publish-leaderboard-btn"
            disabled={syncingLeaderboard}
            onClick={handlePublishGlobalScore}
            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
          >
            <Trophy className="w-3.5 h-3.5" />
            {syncingLeaderboard ? 'Syncing...' : 'Sync Global Score'}
          </button>
        </div>
      </div>

      {/* 3-Slot Dynasty Save Manager (Save · Load · Delete) */}
      <div
        data-testid="cloud-save-slots-grid"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        {cloudSlots.map((slot) => {
          const isConfirmingDelete = confirmDeleteSlot === slot.slotIndex;
          return (
            <div
              key={slot.slotKey}
              data-testid={`cloud-save-slot-${slot.slotIndex}`}
              className="p-3.5 rounded-xl bg-[#0b101b] border border-slate-800 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    Dynasty Save Slot {slot.slotIndex}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      slot.hasPayload ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {slot.hasPayload ? (slot.syncedToSupabase ? 'Cloud + Local' : 'Saved') : 'Empty'}
                  </span>
                </div>
                {slot.hasPayload ? (
                  <div className="text-[11px] font-mono text-slate-300 space-y-0.5 tabular-nums">
                    <div className="font-bold text-amber-300 truncate">{slot.teamName}</div>
                    <div>
                      {slot.seasonYear} · {slot.phase} Wk {slot.week} · {formatSlotRecordWLT(slot.record)}
                    </div>
                    <div className="text-slate-400">
                      Value ${(slot.valuationB ?? 0).toFixed(2)}B ·{' '}
                      {slot.savedAt ? new Date(slot.savedAt).toLocaleDateString() : 'Saved'}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500">
                    Open slot ready for your active dynasty.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid={`cloud-upload-slot-${slot.slotIndex}`}
                  disabled={busySlot === slot.slotIndex}
                  onClick={() => handleUploadSlot(slot.slotIndex)}
                  className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-200 font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap"
                >
                  <CloudUpload className="w-3 h-3 shrink-0" />
                  <span>{busySlot === slot.slotIndex ? '...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  data-testid={`cloud-restore-slot-${slot.slotIndex}`}
                  disabled={!slot.hasPayload || busySlot === slot.slotIndex}
                  onClick={() => handleRestoreSlot(slot.slotIndex)}
                  className="py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed border border-amber-500/40 text-amber-200 font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap"
                >
                  <CloudDownload className="w-3 h-3 shrink-0" />
                  <span>Load</span>
                </button>
                <button
                  type="button"
                  data-testid={`cloud-delete-slot-${slot.slotIndex}`}
                  disabled={!slot.hasPayload || busySlot === slot.slotIndex}
                  onClick={() => void handleDeleteSlot(slot.slotIndex)}
                  onMouseLeave={() => {
                    if (isConfirmingDelete) setConfirmDeleteSlot(null);
                  }}
                  className={`py-1.5 px-2 rounded-lg border font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                    isConfirmingDelete
                      ? 'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white'
                      : 'bg-rose-950/30 hover:bg-rose-950/60 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>{isConfirmingDelete ? 'Confirm?' : 'Delete'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

// ============================================================================
// 4. IN-GAME FEEDBACK & DIAGNOSTIC BUG SNAPSHOT REPORTER CARD
// ============================================================================

interface FeedbackAndBugSnapshotReporterCardProps {
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  capUsedM: number;
  capSpaceM: number;
  activeTab?: string;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const FeedbackAndBugSnapshotReporterCard: React.FC<
  FeedbackAndBugSnapshotReporterCardProps
> = ({ state, cloudUser, capUsedM, capSpaceM, activeTab = 'league_settings', onNotify }) => {
  const [category, setCategory] = useState<'Bug' | 'Balance' | 'UI Polish'>('Bug');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [receipt, setReceipt] = useState<{
    id: string;
    submittedAt: string;
    syncedLive: boolean;
  } | null>(null);

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const recordStr = formatRecordWLT(userTeam.wins, userTeam.losses, userTeam.ties);
  const quotaBytes = useMemo(() => estimateSerializedStateBytes(state), [state]);
  const quotaKb = Math.max(1, Math.round(quotaBytes / 1024));

  const handleSubmitFeedback = async () => {
    setSubmitting(true);
    try {
      const reportId = `fb_${Date.now().toString(36)}`;
      const submittedAt = new Date().toISOString();
      const handle = cloudUser?.handle || state.ownerProfile?.ownerName || 'Local Owner';
      const cleanNote =
        note.trim() ||
        `Automated diagnostic snapshot from ${userTeam.abbr} (${state.phase} Wk ${state.week})`;
      const diagnosticSnapshot = {
        reportId,
        submittedAt,
        schemaVersion: state.schemaVersion || SAVE_SCHEMA_VERSION,
        category,
        note: cleanNote,
        team: `${userTeam.city} ${userTeam.name} (${userTeam.abbr})`,
        seasonYear: state.seasonYear,
        dynastySeasonNumber: getDynastySeasonNumber(state),
        phase: state.phase,
        week: state.week,
        activeTab,
        record: recordStr,
        liquidCashM: Number(state.liquidCash.toFixed(2)),
        capUsedM: Number(capUsedM.toFixed(2)),
        capSpaceM: Number(capSpaceM.toFixed(2)),
        rosterCount: state.roster.length,
        rosterLimit: getMaxRosterLimitForPhase(state),
        valuationB: Number(calculateForbesEnterpriseValuationB(state).toFixed(2)),
        serializedSaveKb: quotaKb,
      };

      // Save to local feedback log
      try {
        const raw = localStorage.getItem(FEEDBACK_REPORTS_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const updated = [diagnosticSnapshot, ...(Array.isArray(list) ? list : [])].slice(0, 20);
        localStorage.setItem(FEEDBACK_REPORTS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota
      }

      // Attempt live Supabase POST when configured
      const cfg = loadStoredSupabaseConfig();
      let syncedLive = false;
      if (isSupabaseLiveConfigured(cfg)) {
        try {
          const res = await fetch(
            `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/mogul_feedback_reports`,
            {
              method: 'POST',
              headers: buildSupabaseAuthHeaders(cfg),
              body: JSON.stringify({
                user_handle: handle,
                category,
                note: cleanNote,
                schema_version: state.schemaVersion || SAVE_SCHEMA_VERSION,
                diagnostic_snapshot: diagnosticSnapshot,
              }),
            }
          );
          syncedLive = res.ok;
        } catch {
          syncedLive = false;
        }
      }

      setReceipt({ id: reportId, submittedAt, syncedLive });
      setNote('');

      // Copy compact JSON receipt to clipboard best-effort (non-blocking if iframe denies clipboard)
      try {
        void navigator.clipboard?.writeText(JSON.stringify(diagnosticSnapshot, null, 2)).catch(() => undefined);
      } catch {
        // ignore clipboard permissions
      }

      onNotify(
        `🐛 Feedback snapshot logged (${reportId}${
          syncedLive ? ' · Sent to Supabase' : ' · Local Receipt Copied'
        })!`,
        'emerald'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      data-testid="feedback-reporter-card"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-black uppercase tracking-wider text-white">
            Send Feedback / Bug Snapshot Reporter
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Save Size {quotaKb} KB / 1500 KB
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['Bug', 'Balance', 'UI Polish'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition ${
              category === cat
                ? 'bg-amber-400 text-[#060911]'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <textarea
        data-testid="feedback-note-input"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Describe a bug, CBA balance tweak, or UI polish idea..."
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-400 text-xs text-white placeholder:text-slate-500 outline-none resize-none"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          Snapshot: {userTeam.abbr} ({recordStr}) · {state.seasonYear} {state.phase} Wk {state.week}{' '}
          · Tab {activeTab} · Roster {state.roster.length}/{getMaxRosterLimitForPhase(state)}
        </span>
        <button
          type="button"
          data-testid="feedback-submit-btn"
          disabled={submitting}
          onClick={handleSubmitFeedback}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
        >
          <Send className="w-3.5 h-3.5" />
          {submitting ? 'Submitting...' : '📤 Submit Feedback & Diagnostic State Snapshot'}
        </button>
      </div>

      {receipt && (
        <div
          data-testid="feedback-receipt-banner"
          className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/45 text-xs font-mono text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Receipt <strong className="text-white">{receipt.id}</strong> logged at{' '}
            {new Date(receipt.submittedAt).toLocaleTimeString()} (
            {receipt.syncedLive ? 'Synced to mogul_feedback_reports' : 'Saved locally + JSON copied'}).
          </span>
        </div>
      )}
    </section>
  );
};

// ============================================================================
// 5. COMPACT IN-GAME FEEDBACK MODAL WRAPPER (LAUNCHED FROM UTILITY BAR)
// ============================================================================
interface QuickFeedbackReporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  capUsedM: number;
  capSpaceM: number;
  activeTab: string;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const QuickFeedbackReporterModal: React.FC<QuickFeedbackReporterModalProps> = ({
  isOpen,
  onClose,
  state,
  cloudUser,
  capUsedM,
  capSpaceM,
  activeTab,
  onNotify,
}) => {
  if (!isOpen) return null;
  return (
    <ModalPortal
      data-testid="quick-feedback-modal"
      backdropClassName="bg-black/75 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-slate-700 shadow-2xl">
        {/* Sticky Header */}
        <div className="shrink-0 px-4 py-3 bg-[#0f172a] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Bug className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-mono font-black uppercase tracking-wider text-white truncate">
              Quick Feedback &amp; Bug Snapshot
            </span>
          </div>
          <button
            type="button"
            data-testid="quick-feedback-close-btn"
            onClick={onClose}
            aria-label="Close Feedback Reporter"
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <FeedbackAndBugSnapshotReporterCard
            state={state}
            cloudUser={cloudUser}
            capUsedM={capUsedM}
            capSpaceM={capSpaceM}
            activeTab={activeTab}
            onNotify={onNotify}
          />
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 6. COMMERCIAL LAUNCH v7.0.0: $4.99 ONE-TIME STRIPE PAYWALL MODAL
// ============================================================================
interface StripePaywallModalProps {
  isOpen: boolean;
  triggerFeatureLabel?: string;
  cloudUser: CloudUserProfile | null;
  onClose: () => void;
  onOpenCloudAuthModal: () => void;
  onChangeCloudUser: (user: CloudUserProfile | null) => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const StripePaywallModal: React.FC<StripePaywallModalProps> = ({
  isOpen,
  triggerFeatureLabel = 'Season 2+ Full 50-Year Dynasty',
  cloudUser,
  onClose,
  onOpenCloudAuthModal,
  onChangeCloudUser,
  onNotify,
}) => {
  const [checkingLicense, setCheckingLicense] = useState(false);

  if (!isOpen) return null;

  const checkoutUrl = buildValidatedStripeCheckoutUrl(cloudUser);

  const handleAlreadyPurchased = async () => {
    if (!cloudUser) {
      onClose();
      onOpenCloudAuthModal();
      return;
    }
    setCheckingLicense(true);
    try {
      const uid = cloudUser.authUserId || cloudUser.id;
      const res = await fetchPremiumLicenseFromSupabase(uid);
      if (res.isPremiumUnlocked || DISTRIBUTION_CHANNEL !== 'WEB_STRIPE') {
        const updated: CloudUserProfile = {
          ...cloudUser,
          isPremiumUnlocked: true,
          premiumUnlockedAt: new Date().toISOString(),
          lastSyncedAt: new Date().toISOString(),
        };
        saveStoredCloudUser(updated);
        onChangeCloudUser(updated);
        onNotify('🔓 Full 50-Year Dynasty License verified! Welcome back, Owner.', 'emerald');
        onClose();
      } else {
        onNotify(
          res.checkedLive
            ? 'No active $4.99 license found yet for this account. Complete Stripe checkout or sign into your purchased email.'
            : 'Sign in with your purchased Supabase account or complete Stripe checkout to unlock.',
          'amber'
        );
      }
    } finally {
      setCheckingLicense(false);
    }
  };

  return (
    <ModalPortal
      data-testid="stripe-paywall-modal"
      backdropClassName="bg-black/80 backdrop-blur-md"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#090e18] border border-amber-400/55 shadow-2xl">
        {/* Sticky Header */}
        <div className="shrink-0">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400" />
          <div className="px-6 pt-5 pb-4 border-b border-slate-800/80 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-[10px] font-black uppercase tracking-wider mb-2">
                <span>SEASON 1 FREE DEMO COMPLETE</span>
              </div>
              <h2 className="text-xl font-black text-white leading-tight">
                🔓 Unlock Full 50-Year Dynasty — $4.99 One-Time
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-1">
                Requested feature: <strong className="text-amber-300">{triggerFeatureLabel}</strong>
              </p>
            </div>
            <button
              type="button"
              data-testid="stripe-paywall-close-btn"
              onClick={onClose}
              aria-label="Close Unlock Modal"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-4">
          <div className="rounded-xl bg-slate-900/85 border border-slate-800 p-4 space-y-2.5 text-xs">
            <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
              ONE-TIME LIFETIME OWNERSHIP · ZERO SUBSCRIPTIONS · ZERO MICROTRANSACTIONS
            </div>
            <ul className="space-y-2 text-slate-200">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Full 50-Season Dynasties + Endless Sandbox Mode</strong>{' '}
                  with 50-Year Legacy Retirement Ceremony
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">3-Slot Supabase Cloud Saves</strong> synced across
                  Desktop, Tablet, and Mobile PWA
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Global Owner &amp; Mogul Leaderboard</strong> ranking
                  verification
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">33rd/34th Franchise Expansion &amp; Relocation</strong>{' '}
                  with automatic division realignment
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Custom JSON Roster &amp; League Mods</strong> import
                  and community sharing
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 px-6 py-4 bg-[#060911] border-t border-slate-800/80 space-y-2.5">
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="stripe-paywall-checkout-link"
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-[#060911] font-mono font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/60 transition"
          >
            <span>💳 Unlock Forever via Stripe ($4.99 One-Time)</span>
          </a>

          <button
            type="button"
            disabled={checkingLicense}
            data-testid="stripe-paywall-refresh-license-btn"
            onClick={handleAlreadyPurchased}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white font-mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <span>
              {checkingLicense
                ? 'Checking Supabase License...'
                : '🔑 Already Purchased? Sign In / Refresh License'}
            </span>
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 7. COMMERCIAL LAUNCH v7.0.0: 50-YEAR DYNASTY LEGACY & RETIREMENT CEREMONY
// ============================================================================
interface Dynasty50YearLegacyModalProps {
  isOpen: boolean;
  state: LeagueState;
  cloudUser: CloudUserProfile | null;
  onLockToGlobalLeaderboard: () => Promise<void> | void;
  onStartNew50YearDynasty: () => void;
  onContinueEndlessMode: () => void;
  onClose: () => void;
}

export const Dynasty50YearLegacyModal: React.FC<Dynasty50YearLegacyModalProps> = ({
  isOpen,
  state,
  cloudUser,
  onLockToGlobalLeaderboard,
  onStartNew50YearDynasty,
  onContinueEndlessMode,
  onClose,
}) => {
  const [lockingScore, setLockingScore] = useState(false);
  const [scoreLocked, setScoreLocked] = useState(false);

  if (!isOpen) return null;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const history = state.franchiseHistory || [];
  const totalWins = history.reduce((sum, h) => sum + (h.wins || 0), 0) + (userTeam.wins || 0);
  const totalLosses = history.reduce((sum, h) => sum + (h.losses || 0), 0) + (userTeam.losses || 0);
  const totalTies =
    history.reduce((sum, h) => sum + ((h as unknown as { ties?: number }).ties || 0), 0) +
    (userTeam.ties || 0);
  const totalRings =
    history.filter((h) => h.playoffResult.toLowerCase().includes('champion')).length +
    (state.playoffs?.championId === state.userTeamId ? 1 : 0);
  const currentValuationB = calculateForbesEnterpriseValuationB(state);
  const peakValuationB = Math.max(
    currentValuationB,
    ...history.map((h) => (h as unknown as { valuationB?: number }).valuationB || 0)
  );
  const legacyScore = calculateOwnerLegacyScore(state);
  const dynastyYear = getDynastySeasonNumber(state);

  const handleLockScore = async () => {
    setLockingScore(true);
    try {
      await onLockToGlobalLeaderboard();
      setScoreLocked(true);
    } finally {
      setLockingScore(false);
    }
  };

  return (
    <ModalPortal
      data-testid="dynasty-50-year-finale-modal"
      backdropClassName="bg-black/85 backdrop-blur-md"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#080d17] border-2 border-amber-400/70 shadow-2xl">
        {/* Sticky Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 bg-[#0b101b] border-b border-amber-500/30 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-black uppercase tracking-widest mb-1.5">
              <Trophy className="w-3.5 h-3.5" />
              <span>SEASON {dynastyYear} / 50 · CAREER PINNACLE</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight">
              🏆 50-YEAR DYNASTY LEGACY &amp; GRIDIRON PANTHEON RETIREMENT CEREMONY
            </h2>
            <p className="text-xs font-mono text-slate-300 mt-1">
              {state.ownerProfile?.ownerName || userTeam.ownerName} · {userTeam.city}{' '}
              {userTeam.name} ({state.seasonYear})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 50-Year Legacy Ceremony"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <SceneArtBanner
            sceneId="honorsGala"
            heightClass="h-36 sm:h-44"
            teamColor={userTeam.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
            className="rounded-none border-x-0 border-t-0"
          >
            <div className="flex flex-wrap items-end justify-between gap-2 w-full">
              <div className="text-[10px] font-mono font-black uppercase tracking-widest text-amber-300 drop-shadow">
                Gridiron Pantheon · 50-Year Dynasty Retirement Gala
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-amber-400/50 text-[10px] font-mono text-amber-300 font-bold">
                {totalRings} {totalRings === 1 ? 'Ring' : 'Rings'} · Score {legacyScore.toLocaleString()}
              </span>
            </div>
          </SceneArtBanner>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">50-Year W-L-T</div>
                <div className="text-lg font-black text-white tabular-nums mt-1">
                  {formatRecordWLT(totalWins, totalLosses, totalTies)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/35">
                <div className="text-[10px] text-amber-300 uppercase">Gridiron Bowl Rings</div>
                <div className="text-lg font-black text-amber-300 tabular-nums mt-1">
                  {totalRings} {totalRings === 1 ? 'Ring' : 'Rings'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/35">
                <div className="text-[10px] text-emerald-300 uppercase">Peak Valuation</div>
                <div className="text-lg font-black text-emerald-400 tabular-nums mt-1">
                  ${peakValuationB.toFixed(2)}B
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/35">
                <div className="text-[10px] text-cyan-300 uppercase">HOF Mogul Score</div>
                <div className="text-lg font-black text-cyan-300 tabular-nums mt-1">
                  {legacyScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/35 text-xs text-slate-200 leading-relaxed">
              Half a century of salary-cap chess, franchise-defining drafts, stadium bond financing,
              and NFU Owners Meetings votes culminates in your permanent enshrinement inside the{' '}
              <strong className="text-amber-300">Gridiron Pantheon</strong>. Lock your official
              50-year score to the Global Mogul Leaderboard or continue running your empire in
              Endless Sandbox Mode.
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-4 bg-[#060911] border-t border-slate-800 space-y-2.5">
          <button
            type="button"
            disabled={lockingScore}
            data-testid="dynasty-50-lock-leaderboard-btn"
            onClick={handleLockScore}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 hover:brightness-110 text-[#060911] font-mono font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition"
          >
            <span>
              {scoreLocked
                ? '✅ Final 50-Year Score Locked to Global Leaderboard!'
                : lockingScore
                ? 'Locking 50-Year Score...'
                : `☁️ Lock Final 50-Year Score to Global Leaderboard${
                    cloudUser ? ` (@${cloudUser.handle})` : ''
                  }`}
            </span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="dynasty-50-start-new-btn"
              onClick={onStartNew50YearDynasty}
              className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-mono text-xs font-bold cursor-pointer transition"
            >
              🏛️ Start New 50-Year Dynasty
            </button>
            <button
              type="button"
              data-testid="dynasty-50-continue-endless-btn"
              onClick={onContinueEndlessMode}
              className="py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 font-mono text-xs font-extrabold cursor-pointer transition"
            >
              ♾️ Continue in Endless Sandbox Mode
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

