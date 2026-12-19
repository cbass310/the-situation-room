import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Flame,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { TeamCrestSVG } from './NoirSvgStudio';
import {
  calcPlayerCapHit,
  calcPlayerTradeSurplusValue,
  computeWaiverPriorityOrder,
  evaluateTradeProposal,
  fmtM,
  fmtM2,
  generateTradeBlockOffers,
  generateTradeFinderPackages,
  getJimmyJohnsonPickValue,
  getMaxRosterLimitForPhase,
  getNextUpcomingDraftYear,
  getPlayerPlaystyleArchetype,
  getPlayerSchemeFit,
  getRichHillPickValue,
  getTeamPostureBadgeMeta,
  usesAnalyticsPickChart,
} from './engine';
import type { TradeFinderPackageOffer } from './engine';
import {
  CompetingTradeOffer,
  DraftPickAsset,
  LeagueState,
  Player,
  RpgNpcTarget,
  TeamStatusPostureId,
} from './types';

type TradeHubSubViewId = 'trade_finder' | 'team_outlook' | 'trade_machine' | 'waiver_wire';

interface TradeMachineAndWaiverPanelProps {
  state: LeagueState;
  initialSubView?: TradeHubSubViewId | 'trade_block';
  initialShoppedPlayerId?: string | null;
  initialRivalTeamId?: string | null;
  onExecuteTrade: (params: {
    rivalTeamId: string;
    userOutgoingPlayerIds: string[];
    userOutgoingPickIds: string[];
    retentionByPlayerId: Record<string, number>;
    rivalOutgoingPlayerIds: string[];
    rivalOutgoingPickIds: string[];
    isPostJune1: boolean;
    preApprovedByRival?: boolean;
  }) => void;
  onToggleWaiverClaim: (waiverId: string) => void;
  onSignClearedFreeAgent: (waiverId: string) => void;
  onTogglePlayerTradeBlock: (playerId: string) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onResolveIncomingCpuTradeOffer?: (offerId: string, decision: 'ACCEPT' | 'DECLINE') => void;
  onMidSeasonPosturePivot?: (targetPosture: TeamStatusPostureId) => void;
  onAutoClearCapDeficit?: () => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
  tradeBlockCapSimulatorNode?: React.ReactNode;
}

