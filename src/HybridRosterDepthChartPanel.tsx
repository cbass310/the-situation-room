import React, { useMemo, useState } from 'react';
import {
  DepthChartSlot,
  LeagueState,
  Player,
  RpgNpcTarget,
} from './types';
import {
  calcSnapWeightedDepthChartMetrics,
  extractDisplaySurname,
  getPlayerDeterministicJerseyNumber,
  getPlayerPlaystyleArchetype,
  getPlayerSchemeFit,
  round1,
} from './engine';
import { NoirPortraitCard } from './NoirSvgStudio';
import { TeamPositionRankingsMatrixCard } from './FrontOfficeAnalytics64Panels';
import {
  buildLeagueAdvancedAnalytics,
  computeStandalonePlayerGvaFallback,
} from './advancedAnalyticsEngine';
import { ArrowUp, LayoutGrid, Shield, Table2, Users } from 'lucide-react';

export interface HybridRosterDepthChartPanelProps {
  state: LeagueState;
  onSwapDepthStrings: (slotId: string, swapType: '1_2' | '2_3' | '1_3') => void;
  onAssignSlotPlayer: (slotId: string, tier: 1 | 2 | 3, playerId: string) => void;
  onSetDepthChartAuthorityMode: (mode: 'OWNER_GM_MANUAL' | 'HC_DELEGATED_AUTO') => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  renderFormationBoardView: () => React.ReactNode;
}

type UnitFilter = 'ALL' | 'OFFENSE' | 'DEFENSE' | 'ST';
type StatusFilter = 'ALL' | 'EXPIRING' | 'DISGRUNTLED' | 'INJURED';

const OFF_POS_CHIPS = [
  { id: 'OFF_ALL', label: 'All', unit: 'OFFENSE' as const, matches: ['QB', 'RB', 'WR', 'TE', 'OL', 'OT', 'OG', 'C'] },
  { id: 'QB', label: 'QB', unit: 'OFFENSE' as const, matches: ['QB'] },
  { id: 'RB', label: 'RB', unit: 'OFFENSE' as const, matches: ['RB'] },
  { id: 'WR', label: 'WR', unit: 'OFFENSE' as const, matches: ['WR'] },
  { id: 'TE', label: 'TE', unit: 'OFFENSE' as const, matches: ['TE'] },
  { id: 'OL', label: 'OL', unit: 'OFFENSE' as const, matches: ['OL', 'OT', 'OG', 'C'] },
];

const DEF_POS_CHIPS = [
  { id: 'DEF_ALL', label: 'All', unit: 'DEFENSE' as const, matches: ['DL', 'EDGE', 'DE', 'DT', 'LB', 'CB', 'S'] },
  { id: 'DL', label: 'DL/EDGE', unit: 'DEFENSE' as const, matches: ['DL', 'EDGE', 'DE', 'DT'] },
  { id: 'LB', label: 'LB', unit: 'DEFENSE' as const, matches: ['LB'] },
  { id: 'CB', label: 'CB', unit: 'DEFENSE' as const, matches: ['CB'] },
  { id: 'S', label: 'S', unit: 'DEFENSE' as const, matches: ['S'] },
];

const ST_POS_CHIPS = [
  { id: 'ST_ALL', label: 'All', unit: 'ST' as const, matches: ['K', 'P'] },
  { id: 'K', label: 'K', unit: 'ST' as const, matches: ['K'] },
  { id: 'P', label: 'P', unit: 'ST' as const, matches: ['P'] },
];

const OFF_11_SLOTS: { slotId: string; badge: string; fallbackPos: string[] }[] = [
  { slotId: 'QB', badge: 'QB1', fallbackPos: ['QB'] },
  { slotId: 'RB', badge: 'RB1', fallbackPos: ['RB'] },
  { slotId: 'WR1', badge: 'WR1', fallbackPos: ['WR'] },
  { slotId: 'WR2', badge: 'WR2', fallbackPos: ['WR'] },
  { slotId: 'SLOT_WR', badge: 'WR3', fallbackPos: ['WR'] },
  { slotId: 'TE', badge: 'TE1', fallbackPos: ['TE'] },
  { slotId: 'LT', badge: 'LT1', fallbackPos: ['OL'] },
  { slotId: 'LG', badge: 'LG1', fallbackPos: ['OL'] },
  { slotId: 'C', badge: 'C1', fallbackPos: ['OL'] },
  { slotId: 'RG', badge: 'RG1', fallbackPos: ['OL'] },
  { slotId: 'RT', badge: 'RT1', fallbackPos: ['OL'] },
];

