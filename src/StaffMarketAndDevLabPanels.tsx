import React, { useEffect, useMemo, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Flame,
  FlaskConical,
  MessageSquare,
  Search,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { NoirPortraitCard } from './NoirSvgStudio';
import { reconcileRevolvingTradeHotlineOffers } from './draftRecapEngine';
import {
  DevLabProgramId,
  DraftTradeUpOffer,
  FreeAgentStaffCandidate,
  LeagueState,
  Player,
  RpgNpcTarget,
  StaffMarketplaceCategoryId,
  StaffMember,
  StaffRoleId,
  UdfaHiddenDevCandidate,
} from './types';
import {
  DEV_LAB_PROGRAMS,
  buildInitialFreeAgentFrenzyState,
  buildInitialOffseasonDevLabState,
  buildStaffMarketplaceState,
  detectFranchiseStaffVacancies,
  evaluateFreeAgentFrenzyProfile,
  findAlmaMaterPipelineMatch,
  fmtM2,
  generateIncomingDraftTradeUpOffers,
  generatePostDraftUdfaFrenzy25,
  getCoachOvrTierChip,
  getDevLabMaxSlots,
  getEligiblePoachPromotionTargets,
  getSuperAgentNegotiationModifier,
  inferPlayerDevTrait,
  isStaffSeatNameVacant,
} from './engine';
import type { FranchiseLeadershipSeatStatus } from './engine';

// ============================================================================
// 1. 350+ FREE AGENT STAFF DATABASE & 32-TEAM STAFF POACHING ENGINE
// ============================================================================

export type StaffWarRoomPillFilterId =
  | 'OPEN_VACANCIES'
  | 'ALL'
  | 'PRESIDENT_CEO'
  | 'GM'
  | 'HEAD_COACH'
  | 'OC'
  | 'DC'
  | 'STC'
  | 'COORDINATORS'
  | 'POSITION_COACHES'
  | 'MEDICAL_SCOUTING'
  | 'POACH_RIVAL_RISING'
  | 'RETIRING_HOF';

export interface StaffFreeAgentMarketplaceAndPoachingPanelProps {
  state: LeagueState;
  onHireFreeAgentStaff: (
    candidate: FreeAgentStaffCandidate,
    targetSlotId: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onPoachRivalStaffMember: (
    rivalTeamId: string,
    rivalStaff: StaffMember,
    targetSlotId: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  initialViewMode?: 'FA_MARKET' | 'RIVAL_32_POACH';
  initialInspectedTeamId?: string;
  onAdvanceStaffCarouselWave?: () => void;
  onAutoFillAllStaffVacancies?: () => void;
  onPromoteInternalCandidateForSeat?: (
    sourceRoleId: StaffRoleId,
    targetRoleId: StaffRoleId
  ) => void;
  onJumpToRetiringAndHofSection?: () => void;
  /** Offseason Stage 1 pill-bar split: MY_STAFF shows leadership/staff seats; OPEN_MARKET shows unified hiring market */
  displayMode?: 'FULL' | 'MY_STAFF' | 'OPEN_MARKET';
  externalFocusedSeatSlot?: (StaffRoleId | 'ceo' | 'team_president') | null;
  externalNeedsCategoryFilter?: 'CEO' | 'PRES' | 'GM' | 'HC' | 'OC' | 'DC' | 'STC' | 'POS' | 'MED' | null;
  onRequestOpenMarketForSeat?: (slotId: StaffRoleId | 'ceo' | 'team_president') => void;
}

export const StaffFreeAgentMarketplaceAndPoachingPanel: React.FC<
  StaffFreeAgentMarketplaceAndPoachingPanelProps
> = ({
  state,
  onHireFreeAgentStaff,
  onPoachRivalStaffMember,
  onOpenRpgModal,
  initialViewMode,
  initialInspectedTeamId,
  onAdvanceStaffCarouselWave,
  onAutoFillAllStaffVacancies,
  onPromoteInternalCandidateForSeat,
  onJumpToRetiringAndHofSection,
  displayMode = 'FULL',
  externalFocusedSeatSlot = null,
  externalNeedsCategoryFilter = null,
  onRequestOpenMarketForSeat,
}) => {
  const [viewMode, setViewMode] = useState<'FA_MARKET' | 'RIVAL_32_POACH'>(
    initialViewMode || 'FA_MARKET'
  );

  const vacancyTelemetry = useMemo(
    () => detectFranchiseStaffVacancies(state),
    [state]
  );

  const [warRoomPill, setWarRoomPill] = useState<StaffWarRoomPillFilterId>(() =>
    detectFranchiseStaffVacancies(state).vacantSeats.length > 0 ? 'OPEN_VACANCIES' : 'ALL'
  );
  const [focusedSeatSlot, setFocusedSeatSlot] = useState<
    (StaffRoleId | 'ceo' | 'team_president') | null
  >(null);
  const [category, setCategory] = useState<StaffMarketplaceCategoryId>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortKey, setSortKey] = useState<'rating' | 'salary' | 'age' | 'name'>('rating');
  const [redemptionOnly, setRedemptionOnly] = useState<boolean>(false);
  const [formerPlayersOnly, setFormerPlayersOnly] = useState<boolean>(false);
  const [slotOverrides, setSlotOverrides] = useState<
    Record<string, StaffRoleId | 'ceo' | 'team_president'>
  >({});
  const [selectedStaffCandId, setSelectedStaffCandId] = useState<string | null>(null);
  const [showVacanciesDrawer, setShowVacanciesDrawer] = useState<boolean>(
    displayMode === 'MY_STAFF'
  );

  // Auto-switch to OPEN_VACANCIES when new vacancies open up (e.g. Black Monday firing)
  const prevVacancyCountRef = React.useRef<number>(vacancyTelemetry.vacantSeats.length);
  React.useEffect(() => {
    if (
      vacancyTelemetry.vacantSeats.length > prevVacancyCountRef.current &&
      vacancyTelemetry.vacantSeats.length > 0
    ) {
      setWarRoomPill('OPEN_VACANCIES');
      setFocusedSeatSlot(null);
    } else if (
      vacancyTelemetry.vacantSeats.length === 0 &&
      warRoomPill === 'OPEN_VACANCIES' &&
      !focusedSeatSlot
    ) {
      setWarRoomPill('ALL');
    }
    prevVacancyCountRef.current = vacancyTelemetry.vacantSeats.length;
  }, [vacancyTelemetry.vacantSeats.length, warRoomPill, focusedSeatSlot]);

  const rivalOwners = useMemo(
    () => state.owners.filter((o) => o.id !== state.userTeamId),
    [state.owners, state.userTeamId]
  );

  // Patch 6.3.9: Aggregate high-OVR (80-91 OVR) underlying Tier 3-6 coaches & Assistant GMs from all 31 rival franchises
  const rivalRisingStaff = useMemo(() => {
    const underlyingRoleIds = new Set<StaffRoleId>([
      'off_pgc',
      'db_coach',
      'sr_def_asst',
      'asst_hc',
      'qb_coach',
      'rb_coach',
      'wr_coach',
      'te_coach',
      'ol_coach',
      'dl_coach',
      'lb_coach',
      'asst_ol',
      'asst_qb_wr',
      'asst_lb',
      'asst_db_saf',
      'def_asst_nickel',
      'asst_st',
      'off_qc_1',
      'off_qc_2',
      'def_qc_1',
      'def_qc_2',
      'scout',
      'dir_research_ops',
    ]);
    const collected: {
      teamId: string;
      teamAbbr: string;
      teamName: string;
      staff: StaffMember;
      tierLabel: string;
      promoTargets: { targetRoleId: StaffRoleId | 'ceo' | 'team_president'; label: string }[];
    }[] = [];

    rivalOwners.forEach((ow) => {
      const org = state.allTeamsLeagueRosters?.[ow.id];
      const staffList = org?.staff || [];
      staffList.forEach((st) => {
        if (!underlyingRoleIds.has(st.id)) return;
        if (isStaffSeatNameVacant(st.name, st.years, st.isVacant)) return;
        const targets = getEligiblePoachPromotionTargets(st);
        if (targets.length === 0) return;
        const tierNum = st.bearsTier ?? (st.id === 'scout' || st.id === 'dir_research_ops' ? 0 : 4);
        const tierLabel =
          tierNum === 0
            ? 'Front Office · Asst GM / Scouting'
            : tierNum === 3
            ? 'Tier 3 · Pass/Run Game Coord'
            : tierNum === 4
            ? 'Tier 4 · Position Coach'
            : tierNum === 5
            ? 'Tier 5 · Asst Position Coach'
            : 'Tier 6 · Quality Control / Analytics';
        collected.push({
          teamId: ow.id,
          teamAbbr: ow.abbr,
          teamName: `${ow.city} ${ow.name}`,
          staff: st,
          tierLabel,
          promoTargets: targets,
        });
      });
    });

    const elite = collected.filter((item) => item.staff.rating >= 80);
    const base = elite.length >= 12 ? elite : collected.filter((item) => item.staff.rating >= 75);
    const list = base.length > 0 ? base : collected;
    return list.sort((a, b) => b.staff.rating - a.staff.rating).slice(0, 60);
  }, [rivalOwners, state.allTeamsLeagueRosters]);

  const [risingPromoOverrides, setRisingPromoOverrides] = useState<
    Record<string, StaffRoleId | 'ceo' | 'team_president'>
  >({});

  const [inspectedTeamId, setInspectedTeamId] = useState<string>(
    initialInspectedTeamId || rivalOwners[0]?.id || ''
  );

  React.useEffect(() => {
    if (initialViewMode) setViewMode(initialViewMode);
  }, [initialViewMode]);

  React.useEffect(() => {
    if (initialInspectedTeamId) setInspectedTeamId(initialInspectedTeamId);
  }, [initialInspectedTeamId]);

  const marketplace = useMemo(
    () => state.staffMarketplace || buildStaffMarketplaceState(state, state.blackMondayWire),
    [state]
  );

  const showExactCoachOvr = Boolean(state.leagueSettings?.showCoachOvrOnHiringMarket);

  const vacantSlotIdSet = useMemo(
    () => new Set(vacancyTelemetry.vacantSeats.map((s) => s.slotId)),
    [vacancyTelemetry.vacantSeats]
  );

  const handleSelectSeatFromVacancyTracker = (
    seat: FranchiseLeadershipSeatStatus
  ) => {
    if (displayMode === 'MY_STAFF' && onRequestOpenMarketForSeat) {
      onRequestOpenMarketForSeat(seat.slotId);
      return;
    }
    setViewMode('FA_MARKET');
    setFocusedSeatSlot(seat.slotId);
    setCategory('ALL');
    if (seat.slotId === 'team_president' || seat.slotId === 'ceo') {
      setWarRoomPill('PRESIDENT_CEO');
    } else if (seat.slotId === 'gm') {
      setWarRoomPill('GM');
    } else if (seat.slotId === 'hc' || seat.slotId === 'asst_hc') {
      setWarRoomPill('HEAD_COACH');
    } else if (
      seat.slotId === 'oc' ||
      seat.slotId === 'dc' ||
      seat.slotId === 'stc' ||
      seat.slotId === 'off_pgc' ||
      seat.slotId === 'sr_def_asst'
    ) {
      setWarRoomPill('COORDINATORS');
    } else if (
      seat.slotId === 'cmo' ||
      seat.slotId === 'rehab' ||
      seat.slotId === 'scout' ||
      seat.slotId === 'dir_research_ops'
    ) {
      setWarRoomPill('MEDICAL_SCOUTING');
    } else {
      setWarRoomPill('POSITION_COACHES');
    }
  };

  useEffect(() => {
    if (!externalFocusedSeatSlot) return;
    const seat = vacancyTelemetry.allSeats.find((s) => s.slotId === externalFocusedSeatSlot);
    if (seat && displayMode !== 'MY_STAFF') {
      setViewMode('FA_MARKET');
      setFocusedSeatSlot(seat.slotId);
      setCategory('ALL');
      if (seat.slotId === 'team_president' || seat.slotId === 'ceo') setWarRoomPill('PRESIDENT_CEO');
      else if (seat.slotId === 'gm') setWarRoomPill('GM');
      else if (seat.slotId === 'hc' || seat.slotId === 'asst_hc') setWarRoomPill('HEAD_COACH');
      else if (['oc', 'dc', 'stc', 'off_pgc', 'sr_def_asst'].includes(seat.slotId)) setWarRoomPill('COORDINATORS');
      else if (['cmo', 'rehab', 'scout', 'dir_research_ops'].includes(seat.slotId)) setWarRoomPill('MEDICAL_SCOUTING');
      else setWarRoomPill('POSITION_COACHES');
    }
  }, [externalFocusedSeatSlot, displayMode, vacancyTelemetry.allSeats]);

  useEffect(() => {
    if (displayMode === 'MY_STAFF') return;
    if (!externalNeedsCategoryFilter) {
      if (!externalFocusedSeatSlot) {
        setFocusedSeatSlot(null);
        setWarRoomPill('OPEN_VACANCIES');
      }
      return;
    }
    setViewMode('FA_MARKET');
    setCategory('ALL');
    if (externalNeedsCategoryFilter === 'CEO') {
      setFocusedSeatSlot('ceo');
      setWarRoomPill('PRESIDENT_CEO');
    } else if (externalNeedsCategoryFilter === 'PRES') {
      setFocusedSeatSlot('team_president');
      setWarRoomPill('PRESIDENT_CEO');
    } else if (externalNeedsCategoryFilter === 'GM') {
      setFocusedSeatSlot(null);
      setWarRoomPill('GM');
    } else if (externalNeedsCategoryFilter === 'HC') {
      setFocusedSeatSlot(null);
      setWarRoomPill('HEAD_COACH');
    } else if (externalNeedsCategoryFilter === 'OC') {
      setFocusedSeatSlot(null);
      setWarRoomPill('OC');
    } else if (externalNeedsCategoryFilter === 'DC') {
      setFocusedSeatSlot(null);
      setWarRoomPill('DC');
    } else if (externalNeedsCategoryFilter === 'STC') {
      setFocusedSeatSlot(null);
      setWarRoomPill('STC');
    } else if (externalNeedsCategoryFilter === 'POS') {
      setFocusedSeatSlot(null);
      setWarRoomPill('POSITION_COACHES');
    } else if (externalNeedsCategoryFilter === 'MED') {
      setFocusedSeatSlot(null);
      setWarRoomPill('MEDICAL_SCOUTING');
    }
  }, [externalNeedsCategoryFilter, externalFocusedSeatSlot, displayMode]);

  const availableCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return marketplace.freeAgentPool
      .filter((c) => !c.hiredByTeamId)
      .filter((c) => {
        if (focusedSeatSlot) {
          return c.roleId === focusedSeatSlot;
        }
        if (category !== 'ALL') {
          return c.category === category;
        }
        if (warRoomPill === 'OPEN_VACANCIES') {
          if (vacantSlotIdSet.size === 0) return true;
          return vacantSlotIdSet.has(c.roleId);
        }
        if (warRoomPill === 'PRESIDENT_CEO') {
          return c.roleId === 'team_president' || c.roleId === 'ceo' || c.category === 'C_SUITE';
        }
        if (warRoomPill === 'GM') {
          return c.roleId === 'gm';
        }
        if (warRoomPill === 'HEAD_COACH') {
          return c.roleId === 'hc' || c.roleId === 'asst_hc' || c.category === 'HEAD_COACH';
        }
        if (warRoomPill === 'OC') {
          return (
            c.roleId === 'oc' ||
            c.roleId === 'off_pgc' ||
            /Offensive Coordinator|Pass Game|Run Game/i.test(c.roleLabel)
          );
        }
        if (warRoomPill === 'DC') {
          return c.roleId === 'dc' || c.roleId === 'sr_def_asst';
        }
        if (warRoomPill === 'STC') {
          return c.roleId === 'stc' || c.roleId === 'asst_st';
        }
        if (warRoomPill === 'COORDINATORS') {
          return (
            c.roleId === 'oc' ||
            c.roleId === 'dc' ||
            c.roleId === 'stc' ||
            c.roleId === 'off_pgc' ||
            c.roleId === 'sr_def_asst' ||
            c.category === 'COORDINATORS'
          );
        }
        if (warRoomPill === 'POSITION_COACHES') {
          return (
            c.category === 'POSITION_COACHES' ||
            c.category === 'ASSISTANTS_QC' ||
            c.category === 'STRENGTH_COND'
          );
        }
        if (warRoomPill === 'MEDICAL_SCOUTING') {
          return (
            c.roleId === 'cmo' ||
            c.roleId === 'rehab' ||
            c.roleId === 'scout' ||
            c.roleId === 'dir_research_ops'
          );
        }
        if (warRoomPill === 'RETIRING_HOF') {
          return Boolean(c.isFormerNfuPlayer || c.seekingRedemption);
        }
        return true;
      })
      .filter((c) => (redemptionOnly ? c.seekingRedemption : true))
      .filter((c) => (formerPlayersOnly ? Boolean(c.isFormerNfuPlayer) : true))
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.roleLabel.toLowerCase().includes(q) ||
          c.schemeFit.toLowerCase().includes(q) ||
          c.specialtyTrait.toLowerCase().includes(q) ||
          c.formerTeamAbbr.toLowerCase().includes(q) ||
          (c.almaMaterCollege || '').toLowerCase().includes(q) ||
          (c.hometownCity || '').toLowerCase().includes(q) ||
          (c.hometownState || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortKey === 'salary') return a.desiredSalaryM - b.desiredSalaryM;
        if (sortKey === 'age') return a.age - b.age;
        if (sortKey === 'name') return a.name.localeCompare(b.name);
        // Prioritize candidates matching open franchise vacancies first
        const aMatchesVacancy = vacantSlotIdSet.has(a.roleId) ? 1 : 0;
        const bMatchesVacancy = vacantSlotIdSet.has(b.roleId) ? 1 : 0;
        if (aMatchesVacancy !== bMatchesVacancy) return bMatchesVacancy - aMatchesVacancy;
        if (Boolean(a.isFormerNfuPlayer) !== Boolean(b.isFormerNfuPlayer)) {
          return a.isFormerNfuPlayer ? -1 : 1;
        }
        return b.rating - a.rating;
      });
  }, [
    marketplace.freeAgentPool,
    focusedSeatSlot,
    category,
    warRoomPill,
    vacantSlotIdSet,
    redemptionOnly,
    formerPlayersOnly,
    searchTerm,
    sortKey,
  ]);

  const userSlots: { id: StaffRoleId | 'ceo' | 'team_president'; label: string; buyoutM: number; isVacant: boolean }[] =
    useMemo(() => {
      const presSeat = vacancyTelemetry.allSeats.find((s) => s.slotId === 'team_president');
      const ceoSeat = vacancyTelemetry.allSeats.find((s) => s.slotId === 'ceo');
      const list: { id: StaffRoleId | 'ceo' | 'team_president'; label: string; buyoutM: number; isVacant: boolean }[] = [
        {
          id: 'ceo',
          label: ceoSeat?.isVacant
            ? '🚨 CEO [VACANT — $0 Buyout]'
            : `CEO (${state.cSuite?.ceo?.name || 'Current'})`,
          buyoutM: ceoSeat?.isVacant
            ? 0
            : Number(((state.cSuite?.ceo?.salaryM || 7.5) * 0.6).toFixed(2)),
          isVacant: Boolean(ceoSeat?.isVacant),
        },
        {
          id: 'team_president',
          label: presSeat?.isVacant
            ? '🚨 Team President [VACANT — $0 Buyout]'
            : `Team President (${state.cSuite?.president?.name || 'Current'})`,
          buyoutM: presSeat?.isVacant
            ? 0
            : Number(((state.cSuite?.president?.salaryM || 5.8) * 0.6).toFixed(2)),
          isVacant: Boolean(presSeat?.isVacant),
        },
      ];
      (state.staff || []).forEach((st) => {
        const stSeat = vacancyTelemetry.allSeats.find((s) => s.slotId === st.id);
        const vacant = Boolean(stSeat?.isVacant);
        list.push({
          id: st.id,
          label: vacant ? `🚨 ${st.role} [VACANT — $0 Buyout]` : `${st.role} (${st.name})`,
          buyoutM: vacant
            ? 0
            : Number((st.salary * Math.max(0.4, (st.years || 1) * 0.45)).toFixed(2)),
          isVacant: vacant,
        });
      });
      return list;
    }, [state.cSuite, state.staff, vacancyTelemetry.allSeats]);

  const inspectedOwner =
    rivalOwners.find((o) => o.id === inspectedTeamId) || rivalOwners[0] || null;
  const inspectedOrg = inspectedOwner
    ? state.allTeamsLeagueRosters?.[inspectedOwner.id]
    : null;
  const inspectedVacancies = inspectedOwner
    ? marketplace.rivalTeamVacancies?.[inspectedOwner.id] || []
    : [];

  const totalPoolAvailable = marketplace.freeAgentPool.filter((c) => !c.hiredByTeamId).length;

  return (
    <section
      data-testid="staff-free-agent-marketplace-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4"
    >
      <div data-testid="stage1-staff-free-agency-war-room" className="space-y-4">
        {/* Compact Top Bar: Year-Round Staff Market Header + Current Vacancies (N) Toggle Pill + Mode Switch */}
        <div
          data-testid="franchise-staff-vacancy-tracker"
          className={`rounded-xl border p-3.5 space-y-3 ${
            vacancyTelemetry.vacantSeats.length > 0
              ? 'bg-rose-950/20 border-rose-500/55'
              : 'bg-[#0b101b] border-[#1f2b3e]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Year-Round Staff Free Agency Market ({totalPoolAvailable} Available)
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Interview &amp; hire C-Suite executives, GMs, coaches, and medical leads year-round · Buyouts reconcile live with Owner Cash.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Compact Current Vacancies (N) Toggle Pill replacing giant 37-seat filled grid */}
              {displayMode !== 'MY_STAFF' && (
                <button
                  type="button"
                  data-testid="staff-current-vacancies-toggle-pill"
                  onClick={() => setShowVacanciesDrawer((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                    vacancyTelemetry.vacantSeats.length > 0
                      ? 'bg-rose-500/20 border-rose-500/60 text-rose-200 hover:bg-rose-500 hover:text-[#060911]'
                      : showVacanciesDrawer
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:text-white'
                  }`}
                >
                  Current Vacancies ({vacancyTelemetry.vacantSeats.length}) {showVacanciesDrawer ? '▴' : '▾'}
                </button>
              )}

              {onAutoFillAllStaffVacancies && vacancyTelemetry.vacantSeats.length > 0 && (
                <button
                  type="button"
                  data-testid="auto-fill-staff-vacancies-btn"
                  onClick={onAutoFillAllStaffVacancies}
                  className="px-3 py-1.5 rounded-lg font-mono font-bold text-xs transition cursor-pointer whitespace-nowrap shadow bg-rose-500 hover:bg-rose-400 text-[#060911]"
                >
                  🤖 Auto-Fill ({vacancyTelemetry.vacantSeats.length})
                </button>
              )}

              {focusedSeatSlot && (
                <button
                  type="button"
                  onClick={() => {
                    setFocusedSeatSlot(null);
                    setWarRoomPill(
                      vacancyTelemetry.vacantSeats.length > 0 ? 'OPEN_VACANCIES' : 'ALL'
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-xs font-bold border border-amber-500/40 cursor-pointer"
                >
                  ✕ Clear Role ({focusedSeatSlot.toUpperCase()})
                </button>
              )}

              {onAdvanceStaffCarouselWave && state.phase === 'Offseason' && state.week === 1 && (
                <button
                  type="button"
                  data-testid="advance-staff-frenzy-wave-btn"
                  onClick={onAdvanceStaffCarouselWave}
                  className={`px-3 py-1.5 rounded-lg font-mono font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer whitespace-nowrap ${
                    (marketplace.carouselWave || 1) >= 3
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-amber-500 hover:bg-amber-400 text-[#060911]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {(marketplace.carouselWave || 1) >= 3
                      ? 'Complete Stage 1 →'
                      : `Wave ${marketplace.carouselWave || 1}/3`}
                  </span>
                </button>
              )}

              {displayMode !== 'MY_STAFF' && (
                <div className="flex gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e] text-xs font-mono">
                  <button
                    type="button"
                    data-testid="staff-market-tab-fa"
                    onClick={() => setViewMode('FA_MARKET')}
                    className={`px-3 py-1 rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      viewMode === 'FA_MARKET'
                        ? 'bg-emerald-500 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Open Market
                  </button>
                  <button
                    type="button"
                    data-testid="staff-market-tab-32-poach"
                    onClick={() => setViewMode('RIVAL_32_POACH')}
                    className={`px-3 py-1 rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      viewMode === 'RIVAL_32_POACH'
                        ? 'bg-amber-500 text-[#060911]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    32-Team Poach
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Expandable Leadership & Vacancy Seat Grid (collapsed by default in Staff FA; expanded on toggle or MY_STAFF) */}
          {(showVacanciesDrawer || displayMode === 'MY_STAFF') && displayMode !== 'OPEN_MARKET' && (
          <div className="pt-2 border-t border-[#1f2b3e] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className={vacancyTelemetry.vacantSeats.length > 0 ? 'text-rose-300 font-bold' : 'text-emerald-400 font-bold'}>
                {vacancyTelemetry.filledSeatsCount}/{vacancyTelemetry.totalSeats} Franchise Staff Seats Filled · {vacancyTelemetry.vacantSeats.length} Open
              </span>
              <span className="text-slate-400">Click any seat to filter market to that role</span>
            </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
            {vacancyTelemetry.pillarSeats.map((seat) => {
              const isSelected = focusedSeatSlot === seat.slotId;
              return (
                <div
                  key={seat.slotId}
                  data-testid={`vacancy-tracker-card-${seat.slotId}`}
                  className={`rounded-lg border p-3 flex flex-col justify-between gap-2 transition ${
                    seat.isVacant
                      ? 'bg-rose-950/40 border-rose-500/80 ring-1 ring-rose-500/40'
                      : isSelected
                      ? 'bg-emerald-950/40 border-emerald-400 ring-1 ring-emerald-400/50'
                      : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-600'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-[11px] font-mono font-bold text-slate-200 leading-tight break-words">
                        {seat.shortBadge}
                      </span>
                      {seat.isVacant ? (
                        <span
                          data-testid={`vacancy-badge-${seat.slotId}`}
                          className="px-1.5 py-0.5 rounded bg-rose-500 text-[#060911] font-mono text-[10px] font-extrabold uppercase shrink-0"
                        >
                          🚨 VACANT
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[10px] font-bold shrink-0">
                          {seat.rating} OVR
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 leading-tight">
                      {seat.domainSubtitle}
                    </div>
                    {seat.isVacant ? (
                      <div className="text-[11px] font-mono font-bold text-rose-300 pt-0.5 leading-tight">
                        🚨 VACANT — CLICK TO HIRE {seat.roleTitle.toUpperCase()}
                      </div>
                    ) : (
                      <div className="pt-0.5 space-y-0.5">
                        <div className="text-xs font-sans font-bold text-white leading-tight break-words">
                          {seat.incumbentName}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300 tabular-nums">
                          {fmtM2(seat.salaryM)}/yr
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 pt-1.5 border-t border-[#1f2b3e]/80">
                    <button
                      type="button"
                      data-testid={`vacancy-filter-btn-${seat.slotId}`}
                      onClick={() => handleSelectSeatFromVacancyTracker(seat)}
                      className={`w-full px-2.5 py-1 rounded font-mono text-[10px] font-bold transition cursor-pointer text-center ${
                        seat.isVacant
                          ? 'bg-rose-500 hover:bg-rose-400 text-[#060911]'
                          : 'bg-[#0b101b] hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40'
                      }`}
                    >
                      {seat.isVacant
                        ? `🔎 Filter Market: Hire ${seat.roleTitle}`
                        : `🔄 Replace / Upgrade ${seat.roleTitle}`}
                    </button>

                    {seat.internalPromoSourceId &&
                      seat.internalPromoCandidateName &&
                      onPromoteInternalCandidateForSeat &&
                      (seat.slotId === 'hc' ||
                        seat.slotId === 'gm' ||
                        seat.slotId === 'oc' ||
                        seat.slotId === 'dc') && (
                        <button
                          type="button"
                          data-testid={`promote-internal-btn-${seat.slotId}`}
                          onClick={() =>
                            onPromoteInternalCandidateForSeat(
                              seat.internalPromoSourceId!,
                              seat.slotId as StaffRoleId
                            )
                          }
                          className="w-full px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-400/40 font-mono text-[10px] font-bold transition cursor-pointer truncate"
                          title={`Promote internal ${seat.internalPromoCandidateRole} ${seat.internalPromoCandidateName} (${seat.internalPromoCandidateRating} OVR) into ${seat.roleTitle}`}
                        >
                          🔼 Promote {seat.internalPromoCandidateName} ({seat.internalPromoCandidateRating} OVR)
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
          )}
        </div>

        {/* MY_STAFF focused roster table when in MY_STAFF pill mode */}
        {displayMode === 'MY_STAFF' && (
          <div data-testid="stage1-my-staff-directory" className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                Full Franchise Staff &amp; Executive Roster ({vacancyTelemetry.filledSeatsCount}/{vacancyTelemetry.totalSeats} Active Seats)
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Click any seat to open the unified Open Market filtered to that role
              </span>
            </div>
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead className="sticky top-0 bg-[#060911] text-slate-400 text-[10px] uppercase border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">ROLE</th>
                    <th className="p-2.5">INCUMBENT</th>
                    <th className="p-2.5">GRADE</th>
                    <th className="p-2.5 text-right">SALARY</th>
                    <th className="p-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/50">
                  {vacancyTelemetry.allSeats.map((seat) => (
                    <tr key={`mystaff_${seat.slotId}`} className="hover:bg-[#182235]/60">
                      <td className="p-2.5 text-emerald-400 font-bold">{seat.roleTitle}</td>
                      <td className="p-2.5 font-sans font-bold text-white">
                        {seat.isVacant ? (
                          <span className="text-rose-400 font-mono">🚨 VACANT</span>
                        ) : (
                          seat.incumbentName
                        )}
                      </td>
                      <td className="p-2.5">
                        {seat.isVacant ? (
                          <span className="text-rose-400">—</span>
                        ) : (
                          <span className="text-cyan-300 font-bold">{seat.rating} OVR</span>
                        )}
                      </td>
                      <td className="p-2.5 text-right text-amber-300">
                        {seat.isVacant ? '$0.00M' : `${fmtM2(seat.salaryM)}/yr`}
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleSelectSeatFromVacancyTracker(seat)}
                          className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold cursor-pointer ${
                            seat.isVacant
                              ? 'bg-rose-500 hover:bg-rose-400 text-[#060911]'
                              : 'bg-slate-800 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911]'
                          }`}
                        >
                          {seat.isVacant ? 'Hire Replacement →' : 'Upgrade in Market →'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODE A: YEAR-ROUND STAFF MARKET (MATCHING IN-SEASON STREET FREE AGENTS) */}
        {displayMode !== 'MY_STAFF' && (
        <>
        {viewMode === 'FA_MARKET' && (
          <div data-testid="staff-fa-database-view" className="space-y-3">
            {/* Single Clean Row of Role Filter Pills: All | C-Suite | GM | HC | OC | DC | STC | Position | Medical | Poach Rising Stars */}
            <div
              data-testid="staff-market-role-filter-bar"
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Staff Free Agency Role Filters"
            >
              {(
                [
                  ...(vacancyTelemetry.vacantSeats.length > 0
                    ? [
                        {
                          id: 'OPEN_VACANCIES' as const,
                          label: `🚨 Open (${vacancyTelemetry.vacantSeats.length})`,
                          testId: 'staff-warroom-pill-vacancies',
                        },
                      ]
                    : []),
                  { id: 'ALL' as const, label: 'All', testId: 'staff-warroom-pill-all' },
                  { id: 'PRESIDENT_CEO' as const, label: 'C-Suite', testId: 'staff-warroom-pill-csuite' },
                  { id: 'GM' as const, label: 'GM', testId: 'staff-warroom-pill-gm' },
                  { id: 'HEAD_COACH' as const, label: 'HC', testId: 'staff-warroom-pill-hc' },
                  { id: 'OC' as const, label: 'OC', testId: 'staff-warroom-pill-oc' },
                  { id: 'DC' as const, label: 'DC', testId: 'staff-warroom-pill-dc' },
                  { id: 'STC' as const, label: 'STC', testId: 'staff-warroom-pill-stc' },
                  { id: 'POSITION_COACHES' as const, label: 'Position', testId: 'staff-warroom-pill-position' },
                  { id: 'MEDICAL_SCOUTING' as const, label: 'Medical', testId: 'staff-warroom-pill-med-scout' },
                  {
                    id: 'POACH_RIVAL_RISING' as const,
                    label: `Poach Rising (${rivalRisingStaff.length})`,
                    testId: 'poach-rival-underlying-staff-pill',
                  },
                ]
              ).map((pill) => {
                const active = warRoomPill === pill.id && !focusedSeatSlot && category === 'ALL';
                return (
                  <button
                    key={pill.id}
                    type="button"
                    data-testid={pill.testId}
                    onClick={() => {
                      setFocusedSeatSlot(null);
                      setCategory('ALL');
                      setWarRoomPill(pill.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                      active
                        ? pill.id === 'OPEN_VACANCIES' && vacancyTelemetry.vacantSeats.length > 0
                          ? 'bg-rose-500 text-[#060911] border-rose-400 shadow'
                          : 'bg-emerald-500 text-[#060911] border-emerald-400 shadow'
                        : pill.id === 'OPEN_VACANCIES' && vacancyTelemetry.vacantSeats.length > 0
                        ? 'bg-rose-950/60 border-rose-500/60 text-rose-300 hover:bg-rose-500 hover:text-[#060911]'
                        : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, role, QB Whisperer, Cap Guru, scheme..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as 'rating' | 'salary' | 'age' | 'name')}
                className="px-2.5 py-1.5 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs font-mono text-slate-200"
              >
                <option value="rating">Sort: Highest Grade</option>
                <option value="salary">Sort: Lowest Salary</option>
                <option value="age">Sort: Youngest</option>
                <option value="name">Sort: Name (A-Z)</option>
              </select>

              <button
                type="button"
                onClick={() => setRedemptionOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                  redemptionOnly
                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                    : 'bg-[#060911] border-[#1f2b3e] text-slate-300'
                }`}
              >
                🔥 Fired / Seeking Redemption
              </button>

              <button
                type="button"
                data-testid="staff-fa-former-players-filter-btn"
                onClick={() => setFormerPlayersOnly((v) => !v)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                  formerPlayersOnly
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-[#060911] border-[#1f2b3e] text-slate-300'
                }`}
              >
                🎓 Former Player Pipeline
              </button>
            </div>

            {/* Patch 6.3.9: Raid 31 Rival Teams' Underlying Rising Stars (Tiers 3-6 & Asst GM) */}
            {warRoomPill === 'POACH_RIVAL_RISING' ? (
              <div
                data-testid="rival-underlying-rising-stars-table"
                className="space-y-3"
              >
                <div className="bg-amber-950/25 border border-amber-500/45 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-amber-300 uppercase">
                      🦅 Raid 31 Rival Teams&apos; Underlying Staff — 1-Tier Promotion Poaching Desk
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Offer a bona fide 1-Tier Promotion (e.g., Rival Passing Game Coordinator → OC, Rival QB Coach → Passing Game Coord, Rival Asst Position/QC Coach → Position Coach, Rival Assistant GM/Head Scout → GM) to legally poach rising stars off the other 31 clubs!
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 font-mono text-xs font-bold">
                    {rivalRisingStaff.length} Rising Stars Tracked
                  </span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-[#1f2b3e] max-h-[520px] overflow-y-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="sticky top-0 bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e] z-10">
                      <tr>
                        <th className="p-2.5">RISING STAR</th>
                        <th className="p-2.5">RIVAL CLUB</th>
                        <th className="p-2.5">CURRENT TIER &amp; ROLE</th>
                        <th className="p-2.5">GRADE</th>
                        <th className="p-2.5">1-TIER PROMOTION OFFER</th>
                        <th className="p-2.5 text-right">POACH ACTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/85">
                      {rivalRisingStaff
                        .filter((item) => {
                          const q = searchTerm.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            item.staff.name.toLowerCase().includes(q) ||
                            item.staff.role.toLowerCase().includes(q) ||
                            item.teamName.toLowerCase().includes(q) ||
                            item.teamAbbr.toLowerCase().includes(q) ||
                            item.tierLabel.toLowerCase().includes(q)
                          );
                        })
                        .map((item) => {
                          const rowKey = `${item.teamId}_${item.staff.id}`;
                          const selectedTargetId =
                            risingPromoOverrides[rowKey] || item.promoTargets[0].targetRoleId;
                          const selectedTarget =
                            item.promoTargets.find((t) => t.targetRoleId === selectedTargetId) ||
                            item.promoTargets[0];
                          const chip = getCoachOvrTierChip(item.staff.rating);

                          return (
                            <tr
                              key={rowKey}
                              data-testid={`rival-rising-star-row-${rowKey}`}
                              className="hover:bg-[#182235]/60"
                            >
                              <td className="p-2.5">
                                <div className="font-sans font-bold text-white">
                                  {item.staff.name}{' '}
                                  <span className="text-[10px] font-mono text-slate-400 font-normal">
                                    (Age {item.staff.age || 36})
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Teach {item.staff.teachingRating} · Scheme {item.staff.schemeAdaptation} · ${item.staff.salary.toFixed(2)}M/yr
                                </div>
                              </td>
                              <td className="p-2.5">
                                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-bold">
                                  {item.teamAbbr}
                                </span>
                                <div className="text-[10px] text-slate-400 mt-0.5">{item.teamName}</div>
                              </td>
                              <td className="p-2.5">
                                <div className="text-emerald-400 font-bold">{item.staff.role}</div>
                                <div className="text-[10px] text-purple-300">{item.tierLabel}</div>
                              </td>
                              <td className="p-2.5">
                                {showExactCoachOvr ? (
                                  <span className="text-cyan-300 font-bold">{item.staff.rating} OVR</span>
                                ) : (
                                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${chip.badgeClass}`}>
                                    {chip.label}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5">
                                <select
                                  value={selectedTarget.targetRoleId}
                                  onChange={(e) =>
                                    setRisingPromoOverrides((prev) => ({
                                      ...prev,
                                      [rowKey]: e.target.value as StaffRoleId | 'ceo' | 'team_president',
                                    }))
                                  }
                                  className="bg-[#060911] border border-[#1f2b3e] rounded px-2 py-1 text-[11px] text-slate-200 max-w-[210px]"
                                >
                                  {item.promoTargets.map((t) => (
                                    <option key={t.targetRoleId} value={t.targetRoleId}>
                                      {t.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  data-testid={`poach-rising-star-btn-${rowKey}`}
                                  onClick={() =>
                                    onPoachRivalStaffMember(
                                      item.teamId,
                                      item.staff,
                                      selectedTarget.targetRoleId
                                    )
                                  }
                                  className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer shadow"
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                  <span>
                                    🦅 Poach → {selectedTarget.label.replace(' (Promotion)', '')}
                                  </span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
            <>
            {/* Compact Year-Round Candidate Rows Matching In-Season Street Free Agents */}
            <div
              data-testid="staff-year-round-market-table"
              className="rounded-xl border border-[#1f2b3e] overflow-hidden bg-[#0b101b]"
            >
              <div className="max-h-[540px] overflow-y-auto divide-y divide-[#1f2b3e]">
                {availableCandidates.slice(0, 50).map((cand) => {
                  const chip = getCoachOvrTierChip(cand.rating);
                  const targetSlot = slotOverrides[cand.id] || focusedSeatSlot || cand.roleId;
                  const slotMeta = userSlots.find((u) => u.id === targetSlot);
                  const fillsOpenVacancy = Boolean(slotMeta?.isVacant);
                  const buyoutM = fillsOpenVacancy ? 0 : slotMeta?.buyoutM || 0;
                  return (
                    <div
                      key={cand.id}
                      data-testid={`staff-fa-card-${cand.id}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedStaffCandId(cand.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedStaffCandId(cand.id);
                        }
                      }}
                      className={`px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer transition group ${
                        fillsOpenVacancy
                          ? 'bg-rose-950/15 hover:bg-rose-950/30'
                          : 'hover:bg-[#141e33]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="shrink-0">
                          <NoirPortraitCard
                            personId={cand.id}
                            name={cand.name}
                            roleLabel={cand.roleLabel}
                            entityType="STAFF"
                            age={cand.age}
                            teamColor={fillsOpenVacancy ? '#f43f5e' : '#10b981'}
                            teamAbbr={cand.formerTeamAbbr || 'FA'}
                            size="xs"
                            hideBottomStamp
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="font-sans font-bold text-sm text-white group-hover:text-emerald-300 transition truncate"
                              title={cand.name}
                            >
                              {cand.name}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              Age {cand.age}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                              {cand.roleLabel}
                            </span>
                            {fillsOpenVacancy && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[9px] font-mono font-bold">
                                VACANCY
                              </span>
                            )}
                            {cand.isFormerNfuPlayer && (
                              <span
                                data-testid="staff-fa-former-nfu-player-badge"
                                className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[9px] font-mono font-bold"
                                title={cand.formerNfuPlayerBadge || 'Former NFU Player Pipeline'}
                              >
                                🎓 Former NFU Player
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11px] font-mono text-slate-400">
                            <span className="text-cyan-300">{cand.schemeFit}</span>
                            <span className="text-slate-500">·</span>
                            <span className="truncate">{cand.specialtyTrait}</span>
                            {cand.almaMaterCollege && (
                              <span
                                data-testid={`staff-fa-alma-mater-${cand.id}`}
                                className="text-sky-300 text-[10px]"
                              >
                                🎓 {cand.almaMaterCollege}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                        <div className="text-right">
                          {showExactCoachOvr ? (
                            <span
                              data-testid="coach-ovr-exact-badge"
                              data-fog-tier="false"
                              className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-bold whitespace-nowrap"
                            >
                              {cand.rating} OVR
                            </span>
                          ) : (
                            <span
                              data-testid="coach-ovr-tier-chip"
                              data-fog-tier="true"
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase whitespace-nowrap ${chip.badgeClass}`}
                            >
                              {chip.label}
                            </span>
                          )}
                        </div>

                        <div className="text-right min-w-[84px]">
                          <div className="text-xs font-bold text-amber-300">
                            {fmtM2(cand.desiredSalaryM)}/yr
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {buyoutM > 0 ? `Buyout ${fmtM2(buyoutM)}` : '$0 Buyout'}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`staff-fa-hire-btn-${cand.id}`}
                          data-hire-staff-candidate-btn="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            onHireFreeAgentStaff(cand, targetSlot);
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer whitespace-nowrap transition shadow ${
                            fillsOpenVacancy
                              ? 'bg-rose-500 hover:bg-rose-400 text-[#060911]'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-[#060911]'
                          }`}
                          title={
                            slotMeta
                              ? `Hire into ${slotMeta.label} (${fmtM2(buyoutM)} incumbent buyout)`
                              : 'Interview & Hire'
                          }
                        >
                          Interview / Hire
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Showing {Math.min(50, availableCandidates.length)} of {availableCandidates.length} matching candidates (Total pool: {marketplace.freeAgentPool.length}). Click any row for full resume &amp; buyout breakdown.
            </div>

            {/* CLICKABLE STAFF OFFER & CONTRACT MODAL */}
            {selectedStaffCandId && (() => {
              const cand = marketplace.freeAgentPool.find((c) => c.id === selectedStaffCandId);
              if (!cand) return null;
              const chip = getCoachOvrTierChip(cand.rating);
              const targetSlot = slotOverrides[cand.id] || focusedSeatSlot || cand.roleId;
              const slotMeta = userSlots.find((u) => u.id === targetSlot);
              const fillsOpenVacancy = Boolean(slotMeta?.isVacant);
              const buyoutM = fillsOpenVacancy ? 0 : slotMeta?.buyoutM || 0;
              const signingUpfrontM = Number(Math.min(1.5, cand.desiredSalaryM * 0.25).toFixed(2));
              const totalCashOutlayM = Number((buyoutM + signingUpfrontM).toFixed(2));

              return (
                <ModalPortal
                  data-testid="staff-offer-modal"
                  onBackdropClick={() => setSelectedStaffCandId(null)}
                >
                  <div
                    className="w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-emerald-500/60 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Sticky Header */}
                    <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1f2b3e] px-4 py-3.5 bg-[#0b101b]">
                      <div className="flex items-center gap-3 min-w-0">
                        <NoirPortraitCard
                          personId={cand.id}
                          name={cand.name}
                          roleLabel={cand.roleLabel}
                          entityType="STAFF"
                          age={cand.age}
                          teamColor={fillsOpenVacancy ? '#f43f5e' : '#10b981'}
                          teamAbbr={cand.formerTeamAbbr || 'FA'}
                          size="md"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-lg font-extrabold text-white truncate">{cand.name}</h4>
                            <span className="text-xs font-mono text-slate-400">Age {cand.age}</span>
                          </div>
                          <div className="text-xs font-mono font-bold text-emerald-400">
                            {cand.roleLabel} · {cand.schemeFit}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span>Ex-{cand.formerTeamAbbr}</span>
                            {cand.almaMaterCollege && (
                              <span className="text-sky-300">🎓 {cand.almaMaterCollege}</span>
                            )}
                            {(cand.hometownCity || cand.hometownState) && (
                              <span>📍 {[cand.hometownCity, cand.hometownState].filter(Boolean).join(', ')}</span>
                            )}
                          </div>
                          {cand.isFormerNfuPlayer && (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-200">
                              <span>{cand.formerNfuPlayerBadge || 'Former NFU Player Pipeline'}</span>
                              <span className="text-emerald-300">+{cand.formerPlayerLockerRoomBonusPct || 10}% Credibility</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="staff-offer-modal-close-btn"
                        onClick={() => setSelectedStaffCandId(null)}
                        className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer shrink-0"
                      >
                        ✕ Close
                      </button>
                    </div>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
                    {/* Ratings & Specialty */}
                    <div className="grid grid-cols-3 gap-2.5 font-mono text-xs text-center">
                      <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">GRADE / OVR</div>
                        <div className="text-sm font-extrabold text-cyan-300 mt-0.5">
                          {showExactCoachOvr ? `${cand.rating} OVR` : chip.label}
                        </div>
                      </div>
                      <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">TEACHING</div>
                        <div className="text-sm font-extrabold text-emerald-400 mt-0.5">
                          {cand.teachingRating}
                        </div>
                      </div>
                      <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">SCHEME ADAPT</div>
                        <div className="text-sm font-extrabold text-amber-300 mt-0.5">
                          {cand.schemeAdaptation}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3 font-mono text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-amber-300 font-bold">Specialty Trait</span>
                        <span className="text-white">{cand.specialtyTrait}</span>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-400">
                          Assign Target Seat on Your Coaching / C-Suite Staff
                        </label>
                        <select
                          value={targetSlot}
                          onChange={(e) =>
                            setSlotOverrides((prev) => ({
                              ...prev,
                              [cand.id]: e.target.value as StaffRoleId | 'ceo' | 'team_president',
                            }))
                          }
                          className="w-full bg-[#060911] border border-[#1f2b3e] rounded-lg px-3 py-2 text-xs text-slate-200"
                        >
                          {userSlots.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.label} {u.isVacant ? '— OPEN VACANCY ($0 Buyout)' : `(Buyout ${fmtM2(u.buyoutM)})`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 6-Book Master Ledger Cash & OpEx Preview */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1f2b3e] text-center">
                        <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">4-Yr Salary</div>
                          <div className="text-sm font-extrabold text-white">
                            {fmtM2(cand.desiredSalaryM)}/yr
                          </div>
                        </div>
                        <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">Incumbent Buyout</div>
                          <div className={`text-sm font-extrabold ${buyoutM > 0 ? 'text-rose-300' : 'text-emerald-400'}`}>
                            {fmtM2(buyoutM)}
                          </div>
                        </div>
                        <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">Ledger Cash Outlay</div>
                          <div className="text-sm font-extrabold text-amber-300">
                            -{fmtM2(totalCashOutlayM)}
                          </div>
                        </div>
                      </div>
                    </div>
                    </div>

                    {/* Sticky Footer */}
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-[#1f2b3e] bg-[#0b101b]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStaffCandId(null);
                          onOpenRpgModal({ entityType: 'STAFF', entityId: cand.id });
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>🗣️ Interview in RPG</span>
                      </button>
                      <button
                        type="button"
                        data-testid="staff-offer-modal-confirm-hire-btn"
                        onClick={() => {
                          onHireFreeAgentStaff(cand, targetSlot);
                          setSelectedStaffCandId(null);
                        }}
                        className={`px-4 py-2 rounded-lg font-mono font-bold text-xs cursor-pointer shadow ${
                          fillsOpenVacancy
                            ? 'bg-rose-500 hover:bg-rose-400 text-[#060911]'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-[#060911]'
                        }`}
                      >
                        ✍️ Sign &amp; Hire ({fmtM2(cand.desiredSalaryM)}/yr × 4y · -{fmtM2(totalCashOutlayM)} Cash)
                      </button>
                    </div>
                  </div>
                </ModalPortal>
              );
            })()}
            </>
            )}
          </div>
        )}
        </>
        )}
      </div>

      {/* MODE B: 32-TEAM STAFF INSPECTOR & RIVAL PROMOTION POACHING */}
      {displayMode !== 'MY_STAFF' && viewMode === 'RIVAL_32_POACH' && (
        <div data-testid="rival-32-team-staff-poach-view" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Rival Club Selector */}
            <div className="lg:col-span-4 space-y-2">
              <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                Select Any of 31 Rival NFU Clubs
              </div>
              <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
                {rivalOwners.map((ow) => {
                  const vacs = marketplace.rivalTeamVacancies?.[ow.id] || [];
                  const active = inspectedOwner?.id === ow.id;
                  return (
                    <button
                      key={ow.id}
                      type="button"
                      data-testid={`inspect-rival-staff-team-${ow.abbr}`}
                      onClick={() => setInspectedTeamId(ow.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg border font-mono text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="truncate font-sans font-bold">
                        {ow.abbr} · {ow.city} {ow.name}
                      </span>
                      <span className="shrink-0 text-[10px]">
                        {vacs.length > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                            {vacs.length} VACANT
                          </span>
                        ) : (
                          <span className="text-slate-500">{ow.wins}-{ow.losses}</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inspected Team's Complete 35-Man Tree & Poach Actions */}
            <div className="lg:col-span-8 space-y-3">
              {inspectedOwner && (
                <>
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {inspectedOwner.city} {inspectedOwner.name} — Full 35-Man Organization Tree
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        CEO: {inspectedOrg?.cSuite?.ceo?.name || 'Active'} · President:{' '}
                        {inspectedOrg?.cSuite?.president?.name || 'Active'} · Coaching/FO Staff:{' '}
                        {inspectedOrg?.staff?.length || 0}
                      </div>
                    </div>
                    {inspectedVacancies.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {inspectedVacancies.map((v) => (
                          <span
                            key={v}
                            className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[10px] font-bold"
                          >
                            [VACANT] {v}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-[#1f2b3e] max-h-[360px] overflow-y-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="sticky top-0 bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                        <tr>
                          <th className="p-2.5">ROLE</th>
                          <th className="p-2.5">STAFF MEMBER</th>
                          <th className="p-2.5">GRADE</th>
                          <th className="p-2.5 text-right">PROMOTION POACH</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                        {(inspectedOrg?.staff || []).map((st) => {
                          const chip = getCoachOvrTierChip(st.rating);
                          const promoTargets = getEligiblePoachPromotionTargets(st);
                          const bestTarget = promoTargets[0];
                          return (
                            <tr key={`${inspectedOwner.id}_${st.id}`} className="hover:bg-[#182235]/60">
                              <td className="p-2.5 text-emerald-400 font-bold">{st.role}</td>
                              <td className="p-2.5 font-sans font-bold text-white">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenRpgModal({
                                      entityType: inspectedOwner.isUser ? 'STAFF' : 'RIVAL_STAFF',
                                      entityId: st.id,
                                      contextPayload: {
                                        rivalTeamId: inspectedOwner.id,
                                        rivalTeamName: `${inspectedOwner.city} ${inspectedOwner.name}`,
                                        staffRole: st.role,
                                        staffName: st.name,
                                      },
                                    })
                                  }
                                  className="text-left hover:text-emerald-300 transition-colors cursor-pointer"
                                  title="Click to open Full Coach Dossier & RPG Hub"
                                >
                                  {st.name}
                                </button>{' '}
                                <span className="text-[10px] font-mono text-slate-400 font-normal">
                                  (Age {st.age || 44})
                                </span>
                              </td>
                              <td className="p-2.5">
                                {showExactCoachOvr ? (
                                  <span
                                    data-testid="coach-ovr-exact-badge"
                                    data-fog-tier="false"
                                    className="text-cyan-300 font-bold"
                                  >
                                    {st.rating} OVR
                                  </span>
                                ) : (
                                  <span
                                    data-testid="coach-ovr-tier-chip"
                                    data-fog-tier="true"
                                    className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${chip.badgeClass}`}
                                  >
                                    {chip.label}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                {bestTarget ? (
                                  <button
                                    type="button"
                                    data-testid={`poach-rival-staff-btn-${st.id}`}
                                    onClick={() =>
                                      onPoachRivalStaffMember(
                                        inspectedOwner.id,
                                        st,
                                        bestTarget.targetRoleId
                                      )
                                    }
                                    className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <ArrowUpRight className="w-3 h-3" />
                                    <span>Poach as {bestTarget.label.replace(' (Promotion)', '')}</span>
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-500">
                                    Lateral Move Blocked by NFU Rules
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {marketplace.recentLeagueHiresLog.length > 0 && (
                    <div className="bg-[#060911] border border-[#1f2b3e] rounded-lg p-3 space-y-1">
                      <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase">
                        Recent AI Rival Vacancy Fills
                      </div>
                      {marketplace.recentLeagueHiresLog.slice(0, 4).map((entry, idx) => (
                        <div key={idx} className="text-[11px] font-mono text-slate-300">
                          • {entry}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

// ============================================================================
// 2. OOTP 27 OFFSEASON DEVELOPMENT LAB (6-10 TRAINING SLOTS)
// ============================================================================

export interface OffseasonDevelopmentLabPanelProps {
  state: LeagueState;
  onEnrollPlayerInDevLab: (playerId: string, programId: DevLabProgramId) => void;
  onRunDevLabSessions: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const OffseasonDevelopmentLabPanel: React.FC<OffseasonDevelopmentLabPanelProps> = ({
  state,
  onEnrollPlayerInDevLab,
  onRunDevLabSessions,
  onOpenRpgModal,
}) => {
  const lab = state.offseasonDevLab || buildInitialOffseasonDevLabState(state.seasonYear);
  const slotInfo = getDevLabMaxSlots(state);
  const enrolledIds = new Set(lab.assignments.map((a) => a.playerId));
  const eligibleRoster = useMemo(
    () =>
      [...(state.roster || [])]
        .filter((p) => !enrolledIds.has(p.id))
        .sort((a, b) => (a.age <= 25 ? -1 : 1) || b.ovr - a.ovr),
    [state.roster, lab.assignments]
  );

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(eligibleRoster[0]?.id || '');
  const [selectedProgramId, setSelectedProgramId] = useState<DevLabProgramId>(
    'QB_POCKET_PROCESSING'
  );

  const activePlayerId =
    eligibleRoster.some((p) => p.id === selectedPlayerId)
      ? selectedPlayerId
      : eligibleRoster[0]?.id || '';

  const selectedCandidateObj = eligibleRoster.find((p) => p.id === activePlayerId) || null;

  // Strictly position-filter Dev Lab curricula for the selected player (plus universal athletic/durability drills)
  const compatiblePrograms = useMemo(() => {
    const rawPos = String(selectedCandidateObj?.pos || '').toUpperCase();
    const mappedTokens = new Set<string>([rawPos]);
    if (['CB', 'S', 'FS', 'SS'].includes(rawPos)) mappedTokens.add('DB');
    if (['DE', 'DT', 'EDGE', 'NT'].includes(rawPos)) mappedTokens.add('DL');
    if (['OT', 'OG', 'C', 'LT', 'LG', 'RG', 'RT'].includes(rawPos)) mappedTokens.add('OL');
    if (['MLB', 'OLB', 'ILB'].includes(rawPos)) mappedTokens.add('LB');

    const matched = DEV_LAB_PROGRAMS.filter((prog) => {
      if (prog.id === 'VETERAN_DURABILITY_STAMINA') return true;
      return prog.targetPositions.some((tp) => mappedTokens.has(tp.toUpperCase()));
    });
    return matched.length > 0 ? matched : DEV_LAB_PROGRAMS.filter((p) => p.id === 'VETERAN_DURABILITY_STAMINA');
  }, [selectedCandidateObj?.pos]);

  const activeProgramId: DevLabProgramId = compatiblePrograms.some(
    (p) => p.id === selectedProgramId
  )
    ? selectedProgramId
    : compatiblePrograms[0]?.id || 'VETERAN_DURABILITY_STAMINA';

  const pendingCount = lab.assignments.filter((a) => a.status === 'ENROLLED').length;

  const starterOvrByPos = useMemo(() => {
    const map: Record<string, number> = {};
    (state.roster || []).forEach((p) => {
      const key = String(p.pos || '').toUpperCase();
      if (!map[key] || p.ovr > map[key]) {
        map[key] = p.ovr;
      }
    });
    return map;
  }, [state.roster]);

  const getTrajectoryMeta = (ovr: number, pot: number, age: number) => {
    const gap = pot - ovr;
    if (age >= 31) {
      return {
        label: 'Declining',
        cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
      };
    }
    if (gap >= 4 && age <= 26) {
      return {
        label: 'Rising',
        cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
      };
    }
    if (gap <= 1 && age >= 25 && age <= 30) {
      return {
        label: 'Peaking',
        cls: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300',
      };
    }
    return {
      label: 'Stalled',
      cls: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
    };
  };

  const renderDevOvrPotBar = (pos: string, ovr: number, pot: number, age: number) => {
    const starterOvr = starterOvrByPos[String(pos || '').toUpperCase()] ?? 78;
    const toPct = (v: number) => Math.max(4, Math.min(100, Math.round(((v - 50) / 49) * 100)));
    const ovrPct = toPct(ovr);
    const potPct = Math.max(ovrPct, toPct(pot));
    const starterPct = toPct(starterOvr);
    const traj = getTrajectoryMeta(ovr, pot, age);

    return (
      <div className="space-y-1 pt-1">
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className="text-slate-300 tabular-nums">
            <strong className="text-white">{ovr} OVR</strong> &rarr;{' '}
            <strong className="text-emerald-300">{pot} POT</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-amber-300 font-semibold tabular-nums">
              Starter ({starterOvr})
            </span>
            <span
              data-testid="dev-trajectory-pill"
              className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${traj.cls}`}
            >
              {traj.label}
            </span>
          </div>
        </div>
        <div className="relative h-2 w-full rounded-full bg-slate-900 border border-slate-800 overflow-visible">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-emerald-500/25"
            style={{ width: `${potPct}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-emerald-400"
            style={{ width: `${ovrPct}%` }}
          />
          <div
            data-testid="dev-bar-starter-tick"
            title={`Current ${pos} Starter Threshold: ${starterOvr} OVR`}
            className="absolute -top-1 -bottom-1 w-0.5 bg-amber-300 shadow-[0_0_4px_rgba(251,191,36,0.9)]"
            style={{ left: `${starterPct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <section
      data-testid="ootp-offseason-dev-lab-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Apex Performance &amp; Development Lab</span>
          </div>
          <h3 className="text-base font-bold text-white mt-0.5">
            Targeted Player Breakthrough Programs ({lab.assignments.length} / {slotInfo.maxSlots} Slots Used)
          </h3>
          <p className="text-xs font-mono text-slate-400">
            6 Base Slots + {slotInfo.facilityBonus} Facility Tier Bonus + {slotInfo.scStaffBonus} S&amp;C Staff Bonus ={' '}
            <strong className="text-emerald-400">{slotInfo.maxSlots} Total Slots</strong>
          </p>
        </div>

        <button
          type="button"
          data-testid="dev-lab-run-sessions-btn"
          onClick={onRunDevLabSessions}
          disabled={pendingCount === 0}
          className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
            pendingCount > 0
              ? 'bg-emerald-500 hover:bg-emerald-400 text-[#060911]'
              : 'bg-[#0b101b] border border-[#1f2b3e] text-slate-500 cursor-not-allowed'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>⚡ Run Apex Dev Lab &amp; Reveal Outcomes ({pendingCount})</span>
        </button>
      </div>

      {/* Enroll Form */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5 items-end">
        <div className="md:col-span-5 space-y-1">
          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
            Select Rookie or Veteran
          </label>
          <select
            data-testid="dev-lab-player-select"
            value={activePlayerId}
            onChange={(e) => setSelectedPlayerId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs font-mono text-white"
          >
            {eligibleRoster.map((p) => (
              <option key={p.id} value={p.id}>
                {p.pos} · {p.name} ({p.ovr} OVR · Age {p.age} · {inferPlayerDevTrait(p)})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5 space-y-1">
          <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">
            Targeted Lab Curriculum
          </label>
          <select
            data-testid="dev-lab-program-select"
            value={activeProgramId}
            onChange={(e) => setSelectedProgramId(e.target.value as DevLabProgramId)}
            className="w-full px-3 py-2 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs font-mono text-white"
          >
            {compatiblePrograms.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.title} ({prog.id === 'VETERAN_DURABILITY_STAMINA' ? 'Universal' : prog.targetPositions.slice(0, 3).join('/')})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            data-testid="dev-lab-enroll-btn"
            disabled={!activePlayerId || lab.assignments.length >= slotInfo.maxSlots}
            onClick={() => {
              if (activePlayerId) onEnrollPlayerInDevLab(activePlayerId, activeProgramId);
            }}
            className="w-full px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-[#060911] font-bold text-xs cursor-pointer"
          >
            + Enroll Slot
          </button>
        </div>

        {selectedCandidateObj && (
          <div className="md:col-span-12 pt-1.5 border-t border-slate-800/80">
            {renderDevOvrPotBar(
              selectedCandidateObj.pos,
              selectedCandidateObj.ovr,
              selectedCandidateObj.pot,
              selectedCandidateObj.age
            )}
          </div>
        )}
      </div>

      {/* Active & Resolved Lab Slots */}
      {lab.assignments.length === 0 ? (
        <div className="text-xs font-mono text-slate-400 bg-[#0b101b]/50 border border-dashed border-[#1f2b3e] rounded-lg p-4 text-center">
          No players enrolled yet. Assign up to {slotInfo.maxSlots} players above to target OVR breakthroughs, Dev Trait upgrades, or Veteran Age-30+ Durability Preservation.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lab.assignments.map((asgn) => (
            <div
              key={asgn.id}
              data-testid={`dev-lab-slot-card-${asgn.playerId}`}
              className={`rounded-lg border p-3.5 space-y-1.5 ${
                asgn.outcomeTier === 'OUTSTANDING_BREAKTHROUGH'
                  ? 'bg-emerald-950/35 border-emerald-400/70'
                  : asgn.outcomeTier === 'SOLID_PROGRESS'
                  ? 'bg-cyan-950/25 border-cyan-500/45'
                  : asgn.outcomeTier === 'MINOR_CAMP_SETBACK'
                  ? 'bg-rose-950/25 border-rose-500/45'
                  : 'bg-[#0b101b] border-[#1f2b3e]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sm text-white">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRpgModal?.({ entityType: 'PLAYER', entityId: asgn.playerId })
                    }
                    className="hover:text-emerald-300 transition-colors text-left cursor-pointer"
                    title="Click to open Full Player Dossier & RPG Hub"
                  >
                    {asgn.playerPos} {asgn.playerName}
                  </button>{' '}
                  <span className="text-xs font-mono text-slate-400 font-normal">
                    (Age {asgn.playerAge} · {asgn.beforeOvr} OVR · {asgn.beforeDevTrait})
                  </span>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#060911] border border-[#1f2b3e] text-cyan-300">
                  {asgn.status}
                </span>
              </div>
              <div className="text-[11px] font-mono text-amber-300">{asgn.programTitle}</div>
              {(() => {
                const livePl = (state.roster || []).find((rp) => rp.id === asgn.playerId);
                return renderDevOvrPotBar(
                  asgn.playerPos,
                  livePl?.ovr ?? asgn.beforeOvr,
                  livePl?.pot ?? Math.min(99, asgn.beforeOvr + 6),
                  livePl?.age ?? asgn.playerAge
                );
              })()}
              {asgn.status === 'RESOLVED' ? (
                <div className="text-xs font-mono text-emerald-300 font-bold">
                  {asgn.outcomeTier === 'OUTSTANDING_BREAKTHROUGH'
                    ? '🌟 '
                    : asgn.outcomeTier === 'SOLID_PROGRESS'
                    ? '✅ '
                    : asgn.outcomeTier === 'NO_CHANGE'
                    ? '➖ '
                    : '⚠️ '}
                  {asgn.summary}
                </div>
              ) : (
                <div className="text-[11px] font-mono text-slate-400">
                  Enrolled — click &ldquo;Run Dev Lab &amp; Reveal Outcomes&rdquo; to complete program.
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

// ============================================================================
// 3. STAGE 2 TEAM/PLAYER CONTRACT OPTION EXECUTION QUEUE
// ============================================================================

export const Stage2ContractOptionsQueuePanel: React.FC<{
  state: LeagueState;
  onResolveContractOption: (playerId: string, decision: 'EXERCISE' | 'DECLINE') => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({ state, onResolveContractOption, onOpenRpgModal }) => {
  const optionPlayers = useMemo(() => {
    const tagged = (state.roster || []).filter(
      (p) => p.contractOption && p.contractOption.decisionStatus === 'PENDING'
    );
    if (tagged.length > 0) return tagged;
    // Surface top 2 veterans with 1-2 yrs left as synthetic Option Year decisions if none manually tagged yet
    return (state.roster || [])
      .filter((p) => p.yearsLeft <= 2 && p.ovr >= 78)
      .slice(0, 2);
  }, [state.roster]);

  if (optionPlayers.length === 0) return null;

  return (
    <div
      data-testid="stage2-contract-options-queue"
      className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-3"
    >
      <div>
        <div className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider">
          Contract Option Execution Decisions (Team Option 10% Buyout / Player Option)
        </div>
        <h4 className="text-sm font-bold text-white">
          Exercise Final-Year Club Options or Decline &amp; Pay 10% Buyout
        </h4>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {optionPlayers.map((pl) => {
          const optType = pl.contractOption?.type || 'TEAM_OPTION';
          const optSalary = Number((pl.contractOption?.optionYearSalaryM || pl.baseSalary || 8.5).toFixed(2));
          const buyoutM = Number((optSalary * 0.1).toFixed(2));
          return (
            <div
              key={pl.id}
              className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onOpenRpgModal?.({ entityType: 'PLAYER', entityId: pl.id })}
                  className="text-xs font-bold text-white hover:text-emerald-300 transition-colors text-left cursor-pointer"
                >
                  {pl.pos} {pl.name} ({pl.ovr} OVR · POT {pl.pot})
                </button>
                <div className="text-[11px] font-mono text-slate-400">
                  {optType === 'TEAM_OPTION' ? 'Team Option' : 'Player Option'}: {fmtM2(optSalary)}/yr · 10% Buyout:{' '}
                  {fmtM2(buyoutM)}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onResolveContractOption(pl.id, 'EXERCISE')}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                >
                  Exercise Option
                </button>
                <button
                  type="button"
                  onClick={() => onResolveContractOption(pl.id, 'DECLINE')}
                  className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 font-mono font-bold text-[11px] cursor-pointer"
                >
                  Decline ({fmtM2(buyoutM)})
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 4. MADDEN 27 FREE AGENT FRENZY (DEALBREAKERS, INTEREST, 3-STRIKE PATIENCE & WAVES)
// ============================================================================

export interface FreeAgentFrenzyPanelProps {
  state: LeagueState;
  faPool: Player[];
  onSubmitFrenzyOffer: (
    player: Player,
    apyM: number,
    years: number,
    signingBonusPct: number,
    optionType: 'NONE' | 'TEAM_OPTION' | 'PLAYER_OPTION'
  ) => void;
  onAdvanceFrenzyWave: () => void;
  onSendOwnerPrivateJetPitch?: (player: Player, context: 'FREE_AGENCY' | 'RESIGNING') => void;
  onDelegateToGm?: () => void;
  onDirectSignStreetFa?: (
    player: Player,
    apyM: number,
    years: number,
    signingBonusPct: number
  ) => void;
  headerBadgeText?: string;
  headerTitle?: string;
  maxDisplay?: number;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  externalPosFilter?: string;
  onExternalPosFilterChange?: (pos: string) => void;
}

const FA_POS_GROUPS: { id: string; label: string; matches: string[] }[] = [
  { id: 'ALL', label: 'ALL', matches: [] },
  { id: 'QB', label: 'QB', matches: ['QB'] },
  { id: 'RB', label: 'RB', matches: ['RB', 'FB'] },
  { id: 'WR', label: 'WR', matches: ['WR'] },
  { id: 'TE', label: 'TE', matches: ['TE'] },
  { id: 'OL', label: 'OL', matches: ['OL', 'OT', 'OG', 'C', 'LT', 'RT', 'LG', 'RG'] },
  { id: 'DL', label: 'DL', matches: ['DL', 'DT', 'DE', 'EDGE', 'NT'] },
  { id: 'LB', label: 'LB', matches: ['LB', 'MLB', 'OLB', 'ILB'] },
  { id: 'CB', label: 'CB', matches: ['CB'] },
  { id: 'S', label: 'S', matches: ['S', 'FS', 'SS'] },
  { id: 'DB', label: 'DB', matches: ['DB', 'CB', 'S', 'FS', 'SS'] },
  { id: 'K', label: 'K', matches: ['K'] },
  { id: 'P', label: 'P', matches: ['P'] },
];

export const FreeAgentFrenzyPanel: React.FC<FreeAgentFrenzyPanelProps> = ({
  state,
  faPool,
  onSubmitFrenzyOffer,
  onAdvanceFrenzyWave,
  onSendOwnerPrivateJetPitch,
  onDelegateToGm,
  onDirectSignStreetFa,
  headerBadgeText,
  headerTitle,
  maxDisplay = 24,
  onOpenRpgModal,
  externalPosFilter,
  onExternalPosFilterChange,
}) => {
  const frenzy = state.freeAgentFrenzy || buildInitialFreeAgentFrenzyState(state.seasonYear);
  const [optionChoiceByPlayer, setOptionChoiceByPlayer] = useState<
    Record<string, 'NONE' | 'TEAM_OPTION' | 'PLAYER_OPTION'>
  >({});
  const [yearsByPlayer, setYearsByPlayer] = useState<Record<string, number>>({});
  const [bonusPctByPlayer, setBonusPctByPlayer] = useState<Record<string, number>>({});
  const [apyMultByPlayer, setApyMultByPlayer] = useState<Record<string, number>>({});
  const [selectedFaId, setSelectedFaId] = useState<string | null>(null);
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'OVR' | 'AGE' | 'SCHEME_FIT'>('OVR');
  const [searchTerm, setSearchTerm] = useState<string>('');

  React.useEffect(() => {
    if (externalPosFilter) {
      setPosFilter(externalPosFilter);
    }
  }, [externalPosFilter]);

  const handleSelectPosFilter = (nextPos: string) => {
    setPosFilter(nextPos);
    onExternalPosFilterChange?.(nextPos);
  };

  const featuredFas = useMemo(() => {
    const groupDef = FA_POS_GROUPS.find((g) => g.id === posFilter);
    const q = searchTerm.trim().toLowerCase();
    const filtered = faPool.filter((pl) => {
      if (groupDef && groupDef.id !== 'ALL') {
        if (!groupDef.matches.includes(String(pl.pos || '').toUpperCase())) return false;
      }
      if (q && !pl.name.toLowerCase().includes(q) && !String(pl.pos || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'AGE') return (a.age || 26) - (b.age || 26) || (b.ovr || 70) - (a.ovr || 70);
      if (sortBy === 'SCHEME_FIT') {
        const metaA = evaluateFreeAgentFrenzyProfile(a, state, frenzy.playerMeta[a.id]);
        const metaB = evaluateFreeAgentFrenzyProfile(b, state, frenzy.playerMeta[b.id]);
        return metaB.interestPct - metaA.interestPct || (b.ovr || 70) - (a.ovr || 70);
      }
      return (b.ovr || 70) - (a.ovr || 70) || (a.age || 26) - (b.age || 26);
    });
    return sorted.slice(0, maxDisplay);
  }, [faPool, posFilter, sortBy, searchTerm, maxDisplay, state, frenzy.playerMeta]);

  const selectedModalPlayer = useMemo(
    () => (selectedFaId ? faPool.find((p) => p.id === selectedFaId) || null : null),
    [selectedFaId, faPool]
  );

  return (
    <section
      data-testid="madden-free-agent-frenzy-panel"
      className="bg-[#111827] border border-cyan-500/40 rounded-xl p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
        <div className="min-w-0">
          <div className="text-[11px] font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              {headerBadgeText || `Free Agent Frenzy · Wave ${frenzy.currentWave} of 5 · ${faPool.length} Available`}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
            {headerTitle || 'Click any Free Agent card to open the Contract Negotiation & VIP Pitch Desk'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onDelegateToGm && (
            <button
              type="button"
              data-testid="fa-frenzy-gm-delegate-btn"
              onClick={onDelegateToGm}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/50 font-mono font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <span>🤖 Let GM Execute</span>
            </button>
          )}
          <button
            type="button"
            data-testid="fa-frenzy-advance-wave-btn"
            onClick={onAdvanceFrenzyWave}
            className={`px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer ${
              frenzy.currentWave >= 5 && state.phase === 'Offseason'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-[#060911]'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>
              {frenzy.currentWave >= 5 && state.phase === 'Offseason'
                ? '✅ Conclude FA Wave 5 → 7-Round Draft'
                : `⚡ Advance Wave (${frenzy.currentWave} → ${Math.min(5, frenzy.currentWave + 1)}/5)`}
            </span>
          </button>
        </div>
      </div>

      {/* POSITION FILTERS (ALL/QB/RB/WR/TE/OL/DL/LB/CB/S/DB/K/P) & OVR/AGE/SCHEME FIT SORT */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter Free Agents by Position">
          {FA_POS_GROUPS.map((grp) => (
            <button
              key={grp.id}
              type="button"
              data-testid={`fa-pos-filter-${grp.id}`}
              onClick={() => handleSelectPosFilter(grp.id)}
              className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition cursor-pointer ${
                posFilter === grp.id
                  ? 'bg-emerald-500 text-[#060911]'
                  : 'bg-[#111827] text-slate-300 hover:text-white border border-[#1f2b3e]'
              }`}
            >
              {grp.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search player..."
            className="bg-[#060911] border border-[#1f2b3e] rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 w-36"
          />
          <select
            data-testid="fa-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'OVR' | 'AGE' | 'SCHEME_FIT')}
            className="bg-[#060911] border border-[#1f2b3e] rounded px-2 py-1 text-xs text-slate-200 cursor-pointer"
          >
            <option value="OVR">Sort: OVR (High → Low)</option>
            <option value="AGE">Sort: Age (Young → Old)</option>
            <option value="SCHEME_FIT">Sort: Interest / Fit</option>
          </select>
        </div>
      </div>

      {/* Free Agency Haul Recap Card */}
      {frenzy.lastHaulRecap && (
        <div
          data-testid="fa-frenzy-haul-recap-card"
          className="bg-emerald-950/35 border border-emerald-400/60 rounded-xl p-3.5 space-y-2"
        >
          <div className="text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider">
            🎉 Free Agency Haul Recap — Wave {frenzy.lastHaulRecap.wave}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            <div className="space-y-1">
              <div className="text-emerald-400 font-bold">
                Signed With Your Club ({frenzy.lastHaulRecap.signedByUser.length})
              </div>
              {frenzy.lastHaulRecap.signedByUser.length === 0 ? (
                <div className="text-slate-400">No pending user offers locked this wave.</div>
              ) : (
                frenzy.lastHaulRecap.signedByUser.map((u) => (
                  <div key={u.playerId} className="text-white">
                    • {u.pos} {u.name} ({u.ovr} OVR) — {fmtM2(u.apyM)}/yr × {u.years}y ({u.optionLabel})
                  </div>
                ))
              )}
            </div>
            <div className="space-y-1">
              <div className="text-amber-300 font-bold">
                Signed With Rival Clubs ({frenzy.lastHaulRecap.signedByRivals.length})
              </div>
              {frenzy.lastHaulRecap.signedByRivals.map((r) => (
                <div key={r.playerId} className="text-slate-300">
                  • {r.pos} {r.name} ({r.ovr}) &rarr; <strong>{r.teamAbbr}</strong> ({fmtM2(r.apyM)}/yr)
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Clean Scannable 2-Line Free Agent Cards (Click to Open Full Negotiation Modal) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
        {featuredFas.map((pl) => {
          const meta = evaluateFreeAgentFrenzyProfile(pl, state, frenzy.playerMeta[pl.id]);
          const pipelineMatch = findAlmaMaterPipelineMatch(
            pl.almaMaterCollege || pl.college,
            state.staff,
            pl.pos
          );
          const effectiveInterestPct = Math.min(100, meta.interestPct + (pipelineMatch ? 6 : 0));
          const baseAsk = Math.max(2.5, Number(((pl.baseSalary || 6.5) + (pl.signingBonusProrated || 2.0)).toFixed(2)));
          const agentMod = getSuperAgentNegotiationModifier(pl, state);
          const askApy = Number((baseAsk * agentMod.priceMultiplier).toFixed(2));
          const jetSent = Boolean(state.executiveSummit?.privateJetUsedPlayerIds?.includes(pl.id));

          return (
            <div
              key={pl.id}
              data-testid={`fa-frenzy-card-${pl.id}`}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedFaId(pl.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedFaId(pl.id);
                }
              }}
              className={`bg-[#0b101b] hover:bg-[#141e33] border rounded-lg px-3 py-2.5 cursor-pointer transition group ${
                meta.activeOffer
                  ? 'border-emerald-500/60 ring-1 ring-emerald-500/25'
                  : meta.withdrawn
                  ? 'border-rose-500/40 opacity-70'
                  : 'border-[#1f2b3e] hover:border-cyan-500/60'
              }`}
            >
              {/* Line 1: Portrait, POS, Name, OVR/POT, Age, Interest % */}
              <div className="flex items-center gap-2.5 min-w-0">
                <NoirPortraitCard
                  personId={pl.id}
                  name={pl.name}
                  roleLabel={pl.pos}
                  entityType="PLAYER"
                  age={pl.age}
                  teamColor="#0ea5e9"
                  teamAbbr="FA"
                  size="xs"
                  hideBottomStamp
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-black shrink-0">
                        {pl.pos}
                      </span>
                      <span className="font-sans font-bold text-sm text-white group-hover:text-cyan-300 transition truncate" title={pl.name}>
                        {pl.name}
                      </span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 whitespace-nowrap border ${
                        effectiveInterestPct >= 75
                          ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                          : effectiveInterestPct >= 50
                          ? 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                          : 'bg-rose-500/15 border-rose-500/45 text-rose-300'
                      }`}
                    >
                      {effectiveInterestPct}% Int
                    </span>
                  </div>

                  {/* Line 2: OVR/POT, Age, Ask, Quick VIP Jet & Negotiate CTA */}
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-mono tabular-nums">
                    <div className="flex items-center gap-2 min-w-0 truncate text-slate-300">
                      <span className="text-emerald-400 font-bold shrink-0">
                        {pl.ovr}/{pl.pot}
                      </span>
                      <span className="text-slate-400 shrink-0">Age {pl.age}</span>
                      <span className="text-amber-300 font-bold shrink-0">{fmtM2(askApy)}/yr</span>
                      {meta.activeOffer && (
                        <span className="text-emerald-300 font-bold text-[10px] shrink-0">
                          ✓ Offer In
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onSendOwnerPrivateJetPitch && (
                        jetSent ? (
                          <span
                            data-testid={`owner-private-jet-sent-${pl.id}`}
                            className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/50 text-amber-300 font-bold text-[9px] whitespace-nowrap"
                          >
                            ✈️ VIP
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`owner-private-jet-btn-${pl.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSendOwnerPrivateJetPitch(pl, 'FREE_AGENCY');
                            }}
                            title="Dispatch Owner's Private Jet VIP Pitch (-$1.50M Cash -> +25% Interest & +1 Strike)"
                            className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-400/50 font-bold text-[9px] cursor-pointer whitespace-nowrap transition"
                          >
                            ✈️ -$1.5M
                          </button>
                        )
                      )}
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 group-hover:bg-cyan-500 text-cyan-300 group-hover:text-[#060911] border border-cyan-500/40 font-bold text-[10px] whitespace-nowrap transition">
                        {meta.withdrawn ? 'Withdrew' : 'Negotiate →'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {featuredFas.length === 0 && (
          <div className="col-span-full bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-6 text-center text-xs font-mono text-slate-400">
            No free agents currently match position &quot;{posFilter}&quot;{searchTerm ? ` / "${searchTerm}"` : ''}. Select &quot;ALL&quot; to browse the full open-market wire.
          </div>
        )}
      </div>

      {/* CLICKABLE FREE AGENT NEGOTIATION POP-UP MODAL */}
      {selectedModalPlayer && (() => {
        const pl = selectedModalPlayer;
        const meta = evaluateFreeAgentFrenzyProfile(pl, state, frenzy.playerMeta[pl.id]);
        const pipelineMatch = findAlmaMaterPipelineMatch(
          pl.almaMaterCollege || pl.college,
          state.staff,
          pl.pos
        );
        const effectiveInterestPct = Math.min(100, meta.interestPct + (pipelineMatch ? 6 : 0));
        const opt = optionChoiceByPlayer[pl.id] || meta.activeOffer?.optionType || 'NONE';
        const yrs = yearsByPlayer[pl.id] || meta.activeOffer?.years || 3;
        const bonusPct = bonusPctByPlayer[pl.id] ?? meta.activeOffer?.signingBonusPct ?? 35;
        const apyMult = apyMultByPlayer[pl.id] ?? 1.0;
        const baseAsk = Math.max(2.5, Number(((pl.baseSalary || 6.5) + (pl.signingBonusProrated || 2.0)).toFixed(2)));
        const optionDiscount = opt === 'TEAM_OPTION' ? 0.92 : opt === 'PLAYER_OPTION' ? 0.95 : 1.0;
        const agentMod = getSuperAgentNegotiationModifier(pl, state);
        const marketAskApy = Number((baseAsk * optionDiscount * agentMod.priceMultiplier).toFixed(2));
        const offerApy = Number(Math.max(1.2, marketAskApy * apyMult).toFixed(2));
        const totalDealM = Number((offerApy * yrs).toFixed(2));
        const signingBonusYr1M = Number(((offerApy * bonusPct) / 100).toFixed(2));
        const jetSent = Boolean(state.executiveSummit?.privateJetUsedPlayerIds?.includes(pl.id));

        return (
          <ModalPortal
            data-testid="fa-negotiation-modal"
            onBackdropClick={() => setSelectedFaId(null)}
          >
            <div
              data-testid="fa-negotiation-modal-shell"
              className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-cyan-500/60 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Modal Header */}
              <div
                data-testid="fa-negotiation-modal-header"
                className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1f2b3e] px-4 py-3.5 bg-[#0b101b]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <NoirPortraitCard
                    personId={pl.id}
                    name={pl.name}
                    roleLabel={pl.pos}
                    entityType="PLAYER"
                    age={pl.age}
                    teamColor="#0ea5e9"
                    teamAbbr="FA"
                    size="md"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-mono text-xs font-black">
                        {pl.pos}
                      </span>
                      <h4 className="text-lg font-extrabold text-white truncate">{pl.name}</h4>
                    </div>
                    <div className="text-xs font-mono text-emerald-400 font-bold">
                      {pl.ovr} OVR · {pl.pot} POT · Age {pl.age}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      {(pl.almaMaterCollege || pl.college) && (
                        <span className="text-sky-300">🎓 {pl.almaMaterCollege || pl.college}</span>
                      )}
                      {(pl.hometownCity || pl.hometownState) && (
                        <span>📍 {[pl.hometownCity, pl.hometownState].filter(Boolean).join(', ')}</span>
                      )}
                    </div>
                    {pipelineMatch && (
                      <div
                        data-testid="alma-mater-pipeline-badge"
                        className="inline-block px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 font-mono text-[10px] font-bold"
                      >
                        🎓 Alma Mater Pipeline Match (+5% Scheme Fit &amp; +6% Interest)
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="fa-negotiation-modal-close-btn"
                  onClick={() => setSelectedFaId(null)}
                  className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer shrink-0"
                >
                  ✕ Close
                </button>
              </div>

              {/* Scrollable Body */}
              <div
                data-testid="fa-negotiation-modal-body"
                className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3"
              >
              {/* Agent Bio, Dealbreakers, Interest & 3-Strike Patience */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
                    Super-Agent Representation &amp; DNA
                  </div>
                  <div
                    data-testid="fa-super-agent-badge"
                    className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-white font-bold"
                  >
                    <span>💼 {agentMod.entry.fullDisplayTitle}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        agentMod.isDiscount
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : agentMod.isGrudgeTax
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {agentMod.discountLabel}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-amber-300">
                    Dealbreaker: {meta.dealbreakerLabel}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Persona DNA: {meta.personaDna}
                  </div>
                </div>

                <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-300 font-bold">Club Interest Meter</span>
                    <span className="text-cyan-300 font-extrabold">{effectiveInterestPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        effectiveInterestPct >= 75
                          ? 'bg-emerald-400'
                          : effectiveInterestPct >= 50
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${effectiveInterestPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono pt-1">
                    <span className="text-slate-400">
                      3-Strike Patience: {meta.maxStrikes - meta.strikesUsed}/{meta.maxStrikes} Left
                    </span>
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((strikeIdx) => (
                        <span
                          key={strikeIdx}
                          className={`h-2 w-7 rounded-full ${
                            strikeIdx < meta.strikesUsed ? 'bg-rose-500' : 'bg-emerald-500/70'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {onSendOwnerPrivateJetPitch && (
                    <div className="pt-1">
                      {jetSent ? (
                        <div className="w-full text-center px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-300 font-mono font-bold text-xs">
                          ✈️ Owner&apos;s Private Jet VIP Pitch Dispatched (+25% Interest · +1 Strike)
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendOwnerPrivateJetPitch(pl, 'FREE_AGENCY')}
                          className="w-full px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-400/50 font-mono font-bold text-xs cursor-pointer transition"
                        >
                          ✈️ Dispatch Owner&apos;s Private Jet VIP Pitch (-$1.50M Cash → +25% Interest)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Contract Offer Sliders & Clause Builder */}
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3 font-mono text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                    Contract Offer Terms
                  </span>
                  <span className="text-slate-400">
                    Market Ask: <strong className="text-amber-300">{fmtM2(marketAskApy)}/yr</strong>
                  </span>
                </div>

                {/* APY Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Annual Average Value (APY)</span>
                    <span className="text-white font-extrabold text-sm">
                      {fmtM2(offerApy)}/yr ({Math.round(apyMult * 100)}% of Ask)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.3}
                    step={0.05}
                    value={apyMult}
                    onChange={(e) =>
                      setApyMultByPlayer((p) => ({ ...p, [pl.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                {/* Bonus % Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Signing Bonus Proration (Upfront Cash)</span>
                    <span className="text-cyan-300 font-bold">
                      {bonusPct}% ({fmtM2(signingBonusYr1M)} Yr-1 Cash Outlay)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={60}
                    step={5}
                    value={bonusPct}
                    onChange={(e) =>
                      setBonusPctByPlayer((p) => ({ ...p, [pl.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                {/* Years & Option Clause */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-400">Contract Length</div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((y) => (
                        <button
                          key={y}
                          type="button"
                          onClick={() => setYearsByPlayer((p) => ({ ...p, [pl.id]: y }))}
                          className={`flex-1 py-1.5 rounded font-bold cursor-pointer border transition ${
                            yrs === y
                              ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                              : 'bg-[#060911] text-slate-300 border-[#1f2b3e] hover:border-slate-500'
                          }`}
                        >
                          {y} Yr{y > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-400">Option Clause</div>
                    <select
                      value={opt}
                      onChange={(e) =>
                        setOptionChoiceByPlayer((p) => ({
                          ...p,
                          [pl.id]: e.target.value as 'NONE' | 'TEAM_OPTION' | 'PLAYER_OPTION',
                        }))
                      }
                      className="w-full bg-[#060911] border border-[#1f2b3e] rounded px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      <option value="NONE">No Option (Standard)</option>
                      <option value="TEAM_OPTION">Team Option (10% Buyout, -8% APY)</option>
                      <option value="PLAYER_OPTION">Player Option (-5% APY)</option>
                    </select>
                  </div>
                </div>

                {/* Live Ledger Summary Strip */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1f2b3e] text-center">
                  <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                    <div className="text-[10px] text-slate-400">Total Package</div>
                    <div className="text-sm font-extrabold text-white">{fmtM2(totalDealM)}</div>
                  </div>
                  <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                    <div className="text-[10px] text-slate-400">Yr-1 Cap Hit</div>
                    <div className="text-sm font-extrabold text-amber-300">{fmtM2(offerApy)}</div>
                  </div>
                  <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                    <div className="text-[10px] text-slate-400">Upfront Cash</div>
                    <div className="text-sm font-extrabold text-cyan-300">{fmtM2(signingBonusYr1M)}</div>
                  </div>
                </div>
              </div>
              </div>

              {/* Sticky Modal Action Footer */}
              <div
                data-testid="fa-negotiation-modal-footer"
                className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-[#1f2b3e] bg-[#0b101b]"
              >
                <button
                  type="button"
                  data-testid="fa-open-player-rpg-hub-btn"
                  onClick={() => {
                    setSelectedFaId(null);
                    onOpenRpgModal?.({ entityType: 'PLAYER', entityId: pl.id });
                  }}
                  className="px-3 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-xs cursor-pointer"
                >
                  🗣️ Open Player RPG Hub
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {meta.withdrawn ? (
                    <span className="px-3 py-2 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-300 font-mono font-bold text-xs">
                      Withdrew After 3 Strikes
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid={`fa-frenzy-offer-btn-${pl.id}`}
                        onClick={() => {
                          onSubmitFrenzyOffer(pl, offerApy, yrs, bonusPct, opt);
                          setSelectedFaId(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer shadow"
                      >
                        {meta.activeOffer
                          ? `Update Frenzy Offer (${fmtM2(offerApy)}/yr)`
                          : `💰 Submit Frenzy Offer (${fmtM2(offerApy)}/yr × ${yrs}y)`}
                      </button>
                      {onDirectSignStreetFa && (
                        <button
                          type="button"
                          data-testid={`fa-direct-sign-btn-${pl.id}`}
                          onClick={() => {
                            onDirectSignStreetFa(pl, offerApy, yrs, bonusPct);
                            setSelectedFaId(null);
                          }}
                          className="px-3.5 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-400 text-cyan-200 hover:text-[#060911] border border-cyan-400/50 font-mono font-bold text-xs cursor-pointer transition"
                        >
                          ✍️ Sign Immediately
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </ModalPortal>
        );
      })()}
    </section>
  );
};

// ============================================================================
// 5. LIVE DRAFT REVOLVING-DOOR TRADE HOTLINE (STAGE 5) & CAMP UDFA GEMS (STAGE 6)
// ============================================================================

export interface DraftTradeUpAndUdfaFrenzyPanelProps {
  state: LeagueState;
  onAcceptDraftTradeUpOffer: (offer: DraftTradeUpOffer) => void;
  onCounterDraftTradeUpOffer: (offer: DraftTradeUpOffer) => void;
  onDeclineDraftTradeUpOffer?: (offer: DraftTradeUpOffer) => void;
  onSignHiddenDevUdfa?: (udfa: UdfaHiddenDevCandidate, destination?: 'ROSTER' | 'PRACTICE_SQUAD') => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const DraftTradeUpAndUdfaFrenzyPanel: React.FC<DraftTradeUpAndUdfaFrenzyPanelProps> = ({
  state,
  onAcceptDraftTradeUpOffer,
  onCounterDraftTradeUpOffer,
  onDeclineDraftTradeUpOffer,
}) => {
  const [tradeDrawerOpen, setTradeDrawerOpen] = useState(false);
  const [locallyDeclinedIds, setLocallyDeclinedIds] = useState<string[]>([]);
  const draftCompleted = Boolean(state.offseasonDraftState?.draftCompleted);
  const pickNo = state.offseasonDraftState?.currentOverallPick || 1;

  // Immediately clear locally declined IDs whenever the draft clock advances to a new pick
  useEffect(() => {
    setLocallyDeclinedIds([]);
  }, [pickNo]);

  const rawOffers = useMemo(
    () => reconcileRevolvingTradeHotlineOffers(state, pickNo),
    [state, pickNo]
  );
  const offers = useMemo(
    () => rawOffers.filter((o) => o.userPickNo === pickNo && !locallyDeclinedIds.includes(o.id)),
    [rawOffers, pickNo, locallyDeclinedIds]
  );

  const handleDeclineOffer = (offer: DraftTradeUpOffer) => {
    setLocallyDeclinedIds((prev) => Array.from(new Set([...prev, offer.id])));
    onDeclineDraftTradeUpOffer?.(offer);
  };

  return (
    <div className="space-y-4">
      {/* Compact War Room Phone Ringing Hotline Trigger (Strictly Synced to Current Active Pick) */}
      <section
        data-testid="draft-incoming-tradeup-offers-panel"
        data-active-pick={pickNo}
        className="bg-[#111827] border border-amber-500/50 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 text-base ${
              offers.length > 0 && !draftCompleted
                ? 'bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            📞
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider truncate">
              {draftCompleted
                ? 'War Room Trade Hotline · Draft Complete'
                : `War Room Trade Hotline · Pick #${pickNo}`}
            </div>
            <h4 className="text-sm font-bold text-white truncate">
              {draftCompleted
                ? 'All 7 Rounds Complete — Hotline Closed'
                : offers.length > 0
                ? `${offers.length} Rival GM${offers.length === 1 ? '' : 's'} Calling on Pick #${pickNo} (${offers
                    .map((o) => o.fromTeamAbbr)
                    .join(', ')})`
                : `All Calls Cleared for Pick #${pickNo} — Holding Pick`}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {offers.length > 0 && !draftCompleted && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
              Best: +{Math.max(...offers.map((o) => o.chartValueDeltaPts))} Chart Pts
            </span>
          )}
          <button
            type="button"
            data-testid="draft-war-room-phone-drawer-btn"
            disabled={draftCompleted}
            onClick={() => setTradeDrawerOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#060911] font-mono font-extrabold text-xs cursor-pointer shadow flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <span>📞 Answer Hotline ({offers.length})</span>
          </button>
        </div>
      </section>

      {/* WAR ROOM PHONE RINGING — SLIDE-OUT TRADE-UP OFFERS DRAWER */}
      {tradeDrawerOpen && !draftCompleted && (
        <ModalPortal
          align="end"
          data-testid="draft-tradeup-slideout-drawer"
          onBackdropClick={() => setTradeDrawerOpen(false)}
        >
          <div
            className="w-full max-w-lg h-[100dvh] bg-[#0b101b] border-l border-amber-500/55 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 py-4 border-b border-[#1f2b3e] bg-[#111827] flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest">
                  📞 Live War Room Hotline · Pick #{pickNo}
                </div>
                <h4 className="text-base font-extrabold text-white mt-0.5">
                  Incoming Rival Trade-Up Offers ({offers.length})
                </h4>
              </div>
              <button
                type="button"
                data-testid="draft-tradeup-slideout-close-btn"
                onClick={() => setTradeDrawerOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer"
              >
                ✕ Hang Up
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {offers.length === 0 ? (
                <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-6 text-center space-y-2">
                  <div className="text-2xl">📵</div>
                  <div className="text-sm font-bold text-white">No Active Calls on the Line</div>
                  <div className="text-xs font-mono text-slate-400">
                    All rival trade-up bids for Pick #{pickNo} have been resolved. Advance the clock for fresh incoming packages.
                  </div>
                </div>
              ) : (
                offers.map((offer) => (
                  <div
                    key={offer.id}
                    data-testid={`draft-tradeup-offer-card-${offer.fromTeamAbbr}`}
                    data-offer-pick={offer.userPickNo}
                    className="bg-[#111827] border border-[#1f2b3e] hover:border-amber-500/50 rounded-xl p-4 space-y-3 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-white">
                        {offer.fromTeamAbbr} · {offer.fromTeamName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-mono font-bold text-emerald-300 whitespace-nowrap">
                        +{offer.chartValueDeltaPts} Chart Pts
                      </span>
                    </div>
                    <div className="text-xs font-mono text-amber-300 font-bold">
                      Targeting: {offer.targetNeedPos} · Package: {offer.offeredSummary}
                    </div>
                    <p className="text-xs text-slate-300 italic bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
                      &ldquo;{offer.pitchQuote}&rdquo;
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid={`draft-accept-tradeup-btn-${offer.fromTeamAbbr}`}
                        onClick={() => {
                          onAcceptDraftTradeUpOffer(offer);
                          setTradeDrawerOpen(false);
                        }}
                        className="px-2.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer transition"
                      >
                        ✓ Accept
                      </button>
                      <button
                        type="button"
                        data-testid={`draft-counter-tradeup-btn-${offer.fromTeamAbbr}`}
                        onClick={() => onCounterDraftTradeUpOffer(offer)}
                        className="px-2.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/45 font-mono font-bold text-xs cursor-pointer transition"
                      >
                        ⚡ Counter
                      </button>
                      <button
                        type="button"
                        data-testid={`draft-decline-tradeup-btn-${offer.fromTeamAbbr}`}
                        onClick={() => handleDeclineOffer(offer)}
                        className="px-2.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 font-mono font-bold text-xs cursor-pointer transition"
                      >
                        ✕ Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};

export interface CampHiddenDevUdfaGemsPanelProps {
  state: LeagueState;
  onSignHiddenDevUdfa: (
    udfa: UdfaHiddenDevCandidate,
    destination?: 'ROSTER' | 'PRACTICE_SQUAD'
  ) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const CampHiddenDevUdfaGemsPanel: React.FC<CampHiddenDevUdfaGemsPanelProps> = ({
  state,
  onSignHiddenDevUdfa,
  onOpenRpgModal,
}) => {
  const udfaPool = useMemo(
    () =>
      state.postDraftUdfaFrenzyPool && state.postDraftUdfaFrenzyPool.length > 0
        ? state.postDraftUdfaFrenzyPool
        : generatePostDraftUdfaFrenzy25(state),
    [state]
  );
  const psCount = (state.practiceSquad || []).length;

  return (
    <section
      data-testid="post-draft-udfa-frenzy-panel"
      data-camp-udfa="true"
      className="bg-[#111827] border border-emerald-500/35 rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
            Undrafted Free Agent Hidden Gems (Camp Standouts)
          </div>
          <h4 className="text-sm font-bold text-white">
            Scout &amp; Sign Priority Undrafted Rookies to Active Roster or Practice Squad
          </h4>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-[11px] font-mono text-slate-300">
          Camp Roster: <strong className="text-emerald-300">{state.roster.length}</strong> · PS:{' '}
          <strong className="text-cyan-300">{psCount}/17</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1">
        {udfaPool.map((u) => {
          const openUdfaDossier = () =>
            onOpenRpgModal?.({
              entityType: 'PLAYER',
              entityId: u.id,
              udfaCandidate: u,
              contextPayload: {
                isUdfa: true,
                playerName: u.name,
                playerPos: u.pos,
                playerOvr: u.ovr,
                playerPot: u.pot ?? Math.min(82, u.ovr + 14),
                playerAge: u.age,
                college: u.college,
                scoutedTag: u.scoutedTag,
                hiddenDevTrait: u.hiddenDevTrait,
              },
            });
          return (
          <div
            key={u.id}
            data-testid={`camp-udfa-card-${u.id}`}
            data-udfa-name={u.name}
            data-udfa-pos={u.pos}
            className="bg-[#0b101b] border border-[#1f2b3e] hover:border-emerald-500/45 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono transition-colors"
          >
            <div
              role="button"
              tabIndex={0}
              data-testid={`camp-udfa-open-dossier-${u.id}`}
              onClick={openUdfaDossier}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openUdfaDossier();
                }
              }}
              className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group"
            >
              <NoirPortraitCard
                personId={u.id}
                name={u.name}
                roleLabel={`${u.pos} Prospect`}
                entityType="PLAYER"
                age={u.age || 22}
                wardrobeMode="DRAFT_CAP"
                teamColor="#10b981"
                teamAbbr="UDFA"
                size="xs"
                hideBottomStamp
              />
              <div className="min-w-0">
                <div className="font-sans font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                  {u.pos} {u.name}{' '}
                  <span className="text-emerald-400 font-mono">({u.ovr} OVR)</span>
                </div>
                <div className="text-[10px] text-slate-400 leading-snug mt-0.5 truncate">
                  {u.college} · {u.scoutedTag}
                </div>
              </div>
            </div>
            {u.signedByUser ? (
              <span className="text-emerald-400 font-bold text-[10px] shrink-0 whitespace-nowrap">
                ✓ {u.hiddenDevTrait}
              </span>
            ) : (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid={`udfa-frenzy-sign-btn-${u.id}`}
                  onClick={() => onSignHiddenDevUdfa(u, 'ROSTER')}
                  className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-bold text-[10px] cursor-pointer whitespace-nowrap"
                >
                  Sign Roster
                </button>
                <button
                  type="button"
                  data-testid={`udfa-frenzy-sign-ps-btn-${u.id}`}
                  disabled={psCount >= 17}
                  onClick={() => onSignHiddenDevUdfa(u, 'PRACTICE_SQUAD')}
                  className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500 disabled:opacity-45 text-cyan-300 hover:text-[#060911] border border-cyan-500/40 font-bold text-[10px] cursor-pointer whitespace-nowrap"
                >
                  Sign PS
                </button>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </section>
  );
};