export const TradeMachineAndWaiverPanel: React.FC<TradeMachineAndWaiverPanelProps> = ({
  state,
  initialSubView = 'trade_machine',
  initialShoppedPlayerId = null,
  initialRivalTeamId = null,
  onExecuteTrade,
  onToggleWaiverClaim,
  onSignClearedFreeAgent,
  onTogglePlayerTradeBlock,
  onOpenRpgModal,
  onResolveIncomingCpuTradeOffer,
  onMidSeasonPosturePivot,
  onAutoClearCapDeficit,
  onOpenTeamDossier,
  tradeBlockCapSimulatorNode,
}) => {
  const [subView, setSubView] = useState<TradeHubSubViewId>(() =>
    initialSubView === 'trade_block' ? 'trade_finder' : initialSubView
  );
  const carouselScrollRef = useRef<HTMLDivElement | null>(null);
  const outlookCarouselRef = useRef<HTMLDivElement | null>(null);
  const [finderAssetMode, setFinderAssetMode] = useState<'PLAYER' | 'PICK'>('PLAYER');
  const nextDraftYear = useMemo(() => getNextUpcomingDraftYear(state), [state]);
  const validUserFuturePicks = useMemo(
    () => (state.draftPicks || []).filter((pk) => pk.year >= nextDraftYear),
    [state.draftPicks, nextDraftYear]
  );
  const [finderPickId, setFinderPickId] = useState<string>(() => validUserFuturePicks[0]?.id || '');
  const [finderSearchNonce, setFinderSearchNonce] = useState<number>(0);
  const [outlookFilter, setOutlookFilter] = useState<
    'ALL' | 'HAS_FIRST' | 'BUYERS' | 'REBUILDERS' | 'CAP_RICH'
  >('ALL');
  const [selectedOutlookTeamId, setSelectedOutlookTeamId] = useState<string>(() => {
    const firstRival = state.owners.find((o) => !o.isUser);
    return firstRival?.id || '';
  });

  const userTeam = useMemo(
    () => state.owners.find((o) => o.id === state.userTeamId)!,
    [state.owners, state.userTeamId]
  );

  const rivalTeams = useMemo(
    () => state.owners.filter((o) => !o.isUser),
    [state.owners]
  );

  const [selectedRivalId, setSelectedRivalId] = useState<string>(() => {
    if (initialRivalTeamId && state.owners.some((o) => o.id === initialRivalTeamId && !o.isUser)) {
      return initialRivalTeamId;
    }
    const defaultRival = state.owners.find((o) => !o.isUser && o.div !== userTeam.div) || state.owners.find((o) => !o.isUser)!;
    return defaultRival.id;
  });

  React.useEffect(() => {
    if (initialRivalTeamId && state.owners.some((o) => o.id === initialRivalTeamId && !o.isUser)) {
      setSelectedRivalId(initialRivalTeamId);
    }
  }, [initialRivalTeamId, state.owners]);

  const selectedRival = useMemo(
    () => state.owners.find((o) => o.id === selectedRivalId) || rivalTeams[0],
    [state.owners, selectedRivalId, rivalTeams]
  );

  // Up to 3 Players + 3 Draft Picks on each side
  const [userPlayerIds, setUserPlayerIds] = useState<string[]>(() =>
    initialShoppedPlayerId ? [initialShoppedPlayerId] : []
  );
  const [userPickIds, setUserPickIds] = useState<string[]>([]);
  const [retentionByPlayerId, setRetentionByPlayerId] = useState<Record<string, number>>({});
  const [rivalPlayerIds, setRivalPlayerIds] = useState<string[]>([]);
  const [rivalPickIds, setRivalPickIds] = useState<string[]>([]);
  const [isPostJune1, setIsPostJune1] = useState<boolean>(false);

  // Trade Block / Trade Finder state (default to top-OVR rostered player)
  const [shoppedPlayerId, setShoppedPlayerId] = useState<string>(() => {
    if (initialShoppedPlayerId) return initialShoppedPlayerId;
    const topPlayer = state.roster.slice().sort((a, b) => b.ovr - a.ovr)[0];
    return topPlayer?.id || state.roster[0]?.id || '';
  });

  // Sync if parent passes a new initialShoppedPlayerId
  React.useEffect(() => {
    if (initialShoppedPlayerId) {
      setShoppedPlayerId(initialShoppedPlayerId);
      setUserPlayerIds((prev) =>
        prev.includes(initialShoppedPlayerId) ? prev : [initialShoppedPlayerId, ...prev.slice(0, 2)]
      );
      setSubView('trade_machine');
    }
  }, [initialShoppedPlayerId]);

  const handleRivalChange = (newRivalId: string) => {
    setSelectedRivalId(newRivalId);
    setRivalPlayerIds([]);
    setRivalPickIds([]);
  };

  const userOutgoingPlayers = useMemo(
    () => state.roster.filter((p) => userPlayerIds.includes(p.id)),
    [state.roster, userPlayerIds]
  );
  const userOutgoingPicks = useMemo(
    () => state.draftPicks.filter((pk) => userPickIds.includes(pk.id)),
    [state.draftPicks, userPickIds]
  );
  const rivalOutgoingPlayers = useMemo(
    () => (selectedRival.rivalRoster || []).filter((p) => rivalPlayerIds.includes(p.id)),
    [selectedRival, rivalPlayerIds]
  );
  const rivalOutgoingPicks = useMemo(
    () => (selectedRival.rivalPicks || []).filter((pk) => rivalPickIds.includes(pk.id)),
    [selectedRival, rivalPickIds]
  );

  const evaluation = useMemo(
    () =>
      evaluateTradeProposal({
        state,
        rivalTeam: selectedRival,
        userOutgoingPlayers,
        userOutgoingPicks,
        retentionByPlayerId,
        rivalOutgoingPlayers,
        rivalOutgoingPicks,
        isPostJune1,
      }),
    [
      state,
      selectedRival,
      userOutgoingPlayers,
      userOutgoingPicks,
      retentionByPlayerId,
      rivalOutgoingPlayers,
      rivalOutgoingPicks,
      isPostJune1,
    ]
  );

  const shoppedPlayer = useMemo(
    () => state.roster.find((p) => p.id === shoppedPlayerId) || state.roster[0],
    [state.roster, shoppedPlayerId]
  );

  const shoppedPick = useMemo(
    () => validUserFuturePicks.find((pk) => pk.id === finderPickId) || validUserFuturePicks[0] || null,
    [validUserFuturePicks, finderPickId]
  );

  const finderOffers = useMemo<TradeFinderPackageOffer[]>(() => {
    if (finderAssetMode === 'PICK' && shoppedPick) {
      return generateTradeFinderPackages({ type: 'PICK', pick: shoppedPick }, state);
    }
    if (shoppedPlayer) {
      return generateTradeFinderPackages({ type: 'PLAYER', player: shoppedPlayer }, state);
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finderAssetMode, shoppedPlayer, shoppedPick, state, finderSearchNonce]);

  const loadOfferIntoMachine = (offer: CompetingTradeOffer | TradeFinderPackageOffer) => {
    setSelectedRivalId(offer.rivalTeamId);
    const isPickOffer = 'targetAssetType' in offer && offer.targetAssetType === 'PICK';
    if (isPickOffer && offer.targetPickId) {
      setUserPlayerIds([]);
      setUserPickIds([offer.targetPickId]);
      setRetentionByPlayerId({});
    } else if (offer.targetPlayerId) {
      setUserPlayerIds([offer.targetPlayerId]);
      setUserPickIds([]);
      setRetentionByPlayerId({ [offer.targetPlayerId]: offer.requestedRetentionPct });
    }
    setRivalPlayerIds(offer.offeredPlayers.map((p) => p.id));
    setRivalPickIds(offer.offeredPicks.map((pk) => pk.id));
    setSubView('trade_machine');
  };

  const handleAcceptFinderOfferDirectly = (offer: TradeFinderPackageOffer) => {
    const isPickOffer = offer.targetAssetType === 'PICK' && Boolean(offer.targetPickId);
    onExecuteTrade({
      rivalTeamId: offer.rivalTeamId,
      userOutgoingPlayerIds: isPickOffer ? [] : offer.targetPlayerId ? [offer.targetPlayerId] : [],
      userOutgoingPickIds: isPickOffer && offer.targetPickId ? [offer.targetPickId] : [],
      retentionByPlayerId:
        !isPickOffer && offer.targetPlayerId
          ? { [offer.targetPlayerId]: offer.requestedRetentionPct }
          : {},
      rivalOutgoingPlayerIds: offer.offeredPlayers.map((p) => p.id),
      rivalOutgoingPickIds: offer.offeredPicks.map((pk) => pk.id),
      isPostJune1: false,
      preApprovedByRival: true,
    });
  };

  const addUserPlayer = (pid: string) => {
    if (!pid || userPlayerIds.includes(pid) || userPlayerIds.length >= 3) return;
    setUserPlayerIds([...userPlayerIds, pid]);
  };

  const addUserPick = (pkId: string) => {
    if (!pkId || userPickIds.includes(pkId) || userPickIds.length >= 3) return;
    setUserPickIds([...userPickIds, pkId]);
  };

  const addRivalPlayer = (pid: string) => {
    if (!pid || rivalPlayerIds.includes(pid) || rivalPlayerIds.length >= 3) return;
    setRivalPlayerIds([...rivalPlayerIds, pid]);
  };

  const addRivalPick = (pkId: string) => {
    if (!pkId || rivalPickIds.includes(pkId) || rivalPickIds.length >= 3) return;
    setRivalPickIds([...rivalPickIds, pkId]);
  };

  const clearTradeTable = () => {
    setUserPlayerIds([]);
    setUserPickIds([]);
    setRetentionByPlayerId({});
    setRivalPlayerIds([]);
    setRivalPickIds([]);
  };

  const handleConfirmTrade = () => {
    if (!evaluation.canExecute) return;
    onExecuteTrade({
      rivalTeamId: selectedRival.id,
      userOutgoingPlayerIds: userPlayerIds,
      userOutgoingPickIds: userPickIds,
      retentionByPlayerId,
      rivalOutgoingPlayerIds: rivalPlayerIds,
      rivalOutgoingPickIds: rivalPickIds,
      isPostJune1,
    });
    clearTradeTable();
  };

  // Waiver Priority & Waiver Wire Calculations
  const waiverOrder = useMemo(
    () => computeWaiverPriorityOrder(state.owners, state.week),
    [state.owners, state.week]
  );
  const userWaiverEntry = useMemo(
    () => waiverOrder.find((w) => w.team.id === state.userTeamId)!,
    [waiverOrder, state.userTeamId]
  );
  const waiverRankByTeamId = useMemo(() => {
    const map: Record<string, number> = {};
    waiverOrder.forEach((w) => {
      map[w.team.id] = w.priorityRank;
    });
    return map;
  }, [waiverOrder]);

  const activeWaiverPlayers = useMemo(
    () => (state.waiverWire || []).filter((w) => w.status === 'ON_WAIVERS_24HR'),
    [state.waiverWire]
  );
  const clearedFreeAgents = useMemo(
    () => (state.waiverWire || []).filter((w) => w.status !== 'ON_WAIVERS_24HR'),
    [state.waiverWire]
  );

  const isAnalyticsRival = usesAnalyticsPickChart(selectedRival.archetype);
  const pickValFn = (pk: DraftPickAsset) =>
    isAnalyticsRival
      ? getRichHillPickValue(pk, state.seasonYear)
      : getJimmyJohnsonPickValue(pk, state.seasonYear);

  const isLightTheme = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';
  const teamHex = userTeam.color || '#10b981';
  const tradesHeaderWashStyle: React.CSSProperties = isLightTheme
    ? {
        backgroundImage: `linear-gradient(135deg, ${teamHex}26 0%, ${teamHex}0f 46%, rgba(255,255,255,0.96) 100%)`,
        borderColor: `${teamHex}55`,
        boxShadow: `inset 1px 1px 0 0 ${teamHex}45`,
      }
    : {
        backgroundImage: `linear-gradient(135deg, ${teamHex}40 0%, ${teamHex}1c 46%, rgba(15,23,42,0.95) 100%)`,
        borderColor: `${teamHex}55`,
        boxShadow: `inset 1px 1px 0 0 ${teamHex}4d`,
      };

  const pendingOffers = (state.incomingCpuTradeOffers || []).filter((o) => o.status === 'PENDING');
  const cpuWire = (state.cpuToCpuTradeLog || []).slice(0, 4);
  const userPostureMeta = getTeamPostureBadgeMeta(
    state.franchiseStatusPosture || userTeam.franchiseStatusPosture || 'PLAYOFF_BUBBLE'
  );
  const rivalPostureMeta = getTeamPostureBadgeMeta(
    selectedRival.franchiseStatusPosture || 'PLAYOFF_BUBBLE'
  );
  const postureToneClass = (tone: string) =>
    tone === 'emerald'
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
      : tone === 'rose'
      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
      : tone === 'amber'
      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
      : tone === 'violet'
      ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
      : 'bg-sky-500/15 border-sky-500/40 text-sky-300';

  return (
    <div className="space-y-4">
      {/* Unified Team-Color Wash Header + 3-Pill Sub-Tab Bar */}
      <div
        data-testid="trades-hero-header"
        style={tradesHeaderWashStyle}
        className="bg-[#111827] border rounded-xl p-4 space-y-3 shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TeamCrestSVG
              abbr={userTeam.abbr}
              teamName={`${userTeam.city} ${userTeam.name}`}
              primaryColor={teamHex}
              size={42}
              className="w-10 h-10 shrink-0 drop-shadow"
            />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-white tracking-tight">
                Trades &amp; Waivers
              </h3>
              <div className="text-xs font-mono text-slate-200/90 mt-0.5 truncate">
                {userTeam.city} {userTeam.name} · Waiver Priority #{userWaiverEntry?.priorityRank || 16} · {activeWaiverPlayers.length} Active Waivers · Cash {fmtM(state.liquidCash)}
              </div>
            </div>
          </div>

          <div
            data-testid="trades-3pill-subnav"
            className="flex flex-wrap items-center gap-1.5 bg-[#060911]/85 p-1 rounded-lg border border-[#1f2b3e] shrink-0"
            role="tablist"
            aria-label="Trades Sub-Tab Navigation"
          >
            {(
              [
                { id: 'trade_finder', label: 'Trade Finder' },
                { id: 'team_outlook', label: 'Team Outlook' },
                { id: 'trade_machine', label: 'Trade Machine' },
                { id: 'waiver_wire', label: 'Waivers' },
              ] as const
            ).map((pill) => {
              const active = subView === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`subtab-trades-${pill.id}`}
                  onClick={() => setSubView(pill.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-[#060911] shadow'
                      : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div key={subView} className="gm-view-enter">
      {subView === 'trade_machine' ? (
        <div className="space-y-4">
          {/* v7.5.9 TOP CONTROL STRIP: 31-Team SVG Logo Carousel + Pre/Post-June 1 Toggle + Deadline */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Select Rival Partner (31 AI Teams) ·{' '}
                <strong className="text-white">
                  {selectedRival.city} {selectedRival.name}
                </strong>{' '}
                ({selectedRival.wins}-{selectedRival.losses} · Cap {fmtM(selectedRival.capSpaceM)} · {selectedRival.archetype})
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Scroll rival teams left"
                  onClick={() =>
                    carouselScrollRef.current?.scrollBy({ left: -320, behavior: 'smooth' })
                  }
                  className="p-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll rival teams right"
                  onClick={() =>
                    carouselScrollRef.current?.scrollBy({ left: 320, behavior: 'smooth' })
                  }
                  className="p-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 31-Team Horizontal SVG Logo Carousel */}
            <div
              ref={carouselScrollRef}
              data-testid="trade-machine-rival-carousel"
              className="flex items-center gap-1.5 overflow-x-auto pb-1.5"
            >
              {rivalTeams.map((rt) => {
                const isSelected = rt.id === selectedRival.id;
                const isDiv = rt.div === userTeam.div;
                const relTag =
                  rt.relationship >= 50
                    ? 'Ally (-8% Disc)'
                    : rt.relationship < -40
                    ? 'Hostile (+22% Tax)'
                    : isDiv
                    ? 'Div Rival (+20% Tax)'
                    : `Rel ${rt.relationship >= 0 ? '+' : ''}${rt.relationship}`;
                return (
                  <button
                    key={rt.id}
                    type="button"
                    data-testid={`trade-carousel-team-${rt.id}`}
                    data-selected={isSelected ? 'true' : 'false'}
                    onClick={() => handleRivalChange(rt.id)}
                    title={`${rt.city} ${rt.name} (${rt.wins}-${rt.losses} · ${rt.div}) · Cap ${fmtM(rt.capSpaceM)} · ${rt.archetype} · ${relTag}`}
                    style={
                      isSelected
                        ? {
                            borderColor: rt.color || '#10b981',
                            backgroundColor: `${rt.color || '#10b981'}26`,
                          }
                        : undefined
                    }
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border transition shrink-0 cursor-pointer ${
                      isSelected
                        ? 'text-white shadow-md'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <TeamCrestSVG
                      abbr={rt.abbr}
                      teamName={`${rt.city} ${rt.name}`}
                      primaryColor={rt.color || '#10b981'}
                      size={22}
                      className="w-5 h-5 shrink-0"
                    />
                    <div className="text-left leading-tight">
                      <div className="text-[10.5px] font-mono font-black whitespace-nowrap">
                        {rt.abbr}
                      </div>
                      <div className="text-[9px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        {rt.wins}-{rt.losses}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-1 border-t border-slate-800/80">
              <div className="lg:col-span-7">
                <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsPostJune1(false)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      !isPostJune1
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Pre-June 1 (100% Now)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPostJune1(true)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isPostJune1
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Post-June 1 (Split Yr 1/2)
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-[10.5px] font-mono">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-slate-400">DEADLINE:</span>
                  <span
                    className={
                      state.phase === 'Regular Season' && state.week > 9
                        ? 'text-rose-400 font-bold'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    {state.phase === 'Regular Season' && state.week > 9
                      ? `LOCKED (WK ${state.week})`
                      : `OPEN (WK ${state.week}/9)`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-slate-400">Next-Yr Dead:</span>
                  <span className="text-amber-400 font-bold tabular-nums">
                    {fmtM2(state.deadCapNextYear || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2-COLUMN COMMAND CENTER: Left (~66%) = Trade Machine Packages | Right (~34% Sticky Rail) = Dual Evaluation Meter + Compact Posture */}
          <div
            data-testid="trade-machine-2col-cockpit"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
          >
            {/* LEFT COLUMN (~66%): Outgoing User Package & Incoming Rival Package */}
            <div className="lg:col-span-8 min-w-0 grid grid-cols-1 xl:grid-cols-2 gap-3.5">
            {/* LEFT SIDE: USER FRANCHISE */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamCrestSVG
                    abbr={userTeam.abbr}
                    teamName={`${userTeam.city} ${userTeam.name}`}
                    primaryColor={teamHex}
                    size={32}
                    className="w-8 h-8 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[9.5px] font-mono uppercase tracking-wider text-emerald-400 block truncate">
                      OUTGOING PACKAGE (MAX 3+3)
                    </span>
                    <button
                      type="button"
                      data-testid="clickable-team-name-link"
                      onClick={() => onOpenTeamDossier?.(userTeam.id)}
                      className="text-left text-sm font-bold text-white hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer truncate block max-w-full"
                    >
                      {userTeam.city} {userTeam.name} ({userTeam.wins}-{userTeam.losses}{userTeam.ties ? `-${userTeam.ties}` : ''})
                    </button>
                  </div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div className="text-[9px] text-slate-400 uppercase whitespace-nowrap">Liquid Cash</div>
                  <div className="text-xs font-bold text-emerald-400 tabular-nums whitespace-nowrap">{fmtM(state.liquidCash)}</div>
                </div>
              </div>

              {/* Rigid Aligned 5-Column Pre/Post-June 1 Cap Ledger for User */}
              <div
                data-testid="trade-user-cap-grid"
                className="grid grid-cols-5 gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-center font-mono"
              >
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Curr Cap</div>
                  <div className="text-[11px] font-bold text-slate-200 tabular-nums whitespace-nowrap">{fmtM2(evaluation.userCurrentCapSpace)}</div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">In Hit</div>
                  <div className="text-[11px] font-bold text-amber-400 tabular-nums whitespace-nowrap">-{fmtM2(evaluation.userIncomingCapHitM)}</div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Net Sav</div>
                  <div
                    className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                      evaluation.userOutgoingCapSavingsM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {evaluation.userOutgoingCapSavingsM >= 0 ? '+' : ''}
                    {fmtM2(evaluation.userOutgoingCapSavingsM)}
                  </div>
                </div>
                <div
                  className="min-w-0 flex flex-col items-center justify-between gap-0.5"
                  title={`Accelerated Dead Cap: Yr1 ${fmtM(evaluation.userAcceleratedDeadCapThisYearM)} / Yr2 ${fmtM(evaluation.userAcceleratedDeadCapNextYearM)}`}
                >
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Accel Dead</div>
                  <div className="text-[10.5px] font-bold text-rose-400 tabular-nums whitespace-nowrap">
                    {fmtM(evaluation.userAcceleratedDeadCapThisYearM)}/{fmtM(evaluation.userAcceleratedDeadCapNextYearM)}
                  </div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Post Cap</div>
                  <div
                    className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                      evaluation.userNetPostTradeCapSpaceM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {fmtM2(evaluation.userNetPostTradeCapSpaceM)}
                  </div>
                </div>
              </div>

              {/* Add Outgoing Player & Draft Pick Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    + Add Player Slot ({userPlayerIds.length}/3)
                  </label>
                  <select
                    value=""
                    onChange={(e) => addUserPlayer(e.target.value)}
                    disabled={userPlayerIds.length >= 3}
                    className="w-full bg-slate-950 border border-slate-700 rounded-sm px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">Select rostered player...</option>
                    {state.roster
                      .filter((p) => !userPlayerIds.includes(p.id))
                      .sort((a, b) => b.ovr - a.ovr)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.pos} {p.name} ({p.ovr} OVR · Age {p.age}) — Base {fmtM2(p.baseSalary)} / Cap {fmtM2(calcPlayerCapHit(p))}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    + Add Draft Pick Slot ({userPickIds.length}/3)
                  </label>
                  <select
                    value=""
                    onChange={(e) => addUserPick(e.target.value)}
                    disabled={userPickIds.length >= 3}
                    className="w-full bg-slate-950 border border-slate-700 rounded-sm px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">Select draft pick (2027-2029)...</option>
                    {state.draftPicks
                      .filter((pk) => !userPickIds.includes(pk.id))
                      .map((pk) => (
                        <option key={pk.id} value={pk.id}>
                          {pk.year} Round {pk.round} (#{pk.overallSlot} · {pk.fromTeamAbbr}) — {pickValFn(pk)} pts
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* User Outgoing Players List with Pre-Trade Signing Bonus Salary Retention Sliders */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Player Slots ({userOutgoingPlayers.length}/3) & Pre-Trade Salary Retention Sliders (0%–85%)
                </div>

                {userOutgoingPlayers.length === 0 ? (
                  <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-sm p-3 text-center text-xs text-slate-500">
                    No outgoing players selected. Add up to 3 players above or load an offer from the Trade Block below.
                  </div>
                ) : (
                  userOutgoingPlayers.map((p) => {
                    const retPct = retentionByPlayerId[p.id] || 0;
                    const v = calcPlayerTradeSurplusValue(p, retPct, selectedRival);
                    return (
                      <div key={p.id} className="bg-slate-950 border border-slate-800 rounded-sm p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {p.pos}
                            </span>
                            <span className="text-xs font-bold text-white">{p.name}</span>
                            <span className="text-xs font-mono text-emerald-400 font-bold">{p.ovr} OVR</span>
                            <span className="text-[11px] font-mono text-slate-400">
                              Age {p.age} · {p.yearsLeft}yr left
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                              🏈 {getPlayerPlaystyleArchetype(p)} ·{' '}
                              {
                                getPlayerSchemeFit(
                                  p,
                                  state.staff,
                                  state.gamePlan?.offensivePlan,
                                  state.gamePlan?.defensivePlan
                                ).shortBadge
                              }
                            </span>
                            {p.captainSlot && (
                              <span
                                className="px-1.5 py-0.5 text-[9px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-sm"
                                title="Trading a Team Captain mid-season drops Locker Room Chemistry by -18"
                              >
                                CAPTAIN (-18 CHEM RISK)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-emerald-400">
                              {v.totalPoints} pts
                            </span>
                            <button
                              onClick={() => {
                                setUserPlayerIds(userPlayerIds.filter((id) => id !== p.id));
                                const next = { ...retentionByPlayerId };
                                delete next[p.id];
                                setRetentionByPlayerId(next);
                              }}
                              className="text-slate-500 hover:text-rose-400 p-1"
                              title="Remove player from trade"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-400 bg-slate-900/80 p-2 rounded-sm">
                          <div>
                            Orig Base: <strong className="text-white">{fmtM2(p.baseSalary)}</strong>
                          </div>
                          <div>
                            Bonus Prorated: <strong className="text-amber-300">{fmtM2(p.signingBonusProrated)}/yr</strong>
                          </div>
                          <div>
                            Acquiring Cap Hit: <strong className="text-emerald-300">{fmtM2(v.acquiringBaseSalaryM)}</strong>
                          </div>
                        </div>

                        {/* Pre-Trade Signing Bonus Salary Retention Slider (0% to 85%) */}
                        <div className="pt-1">
                          <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                            <span className="text-amber-300 flex items-center gap-1">
                              <DollarSign className="w-3 h-3" />
                              Convert Base Salary to Signing Bonus (Retain {retPct}%):
                            </span>
                            <span className="text-emerald-300 font-bold">
                              You Pay {fmtM2(v.retainedCashM)} Cash/Dead Cap · +{v.retentionBonusPoints} Trade Pts
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={85}
                            step={5}
                            value={retPct}
                            onChange={(e) =>
                              setRetentionByPlayerId({
                                ...retentionByPlayerId,
                                [p.id]: Number(e.target.value),
                              })
                            }
                            className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                          />
                          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                            <span>0% Retained ($0 Cash)</span>
                            <span>Acquiring team pays down to $1.20M Vet Min</span>
                            <span>85% Max Retention</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* User Outgoing Draft Picks List */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Draft Pick Slots ({userOutgoingPicks.length}/3)
                </div>
                {userOutgoingPicks.length === 0 ? (
                  <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-sm p-2.5 text-center text-xs text-slate-500">
                    No outgoing draft picks selected.
                  </div>
                ) : (
                  userOutgoingPicks.map((pk) => (
                    <div
                      key={pk.id}
                      className="bg-slate-950 border border-slate-800 rounded-sm px-3 py-2 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          {pk.year} RD {pk.round}
                        </span>
                        <span className="text-xs font-medium text-white">
                          Projected Pick #{pk.overallSlot} (via {pk.fromTeamAbbr})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-sky-400">
                          {pickValFn(pk)} pts
                        </span>
                        <button
                          onClick={() => setUserPickIds(userPickIds.filter((id) => id !== pk.id))}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* RIGHT SIDE: SELECTED RIVAL FRANCHISE */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamCrestSVG
                    abbr={selectedRival.abbr}
                    teamName={`${selectedRival.city} ${selectedRival.name}`}
                    primaryColor={selectedRival.color || '#f59e0b'}
                    size={32}
                    className="w-8 h-8 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[9.5px] font-mono uppercase tracking-wider text-amber-400 block truncate">
                      INCOMING PACKAGE (MAX 3+3)
                    </span>
                    <button
                      type="button"
                      data-testid="clickable-team-name-link"
                      onClick={() => onOpenTeamDossier?.(selectedRival.id)}
                      className="text-left text-sm font-bold text-white hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer truncate block max-w-full"
                    >
                      {selectedRival.city} {selectedRival.name} ({selectedRival.wins}-{selectedRival.losses}{selectedRival.ties ? `-${selectedRival.ties}` : ''})
                    </button>
                  </div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div className="text-[9px] text-slate-400 uppercase whitespace-nowrap">Archetype</div>
                  <div className="text-[11px] font-bold text-amber-300 whitespace-nowrap">{selectedRival.archetype}</div>
                </div>
              </div>

              {/* Rigid Aligned 5-Column Pre/Post-June 1 Cap Ledger for Rival */}
              <div
                data-testid="trade-rival-cap-grid"
                className="grid grid-cols-5 gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-center font-mono"
              >
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Curr Cap</div>
                  <div className="text-[11px] font-bold text-slate-200 tabular-nums whitespace-nowrap">{fmtM2(evaluation.rivalCurrentCapSpaceM)}</div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">In Hit</div>
                  <div className="text-[11px] font-bold text-amber-400 tabular-nums whitespace-nowrap">-{fmtM2(evaluation.rivalIncomingCapHitM)}</div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Net Sav</div>
                  <div
                    className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                      evaluation.rivalOutgoingCapSavingsM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {evaluation.rivalOutgoingCapSavingsM >= 0 ? '+' : ''}
                    {fmtM2(evaluation.rivalOutgoingCapSavingsM)}
                  </div>
                </div>
                <div
                  className="min-w-0 flex flex-col items-center justify-between gap-0.5"
                  title={`Accelerated Dead Cap: Yr1 ${fmtM(evaluation.rivalAcceleratedDeadCapThisYearM)} / Yr2 ${fmtM(evaluation.rivalAcceleratedDeadCapNextYearM)}`}
                >
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Accel Dead</div>
                  <div className="text-[10.5px] font-bold text-rose-400 tabular-nums whitespace-nowrap">
                    {fmtM(evaluation.rivalAcceleratedDeadCapThisYearM)}/{fmtM(evaluation.rivalAcceleratedDeadCapNextYearM)}
                  </div>
                </div>
                <div className="min-w-0 flex flex-col items-center justify-between gap-0.5">
                  <div className="text-[8.5px] leading-none text-slate-400 uppercase whitespace-nowrap">Post Cap</div>
                  <div
                    className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                      evaluation.rivalNetPostTradeCapSpaceM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {fmtM2(evaluation.rivalNetPostTradeCapSpaceM)}
                  </div>
                </div>
              </div>

              {/* Add Rival Player & Draft Pick Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    + Request Rival Player ({rivalPlayerIds.length}/3)
                  </label>
                  <select
                    value=""
                    onChange={(e) => addRivalPlayer(e.target.value)}
                    disabled={rivalPlayerIds.length >= 3}
                    className="w-full bg-slate-950 border border-slate-700 rounded-sm px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">Select {selectedRival.abbr} player...</option>
                    {(selectedRival.rivalRoster || [])
                      .filter((p) => !rivalPlayerIds.includes(p.id))
                      .sort((a, b) => b.ovr - a.ovr)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.pos} {p.name} ({p.ovr} OVR · Age {p.age}) — Acquiring Base {fmtM2(p.baseSalary)} {p.onTradeBlock ? '[ON BLOCK]' : ''}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    + Request Rival Pick ({rivalPickIds.length}/3)
                  </label>
                  <select
                    value=""
                    onChange={(e) => addRivalPick(e.target.value)}
                    disabled={rivalPickIds.length >= 3}
                    className="w-full bg-slate-950 border border-slate-700 rounded-sm px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">Select {selectedRival.abbr} draft pick...</option>
                    {(selectedRival.rivalPicks || [])
                      .filter((pk) => !rivalPickIds.includes(pk.id))
                      .map((pk) => (
                        <option key={pk.id} value={pk.id}>
                          {pk.year} Round {pk.round} (#{pk.overallSlot} · {pk.fromTeamAbbr}) — {pickValFn(pk)} pts
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Rival Outgoing Players List */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Requested Rival Players ({rivalOutgoingPlayers.length}/3)
                </div>

                {rivalOutgoingPlayers.length === 0 ? (
                  <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-sm p-3 text-center text-xs text-slate-500">
                    No rival players requested. Select up to 3 players from {selectedRival.city}&apos;s roster above.
                  </div>
                ) : (
                  rivalOutgoingPlayers.map((rp) => {
                    const v = calcPlayerTradeSurplusValue(rp, 0, userTeam);
                    return (
                      <div key={rp.id} className="bg-slate-950 border border-slate-800 rounded-sm p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {rp.pos}
                            </span>
                            <span className="text-xs font-bold text-white">{rp.name}</span>
                            <span className="text-xs font-mono text-amber-300 font-bold">{rp.ovr} OVR</span>
                            <span className="text-[11px] font-mono text-slate-400">
                              Age {rp.age} · {rp.yearsLeft}yr left
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                              🏈 {getPlayerPlaystyleArchetype(rp)} ·{' '}
                              {
                                getPlayerSchemeFit(
                                  rp,
                                  state.staff,
                                  state.gamePlan?.offensivePlan,
                                  state.gamePlan?.defensivePlan
                                ).shortBadge
                              }
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-amber-400">
                              {v.totalPoints} pts
                            </span>
                            <button
                              onClick={() => setRivalPlayerIds(rivalPlayerIds.filter((id) => id !== rp.id))}
                              className="text-slate-500 hover:text-rose-400 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-400 bg-slate-900/80 p-2 rounded-sm">
                          <div>
                            Your Cap Hit: <strong className="text-emerald-300">{fmtM2(rp.baseSalary)}</strong>
                          </div>
                          <div>
                            {selectedRival.abbr} Eats Bonus: <strong className="text-rose-300">{fmtM2(rp.signingBonusProrated * rp.yearsLeft)}</strong>
                          </div>
                          <div>
                            Personality: <strong className="text-slate-200">{rp.personalityArchetype}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Rival Outgoing Draft Picks List */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Requested Rival Draft Picks ({rivalOutgoingPicks.length}/3)
                </div>
                {rivalOutgoingPicks.length === 0 ? (
                  <div className="bg-slate-950/60 border border-dashed border-slate-800 rounded-sm p-2.5 text-center text-xs text-slate-500">
                    No rival draft picks requested.
                  </div>
                ) : (
                  rivalOutgoingPicks.map((pk) => (
                    <div
                      key={pk.id}
                      className="bg-slate-950 border border-slate-800 rounded-sm px-3 py-2 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          {pk.year} RD {pk.round}
                        </span>
                        <span className="text-xs font-medium text-white">
                          Projected Pick #{pk.overallSlot} (via {pk.fromTeamAbbr})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-amber-400">
                          {pickValFn(pk)} pts
                        </span>
                        <button
                          onClick={() => setRivalPickIds(rivalPickIds.filter((id) => id !== pk.id))}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            </div>

            {/* RIGHT COLUMN (~34% STICKY RAIL): AI GM + OWNER DUAL EVALUATION METER + COMPACT MARKET POSTURE */}
            <div
              data-testid="trade-evaluation-meter-rail"
              className="lg:col-span-4 min-w-0 lg:sticky lg:top-4 space-y-3"
            >
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 shadow-lg">
                <div className="space-y-1.5 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider text-white truncate">
                        AI GM + Owner Evaluation
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-bold shrink-0 ${
                        evaluation.acceptanceMeter >= 75
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : evaluation.acceptanceMeter >= 50
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {evaluation.acceptanceMeter}% (75% REQ)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-sky-300">
                      {evaluation.chartName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border ${
                        evaluation.taxOrDiscountPct > 0
                          ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                          : evaluation.taxOrDiscountPct < 0
                          ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {evaluation.relationshipTaxLabel}
                    </span>
                  </div>
                </div>

                {/* Package Value Comparison */}
                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[9.5px] text-slate-400 uppercase">Your Package</div>
                    <div className="text-sm font-bold text-emerald-400 mt-0.5">
                      {evaluation.rawUserOfferedPts} pts
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[9.5px] text-slate-400 uppercase">Rival Target</div>
                    <div className="text-sm font-bold text-amber-300 mt-0.5">
                      {evaluation.adjustedRequiredPts} pts
                    </div>
                  </div>
                </div>

                {/* Progress Bar with 75% Approval Threshold Marker */}
                <div className="relative h-3.5 bg-slate-950 rounded-md overflow-hidden border border-slate-800">
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white/80 z-10"
                    style={{ left: '75%' }}
                    title="75% Minimum Trade Approval Threshold"
                  />
                  <div
                    className={`h-full transition-all duration-300 ${
                      evaluation.acceptanceMeter >= 75
                        ? 'bg-emerald-500'
                        : evaluation.acceptanceMeter >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${evaluation.acceptanceMeter}%` }}
                  />
                </div>

                {/* Dual Quotes: Rival GM & Rival Owner */}
                <div className="space-y-2">
                  <div className="bg-slate-950 border border-slate-800/90 rounded-lg p-2.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() => {
                          const rivalGm = (
                            state.allTeamsLeagueRosters?.[selectedRival.id]?.staff || []
                          ).find((s) => s.id === 'gm');
                          onOpenRpgModal?.({
                            entityType: 'RIVAL_STAFF',
                            entityId: rivalGm?.id || `rival_gm_${selectedRival.id}`,
                            contextPayload: {
                              rivalTeamId: selectedRival.id,
                              staffName: rivalGm?.name || `${selectedRival.city} GM`,
                              staffRole: 'General Manager',
                            },
                          });
                        }}
                        className="hover:text-emerald-300 underline decoration-sky-500/40 underline-offset-2 cursor-pointer text-left truncate"
                      >
                        📞 {selectedRival.abbr} GM Valuation
                      </button>
                      <span className="shrink-0">
                        {evaluation.totalRetentionBonusPts > 0
                          ? `+${evaluation.totalRetentionBonusPts} Ret`
                          : '0% Ret'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 italic leading-snug">
                      {evaluation.gmQuote}
                    </p>
                  </div>

                  <div className="bg-slate-950 border border-slate-800/90 rounded-lg p-2.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          onOpenRpgModal?.({
                            entityType: 'RIVAL_OWNER',
                            entityId: selectedRival.id,
                          })
                        }
                        className="hover:text-emerald-300 underline decoration-amber-500/40 underline-offset-2 cursor-pointer text-left truncate"
                      >
                        OWNER {selectedRival.ownerName.toUpperCase()}
                      </button>
                      <span className="shrink-0">
                        Rel {selectedRival.relationship >= 0 ? `+${selectedRival.relationship}` : selectedRival.relationship}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 italic leading-snug">
                      {evaluation.ownerQuote}
                    </p>
                  </div>
                </div>

                {/* Hard CBA Blocking Errors */}
                {evaluation.cbaBlockingErrors.length > 0 && (
                  <div className="bg-rose-950/40 border border-rose-500/50 rounded-lg p-2.5 space-y-1.5">
                    <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      CBA Blocking Errors ({evaluation.cbaBlockingErrors.length})
                    </div>
                    {evaluation.cbaBlockingErrors.map((err, i) => (
                      <div key={i} className="text-[11px] text-rose-200 font-mono leading-snug">
                        • {err}
                      </div>
                    ))}
                    {evaluation.userCurrentCapSpace < 0 && onAutoClearCapDeficit && (
                      <button
                        type="button"
                        data-testid="auto-clear-cap-deficit-btn"
                        onClick={onAutoClearCapDeficit}
                        className="w-full mt-1 px-2.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-[11px] font-extrabold transition cursor-pointer"
                      >
                        ⚡ Auto-Restructure to Clear -{fmtM2(Math.abs(evaluation.userCurrentCapSpace))}
                      </button>
                    )}
                  </div>
                )}

                {evaluation.userCurrentCapSpace < 0 &&
                  evaluation.cbaBlockingErrors.length === 0 &&
                  onAutoClearCapDeficit && (
                    <div className="bg-amber-950/35 border border-amber-500/45 rounded-lg p-2.5 space-y-1.5">
                      <span className="text-[11px] font-mono text-amber-200 block">
                        ⚠️ Over Hard Cap by {fmtM2(Math.abs(evaluation.userCurrentCapSpace))}
                      </span>
                      <button
                        type="button"
                        data-testid="auto-clear-cap-deficit-btn"
                        onClick={onAutoClearCapDeficit}
                        className="w-full px-2.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-[11px] font-extrabold transition cursor-pointer"
                      >
                        ⚡ Auto-Restructure Veterans (+{fmtM2(Math.abs(evaluation.userCurrentCapSpace) + 5)})
                      </button>
                    </div>
                  )}

                {/* Action Buttons */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmTrade}
                    disabled={!evaluation.canExecute}
                    className={`w-full px-3.5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                      evaluation.canExecute
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/15 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {evaluation.canExecute
                        ? `Execute Trade (${isPostJune1 ? 'Post-June 1' : 'Pre-June 1'})`
                        : 'Trade Locked — Meet Valuation / Cap'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={clearTradeTable}
                    className="w-full px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-950 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reset 6-Slot Table
                  </button>
                </div>
              </div>

              {/* Compact Trade Market Posture & Incoming CPU Buyer Offers */}
              <div
                data-testid="incoming-cpu-trade-offers-panel"
                className="bg-[#0b101b] border border-cyan-500/35 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase">
                      📥 Trade Market Posture
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${postureToneClass(userPostureMeta.colorTone)}`}
                    >
                      {userPostureMeta.badgeLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      data-testid="selected-rival-posture-badge"
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${postureToneClass(rivalPostureMeta.colorTone)}`}
                    >
                      {selectedRival.abbr}: {rivalPostureMeta.badgeLabel}
                      {selectedRival.franchiseStatusPosture === 'FIRE_SALE_SELLER'
                        ? ' · 🔥 20% DISC'
                        : ''}
                    </span>
                    {onMidSeasonPosturePivot && (
                      <button
                        type="button"
                        data-testid="trades-tab-fire-sale-pivot-btn"
                        onClick={() => onMidSeasonPosturePivot('FIRE_SALE_SELLER')}
                        className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/45 text-rose-200 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        🔴 Fire-Sale Seller
                      </button>
                    )}
                  </div>
                </div>

                {pendingOffers.length > 0 ? (
                  <div className="space-y-2">
                    {pendingOffers.slice(0, 4).map((offer) => (
                      <div
                        key={offer.id}
                        className="bg-[#111827] border border-emerald-500/35 rounded-lg p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="font-bold text-emerald-300 truncate">
                            {offer.fromTeamName}
                          </span>
                          <span className="text-slate-400 shrink-0">Wk {offer.week}</span>
                        </div>
                        <div className="text-[11px] text-white font-semibold leading-snug">
                          Wants {offer.requestedUserPlayerPos} {offer.requestedUserPlayerName} ({offer.requestedUserPlayerOvr} OVR)
                        </div>
                        <div className="text-[10.5px] font-mono text-amber-300">
                          Offers: {offer.offeredPickSummary}
                        </div>
                        {onResolveIncomingCpuTradeOffer && (
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onResolveIncomingCpuTradeOffer(offer.id, 'ACCEPT')}
                              className="flex-1 px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] text-[10.5px] font-mono font-black cursor-pointer"
                            >
                              ✓ Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => onResolveIncomingCpuTradeOffer(offer.id, 'DECLINE')}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] font-mono font-bold cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10.5px] font-mono text-slate-400 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-2 leading-snug">
                    No incoming CPU offers this week. Shop veterans on <strong className="text-amber-300">Trade Block</strong> to attract buyers.
                  </div>
                )}

                {cpuWire.length > 0 && (
                  <div className="border-t border-[#1f2b3e] pt-2 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                      📡 31-Team Trade Wire
                    </div>
                    {cpuWire.map((entry) => (
                      <div key={entry.id} className="text-[10.5px] font-mono text-slate-300 leading-snug">
                        • Wk {entry.week}: {entry.headline}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : subView === 'trade_finder' ? (
        <div data-testid="trade-finder-workspace" className="space-y-4">
          {/* v7.5.9 TRADE FINDER: 1-CLICK SHOP ANY PLAYER OR DRAFT PICK ACROSS ALL 31 AI GMs */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5" />
                  TRADE FINDER · 31-TEAM AI GM MARKET SCANNER
                </div>
                <h4 className="text-sm font-bold text-white mt-0.5">
                  Shop Any Rostered Player or Draft Pick for Competing Packages
                </h4>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    data-testid="trade-finder-mode-player"
                    onClick={() => setFinderAssetMode('PLAYER')}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer transition whitespace-nowrap ${
                      finderAssetMode === 'PLAYER'
                        ? 'bg-emerald-500 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Player
                  </button>
                  <button
                    type="button"
                    data-testid="trade-finder-mode-pick"
                    onClick={() => setFinderAssetMode('PICK')}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer transition whitespace-nowrap ${
                      finderAssetMode === 'PICK'
                        ? 'bg-emerald-500 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Draft Pick
                  </button>
                </div>

                {finderAssetMode === 'PLAYER' ? (
                  <select
                    data-testid="trade-finder-player-select"
                    value={shoppedPlayer?.id || ''}
                    onChange={(e) => setShoppedPlayerId(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium max-w-xs"
                  >
                    {state.roster
                      .slice()
                      .sort((a, b) => b.ovr - a.ovr)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.pos} {p.name} ({p.ovr} OVR · Age {p.age} · {fmtM2(p.baseSalary)}) {p.onTradeBlock ? '★' : ''}
                        </option>
                      ))}
                  </select>
                ) : (
                  <select
                    data-testid="trade-finder-pick-select"
                    value={shoppedPick?.id || ''}
                    onChange={(e) => setFinderPickId(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium max-w-xs"
                  >
                    {validUserFuturePicks
                      .slice()
                      .sort((a, b) => a.year - b.year || a.round - b.round)
                      .map((pk) => (
                        <option key={pk.id} value={pk.id}>
                          {pk.year} Round {pk.round} (#{pk.overallSlot} · via {pk.fromTeamAbbr})
                        </option>
                      ))}
                  </select>
                )}

                <button
                  type="button"
                  data-testid="trade-finder-search-btn"
                  onClick={() => setFinderSearchNonce((n) => n + 1)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
                >
                  Find Offers
                </button>

                {finderAssetMode === 'PLAYER' && shoppedPlayer && (
                  <button
                    type="button"
                    onClick={() => onTogglePlayerTradeBlock(shoppedPlayer.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer whitespace-nowrap ${
                      shoppedPlayer.onTradeBlock
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-amber-500/40'
                    }`}
                  >
                    {shoppedPlayer.onTradeBlock ? '★ On Block' : 'Tag Block'}
                  </button>
                )}
              </div>
            </div>

            {finderOffers.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {finderOffers.map((offer, idx) => (
                  <div
                    key={offer.id}
                    data-testid="trade-finder-offer-card"
                    data-rival-team-id={offer.rivalTeamId}
                    className="bg-slate-950 border border-slate-800 hover:border-emerald-500/45 rounded-xl p-3 flex flex-col justify-between gap-2.5 transition"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamCrestSVG
                            abbr={offer.rivalAbbr}
                            teamName={offer.rivalTeamName}
                            primaryColor={offer.rivalColor}
                            size={30}
                            className="w-7 h-7 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {offer.rivalTeamName}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                              {offer.rivalRecord} · Cap {fmtM(offer.rivalCapSpaceM)}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-extrabold uppercase whitespace-nowrap shrink-0 border ${
                            offer.rivalPostureTag === 'All-In Buyer'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                              : offer.rivalPostureTag === 'Rebuilder'
                              ? 'bg-sky-500/15 text-sky-300 border-sky-400/40'
                              : offer.rivalPostureTag === 'Cost-Cutter'
                              ? 'bg-rose-500/15 text-rose-300 border-rose-400/40'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                          }`}
                        >
                          {offer.rivalPostureTag}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {offer.offeredPicks.map((pk) => (
                          <div
                            key={pk.id}
                            className={`text-xs font-mono rounded-md px-2 py-1 border ${
                              pk.round === 1
                                ? 'text-amber-200 bg-amber-500/15 border-amber-400/45 font-bold'
                                : 'text-sky-300 bg-sky-950/35 border-sky-500/25'
                            }`}
                          >
                            • {pk.year} Rd {pk.round} Pick (#{pk.overallSlot} Proj)
                          </div>
                        ))}
                        {offer.offeredPlayers.map((op) => (
                          <div
                            key={op.id}
                            className="text-xs font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/25 rounded-md px-2 py-1"
                          >
                            • {op.pos} {op.name} ({op.ovr} OVR · {fmtM2(op.baseSalary)})
                          </div>
                        ))}
                      </div>

                      {offer.requestedRetentionPct > 0 && shoppedPlayer && finderAssetMode === 'PLAYER' && (
                        <div className="text-[10.5px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-md px-2 py-1">
                          Retain {offer.requestedRetentionPct}% Base ({fmtM2(shoppedPlayer.baseSalary * (offer.requestedRetentionPct / 100))})
                        </div>
                      )}

                      <p className="text-[11px] text-slate-400 italic leading-snug">
                        &ldquo;{offer.gmNote}&rdquo;
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        data-testid={`trade-finder-load-btn-${idx}`}
                        onClick={() => loadOfferIntoMachine(offer)}
                        className="py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/45 text-[11px] font-mono font-bold transition cursor-pointer whitespace-nowrap"
                      >
                        Load in Machine
                      </button>
                      <button
                        type="button"
                        data-testid={`trade-finder-accept-btn-${idx}`}
                        onClick={() => handleAcceptFinderOfferDirectly(offer)}
                        className="py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] text-[11px] font-mono font-extrabold transition cursor-pointer whitespace-nowrap"
                      >
                        Accept Trade
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dedicated Trade Block & Pre/Post-June 1 Cap Relief Simulator */}
          {tradeBlockCapSimulatorNode}
        </div>
      ) : subView === 'team_outlook' ? (
        <div data-testid="team-outlook-workspace" className="space-y-4">
          {/* v7.6.0 TEAM OUTLOOK: 31-TEAM SVG CAROUSEL + SPACIOUS SINGLE-CLUB ASSET PROFILE */}
          {(() => {
            const classifyTeam = (rt: typeof rivalTeams[0]) => {
              const futurePicks = (rt.rivalPicks || []).filter((pk) => pk.year >= nextDraftYear);
              const hasFirst = futurePicks.some((pk) => pk.round === 1);
              const isBuyer =
                rt.archetype === 'Cutthroat Strategist' ||
                rt.archetype === 'Big-Market Mogul' ||
                (rt.wins >= rt.losses + 2 && rt.ovr >= 82);
              const isRebuilder =
                rt.losses >= rt.wins + 2 || rt.ovr <= 78 || rt.archetype === 'Analytics Disruptor';
              const isCapRich = rt.capSpaceM >= 20;
              return { hasFirst, isBuyer, isRebuilder, isCapRich, futurePicks };
            };

            const filteredRivals = rivalTeams.filter((rt) => {
              const c = classifyTeam(rt);
              if (outlookFilter === 'HAS_FIRST') return c.hasFirst;
              if (outlookFilter === 'BUYERS') return c.isBuyer;
              if (outlookFilter === 'REBUILDERS') return c.isRebuilder;
              if (outlookFilter === 'CAP_RICH') return c.isCapRich;
              return true;
            });

            const activeOutlookTeam =
              filteredRivals.find((rt) => rt.id === selectedOutlookTeamId) ||
              filteredRivals[0] ||
              rivalTeams[0];

            const filterDefs: Array<{
              id: 'ALL' | 'HAS_FIRST' | 'BUYERS' | 'REBUILDERS' | 'CAP_RICH';
              label: string;
            }> = [
              { id: 'ALL', label: `All ${rivalTeams.length}` },
              { id: 'HAS_FIRST', label: 'Has 1st-Rd Pick' },
              { id: 'BUYERS', label: 'All-In Buyers' },
              { id: 'REBUILDERS', label: 'Rebuilders' },
              { id: 'CAP_RICH', label: 'Cap Rich' },
            ];

            const top8Players = (activeOutlookTeam?.rivalRoster || [])
              .slice()
              .sort((a, b) => b.ovr - a.ovr)
              .slice(0, 8);

            const validTeamPicks = (activeOutlookTeam?.rivalPicks || [])
              .filter((pk) => pk.year >= nextDraftYear)
              .sort((a, b) => a.year - b.year || a.round - b.round);

            const pickYears = [nextDraftYear, nextDraftYear + 1, nextDraftYear + 2];

            // Derive Top Positional Needs from weakest starting positions on this rival club
            const posList: Player['pos'][] = ['QB', 'WR', 'OL', 'DL', 'CB', 'LB', 'RB', 'TE', 'S'];
            const topNeeds = posList
              .map((pos) => {
                const topAtPos = (activeOutlookTeam?.rivalRoster || [])
                  .filter((p) => p.pos === pos)
                  .sort((a, b) => b.ovr - a.ovr)[0];
                return { pos, topOvr: topAtPos?.ovr ?? 68 };
              })
              .sort((a, b) => a.topOvr - b.topOvr)
              .slice(0, 4);

            const estimatedRivalCashM = Number(
              Math.max(
                25,
                (activeOutlookTeam?.market === 'Mega'
                  ? 185
                  : activeOutlookTeam?.market === 'Large'
                  ? 145
                  : activeOutlookTeam?.market === 'Medium'
                  ? 110
                  : 82) +
                  Math.max(0, activeOutlookTeam?.capSpaceM || 0) * 0.6
              ).toFixed(1)
            );

            return (
              <>
                {/* Top Filter Bar + Horizontal 31-Team SVG Logo Carousel */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {filterDefs.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          data-testid={`team-outlook-filter-${f.id.toLowerCase()}`}
                          onClick={() => setOutlookFilter(f.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border transition cursor-pointer whitespace-nowrap ${
                            outlookFilter === f.id
                              ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-slate-400">
                        Showing <strong className="text-emerald-400">{filteredRivals.length}</strong> clubs
                      </span>
                      <button
                        type="button"
                        aria-label="Scroll outlook carousel left"
                        onClick={() =>
                          outlookCarouselRef.current?.scrollBy({ left: -320, behavior: 'smooth' })
                        }
                        className="p-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Scroll outlook carousel right"
                        onClick={() =>
                          outlookCarouselRef.current?.scrollBy({ left: 320, behavior: 'smooth' })
                        }
                        className="p-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={outlookCarouselRef}
                    data-testid="team-outlook-carousel"
                    className="flex items-center gap-1.5 overflow-x-auto pb-1.5"
                  >
                    {filteredRivals.map((rt) => {
                      const isSelected = activeOutlookTeam && rt.id === activeOutlookTeam.id;
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          data-testid={`team-outlook-carousel-btn-${rt.id}`}
                          data-selected={isSelected ? 'true' : 'false'}
                          onClick={() => setSelectedOutlookTeamId(rt.id)}
                          title={`${rt.city} ${rt.name} (${rt.wins}-${rt.losses} · ${rt.div}) · Cap ${fmtM(rt.capSpaceM)} · ${rt.archetype}`}
                          style={
                            isSelected
                              ? {
                                  borderColor: rt.color || '#10b981',
                                  backgroundColor: `${rt.color || '#10b981'}26`,
                                }
                              : undefined
                          }
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition shrink-0 cursor-pointer ${
                            isSelected
                              ? 'text-white shadow-md'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          <TeamCrestSVG
                            abbr={rt.abbr}
                            teamName={`${rt.city} ${rt.name}`}
                            primaryColor={rt.color || '#10b981'}
                            size={22}
                            className="w-5 h-5 shrink-0"
                          />
                          <div className="text-left leading-tight">
                            <div className="text-[10.5px] font-mono font-black whitespace-nowrap">
                              {rt.abbr}
                            </div>
                            <div className="text-[9px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                              {rt.wins}-{rt.losses}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Spacious Full-Width Single-Club Team Asset Profile */}
                {activeOutlookTeam && (
                  <div
                    key={activeOutlookTeam.id}
                    data-testid="team-outlook-profile"
                    data-team-id={activeOutlookTeam.id}
                    className="gm-view-enter bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg"
                  >
                    {/* Club Header Strip */}
                    <div
                      className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4"
                      style={{
                        background: `linear-gradient(120deg, ${activeOutlookTeam.color || '#10b981'}28 0%, rgba(15,23,42,0.96) 58%)`,
                      }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <TeamCrestSVG
                          abbr={activeOutlookTeam.abbr}
                          teamName={`${activeOutlookTeam.city} ${activeOutlookTeam.name}`}
                          primaryColor={activeOutlookTeam.color || '#10b981'}
                          size={52}
                          className="w-12 h-12 shrink-0 drop-shadow-md"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenTeamDossier?.(activeOutlookTeam.id)}
                              className="text-left text-lg font-extrabold text-white hover:text-emerald-300 transition cursor-pointer"
                            >
                              {activeOutlookTeam.city} {activeOutlookTeam.name}
                            </button>
                            <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[10.5px] font-mono font-bold text-amber-300 whitespace-nowrap">
                              {activeOutlookTeam.archetype}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-slate-300">
                            Record: <strong className="text-white">{activeOutlookTeam.wins}-{activeOutlookTeam.losses}{activeOutlookTeam.ties ? `-${activeOutlookTeam.ties}` : ''}</strong> · {activeOutlookTeam.div} · Team OVR <strong className="text-emerald-300">{activeOutlookTeam.ovr}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Cleanly Separated Financial Readouts (Zero Overlap) */}
                      <div className="flex flex-wrap items-center gap-3 shrink-0 font-mono">
                        <div className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-right">
                          <div className="text-[9.5px] text-slate-400 uppercase whitespace-nowrap">
                            Cap Space
                          </div>
                          <div
                            className={`text-sm font-black tabular-nums whitespace-nowrap ${
                              activeOutlookTeam.capSpaceM >= 15
                                ? 'text-emerald-400'
                                : activeOutlookTeam.capSpaceM >= 0
                                ? 'text-amber-300'
                                : 'text-rose-400'
                            }`}
                          >
                            {fmtM2(activeOutlookTeam.capSpaceM)}
                          </div>
                        </div>
                        <div className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-right">
                          <div className="text-[9.5px] text-slate-400 uppercase whitespace-nowrap">
                            Est. Cash
                          </div>
                          <div className="text-sm font-black text-cyan-300 tabular-nums whitespace-nowrap">
                            {fmtM(estimatedRivalCashM)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2-Column Body: Left (Top 8 Players) | Right (Draft Picks by Year + Needs + Open Trade) */}
                    <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      {/* LEFT: TOP 8 PLAYERS (FULL NAMES WITH SUFFIXES, POS, AGE, OVR/POT, CAP HIT) */}
                      <div className="lg:col-span-7 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="text-xs font-mono font-black uppercase tracking-wider text-emerald-400">
                            Top 8 Rostered Players
                          </span>
                          <span className="text-[10.5px] font-mono text-slate-400">
                            Sorted by OVR · Full Roster ({(activeOutlookTeam.rivalRoster || []).length})
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left font-mono text-xs">
                            <thead>
                              <tr className="text-[10px] text-slate-400 uppercase border-b border-slate-800">
                                <th className="py-1.5 pr-2">Pos</th>
                                <th className="py-1.5 pr-2">Player</th>
                                <th className="py-1.5 px-2 text-center">Age</th>
                                <th className="py-1.5 px-2 text-center">OVR / POT</th>
                                <th className="py-1.5 pl-2 text-right">Cap Hit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {top8Players.map((pl) => (
                                <tr
                                  key={pl.id}
                                  data-testid="team-outlook-player-row"
                                  className="hover:bg-slate-900/70"
                                >
                                  <td className="py-1.5 pr-2">
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-black">
                                      {pl.pos}
                                    </span>
                                  </td>
                                  <td className="py-1.5 pr-2 font-sans font-bold text-white whitespace-nowrap">
                                    {pl.name}
                                  </td>
                                  <td className="py-1.5 px-2 text-center text-slate-300 tabular-nums">
                                    {pl.age}
                                  </td>
                                  <td className="py-1.5 px-2 text-center tabular-nums whitespace-nowrap">
                                    <span className="text-amber-300 font-black">{pl.ovr}</span>
                                    <span className="text-slate-500"> / </span>
                                    <span className="text-slate-300">{pl.pot || pl.ovr}</span>
                                  </td>
                                  <td className="py-1.5 pl-2 text-right text-slate-200 font-bold tabular-nums whitespace-nowrap">
                                    {fmtM2(calcPlayerCapHit(pl))}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* RIGHT: UPCOMING DRAFT PICKS BY YEAR + TOP POSITIONAL NEEDS + OPEN TRADE CTA */}
                      <div className="lg:col-span-5 space-y-3">
                        <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className="text-xs font-mono font-black uppercase tracking-wider text-amber-300">
                              Upcoming Draft Picks ({validTeamPicks.length})
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {nextDraftYear}–{nextDraftYear + 2}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {pickYears.map((yr) => {
                              const yrPicks = validTeamPicks.filter((pk) => pk.year === yr);
                              return (
                                <div key={yr} className="space-y-1">
                                  <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                                    {yr} Draft ({yrPicks.length})
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {yrPicks.length > 0 ? (
                                      yrPicks.map((pk) => (
                                        <span
                                          key={pk.id}
                                          data-testid="team-outlook-pick-pill"
                                          data-pick-year={pk.year}
                                          className={`px-2 py-0.5 rounded text-[10.5px] font-mono whitespace-nowrap border ${
                                            pk.round === 1
                                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/55 font-extrabold'
                                              : 'bg-slate-900 text-sky-300 border-slate-700'
                                          }`}
                                        >
                                          Rd {pk.round} (#{pk.overallSlot})
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[10.5px] font-mono text-slate-500 italic">
                                        No picks remaining
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 space-y-2">
                          <div className="text-xs font-mono font-black uppercase tracking-wider text-sky-300">
                            Top Positional Needs
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {topNeeds.map((n) => (
                              <div
                                key={n.pos}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between font-mono text-xs"
                              >
                                <span className="font-bold text-white">{n.pos}</span>
                                <span className="text-[10.5px] text-amber-300 tabular-nums">
                                  Top {n.topOvr} OVR
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`team-outlook-open-trade-${activeOutlookTeam.id}`}
                          onClick={() => {
                            handleRivalChange(activeOutlookTeam.id);
                            setSubView('trade_machine');
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black transition cursor-pointer shadow-md"
                        >
                          Open in Trade Machine →
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      ) : (
        /* SUB-VIEW 2: 24-HOUR NFU WAIVER WIRE & PRIORITY CLAIM SYSTEM */
        <div className="space-y-4">
          {/* Waiver Priority Governance Header & 1-32 Priority Ticker */}
          <div className="bg-slate-900 border border-slate-800 rounded-sm p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  CBA ARTICLE 29 WAIVER PRIORITY ENGINE (NON-RESETTING ROLLING ORDER)
                </div>
                <h4 className="text-sm font-bold text-white mt-0.5">
                  Your Current Waiver Priority: <span className="text-emerald-400">#{userWaiverEntry?.priorityRank} of 32</span> ({userWaiverEntry?.basisLabel})
                </h4>
              </div>

              <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-sm px-3 py-2 font-mono text-xs">
                <div>
                  <span className="text-slate-400">Comp-Pick Neutral Signings: </span>
                  <strong className="text-emerald-400">{state.compPickFormulaNeutralWins || 0}</strong>
                </div>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-400">
                    {state.phase === 'Offseason' ? 'Offseason Roster: ' : 'Active Roster: '}
                  </span>
                  <strong
                    className={
                      state.roster.length >= getMaxRosterLimitForPhase(state)
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }
                  >
                    {state.roster.length}/{getMaxRosterLimitForPhase(state)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs bg-slate-950 border border-slate-800 rounded-sm p-3">
              <div className="space-y-0.5">
                <div className="font-mono font-bold text-sky-400">
                  1. Priority Order (Weeks 1–3 vs Weeks 4–18)
                </div>
                <p className="text-slate-400 text-[11px]">
                  Weeks 1–3 follow reverse prior-season standings. Weeks 4–18 recalculate weekly by reverse current Win-Loss record (worst record = #1). <strong className="text-slate-200">Claiming a player does NOT drop you to the back of the line.</strong>
                </p>
              </div>
              <div className="space-y-0.5">
                <div className="font-mono font-bold text-amber-400">
                  2. Accrued Seasons & Week 9 Deadline Routing
                </div>
                <p className="text-slate-400 text-[11px]">
                  Players with <strong className="text-slate-200">&lt; 4 Accrued Seasons</strong> enter the 24-Hr Waiver Wire. Vested Veterans (<strong className="text-slate-200">4+ Accrued Seasons</strong>) bypass waivers before Week 9, but are subject to waivers after Week 9.
                </p>
              </div>
              <div className="space-y-0.5">
                <div className="font-mono font-bold text-emerald-400">
                  3. Contract Inheritance & Appendix V Comp Picks
                </div>
                <p className="text-slate-400 text-[11px]">
                  Waiver claims inherit the player&apos;s remaining Base Salary with <strong className="text-slate-200">$0 signing bonus dead-cap risk</strong> and <strong className="text-slate-200">zero negative impact</strong> on Phase 4 Compensatory Picks.
                </p>
              </div>
            </div>

            {/* 32-Team Waiver Order Horizontal Pill Bar */}
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                Live 1–32 League Waiver Wire Priority Order (Left = Highest Priority #1)
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
                {waiverOrder.map((entry) => {
                  const isUser = entry.team.id === state.userTeamId;
                  return (
                    <div
                      key={entry.team.id}
                      className={`px-2 py-1 rounded-sm font-mono text-[10px] shrink-0 border ${
                        isUser
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      #{entry.priorityRank} {entry.team.abbr} ({entry.team.wins}-{entry.team.losses})
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active 24-Hour Waiver Wire Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                  24-HOUR WAIVER PERIOD — RESOLVES ON &ldquo;ADVANCE WEEK&rdquo;
                </span>
                <h4 className="text-sm font-bold text-white">
                  Active 24-Hour Waiver Wire ({activeWaiverPlayers.length} Players Available)
                </h4>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Awarded to highest-priority claimant with Cap Space &amp; Roster Room
              </span>
            </div>

            {activeWaiverPlayers.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-sm p-6 text-center text-xs text-slate-500">
                No players currently on the 24-hour waiver wire. Cut a player with &lt; 4 accrued seasons or advance to next week to see new league cuts.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                      <th className="py-2 px-2.5">Player</th>
                      <th className="py-2 px-2">Pos</th>
                      <th className="py-2 px-2">OVR / POT</th>
                      <th className="py-2 px-2">Age / Accrued</th>
                      <th className="py-2 px-2">Former Club</th>
                      <th className="py-2 px-2">Inherited Base Contract</th>
                      <th className="py-2 px-2">Competing AI Claimants</th>
                      <th className="py-2 px-2.5 text-right">24-Hr Waiver Claim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {activeWaiverPlayers.map((wp) => {
                      const p = wp.player;
                      const aiRanks = wp.aiClaimantTeamIds.map((tid) => ({
                        tid,
                        rank: waiverRankByTeamId[tid] || 32,
                      })).sort((a, b) => a.rank - b.rank);
                      const bestAiClaimant = aiRanks[0];
                      const userBeatsAi =
                        !bestAiClaimant || userWaiverEntry.priorityRank < bestAiClaimant.rank;

                      return (
                        <tr key={wp.id} className="hover:bg-slate-950/60">
                          <td className="py-2.5 px-2.5">
                            <div className="font-bold text-white">{p.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {p.personalityArchetype} · Scheme Fit {p.schemeFit}%
                            </div>
                          </td>
                          <td className="py-2.5 px-2 font-mono font-bold text-emerald-400">{p.pos}</td>
                          <td className="py-2.5 px-2 font-mono">
                            <span className="text-white font-bold">{p.ovr}</span>
                            <span className="text-slate-500"> / </span>
                            <span className="text-sky-400">{p.pot}</span>
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            <div className="text-slate-200">Age {p.age}</div>
                            <div className="text-[10px] text-amber-400">
                              {p.accruedSeasons} Accrued {p.accruedSeasons === 1 ? 'Season' : 'Seasons'}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 font-mono text-slate-300">
                            Waived by {wp.formerTeamAbbr} (Wk {wp.waivedWeek})
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            <div className="text-emerald-400 font-bold">
                              {fmtM2(p.baseSalary)}/yr · {p.yearsLeft}yr
                            </div>
                            <div className="text-[10px] text-slate-400">$0 Bonus / $0 Dead Cap</div>
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            {aiRanks.length === 0 ? (
                              <span className="text-emerald-400 text-[11px]">Uncontested</span>
                            ) : (
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap gap-1">
                                  {aiRanks.map((ar) => (
                                    <span
                                      key={ar.tid}
                                      className={`px-1.5 py-0.5 rounded-sm text-[10px] border ${
                                        ar.rank < userWaiverEntry.priorityRank
                                          ? 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                                          : 'bg-slate-950 border-slate-700 text-slate-300'
                                      }`}
                                    >
                                      {ar.tid} (#{ar.rank})
                                    </span>
                                  ))}
                                </div>
                                <div className="text-[10px]">
                                  {userBeatsAi ? (
                                    <span className="text-emerald-400">Your #{userWaiverEntry.priorityRank} priority wins!</span>
                                  ) : (
                                    <span className="text-rose-400">{bestAiClaimant.tid} (#{bestAiClaimant.rank}) has higher priority</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-right">
                            <button
                              onClick={() => onToggleWaiverClaim(wp.id)}
                              className={`px-3 py-1.5 rounded-sm text-xs font-mono font-semibold border transition-colors ${
                                wp.userClaimed
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                                  : 'bg-slate-950 hover:bg-slate-800 text-emerald-300 border-emerald-500/40'
                              }`}
                            >
                              {wp.userClaimed ? '✓ Claim Queued (Withdraw)' : '+ Submit 24-Hr Claim'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Cleared Waivers / Vested Veteran Street Free Agents & Practice Squad Eligible */}
          <div className="bg-slate-900 border border-slate-800 rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  IMMEDIATE SIGNING POOL — APPENDIX V COMPENSATORY PICK NEUTRAL
                </span>
                <h4 className="text-sm font-bold text-white">
                  Cleared Waivers, Vested Veteran Street Free Agents &amp; Practice Squad Eligible ({clearedFreeAgents.length})
                </h4>
              </div>
              <span className="text-xs font-mono text-slate-400">
                4+ Accrued Season Vested Veterans cut before Week 9 bypass waivers immediately
              </span>
            </div>

            {clearedFreeAgents.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-sm p-6 text-center text-xs text-slate-500">
                No street free agents currently available. Unclaimed waiver players move here each week.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {clearedFreeAgents.map((fa) => {
                  const p = fa.player;
                  return (
                    <div
                      key={fa.id}
                      className="bg-slate-950 border border-slate-800 rounded-sm p-3 flex flex-col justify-between space-y-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-sm bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {p.pos} · {p.ovr} OVR
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-slate-900 border border-slate-800 text-sky-300">
                            {fa.status === 'PRACTICE_SQUAD_ELIGIBLE'
                              ? 'Cleared Waivers (PS Eligible)'
                              : 'Vested Vet Street FA (4+ Yrs)'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white pt-0.5">{p.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          Age {p.age} · {p.accruedSeasons} Accrued Seasons · Former {fa.formerTeamAbbr}
                        </div>
                        <div className="text-[11px] font-mono text-emerald-400">
                          1-Yr Vet Minimum Deal: {fmtM2(p.baseSalary)} ($0 Dead Cap)
                        </div>
                      </div>

                      <button
                        onClick={() => onSignClearedFreeAgent(fa.id)}
                        disabled={state.roster.length >= getMaxRosterLimitForPhase(state)}
                        className={`w-full py-1.5 px-3 rounded-sm text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          state.roster.length >= getMaxRosterLimitForPhase(state)
                            ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
                            : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        {state.roster.length >= getMaxRosterLimitForPhase(state)
                          ? `${getMaxRosterLimitForPhase(state)}-Man Roster Full (Cut Depth First)`
                          : 'Sign Street FA (Comp-Pick Neutral)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
