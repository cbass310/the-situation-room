import React, { useState } from 'react';
import {
  Crown,
  Settings,
  X,
  CheckCircle2,
  ShieldAlert,
  Building2,
  ClipboardList,
  MessageSquare,
  Plane,
  Sparkles,
} from 'lucide-react';
import {
  AccountabilityGrade,
  CeoMandateId,
  GmMandateId,
  HcMandateId,
  LeagueState,
  OwnerMandatesState,
  RpgNpcTarget,
  TeamStatusPostureId,
} from './types';
import {
  CEO_MANDATE_CATALOG,
  GM_MANDATE_CATALOG,
  HC_MANDATE_CATALOG,
  buildInitialExecutiveSummitState,
  evaluateOwnerMandateAccountability,
  fmtM2,
  generateWeeklyExecutiveSummitReport,
  isStaffSeatNameVacant,
} from './engine';
import { getTeamPostureBadgeMeta } from './terminalMogulEngine';
import { ModalPortal } from './ModalPortal';

const MASTER_POSTURE_QUICK_OPTIONS: Array<{
  id: TeamStatusPostureId;
  label: string;
  syncSummary: string;
}> = [
  {
    id: 'ALL_IN_BUYER',
    label: '🟢 All-In Buyer',
    syncSummary: 'HC: Win Now (Playoffs) · GM: All-In Contender · CEO: Venue & Sponsors',
  },
  {
    id: 'PLAYOFF_BUBBLE',
    label: '🔵 Playoff Bubble',
    syncSummary: 'HC: Fix Weakest Unit · GM: Draft & Core Focus · CEO: 90%+ Fan Pulse',
  },
  {
    id: 'FIRE_SALE_SELLER',
    label: '🔴 Fire-Sale Seller',
    syncSummary: 'HC: Rebuild & Play Youth · GM: Clean Cap & Debt · CEO: Pay Down Debt',
  },
  {
    id: 'YOUTH_EVALUATION',
    label: '🌱 Youth Evaluation & Rebuild',
    syncSummary: 'HC: Rebuild & Play Youth · GM: Draft & Core Focus · CEO: Pay Down Debt',
  },
];

function gradeBadgeColor(grade: AccountabilityGrade): string {
  if (grade.startsWith('A')) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
  }
  if (grade.startsWith('B')) {
    return 'bg-sky-500/20 text-sky-300 border-sky-500/50';
  }
  if (grade.startsWith('C')) {
    return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
  }
  return 'bg-rose-500/25 text-rose-300 border-rose-500/60';
}

// ============================================================================
// 1. OWNER'S MANDATE COMPACT CARD (REPLACES STATIC OBJECTIVES ON DASHBOARD)
// ============================================================================

export interface OwnerMandatesCompactCardProps {
  state: LeagueState;
  onUpdateMandates?: (next: Partial<OwnerMandatesState>) => void;
  onPivotFranchisePosture?: (posture: TeamStatusPostureId) => void;
  onOpenOwnerSuite?: () => void;
}

