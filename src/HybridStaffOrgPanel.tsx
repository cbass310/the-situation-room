import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BarChart3,
  Briefcase,
  Crown,
  LayoutGrid,
  Shield,
  Table2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  LeagueState,
  RpgNpcTarget,
  StaffMember,
  StaffRoleId,
} from './types';
import {
  computeStaffDepartmentLeagueRankings,
  computeStaffHeaderMetrics,
  detectFranchiseStaffVacancies,
  extractDisplaySurname,
  fmtM,
  getCSuiteExecOvr,
  isStaffPoachingCarouselWindowOpen,
  isStaffSeatNameVacant,
  normalizeStaffRolesAndTiers,
} from './engine';
import { buildStaffCohesionMatrixReport } from './executiveDossier64Engine';
import { NoirPortraitCard } from './NoirSvgStudio';

export interface HybridStaffOrgPanelProps {
  state: LeagueState;
  initialFilter?: 'ALL' | 'CSUITE_ALL' | 'COACHES_ALL';
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onSetHiringAuthorityMode: (mode: 'OWNER_MANUAL' | 'DELEGATED_GM_HC') => void;
  onExtendCSuite: (role: 'ceo' | 'team_president') => void;
  onFireCSuiteWithParachute: (role: 'ceo' | 'team_president') => void;
  onExtendStaffMember: (staffId: StaffRoleId) => void;
  onFireStaffMember: (staffId: StaffRoleId) => void;
  onPromoteStaffInternally: (staffId: StaffRoleId, targetRoleId?: StaffRoleId) => void;
  onOpenHireModal: (staff: StaffMember) => void;
  onOpenHiringMarket: () => void;
  onAutoFillAllVacancies: () => void;
  onResolveCSuitePoachOffer: (decision: 'MATCH_EXTENSION' | 'LET_WALK') => void;
  onResolveCoachingPoachEvent: (
    decision: 'PROMOTE_AND_MATCH' | 'BLOCK_LATERAL' | 'GRANT_PERMISSION_JC2A'
  ) => void;
  onResolveUnderlyingStaffPoachAlert: (
    alertId: string,
    decision: 'PROMOTE_INTERNALLY' | 'COUNTER_TITLE_BONUS' | 'BLESS_AND_AUTO_PROMOTE'
  ) => void;
  onResolveCSuiteTurfWar?: (
    resolution: 'SIDE_CSUITE' | 'SIDE_FOOTBALL_OPS' | 'BROKER_COMPROMISE'
  ) => void;
  bottomExtrasNode?: React.ReactNode;
}

type StaffChipId =
  | 'ALL'
  | 'CSUITE_ALL'
  | 'CEO'
  | 'PRES'
  | 'GM'
  | 'COACHES_ALL'
  | 'HC'
  | 'OC'
  | 'DC'
  | 'STC'
  | 'POS'
  | 'MED_SCOUT';

type StaffStatusFilter = 'ALL' | 'EXPIRING' | 'POACH_RISK';

type StaffDeptGroupKey =
  | 'C_SUITE'
  | 'COORDINATORS'
  | 'OFFENSIVE_STAFF'
  | 'DEFENSIVE_STAFF'
  | 'MEDICAL_SCOUTING';

interface UnifiedStaffRow {
  rowKey: string;
  kind: 'CSUITE' | 'STAFF';
  entityId: string;
  cSuiteRole?: 'ceo' | 'team_president';
  staffMember?: StaffMember;
  roleBadge: string;
  roleTitle: string;
  deptGroup: StaffDeptGroupKey;
  name: string;
  age: number;
  ovr: number;
  pot: number;
  grade: string;
  archetype: string;
  schemeFitPct: number;
  schemeFitTier: 'IDEAL' | 'SOLID' | 'MIXED';
  alignmentPct: number;
  egoScore: number;
  salaryM: number;
  yearsLeft: number;
  almaMater: string;
  specialty: string;
  isVacant: boolean;
  isExpiring: boolean;
  isPoachRisk: boolean;
  promotableTarget?: StaffRoleId;
  personality: string;
}

function ovrToGrade(ovr: number): string {
  if (ovr >= 92) return 'A+';
  if (ovr >= 88) return 'A';
  if (ovr >= 84) return 'A-';
  if (ovr >= 80) return 'B+';
  if (ovr >= 76) return 'B';
  if (ovr >= 72) return 'B-';
  if (ovr >= 68) return 'C+';
  return 'C';
}

function getOvrCircleTone(ovr: number): string {
  if (ovr >= 88) return 'bg-emerald-500/20 border-emerald-400 text-emerald-300';
  if (ovr >= 80) return 'bg-cyan-500/20 border-cyan-400 text-cyan-200';
  if (ovr >= 73) return 'bg-amber-500/20 border-amber-400 text-amber-200';
  return 'bg-slate-800 border-slate-600 text-slate-300';
}

function getRoleBadgeTone(badge: string): string {
  if (badge === 'CEO' || badge === 'PRES' || badge === 'GM' || badge === 'COS') {
    return 'bg-amber-500/20 text-amber-300 border-amber-500/45';
  }
  if (badge === 'HC' || badge === 'AHC') {
    return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/45';
  }
  if (badge === 'OC' || ['QB', 'RB', 'WR', 'TE', 'OL', 'OFF'].includes(badge)) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
  }
  if (badge === 'DC' || ['DL', 'LB', 'DB', 'DEF'].includes(badge)) {
    return 'bg-sky-500/20 text-sky-300 border-sky-500/45';
  }
  if (badge === 'STC' || badge === 'ST') {
    return 'bg-purple-500/20 text-purple-300 border-purple-500/45';
  }
  return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/45';
}

function getStaffShortBadge(s: StaffMember): string {
  const id = s.id;
  if (id === 'gm') return 'GM';
  if (id === 'scout') return 'SCOUT';
  if (id === 'cmo') return 'CMO';
  if (id === 'rehab') return 'REHAB';
  if (id === 'hc') return 'HC';
  if (id === 'asst_hc') return 'AHC';
  if (id === 'oc') return 'OC';
  if (id === 'dc') return 'DC';
  if (id === 'stc') return 'STC';
  if (s.positionGroup && s.positionGroup !== 'ALL') {
    if (s.positionGroup === 'WR/TE') return /TE|Tight/i.test(s.role) ? 'TE' : 'WR';
    return s.positionGroup;
  }
  if (s.side === 'OFF') return 'OFF';
  if (s.side === 'DEF') return 'DEF';
  if (s.side === 'ST') return 'ST';
  if (s.dept === 'Medical') return 'MED';
  if (s.dept === 'Strength & Analytics') return 'PERF';
  return 'OPS';
}

function deriveEgoScore(ambition?: string, rating = 78): number {
  if (ambition === 'HC Aspirant') return Math.min(95, Math.max(70, rating + 4));
  if (ambition === 'Coordinator Track') return Math.min(88, Math.max(62, rating - 2));
  if (ambition === 'Rising Tactician') return Math.min(84, Math.max(58, rating - 6));
  return Math.min(72, Math.max(38, Math.round(rating * 0.62)));
}

function derivePotential(ovr: number, age: number): number {
  if (age <= 36) return Math.min(99, ovr + 8);
  if (age <= 44) return Math.min(99, ovr + 4);
  if (age <= 52) return Math.min(99, ovr + 1);
  return ovr;
}

