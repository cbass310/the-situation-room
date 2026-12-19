import React, { useEffect, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AssistantBriefingAction,
  AssistantBriefingItem,
  AssistantBriefingsPayload,
  AssistantDeepLinkTarget,
  ExecutiveAssistantPersonaId,
  LeagueState,
  RpgNpcTarget,
} from './types';
import {
  formatCanonicalCalendarLabel,
  formatMayorDisplayName,
  getExecutiveAssistantPersonaMeta,
  getSeededExecutiveAssistantPersonas,
  isUserReigningChampion,
  personalizeOwnerDialogue,
  resolveLiveChiefOfStaffName,
} from './engine';
import { NoirPortraitCard } from './NoirSvgStudio';

function getPriorityStyle(priority: AssistantBriefingItem['priority']) {
  switch (priority) {
    case 'CRITICAL':
      return {
        badge: 'bg-rose-500/20 border-rose-500/60 text-rose-300',
        border: 'border-rose-500/50 bg-rose-950/20',
        label: 'CRITICAL',
      };
    case 'MEETING_REQUEST':
      return {
        badge: 'bg-amber-500/20 border-amber-500/60 text-amber-300',
        border: 'border-amber-500/45 bg-amber-950/15',
        label: 'MEETING REQUEST',
      };
    case 'TACTICAL_TIP':
      return {
        badge: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300',
        border: 'border-cyan-500/40 bg-cyan-950/15',
        label: 'TACTICAL TIP',
      };
    default:
      return {
        badge: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300',
        border: 'border-emerald-500/35 bg-emerald-950/10',
        label: 'OPPORTUNITY',
      };
  }
}

// ============================================================================
// 1. EXECUTIVE DASHBOARD "CHIEF OF STAFF MORNING BRIEFING" LEAD CARD
// ============================================================================

export interface ExecutiveAssistantMorningBriefingCardProps {
  state: LeagueState;
  briefingData: AssistantBriefingsPayload;
  onOpenDrawer: () => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onNavigateDeepLink: (dest: AssistantDeepLinkTarget) => void;
  onExecuteAction: (briefingId: string, action: AssistantBriefingAction, alertId?: string) => void;
  onDismissBriefing?: (briefingId: string, alertId?: string) => void;
  onAutoDelegateAll?: () => void;
  onToggleAutoDelegateRoutine?: (enabled: boolean) => void;
}

export const ExecutiveAssistantMorningBriefingCard: React.FC<
  ExecutiveAssistantMorningBriefingCardProps
