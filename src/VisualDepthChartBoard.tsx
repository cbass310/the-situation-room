import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NoirPortraitCard } from './NoirSvgStudio';
import {
  DepthChartAutoSortMode,
  DepthChartSlot,
  DepthFormationPackageId,
  FranchiseOwner,
  LeagueState,
  Player,
  PracticeRepMode,
  RpgNpcTarget,
  TwoWayGadgetRoleId,
} from './types';
import {
  DEPTH_FORMATION_PACKAGES_META,
  StarterDemotionWarning,
  TWO_WAY_GADGET_ROLES_META,
  buildAutoSortedDepthChart,
  calcPlayerCapHit,
  calcSnapWeightedDepthChartMetrics,
  countModifiedDepthSlotsSinceSunday,
  evaluateDepthUnitChemistryTethers,
  evaluateNextOpponentDepthMatchups,
  evaluateStarterDemotionRisk,
  evaluateTwoWayIronmanMetrics,
  extractDisplaySurname,
  fmtM,
  fmtM2,
  getMaxRosterLimitForPhase,
  getPlayerAthleticSpeed,
  getPlayerDeterministicJerseyNumber,
  getPlayerPlaystyleArchetype,
  getPlayerSchemeFit,
  isEligibleForTwoWayGadget,
  playExecutiveSoundCue,
  round1,
  simulateTradeBlockCapAndOffers,
} from './engine';

export interface DepthCardRef {
  source: 'DEPTH_SLOT' | 'PRACTICE_SQUAD' | 'DEPTH_RESERVE';
  slotId?: string;
  tier?: 1 | 2 | 3;
  playerId: string;
}

export interface VisualDepthChartBoardProps {
  state: LeagueState;
  nextOpp?: FranchiseOwner | null;
  onSwapDepthStrings: (slotId: string, swapType: '1_2' | '2_3' | '1_3') => void;
  onAssignSlotPlayer: (slotId: string, tier: 1 | 2 | 3, playerId: string) => void;
  onChangePracticeReps: (unit: 'OFF' | 'DEF' | 'ST', mode: PracticeRepMode) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  // System Update 3.3 enhanced handlers (gracefully fall back if omitted)
  onDragSwapDepthCards?: (
    from: { slotId: string; tier: 1 | 2 | 3 },
    to: { slotId: string; tier: 1 | 2 | 3 }
  ) => void;
  onSetDepthFormationPackage?: (pkg: DepthFormationPackageId) => void;
  onAutoSortDepthChart?: (mode: DepthChartAutoSortMode) => void;
  onDemotePlayerToPracticeSquad?: (playerId: string) => void;
  onPromotePracticeSquadPlayer?: (playerId: string, targetSlotId?: string, targetTier?: 1 | 2 | 3) => void;
  onToggleTradeBlockFromDepthChart?: (playerId: string) => void;
  onAcceptQuickTradeBlockOffer?: (
    playerId: string,
    rivalTeamId: string,
    pickRound: number
  ) => void;
  onOpenTradeMachineForPlayer?: (playerId: string) => void;
  // System Update 3.7 tactile depth chart callbacks
  onToggleDepthSlotLock?: (slotId: string) => void;
  onUndoLastDepthSwap?: () => void;
  onRevertToLastSundayLineup?: () => void;
  onToggleTwoWayGadgetRole?: (playerId: string, roleId?: TwoWayGadgetRoleId | null) => void;
  onSetDepthChartAuthorityMode?: (mode: 'OWNER_GM_MANUAL' | 'HC_DELEGATED_AUTO') => void;
  footballOnlyMode?: boolean;
}

const OFF_FIELD_ROWS: { rowLabel: string; slots: string[] }[] = [
  { rowLabel: 'LINE OF SCRIMMAGE & RECEIVERS', slots: ['WR1', 'LT', 'LG', 'C', 'RG', 'RT', 'TE', 'WR2'] },
  { rowLabel: 'BACKFIELD & SLOT PERSONNEL', slots: ['SLOT_WR', 'QB', 'RB'] },
];

const DEF_FIELD_ROWS: { rowLabel: string; slots: string[] }[] = [
  { rowLabel: 'DEFENSIVE FRONT', slots: ['EDGE1', 'DT1', 'DT2', 'EDGE2'] },
  { rowLabel: 'SECOND LEVEL & NICKEL', slots: ['OLB1', 'MLB', 'OLB2', 'NICKEL'] },
  { rowLabel: 'DEFENSIVE SECONDARY', slots: ['CB1', 'FS', 'SS', 'CB2'] },
];

const ST_FIELD_ROWS: { rowLabel: string; slots: string[] }[] = [
  { rowLabel: 'SPECIALISTS & RETURN UNIT', slots: ['K', 'P', 'KR_PR'] },
];

function getPackageEmphasizedSlots(pkg: DepthFormationPackageId): Set<string> {
  if (pkg === 'SHOTGUN_3RD_PASS') {
    return new Set(['QB', 'WR1', 'WR2', 'SLOT_WR', 'LT', 'RT']);
  }
  if (pkg === 'NICKEL_425_DIME') {
    return new Set(['CB1', 'CB2', 'NICKEL', 'FS', 'SS', 'EDGE1', 'EDGE2']);
  }
  if (pkg === 'GOAL_LINE_JUMBO') {
    return new Set(['RB', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'DT1', 'DT2', 'MLB']);
  }
  return new Set(['QB', 'RB', 'LT', 'EDGE1', 'MLB', 'CB1']);
}

function getTierOvrBadgeColor(ovr: number): string {
  if (ovr >= 90) return 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50';
  if (ovr >= 80) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
  if (ovr >= 70) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  return 'bg-slate-800/90 text-slate-300 border-slate-600/60';
}

function getGradeColor(grade: string): string {
  if (grade.startsWith('A')) return 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15';
  if (grade.startsWith('B')) return 'text-sky-300 border-sky-500/40 bg-sky-500/15';
  if (grade.startsWith('C')) return 'text-amber-300 border-amber-500/40 bg-amber-500/15';
  return 'text-rose-300 border-rose-500/40 bg-rose-500/15';
}

function computeHypotheticalSwapDepth(
  depthChart: DepthChartSlot[],
  from: { slotId: string; tier: 1 | 2 | 3 },
  to: { slotId: string; tier: 1 | 2 | 3 }
): DepthChartSlot[] {
  const fromSlot = depthChart.find((s) => s.slotId === from.slotId);
  const toSlot = depthChart.find((s) => s.slotId === to.slotId);
  if (!fromSlot || !toSlot) return depthChart;

  const getPid = (s: DepthChartSlot, t: 1 | 2 | 3) =>
    t === 1 ? s.string1Id : t === 2 ? s.string2Id : s.string3Id;

  const fromPid = getPid(fromSlot, from.tier);
  const toPid = getPid(toSlot, to.tier);

  return depthChart.map((slot) => {
    let next1 = slot.string1Id;
    let next2 = slot.string2Id;
    let next3 = slot.string3Id;

    if (slot.slotId === from.slotId && slot.slotId === to.slotId) {
      if (from.tier === 1) next1 = toPid;
      else if (from.tier === 2) next2 = toPid;
      else next3 = toPid;

      if (to.tier === 1) next1 = fromPid;
      else if (to.tier === 2) next2 = fromPid;
      else next3 = fromPid;

      return { ...slot, string1Id: next1, string2Id: next2, string3Id: next3 };
    }

    if (slot.slotId === from.slotId) {
      if (from.tier === 1) next1 = toPid;
      else if (from.tier === 2) next2 = toPid;
      else next3 = toPid;
      return { ...slot, string1Id: next1, string2Id: next2, string3Id: next3 };
    }

    if (slot.slotId === to.slotId) {
      if (to.tier === 1) next1 = fromPid;
      else if (to.tier === 2) next2 = fromPid;
      else next3 = fromPid;
      return { ...slot, string1Id: next1, string2Id: next2, string3Id: next3 };
    }

    return slot;
  });
}