const DEPT_GROUP_META: { key: StaffDeptGroupKey; label: string; accentCls: string }[] = [
  { key: 'C_SUITE', label: 'C-SUITE EXECUTIVES', accentCls: 'text-amber-300' },
  { key: 'COORDINATORS', label: 'COORDINATORS', accentCls: 'text-cyan-300' },
  { key: 'OFFENSIVE_STAFF', label: 'OFFENSIVE STAFF', accentCls: 'text-emerald-400' },
  { key: 'DEFENSIVE_STAFF', label: 'DEFENSIVE STAFF', accentCls: 'text-sky-400' },
  { key: 'MEDICAL_SCOUTING', label: 'MEDICAL & SCOUTING', accentCls: 'text-indigo-300' },
];

export const HybridStaffOrgPanel: React.FC<HybridStaffOrgPanelProps> = ({
  state,
  initialFilter = 'ALL',
  onOpenRpgModal,
  onSetHiringAuthorityMode,
  onExtendCSuite,
  onFireCSuiteWithParachute,
  onExtendStaffMember,
  onFireStaffMember,
  onPromoteStaffInternally,
  onOpenHireModal,
  onOpenHiringMarket,
  onAutoFillAllVacancies,
  onResolveCSuitePoachOffer,
  onResolveCoachingPoachEvent,
  onResolveUnderlyingStaffPoachAlert,
  onResolveCSuiteTurfWar,
  bottomExtrasNode,
}) => {
  const [viewMode, setViewMode] = useState<'TABLE_VIEW' | 'ORG_BOARD'>('TABLE_VIEW');
  const [chipFilter, setChipFilter] = useState<StaffChipId>(initialFilter);
  const [statusFilter, setStatusFilter] = useState<StaffStatusFilter>('ALL');
  const [stripMode, setStripMode] = useState<'LEADERSHIP' | 'POSITION_COACHES'>('LEADERSHIP');

  useEffect(() => {
    setChipFilter(initialFilter);
    setStatusFilter('ALL');
  }, [initialFilter]);

  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const authorityMode = state.staffHiringAuthorityMode || 'OWNER_MANUAL';

  const normalizedStaff = useMemo(
    () => normalizeStaffRolesAndTiers(state.staff),
    [state.staff]
  );
  const headerMetrics = useMemo(() => computeStaffHeaderMetrics(state), [state]);
  const deptRankings = useMemo(
    () => computeStaffDepartmentLeagueRankings(state),
    [state]
  );
  const cohesionReport = useMemo(
    () => buildStaffCohesionMatrixReport(state),
    [state]
  );
  const cohesionByEntity = useMemo(
    () => new Map(cohesionReport.rows.map((r) => [r.entityId, r])),
    [cohesionReport]
  );
  const vacancyInfo = useMemo(() => detectFranchiseStaffVacancies(state), [state]);

  // Build unified 37-seat directory rows
  const allRows: UnifiedStaffRow[] = useMemo(() => {
    const rows: UnifiedStaffRow[] = [];
    const cs = state.cSuite;

    // 1. CEO
    if (cs?.ceo) {
      const ceo = cs.ceo;
      const vac = isStaffSeatNameVacant(ceo.name, ceo.yearsRemaining, ceo.isVacant);
      const ovr = vac ? 0 : getCSuiteExecOvr(ceo);
      const fit = vac ? 0 : Math.min(99, Math.round((ceo.boardroomInfluence + ceo.escrowDiscipline) / 2));
      const align = vac ? 0 : Math.min(99, Math.max(10, 55 + Math.round((ceo.ownerRelationship || 0) * 0.45)));
      rows.push({
        rowKey: 'ceo',
        kind: 'CSUITE',
        entityId: 'ceo',
        cSuiteRole: 'ceo',
        roleBadge: 'CEO',
        roleTitle: 'Chief Executive Officer',
        deptGroup: 'C_SUITE',
        name: vac ? 'VACANT — Chief Executive Officer' : ceo.name,
        age: ceo.age || 52,
        ovr,
        pot: vac ? 0 : derivePotential(ovr, ceo.age || 52),
        grade: vac ? '—' : ovrToGrade(ovr),
        archetype: ceo.archetype || 'Capital Architect',
        schemeFitPct: fit,
        schemeFitTier: fit >= 84 ? 'IDEAL' : fit >= 74 ? 'SOLID' : 'MIXED',
        alignmentPct: align,
        egoScore: Math.min(92, Math.max(55, Math.round(ovr * 0.92))),
        salaryM: vac ? 0 : ceo.salaryM || 0,
        yearsLeft: vac ? 0 : ceo.yearsRemaining || 0,
        almaMater: ceo.almaMaterCollege || 'Wharton School',
        specialty: 'Valuation & Capital Markets',
        isVacant: vac,
        isExpiring: !vac && (ceo.yearsRemaining || 1) <= 1,
        isPoachRisk: headerMetrics.poachRiskIds.has('ceo'),
        personality: cohesionByEntity.get('ceo')?.personality || 'Analytical',
      });
    }

    // 2. Team President
    if (cs?.president) {
      const pres = cs.president;
      const vac = isStaffSeatNameVacant(pres.name, pres.yearsRemaining, pres.isVacant);
      const ovr = vac ? 0 : getCSuiteExecOvr(pres);
      const fit = vac ? 0 : Math.min(99, Math.round((pres.corporatePartnerships + pres.civicLobbying) / 2));
      const align = vac ? 0 : Math.min(99, Math.max(10, 55 + Math.round((pres.ownerRelationship || 0) * 0.45)));
      rows.push({
        rowKey: 'team_president',
        kind: 'CSUITE',
        entityId: 'team_president',
        cSuiteRole: 'team_president',
        roleBadge: 'PRES',
        roleTitle: 'Team President',
        deptGroup: 'C_SUITE',
        name: vac ? 'VACANT — Team President' : pres.name,
        age: pres.age || 49,
        ovr,
        pot: vac ? 0 : derivePotential(ovr, pres.age || 49),
        grade: vac ? '—' : ovrToGrade(ovr),
        archetype: pres.archetype || 'Civic & Sponsor Deal-Maker',
        schemeFitPct: fit,
        schemeFitTier: fit >= 84 ? 'IDEAL' : fit >= 74 ? 'SOLID' : 'MIXED',
        alignmentPct: align,
        egoScore: Math.min(88, Math.max(50, Math.round(ovr * 0.86))),
        salaryM: vac ? 0 : pres.salaryM || 0,
        yearsLeft: vac ? 0 : pres.yearsRemaining || 0,
        almaMater: pres.almaMaterCollege || 'Northwestern Kellogg',
        specialty: 'Sponsors, City Hall & Venue Ops',
        isVacant: vac,
        isExpiring: !vac && (pres.yearsRemaining || 1) <= 1,
        isPoachRisk: headerMetrics.poachRiskIds.has('team_president'),
        personality: cohesionByEntity.get('team_president')?.personality || 'Personable',
      });
    }

    // 3. All 35 normalized staff seats
    normalizedStaff.forEach((s) => {
      const vac = isStaffSeatNameVacant(s.name, s.years, s.isVacant);
      let deptGroup: StaffDeptGroupKey = 'MEDICAL_SCOUTING';
      if (s.id === 'gm') {
        deptGroup = 'C_SUITE';
      } else if (['hc', 'asst_hc', 'oc', 'dc', 'stc'].includes(s.id)) {
        deptGroup = 'COORDINATORS';
      } else if (s.dept === 'Medical' || s.dept === 'Strength & Analytics' || s.id === 'scout') {
        deptGroup = 'MEDICAL_SCOUTING';
      } else if (s.side === 'OFF') {
        deptGroup = 'OFFENSIVE_STAFF';
      } else if (s.side === 'DEF' || s.side === 'ST') {
        deptGroup = 'DEFENSIVE_STAFF';
      }

      const ovr = vac ? 0 : s.rating;
      const fit = vac ? 0 : Math.min(99, Math.max(55, s.schemeAdaptation || s.rating));
      const align = vac ? 0 : Math.min(99, Math.max(10, 55 + Math.round((s.ownerRelationship || 0) * 0.45)));
      const promotableTarget =
        !vac && Array.isArray(s.promotableToRoles) && s.promotableToRoles.length > 0
          ? s.promotableToRoles[0]
          : undefined;

      rows.push({
        rowKey: s.id,
        kind: 'STAFF',
        entityId: s.id,
        staffMember: s,
        roleBadge: getStaffShortBadge(s),
        roleTitle: s.role,
        deptGroup,
        name: vac ? `VACANT — ${s.role}` : s.name,
        age: s.age || 42,
        ovr,
        pot: vac ? 0 : derivePotential(ovr, s.age || 42),
        grade: vac ? '—' : ovrToGrade(ovr),
        archetype: s.ambition || 'Tactician',
        schemeFitPct: fit,
        schemeFitTier: fit >= 84 ? 'IDEAL' : fit >= 74 ? 'SOLID' : 'MIXED',
        alignmentPct: align,
        egoScore: vac ? 0 : deriveEgoScore(s.ambition, ovr),
        salaryM: vac ? 0 : s.salary || 0,
        yearsLeft: vac ? 0 : s.years || 0,
        almaMater: s.almaMaterCollege || s.dept,
        specialty: s.specialtyTag || s.desc,
        isVacant: vac,
        isExpiring: !vac && (s.years || 1) <= 1,
        isPoachRisk: headerMetrics.poachRiskIds.has(s.id),
        promotableTarget,
        personality: cohesionByEntity.get(s.id)?.personality || s.ambition || 'Steady',
      });
    });

    return rows;
  }, [state.cSuite, normalizedStaff, headerMetrics.poachRiskIds, cohesionByEntity]);

  const rowByKey = useMemo(
    () => new Map(allRows.map((r) => [r.rowKey, r])),
    [allRows]
  );

  // Leadership Strip (9 cards) vs Position Coaches Strip (9 cards) + 10th STAFF VITALS box
  const stripCards = useMemo(() => {
    if (stripMode === 'LEADERSHIP') {
      const keys = ['ceo', 'team_president', 'gm', 'hc', 'oc', 'dc', 'stc', 'cmo', 'scout'];
      return keys
        .map((k) => rowByKey.get(k))
        .filter((r): r is UnifiedStaffRow => Boolean(r));
    }
    // Position Coaches (9 key room coaches)
    const wantedPosOrder = [
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'QB' && r.deptGroup === 'OFFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'RB' && r.deptGroup === 'OFFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.roleBadge === 'WR' && r.entityId !== 'asst_hc',
      (r: UnifiedStaffRow) => r.roleBadge === 'TE',
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'OL' && r.deptGroup === 'OFFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'DL' && r.deptGroup === 'DEFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'LB' && r.deptGroup === 'DEFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.staffMember?.positionGroup === 'DB' && r.deptGroup === 'DEFENSIVE_STAFF',
      (r: UnifiedStaffRow) => r.staffMember?.side === 'ST' && r.entityId !== 'stc',
    ];
    const picked: UnifiedStaffRow[] = [];
    const seen = new Set<string>();
    wantedPosOrder.forEach((pred) => {
      const match = allRows.find((r) => !seen.has(r.rowKey) && pred(r));
      if (match) {
        seen.add(match.rowKey);
        picked.push(match);
      }
    });
    // Backfill to 9 with top remaining position coaches if needed
    for (const r of allRows) {
      if (picked.length >= 9) break;
      if (!seen.has(r.rowKey) && (r.deptGroup === 'OFFENSIVE_STAFF' || r.deptGroup === 'DEFENSIVE_STAFF')) {
        seen.add(r.rowKey);
        picked.push(r);
      }
    }
    return picked.slice(0, 9);
  }, [stripMode, rowByKey, allRows]);

  const expiringCount = useMemo(
    () => allRows.filter((r) => r.isExpiring).length,
    [allRows]
  );

  // Apply filter pills & status pills
  const filteredRows = useMemo(() => {
    return allRows.filter((r) => {
      if (chipFilter === 'CSUITE_ALL' && r.deptGroup !== 'C_SUITE') return false;
      if (chipFilter === 'CEO' && r.rowKey !== 'ceo') return false;
      if (chipFilter === 'PRES' && r.rowKey !== 'team_president') return false;
      if (chipFilter === 'GM' && r.rowKey !== 'gm') return false;
      if (
        chipFilter === 'COACHES_ALL' &&
        !['COORDINATORS', 'OFFENSIVE_STAFF', 'DEFENSIVE_STAFF'].includes(r.deptGroup)
      ) {
        return false;
      }
      if (chipFilter === 'HC' && r.rowKey !== 'hc' && r.rowKey !== 'asst_hc') return false;
      if (chipFilter === 'OC' && r.rowKey !== 'oc') return false;
      if (chipFilter === 'DC' && r.rowKey !== 'dc') return false;
      if (chipFilter === 'STC' && r.rowKey !== 'stc') return false;
      if (chipFilter === 'POS' && r.deptGroup !== 'OFFENSIVE_STAFF' && r.deptGroup !== 'DEFENSIVE_STAFF') {
        return false;
      }
      if (chipFilter === 'MED_SCOUT' && r.deptGroup !== 'MEDICAL_SCOUTING') return false;

      if (statusFilter === 'EXPIRING' && !r.isExpiring) return false;
      if (statusFilter === 'POACH_RISK' && !r.isPoachRisk) return false;
      return true;
    });
  }, [allRows, chipFilter, statusFilter]);

  const groupedTableRows = useMemo(() => {
    return DEPT_GROUP_META.map((meta) => ({
      ...meta,
      rows: filteredRows.filter((r) => r.deptGroup === meta.key),
    })).filter((g) => g.rows.length > 0);
  }, [filteredRows]);

  // Action Helpers (shared identically by Table View & Org Board View)
  const handleInspectRow = (row: UnifiedStaffRow) => {
    if (row.isVacant) {
      if (row.staffMember) {
        onOpenHireModal(row.staffMember);
      } else {
        onOpenHiringMarket();
      }
      return;
    }
    onOpenRpgModal({ entityType: 'STAFF', entityId: row.entityId });
  };

  const handleExtendRow = (row: UnifiedStaffRow) => {
    if (row.isVacant) return;
    if (row.kind === 'CSUITE' && row.cSuiteRole) {
      onExtendCSuite(row.cSuiteRole);
    } else if (row.staffMember) {
      onExtendStaffMember(row.staffMember.id);
    }
  };

  const handleFireRow = (row: UnifiedStaffRow) => {
    if (row.isVacant) return;
    if (row.kind === 'CSUITE' && row.cSuiteRole) {
      onFireCSuiteWithParachute(row.cSuiteRole);
    } else if (row.staffMember) {
      onFireStaffMember(row.staffMember.id);
    }
  };

  const handlePromoteRow = (row: UnifiedStaffRow) => {
    if (row.isVacant || !row.staffMember || !row.promotableTarget) return;
    onPromoteStaffInternally(row.staffMember.id, row.promotableTarget);
  };

  // Active Poach Defense / Turf War alerts (v7.7.3: strictly gated to Postseason/Offseason Anti-Tampering Window)
  const poachWindowOpen = isStaffPoachingCarouselWindowOpen(state);
  const activeCSuitePoach =
    poachWindowOpen &&
    state.cSuite?.activePoachOffer &&
    !state.cSuite.activePoachOffer.resolved
      ? state.cSuite.activePoachOffer
      : null;
  const isCoachingPoachWindowOpen =
    poachWindowOpen || Boolean(state.activeCoachingPoachEvent?.manuallyTriggered);
  const activeCoachingPoach =
    isCoachingPoachWindowOpen &&
    state.activeCoachingPoachEvent &&
    !state.activeCoachingPoachEvent.resolved
      ? state.activeCoachingPoachEvent
      : null;
  const activeUnderlyingPoaches = poachWindowOpen
    ? (state.underlyingStaffCarouselAlerts || []).filter((a) => !a.resolved)
    : [];
  const ceoOrGmVacant =
    Boolean(rowByKey.get('ceo')?.isVacant) || Boolean(rowByKey.get('gm')?.isVacant);
  const activeTurfWar =
    !ceoOrGmVacant && state.cSuite?.activeTurfWar && !state.cSuite.activeTurfWar.resolved
      ? state.cSuite.activeTurfWar
      : null;

  // Reusable Right-Rail Cards (Hiring Authority + 32-Team Staff Department Rankings)
  const renderHiringAuthorityCard = () => (
    <div
      data-testid="staff-hiring-authority-card"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1">
          <Shield className="w-3 h-3 shrink-0" />
          <span>HIRING AUTHORITY</span>
        </span>
        <span className="text-[9px] font-mono text-slate-400">
          {authorityMode === 'OWNER_MANUAL' ? 'Manual' : 'GM/HC Auto'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <button
          type="button"
          data-testid="staff-authority-manual-btn"
          onClick={() => onSetHiringAuthorityMode('OWNER_MANUAL')}
          className={`py-1.5 px-2 rounded-lg border font-bold cursor-pointer transition whitespace-nowrap ${
            authorityMode === 'OWNER_MANUAL'
              ? 'bg-emerald-500 border-emerald-400 text-[#060911]'
              : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
          }`}
        >
          Manual
        </button>
        <button
          type="button"
          data-testid="staff-authority-delegated-btn"
          onClick={() => onSetHiringAuthorityMode('DELEGATED_GM_HC')}
          className={`py-1.5 px-2 rounded-lg border font-bold cursor-pointer transition whitespace-nowrap ${
            authorityMode === 'DELEGATED_GM_HC'
              ? 'bg-cyan-500 border-cyan-400 text-[#060911]'
              : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
          }`}
        >
          Delegate GM/HC
        </button>
      </div>
      <div className="text-[10px] font-mono text-slate-400 leading-snug">
        {authorityMode === 'OWNER_MANUAL'
          ? 'Owner approves every executive, coordinator, and position hire.'
          : 'GM & HC auto-fill lower-tier staff vacancies during offseason.'}
      </div>
      {vacancyInfo.vacantSeats.length > 0 && (
        <button
          type="button"
          data-testid="staff-authority-autofill-btn"
          onClick={onAutoFillAllVacancies}
          className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/45 font-mono text-[10px] font-bold transition cursor-pointer"
        >
          Auto-Fill ({vacancyInfo.vacantSeats.length})
        </button>
      )}
    </div>
  );

  const renderDepartmentRankingsCard = () => (
    <section
      data-testid="staff-department-rankings-card"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2.5"
    >
      <div className="pb-2 border-b border-[#1f2b3e]">
        <div className="flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <h3 className="text-xs font-bold text-white leading-tight">
            Staff Department Rankings
          </h3>
        </div>
        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
          vs. 32 NFU Clubs · 1st–32nd Rank
        </div>
      </div>

      <div className="divide-y divide-slate-800/70">
        {deptRankings.map((row) => {
          const rankColor =
            row.tierTone === 'emerald'
              ? 'text-emerald-400'
              : row.tierTone === 'cyan'
              ? 'text-cyan-300'
              : row.tierTone === 'amber'
              ? 'text-amber-300'
              : 'text-rose-400';
          return (
            <div
              key={row.deptKey}
              data-testid={`staff-dept-rank-${row.deptKey.toLowerCase()}`}
              className="py-1.5 flex items-center justify-between gap-2 min-w-0"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold text-slate-300 w-9 shrink-0">
                    {row.shortLabel}
                  </span>
                  {!row.leadIsVacant ? (
                    <button
                      type="button"
                      data-testid="clickable-person-name"
                      onClick={() =>
                        onOpenRpgModal({ entityType: 'STAFF', entityId: row.leadEntityId })
                      }
                      className="text-left text-[11px] font-semibold text-white hover:text-emerald-300 truncate cursor-pointer"
                      title={`${row.displayLabel} · Lead: ${row.leadName} · Dept OVR ${row.deptOvr}`}
                    >
                      {row.displayLabel}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-rose-300 truncate">
                      {row.displayLabel}
                    </span>
                  )}
                </div>
                <div className="text-[9px] font-mono text-slate-500 pl-10 truncate tabular-nums">
                  {row.leadIsVacant ? 'Vacant Lead' : extractDisplaySurname(row.leadName)} · OVR {row.deptOvr}
                </div>
              </div>
              <span className={`font-mono text-[11px] font-black tabular-nums shrink-0 ${rankColor}`}>
                {row.rankOrdinal}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );

  // Reusable Org Board Card
  const renderOrgBoardCard = (row: UnifiedStaffRow) => {
    if (row.isVacant) {
      return (
        <div
          key={row.rowKey}
          data-testid={`vacant-seat-card-${row.entityId}`}
          className="rounded-xl bg-rose-950/25 border border-dashed border-rose-500/60 p-3 flex flex-col justify-between gap-2 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-black uppercase ${getRoleBadgeTone(
                row.roleBadge
              )}`}
            >
              {row.roleBadge}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/45 text-rose-300 font-mono text-[9px] font-bold">
              VACANT
            </span>
          </div>
          <div>
            <div className="text-xs font-bold text-rose-200 truncate">{row.roleTitle}</div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Open leadership chair
            </div>
          </div>
          <button
            type="button"
            data-testid={`org-card-hire-${row.entityId}`}
            onClick={() => handleInspectRow(row)}
            className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[10px] font-extrabold transition cursor-pointer flex items-center justify-center gap-1"
          >
            <UserPlus className="w-3 h-3" />
            <span>Hire</span>
          </button>
        </div>
      );
    }

    return (
      <div
        key={row.rowKey}
        data-testid={`org-board-card-${row.entityId}`}
        className="rounded-xl bg-[#0b101b] border border-[#1f2b3e] hover:border-cyan-500/50 p-2.5 flex flex-col justify-between gap-2 transition min-w-0"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="shrink-0">
            <NoirPortraitCard
              personId={`${state.userTeamId}_${row.entityId}_${row.name}`}
              name={row.name}
              roleLabel={row.roleTitle}
              entityType="STAFF"
              age={row.age}
              teamColor={userTeam.color || '#10b981'}
              teamAbbr={userTeam.abbr}
              size="xs"
              hideBottomStamp
            />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center justify-between gap-1">
              <span
                className={`px-1.5 py-0.2 rounded border font-mono text-[9px] font-black uppercase shrink-0 ${getRoleBadgeTone(
                  row.roleBadge
                )}`}
              >
                {row.roleBadge}
              </span>
              <span
                data-staff-cohesion-badge="true"
                className={`px-1.5 py-0.2 rounded-full border font-mono text-[9px] font-black tabular-nums shrink-0 ${getOvrCircleTone(
                  row.ovr
                )}`}
              >
                {row.ovr} · {row.grade}
              </span>
            </div>
            <div className="text-xs font-bold text-white truncate" title={row.name}>
              {row.name}
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate">
              Fit {row.schemeFitPct}% · {fmtM(row.salaryM)} · {row.yearsLeft}y
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-800/80">
          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              data-testid={`org-action-inspect-${row.entityId}`}
              onClick={() => handleInspectRow(row)}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-cyan-500 text-slate-200 hover:text-[#060911] font-mono text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
            >
              Inspect
            </button>
            <button
              type="button"
              data-testid={`org-action-extend-${row.entityId}`}
              onClick={() => handleExtendRow(row)}
              className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/35 font-mono text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
            >
              Extend
            </button>
            {row.promotableTarget && (
              <button
                type="button"
                data-testid={`org-action-promote-${row.entityId}`}
                onClick={() => handlePromoteRow(row)}
                className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/35 font-mono text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
              >
                Promote
              </button>
            )}
          </div>
          <button
            type="button"
            data-testid={`org-action-fire-${row.entityId}`}
            onClick={() => handleFireRow(row)}
            className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/35 font-mono text-[10px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            Fire
          </button>
        </div>
      </div>
    );
  };

  return (
    <div data-testid="hybrid-staff-org-workspace" className="space-y-3.5">
      {/* ====================================================================
          ROW 1: SINGLE-ROW GROUPED STAFF FILTER PILL BAR & ORG BOARD TOGGLE
          ==================================================================== */}
      <div
        data-testid="staff-grouped-unit-filter-bar"
        className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2 flex items-center justify-between gap-1.5 flex-nowrap overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          {/* ALL 37 */}
          <button
            type="button"
            data-testid="staff-filter-all"
            onClick={() => {
              setChipFilter('ALL');
              setStatusFilter('ALL');
            }}
            className={`px-2 py-1 rounded-lg font-mono text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              chipFilter === 'ALL' && statusFilter === 'ALL'
                ? 'bg-emerald-500 text-[#060911]'
                : 'bg-[#0b101b] text-slate-300 hover:text-white border border-[#1f2b3e]'
            }`}
          >
            ALL {headerMetrics.totalSeats}
          </button>

          {/* C-SUITE GROUP */}
          <div className="flex items-center gap-0.5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-1 py-0.5 shrink-0">
            <span className="text-[9px] font-mono font-extrabold text-amber-400 uppercase px-1">
              C-SUITE
            </span>
            {(
              [
                { id: 'CSUITE_ALL', label: 'All' },
                { id: 'CEO', label: 'CEO' },
                { id: 'PRES', label: 'PRES' },
                { id: 'GM', label: 'GM' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`staff-filter-${c.id.toLowerCase()}`}
                onClick={() => setChipFilter(c.id)}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                  chipFilter === c.id
                    ? 'bg-amber-400 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* COACHES GROUP */}
          <div className="flex items-center gap-0.5 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-1 py-0.5 shrink-0">
            <span className="text-[9px] font-mono font-extrabold text-emerald-400 uppercase px-1">
              COACHES
            </span>
            {(
              [
                { id: 'COACHES_ALL', label: 'All' },
                { id: 'HC', label: 'HC' },
                { id: 'OC', label: 'OC' },
                { id: 'DC', label: 'DC' },
                { id: 'STC', label: 'STC' },
                { id: 'POS', label: 'POS' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`staff-filter-${c.id.toLowerCase()}`}
                onClick={() => setChipFilter(c.id)}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                  chipFilter === c.id
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* MED / SCOUT */}
          <button
            type="button"
            data-testid="staff-filter-med_scout"
            onClick={() => setChipFilter('MED_SCOUT')}
            className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              chipFilter === 'MED_SCOUT'
                ? 'bg-indigo-500 border-indigo-400 text-white'
                : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:text-white'
            }`}
          >
            MED / SCOUT
          </button>

          {/* STATUS QUICK PILLS */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="staff-filter-expiring"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'EXPIRING' ? 'ALL' : 'EXPIRING'))
              }
              className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                statusFilter === 'EXPIRING'
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400 hover:text-white'
              }`}
            >
              Expiring ({expiringCount})
            </button>
            <button
              type="button"
              data-testid="staff-filter-poach_risk"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'POACH_RISK' ? 'ALL' : 'POACH_RISK'))
              }
              title={
                poachWindowOpen
                  ? 'Assistants drawing active rival interview requests'
                  : 'Offseason Poach Buzz · Anti-tampering blocks rival interview requests until Postseason/Offseason'
              }
              className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                statusFilter === 'POACH_RISK'
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400 hover:text-white'
              }`}
            >
              Poach Risk ({headerMetrics.poachRiskCount})
            </button>
          </div>
        </div>

        {/* FAR RIGHT: 1-CLICK ORG BOARD / TABLE VIEW TOGGLE */}
        <button
          type="button"
          data-testid="staff-toggle-org-board-btn"
          onClick={() =>
            setViewMode((prev) => (prev === 'TABLE_VIEW' ? 'ORG_BOARD' : 'TABLE_VIEW'))
          }
          className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-extrabold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
            viewMode === 'ORG_BOARD'
              ? 'bg-cyan-500 border-cyan-400 text-[#060911] shadow'
              : 'bg-slate-900 hover:bg-slate-800 border-cyan-500/45 text-cyan-300'
          }`}
        >
          {viewMode === 'ORG_BOARD' ? (
            <>
              <Table2 className="w-3.5 h-3.5 shrink-0" />
              <span>Table View</span>
            </>
          ) : (
            <>
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>Org Board</span>
            </>
          )}
        </button>
      </div>

      {/* ====================================================================
          COMPACT ACTIVE CRISIS / POACH DEFENSE STRIP (ONLY WHEN ACTIVE)
          ==================================================================== */}
      {ceoOrGmVacant && (
        <div
          data-testid="turf-war-vacant-paused-banner"
          className="bg-amber-950/35 border border-amber-500/50 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-200"
        >
          <span>
            Boardroom Turf Wars paused while a C-Suite leadership seat is open — hire a replacement to restore full executive ops.
          </span>
          <button
            type="button"
            onClick={onOpenHiringMarket}
            className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
          >
            Hiring Market
          </button>
        </div>
      )}

      {activeTurfWar && onResolveCSuiteTurfWar && (
        <div
          data-testid="staff-active-turf-war-strip"
          className="bg-amber-950/30 border border-amber-500/50 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
        >
          <div className="min-w-0 flex-1">
            <div className="text-amber-300 font-bold">
              Boardroom Clash: {activeTurfWar.title}
            </div>
            <div className="text-slate-300 text-[11px] mt-0.5">{activeTurfWar.description}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onResolveCSuiteTurfWar('SIDE_CSUITE')}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-[#060911] border border-amber-500/45 font-bold cursor-pointer whitespace-nowrap"
            >
              Back C-Suite
            </button>
            <button
              type="button"
              onClick={() => onResolveCSuiteTurfWar('BROKER_COMPROMISE')}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-[#060911] border border-cyan-500/45 font-bold cursor-pointer whitespace-nowrap"
            >
              Compromise
            </button>
            <button
              type="button"
              onClick={() => onResolveCSuiteTurfWar('SIDE_FOOTBALL_OPS')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-[#060911] border border-emerald-500/45 font-bold cursor-pointer whitespace-nowrap"
            >
              Back Football
            </button>
          </div>
        </div>
      )}

      {activeCSuitePoach && (
        <div
          data-testid="csuite-poach-defense-banner"
          className="bg-rose-950/35 border border-rose-500/60 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-rose-200">
              <strong>Poach Alert:</strong> {activeCSuitePoach.suitorName} offered{' '}
              <strong>{activeCSuitePoach.executiveName}</strong> {fmtM(activeCSuitePoach.offeredSalaryM)}/yr.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onResolveCSuitePoachOffer('MATCH_EXTENSION')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
            >
              Match Raise
            </button>
            <button
              type="button"
              onClick={() => onResolveCSuitePoachOffer('LET_WALK')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white border border-slate-700 font-bold cursor-pointer whitespace-nowrap"
            >
              Let Walk
            </button>
          </div>
        </div>
      )}

      {activeCoachingPoach && (
        <div
          data-testid="coaching-carousel-poach-card"
          className="bg-rose-950/35 border border-rose-500/60 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="text-rose-200">
              <strong>Coaching Poach:</strong> {activeCoachingPoach.suitorTeamName} wants{' '}
              <strong>{activeCoachingPoach.targetStaffName}</strong> ({activeCoachingPoach.targetStaffCurrentRole}).
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onResolveCoachingPoachEvent('PROMOTE_AND_MATCH')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
            >
              Match Offer
            </button>
            <button
              type="button"
              onClick={() => onResolveCoachingPoachEvent('BLOCK_LATERAL')}
              className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
            >
              Block
            </button>
            <button
              type="button"
              onClick={() => onResolveCoachingPoachEvent('GRANT_PERMISSION_JC2A')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white border border-slate-700 font-bold cursor-pointer whitespace-nowrap"
            >
              Release
            </button>
          </div>
        </div>
      )}

      {activeUnderlyingPoaches.length > 0 && (
        <div
          data-testid="underlying-poach-defense-list"
          className="space-y-1.5"
        >
          {activeUnderlyingPoaches.slice(0, 2).map((al) => (
            <div
              key={al.id}
              className="bg-amber-950/30 border border-amber-500/50 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
            >
              <span className="text-amber-200">
                <strong>Poach Threat:</strong> {al.suitorTeamName} requested interview with{' '}
                <strong>{al.targetStaffName}</strong> ({al.targetStaffRole}).
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onResolveUnderlyingStaffPoachAlert(al.id, 'COUNTER_TITLE_BONUS')}
                  className="px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
                >
                  Match Raise
                </button>
                <button
                  type="button"
                  onClick={() => onResolveUnderlyingStaffPoachAlert(al.id, 'PROMOTE_INTERNALLY')}
                  className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-500/45 font-bold cursor-pointer whitespace-nowrap"
                >
                  Promote
                </button>
                <button
                  type="button"
                  onClick={() => onResolveUnderlyingStaffPoachAlert(al.id, 'BLESS_AND_AUTO_PROMOTE')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white font-bold cursor-pointer whitespace-nowrap"
                >
                  Release
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ====================================================================
          VIEW A: VISUAL ORG BOARD (MIRRORING ROSTER FORMATION BOARD)
          ==================================================================== */}
      {viewMode === 'ORG_BOARD' ? (
        <div data-testid="staff-org-board-view" className="space-y-4">
          {/* TIER 1: EXECUTIVE C-SUITE */}
          <section className="bg-[#111827] border border-amber-500/35 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-mono font-black uppercase tracking-wider text-amber-300">
                  Tier 1 · Executive C-Suite &amp; Front Office
                </h4>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Owner Direct Reports
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {allRows
                .filter((r) => r.deptGroup === 'C_SUITE')
                .map((r) => renderOrgBoardCard(r))}
              {/* Chief of Staff Card */}
              <div
                data-testid="org-board-card-chief_of_staff"
                className="rounded-xl bg-[#0b101b] border border-amber-500/30 p-2.5 flex flex-col justify-between gap-2 min-w-0"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="shrink-0">
                    <NoirPortraitCard
                      personId={`cos_${state.executiveAssistant?.personaId || 'chief_of_staff'}`}
                      name={state.executiveAssistant?.name || 'Chief of Staff'}
                      roleLabel="Chief of Staff"
                      entityType="STAFF"
                      age={37}
                      teamColor={userTeam.color || '#10b981'}
                      teamAbbr={userTeam.abbr}
                      size="xs"
                      hideBottomStamp
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="px-1.5 py-0.2 rounded border font-mono text-[9px] font-black uppercase bg-amber-500/20 text-amber-300 border-amber-500/45">
                        COS
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full border font-mono text-[9px] font-black bg-emerald-500/20 border-emerald-400 text-emerald-300">
                        ACTIVE
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white truncate">
                      {state.executiveAssistant?.name || 'Chief of Staff'}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      Executive Triage &amp; Delegation
                    </div>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-800/80 text-[10px] font-mono text-amber-300/90">
                  Direct Owner Desk Support
                </div>
              </div>
            </div>
          </section>

          {/* Visual Hierarchy Connector */}
          <div className="flex justify-center -my-2">
            <div className="w-0.5 h-4 bg-cyan-500/50 rounded-full" />
          </div>

          {/* TIER 2: HEAD COACH & COORDINATORS */}
          <section className="bg-[#111827] border border-cyan-500/35 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-cyan-400" />
                <h4 className="text-xs font-mono font-black uppercase tracking-wider text-cyan-300">
                  Tier 2 · Head Coach &amp; Coordinators
                </h4>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Football Operations Command
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
              {allRows
                .filter((r) => r.deptGroup === 'COORDINATORS')
                .map((r) => renderOrgBoardCard(r))}
            </div>
          </section>

          {/* Visual Hierarchy Connector */}
          <div className="flex justify-center -my-2">
            <div className="w-0.5 h-4 bg-emerald-500/50 rounded-full" />
          </div>

          {/* TIER 3: POSITION COACHES, MEDICAL & SCOUTING (3-COLUMN SUB-GRID) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
            {(
              [
                {
                  key: 'OFFENSIVE_STAFF' as const,
                  title: 'Offensive Staff',
                  tone: 'border-emerald-500/35',
                  titleCls: 'text-emerald-400',
                },
                {
                  key: 'DEFENSIVE_STAFF' as const,
                  title: 'Defensive & ST Staff',
                  tone: 'border-sky-500/35',
                  titleCls: 'text-sky-400',
                },
                {
                  key: 'MEDICAL_SCOUTING' as const,
                  title: 'Medical & Scouting',
                  tone: 'border-indigo-500/35',
                  titleCls: 'text-indigo-300',
                },
              ] as const
            ).map((col) => {
              const colRows = filteredRows.filter((r) => r.deptGroup === col.key);
              const displayRows =
                colRows.length > 0
                  ? colRows
                  : allRows.filter((r) => r.deptGroup === col.key);
              return (
                <div
                  key={col.key}
                  className={`bg-[#111827] border ${col.tone} rounded-xl p-3 space-y-2.5`}
                >
                  <div className="flex items-center justify-between border-b border-[#1f2b3e] pb-2">
                    <h5 className={`text-xs font-mono font-black uppercase ${col.titleCls}`}>
                      {col.title}
                    </h5>
                    <span className="text-[10px] font-mono text-slate-400">
                      {displayRows.length} Seats
                    </span>
                  </div>
                  <div className="space-y-2">
                    {displayRows.map((r) => renderOrgBoardCard(r))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Utility Row Below Org Board (Authority + Department Rankings) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-4">{renderHiringAuthorityCard()}</div>
            <div className="lg:col-span-8">{renderDepartmentRankingsCard()}</div>
          </div>
        </div>
      ) : (
        /* ====================================================================
           VIEW B: UNIFIED TABLE VIEW (MIRRORING ROSTER DEPTH CHART WORKSPACE)
           ==================================================================== */
        <>
          {/* ROW 2: TOP LEADERSHIP PORTRAIT STRIP + STAFF VITALS TILE */}
          <div
            data-testid="staff-core-7-leadership-strip"
            className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-black uppercase ${
                    stripMode === 'LEADERSHIP'
                      ? 'bg-emerald-500/20 border border-emerald-500/45 text-emerald-300'
                      : 'bg-sky-500/20 border border-sky-500/45 text-sky-300'
                  }`}
                >
                  {stripMode === 'LEADERSHIP' ? 'Core Leadership' : 'Position Coaches'}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Click any portrait to open full Dossier, Contract &amp; RPG Hub
                </span>
              </div>

              <div className="flex items-center gap-1 bg-[#0b101b] p-0.5 rounded-lg border border-[#1f2b3e] font-mono text-[10px]">
                <button
                  type="button"
                  data-testid="staff-strip-toggle-leadership"
                  onClick={() => setStripMode('LEADERSHIP')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                    stripMode === 'LEADERSHIP'
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Leadership
                </button>
                <button
                  type="button"
                  data-testid="staff-strip-toggle-pos_coaches"
                  onClick={() => setStripMode('POSITION_COACHES')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                    stripMode === 'POSITION_COACHES'
                      ? 'bg-sky-500 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Position Coaches
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5 items-stretch">
              {stripCards.map((entry) => {
                const surname = entry.isVacant
                  ? 'Vacant'
                  : extractDisplaySurname(entry.name);
                return (
                  <button
                    key={entry.rowKey}
                    type="button"
                    data-testid={`staff-strip-card-${entry.rowKey}`}
                    onClick={() => handleInspectRow(entry)}
                    title={
                      entry.isVacant
                        ? `Hire ${entry.roleTitle}`
                        : `${entry.name} (${entry.roleTitle}) · ${entry.ovr} OVR (${entry.grade})`
                    }
                    className={`rounded-lg border p-1.5 flex flex-col items-center justify-between gap-1 text-center transition cursor-pointer min-w-0 ${
                      entry.isVacant
                        ? 'bg-rose-950/30 border-rose-500/55 hover:border-rose-400'
                        : 'bg-[#0b101b] hover:bg-[#162033] border-[#1f2b3e] hover:border-emerald-500/50'
                    }`}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-black leading-none ${getRoleBadgeTone(
                        entry.roleBadge
                      )}`}
                    >
                      {entry.roleBadge}
                    </span>

                    <NoirPortraitCard
                      personId={`${state.userTeamId}_${entry.entityId}_${entry.name}`}
                      name={entry.isVacant ? 'Vacant Seat' : entry.name}
                      roleLabel={entry.roleTitle}
                      entityType="STAFF"
                      age={entry.age}
                      teamColor={entry.isVacant ? '#f43f5e' : userTeam.color || '#10b981'}
                      teamAbbr={userTeam.abbr}
                      size="sm"
                      hideBottomStamp
                      className="!w-14 !h-16"
                    />

                    <div className="text-[10px] font-bold text-white truncate w-full leading-tight">
                      {surname}
                    </div>

                    <div
                      data-staff-cohesion-badge="true"
                      className={`px-1.5 py-0.5 rounded-full border font-mono text-[9px] font-black tabular-nums leading-none whitespace-nowrap ${
                        entry.isVacant
                          ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                          : getOvrCircleTone(entry.ovr)
                      }`}
                    >
                      {entry.isVacant ? 'OPEN' : `${entry.ovr} · ${entry.grade}`}
                    </div>
                  </button>
                );
              })}

              {/* 10th Tile: Compact STAFF VITALS Summary Box */}
              <div
                data-testid="staff-vitals-summary-tile"
                className="rounded-lg bg-slate-950 border border-emerald-500/40 p-2 flex flex-col justify-between text-center font-mono"
              >
                <div className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                  STAFF VITALS
                </div>
                <div>
                  <div className="text-[9px] text-slate-400">STAFF OVR</div>
                  <div
                    data-testid="staff-vitals-ovr"
                    className="text-sm font-black text-white tabular-nums leading-tight"
                  >
                    {headerMetrics.overallStaffOvr}
                  </div>
                </div>
                <div className="space-y-0.5 text-[10px] tabular-nums">
                  <div className="text-cyan-300 font-bold">
                    Align {headerMetrics.alignmentPct}%
                  </div>
                  <div className="text-slate-300 font-semibold">
                    {fmtM(headerMetrics.totalOpExM)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: 2-COLUMN SPLIT WORKSPACE (~75% LEFT TABLE | ~25% STICKY RIGHT RAIL) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT COLUMN (~75%): GROUPED ACTIVE FRONT OFFICE & COACHING STAFF TABLE */}
            <div
              data-testid="hybrid-staff-directory-table-card"
              className="lg:col-span-9 bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-2 text-white font-bold">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Active Front Office &amp; Coaching Staff</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Click any staff row for Dossier, Contract, Extension, Promotion &amp; RPG
                </span>
              </div>

              <div className="w-full overflow-x-hidden">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-[#0b101b] border-b border-[#1f2b3e] text-[10px] font-mono uppercase text-slate-400">
                      <th className="py-2 pl-3 pr-1 w-[68px]">Role</th>
                      <th className="py-2 px-2 w-[30%]">Staff Member</th>
                      <th className="py-2 px-1 w-[40px] text-center">Age</th>
                      <th className="py-2 px-1 w-[68px] text-center">OVR / POT</th>
                      <th className="py-2 px-2 w-[23%]">Archetype &amp; Fit</th>
                      <th className="py-2 px-1 w-[68px] text-center">ALN / EGO</th>
                      <th className="py-2 pl-1 pr-3 w-[158px] text-right">Contract</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2b3e]/80 text-xs">
                    {groupedTableRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400 font-mono">
                          No staff match the active department or status filter.
                        </td>
                      </tr>
                    ) : (
                      groupedTableRows.map((group) => (
                        <React.Fragment key={group.key}>
                          <tr className="bg-slate-950/90 border-y border-slate-800">
                            <td
                              colSpan={7}
                              className={`py-1.5 px-3 text-[10px] font-mono font-black uppercase tracking-wider ${group.accentCls}`}
                            >
                              {group.label} ({group.rows.length})
                            </td>
                          </tr>
                          {group.rows.map((row) => {
                            if (row.isVacant) {
                              return (
                                <tr
                                  key={row.rowKey}
                                  data-testid={`vacant-seat-card-${row.entityId}`}
                                  className="bg-rose-950/15 hover:bg-rose-950/30 transition-colors"
                                >
                                  <td className="py-2 pl-3 pr-1 align-middle">
                                    <span
                                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-black ${getRoleBadgeTone(
                                        row.roleBadge
                                      )}`}
                                    >
                                      {row.roleBadge}
                                    </span>
                                  </td>
                                  <td colSpan={5} className="py-2 px-2 align-middle">
                                    <div className="flex items-center gap-2">
                                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/45 text-rose-300 font-mono text-[10px] font-bold">
                                        VACANT SEAT
                                      </span>
                                      <span className="font-bold text-rose-200 truncate">
                                        {row.roleTitle}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-2 pl-1 pr-3 text-right align-middle">
                                    <button
                                      type="button"
                                      data-testid={`staff-table-hire-${row.entityId}`}
                                      onClick={() => handleInspectRow(row)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap"
                                    >
                                      Hire
                                    </button>
                                  </td>
                                </tr>
                              );
                            }

                            return (
                              <tr
                                key={row.rowKey}
                                data-testid={`hybrid-staff-row-${row.entityId}`}
                                onClick={() => handleInspectRow(row)}
                                className="hover:bg-[#162033]/85 transition-colors cursor-pointer group"
                              >
                                <td className="py-2 pl-3 pr-1 align-middle">
                                  <div className="flex items-center gap-1">
                                    <span
                                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-black ${getRoleBadgeTone(
                                        row.roleBadge
                                      )}`}
                                    >
                                      {row.roleBadge}
                                    </span>
                                    {row.promotableTarget && (
                                      <button
                                        type="button"
                                        title={`Promote ${row.name}`}
                                        data-testid={`staff-table-promote-${row.entityId}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handlePromoteRow(row);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-[#060911] transition cursor-pointer"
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
                                        personId={`${state.userTeamId}_${row.entityId}_${row.name}`}
                                        name={row.name}
                                        roleLabel={row.roleTitle}
                                        entityType="STAFF"
                                        age={row.age}
                                        teamColor={userTeam.color || '#10b981'}
                                        teamAbbr={userTeam.abbr}
                                        size="xs"
                                        hideBottomStamp
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="font-bold text-white group-hover:text-emerald-300 truncate">
                                        {row.name}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-400 truncate">
                                        {row.roleTitle} · {row.almaMater}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-2 px-1 text-center font-mono text-slate-300 tabular-nums align-middle">
                                  {row.age}
                                </td>

                                <td className="py-2 px-1 text-center font-mono tabular-nums align-middle">
                                  <div
                                    data-staff-cohesion-badge="true"
                                    className="inline-flex flex-col items-center leading-tight px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e]"
                                  >
                                    <span className="text-xs font-black text-emerald-400">
                                      {row.ovr}
                                    </span>
                                    <span className="text-[9px] text-sky-300 font-bold">
                                      POT {row.pot}
                                    </span>
                                  </div>
                                </td>

                                <td className="py-2 px-2 align-middle">
                                  <div className="text-[11px] font-semibold text-slate-200 truncate">
                                    {row.archetype}
                                  </div>
                                  <div
                                    className={`text-[10px] font-mono font-bold truncate ${
                                      row.schemeFitTier === 'IDEAL'
                                        ? 'text-emerald-400'
                                        : row.schemeFitTier === 'SOLID'
                                        ? 'text-sky-300'
                                        : 'text-amber-300'
                                    }`}
                                  >
                                    {row.personality} · Fit {row.schemeFitPct}%
                                  </div>
                                </td>

                                <td className="py-2 px-1 text-center font-mono text-[11px] tabular-nums align-middle">
                                  <span
                                    className={
                                      row.alignmentPct >= 75
                                        ? 'text-emerald-300 font-bold'
                                        : row.alignmentPct >= 55
                                        ? 'text-amber-300 font-bold'
                                        : 'text-rose-400 font-bold'
                                    }
                                  >
                                    {row.alignmentPct}
                                  </span>
                                  <span className="text-slate-600">/</span>
                                  <span
                                    className={
                                      row.egoScore >= 82
                                        ? 'text-rose-400 font-bold'
                                        : 'text-slate-300'
                                    }
                                  >
                                    {row.egoScore}
                                  </span>
                                </td>

                                <td className="py-2 pl-1 pr-3 text-right font-mono text-[10px] align-middle">
                                  <div className="flex flex-col items-end gap-1">
                                    <div className="flex items-center gap-1 flex-nowrap">
                                      {row.isPoachRisk && (
                                        <span className="px-1.5 py-0.2 rounded bg-rose-500/20 border border-rose-500/45 text-rose-300 font-bold whitespace-nowrap">
                                          Poach
                                        </span>
                                      )}
                                      {row.isExpiring ? (
                                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/45 text-amber-300 font-bold whitespace-nowrap">
                                          Expiring
                                        </span>
                                      ) : (
                                        <span className="text-slate-300 font-semibold tabular-nums whitespace-nowrap">
                                          {fmtM(row.salaryM)} · {row.yearsLeft}y
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className="flex items-center gap-1"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        data-testid={`staff-table-extend-${row.entityId}`}
                                        onClick={() => handleExtendRow(row)}
                                        className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/35 font-bold cursor-pointer transition whitespace-nowrap"
                                      >
                                        Extend
                                      </button>
                                      <button
                                        type="button"
                                        data-testid={`staff-table-fire-${row.entityId}`}
                                        onClick={() => handleFireRow(row)}
                                        className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/35 font-bold cursor-pointer transition whitespace-nowrap"
                                      >
                                        Fire
                                      </button>
                                    </div>
                                  </div>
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

            {/* RIGHT COLUMN (~25%): STICKY RAIL WITH HIRING AUTHORITY + 32-TEAM DEPT RANKINGS */}
            <aside className="lg:col-span-3 lg:sticky lg:top-4 space-y-3">
              {renderHiringAuthorityCard()}
              {renderDepartmentRankingsCard()}
            </aside>
          </div>
        </>
      )}

      {bottomExtrasNode}
    </div>
  );
};
