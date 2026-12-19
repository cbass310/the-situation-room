import {
  AlertTriangle,
  BookOpen,
  FastForward,
  Flag,
  Home,
  Moon,
  Settings,
  Shield,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { formatCalendarStamp } from '../core';
import {
  getDepartmentBranding,
  getWarPowersBadge,
  type DefenseGameState,
} from '../domain/defense';
import type { SystemPillId } from './DossierInspectorModal';
import type { AppTheme } from './SettingsModal';

interface TopTelemetryBarProps {
  state: DefenseGameState;
  theme: AppTheme;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onOpenFieldManual: () => void;
  onOpenSettings: () => void;
  onAdvanceWeek: () => void;
  onInspectSystemPill: (pill: SystemPillId) => void;
  onRetire: () => void;
}

const DEFCON_STYLES: Record<number, { bg: string; text: string; border: string }> = {
  5: { bg: 'bg-[#33FF66]/10', text: 'text-[#33FF66]', border: 'border-[#33FF66]/45' },
  4: { bg: 'bg-sky-500/10', text: 'text-sky-300', border: 'border-sky-400/45' },
  3: { bg: 'bg-[#FFB000]/15', text: 'text-[#FFB000]', border: 'border-[#FFB000]/55' },
  2: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/65' },
  1: { bg: 'bg-[#FF3B30]/20', text: 'text-[#FF3B30]', border: 'border-[#FF3B30]/75' },
};

export function TopTelemetryBar({
  state,
  theme,
  onToggleTheme,
  onGoHome,
  onOpenFieldManual,
  onOpenSettings,
  onAdvanceWeek,
  onInspectSystemPill,
  onRetire,
}: TopTelemetryBarProps) {
  const stamp = formatCalendarStamp(state.calendar);
  const defconStyle = DEFCON_STYLES[state.defcon] ?? DEFCON_STYLES[4];
  const wpr = getWarPowersBadge(state.warPowers);
  const dept = getDepartmentBranding(state.administration);

  const headerGlowClass =
    state.defcon <= 2
      ? 'defcon-header-crimson'
      : state.defcon === 3
      ? 'defcon-header-amber'
      : 'defcon-header-nominal';

  const wprStyle =
    wpr.severity === 'VIOLATION'
      ? 'bg-[#FF3B30]/20 border-[#FF3B30] text-[#FF3B30] animate-pulse'
      : wpr.severity === 'CRITICAL'
      ? 'bg-[#FF3B30]/15 border-[#FF3B30]/70 text-[#FF3B30]'
      : wpr.severity === 'WARNING'
      ? 'bg-[#FFB000]/15 border-[#FFB000]/60 text-[#FFB000]'
      : wpr.severity === 'AUMF'
      ? 'bg-[#33FF66]/10 border-[#33FF66]/45 text-[#33FF66]'
      : 'bg-[#151A24] border-[#232B3A] text-slate-300';

  const blockedByModal = Boolean(state.activeDilemma);

  return (
    <header className={`shrink-0 border-b bg-[#0D1017] px-3 py-2 transition-shadow ${headerGlowClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Brand, Dynamic DoD/DoW Badge, Calendar & Clickable DEFCON Pill */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <Shield className={`w-4 h-4 shrink-0 ${dept.isWarDept ? 'text-[#FF3B30]' : 'text-[#33FF66]'}`} />
            <span className="font-display text-base sm:text-lg font-bold tracking-wider uppercase text-slate-100 whitespace-nowrap">
              THE SITUATION ROOM
            </span>
          </div>
          <span
            className={`font-mono text-[10px] font-extrabold px-2 py-0.5 rounded border whitespace-nowrap ${
              dept.isWarDept
                ? 'bg-[#FF3B30]/15 border-[#FF3B30]/60 text-[#FF3B30]'
                : 'bg-[#33FF66]/10 border-[#33FF66]/40 text-[#33FF66]'
            }`}
            title={dept.fullName}
          >
            {dept.shortName}
          </span>
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#151A24] border border-[#232B3A] text-[#33FF66] whitespace-nowrap">
            {stamp}
          </span>
          <button
            type="button"
            onClick={() => onInspectSystemPill('DEFCON')}
            className={`dossier-card font-mono text-xs font-bold px-2.5 py-0.5 rounded border whitespace-nowrap ${defconStyle.bg} ${defconStyle.text} ${defconStyle.border}`}
            title="Inspect DEFCON escalation rules"
          >
            DEFCON {state.defcon}
          </button>
        </div>

        {/* Clickable System Telemetry Pills */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => onInspectSystemPill('BUDGET')}
            className={`dossier-card px-2 py-1 rounded border bg-[#11151D] ${
              state.ledger.balance < state.ledger.reserveFloor
                ? 'border-[#FF3B30]/70 text-[#FF3B30]'
                : 'border-[#232B3A] text-slate-200'
            }`}
            title="Inspect Pentagon Weekly Ledger"
          >
            <span className="text-slate-500 mr-1">BUDGET</span>
            <span className="font-bold">${state.ledger.balance.toFixed(1)}B</span>
          </button>

          <button
            type="button"
            onClick={() => onInspectSystemPill('PC')}
            className="dossier-card px-2 py-1 rounded border border-[#232B3A] bg-[#11151D] text-slate-200"
            title="Inspect Political Capital rules"
          >
            <span className="text-slate-500 mr-1">PC</span>
            <span className="font-bold text-[#FFB000]">{state.politicalCapital}</span>
          </button>

          <button
            type="button"
            onClick={() => onInspectSystemPill('ALLIES')}
            className="dossier-card px-2 py-1 rounded border border-[#232B3A] bg-[#11151D] text-slate-200"
            title="Inspect Allied Trust & overflight access"
          >
            <span className="text-slate-500 mr-1">ALLIES</span>
            <span className="font-bold text-[#33FF66]">{state.alliedTrust}%</span>
          </button>

          <button
            type="button"
            onClick={() => onInspectSystemPill('WAR_POWERS')}
            className={`dossier-card min-h-[30px] px-2 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1 ${wprStyle}`}
            title="Inspect 60-Day War Powers & AUMF legal status"
          >
            {wpr.violated ? (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            ) : wpr.active ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : null}
            <span>{wpr.label}</span>
          </button>
        </div>

        {/* Top-Right Utility Bar + Primary Advance Button */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Home (Title Screen)"
            title="Home — Save & return to Title Screen"
            className="min-w-[34px] min-h-[34px] rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66]/60 text-slate-200 flex items-center justify-center transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenFieldManual}
            aria-label="SecDef Field Manual"
            title="SecDef Field Manual & Quick-Start Tour"
            className="min-w-[34px] min-h-[34px] rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000]/60 text-[#FFB000] flex items-center justify-center transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark Theme"
            title={theme === 'dark' ? 'Switch to Pentagon Briefing Daylight (Light)' : 'Switch to Bunker Dark'}
            className="min-w-[34px] min-h-[34px] rounded border border-[#232B3A] bg-[#151A24] hover:border-sky-400/60 text-sky-300 flex items-center justify-center transition cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings & Save Management"
            title="Settings, Audio, Ticker Speed & Saves"
            className="min-w-[34px] min-h-[34px] rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66]/60 text-slate-200 flex items-center justify-center transition cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onRetire}
            aria-label="Legacy Report"
            title="Conclude tenure & view Presidential Library Legacy Report"
            className="min-w-[34px] min-h-[34px] rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000]/60 text-[#FFB000] flex items-center justify-center transition cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={blockedByModal}
            onClick={onAdvanceWeek}
            className={`min-h-[34px] ml-1 px-3 py-1 rounded font-mono text-xs tracking-wide flex items-center gap-1.5 transition ${
              blockedByModal
                ? 'bg-[#1a2230] text-slate-500 border border-[#232B3A] cursor-not-allowed'
                : 'btn-neon-primary cursor-pointer'
            }`}
          >
            <FastForward className="w-3.5 h-3.5 shrink-0" />
            <span className="font-extrabold">NEXT WEEK</span>
          </button>
        </div>
      </div>
    </header>
  );
}