const DEF_11_SLOTS: { slotId: string; badge: string; fallbackPos: string[] }[] = [
  { slotId: 'EDGE1', badge: 'EDGE1', fallbackPos: ['DL', 'EDGE'] },
  { slotId: 'DT1', badge: 'DT1', fallbackPos: ['DL', 'DT'] },
  { slotId: 'DT2', badge: 'DT2', fallbackPos: ['DL', 'DT'] },
  { slotId: 'EDGE2', badge: 'EDGE2', fallbackPos: ['DL', 'EDGE'] },
  { slotId: 'OLB1', badge: 'OLB1', fallbackPos: ['LB'] },
  { slotId: 'MLB', badge: 'MLB1', fallbackPos: ['LB'] },
  { slotId: 'OLB2', badge: 'OLB2', fallbackPos: ['LB'] },
  { slotId: 'CB1', badge: 'CB1', fallbackPos: ['CB'] },
  { slotId: 'CB2', badge: 'CB2', fallbackPos: ['CB'] },
  { slotId: 'FS', badge: 'FS1', fallbackPos: ['S'] },
  { slotId: 'SS', badge: 'SS1', fallbackPos: ['S'] },
];

const POSITION_ORDER = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'];

function normalizePosKey(pos: string): string {
  const up = (pos || '').toUpperCase();
  if (['OT', 'OG', 'C', 'LT', 'LG', 'RG', 'RT'].includes(up)) return 'OL';
  if (['EDGE', 'DE', 'DT', 'NT'].includes(up)) return 'DL';
  if (['FS', 'SS'].includes(up)) return 'S';
  return up;
}

function getOvrCircleTone(ovr: number): string {
  if (ovr >= 88) return 'bg-emerald-500/20 border-emerald-400 text-emerald-300';
  if (ovr >= 80) return 'bg-cyan-500/20 border-cyan-400 text-cyan-200';
  if (ovr >= 73) return 'bg-amber-500/20 border-amber-400 text-amber-200';
  return 'bg-slate-800 border-slate-600 text-slate-300';
}

function getSlotBadgeColor(badge: string): string {
  if (badge.startsWith('QB')) return 'bg-rose-500/20 text-rose-300 border-rose-500/45';
  if (badge.startsWith('RB') || badge.startsWith('WR') || badge.startsWith('TE'))
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
  if (badge.startsWith('L') || badge.startsWith('R') || badge === 'C1')
    return 'bg-amber-500/20 text-amber-300 border-amber-500/45';
  if (badge.startsWith('EDGE') || badge.startsWith('DT'))
    return 'bg-orange-500/20 text-orange-300 border-orange-500/45';
  if (badge.startsWith('OLB') || badge.startsWith('MLB'))
    return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/45';
  return 'bg-sky-500/20 text-sky-300 border-sky-500/45';
}

