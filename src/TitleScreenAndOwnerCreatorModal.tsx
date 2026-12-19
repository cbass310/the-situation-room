import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Cloud,
  Crown,
  FolderOpen,
  Globe,
  GraduationCap,
  Play,
  Rocket,
  Shield,
  Sparkles,
  Trophy,
  Upload,
  User,
  Wifi,
  X,
} from 'lucide-react';
import {
  CareerStartModeId,
  CloudUserProfile,
  ExecutiveAssistantPersonaId,
  LeagueState,
  OwnerBackstoryArchetypeId,
  OwnerCreatorLaunchConfig,
  OwnerInauguralPromiseId,
  OwnerPortraitStyleId,
  UniverseGenerationMode,
} from './types';
import {
  CANONICAL_DEFAULT_UNIVERSE_SEED,
  OWNER_BACKSTORY_ARCHETYPES,
  OWNER_INAUGURAL_PROMISES,
  OWNER_PORTRAIT_STYLES,
  calculateForbesEnterpriseValuationB,
  fmtM,
  formatRecordWLT,
  generateFreshUniverseSeed,
  getOffseasonStageMeta,
  TERMINAL_MOGUL_ENGINE_MANIFEST,
} from './engine';
import {
  NoirPortraitCard,
  NoirStudioSilhouetteBackdrop,
  TeamCrestSVG,
  TeamHeraldryCrestSvg,
} from './NoirSvgStudio';
import { ExecutiveAssistantPersonaSelectorCard } from './ExecutiveAssistantPanel';
import {
  isSupabaseLiveConfigured,
  loadRankedGlobalLeaderboardEntries,
} from './GlobalRankingsAndCloudSyncPanel';
import { PWAInstallButton } from './usePWAInstall';
import { FALLBACK_SHIELD_SVG_DATA_URL, useBrandAssets } from './brandAssetsStore';
import { ModalPortal } from './ModalPortal';

interface TitleScreenAndOwnerCreatorModalProps {
  isOpen: boolean;
  initialMode?: 'MAIN_MENU' | 'OWNER_CREATOR';
  state: LeagueState;
  cloudUser?: CloudUserProfile | null;
  onClose: () => void;
  onLaunchNewFranchise: (
    teamId: string,
    startMode: CareerStartModeId,
    ownerConfig: OwnerCreatorLaunchConfig
  ) => void;
  onLaunchExpansionCareer: () => void;
  onImportJsonFile: (file: File) => void;
  onImportCustomLeagueFile?: (file: File) => void;
  onImportLeagueFromUrl: (url: string) => Promise<void> | void;
  onRerollAll32TeamRosters?: (mode: UniverseGenerationMode, customSeed?: string) => void;
  onToggleThemeMode?: () => void;
  onOpenOwnersManual?: () => void;
  onOpenCloudAuth?: () => void;
  onStartQuickStartTour?: () => void;
  onSyncGlobalLeaderboard?: () => void;
  onOpenSecretDeveloperVault?: () => void;
}