export const OwnerMandatesCompactCard: React.FC<OwnerMandatesCompactCardProps> = ({
  state,
  onUpdateMandates,
  onPivotFranchisePosture,
  onOpenOwnerSuite,
}) => {
  const [setterOpen, setSetterOpen] = useState(false);
  const evalData = evaluateOwnerMandateAccountability(state);
  const { mandates, hc, gm, ceo } = evalData;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const activePosture: TeamStatusPostureId =
    state.franchiseStatusPosture || userTeam?.franchiseStatusPosture || 'PLAYOFF_BUBBLE';
  const postureMeta = getTeamPostureBadgeMeta(activePosture);

  const rows = [
    { label: 'HC', item: hc },
    { label: 'GM', item: gm },
    { label: 'CEO', item: ceo },
  ];

  return (
    <>
      <div
        data-testid="dashboard-owner-mandates-card"
        className="xl:col-span-4 bg-[#080d18] border border-amber-500/40 rounded-lg p-3 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-mono font-bold text-amber-300 whitespace-nowrap">
            📜 Your Owner Mandates
          </div>
          <button
            type="button"
            data-testid="open-mandate-setter-btn"
            onClick={() => setSetterOpen(true)}
            className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-mono text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <Settings className="w-3 h-3" />
            <span>Set Mandates</span>
          </button>
        </div>

        <div className="space-y-1.5 text-[11px]">
          {rows.map(({ label, item }) => (
            <div
              key={label}
              data-testid={`dashboard-mandate-row-${item.roleKey}`}
              className="flex items-center justify-between gap-1.5 bg-[#0d1424] border border-[#1f2b3e] rounded px-2.5 py-1.5 min-w-0"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono font-bold text-slate-400 text-[10px] shrink-0">
                  {label}:
                </span>
                <span
                  data-testid={`dashboard-mandate-label-${item.roleKey}`}
                  className="text-slate-100 text-[11px] font-medium leading-tight whitespace-normal break-words"
                >
                  {item.mandateEmoji} {item.mandateShortLabel}
                </span>
              </div>
              <span
                data-testid={`mandate-grade-${item.roleKey}`}
                className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-extrabold shrink-0 whitespace-nowrap ${gradeBadgeColor(
                  item.grade
                )}`}
                title={item.rationale}
              >
                {item.grade}
              </span>
            </div>
          ))}
        </div>

        {(hc.eligibleForCauseZeroBuyout ||
          gm.eligibleForCauseZeroBuyout ||
          ceo.eligibleForCauseZeroBuyout) && (
          <div className="text-[10px] font-mono text-rose-300 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 shrink-0" />
            <span>D/F Grade: $0 Buyout &quot;For Cause&quot; Firing Unlocked</span>
          </div>
        )}

        {onOpenOwnerSuite && (
          <button
            type="button"
            data-testid="dashboard-open-owner-suite-btn"
            onClick={onOpenOwnerSuite}
            className="w-full mt-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-400/50 font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <span>👑 Open Owner&apos;s Suite &rarr;</span>
          </button>
        )}
      </div>

      {/* INTERACTIVE OWNER'S MANDATE & ACCOUNTABILITY SETTER MODAL */}
      {setterOpen && (
        <ModalPortal
          data-testid="owner-mandate-setter-modal"
          backdropClassName="bg-black/75 backdrop-blur-sm"
        >
          <div className="bg-[#0b101b] border border-amber-400/50 rounded-xl max-w-4xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="shrink-0 px-5 py-4 border-b border-[#1f2b3e] flex items-center justify-between gap-3 bg-[#0b101b]">
              <div>
                <div className="text-xs font-mono text-amber-400 font-bold uppercase flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" />
                  Billionaire Owner Governance Desk
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  📜 Owner&apos;s Mandate &amp; Accountability Setter
                </h3>
              </div>
              <button
                type="button"
                data-testid="close-mandate-setter-btn"
                onClick={() => setSetterOpen(false)}
                className="p-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
              <p className="text-xs text-slate-300 leading-relaxed">
                You own the franchise—your Head Coach, General Manager, and C-Suite execute{' '}
                <strong className="text-white">your</strong> binding directives. Any executive
                finishing with a <strong className="text-rose-300">D or F</strong> Accountability
                Grade can be terminated on Black Monday{' '}
                <strong className="text-amber-300">For Cause (0% Buyout Cost)</strong>.
              </p>

              {/* Master Franchise Posture 4-Pill Quick Sync Bar */}
              <div className="bg-[#111827] border border-cyan-500/35 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-cyan-300 uppercase">
                    Master Franchise Posture (Synchronized with 👑 Suite &amp; 👔 Staff)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-bold">
                    Active: {postureMeta.badgeLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {MASTER_POSTURE_QUICK_OPTIONS.map((pOpt) => {
                    const isPostureActive = activePosture === pOpt.id;
                    return (
                      <button
                        key={pOpt.id}
                        type="button"
                        data-testid={`modal-posture-pill-${pOpt.id}`}
                        onClick={() => onPivotFranchisePosture?.(pOpt.id)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                          isPostureActive
                            ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold ring-1 ring-cyan-400/60'
                            : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-mono font-bold">{pOpt.label}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                          {pOpt.syncSummary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1. Head Coach Mandate */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                    1. Head Coach Mandate — {hc.execName.toUpperCase().includes('VACANT') ? 'Seat Vacant' : `HC ${hc.execName}`}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-xs font-bold ${gradeBadgeColor(
                      hc.grade
                    )}`}
                  >
                    Live Grade: {hc.grade} ({hc.rationale})
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {HC_MANDATE_CATALOG.map((opt) => {
                    const active = mandates.hcMandate === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mandate-option-hc-${opt.id}`}
                        onClick={() => onUpdateMandates?.({ hcMandate: opt.id })}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/60'
                            : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-bold text-white flex items-center justify-between gap-2">
                          <span>
                            {opt.emoji} {opt.shortLabel}
                          </span>
                          {active && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1.5">
                          {opt.directiveEffect}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300/90 mt-1">
                          {opt.accountabilityRule}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. General Manager Mandate */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono font-bold text-cyan-400 uppercase">
                    2. General Manager Mandate — {gm.execName.toUpperCase().includes('VACANT') ? 'Seat Vacant' : `GM ${gm.execName}`}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-xs font-bold ${gradeBadgeColor(
                      gm.grade
                    )}`}
                  >
                    Live Grade: {gm.grade} ({gm.rationale})
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {GM_MANDATE_CATALOG.map((opt) => {
                    const active = mandates.gmMandate === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mandate-option-gm-${opt.id}`}
                        onClick={() => onUpdateMandates?.({ gmMandate: opt.id })}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-400 ring-1 ring-cyan-400/60'
                            : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-bold text-white flex items-center justify-between gap-2">
                          <span>
                            {opt.emoji} {opt.shortLabel}
                          </span>
                          {active && <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1.5">
                          {opt.directiveEffect}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300/90 mt-1">
                          {opt.accountabilityRule}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. CEO & Team President Mandate */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                    3. CEO &amp; Team President Mandate — {ceo.execName}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-xs font-bold ${gradeBadgeColor(
                      ceo.grade
                    )}`}
                  >
                    Live Grade: {ceo.grade} ({ceo.rationale})
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {CEO_MANDATE_CATALOG.map((opt) => {
                    const active = mandates.ceoMandate === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mandate-option-ceo-${opt.id}`}
                        onClick={() => onUpdateMandates?.({ ceoMandate: opt.id })}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/60'
                            : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                        }`}
                      >
                        <div className="text-xs font-bold text-white flex items-center justify-between gap-2">
                          <span>
                            {opt.emoji} {opt.shortLabel}
                          </span>
                          {active && <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1.5">
                          {opt.directiveEffect}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300/90 mt-1">
                          {opt.accountabilityRule}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            <div className="shrink-0 px-5 py-3.5 border-t border-[#1f2b3e] bg-[#0b101b] flex justify-end">
              <button
                type="button"
                data-testid="save-mandate-setter-btn"
                onClick={() => setSetterOpen(false)}
                className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
              >
                ✓ Lock Binding Franchise Mandates
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
};

// ============================================================================
// 2. FULL OWNER MANDATES & ACCOUNTABILITY BOARD (FOR STAFF -> EXECUTIVES)
// ============================================================================

export interface OwnerMandatesFullBoardPanelProps {
  state: LeagueState;
  onUpdateMandates: (next: Partial<OwnerMandatesState>) => void;
  onPivotFranchisePosture?: (posture: TeamStatusPostureId) => void;
  onFireForCauseZeroBuyout?: (roleKey: 'hc' | 'gm' | 'ceo') => void;
  columnMode?: boolean;
}

export const OwnerMandatesFullBoardPanel: React.FC<OwnerMandatesFullBoardPanelProps> = ({
  state,
  onUpdateMandates,
  onPivotFranchisePosture,
  onFireForCauseZeroBuyout,
  columnMode = false,
}) => {
  const { mandates, hc, gm, ceo } = evaluateOwnerMandateAccountability(state);
  const hcVacant = isStaffSeatNameVacant(hc.execName);
  const gmVacant = isStaffSeatNameVacant(gm.execName);
  const ceoVacant = isStaffSeatNameVacant(ceo.execName);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const activePosture: TeamStatusPostureId =
    state.franchiseStatusPosture || userTeam?.franchiseStatusPosture || 'PLAYOFF_BUBBLE';
  const postureMeta = getTeamPostureBadgeMeta(activePosture);

  return (
    <div
      data-testid="executives-owner-mandates-panel"
      className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-3">
        <div>
          <div className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" />
            Owner Governance &amp; Accountability Scorecard
          </div>
          <h3 className="text-base font-bold text-white mt-0.5">
            📜 Your Binding Franchise Mandates (HC · GM · CEO/President)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="staff-executives-active-posture-badge"
            className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-mono font-bold text-cyan-300"
          >
            Active Posture: {postureMeta.badgeLabel}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-[11px] font-mono text-slate-300">
            D/F Grade = $0 Buyout &quot;For Cause&quot; Dismissal
          </span>
        </div>
      </div>

      {/* 4 MASTER FRANCHISE POSTURE QUICK-SELECT PILLS (SYNCHRONIZES HC, GM & CEO MANDATES) */}
      <div
        data-testid="staff-executives-posture-pills-bar"
        className="bg-[#0b101b] border border-cyan-500/30 rounded-xl p-3 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-cyan-300 font-bold">
            🔄 Master Franchise Posture Quick-Select
          </span>
        </div>
        <div className={columnMode ? 'grid grid-cols-2 gap-1.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2'}>
          {MASTER_POSTURE_QUICK_OPTIONS.map((pOpt) => {
            const isActive = activePosture === pOpt.id;
            return (
              <button
                key={pOpt.id}
                type="button"
                data-testid={`staff-posture-pill-${pOpt.id}`}
                onClick={() => onPivotFranchisePosture?.(pOpt.id)}
                className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/20 border-cyan-400 text-white ring-1 ring-cyan-400 shadow'
                    : 'bg-[#111827] hover:bg-[#182235] border-[#1f2b3e] text-slate-300'
                }`}
              >
                <div className="text-xs font-mono font-bold flex items-center justify-between gap-1">
                  <span>{pOpt.label}</span>
                  {isActive && (
                    <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-[#060911] text-[9px] font-extrabold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-1 line-clamp-1">
                  {pOpt.syncSummary}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className={columnMode ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 lg:grid-cols-3 gap-3.5'}>
        {/* HC Column */}
        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-emerald-400 font-bold uppercase">
                Head Coach Mandate
              </div>
              <div className={`text-sm font-bold truncate ${hcVacant ? 'text-rose-400' : 'text-white'}`}>
                {hcVacant ? '🚨 SEAT VACANT — Head Coach Search' : hc.execName}
              </div>
            </div>
            {hcVacant ? (
              <span
                data-testid="staff-mandate-grade-hc"
                className="px-2 py-1 rounded border font-mono text-[10px] font-extrabold shrink-0 bg-rose-500/20 text-rose-300 border-rose-500/50"
              >
                VACANT
              </span>
            ) : (
              <span
                data-testid="staff-mandate-grade-hc"
                className={`px-2 py-1 rounded border font-mono text-xs font-extrabold shrink-0 ${gradeBadgeColor(
                  hc.grade
                )}`}
              >
                {hc.grade}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {hcVacant
              ? 'Appoint a Head Coach in Coaches or Staff Free Agency — selected mandate will apply immediately upon hire.'
              : hc.rationale}
          </div>
          <div className="space-y-1.5">
            {HC_MANDATE_CATALOG.map((opt) => {
              const active = mandates.hcMandate === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`staff-hc-mandate-btn-${opt.id}`}
                  onClick={() => onUpdateMandates({ hcMandate: opt.id as HcMandateId })}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-400 text-white font-bold'
                      : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.emoji} {opt.shortLabel}
                </button>
              );
            })}
          </div>
          {!hcVacant && hc.eligibleForCauseZeroBuyout && onFireForCauseZeroBuyout && (
            <button
              type="button"
              onClick={() => onFireForCauseZeroBuyout('hc')}
              className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-[11px] font-bold cursor-pointer"
            >
              ⚡ Fire HC For Cause ($0 Buyout)
            </button>
          )}
        </div>

        {/* GM Column */}
        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-cyan-400 font-bold uppercase">
                General Manager Mandate
              </div>
              <div className={`text-sm font-bold truncate ${gmVacant ? 'text-rose-400' : 'text-white'}`}>
                {gmVacant ? '🚨 SEAT VACANT — GM Search' : gm.execName}
              </div>
            </div>
            {gmVacant ? (
              <span
                data-testid="staff-mandate-grade-gm"
                className="px-2 py-1 rounded border font-mono text-[10px] font-extrabold shrink-0 bg-rose-500/20 text-rose-300 border-rose-500/50"
              >
                VACANT
              </span>
            ) : (
              <span
                data-testid="staff-mandate-grade-gm"
                className={`px-2 py-1 rounded border font-mono text-xs font-extrabold shrink-0 ${gradeBadgeColor(
                  gm.grade
                )}`}
              >
                {gm.grade}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {gmVacant
              ? 'Appoint a General Manager below or in Staff Free Agency — selected mandate will bind upon hire.'
              : gm.rationale}
          </div>
          <div className="space-y-1.5">
            {GM_MANDATE_CATALOG.map((opt) => {
              const active = mandates.gmMandate === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`staff-gm-mandate-btn-${opt.id}`}
                  onClick={() => onUpdateMandates({ gmMandate: opt.id as GmMandateId })}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-400 text-white font-bold'
                      : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.emoji} {opt.shortLabel}
                </button>
              );
            })}
          </div>
          {!gmVacant && gm.eligibleForCauseZeroBuyout && onFireForCauseZeroBuyout && (
            <button
              type="button"
              onClick={() => onFireForCauseZeroBuyout('gm')}
              className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-[11px] font-bold cursor-pointer"
            >
              ⚡ Fire GM For Cause ($0 Buyout)
            </button>
          )}
        </div>

        {/* CEO & Pres Column */}
        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-amber-400 font-bold uppercase">
                CEO &amp; President Mandate
              </div>
              <div className={`text-sm font-bold truncate ${ceoVacant ? 'text-rose-400' : 'text-white'}`}>
                {ceoVacant ? '🚨 SEAT VACANT — CEO Search' : ceo.execName}
              </div>
            </div>
            {ceoVacant ? (
              <span
                data-testid="staff-mandate-grade-ceo"
                className="px-2 py-1 rounded border font-mono text-[10px] font-extrabold shrink-0 bg-rose-500/20 text-rose-300 border-rose-500/50"
              >
                VACANT
              </span>
            ) : (
              <span
                data-testid="staff-mandate-grade-ceo"
                className={`px-2 py-1 rounded border font-mono text-xs font-extrabold shrink-0 ${gradeBadgeColor(
                  ceo.grade
                )}`}
              >
                {ceo.grade}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {ceoVacant
              ? 'Appoint a CEO below or in Staff Free Agency — selected corporate mandate will activate immediately.'
              : ceo.rationale}
          </div>
          <div className="space-y-1.5">
            {CEO_MANDATE_CATALOG.map((opt) => {
              const active = mandates.ceoMandate === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`staff-ceo-mandate-btn-${opt.id}`}
                  onClick={() => onUpdateMandates({ ceoMandate: opt.id as CeoMandateId })}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-400 text-white font-bold'
                      : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt.emoji} {opt.shortLabel}
                </button>
              );
            })}
          </div>
          {!ceoVacant && ceo.eligibleForCauseZeroBuyout && onFireForCauseZeroBuyout && (
            <button
              type="button"
              onClick={() => onFireForCauseZeroBuyout('ceo')}
              className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-[11px] font-bold cursor-pointer"
            >
              ⚡ Dismiss C-Suite For Cause ($0 Buyout)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. WEEKLY "MONDAY MORNING EXECUTIVE SUMMIT" (GM/HC & CEO/PRES NEEDS DESK)
// ============================================================================

export interface WeeklyExecutiveSummitPanelProps {
  state: LeagueState;
  onResolveFootballOps: (decision: 'APPROVE' | 'DENY') => void;
  onResolveBusinessOps: (decision: 'APPROVE' | 'DENY') => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
}

export const WeeklyExecutiveSummitPanel: React.FC<WeeklyExecutiveSummitPanelProps> = ({
  state,
  onResolveFootballOps,
  onResolveBusinessOps,
  onOpenRpgModal,
}) => {
  const report = generateWeeklyExecutiveSummitReport(state);
  const altStageKey =
    state.phase === 'Offseason'
      ? `${state.seasonYear}_OFFSEASON_S${Math.min(6, Math.max(1, state.week || 1))}`
      : `${state.seasonYear}_${state.phase}_W${state.week}`;
  const summit =
    state.executiveSummit &&
    (state.executiveSummit.lastStageKey === report.stageKey ||
      state.executiveSummit.lastStageKey === altStageKey)
      ? state.executiveSummit
      : buildInitialExecutiveSummitState(report.stageKey);

  const footballPending = !summit.footballOpsResolved;
  const businessPending = !summit.businessOpsResolved;

  const handleOpenFootballRpg = () => {
    onOpenRpgModal({
      entityType: 'STAFF',
      entityId: report.footballOps.hcId,
      forcedTopicId:
        state.phase === 'Offseason'
          ? 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL'
          : 'HC_POST_LOSS_OR_GAMEPLAN',
      sourceAlertId: 'weekly_summit_football_ops',
      contextPayload: {
        weakestPosGroup: report.footballOps.weakestPosGroup,
        summitAsk: report.footballOps.hcAsk,
        summitCard: 'FOOTBALL_OPS',
      },
      meetingContext: {
        sourceKind: 'WEEKLY_SUMMIT',
        sourceId: 'weekly_summit_football_ops',
        sourceAlertId: 'weekly_summit_football_ops',
        summitCard: 'FOOTBALL_OPS',
        financialAskM: report.footballOps.escrowCostM,
        targetUnitOrPlayer: report.footballOps.weakestPosGroup,
        headline: `Weekly Football Ops Summit: ${report.footballOps.directiveTitle} (${report.footballOps.weakestPosGroup})`,
        summary: `${report.footballOps.hcAsk} ${report.footballOps.gmAsk}`,
      },
    });
  };

  const handleOpenBusinessRpg = () => {
    const askText = report.businessOps.cSuiteAsk || '';
    const bizHeadline = `Weekly Business & Venue Summit: ${report.businessOps.directiveTitle} ($${report.businessOps.capExCostM.toFixed(1)}M)`;
    if (
      (state.practiceFacility?.tier ?? 1) < 4 &&
      /practice hq|practice facility|sub-room/i.test(askText)
    ) {
      onOpenRpgModal({
        entityType: 'STAFF',
        entityId: 'ceo',
        forcedTopicId: 'CEO_PRACTICE_FACILITY_UPGRADE',
        sourceAlertId: 'weekly_summit_business_ops',
        contextPayload: {
          currentTier: state.practiceFacility?.tier ?? 1,
          summitAsk: askText,
          summitCard: 'BUSINESS_OPS',
        },
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          sourceId: 'weekly_summit_business_ops',
          sourceAlertId: 'weekly_summit_business_ops',
          summitCard: 'BUSINESS_OPS',
          financialAskM: report.businessOps.capExCostM,
          secondaryCashDeltaM: report.businessOps.debtPaydownM,
          headline: bizHeadline,
          summary: askText,
        },
      });
      return;
    }
    if (/stadium lease|municipal bond|city hall/i.test(askText)) {
      onOpenRpgModal({
        entityType: 'COUNCIL_MAYOR',
        entityId: 'MAYOR',
        forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
        sourceAlertId: 'weekly_summit_business_ops',
        contextPayload: {
          summitAsk: askText,
          summitCard: 'BUSINESS_OPS',
        },
        meetingContext: {
          sourceKind: 'ASSISTANT_QUEUE',
          sourceId: 'weekly_summit_business_ops',
          sourceAlertId: 'weekly_summit_business_ops',
          summitCard: 'BUSINESS_OPS',
          financialAskM: report.businessOps.capExCostM,
          secondaryCashDeltaM: report.businessOps.debtPaydownM,
          headline: bizHeadline,
          summary: askText,
        },
      });
      return;
    }
    onOpenRpgModal({
      entityType: 'STAFF',
      entityId: 'ceo',
      forcedTopicId: 'CEO_DEBT_AND_CREDIT_REFINANCE',
      sourceAlertId: 'weekly_summit_business_ops',
      contextPayload: {
        summitAsk: askText,
        summitCard: 'BUSINESS_OPS',
      },
      meetingContext: {
        sourceKind: 'WEEKLY_SUMMIT',
        sourceId: 'weekly_summit_business_ops',
        sourceAlertId: 'weekly_summit_business_ops',
        summitCard: 'BUSINESS_OPS',
        financialAskM: report.businessOps.capExCostM,
        secondaryCashDeltaM: report.businessOps.debtPaydownM,
        headline: bizHeadline,
        summary: askText,
      },
    });
  };

  return (
    <div
      data-testid="weekly-executive-summit-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardList className="w-4 h-4 text-amber-400 shrink-0" />
          <h3 className="text-sm font-bold text-white">
            📋 Weekly C-Suite &amp; Football Ops Summit (What Your Leaders Need From You)
          </h3>
        </div>
        <span className="px-2.5 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-[11px] font-mono text-slate-300 whitespace-nowrap">
          {report.stageLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT CARD: FOOTBALL OPS REPORT (GM & HC) */}
        <div
          id="summit-football-ops-card"
          data-testid="summit-football-ops-card"
          data-notification-highlight={footballPending ? 'true' : undefined}
          className={`bg-[#0b101b] border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
            footballPending
              ? 'border-amber-400/70 ring-2 ring-amber-400/80 shadow-lg shadow-amber-500/10'
              : 'border-emerald-500/40'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                <span>
                  🏈 Football Ops — GM {report.footballOps.gmName} &amp; HC{' '}
                  {report.footballOps.hcName}
                </span>
                <span
                  data-testid="summit-football-directive-pill"
                  className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold"
                >
                  {report.footballOps.directiveTitle}
                </span>
              </div>
              {footballPending ? (
                <span className="px-2 py-0.5 rounded bg-amber-400 text-[#060911] font-mono text-[10px] font-extrabold whitespace-nowrap">
                  🔔 OWNER RULING NEEDED
                </span>
              ) : (
                <span
                  data-testid="summit-football-resolved-badge"
                  className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold whitespace-nowrap"
                >
                  {summit.footballOpsExecutedByCosName
                    ? `✓ EXECUTED BY CHIEF OF STAFF (${summit.footballOpsExecutedByCosName})`
                    : '✓ RESOLVED'}
                </span>
              )}
            </div>

            <div className="text-[11px] bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5">
              <div>
                <span className="font-mono font-bold text-slate-400 uppercase mr-1.5">
                  1. Team &amp; Locker Room Status:
                </span>
                <span className="text-slate-200">{report.footballOps.teamStatus}</span>
              </div>
              <div>
                <span className="font-mono font-bold text-emerald-400 uppercase mr-1.5">
                  2. What HC Needs:
                </span>
                <span className="text-slate-200">{report.footballOps.hcAsk}</span>
              </div>
              <div>
                <span className="font-mono font-bold text-cyan-400 uppercase mr-1.5">
                  3. What GM Needs:
                </span>
                <span className="text-slate-200">{report.footballOps.gmAsk}</span>
              </div>
            </div>
          </div>

          {footballPending ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                data-testid="summit-football-approve-btn"
                onClick={() => onResolveFootballOps('APPROVE')}
                className="flex-1 min-w-[165px] px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[11px] font-extrabold transition cursor-pointer"
              >
                ✅ Approve &amp; Authorize (-{fmtM2(report.footballOps.escrowCostM)})
              </button>
              <button
                type="button"
                data-testid="summit-football-rpg-btn"
                onClick={handleOpenFootballRpg}
                className="px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-mono text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>⚖️ Issue Directive (RPG)</span>
              </button>
              <button
                type="button"
                data-testid="summit-football-deny-btn"
                onClick={() => onResolveFootballOps('DENY')}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-600/30 border border-[#1f2b3e] hover:border-rose-500/50 text-slate-300 hover:text-rose-200 font-mono text-[11px] font-bold transition cursor-pointer"
              >
                ❌ Deny (&apos;Current Budget&apos;)
              </button>
            </div>
          ) : (
            <div
              data-testid="summit-football-resolved-msg"
              className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300"
            >
              {summit.footballOpsOutcomeLabel?.startsWith('✓')
                ? summit.footballOpsOutcomeLabel
                : `✓ ${summit.footballOpsOutcomeLabel || 'Owner directive logged for Football Operations.'}`}
            </div>
          )}
        </div>

        {/* RIGHT CARD: BUSINESS & VENUE REPORT (CEO & PRESIDENT) */}
        <div
          id="summit-business-ops-card"
          data-testid="summit-business-ops-card"
          data-notification-highlight={businessPending ? 'true' : undefined}
          className={`bg-[#0b101b] border rounded-xl p-4 flex flex-col justify-between gap-3 transition-all ${
            businessPending
              ? 'border-amber-400/70 ring-2 ring-amber-400/80 shadow-lg shadow-amber-500/10'
              : 'border-emerald-500/40'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  🏛️ Business &amp; Venue —{' '}
                  {report.businessOps.ceoName.toUpperCase().includes('VACANT')
                    ? 'CEO Seat Vacant'
                    : `CEO ${report.businessOps.ceoName}`}{' '}
                  &amp;{' '}
                  {report.businessOps.presName.toUpperCase().includes('VACANT')
                    ? 'Pres Seat Vacant'
                    : `Pres ${report.businessOps.presName}`}
                </span>
                <span
                  data-testid="summit-business-directive-pill"
                  className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 font-mono text-[10px] font-bold"
                >
                  {report.businessOps.directiveTitle}
                </span>
              </div>
              {businessPending ? (
                <span className="px-2 py-0.5 rounded bg-amber-400 text-[#060911] font-mono text-[10px] font-extrabold whitespace-nowrap">
                  🔔 OWNER RULING NEEDED
                </span>
              ) : (
                <span
                  data-testid="summit-business-resolved-badge"
                  className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold whitespace-nowrap"
                >
                  {summit.businessOpsExecutedByCosName
                    ? `✓ EXECUTED BY CHIEF OF STAFF (${summit.businessOpsExecutedByCosName})`
                    : '✓ RESOLVED'}
                </span>
              )}
            </div>

            <div className="text-[11px] bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5">
              <div>
                <span className="font-mono font-bold text-slate-400 uppercase mr-1.5">
                  1. Financial &amp; Venue Status:
                </span>
                <span className="text-slate-200">{report.businessOps.financialStatus}</span>
              </div>
              <div>
                <span className="font-mono font-bold text-amber-300 uppercase mr-1.5">
                  2. What CEO &amp; Pres Need:
                </span>
                <span className="text-slate-200">{report.businessOps.cSuiteAsk}</span>
              </div>
            </div>
          </div>

          {businessPending ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                data-testid="summit-business-approve-btn"
                onClick={() => onResolveBusinessOps('APPROVE')}
                className="flex-1 min-w-[165px] px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-mono text-[11px] font-extrabold transition cursor-pointer"
              >
                💳 Authorize CapEx / Debt (-{fmtM2(report.businessOps.capExCostM)})
              </button>
              <button
                type="button"
                data-testid="summit-business-rpg-btn"
                onClick={handleOpenBusinessRpg}
                className="px-3 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-mono text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>💬 Summon to Boardroom (RPG)</span>
              </button>
              <button
                type="button"
                data-testid="summit-business-deny-btn"
                onClick={() => onResolveBusinessOps('DENY')}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-[#1f2b3e] text-slate-300 font-mono text-[11px] font-bold transition cursor-pointer"
              >
                🔒 Freeze Spend (Hoard Cash)
              </button>
            </div>
          ) : (
            <div
              data-testid="summit-business-resolved-msg"
              className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300"
            >
              {summit.businessOpsOutcomeLabel?.startsWith('✓')
                ? summit.businessOpsOutcomeLabel
                : `✓ ${summit.businessOpsOutcomeLabel || 'Owner directive logged for C-Suite.'}`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. OWNER'S EXECUTIVE DESK BAR FOR PLAYER ACQUISITION (RE-SIGNING / FA / DRAFT)
// ============================================================================

export interface OwnerAcquisitionExecutiveDeskBarProps {
  state: LeagueState;
  stageMode: 'RESIGNING' | 'FREE_AGENCY' | 'DRAFT';
  onDelegateToGm: (mode: 'RESIGNING' | 'FREE_AGENCY' | 'DRAFT') => void;
  onDismissGmSummary?: () => void;
}

export const OwnerAcquisitionExecutiveDeskBar: React.FC<OwnerAcquisitionExecutiveDeskBarProps> = ({
  state,
  stageMode,
  onDelegateToGm,
  onDismissGmSummary,
}) => {
  const { gm } = evaluateOwnerMandateAccountability(state);
  const summary = state.executiveSummit?.lastGmDelegationSummary || null;
  const stageTitle =
    stageMode === 'RESIGNING'
      ? 'Re-Signing & Franchise Tag'
      : stageMode === 'FREE_AGENCY'
      ? 'Free Agency Frenzy'
      : '7-Round NFU Draft';

  return (
    <div
      data-testid="owner-acquisition-executive-desk"
      data-stage-mode={stageMode}
      className="bg-[#0e1526] border border-amber-400/35 rounded-xl px-3.5 py-2.5 space-y-2.5 shadow"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 text-xs">
          <span className="font-mono font-extrabold text-amber-300 uppercase inline-flex items-center gap-1.5 shrink-0">
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>Owner&apos;s Desk — {stageTitle}</span>
          </span>
          <span className="text-slate-300 font-mono">
            Mandate:{' '}
            <strong className="text-cyan-300">
              {gm.mandateEmoji} {gm.mandateShortLabel}
            </strong>
          </span>
          <span className="text-slate-300 font-mono tabular-nums">
            Cash: <strong className="text-emerald-400">{fmtM2(state.liquidCash)}</strong>
          </span>
        </div>

        <button
          type="button"
          data-testid={`owner-gm-delegate-btn-${stageMode.toLowerCase()}`}
          title={`Let GM ${gm.execName} execute according to your ${gm.mandateShortLabel} mandate`}
          onClick={() => onDelegateToGm(stageMode)}
          className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-mono text-xs font-extrabold transition shadow cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Delegate to GM</span>
        </button>
      </div>

      {summary && (
        <div
          data-testid="gm-delegation-summary-card"
          className="bg-[#080d18] border border-emerald-500/50 rounded-lg p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-mono font-bold text-emerald-300">
              📋 GM Execution Summary Card — {summary.stageLabel} ({summary.mandateLabel})
            </div>
            {onDismissGmSummary && (
              <button
                type="button"
                onClick={onDismissGmSummary}
                className="text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer"
              >
                Dismiss &times;
              </button>
            )}
          </div>
          <ul className="space-y-1 text-xs text-slate-200">
            {summary.actions.map((act, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{act}</span>
              </li>
            ))}
          </ul>
          <div className="text-[11px] font-mono text-slate-400">
            Total Cap/Escrow Committed: <strong className="text-amber-300">{fmtM2(summary.totalSpentM)}</strong>
          </div>
        </div>
      )}
    </div>
  );
};