export const HybridRosterDepthChartPanel: React.FC<HybridRosterDepthChartPanelProps> = ({
  state,
  onSwapDepthStrings,
  onAssignSlotPlayer,
  onSetDepthChartAuthorityMode,
  onOpenRpgModal,
  renderFormationBoardView,
}) => {
  const [viewMode, setViewMode] = useState<'HYBRID_TABLE' | 'FORMATION_BOARD'>('HYBRID_TABLE');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('ALL');
  const [posChipId, setPosChipId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const depthMetrics = useMemo(() => calcSnapWeightedDepthChartMetrics(state), [state]);
  const gvaByPlayerId = useMemo(
    () => buildLeagueAdvancedAnalytics(state).playerById,
    [state]
  );
  const authorityMode = state.depthChartAuthorityMode || 'OWNER_GM_MANUAL';

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    state.roster.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [state.roster]);

  const slotById = useMemo(() => {
    const map: Record<string, DepthChartSlot> = {};
    (state.depthChart || []).forEach((sl) => {
      map[sl.slotId] = sl;
    });
    return map;
  }, [state.depthChart]);

  // Determine Starting 11 strip side (switches automatically to Defense on defense filters)
  const stripSide: 'OFFENSE' | 'DEFENSE' = unitFilter === 'DEFENSE' ? 'DEFENSE' : 'OFFENSE';

  const starting11Strip = useMemo(() => {
    const template = stripSide === 'DEFENSE' ? DEF_11_SLOTS : OFF_11_SLOTS;
    const usedIds = new Set<string>();
    return template.map((item) => {
      const slot = slotById[item.slotId];
      let pl: Player | undefined = slot?.string1Id ? playerMap[slot.string1Id] : undefined;
      if (pl && usedIds.has(pl.id)) {
        pl = undefined;
      }
      if (!pl) {
        pl = [...state.roster]
          .filter(
            (cand) =>
              !usedIds.has(cand.id) &&
              item.fallbackPos.includes(normalizePosKey(cand.pos))
          )
          .sort((a, b) => b.ovr - a.ovr)[0];
      }
      if (pl) usedIds.add(pl.id);
      return {
        slotId: item.slotId,
        badge: item.badge,
        player: pl || null,
      };
    });
  }, [stripSide, slotById, playerMap, state.roster]);

  const stripSummary = useMemo(() => {
    const valid = starting11Strip
      .map((s) => s.player)
      .filter((p): p is Player => Boolean(p));
    if (valid.length === 0) {
      return { avgOvr: userTeam.ovr, avgAge: 26.0, schemeFitPct: 80 };
    }
    const avgOvr = Math.round(valid.reduce((acc, p) => acc + p.ovr, 0) / valid.length);
    const avgAge = round1(valid.reduce((acc, p) => acc + p.age, 0) / valid.length);
    const avgFit = Math.round(
      valid.reduce(
        (acc, p) =>
          acc +
          getPlayerSchemeFit(
            p,
            state.staff,
            state.gamePlan?.offensivePlan,
            state.gamePlan?.defensivePlan
          ).fitScore,
        0
      ) / valid.length
    );
    return { avgOvr, avgAge, schemeFitPct: avgFit };
  }, [starting11Strip, state, userTeam.ovr]);

  // Build player -> best depth tier & slot lookup for the football-only depth table
  const playerDepthMeta = useMemo(() => {
    const map: Record<string, { tier: 1 | 2 | 3 | 4; slotId: string; slotLabel: string }> = {};
    (state.depthChart || []).forEach((sl) => {
      const assign = (pid: string | null | undefined, tier: 1 | 2 | 3) => {
        if (!pid) return;
        const prev = map[pid];
        if (!prev || tier < prev.tier) {
          map[pid] = { tier, slotId: sl.slotId, slotLabel: sl.slotId };
        }
      };
      assign(sl.string1Id, 1);
      assign(sl.string2Id, 2);
      assign(sl.string3Id, 3);
    });
    return map;
  }, [state.depthChart]);

  const activeChipMatches = useMemo(() => {
    if (posChipId === 'ALL') return null;
    const allChips = [...OFF_POS_CHIPS, ...DEF_POS_CHIPS, ...ST_POS_CHIPS];
    return allChips.find((c) => c.id === posChipId)?.matches || null;
  }, [posChipId]);

  const groupedRosterRows = useMemo(() => {
    const filtered = state.roster.filter((p) => {
      const norm = normalizePosKey(p.pos);
      if (activeChipMatches && !activeChipMatches.includes(norm) && !activeChipMatches.includes(p.pos.toUpperCase())) {
        return false;
      }
      if (statusFilter === 'EXPIRING' && (p.yearsLeft || 1) > 1) return false;
      if (statusFilter === 'DISGRUNTLED' && (p.morale ?? 80) >= 65) return false;
      if (statusFilter === 'INJURED' && (p.injuryWeeks || 0) <= 0) return false;
      return true;
    });

    const byPos = new Map<string, Player[]>();
    filtered.forEach((p) => {
      const norm = normalizePosKey(p.pos);
      const list = byPos.get(norm) || [];
      list.push(p);
      byPos.set(norm, list);
    });

    const groups: { pos: string; players: Player[] }[] = [];
    POSITION_ORDER.forEach((pos) => {
      const list = byPos.get(pos);
      if (list && list.length > 0) {
        list.sort((a, b) => {
          const tierA = playerDepthMeta[a.id]?.tier ?? 4;
          const tierB = playerDepthMeta[b.id]?.tier ?? 4;
          if (tierA !== tierB) return tierA - tierB;
          return b.ovr - a.ovr || b.pot - a.pot;
        });
        groups.push({ pos, players: list });
      }
    });
    return groups;
  }, [state.roster, activeChipMatches, statusFilter, playerDepthMeta]);

  const expiringCount = useMemo(
    () => state.roster.filter((p) => (p.yearsLeft || 1) <= 1).length,
    [state.roster]
  );
  const disgruntledCount = useMemo(
    () => state.roster.filter((p) => (p.morale ?? 80) < 65).length,
    [state.roster]
  );
  const injuredCount = useMemo(
    () => state.roster.filter((p) => (p.injuryWeeks || 0) > 0).length,
    [state.roster]
  );

  const handleSelectChip = (chipId: string, unit: UnitFilter) => {
    setPosChipId(chipId);
    setUnitFilter(unit);
  };

  const renderDepthBadge = (tier: 1 | 2 | 3 | 4) => {
    if (tier === 1) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-black">
          1ST
        </span>
      );
    }
    if (tier === 2) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/45 text-sky-300 font-mono text-[10px] font-black">
          2ND
        </span>
      );
    }
    if (tier === 3) {
      return (
        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-amber-300 font-mono text-[10px] font-black">
          3RD
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 font-mono text-[10px] font-bold">
        R
      </span>
    );
  };

  return (
    <div data-testid="hybrid-roster-depth-chart-workspace" className="space-y-3.5">
      {/* ====================================================================
          ROW 1: SINGLE-ROW GROUPED UNIT FILTER BAR & FORMATION BOARD TOGGLE
          ==================================================================== */}
      <div
        data-testid="depth-grouped-unit-filter-bar"
        className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2 flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          {/* ALL */}
          <button
            type="button"
            data-testid="depth-filter-all"
            onClick={() => handleSelectChip('ALL', 'ALL')}
            className={`px-2 py-1 rounded-lg font-mono text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              posChipId === 'ALL'
                ? 'bg-emerald-500 text-[#060911]'
                : 'bg-[#0b101b] text-slate-300 hover:text-white border border-[#1f2b3e]'
            }`}
          >
            All 53
          </button>

          {/* OFFENSE GROUP */}
          <div className="flex items-center gap-0.5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-1 py-0.5 shrink-0">
            <span className="text-[9px] font-mono font-extrabold text-emerald-400 uppercase px-1">
              OFF
            </span>
            {OFF_POS_CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`depth-filter-${c.id.toLowerCase()}`}
                onClick={() => handleSelectChip(c.id, 'OFFENSE')}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                  posChipId === c.id
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* DEFENSE GROUP */}
          <div className="flex items-center gap-0.5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-1 py-0.5 shrink-0">
            <span className="text-[9px] font-mono font-extrabold text-sky-400 uppercase px-1">
              DEF
            </span>
            {DEF_POS_CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`depth-filter-${c.id.toLowerCase()}`}
                onClick={() => handleSelectChip(c.id, 'DEFENSE')}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                  posChipId === c.id
                    ? 'bg-sky-500 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* ST GROUP */}
          <div className="flex items-center gap-0.5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-1 py-0.5 shrink-0">
            <span className="text-[9px] font-mono font-extrabold text-amber-400 uppercase px-1">
              ST
            </span>
            {ST_POS_CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`depth-filter-${c.id.toLowerCase()}`}
                onClick={() => handleSelectChip(c.id, 'ST')}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                  posChipId === c.id
                    ? 'bg-amber-500 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* STATUS QUICK PILLS (Injured removed — already in Roster header) */}
          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'EXPIRING', label: `Expiring (${expiringCount})`, activeCls: 'bg-amber-500/25 border-amber-400 text-amber-200' },
                { id: 'DISGRUNTLED', label: `Disgruntled (${disgruntledCount})`, activeCls: 'bg-rose-500/25 border-rose-400 text-rose-200' },
              ] as const
            ).map((st) => {
              const isOn = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(isOn ? 'ALL' : st.id)}
                  className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                    isOn
                      ? st.activeCls
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* FAR RIGHT: COMPACT 1-CLICK VIEW TOGGLE ON THE EXACT SAME ROW */}
        <button
          type="button"
          data-testid="depth-toggle-formation-board-btn"
          onClick={() =>
            setViewMode((prev) =>
              prev === 'HYBRID_TABLE' ? 'FORMATION_BOARD' : 'HYBRID_TABLE'
            )
          }
          className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-extrabold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
            viewMode === 'FORMATION_BOARD'
              ? 'bg-cyan-500 border-cyan-400 text-[#060911] shadow'
              : 'bg-slate-900 hover:bg-slate-800 border-cyan-500/45 text-cyan-300'
          }`}
        >
          {viewMode === 'FORMATION_BOARD' ? (
            <>
              <Table2 className="w-3.5 h-3.5 shrink-0" />
              <span>Table View</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>Formation Board</span>
            </>
          )}
        </button>
      </div>

      {/* ====================================================================
          OPTIONAL 1-CLICK FORMATION BOARD VIEW
          ==================================================================== */}
      {viewMode === 'FORMATION_BOARD' ? (
        <div data-testid="depth-formation-board-drawer-view">
          {renderFormationBoardView()}
        </div>
      ) : (
        <>
          {/* ====================================================================
              ROW 2: HORIZONTAL 11-STARTER COMIC-NOIR PORTRAIT STRIP + SUMMARY TILE
              ==================================================================== */}
          <div
            data-testid="depth-11-starter-portrait-strip"
            className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-black uppercase ${
                    stripSide === 'OFFENSE'
                      ? 'bg-emerald-500/20 border border-emerald-500/45 text-emerald-300'
                      : 'bg-sky-500/20 border border-sky-500/45 text-sky-300'
                  }`}
                >
                  Starting 11 {stripSide === 'OFFENSE' ? 'Offense' : 'Defense'}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Click any starter to open full Dossier, Contract &amp; RPG Hub
                </span>
              </div>
              <div className="flex items-center gap-1 bg-[#0b101b] p-0.5 rounded-lg border border-[#1f2b3e] font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => handleSelectChip('OFF_ALL', 'OFFENSE')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    stripSide === 'OFFENSE'
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Offense 11
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectChip('DEF_ALL', 'DEFENSE')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    stripSide === 'DEFENSE'
                      ? 'bg-sky-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Defense 11
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 items-stretch">
              {starting11Strip.map((entry) => {
                const pl = entry.player;
                const lastName = pl
                  ? extractDisplaySurname(pl.name)
                  : 'Vacant';
                return (
                  <button
                    key={entry.slotId}
                    type="button"
                    data-testid={`starter-strip-card-${entry.slotId}`}
                    onClick={() => {
                      if (pl) {
                        onOpenRpgModal({ entityType: 'PLAYER', entityId: pl.id });
                      }
                    }}
                    className="rounded-lg bg-[#0b101b] hover:bg-[#162033] border border-[#1f2b3e] hover:border-emerald-500/50 p-1.5 flex flex-col items-center justify-between gap-1 text-center transition cursor-pointer min-w-0"
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-black leading-none ${getSlotBadgeColor(
                        entry.badge
                      )}`}
                    >
                      {entry.badge}
                    </span>
                    {pl ? (
                      <NoirPortraitCard
                        personId={pl.id}
                        name={pl.name}
                        roleLabel={pl.pos}
                        entityType="PLAYER"
                        age={pl.age}
                        jerseyNumber={getPlayerDeterministicJerseyNumber(pl)}
                        isCaptain={(pl.captainStars || 0) > 0}
                        captainStars={pl.captainStars || 1}
                        teamColor={userTeam.color}
                        teamAbbr={userTeam.abbr}
                        size="sm"
                        hideBottomStamp
                        className="!w-14 !h-16"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-500">
                        —
                      </div>
                    )}
                    <div className="text-[10px] font-bold text-white truncate w-full leading-tight">
                      {lastName}
                    </div>
                    <div
                      data-testid={`depth-card-ovr-${entry.slotId}`}
                      className={`px-1.5 py-0.5 rounded-full border font-mono text-[9px] font-black tabular-nums leading-none ${getOvrCircleTone(
                        pl?.ovr || 65
                      )}`}
                    >
                      {pl ? `${pl.ovr} OVR` : '—'}
                    </div>
                  </button>
                );
              })}

              {/* 12th Tile: Compact Summary Tile (Scheme Fit %, Avg OVR, Avg Age) */}
              <div
                data-testid="starter-strip-summary-tile"
                className="rounded-lg bg-slate-950 border border-emerald-500/40 p-2 flex flex-col justify-between text-center font-mono"
              >
                <div className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                  UNIT VITALS
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">TEAM OVR</div>
                  <div
                    data-testid="depth-telemetry-team-ovr"
                    className="text-sm font-black text-white tabular-nums leading-tight"
                  >
                    {Math.round(depthMetrics.teamOvr)}
                  </div>
                </div>
                <div className="space-y-0.5 text-[10px]">
                  <div className="text-cyan-300 font-bold">
                    Fit {stripSummary.schemeFitPct}%
                  </div>
                  <div className="text-slate-300">
                    Unit {stripSummary.avgOvr} · {stripSummary.avgAge}y
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ====================================================================
              ROW 3: 2-COLUMN SPLIT WORKSPACE (~75% LEFT TABLE | ~25% STICKY RIGHT RAIL)
              ==================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT COLUMN (~75%): FOOTBALL-ONLY DEPTH TABLE (ZERO FINANCIAL COLUMNS / ZERO H-SCROLL) */}
            <div
              data-testid="hybrid-football-depth-table-card"
              className="lg:col-span-9 bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-2 text-white font-bold">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Active Depth Chart &amp; Football Roster</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Click any player row for Contract, Cap Hit, Restructure, Extend, Shop &amp; RPG
                </span>
              </div>

              <div className="w-full overflow-x-hidden">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-[#0b101b] border-b border-[#1f2b3e] text-[10px] font-mono uppercase text-slate-400">
                      <th className="py-2 pl-3 pr-1 w-[62px]">Depth</th>
                      <th className="py-2 px-2 w-[31%]">Player</th>
                      <th className="py-2 px-1.5 w-[44px] text-center">Age</th>
                      <th className="py-2 px-1.5 w-[72px] text-center">OVR / POT</th>
                      <th className="py-2 px-2 w-[25%]">Playstyle &amp; Scheme Fit</th>
                      <th className="py-2 px-1.5 w-[70px] text-center">LDR / EGO</th>
                      <th className="py-2 px-1.5 w-[48px] text-center">MOR</th>
                      <th className="py-2 pl-1.5 pr-3 w-[88px] text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2b3e]/80 text-xs">
                    {groupedRosterRows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 font-mono">
                          No players match the selected position/status filter.
                        </td>
                      </tr>
                    ) : (
                      groupedRosterRows.map((group) => (
                        <React.Fragment key={group.pos}>
                          <tr className="bg-slate-950/90 border-y border-slate-800">
                            <td
                              colSpan={8}
                              className="py-1.5 px-3 text-[10px] font-mono font-black uppercase tracking-wider text-emerald-400"
                            >
                              {group.pos} Room ({group.players.length})
                            </td>
                          </tr>
                          {group.players.map((p) => {
                            const depthInfo = playerDepthMeta[p.id];
                            const tier: 1 | 2 | 3 | 4 = depthInfo?.tier ?? 4;
                            const fit = getPlayerSchemeFit(
                              p,
                              state.staff,
                              state.gamePlan?.offensivePlan,
                              state.gamePlan?.defensivePlan
                            );
                            const morale = Math.round(p.morale ?? 80);
                            const jerseyNum = getPlayerDeterministicJerseyNumber(p);
                            const school = p.almaMaterCollege || p.college || '';
                            const hometown = [p.hometownCity, p.hometownState]
                              .filter(Boolean)
                              .join(', ');
                            const canPromote = Boolean(depthInfo && depthInfo.tier > 1);
                            const fallbackSlotForPos = (state.depthChart || []).find((sl) =>
                              sl.eligiblePositions.includes(p.pos)
                            );

                            return (
                              <tr
                                key={p.id}
                                data-testid={`hybrid-roster-row-${p.id}`}
                                onClick={() =>
                                  onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id })
                                }
                                className="hover:bg-[#162033]/85 transition-colors cursor-pointer group"
                              >
                                <td className="py-2 pl-3 pr-1 align-middle">
                                  <div className="flex items-center gap-1">
                                    {renderDepthBadge(tier)}
                                    {(canPromote || (!depthInfo && fallbackSlotForPos)) && (
                                      <button
                                        type="button"
                                        title={
                                          canPromote
                                            ? `Promote ${p.name} up depth chart`
                                            : `Assign ${p.name} to 2nd string`
                                        }
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (depthInfo && depthInfo.tier === 2) {
                                            onSwapDepthStrings(depthInfo.slotId, '1_2');
                                          } else if (depthInfo && depthInfo.tier === 3) {
                                            onSwapDepthStrings(depthInfo.slotId, '2_3');
                                          } else if (fallbackSlotForPos) {
                                            onAssignSlotPlayer(fallbackSlotForPos.slotId, 2, p.id);
                                          }
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] transition cursor-pointer"
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </td>

                                <td className="py-2 px-2 align-middle">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="shrink-0">
                                      <NoirPortraitCard
                                        personId={p.id}
                                        name={p.name}
                                        roleLabel={p.pos}
                                        entityType="PLAYER"
                                        age={p.age}
                                        jerseyNumber={jerseyNum}
                                        isCaptain={(p.captainStars || 0) > 0}
                                        captainStars={p.captainStars || 1}
                                        teamColor={userTeam.color}
                                        teamAbbr={userTeam.abbr}
                                        size="xs"
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1 min-w-0">
                                        <span className="font-bold text-white group-hover:text-emerald-300 truncate">
                                          {p.name}
                                        </span>
                                        {(p.captainStars || 0) > 0 && (
                                          <span
                                            title="Team Captain"
                                            className="px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[9px] font-black shrink-0"
                                          >
                                            C
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-400 truncate">
                                        #{jerseyNum}
                                        {school ? ` · ${school}` : ''}
                                        {hometown ? ` · ${hometown}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-2 px-1.5 text-center font-mono text-slate-300 tabular-nums align-middle">
                                  {p.age}
                                </td>

                                <td className="py-2 px-1.5 text-center font-mono tabular-nums align-middle">
                                  {(() => {
                                    const gvaRow = gvaByPlayerId[p.id];
                                    const gvaFallback = gvaRow
                                      ? null
                                      : computeStandalonePlayerGvaFallback(p);
                                    const gvaGrade = gvaRow?.gvaGrade ?? gvaFallback!.gvaGrade;
                                    const gvaTier = gvaRow?.tier ?? gvaFallback!.tier;
                                    return (
                                      <div className="inline-flex flex-col items-center gap-0.5 leading-tight">
                                        <div className="inline-flex flex-col items-center px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e]">
                                          <span className="text-xs font-black text-emerald-400">
                                            {p.ovr}
                                          </span>
                                          <span className="text-[9px] text-sky-300 font-bold">
                                            POT {p.pot}
                                          </span>
                                        </div>
                                        <span
                                          data-testid="roster-row-gva-badge"
                                          title={`GVA Positional Grade: ${gvaGrade.toFixed(1)} (${gvaTier.label})`}
                                          className={`px-1.5 py-0.2 rounded border text-[9px] font-black whitespace-nowrap ${gvaTier.badgeClasses}`}
                                        >
                                          GVA {gvaGrade.toFixed(1)}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                </td>

                                <td className="py-2 px-2 align-middle">
                                  <div className="text-[11px] font-semibold text-slate-200 truncate">
                                    {getPlayerPlaystyleArchetype(p)}
                                  </div>
                                  <div
                                    className={`text-[10px] font-mono font-bold truncate ${
                                      fit.tier === 'IDEAL'
                                        ? 'text-emerald-400'
                                        : fit.tier === 'SOLID'
                                        ? 'text-sky-300'
                                        : 'text-amber-300'
                                    }`}
                                  >
                                    {fit.shortBadge} ({fit.fitScore}%)
                                  </div>
                                </td>

                                <td className="py-2 px-1.5 text-center font-mono text-[11px] tabular-nums align-middle">
                                  <span className="text-emerald-300 font-bold">
                                    {p.leadership ?? 74}
                                  </span>
                                  <span className="text-slate-600">/</span>
                                  <span
                                    className={
                                      (p.egoVolatility ?? 50) >= 82
                                        ? 'text-rose-400 font-bold'
                                        : 'text-slate-300'
                                    }
                                  >
                                    {p.egoVolatility ?? 50}
                                  </span>
                                </td>

                                <td className="py-2 px-1.5 text-center font-mono text-[11px] font-bold tabular-nums align-middle">
                                  <span
                                    className={
                                      morale >= 75
                                        ? 'text-emerald-400'
                                        : morale >= 60
                                        ? 'text-amber-300'
                                        : 'text-rose-400'
                                    }
                                  >
                                    {morale}
                                  </span>
                                </td>

                                <td className="py-2 pl-1.5 pr-3 text-right font-mono text-[10px] align-middle">
                                  {(p.injuryWeeks || 0) > 0 ? (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/45 text-rose-300 font-bold whitespace-nowrap">
                                      IR {p.injuryWeeks}w
                                    </span>
                                  ) : p.onTradeBlock ? (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/45 text-amber-300 font-bold whitespace-nowrap">
                                      Block
                                    </span>
                                  ) : (p.yearsLeft || 1) <= 1 ? (
                                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold whitespace-nowrap">
                                      Expiring
                                    </span>
                                  ) : (
                                    <span className="text-emerald-400/90 font-semibold">
                                      Active
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RIGHT COLUMN (~25%): STICKY RAIL WITH AUTHORITY TOGGLE + 32-TEAM POSITIONAL UNIT RANKINGS */}
            <aside className="lg:col-span-3 lg:sticky lg:top-4 space-y-3">
              {/* Compact Depth Chart Authority Toggle */}
              <div
                data-testid="depth-chart-authority-bar"
                className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    <span>Depth Authority</span>
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">
                    {authorityMode === 'OWNER_GM_MANUAL' ? 'Manual' : 'HC Auto'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <button
                    type="button"
                    data-testid="depth-authority-manual-btn"
                    onClick={() => onSetDepthChartAuthorityMode('OWNER_GM_MANUAL')}
                    className={`py-1.5 px-2 rounded-lg border font-bold cursor-pointer transition ${
                      authorityMode === 'OWNER_GM_MANUAL'
                        ? 'bg-emerald-500 border-emerald-400 text-[#060911]'
                        : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
                    }`}
                  >
                    Manual
                  </button>
                  <button
                    type="button"
                    data-testid="depth-authority-hc-btn"
                    onClick={() => onSetDepthChartAuthorityMode('HC_DELEGATED_AUTO')}
                    className={`py-1.5 px-2 rounded-lg border font-bold cursor-pointer transition ${
                      authorityMode === 'HC_DELEGATED_AUTO'
                        ? 'bg-cyan-500 border-cyan-400 text-[#060911]'
                        : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
                    }`}
                  >
                    Delegate HC
                  </button>
                </div>
              </div>

              {/* Team Positional Unit Rankings vs. 32 NFU Clubs (Exclusive to Depth Chart Rail!) */}
              <TeamPositionRankingsMatrixCard
                state={state}
                onOpenPersonDossier={onOpenRpgModal}
                compact
                railMode
              />
            </aside>
          </div>
        </>
      )}
    </div>
  );
};