> = ({
  state,
  briefingData,
  onOpenDrawer,
  onOpenRpgModal,
  onNavigateDeepLink,
  onExecuteAction,
  onDismissBriefing,
  onAutoDelegateAll,
  onToggleAutoDelegateRoutine,
}) => {
  const { persona, briefings, urgentCount, checklistCompletedCount, checklistSteps } =
    briefingData;
  const liveCosName = resolveLiveChiefOfStaffName(state) || persona.name;
  const canonicalCount = briefings.length;
  const lead = briefings[0];
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const autoPilotOn = Boolean(state.executiveAssistant?.autoDelegateRoutineEnabled);

  const leadRpgAction = lead?.actions.find((a) => a.kind === 'RPG_MEETING');
  const leadNavAction = lead?.actions.find((a) => a.kind === 'NAVIGATE');

  return (
    <div
      data-testid="dashboard-assistant-morning-briefing"
      data-compact-bar="chief-of-staff-compact-bar"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 flex flex-col gap-2.5"
    >
      {/* TIER 1 — TOP HEADER BAR (Identity Left + Action Controls Right) */}
      <div
        data-testid="chief-of-staff-header-tier"
        className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-800/80"
      >
        <div className="flex items-center gap-3 shrink-0 min-w-0">
          <NoirPortraitCard
            name={liveCosName}
            roleLabel="CHIEF OF STAFF"
            entityType="STAFF"
            teamColor={persona.teamColor}
            accentColor={persona.accentColor}
            archetypeLabel={persona.shortSubtitle}
            moodOrStatus={urgentCount > 0 ? 'TENSE' : persona.moodOrStatus}
            teamAbbr={userTeam?.abbr || 'NFU'}
            size="sm"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-white leading-tight">{liveCosName}</div>
            <div className="text-xs font-mono text-slate-400">
              Chief of Staff · {canonicalCount} alert{canonicalCount === 1 ? '' : 's'}
              {state.executiveAssistant?.guidedChecklistEnabled
                ? ` · ${checklistCompletedCount}/${checklistSteps.length}`
                : ''}
            </div>
          </div>
        </div>

        <div
          data-testid="chief-of-staff-header-actions"
          className="flex flex-wrap items-center gap-2 shrink-0"
        >
          {lead && !leadRpgAction && !leadNavAction && lead.actions[0] && (
            <button
              type="button"
              data-testid="dashboard-assistant-goto-section-btn"
              onClick={() => onExecuteAction(lead.id, lead.actions[0], lead.alertId)}
              className="px-2.5 py-1 rounded-md bg-[#1a2436] hover:bg-emerald-500 text-slate-200 hover:text-[#060911] border border-[#2a3952] font-mono text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              View
            </button>
          )}
          {onAutoDelegateAll && canonicalCount > 0 && (
            <button
              type="button"
              data-testid="chief-of-staff-auto-delegate-all-btn"
              onClick={onAutoDelegateAll}
              className="px-2.5 py-1 text-xs font-bold rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-mono flex items-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap"
              title={`Instruct ${persona.name} to auto-resolve all ${canonicalCount} pending Chief of Staff briefings, Executive Summit reports, and Suite dilemmas in alignment with your Owner Mandates.`}
            >
              <span>🤖 Auto-Delegate ({canonicalCount})</span>
            </button>
          )}
          {onToggleAutoDelegateRoutine && (
            <button
              type="button"
              data-testid="chief-of-staff-auto-pilot-toggle"
              data-autopilot={autoPilotOn ? 'ON' : 'OFF'}
              onClick={() => onToggleAutoDelegateRoutine(!autoPilotOn)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border font-mono transition cursor-pointer whitespace-nowrap ${
                autoPilotOn
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
              }`}
              title="When ON, your Chief of Staff automatically resolves routine briefings & reports each time you advance a week or stage."
            >
              ⚡ Auto-Pilot: {autoPilotOn ? 'ON' : 'OFF'}
            </button>
          )}
          <button
            type="button"
            data-testid="dashboard-assistant-open-agenda-btn"
            onClick={onOpenDrawer}
            className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#0b101b] hover:bg-[#162033] border border-[#1f2b3e] text-slate-200 hover:text-white font-mono flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Agenda ({canonicalCount})</span>
          </button>
        </div>
      </div>

      {/* TIER 2 — FULL-WIDTH AGENDA ROWS (100% Unobstructed Width) */}
      <div
        data-testid="chief-of-staff-alert-rows"
        data-unread-count={canonicalCount}
        className="w-full flex flex-col gap-1.5"
      >
        {briefings.map((b, idx) => {
          const rpgAct = b.actions.find((a) => a.kind === 'RPG_MEETING');
          const navAct = b.actions.find((a) => a.kind === 'NAVIGATE');
          const delAct: AssistantBriefingAction =
            b.actions.find((a) => a.kind === 'DELEGATE') || {
              id: `${b.id}_auto_delegate`,
              label: 'Delegate',
              kind: 'DELEGATE',
            };
          const isLead = idx === 0;
          const resolvedId = b.alertId || b.id;
          return (
            <div
              key={`${b.id}_${resolvedId}_${idx}`}
              data-testid={`chief-of-staff-alert-row-${idx}`}
              data-alert-id={resolvedId}
              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg bg-slate-900/60 border border-slate-800/60 hover:bg-slate-900/90 transition"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div
                  className={`font-bold text-xs font-mono leading-snug ${
                    b.priority === 'CRITICAL'
                      ? 'text-rose-400'
                      : b.priority === 'MEETING_REQUEST'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                  title={b.speakerName}
                >
                  {b.speakerName}
                </div>
                <div className="text-xs text-slate-300 leading-snug" title={b.headline}>
                  {b.headline}
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {rpgAct?.rpgTarget && (
                  <button
                    type="button"
                    data-testid={isLead ? 'dashboard-assistant-take-meeting-btn' : undefined}
                    onClick={() =>
                      onOpenRpgModal({
                        ...rpgAct.rpgTarget!,
                        sourceAlertId: resolvedId,
                      })
                    }
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-2.5 py-1 rounded text-xs shadow-xs transition cursor-pointer whitespace-nowrap"
                  >
                    Meet
                  </button>
                )}
                <button
                  type="button"
                  data-testid={
                    isLead ? 'dashboard-assistant-delegate-btn' : `chief-of-staff-delegate-btn-${idx}`
                  }
                  data-row-delegate-btn="true"
                  onClick={() => onExecuteAction(b.id, delAct, resolvedId)}
                  className="px-2 py-1 rounded bg-[#0b101b] hover:bg-indigo-500/20 text-slate-200 hover:text-white border border-[#2a3952] hover:border-indigo-400/50 font-mono text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                  title={`Delegate "${b.headline}" to ${persona.name} (Executes on Master Ledger)`}
                >
                  Delegate
                </button>
                {navAct?.deepLink && (
                  <button
                    type="button"
                    data-testid={isLead ? 'dashboard-assistant-goto-section-btn' : undefined}
                    onClick={() => onNavigateDeepLink(navAct.deepLink!)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 text-slate-100 hover:text-slate-950 border border-slate-700 font-mono text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    View
                  </button>
                )}
                {onDismissBriefing && (
                  <button
                    type="button"
                    data-testid={
                      isLead
                        ? 'dashboard-assistant-dismiss-btn'
                        : `dashboard-assistant-dismiss-btn-${idx}`
                    }
                    onClick={() => onDismissBriefing(b.id, resolvedId)}
                    className="w-6 h-6 rounded bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 border border-slate-700 hover:border-emerald-500/40 font-mono text-xs font-bold flex items-center justify-center transition cursor-pointer shrink-0"
                    title="Execute on Master Ledger & Mark Done"
                  >
                    ✓
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {briefings.length === 0 && (
          <div className="text-xs font-mono text-slate-400 py-1 px-2.5">
            {autoPilotOn
              ? `🤖 Auto-Pilot Executed ${formatCanonicalCalendarLabel(state, true)} Briefings — All Executive Briefings & Summit Rulings Delegated.`
              : 'All clear — no pending executive meetings.'}
          </div>
        )}
      </div>

      {/* TIER 3 — CHIEF OF STAFF MASTER LEDGER EXECUTION RECEIPT LOG */}
      {(state.cosExecutedActionsLog || []).length > 0 && (() => {
        const executedActions = state.cosExecutedActionsLog || [];
        return (
          <div
            data-testid="cos-execution-receipt-log"
            className="mt-1 rounded-lg bg-emerald-950/30 border border-emerald-500/40 p-2.5 space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-extrabold text-emerald-300 uppercase tracking-wide">
                ✅ CHIEF OF STAFF EXECUTION RECEIPT LOG ({executedActions.length} Task{executedActions.length === 1 ? '' : 's'} Completed on Master Ledger)
              </span>
              <span
                data-testid="cos-execution-receipt-executor"
                className="text-[10px] font-mono text-emerald-400/90"
              >
                Executed by {liveCosName}
              </span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
              {executedActions.slice(0, 6).map((entry) => {
                const syncedSummary = (entry.ledgerDeltaSummary || '').replace(
                  /\bElena Rostova\b/g,
                  liveCosName
                );
                return (
                  <div
                    key={entry.id}
                    data-testid="cos-execution-receipt-row"
                    className="text-[11px] font-mono text-slate-200 bg-[#070b14]/80 border border-emerald-500/25 rounded px-2.5 py-1 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-bold text-emerald-300">{entry.title}:</span>
                    <span className="text-slate-300 flex-1 min-w-[200px]">
                      {personalizeOwnerDialogue(syncedSummary, state)}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">{entry.weekLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

// ============================================================================
// 2. SLIDE-OVER EXECUTIVE ASSISTANT INTERCOM & DAILY AGENDA DRAWER
// ============================================================================

export interface ExecutiveAssistantDrawerProps {
  isOpen: boolean;
  state: LeagueState;
  briefingData: AssistantBriefingsPayload;
  onClose: () => void;
  onSelectPersona: (personaId: ExecutiveAssistantPersonaId) => void;
  onToggleGatekeeper: (enabled: boolean) => void;
  onToggleGuidedChecklist: (enabled: boolean) => void;
  onExecuteAction: (briefingId: string, action: AssistantBriefingAction, alertId?: string) => void;
  onDismissBriefing: (briefingId: string, alertId?: string) => void;
  onNavigateDeepLink: (dest: AssistantDeepLinkTarget) => void;
  onAutoDelegateAll?: () => void;
  onToggleAutoDelegateRoutine?: (enabled: boolean) => void;
}

export const ExecutiveAssistantDrawer: React.FC<ExecutiveAssistantDrawerProps> = ({
  isOpen,
  state,
  briefingData,
  onClose,
  onSelectPersona,
  onToggleGatekeeper,
  onToggleGuidedChecklist,
  onExecuteAction,
  onDismissBriefing,
  onNavigateDeepLink,
  onAutoDelegateAll,
  onToggleAutoDelegateRoutine,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const [confirmationReceipt, setConfirmationReceipt] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmationReceipt) return;
    const timer = window.setTimeout(() => setConfirmationReceipt(null), 2600);
    return () => window.clearTimeout(timer);
  }, [confirmationReceipt]);

  if (!isOpen) return null;

  const getActionConsequenceLine = (act: AssistantBriefingAction): string => {
    if (act.kind === 'RPG_MEETING') {
      return 'Direct call · Shifts relationship & unlocks directives';
    }
    if (act.kind === 'NAVIGATE') {
      return 'Opens desk · Keeps full owner decision control';
    }
    return 'Auto-handled · Saves time, neutral alignment';
  };

  const handleTriggerBriefingAction = (
    briefingId: string,
    act: AssistantBriefingAction,
    alertId?: string
  ) => {
    const receiptText = `✓ Approved · ${act.label} (${getActionConsequenceLine(act)})`;
    setConfirmationReceipt(receiptText);
    onExecuteAction(briefingId, act, alertId);
  };

  const {
    persona,
    morningGreeting,
    briefings,
    criticalDeadlines,
    checklistSteps,
    checklistCompletedCount,
  } = briefingData;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const gatekeeperOn = state.executiveAssistant?.gatekeeperInterceptionEnabled ?? true;
  const checklistOn = state.executiveAssistant?.guidedChecklistEnabled ?? true;

  return (
    <ModalPortal
      align="end"
      backdropClassName="bg-black/70 backdrop-blur-sm"
      data-testid="executive-assistant-drawer"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-xl h-[100dvh] bg-[#090e18] border-l border-amber-500/45 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 shrink-0" />

        {/* Drawer Header */}
        <div className="p-4 bg-[#0d1526] border-b border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <NoirPortraitCard
              name={persona.name}
              roleLabel="CHIEF OF STAFF"
              entityType="STAFF"
              teamColor={persona.teamColor}
              accentColor={persona.accentColor}
              archetypeLabel={persona.shortSubtitle}
              moodOrStatus={persona.moodOrStatus}
              teamAbbr={userTeam?.abbr || 'NFU'}
              size="sm"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/45 text-amber-300 font-mono text-[10px] font-black uppercase">
                  INTERCOM &amp; DAILY AGENDA
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px]">
                  {formatCanonicalCalendarLabel(state, true)}
                </span>
              </div>
              <h2 className="text-base font-black text-white mt-1">{persona.name}</h2>
              <p className="text-[11px] font-mono text-cyan-300">{persona.shortSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="assistant-drawer-close-btn"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            title="Close Executive Assistant Intercom (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          {/* Chief of Staff Voice Quote + Perk */}
          <div className="bg-[#0e1729] border border-slate-800 rounded-xl p-3.5 space-y-2">
            <p className="text-xs text-slate-200 italic leading-relaxed">“{morningGreeting}”</p>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{persona.perkSummary}</span>
            </div>
          </div>

          {/* Persona Quick Switcher & Controls */}
          <div className="bg-[#0d1322] border border-slate-800/90 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Active Chief of Staff Persona
              </span>
              <span className="text-[10px] font-mono text-amber-300">
                {state.executiveAssistant?.delegatedMeetingsCount || 0} Meetings Delegated
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {getSeededExecutiveAssistantPersonas(
                state.universeSeed,
                state.leagueSettings?.universeGenerationMode
              ).map((p) => {
                const active = p.id === persona.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`assistant-persona-quick-${p.id}`}
                    onClick={() => onSelectPersona(p.id)}
                    className={`px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-[#080d17] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-[11px] font-bold truncate">{p.name}</div>
                    <div className="text-[9px] font-mono text-cyan-300/90 truncate">
                      {p.specialtyTag}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-slate-800/80">
              <button
                type="button"
                data-testid="assistant-toggle-gatekeeper-btn"
                onClick={() => onToggleGatekeeper(!gatekeeperOn)}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-[10px] font-bold flex items-center justify-between transition cursor-pointer ${
                  gatekeeperOn
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <span>🛡️ Gatekeeper Interception</span>
                <span>{gatekeeperOn ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                data-testid="assistant-toggle-checklist-btn"
                onClick={() => onToggleGuidedChecklist(!checklistOn)}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-[10px] font-bold flex items-center justify-between transition cursor-pointer ${
                  checklistOn
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <span>📋 Guided Checklist</span>
                <span>{checklistOn ? 'ON' : 'OFF'}</span>
              </button>
              {onToggleAutoDelegateRoutine && (
                <button
                  type="button"
                  data-testid="assistant-drawer-autopilot-toggle"
                  onClick={() =>
                    onToggleAutoDelegateRoutine(
                      !Boolean(state.executiveAssistant?.autoDelegateRoutineEnabled)
                    )
                  }
                  className={`px-2.5 py-1.5 rounded-lg border font-mono text-[10px] font-bold flex items-center justify-between transition cursor-pointer ${
                    state.executiveAssistant?.autoDelegateRoutineEnabled
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  <span>⚡ Auto-Delegate Routine</span>
                  <span>{state.executiveAssistant?.autoDelegateRoutineEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}
              {onAutoDelegateAll && (
                <button
                  type="button"
                  data-testid="assistant-drawer-auto-delegate-all-btn"
                  onClick={onAutoDelegateAll}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-mono text-[10px] font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
                >
                  <span>🤖 Auto-Delegate All Pending</span>
                </button>
              )}
            </div>
          </div>

          {/* New-Owner Guided Onboarding Checklist Mode */}
          {checklistOn && (
            <div
              data-testid="assistant-guided-checklist-panel"
              className="bg-[#0d1626] border border-cyan-500/35 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-mono font-black uppercase tracking-wider text-white">
                    📋 Guided Executive Checklist
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-bold">
                  {checklistCompletedCount}/{checklistSteps.length} Complete
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{
                    width: `${Math.round((checklistCompletedCount / checklistSteps.length) * 100)}%`,
                  }}
                />
              </div>

              <div className="space-y-1.5">
                {checklistSteps.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`assistant-checklist-step-${step.stepNumber}`}
                    onClick={() => onNavigateDeepLink(step.deepLink)}
                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                      step.completed
                        ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-200 hover:bg-emerald-950/40'
                        : 'bg-[#080d17] border-slate-800 text-slate-200 hover:border-cyan-400/50 hover:bg-[#0f172a]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-black shrink-0 ${
                          step.completed
                            ? 'bg-emerald-500 text-[#060911]'
                            : 'bg-slate-800 border border-slate-600 text-slate-300'
                        }`}
                      >
                        {step.completed ? '✓' : step.stepNumber}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-bold truncate ${
                            step.completed ? 'line-through text-emerald-300/80' : 'text-white'
                          }`}
                        >
                          {step.stepNumber}. {step.label}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{step.subtitle}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SYSTEM PATCH 4.2 & 6.3.0: Direct Executive Quick-Meet (Context-Locked RPG with Live Names) */}
          {(() => {
            const liveMayorLabel = formatMayorDisplayName(state.cityHall?.mayorName);
            const liveCeoName = state.cSuite?.ceo?.name || 'CEO Victor Sterling';
            const liveHcName = state.staff.find((s) => s.id === 'hc')?.name || 'Head Coach';
            const liveGmName = state.staff.find((s) => s.id === 'gm')?.name || 'General Manager';
            return (
              <div
                data-testid="assistant-direct-quick-meet-bar"
                className="bg-[#0d1322] border border-emerald-500/30 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                    🎯 Direct Executive Quick-Meet (Topic-Locked RPG)
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">
                    100% Calendar-Synchronized
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="assistant-quick-meet-mayor"
                    onClick={() =>
                      onExecuteAction('quick_meet_mayor', {
                        id: 'qm_mayor',
                        label: `Meet ${liveMayorLabel}`,
                        kind: 'RPG_MEETING',
                        rpgTarget: {
                          entityType: 'COUNCIL_MAYOR',
                          entityId: 'MAYOR',
                          forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                        },
                      })
                    }
                    className="px-2.5 py-2 rounded-lg bg-[#080d17] hover:bg-emerald-950/40 border border-slate-700 hover:border-emerald-400/60 text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-white truncate">
                      🏛️ Meet {liveMayorLabel}
                    </div>
                    <div className="text-[9px] font-mono text-emerald-300 truncate">
                      Lease &amp; Stadium Bonds
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="assistant-quick-meet-ceo"
                    onClick={() =>
                      onExecuteAction('quick_meet_ceo', {
                        id: 'qm_ceo',
                        label: `Meet CEO ${liveCeoName}`,
                        kind: 'RPG_MEETING',
                        rpgTarget: {
                          entityType: 'STAFF',
                          entityId: 'ceo',
                          forcedTopicId: 'CEO_STADIUM_NAMING_RIGHTS',
                        },
                      })
                    }
                    className="px-2.5 py-2 rounded-lg bg-[#080d17] hover:bg-amber-950/40 border border-slate-700 hover:border-amber-400/60 text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-white truncate">
                      💼 Meet CEO {liveCeoName.replace(/^CEO\s+/i, '')}
                    </div>
                    <div className="text-[9px] font-mono text-amber-300 truncate">
                      Sponsors, Debt &amp; P&amp;L
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="assistant-quick-meet-hc"
                    onClick={() =>
                      onExecuteAction('quick_meet_hc', {
                        id: 'qm_hc',
                        label: `Meet HC ${liveHcName}`,
                        kind: 'RPG_MEETING',
                        rpgTarget: {
                          entityType: 'STAFF',
                          entityId: 'hc',
                          forcedTopicId: isUserReigningChampion(state)
                            ? 'HC_CHAMPIONSHIP_VICTORY_LAP'
                            : state.phase === 'Offseason'
                            ? 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL'
                            : 'HC_POST_LOSS_OR_GAMEPLAN',
                        },
                      })
                    }
                    className="px-2.5 py-2 rounded-lg bg-[#080d17] hover:bg-sky-950/40 border border-slate-700 hover:border-sky-400/60 text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-white truncate">
                      🧢 Meet HC {liveHcName.replace(/^HC\s+/i, '')}
                    </div>
                    <div className="text-[9px] font-mono text-sky-300 truncate">
                      Gameplan &amp; Locker Room
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="assistant-quick-meet-gm"
                    onClick={() =>
                      onExecuteAction('quick_meet_gm', {
                        id: 'qm_gm',
                        label: `Meet GM ${liveGmName}`,
                        kind: 'RPG_MEETING',
                        rpgTarget: {
                          entityType: 'STAFF',
                          entityId: 'gm',
                          forcedTopicId:
                            state.phase === 'Offseason' && (state.week === 3 || state.week === 5)
                              ? 'GM_DRAFT_PROSPECT_PITCH'
                              : 'GM_FREE_AGENCY_CAP_FLOOR',
                        },
                      })
                    }
                    className="px-2.5 py-2 rounded-lg bg-[#080d17] hover:bg-purple-950/40 border border-slate-700 hover:border-purple-400/60 text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-white truncate">
                      📋 Meet GM {liveGmName.replace(/^GM\s+/i, '')}
                    </div>
                    <div className="text-[9px] font-mono text-purple-300 truncate">
                      Roster, Cap &amp; Trades
                    </div>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Active Door-Knock Briefings Queue */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5" />
                Live Door-Knock Meeting Queue ({briefings.length})
              </h3>
              {criticalDeadlines.length > 0 && (
                <span className="text-[10px] font-mono font-bold text-rose-300">
                  {criticalDeadlines.length} Pre-Advance Gatekeeper Alert(s)
                </span>
              )}
            </div>

            {confirmationReceipt && (
              <div
                data-testid="assistant-confirmation-receipt"
                className="rounded-lg bg-emerald-500/15 border border-emerald-400/50 px-3 py-2 text-xs font-mono font-bold text-emerald-300 flex items-center gap-2 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span className="truncate">{confirmationReceipt}</span>
              </div>
            )}

            {briefings.map((item) => {
              const st = getPriorityStyle(item.priority);
              return (
                <div
                  key={item.id}
                  data-testid={`assistant-briefing-card-${item.id}`}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${st.border}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded border font-mono text-[9px] font-black uppercase ${st.badge}`}
                        >
                          {st.label}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-slate-200">
                          {item.speakerName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          · {item.speakerRole}
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-white leading-snug">
                        {item.headline}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDismissBriefing(item.id, item.alertId)}
                      className="text-[10px] font-mono text-slate-400 hover:text-emerald-300 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-emerald-500/40 cursor-pointer shrink-0"
                      title="Mark Done & Dismiss for this week"
                    >
                      ✓ Done
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">“{item.message}”</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(() => {
                      const hasDelegate = item.actions.some((a) => a.kind === 'DELEGATE');
                      const actionsWithDelegate: AssistantBriefingAction[] = hasDelegate
                        ? item.actions
                        : [
                            ...item.actions,
                            {
                              id: `${item.id}_auto_delegate`,
                              label: 'Delegate to Chief of Staff',
                              kind: 'DELEGATE',
                            },
                          ];
                      return actionsWithDelegate.map((act) => {
                        const testId =
                          act.kind === 'RPG_MEETING'
                            ? `assistant-action-rpg-${item.id}`
                            : act.kind === 'NAVIGATE'
                            ? `assistant-action-nav-${item.id}`
                            : `assistant-action-delegate-${item.id}`;
                        const btnClass =
                          act.kind === 'RPG_MEETING'
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold shadow-xs'
                            : act.kind === 'NAVIGATE'
                            ? 'bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold'
                            : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold';
                        const consequenceLine = getActionConsequenceLine(act);
                        return (
                          <button
                            key={act.id}
                            type="button"
                            data-testid={testId}
                            onClick={() => handleTriggerBriefingAction(item.id, act, item.alertId)}
                            className={`px-2.5 py-1.5 rounded-lg font-mono text-left transition cursor-pointer flex flex-col items-start gap-0.5 ${btnClass}`}
                          >
                            <span className="text-[11px] leading-tight">{act.label}</span>
                            <span
                              data-testid={`assistant-action-consequence-${item.id}`}
                              className={`text-[9px] font-sans font-normal leading-tight ${
                                act.kind === 'RPG_MEETING' ? 'text-slate-900/80' : 'text-slate-400'
                              }`}
                            >
                              {consequenceLine}
                            </span>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. PRE-ADVANCE "BOSS, BEFORE YOU ADVANCE..." GATEKEEPER MODAL
// ============================================================================

export interface ExecutiveAssistantGatekeeperModalProps {
  isOpen: boolean;
  state: LeagueState;
  briefingData: AssistantBriefingsPayload;
  onClose: () => void;
  onHandleFirst: (firstDeadline?: AssistantBriefingItem) => void;
  onDelegateAndAdvanceAnyway: () => void;
  onDisableGatekeeper: () => void;
}

export const ExecutiveAssistantGatekeeperModal: React.FC<
  ExecutiveAssistantGatekeeperModalProps
> = ({
  isOpen,
  state,
  briefingData,
  onClose,
  onHandleFirst,
  onDelegateAndAdvanceAnyway,
  onDisableGatekeeper,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { persona, criticalDeadlines } = briefingData;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  return (
    <ModalPortal
      backdropClassName="bg-black/80 backdrop-blur-sm"
      data-testid="assistant-gatekeeper-modal"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b1120] border border-amber-500/60 shadow-2xl">
        <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 shrink-0" />
        <div className="shrink-0 px-5 pt-5 pb-3 border-b border-slate-800/70">
          <div className="flex items-start gap-3.5">
            <NoirPortraitCard
              name={persona.name}
              roleLabel="GATEKEEPER"
              entityType="STAFF"
              teamColor={persona.teamColor}
              accentColor={persona.accentColor}
              archetypeLabel={persona.shortSubtitle}
              moodOrStatus="TENSE"
              teamAbbr={userTeam?.abbr || 'NFU'}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300">
                  CHIEF OF STAFF INTERCEPTION
                </span>
              </div>
              <h3 className="text-base font-black text-white mt-0.5">
                Boss, Before You Advance...
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                {persona.name} stepped into the doorway: you still have{' '}
                <span className="text-rose-300 font-bold">
                  {criticalDeadlines.length} critical deadline
                  {criticalDeadlines.length === 1 ? '' : 's'}
                </span>{' '}
                untouched before advancing out of{' '}
                {formatCanonicalCalendarLabel(state)}.
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-2">
          {criticalDeadlines.map((d) => (
            <div
              key={d.id}
              className="p-3 rounded-xl bg-rose-950/25 border border-rose-500/40 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  {d.headline}
                </span>
                {d.deadlineBadge && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[9px] font-black shrink-0">
                    {d.deadlineBadge}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{d.message}</p>
            </div>
          ))}
        </div>

        <div className="shrink-0 px-5 pt-3 pb-4 border-t border-slate-800 space-y-3 bg-[#0b1120]">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              data-testid="gatekeeper-handle-first-btn"
              onClick={() => onHandleFirst(criticalDeadlines[0])}
              className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-black transition cursor-pointer"
            >
              Handle Meeting/Deadline First
            </button>
            <button
              type="button"
              data-testid="gatekeeper-advance-anyway-btn"
              onClick={onDelegateAndAdvanceAnyway}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 hover:text-white font-mono text-xs font-bold transition cursor-pointer"
            >
              Delegate &amp; Advance Anyway
            </button>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>Toggle anytime in Assistant Intercom or League Settings.</span>
            <button
              type="button"
              onClick={onDisableGatekeeper}
              className="text-slate-400 hover:text-amber-300 underline cursor-pointer"
            >
              Turn Off Interceptions
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 4. EXECUTIVE ASSISTANT PERSONA SELECTOR CARD (FOR C-SUITE & OWNER CREATOR)
// ============================================================================

export interface ExecutiveAssistantPersonaSelectorCardProps {
  selectedPersonaId: ExecutiveAssistantPersonaId;
  onSelectPersona: (personaId: ExecutiveAssistantPersonaId) => void;
  teamAbbr?: string;
  compact?: boolean;
  stacked?: boolean;
  universeSeed?: string;
  universeMode?: import('./types').UniverseGenerationMode;
}

export const ExecutiveAssistantPersonaSelectorCard: React.FC<
  ExecutiveAssistantPersonaSelectorCardProps
> = ({
  selectedPersonaId,
  onSelectPersona,
  teamAbbr = 'NFU',
  compact = false,
  stacked = false,
  universeSeed,
  universeMode,
}) => {
  const seededPersonas = getSeededExecutiveAssistantPersonas(universeSeed, universeMode);
  const activeMeta =
    seededPersonas.find((p) => p.id === selectedPersonaId) ||
    getExecutiveAssistantPersonaMeta(selectedPersonaId, { universeSeed, universeMode });

  return (
    <div
      data-testid="executive-assistant-persona-selector"
      className={`bg-[#0e1524] border border-amber-500/35 rounded-2xl ${
        compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Chief of Staff &amp; Executive Assistant</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
            Active Gatekeeper: <span className="text-white font-bold">{activeMeta.fullTitle}</span>
          </p>
        </div>
        <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold shrink-0">
          {activeMeta.specialtyTag}
        </span>
      </div>

      <div
        data-testid="chief-of-staff-cards-list"
        className={stacked ? 'flex flex-col gap-2.5' : 'grid grid-cols-1 md:grid-cols-2 gap-2.5'}
      >
        {seededPersonas.map((p) => {
          const selected = p.id === selectedPersonaId;
          return (
            <button
              key={p.id}
              type="button"
              data-testid={`select-assistant-persona-${p.id}`}
              onClick={() => onSelectPersona(p.id)}
              className={`w-full p-3 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer ${
                selected
                  ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-950/30'
                  : 'bg-[#080d17] border-slate-800 hover:border-slate-600'
              }`}
            >
              <NoirPortraitCard
                name={p.name}
                roleLabel="CHIEF OF STAFF"
                entityType="STAFF"
                teamColor={p.teamColor}
                accentColor={p.accentColor}
                archetypeLabel={p.shortSubtitle}
                moodOrStatus={p.moodOrStatus}
                teamAbbr={teamAbbr}
                size="sm"
                hideBottomStamp={stacked}
                className={stacked ? '!w-12 !h-12 shrink-0 rounded-lg' : 'shrink-0'}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-white leading-snug">{p.name}</span>
                  {selected && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[9.5px] font-bold shrink-0">
                      <CheckCircle2 className="w-3 h-3 shrink-0" /> ACTIVE
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[9.5px] font-mono font-bold text-amber-300 uppercase">
                    COS
                  </span>
                  <span className="text-[10.5px] font-mono text-cyan-300 font-bold leading-snug">
                    {p.shortSubtitle}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                  {p.perkSummary}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