export const TitleScreenAndOwnerCreatorModal: React.FC<TitleScreenAndOwnerCreatorModalProps> = ({
  isOpen,
  initialMode = 'MAIN_MENU',
  state,
  cloudUser = null,
  onClose,
  onLaunchNewFranchise,
  onLaunchExpansionCareer,
  onImportJsonFile,
  onImportCustomLeagueFile,
  onImportLeagueFromUrl,
  onRerollAll32TeamRosters,
  onToggleThemeMode,
  onOpenOwnersManual,
  onOpenCloudAuth,
  onStartQuickStartTour,
  onSyncGlobalLeaderboard,
  onOpenSecretDeveloperVault,
}) => {
  const { assets: brandAssets, effectiveWordmarkUrl } = useBrandAssets();
  const [viewMode, setViewMode] = useState<'MAIN_MENU' | 'OWNER_CREATOR'>(initialMode);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [splashDismissed, setSplashDismissed] = useState<boolean>(false);
  const [wordmarkFailed, setWordmarkFailed] = useState<boolean>(false);
  const [keyArtFailed, setKeyArtFailed] = useState<boolean>(false);
  const [appIconFailed, setAppIconFailed] = useState<boolean>(false);
  const secretClicksRef = useRef<number[]>([]);
  const customLeagueFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setWordmarkFailed(false);
  }, [effectiveWordmarkUrl]);

  useEffect(() => {
    setKeyArtFailed(false);
  }, [brandAssets.keyArtUrl]);

  useEffect(() => {
    setAppIconFailed(false);
  }, [brandAssets.appIconUrl]);

  const handleVersionBadgeSecretClick = () => {
    const now = Date.now();
    const recent = secretClicksRef.current.filter((ts) => now - ts < 2500);
    recent.push(now);
    secretClicksRef.current = recent;
    if (recent.length >= 5) {
      secretClicksRef.current = [];
      onOpenSecretDeveloperVault?.();
    }
  };

  // Owner Creator State
  const [ownerName, setOwnerName] = useState<string>(
    state.ownerProfile?.ownerName || 'Marcus Vance'
  );
  const [portraitStyleId, setPortraitStyleId] = useState<OwnerPortraitStyleId>(
    state.ownerProfile?.portraitStyleId || 'SILICON_TITAN'
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>(state.userTeamId || 'NJT');
  const [archetypeId, setArchetypeId] = useState<OwnerBackstoryArchetypeId>(
    state.ownerProfile?.archetypeId || 'TECH_AI_MOGUL'
  );
  const [startMode, setStartMode] = useState<CareerStartModeId>('FEBRUARY_ARCHITECT');
  const [inauguralPromiseId, setInauguralPromiseId] = useState<OwnerInauguralPromiseId>(
    state.ownerProfile?.inauguralPromiseId || 'WIN_CHAMPIONSHIP_3YR'
  );
  const [assistantPersonaId, setAssistantPersonaId] = useState<ExecutiveAssistantPersonaId>(
    state.executiveAssistant?.personaId || 'ELENA_ROSTOVA'
  );
  const [universeMode, setUniverseMode] = useState<UniverseGenerationMode>(
    state.universeGenerationMode || 'FRESH_RANDOMIZED'
  );
  const [universeSeed, setUniverseSeed] = useState<string>(
    state.universeSeed || CANONICAL_DEFAULT_UNIVERSE_SEED
  );
  const [teamDivFilter, setTeamDivFilter] = useState<string>('ALL');

  // Import Save / URL Mod state
  const [showImportDrawer, setShowImportDrawer] = useState<boolean>(false);
  const [urlInput, setUrlInput] = useState<string>(state.leagueSettings?.customLeagueFileUrl || '');
  const [urlLoading, setUrlLoading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setViewMode(initialMode);
      setWizardStep(1);
      setSelectedTeamId(state.userTeamId || 'NJT');
      setShowImportDrawer(false);
      setSplashDismissed(false);
    }
  }, [isOpen, initialMode, state.userTeamId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const userTeam = useMemo(
    () => state.owners.find((o) => o.id === state.userTeamId) || state.owners[0],
    [state.owners, state.userTeamId]
  );

  const selectedTeam = useMemo(
    () => state.owners.find((o) => o.id === selectedTeamId) || userTeam,
    [state.owners, selectedTeamId, userTeam]
  );

  const forbesValuationB = useMemo(() => calculateForbesEnterpriseValuationB(state), [state]);

  const trophyCount = useMemo(() => {
    const historyChamps = (state.franchiseHistory || []).filter((h) =>
      h.playoffResult.toLowerCase().includes('champion')
    ).length;
    const currentChamp = state.playoffs?.championId === state.userTeamId ? 1 : 0;
    return historyChamps + currentChamp;
  }, [state.franchiseHistory, state.playoffs?.championId, state.userTeamId]);

  const top10Leaderboard = useMemo(
    () => loadRankedGlobalLeaderboardEntries(state, cloudUser).entries.slice(0, 10),
    [state, cloudUser]
  );
  const supabaseLive = isSupabaseLiveConfigured();

  const tickerMilestones = useMemo(() => {
    const items: string[] = [];
    items.push(
      `ACTIVE DYNASTY: ${userTeam.city} ${userTeam.name} (${state.seasonYear} ${state.phase === 'Offseason' ? getOffseasonStageMeta(state).shortTitle : `Wk ${state.week}`}) · Record ${formatRecordWLT(userTeam.wins, userTeam.losses, userTeam.ties)} · Valuation $${forbesValuationB.toFixed(2)}B`
    );
    if (state.ownerProfile) {
      items.push(
        `OWNER DOSSIER: ${state.ownerProfile.ownerName} (${state.ownerProfile.archetypeTitle}) · Podium Mandate: "${state.ownerProfile.inauguralPromiseTitle}"`
      );
    }
    (state.franchiseHistory || []).slice(0, 4).forEach((h) => {
      items.push(
        `${h.year} ARCHIVE: ${h.teamCity} ${h.teamName} (${h.record}) — ${h.playoffResult} · MVP: ${h.mvp} · Valuation $${h.enterpriseValueB.toFixed(2)}B`
      );
    });
    if ((state.franchiseHistory || []).length === 0) {
      items.push(
        `32 Living Franchises · 32 Custom Stadiums · 50-Season Dynasty Career · 160+ Corporate Sponsors & Global Mogul Leaderboard`
      );
    }
    return items;
  }, [userTeam, state, forbesValuationB]);

  const divisions = useMemo(() => {
    const set = new Set<string>();
    state.owners.forEach((o) => set.add(o.div));
    return ['ALL', ...Array.from(set)];
  }, [state.owners]);

  const filteredOwners = useMemo(() => {
    if (teamDivFilter === 'ALL') return state.owners;
    return state.owners.filter((o) => o.div === teamDivFilter);
  }, [state.owners, teamDivFilter]);

  const activePortraitMeta =
    OWNER_PORTRAIT_STYLES.find((p) => p.id === portraitStyleId) || OWNER_PORTRAIT_STYLES[0];
  const activeArchetypeMeta =
    OWNER_BACKSTORY_ARCHETYPES.find((a) => a.id === archetypeId) || OWNER_BACKSTORY_ARCHETYPES[0];
  const activePromiseMeta =
    OWNER_INAUGURAL_PROMISES.find((p) => p.id === inauguralPromiseId) ||
    OWNER_INAUGURAL_PROMISES[0];

  const computeTeamStartingCashM = (market: string) => {
    const base =
      market === 'Mega' ? 115 : market === 'Large' ? 92 : market === 'Medium' ? 76 : 64;
    const archDelta =
      archetypeId === 'TECH_AI_MOGUL' ? 75 : archetypeId === 'DYNASTY_HEIR' ? -40 : 0;
    const febDelta = startMode === 'FEBRUARY_ARCHITECT' ? 18 : 0;
    return Math.max(18, base + archDelta + febDelta);
  };

  if (!isOpen) return null;

  const isLightMode = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';

  const handleConfirmLaunch = () => {
    const launchSeed =
      universeMode === 'CANONICAL_SEEDED'
        ? universeSeed.trim() || CANONICAL_DEFAULT_UNIVERSE_SEED
        : generateFreshUniverseSeed();
    onLaunchNewFranchise(selectedTeamId, startMode, {
      ownerName: ownerName.trim() || 'Marcus Vance',
      portraitStyleId,
      archetypeId,
      inauguralPromiseId,
      assistantPersonaId,
      universeGenerationMode: universeMode,
      universeSeed: launchSeed,
    });
  };

  const handleLoadUrlClick = async () => {
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    try {
      await onImportLeagueFromUrl(urlInput.trim());
      onClose();
    } finally {
      setUrlLoading(false);
    }
  };

  return (
    <ModalPortal
      data-testid="terminal-title-screen"
      data-theme={isLightMode ? 'light' : 'dark'}
      onBackdropClick={onClose}
      backdropClassName={`backdrop-blur-md ${
        isLightMode
          ? 'light-mode theme-light theme-broadcast-daylight bg-slate-900/45'
          : 'bg-[#04070d]/92'
      }`}
    >
      <div
        data-testid="title-screen-hub"
        className={`relative w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl border shadow-[0_0_80px_rgba(245,158,11,0.14)] ${
          isLightMode
            ? 'bg-slate-200/90 border-slate-300'
            : 'bg-[#090e18]/92 border-amber-500/35'
        }`}
      >
        {/* COMMERCIAL BRANDING v7.0.2: Full-Bleed Comic-Noir Skybox Key Art Backdrop (Startup Variant) */}
        <NoirStudioSilhouetteBackdrop
          team={userTeam}
          isLightMode={isLightMode}
          positionClass="absolute inset-0"
          variant="startup"
        />

        {/* Executive Comic-Noir Top Accent Beam */}
        <div className="relative z-10 h-1 w-full bg-gradient-to-r from-cyan-500 via-amber-400 to-emerald-500 shrink-0" />

        {/* Studio Branding Header — Pure Shield Icon + Silver/Gold Wordmark Lockup */}
        <div className="relative z-10 shrink-0 px-5 sm:px-6 pt-3.5 pb-3 bg-gradient-to-b from-[#0b101b]/90 via-[#090e18]/82 to-[#090e18]/72 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={appIconFailed ? FALLBACK_SHIELD_SVG_DATA_URL : brandAssets.appIconUrl}
              alt="Gridiron Mogul Crest"
              referrerPolicy="no-referrer"
              data-testid="home-brand-shield-icon"
              onError={() => setAppIconFailed(true)}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-amber-500/45 shadow-[0_0_24px_rgba(245,158,11,0.22)] bg-[#020617] shrink-0"
            />
            {!wordmarkFailed ? (
              <img
                src={effectiveWordmarkUrl}
                alt="GRIDIRON MOGUL"
                referrerPolicy="no-referrer"
                data-testid="home-hero-wordmark"
                onError={() => setWordmarkFailed(true)}
                className="h-10 sm:h-12 w-auto object-contain object-left drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
              />
            ) : (
              <h1
                data-testid="home-hero-wordmark-fallback"
                className="text-xl sm:text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-amber-300 to-amber-500"
              >
                GRIDIRON MOGUL
              </h1>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton testId="home-pwa-install-btn" />
            <button
              type="button"
              data-testid="title-screen-theme-toggle"
              onClick={() => onToggleThemeMode?.()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Toggle Broadcast Daylight Light Mode / Obsidian Dark Mode"
            >
              <span>{isLightMode ? '🌙 Dark Mode' : '☀️ Light Mode'}</span>
            </button>
            {viewMode === 'OWNER_CREATOR' && (
              <button
                type="button"
                onClick={() => setViewMode('MAIN_MENU')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Main Menu
              </button>
            )}
            <button
              type="button"
              data-testid="title-screen-close-btn"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Return to Active Franchise (Esc)"
            >
              <X className="w-4 h-4" />
              Return to Desk
            </button>
          </div>
        </div>

        {/* Live Scrolling Franchise History Milestone Ticker */}
        <div className="relative z-10 shrink-0 bg-[#060911]/82 border-b border-slate-800/80 px-5 py-1.5 overflow-hidden">
          <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider">
              DYNASTY WIRE
            </span>
            <span className="text-slate-600 font-mono text-[10px]" aria-hidden="true">
              ·
            </span>
            <div className="flex-1 min-w-0 flex items-center gap-6 overflow-x-auto no-scrollbar whitespace-nowrap font-mono text-[11px] text-slate-300">
              {tickerMilestones.map((line, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 shrink-0">
                  <span>{line}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {viewMode === 'MAIN_MENU' ? (
            <div className="space-y-4">
              {/* COMMERCIAL RETAIL v7.0.2: SLIM ACTION BAR (ZERO INTERNAL ENGINE/CARTRIDGE JARGON) */}
              {!splashDismissed && (
                <div
                  data-testid="studio-intro-splash"
                  data-engine-name={TERMINAL_MOGUL_ENGINE_MANIFEST.engineName}
                  data-engine-version={TERMINAL_MOGUL_ENGINE_MANIFEST.engineVersion}
                  data-cartridge-id={TERMINAL_MOGUL_ENGINE_MANIFEST.activeCartridgeId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-[#080d17]/78 backdrop-blur-md px-4 py-2.5"
                >
                  <div className="text-xs sm:text-sm font-semibold text-slate-200">
                    Front Office &amp; Owner RPG — Build a 50-Season Dynasty Across 32 Living Franchises
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="splash-enter-boardroom-btn"
                      onClick={onClose}
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black transition cursor-pointer shadow-md whitespace-nowrap"
                    >
                      ▶ Enter Executive Boardroom
                    </button>
                    <button
                      type="button"
                      data-testid="splash-skip-intro-btn"
                      onClick={() => setSplashDismissed(true)}
                      className="px-3 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      Skip Intro
                    </button>
                  </div>
                </div>
              )}

              {/* 4-CARD COMMERCIAL HOME HUB (Patch 6.5.0: h-auto min-h-fit overflow-visible prevents bottom clipping) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                {/* CARD 1: CONTINUE ACTIVE DYNASTY */}
                <div
                  data-testid="home-continue-dynasty-card"
                  className="h-auto min-h-fit overflow-visible p-5 rounded-2xl bg-gradient-to-br from-[#0e1729]/82 via-[#101c30]/78 to-[#0c1424]/82 border border-emerald-500/45 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold">
                        01 · ACTIVE DYNASTY SAVE
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-300">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        {trophyCount} {trophyCount === 1 ? 'Ring' : 'Rings'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <TeamCrestSVG team={userTeam} size={54} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-amber-300 font-bold truncate">
                          {state.ownerProfile?.ownerName || userTeam.ownerName} ·{' '}
                          {state.ownerProfile?.archetypeTitle || 'Franchise Mogul'}
                        </div>
                        <h2 className="text-lg font-black text-white truncate">
                          {userTeam.city} {userTeam.name}
                        </h2>
                        <div className="text-xs font-mono text-slate-400">
                          {state.seasonYear}{' '}
                          {state.phase === 'Offseason'
                            ? getOffseasonStageMeta(state).shortTitle
                            : `${state.phase} · Week ${state.week}`}
                        </div>
                      </div>
                    </div>

                    <div
                      data-testid="home-continue-dynasty-metrics"
                      className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800/80 font-mono text-xs tabular-nums"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-500 block text-[10px] leading-tight">RECORD</span>
                        <span className="font-bold text-white leading-snug block mt-0.5">
                          {formatRecordWLT(userTeam.wins, userTeam.losses, userTeam.ties)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-slate-500 block text-[10px] leading-tight">VALUATION</span>
                        <span className="font-bold text-amber-300 leading-snug block mt-0.5">
                          ${forbesValuationB.toFixed(2)}B
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-slate-500 block text-[10px] leading-tight">LIQUID CASH</span>
                        <span className="font-bold text-emerald-400 leading-snug block mt-0.5">
                          {fmtM(state.liquidCash)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="title-btn-continue"
                    onClick={onClose}
                    className="w-full shrink-0 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/60 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Resume Executive Desk &rarr;
                  </button>
                </div>

                {/* CARD 2: START NEW FRANCHISE CAREER (3-STEP OWNER RPG WIZARD) */}
                <button
                  type="button"
                  data-testid="title-btn-new-franchise"
                  onClick={() => {
                    setViewMode('OWNER_CREATOR');
                    setWizardStep(1);
                  }}
                  className="group h-auto min-h-fit overflow-visible p-5 rounded-2xl bg-[#0e1524]/82 hover:bg-[#131d31]/88 border border-amber-500/45 hover:border-amber-400 text-left transition flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[11px] font-bold">
                        02 · 3-STEP OWNER RPG WIZARD
                      </span>
                      <Crown className="w-5 h-5 text-amber-400 group-hover:scale-110 transition" />
                    </div>
                    <h3 className="text-lg font-black text-white">
                      🏛️ Start New Franchise Career
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Forge your billionaire persona with a Comic-Noir executive portrait, choose 1
                      of 4 permanent Backstory Archetypes, take over any of 32 franchises, and set
                      your Inaugural Podium Mandate.
                    </p>
                  </div>
                  <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-amber-300">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        Tech &amp; AI Mogul
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        Dynasty Heir
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        Wall St. PE
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        HOF Legend
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono font-bold text-amber-300">
                      <span>Launch 32-Team Character Creator</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                    </div>
                  </div>
                </button>

                {/* CARD 3: TOP 10 GLOBAL MOGUL LEADERBOARD LIVE PREVIEW */}
                <div
                  data-testid="home-leaderboard-preview"
                  className="p-5 rounded-2xl bg-[#0e1524] border border-cyan-500/40 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-mono text-[11px] font-bold">
                        03 · GLOBAL MOGUL LEADERBOARD (TOP 10)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                          supabaseLive
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        }`}
                      >
                        {supabaseLive ? '🟢 Cloud Connected' : '🟡 Local Sandbox + Cloud Ready'}
                      </span>
                    </div>

                    <div className="overflow-x-auto max-h-44 overflow-y-auto rounded-xl border border-slate-800 bg-[#080d17]">
                      <table className="w-full text-left font-mono text-[11px] tabular-nums">
                        <thead className="sticky top-0 bg-[#060911] text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="py-1.5 px-2">#</th>
                            <th className="py-1.5 px-2">Owner</th>
                            <th className="py-1.5 px-2">Club</th>
                            <th className="py-1.5 px-2 text-right">Rings</th>
                            <th className="py-1.5 px-2 text-right">Value</th>
                            <th className="py-1.5 px-2 text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {top10Leaderboard.map((row, idx) => (
                            <tr
                              key={row.id}
                              className={
                                row.isCurrentUser
                                  ? 'bg-emerald-500/15 text-emerald-200 font-bold'
                                  : 'text-slate-300'
                              }
                            >
                              <td className="py-1 px-2 text-slate-400">{idx + 1}</td>
                              <td className="py-1 px-2 truncate max-w-[110px]">
                                {row.handle}
                                {row.isCurrentUser ? ' ★' : ''}
                              </td>
                              <td className="py-1 px-2 text-cyan-300">{row.teamAbbr}</td>
                              <td className="py-1 px-2 text-right text-amber-300">{row.rings}</td>
                              <td className="py-1 px-2 text-right">
                                ${row.franchiseValueB.toFixed(1)}B
                              </td>
                              <td className="py-1 px-2 text-right font-bold text-white">
                                {row.mogulScore.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-400">
                      {cloudUser ? `Signed in: ${cloudUser.handle}` : 'Top Dynasty Owners Worldwide'}
                    </span>
                    <button
                      type="button"
                      data-testid="home-leaderboard-sync-btn"
                      onClick={() => {
                        if (onSyncGlobalLeaderboard) {
                          onSyncGlobalLeaderboard();
                        } else if (onOpenCloudAuth) {
                          onOpenCloudAuth();
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-200 font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      {supabaseLive ? (
                        <Wifi className="w-3.5 h-3.5" />
                      ) : (
                        <Cloud className="w-3.5 h-3.5" />
                      )}
                      {cloudUser ? 'Sync Score Now' : 'Sync Score / Sign In'}
                    </button>
                  </div>
                </div>

                {/* CARD 4: OWNER'S MANUAL, EXPANSION & DYNASTY SAVE VAULT */}
                <div className="p-5 rounded-2xl bg-[#0e1524] border border-indigo-500/40 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 font-mono text-[11px] font-bold">
                        04 · MANUAL, EXPANSION &amp; SAVE VAULT
                      </span>
                      <BookOpen className="w-5 h-5 text-amber-400" />
                    </div>

                    {/* Prominent Owner's Manual + Quick-Start Tour Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="open-owners-manual-btn"
                        onClick={() => onOpenOwnersManual?.()}
                        className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition shadow"
                      >
                        <BookOpen className="w-4 h-4" />
                        📖 Owner&apos;s Manual &amp; CBA
                      </button>
                      <button
                        type="button"
                        data-testid="home-start-tour-btn"
                        onClick={() => onStartQuickStartTour?.()}
                        className="px-3.5 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <GraduationCap className="w-4 h-4" />
                        🎓 3-Step Quick-Start Tour
                      </button>
                    </div>

                    {/* 33rd/34th Expansion Franchise Launch Button (Preserves Probe G testid) */}
                    <button
                      type="button"
                      data-testid="title-btn-expansion"
                      onClick={() => {
                        onClose();
                        onLaunchExpansionCareer();
                      }}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#0a1222] hover:bg-[#132038] border border-cyan-500/35 text-left flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <span className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-200">
                        <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
                        🏗️ Launch 33rd / 34th Expansion Franchise (24 Cities)
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    </button>
                  </div>

                  {/* Save Backup (.JSON) & URL Mod Importer (Preserves Probe G testid) */}
                  <div
                    data-testid="title-btn-load-json"
                    className="space-y-2 pt-2.5 border-t border-slate-800/80"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
                        DYNASTY SAVE BACKUP (.JSON) &amp; COMMUNITY MODS
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            onImportJsonFile(file);
                            onClose();
                          }
                          e.target.value = '';
                        }}
                      />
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
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Save (.JSON)
                      </button>
                      {onImportCustomLeagueFile && (
                        <button
                          type="button"
                          data-testid="title-import-custom-league-btn"
                          onClick={() => customLeagueFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-amber-300" />
                          Import Custom League (.json)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowImportDrawer((prev) => !prev)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-cyan-400" />
                        {showImportDrawer ? 'Hide URL Importer' : 'Import URL Mod'}
                      </button>
                    </div>

                    {showImportDrawer && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="url"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com/custom-league-mod.json"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#060911] border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                        <button
                          type="button"
                          onClick={handleLoadUrlClick}
                          disabled={urlLoading || !urlInput.trim()}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-[#060911] font-mono text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {urlLoading ? 'Loading...' : 'Load URL'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ================================================================
               3-STEP OWNER RPG CHARACTER CREATOR & BACKSTORY WIZARD
               ================================================================ */
            <div data-testid="owner-creator-wizard" className="space-y-5">
              {/* Stepper Header */}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { step: 1 as const, label: 'Step 1 · Owner Identity & Franchise', icon: User },
                    { step: 2 as const, label: 'Step 2 · Billionaire Backstory', icon: Crown },
                    { step: 3 as const, label: 'Step 3 · Timeline & Podium Promise', icon: Rocket },
                  ] as const
                ).map((s) => {
                  const Icon = s.icon;
                  const active = wizardStep === s.step;
                  const done = wizardStep > s.step;
                  return (
                    <button
                      key={s.step}
                      type="button"
                      data-testid={`owner-creator-step-${s.step}`}
                      onClick={() => setWizardStep(s.step)}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-white shadow-md'
                          : done
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                          : 'bg-[#0e1524] border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-amber-400' : 'text-slate-500'
                          }`}
                        />
                      )}
                      <span className="font-mono text-xs font-bold truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* STEP 1: OWNER IDENTITY, COMIC-NOIR PORTRAIT & 32-TEAM FRANCHISE GRID */}
              {wizardStep === 1 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Owner Name & Portrait Picker */}
                    <div className="lg:col-span-5 bg-[#0e1524] border border-slate-800 rounded-2xl p-4 space-y-4">
                      <div>
                        <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                          Executive Owner Name
                        </label>
                        <input
                          type="text"
                          data-testid="owner-creator-name-input"
                          value={ownerName}
                          onChange={(e) => setOwnerName(e.target.value)}
                          maxLength={32}
                          placeholder="Enter your billionaire owner name..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#060911] border border-slate-700 focus:border-amber-400 text-white font-mono text-sm font-bold focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-2">
                          Select Comic-Noir Executive Portrait Style (4 Presets)
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {OWNER_PORTRAIT_STYLES.map((style) => {
                            const selected = portraitStyleId === style.id;
                            return (
                              <button
                                key={style.id}
                                type="button"
                                data-testid={`owner-portrait-card-${style.id}`}
                                onClick={() => setPortraitStyleId(style.id)}
                                className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                                  selected
                                    ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                                    : 'bg-[#080d17] border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                <div className="flex justify-center mb-1.5">
                                  <NoirPortraitCard
                                    name={ownerName.trim() || 'Marcus Vance'}
                                    roleLabel="PRINCIPAL OWNER"
                                    entityType="RIVAL_OWNER"
                                    teamColor={style.teamColor}
                                    accentColor={style.accentColor}
                                    archetypeLabel={style.archetypeLabel}
                                    moodOrStatus={style.moodOrStatus}
                                    teamAbbr={selectedTeam.abbr}
                                    size="sm"
                                  />
                                </div>
                                <div className="text-[11px] font-bold text-white leading-tight">
                                  {style.label}
                                </div>
                                <div className="text-[9px] text-slate-400 mt-0.5 leading-snug">
                                  {style.subtitle}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 32-Team Franchise Selection Grid */}
                    <div className="lg:col-span-7 bg-[#0e1524] border border-slate-800 rounded-2xl p-4 flex flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                            Select Controlled Franchise (32-Team League)
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Selected:{' '}
                            <strong className="text-white">
                              {selectedTeam.city} {selectedTeam.name}
                            </strong>{' '}
                            ({selectedTeam.div} · {selectedTeam.market} Market)
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {onImportCustomLeagueFile && (
                            <>
                              <input
                                ref={customLeagueFileInputRef}
                                type="file"
                                accept=".json,application/json"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    onImportCustomLeagueFile(file);
                                  }
                                  e.target.value = '';
                                }}
                              />
                              <button
                                type="button"
                                data-testid="new-franchise-import-custom-league-btn"
                                onClick={() => customLeagueFileInputRef.current?.click()}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200 font-mono text-[10px] font-bold flex items-center gap-1 cursor-pointer transition"
                              >
                                <Upload className="w-3 h-3 text-amber-300" />
                                Import Custom League (.json)
                              </button>
                            </>
                          )}
                          {divisions.slice(0, 5).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setTeamDivFilter(d)}
                              className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer ${
                                teamDivFilter === d
                                  ? 'bg-emerald-500 text-[#060911]'
                                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        data-testid="owner-creator-team-grid"
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto max-h-[370px] pr-1"
                      >
                        {filteredOwners.map((team) => {
                          const isSel = team.id === selectedTeamId;
                          const estCash = computeTeamStartingCashM(team.market);
                          const teamOrg = state.allTeamsLeagueRosters?.[team.id];
                          const liveCapSpace =
                            typeof team.capSpaceM === 'number'
                              ? team.capSpaceM
                              : team.market === 'Mega'
                              ? 24.5
                              : team.market === 'Large'
                              ? 31.2
                              : team.market === 'Medium'
                              ? 38.4
                              : 44.8;
                          const blueprintLabel =
                            teamOrg?.blueprintTitle || team.blueprintTitle || 'Balanced Contender';
                          const bizBlueprintLabel =
                            teamOrg?.businessBlueprintTitle ||
                            team.businessBlueprintTitle ||
                            'Historic Football Cathedral';
                          const stadiumCond = teamOrg?.stadium?.condition ?? 75;
                          const hqTier = teamOrg?.practiceFacility?.tier ?? 2;
                          const creditRating = teamOrg?.creditDesk?.creditRating || 'AA';
                          const teamOvr = team.ovr || Math.round((team.off + team.def) / 2);
                          return (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => setSelectedTeamId(team.id)}
                              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                isSel
                                  ? 'bg-emerald-500/15 border-emerald-400 shadow-md'
                                  : 'bg-[#080d17] border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <TeamHeraldryCrestSvg
                                    abbr={team.abbr}
                                    teamName={`${team.city} ${team.name}`}
                                    primaryColor={team.color || '#1e40af'}
                                    size={28}
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate">
                                      {team.city} {team.name}
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400">
                                      {team.div} ·{' '}
                                      <span className="text-amber-300">{team.market}</span>
                                    </div>
                                  </div>
                                </div>
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] font-bold text-cyan-300 shrink-0">
                                  OVR {teamOvr}
                                </span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/35 font-mono text-[9px] font-bold text-indigo-300 truncate max-w-full">
                                  {blueprintLabel}
                                </span>
                                <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 font-mono text-[9px] font-bold text-amber-300 truncate max-w-full">
                                  {bizBlueprintLabel}
                                </span>
                              </div>
                              <div className="grid grid-cols-4 gap-1 mt-1.5 pt-1.5 border-t border-slate-800/70 font-mono text-[10px]">
                                <div>
                                  <span className="text-slate-500 block">CAP</span>
                                  <span
                                    className={`font-bold ${
                                      liveCapSpace >= 0 ? 'text-emerald-300' : 'text-rose-400'
                                    }`}
                                  >
                                    {liveCapSpace >= 0 ? '+' : ''}${liveCapSpace.toFixed(0)}M
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block">CASH</span>
                                  <span className="text-white font-bold">${estCash}M</span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block">STAD / HQ</span>
                                  <span className="text-cyan-300 font-bold">
                                    {stadiumCond}% · T{hqTier}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block">CREDIT</span>
                                  <span
                                    className={`font-bold ${
                                      creditRating === 'AAA'
                                        ? 'text-emerald-300'
                                        : creditRating === 'AA'
                                        ? 'text-cyan-300'
                                        : creditRating === 'BBB'
                                        ? 'text-amber-300'
                                        : 'text-rose-400'
                                    }`}
                                  >
                                    {creditRating}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: SELECT OWNER BILLIONAIRE BACKSTORY ARCHETYPE */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-black text-white">
                        Choose Your Billionaire Origin Story &amp; Permanent RPG Modifiers
                      </h2>
                      <p className="text-xs text-slate-400">
                        Each backstory permanently alters your starting liquid cash, Boardroom
                        coalition, Wall Street Credit APR, C-Suite talent, and Forbes enterprise
                        valuation multiple.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {OWNER_BACKSTORY_ARCHETYPES.map((arch) => {
                      const selected = archetypeId === arch.id;
                      return (
                        <button
                          key={arch.id}
                          type="button"
                          data-testid={`owner-archetype-card-${arch.id}`}
                          onClick={() => setArchetypeId(arch.id)}
                          className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between gap-3 cursor-pointer ${
                            selected
                              ? `bg-[#121c30] ${arch.accentBorder} ring-2 ring-amber-400/50 shadow-xl`
                              : 'bg-[#0e1524] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${arch.badgeClass}`}
                              >
                                {arch.code}
                              </span>
                              {selected && (
                                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400 text-amber-300 font-mono text-[10px] font-bold">
                                  SELECTED
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-black text-white">{arch.title}</h3>
                            <p className="text-xs text-slate-400 italic">&ldquo;{arch.tagline}&rdquo;</p>
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-800/80">
                            <div className="space-y-1">
                              {arch.strengths.map((s, idx) => (
                                <div
                                  key={idx}
                                  className="text-xs font-mono text-emerald-300 flex items-start gap-1.5"
                                >
                                  <span className="text-emerald-400 font-black">+</span>
                                  <span>{s}</span>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-1 pt-1">
                              {arch.tradeoffs.map((t, idx) => (
                                <div
                                  key={idx}
                                  className="text-xs font-mono text-rose-300 flex items-start gap-1.5"
                                >
                                  <span className="text-rose-400 font-black">−</span>
                                  <span>{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3: TIMELINE & INAUGURAL PRESS CONFERENCE PROMISE */}
              {wizardStep === 3 && (
                <div className="space-y-5">
                  {/* Starting Point Selector */}
                  <div className="bg-[#0e1524] border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                      1. Select 2026 Campaign Entry Timeline
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-testid="owner-start-mode-feb"
                        onClick={() => setStartMode('FEBRUARY_ARCHITECT')}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                          startMode === 'FEBRUARY_ARCHITECT'
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-[#080d17] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            RECOMMENDED · FULL ARCHITECT
                          </span>
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="text-sm font-black text-white">
                          February Offseason (Combine, Free Agency &amp; Draft)
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Start at Offseason Stage 1 with 43/90 active roster, 10 expiring stars to
                          re-sign or Franchise Tag, +$18M early liquidity, Combine scouting, and the
                          full 7-Round Draft.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-testid="owner-start-mode-aug"
                        onClick={() => setStartMode('AUGUST_FIELD_GENERAL')}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                          startMode === 'AUGUST_FIELD_GENERAL'
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#080d17] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            INSTANT KICKOFF · FIELD GENERAL
                          </span>
                          <Shield className="w-4 h-4 text-amber-400" />
                        </div>
                        <div className="text-sm font-black text-white">
                          August Preseason (Training Camp Battles &amp; Week 1)
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Jump straight into Week 1 kickoff with your finalized 53-man roster,
                          Mon-Fri Practice Planner, Luxury Box Gamecast Live, and live Week 1–18
                          standings race.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Inaugural Press Conference Podium Promise */}
                  <div className="bg-[#0e1524] border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                      2. Make Your Inaugural Owner Podium Promise (Recorded on Owner Promises Ledger)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {OWNER_INAUGURAL_PROMISES.map((p) => {
                        const selected = inauguralPromiseId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            data-testid={`owner-promise-card-${p.id}`}
                            onClick={() => setInauguralPromiseId(p.id)}
                            className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between gap-2.5 cursor-pointer ${
                              selected
                                ? 'bg-amber-500/15 border-amber-400 shadow-lg'
                                : 'bg-[#080d17] border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div>
                              <div className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                                {p.subtitle}
                              </div>
                              <div className="text-sm font-black text-white mt-0.5">{p.title}</div>
                              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                                {p.directiveSummary}
                              </p>
                            </div>
                            <div className="pt-2 border-t border-slate-800/80 space-y-1 font-mono text-[10px]">
                              <div className="text-emerald-300">REWARD: {p.rewardNote}</div>
                              <div className="text-rose-300">RISK: {p.breachPenaltyNote}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Universe Roster Generation Mode (Update 3.4) */}
                  <div className="bg-[#0e1524] border border-cyan-500/35 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                        3. 32-Team Procedural Universe Roster Generation Mode (0 Cloned Rosters)
                      </div>
                      {onRerollAll32TeamRosters && (
                        <button
                          type="button"
                          data-testid="owner-creator-reroll-universe-btn"
                          onClick={() => {
                            const freshSeed = generateFreshUniverseSeed();
                            setUniverseSeed(freshSeed);
                            onRerollAll32TeamRosters('FRESH_RANDOMIZED', freshSeed);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-mono text-[10px] font-bold cursor-pointer transition"
                        >
                          🔄 Re-Roll / Randomize All 32 Team Rosters Now
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-testid="owner-universe-mode-fresh"
                        onClick={() => setUniverseMode('FRESH_RANDOMIZED')}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          universeMode === 'FRESH_RANDOMIZED'
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-[#080d17] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-black text-white">
                          🎲 Fresh Randomized Universe (Default)
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          100% unique names, physicals, ratings, personalities &amp; 35-man coaching staffs across all 32 teams every single new career.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-testid="owner-universe-mode-canonical"
                        onClick={() => setUniverseMode('CANONICAL_SEEDED')}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          universeMode === 'CANONICAL_SEEDED'
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#080d17] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-black text-white">
                          🏛️ Canonical 32-Team Seeded Universe
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Unique roster &amp; blueprint per team, deterministically reproducible across careers from your custom Universe Seed.
                        </p>
                      </button>
                    </div>
                    {universeMode === 'CANONICAL_SEEDED' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-mono text-amber-300 font-bold">
                          UNIVERSE SEED:
                        </span>
                        <input
                          type="text"
                          value={universeSeed}
                          onChange={(e) => setUniverseSeed(e.target.value)}
                          placeholder={CANONICAL_DEFAULT_UNIVERSE_SEED}
                          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#060911] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => setUniverseSeed(generateFreshUniverseSeed())}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono font-bold text-slate-200 cursor-pointer"
                        >
                          New Seed
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 4. Select Chief of Staff / Executive Assistant (Update 3.8) */}
                  <ExecutiveAssistantPersonaSelectorCard
                    selectedPersonaId={assistantPersonaId}
                    onSelectPersona={setAssistantPersonaId}
                    teamAbbr={selectedTeam.abbr}
                    universeSeed={universeSeed}
                    universeMode={universeMode}
                    compact
                  />

                  {/* Final Executive Launch Dossier Bar */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0c1629] via-[#101e36] to-[#0b1526] border border-amber-400/50 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <NoirPortraitCard
                        name={ownerName.trim() || 'Marcus Vance'}
                        roleLabel="PRINCIPAL OWNER"
                        entityType="RIVAL_OWNER"
                        teamColor={activePortraitMeta.teamColor}
                        accentColor={activePortraitMeta.accentColor}
                        archetypeLabel={activeArchetypeMeta.title}
                        moodOrStatus={activePortraitMeta.moodOrStatus}
                        teamAbbr={selectedTeam.abbr}
                        size="sm"
                      />
                      <div className="font-mono text-xs space-y-1">
                        <div className="text-white font-black text-sm">
                          {ownerName.trim() || 'Marcus Vance'} — {selectedTeam.city}{' '}
                          {selectedTeam.name}
                        </div>
                        <div className="text-cyan-300">{activeArchetypeMeta.title}</div>
                        <div className="text-amber-300">
                          Podium Directive: {activePromiseMeta.title}
                        </div>
                        <div className="text-emerald-300">
                          Starting Liquidity: ${computeTeamStartingCashM(selectedTeam.market)}M ·{' '}
                          {startMode === 'FEBRUARY_ARCHITECT'
                            ? 'Feb Offseason (43/90 Active)'
                            : 'Aug Week 1 (53/53 Active)'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid="owner-creator-launch-btn"
                      onClick={handleConfirmLaunch}
                      className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 hover:brightness-110 text-[#060911] font-mono font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer"
                    >
                      <Rocket className="w-4 h-4" />
                      Launch Dynasty Career
                    </button>
                  </div>
                </div>
              )}

              {/* Wizard Footer Navigation */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 1) {
                      setViewMode('MAIN_MENU');
                    } else {
                      setWizardStep((wizardStep - 1) as 1 | 2);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {wizardStep === 1 ? 'Back to Main Menu' : `Back to Step ${wizardStep - 1}`}
                </button>

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    data-testid="owner-creator-next-btn"
                    onClick={() => setWizardStep((wizardStep + 1) as 2 | 3)}
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    Continue to Step {wizardStep + 1}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmLaunch}
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    Sign Acquisition &amp; Launch
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* CLEAN RETAIL COPYRIGHT FOOTER (5-CLICK SECRET DEVELOPER VAULT TRIGGER ON © Terminal Software) */}
        <div
          data-testid="terminal-mogul-engine-footer-badge"
          data-engine-name={TERMINAL_MOGUL_ENGINE_MANIFEST.engineName}
          data-engine-version={TERMINAL_MOGUL_ENGINE_MANIFEST.engineVersion}
          className="relative z-10 shrink-0 px-5 py-2.5 bg-[#060911]/92 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400"
        >
          <span className="text-slate-500">terminalsoftware.online</span>
          <button
            type="button"
            data-testid="home-version-secret-trigger"
            onClick={handleVersionBadgeSecretClick}
            className="text-[11px] text-slate-400 hover:text-amber-300 transition cursor-pointer"
            title="© Terminal Software"
          >
            © Terminal Software
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
