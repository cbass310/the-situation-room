import {
  AlertTriangle,
  FastForward,
  Save,
  Shield,
  ShieldAlert,
  Flag,
} from 'lucide-react';
import { formatCalendarStamp } from '../core';
import { getWarPowersBadge, type DefenseGameState } from '../domain/defense';

interface TopTelemetryBarProps {
  state: DefenseGameState;
  onAdvanceWeek: () => void;
  onOpenSaveModal: () => void;
  onOpenWarPowersAction: () => void;
  onRetire: () => void;
  saveStatusText?: string | null;
}

const DEFCON_STYLES: Record<number, { bg: string; text: string; border: string }> = {
  5: { bg: 'bg-[#33FF66]/10', text: 'text-[#33FF66]', border: 'border-[#33FF66]/40' },
  4: { bg: 'bg-sky-500/10', text: 'text-sky-300', border: 'border-sky-400/40' },
  3: { bg: 'bg-[#FFB000]/15', text: 'text-[#FFB000]', border: 'border-[#FFB000]/50' },
  2: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/60' },
  1: { bg: 'bg-[#FF3B30]/20', text: 'text-[#FF3B30]', border: 'border-[#FF3B30]/70' },
};

export function TopTelemetryBar({
  state,
  onAdvanceWeek,
  onOpenSaveModal,
  onOpenWarPowersAction,
  onRetire,
  saveStatusText,
}: TopTelemetryBarProps) {
  const stamp = formatCalendarStamp(state.calendar);
  const defconStyle = DEFCON_STYLES[state.defcon] ?? DEFCON_STYLES[4];
  const wpr = getWarPowersBadge(state.warPowers);

  const wprStyle =
    wpr.severity === 'VIOLATION'
      ? 'bg-[#FF3B30]/20 border-[#FF3B30] text-[#FF3B30] animate-pulse'
      : wpr.severity === 'CRITICAL'
      ? 'bg-[#FF3B30]/15 border-[#FF3B30]/70 text-[#FF3B30]'
      : wpr.severity === 'WARNING'
      ? 'bg-[#FFB000]/15 border-[#FFB000]/60 text-[#FFB000]'
      : wpr.severity === 'AUMF'
      ? 'bg-[#33FF66]/10 border-[#33FF66]/40 text-[#33FF66]'
      : 'bg-[#151A24] border-[#232B3A] text-slate-400';

  const blockedByModal = Boolean(state.activeDilemma);

  return (
    <header className="shrink-0 border-b border-[#232B3A] bg-[#0D1017] px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Brand & Calendar */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#33FF66] shrink-0" />
            <span className="font-display text-base sm:text-lg font-bold tracking-wider uppercase text-slate-100 truncate">
              THE SITUATION ROOM
            </span>
          </div>
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#151A24] border border-[#232B3A] text-[#33FF66] whitespace-nowrap">
            {stamp}
          </span>
          <span
            className={`font-mono text-xs font-bold px-2 py-0.5 rounded border whitespace-nowrap ${defconStyle.bg} ${defconStyle.text} ${defconStyle.border}`}
          >
            DEFCON {state.defcon}
          </span>
        </div>

        {/* Core Telemetry Readouts */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-mono text-xs">
          <div
            className={`px-2 py-1 rounded border bg-[#11151D] ${
              state.ledger.balance < state.ledger.reserveFloor
                ? 'border-[#FF3B30]/70 text-[#FF3B30]'
                : 'border-[#232B3A] text-slate-200'
            }`}
            title="Defense Treasury Balance"
          >
            <span className="text-slate-500 mr-1">BUDGET</span>
            <span className="font-bold">${state.ledger.balance.toFixed(1)}B</span>
          </div>

          <div
            className="px-2 py-1 rounded border border-[#232B3A] bg-[#11151D] text-slate-200"
            title="Political Capital"
          >
            <span className="text-slate-500 mr-1">PC</span>
            <span className="font-bold text-[#FFB000]">{state.politicalCapital}</span>
          </div>

          <div
            className="px-2 py-1 rounded border border-[#232B3A] bg-[#11151D] text-slate-200"
            title="Allied Trust Index"
          >
            <span className="text-slate-500 mr-1">ALLIES</span>
            <span className="font-bold text-[#33FF66]">{state.alliedTrust}%</span>
          </div>

          <button
            type="button"
            onClick={onOpenWarPowersAction}
            className={`min-h-[32px] px-2 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1 transition hover:brightness-110 cursor-pointer ${wprStyle}`}
            title="60-Day War Powers Resolution Clock — click to lobby Congress for an AUMF"
          >
            {wpr.violated ? (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            ) : wpr.active ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : null}
            <span>{wpr.label}</span>
          </button>
        </div>

        {/* Command Actions */}
        <div className="flex items-center gap-1.5">
          {saveStatusText && (
            <span className="hidden xl:inline font-mono text-[11px] text-[#33FF66] mr-1">
              {saveStatusText}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="min-h-[36px] px-2.5 py-1 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66]/60 text-slate-200 font-mono text-xs flex items-center gap-1.5 transition cursor-pointer"
            title="Save / Load JSON Campaign"
          >
            <Save className="w-3.5 h-3.5 text-[#33FF66]" />
            <span className="hidden sm:inline">SAVE/LOAD</span>
          </button>

          <button
            type="button"
            onClick={onRetire}
            className="min-h-[36px] px-2 py-1 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000]/60 text-slate-300 font-mono text-xs flex items-center gap-1 transition cursor-pointer"
            title="Conclude tenure and view Presidential Library Legacy Report"
          >
            <Flag className="w-3.5 h-3.5 text-[#FFB000]" />
            <span className="hidden md:inline">LEGACY</span>
          </button>

          <button
            type="button"
            disabled={blockedByModal}
            onClick={onAdvanceWeek}
            className={`min-h-[36px] px-3 py-1 rounded font-mono text-xs font-bold flex items-center gap-1.5 transition ${
              blockedByModal
                ? 'bg-[#1a2230] text-slate-500 border border-[#232B3A] cursor-not-allowed'
                : 'bg-[#33FF66] text-[#0A0C10] hover:bg-[#4dff79] cursor-pointer shadow-[0_0_16px_rgba(51,255,102,0.25)]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>NEXT WEEK</span>
          </button>
        </div>
      </div>
    </header>
  );
}
