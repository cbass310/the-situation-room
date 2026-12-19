import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Gauge,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type AppTheme = 'dark' | 'light';
export type TickerSpeed = 'slow' | 'normal' | 'fast';

export interface AppSettings {
  theme: AppTheme;
  tickerSpeed: TickerSpeed;
  sfxEnabled: boolean;
}

interface SettingsModalProps {
  settings: AppSettings;
  exportedJson: string;
  onChangeSettings: (next: AppSettings) => void;
  onSaveLocal: () => void;
  onLoadLocal: () => void;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onResetCareer: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  exportedJson,
  onChangeSettings,
  onSaveLocal,
  onLoadLocal,
  onImportJson,
  onResetCareer,
  onClose,
}: SettingsModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleDownload = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'situation-room-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported JSON campaign file.');
  };

  const handleImport = () => {
    const res = onImportJson(importText.trim());
    if (res.ok) {
      setFeedback('Campaign restored cleanly from JSON.');
      onClose();
    } else {
      setFeedback(res.error ?? 'Invalid JSON save file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="tactical-panel max-w-xl w-full max-h-[90dvh] flex flex-col overflow-hidden rounded-lg border border-[#232B3A] bg-[#0F131B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 py-3 border-b border-[#232B3A] bg-[#131823] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#33FF66]">
            <Settings className="w-4 h-4" />
            <span>COMMAND PREFERENCES & SAVE MANAGEMENT</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded border border-[#232B3A] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Theme Switcher */}
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              VISUAL THEME
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeSettings({ ...settings, theme: 'dark' })}
                className={`min-h-[46px] px-3 rounded border font-mono text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-[#33FF66] bg-[#33FF66]/15 text-[#33FF66]'
                    : 'border-[#232B3A] bg-[#11151D] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>BUNKER DARK</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSettings({ ...settings, theme: 'light' })}
                className={`min-h-[46px] px-3 rounded border font-mono text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-400'
                    : 'border-[#232B3A] bg-[#11151D] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>BRIEFING DAYLIGHT</span>
              </button>
            </div>
          </div>

          {/* Cable Ticker Speed */}
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              <span>CABLE TICKER SPEED</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['slow', 'normal', 'fast'] as TickerSpeed[]).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onChangeSettings({ ...settings, tickerSpeed: speed })}
                  className={`min-h-[40px] rounded border font-mono text-xs font-bold uppercase transition cursor-pointer ${
                    settings.tickerSpeed === speed
                      ? 'border-[#FFB000] bg-[#FFB000]/15 text-[#FFB000]'
                      : 'border-[#232B3A] bg-[#11151D] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {speed}
                </button>
              ))}
            </div>
          </div>

          {/* War-Room Audio SFX */}
          <div className="flex items-center justify-between rounded border border-[#232B3A] bg-[#11151D] p-3">
            <div className="flex items-center gap-2.5">
              {settings.sfxEnabled ? (
                <Volume2 className="w-4 h-4 text-[#33FF66]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <div>
                <div className="font-mono text-xs font-bold text-slate-100">WAR-ROOM AUDIO SFX</div>
                <div className="text-[11px] text-slate-400">
                  Subtle clicks, confirmations, and DEFCON audio cues.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSettings({ ...settings, sfxEnabled: !settings.sfxEnabled })}
              className={`min-h-[36px] px-3 rounded font-mono text-xs font-bold border transition cursor-pointer ${
                settings.sfxEnabled
                  ? 'border-[#33FF66] bg-[#33FF66]/15 text-[#33FF66]'
                  : 'border-[#232B3A] bg-[#0A0C10] text-slate-400'
              }`}
            >
              {settings.sfxEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Save Management */}
          <div className="space-y-3 pt-2 border-t border-[#232B3A]">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              CAMPAIGN SAVE MANAGEMENT
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveLocal();
                  setFeedback('Saved campaign to localStorage.');
                }}
                className="btn-neon-primary min-h-[42px] rounded font-mono text-xs font-extrabold cursor-pointer"
              >
                SAVE LOCAL
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadLocal();
                  setFeedback('Loaded campaign from localStorage.');
                }}
                className="min-h-[42px] rounded border border-[#FFB000]/60 bg-[#FFB000]/10 text-[#FFB000] font-mono text-xs font-bold cursor-pointer"
              >
                LOAD LOCAL
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[42px] rounded border border-[#232B3A] bg-[#151A24] text-slate-200 font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#33FF66]" />
                <span>EXPORT JSON</span>
              </button>
            </div>

            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Paste exported "the-situation-room" JSON save envelope here...'
              className="w-full rounded bg-[#0A0C10] border border-[#232B3A] p-2.5 font-mono text-[11px] text-slate-200 focus:border-[#33FF66] focus:outline-none"
            />
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleImport}
              className="w-full min-h-[40px] rounded border border-[#33FF66]/60 bg-[#33FF66]/10 hover:bg-[#33FF66]/20 disabled:opacity-40 text-[#33FF66] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>IMPORT JSON SAVE</span>
            </button>

            <div className="pt-2 border-t border-[#232B3A]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full min-h-[40px] rounded border border-[#FF3B30]/45 bg-[#FF3B30]/10 hover:bg-[#FF3B30]/20 text-[#FF3B30] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET CAREER</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetCareer();
                      onClose();
                    }}
                    className="flex-1 min-h-[40px] rounded bg-[#FF3B30] text-white font-mono text-xs font-bold cursor-pointer"
                  >
                    CONFIRM FULL RESET
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] px-4 rounded border border-[#232B3A] bg-[#151A24] text-slate-300 font-mono text-xs cursor-pointer"
                  >
                    CANCEL
                  </button>
                </div>
              )}
            </div>
          </div>

          {feedback && (
            <div className="rounded border border-[#232B3A] bg-[#0A0C10] px-3 py-2 font-mono text-xs text-[#FFB000] flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
