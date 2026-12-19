import React, { useEffect, useRef, useState } from 'react';
import {
  Sliders,
  RotateCcw,
  Save,
  ChevronDown,
  Volume2,
  VolumeX,
  Download,
  Upload,
  Globe,
  FileJson,
  DollarSign,
  TrendingUp,
  Repeat,
  ShieldCheck,
  Sparkles,
  Flame,
  Zap,
  Eye,
  EyeOff,
  Users,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
  Monitor,
  Crown,
  Trophy,
} from 'lucide-react';
import {
  AppThemeModeId,
  CheckpointSlotId,
  CheckpointSlotRecord,
  LeagueBrandingConfig,
  LeagueSettingsAndCustomizationState,
  LeagueState,
  UniverseGenerationMode,
} from './types';
import {
  CANONICAL_DEFAULT_UNIVERSE_SEED,
  DEFAULT_LEAGUE_BRANDING,
  applyThemeModeToDom,
  buildInitialLeagueSettingsState,
  generateFreshUniverseSeed,
  getActiveCompetitionRegime,
  getLeagueBranding,
  playExecutiveSoundCue,
  playMogulSfx,
  TERMINAL_MOGUL_ENGINE_MANIFEST,
} from './engine';

interface LeagueSettingsAndCustomizationPanelProps {
  state: LeagueState;
  totalCapUsedM: number;
  capRemainingM: number;
  checkpoints: CheckpointSlotRecord[];
  onApplySettings: (nextSettings: LeagueSettingsAndCustomizationState, toastMessage?: string) => void;
  onExportSaveJson: () => void;
  onExportDiagnosticSave?: () => void;
  onExportCustomLeagueTemplate?: () => void;
  onImportCustomLeagueFile?: (file: File) => void;
  preMigrationBackupMeta?: {
    originalSchemaVersion: string;
    savedAtIso: string;
    teamId: string;
    seasonYear: number;
  } | null;
  onRestorePreMigrationBackup?: () => void;
  onTriggerImportSaveModal: () => void;
  onSaveCheckpointSlot: (slotId: CheckpointSlotId) => void;
  onRestoreCheckpointSlot: (slotId: CheckpointSlotId) => void;
  onImportLeagueFromUrl: (url: string) => void;
  onDownloadShareableRosterTemplate: () => void;
  onSwitchControlledTeam: (newTeamId: string) => void;
  onRerollAll32TeamRosters?: (mode: UniverseGenerationMode, customSeed?: string) => void;
  onToggleAssistantGatekeeper?: (enabled: boolean) => void;
  onToggleAssistantGuidedChecklist?: (enabled: boolean) => void;
  onLaunchPlayoffTournament?: () => void;
}

export const LeagueSettingsAndCustomizationPanel: React.FC<
  LeagueSettingsAndCustomizationPanelProps