export const VisualDepthChartBoard: React.FC<VisualDepthChartBoardProps> = ({
  state,
  nextOpp,
  onSwapDepthStrings,
  onAssignSlotPlayer,
  onChangePracticeReps,
  onOpenRpgModal,
  onDragSwapDepthCards,
  onSetDepthFormationPackage,
  onAutoSortDepthChart,
  onDemotePlayerToPracticeSquad,
  onPromotePracticeSquadPlayer,
  onToggleTradeBlockFromDepthChart,
  onAcceptQuickTradeBlockOffer,
  onOpenTradeMachineForPlayer,
  onToggleDepthSlotLock,
  onUndoLastDepthSwap,
  onRevertToLastSundayLineup,
  onToggleTwoWayGadgetRole,
  onSetDepthChartAuthorityMode,
  footballOnlyMode = false,
}) => {
  const [viewMode, setViewMode] = useState<'FIELD' | 'MATRIX'>('FIELD');
  const [unitTab, setUnitTab] = useState<'OFF' | 'DEF' | 'ST'>('OFF');
  const [positionFilter, setPositionFilter] = useState<
    'ALL' | 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'KP'
  >('ALL');
  const [expandedReserveSlots, setExpandedReserveSlots] = useState<Record<string, boolean>>({});
  const [selectedCard, setSelectedCard] = useState<DepthCardRef | null>(null);
  const [draggingCard, setDraggingCard] = useState<DepthCardRef | null>(null);
  const [hoverTarget, setHoverTarget] = useState<{ slotId: string; tier: 1 | 2 | 3 } | null>(null);
  const [hoverDock, setHoverDock] = useState<'PS' | 'TRADE' | null>(null);
  const [tradeSimPlayerId, setTradeSimPlayerId] = useState<string | null>(null);
  const [benchCasualtyModalPlayerId, setBenchCasualtyModalPlayerId] = useState<string | null>(null);
  const [localAuthorityMode, setLocalAuthorityMode] = useState<'OWNER_GM_MANUAL' | 'HC_DELEGATED_AUTO'>(
    state.depthChartAuthorityMode || 'OWNER_GM_MANUAL'
  );
  const [demotionAlert, setDemotionAlert] = useState<StarterDemotionWarning | null>(null);
  const [editingMatrixSlot, setEditingMatrixSlot] = useState<string | null>(null);
  const [showMatchupOverlay, setShowMatchupOverlay] = useState<boolean>(false);
  const [recentSwappedCells, setRecentSwappedCells] = useState<
    Record<string, { direction: 'UP' | 'DOWN' | 'CRISIS' | 'CROSS'; parity: 'a' | 'b' }>
  >({});
  const [recentSwappedSlots, setRecentSwappedSlots] = useState<Record<string, 'a' | 'b'>>({});
  const [floatingPills, setFloatingPills] = useState<
    Record<string, { text: string; tone: 'EMERALD' | 'AMBER' | 'CRIMSON'; nonce: number }>
  >({});
  const [tetherSegments, setTetherSegments] = useState<
    {
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tier: 'LOCKED_IN' | 'DEVELOPING' | 'BROKEN_NEW';
      sharedWeeks: number;
    }[]
  >([]);
  const swapAnimNonceRef = useRef(0);
  const swapAnimTimerRef = useRef<number | null>(null);
  const pillTimerRef = useRef<number | null>(null);
  const fieldBoardRef = useRef<HTMLDivElement | null>(null);
  const slotCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    return () => {
      if (swapAnimTimerRef.current !== null) {
        window.clearTimeout(swapAnimTimerRef.current);
      }
      if (pillTimerRef.current !== null) {
        window.clearTimeout(pillTimerRef.current);
      }
    };
  }, []);

  const isCrisisDemotionCandidate = (player: Player | null | undefined): boolean => {
    if (!player) return false;
    const hasStarterPromise = (state.ownerPromisesLedger || []).some(
      (pr) =>
        pr.targetId === player.id &&
        pr.status === 'ACTIVE_PROMISE' &&
        (pr.category === 'PLAYER_TARGETS_REPS' ||
          pr.promiseText.toLowerCase().includes('start') ||
          pr.promiseText.toLowerCase().includes('snap'))
    );
    return (
      player.ovr >= 84 ||
      Boolean(player.captainSlot) ||
      player.personalityArchetype === 'Spotlight Diva' ||
      hasStarterPromise
    );
  };

  const triggerSwapFeedback = (
    targets: {
      slotId: string;
      tier: 1 | 2 | 3;
      direction: 'UP' | 'DOWN' | 'CRISIS' | 'CROSS';
      pillText?: string;
      pillTone?: 'EMERALD' | 'AMBER' | 'CRIMSON';
    }[]
  ) => {
    if (targets.length === 0) return;
    playExecutiveSoundCue('CARD_SNAP', state.soundMuted, state.leagueSettings?.sfxVolumePct ?? 75);
    swapAnimNonceRef.current += 1;
    const nonce = swapAnimNonceRef.current;
    const parity: 'a' | 'b' = nonce % 2 === 0 ? 'a' : 'b';
    const nextCells: Record<
      string,
      { direction: 'UP' | 'DOWN' | 'CRISIS' | 'CROSS'; parity: 'a' | 'b' }
    > = {};
    const nextSlots: Record<string, 'a' | 'b'> = {};
    const nextPills: Record<
      string,
      { text: string; tone: 'EMERALD' | 'AMBER' | 'CRIMSON'; nonce: number }
    > = {};

    targets.forEach((t) => {
      const key = `${t.slotId}-${t.tier}`;
      nextCells[key] = { direction: t.direction, parity };
      nextSlots[t.slotId] = parity;
      if (t.pillText) {
        nextPills[key] = {
          text: t.pillText,
          tone:
            t.pillTone ||
            (t.direction === 'UP'
              ? 'EMERALD'
              : t.direction === 'CRISIS'
              ? 'CRIMSON'
              : 'AMBER'),
          nonce,
        };
      }
    });

    setRecentSwappedCells(nextCells);
    setRecentSwappedSlots(nextSlots);
    if (Object.keys(nextPills).length > 0) {
      setFloatingPills(nextPills);
      if (pillTimerRef.current !== null) {
        window.clearTimeout(pillTimerRef.current);
      }
      pillTimerRef.current = window.setTimeout(() => {
        setFloatingPills({});
        pillTimerRef.current = null;
      }, 1650);
    }

    if (swapAnimTimerRef.current !== null) {
      window.clearTimeout(swapAnimTimerRef.current);
    }
    swapAnimTimerRef.current = window.setTimeout(() => {
      setRecentSwappedCells({});
      setRecentSwappedSlots({});
      swapAnimTimerRef.current = null;
    }, 680);
  };

  const handleQuickSwapStrings = (slotId: string, swapType: '1_2' | '2_3' | '1_3') => {
    const slot = slotMap[slotId];
    const upperTier: 1 | 2 | 3 = swapType === '2_3' ? 2 : 1;
    const lowerTier: 1 | 2 | 3 = swapType === '1_2' ? 2 : 3;
    const demotedPlayer =
      upperTier === 1 && slot?.string1Id ? playerMap[slot.string1Id] || null : null;
    const isCrisis = upperTier === 1 && isCrisisDemotionCandidate(demotedPlayer);

    if (upperTier === 1 && demotedPlayer && slot) {
      const warn = evaluateStarterDemotionRisk(demotedPlayer, slot.label, state);
      if (warn) setDemotionAlert(warn);
    }

    triggerSwapFeedback([
      {
        slotId,
        tier: upperTier,
        direction: 'UP',
        pillText:
          upperTier === 1
            ? '▲ PROMOTED TO 1ST STRING | +OVR / +MORALE'
            : '▲ PROMOTED TO 2ND STRING',
        pillTone: 'EMERALD',
      },
      {
        slotId,
        tier: lowerTier,
        direction: isCrisis ? 'CRISIS' : 'DOWN',
        pillText: isCrisis
          ? '▼ DEMOTED | -18 MORALE / CAPTAIN GRUDGE RISK'
          : '▼ MOVED TO DEPTH',
        pillTone: isCrisis ? 'CRIMSON' : 'AMBER',
      },
    ]);
    onSwapDepthStrings(slotId, swapType);
  };

  const activeFormation: DepthFormationPackageId =
    state.activeDepthFormationPackage || 'BASE_12_DOWN';
  const showExactOvr = state.leagueSettings?.showPlayerExactOvr ?? true;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const maxRosterLimit = getMaxRosterLimitForPhase(state);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    (state.roster || []).forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [state.roster]);

  const slotMap = useMemo(() => {
    const map: Record<string, DepthChartSlot> = {};
    (state.depthChart || []).forEach((s) => {
      map[s.slotId] = s;
    });
    return map;
  }, [state.depthChart]);

  // Patch 6.4.7: Track all 1st-string starters so starters NEVER get flagged as "$10M+ BENCH" or listed as 4th-string depth
  const allStarterIds = useMemo(() => {
    const ids = new Set<string>();
    (state.depthChart || []).forEach((s) => {
      if (s.string1Id) ids.add(s.string1Id);
    });
    return ids;
  }, [state.depthChart]);

  // Active roster position counts for the Madden / NCAA position filter strip
  const positionCounts = useMemo(() => {
    const counts: Record<string, number> = {
      QB: 0,
      RB: 0,
      WR: 0,
      TE: 0,
      OL: 0,
      DL: 0,
      LB: 0,
      CB: 0,
      S: 0,
      KP: 0,
    };
    (state.roster || []).forEach((p) => {
      if (p.pos === 'K' || p.pos === 'P') counts.KP += 1;
      else if (counts[p.pos] !== undefined) counts[p.pos] += 1;
    });
    return counts;
  }, [state.roster]);

  // Patch 6.4.7: Compute 4th, 5th, 6th+ string reserve roster players per depth chart slot
  const slotExtraDepthMap = useMemo(() => {
    const map: Record<string, Player[]> = {};
    (state.depthChart || []).forEach((slot) => {
      const assignedInSlot = new Set(
        [slot.string1Id, slot.string2Id, slot.string3Id].filter(Boolean) as string[]
      );
      const extras = (state.roster || [])
        .filter((p) => {
          if (assignedInSlot.has(p.id)) return false;
          if (!slot.eligiblePositions.includes(p.pos)) return false;
          // Exclude other 1st-string starters from appearing as 4th+ reserve depth (except special-teams KR/PR)
          if (slot.slotId !== 'KR_PR' && allStarterIds.has(p.id)) return false;
          return true;
        })
        .sort((a, b) => b.ovr - a.ovr);
      map[slot.slotId] = extras;
    });
    return map;
  }, [state.depthChart, state.roster, allStarterIds]);

  const handlePromoteReserveToSlot = (slot: DepthChartSlot, player: Player) => {
    const targetTier: 1 | 2 | 3 = !slot.string2Id ? 2 : 3;
    triggerSwapFeedback([
      {
        slotId: slot.slotId,
        tier: targetTier,
        direction: 'UP',
        pillText: `▲ PROMOTED TO ${targetTier === 2 ? '2ND' : '3RD'} STRING`,
        pillTone: 'EMERALD',
      },
    ]);
    onAssignSlotPlayer(slot.slotId, targetTier, player.id);
  };

  const activeSourceCard = draggingCard || selectedCard;

  const baseMetrics = useMemo(
    () => calcSnapWeightedDepthChartMetrics(state),
    [state]
  );

  // Live hover/drag preview metrics for instant floating delta badges
  const previewMetrics = useMemo(() => {
    if (
      !activeSourceCard ||
      activeSourceCard.source !== 'DEPTH_SLOT' ||
      !activeSourceCard.slotId ||
      !activeSourceCard.tier ||
      !hoverTarget
    ) {
      return null;
    }
    if (
      activeSourceCard.slotId === hoverTarget.slotId &&
      activeSourceCard.tier === hoverTarget.tier
    ) {
      return null;
    }
    const candidateDepth = computeHypotheticalSwapDepth(
      state.depthChart,
      { slotId: activeSourceCard.slotId, tier: activeSourceCard.tier },
      hoverTarget
    );
    return calcSnapWeightedDepthChartMetrics(state, candidateDepth);
  }, [activeSourceCard, hoverTarget, state]);

  const displayMetrics = previewMetrics || baseMetrics;
  const deltaTeamOvr = previewMetrics ? round1(previewMetrics.teamOvr - baseMetrics.teamOvr) : 0;
  const deltaOffOvr = previewMetrics ? round1(previewMetrics.offenseOvr - baseMetrics.offenseOvr) : 0;
  const deltaDefOvr = previewMetrics ? round1(previewMetrics.defenseOvr - baseMetrics.defenseOvr) : 0;
  const deltaSimEdge = previewMetrics ? round1(previewMetrics.simEdgePct - baseMetrics.simEdgePct) : 0;

  const emphasizedSlots = useMemo(
    () => getPackageEmphasizedSlots(activeFormation),
    [activeFormation]
  );

  const activeFormationMeta =
    DEPTH_FORMATION_PACKAGES_META.find((f) => f.id === activeFormation) ||
    DEPTH_FORMATION_PACKAGES_META[0];

  const practiceSquad = state.practiceSquad || [];
  const injuredPlayers = useMemo(
    () => (state.roster || []).filter((p) => p.injuryWeeks > 0),
    [state.roster]
  );

  const tradeSimPlayer = useMemo(() => {
    if (tradeSimPlayerId && playerMap[tradeSimPlayerId]) return playerMap[tradeSimPlayerId];
    if (baseMetrics.highCapBenchCasualties.length > 0) {
      return baseMetrics.highCapBenchCasualties[0].player;
    }
    return (state.roster || []).find((p) => p.onTradeBlock) || null;
  }, [tradeSimPlayerId, playerMap, baseMetrics.highCapBenchCasualties, state.roster]);

  const tradeSimulation = useMemo(
    () => (tradeSimPlayer ? simulateTradeBlockCapAndOffers(tradeSimPlayer, state) : null),
    [tradeSimPlayer, state]
  );

  // System Update 3.7 Memoized Evaluators
  const unitChemistry = useMemo(
    () => evaluateDepthUnitChemistryTethers(state),
    [state]
  );
  const twoWayMetrics = useMemo(() => evaluateTwoWayIronmanMetrics(state), [state]);
  const matchupOverlayData = useMemo(
    () => evaluateNextOpponentDepthMatchups(state, nextOpp),
    [state, nextOpp]
  );
  const modifiedSinceSunday = useMemo(
    () => countModifiedDepthSlotsSinceSunday(state.depthChart, state.lastSundayDepthChart),
    [state.depthChart, state.lastSundayDepthChart]
  );
  const lockedSlotsMap = state.lockedDepthChartSlots || {};
  const lockedSlotCount = Object.values(lockedSlotsMap).filter(Boolean).length;
  const swapHistoryCount = (state.depthChartSwapHistory || []).length;

  const eligibleTwoWayCandidates = useMemo(() => {
    return [...(state.roster || [])]
      .filter((p) => p.injuryWeeks === 0 && isEligibleForTwoWayGadget(p))
      .sort((a, b) => getPlayerAthleticSpeed(b) - getPlayerAthleticSpeed(a) || b.ovr - a.ovr)
      .slice(0, 8);
  }, [state.roster]);

  // Measure Field Formation card centers to draw crisp Live SVG Unit Chemistry Tethers
  useLayoutEffect(() => {
    if (viewMode !== 'FIELD' || unitTab === 'ST') {
      setTetherSegments([]);
      return;
    }
    const computeLines = () => {
      const container = fieldBoardRef.current;
      if (!container) return;
      const cRect = container.getBoundingClientRect();
      if (cRect.width <= 0 || cRect.height <= 0) return;

      const activeUnits = unitChemistry.units.filter((u) => u.unitGroup === unitTab);
      const nextSegs: {
        id: string;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        tier: 'LOCKED_IN' | 'DEVELOPING' | 'BROKEN_NEW';
        sharedWeeks: number;
      }[] = [];

      activeUnits.forEach((unit) => {
        unit.edges.forEach((edge) => {
          const elA = slotCardRefs.current[edge.fromSlotId];
          const elB = slotCardRefs.current[edge.toSlotId];
          if (!elA || !elB) return;
          const rA = elA.getBoundingClientRect();
          const rB = elB.getBoundingClientRect();
          nextSegs.push({
            id: `${unit.unitId}_${edge.fromSlotId}_${edge.toSlotId}`,
            x1: rA.left - cRect.left + rA.width / 2,
            y1: rA.top - cRect.top + rA.height * 0.42,
            x2: rB.left - cRect.left + rB.width / 2,
            y2: rB.top - cRect.top + rB.height * 0.42,
            tier: edge.tier,
            sharedWeeks: edge.sharedWeeks,
          });
        });
      });

      setTetherSegments(nextSegs);
    };

    computeLines();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && fieldBoardRef.current) {
      ro = new ResizeObserver(() => computeLines());
      ro.observe(fieldBoardRef.current);
    }
    window.addEventListener('resize', computeLines);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', computeLines);
    };
  }, [viewMode, unitTab, unitChemistry, state.depthChart]);

  const executeSwapBetweenSlots = (
    from: { slotId: string; tier: 1 | 2 | 3 },
    to: { slotId: string; tier: 1 | 2 | 3 }
  ) => {
    if (from.slotId === to.slotId && from.tier === to.tier) {
      setSelectedCard(null);
      setDraggingCard(null);
      setHoverTarget(null);
      return;
    }

    // Check starter demotion risk BEFORE mutating so we can show the immediate Locker Room alert banner
    const fromSlot = slotMap[from.slotId];
    const toSlot = slotMap[to.slotId];
    let demotedWarning: StarterDemotionWarning | null = null;
    if (fromSlot && from.tier === 1 && to.tier > 1 && fromSlot.string1Id) {
      demotedWarning = evaluateStarterDemotionRisk(
        playerMap[fromSlot.string1Id],
        fromSlot.label,
        state
      );
    } else if (toSlot && to.tier === 1 && from.tier > 1 && toSlot.string1Id) {
      demotedWarning = evaluateStarterDemotionRisk(
        playerMap[toSlot.string1Id],
        toSlot.label,
        state
      );
    }
    if (demotedWarning) {
      setDemotionAlert(demotedWarning);
    }

    if (onDragSwapDepthCards) {
      onDragSwapDepthCards(from, to);
    } else if (from.slotId === to.slotId) {
      const tiers = [from.tier, to.tier].sort((a, b) => a - b);
      const swapKey: '1_2' | '2_3' | '1_3' =
        tiers[0] === 1 && tiers[1] === 2 ? '1_2' : tiers[0] === 2 && tiers[1] === 3 ? '2_3' : '1_3';
      onSwapDepthStrings(from.slotId, swapKey);
    } else {
      const fromPid =
        from.tier === 1 ? fromSlot?.string1Id : from.tier === 2 ? fromSlot?.string2Id : fromSlot?.string3Id;
      if (fromPid) {
        onAssignSlotPlayer(to.slotId, to.tier, fromPid);
      }
    }

    if (from.slotId === to.slotId) {
      const upperTier = Math.min(from.tier, to.tier) as 1 | 2 | 3;
      const lowerTier = Math.max(from.tier, to.tier) as 1 | 2 | 3;
      const demotedPid = upperTier === 1 ? fromSlot?.string1Id : null;
      const demotedPl = demotedPid ? playerMap[demotedPid] : null;
      const isCrisis = upperTier === 1 && isCrisisDemotionCandidate(demotedPl);
      triggerSwapFeedback([
        {
          slotId: from.slotId,
          tier: upperTier,
          direction: 'UP',
          pillText:
            upperTier === 1
              ? '▲ PROMOTED TO 1ST STRING | +OVR / +MORALE'
              : '▲ PROMOTED TO 2ND STRING',
          pillTone: 'EMERALD',
        },
        {
          slotId: to.slotId,
          tier: lowerTier,
          direction: isCrisis ? 'CRISIS' : 'DOWN',
          pillText: isCrisis
            ? '▼ DEMOTED | -18 MORALE / CAPTAIN GRUDGE RISK'
            : '▼ MOVED TO DEPTH',
          pillTone: isCrisis ? 'CRIMSON' : 'AMBER',
        },
      ]);
    } else {
      const toDemotedPl =
        from.tier === 1 && to.tier > 1 && fromSlot?.string1Id
          ? playerMap[fromSlot.string1Id]
          : null;
      const fromDemotedPl =
        to.tier === 1 && from.tier > 1 && toSlot?.string1Id
          ? playerMap[toSlot.string1Id]
          : null;
      const toCrisis = Boolean(toDemotedPl && isCrisisDemotionCandidate(toDemotedPl));
      const fromCrisis = Boolean(fromDemotedPl && isCrisisDemotionCandidate(fromDemotedPl));

      const toDir: 'UP' | 'DOWN' | 'CRISIS' | 'CROSS' =
        to.tier < from.tier ? 'UP' : to.tier > from.tier ? (toCrisis ? 'CRISIS' : 'DOWN') : 'CROSS';
      const fromDir: 'UP' | 'DOWN' | 'CRISIS' | 'CROSS' =
        from.tier < to.tier ? 'UP' : from.tier > to.tier ? (fromCrisis ? 'CRISIS' : 'DOWN') : 'CROSS';

      triggerSwapFeedback([
        {
          slotId: from.slotId,
          tier: from.tier,
          direction: fromDir,
          pillText:
            fromDir === 'UP'
              ? '▲ PROMOTED TO 1ST STRING | +OVR / +MORALE'
              : fromDir === 'CRISIS'
              ? '▼ DEMOTED | -18 MORALE / CAPTAIN GRUDGE RISK'
              : fromDir === 'DOWN'
              ? '▼ MOVED TO DEPTH'
              : undefined,
        },
        {
          slotId: to.slotId,
          tier: to.tier,
          direction: toDir,
          pillText:
            toDir === 'UP'
              ? '▲ PROMOTED TO 1ST STRING | +OVR / +MORALE'
              : toDir === 'CRISIS'
              ? '▼ DEMOTED | -18 MORALE / CAPTAIN GRUDGE RISK'
              : toDir === 'DOWN'
              ? '▼ MOVED TO DEPTH'
              : undefined,
        },
      ]);
    }

    setSelectedCard(null);
    setDraggingCard(null);
    setHoverTarget(null);
  };

  const handleCardClick = (slotId: string, tier: 1 | 2 | 3, playerId: string | null) => {
    if (!selectedCard) {
      if (!playerId) return;
      setSelectedCard({ source: 'DEPTH_SLOT', slotId, tier, playerId });
      return;
    }

    if (selectedCard.source === 'PRACTICE_SQUAD') {
      if (onPromotePracticeSquadPlayer) {
        triggerSwapFeedback([
          {
            slotId,
            tier,
            direction: 'UP',
            pillText: '▲ CALLED UP FROM PRACTICE SQUAD',
            pillTone: 'EMERALD',
          },
        ]);
        onPromotePracticeSquadPlayer(selectedCard.playerId, slotId, tier);
      }
      setSelectedCard(null);
      setHoverTarget(null);
      return;
    }

    if (selectedCard.slotId === slotId && selectedCard.tier === tier) {
      setSelectedCard(null);
      setHoverTarget(null);
      return;
    }

    if (selectedCard.slotId && selectedCard.tier) {
      executeSwapBetweenSlots(
        { slotId: selectedCard.slotId, tier: selectedCard.tier },
        { slotId, tier }
      );
    }
  };

  const handleDropOnSlotCard = (
    e: React.DragEvent,
    targetSlotId: string,
    targetTier: 1 | 2 | 3
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setHoverTarget(null);

    let payload: DepthCardRef | null = draggingCard;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) payload = JSON.parse(raw) as DepthCardRef;
      } catch {
        payload = null;
      }
    }
    if (!payload) return;

    if (payload.source === 'PRACTICE_SQUAD') {
      if (onPromotePracticeSquadPlayer) {
        triggerSwapFeedback([
          {
            slotId: targetSlotId,
            tier: targetTier,
            direction: 'UP',
            pillText: '▲ CALLED UP FROM PRACTICE SQUAD',
            pillTone: 'EMERALD',
          },
        ]);
        onPromotePracticeSquadPlayer(payload.playerId, targetSlotId, targetTier);
      }
      setDraggingCard(null);
      setSelectedCard(null);
      return;
    }

    if (payload.source === 'DEPTH_RESERVE' && payload.playerId) {
      triggerSwapFeedback([
        {
          slotId: targetSlotId,
          tier: targetTier,
          direction: 'UP',
          pillText: `▲ PROMOTED FROM RESERVE DEPTH`,
          pillTone: 'EMERALD',
        },
      ]);
      onAssignSlotPlayer(targetSlotId, targetTier, payload.playerId);
      setDraggingCard(null);
      setSelectedCard(null);
      return;
    }

    if (payload.slotId && payload.tier) {
      executeSwapBetweenSlots(
        { slotId: payload.slotId, tier: payload.tier },
        { slotId: targetSlotId, tier: targetTier }
      );
    }
  };

  const handleDropOnPracticeSquadDock = (e: React.DragEvent) => {
    e.preventDefault();
    setHoverDock(null);
    let payload: DepthCardRef | null = draggingCard || selectedCard;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) payload = JSON.parse(raw) as DepthCardRef;
      } catch {
        payload = null;
      }
    }
    if (payload && payload.source === 'DEPTH_SLOT' && payload.playerId) {
      onDemotePlayerToPracticeSquad?.(payload.playerId);
    }
    setDraggingCard(null);
    setSelectedCard(null);
  };

  const handleDropOnTradeBlockDock = (e: React.DragEvent) => {
    e.preventDefault();
    setHoverDock(null);
    let payload: DepthCardRef | null = draggingCard || selectedCard;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) payload = JSON.parse(raw) as DepthCardRef;
      } catch {
        payload = null;
      }
    }
    if (payload && payload.source === 'DEPTH_SLOT' && payload.playerId) {
      setTradeSimPlayerId(payload.playerId);
      const targetPlayer = playerMap[payload.playerId];
      if (targetPlayer && !targetPlayer.onTradeBlock) {
        onToggleTradeBlockFromDepthChart?.(payload.playerId);
      }
    }
    setDraggingCard(null);
    setSelectedCard(null);
  };

  const handleTriggerAutoSort = (mode: DepthChartAutoSortMode) => {
    if (onAutoSortDepthChart) {
      onAutoSortDepthChart(mode);
    } else {
      const sorted = buildAutoSortedDepthChart(state, mode);
      sorted.forEach((s) => {
        if (s.string1Id) onAssignSlotPlayer(s.slotId, 1, s.string1Id);
      });
    }
  };

  const renderMiniPlayerCard = (
    slot: DepthChartSlot,
    tier: 1 | 2 | 3,
    playerId: string | null,
    compact = false
  ) => {
    const player = playerId ? playerMap[playerId] || null : null;
    const starterPlayer = slot.string1Id ? playerMap[slot.string1Id] || null : null;
    const isHigherOvrThanStarter = Boolean(
      tier > 1 && player && starterPlayer && player.ovr > starterPlayer.ovr
    );
    const higherOvrDiff =
      isHigherOvrThanStarter && player && starterPlayer ? player.ovr - starterPlayer.ovr : 0;
    const slotDetail = displayMetrics.slotDetails[slot.slotId];
    const effOvr =
      tier === 1
        ? slotDetail?.s1EffectiveOvr
        : tier === 2
        ? slotDetail?.s2EffectiveOvr
        : slotDetail?.s3EffectiveOvr;
    const oopEval =
      tier === 1 ? slotDetail?.s1Oop : tier === 2 ? slotDetail?.s2Oop : slotDetail?.s3Oop;

    const isSelected =
      selectedCard?.source === 'DEPTH_SLOT' &&
      selectedCard.slotId === slot.slotId &&
      selectedCard.tier === tier;
    const isHoveredDrop =
      hoverTarget?.slotId === slot.slotId && hoverTarget?.tier === tier;

    // Preview if the currently dragged/selected player would be out-of-position here
    const incomingPlayer = activeSourceCard
      ? activeSourceCard.source === 'PRACTICE_SQUAD'
        ? practiceSquad.find((p) => p.id === activeSourceCard.playerId)
        : playerMap[activeSourceCard.playerId]
      : null;
    const incomingWouldBeOop =
      isHoveredDrop &&
      incomingPlayer &&
      slot.slotId !== 'KR_PR' &&
      !slot.eligiblePositions.includes(incomingPlayer.pos);

    const capHitM = player ? calcPlayerCapHit(player) : 0;
    // Patch 6.4.7: NEVER flag a 1st-string starter anywhere on the depth chart as "$10M+ BENCH"
    const isHighCapBench = Boolean(
      player && tier > 1 && capHitM >= 10.0 && !allStarterIds.has(player.id)
    );
    const hasNltbe = Boolean(
      player && ((player.nltbeIncentiveM || 0) > 0 || (player.perGameRosterBonusM || 0) > 0)
    );
    const jerseyNum = player ? getPlayerDeterministicJerseyNumber(player) : 0;

    const isBeingDragged =
      draggingCard?.source === 'DEPTH_SLOT' &&
      draggingCard.slotId === slot.slotId &&
      draggingCard.tier === tier;
    const cellKey = `${slot.slotId}-${tier}`;
    const swapAnimEntry = recentSwappedCells[cellKey];
    const floatingPill = floatingPills[cellKey];
    const swapAnimClass = swapAnimEntry
      ? swapAnimEntry.direction === 'UP'
        ? `depth-swap-anim-up-${swapAnimEntry.parity} ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/20`
        : swapAnimEntry.direction === 'CRISIS'
        ? `depth-swap-anim-crisis-${swapAnimEntry.parity} ring-2 ring-rose-500 shadow-lg shadow-rose-500/25`
        : swapAnimEntry.direction === 'DOWN'
        ? `depth-swap-anim-down-${swapAnimEntry.parity}`
        : `depth-swap-anim-cross-${swapAnimEntry.parity}`
      : '';

    const isSlotLocked = Boolean(lockedSlotsMap[slot.slotId]);
    const twoWayAssignment = player ? state.twoWayGadgetAssignments?.[player.id] : undefined;
    const isTwoWayEligible = Boolean(player && isEligibleForTwoWayGadget(player));
    const matchupComp =
      showMatchupOverlay && tier === 1 ? matchupOverlayData.comparisons[slot.slotId] : undefined;

    const matchupCardHighlight =
      matchupComp?.classification === 'EXPLOIT'
        ? 'ring-2 ring-emerald-400/90 border-emerald-400 bg-emerald-950/35 shadow-[0_0_20px_rgba(16,185,129,0.28)]'
        : matchupComp?.classification === 'LIABILITY'
        ? 'ring-2 ring-rose-500/90 border-rose-500 bg-rose-950/35 shadow-[0_0_20px_rgba(244,63,94,0.28)]'
        : '';

    const dropHighlightClass = isHoveredDrop
      ? incomingWouldBeOop
        ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-950/50 shadow-[0_0_16px_rgba(245,158,11,0.35)] -translate-y-0.5 scale-[1.01]'
        : 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-950/50 shadow-[0_0_16px_rgba(16,185,129,0.35)] -translate-y-0.5 scale-[1.01]'
      : isSelected
      ? 'ring-2 ring-sky-400 border-sky-400 bg-sky-950/45 shadow-[0_0_14px_rgba(56,189,248,0.3)] -translate-y-0.5'
      : isBeingDragged
      ? 'opacity-55 scale-[0.98] border-sky-500/60 bg-slate-900/70'
      : matchupCardHighlight
      ? matchupCardHighlight
      : twoWayAssignment
      ? 'border-cyan-400/75 bg-cyan-950/20 shadow-[0_0_14px_rgba(34,211,238,0.18)] hover:border-cyan-300'
      : isHighCapBench
      ? 'border-rose-500/60 bg-rose-950/25 hover:border-rose-400'
      : !player
      ? 'border-dashed border-slate-800/90 bg-slate-950/50 hover:border-slate-600'
      : tier === 1
      ? 'border-slate-700/90 bg-slate-900/95 hover:border-emerald-500/60'
      : 'border-slate-800/90 bg-slate-950/85 hover:border-slate-600';

    const tierLabel = tier === 1 ? '1ST' : tier === 2 ? '2ND' : '3RD';
    const tierBadgeClass =
      tier === 1
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
        : tier === 2
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
        : 'bg-slate-800 text-slate-400 border-slate-700';

    const canMoveUp = Boolean(player && tier > 1);
    const canMoveDown = Boolean(
      player && ((tier === 1 && slot.string2Id) || (tier === 2 && slot.string3Id))
    );
    const schemeShort = player
      ? getPlayerSchemeFit(
          player,
          state.staff,
          state.gamePlan?.offensivePlan,
          state.gamePlan?.defensivePlan
        ).shortBadge
      : '';
    const staPct = player ? Math.max(10, 100 - Math.round(player.fatigue)) : 100;

    return (
      <div
        key={`${slot.slotId}-${tier}`}
        data-testid={`depth-card-${slot.slotId}-${tier}`}
        draggable={Boolean(player)}
        onDragStart={(e) => {
          if (!player) return;
          const ref: DepthCardRef = {
            source: 'DEPTH_SLOT',
            slotId: slot.slotId,
            tier,
            playerId: player.id,
          };
          setDraggingCard(ref);
          try {
            e.dataTransfer.setData('application/json', JSON.stringify(ref));
            e.dataTransfer.effectAllowed = 'move';
          } catch {
            // ignore synthetic drag events
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (hoverTarget?.slotId !== slot.slotId || hoverTarget?.tier !== tier) {
            setHoverTarget({ slotId: slot.slotId, tier });
          }
        }}
        onDragLeave={() => {
          if (hoverTarget?.slotId === slot.slotId && hoverTarget?.tier === tier) {
            setHoverTarget(null);
          }
        }}
        onDrop={(e) => handleDropOnSlotCard(e, slot.slotId, tier)}
        onDragEnd={() => {
          setDraggingCard(null);
          setHoverTarget(null);
          setHoverDock(null);
        }}
        onMouseEnter={() => {
          if (selectedCard && !(selectedCard.slotId === slot.slotId && selectedCard.tier === tier)) {
            setHoverTarget({ slotId: slot.slotId, tier });
          }
        }}
        onMouseLeave={() => {
          if (selectedCard && hoverTarget?.slotId === slot.slotId && hoverTarget?.tier === tier) {
            setHoverTarget(null);
          }
        }}
        onClick={() => handleCardClick(slot.slotId, tier, player?.id || null)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick(slot.slotId, tier, player?.id || null);
          }
        }}
        className={`relative rounded-lg border transition-all duration-150 ease-out cursor-grab active:cursor-grabbing select-none ${
          compact ? 'px-2.5 py-1.5' : 'px-2.5 py-1.5'
        } ${dropHighlightClass} ${swapAnimClass}`}
      >
        {/* Animated Floating Micro-Pill on Promotion / Demotion */}
        {floatingPill && (
          <div
            key={floatingPill.nonce}
            className={`depth-float-pill pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-2 py-0.5 rounded-full text-[9px] font-black tracking-wide border shadow-lg ${
              floatingPill.tone === 'EMERALD'
                ? 'bg-emerald-950/95 text-emerald-200 border-emerald-400 shadow-emerald-500/30'
                : floatingPill.tone === 'CRIMSON'
                ? 'bg-rose-950/95 text-rose-200 border-rose-400 shadow-rose-500/35'
                : 'bg-amber-950/95 text-amber-200 border-amber-400 shadow-amber-500/30'
            }`}
          >
            {floatingPill.text}
          </div>
        )}

        {player ? (
          <div className="space-y-1">
            {/* PATCH v7.0.5 LINE 1: [1ST/2ND/3RD] + OVR Badge on Left | [▲][▼] + [⇄ Trade] on Right */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className={`px-1 py-0.5 rounded text-[9px] font-black border shrink-0 ${tierBadgeClass}`}
                >
                  {tierLabel}
                </span>
                <span
                  data-testid={`depth-card-ovr-${slot.slotId}-${tier}`}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-black font-mono tabular-nums leading-none whitespace-nowrap shrink-0 ${getTierOvrBadgeColor(
                    player.ovr
                  )}`}
                  title={`Base OVR: ${player.ovr} | Potential: ${player.pot} | Scheme-Adjusted: ${effOvr ?? player.ovr}`}
                >
                  {player.ovr} OVR
                  {showExactOvr && effOvr !== undefined && effOvr !== player.ovr && (
                    <span
                      className={`ml-0.5 text-[8px] ${
                        effOvr > player.ovr ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {effOvr > player.ovr ? '+' : ''}
                      {effOvr - player.ovr}
                    </span>
                  )}
                </span>
                {player.captainSlot && (
                  <span
                    title="Team Captain"
                    className="px-1 rounded text-[8px] font-black bg-amber-400/20 text-amber-300 border border-amber-400/50 shrink-0"
                  >
                    C
                  </span>
                )}
                {tier === 1 && isSlotLocked && (
                  <span
                    title="Starter Slot Locked against Auto-Sort"
                    className="text-[9px] shrink-0"
                  >
                    🔒
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {canMoveUp && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickSwapStrings(slot.slotId, tier === 2 ? '1_2' : '2_3');
                    }}
                    title={`Promote ${player.name} up one string`}
                    className="px-1 py-0.5 rounded bg-slate-800 hover:bg-emerald-600/40 border border-slate-700 hover:border-emerald-400/60 text-[8px] font-black text-emerald-300 leading-none transition-colors cursor-pointer"
                  >
                    ▲
                  </button>
                )}
                {canMoveDown && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickSwapStrings(slot.slotId, tier === 1 ? '1_2' : '2_3');
                    }}
                    title={`Move ${player.name} down one string`}
                    className="px-1 py-0.5 rounded bg-slate-800 hover:bg-amber-600/35 border border-slate-700 hover:border-amber-400/60 text-[8px] font-black text-slate-400 hover:text-amber-200 leading-none transition-colors cursor-pointer"
                  >
                    ▼
                  </button>
                )}
                <button
                  type="button"
                  data-testid="depth-chart-simulate-trade-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenTradeMachineForPlayer) {
                      onOpenTradeMachineForPlayer(player.id);
                    } else {
                      setBenchCasualtyModalPlayerId(player.id);
                    }
                  }}
                  title={`Simulate Trade — Open Trade Machine with ${player.name} pre-loaded`}
                  className="px-1 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/35 border border-sky-500/40 text-[8px] font-black text-sky-300 leading-none transition-colors cursor-pointer whitespace-nowrap"
                >
                  ⇄ Trade
                </button>
              </div>
            </div>

            {/* PATCH v7.0.5 LINE 2: Full-Width Player Name (#Jersey Full Name — Zero 1-Letter Truncation!) */}
            <div className="w-full min-w-0 flex items-center gap-1.5">
              {tier === 1 && (
                <NoirPortraitCard
                  personId={player.id}
                  name={player.name}
                  roleLabel={player.pos}
                  entityType="PLAYER"
                  age={player.age}
                  jerseyNumber={jerseyNum}
                  isCaptain={Boolean(player.captainSlot)}
                  teamColor={state.owners.find((o) => o.id === state.userTeamId)?.color || '#10b981'}
                  teamAbbr={state.owners.find((o) => o.id === state.userTeamId)?.abbr || 'NFU'}
                  size="sm"
                  hideBottomStamp
                  className="!w-11 !h-12 !rounded-lg"
                />
              )}
              <button
                type="button"
                data-testid={`depth-card-player-name-${slot.slotId}-${tier}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenRpgModal?.({ entityType: 'PLAYER', entityId: player.id });
                }}
                title={`${player.name} (#${jerseyNum}) — Open 6-Tab Player Analytics & RPG Dossier`}
                className="block min-w-0 flex-1 truncate text-left text-xs font-extrabold text-white hover:text-emerald-300 leading-snug transition-colors cursor-pointer"
              >
                <span className="font-mono text-[10px] font-bold text-slate-400 mr-1">
                  #{jerseyNum}
                </span>
                {player.name}
              </button>
            </div>

            {/* MADDEN / NCAA LINE 2: Compact Single-Line Telemetry Metadata */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9px] font-mono text-slate-400 leading-tight">
              <span
                data-testid="depth-card-playstyle-badge"
                className="text-cyan-300 font-semibold leading-tight"
              >
                {getPlayerPlaystyleArchetype(player)}
              </span>
              <span className="text-slate-600">·</span>
              <span
                data-testid="depth-card-scheme-fit-badge"
                className="text-slate-200 font-semibold"
              >
                {schemeShort}
              </span>
              <span className="text-slate-600">·</span>
              <span className="tabular-nums">Age {player.age}</span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300/90 font-bold tabular-nums">POT {player.pot}</span>
              <span className="text-slate-600">·</span>
              <span
                className={`font-bold tabular-nums ${
                  isHighCapBench ? 'text-rose-300' : 'text-slate-300'
                }`}
              >
                {fmtM(capHitM)}
              </span>
              <span className="text-slate-600">·</span>
              {player.injuryWeeks > 0 ? (
                <span className="text-rose-300 font-bold">INJ {player.injuryWeeks}w</span>
              ) : (
                <span className={player.fatigue > 45 ? 'text-amber-300' : 'text-emerald-400/90'}>
                  STA {staPct}%
                </span>
              )}
              {hasNltbe && (
                <span
                  title={`Incentive / 48-Man Bonus: ${player.incentiveMetric || 'Playtime Bonus'}`}
                  className="px-1 rounded bg-violet-500/20 text-violet-300 border border-violet-500/40 text-[8px] font-bold"
                >
                  NLTBE
                </span>
              )}
              {oopEval && oopEval.relation !== 'NATURAL' && (
                <span
                  className={`px-1 rounded text-[8px] font-bold border ${
                    oopEval.isCrossTrained
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {oopEval.isCrossTrained
                    ? '✓ X-Trained'
                    : `OOP -${oopEval.penaltyOvr}`}
                </span>
              )}
              {isHighCapBench && (
                <span className="px-1 rounded text-[8px] font-black bg-rose-500/25 text-rose-200 border border-rose-500/50">
                  $10M+ BENCH
                </span>
              )}
              {tier === 1 && isTwoWayEligible && onToggleTwoWayGadgetRole && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTwoWayGadgetRole(player.id);
                  }}
                  title={
                    twoWayAssignment
                      ? `Active Two-Way Role: ${twoWayAssignment.roleLabel} (Click to remove)`
                      : `Assign Two-Way / Gadget Ironman Package (SPD ${getPlayerAthleticSpeed(player)})`
                  }
                  className={`px-1 rounded text-[8px] font-black border transition-colors ${
                    twoWayAssignment
                      ? 'bg-cyan-500/30 text-cyan-100 border-cyan-400 hover:bg-cyan-500/45'
                      : 'bg-slate-800/90 text-cyan-300 border-cyan-500/35 hover:border-cyan-400'
                  }`}
                >
                  {twoWayAssignment ? '⚡ 2-Way' : '+ 2-Way'}
                </button>
              )}
            </div>

            {/* Higher OVR Backup Alert Badge */}
            {isHigherOvrThanStarter && (
              <button
                type="button"
                data-testid={`depth-higher-ovr-alert-${slot.slotId}-${tier}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleQuickSwapStrings(slot.slotId, tier === 2 ? '1_2' : '1_3');
                }}
                className="w-full px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/70 text-[9px] font-black text-amber-200 flex items-center justify-between gap-1 transition-colors"
                title={`Higher numeric OVR than 1st-string starter ${starterPlayer?.name} (${starterPlayer?.ovr} OVR). Click to promote immediately!`}
              >
                <span>⬆️ +{higherOvrDiff} OVR vs Starter</span>
                <span className="font-mono text-emerald-300">Start →</span>
              </button>
            )}

            {/* Next-Opponent Matchup Exploit / Protection Liability Banner */}
            {matchupComp && matchupComp.classification !== 'NEUTRAL' && (
              <div
                data-testid={`depth-matchup-badge-${slot.slotId}`}
                className={`px-1.5 py-0.5 rounded text-[9px] font-black border leading-tight ${
                  matchupComp.classification === 'EXPLOIT'
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60'
                    : 'bg-rose-500/20 text-rose-200 border-rose-400/60'
                }`}
              >
                {matchupComp.badgeText}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-500 py-0.5">
            <span className={`px-1 py-0.5 rounded text-[9px] font-black border ${tierBadgeClass}`}>
              {tierLabel}
            </span>
            <span className="truncate italic text-[9px]">
              — Empty Slot (+ Sign FA / Promote PS)
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderFieldFormationSlotCard = (slotId: string) => {
    const slot = slotMap[slotId];
    if (!slot) return null;
    const detail = displayMetrics.slotDetails[slotId];
    const isEmphasized = emphasizedSlots.has(slotId);
    const coach = state.staff.find((s) => s.id === slot.coachId);
    const isLocked = Boolean(lockedSlotsMap[slot.slotId]);
    const matchupComp = showMatchupOverlay ? matchupOverlayData.comparisons[slot.slotId] : undefined;

    const slotSwapParity = recentSwappedSlots[slot.slotId];

    return (
      <div
        key={slot.slotId}
        ref={(el) => {
          slotCardRefs.current[slot.slotId] = el;
        }}
        className={`relative z-20 rounded-xl border backdrop-blur-sm p-2 transition-all duration-200 flex flex-col gap-1.5 ${
          matchupComp?.classification === 'EXPLOIT'
            ? 'border-emerald-400/80 bg-slate-950/92 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
            : matchupComp?.classification === 'LIABILITY'
            ? 'border-rose-500/80 bg-slate-950/92 shadow-[0_0_24px_rgba(244,63,94,0.22)]'
            : isLocked
            ? 'border-amber-400/65 bg-slate-950/92 shadow-[0_0_18px_rgba(245,158,11,0.16)]'
            : isEmphasized
            ? 'border-emerald-500/50 bg-slate-950/90 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
            : 'border-slate-800/95 bg-slate-950/85'
        } ${slotSwapParity ? `depth-slot-swap-glow-${slotSwapParity}` : ''}`}
      >
        {/* Slot Header */}
        <div className="flex items-center justify-between gap-1 border-b border-slate-800/80 pb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-black text-[10px] tracking-wider border border-slate-700">
              {slot.slotId.replace('_', ' ')}
            </span>
            <span
              className="text-[10px] font-mono font-bold text-slate-300 tabular-nums"
              title="Snap-Weighted Unit Score (75% 1st / 20% 2nd / 5% 3rd)"
            >
              {detail?.weightedOvr?.toFixed(1) ?? '75.0'}
            </span>
            {isEmphasized && (
              <span
                title={`Featured in ${activeFormationMeta.label}`}
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
              />
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {coach && (
              <span className="hidden xl:inline text-[9px] text-slate-500 truncate max-w-[60px]">
                {extractDisplaySurname(coach.name)}
              </span>
            )}
            <button
              type="button"
              data-testid={`depth-lock-slot-${slot.slotId}`}
              onClick={() => onToggleDepthSlotLock?.(slot.slotId)}
              title={
                isLocked
                  ? `Unlock ${slot.slotId} (currently protected from Auto-Sort)`
                  : `Lock/Pin ${slot.slotId} Starter (protects from Auto-Sort presets)`
              }
              className={`px-1.5 py-0.5 rounded border text-[9px] font-black transition-colors ${
                isLocked
                  ? 'bg-amber-500/25 border-amber-400/70 text-amber-200 hover:bg-amber-500/35'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
              }`}
            >
              {isLocked ? '🔒' : '🔓'}
            </button>
            <button
              type="button"
              onClick={() => handleQuickSwapStrings(slot.slotId, '1_2')}
              title={`Quick Swap ${slot.slotId} 1st ↔ 2nd String`}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 hover:border-emerald-500/50 text-[9px] font-bold text-slate-300 hover:text-emerald-200 transition-colors"
            >
              1↔2
            </button>
          </div>
        </div>

        {/* 1st / 2nd / 3rd String Draggable Mini Cards */}
        {renderMiniPlayerCard(slot, 1, slot.string1Id, true)}
        {renderMiniPlayerCard(slot, 2, slot.string2Id, true)}
        {renderMiniPlayerCard(slot, 3, slot.string3Id, true)}

        {/* Patch 6.4.7: Expandable 4th–6th+ String Deep Reserve Strip right inside Field Card */}
        {(slotExtraDepthMap[slot.slotId]?.length || 0) > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              data-testid={`depth-field-reserve-toggle-${slot.slotId}`}
              onClick={() =>
                setExpandedReserveSlots((prev) => ({
                  ...prev,
                  [slot.slotId]: !prev[slot.slotId],
                }))
              }
              className="w-full px-2 py-1 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-[9px] font-mono font-bold text-cyan-300 flex items-center justify-between transition-colors"
            >
              <span>
                +{slotExtraDepthMap[slot.slotId].length} Reserve Depth (4th–
                {slotExtraDepthMap[slot.slotId].length + 3}th String)
              </span>
              <span>{expandedReserveSlots[slot.slotId] ? '▲' : '▼'}</span>
            </button>
            {expandedReserveSlots[slot.slotId] && (
              <div className="mt-1 space-y-1">
                {slotExtraDepthMap[slot.slotId].map((extraPl, idx) => (
                  <div
                    key={extraPl.id}
                    draggable
                    onDragStart={(e) => {
                      const ref: DepthCardRef = {
                        source: 'DEPTH_RESERVE',
                        slotId: slot.slotId,
                        playerId: extraPl.id,
                      };
                      setDraggingCard(ref);
                      try {
                        e.dataTransfer.setData('application/json', JSON.stringify(ref));
                        e.dataTransfer.effectAllowed = 'move';
                      } catch {
                        // ignore synthetic drag events
                      }
                    }}
                    onDragEnd={() => {
                      setDraggingCard(null);
                      setHoverTarget(null);
                    }}
                    className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-slate-950/90 border border-slate-800/90 hover:border-cyan-500/40 text-[10px] cursor-grab"
                  >
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-[8px] font-black text-slate-300 shrink-0">
                        {idx + 4}TH
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenRpgModal?.({ entityType: 'PLAYER', entityId: extraPl.id })}
                        className="truncate text-left font-semibold text-slate-200 hover:text-emerald-300"
                      >
                        #{getPlayerDeterministicJerseyNumber(extraPl)} {extraPl.name}
                      </button>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 font-mono">
                      <span
                        className={`px-1 py-0.2 rounded border text-[9px] font-black ${getTierOvrBadgeColor(
                          extraPl.ovr
                        )}`}
                      >
                        {extraPl.ovr}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePromoteReserveToSlot(slot, extraPl)}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/40 text-[8px] font-black text-emerald-300"
                      >
                        ▲
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const slotMatchesPositionFilter = (slot: DepthChartSlot): boolean => {
    if (positionFilter === 'ALL') return true;
    if (positionFilter === 'KP') return slot.slotId === 'K' || slot.slotId === 'P' || slot.slotId === 'KR_PR';
    return slot.eligiblePositions.includes(positionFilter);
  };

  const rawFieldRows =
    unitTab === 'OFF' ? OFF_FIELD_ROWS : unitTab === 'DEF' ? DEF_FIELD_ROWS : ST_FIELD_ROWS;

  const activeFieldRows = useMemo(() => {
    if (positionFilter === 'ALL') return rawFieldRows;
    return rawFieldRows
      .map((row) => ({
        ...row,
        slots: row.slots.filter((sid) => {
          const s = slotMap[sid];
          return s ? slotMatchesPositionFilter(s) : false;
        }),
      }))
      .filter((row) => row.slots.length > 0);
  }, [rawFieldRows, positionFilter, slotMap]);

  const filteredMatrixSlots = useMemo(
    () =>
      (state.depthChart || []).filter(
        (s) => s.unit === unitTab && slotMatchesPositionFilter(s)
      ),
    [state.depthChart, unitTab, positionFilter]
  );

  const salaryCap = Math.max(100, state.salaryCap || 255);
  const startersBarPct = Math.min(100, (displayMetrics.startersCapHitM / salaryCap) * 100);
  const backupsBarPct = Math.min(
    100 - startersBarPct,
    (displayMetrics.backupsCapHitM / salaryCap) * 100
  );
  const deadInjBarPct = Math.min(
    100 - startersBarPct - backupsBarPct,
    (displayMetrics.injuredDeadCapM / salaryCap) * 100
  );

  const activeAuthorityMode = state.depthChartAuthorityMode || localAuthorityMode;
  const hcStaff = useMemo(
    () => (state.staff || []).find((s) => s.role === 'HC' || s.role.includes('Head Coach')) || state.staff?.[0] || null,
    [state.staff]
  );
  const gmStaff = useMemo(
    () => (state.staff || []).find((s) => s.role === 'GM' || s.role.includes('General Manager')) || null,
    [state.staff]
  );
  const benchCasualtyModalSim = useMemo(() => {
    if (!benchCasualtyModalPlayerId) return null;
    const item = baseMetrics.highCapBenchCasualties.find((c) => c.player.id === benchCasualtyModalPlayerId);
    const targetPlayer = item?.player || playerMap[benchCasualtyModalPlayerId];
    if (!targetPlayer) return null;
    const sim = simulateTradeBlockCapAndOffers(targetPlayer, state);
    if (!sim) return null;
    return {
      item: item || null,
      sim,
    };
  }, [benchCasualtyModalPlayerId, baseMetrics.highCapBenchCasualties, playerMap, state]);

  return (
    <div className="flex flex-col gap-4" data-testid="visual-depth-chart-board">
      {/* =================================================================== */}
      {/* TOP (ORDER 1): COMPACT FORMATION TOOLBAR (ABOVE THE BOARD)          */}
      {/* =================================================================== */}
      <div className="order-1 rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'OFF', label: 'Offense (11)' },
              { id: 'DEF', label: 'Defense (12)' },
              { id: 'ST', label: 'Special Teams' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`depth-unit-${tab.id}`}
              onClick={() => {
                setUnitTab(tab.id);
                setPositionFilter('ALL');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-all cursor-pointer ${
                unitTab === tab.id && positionFilter === 'ALL'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/60'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 ml-1">
            <button
              type="button"
              data-testid="depth-view-field-btn"
              onClick={() => setViewMode('FIELD')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                viewMode === 'FIELD'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🏟️ Field Board
            </button>
            <button
              type="button"
              data-testid="depth-view-matrix-btn"
              onClick={() => setViewMode('MATRIX')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                viewMode === 'MATRIX'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              📋 4-Deep Matrix
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="depth-undo-swap-btn"
            disabled={swapHistoryCount === 0}
            onClick={() => onUndoLastDepthSwap?.()}
            className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-all ${
              swapHistoryCount > 0
                ? 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/50 text-sky-200 cursor-pointer'
                : 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            ↩️ Undo {swapHistoryCount > 0 ? `(${swapHistoryCount})` : ''}
          </button>
          <button
            type="button"
            data-testid="depth-revert-sunday-btn"
            onClick={() => onRevertToLastSundayLineup?.()}
            className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 transition-colors cursor-pointer"
          >
            🔄 Revert Sunday
          </button>
          <span
            data-testid="depth-modified-slots-badge"
            className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold border ${
              modifiedSinceSunday.count > 0
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-slate-950 text-slate-400 border-slate-800'
            }`}
          >
            Mod: {modifiedSinceSunday.count}
          </span>
          {lockedSlotCount > 0 && (
            <span className="px-2 py-1 rounded-md text-[10px] font-mono font-bold border bg-amber-500/15 text-amber-200 border-amber-400/50">
              🔒 {lockedSlotCount}
            </span>
          )}
          <button
            type="button"
            data-testid="depth-matchup-overlay-toggle"
            onClick={() => {
              playExecutiveSoundCue('CARD_SNAP', state.soundMuted, state.leagueSettings?.sfxVolumePct ?? 75);
              setShowMatchupOverlay((v) => !v);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-black border transition-all cursor-pointer ${
              showMatchupOverlay
                ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400'
                : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700 hover:border-emerald-500/50'
            }`}
          >
            🎯 Matchup vs. {matchupOverlayData.opponent?.abbr || 'OPP'}{showMatchupOverlay ? ' · ON' : ''}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ORDER 3 (BELOW FORMATION BOARD): 3-COLUMN UTILITY ROW               */}
      {/* Left: Depth Chart Authority & Tactical Auto-Set Controls            */}
      {/* Center: Position Coach Face-to-Face Owner RPG Meetings              */}
      {/* Right: Depth Chart Impact Telemetry                                 */}
      {/* =================================================================== */}
      <div
        data-testid="formation-board-3col-utility-row"
        className="order-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start"
      >
        {/* LEFT COLUMN: Depth Chart Authority + Tactical Formation / Auto-Set Controls */}
        <div
          data-testid="depth-chart-authority-bar"
          className="lg:col-span-4 min-w-0 rounded-xl border border-emerald-500/35 bg-slate-900/95 p-3.5 space-y-3"
        >
          <div className="space-y-1">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
              📋 Depth Chart Authority &amp; Auto-Lineup
            </div>
            <div className="text-[11px] font-mono text-slate-300">
              Active:{' '}
              <strong className="text-emerald-300">
                {activeAuthorityMode === 'HC_DELEGATED_AUTO'
                  ? `HC ${hcStaff?.name || 'Head Coach'} (Auto)`
                  : 'Owner / GM Manual'}
              </strong>
              {hcStaff && (
                <>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => onOpenRpgModal?.({ entityType: 'STAFF', entityId: hcStaff.id })}
                    className="font-bold text-emerald-300 hover:text-emerald-200 underline decoration-dotted cursor-pointer"
                  >
                    HC {hcStaff.name}
                  </button>
                </>
              )}
              {gmStaff && (
                <>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => onOpenRpgModal?.({ entityType: 'STAFF', entityId: gmStaff.id })}
                    className="font-bold text-sky-300 hover:text-sky-200 underline decoration-dotted cursor-pointer"
                  >
                    GM {gmStaff.name}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="depth-authority-manual-btn"
              onClick={() => {
                setLocalAuthorityMode('OWNER_GM_MANUAL');
                onSetDepthChartAuthorityMode?.('OWNER_GM_MANUAL');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                activeAuthorityMode === 'OWNER_GM_MANUAL'
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-emerald-500/50'
              }`}
            >
              👑 Manual Control
            </button>
            <button
              type="button"
              data-testid="depth-authority-hc-btn"
              onClick={() => {
                setLocalAuthorityMode('HC_DELEGATED_AUTO');
                onSetDepthChartAuthorityMode?.('HC_DELEGATED_AUTO');
                handleTriggerAutoSort('BEST_SCHEME_OVR');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                activeAuthorityMode === 'HC_DELEGATED_AUTO'
                  ? 'bg-sky-600 text-white border-sky-400'
                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-sky-500/50'
              }`}
            >
              🧢 Delegate to HC
            </button>
          </div>

          {/* Tactical Formation Package Selector */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Tactical Formation Package
            </div>
            <div className="flex flex-wrap gap-1">
              {DEPTH_FORMATION_PACKAGES_META.map((pkg) => {
                const active = activeFormation === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    data-testid={`depth-formation-${pkg.id}`}
                    onClick={() => onSetDepthFormationPackage?.(pkg.id)}
                    title={`${pkg.description} — ${pkg.simFocus}`}
                    className={`px-2 py-1 rounded text-[10.5px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                        : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {pkg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-Set Buttons + Practice Reps */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              1-Click Auto-Set &amp; {unitTab} Practice Reps
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="depth-autosort-best-btn"
                onClick={() => handleTriggerAutoSort('BEST_SCHEME_OVR')}
                className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[10.5px] font-bold text-emerald-300 cursor-pointer"
              >
                🏆 Best OVR
              </button>
              <button
                type="button"
                data-testid="depth-autosort-youth-btn"
                onClick={() => handleTriggerAutoSort('YOUTH_DEV')}
                className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-[10.5px] font-bold text-sky-300 cursor-pointer"
              >
                🌱 Youth Dev
              </button>
              <button
                type="button"
                data-testid="depth-autosort-cap-btn"
                onClick={() => handleTriggerAutoSort('CAP_INCENTIVE_PROTECT')}
                className="px-2 py-1 rounded bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/40 text-[10.5px] font-bold text-violet-300 cursor-pointer"
              >
                💰 Cap Protect
              </button>
              <div className="flex items-center gap-1 ml-auto">
                {(['90_10', '70_30', '50_50'] as PracticeRepMode[]).map((mode) => {
                  const active = state.practiceReps?.[unitTab] === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangePracticeReps(unitTab, mode)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {mode.replace('_', '/')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Compact Position Room Quick Filter */}
          <div data-testid="depth-madden-pos-filter-bar" className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-800">
            {(
              [
                { id: 'QB', label: 'QB', unit: 'OFF' },
                { id: 'RB', label: 'RB', unit: 'OFF' },
                { id: 'WR', label: 'WR', unit: 'OFF' },
                { id: 'TE', label: 'TE', unit: 'OFF' },
                { id: 'OL', label: 'OL', unit: 'OFF' },
                { id: 'DL', label: 'DL', unit: 'DEF' },
                { id: 'LB', label: 'LB', unit: 'DEF' },
                { id: 'CB', label: 'CB', unit: 'DEF' },
                { id: 'S', label: 'S', unit: 'DEF' },
                { id: 'KP', label: 'K/P', unit: 'ST' },
              ] as const
            ).map((posItem) => {
              const active = positionFilter === posItem.id;
              const cnt = positionCounts[posItem.id] || 0;
              return (
                <button
                  key={posItem.id}
                  type="button"
                  data-testid={`depth-pos-filter-${posItem.id}`}
                  onClick={() => {
                    if (active) {
                      setPositionFilter('ALL');
                    } else {
                      setUnitTab(posItem.unit);
                      setPositionFilter(posItem.id);
                    }
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-950/75 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {posItem.label} ({cnt})
                </button>
              );
            })}
          </div>
        </div>

        {/* CENTER COLUMN: Position Coach Face-to-Face Owner RPG Meetings */}
        <div
          data-testid="formation-position-coach-rpg-col"
          className="lg:col-span-4 min-w-0 rounded-xl border border-slate-800 bg-slate-900/95 p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="text-xs font-black uppercase tracking-wider text-sky-300">
              🗣️ Position Coach Face-to-Face Owner RPG
            </div>
            <span className="text-[10px] font-mono text-slate-400">1-Click Meet</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Summon any position room coach for immediate development feedback, scheme adjustments, or morale intervention:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {state.staff
              .filter((s) => s.bearsTier === 4 || s.id === 'db_coach')
              .map((coach) => (
                <button
                  key={coach.id}
                  type="button"
                  onClick={() =>
                    onOpenRpgModal?.({ entityType: 'STAFF', entityId: coach.id })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#0b101b] hover:bg-emerald-600 text-slate-200 hover:text-[#060911] border border-[#1f2b3e] text-[11px] font-mono flex items-center justify-between gap-1.5 transition cursor-pointer text-left min-w-0"
                >
                  <span className="truncate font-semibold">
                    💬 {coach.positionGroup || coach.role.split(' ')[0]}: {coach.name.split(' ')[1] || coach.name}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-400 shrink-0">
                    {coach.teachingRating}
                  </span>
                </button>
              ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Depth Chart Impact Telemetry */}
        <div className="lg:col-span-4 min-w-0 rounded-xl border border-slate-800 bg-slate-900/95 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-400">
              📊 Depth Chart Impact Telemetry
            </div>
            {previewMetrics ? (
              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-[9.5px] font-black text-sky-200 animate-pulse">
                SWAP PREVIEW
              </span>
            ) : (
              <span className="text-[10px] font-mono text-slate-400">75/20/5 Snap Wt</span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">Team OVR</div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span data-testid="depth-telemetry-team-ovr" className="text-base font-black font-mono text-white tabular-nums">
                  {displayMetrics.teamOvr.toFixed(1)}
                </span>
                {deltaTeamOvr !== 0 && (
                  <span className={`text-[10px] font-black font-mono ${deltaTeamOvr > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {deltaTeamOvr > 0 ? '+' : ''}{deltaTeamOvr.toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">Off OVR</div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span data-testid="depth-telemetry-off-ovr" className="text-base font-black font-mono text-emerald-300 tabular-nums">
                  {displayMetrics.offenseOvr.toFixed(1)}
                </span>
                {deltaOffOvr !== 0 && (
                  <span className={`text-[10px] font-black font-mono ${deltaOffOvr > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {deltaOffOvr > 0 ? '+' : ''}{deltaOffOvr.toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold">Def OVR</div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span data-testid="depth-telemetry-def-ovr" className="text-base font-black font-mono text-sky-300 tabular-nums">
                  {displayMetrics.defenseOvr.toFixed(1)}
                </span>
                {deltaDefOvr !== 0 && (
                  <span className={`text-[10px] font-black font-mono ${deltaDefOvr > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {deltaDefOvr > 0 ? '+' : ''}{deltaDefOvr.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Unit Grade</span>
              <span className={`px-2 py-0.5 rounded border text-xs font-black font-mono ${getGradeColor(displayMetrics.overallUnitGrade)}`}>
                {displayMetrics.overallUnitGrade}
              </span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Sim Edge</span>
              <span className={`text-sm font-black font-mono tabular-nums ${displayMetrics.simEdgePct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {displayMetrics.simEdgePct >= 0 ? '+' : ''}{displayMetrics.simEdgePct.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* 2x2 Sub-Unit Matchup Grades */}
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {[
              { label: 'Pass Pro', grade: displayMetrics.passProGrade },
              { label: 'Run Game', grade: displayMetrics.runGameGrade },
              { label: 'Pass Rush', grade: displayMetrics.passRushGrade },
              { label: 'Coverage', grade: displayMetrics.coverageGrade },
            ].map((u) => (
              <div
                key={u.label}
                className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-950/80 border border-slate-800/80"
              >
                <span className="text-slate-300 font-semibold">{u.label}</span>
                <span className={`px-1.5 py-0.5 rounded border text-[10px] font-black font-mono ${getGradeColor(u.grade)}`}>
                  {u.grade}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Starters vs. Bench Cap Efficiency Bar (Relocated to Finances when footballOnlyMode) */}
      {!footballOnlyMode && (
      <div className="order-4 rounded-xl border border-slate-800 bg-slate-900/90 p-3 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
            Starters vs. Bench Cap Efficiency
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-300">
            Roster: {state.roster.length}/{maxRosterLimit} · Cap Room:{' '}
            <span className={displayMetrics.capRoomM >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
              {fmtM(displayMetrics.capRoomM)}
            </span>
          </span>
        </div>
        <div className="h-3.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
          <div style={{ width: `${startersBarPct}%` }} className="h-full bg-emerald-500 transition-all duration-300" />
          <div style={{ width: `${backupsBarPct}%` }} className="h-full bg-amber-500 transition-all duration-300" />
          <div style={{ width: `${deadInjBarPct}%` }} className="h-full bg-rose-500 transition-all duration-300" />
        </div>
        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-2 py-1.5">
            <div className="text-[10px] text-emerald-300/90 font-bold">Starting 22+ Cap</div>
            <div data-testid="depth-cap-starters-m" className="font-mono font-black text-white tabular-nums">
              {fmtM(displayMetrics.startersCapHitM)}
            </div>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-2 py-1.5">
            <div className="text-[10px] text-amber-300/90 font-bold">Backups &amp; Depth</div>
            <div data-testid="depth-cap-backups-m" className="font-mono font-black text-white tabular-nums">
              {fmtM(displayMetrics.backupsCapHitM)}
            </div>
          </div>
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-2 py-1.5">
            <div className="text-[10px] text-rose-300/90 font-bold">Injured / Dead Cap</div>
            <div className="font-mono font-black text-white tabular-nums">
              {fmtM(displayMetrics.injuredDeadCapM)}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 3. ACTIVE TAP-SWAP HELPER OR LOCKER ROOM DEMOTION ALERT BANNER */}
      {selectedCard && (
        <div className="order-1 rounded-lg border border-sky-400/60 bg-sky-950/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-sky-200 font-semibold">
            <span className="font-black text-sky-300">SWAP READY:</span> Selected{' '}
            <span className="text-white font-bold">
              {selectedCard.source === 'PRACTICE_SQUAD'
                ? practiceSquad.find((p) => p.id === selectedCard.playerId)?.name
                : playerMap[selectedCard.playerId]?.name}
            </span>{' '}
            ({selectedCard.source === 'PRACTICE_SQUAD' ? 'Practice Squad' : `${selectedCard.slotId} ${selectedCard.tier}st/nd/rd`}) — Click any target card to swap immediately, or drop onto a bottom dock.
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCard(null);
              setHoverTarget(null);
            }}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200"
          >
            Cancel Selection
          </button>
        </div>
      )}

      {demotionAlert && (
        <div
          data-testid="depth-demotion-alert"
          className="rounded-xl border border-rose-500/60 bg-rose-950/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-xs font-black text-rose-300 uppercase tracking-wider">
              ⚠️ Locker Room Demotion Risk · -{demotionAlert.moralePenalty} Morale{' '}
              {demotionAlert.hasBrokenPromiseRisk ? '/ Broken Starter Promise Risk' : ''}
            </div>
            <div className="text-xs text-rose-100">
              Demoted <span className="font-bold text-white">{demotionAlert.playerPos} {demotionAlert.playerName}</span> at{' '}
              <span className="font-semibold">{demotionAlert.slotLabel}</span> ({demotionAlert.reasons.join(' · ')}). Smooth this over before Sunday!
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onOpenRpgModal?.({
                  entityType: 'PLAYER',
                  entityId: demotionAlert.playerId,
                  contextPayload: {
                    openRpgTab: true,
                    playerName: demotionAlert.playerName,
                    playerPos: demotionAlert.playerPos,
                  },
                  meetingContext: {
                    sourceKind: 'ROSTER_ALERT',
                    headline: `Depth Chart Demotion Risk: ${demotionAlert.playerPos} ${demotionAlert.playerName} (${demotionAlert.slotLabel})`,
                    summary: `Demoted at ${demotionAlert.slotLabel} (-${demotionAlert.moralePenalty} Morale · ${demotionAlert.reasons.join(', ')}). Smooth over the role shift before Sunday.`,
                    targetUnitOrPlayer: `${demotionAlert.playerPos} ${demotionAlert.playerName}`,
                  },
                })
              }
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors"
            >
              💬 Talk to Smooth Over (RPG)
            </button>
            <button
              type="button"
              onClick={() => setDemotionAlert(null)}
              className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 4. HIGH-CAP BENCH CASUALTIES & LIVE NLTBE INCENTIVE EXPOSURE STRIP (Relocated to Finances when footballOnlyMode) */}
      {!footballOnlyMode && (baseMetrics.highCapBenchCasualties.length > 0 || baseMetrics.nltbeExposureAlerts.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* High-Cap Bench Casualties */}
          <div className="rounded-xl border border-rose-500/40 bg-slate-900/90 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-black uppercase tracking-wider text-rose-300">
                🚨 High-Cap Bench Casualties ($10.0M+ on 2nd/3rd String)
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {baseMetrics.highCapBenchCasualties.length} Flagged
              </span>
            </div>
            {baseMetrics.highCapBenchCasualties.length === 0 ? (
              <div className="text-xs text-emerald-300/90">
                Zero $10M+ contracts sitting on your bench. Cap efficiency is clean.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {baseMetrics.highCapBenchCasualties.map((item) => (
                  <div
                    key={item.player.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-950/25 px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenRpgModal?.({ entityType: 'PLAYER', entityId: item.player.id })}
                        title="Click to open Full Player Dossier & RPG Hub"
                        className="font-bold text-white hover:text-emerald-300 transition-colors text-left"
                      >
                        {item.player.pos} {item.player.name} ({item.player.ovr} OVR · POT {item.player.pot})
                      </button>{' '}
                      <span className="text-rose-300 font-mono font-bold">
                        {fmtM(item.capHitM)}
                      </span>{' '}
                      <span className="text-[10px] text-slate-400">
                        ({item.slotLabel} {item.tier}nd/rd)
                      </span>
                      <div className="text-[10px] text-emerald-300 font-mono">
                        Net Cap Savings if Traded/Cut: {item.preJune1SavingsM >= 0 ? '+' : ''}
                        {fmtM(item.preJune1SavingsM)} (Post-Jun 1: {item.postJune1SavingsM >= 0 ? '+' : ''}
                        {fmtM(item.postJune1SavingsM)})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleQuickSwapStrings(item.slotId, item.tier === 2 ? '1_2' : '1_3');
                        }}
                        className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200"
                        title={`Promote ${item.player.name} (${item.player.ovr} OVR) to 1st-String Starter at ${item.slotId}`}
                      >
                        ⬆️ Start 1st
                      </button>
                      <button
                        type="button"
                        data-testid="bench-casualty-sim-trade-btn"
                        onClick={() => {
                          setTradeSimPlayerId(item.player.id);
                          setBenchCasualtyModalPlayerId(item.player.id);
                        }}
                        className="px-2 py-1 rounded bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/60 text-[10px] font-bold text-rose-200 transition-colors"
                      >
                        ⇄ Simulate Trade
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live NLTBE Playtime Incentive & 48-Man Active Bonus Exposure */}
          <div className="rounded-xl border border-violet-500/40 bg-slate-900/90 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-black uppercase tracking-wider text-violet-300">
                📑 Live CBA NLTBE &amp; 48-Man Active Bonus Exposure
              </div>
              <span className="text-[10px] font-mono font-bold text-violet-200">
                Cash: {fmtM2(baseMetrics.totalProjectedNltbeCashExposureM)} · Next-Yr Cap:{' '}
                {fmtM2(baseMetrics.totalProjectedNextYrCapExposureM)}
              </span>
            </div>
            {baseMetrics.nltbeExposureAlerts.length === 0 ? (
              <div className="text-xs text-slate-400">
                No active NLTBE escalators or 48-man roster bonuses currently exposed.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {baseMetrics.nltbeExposureAlerts.slice(0, 4).map((alert) => (
                  <div
                    key={alert.player.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                      alert.isStarter
                        ? 'border-violet-500/45 bg-violet-950/30'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenRpgModal?.({
                            entityType: 'PLAYER',
                            entityId: alert.player.id,
                            contextPayload: { openRpgTab: true },
                            meetingContext: {
                              sourceKind: 'ROSTER_ALERT',
                              headline: `NLTBE Incentive Exposure: ${alert.player.pos} ${alert.player.name} (${alert.metricLabel})`,
                              summary: `${alert.metricLabel} at ${alert.progressPct}% pace with ${fmtM2(alert.cashExposureM)} cash exposure and ${fmtM2(alert.nextYearCapExposureM)} next-year cap impact.`,
                              financialAskM: alert.cashExposureM,
                              targetUnitOrPlayer: `${alert.player.pos} ${alert.player.name}`,
                            },
                          })
                        }
                        className="font-bold text-white hover:text-emerald-300 transition-colors text-left"
                      >
                        {alert.player.pos} {alert.player.name} ({alert.player.ovr} OVR)
                      </button>{' '}
                      <span
                        className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${
                          alert.isStarter
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {alert.isStarter ? '1ST STRING · TRIGGERING' : 'BENCHED · PROTECTED'}
                      </span>
                      <div className="text-[10px] text-slate-300">
                        {alert.metricLabel} ({alert.progressPct}% pace) · Cash Risk:{' '}
                        <span className="font-mono text-amber-300">{fmtM2(alert.cashExposureM)}</span> · Next-Yr Cap:{' '}
                        <span className="font-mono text-violet-300">
                          {fmtM2(alert.nextYearCapExposureM)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SYSTEM UPDATE 5.1: INSTANT CPU TRADE OFFER & LINEUP ACTION MODAL FOR HIGH-CAP BENCH CASUALTIES */}
      {benchCasualtyModalSim && (
        <div
          data-testid="bench-casualty-trade-sim-modal"
          className="rounded-xl border-2 border-rose-400/80 bg-slate-950/95 p-4 shadow-[0_0_32px_rgba(244,63,94,0.3)] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-[10px] font-black text-rose-200 uppercase">
                  Instant Cap Relief &amp; CPU Trade Simulator
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenRpgModal?.({
                      entityType: 'PLAYER',
                      entityId: benchCasualtyModalSim.sim.player.id,
                      contextPayload: { openRpgTab: true },
                      meetingContext: {
                        sourceKind: 'ROSTER_ALERT',
                        headline: `High-Cap Bench Casualty Review: ${benchCasualtyModalSim.sim.player.pos} ${benchCasualtyModalSim.sim.player.name}`,
                        summary: `Carrying ${fmtM(benchCasualtyModalSim.sim.currentCapHitM)} cap hit on the bench with ${fmtM(benchCasualtyModalSim.sim.preJune1NetSavingsM)} Pre-June 1 net cap savings.`,
                        targetUnitOrPlayer: `${benchCasualtyModalSim.sim.player.pos} ${benchCasualtyModalSim.sim.player.name}`,
                      },
                    })
                  }
                  className="text-sm font-black text-white hover:text-emerald-300 transition-colors"
                >
                  {benchCasualtyModalSim.sim.player.pos} {benchCasualtyModalSim.sim.player.name} ({benchCasualtyModalSim.sim.player.ovr} OVR · POT {benchCasualtyModalSim.sim.player.pot})
                </button>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Current Cap Hit: <span className="font-mono font-bold text-rose-300">{fmtM(benchCasualtyModalSim.sim.currentCapHitM)}</span> ·
                Pre-June 1 Net Cap Savings: <span className="font-mono font-bold text-emerald-300">{benchCasualtyModalSim.sim.preJune1NetSavingsM >= 0 ? '+' : ''}{fmtM(benchCasualtyModalSim.sim.preJune1NetSavingsM)}</span> (Dead Cap: {fmtM(benchCasualtyModalSim.sim.preJune1DeadCapM)}) ·
                Post-June 1 Savings: <span className="font-mono font-bold text-emerald-300">{benchCasualtyModalSim.sim.postJune1NetSavingsThisYrM >= 0 ? '+' : ''}{fmtM(benchCasualtyModalSim.sim.postJune1NetSavingsThisYrM)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBenchCasualtyModalPlayerId(null)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300"
            >
              ✕ Close
            </button>
          </div>

          {/* Incoming Rival CPU Offers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {benchCasualtyModalSim.sim.rivalOffers.map((offer, idx) => (
              <div
                key={offer.id}
                className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 ${
                  idx === 0
                    ? 'border-emerald-500/60 bg-emerald-950/25'
                    : 'border-slate-800 bg-slate-900/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black text-white">
                      <span className="text-amber-300 font-mono">{offer.teamAbbr}</span> {offer.teamName}
                    </span>
                    {idx === 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-black text-emerald-200">
                        BEST OFFER
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-emerald-300 mt-1">
                    Offers: {offer.packageSummary}
                  </div>
                  <div className="text-[10px] text-slate-400 italic mt-0.5">
                    {offer.gmQuote}
                  </div>
                </div>
                {onAcceptQuickTradeBlockOffer && (
                  <button
                    type="button"
                    onClick={() => {
                      onAcceptQuickTradeBlockOffer(
                        benchCasualtyModalSim.sim.player.id,
                        offer.teamId,
                        offer.pickRound
                      );
                      setBenchCasualtyModalPlayerId(null);
                      setTradeSimPlayerId(null);
                    }}
                    className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black transition-colors"
                  >
                    🤝 Accept {offer.teamAbbr} Deal ({offer.packageSummary})
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* 3 Primary 1-Click Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {benchCasualtyModalSim.sim.rivalOffers[0] && (
                <button
                  type="button"
                  data-testid="bench-casualty-accept-cpu-offer-btn"
                  onClick={() => {
                    const best = benchCasualtyModalSim.sim.rivalOffers[0];
                    if (onAcceptQuickTradeBlockOffer && best) {
                      onAcceptQuickTradeBlockOffer(
                        benchCasualtyModalSim.sim.player.id,
                        best.teamId,
                        best.pickRound
                      );
                    } else {
                      onToggleTradeBlockFromDepthChart?.(benchCasualtyModalSim.sim.player.id);
                    }
                    setBenchCasualtyModalPlayerId(null);
                    setTradeSimPlayerId(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-colors"
                >
                  ✅ Accept Best CPU Trade Offer ({benchCasualtyModalSim.sim.rivalOffers[0].teamAbbr}: {benchCasualtyModalSim.sim.rivalOffers[0].packageSummary})
                </button>
              )}

              {benchCasualtyModalSim.item && (
                <button
                  type="button"
                  data-testid="bench-casualty-promote-starter-btn"
                  onClick={() => {
                    if (benchCasualtyModalSim.item) {
                      handleQuickSwapStrings(
                        benchCasualtyModalSim.item.slotId,
                        benchCasualtyModalSim.item.tier === 2 ? '1_2' : '1_3'
                      );
                    }
                    setBenchCasualtyModalPlayerId(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-amber-200 text-xs font-black transition-colors"
                >
                  ⬆️ Promote {benchCasualtyModalSim.sim.player.name} ({benchCasualtyModalSim.sim.player.ovr} OVR) to 1st-String Starter
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="bench-casualty-open-trade-machine-btn"
              onClick={() => {
                const pid = benchCasualtyModalSim.sim.player.id;
                setBenchCasualtyModalPlayerId(null);
                onOpenTradeMachineForPlayer?.(pid);
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-sky-200 text-xs font-black transition-colors"
            >
              🔄 Open Full Trade Machine with {benchCasualtyModalSim.sim.player.name} Pre-Loaded →
            </button>
          </div>
        </div>
      )}

      {/* System Update 3.7: Next-Opponent Matchup Exploit Summary Banner (when toggle active) */}
      {showMatchupOverlay && matchupOverlayData.opponent && (
        <div
          data-testid="depth-matchup-overlay-banner"
          className="rounded-xl border border-emerald-500/45 bg-slate-900/95 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="space-y-0.5">
            <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
              🎯 Matchup Vulnerability Scanner vs. {matchupOverlayData.opponent.city}{' '}
              {matchupOverlayData.opponent.name} ({matchupOverlayData.opponent.ovr} OVR · OFF{' '}
              {matchupOverlayData.opponent.off} / DEF {matchupOverlayData.opponent.def})
            </div>
            <div className="text-[11px] text-slate-300">
              {matchupOverlayData.topExploit
                ? `Top Exploit: ${matchupOverlayData.topExploit.slotId} (${matchupOverlayData.topExploit.userStarterName}) +${matchupOverlayData.topExploit.deltaOvr} OVR vs. ${matchupOverlayData.opponent.abbr} ${matchupOverlayData.topExploit.oppSlotLabel}`
                : 'Even matchups across primary skill groups.'}
              {matchupOverlayData.topLiability
                ? ` · Top Risk: ${matchupOverlayData.topLiability.slotId} (${matchupOverlayData.topLiability.deltaOvr} OVR vs. ${matchupOverlayData.opponent.abbr} ${matchupOverlayData.topLiability.oppOvr}-OVR ${matchupOverlayData.topLiability.oppSlotLabel})`
                : ''}
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono font-black">
            <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/50">
              🔥 {matchupOverlayData.exploitCount} Exploit Mismatch{matchupOverlayData.exploitCount === 1 ? '' : 'es'}
            </span>
            <span className="px-2 py-1 rounded bg-rose-500/20 text-rose-200 border border-rose-400/50">
              ⚠️ {matchupOverlayData.liabilityCount} Protection Liabilit{matchupOverlayData.liabilityCount === 1 ? 'y' : 'ies'}
            </span>
          </div>
        </div>
      )}

      {/* 5. MAIN WORKSPACE (ORDER 2 — IMMEDIATELY BELOW COMPACT TOOLBAR): VISUAL FIELD FORMATION BOARD vs. 4-DEEP MATRIX */}
      <div className="order-2">
      {viewMode === 'FIELD' ? (
        <div
          ref={fieldBoardRef}
          data-testid="depth-chart-turf-field"
          className="depth-chart-turf-field relative rounded-2xl border border-emerald-900/60 overflow-hidden p-4 space-y-5"
          style={{
            background:
              'repeating-linear-gradient(180deg, rgba(6, 46, 32, 0.92) 0px, rgba(6, 46, 32, 0.92) 56px, rgba(4, 34, 24, 0.95) 56px, rgba(4, 34, 24, 0.95) 112px)',
          }}
        >
          {/* System Update 3.7: Live SVG Unit Chemistry & Cohesion Tether Overlay */}
          <svg
            data-testid="depth-unit-chemistry-svg"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-label="Live Unit Chemistry Cohesion Tethers"
          >
            {tetherSegments.map((seg) => {
              const stroke =
                seg.tier === 'LOCKED_IN'
                  ? '#10b981'
                  : seg.tier === 'DEVELOPING'
                  ? '#f59e0b'
                  : '#94a3b8';
              const dashArray =
                seg.tier === 'LOCKED_IN'
                  ? undefined
                  : seg.tier === 'DEVELOPING'
                  ? '7 5'
                  : '2 5';
              return (
                <g key={seg.id} opacity={seg.tier === 'LOCKED_IN' ? 0.85 : 0.78}>
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={stroke}
                    strokeWidth={seg.tier === 'LOCKED_IN' ? 3 : 2.25}
                    strokeDasharray={dashArray}
                    strokeLinecap="round"
                  />
                  <circle cx={seg.x1} cy={seg.y1} r={3.5} fill={stroke} />
                  <circle cx={seg.x2} cy={seg.y2} r={3.5} fill={stroke} />
                </g>
              );
            })}
          </svg>

          {/* Decorative Gridiron Line of Scrimmage Header */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-emerald-400/35">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/40 text-[10px] font-black uppercase tracking-widest text-emerald-300">
                {unitTab === 'OFF'
                  ? 'OFFENSIVE FORMATION BOARD'
                  : unitTab === 'DEF'
                  ? 'DEFENSIVE ALIGNMENT BOARD'
                  : 'SPECIAL TEAMS UNIT BOARD'}
              </span>
              <span className="text-xs font-bold text-emerald-100">
                Package: {activeFormationMeta.label} ({activeFormationMeta.personnelTag})
              </span>
            </div>
            <div className="text-[11px] font-mono text-emerald-200/80">
              {baseMetrics.outOfPositionStarterCount > 0
                ? `⚠️ ${baseMetrics.outOfPositionStarterCount} Starter(s) Out-of-Position (Cross-Training Drills Active)`
                : '✓ All Starting Assignments in Natural Position'}
            </div>
          </div>

          {/* System Update 3.7: Unit Chemistry Cohesion Legend & Live Status Pills */}
          {unitTab !== 'ST' && (
            <div className="relative z-20 grid grid-cols-1 md:grid-cols-2 gap-2">
              {unitChemistry.units
                .filter((u) => u.unitGroup === unitTab)
                .map((u) => {
                  const pillStyle =
                    u.tier === 'LOCKED_IN'
                      ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-200'
                      : u.tier === 'DEVELOPING'
                      ? 'border-amber-400/60 bg-amber-950/75 text-amber-200'
                      : 'border-slate-500/70 bg-slate-950/85 text-slate-300';
                  const lineLegend =
                    u.tier === 'LOCKED_IN'
                      ? '━━ Solid Emerald (6+ wks)'
                      : u.tier === 'DEVELOPING'
                      ? '╌╌ Dashed Amber (2–5 wks)'
                      : '··· Dotted Slate (0–1 wks)';
                  return (
                    <div
                      key={u.unitId}
                      data-testid={`depth-chem-unit-${u.unitId}`}
                      className={`rounded-lg border px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] backdrop-blur-sm ${pillStyle}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-black uppercase tracking-wider text-white">
                          {u.label}:
                        </span>
                        <span className="font-semibold truncate">{u.badgeLabel}</span>
                      </div>
                      <span className="font-mono text-[9px] opacity-90 shrink-0">
                        {lineLegend}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}

          {activeFieldRows.map((row) => (
            <div key={row.rowLabel} className="relative z-20 space-y-2">
              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300/75 text-center">
                — {row.rowLabel} —
              </div>
              <div
                className={`grid gap-2.5 ${
                  row.slots.length >= 6
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                    : row.slots.length === 4
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-3 max-w-4xl mx-auto'
                }`}
              >
                {row.slots.map((slotId) => renderFieldFormationSlotCard(slotId))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* PATCH 6.4.7: MADDEN / NCAA 4-COLUMN DEPTH MATRIX (1ST | 2ND | 3RD | 4TH–6TH+ DEEP ROSTER) */
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/95 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 px-2.5 font-black w-[124px]">Slot / Controls</th>
                  <th className="py-2 px-2 font-black text-emerald-300">1st String (Starter · 75%)</th>
                  <th className="py-2 px-2 font-black text-amber-300">2nd String (Backup · 20%)</th>
                  <th className="py-2 px-2 font-black text-slate-300">3rd String (Reserve · 5%)</th>
                  <th
                    data-testid="depth-matrix-col-4th-plus"
                    className="py-2 px-2 font-black text-cyan-300 min-w-[205px]"
                  >
                    4th–6th+ String (Deep Roster)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredMatrixSlots.map((slot) => {
                  const detail = displayMetrics.slotDetails[slot.slotId];
                  const isEditing = editingMatrixSlot === slot.slotId;
                  const rowSwapParity = recentSwappedSlots[slot.slotId];
                  const extraDepth = slotExtraDepthMap[slot.slotId] || [];
                  return (
                    <React.Fragment key={slot.slotId}>
                      <tr
                        className={`hover:bg-slate-800/30 transition-colors duration-200 ${
                          rowSwapParity ? `depth-row-swap-pulse-${rowSwapParity}` : ''
                        }`}
                      >
                        <td className="py-1.5 px-2.5 align-top whitespace-nowrap">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] font-black text-emerald-300">
                                {slot.slotId.replace('_', ' ')}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-slate-300 tabular-nums">
                                {detail?.weightedOvr?.toFixed(1) ?? '75.0'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                data-testid={`depth-lock-slot-${slot.slotId}`}
                                onClick={() => onToggleDepthSlotLock?.(slot.slotId)}
                                title={
                                  lockedSlotsMap[slot.slotId]
                                    ? `Unlock ${slot.slotId}`
                                    : `Lock ${slot.slotId} Starter against Auto-Sort`
                                }
                                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold transition-colors ${
                                  lockedSlotsMap[slot.slotId]
                                    ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-200'
                                }`}
                              >
                                {lockedSlotsMap[slot.slotId] ? '🔒' : '🔓'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickSwapStrings(slot.slotId, '1_2')}
                                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 text-[9px] font-bold text-slate-200 transition-colors"
                                title="Swap 1st ↔ 2nd String"
                              >
                                1↔2
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingMatrixSlot(isEditing ? null : slot.slotId)
                                }
                                className="px-1.5 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[9px] font-bold text-sky-300 transition-colors"
                              >
                                {isEditing ? 'Done' : 'Edit'}
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="py-1.5 px-1.5 align-top min-w-[205px]">
                          {renderMiniPlayerCard(slot, 1, slot.string1Id, true)}
                        </td>
                        <td className="py-1.5 px-1.5 align-top min-w-[205px]">
                          {renderMiniPlayerCard(slot, 2, slot.string2Id, true)}
                        </td>
                        <td className="py-1.5 px-1.5 align-top min-w-[205px]">
                          {renderMiniPlayerCard(slot, 3, slot.string3Id, true)}
                        </td>
                        <td className="py-1.5 px-1.5 align-top min-w-[205px]">
                          {extraDepth.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-slate-800/80 bg-slate-950/40 px-2.5 py-2 text-[10px] italic text-slate-500">
                              — No 4th+ Depth
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {extraDepth.map((extraPl, idx) => {
                                const ordLabel = `${idx + 4}TH`;
                                const extraCapM = calcPlayerCapHit(extraPl);
                                return (
                                  <div
                                    key={extraPl.id}
                                    draggable
                                    onDragStart={(e) => {
                                      const ref: DepthCardRef = {
                                        source: 'DEPTH_RESERVE',
                                        slotId: slot.slotId,
                                        playerId: extraPl.id,
                                      };
                                      setDraggingCard(ref);
                                      try {
                                        e.dataTransfer.setData('application/json', JSON.stringify(ref));
                                        e.dataTransfer.effectAllowed = 'move';
                                      } catch {
                                        // ignore synthetic drag events
                                      }
                                    }}
                                    onDragEnd={() => {
                                      setDraggingCard(null);
                                      setHoverTarget(null);
                                    }}
                                    className="rounded-md border border-slate-800/90 bg-slate-950/85 hover:border-cyan-500/50 px-2 py-1 flex items-center justify-between gap-1.5 cursor-grab active:cursor-grabbing transition-colors"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1 min-w-0">
                                        <span className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-[8px] font-black text-cyan-300 shrink-0">
                                          {ordLabel}
                                        </span>
                                        <span className="text-[9px] font-mono text-slate-500 shrink-0">
                                          #{getPlayerDeterministicJerseyNumber(extraPl)}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onOpenRpgModal?.({
                                              entityType: 'PLAYER',
                                              entityId: extraPl.id,
                                            })
                                          }
                                          className="truncate text-left text-[10px] font-bold text-slate-200 hover:text-emerald-300 transition-colors"
                                        >
                                          {extraPl.name}
                                        </button>
                                      </div>
                                      <div className="text-[9px] font-mono text-slate-400 flex items-center gap-1">
                                        <span className="text-amber-300/90 font-bold">
                                          POT {extraPl.pot}
                                        </span>
                                        <span>·</span>
                                        <span>Age {extraPl.age}</span>
                                        <span>·</span>
                                        <span>{fmtM(extraCapM)}</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span
                                        className={`px-1.5 py-0.5 rounded border text-[9px] font-black font-mono tabular-nums leading-none whitespace-nowrap ${getTierOvrBadgeColor(
                                          extraPl.ovr
                                        )}`}
                                      >
                                        {extraPl.ovr} OVR
                                      </span>
                                      <button
                                        type="button"
                                        data-testid="depth-promote-reserve-btn"
                                        onClick={() => handlePromoteReserveToSlot(slot, extraPl)}
                                        title={`Promote ${extraPl.name} into ${slot.slotId} depth rotation`}
                                        className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/35 border border-emerald-500/45 text-[9px] font-black text-emerald-300 leading-none transition-colors cursor-pointer"
                                      >
                                        ▲
                                      </button>
                                      <button
                                        type="button"
                                        data-testid="depth-chart-simulate-trade-btn"
                                        onClick={() => {
                                          if (onOpenTradeMachineForPlayer) {
                                            onOpenTradeMachineForPlayer(extraPl.id);
                                          } else {
                                            setBenchCasualtyModalPlayerId(extraPl.id);
                                          }
                                        }}
                                        title={`Simulate Trade — Open Trade Machine with ${extraPl.name} pre-loaded`}
                                        className="px-1 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/35 border border-sky-500/40 text-[8px] font-black text-sky-300 leading-none transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        ⇄ Trade
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      </tr>
                      {isEditing && (
                        <tr className="bg-slate-950/90">
                          <td colSpan={5} className="px-4 py-2.5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                              {([1, 2, 3] as const).map((t) => {
                                const curId =
                                  t === 1
                                    ? slot.string1Id
                                    : t === 2
                                    ? slot.string2Id
                                    : slot.string3Id;
                                return (
                                  <label key={t} className="block text-[10px] text-slate-400">
                                    Assign {t === 1 ? '1st' : t === 2 ? '2nd' : '3rd'} String (Any Roster Player — OOP Cross-Training Allowed):
                                    <select
                                      value={curId || ''}
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          triggerSwapFeedback([
                                            {
                                              slotId: slot.slotId,
                                              tier: t,
                                              direction: t === 1 ? 'UP' : 'CROSS',
                                              pillText:
                                                t === 1
                                                  ? '▲ PROMOTED TO 1ST STRING | +OVR / +MORALE'
                                                  : undefined,
                                            },
                                          ]);
                                          onAssignSlotPlayer(slot.slotId, t, e.target.value);
                                        }
                                      }}
                                      className="mt-1 w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white"
                                    >
                                      <option value="">— Select Player —</option>
                                      {[...state.roster]
                                        .sort((a, b) => {
                                          const aNat = slot.eligiblePositions.includes(a.pos) ? 1 : 0;
                                          const bNat = slot.eligiblePositions.includes(b.pos) ? 1 : 0;
                                          if (aNat !== bNat) return bNat - aNat;
                                          return b.ovr - a.ovr;
                                        })
                                        .map((pl) => (
                                          <option key={pl.id} value={pl.id}>
                                            {pl.pos} · {pl.name} ({pl.ovr} OVR · {fmtM(calcPlayerCapHit(pl))})
                                            {!slot.eligiblePositions.includes(pl.pos) ? ' [OOP]' : ''}
                                          </option>
                                        ))}
                                    </select>
                                  </label>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>

      {/* System Update 3.7: TWO-WAY / GADGET IRONMAN CROSS-BALL SLOTTING STRIP (Relocated to Finances -> Merchandising when footballOnlyMode) */}
      {!footballOnlyMode && (
      <div
        data-testid="depth-two-way-ironman-panel"
        className="rounded-xl border border-cyan-500/40 bg-slate-900/90 p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
              <span>⚡ Two-Way / Gadget Ironman Cross-Ball Packages (Max 3)</span>
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-mono text-cyan-100">
                {twoWayMetrics.activeCount}/3 Active
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Slot elite-speed (88+ SPD) or Versatile athletes onto cross-ball gadget packages: +15% Big-Play Explosiveness &amp; +25% Jersey Merch Demand vs. {twoWayMetrics.effectiveStaminaDrainMult}x Stamina Drain &amp; +{twoWayMetrics.effectiveSoftTissueInjuryAddPct}% Soft-Tissue Risk (Tier {twoWayMetrics.cryoWingTier} Cryo &amp; S&amp;C {twoWayMetrics.scStaffAvgRating} OVR mitigates {twoWayMetrics.mitigationPct}%).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold">
            <span className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
              +{twoWayMetrics.totalBigPlayExplosivenessBonusPct}% Big-Play
            </span>
            <span className="px-2 py-1 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
              +{twoWayMetrics.totalJerseyMerchDemandMultiplierPct}% Merch
            </span>
          </div>
        </div>

        {/* Active Two-Way Ironman Cards */}
        {twoWayMetrics.assignments.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {twoWayMetrics.assignments.map((item) => (
              <div
                key={item.playerId}
                className="rounded-lg border border-cyan-400/55 bg-cyan-950/25 p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenRpgModal?.({ entityType: 'PLAYER', entityId: item.playerId })}
                      className="text-xs font-black text-white hover:text-emerald-300 transition-colors truncate block text-left"
                    >
                      {item.player.pos} {item.player.name}
                    </button>
                    <div className="text-[10px] font-mono text-cyan-200">
                      {item.player.ovr} OVR · POT {item.player.pot} · SPD {item.speed} · STA {Math.max(10, 100 - Math.round(item.player.fatigue))}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTwoWayGadgetRole?.(item.playerId, null)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-400 text-[10px] font-bold text-slate-300 hover:text-rose-200"
                  >
                    Remove
                  </button>
                </div>
                <select
                  value={item.roleId}
                  onChange={(e) =>
                    onToggleTwoWayGadgetRole?.(item.playerId, e.target.value as TwoWayGadgetRoleId)
                  }
                  className="w-full rounded bg-slate-950 border border-cyan-500/40 px-2 py-1 text-[11px] font-semibold text-cyan-100"
                >
                  {TWO_WAY_GADGET_ROLES_META.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label} ({role.shortLabel})
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* Quick-Assign Eligible Athletes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Eligible Athletes (88+ SPD / Versatile):
          </span>
          {eligibleTwoWayCandidates.map((cand) => {
            const assigned = Boolean(state.twoWayGadgetAssignments?.[cand.id]);
            return (
              <button
                key={cand.id}
                type="button"
                data-testid={`depth-twoway-toggle-${cand.id}`}
                onClick={() => onToggleTwoWayGadgetRole?.(cand.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                  assigned
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                    : 'bg-slate-950 hover:bg-cyan-950/50 border-slate-700 hover:border-cyan-400/60 text-slate-200'
                }`}
              >
                {assigned ? '⚡ ' : '+ '}
                {cand.pos} {cand.name} (SPD {getPlayerAthleticSpeed(cand)})
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* 6. TWO INTERACTIVE BOTTOM DROP DOCKS (Relocated to Practice Squad & Trades when footballOnlyMode) */}
      {!footballOnlyMode && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* DOCK 1: 16+1 PRACTICE SQUAD & IR QUICK-SWAP DOCK */}
        <div
          data-testid="depth-dock-practice-squad"
          onDragOver={(e) => {
            e.preventDefault();
            setHoverDock('PS');
          }}
          onDragLeave={() => setHoverDock(null)}
          onDrop={handleDropOnPracticeSquadDock}
          className={`rounded-xl border-2 border-dashed p-3.5 transition-all space-y-3 ${
            hoverDock === 'PS'
              ? 'border-emerald-400 bg-emerald-950/35 shadow-[0_0_24px_rgba(16,185,129,0.25)]'
              : 'border-slate-700/90 bg-slate-900/85'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                🔄 16+1 Practice Squad &amp; IR Quick-Swap Dock
              </h3>
              <p className="text-[11px] text-slate-400">
                Drop any 3rd-stringer here to waive/demote to Practice Squad, or drag/promote a prospect up to the 53-man active roster.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200">
                PS: {practiceSquad.length}/17
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-950/50 border border-rose-500/40 text-rose-300">
                IR/Inj: {injuredPlayers.length}
              </span>
            </div>
          </div>

          {selectedCard?.source === 'DEPTH_SLOT' && (
            <button
              type="button"
              onClick={() => {
                onDemotePlayerToPracticeSquad?.(selectedCard.playerId);
                setSelectedCard(null);
              }}
              className="w-full py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-black text-emerald-200 transition-colors"
            >
              ⬇️ Demote Selected Player ({playerMap[selectedCard.playerId]?.name}) to Practice Squad
            </button>
          )}

          {/* Practice Squad Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
            {practiceSquad.map((psPlayer) => {
              const isSel =
                selectedCard?.source === 'PRACTICE_SQUAD' &&
                selectedCard.playerId === psPlayer.id;
              return (
                <div
                  key={psPlayer.id}
                  draggable
                  onDragStart={(e) => {
                    const ref: DepthCardRef = {
                      source: 'PRACTICE_SQUAD',
                      playerId: psPlayer.id,
                    };
                    setDraggingCard(ref);
                    try {
                      e.dataTransfer.setData('application/json', JSON.stringify(ref));
                    } catch {
                      // ignore
                    }
                  }}
                  onDragEnd={() => {
                    setDraggingCard(null);
                    setHoverTarget(null);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs transition-all cursor-grab ${
                    isSel
                      ? 'border-sky-400 bg-sky-950/40 ring-1 ring-sky-400'
                      : 'border-slate-800 bg-slate-950/80 hover:border-emerald-500/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1 py-0.2 rounded bg-slate-800 text-[9px] font-black text-emerald-300">
                        {psPlayer.pos}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRpgModal?.({ entityType: 'PLAYER', entityId: psPlayer.id });
                        }}
                        title="Click to open Full Player Dossier & RPG Hub"
                        className="font-bold text-white hover:text-emerald-300 transition-colors text-left leading-snug"
                      >
                        {psPlayer.name}
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      <span className="text-emerald-300 font-bold">{psPlayer.ovr} OVR</span> · <span className="text-amber-300 font-bold">{psPlayer.pot} POT</span> · Age {psPlayer.age} · {fmtM2(psPlayer.baseSalary)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPromotePracticeSquadPlayer?.(psPlayer.id)}
                      className="px-2 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600/45 border border-emerald-500/45 text-[10px] font-bold text-emerald-200"
                    >
                      ⬆️ Call Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {injuredPlayers.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80 space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                Active Injured / Medical Designation ({injuredPlayers.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {injuredPlayers.slice(0, 6).map((inj) => (
                  <button
                    key={inj.id}
                    type="button"
                    onClick={() => onOpenRpgModal?.({ entityType: 'PLAYER', entityId: inj.id })}
                    className="px-2 py-1 rounded bg-rose-950/40 border border-rose-500/40 text-[10px] font-semibold text-rose-200 hover:border-rose-400"
                  >
                    🏥 {inj.pos} {inj.name} ({inj.injuryWeeks}w · {fmtM(calcPlayerCapHit(inj))})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* DOCK 2: DROP TO TRADE BLOCK / CAP SIMULATOR */}
        <div
          data-testid="depth-dock-trade-block"
          onDragOver={(e) => {
            e.preventDefault();
            setHoverDock('TRADE');
          }}
          onDragLeave={() => setHoverDock(null)}
          onDrop={handleDropOnTradeBlockDock}
          className={`rounded-xl border-2 border-dashed p-3.5 transition-all space-y-3 ${
            hoverDock === 'TRADE'
              ? 'border-amber-400 bg-amber-950/35 shadow-[0_0_24px_rgba(245,158,11,0.25)]'
              : 'border-slate-700/90 bg-slate-900/85'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                ⚖️ Drop to Trade Block / Cap Simulator
              </h3>
              <p className="text-[11px] text-slate-400">
                Drop any player card here to inspect Pre/Post-June 1 Cap Savings, toggle the Trade Block, and review live Rival AI offers.
              </p>
            </div>
            {selectedCard?.source === 'DEPTH_SLOT' && (
              <button
                type="button"
                onClick={() => {
                  setTradeSimPlayerId(selectedCard.playerId);
                  setSelectedCard(null);
                }}
                className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[11px] font-black text-amber-200"
              >
                Load {extractDisplaySurname(playerMap[selectedCard.playerId]?.name)}
              </button>
            )}
          </div>

          {tradeSimulation ? (
            <div className="space-y-2.5">
              {/* Player Cap Savings Summary */}
              <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal?.({ entityType: 'PLAYER', entityId: tradeSimulation.player.id })
                      }
                      className="text-xs font-black text-white hover:text-emerald-300 transition-colors text-left"
                    >
                      {tradeSimulation.player.pos} {tradeSimulation.player.name}
                    </button>{' '}
                    <span className="text-[11px] font-mono text-slate-400">
                      ({tradeSimulation.player.ovr} OVR · POT {tradeSimulation.player.pot} · Age {tradeSimulation.player.age} ·{' '}
                      {tradeSimulation.player.yearsLeft}yr)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleTradeBlockFromDepthChart?.(tradeSimulation.player.id)}
                      className={`px-2 py-1 rounded text-[10px] font-black border transition-colors ${
                        tradeSimulation.player.onTradeBlock
                          ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-amber-400/50'
                      }`}
                    >
                      {tradeSimulation.player.onTradeBlock ? '✓ On Trade Block' : '📣 Add to Trade Block'}
                    </button>
                    {onOpenTradeMachineForPlayer && (
                      <button
                        type="button"
                        onClick={() => onOpenTradeMachineForPlayer(tradeSimulation.player.id)}
                        className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/40 text-[10px] font-bold text-sky-200"
                      >
                        Trade Machine →
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">Current Cap Hit</div>
                    <div className="font-mono font-black text-white">
                      {fmtM(tradeSimulation.currentCapHitM)}
                    </div>
                  </div>
                  <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">Pre-Jun 1 Net Savings</div>
                    <div
                      className={`font-mono font-black ${
                        tradeSimulation.preJune1NetSavingsM >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {tradeSimulation.preJune1NetSavingsM >= 0 ? '+' : ''}
                      {fmtM(tradeSimulation.preJune1NetSavingsM)}
                    </div>
                    <div className="text-[9px] text-slate-500 font-mono">
                      Dead: {fmtM(tradeSimulation.preJune1DeadCapM)}
                    </div>
                  </div>
                  <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                    <div className="text-[9px] text-slate-400 uppercase font-bold">Post-Jun 1 Net Savings</div>
                    <div
                      className={`font-mono font-black ${
                        tradeSimulation.postJune1NetSavingsThisYrM >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {tradeSimulation.postJune1NetSavingsThisYrM >= 0 ? '+' : ''}
                      {fmtM(tradeSimulation.postJune1NetSavingsThisYrM)}
                    </div>
                    <div className="text-[9px] text-slate-500 font-mono">
                      Split: {fmtM(tradeSimulation.postJune1DeadCapThisYrM)} / {fmtM(tradeSimulation.postJune1DeadCapNextYrM)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rival AI Offers */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Incoming Rival AI Trade Offers ({tradeSimulation.rivalOffers.length})
                </div>
                {tradeSimulation.rivalOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white">
                        <span className="text-amber-300 font-mono">{offer.teamAbbr}</span> {offer.teamName} →{' '}
                        <span className="text-emerald-300">{offer.packageSummary}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 italic truncate">{offer.gmQuote}</div>
                    </div>
                    {onAcceptQuickTradeBlockOffer && (
                      <button
                        type="button"
                        onClick={() => {
                          onAcceptQuickTradeBlockOffer(
                            tradeSimulation.player.id,
                            offer.teamId,
                            offer.pickRound
                          );
                          setTradeSimPlayerId(null);
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black shrink-0"
                      >
                        🤝 Accept Deal
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 text-center space-y-2">
              <div className="text-xs text-slate-300 font-semibold">
                Drag any player card into this zone (or select one below) to simulate Pre/Post-June 1 Cap Relief &amp; Rival AI Offers.
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {[...state.roster]
                  .sort((a, b) => calcPlayerCapHit(b) - calcPlayerCapHit(a))
                  .slice(0, 4)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTradeSimPlayerId(p.id)}
                      className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200"
                    >
                      {p.pos} {p.name} ({fmtM(calcPlayerCapHit(p))})
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
