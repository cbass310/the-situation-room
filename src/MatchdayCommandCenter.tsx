import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Tv,
  Crown,
  Mic,
  Trophy,
  Sparkles,
  Users,
  MessageSquare,
  CheckCircle2,
  Play,
  Building2,
  Handshake,
  DollarSign,
  Lock,
} from 'lucide-react';
import {
  BroadcastSlotId,
  GamecastCompletedOverride,
  GamecastLiveBoxSnapshot,
  LeagueState,
  PodiumSpeakerId,
  PressConferenceMoodId,
  RpgNpcTarget,
  ScheduledGame,
  SidelineTacticalReactionId,
  GamecastRedPhoneDirectiveId,
} from './types';
import {
  BROADCAST_SLOT_META,
  buildGameBoxScoreFromGamecastOverride,
  ensureExtendedGameBoxScore,
  fmtM2,
  formatCanonicalCalendarLabel,
  projectHomeAttendance,
} from './engine';
import { computeCoachAlignmentPct } from './worldRippleEngine';
import {
  GamecastLive100YardSimulatorPanel,
  PressConferencePodiumAndMediaGatekeeperPanel,
} from './SystemUpdate20Panels';
import { resolveGameFilmRecords } from './broadcastFilmEngine';
import { PlayChalkboardModal } from './PlayChalkboardModal';
import { ModalPortal } from './ModalPortal';
import { WinProbabilityChart } from './WinProbabilityChart';
import {
  buildGamecastVipRpgEvents,
  GamecastVipRpgChoice,
  GamecastVipRpgEvent,
  GamecastVipRpgEventId,
  GamecastVipRpgModal,
  resolveChiefOfStaffName,
  ScheduledMatchdayVipAlert,
  scheduleMatchdayVipSuiteAlerts,
  shouldTriggerScheduledVipAlert,
} from './gamecastVipRpg';

export type MatchdaySubTabId = 'gamecast' | 'luxury_box' | 'postgame_desk';

export type LuxuryBoxVipGuestType =
  | 'MAYOR'
  | 'SWING_COUNCIL'
  | 'RIVAL_OWNER'
  | 'SPONSOR_CEO';

export type OwnerLiveVantageId =
  | 'LUXURY_BOX'
  | 'SIDELINES'
  | 'PRESS_BOX'
  | 'TUNNEL_LOCKER';

interface MatchdayCommandCenterProps {
  state: LeagueState;
  scheduleWeekView: number;
  selectedGameId: string | null;
  onChangeWeekView: (week: number) => void;
  onSelectGameId: (gameId: string | null) => void;
  onCloseMatchdayCenter: () => void;
  onSelectSidelineReaction: (reaction: SidelineTacticalReactionId) => void;
  onSimulateNextWeekFull: (override?: GamecastCompletedOverride) => void;
  onOpenHalftimeSpectacleModal: (weekNum: number, slot: BroadcastSlotId) => void;
  onHostLuxuryBoxVipGuest: (guestType: LuxuryBoxVipGuestType) => void;
  onLockerRoomMatchdayVisit: (tone: 'PEP_TALK' | 'CALM_CONFIDENCE') => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onSelectPodiumSpeaker: (speaker: PodiumSpeakerId) => void;
  onSelectPodiumMood: (mood: PressConferenceMoodId) => void;
  onConductPressConference: () => void;
  onResolvePlayerMediaInterview: (
    requestId: string,
    decision: 'APPROVE_UNFILTERED' | 'APPROVE_PR_HANDLER' | 'DECLINE_BLACKOUT'
  ) => void;
  onExecuteRedPhoneDirective?: (directiveId: GamecastRedPhoneDirectiveId) => void;
  onGamecastSidelineMeddling?: (payload: {
    callLabel: string;
    succeeded: boolean;
    meddlingCount: number;
  }) => void;
  onSelectOwnerVantagePoint?: (vantageId: OwnerLiveVantageId, quarterKey: string) => void;
  onResolveGamecastVipRpg?: (
    event: GamecastVipRpgEvent,
    choice: GamecastVipRpgChoice,
    autoResolvedBy?: string | null
  ) => void;
  onLiveGameStatusChange?: (isLiveInProgress: boolean) => void;
}

