import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  Upload,
  Bookmark,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Database,
  ShieldCheck,
  Clock,
  Trash2,
  X,
  HardDrive,
  FileJson,
} from 'lucide-react';
import {
  CareerStartModeId,
  CheckpointSlotId,
  CheckpointSlotRecord,
  GameSaveState,
} from './types';
import { CareerStartPointSelectorCards } from './SystemUpdate20Panels';
import {
  SAVE_SCHEMA_VERSION,
  calculateForbesEnterpriseValuationB,
  calculateOwnerLegacyScore,
  fmtM,
} from './engine';
import { ModalPortal } from './ModalPortal';

interface CareerSaveHeaderClusterProps {
  lastSavedTimeStr: string;
  saveFlash: boolean;
  onDownloadJson: () => void;
  onImportJsonFile: (file: File) => void;
  onOpenCareerModal: () => void;
  checkpointCount: number;
}

export const CareerSaveHeaderCluster: React.FC<CareerSaveHeaderClusterProps> = ({
  lastSavedTimeStr,
  saveFlash,
  onDownloadJson,
  onImportJsonFile,
  onOpenCareerModal,
  checkpointCount,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Live Auto-Save Status Badge */}
      <div
        className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-[10px] tracking-tight transition-all duration-300 ${
          saveFlash
            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 ring-2 ring-emerald-400/50 shadow-md shadow-emerald-950'
            : 'bg-[#060911] border-emerald-500/30 text-emerald-400'
        }`}
        title={`Automatically synced to IndexedDB (GridironMogulDB → saves) • Schema v${SAVE_SCHEMA_VERSION}`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            saveFlash ? 'bg-emerald-300 animate-ping' : 'bg-emerald-400'
          }`}
        />
        <span>AUTO-SAVED {lastSavedTimeStr}</span>
      </div>

      {/* Quick Export / Import / Career File Buttons */}
      <div className="flex items-center rounded-lg bg-[#111827] border border-[#1f2b3e] p-0.5">
        <button
          onClick={onDownloadJson}
          className="px-2.5 py-1.5 rounded-md hover:bg-[#182235] text-slate-300 hover:text-emerald-300 font-mono text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer"
          title="Action A: Download Career Save (.json)"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden xl:inline">Export .JSON</span>
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 rounded-md hover:bg-[#182235] text-slate-300 hover:text-sky-300 font-mono text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer border-l border-[#1f2b3e]"
          title="Action B: Import Career Save (.json)"
        >
          <Upload className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden xl:inline">Import</span>
        </button>

        <button
          onClick={onOpenCareerModal}
          className="px-2.5 py-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-mono text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer border-l border-[#1f2b3e]"
          title="Open Career File, 3 Quick-Checkpoint Slots & Dynasty Reset Manager"
        >
          <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          <span>CAREER FILE / SAVE</span>
          {checkpointCount > 0 && (
            <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-300 text-[10px]">
              {checkpointCount}/3
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

interface CareerSaveAndPersistenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: GameSaveState;
  lastSavedTimeStr: string;
  saveFlash: boolean;
  loadedBannerMsg: string | null;
  onDismissLoadedBanner: () => void;
  checkpointSlots: CheckpointSlotRecord[];
  onSaveToCheckpointSlot: (slotId: CheckpointSlotId) => void;
  onRestoreCheckpointSlot: (slotId: CheckpointSlotId) => void;
  onClearCheckpointSlot: (slotId: CheckpointSlotId) => void;
  onDownloadJson: () => void;
  onImportJsonFile: (file: File) => void;
  onConfirmResetDynasty: (newTeamId: string, startMode?: CareerStartModeId) => void;
}

export const CareerSaveAndPersistenceModal: React.FC<CareerSaveAndPersistenceModalProps> = ({
  isOpen,
  onClose,
  state,
  lastSavedTimeStr,
  saveFlash,
  loadedBannerMsg,
  onDismissLoadedBanner,
  checkpointSlots,
  onSaveToCheckpointSlot,
  onRestoreCheckpointSlot,
  onClearCheckpointSlot,
  onDownloadJson,
  onImportJsonFile,
  onConfirmResetDynasty,
}) => {
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const [resetArmedSeconds, setResetArmedSeconds] = useState<number>(0);
  const [selectedNewTeamId, setSelectedNewTeamId] = useState<string>(state.userTeamId);
  const [selectedStartMode, setSelectedStartMode] = useState<CareerStartModeId>(
    state.careerStartMode || 'AUGUST_FIELD_GENERAL'
  );

  useEffect(() => {
    setSelectedNewTeamId(state.userTeamId);
  }, [state.userTeamId]);

  useEffect(() => {
    if (resetArmedSeconds <= 0) return;
    const timer = setInterval(() => {
      setResetArmedSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resetArmedSeconds]);

  if (!isOpen) return null;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const valuationB = calculateForbesEnterpriseValuationB(state);
  const legacyScore = calculateOwnerLegacyScore(state);
  const teamSlug = `${userTeam.city}${userTeam.name}`.replace(/[^a-zA-Z0-9]/g, '');
  const expectedFileName = `GridironMogul_${teamSlug}_Season${state.seasonYear}_Week${state.week}.json`;

  const handleModalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    if (modalFileInputRef.current) {
      modalFileInputRef.current.value = '';
    }
  };

  const formatTimestamp = (iso: string | null) => {
    if (!iso) return 'Empty Slot';
    try {
      const d = new Date(iso);
      return d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <ModalPortal backdropClassName="bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-[#1f2b3e] shadow-2xl">
        {/* Modal Header */}
        <div className="shrink-0 px-5 py-4 bg-[#111827] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <Database className="w-3.5 h-3.5" />
              <span>
                DYNASTY SAVE VAULT &amp; CHECKPOINT MANAGER
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">
              Save File, Checkpoints &amp; Franchise Reset
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md border font-mono text-xs transition ${
                saveFlash
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-[#060911] border-emerald-500/30 text-emerald-400'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>AUTO-SAVED {lastSavedTimeStr}</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
          {/* Loaded Career Save Confirmation Banner */}
          {loadedBannerMsg && (
            <div className="p-3.5 rounded-lg bg-emerald-950/90 border border-emerald-500/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{loadedBannerMsg}</span>
              </div>
              <button
                onClick={onDismissLoadedBanner}
                className="text-emerald-400 hover:text-white text-xs font-mono"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Active Root State Summary Banner */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1f2b3e]">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center font-display font-bold text-sm text-white border border-white/15"
                  style={{ backgroundColor: userTeam.color || '#1e40af' }}
                >
                  {userTeam.abbr}
                </div>
                <div>
                  <div className="text-xs font-mono text-slate-400">
                    ACTIVE FRANCHISE · LOCAL VAULT
                  </div>
                  <div className="text-base font-bold text-white">
                    {userTeam.city} {userTeam.name} ({userTeam.wins}-{userTeam.losses}) • Season{' '}
                    {state.seasonYear}, Week {state.week} ({state.phase})
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                  Season {state.seasonYear}
                </span>
                <span className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                  Legacy Score: {legacyScore} Pts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs font-mono">
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-slate-500 text-[10px]">OWNER LIQUID CASH</div>
                <div className="text-emerald-400 font-bold text-sm mt-0.5">
                  {fmtM(state.liquidCash)}
                </div>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-slate-500 text-[10px]">FORBES ENTERPRISE VALUATION</div>
                <div className="text-white font-bold text-sm mt-0.5">${valuationB.toFixed(2)}B</div>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-slate-500 text-[10px]">ROSTER / STAFF / IHMA</div>
                <div className="text-slate-200 font-bold text-sm mt-0.5">
                  {state.roster.length} Players · {state.staff.length} Staff ·{' '}
                  {state.ihmaMarkets.filter((m) => m.licensedByUser).length} IHMA
                </div>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-slate-500 text-[10px]">HYDRATION PROTECTION</div>
                <div className="text-emerald-400 font-bold text-sm mt-0.5 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" />
                  Recursive Merge Active
                </div>
              </div>
            </div>
          </div>

          {/* Action A & Action B: Download (.json) & Import (.json) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Action A: Download Career Save (.json) */}
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-400 uppercase">
                    Action A • External File Backup
                  </span>
                  <FileJson className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  Download Career Save (.json)
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Serializes your entire 32-team franchise state (Roster, Depth Chart, 12-Coach Tree,
                  P&amp;L Ledger, City Council, IHMA Markets, Inside the Bunker &amp; Playoff Bracket) into
                  pretty-printed JSON.
                </p>
                <div className="mt-2.5 px-2.5 py-1.5 rounded bg-[#0b101b] border border-[#1f2b3e] font-mono text-[11px] text-slate-300 truncate">
                  File: <span className="text-emerald-400">{expectedFileName}</span>
                </div>
              </div>

              <button
                onClick={onDownloadJson}
                className="mt-4 w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-950/50"
              >
                <Download className="w-4 h-4" />
                Download Career Save (.json)
              </button>
            </div>

            {/* Action B: Import Career Save (.json) */}
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-sky-400 uppercase">
                    Action B • Schema-Safe Hydration Loader
                  </span>
                  <Upload className="w-4 h-4 text-sky-400" />
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  Import Career Save (.json)
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Upload any exported <code className="text-sky-300">.json</code> save file. Passes
                  through <code className="text-emerald-300">hydrateAndMergeState()</code> so older
                  saves automatically inherit default values for new modules without runtime errors.
                </p>
                <div className="mt-2.5 px-2.5 py-1.5 rounded bg-[#0b101b] border border-[#1f2b3e] font-mono text-[11px] text-slate-300">
                  Validation: <span className="text-sky-400">Try/Catch JSON + Recursive Default Fallback</span>
                </div>
              </div>

              <input
                ref={modalFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleModalFileChange}
                className="hidden"
              />
              <button
                onClick={() => modalFileInputRef.current?.click()}
                className="mt-4 w-full py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-sky-950/50"
              >
                <Upload className="w-4 h-4" />
                Select &amp; Import Career Save (.json)
              </button>
            </div>
          </div>

          {/* Action C: 3 Quick-Checkpoint Slots (In-Browser Snapshot Manager) */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Action C • In-Browser Snapshot Manager
                </div>
                <h3 className="text-base font-bold text-white">
                  3 Quick-Checkpoint Slots (Instant Branch Save &amp; Rollback)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Stored in LocalStorage • Instant 1-Click Restore
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {checkpointSlots.map((slot) => {
                const hasSave = Boolean(slot.serializedState && slot.teamName);
                return (
                  <div
                    key={slot.slotId}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between transition ${
                      hasSave
                        ? 'bg-[#0b101b] border-emerald-500/40'
                        : 'bg-[#0b101b]/60 border-[#1f2b3e]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-white">
                          {slot.slotTitle}
                        </span>
                        {hasSave && (
                          <button
                            onClick={() => onClearCheckpointSlot(slot.slotId)}
                            className="text-slate-500 hover:text-rose-400 transition"
                            title="Clear Checkpoint Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{slot.slotSubtitle}</div>

                      {hasSave ? (
                        <div className="mt-3 p-2.5 rounded-lg bg-[#111827] border border-[#1f2b3e] space-y-1.5 font-mono text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{slot.teamName}</span>
                            <span className="text-emerald-400 font-bold">{slot.record}</span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Season {slot.seasonYear} · Week {slot.week} ({slot.phase})
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#1f2b3e]">
                            <span className="text-emerald-400">
                              Cash: ${ (slot.liquidCashM ?? 0).toFixed(1) }M
                            </span>
                            <span className="text-amber-300 font-bold">
                              Val: ${(slot.enterpriseValuationB ?? 5.5).toFixed(2)}B
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Saved: {formatTimestamp(slot.savedAtIso)}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 p-4 rounded-lg bg-[#111827]/50 border border-dashed border-[#1f2b3e] text-center font-mono text-xs text-slate-500">
                          No Snapshot Saved
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button
                        onClick={() => onSaveToCheckpointSlot(slot.slotId)}
                        className="py-2 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        Save to Slot
                      </button>
                      <button
                        onClick={() => onRestoreCheckpointSlot(slot.slotId)}
                        disabled={!hasSave}
                        className={`py-2 px-2.5 rounded-lg font-mono font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                          hasSave
                            ? 'bg-amber-500 hover:bg-amber-400 text-[#060911] cursor-pointer'
                            : 'bg-slate-800/50 text-slate-600 border border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore Slot
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action D: Reset Dynasty (New Career) Two-Step Safety Control */}
          <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 space-y-4">
            <CareerStartPointSelectorCards
              selectedMode={selectedStartMode}
              onSelectMode={setSelectedStartMode}
            />

            <div className="flex flex-wrap items-start justify-between gap-4 pt-3 border-t border-rose-500/20">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-rose-400 uppercase">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Action D • Two-Step Dynasty Wipe Protection</span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  Reset Dynasty (Start Fresh Season 2026 Career)
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Clears <code className="text-rose-300">GridironMogulDB / saves</code>, regenerates a
                  fresh 32-team Season 2026 league state in{' '}
                  <strong className="text-emerald-300">
                    {selectedStartMode === 'FEBRUARY_ARCHITECT'
                      ? 'February Offseason (Architect Mode)'
                      : 'August Preseason / Week 1 (Field General Mode)'}
                  </strong>
                  , and resets all P&amp;L, CBA Cap, Trade, and Boardroom ledgers cleanly.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                <select
                  value={selectedNewTeamId}
                  onChange={(e) => setSelectedNewTeamId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-xs font-mono text-white"
                  title="Select Franchise for New Career"
                >
                  {state.owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.city} {o.name} ({o.market} · {o.div})
                    </option>
                  ))}
                </select>

                {resetArmedSeconds === 0 ? (
                  <button
                    onClick={() => setResetArmedSeconds(5)}
                    className="px-4 py-2.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/50 text-rose-300 font-mono font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Dynasty (New Career)
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setResetArmedSeconds(0);
                        onConfirmResetDynasty(selectedNewTeamId, selectedStartMode);
                      }}
                      className="px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-950 transition cursor-pointer animate-pulse whitespace-nowrap"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Confirm Wipe &amp; Start New Franchise ({resetArmedSeconds}s)
                    </button>
                    <button
                      onClick={() => setResetArmedSeconds(0)}
                      className="px-2.5 py-2 rounded-lg bg-[#111827] border border-[#1f2b3e] text-slate-400 hover:text-white text-xs font-mono"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