> = ({
  state,
  totalCapUsedM,
  capRemainingM,
  checkpoints,
  onApplySettings,
  onExportSaveJson,
  onExportDiagnosticSave,
  onExportCustomLeagueTemplate,
  onImportCustomLeagueFile,
  preMigrationBackupMeta,
  onRestorePreMigrationBackup,
  onTriggerImportSaveModal,
  onSaveCheckpointSlot,
  onRestoreCheckpointSlot,
  onImportLeagueFromUrl,
  onDownloadShareableRosterTemplate,
  onSwitchControlledTeam,
  onRerollAll32TeamRosters,
  onToggleAssistantGatekeeper,
  onToggleAssistantGuidedChecklist,
  onLaunchPlayoffTournament,
}) => {
  const currentSettings: LeagueSettingsAndCustomizationState =
    state.leagueSettings || buildInitialLeagueSettingsState();

  const [draft, setDraft] = useState<LeagueSettingsAndCustomizationState>(currentSettings);
  const [urlInput, setUrlInput] = useState<string>(currentSettings.customLeagueFileUrl || '');
  const [pendingTeamSwitchId, setPendingTeamSwitchId] = useState<string | null>(null);
  const [confirmResetDefaults, setConfirmResetDefaults] = useState<boolean>(false);

  const [jumpMenuOpen, setJumpMenuOpen] = useState(false);
  const jumpMenuRef = useRef<HTMLDivElement | null>(null);
  const customLeagueFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!jumpMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (jumpMenuRef.current && !jumpMenuRef.current.contains(e.target as Node)) {
        setJumpMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setJumpMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [jumpMenuOpen]);

  const settingsJumpSections: { id: string; label: string }[] = [
    { id: 'settings-section-account-saves', label: 'Account & Dynasty Saves' },
    { id: 'settings-section-appearance', label: 'Appearance & Audio' },
    { id: 'settings-section-executive-assistant', label: 'Executive Assistant' },
    { id: 'settings-section-branding', label: 'League Branding & Networks' },
    { id: 'settings-section-gameplay-cba', label: 'Gameplay, CBA & Sliders' },
    { id: 'settings-section-chaos-switcher', label: 'Chaos Modes & Team Switcher' },
    { id: 'settings-section-team-switcher', label: '32-Team Franchise Switcher' },
  ];

  const handleJumpToSection = (sectionId: string) => {
    setJumpMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  React.useEffect(() => {
    if (state.leagueSettings) {
      setDraft(state.leagueSettings);
      setUrlInput(state.leagueSettings.customLeagueFileUrl || '');
    }
  }, [state.leagueSettings]);

  const updateField = <K extends keyof LeagueSettingsAndCustomizationState>(
    key: K,
    value: LeagueSettingsAndCustomizationState[K],
    applyImmediately = true
  ) => {
    const next: LeagueSettingsAndCustomizationState = {
      ...draft,
      [key]: value,
      saveModifiedByGodMode:
        draft.saveModifiedByGodMode ||
        key === 'godModeCommissioner'
          ? Boolean(key === 'godModeCommissioner' ? value : draft.saveModifiedByGodMode)
          : false,
    };

    if (key === 'themeMode') {
      applyThemeModeToDom(value as AppThemeModeId);
    }

    setDraft(next);
    if (applyImmediately) {
      onApplySettings(next);
    }
  };

  const activeBranding: LeagueBrandingConfig = {
    ...DEFAULT_LEAGUE_BRANDING,
    ...(draft.branding || {}),
  };

  const updateBrandingField = <K extends keyof LeagueBrandingConfig>(
    key: K,
    value: LeagueBrandingConfig[K]
  ) => {
    const nextBranding: LeagueBrandingConfig = {
      ...activeBranding,
      [key]: value,
    };
    updateField('branding', nextBranding, true);
  };

  const handleResetDefaults = () => {
    const defaults = buildInitialLeagueSettingsState();
    // Preserve God Mode Modified historical tag if already tagged once
    if (draft.saveModifiedByGodMode) {
      defaults.saveModifiedByGodMode = true;
    }
    setDraft(defaults);
    setConfirmResetDefaults(false);
    onApplySettings(defaults, 'All League Settings, Branding & Sliders reset to authentic NFU defaults.');
    playExecutiveSoundCue('CHIME', state.soundMuted, defaults.sfxVolumePct);
  };

  const handleExplicitSave = () => {
    onApplySettings(draft, 'League Settings, Branding & Simulation Multipliers saved and synchronized across all 32 teams.');
    playExecutiveSoundCue('GAVEL', state.soundMuted, draft.sfxVolumePct);
  };

  const projectedNextSeasonCapM =
    Math.round(draft.salaryCapM * (1 + draft.capGrowthRatePct / 100) * 10) / 10;
  const liveCapSpaceForSliderM =
    Math.round((draft.salaryCapM - totalCapUsedM) * 10) / 10;

  const pendingSwitchOwner = pendingTeamSwitchId
    ? state.owners.find((o) => o.id === pendingTeamSwitchId) || null
    : null;
  const currentOwner =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6">
      {/* STICKY TOP BAR: LEAGUE SETTINGS HEADER + RESET DEFAULTS & SAVE CHANGES */}
      <div className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black tracking-tight text-white uppercase">
              League Settings &amp; Customization
            </h2>
            {(draft.saveModifiedByGodMode || draft.godModeCommissioner) && (
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1">
                <Crown className="w-3 h-3" /> Save Tag: Modified [Commissioner]
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Every slider, CBA rule, Fog-of-War switch, and Chaos toggle updates active league math in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Section-Jump Dropdown Pill */}
          <div ref={jumpMenuRef} className="relative">
            <button
              type="button"
              data-testid="settings-section-jump-btn"
              aria-haspopup="menu"
              aria-expanded={jumpMenuOpen}
              onClick={() => setJumpMenuOpen((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/45 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-sm"
            >
              <span>Jump to Section</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${jumpMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {jumpMenuOpen && (
              <div
                role="menu"
                data-testid="settings-section-jump-menu"
                className="settings-jump-dropdown-menu absolute right-0 mt-2 w-64 rounded-xl bg-[#070c17] border border-slate-700/90 shadow-2xl py-1.5 z-50"
              >
                {settingsJumpSections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    role="menuitem"
                    data-testid={`settings-jump-opt-${sec.id}`}
                    onClick={() => handleJumpToSection(sec.id)}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-emerald-300 transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span>{sec.label}</span>
                    <span className="text-[10px] font-mono text-slate-500">↓</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {!confirmResetDefaults ? (
            <button
              type="button"
              onClick={() => setConfirmResetDefaults(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              Reset Defaults
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 px-2.5 py-1.5 rounded-xl">
              <span className="text-[11px] font-bold text-rose-200">Confirm Reset?</span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetDefaults(false)}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleExplicitSave}
            className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20 flex items-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" />
            Save Changes
          </button>
        </div>
      </div>

      {/* SECTION 1A: APPEARANCE & AUDIO CARD */}
      <div
        id="settings-section-appearance"
        className="scroll-mt-28 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              1. Appearance & Executive Audio
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">Persists Per Browser</span>
        </div>

        {/* Theme Mode 3-Way Selector + 1-Click Dark/Daylight Toggle Switch */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-200">Theme / Dark Mode</p>
              <p className="text-[11px] text-slate-400">
                Switch smoothly between Executive Obsidian Dark Mode, Midnight Slate, and Broadcast Daylight Mode.
              </p>
            </div>
            <button
              type="button"
              data-testid="settings-dark-daylight-toggle"
              onClick={() =>
                updateField(
                  'themeMode',
                  draft.themeMode === 'BROADCAST_DAYLIGHT'
                    ? 'OBSIDIAN_DARK'
                    : 'BROADCAST_DAYLIGHT'
                )
              }
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                draft.themeMode === 'BROADCAST_DAYLIGHT'
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-amber-500/50'
              }`}
            >
              {draft.themeMode === 'BROADCAST_DAYLIGHT' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>☀️ Daylight Active (Switch to 🌙 Dark)</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>🌙 Dark Mode Active (Switch to ☀️ Daylight)</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {(
              [
                {
                  id: 'OBSIDIAN_DARK' as AppThemeModeId,
                  title: 'Executive Obsidian Dark',
                  sub: 'Default · Deep Slate & Gold',
                  icon: Moon,
                },
                {
                  id: 'MIDNIGHT_SLATE' as AppThemeModeId,
                  title: 'Midnight Slate',
                  sub: 'Cool Navy Broadcast Contrast',
                  icon: Monitor,
                },
                {
                  id: 'BROADCAST_DAYLIGHT' as AppThemeModeId,
                  title: 'Broadcast Daylight Mode',
                  sub: 'High-Contrast Studio Sheen',
                  icon: Sun,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const isSelected = draft.themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('themeMode', opt.id)}
                  className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/60 text-white shadow-md'
                      : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-bold">{opt.title}</div>
                    <div className="text-[10px] text-slate-400">{opt.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio & Procedural Web Audio API Mogul SFX Controls */}
        <div className="pt-2 border-t border-slate-800/70 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {draft.sfxVolumePct === 0 || state.soundMuted || draft.soundEffectsEnabled === false ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
              <div>
                <p className="text-xs font-bold text-slate-200">
                  🔊 Web Audio Broadcast &amp; Boardroom SFX Synthesizer
                </p>
                <p className="text-[11px] text-slate-400">
                  Zero-MB procedural Web Audio API engine for Tactile Clicks, Ledger Commits, Referee Kickoff Whistles, Stadium TD Roars &amp; Boardroom Gavels.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="settings-toggle-sfx-enabled"
                onClick={() => {
                  const nextOn = !(draft.soundEffectsEnabled ?? true);
                  updateField('soundEffectsEnabled', nextOn);
                  if (nextOn) {
                    playMogulSfx('LEDGER_COMMIT', {
                      enabled: true,
                      volumePct: Math.max(25, draft.sfxVolumePct),
                    });
                  }
                }}
                className={`px-3 py-1 rounded-lg border font-mono text-[11px] font-bold transition cursor-pointer ${
                  (draft.soundEffectsEnabled ?? true) && !state.soundMuted
                    ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {(draft.soundEffectsEnabled ?? true) && !state.soundMuted
                  ? '🔊 SFX Enabled'
                  : '🔇 SFX Muted'}
              </button>
              <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                {draft.sfxVolumePct === 0 ? '0% (Muted)' : `${draft.sfxVolumePct}%`}
              </span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={draft.sfxVolumePct}
            onChange={(e) => updateField('sfxVolumePct', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'CLICK_TACTILE', label: 'Click' },
                { id: 'LEDGER_COMMIT', label: 'Ledger Chime' },
                { id: 'WHISTLE_KICKOFF', label: 'Kickoff Whistle' },
                { id: 'CROWD_ROAR_TD', label: 'TD Roar' },
                { id: 'GAVEL_VOTE', label: 'Boardroom Gavel' },
              ] as const
            ).map((cue) => (
              <button
                key={cue.id}
                type="button"
                onClick={() =>
                  playMogulSfx(cue.id, {
                    enabled: true,
                    volumePct: Math.max(20, draft.sfxVolumePct),
                  })
                }
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono font-bold text-slate-200 border border-slate-700 cursor-pointer transition"
              >
                ▶ {cue.label}
              </button>
            ))}
          </div>
        </div>

        {/* System Patch 4.2: Optional Live Gemini AI Dynamic Narrative Engine Toggle */}
        <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <span>🤖 AI Dynamic Narrative Engine (Live Gemini LLM for RPG, Assistant &amp; Media)</span>
              <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 font-mono text-[10px] text-purple-200">
                Gemini 2.5 Flash
              </span>
            </p>
            <p className="text-[11px] text-slate-400">
              OFF by default (instant 0-latency context-locked engine). Toggle ON to enable on-demand live Gemini 2.5 Flash narrative generation inside RPG Modals and the NFU Media Wire via the server-side API route.
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-toggle-live-gemini-narrative"
            onClick={() =>
              updateField('enableLiveGeminiNarrative', !(draft.enableLiveGeminiNarrative ?? false))
            }
            className={`px-3.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition cursor-pointer ${
              (draft.enableLiveGeminiNarrative ?? false)
                ? 'bg-purple-500/25 border-purple-400/70 text-purple-200 hover:bg-purple-500/35'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {(draft.enableLiveGeminiNarrative ?? false)
              ? 'ON · Live Gemini AI Enabled'
              : 'OFF · Instant Deterministic Engine'}
          </button>
        </div>

        {/* System Update 3.8: Executive Assistant Gatekeeper & Guided Checklist Toggles */}
        {onToggleAssistantGatekeeper && (
          <div
            id="settings-section-executive-assistant"
            className="scroll-mt-28 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold text-slate-200">
                🛡️ Chief of Staff Gatekeeper Interception on Critical Deadlines
              </p>
              <p className="text-[11px] text-slate-400">
                When ON, your Executive Assistant intercepts Advance Week if an unused Franchise Tag, unspent Combine visits, 53-man cutdown, or unresolved crisis awaits.
              </p>
            </div>
            <button
              type="button"
              data-testid="settings-toggle-assistant-gatekeeper"
              onClick={() =>
                onToggleAssistantGatekeeper(
                  !(state.executiveAssistant?.gatekeeperInterceptionEnabled ?? true)
                )
              }
              className={`px-3.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition cursor-pointer ${
                (state.executiveAssistant?.gatekeeperInterceptionEnabled ?? true)
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {(state.executiveAssistant?.gatekeeperInterceptionEnabled ?? true)
                ? 'ON · Interception Active'
                : 'OFF · Instant Advance'}
            </button>
          </div>
        )}

        {onToggleAssistantGuidedChecklist && (
          <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-200">
                📋 New-Owner Guided Executive Checklist Mode
              </p>
              <p className="text-[11px] text-slate-400">
                Displays a 5-step interactive onboarding checklist inside the Executive Assistant Intercom Drawer with live completion checkmarks.
              </p>
            </div>
            <button
              type="button"
              data-testid="settings-toggle-assistant-checklist"
              onClick={() =>
                onToggleAssistantGuidedChecklist(
                  !(state.executiveAssistant?.guidedChecklistEnabled ?? true)
                )
              }
              className={`px-3.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition cursor-pointer ${
                (state.executiveAssistant?.guidedChecklistEnabled ?? true)
                  ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 hover:bg-cyan-500/30'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {(state.executiveAssistant?.guidedChecklistEnabled ?? true)
                ? 'ON · Guided Checklist'
                : 'OFF · Veteran Mode'}
            </button>
          </div>
        )}
      </div>

      {/* SECTION 1A-2: LEAGUE BRANDING, CONFERENCES & BROADCAST NAMES CUSTOMIZER (UPDATE 3.2) */}
      <div
        id="settings-section-branding"
        data-testid="settings-branding-customizer-card"
        className="scroll-mt-28 bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Crown className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              League Branding, Conferences &amp; Broadcast Names
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-amber-300">
              {activeBranding.leagueAbbr} · {activeBranding.conf1Abbr} / {activeBranding.conf2Abbr} · {activeBranding.unionAbbr}
            </span>
            <button
              type="button"
              onClick={() => updateField('branding', { ...DEFAULT_LEAGUE_BRANDING }, true)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-mono font-bold text-slate-300 transition cursor-pointer"
            >
              Reset Branding
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Customize your league title, conferences, championship trophy, players guild, and broadcast network partners. Changes propagate live across headers, standings, playoff brackets, and saves.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">League Name</label>
            <input
              type="text"
              value={activeBranding.leagueName}
              onChange={(e) => updateBrandingField('leagueName', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">League Abbr</label>
            <input
              type="text"
              maxLength={6}
              value={activeBranding.leagueAbbr}
              onChange={(e) => updateBrandingField('leagueAbbr', e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-amber-300 uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Championship Title</label>
            <input
              type="text"
              value={activeBranding.championshipTitle}
              onChange={(e) => updateBrandingField('championshipTitle', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Conference 1 Name</label>
            <input
              type="text"
              value={activeBranding.conf1Name}
              onChange={(e) => updateBrandingField('conf1Name', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Conference 1 Abbr</label>
            <input
              type="text"
              maxLength={5}
              value={activeBranding.conf1Abbr}
              onChange={(e) => updateBrandingField('conf1Abbr', e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-emerald-300 uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Players Guild Abbr</label>
            <input
              type="text"
              maxLength={6}
              value={activeBranding.unionAbbr}
              onChange={(e) => updateBrandingField('unionAbbr', e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-cyan-300 uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Conference 2 Name</label>
            <input
              type="text"
              value={activeBranding.conf2Name}
              onChange={(e) => updateBrandingField('conf2Name', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Conference 2 Abbr</label>
            <input
              type="text"
              maxLength={5}
              value={activeBranding.conf2Abbr}
              onChange={(e) => updateBrandingField('conf2Abbr', e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-sky-300 uppercase focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Players Union Name</label>
            <input
              type="text"
              value={activeBranding.unionName}
              onChange={(e) => updateBrandingField('unionName', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              Broadcast &amp; Streaming Partners
            </label>
            <input
              type="text"
              value={activeBranding.broadcastPartners}
              onChange={(e) => updateBrandingField('broadcastPartners', e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
      </div>

      {/* SECTION 1B: SAVE BACKUP & URL LEAGUE FILE IMPORTER CARD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              2. Save &amp; Mod Vault
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">Save &amp; Mod Engine</span>
        </div>

        {/* Export / Import Save JSON + Custom League Modding + Pre-Update Backup Restore */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={customLeagueFileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onImportCustomLeagueFile) {
                onImportCustomLeagueFile(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={onExportSaveJson}
            data-testid="settings-export-save-btn"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Save
          </button>

          {onExportDiagnosticSave && (
            <button
              type="button"
              onClick={onExportDiagnosticSave}
              data-testid="settings-export-diagnostic-save-btn"
              title="Downloads a compact JSON snapshot with your franchise save, app version, active screen, and last 10 console warnings/errors for bug reports"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 flex items-center gap-1.5 transition cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Bug Snapshot
            </button>
          )}

          <button
            type="button"
            onClick={onTriggerImportSaveModal}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Save
          </button>

          {onExportCustomLeagueTemplate && (
            <button
              type="button"
              onClick={onExportCustomLeagueTemplate}
              data-testid="settings-export-custom-league-btn"
              title="Downloads a clean 32-team, 53-man roster & coaching staff JSON template (gridiron-mogul-league-template.json) for custom league modding"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              Export Mod Template
            </button>
          )}

          {onImportCustomLeagueFile && (
            <button
              type="button"
              onClick={() => customLeagueFileInputRef.current?.click()}
              data-testid="settings-import-custom-league-btn"
              title="Validate, auto-heal, and launch a custom 32-team league JSON file"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Custom League
            </button>
          )}

          {onRestorePreMigrationBackup && (
            <button
              type="button"
              onClick={onRestorePreMigrationBackup}
              disabled={!preMigrationBackupMeta}
              data-testid="settings-restore-pre-migration-backup-btn"
              title={
                preMigrationBackupMeta
                  ? `Restore untouched pre-update save (${preMigrationBackupMeta.teamId} · ${preMigrationBackupMeta.seasonYear} · saved ${preMigrationBackupMeta.savedAtIso})`
                  : 'Automatically created whenever an older Career Save is upgraded to a newer schema'
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                preMigrationBackupMeta
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border-emerald-500/45 cursor-pointer'
                  : 'bg-slate-900/60 text-slate-500 border-slate-800 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Backup
              {preMigrationBackupMeta && (
                <span className="text-[10px] font-mono text-emerald-300">
                  ({preMigrationBackupMeta.teamId} {preMigrationBackupMeta.seasonYear})
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadShareableRosterTemplate}
            title="Download Shareable Roster Template JSON"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            Roster Template
          </button>
        </div>

        {/* 3 Quick-Checkpoint Slots */}
        <div className="space-y-2 pt-2 border-t border-slate-800/70">
          <p className="text-xs font-bold text-slate-300">
            3 Quick-Checkpoint Slots (Pre-Draft / Pre-Trade / Before Stadium Referendum)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {checkpoints.map((cp) => {
              const isEmpty = !cp.serializedState;
              return (
                <div
                  key={cp.slotId}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{cp.slotTitle}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          isEmpty
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {isEmpty ? 'Empty' : `${cp.teamAbbr} · ${cp.seasonYear} W${cp.week}`}
                      </span>
                    </div>
                    {!isEmpty && (
                      <div className="text-[11px] font-mono text-slate-400 mt-1">
                        Record {cp.record} · Cash ${(cp.liquidCashM ?? 0).toFixed(1)}M
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSaveCheckpointSlot(cp.slotId)}
                      className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 border border-slate-700"
                    >
                      Save Slot
                    </button>
                    {!isEmpty && (
                      <button
                        type="button"
                        onClick={() => onRestoreCheckpointSlot(cp.slotId)}
                        className="flex-1 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold text-amber-300 border border-amber-500/40"
                      >
                        Load
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* URL League File Importer / Custom Roster Mod */}
        <div className="space-y-2 pt-2 border-t border-slate-800/70">
          <label className="block text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            Import League File from URL / Custom Roster Mod
          </label>
          <p className="text-[11px] text-slate-400">
            Load custom community rosters, historical eras, or draft classes cleanly via a JSON URL or built-in preset URL (`preset://1985-monsters`, `preset://2026-chaos-class`).
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/league-file.json"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={() => {
                updateField('customLeagueFileUrl', urlInput.trim());
                onImportLeagueFromUrl(urlInput.trim());
              }}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase bg-cyan-500 hover:bg-cyan-400 text-slate-950 shrink-0 transition"
            >
              Import & Reset
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 2A: FINANCES & CAPITALISM SLIDER CARD */}
      <div
        id="settings-section-gameplay-cba"
        className="scroll-mt-28 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              3. Finances & Capitalism CBA Rules
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">
            Live Cap: ${draft.salaryCapM.toFixed(1)}M · Next Yr: ${projectedNextSeasonCapM.toFixed(1)}M
          </span>
        </div>

        {/* Salary Cap Slider ($150M to $500M) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Salary Cap</span>
              <p className="text-[11px] text-slate-400">
                Immediately updates League Cap Space across all 32 teams (Default $255M).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-emerald-400">
              ${draft.salaryCapM}M
            </span>
          </div>
          <input
            type="range"
            min={150}
            max={500}
            step={5}
            value={draft.salaryCapM}
            onChange={(e) => updateField('salaryCapM', Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        {/* Cap Growth Rate (0% to 15%) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Cap Growth Rate</span>
              <p className="text-[11px] text-slate-400">
                Annual percentage increase to the salary cap each new season rollover (Default 7%).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-emerald-400">
              +{draft.capGrowthRatePct}% / yr
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={15}
            step={1}
            value={draft.capGrowthRatePct}
            onChange={(e) => updateField('capGrowthRatePct', Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        {/* Luxury Tax Rate (1.0x to 3.0x) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Luxury Tax Rate</span>
              <p className="text-[11px] text-slate-400">
                Penalty multiplier for each $1M over the cap when Soft Cap / Luxury Tax Apron is enabled (Default 1.5x).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-amber-400">
              {draft.luxuryTaxMultiplier.toFixed(1)}x
            </span>
          </div>
          <input
            type="range"
            min={1.0}
            max={3.0}
            step={0.1}
            value={draft.luxuryTaxMultiplier}
            onChange={(e) => updateField('luxuryTaxMultiplier', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        {/* League Minimum Salary ($0.50M to $2.00M) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">League Minimum Salary</span>
              <p className="text-[11px] text-slate-400">
                Baseline veteran/rookie minimum contract floor in Free Agency & Camp (Default $0.75M).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-cyan-300">
              ${draft.leagueMinSalaryM.toFixed(2)}M
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={draft.leagueMinSalaryM}
            onChange={(e) => updateField('leagueMinSalaryM', Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        {/* Signing Bonus Cash Escrow Rule Toggle */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800/60">
          <div className="pr-4">
            <div className="text-xs font-bold text-slate-200">
              Signing Bonus Cash Escrow Rule
            </div>
            <p className="text-[11px] text-slate-400">
              {draft.signingBonusCashEscrowRule
                ? `ON: Authentic ${activeBranding.leagueAbbr} CBA (100% of signing bonuses deduct from Owner Liquid Cash immediately).`
                : 'OFF: Casual Cap-Only Mode (Signing bonuses count against cap proration only without draining Liquid Cash).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateField('signingBonusCashEscrowRule', !draft.signingBonusCashEscrowRule)
            }
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.signingBonusCashEscrowRule
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.signingBonusCashEscrowRule ? 'ON · Authentic CBA' : 'OFF · Cap-Only'}
          </button>
        </div>

        {/* Bankruptcy & Forced Sale Game Over Toggle */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800/60">
          <div className="pr-4">
            <div className="text-xs font-bold text-slate-200">
              Bankruptcy & Forced Sale Game Over
            </div>
            <p className="text-[11px] text-slate-400">
              {draft.bankruptcyForcedSaleEnabled
                ? 'ON: Ironman Mogul (Insolvency below -$75M triggers The Midnight Mayflower Relocation Bailout or Forced Sale Game Over).'
                : 'OFF: Safe Sandbox (Disables Chapter 11 Forced Sale Game Over when Liquid Cash drops below -$75M).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateField('bankruptcyForcedSaleEnabled', !draft.bankruptcyForcedSaleEnabled)
            }
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.bankruptcyForcedSaleEnabled
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.bankruptcyForcedSaleEnabled ? 'ON · Ironman Mogul' : 'OFF · Safe Sandbox'}
          </button>
        </div>
      </div>

      {/* SECTION 2B: TRADES & AI DIFFICULTY CARD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Repeat className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              4. Trades, AI Difficulty & Boardroom Threshold
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Deadline: Week {draft.tradeDeadlineWeek} · Votes: {draft.boardroomSupermajorityThreshold}/32
          </span>
        </div>

        {/* Trade Deadline (Week 6 to Week 14) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Trade Deadline</span>
              <p className="text-[11px] text-slate-400">
                Final regular-season week permitted for player trades (Default Week 9).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-amber-400">
              Week {draft.tradeDeadlineWeek}
            </span>
          </div>
          <input
            type="range"
            min={6}
            max={14}
            step={1}
            value={draft.tradeDeadlineWeek}
            onChange={(e) => updateField('tradeDeadlineWeek', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        {/* AI Trade & Free Agency Aggression (50% to 150%) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">
                AI Trade & Free Agency Aggression
              </span>
              <p className="text-[11px] text-slate-400">
                Scales rival GM trade-value demands and Free Agency bidding wars from 50% (Forgiving) to 150% (Cutthroat Sharks).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-rose-400">
              {draft.aiTradeFaAggressionPct}%{' '}
              {draft.aiTradeFaAggressionPct <= 75
                ? '(Forgiving)'
                : draft.aiTradeFaAggressionPct >= 125
                ? '(Cutthroat Sharks)'
                : '(Balanced)'}
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={150}
            step={5}
            value={draft.aiTradeFaAggressionPct}
            onChange={(e) => updateField('aiTradeFaAggressionPct', Number(e.target.value))}
            className="w-full accent-rose-400 cursor-pointer"
          />
        </div>

        {/* Boardroom Supermajority Threshold (18 to 28 Votes) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">
                Boardroom Supermajority Threshold
              </span>
              <p className="text-[11px] text-slate-400">
                Owner YES votes required out of 32 franchises to ratify league rule resolutions (Default 24 of 32 Votes).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-cyan-300">
              {draft.boardroomSupermajorityThreshold} of 32 Votes
            </span>
          </div>
          <input
            type="range"
            min={18}
            max={28}
            step={1}
            value={draft.boardroomSupermajorityThreshold}
            onChange={(e) =>
              updateField('boardroomSupermajorityThreshold', Number(e.target.value))
            }
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>
      </div>

      {/* SECTION 3A: PLAYER DEVELOPMENT CARD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              5. Player Development, Injuries & Retirement Sliders
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">0% to 200% Multipliers</span>
        </div>

        {/* Progression Rate (0% to 200%) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Progression Rate</span>
              <p className="text-[11px] text-slate-400">
                Multiplies weekly Position Coach XP & offseason young player OVR growth (Default 100%).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-emerald-400">
              {draft.progressionRatePct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={10}
            value={draft.progressionRatePct}
            onChange={(e) => updateField('progressionRatePct', Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        {/* Regression Rate (0% to 200%) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Regression Rate</span>
              <p className="text-[11px] text-slate-400">
                Scales how fast aging veterans decline after age 30 during season rollover (Default 100%).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-amber-400">
              {draft.regressionRatePct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={10}
            value={draft.regressionRatePct}
            onChange={(e) => updateField('regressionRatePct', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        {/* Injury Frequency (0% to 200%) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">Injury Frequency</span>
              <p className="text-[11px] text-slate-400">
                Scales weekly Sunday game and Mon-Fri practice injury rolls (Default 100%).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-rose-400">
              {draft.injuryFrequencyPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={10}
            value={draft.injuryFrequencyPct}
            onChange={(e) => updateField('injuryFrequencyPct', Number(e.target.value))}
            className="w-full accent-rose-400 cursor-pointer"
          />
        </div>

        {/* Suspension & Scandal Frequency (0% to 200%) */}
        <div className="space-y-1 pt-2 border-t border-slate-800/60">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-200">
                Suspension & Scandal Frequency
              </span>
              <p className="text-[11px] text-slate-400">
                Scales Tier 1-3 off-field media scandals &amp; PED/betting suspensions (Default 100%).
              </p>
            </div>
            <span className="font-mono text-xs font-black text-orange-400">
              {draft.suspensionScandalFrequencyPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={10}
            value={draft.suspensionScandalFrequencyPct}
            onChange={(e) =>
              updateField('suspensionScandalFrequencyPct', Number(e.target.value))
            }
            className="w-full accent-orange-400 cursor-pointer"
          />
        </div>

        {/* Preseason Games (0 to 4 Games) & Minimum Retirement Age (28 to 40 yrs) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800/60">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">Preseason Games</span>
              <span className="font-mono text-xs font-black text-cyan-300">
                {draft.preseasonGamesCount === 0
                  ? 'OFF (0 Games)'
                  : `${draft.preseasonGamesCount} Games`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              value={draft.preseasonGamesCount}
              onChange={(e) => updateField('preseasonGamesCount', Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">Minimum Retirement Age</span>
              <span className="font-mono text-xs font-black text-amber-300">
                {draft.minimumRetirementAge} yrs
              </span>
            </div>
            <input
              type="range"
              min={28}
              max={40}
              step={1}
              value={draft.minimumRetirementAge}
              onChange={(e) => updateField('minimumRetirementAge', Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* SECTION 3B: ROSTER MANAGEMENT CARD (ACTIVE TOGGLE SWITCHES) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              6. Roster Management Rules (100% Active Toggles)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">CBA Roster Enforcement</span>
        </div>

        {[
          {
            key: 'enforce53ManRosterLimit' as const,
            title: '53-Man Roster Limit',
            desc: 'Enforces strict 53-man active regular-season limit vs. relaxed roster size.',
          },
          {
            key: 'enablePracticeSquadPoaching' as const,
            title: 'Practice Squad & Weekly Poaching',
            desc: 'Toggles the 16+1 International Practice Squad and Tuesday 4-player protection rules.',
          },
          {
            key: 'enableIr8ReturnLimit' as const,
            title: 'Injured Reserve (IR) & 8-Return Limit',
            desc: 'Toggles the 4-game IR minimum stay & maximum 8 Designated-to-Return activations per season.',
          },
        ].map((item) => {
          const isOn = Boolean(draft[item.key]);
          return (
            <div
              key={item.key}
              className="flex items-center justify-between py-2 border-b last:border-b-0 border-slate-800/60"
            >
              <div className="pr-4">
                <div className="text-xs font-bold text-slate-200">{item.title}</div>
                <p className="text-[11px] text-slate-400">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => updateField(item.key, !isOn)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
                  isOn
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {isOn ? 'ON' : 'OFF'}
              </button>
            </div>
          );
        })}
      </div>

      {/* SECTION 4A: SPECIAL GAME MODES CARD */}
      <div
        id="settings-section-chaos-switcher"
        className="scroll-mt-28 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              7. Special Game Modes & Chaos Modifiers
            </h3>
          </div>
          <span className="text-[11px] font-mono text-amber-400">Experimental & Sandbox</span>
        </div>

        {/* God Mode [COMMISSIONER] */}
        <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">God Mode</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                [COMMISSIONER]
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Enables full Commissioner Sandbox privileges (force trades, edit any player/coach/owner, inject cash, waive cap checks; tags save file with a &quot;Modified&quot; badge).
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateField('godModeCommissioner', !draft.godModeCommissioner)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.godModeCommissioner
                ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.godModeCommissioner ? 'ACTIVE' : 'OFF'}
          </button>
        </div>

        {/* Commissioner Postseason Override: Lock Standings & Launch Postseason Now */}
        {onLaunchPlayoffTournament && (() => {
          const totalTeams = getActiveCompetitionRegime(state).playoffTeamsCount;
          const alreadyInPostseason = Boolean(state.playoffs);
          return (
            <div
              data-testid="settings-commissioner-launch-postseason-row"
              className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-slate-800/60"
            >
              <div className="pr-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">
                    Immediate Postseason Launch
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    [COMMISSIONER TOOLS]
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Lock current standings immediately and launch the {totalTeams}-Team Postseason bracket without simulating remaining Regular Season weeks.
                </p>
              </div>
              <button
                type="button"
                data-testid="settings-launch-postseason-btn"
                disabled={alreadyInPostseason}
                onClick={onLaunchPlayoffTournament}
                className={`px-3.5 py-2 rounded-lg font-bold text-xs inline-flex items-center gap-1.5 shrink-0 transition ${
                  alreadyInPostseason
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200 cursor-pointer'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                {alreadyInPostseason
                  ? 'Postseason Already Active'
                  : `Lock Standings & Launch ${totalTeams}-Team Postseason Now`}
              </button>
            </div>
          );
        })()}

        {/* Mogul Chaos Mode [EXPERIMENTAL] */}
        <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Mogul Chaos Mode</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-orange-500/20 text-orange-300 border border-orange-500/40">
                [EXPERIMENTAL]
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Activates Draft Lottery for bottom 8 teams, QB Tier Pyramids, dramatic Owner/Coach public feuds, and wildcard City Hall referendums.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateField('mogulChaosMode', !draft.mogulChaosMode)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.mogulChaosMode
                ? 'bg-orange-500 text-slate-950 shadow-lg shadow-orange-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.mogulChaosMode ? 'ACTIVE' : 'OFF'}
          </button>
        </div>

        {/* Boomstick Mode [SPECIAL TEAMS] */}
        <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Boomstick Mode</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                [SPECIAL TEAMS]
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Boosts Special Teams chaos—fake punts, surprise onside kicks, 64-yard field goal tries, coffin-corner punt swings, and viral Special Teams Coordinator locker-room moments.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateField('mcAfeeSpecialTeamsMode', !draft.mcAfeeSpecialTeamsMode)
            }
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.mcAfeeSpecialTeamsMode
                ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.mcAfeeSpecialTeamsMode ? 'BOOMSTICK ON' : 'OFF'}
          </button>
        </div>

        {/* Chaos Draft [HIGH VARIANCE] */}
        <div className="flex items-center justify-between py-2">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                Chaos Draft (&quot;The #1 Bust / Pick #250 Legend Toggle&quot;)
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                [HIGH VARIANCE]
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Multiplies draft prospect boom/bust variance by 3x so Top-5 picks can bust at 64 OVR while 7th-rounders can secretly hold 96 POT, making your Head Scout and Top-30 Visits crucial.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateField('chaosDraftHighVariance', !draft.chaosDraftHighVariance)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
              draft.chaosDraftHighVariance
                ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {draft.chaosDraftHighVariance ? '3x VARIANCE ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* SECTION 4B: IMMERSION, FOG-OF-WAR & DELEGATION TOGGLES CARD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            {draft.showPlayerExactOvr && draft.showCoachOvrOnHiringMarket ? (
              <Eye className="w-4 h-4 text-cyan-400" />
            ) : (
              <EyeOff className="w-4 h-4 text-amber-400" />
            )}
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              8. Immersion, Fog-of-War & Auto-Delegation Toggles
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">Scouting & Executive Realism</span>
        </div>

        {[
          {
            key: 'showPredictedFavorite' as const,
            title: 'Predicted Favorite Badge',
            desc: 'Show win-probability favorite badge on upcoming 18-Week Schedule games (Turn OFF for blind viewing).',
          },
          {
            key: 'showCoachOvrOnHiringMarket' as const,
            title: 'Show Coach OVR on Hiring Market',
            desc: 'When OFF (Default), coaching candidates across the 31-Man Coaching Market hide exact numeric OVR and display tier chips (Elite, Above Average, Average, Below Average, Poor) + Scheme Fit until hired!',
          },
          {
            key: 'showPlayerExactOvr' as const,
            title: 'Show Player Exact OVR (Scout Fog-of-War)',
            desc: 'Toggle between "Exact OVR Numbers Always Visible" (ON) vs. "Scout Uncertainty Ranges (74-84 OVR)" (OFF).',
          },
          {
            key: 'enableAiSpotlightPregameShow' as const,
            title: 'AI Spotlight Commentary & Pregame Show',
            desc: 'Toggles the pregame matchup breakdown banner and Primetime post-game broadcast Halftime/Postgame desk.',
          },
          {
            key: 'autoDelegatePracticeDrillsToHc' as const,
            title: 'Auto-Delegate Mon-Fri Practice Drills to Head Coach',
            desc: 'Let your Head Coach automatically balance Mon-Fri Practice Drills & Fatigue before Sunday kickoff.',
          },
          {
            key: 'autoDelegateBusinessAgendaToCSuite' as const,
            title: 'Auto-Delegate Mon-Fri Business Agendas to CEO & Team President',
            desc: 'Let your C-Suite automatically optimize Mon-Fri Corporate Agendas & Dynamic Ticket/Concession Pricing.',
          },
        ].map((item) => {
          const isOn = Boolean(draft[item.key]);
          return (
            <div
              key={item.key}
              className="flex items-center justify-between py-2 border-b last:border-b-0 border-slate-800/60"
            >
              <div className="pr-4">
                <div className="text-xs font-bold text-slate-200">{item.title}</div>
                <p className="text-[11px] text-slate-400">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => updateField(item.key, !isOn)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase transition shrink-0 ${
                  isOn
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}
              >
                {isOn ? 'ON' : 'OFF'}
              </button>
            </div>
          );
        })}
      </div>

      {/* SECTION 5A-0 (UPDATE 3.4): 32-TEAM PROCEDURAL UNIVERSE SEED & LIVE ROSTER RANDOMIZER */}
      <div
        data-testid="settings-procedural-universe-card"
        className="bg-slate-900/90 border border-cyan-500/35 rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              9. 32-Team Procedural Universe Seed &amp; Live Roster/Venue Randomizer
            </h3>
          </div>
          <span className="text-[11px] font-mono text-cyan-300">
            Seed: {state.universeSeed || draft.universeSeed || CANONICAL_DEFAULT_UNIVERSE_SEED} ·{' '}
            {(state.uniqueNamedEntitiesCount || 0).toLocaleString()} Unique Entities
          </span>
        </div>

        <p className="text-xs text-slate-400">
          Every franchise carries its own unique 53-man roster, 17-man practice squad, 35-person coaching staff, C-Suite, Stadium &amp; 4-Tier Practice Facility, active Corporate Naming Rights, Debt Ledger, and City Hall (Mayor + 7 Councilors) with 0 cloned entities league-wide.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="settings-universe-mode-fresh"
            onClick={() => updateField('universeGenerationMode', 'FRESH_RANDOMIZED')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              (draft.universeGenerationMode || 'FRESH_RANDOMIZED') === 'FRESH_RANDOMIZED'
                ? 'bg-emerald-500/15 border-emerald-400 text-white'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-xs font-black text-white">
              🎲 Fresh Randomized Universe (Default)
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              100% fresh names, physicals, ratings &amp; personalities across all 32 teams on every new career or re-roll.
            </div>
          </button>

          <button
            type="button"
            data-testid="settings-universe-mode-canonical"
            onClick={() => updateField('universeGenerationMode', 'CANONICAL_SEEDED')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              draft.universeGenerationMode === 'CANONICAL_SEEDED'
                ? 'bg-amber-500/15 border-amber-400 text-white'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-xs font-black text-white">
              🏛️ Canonical 32-Team Seeded Universe
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Deterministic reproducible seed — share your exact 32-team league seed with friends.
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="text"
            value={draft.universeSeed || state.universeSeed || CANONICAL_DEFAULT_UNIVERSE_SEED}
            onChange={(e) => updateField('universeSeed', e.target.value, false)}
            placeholder={CANONICAL_DEFAULT_UNIVERSE_SEED}
            className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={() => updateField('universeSeed', generateFreshUniverseSeed(), false)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono font-bold text-slate-200 cursor-pointer"
          >
            Generate Seed
          </button>
          <button
            type="button"
            data-testid="settings-reroll-universe-btn"
            onClick={() => {
              const chosenMode: UniverseGenerationMode =
                draft.universeGenerationMode || 'FRESH_RANDOMIZED';
              const targetSeed =
                chosenMode === 'CANONICAL_SEEDED'
                  ? (draft.universeSeed || '').trim() || CANONICAL_DEFAULT_UNIVERSE_SEED
                  : generateFreshUniverseSeed();
              onRerollAll32TeamRosters?.(chosenMode, targetSeed);
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-wide cursor-pointer shadow-lg"
          >
            🔄 Re-Roll / Randomize All 32 Team Rosters &amp; Personnel Now
          </button>
        </div>
      </div>

      {/* SECTION 5A: 32-TEAM INSTANT SWITCHER GRID */}
      <div
        id="settings-section-team-switcher"
        className="scroll-mt-28 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              10. Switch Team ({state.owners.length}-Team Mid-Career Franchise Switcher)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-amber-300">
            Active: {currentOwner.city} {currentOwner.name} ({currentOwner.abbr}) ·{' '}
            {state.allTeamsLeagueRosters?.[currentOwner.id]?.blueprintTitle ||
              currentOwner.blueprintTitle ||
              'Contender'}
          </span>
        </div>

        <p className="text-xs text-slate-400">
          Click any franchise badge below to take over that owner/team mid-career and immediately load their unique 53-man roster, 35-man staff, Stadium, Practice Facility (T1–T4), Corporate Sponsors, Debt Ledger, and City Hall.
        </p>

        {/* Confirmation Banner when a new team is clicked */}
        {pendingSwitchOwner && pendingSwitchOwner.id !== state.userTeamId && (() => {
          const pendingOrg = state.allTeamsLeagueRosters?.[pendingSwitchOwner.id];
          const pendingBizBp =
            pendingOrg?.businessBlueprintTitle ||
            pendingSwitchOwner.businessBlueprintTitle ||
            'Historic Football Cathedral';
          const pendingStadiumName = pendingOrg?.stadium?.name || `${pendingSwitchOwner.city} Stadium`;
          const pendingStadiumCond = pendingOrg?.stadium?.condition ?? 75;
          const pendingHqTier = pendingOrg?.practiceFacility?.tier ?? 2;
          const pendingCredit = pendingOrg?.creditDesk?.creditRating || 'AA';
          const pendingDebtM = pendingOrg?.creditDesk?.totalFranchiseDebtM ?? 120;
          return (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-black text-white">
                    Switch Mid-Career Control to {pendingSwitchOwner.city} {pendingSwitchOwner.name} ({pendingSwitchOwner.abbr})?
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Roster:{' '}
                    <span className="text-cyan-300 font-bold">
                      {pendingOrg?.blueprintTitle ||
                        pendingSwitchOwner.blueprintTitle ||
                        'Contender'}
                    </span>{' '}
                    · Business:{' '}
                    <span className="text-amber-300 font-bold">{pendingBizBp}</span> · Record:{' '}
                    {pendingSwitchOwner.wins}-{pendingSwitchOwner.losses} · OVR:{' '}
                    {pendingSwitchOwner.ovr} · Cap:{' '}
                    {pendingSwitchOwner.capSpaceM >= 0 ? '+' : ''}$
                    {pendingSwitchOwner.capSpaceM.toFixed(1)}M
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    Venue: {pendingStadiumName} ({pendingStadiumCond}%) · HQ Tier {pendingHqTier} · Credit {pendingCredit} (${pendingDebtM}M Debt)
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="settings-confirm-team-switch-btn"
                  onClick={() => {
                    onSwitchControlledTeam(pendingSwitchOwner.id);
                    setPendingTeamSwitchId(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase cursor-pointer"
                >
                  Confirm Takeover
                </button>
                <button
                  type="button"
                  onClick={() => setPendingTeamSwitchId(null)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          );
        })()}

        {/* 4x8 Color-Coded Grid of all 32 (or 34) Teams */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {[...state.owners]
            .sort((a, b) => a.abbr.localeCompare(b.abbr))
            .map((team) => {
              const isCurrentUser = team.id === state.userTeamId;
              const isPending = team.id === pendingTeamSwitchId;
              const teamOrg = state.allTeamsLeagueRosters?.[team.id];
              const bpTitle =
                teamOrg?.blueprintTitle ||
                team.blueprintTitle ||
                'Balanced Contender';
              const bizBpTitle =
                teamOrg?.businessBlueprintTitle ||
                team.businessBlueprintTitle ||
                'Historic Football Cathedral';
              const stadiumLabel = teamOrg?.stadium?.name || `${team.city} Field`;
              const hqTier = teamOrg?.practiceFacility?.tier ?? 2;
              const credit = teamOrg?.creditDesk?.creditRating || 'AA';
              return (
                <button
                  key={team.id}
                  type="button"
                  data-testid={`settings-switch-team-${team.abbr}`}
                  onClick={() => {
                    if (!isCurrentUser) {
                      setPendingTeamSwitchId(team.id);
                    }
                  }}
                  title={`${team.city} ${team.name} (${team.wins}-${team.losses}) · OVR ${team.ovr} · ${bpTitle} · ${bizBpTitle} · ${stadiumLabel} · HQ T${hqTier} · Credit ${credit}`}
                  className={`p-2 rounded-xl border text-center transition relative overflow-hidden cursor-pointer ${
                    isCurrentUser
                      ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50 text-white shadow-lg shadow-amber-500/20'
                      : isPending
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <div
                    className="w-full h-1 rounded-full mb-1.5"
                    style={{
                      background: `linear-gradient(90deg, ${team.color || '#f59e0b'}, #38bdf8)`,
                    }}
                  />
                  <div className="font-mono text-xs font-black tracking-wider">{team.abbr}</div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {team.wins}-{team.losses} · {team.ovr}
                  </div>
                  {isCurrentUser && (
                    <span className="block text-[8px] font-mono uppercase text-amber-300 font-bold mt-0.5">
                      YOU
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* SECTION 5B: CURRENT LEAGUE STATUS SUMMARY FOOTER CARD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              11. Current League Status Summary
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Season {state.seasonYear} · Week {state.week} ({state.phase})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-bold">Current Cap</div>
              <div className="text-xs text-slate-500">Active {state.seasonYear} League Ceiling</div>
            </div>
            <div className="font-mono text-lg font-black text-white">
              ${draft.salaryCapM.toFixed(1)}M
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-bold">Your Payroll</div>
              <div className="text-xs text-slate-500">Active + Dead Cap Commitments</div>
            </div>
            <div className="font-mono text-lg font-black text-cyan-300">
              ${totalCapUsedM.toFixed(1)}M
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-bold">Cap Space</div>
              <div className="text-xs text-slate-500">Available {currentOwner.abbr} Cap Room</div>
            </div>
            <div
              className={`font-mono text-lg font-black ${
                liveCapSpaceForSliderM >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {liveCapSpaceForSliderM >= 0 ? '+' : ''}${liveCapSpaceForSliderM.toFixed(1)}M
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400 uppercase font-bold">
                Projected Next Season Cap
              </div>
              <div className="text-xs text-slate-500">
                +{draft.capGrowthRatePct}% Annual Cap Growth Slider
              </div>
            </div>
            <div className="font-mono text-lg font-black text-amber-300">
              ${projectedNextSeasonCapM.toFixed(1)}M
            </div>
          </div>
        </div>
      </div>

      {/* SYSTEM UPDATE 5.6: EXTRACTABLE TERMINAL MOGUL ENGINE UNIVERSAL CARTRIDGE ARCHITECTURE BADGE */}
      <div
        data-testid="terminal-mogul-engine-badge"
        className="bg-slate-950/90 border border-cyan-500/40 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1">
          <div className="text-xs font-mono font-black text-cyan-300">
            ⚡ Powered by {TERMINAL_MOGUL_ENGINE_MANIFEST.engineName} v{TERMINAL_MOGUL_ENGINE_MANIFEST.engineVersion} ({TERMINAL_MOGUL_ENGINE_MANIFEST.ledgerBooksCount}-Book Master Ledger · Universal Sport Cartridge: {TERMINAL_MOGUL_ENGINE_MANIFEST.activeCartridgeId})
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Supported Cartridges:{' '}
            {TERMINAL_MOGUL_ENGINE_MANIFEST.supportedCartridges.join(' · ')}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
          <span className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
            {TERMINAL_MOGUL_ENGINE_MANIFEST.rosterRules.activeRosterMax}-Man Active · {TERMINAL_MOGUL_ENGINE_MANIFEST.rosterRules.practiceSquadMax}-Man PS
          </span>
          <span className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
            {TERMINAL_MOGUL_ENGINE_MANIFEST.statCategories.length} Stat Categories · {TERMINAL_MOGUL_ENGINE_MANIFEST.teamPostureStates.length} Team Postures
          </span>
        </div>
      </div>
    </div>
  );
};
