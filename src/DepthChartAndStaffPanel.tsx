import React, { useState } from 'react';
import {
  Flame,
  UserCheck,
  PhoneCall,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import {
  DepthChartAutoSortMode,
  DepthFormationPackageId,
  FranchiseOwner,
  LeagueState,
  PracticeRepMode,
  RpgNpcTarget,
  StaffMember,
  StaffRoleId,
  TwoWayGadgetRoleId,
} from './types';
import {
  fmtM2,
  isStaffSeatNameVacant,
  normalizeStaffRolesAndTiers,
  round1,
  round2,
} from './engine';
import { VisualDepthChartBoard } from './VisualDepthChartBoard';
import { NoirPortraitCard } from './NoirSvgStudio';

interface DepthChartViewProps {
  state: LeagueState;
  nextOpp?: FranchiseOwner | null;
  onSwapStrings: (slotId: string, swapType: '1_2' | '2_3' | '1_3') => void;
  onAssignSlotPlayer: (slotId: string, tier: 1 | 2 | 3, playerId: string) => void;
  onChangePracticeReps: (unit: 'OFF' | 'DEF' | 'ST', mode: PracticeRepMode) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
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
  onToggleDepthSlotLock?: (slotId: string) => void;
  onUndoLastDepthSwap?: () => void;
  onRevertToLastSundayLineup?: () => void;
  onToggleTwoWayGadgetRole?: (playerId: string, roleId?: TwoWayGadgetRoleId | null) => void;
}

export const InteractiveDepthChartPanel: React.FC<DepthChartViewProps> = ({
  state,
  nextOpp,
  onSwapStrings,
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
}) => {
  return (
    <VisualDepthChartBoard
      state={state}
      nextOpp={nextOpp}
      onSwapDepthStrings={onSwapStrings}
      onAssignSlotPlayer={onAssignSlotPlayer}
      onChangePracticeReps={onChangePracticeReps}
      onOpenRpgModal={onOpenRpgModal}
      onDragSwapDepthCards={onDragSwapDepthCards}
      onSetDepthFormationPackage={onSetDepthFormationPackage}
      onAutoSortDepthChart={onAutoSortDepthChart}
      onDemotePlayerToPracticeSquad={onDemotePlayerToPracticeSquad}
      onPromotePracticeSquadPlayer={onPromotePracticeSquadPlayer}
      onToggleTradeBlockFromDepthChart={onToggleTradeBlockFromDepthChart}
      onAcceptQuickTradeBlockOffer={onAcceptQuickTradeBlockOffer}
      onOpenTradeMachineForPlayer={onOpenTradeMachineForPlayer}
      onToggleDepthSlotLock={onToggleDepthSlotLock}
      onUndoLastDepthSwap={onUndoLastDepthSwap}
      onRevertToLastSundayLineup={onRevertToLastSundayLineup}
      onToggleTwoWayGadgetRole={onToggleTwoWayGadgetRole}
      footballOnlyMode={true}
    />
  );
};

// ============================================================================
// FULL 12-MAN COACHING TREE, STAFF RELATIONSHIPS & BUYOUT/TRADE ENGINE
// ============================================================================
interface StaffTreeProps {
  state: LeagueState;
  onOpenHireModal: (staff: StaffMember) => void;
  onPromotePositionCoach: (posCoachId: StaffRoleId, targetRole: 'oc' | 'dc') => void;
  onOwnerStaffInteraction: (action: 'autonomy_bonus' | 'red_phone_meddle' | 'press_critique', targetId?: StaffRoleId) => void;
  onResolveCoachCrisis: (
    coachId: StaffRoleId,
    resolution: 'repair_bonus' | 'fire_buyout' | 'rival_trade'
  ) => void;
}

export const FullCoachingTreeAndMedicalPanel: React.FC<StaffTreeProps> = ({
  state,
  onOpenHireModal,
  onPromotePositionCoach,
  onOwnerStaffInteraction,
  onResolveCoachCrisis,
}) => {
  const [deptFilter, setDeptFilter] = useState<'ALL' | 'Coaching' | 'Position Coach' | 'Front Office'>('ALL');
  const normalizedStaff = normalizeStaffRolesAndTiers(state.staff);

  const gm = normalizedStaff.find((s) => s.id === 'gm')!;
  const scout = normalizedStaff.find((s) => s.id === 'scout')!;
  const hc = normalizedStaff.find((s) => s.id === 'hc')!;
  const oc = normalizedStaff.find((s) => s.id === 'oc')!;
  const dc = normalizedStaff.find((s) => s.id === 'dc')!;
  const cmo = normalizedStaff.find((s) => s.id === 'cmo')!;
  const rehab = normalizedStaff.find((s) => s.id === 'rehab')!;
  const medIdx = gradeToNumSafe(state.stadium.medicalGrade);
  const fogPrecision = scout.rating >= 88 ? 'EXACT' : scout.rating >= 78 ? '±2' : '±5';

  // Identify any high-OVR coach or coordinator in a Toxic Relationship Crisis (< -50)
  const crisisCoaches = normalizedStaff.filter(
    (s) =>
      !isStaffSeatNameVacant(s.name, s.years, s.isVacant) &&
      s.ownerRelationship < -50 &&
      s.dept !== 'Medical' &&
      s.id !== 'cmo' &&
      s.id !== 'rehab'
  );

  // Pick a plausible rival team willing to trade a draft pick & assume 100% of remaining contract
  const rivalSuitor =
    state.owners.filter((o) => !o.isUser).sort((a, b) => a.wins - b.wins || b.netWorthB - a.netWorthB)[0] ||
    state.owners.find((o) => !o.isUser)!;

  const totalStaffPayroll = round2(
    normalizedStaff
      .filter((s) => !isStaffSeatNameVacant(s.name, s.years, s.isVacant))
      .reduce((s, x) => s + x.salary, 0)
  );

  const getBuffLabel = (st: StaffMember) => {
    if (st.id === 'gm') return `-${round1(Math.max(0, (gm.rating - 75) * 0.5))}% Player Extension Demands`;
    if (st.id === 'scout') return `Potential Rating Fog-of-War: ${fogPrecision}`;
    if (st.id === 'hc') return `+${round1((hc.rating - 75) * 0.15)} Team OVR Execution Bonus`;
    if (st.id === 'asst_hc') return `+${round1((st.rating - 75) * 0.12)} Late-Game Situational Clock Edge`;
    if (st.id === 'oc') return `+${round1((oc.rating - 75) * 0.25)} Offensive Simulation Rating`;
    if (st.id === 'dc') return `+${round1((dc.rating - 75) * 0.25)} Defensive Simulation Rating`;
    if (st.id === 'stc') return `+${round1((st.rating - 75) * 0.2)} Special Teams Field Position Edge`;
    if (st.id === 'cmo')
      return `${Math.round(
        (1 - Math.max(0.45, Math.min(1.35, 1.25 - (cmo.rating - 70) * 0.015 - medIdx * 0.04))) * 100
      )}% Weekly Injury Probability Reduction`;
    if (st.id === 'rehab')
      return rehab.rating >= 84 || medIdx >= 8
        ? '2 Weeks Recovered per Turn Tick'
        : '1 Week Recovered per Turn Tick';
    return `+${Math.round((st.teachingRating - 60) * 0.45)} Weekly XP to ${st.positionGroup} Group · +${Math.round(
      (st.schemeAdaptation - 70) * 0.12
    )} Scheme EFF`;
  };

  // Strictly exclude Medical staff (Dr. Priya Nair / Dr. Grant Mercer) from Coaching cards
  const coachingAndFoStaff = normalizedStaff.filter(
    (s) => s.dept !== 'Medical' && s.id !== 'cmo' && s.id !== 'rehab'
  );
  const visibleStaff = coachingAndFoStaff.filter(
    (s) => deptFilter === 'ALL' || s.dept === deptFilter
  );

  return (
    <div className="space-y-5">
      {/* STAFF RIFT / RESIGNATION THREAT CRISIS BANNER (Triggered when relationship < -50) */}
      {crisisCoaches.map((coach) => {
        const buyoutCost = round2(coach.salary * coach.years);
        const repairCost = round2(Math.max(1.5, coach.salary * 0.45));
        const eligibleForTrade = coach.rating >= 82 || state.owners.find((o) => o.id === state.userTeamId)!.wins >= 4;
        const pickRound: 1 | 2 | 3 = coach.rating >= 88 ? 1 : coach.rating >= 84 ? 2 : 3;

        return (
          <div
            key={coach.id}
            className="bg-rose-950/30 border border-rose-500/60 rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-rose-400 font-bold flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  WINNING COACH / TOXIC RELATIONSHIP CRISIS ALERT (RELATIONSHIP {coach.ownerRelationship})
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Staff Mutiny &amp; Resignation Threat: {coach.role} {coach.name} ({coach.rating} OVR)
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                  {coach.name}&apos;s relationship with ownership has deteriorated to{' '}
                  <strong className="text-rose-400">{coach.ownerRelationship}</strong> (below the -50 mutiny threshold). He is refusing front-office directives and threatening an immediate walkout unless resolved. Remaining guaranteed contract:{' '}
                  <strong className="font-mono text-white">
                    {fmtM2(buyoutCost)} ({coach.years} yrs @ {fmtM2(coach.salary)}/yr)
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Option 1: Repair Relationship / Pay Bonus Extension */}
              <button
                onClick={() => onResolveCoachCrisis(coach.id, 'repair_bonus')}
                className="p-3.5 rounded-lg bg-[#0b101b] hover:bg-emerald-600/20 border border-[#1f2b3e] hover:border-emerald-500 text-left transition flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-emerald-400">
                    1. Repair Relationship &amp; Bonus Extension
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Grant public autonomy pledge and pay an immediate retention bonus to restore relationship to +25.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#1f2b3e] font-mono text-xs text-white font-bold">
                  Cost: -{fmtM2(repairCost)} Liquid Cash · Rel → +25
                </div>
              </button>

              {/* Option 2: Fire Coach (100% Guaranteed Buyout) */}
              <button
                onClick={() => onResolveCoachCrisis(coach.id, 'fire_buyout')}
                className="p-3.5 rounded-lg bg-[#0b101b] hover:bg-rose-600/20 border border-[#1f2b3e] hover:border-rose-500 text-left transition flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-rose-400">
                    2. Terminate Contract &amp; Pay Full Buyout
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Dismiss {coach.name} immediately, deducting 100% of remaining guaranteed salary from Liquid Cash and promoting an interim replacement.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#1f2b3e] font-mono text-xs text-rose-300 font-bold">
                  Buyout Penalty: -{fmtM2(buyoutCost)} Liquid Cash
                </div>
              </button>

              {/* Option 3: Accept Rival Owner Coach Trade / Buyout */}
              <button
                disabled={!eligibleForTrade}
                onClick={() => onResolveCoachCrisis(coach.id, 'rival_trade')}
                className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
                  eligibleForTrade
                    ? 'bg-[#0b101b] hover:bg-amber-500/20 border-amber-500/50 hover:border-amber-400'
                    : 'bg-[#0b101b]/50 border-[#1f2b3e] opacity-60 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-amber-400">
                    3. Accept Rival Owner Coach Trade &amp; Buyout ({rivalSuitor.abbr})
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    {rivalSuitor.ownerName} ({rivalSuitor.city} {rivalSuitor.name}) absorbs 100% of {coach.name}&apos;s{' '}
                    {fmtM2(buyoutCost)} guaranteed contract AND sends you their {state.seasonYear + 1} Round {pickRound} Draft Pick!
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#1f2b3e] font-mono text-xs text-emerald-400 font-bold">
                  Saves {fmtM2(buyoutCost)} Cash · Gain {rivalSuitor.abbr} Rd {pickRound} Pick
                </div>
              </button>
            </div>
          </div>
        );
      })}

      {/* Owner Management Style, Autonomy & Draft Pick War Chest Bar */}
      <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-white text-base">
              35-Man Coaching &amp; Executive Staff, Front Office &amp; Sports Medicine ({state.staff.length} Personnel)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage staff relationships (-100 to +100), promote high-performing Position Coaches to OC/DC, or trade disgruntled high-OVR coaches to rival owners for draft capital.
            </p>
          </div>
          <div className="text-right font-mono text-xs">
            <span className="text-slate-400">Total Annual Staff Payroll: </span>
            <span className="text-emerald-400 font-bold text-sm">{fmtM2(totalStaffPayroll)}/yr</span>
          </div>
        </div>

        {/* Owner Meddling vs Hands-Off Autonomy Action Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-[#1f2b3e]">
          <button
            onClick={() => onOwnerStaffInteraction('autonomy_bonus')}
            className="p-3 rounded-lg bg-[#0b101b] hover:bg-emerald-600/15 border border-[#1f2b3e] hover:border-emerald-500 text-left transition"
          >
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                Pledge Hands-Off Autonomy &amp; Staff Bonus Pool
              </span>
              <span className="font-mono text-emerald-400">-$1.5M</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              +14 Relationship with all Coaches &amp; GM · +4% Locker Room Chemistry
            </div>
          </button>

          <button
            onClick={() => onOwnerStaffInteraction('red_phone_meddle', 'oc')}
            className="p-3 rounded-lg bg-[#0b101b] hover:bg-amber-600/15 border border-[#1f2b3e] hover:border-amber-500 text-left transition"
          >
            <div className="flex items-center justify-between text-xs font-bold text-amber-400">
              <span className="flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4" />
                Halftime &quot;Red Phone&quot; Play-Calling Mandate
              </span>
              <span className="font-mono">-16 Rel</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Overrides OC/DC scheme autonomy (-16 Relationship to HC, OC &amp; DC; pushes OC below -50 crisis)
            </div>
          </button>

          <button
            onClick={() => onOwnerStaffInteraction('press_critique', 'dc')}
            className="p-3 rounded-lg bg-[#0b101b] hover:bg-rose-600/15 border border-[#1f2b3e] hover:border-rose-500 text-left transition"
          >
            <div className="flex items-center justify-between text-xs font-bold text-rose-400">
              <span className="flex items-center gap-1.5">
                <Megaphone className="w-4 h-4" />
                Publicly Critique Coordinators in Post-Game Press
              </span>
              <span className="font-mono">-20 Rel</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Deflects fan blame (+2% Fan Morale) but drops HC/OC/DC Relationship by -20
            </div>
          </button>
        </div>

        {/* Franchise Draft Pick War Chest & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1f2b3e]">
          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            <span className="text-slate-400 font-semibold">Draft Pick War Chest ({state.draftPicks.length}):</span>
            {state.draftPicks.map((pk) => (
              <span key={pk.id} className="text-emerald-400">
                [{pk.year} Rd {pk.round} via {pk.fromTeamAbbr}]
              </span>
            ))}
          </div>

          <div className="flex gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
            {(['ALL', 'Coaching', 'Position Coach', 'Front Office'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDeptFilter(d)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition whitespace-nowrap ${
                  deptFilter === d ? 'bg-emerald-600 text-[#060911]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {d === 'ALL' ? 'All Coaching & FO' : d === 'Position Coach' ? '8 Position Coaches' : d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Staff Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleStaff.map((st) => {
          const isSeatVacant = isStaffSeatNameVacant(st.name, st.years, st.isVacant);
          if (isSeatVacant) {
            return (
              <div
                key={st.id}
                data-testid={`vacant-legacy-staff-card-${st.id}`}
                className="bg-[#0b101b] border-2 border-rose-500/60 rounded-lg p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[10px] font-extrabold uppercase">
                    🚨 SEAT VACANT — {st.role.toUpperCase()} SEARCH ACTIVE
                  </span>
                  <div className="text-base font-bold text-white">
                    {st.role} Chair Open ($0 Buyout)
                  </div>
                  <p className="text-xs text-rose-200 bg-rose-950/30 border border-rose-500/35 rounded p-2.5 leading-relaxed">
                    ⚠️ Role bonuses and unit development multipliers are paused until a {st.role} is appointed.
                  </p>
                </div>
                <button
                  onClick={() => onOpenHireModal(st)}
                  className="w-full py-2 px-3 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-xs font-bold transition cursor-pointer"
                >
                  🔍 Open {st.role} Hiring Market ($0 Buyout) →
                </button>
              </div>
            );
          }

          const buyout = round2(st.salary * st.years);
          const isPosCoach = st.dept === 'Position Coach';
          const canPromoteOC = isPosCoach && st.side === 'OFF';
          const canPromoteDC = isPosCoach && st.side === 'DEF';
          const relPct = ((st.ownerRelationship + 100) / 200) * 100;

          return (
            <div
              key={st.id}
              className={`bg-[#111827] border rounded-lg p-4 flex flex-col justify-between ${
                st.ownerRelationship < -50 ? 'border-rose-500' : 'border-[#1f2b3e]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1">
                  <span>
                    {st.dept} · {st.ambition}
                  </span>
                  {state.leagueSettings?.showCoachOvrOnHiringMarket ? (
                    <span
                      data-testid="coach-ovr-exact-badge"
                      data-fog-tier="false"
                      className={`font-bold text-sm ${
                        st.rating >= 85 ? 'text-emerald-400' : st.rating >= 78 ? 'text-white' : 'text-amber-400'
                      }`}
                    >
                      {st.rating} OVR
                    </span>
                  ) : (
                    <span
                      data-testid="coach-ovr-tier-chip"
                      data-fog-tier="true"
                      className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${
                        st.rating >= 85
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : st.rating >= 78
                          ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                          : st.rating >= 70
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-slate-800 border-slate-600 text-slate-300'
                      }`}
                    >
                      {st.rating >= 85
                        ? 'Elite (85+)'
                        : st.rating >= 78
                        ? 'Above Avg (78-84)'
                        : st.rating >= 70
                        ? 'Average (70-77)'
                        : 'Developing (<70)'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 mt-1">
                  <NoirPortraitCard
                    personId={st.id}
                    name={st.name}
                    roleLabel={st.role}
                    entityType="STAFF"
                    age={st.age ?? (st.id === 'hc' || st.id === 'gm' ? 49 : 41)}
                    championships={(state.franchiseHistory || []).filter((h) => h.playoffResult.toLowerCase().includes('champ')).length}
                    teamColor={state.owners.find((o) => o.id === state.userTeamId)?.color || '#10b981'}
                    teamAbbr={state.owners.find((o) => o.id === state.userTeamId)?.abbr || 'NFU'}
                    size="sm"
                    hideBottomStamp
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-emerald-400 truncate">{st.role}</div>
                    <div className="text-base font-bold text-white truncate">{st.name}</div>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{st.desc}</p>

                {/* Teaching, Scheme Adaptation & Relationship Metrics */}
                <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-[#1f2b3e] font-mono text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">TEACHING</div>
                    <div className="text-white font-bold">{st.teachingRating}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">SCHEME ADAPT</div>
                    <div className="text-sky-400 font-bold">{st.schemeAdaptation}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">OWNER REL</div>
                    <div
                      className={`font-bold ${
                        st.ownerRelationship >= 25
                          ? 'text-emerald-400'
                          : st.ownerRelationship < -50
                          ? 'text-rose-400'
                          : st.ownerRelationship < 0
                          ? 'text-amber-400'
                          : 'text-slate-200'
                      }`}
                    >
                      {st.ownerRelationship > 0 ? `+${st.ownerRelationship}` : st.ownerRelationship}
                    </div>
                  </div>
                </div>

                {/* Relationship Progress Bar */}
                <div className="mt-2">
                  <div className="w-full h-1.5 bg-[#060911] rounded-full overflow-hidden border border-[#1f2b3e]">
                    <div
                      style={{ width: `${ Math.max(4, Math.min(100, relPct)) }%` }}
                      className={
                        st.ownerRelationship >= 20
                          ? 'h-full bg-emerald-500'
                          : st.ownerRelationship < -50
                          ? 'h-full bg-rose-500'
                          : 'h-full bg-amber-500'
                      }
                    />
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#1f2b3e] text-xs font-mono text-emerald-400">
                  Buff: {getBuffLabel(st)}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#1f2b3e] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>
                    {fmtM2(st.salary)}/yr · {st.years}y ({fmtM2(buyout)} Buyout)
                  </span>
                  <button
                    onClick={() => onOpenHireModal(st)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 hover:text-[#060911] text-xs font-sans font-semibold text-white transition"
                  >
                    Replace / Hire
                  </button>
                </div>

                {(canPromoteOC || canPromoteDC) && (
                  <button
                    onClick={() => onPromotePositionCoach(st.id, canPromoteOC ? 'oc' : 'dc')}
                    className="w-full py-1.5 px-3 rounded bg-sky-600/20 hover:bg-sky-500 hover:text-[#060911] border border-sky-500/40 text-sky-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Promote Internally to {canPromoteOC ? 'Offensive Coordinator (OC)' : 'Defensive Coordinator (DC)'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

function gradeToNumSafe(g: string) {
  const arr = ['F', 'D', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];
  return Math.max(0, arr.indexOf(g));
}
