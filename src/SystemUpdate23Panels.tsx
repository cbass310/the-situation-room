import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  Flame,
  Gavel,
  Handshake,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  LeagueState,
  OwnerPromiseOrGrudgeEntry,
  RpgNpcTarget,
} from './types';
import {
  buildSeasonRolloverChecklistState,
  evaluateCrossTabSynchronizationAudit,
} from './engine';
import { ModalPortal } from './ModalPortal';

export interface DeltaToastItem {
  id: string;
  label: string;
  tone: 'emerald' | 'amber' | 'rose' | 'indigo';
}

// ============================================================================
// 1. FLOATING DELTA TOAST STACK (TACTILE EXECUTIVE UI FEEDBACK)
// ============================================================================

export const FloatingDeltaToastStack: React.FC<{
  deltas: DeltaToastItem[];
}> = ({ deltas }) => {
  if (!deltas || deltas.length === 0) return null;

  return (
    <div className="fixed top-20 right-6 z-50 flex flex-col items-end gap-2 pointer-events-none">
      {deltas.map((d) => {
        const toneClasses =
          d.tone === 'emerald'
            ? 'bg-emerald-950/95 border-emerald-500/80 text-emerald-300 shadow-emerald-950/60'
            : d.tone === 'rose'
            ? 'bg-rose-950/95 border-rose-500/80 text-rose-300 shadow-rose-950/60'
            : d.tone === 'indigo'
            ? 'bg-indigo-950/95 border-indigo-500/80 text-indigo-200 shadow-indigo-950/60'
            : 'bg-amber-950/95 border-amber-500/80 text-amber-300 shadow-amber-950/60';

        return (
          <div
            key={d.id}
            className={`px-3.5 py-2 rounded-xl border-2 shadow-2xl backdrop-blur-md flex items-center gap-2 text-xs font-mono font-extrabold tracking-wide uppercase transition-all duration-300 ${toneClasses}`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// 2. OWNER RPG "PROMISE & GRUDGE LEDGER" & CROSS-TAB AUDIT DRAWER MODAL
// ============================================================================

interface OwnerPromiseAndGrudgeDrawerModalProps {
  state: LeagueState;
  onClose: () => void;
  onFulfillPromiseNow: (promiseId: string) => void;
  onBreakPromiseNow: (promiseId: string) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onOpenSeasonRolloverModal: () => void;
}

export const OwnerPromiseAndGrudgeDrawerModal: React.FC<
  OwnerPromiseAndGrudgeDrawerModalProps
> = ({
  state,
  onClose,
  onFulfillPromiseNow,
  onBreakPromiseNow,
  onOpenRpgModal,
  onOpenSeasonRolloverModal,
}) => {
  const [filterTab, setFilterTab] = useState<
    'ALL' | 'ACTIVE_PROMISE' | 'KEPT_PROMISE' | 'BROKEN_GRUDGE' | 'CROSS_TAB_AUDIT'
  >('ALL');

  const ledger = state.ownerPromisesLedger || [];
  const credibility = state.ownerCredibilityScore ?? 84;
  const activeCount = ledger.filter((p) => p.status === 'ACTIVE_PROMISE').length;
  const keptCount = ledger.filter((p) => p.status === 'KEPT_PROMISE').length;
  const brokenCount = ledger.filter((p) => p.status === 'BROKEN_GRUDGE').length;

  const audit = evaluateCrossTabSynchronizationAudit(state);

  const filteredEntries = ledger.filter((entry) => {
    if (filterTab === 'ALL' || filterTab === 'CROSS_TAB_AUDIT') return true;
    return entry.status === filterTab;
  });

  const handleOpenTargetRpg = (entry: OwnerPromiseOrGrudgeEntry) => {
    onOpenRpgModal({
      entityType: entry.entityType,
      entityId: entry.targetId,
    });
  };

  return (
    <ModalPortal backdropClassName="bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-slate-900 border border-slate-700/90 shadow-2xl">
        {/* Top Modal Header */}
        <div className="shrink-0 px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  OWNER RPG PROMISE & GRUDGE MEMORY LEDGER
                </h2>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold">
                  LOCKER ROOM &amp; BOARDROOM MEMORY
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Every deal, target mandate, contract extension vow, or boardroom IOU made in Face-to-Face RPG Dialogue is tracked on Advance Week.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSeasonRolloverModal}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              6-Step Season Rollover Console
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3.5 bg-slate-950/70 border-b border-slate-800">
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Owner Credibility Rating
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-xl font-extrabold font-mono ${
                  credibility >= 75
                    ? 'text-emerald-400'
                    : credibility >= 50
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {credibility}/100
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {credibility >= 80
                  ? 'Word is Ironclad'
                  : credibility >= 55
                  ? 'Pragmatic Dealmaker'
                  : 'Distrusted Boss'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-amber-500/30">
            <div className="text-[10px] font-mono uppercase text-amber-300">
              Active Promises Pending
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-extrabold font-mono text-amber-400">
                {activeCount}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Checked on Advance Week
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30">
            <div className="text-[10px] font-mono uppercase text-emerald-300">
              Kept Promises (+12 Morale)
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-extrabold font-mono text-emerald-400">
                {keptCount}
              </span>
              <span className="text-[10px] font-mono text-emerald-400/80">
                +8 Trust / +5 Cred
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-rose-500/30">
            <div className="text-[10px] font-mono uppercase text-rose-300">
              Broken Promises & Grudges
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-extrabold font-mono text-rose-400">
                {brokenCount}
              </span>
              <span className="text-[10px] font-mono text-rose-400/80">
                -25 Morale / Hold-In Risk
              </span>
            </div>
          </div>
        </div>

        {/* Filter Sub-Tab Pills */}
        <div className="shrink-0 px-6 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All Entries (${ledger.length})` },
                { id: 'ACTIVE_PROMISE', label: `Active Promises (${activeCount})` },
                { id: 'KEPT_PROMISE', label: `Kept Promises (${keptCount})` },
                { id: 'BROKEN_GRUDGE', label: `Broken / Grudges (${brokenCount})` },
                { id: 'CROSS_TAB_AUDIT', label: 'Cross-Tab Formula Audit (Live)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setFilterTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filterTab === t.id
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Season {state.seasonYear} · Week {state.week}
          </div>
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4">
          {filterTab === 'CROSS_TAB_AUDIT' ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/40">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  LIVE CROSS-TAB FORMULA & STATE SYNCHRONIZATION AUDIT
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Real-time verification showing how C-Suite ratings, Monday–Friday Practice Drills, Formation Sub-Packages, and the 31-Man Coaching Staff dynamically multiply offers and Sunday simulation probability across tabs.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Audit Card 1: C-Suite -> Stadium & Naming Rights */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      1. C-Suite → Naming Rights & Stadium Bonds
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                      ACTIVE SYNC
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1.5">
                    <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                      <span>Team President Corporate Partnerships ({audit.presPartnershipsRating} OVR):</span>
                      <span className="font-mono font-bold text-emerald-400">
                        +{audit.namingRightsBoostPct}% Naming/Jersey Patch Offers ({audit.namingRightsMultiplier}x)
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                      <span>Team President Civic Lobbying ({audit.presCivicRating} OVR):</span>
                      <span className="font-mono font-bold text-sky-400">
                        +{audit.civicBondBoostPct}% Public Stadium Bond & Relocation Subsidy Boost
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span>CEO Enterprise Finance ({audit.ceoFinanceRating} OVR):</span>
                      <span className="font-mono font-bold text-amber-300">
                        +{audit.ceoValuationBonusMult.toFixed(2)}x Enterprise Valuation Multiplier
                      </span>
                    </div>
                  </div>
                </div>

                {/* Audit Card 2: Mon-Fri Prep & 31-Coach Tree -> Gamecast Live */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                      2. Mon–Fri Drills + 31-Coach Tree → Sunday Gamecast Live
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                      +{audit.coachRep.simAdvantagePct}% TOTAL SIM EDGE
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1.5">
                    <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                      <span>Mon–Fri Practice Drills Tactical Bonus:</span>
                      <span className="font-mono font-bold text-emerald-400">
                        +{audit.prep.tacticalReadinessBonusOvr} OVR (Pass +{audit.prep.passEfficiencyPct}% · Press +{audit.prep.pressJamBonusPct}% · Trench +{audit.prep.trenchRunBlockPct}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                      <span>Tier 6 Quality Control + Research Analytics:</span>
                      <span className="font-mono font-bold text-sky-400">
                        +{audit.coachRep.qcCounterBonusPct}% Counter · +{audit.coachRep.analytics4thDownBonusPct}% 4th-Down WP
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span>Active Formation Sub-Packages:</span>
                      <span className="font-mono font-bold text-amber-300">
                        {state.formationSubPackages?.activeOffensePackage || '11_PERSONNEL_BASE'} / {state.formationSubPackages?.activeDefensePackage || 'NICKEL_5DB_SLOT'} (+{audit.coachRep.subPkgBonusPct}% Edge)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-8 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-slate-400 text-sm">
              No promises or grudges match the current filter. Click any Player, Coach, C-Suite Exec, Rival Owner, or Mayor/Council Member to open the Face-to-Face RPG Dialogue Modal and strike a deal.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((entry) => {
                const statusBadge =
                  entry.status === 'ACTIVE_PROMISE'
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : entry.status === 'KEPT_PROMISE'
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-500/40 text-rose-300';

                const statusLabel =
                  entry.status === 'ACTIVE_PROMISE'
                    ? `ACTIVE PROMISE · DUE WEEK ${entry.dueWeek}`
                    : entry.status === 'KEPT_PROMISE'
                    ? 'PROMISE KEPT (+12 MORALE / +8 TRUST)'
                    : 'BROKEN PROMISE / ACTIVE GRUDGE (-25 MORALE)';

                return (
                  <div
                    key={entry.id}
                    className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${statusBadge}`}
                        >
                          {statusLabel}
                        </span>
                        <button
                          onClick={() => handleOpenTargetRpg(entry)}
                          className="text-sm font-extrabold text-white hover:text-amber-300 underline decoration-dotted underline-offset-4 flex items-center gap-1 transition"
                          title="Click to open Face-to-Face RPG Dialogue Modal"
                        >
                          <span>{entry.targetName}</span>
                          <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                        </button>
                        <span className="text-xs text-slate-400">
                          ({entry.targetRole})
                        </span>
                      </div>

                      <p className="text-xs text-slate-200 font-medium">
                        {entry.promiseText}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono pt-1">
                        <span className="text-emerald-400">
                          ✓ If Kept: {entry.keptRewardSummary}
                        </span>
                        <span className="text-rose-400">
                          ✕ If Broken: {entry.brokenPenaltySummary}
                        </span>
                      </div>
                      {entry.resolutionNote && (
                        <div className="text-[11px] font-mono text-sky-300 bg-sky-950/40 border border-sky-500/30 rounded px-2.5 py-1 mt-1">
                          Resolution Log: {entry.resolutionNote}
                        </div>
                      )}
                    </div>

                    {entry.status === 'ACTIVE_PROMISE' && (
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => onFulfillPromiseNow(entry.id)}
                          className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Fulfill Promise Now
                        </button>
                        <button
                          onClick={() => onBreakPromiseNow(entry.id)}
                          className="px-3 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Break Vow
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. 6-STEP MULTI-SEASON ROLLOVER & OFFSEASON LAUNCH MODAL
// ============================================================================

interface SeasonRolloverChecklistModalProps {
  state: LeagueState;
  onClose: () => void;
  onAwardHonorsNow: () => void;
  onExecuteFullSeasonRollover: () => void;
}

export const SeasonRolloverChecklistModal: React.FC<
  SeasonRolloverChecklistModalProps
> = ({
  state,
  onClose,
  onAwardHonorsNow,
  onExecuteFullSeasonRollover,
}) => {
  const checklist =
    state.seasonRolloverChecklist || buildSeasonRolloverChecklistState(state);

  const steps = [
    {
      num: 1,
      title:
        '1. Crown Gridiron Bowl Champion & Award NFU Honors (MVP, OPOY, DPOY, COTY, EOTY, All-Union)',
      summary: checklist.step1Summary,
      ready: true,
      badge: state.honorsAwardedThisSeason ? 'HONORS AWARDED' : 'AUTO-AWARDS ON ROLLOVER',
    },
    {
      num: 2,
      title:
        '2. Reconcile CBA Article 13 LTBE vs. NLTBE Incentives into Next Year Salary Cap Carryover',
      summary: checklist.step2Summary,
      ready: true,
      badge: 'CBA ART. 13 VERIFIED',
    },
    {
      num: 3,
      title:
        '3. Process Veteran Retirements, Gridiron Pantheon Hall of Fame Score & Ring of Honor Eligibility',
      summary: checklist.step3Summary,
      ready: true,
      badge: 'GRIDIRON PANTHEON HOF ENGINE READY',
    },
    {
      num: 4,
      title:
        '4. Advance All Player/Staff Ages (+1), Decrement Contracts (-1) & Tick Multi-Year Stadium Build',
      summary: checklist.step4Summary,
      ready: true,
      badge: 'ROSTER & STADIUM CLOCK',
    },
    {
      num: 5,
      title:
        '5. Spin the 31-Man Coaching Carousel (Rival Poaching Interviews & Internal Promotions)',
      summary: checklist.step5Summary,
      ready: true,
      badge: '31-COACH CAROUSEL',
    },
    {
      num: 6,
      title:
        '6. Generate Fresh 250-Prospect Draft Class & New 18-Week Schedule (Prime-Time & Int’l Games)',
      summary: checklist.step6Summary,
      ready: true,
      badge: '250 PROSPECTS + 18 WEEKS',
    },
  ];

  return (
    <ModalPortal backdropClassName="bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-slate-900 border border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-gradient-to-r from-slate-900 via-emerald-950/50 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-tight">
                MULTI-SEASON DYNASTY ROLLOVER PIPELINE (SEASON {state.seasonYear} → SEASON{' '}
                {state.seasonYear + 1})
              </h2>
              <p className="text-xs text-slate-400">
                Hardened 6-Step End-of-Season Rollover Checklist — zero orphaned variables, full CBA carryover, stadium construction countdowns, and 250-prospect draft generation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6 Steps Checklist */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-xs font-mono font-extrabold shrink-0 mt-0.5">
                  ✓
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white">{s.title}</div>
                  <p className="text-xs text-slate-400 mt-1">{s.summary}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                {s.badge}
              </span>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {!state.honorsAwardedThisSeason ? (
            <button
              onClick={onAwardHonorsNow}
              className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-extrabold flex items-center gap-2 transition"
            >
              <Award className="w-4 h-4" />
              Step 1 Preview: Award {state.seasonYear} NFU Honors & All-Union First
            </button>
          ) : (
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {state.seasonYear} NFU Honors & All-Union Trophies Recorded
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
            >
              Close
            </button>
            <button
              onClick={() => {
                onExecuteFullSeasonRollover();
                onClose();
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-950/60 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Execute All 6 Rollover Steps & Launch Season {state.seasonYear + 1}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
