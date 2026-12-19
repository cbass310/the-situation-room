import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  Rocket,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { LeagueState, OwnerCreatorLaunchConfig } from './types';
import {
  type CustomLeagueValidationResult,
  validateAndHydrateCustomLeague,
} from './customLeagueEngine';
import { ModalPortal } from './ModalPortal';

export interface CustomLeagueImportModalProps {
  rawJsonText: string;
  fileName?: string;
  ownerCreatorConfig?: Partial<OwnerCreatorLaunchConfig>;
  onLaunchLeague: (hydratedState: LeagueState, summaryHeadline: string) => void;
  onPickAnotherFile?: () => void;
  onClose: () => void;
}

export const CustomLeagueImportModal: React.FC<CustomLeagueImportModalProps> = ({
  rawJsonText,
  fileName,
  ownerCreatorConfig,
  onLaunchLeague,
  onPickAnotherFile,
  onClose,
}) => {
  const initialValidation: CustomLeagueValidationResult = useMemo(
    () => validateAndHydrateCustomLeague(rawJsonText, { ownerCreatorConfig }),
    [rawJsonText, ownerCreatorConfig]
  );

  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    initialValidation.defaultUserTeamId || initialValidation.summary?.teamOptions[0]?.id || ''
  );

  const activeValidation: CustomLeagueValidationResult = useMemo(() => {
    if (!initialValidation.ok) return initialValidation;
    if (!selectedTeamId || selectedTeamId === initialValidation.defaultUserTeamId) {
      return initialValidation;
    }
    return validateAndHydrateCustomLeague(rawJsonText, {
      selectedUserTeamId: selectedTeamId,
      ownerCreatorConfig,
    });
  }, [initialValidation, rawJsonText, selectedTeamId, ownerCreatorConfig]);

  const summary = activeValidation.summary;

  return (
    <ModalPortal
      data-testid="custom-league-import-modal-backdrop"
      zIndexClass="z-[110]"
      backdropClassName="bg-slate-950/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div
        data-testid="custom-league-import-modal"
        className="w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0c1322] border border-emerald-500/40 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-5 py-4 bg-gradient-to-r from-emerald-950/60 via-[#0f172a] to-[#0c1322] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black uppercase tracking-wider text-white truncate">
                Custom League JSON Validator
              </h3>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                {fileName || 'custom-league.json'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="custom-league-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {!activeValidation.ok || !summary || !activeValidation.hydratedState ? (
            <div
              data-testid="custom-league-validation-errors"
              className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Validation Failed — File Could Not Be Loaded
              </div>
              <ul className="space-y-1.5 text-xs text-rose-200 list-disc pl-5">
                {activeValidation.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              {/* Validation Passed Banner */}
              <div className="p-4 rounded-xl bg-emerald-950/35 border border-emerald-500/45 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    League &amp; Roster Integrity Verified
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-300">
                    {summary.leagueName} · {summary.seasonYear}
                  </span>
                </div>
                <div
                  data-testid="custom-league-validation-headline"
                  className="text-sm sm:text-base font-black text-white flex items-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>{summary.headline}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
                  <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Franchises</div>
                    <div className="text-sm font-black text-white">{summary.teamCount}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Active Players</div>
                    <div className="text-sm font-black text-emerald-300">
                      {summary.playerCount.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Coaches</div>
                    <div className="text-sm font-black text-amber-300">
                      {summary.coachCount.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Team Selector */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300">
                  Choose Franchise to Own
                </label>
                <select
                  data-testid="custom-league-team-select"
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 text-xs font-mono text-white focus:outline-none"
                >
                  {summary.teamOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.abbr} — {t.city} {t.name} ({t.ovr} OVR)
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto-Healer Warnings (if any omissions were safely repaired) */}
              {activeValidation.warnings.length > 0 && (
                <div
                  data-testid="custom-league-autohealer-warnings"
                  className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/35 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono font-bold text-amber-300">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Auto-Healer Repaired {summary.autoHealedCount} Minor Omission(s)
                    </span>
                    <span className="text-amber-400/80">Safe to Launch</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-amber-100/90 max-h-28 overflow-y-auto list-disc pl-4">
                    {activeValidation.warnings.slice(0, 12).map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                    {activeValidation.warnings.length > 12 && (
                      <li>...and {activeValidation.warnings.length - 12} more safe adjustments.</li>
                    )}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 py-3.5 bg-[#080d17] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {onPickAnotherFile && (
              <button
                type="button"
                onClick={onPickAnotherFile}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Choose Different File
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            {activeValidation.ok && activeValidation.hydratedState && summary && (
              <button
                type="button"
                data-testid="custom-league-launch-btn"
                onClick={() => onLaunchLeague(activeValidation.hydratedState!, summary.headline)}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black flex items-center gap-1.5 shadow-lg shadow-emerald-950/60 cursor-pointer transition"
              >
                <Rocket className="w-4 h-4" />
                Launch Custom League
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
