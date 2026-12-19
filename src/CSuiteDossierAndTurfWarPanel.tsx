import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  FileText,
  Landmark,
  MessageSquare,
  Scale,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CSuiteAgendaTaskId,
  CSuiteExecutive,
  ExecutiveAssistantPersonaId,
  FreeAgentStaffCandidate,
  LeagueState,
  PodiumSpeakerId,
  RpgNpcTarget,
  StaffRoleId,
  WeeklyPrepDayId,
} from './types';
import {
  buildInitialCSuiteState,
  CSUITE_AGENDA_CATALOG,
  evaluateCSuiteExecutiveDossier,
  isStaffPoachingCarouselWindowOpen,
  isStaffSeatNameVacant,
} from './engine';
import { buildStaffCohesionMatrixReport } from './executiveDossier64Engine';
import { NoirPortraitCard } from './NoirSvgStudio';
import { ExecutiveAssistantPersonaSelectorCard } from './ExecutiveAssistantPanel';
import { ModalPortal } from './ModalPortal';

export interface CSuiteDossierAndTurfWarPanelProps {
  state: LeagueState;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onHireOrReplaceCSuite: (candidate: CSuiteExecutive) => void;
  onExtendCSuite: (role: 'ceo' | 'team_president') => void;
  onFireCSuiteWithParachute: (role: 'ceo' | 'team_president') => void;
  onChangeCSuiteAgendaDay: (day: WeeklyPrepDayId, task: CSuiteAgendaTaskId) => void;
  onAutoDelegateCSuiteAgenda: () => void;
  onResolveCSuiteTurfWar: (
    resolution: 'SIDE_CSUITE' | 'SIDE_FOOTBALL_OPS' | 'BROKER_COMPROMISE'
  ) => void;
  onTriggerCSuiteTurfWar?: (
    type: 'ESCROW_SIGNING_CLASH' | 'MEGA_CONCERT_TURF_CLASH'
  ) => void;
  onResolveCSuitePoachOffer: (decision: 'MATCH_EXTENSION' | 'LET_WALK') => void;
  onDelegatePodiumToCSuite?: (speaker: PodiumSpeakerId) => void;
  onSelectAssistantPersona?: (personaId: ExecutiveAssistantPersonaId) => void;
  onHireFreeAgentStaff?: (
    cand: FreeAgentStaffCandidate,
    targetSlotOverride?: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onPromoteStaffInternally?: (staffId: StaffRoleId, targetRoleId?: StaffRoleId) => void;
  onOpenStaffMarketplaceForRole?: (roleFilter: string) => void;
  leftMandatesNode?: React.ReactNode;
}

export const CSuiteDossierAndTurfWarPanel: React.FC<
  CSuiteDossierAndTurfWarPanelProps
> = ({
  state,
  onOpenRpgModal,
  onHireOrReplaceCSuite,
  onExtendCSuite,
  onFireCSuiteWithParachute,
  onChangeCSuiteAgendaDay,
  onAutoDelegateCSuiteAgenda,
  onResolveCSuiteTurfWar,
  onResolveCSuitePoachOffer,
  onDelegatePodiumToCSuite,
  onSelectAssistantPersona,
  onHireFreeAgentStaff,
  onPromoteStaffInternally,
  onOpenStaffMarketplaceForRole,
  leftMandatesNode,
}) => {
  const [candidateFilter, setCandidateFilter] = useState<
    'ALL' | 'ceo' | 'team_president'
  >('ALL');
  const [rightPaneMode, setRightPaneMode] = useState<'TURF_WAR' | 'HIRE_CSUITE'>('TURF_WAR');
  const [agendaExpanded, setAgendaExpanded] = useState(false);
  const [weeklyDossierModalOpen, setWeeklyDossierModalOpen] = useState(false);

  const cohesionReport = useMemo(() => buildStaffCohesionMatrixReport(state), [state]);
  const ceoCohesionRow = cohesionReport.rows.find((r) => r.entityId === 'ceo');
  const presCohesionRow = cohesionReport.rows.find((r) => r.entityId === 'team_president');

  const cSuite = state.cSuite || buildInitialCSuiteState();
  const { ceo, president } = cSuite;
  const ceoVacant = isStaffSeatNameVacant(ceo.name, ceo.yearsRemaining, ceo.isVacant);
  const presVacant = isStaffSeatNameVacant(president.name, president.yearsRemaining, president.isVacant);
  const gmStaff = (state.staff || []).find((s) => s.id === 'gm');
  const hcStaff = (state.staff || []).find((s) => s.id === 'hc');
  const gmVacant = !gmStaff || isStaffSeatNameVacant(gmStaff.name, gmStaff.years, gmStaff.isVacant);
  const hcVacant = !hcStaff || isStaffSeatNameVacant(hcStaff.name, hcStaff.years, hcStaff.isVacant);

  const faPool = (state.staffMarketplace?.freeAgentPool || []).filter((c) => !c.hiredByTeamId);
  const topCeoFa = faPool
    .filter((c) => c.roleId === 'ceo' || c.category === 'C_SUITE')
    .sort((a, b) => (a.roleId === 'ceo' ? -1 : 0) - (b.roleId === 'ceo' ? -1 : 0) || b.rating - a.rating)
    .slice(0, 2);
  const topPresFa = faPool
    .filter((c) => c.roleId === 'team_president' || c.category === 'C_SUITE')
    .sort((a, b) => (a.roleId === 'team_president' ? -1 : 0) - (b.roleId === 'team_president' ? -1 : 0) || b.rating - a.rating)
    .slice(0, 2);
  const topGmFa = faPool
    .filter((c) => c.roleId === 'gm' || c.category === 'FRONT_OFFICE')
    .sort((a, b) => (a.roleId === 'gm' ? -1 : 0) - (b.roleId === 'gm' ? -1 : 0) || b.rating - a.rating)
    .slice(0, 2);
  const fallbackCeoCands = (cSuite.candidatePool || [])
    .filter((c) => c.id === 'ceo' && !isStaffSeatNameVacant(c.name, c.yearsRemaining, c.isVacant))
    .slice(0, 2);
  const fallbackPresCands = (cSuite.candidatePool || [])
    .filter((c) => c.id === 'team_president' && !isStaffSeatNameVacant(c.name, c.yearsRemaining, c.isVacant))
    .slice(0, 2);
  const gmInternalSuccessor = (state.staff || []).find(
    (s) => (s.id === 'scout' || s.id === 'dir_research_ops') && !isStaffSeatNameVacant(s.name, s.years, s.isVacant)
  );

  const vacantLeadershipRoles: string[] = [];
  if (ceoVacant) vacantLeadershipRoles.push('CEO');
  if (presVacant) vacantLeadershipRoles.push('Team President');
  if (gmVacant) vacantLeadershipRoles.push('GM');
  if (hcVacant) vacantLeadershipRoles.push('Head Coach');

  const dossier = evaluateCSuiteExecutiveDossier(state);
  const days: { id: WeeklyPrepDayId; label: string }[] = [
    { id: 'MON', label: 'Monday' },
    { id: 'TUE', label: 'Tuesday' },
    { id: 'WED', label: 'Wednesday' },
    { id: 'THU', label: 'Thursday' },
    { id: 'FRI', label: 'Friday' },
  ];

  const filteredCandidates = (cSuite.candidatePool || []).filter(
    (cand) =>
      !isStaffSeatNameVacant(cand.name, cand.yearsRemaining, cand.isVacant) &&
      (candidateFilter === 'ALL' ? true : cand.id === candidateFilter)
  );

  const alignmentColor =
    cSuite.corporateToFootballAlignment >= 75
      ? 'text-emerald-400'
      : cSuite.corporateToFootballAlignment >= 55
      ? 'text-amber-400'
      : 'text-rose-400';

  const alignmentBarColor =
    cSuite.corporateToFootballAlignment >= 75
      ? 'bg-emerald-500'
      : cSuite.corporateToFootballAlignment >= 55
      ? 'bg-amber-500'
      : 'bg-rose-500';

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  return (
    <div
      data-testid="executives-3col-command-center"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
    >
      {/* LEFT COLUMN: Franchise Posture & Binding Mandates */}
      {leftMandatesNode && <div className="lg:col-span-4 space-y-3">{leftMandatesNode}</div>}

      {/* CENTER COLUMN: C-Suite Command (CEO & President Cards + Compact Mon-Fri Agenda + Weekly Dossier Modal Trigger) */}
      <div className={`${leftMandatesNode ? 'lg:col-span-4' : 'lg:col-span-6'} space-y-3`}>
      <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
        <div className="space-y-2.5 pb-3 border-b border-[#1f2b3e]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-sm font-bold text-white">C-Suite Command</h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold">
              Liquid Cash ${state.liquidCash.toFixed(1)}M · Cap-Exempt
            </span>
          </div>

          {/* Corporate-to-Football Ops Alignment Score */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-300 font-bold">
                C-Suite ↔ Football Ops Alignment
              </span>
              <span className={`font-bold ${alignmentColor}`}>
                {cSuite.corporateToFootballAlignment}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${cSuite.corporateToFootballAlignment}%` }}
                className={`h-full transition-all ${alignmentBarColor}`}
              />
            </div>
          </div>

          {/* Crisp Button to Open the 4-Pillar Weekly Executive Dossier Modal */}
          <button
            type="button"
            data-testid="open-weekly-executive-dossier-modal-btn"
            onClick={() => setWeeklyDossierModalOpen(true)}
            className="w-full px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-200 font-mono text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Open Weekly Executive Dossier</span>
            </span>
            <span className="text-[10px] text-emerald-300 whitespace-nowrap">
              ${dossier.pillarA.forbesValuationB.toFixed(2)}B · {dossier.pillarA.escrowStatus} →
            </span>
          </button>
        </div>

        {/* 1. CEO & TEAM PRESIDENT EXECUTIVE CARDS */}
        <div className="space-y-3">
          {/* Position 1: Chief Executive Officer (CEO) */}
          {ceoVacant ? (
            <div
              data-testid="vacant-seat-card-ceo"
              className="bg-[#0b101b] border-2 border-rose-500/60 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[10px] font-extrabold uppercase">
                    🚨 SEAT VACANT — CHIEF EXECUTIVE OFFICER (CEO) SEARCH ACTIVE
                  </span>
                  <h4 className="text-base font-bold text-white mt-1.5">
                    Chief Executive Officer Desk Open ($0 Buyout)
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold">
                  EMPTY CHAIR
                </span>
              </div>

              <div className="bg-rose-950/30 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200 leading-relaxed">
                <strong>Vacancy Impact:</strong> Corporate Treasury, Capital Markets Forbes valuation boost, stadium bond-rate discounts, and 24-Vote Boardroom bonus leverage are currently paused until a CEO is appointed.
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                  1-Click Instant-Hire Top Free Agents:
                </div>
                {(topCeoFa.length > 0 && onHireFreeAgentStaff
                  ? topCeoFa.map((cand) => (
                      <button
                        key={cand.id}
                        type="button"
                        data-testid={`vacant-ceo-instant-hire-${cand.id}`}
                        onClick={() => onHireFreeAgentStaff(cand, 'ceo')}
                        className="w-full text-left px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.rating} OVR · ${cand.desiredSalaryM.toFixed(1)}M/yr)
                        </span>
                        <span className="shrink-0 text-[10px] text-emerald-300">HIRE NOW →</span>
                      </button>
                    ))
                  : fallbackCeoCands.map((cand) => (
                      <button
                        key={cand.name}
                        type="button"
                        data-testid={`vacant-ceo-instant-hire-${cand.name}`}
                        onClick={() => onHireOrReplaceCSuite(cand)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.capitalMarketsRating} Cap Mkts · ${cand.salaryM.toFixed(1)}M/yr)
                        </span>
                        <span className="shrink-0 text-[10px] text-emerald-300">HIRE NOW →</span>
                      </button>
                    )))}

                {!presVacant && (
                  <button
                    type="button"
                    data-testid="vacant-ceo-promote-internal-btn"
                    onClick={() =>
                      onHireOrReplaceCSuite({
                        ...president,
                        id: 'ceo',
                        roleTitle: 'Chief Executive Officer (CEO)',
                        capitalMarketsRating: Math.min(97, president.capitalMarketsRating + 5),
                        boardroomInfluence: Math.min(97, president.boardroomInfluence + 4),
                        salaryM: Number((president.salaryM + 1.4).toFixed(1)),
                        yearsRemaining: 4,
                      })
                    }
                    className="w-full text-left px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-xs font-bold transition cursor-pointer"
                  >
                    🔼 Promote Internal Successor: {president.name} (Current Team President · {president.corporatePartnerships} Corp Partnerships)
                  </button>
                )}

                <button
                  type="button"
                  data-testid="vacant-ceo-open-market-btn"
                  onClick={() => {
                    if (onOpenStaffMarketplaceForRole) {
                      onOpenStaffMarketplaceForRole('C_SUITE');
                    } else {
                      setCandidateFilter('ceo');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-xs font-bold transition cursor-pointer text-center"
                >
                  🔍 Open Full CEO Free Agency Market &amp; Interview Candidates →
                </button>
              </div>
            </div>
          ) : (
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="shrink-0">
                  <NoirPortraitCard
                    personId={`${state.userTeamId}_ceo_${ceo.name}`}
                    name={ceo.name}
                    roleLabel="Chief Executive Officer"
                    entityType="STAFF"
                    age={ceo.age}
                    teamColor={userTeam?.color || '#10b981'}
                    teamAbbr={userTeam?.abbr || 'NFU'}
                    size="xs"
                    hideBottomStamp
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold uppercase">
                      CEO
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                      {ceo.archetype}
                    </span>
                    {ceoCohesionRow && (
                      <span
                        data-staff-cohesion-badge="true"
                        className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 font-mono text-[10px] font-bold"
                        title={`Allies: ${ceoCohesionRow.worksWellWithNames.join(', ') || 'None'} · Clashes: ${ceoCohesionRow.strugglesWithNames.join(', ') || 'None'}`}
                      >
                        {ceoCohesionRow.personality} · {ceoCohesionRow.reputation}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1 truncate">
                    {ceo.name}{' '}
                    <span className="text-[11px] font-mono text-slate-400 font-normal">
                      (Age {ceo.age})
                    </span>
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenRpgModal({
                    entityType: 'STAFF',
                    entityId: 'ceo',
                    contextPayload: {
                      capitalMarketsRating: ceo.capitalMarketsRating,
                      boardroomInfluence: ceo.boardroomInfluence,
                      valuationBoostB: dossier.pillarA.ceoValuationBoostB,
                    },
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[11px] font-bold inline-flex items-center gap-1 shadow cursor-pointer shrink-0"
              >
                <MessageSquare className="w-3 h-3" />
                Dossier
              </button>
            </div>

            {/* CEO 3 Attributes */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Capital Markets
                </div>
                <div className="text-base font-mono font-bold text-emerald-400 mt-0.5">
                  {ceo.capitalMarketsRating}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  +${dossier.pillarA.ceoValuationBoostB.toFixed(2)}B Forbes · -
                  {dossier.pillarA.bondInterestDiscountPct}% Bond Rate
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Boardroom Influence
                </div>
                <div className="text-base font-mono font-bold text-sky-400 mt-0.5">
                  {ceo.boardroomInfluence}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  +{dossier.pillarD.ceoBoardroomBonusVotes} Bonus Vote Weight (24-Vote &amp; IHMA)
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Escrow Discipline
                </div>
                <div className="text-base font-mono font-bold text-amber-400 mt-0.5">
                  {ceo.escrowDiscipline}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  Escrow Floor ${dossier.pillarA.mandatoryEscrowFloorM.toFixed(1)}M
                </div>
              </div>
            </div>

            {/* CEO Contract, Relationship, Trust & Golden Parachute Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1f2b3e] text-xs font-mono">
              <div className="space-x-3 text-slate-300">
                <span>
                  Salary:{' '}
                  <strong className="text-white">
                    ${ceo.salaryM.toFixed(2)}M/yr
                  </strong>{' '}
                  ({ceo.yearsRemaining} Yrs)
                </span>
                <span>
                  Golden Parachute:{' '}
                  <strong className="text-rose-400">
                    ${ceo.goldenParachuteBuyoutM.toFixed(1)}M
                  </strong>
                </span>
                <span>
                  Rel:{' '}
                  <strong
                    className={
                      ceo.ownerRelationship >= 20
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {ceo.ownerRelationship >= 0
                      ? `+${ceo.ownerRelationship}`
                      : ceo.ownerRelationship}
                  </strong>{' '}
                  · Trust: <strong className="text-sky-400">{ceo.trust}%</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onExtendCSuite('ceo')}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 text-emerald-300 text-[11px] font-bold cursor-pointer"
                >
                  Extend (+2 Yrs)
                </button>
                {onDelegatePodiumToCSuite && (
                  <button
                    onClick={() => onDelegatePodiumToCSuite('CEO')}
                    className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
                  >
                    Send to Podium (-50% Boycott)
                  </button>
                )}
                <button
                  onClick={() => onFireCSuiteWithParachute('ceo')}
                  className="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer"
                >
                  Fire (-${ceo.goldenParachuteBuyoutM.toFixed(1)}M Buyout)
                </button>
              </div>
            </div>
          </div>
          )}

          {/* Position 2: Team President */}
          {presVacant ? (
            <div
              data-testid="vacant-seat-card-team_president"
              className="bg-[#0b101b] border-2 border-rose-500/60 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[10px] font-extrabold uppercase">
                    🚨 SEAT VACANT — TEAM PRESIDENT SEARCH ACTIVE
                  </span>
                  <h4 className="text-base font-bold text-white mt-1.5">
                    Team President Desk Open ($0 Buyout)
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold">
                  EMPTY CHAIR
                </span>
              </div>

              <div className="bg-rose-950/30 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200 leading-relaxed">
                <strong>Vacancy Impact:</strong> Corporate Naming Rights escalators, City Hall civic lobbying boosts, and Stadium Condition decay protection are currently paused until a Team President is hired.
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                  1-Click Instant-Hire Top Free Agents:
                </div>
                {(topPresFa.length > 0 && onHireFreeAgentStaff
                  ? topPresFa.map((cand) => (
                      <button
                        key={cand.id}
                        type="button"
                        data-testid={`vacant-president-instant-hire-${cand.id}`}
                        onClick={() => onHireFreeAgentStaff(cand, 'team_president')}
                        className="w-full text-left px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.rating} OVR · ${cand.desiredSalaryM.toFixed(1)}M/yr)
                        </span>
                        <span className="shrink-0 text-[10px] text-emerald-300">HIRE NOW →</span>
                      </button>
                    ))
                  : fallbackPresCands.map((cand) => (
                      <button
                        key={cand.name}
                        type="button"
                        data-testid={`vacant-president-instant-hire-${cand.name}`}
                        onClick={() => onHireOrReplaceCSuite(cand)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.corporatePartnerships} Partnerships · ${cand.salaryM.toFixed(1)}M/yr)
                        </span>
                        <span className="shrink-0 text-[10px] text-emerald-300">HIRE NOW →</span>
                      </button>
                    )))}

                {!ceoVacant && (
                  <button
                    type="button"
                    data-testid="vacant-president-promote-internal-btn"
                    onClick={() =>
                      onHireOrReplaceCSuite({
                        ...ceo,
                        id: 'team_president',
                        roleTitle: 'Team President',
                        corporatePartnerships: Math.min(97, ceo.corporatePartnerships + 5),
                        civicLobbying: Math.min(97, ceo.civicLobbying + 4),
                        venueOperations: Math.min(97, ceo.venueOperations + 4),
                        salaryM: Number(Math.max(5.5, ceo.salaryM - 0.5).toFixed(1)),
                        yearsRemaining: 4,
                        isVacant: false,
                      })
                    }
                    className="w-full text-left px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-xs font-bold transition cursor-pointer"
                  >
                    🔼 Appoint Dual-Hat / Internal Executive: {ceo.name} (Current CEO · {ceo.capitalMarketsRating} Cap Markets)
                  </button>
                )}

                <button
                  type="button"
                  data-testid="vacant-president-open-market-btn"
                  onClick={() => {
                    if (onOpenStaffMarketplaceForRole) {
                      onOpenStaffMarketplaceForRole('C_SUITE');
                    } else {
                      setCandidateFilter('team_president');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-xs font-bold transition cursor-pointer text-center"
                >
                  🔍 Open Full Team President Free Agency Market &amp; Interview Candidates →
                </button>
              </div>
            </div>
          ) : (
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="shrink-0">
                  <NoirPortraitCard
                    personId={`${state.userTeamId}_team_president_${president.name}`}
                    name={president.name}
                    roleLabel="Team President"
                    entityType="STAFF"
                    age={president.age}
                    teamColor={userTeam?.color || '#38bdf8'}
                    teamAbbr={userTeam?.abbr || 'NFU'}
                    size="xs"
                    hideBottomStamp
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono text-[10px] font-bold uppercase">
                      PRESIDENT
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                      {president.archetype}
                    </span>
                    {presCohesionRow && (
                      <span
                        data-staff-cohesion-badge="true"
                        className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 font-mono text-[10px] font-bold"
                        title={`Allies: ${presCohesionRow.worksWellWithNames.join(', ') || 'None'} · Clashes: ${presCohesionRow.strugglesWithNames.join(', ') || 'None'}`}
                      >
                        {presCohesionRow.personality} · {presCohesionRow.reputation}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1 truncate">
                    {president.name}{' '}
                    <span className="text-[11px] font-mono text-slate-400 font-normal">
                      (Age {president.age})
                    </span>
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenRpgModal({
                    entityType: 'STAFF',
                    entityId: 'team_president',
                    contextPayload: {
                      corporatePartnerships: president.corporatePartnerships,
                      partnershipBonusPct: dossier.pillarB.partnershipBonusPct,
                    },
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-mono text-[11px] font-bold inline-flex items-center gap-1 shadow cursor-pointer shrink-0"
              >
                <MessageSquare className="w-3 h-3" />
                Dossier
              </button>
            </div>

            {/* Team President 3 Attributes */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Corp Partnerships
                </div>
                <div className="text-base font-mono font-bold text-emerald-400 mt-0.5">
                  {president.corporatePartnerships}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  +{dossier.pillarB.partnershipBonusPct}% Naming Rights &amp; Patch Bids
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Civic Lobbying
                </div>
                <div className="text-base font-mono font-bold text-sky-400 mt-0.5">
                  {president.civicLobbying}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  +{dossier.pillarD.civicLobbyingBoostPct}% Mayor &amp; 7-Seat Council Boost
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Venue Operations
                </div>
                <div className="text-base font-mono font-bold text-amber-400 mt-0.5">
                  {president.venueOperations}/100
                </div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  -{dossier.pillarC.decaySlowdownPct}% Decay · -{dossier.pillarC.capExDiscountPct}% CapEx Cost
                </div>
              </div>
            </div>

            {/* President Contract, Relationship, Trust & Golden Parachute Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1f2b3e] text-xs font-mono">
              <div className="space-x-3 text-slate-300">
                <span>
                  Salary:{' '}
                  <strong className="text-white">
                    ${president.salaryM.toFixed(2)}M/yr
                  </strong>{' '}
                  ({president.yearsRemaining} Yrs)
                </span>
                <span>
                  Golden Parachute:{' '}
                  <strong className="text-rose-400">
                    ${president.goldenParachuteBuyoutM.toFixed(1)}M
                  </strong>
                </span>
                <span>
                  Rel:{' '}
                  <strong
                    className={
                      president.ownerRelationship >= 20
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {president.ownerRelationship >= 0
                      ? `+${president.ownerRelationship}`
                      : president.ownerRelationship}
                  </strong>{' '}
                  · Trust:{' '}
                  <strong className="text-sky-400">{president.trust}%</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onExtendCSuite('team_president')}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 text-emerald-300 text-[11px] font-bold cursor-pointer"
                >
                  Extend (+2 Yrs)
                </button>
                {onDelegatePodiumToCSuite && (
                  <button
                    onClick={() => onDelegatePodiumToCSuite('PRESIDENT')}
                    className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer"
                  >
                    Send to Podium (-50% Boycott)
                  </button>
                )}
                <button
                  onClick={() => onFireCSuiteWithParachute('team_president')}
                  className="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer"
                >
                  Fire (-${president.goldenParachuteBuyoutM.toFixed(1)}M Buyout)
                </button>
              </div>
            </div>
          </div>
          )}
        </div>

        {/* Dedicated Vacant General Manager Empty-Chair Hiring Card when GM seat is open */}
        {gmVacant && (
          <div
            data-testid="vacant-seat-card-gm"
            className="mt-4 bg-[#0b101b] border-2 border-rose-500/60 rounded-xl p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[10px] font-extrabold uppercase">
                  🚨 SEAT VACANT — GENERAL MANAGER (GM) SEARCH ACTIVE
                </span>
                <h4 className="text-base font-bold text-white mt-1.5">
                  General Manager &amp; Football Operations Desk Open ($0 Buyout)
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold">
                EMPTY CHAIR
              </span>
            </div>

            <div className="bg-rose-950/30 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200 leading-relaxed">
              <strong>Vacancy Impact:</strong> Automated Trade Block valuations, player contract extension discounts, and draft-room leverage are paused until a General Manager is hired.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {onHireFreeAgentStaff &&
                topGmFa.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    data-testid={`vacant-gm-instant-hire-${cand.id}`}
                    onClick={() => onHireFreeAgentStaff(cand, 'gm')}
                    className="text-left px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.rating} OVR · ${cand.desiredSalaryM.toFixed(1)}M/yr)
                    </span>
                    <span className="shrink-0 text-[10px] text-emerald-300">HIRE →</span>
                  </button>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {gmInternalSuccessor && onPromoteStaffInternally && (
                <button
                  type="button"
                  data-testid="vacant-gm-promote-internal-btn"
                  onClick={() => onPromoteStaffInternally(gmInternalSuccessor.id, 'gm')}
                  className="px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-xs font-bold transition cursor-pointer"
                >
                  🔼 Promote Internal Successor: {gmInternalSuccessor.name} (Current {gmInternalSuccessor.role} · {gmInternalSuccessor.rating} OVR)
                </button>
              )}
              {onOpenStaffMarketplaceForRole && (
                <button
                  type="button"
                  data-testid="vacant-gm-open-market-btn"
                  onClick={() => onOpenStaffMarketplaceForRole('FRONT_OFFICE')}
                  className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-xs font-bold transition cursor-pointer"
                >
                  🔍 Open Full General Manager Free Agency Market &amp; Interview Candidates →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. JOINT CEO & TEAM PRESIDENT 4-PILLAR C-SUITE EXECUTIVE DOSSIER (MODAL) */}
      {weeklyDossierModalOpen && (
      <ModalPortal
        data-testid="weekly-executive-dossier-modal"
        backdropClassName="bg-black/75 backdrop-blur-sm"
        onBackdropClick={() => setWeeklyDossierModalOpen(false)}
      >
      <div
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#111827] border border-emerald-500/50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 py-4 bg-[#0e1526] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold uppercase">
              JOINT CORPORATE BRIEFING · 4-PILLAR C-SUITE EXECUTIVE DOSSIER
            </span>
            <h4 className="text-base font-bold text-white mt-1 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Joint CEO ({ceoVacant ? 'SEAT VACANT' : ceo.name}) &amp; Team President ({presVacant ? 'SEAT VACANT' : president.name}) Weekly Executive Dossier to Ownership
              </span>
            </h4>
          </div>
          <div className="flex items-center gap-3 shrink-0">
          <div className="text-xs font-mono text-slate-300">
            Forbes Valuation:{' '}
            <strong className="text-emerald-400">
              ${dossier.pillarA.forbesValuationB.toFixed(2)}B
            </strong>{' '}
            · Escrow Status:{' '}
            <strong
              className={
                dossier.pillarA.escrowStatus === 'HEALTHY'
                  ? 'text-emerald-400'
                  : dossier.pillarA.escrowStatus === 'WATCH'
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }
            >
              {dossier.pillarA.escrowStatus} ({dossier.pillarA.escrowRunwayWeeks} Wks)
            </strong>
          </div>
          <button
            type="button"
            data-testid="close-weekly-executive-dossier-modal-btn"
            onClick={() => setWeeklyDossierModalOpen(false)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Weekly Executive Dossier"
          >
            <X className="w-4 h-4" />
          </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pillar A: Financial & Escrow Liquidity Report (CEO) */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase flex items-center gap-1.5">
                <DollarSign className="w-4 h-4" />
                Pillar A · Financial &amp; Signing Bonus Escrow Liquidity Report (CEO)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                +${dossier.pillarA.ceoValuationBoostB.toFixed(2)}B CEO Valuation Mult
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">3-Bucket Weekly Rev</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  +$
                  {(
                    dossier.pillarA.bucket1NationalTvWeeklyM +
                    dossier.pillarA.bucket2GateTicketWeeklyM +
                    dossier.pillarA.bucket3UnsharedLocalWeeklyM
                  ).toFixed(2)}
                  M
                </div>
                <div className="text-[10px] text-slate-400">
                  B3 Local: +${dossier.pillarA.bucket3UnsharedLocalWeeklyM.toFixed(2)}M
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">Weekly Payroll Burn</div>
                <div className="text-sm font-bold text-rose-400 mt-0.5">
                  -$
                  {(
                    dossier.pillarA.weeklyPlayerCashM +
                    dossier.pillarA.weeklyStaffPayrollM +
                    dossier.pillarA.weeklyCsuitePayrollM
                  ).toFixed(2)}
                  M
                </div>
                <div className="text-[10px] text-slate-400">
                  C-Suite: -${dossier.pillarA.weeklyCsuitePayrollM.toFixed(2)}M/wk
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">Projected Weekly Net</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    dossier.pillarA.projectedWeeklyNetM >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {dossier.pillarA.projectedWeeklyNetM >= 0 ? '+' : ''}$
                  {dossier.pillarA.projectedWeeklyNetM.toFixed(2)}M
                </div>
                <div className="text-[10px] text-slate-400">
                  Bond Rate: -{dossier.pillarA.bondInterestDiscountPct}%
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-200 bg-[#111827] p-3 rounded-lg border border-[#1f2b3e] leading-relaxed">
              {dossier.pillarA.ceoRecommendation}
            </p>
          </div>

          {/* Pillar B: Sponsorships, Naming Rights & Ticket Elasticity Audit (Team President) */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-sky-400 uppercase flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                Pillar B · Sponsorships, Naming Rights &amp; Ticket Elasticity Audit (President)
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-mono text-[10px]">
                +{dossier.pillarB.partnershipBonusPct}% Naming Rights Offers
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e] flex flex-col justify-between gap-1">
                <div>
                  <div className="text-[10px] text-slate-400">Stadium Marquee</div>
                  <div className="text-xs font-bold text-white mt-0.5 leading-snug break-words">
                    {state.namingRights?.activeStadiumDeal
                      ? `${state.namingRights.activeStadiumDeal.brandPrefix} ($${state.namingRights.activeStadiumDeal.annualCashM}M/yr)`
                      : 'Unsigned (Bids Open)'}
                  </div>
                </div>
                <div className="text-[10px] text-emerald-400">
                  Suites: {dossier.pillarB.suiteOccupancyPct}% Full
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e] flex flex-col justify-between gap-1">
                <div>
                  <div className="text-[10px] text-slate-400">Practice Patch</div>
                  <div className="text-xs font-bold text-white mt-0.5 leading-snug break-words">
                    {state.namingRights?.activeTrainingPatchDeal
                      ? `${state.namingRights.activeTrainingPatchDeal.companyName} ($${state.namingRights.activeTrainingPatchDeal.annualCashM}M)`
                      : 'Unsigned (Bids Open)'}
                  </div>
                </div>
                <div className="text-[10px] text-sky-400">
                  Lower Bowl: {dossier.pillarB.lowerOccupancyPct}% Full
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e] flex flex-col justify-between gap-1">
                <div>
                  <div className="text-[10px] text-slate-400">3x3&quot; Game-Day Patch</div>
                  <div className="text-xs font-bold text-white mt-0.5 leading-snug break-words">
                    {state.namingRights?.activeGameDayPatchDeal
                      ? `${state.namingRights.activeGameDayPatchDeal.companyName} ($${state.namingRights.activeGameDayPatchDeal.annualCashM}M)`
                      : state.namingRights?.gameDayJerseyPatchLegalized
                      ? 'Legalized (Ready to Sign)'
                      : 'Requires 24-Vote Rule'}
                  </div>
                </div>
                <div className="text-[10px] text-amber-300">
                  Optimal Lower: ${dossier.pillarB.idealLowerTicket}
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-300 bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e] space-y-1">
              <div>
                • <strong>Lower Bowl Elasticity:</strong>{' '}
                <span className="text-emerald-300">
                  {dossier.pillarB.lowerElasticityVerdict}
                </span>
              </div>
              <div>
                • <strong>Concessions Elasticity:</strong>{' '}
                <span className="text-amber-300">
                  {dossier.pillarB.concessionsElasticityVerdict}
                </span>
              </div>
            </div>
          </div>

          {/* Pillar C: Stadium Condition, Turf Health & NFPG 11-Category Facility Pre-Leak Audit */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                Pillar C · Stadium Condition, Turf Health &amp; NFPG Pre-Leak Audit (President)
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px]">
                -{dossier.pillarC.decaySlowdownPct}% Decay · -{dossier.pillarC.capExDiscountPct}% CapEx
              </span>
            </div>

            <p className="text-xs text-slate-200 bg-[#111827] p-3 rounded-lg border border-[#1f2b3e]">
              {dossier.pillarC.presidentFacilityMemo}
            </p>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                Pre-Leak 11-Category NFPG Report Card Warnings ({dossier.pillarC.nflpaAuditRisks.length}):
              </div>
              {dossier.pillarC.nflpaAuditRisks.length === 0 ? (
                <div className="text-xs font-mono text-emerald-400 bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-2.5">
                  All 11 NFPG Facility Report Card categories are currently A-tier or B-tier with zero free-agency appeal penalties!
                </div>
              ) : (
                dossier.pillarC.nflpaAuditRisks.slice(0, 3).map((risk, idx) => (
                  <div
                    key={idx}
                    className="text-[11px] bg-[#111827] border border-[#1f2b3e] rounded-lg p-2 flex items-start justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-white">
                        {risk.category}:
                      </span>{' '}
                      <span className="text-slate-300">{risk.warning}</span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold shrink-0">
                      Grade {risk.grade}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pillar D: City Hall, Tax Abatements & 32-Owner Boardroom Briefing */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-purple-400 uppercase flex items-center gap-1.5">
                <Landmark className="w-4 h-4" />
                Pillar D · City Hall Whip Count, Tax Abatements &amp; 32-Owner Boardroom (Joint)
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-mono text-[10px]">
                +{dossier.pillarD.ceoBoardroomBonusVotes} Boardroom Votes · +{dossier.pillarD.civicLobbyingBoostPct}% Civic
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">Mayor Approval</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  {dossier.pillarD.mayorApprovalPct}%
                </div>
                <div className="text-[10px] text-slate-400">
                  {state.cityHall.mayorName}
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">7-Seat Council Whip</div>
                <div className="text-sm font-bold text-sky-400 mt-0.5">
                  {dossier.pillarD.councilYesCount} / 7 YES
                </div>
                <div className="text-[10px] text-slate-400">
                  4 Votes Needed (55+ Score)
                </div>
              </div>
              <div className="bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                <div className="text-[10px] text-slate-400">Gridiron Bowl Bid Prep</div>
                <div className="text-sm font-bold text-amber-400 mt-0.5">
                  {dossier.pillarD.superBowlHotelPct}% Ready
                </div>
                <div className="text-[10px] text-slate-400">
                  +{dossier.pillarD.ceoBoardroomBonusVotes} CEO Ballot Weight
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-200 bg-[#111827] p-3 rounded-lg border border-[#1f2b3e] leading-relaxed">
              {dossier.pillarD.jointPoliticalBriefing}
            </p>
          </div>
        </div>
        </div>
      </div>
      </ModalPortal>
      )}

      {/* 3. COMPACT COLLAPSIBLE MONDAY-FRIDAY C-SUITE CORPORATE AGENDA */}
      <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="csuite-mon-fri-agenda-toggle-btn"
            onClick={() => setAgendaExpanded((v) => !v)}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                Mon–Fri Executive Agenda
              </div>
              <div className="text-[10px] font-mono text-emerald-400 truncate">
                Cash +{dossier.agendaTotals.suiteSponsorCashBonusPct}% · Civic +{dossier.agendaTotals.civicApprovalBonusPct}% · Align +{dossier.agendaTotals.alignmentBonusPct}%
              </div>
            </div>
            {agendaExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={onAutoDelegateCSuiteAgenda}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[10px] font-bold inline-flex items-center gap-1 shadow cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            Auto-Delegate
          </button>
        </div>

        {agendaExpanded && (
        <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
          {days.map((day) => {
            const currentTaskId =
              cSuite.weeklyBusinessAgenda[day.id] || 'COORDINATE_CAP_ESCROW';
            const currentMeta =
              CSUITE_AGENDA_CATALOG.find((c) => c.id === currentTaskId) ||
              CSUITE_AGENDA_CATALOG[0];
            const coveredByInterim =
              (ceoVacant && (currentMeta.leadExec === 'CEO' || currentMeta.leadExec === 'JOINT')) ||
              (presVacant && (currentMeta.leadExec === 'PRESIDENT' || currentMeta.leadExec === 'JOINT'));

            return (
              <div
                key={day.id}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-white uppercase">
                    {day.label}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[9px]">
                    Lead: {coveredByInterim ? 'Interim CoS' : currentMeta.leadExec}
                  </span>
                </div>

                {coveredByInterim && (
                  <div
                    data-testid={`csuite-schedule-interim-badge-${day.id}`}
                    className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-[9px] font-mono text-amber-300 leading-tight"
                  >
                    Covered by Interim / Chief of Staff (Hire {ceoVacant ? 'CEO' : 'Team President'} for +100% Bonus)
                  </div>
                )}

                <select
                  value={currentTaskId}
                  onChange={(e) =>
                    onChangeCSuiteAgendaDay(
                      day.id,
                      e.target.value as CSuiteAgendaTaskId
                    )
                  }
                  className="w-full bg-[#111827] border border-[#1f2b3e] rounded-lg px-2 py-1 text-[11px] text-white font-mono focus:outline-none focus:border-emerald-500"
                >
                  {CSUITE_AGENDA_CATALOG.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.shortLabel} ({item.leadExec})
                    </option>
                  ))}
                </select>

                <div className="text-[10px] text-emerald-400 font-mono">
                  {currentMeta.effectSummary}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
      </div>

      {/* RIGHT COLUMN: Active Executive RPG (Turf War Arbitration) <-> Toggle to Hire / Replace C-Suite */}
      <div className={`${leftMandatesNode ? 'lg:col-span-4' : 'lg:col-span-6'} space-y-3`}>
        {/* Active Executive Poaching Alert Banner (v7.7.3: strictly gated to Postseason/Offseason Carousel Window) */}
        {isStaffPoachingCarouselWindowOpen(state) &&
          cSuite.activePoachOffer &&
          !cSuite.activePoachOffer.resolved &&
          ((cSuite.activePoachOffer.targetRole === 'ceo' && !ceoVacant) ||
            (cSuite.activePoachOffer.targetRole === 'team_president' && !presVacant)) && (
          <div
            data-testid="csuite-active-poach-alert-banner"
            className="bg-amber-950/35 border border-amber-500/50 rounded-xl p-3 space-y-2"
          >
            <div className="space-y-1">
              <span className="px-2 py-0.5 rounded bg-amber-500 text-[#060911] font-mono text-[10px] font-bold uppercase inline-block">
                RIVAL POACHING ALERT
              </span>
              <div className="text-xs font-bold text-white">
                {cSuite.activePoachOffer.suitorName} wants{' '}
                {cSuite.activePoachOffer.targetRole === 'ceo'
                  ? `CEO ${cSuite.ceo.name}`
                  : `President ${cSuite.president.name}`}{' '}
                (${cSuite.activePoachOffer.offeredSalaryM.toFixed(1)}M/yr)
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onResolveCSuitePoachOffer('MATCH_EXTENSION')}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[11px] font-bold cursor-pointer"
              >
                Match (-$2.0M)
              </button>
              <button
                type="button"
                onClick={() => onResolveCSuitePoachOffer('LET_WALK')}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 text-slate-200 font-mono text-[11px] font-bold cursor-pointer"
              >
                Let Walk
              </button>
            </div>
          </div>
        )}

        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
          {/* Clean Toggle: Turf War RPG vs. Hire / Replace C-Suite */}
          <div className="flex items-center gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e] font-mono text-[11px]">
            <button
              type="button"
              data-testid="csuite-right-tab-turfwar"
              onClick={() => setRightPaneMode('TURF_WAR')}
              className={`flex-1 py-1.5 px-2.5 rounded-md font-bold transition cursor-pointer ${
                rightPaneMode === 'TURF_WAR'
                  ? 'bg-emerald-500 text-[#060911]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Turf War RPG
            </button>
            <button
              type="button"
              data-testid="csuite-right-tab-hire"
              onClick={() => setRightPaneMode('HIRE_CSUITE')}
              className={`flex-1 py-1.5 px-2.5 rounded-md font-bold transition cursor-pointer ${
                rightPaneMode === 'HIRE_CSUITE'
                  ? 'bg-emerald-500 text-[#060911]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Hire / Replace C-Suite
            </button>
          </div>

          {rightPaneMode === 'TURF_WAR' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 pb-2 border-b border-[#1f2b3e]">
                <Scale className="w-4 h-4 text-rose-400 shrink-0" />
                <h4 className="text-sm font-bold text-white">
                  Executive Turf War Arbitration
                </h4>
              </div>

              {vacantLeadershipRoles.length > 0 ? (
                <div
                  data-testid="turf-war-vacant-paused-banner"
                  className="bg-[#0b101b] border border-emerald-500/35 rounded-xl p-3 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Paused While {vacantLeadershipRoles.join(' / ')} Vacant
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Turf War Arbitration resumes once open leadership seats are filled.
                  </p>
                </div>
              ) : cSuite.activeTurfWar && !cSuite.activeTurfWar.resolved ? (
                <div className="bg-[#0b101b] border border-rose-500/40 rounded-xl p-3 space-y-2.5">
                  <div className="text-xs font-bold text-white">
                    {cSuite.activeTurfWar.title}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {cSuite.activeTurfWar.description}
                  </p>

                  <div className="space-y-1.5 text-[11px] font-mono">
                    <div className="bg-[#111827] border border-amber-500/30 rounded-lg p-2 text-amber-300">
                      <strong>C-Suite:</strong> {cSuite.activeTurfWar.cSuiteSideLabel}
                    </div>
                    <div className="bg-[#111827] border border-sky-500/30 rounded-lg p-2 text-sky-300">
                      <strong>Football Ops:</strong> {cSuite.activeTurfWar.footballOpsSideLabel}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onResolveCSuiteTurfWar('SIDE_CSUITE')}
                      className="w-full p-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-xs font-bold text-left cursor-pointer"
                    >
                      <div>1. Rule for C-Suite</div>
                      <div className="text-[10px] text-amber-300/90 mt-0.5 font-normal">
                        {cSuite.activeTurfWar.type === 'MEGA_CONCERT_TURF_CLASH'
                          ? '+$6.0M Cash · -4% Turf · +8% Sunday Injury Risk · -10% Alignment'
                          : '+$8.5M Escrow Yield · +14 CEO Rel · -8 GM/HC Rel · -10% Alignment'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveCSuiteTurfWar('SIDE_FOOTBALL_OPS')}
                      className="w-full p-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/50 text-sky-200 font-mono text-xs font-bold text-left cursor-pointer"
                    >
                      <div>2. Rule for Football Ops</div>
                      <div className="text-[10px] text-sky-300/90 mt-0.5 font-normal">
                        {cSuite.activeTurfWar.type === 'MEGA_CONCERT_TURF_CLASH'
                          ? 'Protect Natural Grass (0% Injury Spike) · +12 HC/GM Rel · -10 Pres Rel'
                          : 'Authorize Bonus Escrow (-$4.5M Cash) · +6% Locker Room · +12 GM Rel'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveCSuiteTurfWar('BROKER_COMPROMISE')}
                      className="w-full p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-200 font-mono text-xs font-bold text-left cursor-pointer"
                    >
                      <div>3. Broker Compromise</div>
                      <div className="text-[10px] text-emerald-300/90 mt-0.5 font-normal">
                        {cSuite.activeTurfWar.type === 'MEGA_CONCERT_TURF_CLASH'
                          ? '+$3.8M Net (Resod Field -$2.2M) · +10% Alignment · 0% Injury'
                          : 'Split Escrow Tranche (-$2.2M Cash) · +12% Alignment'}
                      </div>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#0b101b] border border-emerald-500/30 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Unified Mandate ({cSuite.corporateToFootballAlignment}% Alignment)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {cSuite.activeTurfWar?.outcomeSummary ||
                      'C-Suite and Football Operations are aligned under your ownership directive. Any new escrow or stadium turf clashes will surface here for arbitration.'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1f2b3e]">
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Hire / Replace C-Suite
                </h4>
                <div className="flex items-center gap-1">
                  {(['ALL', 'ceo', 'team_president'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCandidateFilter(tab)}
                      className={`px-2 py-1 rounded font-mono text-[10px] font-bold cursor-pointer ${
                        candidateFilter === tab
                          ? 'bg-emerald-500 text-[#060911]'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {tab === 'ALL' ? 'All' : tab === 'ceo' ? 'CEOs' : 'Presidents'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredCandidates.map((cand, idx) => {
                  const isCeoCand = cand.id === 'ceo';
                  const activeHolder = isCeoCand ? ceo : president;
                  const isAlreadyHired = activeHolder.name === cand.name;

                  return (
                    <div
                      key={`${cand.name}_${idx}`}
                      className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold ${
                                isCeoCand
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {isCeoCand ? 'CEO' : 'PRES'}
                            </span>
                            <span className="text-xs font-bold text-white truncate">
                              {cand.name} ({cand.age})
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {isCeoCand
                              ? `Cap ${cand.capitalMarketsRating} · Board ${cand.boardroomInfluence} · Escrow ${cand.escrowDiscipline}`
                              : `Partner ${cand.corporatePartnerships} · Civic ${cand.civicLobbying} · Venue ${cand.venueOperations}`}{' '}
                            · <span className="text-white">${cand.salaryM.toFixed(1)}M/yr</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isAlreadyHired}
                          onClick={() => onHireOrReplaceCSuite(cand)}
                          className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold shrink-0 cursor-pointer ${
                            isAlreadyHired
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-[#060911]'
                          }`}
                        >
                          {isAlreadyHired
                            ? 'Seated'
                            : (isCeoCand ? ceoVacant : presVacant)
                            ? 'Hire ($0)'
                            : `Hire (-$${activeHolder.goldenParachuteBuyoutM.toFixed(1)}M)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Executive Assistant / Chief of Staff Selector (Full-Width Stacked Cards — Zero Truncation) */}
        {onSelectAssistantPersona && (
          <ExecutiveAssistantPersonaSelectorCard
            selectedPersonaId={state.executiveAssistant?.personaId || 'ELENA_ROSTOVA'}
            onSelectPersona={onSelectAssistantPersona}
            teamAbbr={userTeam?.abbr || 'NFU'}
            stacked
            universeSeed={state.universeSeed}
            universeMode={state.leagueSettings?.universeGenerationMode}
          />
        )}
      </div>
    </div>
  );
};