export const MatchdayCommandCenter: React.FC<MatchdayCommandCenterProps> = ({
  state,
  scheduleWeekView,
  selectedGameId,
  onChangeWeekView,
  onSelectGameId,
  onCloseMatchdayCenter,
  onSelectSidelineReaction,
  onSimulateNextWeekFull,
  onOpenHalftimeSpectacleModal,
  onHostLuxuryBoxVipGuest,
  onLockerRoomMatchdayVisit,
  onOpenRpgModal,
  onSelectPodiumSpeaker,
  onSelectPodiumMood,
  onConductPressConference,
  onResolvePlayerMediaInterview,
  onExecuteRedPhoneDirective,
  onGamecastSidelineMeddling,
  onSelectOwnerVantagePoint,
  onResolveGamecastVipRpg,
  onLiveGameStatusChange,
}) => {
  const [activeMatchdayTab, setActiveMatchdayTab] = useState<MatchdaySubTabId>('gamecast');
  const [postGameDeskView, setPostGameDeskView] = useState<'BOX_SCORE' | 'PRESS_PODIUM'>('BOX_SCORE');
  const [liveBoxSnapshot, setLiveBoxSnapshot] = useState<GamecastLiveBoxSnapshot | null>(null);
  const [studioFilmPlayId, setStudioFilmPlayId] = useState<string | null>(null);
  const [vantageByQuarter, setVantageByQuarter] = useState<Record<string, OwnerLiveVantageId>>({});
  const [activeOwnerVantage, setActiveOwnerVantage] = useState<OwnerLiveVantageId>('LUXURY_BOX');
  const [halftimeVantageModalOpen, setHalftimeVantageModalOpen] = useState<boolean>(false);
  const [halftimeModalStep, setHalftimeModalStep] = useState<'VANTAGE_PICK' | 'LOCKER_SPEECH'>('VANTAGE_PICK');
  const halftimePromptedForGameRef = useRef<string | null>(null);
  const prevQuarterSeenRef = useRef<number>(1);
  const [pendingVipEventId, setPendingVipEventId] = useState<GamecastVipRpgEventId | null>(null);
  const [vipRpgModalOpen, setVipRpgModalOpen] = useState<boolean>(false);
  const [externalBoothNote, setExternalBoothNote] = useState<{ id: number; line: string } | null>(
    null
  );
  const [activeReceiptBanner, setActiveReceiptBanner] = useState<{
    id: string;
    label: string;
    receiptLine: string;
    isNegative: boolean;
  } | null>(null);
  const lastSeenRippleIdRef = useRef<string | null>(
    state.worldRippleLedger?.recentRipples?.[0]?.id || null
  );
  const resolvedVipEventIdsRef = useRef<Record<string, boolean>>({});
  const scheduledVipAlertsRef = useRef<{
    gameKey: string;
    alerts: ScheduledMatchdayVipAlert[];
  }>({ gameKey: '', alerts: [] });
  const pendingVipMetaRef = useRef<{
    eventId: GamecastVipRpgEventId;
    triggeredAtPlaySeq: number;
    triggeredQuarter: number;
    expireAfterPlays: number;
  } | null>(null);
  const boothNoteSeqRef = useRef<number>(0);

  // Instant Delta Receipt Banner whenever a Book VII World Ripple fires during Matchday
  useEffect(() => {
    const latest = state.worldRippleLedger?.recentRipples?.[0];
    if (!latest || latest.id === lastSeenRippleIdRef.current) return;
    lastSeenRippleIdRef.current = latest.id;
    const d = latest.deltas || {};
    const hasNeg =
      (d.coachAlignment || 0) < 0 ||
      (d.fanPulse || 0) < 0 ||
      (d.teamChemistry || 0) < 0 ||
      (d.ownerApproval || 0) < 0;
    setActiveReceiptBanner({
      id: latest.id,
      label: latest.label,
      receiptLine: latest.receiptLine,
      isNegative: hasNeg,
    });
    const timer = window.setTimeout(() => {
      setActiveReceiptBanner((cur) => (cur?.id === latest.id ? null : cur));
    }, 7500);
    return () => window.clearTimeout(timer);
  }, [state.worldRippleLedger?.recentRipples]);

  const pushExternalBoothNote = (line: string) => {
    boothNoteSeqRef.current += 1;
    setExternalBoothNote({ id: boothNoteSeqRef.current, line });
  };

  // Patch 4.8.1: Keep scheduleWeekView synced whenever game state advances week/phase/season
  useEffect(() => {
    const clampedWeek = Math.max(1, Math.min(state.week, state.seasonLength));
    if (scheduleWeekView !== clampedWeek) {
      onChangeWeekView(clampedWeek);
      onSelectGameId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.week, state.phase, state.seasonYear]);

  const teamMap: Record<string, typeof state.owners[0]> = {};
  state.owners.forEach((o) => {
    teamMap[o.id] = o;
  });

  const effectiveWeek =
    scheduleWeekView >= 1 && scheduleWeekView <= state.seasonLength
      ? scheduleWeekView
      : Math.min(state.week, state.seasonLength);
  const weekGames = state.schedule[effectiveWeek - 1] || [];

  // Patch 4.8.1: During Playoffs, resolve the live unplayed Playoff matchup instead of a stale Regular Season game
  const activePlayoffGameAsScheduled: ScheduledGame | null = (() => {
    if (state.phase !== 'Playoffs' || !state.playoffs || !state.playoffs.games.length) {
      return null;
    }
    const poMatch =
      state.playoffs.games.find(
        (g) => !g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
      ) ||
      state.playoffs.games.find((g) => !g.played) ||
      state.playoffs.games.find(
        (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
      ) ||
      state.playoffs.games[state.playoffs.games.length - 1];
    if (!poMatch) return null;
    return {
      id: poMatch.id,
      week: state.seasonLength + Math.max(1, state.playoffs.round),
      homeId: poMatch.homeId,
      awayId: poMatch.awayId,
      played: poMatch.played,
      homeScore: poMatch.homeScore,
      awayScore: poMatch.awayScore,
      boxScore: poMatch.boxScore || null,
      broadcastSlot: 'SNF',
      broadcastNetworkName: `NFU Playoffs · ${poMatch.round}`,
    };
  })();

  const activeGame =
    activePlayoffGameAsScheduled ||
    weekGames.find((g) => g.id === selectedGameId) ||
    weekGames.find((g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId) ||
    weekGames[0] ||
    null;

  const isActiveGameFinal = Boolean(
    activeGame?.played ||
      (liveBoxSnapshot && activeGame && liveBoxSnapshot.gameId === activeGame.id && liveBoxSnapshot.isFinal)
  );
  const isGameStarted = Boolean(
    activeGame?.played ||
      (liveBoxSnapshot &&
        activeGame &&
        liveBoxSnapshot.gameId === activeGame.id &&
        (liveBoxSnapshot.gameStarted || (liveBoxSnapshot.playSeq || 0) > 0 || liveBoxSnapshot.isFinal))
  );

  // Reset per-game Halftime Vantage prompt & clear prior-game live snapshot / Post-Game bleed when activeGame changes
  useEffect(() => {
    halftimePromptedForGameRef.current = null;
    prevQuarterSeenRef.current = 1;
    setHalftimeVantageModalOpen(false);
    setHalftimeModalStep('VANTAGE_PICK');
    setActiveOwnerVantage('LUXURY_BOX');
    setStudioFilmPlayId(null);
    setPendingVipEventId(null);
    setVipRpgModalOpen(false);
    setLiveBoxSnapshot((prev) => (prev && activeGame?.id && prev.gameId === activeGame.id ? prev : null));
    if (!activeGame?.played) {
      setActiveMatchdayTab((cur) => (cur === 'postgame_desk' ? 'gamecast' : cur));
    }
  }, [activeGame?.id, activeGame?.played]);

  // v7.5.3: Auto-trigger Halftime Owner's Vantage Point Pop-Up when crossing into Halftime / Q3
  useEffect(() => {
    if (!activeGame || !liveBoxSnapshot || liveBoxSnapshot.gameId !== activeGame.id) return;
    const rawQ = liveBoxSnapshot.quarter;
    const qNum = typeof rawQ === 'number' ? rawQ : Number(String(rawQ || '').replace(/\D/g, '')) || 1;
    const crossedIntoSecondHalf = prevQuarterSeenRef.current <= 2 && qNum === 3;
    prevQuarterSeenRef.current = qNum;

    if (
      !liveBoxSnapshot.isFinal &&
      (liveBoxSnapshot.isHalftime || crossedIntoSecondHalf) &&
      halftimePromptedForGameRef.current !== activeGame.id
    ) {
      halftimePromptedForGameRef.current = activeGame.id;
      setHalftimeModalStep('VANTAGE_PICK');
      setHalftimeVantageModalOpen(true);
    }
  }, [activeGame?.id, liveBoxSnapshot?.gameId, liveBoxSnapshot?.quarter, liveBoxSnapshot?.isHalftime, liveBoxSnapshot?.isFinal]);

  useEffect(() => {
    onLiveGameStatusChange?.(!isActiveGameFinal);
  }, [isActiveGameFinal, onLiveGameStatusChange]);

  useEffect(() => {
    return () => {
      onLiveGameStatusChange?.(false);
    };
  }, [onLiveGameStatusChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (vipRpgModalOpen) {
        setVipRpgModalOpen(false);
        return;
      }
      if (studioFilmPlayId) {
        setStudioFilmPlayId(null);
        return;
      }
      // v7.4.2 Session Lock: Never accidentally eject an in-progress Gamecast 3.0 via Escape before Final Whistle
      if (!isActiveGameFinal) return;
      if (!state.activeRpgTarget) {
        onCloseMatchdayCenter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCloseMatchdayCenter, state.activeRpgTarget, vipRpgModalOpen, studioFilmPlayId, isActiveGameFinal]);

  const homeTeam = activeGame ? teamMap[activeGame.homeId] || null : null;
  const awayTeam = activeGame ? teamMap[activeGame.awayId] || null : null;
  const slotMeta = BROADCAST_SLOT_META[activeGame?.broadcastSlot || 'REGIONAL_1PM'];
  const userTeam = teamMap[state.userTeamId] || state.owners[0];
  const assistantName = resolveChiefOfStaffName(state);

  const vipEventsById = useMemo(
    () => buildGamecastVipRpgEvents(state, awayTeam, homeTeam),
    [state, awayTeam, homeTeam]
  );

  // Reset & roll fresh randomized Matchday VIP Suite schedule (0-2 alerts, Play #8-#65 / dynamic moments, 6-game cooldown)
  useEffect(() => {
    resolvedVipEventIdsRef.current = {};
    pendingVipMetaRef.current = null;
    setPendingVipEventId(null);
    setVipRpgModalOpen(false);
    setExternalBoothNote(null);

    if (!activeGame || activeGame.played) {
      scheduledVipAlertsRef.current = { gameKey: '', alerts: [] };
      return;
    }

    const gameKey = `${state.seasonYear}-${state.phase}-${state.week}-${activeGame.id}`;
    const rolled = scheduleMatchdayVipSuiteAlerts({
      seasonYear: state.seasonYear,
      week: activeGame.week || state.week,
      homeTeamId: activeGame.homeId,
      awayTeamId: activeGame.awayId,
      isHomeGame: activeGame.homeId === state.userTeamId,
      broadcastSlot: activeGame.broadcastSlot,
      recentVipSuiteIds: state.recentVipSuiteIds || [],
    });
    scheduledVipAlertsRef.current = { gameKey, alerts: rolled };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame?.id, state.seasonYear, state.phase, state.week]);

  // v7.6.4 Dynamic Matchday VIP Suite Engine: Randomized play windows (#8-#65) / game-state moments + Chief of Staff Auto-Resolve
  useEffect(() => {
    if (!liveBoxSnapshot || !activeGame || liveBoxSnapshot.gameId !== activeGame.id) return;
    if (activeGame.played) return;

    const gameKey = `${state.seasonYear}-${state.phase}-${state.week}-${activeGame.id}`;
    if (scheduledVipAlertsRef.current.gameKey !== gameKey) {
      scheduledVipAlertsRef.current = {
        gameKey,
        alerts: scheduleMatchdayVipSuiteAlerts({
          seasonYear: state.seasonYear,
          week: activeGame.week || state.week,
          homeTeamId: activeGame.homeId,
          awayTeamId: activeGame.awayId,
          isHomeGame: activeGame.homeId === state.userTeamId,
          broadcastSlot: activeGame.broadcastSlot,
          recentVipSuiteIds: state.recentVipSuiteIds || [],
        }),
      };
    }

    const numericQtr =
      typeof liveBoxSnapshot.quarter === 'number'
        ? liveBoxSnapshot.quarter
        : 4;
    const playSeq = liveBoxSnapshot.playSeq ?? 0;
    const scoreDiffAbs = Math.abs(
      (liveBoxSnapshot.homeScore ?? 0) - (liveBoxSnapshot.awayScore ?? 0)
    );

    // Helper: auto-resolve a currently pending VIP Suite event when its window expires or the game finishes
    const autoResolvePending = (evId: GamecastVipRpgEventId) => {
      if (resolvedVipEventIdsRef.current[evId]) return;
      const ev = vipEventsById[evId];
      if (!ev) return;
      resolvedVipEventIdsRef.current[evId] = true;
      pendingVipMetaRef.current = null;
      onResolveGamecastVipRpg?.(ev, ev.autoResolveChoice, assistantName);
      pushExternalBoothNote(
        `[VIP Suite · Auto-Resolved] Chief of Staff ${assistantName} handled "${ev.title}" (${ev.autoResolveChoice.shortEffect}).`
      );
      setVipRpgModalOpen(false);
    };

    if (liveBoxSnapshot.isFinal) {
      if (pendingVipEventId && !resolvedVipEventIdsRef.current[pendingVipEventId]) {
        autoResolvePending(pendingVipEventId);
      }
      setPendingVipEventId(null);
      return;
    }

    // If an active VIP alert's play window or quarter expires without owner interaction, Chief of Staff auto-resolves seamlessly
    if (pendingVipEventId) {
      const meta = pendingVipMetaRef.current;
      const expiredByPlays = Boolean(
        meta && playSeq >= meta.triggeredAtPlaySeq + meta.expireAfterPlays
      );
      const expiredByQuarter = Boolean(meta && numericQtr > meta.triggeredQuarter);
      if (expiredByPlays || expiredByQuarter) {
        autoResolvePending(pendingVipEventId);
        setPendingVipEventId(null);
      } else {
        return;
      }
    }

    // Never fire on Play #1 (or any playSeq < 8); evaluate only this game's randomized scheduled alerts
    if (playSeq < 8) return;

    const nextScheduled = scheduledVipAlertsRef.current.alerts.find(
      (alert) =>
        !resolvedVipEventIdsRef.current[alert.id] &&
        shouldTriggerScheduledVipAlert(alert, {
          playSeq,
          quarter: numericQtr,
          scoreDiffAbs,
          isFinal: false,
        })
    );

    if (nextScheduled) {
      pendingVipMetaRef.current = {
        eventId: nextScheduled.id,
        triggeredAtPlaySeq: playSeq,
        triggeredQuarter: numericQtr,
        expireAfterPlays: nextScheduled.expireAfterPlays,
      };
      setPendingVipEventId(nextScheduled.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    liveBoxSnapshot?.gameId,
    liveBoxSnapshot?.quarter,
    liveBoxSnapshot?.playSeq,
    liveBoxSnapshot?.homeScore,
    liveBoxSnapshot?.awayScore,
    liveBoxSnapshot?.isFinal,
    activeGame?.id,
    activeGame?.played,
  ]);

  const activePendingVipEvent: GamecastVipRpgEvent | null =
    pendingVipEventId && !resolvedVipEventIdsRef.current[pendingVipEventId]
      ? vipEventsById[pendingVipEventId]
      : null;

  const handleUserResolveVipRpgChoice = (choice: GamecastVipRpgChoice) => {
    if (!activePendingVipEvent) return;
    resolvedVipEventIdsRef.current[activePendingVipEvent.id] = true;
    pendingVipMetaRef.current = null;
    onResolveGamecastVipRpg?.(activePendingVipEvent, choice, null);
    pushExternalBoothNote(
      `[VIP Suite · Owner Ruling] ${activePendingVipEvent.badgeLabel}: ${choice.label} (${choice.shortEffect}).`
    );
    setPendingVipEventId(null);
    setVipRpgModalOpen(false);
  };

  const handleDelegateVipRpgToAssistant = () => {
    if (!activePendingVipEvent) return;
    resolvedVipEventIdsRef.current[activePendingVipEvent.id] = true;
    pendingVipMetaRef.current = null;
    onResolveGamecastVipRpg?.(
      activePendingVipEvent,
      activePendingVipEvent.autoResolveChoice,
      assistantName
    );
    pushExternalBoothNote(
      `[VIP Suite · Delegated] Chief of Staff ${assistantName} handled "${activePendingVipEvent.title}" (${activePendingVipEvent.autoResolveChoice.shortEffect}).`
    );
    setPendingVipEventId(null);
    setVipRpgModalOpen(false);
  };

  const calendarFullLabel = formatCanonicalCalendarLabel(state);
  const calendarShortLabel = formatCanonicalCalendarLabel(state, true);
  const simButtonLabel =
    state.phase === 'Playoffs'
      ? `Sim ${calendarShortLabel}`
      : state.phase === 'Offseason'
      ? `Advance ${calendarShortLabel}`
      : `Sim Full Week ${state.week}`;

  // Gamecast 3.0: Bind Tab C strictly to the ACTIVE matchup ONLY once FINAL (never leak stale Week 18 box scores during Q1 or Playoffs!)
  const liveFinalForActiveGame =
    liveBoxSnapshot &&
    activeGame &&
    liveBoxSnapshot.gameId === activeGame.id &&
    liveBoxSnapshot.isFinal
      ? liveBoxSnapshot
      : null;
  const activeCompletedGame =
    activeGame?.played && activeGame.boxScore ? activeGame : null;

  const swingCouncilMember =
    [...(state.cityHall?.council || [])].sort((a, b) => a.supportScore - b.supportScore)[0] || null;
  const swingRivalOwner =
    [...state.owners]
      .filter((o) => !o.isUser)
      .sort((a, b) => Math.abs(a.relationship) - Math.abs(b.relationship))[0] || null;
  const hostedThisWeek = (state.luxuryBoxHostLog || []).find(
    (entry) => entry.seasonYear === state.seasonYear && entry.week === state.week
  );
  const latestTurkeyAward = (state.holidayGauntlet?.turkeyLegMvpAwards || [])[0] || null;
  const starCaptain =
    state.roster.find((p) => p.captainSlot !== null) ||
    [...state.roster].sort((a, b) => b.ovr - a.ovr)[0];

  const matchdayTabs: { id: MatchdaySubTabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'gamecast',
      label: '100-Yard Gamecast Live & Play-Caller',
      icon: <Tv className="w-3.5 h-3.5" />,
    },
    {
      id: 'luxury_box',
      label: "Owner's Luxury Box & VIP Suite",
      icon: <Crown className="w-3.5 h-3.5" />,
    },
    {
      id: 'postgame_desk',
      label: 'Primetime Post-Game Broadcast Desk & Podium',
      icon: <Mic className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div
      data-testid="matchday-command-center"
      className="space-y-2.5"
    >
      {/* Compact Broadcast Command Strip + 3 Sub-Tabs (Zero-Scroll 1280x720 Fit) */}
      <div className="bg-[#111827] border border-cyan-500/40 rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="matchday-return-btn"
            onClick={() => {
              if (liveFinalForActiveGame && !activeGame?.played) {
                onSimulateNextWeekFull(liveFinalForActiveGame.completedOverride);
                return;
              }
              onCloseMatchdayCenter();
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Front Office
          </button>
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-cyan-400 truncate">
              Matchday Command Center · {calendarFullLabel} · {slotMeta.label}
            </div>
            <h2 className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
              {awayTeam && homeTeam
                ? `${awayTeam.city} ${awayTeam.name} (${awayTeam.wins}-${awayTeam.losses}${
                    awayTeam.ties ? `-${awayTeam.ties}` : ''
                  }) @ ${homeTeam.city} ${homeTeam.name} (${homeTeam.wins}-${homeTeam.losses}${
                    homeTeam.ties ? `-${homeTeam.ties}` : ''
                  })`
                : `${userTeam.city} ${userTeam.name} Matchday Hub`}
            </h2>
          </div>
        </div>

        {/* 3 Clean Horizontal Sub-Tab Pills Inline */}
        <div
          data-subtab-group="matchday"
          className="flex flex-wrap items-center gap-1 bg-[#0b101b] p-1 rounded-lg border border-[#1f2b3e]"
        >
          {matchdayTabs.map((tab) => {
            const isActive = activeMatchdayTab === tab.id;
            const hasVipRpgAlert = tab.id === 'luxury_box' && Boolean(activePendingVipEvent);
            const isPostGameLocked =
              tab.id === 'postgame_desk' && !liveFinalForActiveGame && !activeCompletedGame;
            const shortLabel =
              tab.id === 'gamecast'
                ? 'Gamecast'
                : tab.id === 'luxury_box'
                ? hostedThisWeek
                  ? 'VIP Suite ✓'
                  : 'VIP Suite'
                : liveFinalForActiveGame || activeCompletedGame
                ? 'Post-Game Desk ●'
                : 'Post-Game Desk';
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`subtab-matchday-${tab.id}`}
                data-vip-alert-active={hasVipRpgAlert ? 'true' : 'false'}
                data-postgame-locked={tab.id === 'postgame_desk' ? (isPostGameLocked ? 'true' : 'false') : undefined}
                disabled={isPostGameLocked}
                aria-disabled={isPostGameLocked ? 'true' : undefined}
                title={
                  isPostGameLocked
                    ? 'Post-Game Desk unlocks when the game reaches FINAL'
                    : hasVipRpgAlert && activePendingVipEvent
                    ? `${activePendingVipEvent.windowLabel}: ${activePendingVipEvent.title} (Click to resolve)`
                    : tab.label
                }
                onClick={() => {
                  if (isPostGameLocked) return;
                  if (tab.id === 'luxury_box' && hasVipRpgAlert && activeMatchdayTab === 'gamecast') {
                    setVipRpgModalOpen(true);
                    return;
                  }
                  setVipRpgModalOpen(false);
                  setActiveMatchdayTab(tab.id);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                  isPostGameLocked
                    ? 'text-slate-500 opacity-55 cursor-not-allowed'
                    : hasVipRpgAlert && !isActive
                    ? 'border-2 border-amber-400 bg-amber-500/20 text-amber-200 font-extrabold shadow-[0_0_16px_rgba(251,191,36,0.6)] ring-1 ring-amber-300/60 animate-pulse hover:bg-amber-500/30 cursor-pointer'
                    : isActive
                    ? 'bg-emerald-500 text-[#060911] font-bold shadow cursor-pointer'
                    : 'text-slate-300 hover:bg-[#111827] hover:text-white cursor-pointer'
                }`}
              >
                {isPostGameLocked ? <Lock className="w-3 h-3 text-slate-500" /> : tab.icon}
                <span>{shortLabel}</span>
                {hasVipRpgAlert && (
                  <span
                    data-testid="vip-suite-rpg-alert-badge"
                    className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#060911] font-mono text-[9px] font-black leading-none"
                  >
                    1
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {state.phase === 'Regular Season' && activeMatchdayTab !== 'luxury_box' && (
            <div className="hidden xl:flex items-center gap-0.5 bg-[#060911] border border-[#1f2b3e] rounded-lg p-0.5">
              {[
                Math.max(1, state.week - 1),
                Math.min(state.seasonLength, state.week),
                Math.min(state.seasonLength, state.week + 1),
              ]
                .filter((v, i, arr) => v >= 1 && v <= state.seasonLength && arr.indexOf(v) === i)
                .map((wk) => (
                  <button
                    key={wk}
                    type="button"
                    onClick={() => {
                      onChangeWeekView(wk);
                      onSelectGameId(null);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                      effectiveWeek === wk
                        ? 'bg-cyan-500 text-[#060911]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    WK {wk}
                  </button>
                ))}
            </div>
          )}
          {activeMatchdayTab !== 'luxury_box' && (
            <button
              type="button"
              data-testid="matchday-sim-round-btn"
              onClick={() => onSimulateNextWeekFull(liveFinalForActiveGame?.completedOverride)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3 fill-current" />
              {simButtonLabel}
            </button>
          )}
        </div>
      </div>

      {/* BOOK VII (v7.3.0): INSTANT NON-BLOCKING DELTA RECEIPT BANNER */}
      {activeReceiptBanner && (
        <div
          data-testid="world-ripple-receipt-banner"
          className={`rounded-xl px-3.5 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono shadow-lg ${
            activeReceiptBanner.isNegative
              ? 'bg-amber-950/75 border-amber-400/65 text-amber-100'
              : 'bg-emerald-950/75 border-emerald-400/65 text-emerald-100'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-[#060911]/80 border border-current/30 text-[10px] font-black uppercase tracking-wider shrink-0">
              ⚡ FRANCHISE IMPACT
            </span>
            <span className="font-bold text-white">{activeReceiptBanner.label}:</span>
            <span className="font-semibold">{activeReceiptBanner.receiptLine}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveReceiptBanner(null)}
            className="text-[11px] opacity-80 hover:opacity-100 underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB A: 100-YARD GAMECAST LIVE & PLAY-CALLER (v7.4.4: session-persisted across VIP Suite & tab switches) */}
      {activeMatchdayTab === 'gamecast' && (
        <GamecastLive100YardSimulatorPanel
          key={`${state.seasonYear}-${state.phase}-${state.week}-${activeGame?.id || 'none'}`}
          state={state}
          activeGame={activeGame}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          ownerVantagePoint={activeOwnerVantage}
          onQuickMoveToSidelines={() => {
            const qLabel = liveBoxSnapshot?.quarter ? `Q${liveBoxSnapshot.quarter}` : 'Q1';
            const qKey = `${state.seasonYear}_${state.phase}_${state.week}_${activeGame?.id || 'match'}_${qLabel}`;
            setActiveOwnerVantage('SIDELINES');
            setVantageByQuarter((prev) => ({ ...prev, [qKey]: 'SIDELINES' }));
            onSelectOwnerVantagePoint?.('SIDELINES', qKey);
          }}
          onSelectSidelineReaction={onSelectSidelineReaction}
          onSimulateNextWeekFull={onSimulateNextWeekFull}
          onOpenHalftimeSpectacleModal={onOpenHalftimeSpectacleModal}
          onExecuteRedPhoneDirective={onExecuteRedPhoneDirective}
          onGamecastSidelineMeddling={onGamecastSidelineMeddling}
          onLiveSnapshotChange={setLiveBoxSnapshot}
          onOpenPostGameDesk={() => setActiveMatchdayTab('postgame_desk')}
          externalBoothNote={externalBoothNote}
        />
      )}

      {/* TAB B: OWNER'S LIVE VANTAGE POINT & LUXURY BOX VIP SUITE */}
      {activeMatchdayTab === 'luxury_box' && (() => {
        const currentQtrLabel = liveBoxSnapshot?.quarter
          ? `Q${liveBoxSnapshot.quarter}`
          : 'Q1';
        const quarterKey = `${state.seasonYear}_${state.phase}_${state.week}_${activeGame?.id || 'match'}_${currentQtrLabel}`;
        const lockedVantageThisQtr = vantageByQuarter[quarterKey] || null;
        const vantageOptions: {
          id: OwnerLiveVantageId;
          title: string;
          badge: string;
          effect: string;
          riskOrNote: string;
          accent: string;
        }[] = [
          {
            id: 'LUXURY_BOX',
            title: "Owner's Luxury Box",
            badge: 'Hospitality',
            effect: '+4% Mayor Approval · +2% Fan Morale',
            riskOrNote: 'Sponsor & political hospitality focus from the 50-yard glass suite.',
            accent: 'border-amber-500/45 bg-amber-950/20',
          },
          {
            id: 'SIDELINES',
            title: 'Sidelines (Field Level)',
            badge: 'High Energy',
            effect: '+4% Star Morale · -3 HC Alignment',
            riskOrNote: 'Fires up players on the turf but adds subtle HC ego friction risk.',
            accent: 'border-rose-500/45 bg-rose-950/20',
          },
          {
            id: 'PRESS_BOX',
            title: 'Press Box Suite',
            badge: 'Media Pulse',
            effect: '+5% Fan / Media Pulse · +2 Commish Rep',
            riskOrNote: 'High-visibility broadcast booth drop-in shaping national narrative.',
            accent: 'border-sky-500/45 bg-sky-950/20',
          },
          {
            id: 'TUNNEL_LOCKER',
            title: 'Tunnel / Locker Room (Halftime)',
            badge: '2nd-Half Focus',
            effect: '+5% Locker Room Chem · +3% Morale',
            riskOrNote: 'Direct halftime rally with captains to lock in second-half execution.',
            accent: 'border-emerald-500/45 bg-emerald-950/20',
          },
        ];

        return (
        <div className="space-y-4">
          {/* OWNER'S LIVE VANTAGE POINT (1 CHOICE PER QUARTER ANTI-SPAM) */}
          <div
            data-testid="owners-live-vantage-point-panel"
            className="bg-[#111827] border border-cyan-500/40 rounded-xl p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
              <div>
                <div className="text-[11px] font-mono font-black uppercase tracking-wider text-cyan-300">
                  Owner&apos;s Live Vantage Point · {currentQtrLabel} Command Position (1 Selection / Quarter)
                </div>
                <h3 className="text-sm font-bold text-white mt-0.5">
                  Choose Where You Command This Quarter — Real Morale, Chemistry, Media &amp; HC Alignment Impact
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-[11px] font-bold text-amber-300">
                {lockedVantageThisQtr
                  ? `✓ ${currentQtrLabel} Locked: ${vantageOptions.find((v) => v.id === lockedVantageThisQtr)?.title}`
                  : `${currentQtrLabel} Vantage Open`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {vantageOptions.map((opt) => {
                const isSelected = lockedVantageThisQtr === opt.id;
                const isDisabled = Boolean(lockedVantageThisQtr);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`vantage-choice-${opt.id}`}
                    disabled={isDisabled}
                    onClick={() => {
                      if (lockedVantageThisQtr) return;
                      setActiveOwnerVantage(opt.id);
                      setVantageByQuarter((prev) => ({ ...prev, [quarterKey]: opt.id }));
                      onSelectOwnerVantagePoint?.(opt.id, quarterKey);
                    }}
                    className={`rounded-xl border p-3 text-left flex flex-col justify-between gap-2 transition ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/35 ring-1 ring-emerald-400'
                        : isDisabled
                        ? 'border-slate-800 bg-[#0b101b]/60 opacity-55 cursor-not-allowed'
                        : `${opt.accent} hover:border-white/60 cursor-pointer`
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-black text-white">{opt.title}</span>
                        <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-slate-950/80 text-slate-200 border border-slate-700 shrink-0">
                          {opt.badge}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono font-bold text-emerald-300">
                        {opt.effect}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{opt.riskOrNote}</p>
                    </div>
                    <div className="text-[10px] font-mono font-bold uppercase text-amber-300">
                      {isSelected
                        ? `✓ Active (${currentQtrLabel})`
                        : isDisabled
                        ? `Locked Until Next Quarter`
                        : `Move to ${opt.title} →`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
              <div>
                <div className="text-xs font-mono text-amber-400">
                  Owner&apos;s Private Luxury Suite · {calendarShortLabel} Matchday Hospitality
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Select a Matchday VIP Guest to Host in the Owner&apos;s Luxury Box
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Leverage game-day suite access to whip City Council stadium votes, sway swing rival owners before the 24-vote Boardroom floor, or lock in unshared sponsor hospitality revenue.
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-emerald-400">
                Owner Cash: {fmtM2(state.liquidCash)} · Mayor Approval {state.cityHall.mayorApproval}%
              </div>
            </div>

            {hostedThisWeek && (
              <div
                data-testid="vip-suite-hosted-sync-banner"
                className="rounded-lg bg-emerald-950/30 border border-emerald-500/45 p-3 flex items-center gap-2 text-xs text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>{calendarShortLabel} In Suite:</strong> {hostedThisWeek.guestName} ({hostedThisWeek.guestRole}) — {hostedThisWeek.effectSummary}
                </span>
              </div>
            )}

            {isGameStarted && (
              <div
                data-testid="vip-suite-kickoff-lock-banner"
                className="rounded-lg bg-amber-950/35 border border-amber-500/50 p-3 flex items-center gap-2 text-xs font-mono text-amber-200"
              >
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>Kickoff Lock Active:</strong> New VIP Suite guest invitations close at kickoff. Invite guests before kickoff on future matchdays.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {/* Guest 1: City Mayor */}
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-amber-400">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      City Hall
                    </span>
                    <span>
                      {/mayor/i.test(hostedThisWeek?.guestRole || '') ? '✓ In Suite' : '-$0.50M'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1.5">
                    {state.cityHall.mayorName}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Private 50-yard-line suite dinner with the Mayor. Boosts Mayor Approval by +12% and builds municipal stadium bond momentum.
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
                  <button
                    type="button"
                    data-testid="luxury-box-host-mayor"
                    data-kickoff-locked={isGameStarted ? 'true' : 'false'}
                    disabled={Boolean(hostedThisWeek) || isGameStarted}
                    onClick={() => onHostLuxuryBoxVipGuest('MAYOR')}
                    className={`w-full py-2 px-3 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                      hostedThisWeek || isGameStarted
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-[#060911] cursor-pointer'
                    }`}
                  >
                    {/mayor/i.test(hostedThisWeek?.guestRole || '')
                      ? '✓ Already in Suite'
                      : isGameStarted
                      ? '🔒 Locked After Kickoff'
                      : hostedThisWeek
                      ? '✓ Suite Occupied'
                      : 'Host Mayor (-$0.50M)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRpgModal({ entityType: 'COUNCIL_MAYOR', entityId: 'mayor' })}
                    className="w-full py-1.5 px-3 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Face-to-Face RPG Talk
                  </button>
                </div>
              </div>

              {/* Guest 2: Swing City Council Member */}
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-sky-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Swing Council Seat
                    </span>
                    <span>
                      {/council/i.test(hostedThisWeek?.guestRole || '') ? '✓ In Suite' : '-$0.50M'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1.5">
                    {swingCouncilMember ? swingCouncilMember.name : 'City Council Whip'}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {swingCouncilMember
                      ? `${swingCouncilMember.district} (${swingCouncilMember.faction} · ${swingCouncilMember.supportScore}% Support).`
                      : 'Undecided council vote.'}{' '}
                    Suite hospitality flips support by +18% toward passing tax abatements &amp; stadium bonds.
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
                  <button
                    type="button"
                    data-testid="luxury-box-host-council"
                    data-kickoff-locked={isGameStarted ? 'true' : 'false'}
                    disabled={Boolean(hostedThisWeek) || isGameStarted}
                    onClick={() => onHostLuxuryBoxVipGuest('SWING_COUNCIL')}
                    className={`w-full py-2 px-3 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                      hostedThisWeek || isGameStarted
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                    }`}
                  >
                    {/council/i.test(hostedThisWeek?.guestRole || '')
                      ? '✓ Already in Suite'
                      : isGameStarted
                      ? '🔒 Locked After Kickoff'
                      : hostedThisWeek
                      ? '✓ Suite Occupied'
                      : 'Host Council Member (-$0.50M)'}
                  </button>
                  {swingCouncilMember && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal({ entityType: 'COUNCIL_MAYOR', entityId: swingCouncilMember.id })
                      }
                      className="w-full py-1.5 px-3 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Lobby in Suite (RPG)
                    </button>
                  )}
                </div>
              </div>

              {/* Guest 3: Swing Rival Owner */}
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-emerald-400">
                    <span className="flex items-center gap-1.5">
                      <Handshake className="w-3.5 h-3.5" />
                      32-Owner Boardroom
                    </span>
                    <span>
                      {/owner/i.test(hostedThisWeek?.guestRole || '') ? '✓ In Suite' : '-$0.75M'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1.5">
                    {swingRivalOwner
                      ? `${swingRivalOwner.ownerName} (${swingRivalOwner.abbr})`
                      : 'Swing Rival Owner'}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Private heliport transfer &amp; champagne suite briefing. Grants +14 Owner Relationship and +12 Boardroom lobbying boost on upcoming 24-vote proposals.
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
                  <button
                    type="button"
                    data-testid="luxury-box-host-owner"
                    data-kickoff-locked={isGameStarted ? 'true' : 'false'}
                    disabled={Boolean(hostedThisWeek) || isGameStarted}
                    onClick={() => onHostLuxuryBoxVipGuest('RIVAL_OWNER')}
                    className={`w-full py-2 px-3 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                      hostedThisWeek || isGameStarted
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-400 text-[#060911] cursor-pointer'
                    }`}
                  >
                    {/owner/i.test(hostedThisWeek?.guestRole || '')
                      ? '✓ Already in Suite'
                      : isGameStarted
                      ? '🔒 Locked After Kickoff'
                      : hostedThisWeek
                      ? '✓ Suite Occupied'
                      : 'Host Rival Owner (-$0.75M)'}
                  </button>
                  {swingRivalOwner && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal({ entityType: 'RIVAL_OWNER', entityId: swingRivalOwner.id })
                      }
                      className="w-full py-1.5 px-3 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Horse-Trade Votes (RPG)
                    </button>
                  )}
                </div>
              </div>

              {/* Guest 4: Corporate Sponsor CEO */}
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-emerald-400">
                    <span className="flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5" />
                      Corporate Hospitality
                    </span>
                    <span>
                      {/sponsor|ceo/i.test(hostedThisWeek?.guestRole || '') ? '✓ In Suite' : '+$2.50M Cash'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1.5">
                    Fortune 500 Sponsor CEO Suite
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Host corporate title partners alongside your Team President. Closes +$2.50M in 100% unshared suite hospitality cash and boosts Fan Morale +3%.
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
                  <button
                    type="button"
                    data-testid="luxury-box-host-sponsor"
                    data-kickoff-locked={isGameStarted ? 'true' : 'false'}
                    disabled={Boolean(hostedThisWeek) || isGameStarted}
                    onClick={() => onHostLuxuryBoxVipGuest('SPONSOR_CEO')}
                    className={`w-full py-2 px-3 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                      hostedThisWeek || isGameStarted
                        ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-[#060911] cursor-pointer'
                    }`}
                  >
                    {/sponsor|ceo/i.test(hostedThisWeek?.guestRole || '')
                      ? '✓ Already in Suite'
                      : isGameStarted
                      ? '🔒 Locked After Kickoff'
                      : hostedThisWeek
                      ? '✓ Suite Occupied'
                      : 'Close Sponsor Suite (+$2.50M)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRpgModal({ entityType: 'STAFF', entityId: 'ceo' })}
                    className="w-full py-1.5 px-3 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Brief CEO / President
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* TAB C: Primetime Post-Game Broadcast Desk & PODIUM */}
      {activeMatchdayTab === 'postgame_desk' && (() => {
        // v7.5.0 Single Source of Truth: Build canonical ScheduledGame + ensureExtendedGameBoxScore so Post-Game Desk & Official Box Score modal show 100% identical QB/Team stats!
        const canonicalFinalGame: ScheduledGame | null = (() => {
          if (liveFinalForActiveGame && activeGame && homeTeam && awayTeam) {
            const officialBox = buildGameBoxScoreFromGamecastOverride(
              homeTeam,
              awayTeam,
              state.userTeamId,
              state.roster,
              liveFinalForActiveGame.completedOverride
            );
            return {
              ...activeGame,
              played: true,
              homeScore: officialBox.homeScore,
              awayScore: officialBox.awayScore,
              boxScore: officialBox,
            };
          }
          if (activeCompletedGame && activeCompletedGame.boxScore) {
            return activeCompletedGame;
          }
          return null;
        })();
        const canonicalExt = canonicalFinalGame
          ? ensureExtendedGameBoxScore(state, canonicalFinalGame)
          : null;
        const canonicalAway = canonicalFinalGame ? teamMap[canonicalFinalGame.awayId] : awayTeam;
        const canonicalHome = canonicalFinalGame ? teamMap[canonicalFinalGame.homeId] : homeTeam;
        const studioFilm = canonicalFinalGame
          ? resolveGameFilmRecords(state, canonicalFinalGame)
          : [];

        return (
        <div className="space-y-4">
          {/* Box Score, Game MVP & Highlight Ticker */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
              <div>
                <div className="text-xs font-mono text-amber-400">
                  Post-Game Studio Desk · Official Box Score &amp; Press Podium
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {canonicalFinalGame
                    ? `${calendarShortLabel} Final${canonicalFinalGame.boxScore?.wentOT ? ' (OT)' : ''}: ${canonicalAway?.abbr || 'AWAY'} ${canonicalFinalGame.awayScore} — ${canonicalHome?.abbr || 'HOME'} ${canonicalFinalGame.homeScore}`
                    : `${calendarShortLabel} Matchup In Progress — Studio Box Score Unlocks at FINAL`}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* v7.5.0 Box Score | Press Podium Toggle Pill */}
                <div
                  data-testid="postgame-desk-view-toggle"
                  className="inline-flex items-center p-0.5 rounded-lg bg-[#0b101b] border border-[#1f2b3e] font-mono text-xs"
                >
                  <button
                    type="button"
                    data-testid="postgame-view-toggle-box"
                    onClick={() => setPostGameDeskView('BOX_SCORE')}
                    className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      postGameDeskView === 'BOX_SCORE'
                        ? 'bg-emerald-500 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Box Score
                  </button>
                  <button
                    type="button"
                    data-testid="postgame-view-toggle-podium"
                    onClick={() => setPostGameDeskView('PRESS_PODIUM')}
                    className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      postGameDeskView === 'PRESS_PODIUM'
                        ? 'bg-amber-400 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Press Podium
                  </button>
                </div>

                {liveFinalForActiveGame && (
                  <button
                    type="button"
                    data-testid="postgame-commit-and-advance-btn"
                    onClick={() => onSimulateNextWeekFull(liveFinalForActiveGame.completedOverride)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition whitespace-nowrap"
                  >
                    ✓ Commit Official Box Score &amp; Advance &rarr;
                  </button>
                )}
              </div>

              {latestTurkeyAward && (
                <div className="px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/45 text-xs font-mono text-amber-200 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Turkey Leg MVP: <strong>{latestTurkeyAward.playerPos} {latestTurkeyAward.playerName}</strong> ({latestTurkeyAward.statLine})
                  </span>
                </div>
              )}
            </div>

            {postGameDeskView === 'BOX_SCORE' ? (
              canonicalFinalGame && canonicalFinalGame.boxScore && canonicalExt ? (
                <div className="space-y-4">
                  {canonicalAway && canonicalHome && studioFilm.length > 0 && (
                    <WinProbabilityChart
                      plays={studioFilm}
                      awayAbbr={canonicalAway.abbr}
                      awayColor={canonicalAway.color}
                      homeAbbr={canonicalHome.abbr}
                      homeColor={canonicalHome.color}
                      onSelectPlay={(playId) => setStudioFilmPlayId(playId)}
                      compact
                    />
                  )}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5">
                      <table className="w-full text-center font-mono text-xs tabular-nums">
                        <thead>
                          <tr className="text-slate-400 border-b border-[#1f2b3e]">
                            <th className="py-1.5 text-left">CLUB</th>
                            <th>Q1</th>
                            <th>Q2</th>
                            <th>Q3</th>
                            <th>Q4</th>
                            <th className="text-right">FINAL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1f2b3e]">
                          <tr>
                            <td className="py-2 text-left font-bold text-white">{canonicalAway?.abbr}</td>
                            {canonicalFinalGame.boxScore.awayQ.slice(0, 4).map((q, i) => (
                              <td key={i} className="py-2 text-slate-300">
                                {q}
                              </td>
                            ))}
                            <td className="py-2 text-right font-bold text-emerald-400">
                              {canonicalFinalGame.awayScore}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2 text-left font-bold text-white">{canonicalHome?.abbr}</td>
                            {canonicalFinalGame.boxScore.homeQ.slice(0, 4).map((q, i) => (
                              <td key={i} className="py-2 text-slate-300">
                                {q}
                              </td>
                            ))}
                            <td className="py-2 text-right font-bold text-emerald-400">
                              {canonicalFinalGame.homeScore}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="grid grid-cols-3 gap-3 text-center font-mono text-xs tabular-nums pt-3 mt-3 border-t border-[#1f2b3e]">
                        <div>
                          <div className="text-slate-500">Total Yards</div>
                          <div
                            data-testid="postgame-desk-total-yds"
                            className="text-white font-bold mt-0.5"
                          >
                            {canonicalExt.extendedTeamStats.away.totalYds} vs{' '}
                            {canonicalExt.extendedTeamStats.home.totalYds}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Pass / Rush</div>
                          <div
                            data-testid="postgame-desk-pass-rush"
                            className="text-white font-bold mt-0.5"
                          >
                            {canonicalExt.extendedTeamStats.away.passYds}/
                            {canonicalExt.extendedTeamStats.away.rushYds} vs{' '}
                            {canonicalExt.extendedTeamStats.home.passYds}/
                            {canonicalExt.extendedTeamStats.home.rushYds}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Turnovers</div>
                          <div className="text-amber-400 font-bold mt-0.5">
                            {canonicalExt.extendedTeamStats.away.turnovers} vs{' '}
                            {canonicalExt.extendedTeamStats.home.turnovers}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5 space-y-2.5">
                      <div className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Player of the Game &amp; Key Leaders
                      </div>
                      <div
                        data-testid="postgame-desk-mvp-card"
                        className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-xs"
                      >
                        <div className="font-bold text-white">
                          {canonicalExt.mvp.pos} {canonicalExt.mvp.name} ({canonicalExt.mvp.teamAbbr})
                        </div>
                        <div
                          data-testid="postgame-desk-mvp-statline"
                          className="font-mono text-emerald-300 mt-0.5"
                        >
                          {canonicalExt.mvp.statLine}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-1 text-[11px] font-mono bg-[#111827] border border-[#1f2b3e] rounded-lg p-2">
                        <div data-testid="postgame-desk-away-qb" className="flex justify-between gap-2">
                          <span className="text-slate-400 truncate">
                            {canonicalAway?.abbr} QB {canonicalExt.categoryLeaders.away.passing.name}
                          </span>
                          <span className="text-slate-200 shrink-0">
                            {canonicalExt.categoryLeaders.away.passing.summary}
                          </span>
                        </div>
                        <div data-testid="postgame-desk-home-qb" className="flex justify-between gap-2">
                          <span className="text-slate-400 truncate">
                            {canonicalHome?.abbr} QB {canonicalExt.categoryLeaders.home.passing.name}
                          </span>
                          <span className="text-emerald-300 shrink-0">
                            {canonicalExt.categoryLeaders.home.passing.summary}
                          </span>
                        </div>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-300 max-h-[120px] overflow-y-auto">
                        {(liveFinalForActiveGame?.highlights || canonicalFinalGame.boxScore.plays)
                          .slice(0, 5)
                          .map((pl, idx) => {
                            const matched =
                              studioFilm[Math.min(studioFilm.length - 1, idx)] || studioFilm[0];
                            return (
                              <li key={idx}>
                                <button
                                  type="button"
                                  onClick={() => matched && setStudioFilmPlayId(matched.id)}
                                  className="text-left hover:text-amber-300 transition cursor-pointer"
                                  title="Click to open Xs-and-Os Play Chalkboard"
                                >
                                  · {pl}
                                </button>
                              </li>
                            );
                          })}
                      </ul>
                    </div>
                  </div>
                  {studioFilmPlayId && studioFilm.length > 0 && (
                    <PlayChalkboardModal
                      plays={studioFilm}
                      activePlayId={studioFilmPlayId}
                      onSelectPlayId={(id) => setStudioFilmPlayId(id)}
                      onClose={() => setStudioFilmPlayId(null)}
                    />
                  )}
                </div>
              ) : (
                <div
                  data-testid="postgame-desk-locked-banner"
                  className="py-6 px-4 rounded-xl bg-[#0b101b] border border-[#1f2b3e] text-center space-y-3"
                >
                  <div className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                    📺 LIVE BROADCAST IN PROGRESS · {calendarFullLabel}
                  </div>
                  <p className="text-xs text-slate-300 max-w-xl mx-auto">
                    The Post-Game Studio Box Score locks until <strong className="text-white">{awayTeam?.abbr || 'AWAY'} @ {homeTeam?.abbr || 'HOME'}</strong> reaches <strong className="text-emerald-400">FINAL</strong>. Finish the game in <strong className="text-cyan-300">Gamecast</strong> or click <strong className="text-emerald-400">{simButtonLabel}</strong> above to populate the official box score, MVP, and highlights.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveMatchdayTab('gamecast')}
                      className="px-3.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-[#060911] border border-cyan-500/40 font-mono text-xs font-bold cursor-pointer transition"
                    >
                      ← Return to Live Gamecast
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimulateNextWeekFull()}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition"
                    >
                      ▶ {simButtonLabel}
                    </button>
                  </div>
                </div>
              )
            ) : (
              <PressConferencePodiumAndMediaGatekeeperPanel
                state={state}
                onSelectPodiumSpeaker={onSelectPodiumSpeaker}
                onSelectPodiumMood={onSelectPodiumMood}
                onConductPressConference={onConductPressConference}
                onResolvePlayerMediaInterview={onResolvePlayerMediaInterview}
              />
            )}
          </div>

          {/* BOOK VII (v7.3.0): WHAT MOVED THE NEEDLE — WORLD RIPPLE RECEIPT */}
          {(() => {
            const rippleLedger = state.worldRippleLedger;
            const recentRipples = rippleLedger?.recentRipples || [];
            const attNow = projectHomeAttendance(state);
            const coachAlignNow = computeCoachAlignmentPct(state);
            const jerseyHype = rippleLedger?.jerseyHypeMult ?? 1.0;
            return (
              <div
                data-testid="postgame-world-ripple-receipt"
                className="bg-[#111827] border border-cyan-500/35 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                  <div>
                    <div className="text-[10px] font-mono font-black uppercase tracking-wider text-cyan-400">
                      ⚡ FRANCHISE MOMENTUM &amp; IMPACT LOG
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-white mt-0.5">
                      Post-Game Momentum, Gate Fill &amp; Recent Shifts
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-emerald-300">
                      Fan Pulse {Math.min(99, Math.max(5, Math.round(state.fanMorale)))}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-sky-300">
                      Owner {Math.min(99, Math.max(5, Math.round(state.commishApproval)))}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-purple-300">
                      HC Align {coachAlignNow}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-amber-300">
                      Gate Fill {attNow.fillPct}%
                    </span>
                    {jerseyHype > 1.01 && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                        🔥 Jersey Hype {jerseyHype.toFixed(2)}x
                      </span>
                    )}
                  </div>
                </div>

                {recentRipples.length === 0 ? (
                  <div className="text-xs font-mono text-slate-400">
                    Complete this matchup or make a VIP Suite / Front Office decision to log your first momentum shift.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {recentRipples.map((rip) => (
                      <div
                        key={rip.id}
                        className="px-3 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-slate-500 mr-2">
                            WK {rip.week}
                          </span>
                          <span className="font-bold text-white">{rip.label}</span>
                          <span className="text-slate-400 ml-2 text-[11px]">
                            — {rip.reasonTag}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-cyan-300 shrink-0">
                          {rip.receiptLine}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
        );
      })()}

      {/* v7.5.3: HALFTIME OWNER'S VANTAGE POINT POP-UP + CONDITIONAL LOCKER ROOM SPEECH */}
      {halftimeVantageModalOpen && !isActiveGameFinal && (
        <ModalPortal
          data-testid="halftime-vantage-modal"
          backdropClassName="bg-slate-950/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Halftime Owner's Vantage Point"
        >
          <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-cyan-500/50 shadow-2xl">
            <div className="shrink-0 px-5 py-3.5 bg-[#111827] border-b border-[#1f2b3e] flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-400">
                  Halftime Intermission · 2nd-Half Owner Command
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {halftimeModalStep === 'VANTAGE_PICK'
                    ? "Choose Your 2nd-Half Vantage Point"
                    : 'Halftime Locker Room Speech'}
                </h3>
              </div>
              <button
                type="button"
                data-testid="halftime-vantage-close-btn"
                onClick={() => setHalftimeVantageModalOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
              >
                Skip
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain">
              {halftimeModalStep === 'VANTAGE_PICK' ? (
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: 'LUXURY_BOX' as OwnerLiveVantageId,
                        title: "Owner's Luxury Box",
                        badge: 'Hospitality',
                        detail: '+4% Mayor Approval · +2% Fan Morale · Play-calls stay with coaches',
                        tone: 'border-amber-500/45 bg-amber-950/20 hover:border-amber-400',
                      },
                      {
                        id: 'SIDELINES' as OwnerLiveVantageId,
                        title: 'Sidelines (Field Level)',
                        badge: 'Unlocks Play-Calls',
                        detail: 'Unlocks 2nd-Half Offensive & Defensive Play-Calling · High intensity',
                        tone: 'border-rose-500/45 bg-rose-950/20 hover:border-rose-400',
                      },
                      {
                        id: 'PRESS_BOX' as OwnerLiveVantageId,
                        title: 'Press Box Suite',
                        badge: 'Media Spin',
                        detail: '+5% Media Pulse · Calm executive optics',
                        tone: 'border-sky-500/45 bg-sky-950/20 hover:border-sky-400',
                      },
                      {
                        id: 'TUNNEL_LOCKER' as OwnerLiveVantageId,
                        title: 'Tunnel / Locker Room',
                        badge: 'Halftime Speech',
                        detail: 'Head downstairs to deliver a direct 2nd-half speech to the locker room',
                        tone: 'border-emerald-500/45 bg-emerald-950/20 hover:border-emerald-400',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`halftime-vantage-${opt.id}`}
                      onClick={() => {
                        const htKey = `${state.seasonYear}_${state.phase}_${state.week}_${activeGame?.id || 'match'}_Q3`;
                        setActiveOwnerVantage(opt.id);
                        setVantageByQuarter((prev) => ({ ...prev, [htKey]: opt.id }));
                        onSelectOwnerVantagePoint?.(opt.id, htKey);
                        if (opt.id === 'TUNNEL_LOCKER') {
                          setHalftimeModalStep('LOCKER_SPEECH');
                        } else {
                          setHalftimeVantageModalOpen(false);
                        }
                      }}
                      className={`rounded-xl border p-3.5 text-left space-y-1.5 transition cursor-pointer ${opt.tone}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-white">{opt.title}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-700 font-mono text-[9px] font-bold text-amber-300">
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{opt.detail}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div
                  data-testid="halftime-locker-speech-choices"
                  className="p-5 space-y-3"
                >
                  <p className="text-xs text-slate-300">
                    The players are gathered in the tunnel before the 3rd-quarter kickoff (Locker Room Chemistry {state.lockerRoomChemistry}%). Set the tone:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      data-testid="halftime-speech-pep"
                      onClick={() => {
                        onLockerRoomMatchdayVisit('PEP_TALK');
                        pushExternalBoothNote('[Halftime Tunnel] Owner delivered a fiery locker-room pep talk before Q3 kickoff.');
                        setHalftimeVantageModalOpen(false);
                      }}
                      className="rounded-xl border border-amber-500/50 bg-amber-950/25 hover:bg-amber-500/20 p-3.5 text-left space-y-1 cursor-pointer transition"
                    >
                      <div className="text-xs font-black text-amber-300">Fiery Halftime Pep Talk</div>
                      <div className="text-[11px] text-slate-300">+5% Chemistry · High 2nd-half spark</div>
                    </button>
                    <button
                      type="button"
                      data-testid="halftime-speech-calm"
                      onClick={() => {
                        onLockerRoomMatchdayVisit('CALM_CONFIDENCE');
                        pushExternalBoothNote('[Halftime Tunnel] Owner projected calm executive backing in the locker room.');
                        setHalftimeVantageModalOpen(false);
                      }}
                      className="rounded-xl border border-sky-500/50 bg-sky-950/25 hover:bg-sky-500/20 p-3.5 text-left space-y-1 cursor-pointer transition"
                    >
                      <div className="text-xs font-black text-sky-300">Calm Executive Backing</div>
                      <div className="text-[11px] text-slate-300">+4% Star Morale · Steady coaching alignment</div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ModalPortal>
      )}

      {/* GAMECAST 3.0 (v7.2.6): NON-BLOCKING VIP SUITE RPG DECISION MODAL */}
      {vipRpgModalOpen && activePendingVipEvent && (
        <GamecastVipRpgModal
          event={activePendingVipEvent}
          assistantName={assistantName}
          liquidCashM={state.liquidCash}
          onSelectChoice={handleUserResolveVipRpgChoice}
          onDelegateToAssistant={handleDelegateVipRpgToAssistant}
          onOpenFullVipTab={() => {
            setVipRpgModalOpen(false);
            setActiveMatchdayTab('luxury_box');
          }}
          onDismiss={() => setVipRpgModalOpen(false)}
        />
      )}
    </div>
  );
};
