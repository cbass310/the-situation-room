import { useEffect, useState } from 'react';
import { Landmark, Map as MapIcon, Shield, Skull } from 'lucide-react';
import {
  loadFromStore,
  parseSaveEnvelope,
  resolveDefaultKeyValueStore,
  saveToStore,
  serializeSaveEnvelope,
} from './core';
import {
  ALL_DEFENSE_EVENTS,
  SAVE_STORAGE_KEY,
  SITUATION_ROOM_APP_ID,
  SITUATION_ROOM_SCHEMA_VERSION,
  acknowledgeElectionTransition,
  advanceDefenseWeek,
  answerConfirmationQuestion,
  applyDilemmaDecision,
  applyERingChoice,
  createInitialDefenseState,
  drawERingEncounter,
  enterActiveCommandFromHearing,
  executeMilitaryOperation,
  finalizeLegacyReport,
  getERingMovesLeft,
  lobbyCongressForAumf,
  lobbyStakeholder,
  redeployBranch,
  resolveConstitutionalEndgame,
  upgradeBranchTech,
  type DefenseGameState,
  type ERingEncounter,
  type MilitaryBranchId,
  type OperationProposal,
  type OperationTypeId,
  type PotusArchetypeId,
  type RegionId,
  type StakeholderId,
  type SyndicateId,
} from './domain/defense';
import { TopTelemetryBar } from './ui/TopTelemetryBar';
import { LeftIntelligencePanel } from './ui/LeftIntelligencePanel';
import { GlobalThreatMapCanvas } from './ui/GlobalThreatMapCanvas';
import { RightBranchDeck } from './ui/RightBranchDeck';
import { ClassifiedCableTicker } from './ui/ClassifiedCableTicker';
import {
  ConfirmationHearingScreen,
  TitleScreen,
} from './ui/TitleAndHearingScreens';
import {
  ConstitutionalEndgameModal,
  DilemmaModal,
  ElectionModal,
  LegacyReportScreen,
  LiveOpsModal,
  OperationPitchModal,
  SaveLoadModal,
} from './ui/CommandModals';
import {
  DossierInspectorModal,
  type InspectorTarget,
} from './ui/DossierInspectorModal';
import {
  SettingsModal,
  type AppSettings,
  type TickerSpeed,
} from './ui/SettingsModal';
import { FieldManualModal } from './ui/FieldManualModal';
import { ERingModal } from './ui/ERingModal';
import { playWarRoomSfx } from './ui/audioSfx';

type MobileTab = 'MAP' | 'DOSSIERS' | 'BRANCHES' | 'WASHINGTON';

const kvStore = resolveDefaultKeyValueStore();
const SETTINGS_STORAGE_KEY = 'situation_room_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  tickerSpeed: 'normal',
  sfxEnabled: true,
};

