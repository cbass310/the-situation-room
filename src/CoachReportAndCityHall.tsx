import React from 'react';
import {
  ShieldAlert,
  Crosshair,
  HeartPulse,
  Landmark,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
} from 'lucide-react';
import {
  DefensiveGamePlanId,
  FranchiseOwner,
  LeagueState,
  MunicipalProposal,
  OffensiveGamePlanId,
  RpgNpcTarget,
} from './types';
import {
  DEFENSIVE_GAME_PLANS,
  OFFENSIVE_GAME_PLANS,
  evaluateCoachReport,
  extractDisplaySurname,
  fmtM,
} from './engine';
import { SceneArtBanner } from './SceneArtBanner';
import { NoirPortraitCard } from './NoirSvgStudio';

interface CoachReportProps {
  state: LeagueState;
  nextOpp: FranchiseOwner | null;
  onSelectOffPlan: (plan: OffensiveGamePlanId) => void;
  onSelectDefPlan: (plan: DefensiveGamePlanId) => void;
  onSelectIntensity: (intensity: LeagueState['gamePlan']['practiceIntensity']) => void;
  onOpenDepthChart?: () => void;
}

export const CoachWeeklyDossierPanel: React.FC<CoachReportProps> = ({
  state,
  nextOpp,
  onSelectOffPlan,
  onSelectDefPlan,
  onSelectIntensity,
  onOpenDepthChart,
}) => {
  const report = evaluateCoachReport(state, nextOpp);
  const hc = state.staff.find((s) => s.id === 'hc')!;
  const oc = state.staff.find((s) => s.id === 'oc')!;
  const dc = state.staff.find((s) => s.id === 'dc')!;
  const cmo = state.staff.find((s) => s.id === 'cmo')!;
  const scout = state.staff.find((s) => s.id === 'scout')!;

  const oppOffTendencyObj = nextOpp
    ? DEFENSIVE_GAME_PLANS.find((d) => d.id === nextOpp.offTendency)
    : null;
  const oppDefWeaknessObj = nextOpp
    ? OFFENSIVE_GAME_PLANS.find((o) => o.id === nextOpp.defWeakness)
    : null;

  return (
    <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-emerald-400">
            Week {state.week} Coaching Staff Intelligence Briefing
          </div>
          <h3 className="text-base font-bold text-white">
            Coach&apos;s Weekly Report &amp; Next-Week Game Plan Dossier
          </h3>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs">
          <div>
            <span className="text-slate-400">Sunday Tactical Sim Edge: </span>
            <span className="text-emerald-400 font-bold">+{report.simAdvantagePct.toFixed(1)}%</span>
          </div>
          {onOpenDepthChart && (
            <button
              onClick={onOpenDepthChart}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-emerald-600 hover:text-[#060911] text-white font-sans font-semibold transition whitespace-nowrap"
            >
              Adjust Depth Chart
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Report Grid: HC State of Team | OC & DC Tactical Audit | CMO Medical Triage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#1f2b3e] border-b border-[#1f2b3e]">
        {/* 1. Head Coach State of the Team */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              HC State of the Team ({hc.name})
            </span>
            <span className="text-xs font-mono text-slate-400">{hc.rating} OVR</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Locker Room Chemistry</div>
              <div
                className={`text-sm font-bold mt-0.5 ${
                  state.lockerRoomChemistry >= 75
                    ? 'text-emerald-400'
                    : state.lockerRoomChemistry >= 55
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {state.lockerRoomChemistry}% Cohesion
              </div>
            </div>
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Weakest Depth Unit</div>
              <div className="text-amber-400 font-bold text-sm mt-0.5 truncate" title={report.weakestUnit.name}>
                {report.weakestUnit.name} ({report.weakestUnit.avgOvr})
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-300 leading-relaxed">
            Flagged Unit Starters: <span className="font-mono text-slate-400">{report.weakestUnit.starterNames}</span>
          </div>

          <div className="pt-1">
            <div className="text-[11px] font-mono text-slate-400 mb-1.5">Weekly Practice Intensity</div>
            <div className="flex gap-1 bg-[#060911] p-1 rounded border border-[#1f2b3e]">
              {(['Light Walkthrough', 'Balanced Pro', 'Full-Pads Grind'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => onSelectIntensity(mode)}
                  className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold transition whitespace-nowrap ${
                    state.gamePlan.practiceIntensity === mode
                      ? 'bg-emerald-600 text-[#060911]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'Light Walkthrough' ? 'Light (-Fatigue)' : mode === 'Balanced Pro' ? 'Balanced' : 'Full-Pads (+XP)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. OC & DC Tactical Audit */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-sky-400" />
              OC &amp; DC Tactical Audit
            </span>
            <span className="text-xs font-mono text-slate-400">
              OC {oc.rating} · DC {dc.rating}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Pass Prot vs Blitz</div>
              <div className="text-emerald-400 font-bold text-sm mt-0.5">
                {report.passProtGrade} ({report.passProtScore})
              </div>
            </div>
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Red Zone Conv</div>
              <div className="text-white font-bold text-sm mt-0.5">{report.redZonePct}%</div>
            </div>
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Run Stop Rate</div>
              <div className="text-sky-400 font-bold text-sm mt-0.5">{report.runStopPct}%</div>
            </div>
          </div>

          <div className="text-xs text-slate-300 space-y-1 leading-relaxed">
            <div>
              <span className="text-slate-400 font-mono">OC Note ({oc.name}):</span> Scheme adaptation at{' '}
              <span className="text-emerald-400 font-mono">{oc.schemeAdaptation}%</span>. Pocket protection holds{' '}
              {report.passProtScore >= 82 ? 'cleanly against 5-man pressures.' : 'vulnerable to interior A-gap blitzes.'}
            </div>
            <div>
              <span className="text-slate-400 font-mono">DC Note ({dc.name}):</span> Front seven stops run at{' '}
              <span className="text-sky-400 font-mono">{report.runStopPct}%</span> efficiency on early downs.
            </div>
          </div>
        </div>

        {/* 3. Chief Medical Officer Triage Report */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-rose-400" />
              CMO Medical Triage ({cmo.name})
            </span>
            <span className="text-xs font-mono text-slate-400">Med Facility {state.stadium.medicalGrade}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Injured Starters</div>
              <div className={`font-bold text-sm mt-0.5 ${report.injuredStarters.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {report.injuredStarters.length} Out
              </div>
            </div>
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Snap Limits</div>
              <div className="text-amber-400 font-bold text-sm mt-0.5">{report.pitchCountPlayers.length} Active</div>
            </div>
            <div className="bg-[#0b101b] p-2.5 rounded border border-[#1f2b3e]">
              <div className="text-slate-500">Fatigue Alerts</div>
              <div className="text-slate-200 font-bold text-sm mt-0.5">{report.highFatiguePlayers.length} Players</div>
            </div>
          </div>

          <div className="text-xs text-slate-300 space-y-1">
            {report.injuredStarters.length > 0 ? (
              <div>
                <span className="text-rose-400 font-semibold">Starter Triage: </span>
                {report.injuredStarters
                  .slice(0, 3)
                  .map((p) => `${p.pos} ${p.name} (${p.injuryType}, ${p.injuryWeeks}w)`)
                  .join(' · ')}
              </div>
            ) : (
              <div className="text-emerald-400">All 1st-string depth chart starters are cleared for full Sunday snaps.</div>
            )}
            <div className="text-slate-400">
              Limited Snap Count Workload:{' '}
              {report.pitchCountPlayers
                .slice(0, 3)
                .map((p) => `${p.pos} ${p.name} (${p.durability} DUR)`)
                .join(' · ') || 'None'}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Next-Week Game Plan Selector */}
      <div className="p-4 bg-[#0b101b]/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h4 className="text-sm font-bold text-white">
              Interactive Next-Week Game Plan Selector{' '}
              {nextOpp ? `vs ${nextOpp.city} ${nextOpp.name} (${nextOpp.ovr} OVR)` : ''}
            </h4>
            {nextOpp ? (
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Head Scout ({scout.name}) Advance Tape: Opponent Defense is vulnerable to{' '}
                <strong className="text-emerald-400">{oppDefWeaknessObj?.title}</strong> · Opponent Offense leans on{' '}
                <strong className="text-sky-400">{oppOffTendencyObj?.countersTendency}</strong>
              </p>
            ) : (
              <p className="text-xs text-slate-400">Select offensive and defensive schemes for your next matchup.</p>
            )}
          </div>
          <div className="text-xs font-mono">
            {report.offCounters && report.defCounters ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Full Counter Locked (+8.0% Sim Advantage)
              </span>
            ) : report.offCounters || report.defCounters ? (
              <span className="text-amber-400 font-bold">Partial Counter Active (+5.0% Sim Advantage)</span>
            ) : (
              <span className="text-slate-400">Base Execution (+2.0% Sim Advantage)</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Offensive Game Plans */}
          <div>
            <div className="text-xs font-semibold text-emerald-400 mb-2 flex items-center justify-between">
              <span>1. Select Offensive Game Plan (OC {oc.name})</span>
              {report.offCounters && <span className="font-mono text-[11px]">Counters Opponent Defense (+4%)</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OFFENSIVE_GAME_PLANS.map((plan) => {
                const active = state.gamePlan.offensivePlan === plan.id;
                const isCounter = nextOpp && nextOpp.defWeakness === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => onSelectOffPlan(plan.id)}
                    className={`p-3 rounded-lg border text-left transition ${
                      active
                        ? 'bg-emerald-600/20 border-emerald-500'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span>{plan.title}</span>
                      {isCounter && <span className="text-[10px] font-mono text-emerald-400">SCOUT PICK</span>}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">{plan.desc}</div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1.5">
                      Key Unit: {plan.focusUnit} · Targets: {plan.targetWeakness}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Defensive Game Plans */}
          <div>
            <div className="text-xs font-semibold text-sky-400 mb-2 flex items-center justify-between">
              <span>2. Select Defensive Game Plan (DC {dc.name})</span>
              {report.defCounters && <span className="font-mono text-[11px]">Counters Opponent Offense (+4%)</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEFENSIVE_GAME_PLANS.map((plan) => {
                const active = state.gamePlan.defensivePlan === plan.id;
                const isCounter = nextOpp && nextOpp.offTendency === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => onSelectDefPlan(plan.id)}
                    className={`p-3 rounded-lg border text-left transition ${
                      active
                        ? 'bg-sky-600/20 border-sky-500'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span>{plan.title}</span>
                      {isCounter && <span className="text-[10px] font-mono text-sky-400">SCOUT PICK</span>}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">{plan.desc}</div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1.5">
                      Key Unit: {plan.focusUnit} · Counters: {plan.countersTendency}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CITY COUNCIL, MAYOR RELATIONS & MUNICIPAL TAX / STADIUM SUBSIDY PANEL
// ============================================================================
interface CityHallPanelProps {
  state: LeagueState;
  onLobbyCityHall: (action: 'youth_charity' | 'luxury_box' | 'relocation_rumor') => void;
  onCallCouncilVote: (proposalId: MunicipalProposal['id']) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  columnMode?: boolean;
}

export const CityHallLeadershipPortraitStrip: React.FC<{
  state: LeagueState;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({ state, onOpenRpgModal }) => {
  const { cityHall } = state;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const rawMayorName = (cityHall.mayorName || 'City Mayor').replace(/^(Mayor\s+)+/i, '').trim();
  const yesVotes = cityHall.council.filter((m) => m.supportScore >= 55).length;
  const mayorSupports = cityHall.mayorApproval >= 55;

  return (
    <div
      data-testid="city-hall-leadership-portrait-strip"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded font-mono text-[10px] font-black uppercase bg-amber-500/20 border border-amber-500/45 text-amber-300">
            Mayor &amp; City Council
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            Click any portrait for face-to-face RPG negotiations
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-slate-300">
            Mayor{' '}
            <strong className={mayorSupports ? 'text-emerald-400' : 'text-rose-400'}>
              {cityHall.mayorApproval}%
            </strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-slate-300">
            Roll Call{' '}
            <strong className={yesVotes >= 4 ? 'text-emerald-400' : 'text-amber-300'}>
              {yesVotes}/7 YES
            </strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 items-stretch">
        {/* Mayor Portrait Card */}
        <button
          type="button"
          data-testid="city-hall-portrait-mayor"
          onClick={() =>
            onOpenRpgModal?.({
              entityType: 'COUNCIL_MAYOR',
              entityId: 'MAYOR',
              forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
            })
          }
          title={`Mayor ${rawMayorName} · Approval ${cityHall.mayorApproval}% — Click for RPG Dialogue`}
          className="rounded-lg bg-[#0b101b] hover:bg-[#162033] border border-amber-500/45 hover:border-amber-400 p-1.5 flex flex-col items-center justify-between gap-1 text-center transition cursor-pointer min-w-0"
        >
          <span className="px-1.5 py-0.5 rounded border font-mono text-[9px] font-black leading-none bg-amber-500/20 text-amber-300 border-amber-500/45">
            MAYOR
          </span>
          <NoirPortraitCard
            personId={`${state.userTeamId}_mayor_${rawMayorName}`}
            name={rawMayorName}
            roleLabel="City Mayor"
            entityType="COUNCIL_MAYOR"
            age={54}
            teamColor={userTeam?.color || '#f59e0b'}
            teamAbbr={userTeam?.abbr}
            size="sm"
            hideBottomStamp
            className="!w-14 !h-16"
          />
          <div className="w-full min-w-0">
            <div className="text-[10px] font-bold text-white truncate leading-tight">
              {extractDisplaySurname(rawMayorName)}
            </div>
            <div className="text-[9px] font-mono text-slate-400 truncate">
              City Hall
            </div>
          </div>
          <div
            className={`px-1.5 py-0.5 rounded-full border font-mono text-[9px] font-black tabular-nums leading-none whitespace-nowrap ${
              mayorSupports
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-rose-500/20 border-rose-400 text-rose-300'
            }`}
          >
            {mayorSupports ? 'YES' : 'NO'} · {cityHall.mayorApproval}%
          </div>
        </button>

        {/* All 7 City Council Members */}
        {cityHall.council.slice(0, 7).map((m, idx) => {
          const votesYes = m.supportScore >= 55;
          const distShort = `D${idx + 1}`;
          return (
            <button
              key={m.id}
              type="button"
              data-testid={`city-hall-portrait-${m.id}`}
              onClick={() =>
                onOpenRpgModal?.({
                  entityType: 'COUNCIL_MAYOR',
                  entityId: m.id,
                })
              }
              title={`${m.name} (${m.district} · ${m.faction}) · ${votesYes ? 'YES' : 'NO'} (${m.supportScore}%) — Click for RPG Dialogue`}
              className="rounded-lg bg-[#0b101b] hover:bg-[#162033] border border-[#1f2b3e] hover:border-emerald-500/50 p-1.5 flex flex-col items-center justify-between gap-1 text-center transition cursor-pointer min-w-0"
            >
              <span className="px-1.5 py-0.5 rounded border font-mono text-[9px] font-black leading-none bg-sky-500/15 text-sky-300 border-sky-500/40">
                {distShort}
              </span>
              <NoirPortraitCard
                personId={`${state.userTeamId}_council_${m.id}_${m.name}`}
                name={m.name}
                roleLabel={`Council · ${m.district}`}
                entityType="COUNCIL_MAYOR"
                age={42 + ((idx * 5) % 21)}
                teamColor={userTeam?.color || '#38bdf8'}
                teamAbbr={userTeam?.abbr}
                size="sm"
                hideBottomStamp
                className="!w-14 !h-16"
              />
              <div className="w-full min-w-0">
                <div className="text-[10px] font-bold text-white truncate leading-tight">
                  {extractDisplaySurname(m.name)}
                </div>
                <div className="text-[9px] font-mono text-slate-400 truncate">
                  {m.district}
                </div>
              </div>
              <div
                className={`px-1.5 py-0.5 rounded-full border font-mono text-[9px] font-black tabular-nums leading-none whitespace-nowrap ${
                  votesYes
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-400 text-rose-300'
                }`}
              >
                {votesYes ? 'YES' : 'NO'} · {m.supportScore}%
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const CityCouncilPoliticsPanel: React.FC<CityHallPanelProps> = ({
  state,
  onLobbyCityHall,
  onCallCouncilVote,
  onOpenRpgModal,
  columnMode = false,
}) => {
  const { cityHall } = state;
  const yesVotes = cityHall.council.filter((c) => c.supportScore >= 55).length;
  const presCivic = state.cSuite?.president?.civicLobbying || 80;
  const civicBoostPct = Math.min(20, Math.max(10, Math.round(10 + ((presCivic - 70) / 29) * 10)));
  const cleanMayorTitle = /^Mayor\s+/i.test(cityHall.mayorName || '')
    ? cityHall.mayorName
    : `Mayor ${cityHall.mayorName}`;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  return (
    <div
      data-testid="city-hall-council-mayor-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden"
    >
      <SceneArtBanner
        sceneId="cityHall"
        heightClass={columnMode ? 'h-28 sm:h-32' : 'h-36 sm:h-44'}
        teamColor={userTeam?.color}
        isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
        className="rounded-none border-x-0 border-t-0"
      >
        <div className="flex flex-wrap items-end justify-between gap-2 w-full">
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
              City Hall · Mayor &amp; Council Chambers
            </div>
            <div className="text-sm sm:text-base font-extrabold text-white drop-shadow leading-snug">
              {userTeam?.city || 'Metro'} Municipal Council &amp; {cleanMayorTitle}
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700/80 text-[10.5px] font-mono text-emerald-300 font-bold backdrop-blur-sm shrink-0">
            Mayor {cityHall.mayorApproval}% · {yesVotes}/7 YES
          </span>
        </div>
      </SceneArtBanner>
      <div className="p-3.5 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-mono font-bold">
              Civic Lobbying +{civicBoostPct}%
            </span>
          </div>
          <h3 className="text-sm font-bold text-white flex flex-wrap items-center gap-1.5 mt-1">
            <Landmark className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <button
              type="button"
              onClick={() =>
                onOpenRpgModal?.({
                  entityType: 'COUNCIL_MAYOR',
                  entityId: 'MAYOR',
                  forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                })
              }
              className="text-amber-300 hover:text-amber-200 underline decoration-dotted underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              title="Click to open Face-to-Face RPG Dialogue with the Mayor"
            >
              <span>{cleanMayorTitle}</span>
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
            </button>
          </h3>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs shrink-0">
          <div>
            <span className="text-slate-400">Approval </span>
            <span
              className={`font-bold ${
                cityHall.mayorApproval >= 60
                  ? 'text-emerald-400'
                  : cityHall.mayorApproval >= 40
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {cityHall.mayorApproval}%
            </span>
          </div>
          <div>
            <span className={`font-bold ${yesVotes >= 4 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {yesVotes}/7 YES
            </span>
          </div>
        </div>
      </div>

      <div
        className={
          columnMode
            ? 'divide-y divide-[#1f2b3e]'
            : 'grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[#1f2b3e]'
        }
      >
        {/* Left: 7-Member City Council & Lobbying Actions */}
        <div className={`${columnMode ? '' : 'xl:col-span-5'} p-3.5 space-y-3.5`}>
          <div>
            <div className="text-xs font-semibold text-white mb-2 flex items-center justify-between">
              <span>7-Member City Council Roll Call (55+ Support Votes YES)</span>
              <span className="text-[10px] font-mono text-amber-300">Click Any Member for RPG Dialogue</span>
            </div>
            <div className="divide-y divide-[#1f2b3e] border border-[#1f2b3e] rounded-lg bg-[#0b101b]">
              {cityHall.council.map((m) => {
                const votesYes = m.supportScore >= 55;
                return (
                  <div key={m.id} className="px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-900/70 transition">
                    <div>
                      <button
                        onClick={() =>
                          onOpenRpgModal?.({
                            entityType: 'COUNCIL_MAYOR',
                            entityId: m.id,
                          })
                        }
                        className="font-semibold text-white hover:text-amber-300 underline decoration-dotted underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer text-left"
                        title={`Open Face-to-Face RPG Dialogue with ${m.name}`}
                      >
                        <span>{m.name}</span>
                        <MessageSquare className="w-3 h-3 text-amber-400" />
                      </button>
                      <div className="text-[11px] text-slate-400">
                        {m.faction} · {m.district}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className={`font-bold ${votesYes ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {votesYes ? 'YES' : 'NO'} ({m.supportScore}%)
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">City Hall Lobbying &amp; Leverage Actions</div>
            <button
              onClick={() => onLobbyCityHall('youth_charity')}
              className="w-full p-3 rounded-lg bg-[#0b101b] hover:bg-emerald-600/15 border border-[#1f2b3e] hover:border-emerald-500 text-left transition"
            >
              <div className="flex justify-between text-xs font-bold text-white">
                <span>Fund Youth Football &amp; City Charity Foundation</span>
                <span className="font-mono text-emerald-400">-$2.0M Cash</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                +14% Community Advocates support · +12% Mayor Approval · +2% Fan Morale
              </div>
            </button>

            <button
              onClick={() => onLobbyCityHall('luxury_box')}
              className="w-full p-3 rounded-lg bg-[#0b101b] hover:bg-sky-600/15 border border-[#1f2b3e] hover:border-sky-500 text-left transition"
            >
              <div className="flex justify-between text-xs font-bold text-white">
                <span>Host Mayor &amp; Council in Owner&apos;s Luxury Box</span>
                <span className="font-mono text-sky-400">-$0.5M Cash</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                +12% Pro-Business Boosters support · +6% Fiscal Conservatives · +5% Mayor Approval
              </div>
            </button>

            <button
              onClick={() => onLobbyCityHall('relocation_rumor')}
              className="w-full p-3 rounded-lg bg-[#0b101b] hover:bg-amber-600/15 border border-[#1f2b3e] hover:border-amber-500 text-left transition"
            >
              <div className="flex justify-between text-xs font-bold text-amber-400">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Float Subtle Out-of-State Relocation Rumor to Media
                </span>
                <span className="font-mono">$0 Cost</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                +20% pressure on Fiscal Conservatives &amp; Boosters to pass tax breaks · Costs -12% Fan Morale
              </div>
            </button>
          </div>
        </div>

        {/* Right / Bottom: 3 Municipal Bills */}
        <div className={`${columnMode ? '' : 'xl:col-span-7'} p-3.5 space-y-2.5`}>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-white">
              Municipal Ordinances &amp; Tax Abatements (4/7 YES)
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {[
                cityHall.taxAbatementActive && '$10M/yr Tax Abatement',
                cityHall.transitGrantActive && 'Transit Grant',
                cityHall.hotelCoFundAvailable && '50% Hotel Co-Fund',
              ]
                .filter(Boolean)
                .join(' · ') || 'No active subsidies'}
            </span>
          </div>

          <div className="space-y-2.5">
            {cityHall.proposals.map((bill) => (
              <div key={bill.id} className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] font-mono text-slate-400 mb-0.5">
                      Ordinance ·{' '}
                      <span
                        className={
                          bill.status === 'PASSED'
                            ? 'text-emerald-400 font-bold'
                            : bill.status === 'REJECTED'
                            ? 'text-rose-400 font-bold'
                            : 'text-amber-400 font-bold'
                        }
                      >
                        {bill.status}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white leading-snug">
                      {(bill.title || '').replace(/\bNFLPA\b/gi, 'NFPG').replace(/\bNFL\b/gi, 'NFU')}
                    </h4>
                    <div className="text-[11px] font-mono text-emerald-400 mt-1">
                      {(bill.effectLabel || '').replace(/\bNFLPA\b/gi, 'NFPG').replace(/\bNFL\b/gi, 'NFU')}
                    </div>
                  </div>

                  {bill.status === 'PENDING' ? (
                    <button
                      onClick={() => onCallCouncilVote(bill.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Call Vote ({yesVotes}/7)
                    </button>
                  ) : bill.status === 'REJECTED' ? (
                    <button
                      onClick={() => onCallCouncilVote(bill.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Re-Submit ({yesVotes}/7)
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono text-emerald-400 font-bold shrink-0">ENACTED</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