function loadSettings(): AppSettings {
  try {
    const raw = kvStore.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      tickerSpeed:
        parsed.tickerSpeed === 'slow' || parsed.tickerSpeed === 'fast'
          ? parsed.tickerSpeed
          : 'normal',
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadPersistedCampaign(): DefenseGameState | null {
  const res = loadFromStore<DefenseGameState>(
    kvStore,
    SAVE_STORAGE_KEY,
    SITUATION_ROOM_APP_ID,
    SITUATION_ROOM_SCHEMA_VERSION
  );
  return res.ok && res.envelope ? res.envelope.payload : null;
}

const TICKER_DURATION_BY_SPEED: Record<TickerSpeed, string> = {
  slow: '180s',
  normal: '110s',
  fast: '55s',
};

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [state, setState] = useState<DefenseGameState>(() => {
    const saved = loadPersistedCampaign();
    if (saved) return saved;
    return {
      ...createInitialDefenseState(),
      careerPhase: 'TITLE',
    };
  });

  const [hasSavedCampaign, setHasSavedCampaign] = useState<boolean>(() =>
    Boolean(loadPersistedCampaign())
  );
  const [selectedRegionId, setSelectedRegionId] = useState<RegionId>('RED_SEA');
  const [leftPanelMode, setLeftPanelMode] = useState<'DOSSIERS' | 'WASHINGTON'>('DOSSIERS');
  const [mobileTab, setMobileTab] = useState<MobileTab>('MAP');

  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget | null>(null);
  const [pitchModal, setPitchModal] = useState<{
    open: boolean;
    regionId: RegionId;
    opType?: OperationTypeId;
    syndicateId?: SyndicateId;
  }>({ open: false, regionId: 'RED_SEA' });
  const [showLiveOpModal, setShowLiveOpModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showFieldManual, setShowFieldManual] = useState(false);
  const [activeERing, setActiveERing] = useState<ERingEncounter | null>(null);
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  // Sync theme attribute & CSS ticker speed + persist settings
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.style.setProperty(
      '--ticker-duration',
      TICKER_DURATION_BY_SPEED[settings.tickerSpeed]
    );
    try {
      kvStore.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Auto-persist active campaign state whenever meaningful progress happens
  useEffect(() => {
    if (state.careerPhase === 'TITLE') return;
    const saved = saveToStore(
      kvStore,
      SAVE_STORAGE_KEY,
      SITUATION_ROOM_APP_ID,
      SITUATION_ROOM_SCHEMA_VERSION,
      state
    );
    if (saved.ok) {
      setHasSavedCampaign(true);
    }
  }, [state]);

  // Clear transient toast banner automatically
  useEffect(() => {
    if (!toastBanner) return;
    const timer = window.setTimeout(() => setToastBanner(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toastBanner]);

  const handleToggleTheme = () => {
    playWarRoomSfx('click', settings.sfxEnabled);
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleGoHome = () => {
    playWarRoomSfx('click', settings.sfxEnabled);
    saveToStore(
      kvStore,
      SAVE_STORAGE_KEY,
      SITUATION_ROOM_APP_ID,
      SITUATION_ROOM_SCHEMA_VERSION,
      state
    );
    setHasSavedCampaign(true);
    setState((prev) => ({ ...prev, careerPhase: 'TITLE' }));
  };

  const handleResetCareer = () => {
    playWarRoomSfx('alert', settings.sfxEnabled);
    kvStore.removeItem(SAVE_STORAGE_KEY);
    setHasSavedCampaign(false);
    setInspectorTarget(null);
    setState({
      ...createInitialDefenseState(),
      careerPhase: 'TITLE',
    });
    setToastBanner('Career reset. Ready for new confirmation.');
  };

  const handleStartNew = (secDefName: string, archetype: PotusArchetypeId) => {
    playWarRoomSfx('confirm', settings.sfxEnabled);
    const fresh = createInitialDefenseState({
      secDefName,
      potusArchetype: archetype,
      seed: (Date.now() & 0xffffffff) >>> 0,
    });
    setState(fresh);
  };

  const handleResumeSaved = () => {
    playWarRoomSfx('confirm', settings.sfxEnabled);
    const loaded = loadPersistedCampaign();
    if (loaded) {
      setState(loaded);
      setToastBanner('Restored saved Situation Room campaign.');
    }
  };

  const handleSaveLocal = () => {
    const res = saveToStore(
      kvStore,
      SAVE_STORAGE_KEY,
      SITUATION_ROOM_APP_ID,
      SITUATION_ROOM_SCHEMA_VERSION,
      state
    );
    if (res.ok) {
      setHasSavedCampaign(true);
      setToastBanner('Campaign saved to localStorage.');
    }
  };

  const handleLoadLocal = () => {
    const loaded = loadPersistedCampaign();
    if (loaded) {
      setState(loaded);
      setToastBanner('Loaded campaign from localStorage.');
    } else {
      setToastBanner('No saved campaign found in localStorage.');
    }
  };

  const handleImportJson = (raw: string): { ok: boolean; error?: string } => {
    const parsed = parseSaveEnvelope<DefenseGameState>(
      raw,
      SITUATION_ROOM_APP_ID,
      SITUATION_ROOM_SCHEMA_VERSION
    );
    if (!parsed.ok || !parsed.envelope) {
      return { ok: false, error: parsed.error };
    }
    setState(parsed.envelope.payload);
    setHasSavedCampaign(true);
    setToastBanner('Imported JSON campaign snapshot.');
    return { ok: true };
  };

  const handleAdvanceWeek = () => {
    playWarRoomSfx('tick', settings.sfxEnabled);
    setState((prev) => advanceDefenseWeek(prev, ALL_DEFENSE_EVENTS));
  };

  const handleUpgradeBranch = (branchId: MilitaryBranchId) => {
    const res = upgradeBranchTech(state, branchId);
    if (res.ok) {
      playWarRoomSfx('confirm', settings.sfxEnabled);
      setState(res.nextState);
      setToastBanner(
        `${state.branches[branchId].shortName} modernized to Tech Level ${res.nextState.branches[branchId].techLevel}.`
      );
    } else if (res.reason) {
      playWarRoomSfx('alert', settings.sfxEnabled);
      setToastBanner(res.reason);
    }
  };

  const handleRedeployBranch = (branchId: MilitaryBranchId, regionId: RegionId | null) => {
    playWarRoomSfx('click', settings.sfxEnabled);
    setState((prev) => redeployBranch(prev, branchId, regionId));
  };

  const handleLobbyStakeholder = (stakeholderId: StakeholderId) => {
    const res = lobbyStakeholder(state, stakeholderId);
    if (res.ok) {
      playWarRoomSfx('confirm', settings.sfxEnabled);
      setState(res.nextState);
    } else {
      playWarRoomSfx('alert', settings.sfxEnabled);
    }
    setToastBanner(res.message);
  };

  const handleWalkERing = () => {
    if (getERingMovesLeft(state) <= 0) {
      setToastBanner('All 3 weekly E-Ring encounters complete. Advance week to reset.');
      return;
    }
    playWarRoomSfx('click', settings.sfxEnabled);
    setActiveERing(drawERingEncounter(state));
  };

  const handleResolveERing = (choiceId: string) => {
    if (!activeERing) return;
    playWarRoomSfx('confirm', settings.sfxEnabled);
    const res = applyERingChoice(state, activeERing, choiceId);
    setState(res.nextState);
    setActiveERing(null);
    setToastBanner(`E-Ring: ${res.receipt}`);
  };

  const handleOpenProposeOp = (branchId?: MilitaryBranchId) => {
    playWarRoomSfx('click', settings.sfxEnabled);
    const opByBranch: Record<MilitaryBranchId, OperationTypeId> = {
      SPACE_FORCE: 'SPACE_RECON',
      AIR_FORCE: 'PRECISION_AIRSTRIKE',
      NAVY: 'CARRIER_BLOCKADE',
      MARINES: 'HVT_RAID',
      ARMY: 'ARMY_STABILIZATION',
    };
    setPitchModal({
      open: true,
      regionId: selectedRegionId,
      opType: branchId ? opByBranch[branchId] : 'SPACE_RECON',
    });
  };

  const handleTargetSyndicate = (syndicateId: SyndicateId, regionId: RegionId) => {
    playWarRoomSfx('click', settings.sfxEnabled);
    setSelectedRegionId(regionId);
    setPitchModal({
      open: true,
      regionId,
      syndicateId,
      opType:
        state.syndicates[syndicateId].intelPct < 50 ? 'SPACE_RECON' : 'PRECISION_AIRSTRIKE',
    });
  };

  const handleLaunchOp = (proposal: OperationProposal, requestAumf: boolean) => {
    const res = executeMilitaryOperation(state, proposal, requestAumf);
    setState(res.nextState);
    setPitchModal((prev) => ({ ...prev, open: false }));
    if (res.record) {
      playWarRoomSfx('confirm', settings.sfxEnabled);
      setShowLiveOpModal(true);
    } else if (res.error) {
      playWarRoomSfx('alert', settings.sfxEnabled);
      setToastBanner(res.error);
    }
  };

  const handleLobbyAumf = () => {
    const res = lobbyCongressForAumf(state);
    playWarRoomSfx(res.passed ? 'confirm' : 'alert', settings.sfxEnabled);
    setState(res.nextState);
    setToastBanner(res.message);
  };

  // Phase Screens
  if (state.careerPhase === 'TITLE') {
    return (
      <>
        <TitleScreen
          hasSavedCampaign={hasSavedCampaign}
          onStartNew={handleStartNew}
          onResumeSaved={handleResumeSaved}
          onOpenImportModal={() => setShowSaveModal(true)}
        />
        {showSaveModal && (
          <SaveLoadModal
            exportedJson={serializeSaveEnvelope(
              SITUATION_ROOM_APP_ID,
              SITUATION_ROOM_SCHEMA_VERSION,
              state
            )}
            onSaveLocal={handleSaveLocal}
            onLoadLocal={handleLoadLocal}
            onImportJson={handleImportJson}
            onClose={() => setShowSaveModal(false)}
          />
        )}
      </>
    );
  }

  if (state.careerPhase === 'CONFIRMATION_HEARING') {
    return (
      <ConfirmationHearingScreen
        state={state}
        onAnswer={(optId) => {
          playWarRoomSfx('click', settings.sfxEnabled);
          setState((prev) => answerConfirmationQuestion(prev, optId));
        }}
        onTakeOath={() => {
          playWarRoomSfx('confirm', settings.sfxEnabled);
          setState((prev) => enterActiveCommandFromHearing(prev));
        }}
      />
    );
  }

  if (state.careerPhase === 'LEGACY_REPORT') {
    return (
      <LegacyReportScreen
        state={state}
        onStartFresh={() =>
          setState({
            ...createInitialDefenseState(),
            careerPhase: 'TITLE',
          })
        }
      />
    );
  }

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#0A0C10] text-slate-100">
      {/* ZONE 1: TOP TELEMETRY BAR (Dynamic DoD/DoW + DEFCON glow + Utility Bar) */}
      <TopTelemetryBar
        state={state}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onGoHome={handleGoHome}
        onOpenFieldManual={() => {
          playWarRoomSfx('click', settings.sfxEnabled);
          setShowFieldManual(true);
        }}
        onOpenSettings={() => setShowSettingsModal(true)}
        onAdvanceWeek={handleAdvanceWeek}
        onInspectSystemPill={(id) => {
          playWarRoomSfx('click', settings.sfxEnabled);
          setInspectorTarget({ kind: 'SYSTEM', id });
        }}
        onRetire={() => setState((prev) => finalizeLegacyReport(prev, 'HONORABLE_RETIREMENT'))}
      />

      {/* Transient Receipt / Status Banner */}
      {(toastBanner || state.lastDilemmaReceipt) && (
        <div className="shrink-0 px-3 py-1.5 border-b border-[#232B3A] bg-[#11151D] flex items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-[#33FF66] truncate">
            {toastBanner
              ? `// ${toastBanner}`
              : `// ${state.lastDilemmaReceipt?.title}: ${state.lastDilemmaReceipt?.summary}`}
          </span>
          {state.lastDilemmaReceipt && !toastBanner && (
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, lastDilemmaReceipt: null }))}
              className="text-slate-500 hover:text-slate-200 text-[10px] shrink-0 cursor-pointer"
            >
              DISMISS
            </button>
          )}
        </div>
      )}

      {/* DESKTOP 4-ZONE COMMAND DECK (>= 900px: 25% Left / 50% Center / 25% Right) */}
      <main className="hidden min-[900px]:grid flex-1 min-h-0 grid-cols-12 overflow-hidden">
        <div className="col-span-3 min-h-0 overflow-hidden">
          <LeftIntelligencePanel
            state={state}
            mode={leftPanelMode}
            onChangeMode={setLeftPanelMode}
            onTargetSyndicate={handleTargetSyndicate}
            onInspectSyndicate={(id) => setInspectorTarget({ kind: 'SYNDICATE', id })}
            onInspectStakeholder={(id) => setInspectorTarget({ kind: 'STAKEHOLDER', id })}
          />
        </div>

        <div className="col-span-6 min-h-0 overflow-hidden">
          <GlobalThreatMapCanvas
            state={state}
            selectedRegionId={selectedRegionId}
            theme={settings.theme}
            onSelectRegion={setSelectedRegionId}
            onInspectRegion={(id) => setInspectorTarget({ kind: 'THEATER', id })}
            onInspectSyndicate={(id) => setInspectorTarget({ kind: 'SYNDICATE', id })}
            onInspectBranch={(id) => setInspectorTarget({ kind: 'BRANCH', id })}
            onInspectPentagon={() => setInspectorTarget({ kind: 'SYSTEM', id: 'BUDGET' })}
            onProposeOpForRegion={(regId) => {
              setSelectedRegionId(regId);
              setPitchModal({ open: true, regionId: regId, opType: 'SPACE_RECON' });
            }}
          />
        </div>

        <div className="col-span-3 min-h-0 overflow-hidden">
          <RightBranchDeck
            state={state}
            selectedRegionId={selectedRegionId}
            eRingMovesLeft={getERingMovesLeft(state)}
            onWalkERing={handleWalkERing}
            onUpgradeBranch={handleUpgradeBranch}
            onRedeployBranch={handleRedeployBranch}
            onOpenProposeOp={handleOpenProposeOp}
            onInspectBranch={(id) => setInspectorTarget({ kind: 'BRANCH', id })}
          />
        </div>
      </main>

      {/* MOBILE PWA SINGLE-PANE VIEW (< 900px) */}
      <main className="flex min-[900px]:hidden flex-1 min-h-0 flex-col overflow-hidden">
        {mobileTab === 'MAP' && (
          <GlobalThreatMapCanvas
            state={state}
            selectedRegionId={selectedRegionId}
            theme={settings.theme}
            onSelectRegion={setSelectedRegionId}
            onInspectRegion={(id) => setInspectorTarget({ kind: 'THEATER', id })}
            onInspectSyndicate={(id) => setInspectorTarget({ kind: 'SYNDICATE', id })}
            onInspectBranch={(id) => setInspectorTarget({ kind: 'BRANCH', id })}
            onInspectPentagon={() => setInspectorTarget({ kind: 'SYSTEM', id: 'BUDGET' })}
            onProposeOpForRegion={(regId) => {
              setSelectedRegionId(regId);
              setPitchModal({ open: true, regionId: regId, opType: 'SPACE_RECON' });
            }}
          />
        )}
        {mobileTab === 'DOSSIERS' && (
          <LeftIntelligencePanel
            state={state}
            mode="DOSSIERS"
            onChangeMode={setLeftPanelMode}
            hideToggle
            onTargetSyndicate={handleTargetSyndicate}
            onInspectSyndicate={(id) => setInspectorTarget({ kind: 'SYNDICATE', id })}
            onInspectStakeholder={(id) => setInspectorTarget({ kind: 'STAKEHOLDER', id })}
          />
        )}
        {mobileTab === 'BRANCHES' && (
          <RightBranchDeck
            state={state}
            selectedRegionId={selectedRegionId}
            eRingMovesLeft={getERingMovesLeft(state)}
            onWalkERing={handleWalkERing}
            onUpgradeBranch={handleUpgradeBranch}
            onRedeployBranch={handleRedeployBranch}
            onOpenProposeOp={handleOpenProposeOp}
            onInspectBranch={(id) => setInspectorTarget({ kind: 'BRANCH', id })}
          />
        )}
        {mobileTab === 'WASHINGTON' && (
          <LeftIntelligencePanel
            state={state}
            mode="WASHINGTON"
            onChangeMode={setLeftPanelMode}
            hideToggle
            onTargetSyndicate={handleTargetSyndicate}
            onInspectSyndicate={(id) => setInspectorTarget({ kind: 'SYNDICATE', id })}
            onInspectStakeholder={(id) => setInspectorTarget({ kind: 'STAKEHOLDER', id })}
          />
        )}
      </main>

      {/* BOTTOM STRIP: CLASSIFIED CABLE TICKER */}
      <ClassifiedCableTicker comms={state.comms} />

      {/* MOBILE PWA 4-TAB BOTTOM NAVIGATION (< 900px, 44px+ touch targets) */}
      <nav className="grid min-[900px]:hidden shrink-0 grid-cols-4 border-t border-[#232B3A] bg-[#0D1017] pb-[env(safe-area-inset-bottom)]">
        {(
          [
            { id: 'MAP', label: 'MAP', Icon: MapIcon },
            { id: 'DOSSIERS', label: 'DOSSIERS', Icon: Skull },
            { id: 'BRANCHES', label: 'BRANCHES', Icon: Shield },
            { id: 'WASHINGTON', label: 'WASHINGTON', Icon: Landmark },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mobileTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-bold transition cursor-pointer ${
                active
                  ? 'text-[#33FF66] bg-[#33FF66]/10 border-t-2 border-[#33FF66]'
                  : 'text-slate-400 border-t-2 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>[ {label} ]</span>
            </button>
          );
        })}
      </nav>

      {/* UNIVERSAL CLICKABLE CLASSIFIED DOSSIER INSPECTOR MODAL */}
      {inspectorTarget && (
        <DossierInspectorModal
          state={state}
          target={inspectorTarget}
          onClose={() => setInspectorTarget(null)}
          onLobbyStakeholder={handleLobbyStakeholder}
          onUpgradeBranch={handleUpgradeBranch}
          onTaskSyndicate={handleTargetSyndicate}
          onTargetTheater={(regId) => {
            setSelectedRegionId(regId);
            setPitchModal({ open: true, regionId: regId, opType: 'SPACE_RECON' });
          }}
          onLobbyAumf={handleLobbyAumf}
        />
      )}

      {/* WALK THE E-RING (3/3) HALLWAY ENCOUNTER MODAL */}
      {activeERing && (
        <ERingModal
          state={state}
          encounter={activeERing}
          movesLeft={getERingMovesLeft(state)}
          onChoose={handleResolveERing}
          onClose={() => setActiveERing(null)}
        />
      )}

      {/* SECDEF FIELD MANUAL & 3-STEP QUICK-START TOUR */}
      {showFieldManual && (
        <FieldManualModal
          state={state}
          onClose={() => setShowFieldManual(false)}
        />
      )}

      {/* SETTINGS & SAVE MANAGEMENT MODAL */}
      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          exportedJson={serializeSaveEnvelope(
            SITUATION_ROOM_APP_ID,
            SITUATION_ROOM_SCHEMA_VERSION,
            state
          )}
          onChangeSettings={setSettings}
          onSaveLocal={handleSaveLocal}
          onLoadLocal={handleLoadLocal}
          onImportJson={handleImportJson}
          onResetCareer={handleResetCareer}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* COMMAND MODALS */}
      {pitchModal.open && (
        <OperationPitchModal
          state={state}
          initialRegionId={pitchModal.regionId}
          initialOpType={pitchModal.opType}
          initialSyndicateId={pitchModal.syndicateId}
          onClose={() => setPitchModal((prev) => ({ ...prev, open: false }))}
          onLaunch={handleLaunchOp}
        />
      )}

      {showLiveOpModal && state.activeLiveOp && (
        <LiveOpsModal
          record={state.activeLiveOp}
          onClose={() => setShowLiveOpModal(false)}
        />
      )}

      {state.activeDilemma && (
        <DilemmaModal
          state={state}
          event={state.activeDilemma}
          onChoose={(choiceId) => {
            playWarRoomSfx('confirm', settings.sfxEnabled);
            setState((prev) => applyDilemmaDecision(prev, choiceId));
          }}
        />
      )}

      {state.careerPhase === 'ELECTION_TRANSITION' && state.pendingElection && (
        <ElectionModal
          state={state}
          onAcknowledge={() => setState((prev) => acknowledgeElectionTransition(prev))}
        />
      )}

      {state.careerPhase === 'CONSTITUTIONAL_ENDGAME' && state.constitutionalEndgame && (
        <ConstitutionalEndgameModal
          state={state}
          onResolve={(decision) =>
            setState((prev) => resolveConstitutionalEndgame(prev, decision))
          }
        />
      )}

      {showSaveModal && (
        <SaveLoadModal
          exportedJson={serializeSaveEnvelope(
            SITUATION_ROOM_APP_ID,
            SITUATION_ROOM_SCHEMA_VERSION,
            state
          )}
          onSaveLocal={handleSaveLocal}
          onLoadLocal={handleLoadLocal}
          onImportJson={handleImportJson}
          onClose={() => setShowSaveModal(false)}
        />
      )}
    </div>
  );
}
