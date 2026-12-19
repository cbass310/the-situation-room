import React, { useEffect, useRef, useState } from 'react';
import {
  BroadcastPlayFilmRecord,
  DefShellConceptId,
  FilmDriveArrowPoint,
  FilmPlayCategory,
  FilmPlayType,
  OffPlayConceptId,
  buildKeyMatchupsForPlay,
  buildMatchedAnalystComment,
  recordLivePlayFilm,
} from './broadcastFilmEngine';
import { PlayChalkboardModal } from './PlayChalkboardModal';
import { ComicNoirAvatar } from './NoirSvgStudio';
import {
  computeCoachingAndSchemeFitModifier,
  computeStadiumWeatherImpact,
} from './simBalanceEngine';
import {
  createGamecastSessionSeed,
  createGamecastSnapRng,
  rollGamecastCoinToss,
  rollGamecastKickoffOutcome,
  rollGamecastSnapOutcome,
} from './gamecastPrng';
import {
  ShieldAlert,
  Crosshair,
  Sparkles,
  Users,
  Calendar,
  Activity,
  Award,
  Mic,
  Radio,
  Play,
  FastForward,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Flame,
  TrendingUp,
  MessageSquare,
  Briefcase,
  Layers,
  Music,
} from 'lucide-react';
import {
  BroadcastSlotId,
  CareerStartModeId,
  ChristmasTravelOptionId,
  CoachCareerSkillId,
  DefensiveSubPackageId,
  FranchiseOwner,
  GamecastCompletedOverride,
  GamecastLiveBoxSnapshot,
  LeagueState,
  OffensiveSubPackageId,
  PodiumSpeakerId,
  PracticeDrillId,
  PracticeFacilityAccessPolicy,
  PressConferenceMoodId,
  RpgNpcTarget,
  ScheduledGame,
  SidelineTacticalReactionId,
  WeeklyPrepDayId,
  GamecastRedPhoneDirectiveId,
} from './types';
import { SceneArtBanner } from './SceneArtBanner';
import {
  BROADCAST_SLOT_META,
  DEFENSIVE_SUB_PACKAGE_CATALOG,
  OFFENSIVE_SUB_PACKAGE_CATALOG,
  PODIUM_MOOD_CATALOG,
  PRACTICE_DRILL_CATALOG,
  buildInitialCoachCareerSkills,
  buildInitialFiveWayApproval,
  buildInitialFormationSubPackages,
  buildInitialWeeklyPrepSchedule,
  buildStageSyncedBeatCorpsQuestion,
  buildStageSyncedPlayerInterviewTopics,
  evaluateBears31StaffMetrics,
  evaluateJointHcGmDossier,
  evaluatePracticeFacilityMetrics,
  evaluateTwoWayIronmanMetrics,
  evaluateWeeklyPrepBalance,
  fmtM2,
  formatCanonicalCalendarLabel,
  isHolidayHostBroadcastSlot,
  isStaffSeatNameVacant,
  playExecutiveSoundCue,
} from './engine';
import { ChristmasFamilyTravelCard } from './HolidayBroadcastGauntletPanel';
import { PracticeFacilityAccessPolicyToggleCard } from './PracticeFacilityCampusPanel';
import {
  BroadcastNetworkLogoSvg,
  resolveBroadcastNetworkBrand,
} from './broadcastNetworkBranding';

// ============================================================================
// 1. JOINT HC & GM CONDITION-BASED REPORT, 4 MATCHUP GRADES & 5-WAY APPROVAL
// ============================================================================

interface JointHcGmConditionDossierPanelProps {
  state: LeagueState;
  nextOpp: FranchiseOwner | null;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onTrainCoachCareerSkill: (skillId: CoachCareerSkillId) => void;
  onSignFreeAgentFit?: (playerId: string) => void;
}

export const JointHcGmConditionDossierPanel: React.FC<
  JointHcGmConditionDossierPanelProps
> = ({
  state,
  nextOpp,
  onOpenRpgModal,
  onTrainCoachCareerSkill,
  onSignFreeAgentFit,
}) => {
  const dossier = evaluateJointHcGmDossier(state, nextOpp);
  const approval = state.fiveWayApproval || buildInitialFiveWayApproval();
  const skills = state.coachCareerSkills || buildInitialCoachCareerSkills();
  const hc = state.staff.find((s) => s.id === 'hc') || state.staff[0];
  const gm = state.staff.find((s) => s.id === 'gm') || state.staff[0];

  const gradeBadgeColor = (g: string) => {
    if (g.startsWith('A'))
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (g.startsWith('B'))
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    if (g.startsWith('C'))
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  };

  const clampPct = (v: number) => Math.min(100, Math.max(0, Math.round(v)));
  const liveFanPulse = clampPct(state.fanMorale ?? approval.fanPulse ?? 76);
  const fiveWayItems = [
    {
      label: '1. Owner Trust',
      value: clampPct(approval.ownerTrust),
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
    },
    {
      label: '2. Players / Locker Room',
      value: clampPct(approval.lockerRoomApproval),
      color: 'bg-sky-500',
      textColor: 'text-sky-400',
    },
    {
      label: '3. Coaching Staff',
      value: clampPct(approval.coachingStaffApproval),
      color: 'bg-purple-500',
      textColor: 'text-purple-400',
    },
    {
      label: '4. Media Approval',
      value: clampPct(approval.mediaApproval),
      color: 'bg-amber-500',
      textColor: 'text-amber-400',
    },
    {
      label: '5. Fan Pulse',
      value: liveFanPulse,
      color: 'bg-rose-500',
      textColor: 'text-rose-400',
    },
  ];

  return (
    <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden space-y-0">
      {/* Header Banner */}
      <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold uppercase">
              CONDITION-ADAPTIVE EXECUTIVE DOSSIER
            </span>
            <span className="text-xs font-mono text-amber-300 font-semibold">
              {dossier.seasonStageBadge}
            </span>
          </div>
          <h4 className="text-sm font-bold text-white mt-1">
            Joint HC ({hc.name}) &amp; GM ({gm.name}) State of the Franchise Dossier &amp; 5-Way Approval
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-2.5 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-xs font-mono">
            HC/GM Philosophy Alignment:{' '}
            <strong className="text-emerald-400">
              {dossier.philosophyAlignmentPct}%
            </strong>
          </div>
          <button
            onClick={() =>
              onOpenRpgModal({
                entityType: 'STAFF',
                entityId: 'gm',
                contextPayload: {
                  philosophyAlignmentPct: dossier.philosophyAlignmentPct,
                },
              })
            }
            className="px-2.5 py-1 rounded bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/40 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Talk to GM {gm.name}
          </button>
          <button
            onClick={() =>
              onOpenRpgModal({
                entityType: 'STAFF',
                entityId: 'hc',
                contextPayload: {
                  philosophyAlignmentPct: dossier.philosophyAlignmentPct,
                },
              })
            }
            className="px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Talk to HC {hc.name}
          </button>
        </div>
      </div>

      {/* 5-Way Approval Bar */}
      <div className="p-4 bg-[#080d17] border-b border-[#1f2b3e]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
            5-Way Franchise Approval Telemetry (Owner · Players · Coaches · Media · Fans)
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            Composite Approval:{' '}
            <strong className="text-emerald-400">
              {Math.round(
                (approval.ownerTrust +
                  approval.lockerRoomApproval +
                  approval.coachingStaffApproval +
                  approval.mediaApproval +
                  liveFanPulse) /
                  5
              )}
              %
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {fiveWayItems.map((item) => (
            <div
              key={item.label}
              className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 truncate">{item.label}</span>
                <span className={`font-bold ${item.textColor}`}>
                  {item.value}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#060911] rounded-full overflow-hidden mt-1.5">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }}
                  className={`h-full ${item.color}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3-Column Joint HC/GM Dossier Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#1f2b3e]">
        {/* Column 1: Roster & Front-Office Alignment Card */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-emerald-400" />
              Roster &amp; Front-Office Alignment Card
            </span>
            <span className="text-[11px] font-mono text-emerald-400">
              Top 3 Needs &amp; FA Fits
            </span>
          </div>

          <div className="space-y-2 text-xs bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
            <p className="text-slate-300 leading-relaxed italic">
              {dossier.hcConditionMemo}
            </p>
            <p className="text-sky-300 leading-relaxed italic pt-1.5 border-t border-[#1f2b3e]">
              {dossier.gmConditionMemo}
            </p>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 mb-1.5">
              GM &amp; HC Top 3 Positional Draft / Free-Agency Needs:
            </div>
            <div className="grid grid-cols-3 gap-2">
              {dossier.top3PositionalNeeds.map((n, idx) => (
                <div
                  key={n.pos}
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 text-xs font-mono"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-amber-400 font-bold">
                      #{idx + 1} {n.pos}
                    </span>
                    <span className="text-slate-400 text-[10px]">
                      {n.starterOvr} OVR
                    </span>
                  </div>
                  <div className="text-[11px] text-white truncate mt-0.5 font-sans">
                    {n.starterName}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Depth: {n.depthCount} active
                  </div>
                </div>
              ))}
            </div>
          </div>

          {dossier.freeAgentSchemeFits.length > 0 && (
            <div>
              <div className="text-[11px] font-mono text-slate-400 mb-1">
                Recommended Street Free-Agent Scheme Fits:
              </div>
              <div className="space-y-1.5">
                {dossier.freeAgentSchemeFits.map((fa) => (
                  <div
                    key={fa.id}
                    className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs font-mono"
                  >
                    <div className="truncate">
                      <span className="text-emerald-400 font-bold">
                        {fa.player.pos}
                      </span>{' '}
                      <span className="text-white font-sans font-semibold">
                        {fa.player.name}
                      </span>{' '}
                      <span className="text-slate-400">
                        ({fa.player.ovr} OVR · {fmtM2(fa.player.baseSalary)}/yr)
                      </span>
                    </div>
                    {onSignFreeAgentFit && (
                      <button
                        onClick={() => onSignFreeAgentFit(fa.id)}
                        className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] text-[10px] font-bold transition shrink-0 cursor-pointer"
                      >
                        Sign Fit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Column 2: 4 Opponent Matchup Grades (A+ to F) */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-sky-400" />
              Opponent Matchup Grades (A+ to F)
            </span>
            <span className="text-[11px] font-mono text-sky-400">
              {nextOpp ? `vs ${nextOpp.city} (${nextOpp.ovr} OVR)` : 'Bye / Offseason'}
            </span>
          </div>

          <div className="space-y-2.5">
            {dossier.matchupGrades.map((mg) => (
              <div
                key={mg.id}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {mg.title}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    {mg.detail}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md border font-mono text-sm font-extrabold shrink-0 ${gradeBadgeColor(
                    mg.grade
                  )}`}
                >
                  {mg.grade}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: Multi-Year Coaching Career Skill Progression XP */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Coaching Career RPG Skill Progression
            </span>
            <span className="text-[11px] font-mono text-amber-300">
              Multi-Year Skill Tree
            </span>
          </div>

          <div className="space-y-2">
            {skills.map((sk) => (
              <div
                key={sk.skillId}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono text-[10px] font-bold">
                      {sk.holderRole}
                    </span>
                    <span className="text-xs font-bold text-white">
                      {sk.label}
                    </span>
                    <span className="text-[10px] font-mono text-amber-400 font-bold">
                      Tier {sk.tier}/5
                    </span>
                  </div>
                  <button
                    onClick={() => onTrainCoachCareerSkill(sk.skillId)}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-[10px] font-bold transition cursor-pointer"
                    title="Invest Weekly Clinic Study (+25 Skill XP)"
                  >
                    +25 XP Clinic
                  </button>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {sk.effectSummary}
                </div>
                <div className="w-full h-1.5 bg-[#060911] rounded-full overflow-hidden flex items-center">
                  <div
                    style={{ width: `${sk.xp}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-amber-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MONDAY-THROUGH-FRIDAY DAY-BY-DAY PRACTICE & FILM SCHEDULER
// ============================================================================

interface MondayToFridayPracticeAndFilmPlannerProps {
  state: LeagueState;
  onAssignDayDrill: (day: WeeklyPrepDayId, drillId: PracticeDrillId) => void;
  onApplyPresetWeek: (
    preset:
      | 'BALANCED_PRO'
      | 'ANTI_BLITZ_FILM'
      | 'TRENCH_BUMP_GRIND'
      | 'SHORT_WEEK_CRYO_RECOVERY'
  ) => void;
  onSelectChristmasTravel?: (optionId: ChristmasTravelOptionId) => void;
  onSetAccessPolicy?: (policy: PracticeFacilityAccessPolicy) => void;
}

export const MondayToFridayPracticeAndFilmPlanner: React.FC<
  MondayToFridayPracticeAndFilmPlannerProps
> = ({
  state,
  onAssignDayDrill,
  onApplyPresetWeek,
  onSelectChristmasTravel,
  onSetAccessPolicy,
}) => {
  const [activePresetKey, setActivePresetKey] = useState<'SHORT' | 'BALANCED' | 'LONG'>(
    'BALANCED'
  );

  const schedule = state.weeklyPrepSchedule || buildInitialWeeklyPrepSchedule();
  const currentWeekGames = state.schedule?.[Math.max(0, state.week - 1)] || [];
  const currentUserGame = currentWeekGames.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const effectiveSlot: BroadcastSlotId =
    state.phase === 'Regular Season'
      ? currentUserGame?.broadcastSlot || 'REGIONAL_1PM'
      : 'REGIONAL_1PM';
  const effectiveSlotMeta = BROADCAST_SLOT_META[effectiveSlot];

  const balance = evaluateWeeklyPrepBalance(schedule, effectiveSlot, state.practiceFacility);
  const pfMetrics = evaluatePracticeFacilityMetrics(state);
  const isWedThanksgivingEve = effectiveSlot === 'THANKSGIVING_EVE_NETFLIX';
  const isChristmasDay = effectiveSlot === 'CHRISTMAS_NETFLIX';
  const isThuShortWeek =
    effectiveSlot === 'TNF' ||
    effectiveSlot === 'THANKSGIVING_EARLY_CBS' ||
    effectiveSlot === 'THANKSGIVING_LATE_FOX' ||
    effectiveSlot === 'THANKSGIVING_NIGHT_NBC';
  const isCompressedWed = isWedThanksgivingEve || isChristmasDay;
  const miniByeActiveNow =
    state.holidayGauntlet?.miniByeRecoveryActiveForWeek === state.week;

  const daysMeta: { id: WeeklyPrepDayId; label: string; subtitle: string }[] = [
    { id: 'MON', label: 'Monday', subtitle: 'Tape Review & Install' },
    {
      id: 'TUE',
      label: 'Tuesday',
      subtitle: isCompressedWed
        ? 'Final Walk-Through & Cryo'
        : 'Base Downs & Trench',
    },
    { id: 'WED', label: 'Wednesday', subtitle: 'Passing & Coverage' },
    { id: 'THU', label: 'Thursday', subtitle: '3rd Down & Blitz Pickup' },
    { id: 'FRI', label: 'Friday', subtitle: 'Red-Zone & Walkthrough' },
  ];

  const getLockedDayBanner = (dayId: WeeklyPrepDayId) => {
    if (isWedThanksgivingEve) {
      if (dayId === 'WED') {
        return {
          mode: 'GAMEDAY' as const,
          title: '🏈 GAME DAY: THANKSGIVING EVE ON CINESTREAM',
          detail:
            'Global Wednesday Night Showcase across 200+ countries (3-Day Turnaround). Practice slots locked.',
        };
      }
      if (dayId === 'THU' || dayId === 'FRI') {
        return {
          mode: 'MINIBYE' as const,
          title: '🛋️ POST-GAME 10-DAY MINI-BYE RECOVERY',
          detail:
            '+18% Roster Health Recovery & accelerated injury rehab active heading into Week 13.',
        };
      }
    }
    if (isChristmasDay) {
      if (dayId === 'WED') {
        return {
          mode: 'GAMEDAY' as const,
          title: '🎄 GAME DAY: CHRISTMAS DAY ON CINESTREAM',
          detail:
            'Dec 25 Global CineStream Doubleheader. Execute holiday travel charter below to protect locker room morale.',
        };
      }
      if (dayId === 'THU' || dayId === 'FRI') {
        return {
          mode: 'MINIBYE' as const,
          title: '🛋️ POST-GAME HOLIDAY MINI-BYE RECOVERY',
          detail:
            '+18% Roster Health Recovery & cryo treatment ahead of Week 17 playoff push.',
        };
      }
    }
    if (isThuShortWeek) {
      if (dayId === 'THU') {
        return {
          mode: 'GAMEDAY' as const,
          title: `🏈 GAME DAY: ${effectiveSlotMeta.shortLabel}`,
          detail:
            'Short-week Thursday kickoff. Keep Mon-Wed reps crisp to avoid -10% legs fatigue.',
        };
      }
      if (dayId === 'FRI') {
        return {
          mode: 'MINIBYE' as const,
          title: '🛋️ POST-GAME 10-DAY MINI-BYE RECOVERY',
          detail:
            '+18% Roster Health Recovery for next week following Thursday action.',
        };
      }
    }
    return null;
  };

  return (
    <div
      data-testid="practice-planner-3zone-layout"
      className="space-y-4"
    >
      {/* Top 2-Column Split: Left ~70% Mon-Fri Practice Planner | Right ~30% Sticky Weekly Prep Balance Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#1f2b3e]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-sky-300 font-bold">
                  MON–FRI PRACTICE PLANNER
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span
                  className={
                    balance.isShortWeek
                      ? 'text-rose-300 font-bold'
                      : 'text-emerald-400'
                  }
                >
                  {balance.isShortWeek
                    ? `Short-Week Turnaround (${effectiveSlotMeta.shortLabel})`
                    : 'Standard Weekly Prep'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">
                Daily Position Group Drills &amp; Intensity Schedule
              </h4>
            </div>

            {/* 3 Clean Preset Buttons: Short Week | Balanced Week | Long Week */}
            <div
              data-testid="practice-planner-3presets-bar"
              className="flex items-center gap-1.5 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]"
            >
              <button
                type="button"
                data-testid="practice-preset-short-week"
                onClick={() => {
                  setActivePresetKey('SHORT');
                  onApplyPresetWeek('SHORT_WEEK_CRYO_RECOVERY');
                }}
                title="Cryo recovery, walkthroughs & film study (-2% legs fatigue on short/holiday weeks)"
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                  activePresetKey === 'SHORT'
                    ? 'bg-cyan-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                Short Week
              </button>
              <button
                type="button"
                data-testid="practice-preset-balanced-week"
                onClick={() => {
                  setActivePresetKey('BALANCED');
                  onApplyPresetWeek('BALANCED_PRO');
                }}
                title="Balanced install, 7-on-7 passing, red-zone & controlled pads"
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                  activePresetKey === 'BALANCED'
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                Balanced Week
              </button>
              <button
                type="button"
                data-testid="practice-preset-long-week"
                onClick={() => {
                  setActivePresetKey('LONG');
                  onApplyPresetWeek('TRENCH_BUMP_GRIND');
                }}
                title="Full pads trench work, bump-and-run press & anti-blitz install for extra prep days"
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                  activePresetKey === 'LONG'
                    ? 'bg-amber-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                Long Week
              </button>
            </div>
          </div>

          {/* Active 10-Day Mini-Bye Recovery Banner */}
          {miniByeActiveNow && (
            <div className="p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/45 text-xs font-mono text-emerald-200 flex items-center justify-between gap-2">
              <span>
                🛋️ <strong>10-DAY MINI-BYE RECOVERY ACTIVE:</strong> +18% Roster Health Recovery and accelerated soft-tissue rehab this week.
              </span>
            </div>
          )}

          {/* Compact HQ Campus Weather Protection & Sleep Pods Telemetry */}
          <div
            className={`p-2.5 rounded-xl border text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 ${
              pfMetrics.weatherDisruptionActive
                ? 'bg-rose-950/30 border-rose-500/45 text-rose-200'
                : pfMetrics.weatherProtected
                ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300'
            }`}
          >
            <span>
              <strong>HQ CAMPUS (TIER {pfMetrics.pf.tier}):</strong> {pfMetrics.weatherMeta.label} ·{' '}
              {pfMetrics.weatherDisruptionActive
                ? 'Outdoor Exposure: -50% Drill XP & +12% Soft-Tissue Risk'
                : pfMetrics.weatherProtected
                ? `Weather Immune · Drill XP ${Math.round(pfMetrics.totalPracticeXpMult * 100)}%${
                    pfMetrics.facilityInjuryReductionPct > 0
                      ? ` · -${pfMetrics.facilityInjuryReductionPct}% Injury Risk`
                      : ''
                  }`
                : 'Clear outdoor conditions · 100% Base Drill XP'}
            </span>
            {balance.sleepPodsActive && (
              <span className="text-indigo-300 font-bold whitespace-nowrap">
                Sleep Pods Active (-50% Short-Week Fatigue)
              </span>
            )}
          </div>

          {/* Compressed Short-Week Fatigue Warning or Mitigation Status */}
          {balance.isShortWeek && (
            <div
              className={`p-2.5 rounded-xl border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                balance.hasFullPadsOnShortWeek
                  ? 'bg-rose-950/40 border-rose-500/60 text-rose-200'
                  : balance.hasFilmAndWalkthroughRecovery
                  ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                  : 'bg-amber-950/35 border-amber-500/50 text-amber-200'
              }`}
            >
              <span>
                {balance.hasFullPadsOnShortWeek
                  ? `⚠️ SHORT-WEEK FATIGUE ALERT: Full pads on a 3-day turnaround inflicts -${balance.shortWeekLegsFatiguePenaltyPct}% Game-Day Legs Fatigue. Switch to Short Week preset.`
                  : balance.hasFilmAndWalkthroughRecovery
                  ? `✅ SHORT-WEEK MITIGATED: Film + Walkthrough + Cryo cuts legs fatigue from -15% down to -2%.`
                  : `⚡ SHORT-WEEK TURNAROUND (-${balance.shortWeekLegsFatiguePenaltyPct}% Legs): Switch to Short Week preset to cut fatigue down to -2%.`}
              </span>
              {!balance.hasFilmAndWalkthroughRecovery && (
                <button
                  type="button"
                  onClick={() => {
                    setActivePresetKey('SHORT');
                    onApplyPresetWeek('SHORT_WEEK_CRYO_RECOVERY');
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-[11px] whitespace-nowrap cursor-pointer"
                >
                  Apply Short Week
                </button>
              )}
            </div>
          )}

          {/* 5-Column Monday - Friday Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
        {daysMeta.map((day) => {
          const lockedInfo = getLockedDayBanner(day.id);
          if (lockedInfo) {
            return (
              <div
                key={day.id}
                className={`rounded-xl p-3 flex flex-col justify-between space-y-2.5 border ${
                  lockedInfo.mode === 'GAMEDAY'
                    ? 'bg-rose-950/30 border-rose-500/50'
                    : 'bg-emerald-950/25 border-emerald-500/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      {day.label}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        lockedInfo.mode === 'GAMEDAY'
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {lockedInfo.mode === 'GAMEDAY' ? 'LOCKED' : '+18% HEALTH'}
                    </span>
                  </div>
                  <div
                    className={`mt-2.5 text-xs font-bold leading-snug ${
                      lockedInfo.mode === 'GAMEDAY'
                        ? 'text-rose-200'
                        : 'text-emerald-200'
                    }`}
                  >
                    {lockedInfo.title}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                    {lockedInfo.detail}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#1f2b3e] flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-400">Status:</span>
                  <span
                    className={
                      lockedInfo.mode === 'GAMEDAY'
                        ? 'text-rose-300 font-bold'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    {lockedInfo.mode === 'GAMEDAY'
                      ? 'Prime-Time Kickoff'
                      : '10-Day Mini-Bye'}
                  </span>
                </div>
              </div>
            );
          }

          const activeDrillId = schedule[day.id] || 'FILM_STUDY';
          const activeDrill =
            PRACTICE_DRILL_CATALOG.find((d) => d.id === activeDrillId) ||
            PRACTICE_DRILL_CATALOG[0];
          const isShortWeekFullPadsDanger =
            balance.isShortWeek && activeDrillId === 'FULL_PADS_TRENCH';

          return (
            <div
              key={day.id}
              className={`bg-[#0b101b] border rounded-xl p-3 flex flex-col justify-between space-y-2.5 ${
                isShortWeekFullPadsDanger
                  ? 'border-rose-500/70'
                  : 'border-[#1f2b3e]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    {day.label}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    +{activeDrill.tacticalBonusOvr.toFixed(2)} OVR
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  {day.subtitle}
                </div>

                <select
                  value={activeDrillId}
                  onChange={(e) =>
                    onAssignDayDrill(day.id, e.target.value as PracticeDrillId)
                  }
                  className="mt-2 w-full bg-[#111827] border border-[#1f2b3e] rounded-lg px-2 py-1.5 text-xs text-white font-semibold focus:outline-none focus:border-emerald-500"
                >
                  {PRACTICE_DRILL_CATALOG.map((drill) => (
                    <option key={drill.id} value={drill.id}>
                      {drill.shortLabel}
                    </option>
                  ))}
                </select>

                <div className="mt-2 text-[11px] font-semibold text-emerald-300">
                  {activeDrill.title}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  Focus: {activeDrill.positionGroups}
                </div>
                <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                  {activeDrill.effectText}
                </div>
                {isShortWeekFullPadsDanger && (
                  <div className="mt-1.5 text-[10px] font-mono text-rose-400 font-bold">
                    ⚠️ -10% Game-Day Legs Penalty on 3-Day Turnaround!
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#1f2b3e] flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-400">Physical Load:</span>
                <span
                  className={`font-bold ${
                    activeDrill.fatigueDeltaPct <= 0
                      ? 'text-emerald-400'
                      : activeDrill.fatigueDeltaPct >= 4
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}
                >
                  {activeDrill.fatigueDeltaPct > 0
                    ? `-${activeDrill.fatigueDeltaPct}% Freshness`
                    : activeDrill.fatigueDeltaPct < 0
                    ? `+${Math.abs(activeDrill.fatigueDeltaPct)}% Freshness`
                    : '0% Fatigue Cost'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Christmas Day Executive Desk Family Travel Choice (Week 16 or Christmas Mode) */}
      {(isChristmasDay || state.week === 16) && onSelectChristmasTravel && (
        <ChristmasFamilyTravelCard
          state={state}
          onSelectChristmasTravel={onSelectChristmasTravel}
        />
      )}

        </div>

        {/* ZONE 2 (~30% Sticky Rail): Live Weekly Prep Balance Meter */}
        <aside
          data-testid="practice-planner-sticky-balance-rail"
          className="lg:col-span-4 lg:sticky lg:top-4 bg-[#111827] border border-emerald-500/35 rounded-xl p-4 space-y-3.5"
        >
          <div className="pb-2.5 border-b border-[#1f2b3e] space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-emerald-400 font-bold uppercase">
                Weekly Prep Balance Meter
              </span>
              <span className="text-emerald-300 font-black tabular-nums">
                +{balance.tacticalReadinessBonusOvr.toFixed(2)} OVR
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#060911] rounded-full overflow-hidden border border-[#1f2b3e]">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((balance.tacticalReadinessBonusOvr / 4.0) * 100)
                  )}%`,
                }}
                className="bg-emerald-500 h-full transition-all"
                title="Tactical Readiness"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">Cumulative Fatigue</div>
              <div
                className={`text-sm font-black mt-0.5 ${
                  balance.cumulativeFatigueDeltaPct > 8
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                {balance.cumulativeFatigueDeltaPct > 0 ? '+' : ''}
                {balance.cumulativeFatigueDeltaPct}%
              </div>
            </div>
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400 uppercase">Soft-Tissue Risk</div>
              <div
                data-testid="practice-planner-soft-tissue-risk"
                className={`text-sm font-black mt-0.5 ${
                  balance.softTissueInjuryRiskPct >= 20
                    ? 'text-rose-400'
                    : 'text-amber-300'
                }`}
              >
                {balance.softTissueInjuryRiskPct}%
              </div>
            </div>
          </div>

          {balance.isShortWeek && (
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Short-Week Legs</span>
              <span
                className={`font-bold ${
                  balance.shortWeekLegsFatiguePenaltyPct <= 2
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                -{balance.shortWeekLegsFatiguePenaltyPct}%
              </span>
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            <div className="text-[10px] font-mono uppercase font-bold text-slate-400">
              Live Sunday Tactical Bonuses
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">PLAYBOOK</span>
                <span className="text-emerald-400 font-bold">+{balance.playbookMasteryPct}%</span>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">7v7 PASS</span>
                <span className="text-sky-400 font-bold">+{balance.passEfficiencyPct}%</span>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">BUMP &amp; RUN</span>
                <span className="text-purple-300 font-bold">+{balance.pressJamBonusPct}%</span>
              </div>
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">BLITZ PICKUP</span>
                <span className="text-amber-300 font-bold">-{balance.blitzSackReductionPct}%</span>
              </div>
              <div className="col-span-2 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">RED ZONE TD EFFICIENCY</span>
                <span className="text-emerald-400 font-bold">+{balance.redZoneTdBonusPct}%</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ZONE 3 (Bottom Anchor): HQ Access Policy (VIP Public Guided Tours vs Closed Media Bunker) */}
      {onSetAccessPolicy && (
        <div data-testid="practice-planner-hq-access-anchor">
          <PracticeFacilityAccessPolicyToggleCard
            state={state}
            onSetAccessPolicy={onSetAccessPolicy}
            compact
          />
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. FORMATION SUBSTITUTION PACKAGES & AUTO-SUB FATIGUE THRESHOLD SLIDER
// ============================================================================

interface FormationSubstitutionPackagesPanelProps {
  state: LeagueState;
  onSelectOffensePackage: (pkg: OffensiveSubPackageId) => void;
  onSelectDefensePackage: (pkg: DefensiveSubPackageId) => void;
  onChangeAutoSubThreshold: (thresholdPct: number) => void;
}

export const FormationSubstitutionPackagesPanel: React.FC<
  FormationSubstitutionPackagesPanelProps
> = ({
  state,
  onSelectOffensePackage,
  onSelectDefensePackage,
  onChangeAutoSubThreshold,
}) => {
  const subState =
    state.formationSubPackages || buildInitialFormationSubPackages();

  return (
    <div
      data-testid="formation-sub-packages-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1f2b3e]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono text-[10px] font-bold uppercase">
              Sub-View 3 · Situational Personnel Grouping &amp; Fatigue Matrix
            </span>
          </div>
          <h4 className="text-base font-bold text-white mt-1">
            Formation Substitution Packages (11/12/Scat/Jumbo &amp; Nickel/Dime Nascar) &amp; Q4 Auto-Sub Threshold
          </h4>
        </div>

        {/* Auto-Sub Fatigue Threshold Slider (65% to 85%) */}
        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl px-4 py-2.5 flex items-center gap-4">
          <div>
            <div className="text-xs font-mono text-slate-300 font-bold">
              Auto-Sub Fatigue Threshold:{' '}
              <span className="text-emerald-400">
                {subState.autoSubFatigueThresholdPct}% Stamina
              </span>
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              Rotates 1st-stringers for fresh 2nd-stringers to prevent Q4 soft-tissue tears
            </div>
          </div>
          <input
            type="range"
            data-testid="formation-auto-sub-slider"
            min={65}
            max={85}
            step={1}
            value={subState.autoSubFatigueThresholdPct}
            onChange={(e) => onChangeAutoSubThreshold(Number(e.target.value))}
            className="w-32 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Offense Sub-Packages */}
        <div className="space-y-2.5">
          <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
            Offensive Personnel Packages (Primary Active Grouping)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OFFENSIVE_SUB_PACKAGE_CATALOG.map((pkg) => {
              const active = subState.activeOffensePackage === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  data-testid={`formation-off-pkg-${pkg.id}`}
                  onClick={() => onSelectOffensePackage(pkg.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-emerald-600/20 border-emerald-500 shadow-md'
                      : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {pkg.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono text-[10px]">
                      {pkg.personnelBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                    {pkg.desc}
                  </p>
                  <div className="text-[10px] font-mono text-emerald-400 mt-2">
                    {pkg.tacticalEffect}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Defense Sub-Packages */}
        <div className="space-y-2.5">
          <div className="text-xs font-mono font-bold text-sky-400 uppercase">
            Defensive Front &amp; Secondary Sub-Packages
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {DEFENSIVE_SUB_PACKAGE_CATALOG.map((pkg) => {
              const active = subState.activeDefensePackage === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  data-testid={`formation-def-pkg-${pkg.id}`}
                  onClick={() => onSelectDefensePackage(pkg.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-sky-600/20 border-sky-500 shadow-md'
                      : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {pkg.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[10px]">
                      {pkg.personnelBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                    {pkg.desc}
                  </p>
                  <div className="text-[10px] font-mono text-sky-400 mt-2">
                    {pkg.tacticalEffect}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. GAMECAST LIVE 2.0: 22-DOT TACTICAL FORMATIONS, BALL-FLIGHT VECTORS,
//    LIVE PLAY-CALLING OVERRIDE, 4TH-DOWN ANALYTICS & 2-MAN BROADCAST BOOTH
// ============================================================================

type TacticalOffenseAlignmentId =
  | 'SHOTGUN_11_3WR'
  | 'I_FORMATION_HEAVY'
  | 'SINGLEBACK_WIDE_ZONE'
  | 'EMPTY_5_WIDE';

type TacticalDefenseAlignmentId =
  | 'BASE_4_3_UNDER'
  | 'Split-Safety_3_4_TWO_GAP'
  | 'NICKEL_4_2_5_PRESS'
  | 'COVER_0_ALL_OUT_BLITZ';

type OffensivePlayCallCardId =
  | 'INSIDE_TRENCH_POWER'
  | 'WEST_COAST_TIMING_RPO'
  | 'VERTICAL_PA_DEEP_SHOT'
  | 'SCREEN_MISDIRECTION_COUNTER';

type DefensivePlayCallCardId =
  | 'STACK_BOX_RUN_BLITZ'
  | 'PRESS_MAN_ISLAND'
  | 'TWO_HIGH_COVER34_SHELL'
  | 'ZERO_BLITZ_ALL_OUT';

interface TacticalDotCoord {
  id: string;
  label: string;
  dxYards: number; // Offset from Line of Scrimmage (-15 to +22 yards)
  yPct: number; // Field width 10% (top sideline) to 90% (bottom sideline)
}

function build22PlayerFormationDots(
  offAlign: TacticalOffenseAlignmentId,
  defAlign: TacticalDefenseAlignmentId
): { offenseDots: TacticalDotCoord[]; defenseDots: TacticalDotCoord[] } {
  // 5 Offensive Linemen always anchored on the Line of Scrimmage (dx = -1.2)
  const ol5: TacticalDotCoord[] = [
    { id: 'LT', label: 'LT', dxYards: -1.4, yPct: 36 },
    { id: 'LG', label: 'LG', dxYards: -1.2, yPct: 43 },
    { id: 'C', label: 'C', dxYards: -1.0, yPct: 50 },
    { id: 'RG', label: 'RG', dxYards: -1.2, yPct: 57 },
    { id: 'RT', label: 'RT', dxYards: -1.4, yPct: 64 },
  ];

  let skill6: TacticalDotCoord[] = [];
  if (offAlign === 'SHOTGUN_11_3WR') {
    skill6 = [
      { id: 'QB', label: 'QB', dxYards: -6.0, yPct: 50 },
      { id: 'RB', label: 'RB', dxYards: -6.2, yPct: 58 },
      { id: 'TE', label: 'TE', dxYards: -1.5, yPct: 71 },
      { id: 'WR1', label: 'WR1', dxYards: -1.5, yPct: 14 },
      { id: 'SL', label: 'WR3', dxYards: -2.8, yPct: 26 },
      { id: 'WR2', label: 'WR2', dxYards: -1.5, yPct: 86 },
    ];
  } else if (offAlign === 'I_FORMATION_HEAVY') {
    skill6 = [
      { id: 'QB', label: 'QB', dxYards: -2.6, yPct: 50 },
      { id: 'FB', label: 'FB', dxYards: -5.2, yPct: 50 },
      { id: 'RB', label: 'RB', dxYards: -8.0, yPct: 50 },
      { id: 'TE1', label: 'TE1', dxYards: -1.4, yPct: 29 },
      { id: 'TE2', label: 'TE2', dxYards: -1.4, yPct: 71 },
      { id: 'WR1', label: 'WR1', dxYards: -1.6, yPct: 14 },
    ];
  } else if (offAlign === 'SINGLEBACK_WIDE_ZONE') {
    skill6 = [
      { id: 'QB', label: 'QB', dxYards: -2.8, yPct: 50 },
      { id: 'RB', label: 'RB', dxYards: -7.2, yPct: 50 },
      { id: 'TE', label: 'TE', dxYards: -1.5, yPct: 71 },
      { id: 'WR1', label: 'WR1', dxYards: -1.4, yPct: 13 },
      { id: 'WR2', label: 'WR2', dxYards: -1.4, yPct: 87 },
      { id: 'SL', label: 'WR3', dxYards: -2.6, yPct: 78 },
    ];
  } else {
    // EMPTY_5_WIDE
    skill6 = [
      { id: 'QB', label: 'QB', dxYards: -6.4, yPct: 50 },
      { id: 'WR1', label: 'WR1', dxYards: -1.4, yPct: 11 },
      { id: 'WR3', label: 'SL1', dxYards: -2.7, yPct: 23 },
      { id: 'TE', label: 'TE', dxYards: -2.7, yPct: 35 },
      { id: 'RB', label: 'SL2', dxYards: -2.7, yPct: 76 },
      { id: 'WR2', label: 'WR2', dxYards: -1.4, yPct: 89 },
    ];
  }

  let defenseDots: TacticalDotCoord[] = [];
  if (defAlign === 'BASE_4_3_UNDER') {
    defenseDots = [
      { id: 'DE1', label: 'DE', dxYards: 1.6, yPct: 33 },
      { id: 'DT1', label: 'DT', dxYards: 1.5, yPct: 45 },
      { id: 'DT2', label: 'NT', dxYards: 1.5, yPct: 55 },
      { id: 'DE2', label: 'EDGE', dxYards: 1.6, yPct: 68 },
      { id: 'SAM', label: 'OLB', dxYards: 4.5, yPct: 29 },
      { id: 'MIKE', label: 'MLB', dxYards: 4.8, yPct: 50 },
      { id: 'WILL', label: 'WLB', dxYards: 4.5, yPct: 64 },
      { id: 'CB1', label: 'CB1', dxYards: 3.8, yPct: 14 },
      { id: 'CB2', label: 'CB2', dxYards: 3.8, yPct: 86 },
      { id: 'SS', label: 'SS', dxYards: 9.5, yPct: 62 },
      { id: 'FS', label: 'FS', dxYards: 13.5, yPct: 38 },
    ];
  } else if (defAlign === 'Split-Safety_3_4_TWO_GAP') {
    defenseDots = [
      { id: 'DE1', label: 'DE', dxYards: 1.6, yPct: 38 },
      { id: 'NT', label: 'NT', dxYards: 1.4, yPct: 50 },
      { id: 'DE2', label: 'DE', dxYards: 1.6, yPct: 62 },
      { id: 'OLB1', label: 'EDGE', dxYards: 2.0, yPct: 28 },
      { id: 'ILB1', label: 'ILB', dxYards: 5.0, yPct: 44 },
      { id: 'ILB2', label: 'ILB', dxYards: 5.0, yPct: 56 },
      { id: 'OLB2', label: 'EDGE', dxYards: 2.0, yPct: 72 },
      { id: 'CB1', label: 'CB1', dxYards: 5.5, yPct: 15 },
      { id: 'CB2', label: 'CB2', dxYards: 5.5, yPct: 85 },
      { id: 'FS', label: 'FS', dxYards: 14.0, yPct: 34 },
      { id: 'SS', label: 'SS', dxYards: 14.0, yPct: 66 },
    ];
  } else if (defAlign === 'NICKEL_4_2_5_PRESS') {
    defenseDots = [
      { id: 'DE1', label: 'EDGE', dxYards: 1.5, yPct: 34 },
      { id: 'DT1', label: 'DT', dxYards: 1.4, yPct: 46 },
      { id: 'DT2', label: 'DT', dxYards: 1.4, yPct: 55 },
      { id: 'DE2', label: 'EDGE', dxYards: 1.5, yPct: 67 },
      { id: 'LB1', label: 'MLB', dxYards: 4.8, yPct: 44 },
      { id: 'LB2', label: 'WLB', dxYards: 4.8, yPct: 58 },
      { id: 'NCB', label: 'NCB', dxYards: 2.8, yPct: 25 },
      { id: 'CB1', label: 'CB1', dxYards: 2.2, yPct: 13 },
      { id: 'CB2', label: 'CB2', dxYards: 2.2, yPct: 87 },
      { id: 'FS', label: 'FS', dxYards: 12.5, yPct: 36 },
      { id: 'SS', label: 'SS', dxYards: 11.5, yPct: 67 },
    ];
  } else {
    // COVER_0_ALL_OUT_BLITZ
    defenseDots = [
      { id: 'DE1', label: 'EDGE', dxYards: 1.2, yPct: 32 },
      { id: 'DT1', label: 'DT', dxYards: 1.2, yPct: 44 },
      { id: 'DT2', label: 'NT', dxYards: 1.2, yPct: 55 },
      { id: 'DE2', label: 'EDGE', dxYards: 1.2, yPct: 68 },
      { id: 'LB1', label: 'BLZ', dxYards: 1.8, yPct: 38 },
      { id: 'LB2', label: 'BLZ', dxYards: 1.8, yPct: 62 },
      { id: 'SS', label: 'BLZ', dxYards: 2.3, yPct: 75 },
      { id: 'NCB', label: 'NCB', dxYards: 2.2, yPct: 24 },
      { id: 'CB1', label: 'CB1', dxYards: 1.9, yPct: 12 },
      { id: 'CB2', label: 'CB2', dxYards: 1.9, yPct: 88 },
      { id: 'FS', label: 'FS', dxYards: 6.5, yPct: 50 },
    ];
  }

  return {
    offenseDots: [...ol5, ...skill6],
    defenseDots,
  };
}

export interface GamecastFieldTrajectoryGeometry {
  visible: boolean;
  style: 'RUN' | 'PASS' | 'KICK' | 'NONE';
  playType: string;
  startYard: number;
  endYard: number;
  spanYards: number;
  startX: number;
  endX: number;
  arcLiftPx: number;
  strokeColor: string;
  isDashed: boolean;
}

// ============================================================================
// v7.5.6: CANONICAL 2D FIELD COORDINATE HELPER & NETWORK-MATCHED BROADCAST CREWS
// ============================================================================

export type GamecastOffenseDirection = 'LEFT_TO_RIGHT' | 'RIGHT_TO_LEFT';

/**
 * Single canonical yard-to-SVG-pixel coordinate mapper (viewBox 1000x340).
 * Left Endzone: 0..80, 100-yard Playing Field: 80..920 (8.4px/yard), Right Endzone: 920..1000.
 * Guarantees plays, LOS, 1st-down marker, and Team Logo Ball Pin NEVER draw backward or flip direction.
 */
export function yardToSvgX(
  yardLine: number,
  offenseDirection: GamecastOffenseDirection = 'LEFT_TO_RIGHT'
): number {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(yardLine) ? yardLine : 25));
  const effectiveYard = offenseDirection === 'RIGHT_TO_LEFT' ? 100 - clamped : clamped;
  return Number((80 + effectiveYard * 8.4).toFixed(2));
}

export const yardToPixelX = yardToSvgX;

export interface BroadcastCrewMember {
  id: string;
  name: string;
  role: 'PxP' | 'Analyst' | 'Sideline';
  age: number;
  gender: 'male' | 'female';
}

export interface NetworkBroadcastCrew {
  networkKey: 'ESN_MNF' | 'SBC_SNF' | 'AETHER_TNF' | 'REGIONAL_SUNDAY';
  networkLabel: string;
  pxp: BroadcastCrewMember;
  analyst: BroadcastCrewMember;
  sideline: BroadcastCrewMember;
}

export function resolveBroadcastCrewForGame(
  slot?: BroadcastSlotId,
  networkName?: string
): NetworkBroadcastCrew {
  const net = String(networkName || '');
  if (slot === 'MNF' || /ESN|Monday Night/i.test(net)) {
    return {
      networkKey: 'ESN_MNF',
      networkLabel: 'ESN Monday Night Primetime',
      pxp: { id: 'booth_joe_buckner', name: 'Joe Buckner', role: 'PxP', age: 55, gender: 'male' },
      analyst: { id: 'booth_troy_aikland', name: 'Troy Aikland', role: 'Analyst', age: 57, gender: 'male' },
      sideline: { id: 'booth_lisa_salters', name: 'Lisa Salters-Vance', role: 'Sideline', age: 42, gender: 'female' },
    };
  }
  if (slot === 'SNF' || /SBC|Sunday Night/i.test(net)) {
    return {
      networkKey: 'SBC_SNF',
      networkLabel: 'SBC Sunday Night Showcase',
      pxp: { id: 'booth_mike_tiricoff', name: 'Mike Tiricoff', role: 'PxP', age: 56, gender: 'male' },
      analyst: { id: 'booth_cris_collingsworth', name: 'Cris Collingsworth', role: 'Analyst', age: 62, gender: 'male' },
      sideline: { id: 'booth_melissa_starkman', name: 'Melissa Starkman', role: 'Sideline', age: 44, gender: 'female' },
    };
  }
  if (slot === 'TNF' || /Aether|Thursday Night/i.test(net)) {
    return {
      networkKey: 'AETHER_TNF',
      networkLabel: 'Aether Thursday Night',
      pxp: { id: 'booth_al_michales', name: 'Al Michales', role: 'PxP', age: 64, gender: 'male' },
      analyst: { id: 'booth_kirk_cole', name: 'Kirk Cole', role: 'Analyst', age: 54, gender: 'male' },
      sideline: { id: 'booth_kaylee_lane', name: 'Kaylee Lane', role: 'Sideline', age: 36, gender: 'female' },
    };
  }
  return {
    networkKey: 'REGIONAL_SUNDAY',
    networkLabel: 'Regional Sunday / International',
    pxp: { id: 'booth_jim_vance', name: 'Jim Vance', role: 'PxP', age: 52, gender: 'male' },
    analyst: { id: 'booth_troy_sterling', name: 'Coach Troy Sterling', role: 'Analyst', age: 58, gender: 'male' },
    sideline: { id: 'booth_brooke_mercer', name: 'Brooke Mercer', role: 'Sideline', age: 33, gender: 'female' },
  };
}

export function localizeBroadcastCrewLine(
  line: string,
  crew: NetworkBroadcastCrew
): string {
  if (!line || crew.networkKey === 'REGIONAL_SUNDAY') return line;
  return line
    .replace(/Jim Vance \(Play-by-Play\)/g, `${crew.pxp.name} (Play-by-Play)`)
    .replace(/Coach Troy Sterling \(Analyst\)/g, `${crew.analyst.name} (Analyst)`)
    .replace(/Coach Troy Sterling \(Color\)/g, `${crew.analyst.name} (Analyst)`)
    .replace(/Brooke Mercer \(Sideline\)/g, `${crew.sideline.name} (Sideline)`);
}

export function computeGamecastTrajectoryVector(
  audit: {
    startYard: number;
    endYard: number;
    playType: string;
    isTd?: boolean;
    isSack?: boolean;
    isIncomplete?: boolean;
    isTurnover?: boolean;
  } | null | undefined,
  matchStage: 'COIN_TOSS' | 'KICKOFF' | 'LIVE' | 'FINAL',
  playSeq: number,
  offenseDirection: GamecastOffenseDirection = 'LEFT_TO_RIGHT'
): GamecastFieldTrajectoryGeometry & { yardageBadge?: string } {
  // Never draw the upcoming kickoff arc before clicking "Kick Off & Return" or during Coin Toss
  if (matchStage === 'COIN_TOSS' || (matchStage === 'KICKOFF' && playSeq <= 0) || !audit) {
    return {
      visible: false,
      style: 'NONE',
      playType: 'NONE',
      startYard: 0,
      endYard: 0,
      spanYards: 0,
      startX: yardToPixelX(0, offenseDirection),
      endX: yardToPixelX(0, offenseDirection),
      arcLiftPx: 0,
      strokeColor: '#38bdf8',
      isDashed: false,
      yardageBadge: '',
    };
  }
  const startYard = Math.max(0, Math.min(100, Math.round(audit.startYard)));
  let endYard = Math.max(0, Math.min(100, Math.round(audit.endYard)));
  const pt = String(audit.playType || 'PASS_SHORT').toUpperCase();
  const isRun = pt === 'RUN_INSIDE' || pt === 'RUN_OUTSIDE' || pt === 'SACK' || Boolean(audit.isSack);
  const isKick =
    pt === 'KICKOFF' || pt === 'PUNT' || pt === 'FIELD_GOAL' || pt === 'EXTRA_POINT';

  // Zero backward-arc guard: non-sack, non-turnover forward plays never invert backward across the field
  if (!audit.isSack && !audit.isTurnover && !isKick && endYard < startYard - 5) {
    endYard = startYard;
  }

  const signedDelta = endYard - startYard;
  const spanYards = Math.abs(signedDelta);
  const startX = yardToPixelX(startYard, offenseDirection);
  const endX = yardToPixelX(endYard, offenseDirection);

  const yardageBadge = audit.isTd
    ? `TD +${Math.max(1, spanYards)} YDS`
    : audit.isSack
    ? `SACK -${Math.max(1, spanYards)} YDS`
    : audit.isTurnover
    ? 'TURNOVER'
    : pt === 'FIELD_GOAL'
    ? 'FG ATTEMPT'
    : pt === 'PUNT'
    ? `PUNT ${spanYards}y`
    : pt === 'KICKOFF'
    ? `KICKOFF ${spanYards}y`
    : audit.isIncomplete
    ? 'INCOMPLETE'
    : `${signedDelta >= 0 ? '+' : ''}${signedDelta} YDS`;

  if (isRun) {
    return {
      visible: true,
      style: 'RUN',
      playType: pt,
      startYard,
      endYard,
      spanYards,
      startX,
      endX,
      arcLiftPx: 0,
      strokeColor: audit.isTd ? '#facc15' : audit.isSack ? '#f43f5e' : '#10b981',
      isDashed: false,
      yardageBadge,
    };
  }

  const arcLiftPx = isKick
    ? Math.min(92, Math.max(38, Math.round(spanYards * 1.4)))
    : Math.min(72, Math.max(18, Math.round(spanYards * 1.9)));
  const strokeColor = audit.isTd
    ? '#facc15'
    : audit.isIncomplete || audit.isTurnover
    ? '#f43f5e'
    : isKick
    ? '#f59e0b'
    : '#38bdf8';

  return {
    visible: true,
    style: isKick ? 'KICK' : 'PASS',
    playType: pt,
    startYard,
    endYard,
    spanYards,
    startX,
    endX,
    arcLiftPx,
    strokeColor,
    isDashed: isKick || Boolean(audit.isIncomplete),
    yardageBadge,
  };
}

interface GamecastLive100YardSimulatorPanelProps {
  state: LeagueState;
  activeGame: ScheduledGame | null;
  homeTeam: FranchiseOwner | null;
  awayTeam: FranchiseOwner | null;
  ownerVantagePoint?: 'LUXURY_BOX' | 'SIDELINES' | 'PRESS_BOX' | 'TUNNEL_LOCKER';
  onQuickMoveToSidelines?: () => void;
  onSelectSidelineReaction: (reaction: SidelineTacticalReactionId) => void;
  onSimulateNextWeekFull?: (override?: GamecastCompletedOverride) => void;
  onOpenHalftimeSpectacleModal?: (weekNum: number, slot: BroadcastSlotId) => void;
  onExecuteRedPhoneDirective?: (directiveId: GamecastRedPhoneDirectiveId) => void;
  onGamecastSidelineMeddling?: (payload: {
    callLabel: string;
    succeeded: boolean;
    meddlingCount: number;
  }) => void;
  onLiveSnapshotChange?: (snapshot: GamecastLiveBoxSnapshot) => void;
  onOpenPostGameDesk?: () => void;
  externalBoothNote?: { id: number; line: string } | null;
}

export type GamecastQuarterId = 1 | 2 | 3 | 4 | 'OT' | '2OT';

interface GamecastLiveUserStats {
  qbComp: number;
  qbAtt: number;
  qbYds: number;
  qbTd: number;
  qbInt: number;
  rbCar: number;
  rbYds: number;
  rbTd: number;
  wr1Rec: number;
  wr1Yds: number;
  wr1Td: number;
  wr2Rec: number;
  wr2Yds: number;
  teRec: number;
  teYds: number;
}

interface GamecastLiveOppStats {
  qbComp: number;
  qbAtt: number;
  qbYds: number;
  qbTd: number;
  qbInt: number;
  rbCar: number;
  rbYds: number;
  rbTd: number;
  wr1Rec: number;
  wr1Yds: number;
  wr1Td: number;
}

interface GamecastSnapAudit {
  seq: number;
  offenseSide: 'USER' | 'OPP';
  startYard: number; // 0..100 normalized to offense direction
  endYard: number; // 0..100 normalized to offense direction (100 on TD)
  yardsGained: number; // exact endYard - startYard (or kick distance for FG/Punt)
  offCard: OffensivePlayCallCardId;
  defCard: DefensivePlayCallCardId;
  playType: FilmPlayType;
  downDistance: string;
  quarterLabel: string;
  clockLabel: string;
  isTd: boolean;
  isTurnover: boolean;
  isSack: boolean;
  isIncomplete: boolean;
  leadActor?: string;
}

interface PersistentGamecastSession {
  matchState: GamecastMatchState;
  commentaryHistory: string[];
  livePlayFilm: BroadcastPlayFilmRecord[];
  currentDriveArrows: FilmDriveArrowPoint[];
  prevFilmWp: number;
  prevFilmPoss: 'USER' | 'OPP';
  driveNumber: number;
  playCallerMode: 'LUXURY_BOX_AUTO' | 'TACTICAL_PLAY_CALLER';
  offAlignment: TacticalOffenseAlignmentId;
  defAlignment: TacticalDefenseAlignmentId;
  selectedOffPlay: OffensivePlayCallCardId;
  selectedDefPlay: DefensivePlayCallCardId;
  halftimeDirectiveBanner: string | null;
}

// Module-level transient session store (0 KB save-file bloat; survives VIP Suite state updates & Matchday tab switches)
const PERSISTENT_GAMECAST_SESSIONS = new Map<string, PersistentGamecastSession>();

interface GamecastMatchState {
  gameId: string;
  weekNum: number;
  /** Transient per-session Mulberry32 PRNG state (seeded with true entropy on boot; never serialized to save JSON). */
  rngState: number;
  matchStage: 'COIN_TOSS' | 'KICKOFF' | 'LIVE' | 'FINAL';
  coinTossWinner: 'USER' | 'OPP' | null;
  coinTossCall: 'HEADS' | 'TAILS' | null;
  coinTossChoice: 'RECEIVE' | 'DEFER' | null;
  secondHalfReceiver: 'USER' | 'OPP';
  pendingKickoffBy: 'USER' | 'OPP' | null;
  playSeq: number;
  quarter: GamecastQuarterId;
  clockSec: number;
  isFinal: boolean;
  wentOT: boolean;
  possession: 'USER' | 'OPP';
  ballYardLine: number;
  prevBallYard: number;
  down: 1 | 2 | 3 | 4;
  toGo: number;
  userScore: number;
  oppScore: number;
  userQ: [number, number, number, number, number];
  oppQ: [number, number, number, number, number];
  userPassYds: number;
  userRushYds: number;
  oppPassYds: number;
  oppRushYds: number;
  scoringPlays: string[];
  userStats: GamecastLiveUserStats;
  oppStats: GamecastLiveOppStats;
  drivePlaysCount: number;
  playType: 'PASS_COMPLETE' | 'PASS_INCOMPLETE' | 'RUN_GAIN' | 'SACK_STUFF' | 'TOUCHDOWN';
  targetY: number;
  impactBadge: string;
  pbpCall: string;
  colorAnalystCall: string;
  sidelineReporterCall: string;
  fourthDownPromptActive: boolean;
  touchdownBannerTeamAbbr: string | null;
  divaWrTargets: number;
  momentumHomePct: number;
  userTotalYards: number;
  oppTotalYards: number;
  userFirstDowns: number;
  oppFirstDowns: number;
  userTurnovers: number;
  oppTurnovers: number;
  lastSnapAudit?: GamecastSnapAudit | null;
}

const emptyUserStats = (): GamecastLiveUserStats => ({
  qbComp: 0,
  qbAtt: 0,
  qbYds: 0,
  qbTd: 0,
  qbInt: 0,
  rbCar: 0,
  rbYds: 0,
  rbTd: 0,
  wr1Rec: 0,
  wr1Yds: 0,
  wr1Td: 0,
  wr2Rec: 0,
  wr2Yds: 0,
  teRec: 0,
  teYds: 0,
});

const emptyOppStats = (): GamecastLiveOppStats => ({
  qbComp: 0,
  qbAtt: 0,
  qbYds: 0,
  qbTd: 0,
  qbInt: 0,
  rbCar: 0,
  rbYds: 0,
  rbTd: 0,
  wr1Rec: 0,
  wr1Yds: 0,
  wr1Td: 0,
});

const quarterIdxOf = (q: GamecastQuarterId): 0 | 1 | 2 | 3 | 4 =>
  q === 1 ? 0 : q === 2 ? 1 : q === 3 ? 2 : q === 4 ? 3 : 4;

export function resolveGamecastClockAndOvertime(params: {
  quarter: GamecastQuarterId;
  rawNextClock: number;
  userScore: number;
  oppScore: number;
  isPlayoffs: boolean;
  wentOT: boolean;
  scoredOnPlay: boolean;
  seq: number;
  otCoinFlipRoll?: number;
}): {
  quarter: GamecastQuarterId;
  clockSec: number;
  isFinal: boolean;
  wentOT: boolean;
  enteredOtNow: boolean;
  otCoinTossPossession?: 'USER' | 'OPP';
  otBannerText?: string;
} {
  const {
    quarter,
    rawNextClock,
    userScore,
    oppScore,
    isPlayoffs,
    wentOT,
    scoredOnPlay,
    seq,
    otCoinFlipRoll,
  } = params;

  const pickOtPoss = (flipAlt = false): 'USER' | 'OPP' => {
    if (typeof otCoinFlipRoll === 'number' && Number.isFinite(otCoinFlipRoll)) {
      const baseUser = otCoinFlipRoll < 0.5;
      return (flipAlt ? !baseUser : baseUser) ? 'USER' : 'OPP';
    }
    const even = seq % 2 === 0;
    return (flipAlt ? !even : even) ? 'USER' : 'OPP';
  };

  // Sudden-death / walk-off score in Overtime (TD or FG wins immediately)
  if ((quarter === 'OT' || quarter === '2OT') && scoredOnPlay && userScore !== oppScore) {
    return {
      quarter,
      clockSec: Math.max(0, rawNextClock),
      isFinal: true,
      wentOT: true,
      enteredOtNow: false,
      otBannerText: `🏆 OVERTIME WALK-OFF VICTORY!`,
    };
  }

  if (rawNextClock > 0) {
    return {
      quarter,
      clockSec: rawNextClock,
      isFinal: false,
      wentOT,
      enteredOtNow: false,
    };
  }

  // Quarter clock reached 00:00
  if (quarter === 1) {
    return { quarter: 2, clockSec: 900, isFinal: false, wentOT, enteredOtNow: false };
  }
  if (quarter === 2) {
    return { quarter: 3, clockSec: 900, isFinal: false, wentOT, enteredOtNow: false };
  }
  if (quarter === 3) {
    return { quarter: 4, clockSec: 900, isFinal: false, wentOT, enteredOtNow: false };
  }
  if (quarter === 4) {
    if (userScore === oppScore) {
      const otPoss: 'USER' | 'OPP' = pickOtPoss(false);
      return {
        quarter: 'OT',
        clockSec: 600,
        isFinal: false,
        wentOT: true,
        enteredOtNow: true,
        otCoinTossPossession: otPoss,
        otBannerText: '🔥 OVERTIME PERIOD — NEXT SCORE WINS (10:00)',
      };
    }
    return { quarter: 4, clockSec: 0, isFinal: true, wentOT, enteredOtNow: false };
  }
  if (quarter === 'OT') {
    if (userScore === oppScore) {
      if (isPlayoffs) {
        const ot2Poss: 'USER' | 'OPP' = pickOtPoss(true);
        return {
          quarter: '2OT',
          clockSec: 600,
          isFinal: false,
          wentOT: true,
          enteredOtNow: true,
          otCoinTossPossession: ot2Poss,
          otBannerText: '🔥 DOUBLE OVERTIME (2OT) — PLAYOFF SUDDEN DEATH (10:00)',
        };
      }
      // Regular Season official OT Tie after 10:00 expires tied
      return { quarter: 'OT', clockSec: 0, isFinal: true, wentOT: true, enteredOtNow: false };
    }
    return { quarter: 'OT', clockSec: 0, isFinal: true, wentOT: true, enteredOtNow: false };
  }

  // 2OT in Playoffs cannot end in a tie
  if (userScore === oppScore && isPlayoffs) {
    return {
      quarter: '2OT',
      clockSec: 600,
      isFinal: false,
      wentOT: true,
      enteredOtNow: true,
      otCoinTossPossession: pickOtPoss(false),
      otBannerText: '🔥 EXTENDED PLAYOFF OVERTIME — NEXT SCORE WINS (10:00)',
    };
  }
  return { quarter: '2OT', clockSec: 0, isFinal: true, wentOT: true, enteredOtNow: false };
}

function formatGamecastClock(clockSec: number): string {
  const clamped = Math.max(0, Math.min(900, Math.round(clockSec)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFieldYardLabel(
  yardFromOwnGoal: number,
  possTeamAbbr: string,
  defTeamAbbr: string
): string {
  const yd = Math.max(1, Math.min(99, Math.round(yardFromOwnGoal)));
  if (yd === 50) return 'MID 50';
  if (yd < 50) return `${possTeamAbbr} ${yd}`;
  return `${defTeamAbbr} ${100 - yd}`;
}

function formatDownAndDistance(down: number, toGo: number, ballYardLine: number): string {
  const suffix = down === 1 ? '1st' : down === 2 ? '2nd' : down === 3 ? '3rd' : '4th';
  const distLabel = ballYardLine + toGo >= 100 ? 'Goal' : String(Math.max(1, toGo));
  return `${suffix} & ${distLabel}`;
}

export const GamecastLive100YardSimulatorPanel: React.FC<
  GamecastLive100YardSimulatorPanelProps
> = ({
  state,
  activeGame,
  homeTeam,
  awayTeam,
  ownerVantagePoint = 'LUXURY_BOX',
  onQuickMoveToSidelines,
  onSelectSidelineReaction,
  onSimulateNextWeekFull,
  onOpenHalftimeSpectacleModal,
  onExecuteRedPhoneDirective,
  onGamecastSidelineMeddling,
  onLiveSnapshotChange,
  onOpenPostGameDesk,
  externalBoothNote,
}) => {
  const sessionKey = `${state.seasonYear}-${state.phase}-${state.week}-${activeGame?.id || `wk_${state.week}_match`}`;
  const cachedSession = !activeGame?.played ? PERSISTENT_GAMECAST_SESSIONS.get(sessionKey) || null : null;

  const [playCallerMode, setPlayCallerMode] = useState<
    'LUXURY_BOX_AUTO' | 'TACTICAL_PLAY_CALLER'
  >(() => cachedSession?.playCallerMode || 'TACTICAL_PLAY_CALLER');
  const [showFormationsBar, setShowFormationsBar] = useState(false);
  const [showFullLogDrawer, setShowFullLogDrawer] = useState(true);
  const [meddlingCount, setMeddlingCount] = useState<number>(0);
  const [lastMeddlingAlert, setLastMeddlingAlert] = useState<string | null>(null);
  const audioTimersRef = useRef<number[]>([]);
  useEffect(() => {
    setMeddlingCount(0);
    setLastMeddlingAlert(null);
  }, [sessionKey]);
  useEffect(() => {
    return () => {
      audioTimersRef.current.forEach((id) => window.clearTimeout(id));
      audioTimersRef.current = [];
    };
  }, []);

  // v7.5.7: Choreographed play audio synced to the 400ms SVG trajectory & pin glide (silenced during Sim Qtr / Sim Game)
  const scheduleChoreographedPlayAudio = (opts: {
    scoredTd?: boolean;
    explosive?: boolean;
    turnover?: boolean;
    silentBatch?: boolean;
  }) => {
    if (opts.silentBatch || state.soundMuted) return;
    playExecutiveSoundCue('CHIME', state.soundMuted, 45);
    if (opts.scoredTd || opts.explosive || opts.turnover) {
      const tId = window.setTimeout(() => {
        playExecutiveSoundCue(
          opts.turnover ? 'RED_PHONE' : 'CROWD_SURGE',
          state.soundMuted,
          opts.scoredTd ? 75 : 58
        );
      }, 260);
      audioTimersRef.current.push(tId);
    }
  };
  const defaultOffAlignFromPkg: TacticalOffenseAlignmentId =
    state.activeDepthFormationPackage === 'GOAL_LINE_JUMBO'
      ? 'I_FORMATION_HEAVY'
      : state.activeDepthFormationPackage === 'BASE_12_DOWN'
      ? 'SINGLEBACK_WIDE_ZONE'
      : 'SHOTGUN_11_3WR';
  const defaultDefAlignFromPkg: TacticalDefenseAlignmentId =
    state.activeDepthFormationPackage === 'BASE_12_DOWN'
      ? 'BASE_4_3_UNDER'
      : 'NICKEL_4_2_5_PRESS';

  const [offAlignment, setOffAlignment] = useState<TacticalOffenseAlignmentId>(
    () => cachedSession?.offAlignment || defaultOffAlignFromPkg
  );
  const [defAlignment, setDefAlignment] = useState<TacticalDefenseAlignmentId>(
    () => cachedSession?.defAlignment || defaultDefAlignFromPkg
  );
  const [selectedOffPlay, setSelectedOffPlay] = useState<OffensivePlayCallCardId>(
    () => cachedSession?.selectedOffPlay || 'WEST_COAST_TIMING_RPO'
  );
  const [selectedDefPlay, setSelectedDefPlay] = useState<DefensivePlayCallCardId>(
    () => cachedSession?.selectedDefPlay || 'PRESS_MAN_ISLAND'
  );

  const userIsHome = Boolean(activeGame && activeGame.homeId === state.userTeamId);
  const userTeamObj = (userIsHome ? homeTeam : awayTeam) || homeTeam || state.owners[0];
  const oppTeamObj = (userIsHome ? awayTeam : homeTeam) || awayTeam || state.owners[1];
  const isPlayoffMatch = state.phase === 'Playoffs';

  const buildInitialMatchState = (): GamecastMatchState => {
    const gId = activeGame?.id || `wk_${state.week}_match`;
    const initUserScore = activeGame?.played
      ? userIsHome
        ? activeGame.homeScore
        : activeGame.awayScore
      : 0;
    const initOppScore = activeGame?.played
      ? userIsHome
        ? activeGame.awayScore
        : activeGame.homeScore
      : 0;
    const boxStats = activeGame?.boxScore?.teamStats;
    const initUserYds = activeGame?.played
      ? boxStats
        ? userIsHome
          ? boxStats.homeTotalYds
          : boxStats.awayTotalYds
        : 348
      : 0;
    const initOppYds = activeGame?.played
      ? boxStats
        ? userIsHome
          ? boxStats.awayTotalYds
          : boxStats.homeTotalYds
        : 316
      : 0;
    const initUserTo = activeGame?.played && boxStats ? (userIsHome ? boxStats.homeTO : boxStats.awayTO) : 0;
    const initOppTo = activeGame?.played && boxStats ? (userIsHome ? boxStats.awayTO : boxStats.homeTO) : 0;
    const initWentOt = Boolean(activeGame?.played && activeGame?.boxScore?.wentOT);
    const initUserPass = activeGame?.played && boxStats ? (userIsHome ? boxStats.homePassYds : boxStats.awayPassYds) : 0;
    const initUserRush = activeGame?.played && boxStats ? (userIsHome ? boxStats.homeRushYds : boxStats.awayRushYds) : 0;
    const initOppPass = activeGame?.played && boxStats ? (userIsHome ? boxStats.awayPassYds : boxStats.homePassYds) : 0;
    const initOppRush = activeGame?.played && boxStats ? (userIsHome ? boxStats.awayRushYds : boxStats.homeRushYds) : 0;
    const boxUserQ = activeGame?.played && activeGame?.boxScore
      ? (userIsHome ? activeGame.boxScore.homeQ : activeGame.boxScore.awayQ)
      : [0, 0, 0, 0];
    const boxOppQ = activeGame?.played && activeGame?.boxScore
      ? (userIsHome ? activeGame.boxScore.awayQ : activeGame.boxScore.homeQ)
      : [0, 0, 0, 0];

    return {
      gameId: gId,
      weekNum: activeGame?.week || state.week,
      rngState: createGamecastSessionSeed({
        seasonYear: state.seasonYear,
        week: activeGame?.week || state.week,
        homeTeamId: homeTeam?.id || activeGame?.homeId || 'HOME',
        awayTeamId: awayTeam?.id || activeGame?.awayId || 'AWAY',
      }),
      matchStage: activeGame?.played ? 'FINAL' : 'COIN_TOSS',
      coinTossWinner: null,
      coinTossCall: null,
      coinTossChoice: null,
      secondHalfReceiver: 'OPP',
      pendingKickoffBy: activeGame?.played ? null : 'OPP',
      playSeq: 0,
      quarter: activeGame?.played ? (initWentOt ? 'OT' : 4) : 1,
      clockSec: activeGame?.played ? 0 : 900,
      isFinal: Boolean(activeGame?.played),
      wentOT: initWentOt,
      possession: 'USER',
      ballYardLine: 25,
      prevBallYard: 20,
      down: 1,
      toGo: 10,
      userScore: initUserScore,
      oppScore: initOppScore,
      userQ: [boxUserQ[0] || 0, boxUserQ[1] || 0, boxUserQ[2] || 0, boxUserQ[3] || 0, 0],
      oppQ: [boxOppQ[0] || 0, boxOppQ[1] || 0, boxOppQ[2] || 0, boxOppQ[3] || 0, 0],
      userPassYds: initUserPass,
      userRushYds: initUserRush,
      oppPassYds: initOppPass,
      oppRushYds: initOppRush,
      scoringPlays: activeGame?.played && activeGame?.boxScore?.plays ? [...activeGame.boxScore.plays] : [],
      userStats: emptyUserStats(),
      oppStats: emptyOppStats(),
      drivePlaysCount: 0,
      playType: 'PASS_COMPLETE',
      targetY: 48,
      impactBadge: activeGame?.played
        ? `FINAL${initWentOt ? ' (OT)' : ''}: ${userTeamObj?.abbr || 'USER'} ${initUserScore} — ${oppTeamObj?.abbr || 'OPP'} ${initOppScore}`
        : `PRE-GAME COIN TOSS AT MIDFIELD · CALL HEADS OR TAILS`,
      pbpCall: activeGame?.played
        ? `Jim Vance (Play-by-Play): "Final horn sounds — ${userTeamObj?.abbr || 'USER'} ${initUserScore}, ${oppTeamObj?.abbr || 'OPP'} ${initOppScore}."`
        : `Jim Vance (Play-by-Play): "Welcome to ${homeTeam?.city || ''} for ${formatCanonicalCalendarLabel(state)}! Team captains are at midfield for the official coin toss—call Heads or Tails to decide who receives the opening kickoff."`,
      colorAnalystCall: `Coach Troy Sterling (Analyst): "Winning the toss and deferring lets you double-dip at halftime, while receiving sets the physical tone on Drive #1 against ${oppTeamObj?.city || ''} ${oppTeamObj?.name || ''}."`,
      sidelineReporterCall: `Brooke Mercer (Sideline): "Captains are shaking hands at the 50-yard line as the crowd rises for kickoff!"`,
      fourthDownPromptActive: false,
      touchdownBannerTeamAbbr: null,
      divaWrTargets: 0,
      momentumHomePct: 52,
      userTotalYards: initUserYds,
      oppTotalYards: initOppYds,
      userFirstDowns: activeGame?.played ? Math.round(initUserYds / 16.5) : 0,
      oppFirstDowns: activeGame?.played ? Math.round(initOppYds / 16.5) : 0,
      userTurnovers: initUserTo,
      oppTurnovers: initOppTo,
    };
  };

  const buildOpeningKickoffFeedLine = () =>
    `[Coin Toss · Q1 15:00 · Midfield] ${awayTeam?.abbr || 'AWAY'} @ ${homeTeam?.abbr || 'HOME'} captains at the 50-yard line for opening coin toss.`;

  const [gamecastMatchState, setGamecastMatchState] = useState<GamecastMatchState>(
    () => cachedSession?.matchState || buildInitialMatchState()
  );
  const gamecastStateRef = useRef<GamecastMatchState>(gamecastMatchState);
  gamecastStateRef.current = gamecastMatchState;
  const playSeqRef = useRef<number>(gamecastMatchState.playSeq);

  const [commentaryHistory, setCommentaryHistory] = useState<string[]>(
    () => cachedSession?.commentaryHistory || [buildOpeningKickoffFeedLine()]
  );
  const [showDriveOverlay, setShowDriveOverlay] = useState<boolean>(true);
  const [livePlayFilm, setLivePlayFilm] = useState<BroadcastPlayFilmRecord[]>(
    () => cachedSession?.livePlayFilm || []
  );
  const [currentDriveArrows, setCurrentDriveArrows] = useState<FilmDriveArrowPoint[]>(
    () => cachedSession?.currentDriveArrows || []
  );
  const [inspectedFilmPlayId, setInspectedFilmPlayId] = useState<string | null>(null);
  const prevFilmWpRef = useRef<number>(cachedSession?.prevFilmWp ?? 52);
  const prevFilmPossRef = useRef<'USER' | 'OPP'>(cachedSession?.prevFilmPoss ?? 'USER');
  const driveNumberRef = useRef<number>(cachedSession?.driveNumber ?? 1);
  const [halftimeDirectiveBanner, setHalftimeDirectiveBanner] = useState<string | null>(
    () => cachedSession?.halftimeDirectiveBanner ?? null
  );
  const [redPhoneModalOpen, setRedPhoneModalOpen] = useState<boolean>(false);
  const activeSessionKeyRef = useRef<string>(sessionKey);

  // Persist live Gamecast session continuously so VIP Suite RPG state updates & tab switches NEVER reset to Q1 15:00 Coin Toss
  useEffect(() => {
    if (!activeGame) return;
    if (activeGame.played) {
      PERSISTENT_GAMECAST_SESSIONS.delete(sessionKey);
      return;
    }
    PERSISTENT_GAMECAST_SESSIONS.set(sessionKey, {
      matchState: gamecastMatchState,
      commentaryHistory,
      livePlayFilm,
      currentDriveArrows,
      prevFilmWp: prevFilmWpRef.current,
      prevFilmPoss: prevFilmPossRef.current,
      driveNumber: driveNumberRef.current,
      playCallerMode,
      offAlignment,
      defAlignment,
      selectedOffPlay,
      selectedDefPlay,
      halftimeDirectiveBanner,
    });
    // Keep transient map lean (max 4 recent sessions)
    if (PERSISTENT_GAMECAST_SESSIONS.size > 4) {
      const oldestKey = PERSISTENT_GAMECAST_SESSIONS.keys().next().value;
      if (oldestKey && oldestKey !== sessionKey) {
        PERSISTENT_GAMECAST_SESSIONS.delete(oldestKey);
      }
    }
  }, [
    activeGame,
    sessionKey,
    gamecastMatchState,
    commentaryHistory,
    livePlayFilm,
    currentDriveArrows,
    playCallerMode,
    offAlignment,
    defAlignment,
    selectedOffPlay,
    selectedDefPlay,
    halftimeDirectiveBanner,
  ]);

  // Append live VIP Suite RPG owner decisions & Chief of Staff auto-resolve notes cleanly into Broadcast Booth feed
  useEffect(() => {
    if (!externalBoothNote?.line) return;
    setCommentaryHistory((prev) =>
      [externalBoothNote.line, ...prev.filter((l) => l !== externalBoothNote.line)].slice(0, 60)
    );
  }, [externalBoothNote?.id, externalBoothNote?.line]);

  // Only switch/hydrate match state when the composite session key (seasonYear-phase-week-gameId) actually changes!
  useEffect(() => {
    if (!activeGame) return;
    if (activeSessionKeyRef.current === sessionKey) return;
    activeSessionKeyRef.current = sessionKey;
    const saved = !activeGame.played ? PERSISTENT_GAMECAST_SESSIONS.get(sessionKey) : null;
    if (saved) {
      gamecastStateRef.current = saved.matchState;
      playSeqRef.current = saved.matchState.playSeq;
      setGamecastMatchState(saved.matchState);
      setCommentaryHistory(saved.commentaryHistory);
      setLivePlayFilm(saved.livePlayFilm);
      setCurrentDriveArrows(saved.currentDriveArrows);
      prevFilmWpRef.current = saved.prevFilmWp;
      prevFilmPossRef.current = saved.prevFilmPoss;
      driveNumberRef.current = saved.driveNumber;
      setHalftimeDirectiveBanner(saved.halftimeDirectiveBanner);
      setPlayCallerMode(saved.playCallerMode);
      return;
    }
    const freshState = buildInitialMatchState();
    gamecastStateRef.current = freshState;
    playSeqRef.current = freshState.playSeq;
    setGamecastMatchState(freshState);
    setCommentaryHistory([buildOpeningKickoffFeedLine()]);
    setLivePlayFilm([]);
    setCurrentDriveArrows([]);
    setInspectedFilmPlayId(null);
    prevFilmWpRef.current = 52;
    prevFilmPossRef.current = 'USER';
    driveNumberRef.current = 1;
    setHalftimeDirectiveBanner(null);
    setPlayCallerMode('TACTICAL_PLAY_CALLER');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey]);

  if (!activeGame || !homeTeam || !awayTeam) return null;

  const subPackages =
    state.formationSubPackages || buildInitialFormationSubPackages();
  const activeReaction = state.activeSidelineReaction || 'BUMP_AND_RUN_PRESS';
  const prepBalance = evaluateWeeklyPrepBalance(state.weeklyPrepSchedule);
  const staff31Metrics = evaluateBears31StaffMetrics(state.staff);
  const twoWayMetrics = evaluateTwoWayIronmanMetrics(state);

  // System Update 3.3: Pull real 1st-string starters directly from state.depthChart for 22-dot field & broadcast callouts
  const depthStarterBySlot = (slotId: string) => {
    const slot = (state.depthChart || []).find((s) => s.slotId === slotId);
    if (!slot?.string1Id) return null;
    return state.roster.find((p) => p.id === slot.string1Id) || null;
  };
  const resolveDotStarterName = (dotId: string): string => {
    const mapDotToSlot: Record<string, string> = {
      LT: 'LT',
      LG: 'LG',
      C: 'C',
      RG: 'RG',
      RT: 'RT',
      QB: 'QB',
      RB: 'RB',
      FB: 'RB',
      TE: 'TE',
      TE1: 'TE',
      TE2: 'TE',
      WR1: 'WR1',
      WR2: 'WR2',
      WR3: 'SLOT_WR',
      SL: 'SLOT_WR',
      DE1: 'EDGE1',
      DE2: 'EDGE2',
      DT1: 'DT1',
      DT2: 'DT2',
      NT: 'DT2',
      SAM: 'OLB1',
      OLB1: 'OLB1',
      MIKE: 'MLB',
      ILB1: 'MLB',
      LB1: 'MLB',
      WILL: 'OLB2',
      ILB2: 'OLB2',
      LB2: 'OLB2',
      OLB2: 'OLB2',
      CB1: 'CB1',
      CB2: 'CB2',
      NCB: 'NICKEL',
      FS: 'FS',
      SS: 'SS',
    };
    const slotKey = mapDotToSlot[dotId];
    const starter = slotKey ? depthStarterBySlot(slotKey) : null;
    if (!starter) return '';
    const parts = starter.name.trim().split(' ');
    return parts[parts.length - 1] || starter.name;
  };

  const starQb =
    depthStarterBySlot('QB') ||
    state.roster.filter((p) => p.pos === 'QB').sort((a, b) => b.ovr - a.ovr)[0] ||
    state.roster[0];
  const starWr =
    depthStarterBySlot('WR1') ||
    state.roster.filter((p) => p.pos === 'WR').sort((a, b) => b.ovr - a.ovr)[0] ||
    state.roster[1];
  const starWr2 =
    depthStarterBySlot('WR2') ||
    state.roster.filter((p) => p.pos === 'WR').sort((a, b) => b.ovr - a.ovr)[1] ||
    starWr;
  const starTe =
    depthStarterBySlot('TE') ||
    state.roster.filter((p) => p.pos === 'TE').sort((a, b) => b.ovr - a.ovr)[0] ||
    starWr;
  const starRb =
    depthStarterBySlot('RB') ||
    state.roster.filter((p) => p.pos === 'RB').sort((a, b) => b.ovr - a.ovr)[0] ||
    state.roster[2];
  const starEdge =
    depthStarterBySlot('EDGE1') ||
    state.roster.filter((p) => p.pos === 'DL' || p.pos === 'LB').sort((a, b) => b.ovr - a.ovr)[0] ||
    state.roster[3];
  const starLb =
    depthStarterBySlot('MLB') ||
    state.roster.filter((p) => p.pos === 'LB').sort((a, b) => b.ovr - a.ovr)[0] ||
    starEdge;
  const starCb =
    depthStarterBySlot('CB1') ||
    state.roster.filter((p) => p.pos === 'CB').sort((a, b) => b.ovr - a.ovr)[0] ||
    state.roster[4];

  // Gamecast 3.0 (v7.2.6): Resolve real opponent starting roster players from allTeamsLeagueRosters (zero generic "BUF QB/RB/WR1" placeholders)
  const oppRoster = state.allTeamsLeagueRosters?.[oppTeamObj.id]?.roster || [];
  const resolveOppStarter = (
    positions: string[],
    rankIdx: number,
    fallbackSlot: string
  ): { player: typeof state.roster[0] | null; name: string } => {
    const matches = oppRoster
      .filter((p) => positions.includes(p.pos))
      .sort((a, b) => b.ovr - a.ovr);
    const chosen = matches[rankIdx] || matches[0] || null;
    if (chosen?.name) {
      return { player: chosen, name: chosen.name };
    }
    const fallbackFirsts = [
      'Jalen', 'Marcus', 'DeVonte', 'Trey', 'Caleb', 'Darius', 'Micah', 'Xavier',
      'Bryce', 'Cam', 'Trevor', 'Aidan', 'Jordan', 'Kyler', 'Garrett', 'Derrick',
    ];
    const fallbackLasts = [
      'Brooks', 'Holloway', 'Mercer', 'Redmond', 'Tate', 'Calloway', 'Sutton', 'Keller',
      'Pryor', 'Grayson', 'Kincaid', 'Ramsey', 'Whitaker', 'Benson', 'Davenport', 'Vaughn',
    ];
    let h = 2166136261;
    const key = `${oppTeamObj.id}::${fallbackSlot}::${rankIdx}`;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const absH = Math.abs(h);
    return {
      player: null,
      name: `${fallbackFirsts[absH % fallbackFirsts.length]} ${fallbackLasts[(absH >> 4) % fallbackLasts.length]}`,
    };
  };

  const oppQb = resolveOppStarter(['QB'], 0, 'QB1');
  const oppRb = resolveOppStarter(['RB'], 0, 'RB1');
  const oppWr1 = resolveOppStarter(['WR'], 0, 'WR1');
  const oppWr2 = resolveOppStarter(['WR'], 1, 'WR2');
  const oppTe = resolveOppStarter(['TE'], 0, 'TE1');
  const oppEdge = resolveOppStarter(['DL', 'LB'], 0, 'EDGE1');
  const oppLb = resolveOppStarter(['LB'], 0, 'MLB');
  const oppCb = resolveOppStarter(['CB', 'S'], 0, 'CB1');

  const possTeam = gamecastMatchState.possession === 'USER' ? userTeamObj : oppTeamObj;
  const defTeam = gamecastMatchState.possession === 'USER' ? oppTeamObj : userTeamObj;
  const ballYardLine = gamecastMatchState.ballYardLine;
  const prevYardLine = gamecastMatchState.prevBallYard;
  const activeDownLabel = formatDownAndDistance(
    gamecastMatchState.down,
    gamecastMatchState.toGo,
    gamecastMatchState.ballYardLine
  );
  const activeQuarterClock = gamecastMatchState.isFinal
    ? gamecastMatchState.wentOT
      ? 'FINAL (OT) · 00:00'
      : 'FINAL · 00:00'
    : `${
        typeof gamecastMatchState.quarter === 'number'
          ? `Q${gamecastMatchState.quarter}`
          : gamecastMatchState.quarter
      } · ${formatGamecastClock(gamecastMatchState.clockSec)}`;
  const activeFieldYardLabel = formatFieldYardLabel(
    ballYardLine,
    possTeam.abbr,
    defTeam.abbr
  );
  const activeImpactBadge = gamecastMatchState.impactBadge;
  const activeVectorType = gamecastMatchState.playType;
  const targetY = gamecastMatchState.targetY;
  const isFourthDownSituation =
    !gamecastMatchState.isFinal &&
    (gamecastMatchState.fourthDownPromptActive || gamecastMatchState.down === 4);

  const liveHomeScore = userIsHome
    ? gamecastMatchState.userScore
    : gamecastMatchState.oppScore;
  const liveAwayScore = userIsHome
    ? gamecastMatchState.oppScore
    : gamecastMatchState.userScore;

  // 22-Dot Tactical Coordinates
  const { offenseDots, defenseDots } = build22PlayerFormationDots(
    offAlignment,
    defAlignment
  );

  const momentumHomePct = gamecastMatchState.momentumHomePct;

  // Atomic Single-Source-of-Truth PlayRecord builder driven by snapState.lastSnapAudit
  const commitSnapFilmRecord = (snapState: GamecastMatchState): void => {
    if (!activeGame || !homeTeam || !awayTeam || snapState.playSeq <= 0) return;
    const seq = snapState.playSeq;
    const playId = `${activeGame.id}_live_${seq}`;
    const audit = snapState.lastSnapAudit;

    const offSide: 'USER' | 'OPP' = audit ? audit.offenseSide : snapState.possession;
    const snapOffTeam = offSide === 'USER' ? userTeamObj : oppTeamObj;
    const snapDefTeam = offSide === 'USER' ? oppTeamObj : userTeamObj;
    const isHomePoss = snapOffTeam.id === homeTeam.id;

    const wpBefore = prevFilmWpRef.current;
    const wpAfter = snapState.momentumHomePct;
    const rawDeltaHome = Number((wpAfter - wpBefore).toFixed(1));
    const possWpDeltaPct = isHomePoss ? rawDeltaHome : Number((-rawDeltaHome).toFixed(1));
    prevFilmWpRef.current = wpAfter;

    const possFlipped = prevFilmPossRef.current !== offSide;
    if (possFlipped) {
      driveNumberRef.current += 1;
      prevFilmPossRef.current = offSide;
    }

    const startYd = audit ? Math.max(0, Math.min(99, audit.startYard)) : Math.max(0, Math.min(99, snapState.prevBallYard));
    const endYd = audit ? Math.max(0, Math.min(100, audit.endYard)) : Math.max(0, Math.min(100, snapState.ballYardLine));
    const yardsGained = audit ? audit.yardsGained : endYd - startYd;
    const lowPbp = (snapState.pbpCall || '').toLowerCase();
    const snapPlayType: FilmPlayType = audit
      ? audit.playType
      : /field goal|\bfg\b/i.test(lowPbp)
      ? 'FG'
      : /\bpunt\b/i.test(lowPbp)
      ? 'PUNT'
      : /kickoff|kick return/i.test(lowPbp)
      ? 'KICKOFF'
      : snapState.playType === 'SACK_STUFF'
      ? 'SACK'
      : snapState.playType === 'RUN_GAIN'
      ? 'RUN_INSIDE'
      : 'PASS_SHORT';

    const isLiveFg = snapPlayType === 'FG';
    const isLivePunt = snapPlayType === 'PUNT';
    const isLiveKickoff = snapPlayType === 'KICKOFF';
    const isLiveSpecialTeams = isLiveFg || isLivePunt || isLiveKickoff;
    const isTd = audit ? audit.isTd : snapState.playType === 'TOUCHDOWN';
    const isInt = !isLiveSpecialTeams && (audit ? audit.isTurnover : /intercept|pick-6/i.test(lowPbp));

    const playCategory: FilmPlayCategory = isLiveFg
      ? 'FIELD_GOAL'
      : isLivePunt
      ? 'PUNT'
      : isLiveKickoff
      ? 'KICKOFF'
      : isTd
      ? 'TOUCHDOWN'
      : isInt
      ? 'INTERCEPTION'
      : snapPlayType === 'SACK'
      ? 'SACK'
      : snapPlayType === 'RUN_INSIDE' || snapPlayType === 'RUN_OUTSIDE' || snapPlayType === 'QB_SNEAK'
      ? 'RUN'
      : audit?.isIncomplete || snapState.playType === 'PASS_INCOMPLETE'
      ? 'PASS_INCOMPLETE'
      : 'PASS_COMPLETE';

    const offConceptByType: Record<
      FilmPlayType,
      { concept: OffPlayConceptId; name: string; formation: string }
    > = {
      QB_SNEAK: { concept: 'QB_SNEAK_GOAL_LINE', name: 'Goal-Line QB Wedge Sneak', formation: 'Goal-Line Heavy I' },
      RUN_INSIDE: { concept: 'INSIDE_ZONE_RUN', name: 'Power Inside Zone Duo', formation: 'Singleback Heavy 12' },
      RUN_OUTSIDE: { concept: 'OUTSIDE_SWEEP_RUN', name: 'Outside Zone Stretch Sweep', formation: 'Pistol Wing Jet' },
      PASS_SHORT: { concept: 'WEST_COAST_SLANT', name: 'West Coast Quick Slants / RPO', formation: 'Gun 11 Trips' },
      PASS_DEEP: { concept: 'SHOTGUN_FOUR_VERTS', name: 'Shotgun 4-Verticals Deep Seam', formation: 'Gun 11 Spread' },
      PA_PASS: { concept: 'PLAY_ACTION_POST', name: 'Play-Action Deep Post Shot', formation: '12 Personnel PA' },
      SCREEN: { concept: 'SCREEN_PASS', name: 'HB Slip Screen Counter', formation: 'Gun Offset Screen' },
      SACK: { concept: 'WEST_COAST_SLANT', name: 'Dropback Pass Protection', formation: 'Gun 11 Spread' },
      FG: { concept: 'FIELD_GOAL', name: 'FG Heavy Protection', formation: 'FG Heavy Unit' },
      PUNT: { concept: 'PUNT', name: 'Spread Punt Shield', formation: 'Punt Protection' },
      KICKOFF: { concept: 'KICKOFF_RETURN', name: 'Kickoff Coverage Unit', formation: 'Kickoff Team' },
    };
    const offMeta = offConceptByType[snapPlayType];

    const usedDefCard = audit?.defCard || selectedDefPlay;
    const isGoalLineDefense =
      !isLiveSpecialTeams &&
      (snapPlayType === 'QB_SNEAK' || (startYd >= 94 && (snapPlayType === 'RUN_INSIDE' || snapPlayType === 'RUN_OUTSIDE')));
    const defShellMap: Record<
      DefensivePlayCallCardId,
      { shell: DefShellConceptId; name: string; preSnap: string; disguised: boolean }
    > = {
      TWO_HIGH_COVER34_SHELL: {
        shell: 'COVER_2_SHELL',
        name: 'Two-High Cover 2/4 Shell',
        preSnap: 'Two-High Safety',
        disguised: false,
      },
      ZERO_BLITZ_ALL_OUT: {
        shell: 'COVER_0_BLITZ',
        name: 'All-Out Cover 0 Blitz',
        preSnap: '6-Man Mugged Front',
        disguised: false,
      },
      PRESS_MAN_ISLAND: {
        shell: 'COVER_1_ROBBER',
        name: 'Cover 1 Robber Press',
        preSnap: 'Two-High → Single-High',
        disguised: true,
      },
      STACK_BOX_RUN_BLITZ: {
        shell: 'COVER_3_SKY',
        name: 'Cover 3 Sky Run Blitz',
        preSnap: 'Single-High → Buzz',
        disguised: true,
      },
    };
    const defMeta = isLiveFg
      ? {
          shell: 'FG_BLOCK_SAFE' as DefShellConceptId,
          name: 'FG Block / Safe Return',
          preSnap: '10-Man Edge Rush · 1 Deep',
          disguised: false,
        }
      : isLivePunt
      ? {
          shell: 'PUNT_SAFE_RETURN' as DefShellConceptId,
          name: 'Punt Safe / Return Wall',
          preSnap: 'Dual-Gunner Jam · Returner',
          disguised: false,
        }
      : isLiveKickoff
      ? {
          shell: 'KICKOFF_RETURN_UNIT' as DefShellConceptId,
          name: 'Kickoff Return Wedge',
          preSnap: 'Deep Return Set',
          disguised: false,
        }
      : isGoalLineDefense
      ? {
          shell: 'GOAL_LINE_5_3' as DefShellConceptId,
          name: 'Goal-Line 5-3 Heavy Box',
          preSnap: '8-Man Stacked Goal-Line Box',
          disguised: false,
        }
      : defShellMap[usedDefCard] || {
          shell: 'COVER_2_SHELL' as DefShellConceptId,
          name: 'Base 4-3 Shell',
          preSnap: 'Two-High Safety',
          disguised: false,
        };

    const isBlitzed = isLiveSpecialTeams
      ? false
      : usedDefCard === 'ZERO_BLITZ_ALL_OUT' ||
        usedDefCard === 'STACK_BOX_RUN_BLITZ' ||
        defAlignment === 'COVER_0_ALL_OUT_BLITZ';
    const isPressured = isLiveSpecialTeams ? false : isBlitzed || playCategory === 'SACK';
    const outcomeTags: string[] = [];
    if (isLiveSpecialTeams) {
      if (isLiveFg) outcomeTags.push('FIELD GOAL', 'SPECIAL TEAMS');
      else if (isLivePunt) outcomeTags.push('PUNT', 'SPECIAL TEAMS');
      else outcomeTags.push('KICKOFF', 'SPECIAL TEAMS');
    } else {
      if (isTd) outcomeTags.push('TOUCHDOWN');
      if (isInt) outcomeTags.push('TURNOVER');
      if (playCategory === 'SACK') outcomeTags.push('SACK');
      if (isBlitzed) outcomeTags.push('BLITZED');
      if (isPressured && playCategory !== 'RUN') outcomeTags.push('PRESSURED');
      if (defMeta.disguised) outcomeTags.push('DISGUISE');
      if (yardsGained >= 20) outcomeTags.push(`EXPLOSIVE +${yardsGained}`);
      if (outcomeTags.length === 0) outcomeTags.push(yardsGained >= 8 ? 'FIRST DOWN' : 'LIVE SNAP');
    }

    const matchedAnalyst = buildMatchedAnalystComment({
      offAbbr: snapOffTeam.abbr,
      defAbbr: snapDefTeam.abbr,
      playType: snapPlayType,
      yardsGained,
      defCallName: defMeta.name,
      isTd,
      isTurnover: isInt,
      leadActor: audit?.leadActor,
    });

    const snapHomeScore = userIsHome ? snapState.userScore : snapState.oppScore;
    const snapAwayScore = userIsHome ? snapState.oppScore : snapState.userScore;

    const arrowPt: FilmDriveArrowPoint = {
      playId,
      playSeq: seq,
      startYard: startYd,
      endYard: endYd,
      yardsGained,
      category: playCategory,
      shortLabel: isTd
        ? `TD +${Math.max(1, yardsGained)}`
        : `${yardsGained >= 0 ? '+' : ''}${yardsGained}y`,
    };

    setCurrentDriveArrows((prevArrows) => {
      const nextArrows = possFlipped ? [arrowPt] : [...prevArrows.slice(-9), arrowPt];
      const rec: BroadcastPlayFilmRecord = {
        id: playId,
        gameId: activeGame.id,
        playSeq: seq,
        driveNo: driveNumberRef.current,
        quarterLabel:
          audit?.quarterLabel ||
          (typeof snapState.quarter === 'number'
            ? `Q${snapState.quarter}`
            : String(snapState.quarter)),
        clockLabel: audit?.clockLabel || formatGamecastClock(snapState.clockSec),
        downDistance: audit?.downDistance || activeDownLabel,
        startYard: startYd,
        endYard: endYd,
        yardsGained,
        possTeamAbbr: snapOffTeam.abbr,
        possTeamColor: snapOffTeam.color,
        defTeamAbbr: snapDefTeam.abbr,
        defTeamColor: snapDefTeam.color,
        offenseTeamId: snapOffTeam.id,
        defenseTeamId: snapDefTeam.id,
        playType: snapPlayType,
        awayAbbr: awayTeam.abbr,
        awayColor: awayTeam.color,
        homeAbbr: homeTeam.abbr,
        homeColor: homeTeam.color,
        awayScoreAfter: snapAwayScore,
        homeScoreAfter: snapHomeScore,
        offPlayName: offMeta.name,
        offFormation: offMeta.formation,
        offConcept: offMeta.concept,
        defCallName: defMeta.name,
        defShell: defMeta.shell,
        preSnapShell: defMeta.preSnap,
        isDisguisedShell: defMeta.disguised,
        playCategory,
        wpHomeBefore: wpBefore,
        wpHomeAfter: wpAfter,
        possWpDeltaPct,
        outcomeTags: outcomeTags.slice(0, 4),
        keyMatchupPlayers: buildKeyMatchupsForPlay({
          state,
          offTeam: snapOffTeam,
          defTeam: snapDefTeam,
          playCategory,
          yardsGained,
          isBlitzed,
          isPressured,
          explicitPasser: snapOffTeam.id === state.userTeamId ? starQb : oppQb.player,
          explicitTarget: snapOffTeam.id === state.userTeamId ? starWr : oppWr1.player,
          explicitRusher: snapOffTeam.id === state.userTeamId ? starRb : oppRb.player,
          explicitDefender: snapDefTeam.id === state.userTeamId ? starEdge : oppEdge.player,
          pbpText: snapState.pbpCall,
        }),
        pbpText: snapState.pbpCall,
        analystNote: matchedAnalyst,
        drivePlays: nextArrows,
      };
      recordLivePlayFilm(activeGame.id, rec);
      setLivePlayFilm((prevFilm) => [rec, ...prevFilm.filter((x) => x.id !== rec.id)].slice(0, 120));
      return nextArrows;
    });
  };

  // Automatically record single-snap film whenever playSeq advances and isn't already recorded
  useEffect(() => {
    if (!activeGame || !homeTeam || !awayTeam || gamecastMatchState.playSeq <= 0) return;
    const playId = `${activeGame.id}_live_${gamecastMatchState.playSeq}`;
    if (livePlayFilm.some((f) => f.id === playId)) return;
    commitSnapFilmRecord(gamecastMatchState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamecastMatchState.playSeq, gamecastMatchState.gameId]);

  // Helper: execute a real kickoff play (opening, post-TD/FG, or Q3 2nd-half start)
  const executeKickoffStep = (
    cur: GamecastMatchState,
    kickingSide: 'USER' | 'OPP'
  ): { next: GamecastMatchState; logLine: string } => {
    const seq = cur.playSeq + 1;
    const receivingSide: 'USER' | 'OPP' = kickingSide === 'USER' ? 'OPP' : 'USER';
    const kickTeam = kickingSide === 'USER' ? userTeamObj : oppTeamObj;
    const recTeam = receivingSide === 'USER' ? userTeamObj : oppTeamObj;
    const koRoll = rollGamecastKickoffOutcome(cur.rngState);
    const qLbl = typeof cur.quarter === 'number' ? `Q${cur.quarter}` : cur.quarter;
    const qIdx = quarterIdxOf(cur.quarter);

    if (koRoll.outcome === 'TOUCHBACK') {
      // Touchback to own 25
      const pbp = `Jim Vance (Play-by-Play): "${kickTeam.abbr} boots the kickoff deep through the back of the end zone — touchback! ${recTeam.city} ${recTeam.name} takes over at 1st & 10 from their own 25."`;
      const analyst = `Coach Troy Sterling (Analyst): "Clean coverage discipline by ${kickTeam.abbr}; no return yardage surrendered."`;
      const reporter = `Brooke Mercer (Sideline): "${recTeam.abbr}'s offense trots onto the field looking to seize early rhythm."`;
      return {
        next: {
          ...cur,
          rngState: koRoll.nextRngState,
          playSeq: seq,
          matchStage: 'LIVE',
          pendingKickoffBy: null,
          possession: receivingSide,
          ballYardLine: 25,
          prevBallYard: 5,
          down: 1,
          toGo: 10,
          drivePlaysCount: 0,
          playType: 'RUN_GAIN',
          targetY: 50,
          touchdownBannerTeamAbbr: null,
          impactBadge: `KICKOFF TOUCHBACK · ${recTeam.abbr} 1ST & 10 @ OWN 25`,
          pbpCall: pbp,
          colorAnalystCall: analyst,
          sidelineReporterCall: reporter,
          lastSnapAudit: {
            seq,
            offenseSide: receivingSide,
            startYard: 0,
            endYard: 25,
            yardsGained: 25,
            offCard: selectedOffPlay,
            defCard: selectedDefPlay,
            playType: 'KICKOFF',
            downDistance: 'Kickoff',
            quarterLabel: qLbl,
            clockLabel: formatGamecastClock(cur.clockSec),
            isTd: false,
            isTurnover: false,
            isSack: false,
            isIncomplete: false,
          },
        },
        logLine: `[Play #${seq} · ${qLbl} ${formatGamecastClock(cur.clockSec)} · KICKOFF] ${pbp}`,
      };
    }

    if (koRoll.outcome === 'RETURN_TD') {
      // Kickoff Return Touchdown!
      const nextUserQ: [number, number, number, number, number] = [...cur.userQ];
      const nextOppQ: [number, number, number, number, number] = [...cur.oppQ];
      if (receivingSide === 'USER') nextUserQ[qIdx] += 7;
      else nextOppQ[qIdx] += 7;
      const nextUserScore = receivingSide === 'USER' ? cur.userScore + 7 : cur.userScore;
      const nextOppScore = receivingSide === 'OPP' ? cur.oppScore + 7 : cur.oppScore;
      const nextClock = Math.max(0, cur.clockSec - koRoll.clockRunoffSec);
      const pbp = `Jim Vance (Play-by-Play): "HOUSE CALL!! ${recTeam.abbr} hits the seam at the 30, splits the kicker, and takes the kickoff ${koRoll.returnYds} YARDS TO THE HOUSE FOR A TOUCHDOWN! (+7 PTS)"`;
      const analyst = `Coach Troy Sterling (Analyst): "Special teams dynamite! One missed lane assignment flipped the entire stadium!"`;
      const reporter = `Brooke Mercer (Sideline): "The entire ${recTeam.abbr} sideline just emptied onto the grass in celebration!"`;
      const scoreSummary = `${qLbl} ${formatGamecastClock(nextClock)} — ${recTeam.abbr} ${koRoll.returnYds}-yd Kickoff Return TD (${awayTeam.abbr} ${userIsHome ? nextOppScore : nextUserScore}-${homeTeam.abbr} ${userIsHome ? nextUserScore : nextOppScore})`;
      return {
        next: {
          ...cur,
          rngState: koRoll.nextRngState,
          playSeq: seq,
          matchStage: 'KICKOFF',
          pendingKickoffBy: receivingSide,
          possession: kickingSide,
          ballYardLine: 25,
          prevBallYard: 2,
          clockSec: nextClock,
          down: 1,
          toGo: 10,
          userScore: nextUserScore,
          oppScore: nextOppScore,
          userQ: nextUserQ,
          oppQ: nextOppQ,
          scoringPlays: [scoreSummary, ...cur.scoringPlays].slice(0, 12),
          drivePlaysCount: 0,
          playType: 'TOUCHDOWN',
          targetY: koRoll.targetY,
          touchdownBannerTeamAbbr: recTeam.abbr,
          impactBadge: `🔥 ${koRoll.returnYds}-YD KICKOFF RETURN TD ${recTeam.abbr}! (+7 PTS)`,
          pbpCall: pbp,
          colorAnalystCall: analyst,
          sidelineReporterCall: reporter,
          momentumHomePct: clampWinProb(cur.momentumHomePct + ((receivingSide === 'USER') === userIsHome ? 15 : -15)),
        },
        logLine: `[Play #${seq} · ${qLbl} ${formatGamecastClock(nextClock)} · KR TD] ${pbp}`,
      };
    }

    // Standard or Explosive Kickoff Return
    const returnSpot = koRoll.returnSpot;
    const returnYds = koRoll.returnYds;
    const nextClock = Math.max(0, cur.clockSec - koRoll.clockRunoffSec);
    const isExplosive = koRoll.isExplosive;
    const pbp = `Jim Vance (Play-by-Play): "${kickTeam.abbr} kicks it deep — ${recTeam.abbr} ${
      isExplosive ? 'breaks past the wedge for an explosive' : 'sprints upfield for a'
    } ${returnYds}-yard kickoff return out to the ${formatFieldYardLabel(returnSpot, recTeam.abbr, kickTeam.abbr)}!"`;
    const analyst = `Coach Troy Sterling (Analyst): "${
      isExplosive
        ? `Huge hidden yardage on special teams setting ${recTeam.abbr} up near midfield!`
        : `Solid return lane sets up 1st & 10 with favorable starting field position.`
    }"`;
    const reporter = `Brooke Mercer (Sideline): "${recTeam.abbr} special teams captain is firing up the unit coming off the turf."`;
    return {
      next: {
        ...cur,
        rngState: koRoll.nextRngState,
        playSeq: seq,
        matchStage: 'LIVE',
        pendingKickoffBy: null,
        possession: receivingSide,
        ballYardLine: returnSpot,
        prevBallYard: Math.max(1, returnSpot - returnYds),
        clockSec: nextClock,
        down: 1,
        toGo: 10,
        drivePlaysCount: 0,
        playType: 'RUN_GAIN',
        targetY: koRoll.targetY,
        touchdownBannerTeamAbbr: null,
        impactBadge: `${isExplosive ? 'EXPLOSIVE ' : ''}${returnYds}-YD KICKOFF RETURN · ${recTeam.abbr} @ ${formatFieldYardLabel(returnSpot, recTeam.abbr, kickTeam.abbr)}`,
        pbpCall: pbp,
        colorAnalystCall: analyst,
        sidelineReporterCall: reporter,
        momentumHomePct: clampWinProb(
          cur.momentumHomePct + (isExplosive ? ((receivingSide === 'USER') === userIsHome ? 4 : -4) : 0)
        ),
        lastSnapAudit: {
          seq,
          offenseSide: receivingSide,
          startYard: Math.max(0, returnSpot - returnYds),
          endYard: returnSpot,
          yardsGained: returnYds,
          offCard: selectedOffPlay,
          defCard: selectedDefPlay,
          playType: 'KICKOFF',
          downDistance: 'Kickoff Return',
          quarterLabel: qLbl,
          clockLabel: formatGamecastClock(nextClock),
          isTd: false,
          isTurnover: false,
          isSack: false,
          isIncomplete: false,
        },
      },
      logLine: `[Play #${seq} · ${qLbl} ${formatGamecastClock(nextClock)} · KICKOFF RET] ${pbp}`,
    };
  };

  // Interactive Coin Toss & Kickoff Handlers (Gamecast 3.0 — True Per-Game Entropy)
  const handleCoinTossCall = (call: 'HEADS' | 'TAILS') => {
    const cur = gamecastStateRef.current;
    if (cur.matchStage !== 'COIN_TOSS' || cur.isFinal) return;
    const toss = rollGamecastCoinToss(cur.rngState, call);
    const { coinFlipResult, userWonToss, cpuDefers, nextRngState } = toss;
    playExecutiveSoundCue('CHIME', state.soundMuted);

    if (userWonToss) {
      const nextState: GamecastMatchState = {
        ...cur,
        rngState: nextRngState,
        coinTossCall: call,
        coinTossWinner: 'USER',
        impactBadge: `COIN LANDS ${coinFlipResult}! ${userTeamObj.abbr} WINS THE TOSS — RECEIVE OR DEFER?`,
        pbpCall: `Jim Vance (Play-by-Play): "The coin lands ${coinFlipResult}! ${userTeamObj.city} ${userTeamObj.name} wins the opening toss — do you elect to Receive now or Defer to the 2nd half?"`,
      };
      gamecastStateRef.current = nextState;
      setGamecastMatchState(nextState);
      setCommentaryHistory((prev) => [
        `[Coin Toss · Q1 15:00] Called ${call} — coin landed ${coinFlipResult}! ${userTeamObj.abbr} won the toss.`,
        ...prev.slice(0, 14),
      ]);
    } else {
      // CPU wins toss and usually elects to Defer (standard NFL strategy) -> User receives Q1, CPU receives Q3
      const q1Receiver: 'USER' | 'OPP' = cpuDefers ? 'USER' : 'OPP';
      const kickingFirst: 'USER' | 'OPP' = q1Receiver === 'USER' ? 'OPP' : 'USER';
      const nextState: GamecastMatchState = {
        ...cur,
        rngState: nextRngState,
        matchStage: 'KICKOFF',
        coinTossCall: call,
        coinTossWinner: 'OPP',
        coinTossChoice: cpuDefers ? 'DEFER' : 'RECEIVE',
        secondHalfReceiver: cpuDefers ? 'OPP' : 'USER',
        pendingKickoffBy: kickingFirst,
        possession: q1Receiver,
        impactBadge: `${oppTeamObj.abbr} WINS TOSS (${coinFlipResult}) & ELECTS TO ${cpuDefers ? 'DEFER' : 'RECEIVE'}!`,
        pbpCall: `Jim Vance (Play-by-Play): "Coin lands ${coinFlipResult} — ${oppTeamObj.city} wins the toss and elects to ${
          cpuDefers ? `defer to the second half! ${userTeamObj.abbr} will receive the opening kickoff!` : `receive the opening kickoff!`
        }"`,
      };
      gamecastStateRef.current = nextState;
      setGamecastMatchState(nextState);
      setCommentaryHistory((prev) => [
        `[Coin Toss · Q1 15:00] ${oppTeamObj.abbr} won the toss (${coinFlipResult}) and elected to ${cpuDefers ? 'Defer' : 'Receive'}.`,
        ...prev.slice(0, 14),
      ]);
    }
  };

  const handleCoinTossDecision = (choice: 'RECEIVE' | 'DEFER') => {
    const cur = gamecastStateRef.current;
    if (cur.matchStage !== 'COIN_TOSS' || cur.isFinal) return;
    const q1Receiver: 'USER' | 'OPP' = choice === 'RECEIVE' ? 'USER' : 'OPP';
    const kickingFirst: 'USER' | 'OPP' = q1Receiver === 'USER' ? 'OPP' : 'USER';
    playExecutiveSoundCue('CHIME', state.soundMuted);
    const nextState: GamecastMatchState = {
      ...cur,
      matchStage: 'KICKOFF',
      coinTossChoice: choice,
      secondHalfReceiver: choice === 'RECEIVE' ? 'OPP' : 'USER',
      pendingKickoffBy: kickingFirst,
      possession: q1Receiver,
      impactBadge: `${userTeamObj.abbr} ELECTS TO ${choice} — READY FOR OPENING KICKOFF!`,
      pbpCall: `Jim Vance (Play-by-Play): "${userTeamObj.city} elects to ${
        choice === 'RECEIVE'
          ? `receive the opening kickoff! ${oppTeamObj.abbr} tees it up at the 35-yard line.`
          : `defer to the second half! ${userTeamObj.abbr} will kick off to ${oppTeamObj.abbr} to start Q1.`
      }"`,
    };
    gamecastStateRef.current = nextState;
    setGamecastMatchState(nextState);
    setCommentaryHistory((prev) => [
      `[Coin Toss · Q1 15:00] ${userTeamObj.abbr} elected to ${choice}. ${kickingFirst === 'USER' ? userTeamObj.abbr : oppTeamObj.abbr} set to kick off.`,
      ...prev.slice(0, 14),
    ]);
  };

  const handleExecuteKickoff = () => {
    const cur = gamecastStateRef.current;
    if (cur.isFinal) return;
    const kickingSide = cur.pendingKickoffBy || (cur.possession === 'USER' ? 'OPP' : 'USER');
    const { next, logLine } = executeKickoffStep(cur, kickingSide);
    playSeqRef.current = next.playSeq;
    gamecastStateRef.current = next;
    if (next.playType === 'TOUCHDOWN') {
      playExecutiveSoundCue('CROWD_SURGE', state.soundMuted);
    } else {
      playExecutiveSoundCue('CHIME', state.soundMuted);
    }
    setGamecastMatchState(next);
    setCommentaryHistory((prev) => [logLine, ...prev.slice(0, 59)]);
  };

  // Pure single-play step function calibrated for realistic NFL scoring (17-13 to 34-27), yardage (290-430 yds/team), and OT/2OT resolution
  const computeNextPlayStep = (
    cur: GamecastMatchState,
    offCard: OffensivePlayCallCardId,
    defCard: DefensivePlayCallCardId,
    reactionOverride?: SidelineTacticalReactionId
  ): { next: GamecastMatchState; logLine: string; isDriveEnd: boolean; scoredTd: boolean } => {
    // Auto-resolve pending Coin Toss or Kickoff seamlessly if user/QA clicks a play card, Snap Ball, Step Drive, Sim Quarter, or Sim Full Game
    let prepared = cur;
    if (!cur.isFinal && (cur.matchStage === 'COIN_TOSS' || cur.matchStage === 'KICKOFF')) {
      const kickingSide: 'USER' | 'OPP' =
        cur.matchStage === 'COIN_TOSS'
          ? 'OPP'
          : cur.pendingKickoffBy || (cur.possession === 'USER' ? 'OPP' : 'USER');
      const ko = executeKickoffStep(
        {
          ...cur,
          coinTossWinner: cur.coinTossWinner || 'USER',
          coinTossChoice: cur.coinTossChoice || 'RECEIVE',
        },
        kickingSide
      );
      prepared = {
        ...ko.next,
        // Keep seq aligned so play call advances immediately right after opening kickoff when clicked directly from Q1 15:00
        playSeq: cur.playSeq,
        matchStage: 'LIVE',
        pendingKickoffBy: null,
      };
    }

    const seq = prepared.playSeq + 1;
    // If game already finished, start a fresh Q1 possession with brand-new session entropy
    const base: GamecastMatchState = prepared.isFinal
      ? {
          ...prepared,
          rngState: createGamecastSessionSeed({
            seasonYear: state.seasonYear,
            week: activeGame?.week || state.week,
            homeTeamId: homeTeam?.id || activeGame?.homeId || 'HOME',
            awayTeamId: awayTeam?.id || activeGame?.awayId || 'AWAY',
          }),
          matchStage: 'LIVE',
          pendingKickoffBy: null,
          playSeq: seq - 1,
          quarter: 1,
          clockSec: 900,
          isFinal: false,
          wentOT: false,
          possession: 'USER',
          ballYardLine: 25,
          prevBallYard: 20,
          down: 1,
          toGo: 10,
          userScore: 0,
          oppScore: 0,
          userQ: [0, 0, 0, 0, 0],
          oppQ: [0, 0, 0, 0, 0],
          userPassYds: 0,
          userRushYds: 0,
          oppPassYds: 0,
          oppRushYds: 0,
          scoringPlays: [],
          userStats: emptyUserStats(),
          oppStats: emptyOppStats(),
          drivePlaysCount: 0,
          userTotalYards: 0,
          oppTotalYards: 0,
          userFirstDowns: 0,
          oppFirstDowns: 0,
          userTurnovers: 0,
          oppTurnovers: 0,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: null,
        }
      : prepared;

    const rx = reactionOverride || activeReaction;
    const isUserPoss = base.possession === 'USER';
    const curPossTeam = isUserPoss ? userTeamObj : oppTeamObj;
    const curDefTeam = isUserPoss ? oppTeamObj : userTeamObj;
    const matchWeather = computeStadiumWeatherImpact(homeTeam || userTeamObj, state.week || 1);
    const userSchemeImpact = computeCoachingAndSchemeFitModifier(
      state.roster || [],
      state.staff || [],
      userTeamObj.coachRating || 78
    );
    const oppSchemeImpact = computeCoachingAndSchemeFitModifier(
      oppTeamObj.rivalRoster || [],
      null,
      oppTeamObj.coachRating || 78
    );

    const qLabelPre = typeof base.quarter === 'number' ? `Q${base.quarter}` : base.quarter;
    const preYardLabel = formatFieldYardLabel(
      base.ballYardLine,
      curPossTeam.abbr,
      curDefTeam.abbr
    );
    const preDownStr = formatDownAndDistance(base.down, base.toGo, base.ballYardLine);

    const applyClockAndOt = (
      candidate: GamecastMatchState,
      runoffSec: number,
      scoredOnPlay: boolean,
      baseLog: string,
      otCoinFlipRoll?: number
    ): { next: GamecastMatchState; logLine: string } => {
      const clkRes = resolveGamecastClockAndOvertime({
        quarter: base.quarter,
        rawNextClock: base.clockSec - runoffSec,
        userScore: candidate.userScore,
        oppScore: candidate.oppScore,
        isPlayoffs: isPlayoffMatch,
        wentOT: candidate.wentOT,
        scoredOnPlay,
        seq,
        otCoinFlipRoll,
      });

      let updated: GamecastMatchState = {
        ...candidate,
        quarter: clkRes.quarter,
        clockSec: clkRes.clockSec,
        isFinal: clkRes.isFinal,
        wentOT: clkRes.wentOT,
        matchStage: clkRes.isFinal ? 'FINAL' : candidate.matchStage,
      };
      let finalLog = baseLog;

      // Start of Q3 (2nd half kickoff honors coin-toss defer choice!)
      if (base.quarter === 2 && clkRes.quarter === 3 && !clkRes.isFinal) {
        const secondHalfRec = updated.secondHalfReceiver || 'OPP';
        const secondHalfKick: 'USER' | 'OPP' = secondHalfRec === 'USER' ? 'OPP' : 'USER';
        updated = {
          ...updated,
          matchStage: 'KICKOFF',
          pendingKickoffBy: secondHalfKick,
          possession: secondHalfRec,
          ballYardLine: 25,
          down: 1,
          toGo: 10,
          drivePlaysCount: 0,
          fourthDownPromptActive: false,
        };
      }

      if (clkRes.enteredOtNow) {
        const otPoss = clkRes.otCoinTossPossession || 'USER';
        const otTeam = otPoss === 'USER' ? userTeamObj : oppTeamObj;
        updated = {
          ...updated,
          matchStage: 'LIVE',
          pendingKickoffBy: null,
          possession: otPoss,
          ballYardLine: 25,
          prevBallYard: 25,
          down: 1,
          toGo: 10,
          drivePlaysCount: 0,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: null,
          impactBadge: clkRes.otBannerText || '🔥 OVERTIME PERIOD — NEXT SCORE WINS',
          pbpCall: `Jim Vance (Play-by-Play): "REGULATION ENDS TIED ${updated.userScore}-${updated.oppScore}! We are heading to ${clkRes.quarter} (10:00) — ${otTeam.abbr} wins the coin toss and takes over at their own 25-yard line! Next score wins!"`,
        };
        finalLog = `[#${seq} · ${clkRes.quarter} 10:00 · OT COIN TOSS] ${updated.pbpCall}`;
      } else if (clkRes.isFinal) {
        const tieTag =
          updated.userScore === updated.oppScore
            ? ' (OT TIE)'
            : updated.wentOT
            ? ' (OT FINAL)'
            : '';
        updated = {
          ...updated,
          matchStage: 'FINAL',
          pendingKickoffBy: null,
          impactBadge: clkRes.otBannerText
            ? `${clkRes.otBannerText} ${userTeamObj.abbr} ${updated.userScore}-${updated.oppScore} ${oppTeamObj.abbr}`
            : `FINAL${tieTag}: ${userTeamObj.abbr} ${updated.userScore} — ${oppTeamObj.abbr} ${updated.oppScore}`,
        };
      }
      return { next: updated, logLine: finalLog };
    };

    const qIdx = quarterIdxOf(base.quarter);

    // Handle 4th-down Field Goal (ballYardLine >= 63, 75%-92% make rate) or Punt (40-52 yards) — True Per-Game PRNG
    if (base.down === 4 && !base.fourthDownPromptActive) {
      const stRng = createGamecastSnapRng(base.rngState);
      if (base.ballYardLine >= 63) {
        const fgDist = Math.max(20, 117 - base.ballYardLine);
        const baseFgMake = fgDist <= 37 ? 92 : fgDist <= 46 ? 84 : 75;
        const makeThreshold = Math.max(58, Math.min(97, baseFgMake + matchWeather.fgAccuracyBonusPct));
        const fgRoll = stRng.nextFloat() * 100;
        const fgRunoff = stRng.nextInt(22, 32);
        const otRoll = stRng.nextFloat();
        const nextRngState = stRng.getState();
        const fgMade = fgRoll < makeThreshold;
        const clkStr = formatGamecastClock(Math.max(0, base.clockSec - fgRunoff));

        if (fgMade) {
          const nextUserScore = isUserPoss ? base.userScore + 3 : base.userScore;
          const nextOppScore = !isUserPoss ? base.oppScore + 3 : base.oppScore;
          const nextUserQ: [number, number, number, number, number] = [...base.userQ];
          const nextOppQ: [number, number, number, number, number] = [...base.oppQ];
          if (isUserPoss) nextUserQ[qIdx] += 3;
          else nextOppQ[qIdx] += 3;
          const pbp = `Jim Vance (Play-by-Play): "${curPossTeam.abbr} sends out the field goal unit on 4th down—and drills the ${fgDist}-yard kick dead center for +3 points!"`;
          const analyst = `Coach Troy Sterling (Analyst): "Smart situational football banking points (${makeThreshold}% range) to cap a ${base.drivePlaysCount + 1}-play drive."`;
          const reporter = `Brooke Mercer (Sideline): "Special teams coordinator gave the thumbs-up from the 35-yard marker right before the snap."`;
          const rawLog = `[#${seq} · ${qLabelPre} ${clkStr} · ${preDownStr} @ ${preYardLabel}] ${pbp}`;
          const fgSummary = `${qLabelPre} ${clkStr} — ${curPossTeam.abbr} ${fgDist}-yd Field Goal (${awayTeam.abbr} ${userIsHome ? nextOppScore : nextUserScore}-${homeTeam.abbr} ${userIsHome ? nextUserScore : nextOppScore})`;
          const candidate: GamecastMatchState = {
            ...base,
            rngState: nextRngState,
            playSeq: seq,
            matchStage: 'KICKOFF',
            pendingKickoffBy: base.possession,
            possession: isUserPoss ? 'OPP' : 'USER',
            ballYardLine: 25,
            prevBallYard: base.ballYardLine,
            down: 1,
            toGo: 10,
            userScore: nextUserScore,
            oppScore: nextOppScore,
            userQ: nextUserQ,
            oppQ: nextOppQ,
            scoringPlays: [fgSummary, ...base.scoringPlays].slice(0, 12),
            drivePlaysCount: 0,
            playType: 'PASS_COMPLETE',
            targetY: 50,
            impactBadge: `${fgDist}-YD FIELD GOAL GOOD! (+3 PTS ${curPossTeam.abbr})`,
            pbpCall: pbp,
            colorAnalystCall: analyst,
            sidelineReporterCall: reporter,
            fourthDownPromptActive: false,
            touchdownBannerTeamAbbr: null,
            momentumHomePct: clampWinProb(base.momentumHomePct + (isUserPoss === userIsHome ? 6 : -6)),
            lastSnapAudit: {
              seq,
              offenseSide: base.possession,
              startYard: base.ballYardLine,
              endYard: 100,
              yardsGained: fgDist,
              offCard,
              defCard,
              playType: 'FG',
              downDistance: preDownStr,
              quarterLabel: qLabelPre,
              clockLabel: clkStr,
              isTd: false,
              isTurnover: false,
              isSack: false,
              isIncomplete: false,
            },
          };
          const finalized = applyClockAndOt(candidate, fgRunoff, true, rawLog, otRoll);
          return { ...finalized, isDriveEnd: true, scoredTd: false };
        } else {
          const spotForDef = Math.max(20, Math.min(45, 100 - Math.max(15, base.ballYardLine - 7)));
          const pbp = `Jim Vance (Play-by-Play): "${curPossTeam.abbr} lines up for a ${fgDist}-yard field goal—NO GOOD! Pushed wide right! ${curDefTeam.abbr} takes over at their own ${spotForDef}-yard line!"`;
          const analyst = `Coach Troy Sterling (Analyst): "Tough miss from ${fgDist} yards—the defense steals momentum without surrendering points."`;
          const reporter = `Brooke Mercer (Sideline): "Kicker shakes his head trotting back to the bench as the ${curDefTeam.abbr} offense hustles on."`;
          const rawLog = `[#${seq} · ${qLabelPre} ${clkStr} · ${preDownStr} @ ${preYardLabel}] ${pbp}`;
          const candidate: GamecastMatchState = {
            ...base,
            rngState: nextRngState,
            playSeq: seq,
            possession: isUserPoss ? 'OPP' : 'USER',
            ballYardLine: spotForDef,
            prevBallYard: base.ballYardLine,
            down: 1,
            toGo: 10,
            drivePlaysCount: 0,
            playType: 'PASS_INCOMPLETE',
            targetY: 50,
            impactBadge: `${fgDist}-YD FG MISSED WIDE! ${curDefTeam.abbr} BALL`,
            pbpCall: pbp,
            colorAnalystCall: analyst,
            sidelineReporterCall: reporter,
            fourthDownPromptActive: false,
            touchdownBannerTeamAbbr: null,
            momentumHomePct: clampWinProb(base.momentumHomePct + (isUserPoss === userIsHome ? -5 : 5)),
            lastSnapAudit: {
              seq,
              offenseSide: base.possession,
              startYard: base.ballYardLine,
              endYard: 100,
              yardsGained: fgDist,
              offCard,
              defCard,
              playType: 'FG',
              downDistance: preDownStr,
              quarterLabel: qLabelPre,
              clockLabel: clkStr,
              isTd: false,
              isTurnover: false,
              isSack: false,
              isIncomplete: true,
            },
          };
          const finalized = applyClockAndOt(candidate, fgRunoff, false, rawLog, otRoll);
          return { ...finalized, isDriveEnd: true, scoredTd: false };
        }
      } else {
        const puntNet = stRng.nextInt(40, 52);
        const puntRunoff = stRng.nextInt(24, 34);
        const otRoll = stRng.nextFloat();
        const nextRngState = stRng.getState();
        const landedYard = base.ballYardLine + puntNet;
        const isTouchback = landedYard >= 100;
        const flippedYard = isTouchback
          ? 20
          : Math.max(6, Math.min(48, 100 - landedYard));
        const clkStr = formatGamecastClock(Math.max(0, base.clockSec - puntRunoff));
        const pbp = `Jim Vance (Play-by-Play): "${curPossTeam.abbr} punts it away on ${preDownStr}—booming ${puntNet}-yard spiral ${
          isTouchback ? 'into the end zone for a touchback' : `fair-caught by ${curDefTeam.abbr} at their own ${flippedYard}-yard line`
        }!"`;
        const analyst = `Coach Troy Sterling (Analyst): "Pinning the opponent flips field position and lets the defense hunt."`;
        const reporter = `Brooke Mercer (Sideline): "Defensive unit sprints onto the field fired up after forcing a punt."`;
        const rawLog = `[#${seq} · ${qLabelPre} ${clkStr} · ${preDownStr} @ ${preYardLabel}] ${pbp}`;
        const candidate: GamecastMatchState = {
          ...base,
          rngState: nextRngState,
          playSeq: seq,
          possession: isUserPoss ? 'OPP' : 'USER',
          ballYardLine: flippedYard,
          prevBallYard: base.ballYardLine,
          down: 1,
          toGo: 10,
          drivePlaysCount: 0,
          playType: 'RUN_GAIN',
          targetY: 50,
          impactBadge: `${puntNet}-YD PUNT · ${curDefTeam.abbr} BALL @ OWN ${flippedYard}`,
          pbpCall: pbp,
          colorAnalystCall: analyst,
          sidelineReporterCall: reporter,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: null,
          lastSnapAudit: {
            seq,
            offenseSide: base.possession,
            startYard: base.ballYardLine,
            endYard: Math.min(100, landedYard),
            yardsGained: puntNet,
            offCard,
            defCard,
            playType: 'PUNT',
            downDistance: preDownStr,
            quarterLabel: qLabelPre,
            clockLabel: clkStr,
            isTd: false,
            isTurnover: false,
            isSack: false,
            isIncomplete: false,
          },
        };
        const finalized = applyClockAndOt(candidate, puntRunoff, false, rawLog, otRoll);
        return { ...finalized, isDriveEnd: true, scoredTd: false };
      }
    }

    // v7.6.2 True Per-Game Entropy + Ratings/Scheme/Situational Play Resolver (zero static scripts or forced turnovers)
    const schemeNetOvr = isUserPoss
      ? userSchemeImpact.totalCombinedModifier - oppSchemeImpact.totalCombinedModifier
      : oppSchemeImpact.totalCombinedModifier - userSchemeImpact.totalCombinedModifier;
    const snapRoll = rollGamecastSnapOutcome({
      rngState: base.rngState,
      offCard,
      defCard,
      down: base.down,
      toGo: base.toGo,
      ballYardLine: base.ballYardLine,
      offRating: curPossTeam.off || curPossTeam.ovr || 80,
      defRating: curDefTeam.def || curDefTeam.ovr || 80,
      schemeNetOvr,
      reaction: rx,
    });
    const nextRngState = snapRoll.nextRngState;

    let yardsDelta = snapRoll.yardsDelta;
    let playType: GamecastMatchState['playType'] = 'PASS_COMPLETE';
    let badge = '';
    let pbp = '';
    let analyst = '';
    let reporter = '';
    const targetYPct = snapRoll.targetYPct;
    let nextDivaTargets = base.divaWrTargets;
    const isTurnover = snapRoll.isTurnover;
    const isRunCall = snapRoll.isRunCall;

    const qbName = isUserPoss ? starQb?.name || 'QB1' : oppQb.name;
    const rbName = isUserPoss ? starRb?.name || 'RB1' : oppRb.name;
    const wr1Name = isUserPoss ? starWr?.name || 'WR1' : oppWr1.name;
    const wr2Name = isUserPoss ? starWr2?.name || 'WR2' : oppWr2.name;
    const teName = isUserPoss ? starTe?.name || 'TE1' : oppTe.name;
    const edgeName = !isUserPoss ? starEdge?.name || 'EDGE1' : oppEdge.name;
    const lbName = !isUserPoss ? starLb?.name || 'MLB' : oppLb.name;
    const cbName = !isUserPoss ? starCb?.name || 'CB1' : oppCb.name;

    if (isUserPoss && snapRoll.divaTargetTriggered) {
      nextDivaTargets += 1;
    }

    if (snapRoll.bucket === 'TURNOVER') {
      yardsDelta = 0;
      playType = 'PASS_INCOMPLETE';
      const isFumble = snapRoll.isFumble;
      badge = isFumble
        ? `FUMBLE LOST! RECOVERED BY ${lbName.toUpperCase()}!`
        : `INTERCEPTED BY ${cbName.toUpperCase()}!`;
      pbp = isFumble
        ? `Jim Vance (Play-by-Play): "BALL IS LOOSE! ${lbName} punches it free from ${rbName} on ${preDownStr} and ${curDefTeam.abbr} pounces on the fumble!"`
        : `Jim Vance (Play-by-Play): "INTERCEPTED! ${qbName} tries to force a tight window on ${preDownStr}, and ${cbName} jumps the route for a huge takeaway!"`;
      analyst = `Coach Troy Sterling (Analyst): "Disguised coverage and violent pursuit created that game-changing turnover!"`;
      reporter = `Brooke Mercer (Sideline): "The turnover celebration is on in front of the ${curDefTeam.abbr} bench!"`;
    } else if (snapRoll.bucket === 'SACK') {
      playType = 'SACK_STUFF';
      const sackLoss = Math.abs(yardsDelta);
      badge = `SACKED BY ${edgeName.toUpperCase()}! (-${sackLoss} YDS)`;
      pbp = `Jim Vance (Play-by-Play): "Pressure collapses the pocket! ${edgeName} bends the edge and drops ${qbName} for a ${sackLoss}-yard sack on ${preDownStr}!"`;
      analyst = `Coach Troy Sterling (Analyst): "Pass protection lost the leverage battle on the edge—huge drive-killer by the defensive front."`;
      reporter = `Brooke Mercer (Sideline): "${curDefTeam.abbr} defensive line coach is pumping his fist after that sack."`;
    } else if (snapRoll.bucket === 'STOP_OR_INCOMPLETE') {
      if (isRunCall) {
        playType = 'SACK_STUFF';
        badge = yardsDelta < 0 ? `TACKLED FOR LOSS! (${yardsDelta} YDS)` : `NO GAIN · STUFFED AT LINE`;
        pbp = `Jim Vance (Play-by-Play): "${lbName} shoots the interior gap and stops ${rbName} for ${
          yardsDelta < 0 ? `a ${Math.abs(yardsDelta)}-yard loss` : 'no gain'
        } on ${preDownStr}!"`;
        analyst = `Coach Troy Sterling (Analyst): "Defensive front penetrated the line of scrimmage and blew up the blocking leverage."`;
        reporter = `Brooke Mercer (Sideline): "${curDefTeam.abbr} defense is winning the early-down trench battle."`;
      } else {
        yardsDelta = 0;
        playType = 'PASS_INCOMPLETE';
        badge = `INCOMPLETE PASS · BROKEN UP BY ${cbName.toUpperCase()}`;
        const incTargets = [wr1Name, wr2Name, teName];
        const incRec = incTargets[snapRoll.routeRoll % incTargets.length];
        pbp = `Jim Vance (Play-by-Play): "${qbName} fires toward ${incRec} on ${preDownStr}, tightly blanketed by ${cbName}—pass falls incomplete!"`;
        analyst = `Coach Troy Sterling (Analyst): "Sticky coverage eliminated the timing window and forced an incomplete throw."`;
        reporter = `Brooke Mercer (Sideline): "Clock stops on the incompletion as the offense regroups in the huddle."`;
      }
    } else if (snapRoll.bucket === 'SHORT_GAIN') {
      if (isRunCall) {
        playType = 'RUN_GAIN';
        badge = `TRENCH RUN · +${yardsDelta} YDS (${rbName.toUpperCase()})`;
        pbp = `Jim Vance (Play-by-Play): "${rbName} presses the B-gap behind the offensive line and picks up +${yardsDelta} yards on ${preDownStr}."`;
        analyst = `Coach Troy Sterling (Analyst): "Steady physical yardage keeping the offense ahead of the sticks."`;
        reporter = `Brooke Mercer (Sideline): "Both offensive and defensive fronts are trading heavy blows in the trenches."`;
      } else {
        playType = 'PASS_COMPLETE';
        const shortTargets = [
          { rec: wr2Name, route: 'quick hitch' },
          { rec: teName, route: 'underneath flat checkdown' },
          { rec: rbName, route: 'swing screen' },
          { rec: wr1Name, route: 'short slant' },
        ];
        const t = shortTargets[snapRoll.routeRoll % shortTargets.length];
        badge = `SHORT COMPLETION · +${yardsDelta} YDS (${t.rec.toUpperCase()})`;
        pbp = `Jim Vance (Play-by-Play): "${qbName} gets it out quickly to ${t.rec} on the ${t.route} for +${yardsDelta} yards."`;
        analyst = `Coach Troy Sterling (Analyst): "Taking what the defense gives underneath to stay on schedule."`;
        reporter = `Brooke Mercer (Sideline): "${qbName} is working through progressions calmly."`;
      }
    } else if (snapRoll.bucket === 'RHYTHM_GAIN') {
      if (isRunCall) {
        playType = 'RUN_GAIN';
        badge = `ZONE CUTBACK GAIN! +${yardsDelta} YDS (${rbName.toUpperCase()})`;
        pbp = `Jim Vance (Play-by-Play): "${rbName} bounces outside the tackle seal and bursts up the sideline for +${yardsDelta} yards on ${preDownStr}!"`;
        analyst = `Coach Troy Sterling (Analyst): "Patience in the backfield (+${prepBalance.trenchRunBlockPct}% Trench Push) unlocked the second-level crease."`;
        reporter = `Brooke Mercer (Sideline): "Offensive line is surging off the ball on that wide-zone block."`;
      } else {
        playType = 'PASS_COMPLETE';
        const rhythmRoutes = [
          { rec: wr1Name, route: 'intermediate dig route' },
          { rec: teName, route: 'seam bender over the linebacker' },
          { rec: wr2Name, route: 'sideline out-breaker' },
          { rec: wr1Name, route: 'play-action crossing route' },
          { rec: rbName, route: 'angle route out of the backfield' },
        ];
        const pickR = rhythmRoutes[snapRoll.routeRoll % rhythmRoutes.length];
        badge = `RHYTHM STRIKE! +${yardsDelta} YDS (${pickR.rec.toUpperCase()})`;
        pbp = `Jim Vance (Play-by-Play): "${qbName} delivers a crisp strike to ${pickR.rec} on the ${pickR.route} for +${yardsDelta} yards!"`;
        analyst = `Coach Troy Sterling (Analyst): "Sharp timing and clean pocket rhythm moving the chains."`;
        reporter = `Brooke Mercer (Sideline): "${pickR.rec} popped right back up signaling first down to the crowd."`;
      }
    } else {
      // Explosive Chunk Play (+17 to +42 yards)
      playType = isRunCall ? 'RUN_GAIN' : 'PASS_COMPLETE';
      const chunkTarget =
        playType === 'RUN_GAIN'
          ? rbName
          : snapRoll.receiverSlot === 'wr2'
          ? wr2Name
          : snapRoll.receiverSlot === 'te'
          ? teName
          : wr1Name;
      badge = `EXPLOSIVE CHUNK PLAY! +${yardsDelta} YDS (${chunkTarget.toUpperCase()})`;
      pbp =
        playType === 'RUN_GAIN'
          ? `Jim Vance (Play-by-Play): "BREAKAWAY RUN! ${rbName} splits the safeties and rumbles +${yardsDelta} yards into enemy territory!"`
          : `Jim Vance (Play-by-Play): "DEEP SHOT CONNECTS! ${qbName} drops a dime downfield to ${chunkTarget} for a huge +${yardsDelta}-yard gain!"`;
      analyst = `Coach Troy Sterling (Analyst): "Explosive play-action stress cracked the secondary shell wide open!"`;
      reporter = `Brooke Mercer (Sideline): "The stadium just erupted after that ${yardsDelta}-yard chunk play!"`;
    }

    // Subtle Two-Way Ironman boost (+1 or +2 yds max so total yardage stays authentic)
    if (isUserPoss && yardsDelta >= 4 && twoWayMetrics.activeCount > 0) {
      yardsDelta += 1;
    }
    // v7.4.8 Stadium Weather & Roof Biome parity with Quick-Sim
    if (!isRunCall && yardsDelta >= 7) {
      yardsDelta = Math.max(5, yardsDelta + matchWeather.gamecastPassDeltaYds);
    } else if (isRunCall && yardsDelta >= 2) {
      yardsDelta = Math.max(1, yardsDelta + matchWeather.gamecastRunDeltaYds);
    }

    const playRunoffSec = snapRoll.runoffSec;
    const clkStrPost = formatGamecastClock(Math.max(0, base.clockSec - playRunoffSec));

    // Accumulate live player & pass/rush team stats on every snap
    const nextUserStats: GamecastLiveUserStats = { ...base.userStats };
    const nextOppStats: GamecastLiveOppStats = { ...base.oppStats };
    const isPassingPlay = !isRunCall && playType !== 'RUN_GAIN';
    const receiverSlot = snapRoll.receiverSlot;

    if (isTurnover) {
      if (isPassingPlay) {
        if (isUserPoss) {
          nextUserStats.qbAtt += 1;
          nextUserStats.qbInt += 1;
        } else {
          nextOppStats.qbAtt += 1;
          nextOppStats.qbInt += 1;
        }
      } else {
        if (isUserPoss) nextUserStats.rbCar += 1;
        else nextOppStats.rbCar += 1;
      }
      const flippedYard = Math.max(15, Math.min(85, 100 - base.ballYardLine));
      const rawLog = `[#${seq} · ${qLabelPre} ${clkStrPost} · ${preDownStr} @ ${preYardLabel}] ${pbp}`;
      const candidate: GamecastMatchState = {
        ...base,
        rngState: nextRngState,
        playSeq: seq,
        matchStage: 'LIVE',
        pendingKickoffBy: null,
        possession: isUserPoss ? 'OPP' : 'USER',
        ballYardLine: flippedYard,
        prevBallYard: base.ballYardLine,
        down: 1,
        toGo: 10,
        drivePlaysCount: 0,
        playType: 'PASS_INCOMPLETE',
        targetY: targetYPct,
        impactBadge: badge,
        pbpCall: pbp,
        colorAnalystCall: analyst,
        sidelineReporterCall: reporter,
        fourthDownPromptActive: false,
        touchdownBannerTeamAbbr: null,
        divaWrTargets: nextDivaTargets,
        userStats: nextUserStats,
        oppStats: nextOppStats,
        momentumHomePct: clampWinProb(base.momentumHomePct + (isUserPoss === userIsHome ? -12 : 12)),
        userTurnovers: isUserPoss ? base.userTurnovers + 1 : base.userTurnovers,
        oppTurnovers: !isUserPoss ? base.oppTurnovers + 1 : base.oppTurnovers,
        lastSnapAudit: {
          seq,
          offenseSide: base.possession,
          startYard: base.ballYardLine,
          endYard: base.ballYardLine,
          yardsGained: 0,
          offCard,
          defCard,
          playType: isRunCall ? snapRoll.runDirection : offCard === 'VERTICAL_PA_DEEP_SHOT' ? 'PA_PASS' : 'PASS_SHORT',
          downDistance: preDownStr,
          quarterLabel: qLabelPre,
          clockLabel: clkStrPost,
          isTd: false,
          isTurnover: true,
          isSack: false,
          isIncomplete: false,
          leadActor: isRunCall ? rbName : qbName,
        },
      };
      const finalized = applyClockAndOt(candidate, playRunoffSec, false, rawLog, snapRoll.otCoinFlipRoll);
      return { ...finalized, isDriveEnd: true, scoredTd: false };
    }

    const rawNextYard = base.ballYardLine + yardsDelta;
    const isTd = rawNextYard >= 100;
    const effectiveGain = isTd ? 100 - base.ballYardLine : yardsDelta;

    if (playType === 'PASS_INCOMPLETE') {
      if (isUserPoss) nextUserStats.qbAtt += 1;
      else nextOppStats.qbAtt += 1;
    } else if (playType === 'PASS_COMPLETE' || (isTd && !isRunCall)) {
      if (isUserPoss) {
        nextUserStats.qbAtt += 1;
        nextUserStats.qbComp += 1;
        nextUserStats.qbYds += Math.max(0, effectiveGain);
        if (isTd) nextUserStats.qbTd += 1;
        if (receiverSlot === 'wr1') {
          nextUserStats.wr1Rec += 1;
          nextUserStats.wr1Yds += Math.max(0, effectiveGain);
          if (isTd) nextUserStats.wr1Td += 1;
        } else if (receiverSlot === 'wr2') {
          nextUserStats.wr2Rec += 1;
          nextUserStats.wr2Yds += Math.max(0, effectiveGain);
        } else {
          nextUserStats.teRec += 1;
          nextUserStats.teYds += Math.max(0, effectiveGain);
        }
      } else {
        nextOppStats.qbAtt += 1;
        nextOppStats.qbComp += 1;
        nextOppStats.qbYds += Math.max(0, effectiveGain);
        if (isTd) nextOppStats.qbTd += 1;
        nextOppStats.wr1Rec += 1;
        nextOppStats.wr1Yds += Math.max(0, effectiveGain);
        if (isTd) nextOppStats.wr1Td += 1;
      }
    } else if (playType === 'RUN_GAIN' || (playType === 'SACK_STUFF' && isRunCall)) {
      if (isUserPoss) {
        nextUserStats.rbCar += 1;
        nextUserStats.rbYds += effectiveGain;
        if (isTd) nextUserStats.rbTd += 1;
      } else {
        nextOppStats.rbCar += 1;
        nextOppStats.rbYds += effectiveGain;
        if (isTd) nextOppStats.rbTd += 1;
      }
    }

    const addPassYds = isPassingPlay ? effectiveGain : 0;
    const addRushYds = !isPassingPlay ? effectiveGain : 0;
    const nextUserPassYds = isUserPoss ? Math.max(0, base.userPassYds + addPassYds) : base.userPassYds;
    const nextUserRushYds = isUserPoss ? Math.max(0, base.userRushYds + addRushYds) : base.userRushYds;
    const nextOppPassYds = !isUserPoss ? Math.max(0, base.oppPassYds + addPassYds) : base.oppPassYds;
    const nextOppRushYds = !isUserPoss ? Math.max(0, base.oppRushYds + addRushYds) : base.oppRushYds;

    if (isTd) {
      const tdYards = 100 - base.ballYardLine;
      const nextUserScore = isUserPoss ? base.userScore + 7 : base.userScore;
      const nextOppScore = !isUserPoss ? base.oppScore + 7 : base.oppScore;
      const nextUserQ: [number, number, number, number, number] = [...base.userQ];
      const nextOppQ: [number, number, number, number, number] = [...base.oppQ];
      if (isUserPoss) nextUserQ[qIdx] += 7;
      else nextOppQ[qIdx] += 7;
      const tdPbp = `Jim Vance (Play-by-Play): "TOUCHDOWN ${curPossTeam.abbr}! ${
        playType === 'RUN_GAIN' ? rbName : qbName
      } punches it in from ${tdYards} yards out! (+7 PTS)"`;
      const tdBadge = `🏈 TOUCHDOWN ${curPossTeam.abbr}! (+7 PTS · ${tdYards}-YD SCORE)`;
      const rawLog = `[#${seq} · ${qLabelPre} ${clkStrPost} · ${preDownStr} @ ${preYardLabel}] ${tdPbp}`;
      const tdSummary = `${qLabelPre} ${clkStrPost} — ${curPossTeam.abbr} ${
        playType === 'RUN_GAIN' ? `${rbName} ${tdYards}-yd rush TD` : `${qbName} ${tdYards}-yd pass TD`
      } (${awayTeam.abbr} ${userIsHome ? nextOppScore : nextUserScore}-${homeTeam.abbr} ${userIsHome ? nextUserScore : nextOppScore})`;
      const candidate: GamecastMatchState = {
        ...base,
        rngState: nextRngState,
        playSeq: seq,
        matchStage: 'KICKOFF',
        pendingKickoffBy: base.possession,
        possession: isUserPoss ? 'OPP' : 'USER',
        ballYardLine: 25,
        prevBallYard: base.ballYardLine,
        down: 1,
        toGo: 10,
        userScore: nextUserScore,
        oppScore: nextOppScore,
        userQ: nextUserQ,
        oppQ: nextOppQ,
        userPassYds: nextUserPassYds,
        userRushYds: nextUserRushYds,
        oppPassYds: nextOppPassYds,
        oppRushYds: nextOppRushYds,
        scoringPlays: [tdSummary, ...base.scoringPlays].slice(0, 12),
        userStats: nextUserStats,
        oppStats: nextOppStats,
        drivePlaysCount: 0,
        playType: 'TOUCHDOWN',
        targetY: targetYPct,
        impactBadge: tdBadge,
        pbpCall: tdPbp,
        colorAnalystCall: analyst,
        sidelineReporterCall: `Brooke Mercer (Sideline): "Electric celebration in the end zone as ${curPossTeam.city} ${curPossTeam.name} puts 7 points on the board!"`,
        fourthDownPromptActive: false,
        touchdownBannerTeamAbbr: curPossTeam.abbr,
        divaWrTargets: nextDivaTargets,
        momentumHomePct: clampWinProb(base.momentumHomePct + (isUserPoss === userIsHome ? 14 : -14)),
        userTotalYards: isUserPoss ? base.userTotalYards + Math.max(0, tdYards) : base.userTotalYards,
        oppTotalYards: !isUserPoss ? base.oppTotalYards + Math.max(0, tdYards) : base.oppTotalYards,
        userFirstDowns: isUserPoss ? base.userFirstDowns + 1 : base.userFirstDowns,
        oppFirstDowns: !isUserPoss ? base.oppFirstDowns + 1 : base.oppFirstDowns,
        lastSnapAudit: {
          seq,
          offenseSide: base.possession,
          startYard: base.ballYardLine,
          endYard: 100,
          yardsGained: tdYards,
          offCard,
          defCard,
          playType:
            isRunCall && tdYards <= 2
              ? 'QB_SNEAK'
              : isRunCall
              ? snapRoll.runDirection
              : offCard === 'SCREEN_MISDIRECTION_COUNTER'
              ? 'SCREEN'
              : offCard === 'VERTICAL_PA_DEEP_SHOT'
              ? 'PA_PASS'
              : tdYards >= 18
              ? 'PASS_DEEP'
              : 'PASS_SHORT',
          downDistance: preDownStr,
          quarterLabel: qLabelPre,
          clockLabel: clkStrPost,
          isTd: true,
          isTurnover: false,
          isSack: false,
          isIncomplete: false,
          leadActor: isRunCall ? (tdYards <= 2 ? qbName : rbName) : qbName,
        },
      };
      const finalized = applyClockAndOt(candidate, playRunoffSec, true, rawLog, snapRoll.otCoinFlipRoll);
      return { ...finalized, isDriveEnd: true, scoredTd: true };
    }

    const clampedYard = Math.max(1, Math.min(99, rawNextYard));
    const remToGo = base.toGo - yardsDelta;
    const isFirstDown = remToGo <= 0;

    let nextDown: 1 | 2 | 3 | 4 = 1;
    let nextToGo = 10;
    let nextPoss: 'USER' | 'OPP' = base.possession;
    let nextYard = clampedYard;
    let driveEnded = false;

    if (isFirstDown) {
      nextDown = 1;
      nextToGo = Math.min(10, 100 - clampedYard);
      badge = `${badge} · 1ST DOWN!`;
    } else if (base.down < 4) {
      nextDown = (base.down + 1) as 2 | 3 | 4;
      nextToGo = Math.max(1, remToGo);
    } else {
      // Turnover on downs
      nextPoss = isUserPoss ? 'OPP' : 'USER';
      nextYard = Math.max(1, Math.min(99, 100 - clampedYard));
      nextDown = 1;
      nextToGo = 10;
      badge = `TURNOVER ON DOWNS! ${curDefTeam.abbr} TAKES OVER`;
      driveEnded = true;
    }

    const postYardLabel = formatFieldYardLabel(
      nextYard,
      nextPoss === 'USER' ? userTeamObj.abbr : oppTeamObj.abbr,
      nextPoss === 'USER' ? oppTeamObj.abbr : userTeamObj.abbr
    );
    const rawLog = `[#${seq} · ${qLabelPre} ${clkStrPost} · ${preDownStr} @ ${preYardLabel} → ${postYardLabel}] ${pbp}`;

    const candidate: GamecastMatchState = {
      ...base,
      rngState: nextRngState,
      playSeq: seq,
      matchStage: 'LIVE',
      pendingKickoffBy: null,
      possession: nextPoss,
      ballYardLine: nextYard,
      prevBallYard: base.ballYardLine,
      down: nextDown,
      toGo: nextToGo,
      drivePlaysCount: driveEnded ? 0 : base.drivePlaysCount + 1,
      playType,
      targetY: targetYPct,
      impactBadge: badge,
      pbpCall: pbp,
      colorAnalystCall: analyst,
      sidelineReporterCall: reporter,
      fourthDownPromptActive: false,
      touchdownBannerTeamAbbr: null,
      divaWrTargets: nextDivaTargets,
      userPassYds: nextUserPassYds,
      userRushYds: nextUserRushYds,
      oppPassYds: nextOppPassYds,
      oppRushYds: nextOppRushYds,
      userStats: nextUserStats,
      oppStats: nextOppStats,
      momentumHomePct: clampWinProb(
        base.momentumHomePct +
          (isUserPoss === userIsHome
            ? isFirstDown
              ? 4
              : yardsDelta > 0
              ? 1
              : -2
            : isFirstDown
            ? -4
            : yardsDelta > 0
            ? -1
            : 2)
      ),
      userTotalYards: isUserPoss ? base.userTotalYards + yardsDelta : base.userTotalYards,
      oppTotalYards: !isUserPoss ? base.oppTotalYards + yardsDelta : base.oppTotalYards,
      userFirstDowns: isUserPoss && isFirstDown ? base.userFirstDowns + 1 : base.userFirstDowns,
      oppFirstDowns: !isUserPoss && isFirstDown ? base.oppFirstDowns + 1 : base.oppFirstDowns,
      lastSnapAudit: {
        seq,
        offenseSide: base.possession,
        startYard: base.ballYardLine,
        endYard: clampedYard,
        yardsGained: clampedYard - base.ballYardLine,
        offCard,
        defCard,
        playType:
          playType === 'SACK_STUFF' && !isRunCall
            ? 'SACK'
            : isRunCall && base.ballYardLine >= 96 && base.toGo <= 2
            ? 'QB_SNEAK'
            : isRunCall
            ? snapRoll.runDirection
            : offCard === 'SCREEN_MISDIRECTION_COUNTER'
            ? 'SCREEN'
            : offCard === 'VERTICAL_PA_DEEP_SHOT'
            ? 'PA_PASS'
            : yardsDelta >= 18
            ? 'PASS_DEEP'
            : 'PASS_SHORT',
        downDistance: preDownStr,
        quarterLabel: qLabelPre,
        clockLabel: clkStrPost,
        isTd: false,
        isTurnover: false,
        isSack: playType === 'SACK_STUFF' && !isRunCall,
        isIncomplete: playType === 'PASS_INCOMPLETE',
        leadActor: isRunCall ? rbName : qbName,
      },
    };

    const finalized = applyClockAndOt(candidate, playRunoffSec, false, rawLog, snapRoll.otCoinFlipRoll);
    return {
      ...finalized,
      isDriveEnd: driveEnded,
      scoredTd: false,
    };
  };

  // Execute a single live tactical play snap (functional ref-guarded update prevents duplicate lines on rapid clicks)
  const handleExecuteTacticalPlaySnap = (
    offCard: OffensivePlayCallCardId,
    defCard: DefensivePlayCallCardId,
    reactionOverride?: SidelineTacticalReactionId,
    meddlingOverrideLabel?: string
  ) => {
    setSelectedOffPlay(offCard);
    setSelectedDefPlay(defCard);

    const prevSnap = gamecastStateRef.current;
    if (prevSnap.isFinal) return;
    const syncedPrev: GamecastMatchState = {
      ...prevSnap,
      playSeq: Math.max(prevSnap.playSeq, playSeqRef.current),
    };
    const { next, logLine, scoredTd } = computeNextPlayStep(
      syncedPrev,
      offCard,
      defCard,
      reactionOverride
    );
    playSeqRef.current = next.playSeq;
    gamecastStateRef.current = next;
    const stampedLine = logLine.startsWith('[Play #')
      ? logLine
      : logLine.replace(/^\[#(\d+)/, '[Play #$1');

    // v7.5.0 Sideline Meddling RPG Tracking: Owner overriding HC play-calls logs visible meddling & fires consequences
    if (meddlingOverrideLabel) {
      const nextCount = meddlingCount + 1;
      const audit = next.lastSnapAudit;
      const yds = audit?.yardsGained ?? 0;
      const succeeded = Boolean(scoredTd || (!audit?.isTurnover && !audit?.isSack && yds >= 8));
      const stalled = Boolean(audit?.isTurnover || audit?.isSack || audit?.isIncomplete || yds <= 0);
      setMeddlingCount(nextCount);
      const alertMsg = succeeded
        ? `Owner Override #${nextCount} (${meddlingOverrideLabel}) connected (+${yds} yds) — Broadcast buzzing, HC uneasy on headset.`
        : stalled
        ? `Owner Override #${nextCount} (${meddlingOverrideLabel}) stalled — HC visibly frustrated on sideline (-HC Align / -Chem).`
        : `Owner Override #${nextCount} (${meddlingOverrideLabel}) logged on headset — coaching staff watching closely.`;
      setLastMeddlingAlert(alertMsg);
      if (nextCount === 1 || nextCount % 3 === 0 || stalled || scoredTd) {
        onGamecastSidelineMeddling?.({
          callLabel: meddlingOverrideLabel,
          succeeded: succeeded && !stalled,
          meddlingCount: nextCount,
        });
      }
      setCommentaryHistory((prev) => [
        `[Sideline Meddling #${nextCount}] ${alertMsg}`,
        ...prev.slice(0, 58),
      ]);
    }

    const snapAudit = next.lastSnapAudit;
    scheduleChoreographedPlayAudio({
      scoredTd,
      explosive: Boolean((snapAudit?.yardsGained ?? 0) >= 18),
      turnover: Boolean(snapAudit?.isTurnover),
    });
    commitSnapFilmRecord(next);
    setGamecastMatchState(() => next);
    setCommentaryHistory((prev) => [stampedLine, ...prev.slice(0, 59)]);
  };

  // Situational + PRNG-varied coordinator play-calling for Auto-Coach, Step Drive, Sim Quarter, and Sim Full Game
  const pickSituationalAutoPlayCards = (
    cur: GamecastMatchState
  ): { offCard: OffensivePlayCallCardId; defCard: DefensivePlayCallCardId } => {
    const pickRng = createGamecastSnapRng(cur.rngState ^ 0x517cc1b7);
    const offPool: OffensivePlayCallCardId[] =
      cur.down === 3 && cur.toGo >= 7
        ? [
            'VERTICAL_PA_DEEP_SHOT',
            'WEST_COAST_TIMING_RPO',
            'SCREEN_MISDIRECTION_COUNTER',
            'VERTICAL_PA_DEEP_SHOT',
          ]
        : cur.down >= 2 && cur.toGo <= 2
        ? [
            'INSIDE_TRENCH_POWER',
            'INSIDE_TRENCH_POWER',
            'WEST_COAST_TIMING_RPO',
            'SCREEN_MISDIRECTION_COUNTER',
          ]
        : [
            'WEST_COAST_TIMING_RPO',
            'INSIDE_TRENCH_POWER',
            'VERTICAL_PA_DEEP_SHOT',
            'SCREEN_MISDIRECTION_COUNTER',
          ];
    const defPool: DefensivePlayCallCardId[] =
      cur.down === 3 && cur.toGo >= 7
        ? [
            'TWO_HIGH_COVER34_SHELL',
            'PRESS_MAN_ISLAND',
            'ZERO_BLITZ_ALL_OUT',
            'TWO_HIGH_COVER34_SHELL',
          ]
        : cur.down >= 2 && cur.toGo <= 2
        ? [
            'STACK_BOX_RUN_BLITZ',
            'PRESS_MAN_ISLAND',
            'STACK_BOX_RUN_BLITZ',
            'ZERO_BLITZ_ALL_OUT',
          ]
        : [
            'PRESS_MAN_ISLAND',
            'TWO_HIGH_COVER34_SHELL',
            'STACK_BOX_RUN_BLITZ',
            'ZERO_BLITZ_ALL_OUT',
          ];
    return {
      offCard: pickRng.pick(offPool),
      defCard: pickRng.pick(defPool),
    };
  };

  // Luxury Box Auto-Coach Live Interval (1200ms per play)
  useEffect(() => {
    if (playCallerMode !== 'LUXURY_BOX_AUTO' || gamecastMatchState.isFinal) {
      return;
    }
    const timer = window.setInterval(() => {
      setGamecastMatchState((prev) => {
        if (prev.isFinal) return prev;
        const { offCard, defCard } = pickSituationalAutoPlayCards(prev);
        const { next, logLine } = computeNextPlayStep(prev, offCard, defCard);
        setCommentaryHistory((hist) => [logLine, ...hist.slice(0, 14)]);
        return next;
      });
    }, 1200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playCallerMode, gamecastMatchState.isFinal]);

  // Step Drive: Simulates 5-9 consecutive plays until the current drive ends in TD, FG, Punt, or Turnover
  const handleStepDrive = () => {
    let cur = gamecastStateRef.current;
    if (cur.isFinal) return;
    const newLogs: string[] = [];
    const maxPlays = 10;
    for (let i = 0; i < maxPlays; i++) {
      const { offCard, defCard } = pickSituationalAutoPlayCards(cur);
      const stepRes = computeNextPlayStep(cur, i === 0 ? selectedOffPlay : offCard, defCard);
      cur = stepRes.next;
      commitSnapFilmRecord(cur);
      newLogs.unshift(stepRes.logLine);
      if (stepRes.isDriveEnd || cur.isFinal) break;
    }
    playSeqRef.current = cur.playSeq;
    gamecastStateRef.current = cur;
    setGamecastMatchState(cur);
    setCommentaryHistory((prev) => [...newLogs, ...prev].slice(0, 60));
    scheduleChoreographedPlayAudio({
      scoredTd: Boolean(cur.lastSnapAudit?.isTd),
      explosive: Boolean((cur.lastSnapAudit?.yardsGained ?? 0) >= 18),
      turnover: Boolean(cur.lastSnapAudit?.isTurnover),
    });
  };

  // Sim Quarter: Simulates all plays remaining in the current quarter (or OT period)
  const handleSimQuarterDrive = () => {
    let cur = gamecastStateRef.current;
    if (cur.isFinal) return;
    const startQuarter = cur.quarter;
    const newLogs: string[] = [];
    for (let i = 0; i < 45; i++) {
      const { offCard, defCard } = pickSituationalAutoPlayCards(cur);
      const stepRes = computeNextPlayStep(cur, offCard, defCard);
      cur = stepRes.next;
      commitSnapFilmRecord(cur);
      newLogs.unshift(stepRes.logLine);
      if (cur.quarter !== startQuarter || cur.isFinal) break;
    }
    playSeqRef.current = cur.playSeq;
    gamecastStateRef.current = cur;
    setGamecastMatchState(cur);
    setCommentaryHistory((prev) => [...newLogs, ...prev].slice(0, 60));
  };

  // Sim Full Game to FINAL (including automatic OT / 2OT if tied at end of Q4!)
  const handleSimFullGameToFinal = () => {
    let cur = gamecastStateRef.current;
    if (cur.isFinal) return;
    const newLogs: string[] = [];
    for (let i = 0; i < 240; i++) {
      const { offCard, defCard } = pickSituationalAutoPlayCards(cur);
      const stepRes = computeNextPlayStep(cur, offCard, defCard);
      cur = stepRes.next;
      if (i % 2 === 0 || cur.isFinal || stepRes.scoredTd) {
        commitSnapFilmRecord(cur);
      }
      newLogs.unshift(stepRes.logLine);
      if (cur.isFinal) break;
    }
    if (!cur.isFinal) {
      cur = {
        ...cur,
        matchStage: 'FINAL',
        pendingKickoffBy: null,
        clockSec: 0,
        isFinal: true,
        impactBadge: `FINAL${cur.wentOT ? ' (OT)' : ''}: ${userTeamObj.abbr} ${cur.userScore} — ${oppTeamObj.abbr} ${cur.oppScore}`,
      };
    }
    playSeqRef.current = cur.playSeq;
    gamecastStateRef.current = cur;
    playExecutiveSoundCue('CROWD_SURGE', state.soundMuted);
    setGamecastMatchState(cur);
    setCommentaryHistory((prev) => [...newLogs, ...prev].slice(0, 60));
  };

  const handleTriggerHalftimeRedPhone = () => {
    playExecutiveSoundCue('RED_PHONE', state.soundMuted);
    setRedPhoneModalOpen((prev) => !prev);
    const directiveMsg = `☎️ OWNER RED-PHONE SIDELINE CONSOLE ACTIVE: Select an immediate Owner Box Sideline Intervention below (+${(prepBalance.tacticalReadinessBonusOvr + 1.2).toFixed(1)} OVR 2nd-Half Adjustment)!`;
    setHalftimeDirectiveBanner(directiveMsg);
    setCommentaryHistory((prev) => [
      `[HALFTIME RED PHONE] Jim Vance: "Word from the tunnel—the Owner picked up the Red Phone in the luxury suite demanding an immediate sideline adjustment!"`,
      ...prev.slice(0, 14),
    ]);
  };

  const handleSelectRedPhoneDirective = (directiveId: GamecastRedPhoneDirectiveId) => {
    playExecutiveSoundCue('RED_PHONE', state.soundMuted);
    onExecuteRedPhoneDirective?.(directiveId);
    const starWrObj =
      state.roster
        .filter((p) => p.pos === 'WR' || p.pos === 'TE')
        .sort((a, b) => b.ovr - a.ovr)[0] || starWr;
    const starWrLabel = starWrObj?.name || 'WR1 Star Playmaker';

    let bannerMsg = '';
    let pbpLine = '';
    if (directiveId === 'FIERY_HALFTIME_SPEECH_BONUS') {
      bannerMsg = `🔥 LOCKER ROOM SPEECH & $250K WIN BONUS: -$0.25M Cash -> +12% Second-Half Team Momentum & Full Stamina Recovery!`;
      pbpLine = `[RED PHONE · SPEECH & $250K BONUS] Jim Vance: "The Owner stormed the locker room at halftime and put a $250K win bonus on the board (-$0.25M Cash)! +12% Second-Half Momentum activated!"`;
      setGamecastMatchState((prev) => ({
        ...prev,
        momentumHomePct: Math.max(15, Math.min(92, prev.momentumHomePct + (userIsHome ? 12 : -12))),
        impactBadge: `🔥 OWNER $250K WIN BONUS SPEECH: +12% 2ND-HALF MOMENTUM!`,
      }));
    } else if (directiveId === 'BENCH_STRUGGLING_STARTER_SWAP') {
      bannerMsg = `🔄 SIDELINE BENCH OVERRIDE: Swapped 1st-String and 2nd-String QB/RB on Live Depth Chart & Gamecast Field!`;
      pbpLine = `[RED PHONE · BENCH STARTER SWAP] Coach Troy Sterling: "Direct order from the Owner's Suite—the backup is trotting onto the field to spark the offense in the second half!"`;
      setGamecastMatchState((prev) => ({
        ...prev,
        momentumHomePct: Math.max(15, Math.min(92, prev.momentumHomePct + (userIsHome ? 6 : -6))),
        impactBadge: `🔄 OWNER SIDELINE BENCH OVERRIDE: BACKUP PROMOTED TO 1ST STRING!`,
      }));
    } else if (directiveId === 'FORCE_FEED_STAR_PLAYMAKER') {
      bannerMsg = `🎯 FORCE-FEED ${starWrLabel.toUpperCase()}: Boosted Target Share to 60% & Satisfied Owner Promise Target Quota!`;
      pbpLine = `[RED PHONE · FORCE-FEED ${starWrLabel.toUpperCase()}] Jim Vance: "The Owner called down to the coordinator booth—${starWrLabel} is getting 60% target share on the next drive!"`;
      setGamecastMatchState((prev) => ({
        ...prev,
        divaWrTargets: prev.divaWrTargets + 3,
        impactBadge: `🎯 FORCE-FEED ${starWrLabel.toUpperCase()}: 60% TARGET SHARE & PROMISE KEPT!`,
      }));
    } else {
      bannerMsg = `🎲 4TH-DOWN 'NO-PUNT' DIRECTIVE: Offense Ordered to Go For It on All 4th-and-Short Situations (+15 Fan Pulse)!`;
      pbpLine = `[RED PHONE · 4TH-DOWN NO-PUNT MANDATE] Jim Vance: "The Owner just waved off the punt team from the luxury box! Aggressive 4th-down no-punt directive is live for the rest of the game!"`;
      setGamecastMatchState((prev) => ({
        ...prev,
        fourthDownPromptActive: false,
        impactBadge: `🎲 4TH-DOWN NO-PUNT MANDATE ACTIVE (+15 FAN PULSE)!`,
      }));
    }
    setHalftimeDirectiveBanner(bannerMsg);
    setCommentaryHistory((prev) => [pbpLine, ...prev.slice(0, 14)]);
  };

  // Resolve 4th-Down Decision Console Prompt
  const handleResolveFourthDownDecision = (
    decision: 'GO_FOR_IT' | 'KICK_FG' | 'PIN_DEEP_PUNT'
  ) => {
    const cur = gamecastMatchState;
    if (cur.isFinal) return;
    const isUserPoss = cur.possession === 'USER';
    const curPossTeam = isUserPoss ? userTeamObj : oppTeamObj;
    const curDefTeam = isUserPoss ? oppTeamObj : userTeamObj;
    const seq = cur.playSeq + 1;
    const isPlayoffGame = state.phase === 'Playoffs';
    const qLabel = typeof cur.quarter === 'number' ? `Q${cur.quarter}` : cur.quarter;
    const clkStr = formatGamecastClock(Math.max(0, cur.clockSec - 24));

    const finalize4th = (
      candidate: GamecastMatchState,
      scoredOnPlay: boolean,
      rawLog: string
    ) => {
      const clockRes = resolveGamecastClockAndOvertime({
        quarter: candidate.quarter,
        rawNextClock: candidate.clockSec - 24,
        userScore: candidate.userScore,
        oppScore: candidate.oppScore,
        isPlayoffs: isPlayoffGame,
        wentOT: candidate.wentOT,
        scoredOnPlay,
        seq,
      });
      const finalState: GamecastMatchState = {
        ...candidate,
        quarter: clockRes.quarter,
        clockSec: clockRes.clockSec,
        isFinal: clockRes.isFinal,
        wentOT: clockRes.wentOT,
        possession: clockRes.enteredOtNow && clockRes.otCoinTossPossession
          ? clockRes.otCoinTossPossession
          : candidate.possession,
        ballYardLine: clockRes.enteredOtNow ? 25 : candidate.ballYardLine,
        down: clockRes.enteredOtNow ? 1 : candidate.down,
        toGo: clockRes.enteredOtNow ? 10 : candidate.toGo,
        impactBadge: clockRes.otBannerText
          ? clockRes.otBannerText
          : clockRes.isFinal
          ? `FINAL${clockRes.wentOT ? ' (OT)' : ''}: ${userTeamObj.abbr} ${candidate.userScore} — ${oppTeamObj.abbr} ${candidate.oppScore}`
          : candidate.impactBadge,
      };
      setGamecastMatchState(finalState);
      setCommentaryHistory((prev) => [
        clockRes.otBannerText ? `${rawLog} — ${clockRes.otBannerText}` : rawLog,
        ...prev.slice(0, 14),
      ]);
    };

    if (decision === 'GO_FOR_IT') {
      const gain = Math.max(cur.toGo + 3, 9);
      const rawNextYard = cur.ballYardLine + gain;
      const isTd = rawNextYard >= 100;
      const actualGain = isTd ? 100 - cur.ballYardLine : gain;
      const nextYard = isTd ? 25 : Math.min(98, rawNextYard);
      const active4thQb = isUserPoss ? starQb?.name || 'QB1' : oppQb.name;
      const active4thWr = isUserPoss ? starWr?.name || 'WR1' : oppWr1.name;
      const pbp = `Jim Vance (Play-by-Play): "${curPossTeam.abbr} keeps the offense on the field on 4th-and-${cur.toGo}! ${active4thQb} hits ${active4thWr} on the whip route for +${actualGain} yards${isTd ? ' and a TOUCHDOWN!' : ' to convert the first down!'}"`;
      playExecutiveSoundCue('CROWD_SURGE', state.soundMuted);
      finalize4th(
        {
          ...cur,
          playSeq: seq,
          possession: isTd ? (isUserPoss ? 'OPP' : 'USER') : cur.possession,
          ballYardLine: nextYard,
          prevBallYard: cur.ballYardLine,
          down: 1,
          toGo: isTd ? 10 : Math.min(10, 100 - nextYard),
          userScore: isTd && isUserPoss ? cur.userScore + 7 : cur.userScore,
          oppScore: isTd && !isUserPoss ? cur.oppScore + 7 : cur.oppScore,
          playType: isTd ? 'TOUCHDOWN' : 'PASS_COMPLETE',
          targetY: 32,
          impactBadge: isTd
            ? `🏈 4TH-DOWN TOUCHDOWN ${curPossTeam.abbr}! (+7 PTS)`
            : `4TH DOWN CONVERTED! +${actualGain} YDS (+${staff31Metrics.tier6Analytics4thDownWinProbPct}% ANALYTICS WP)`,
          pbpCall: pbp,
          colorAnalystCall: `Coach Troy Sterling (Analyst): "The Director of Research & Analysis gave the green light (+${staff31Metrics.tier6Analytics4thDownWinProbPct}% 4th-down Win Probability edge), and the execution was surgical!"`,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: isTd ? curPossTeam.abbr : null,
          divaWrTargets: cur.divaWrTargets + 1,
          momentumHomePct: clampWinProb(cur.momentumHomePct + (isUserPoss === userIsHome ? 11 : -11)),
          userTotalYards: isUserPoss ? cur.userTotalYards + actualGain : cur.userTotalYards,
          oppTotalYards: !isUserPoss ? cur.oppTotalYards + actualGain : cur.oppTotalYards,
          userFirstDowns: isUserPoss ? cur.userFirstDowns + 1 : cur.userFirstDowns,
          oppFirstDowns: !isUserPoss ? cur.oppFirstDowns + 1 : cur.oppFirstDowns,
        },
        isTd,
        `[#${seq} · ${qLabel} ${clkStr} · 4th & ${cur.toGo}] ${pbp}`
      );
    } else if (decision === 'KICK_FG') {
      const fgDist = Math.max(22, 117 - cur.ballYardLine);
      const pbp = `Jim Vance (Play-by-Play): "The field goal unit trots out on 4th down and splits the uprights from ${fgDist} yards out! +3 points for ${curPossTeam.abbr}!"`;
      playExecutiveSoundCue('CHIME', state.soundMuted);
      finalize4th(
        {
          ...cur,
          playSeq: seq,
          possession: isUserPoss ? 'OPP' : 'USER',
          ballYardLine: 25,
          prevBallYard: cur.ballYardLine,
          down: 1,
          toGo: 10,
          userScore: isUserPoss ? cur.userScore + 3 : cur.userScore,
          oppScore: !isUserPoss ? cur.oppScore + 3 : cur.oppScore,
          drivePlaysCount: 0,
          playType: 'PASS_COMPLETE',
          targetY: 50,
          impactBadge: `${fgDist}-YD FIELD GOAL GOOD! (+3 PTS ${curPossTeam.abbr})`,
          pbpCall: pbp,
          colorAnalystCall: `Coach Troy Sterling (Analyst): "Pragmatic points in a tight game—special teams execution remains crisp."`,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: null,
          momentumHomePct: clampWinProb(cur.momentumHomePct + (isUserPoss === userIsHome ? 5 : -5)),
        },
        true,
        `[#${seq} · ${qLabel} ${clkStr} · ${fgDist}-Yd FG] ${pbp}`
      );
    } else {
      const pbp = `Jim Vance (Play-by-Play): "Directional coffin-corner punt checks up inside the 10-yard line! ${curDefTeam.abbr} is pinned at their own 8-yard line!"`;
      finalize4th(
        {
          ...cur,
          playSeq: seq,
          possession: isUserPoss ? 'OPP' : 'USER',
          ballYardLine: 8,
          prevBallYard: cur.ballYardLine,
          down: 1,
          toGo: 10,
          drivePlaysCount: 0,
          playType: 'RUN_GAIN',
          targetY: 50,
          impactBadge: `COFFIN-CORNER PUNT PINNED AT ${curDefTeam.abbr} 8-YD LINE!`,
          pbpCall: pbp,
          colorAnalystCall: `Coach Troy Sterling (Analyst): "Flipping the field position battle and trusting your defensive front to close it out."`,
          fourthDownPromptActive: false,
          touchdownBannerTeamAbbr: null,
          momentumHomePct: clampWinProb(cur.momentumHomePct + (isUserPoss === userIsHome ? 3 : -3)),
        },
        false,
        `[#${seq} · ${qLabel} ${clkStr} · Punt] ${pbp}`
      );
    }
  };

  const reactions: {
    id: SidelineTacticalReactionId;
    label: string;
    effect: string;
  }[] = [
    {
      id: 'BUMP_AND_RUN_PRESS',
      label: 'Switch DBs to Bump-and-Run',
      effect: '+7% Perimeter Jam · Disrupts Quick Routes',
    },
    {
      id: 'DIAL_3RD_DOWN_BLITZ',
      label: 'Dial Up 3rd-Down Blitz',
      effect: '+14% Pressure Rate · High Big-Play Swing',
    },
    {
      id: 'ROTATE_FRESH_DL',
      label: 'Rotate Fresh DL Sub-Package',
      effect: '+8% Q4 Rush Stamina · Protects Starters',
    },
    {
      id: 'SLOW_TEMPO_CHEW_CLOCK',
      label: 'Slow Tempo / Chew Clock',
      effect: '+6% Ball Security · Controls Clock',
    },
  ];

  // v7.5.7: Canonical ESPN SVG coordinate mapper yardToSvgX + network-matched Broadcast Crew
  const offenseDirection: GamecastOffenseDirection = 'LEFT_TO_RIGHT';
  const activeBroadcastCrew = resolveBroadcastCrewForGame(
    activeGame?.broadcastSlot,
    activeGame?.broadcastNetworkName
  );
  // v7.5.8: Shared Broadcast Network SVG logo bug & border branding
  const activeNetworkBrand = resolveBroadcastNetworkBrand(
    activeGame?.broadcastSlot,
    activeGame?.broadcastNetworkName || activeBroadcastCrew.networkLabel
  );
  const losX = yardToSvgX(ballYardLine, offenseDirection);
  const firstDownYard = Math.min(100, ballYardLine + gamecastMatchState.toGo);
  const firstDownX = yardToSvgX(firstDownYard, offenseDirection);
  const prevX = yardToSvgX(prevYardLine, offenseDirection);
  const midX = (prevX + losX) / 2;
  const targetSvgY = (targetY / 100) * 300 + 20;

  const blackoutUniformActive = Boolean(state.holidayGauntlet?.blackoutUniformActive);
  const blackoutNeonColor = userTeamObj?.color || '#38bdf8';
  const latestTurkeyLegMvp = (state.holidayGauntlet?.turkeyLegMvpAwards || []).find(
    (a) => a.seasonYear === state.seasonYear
  );
  const activeGameIsHostedHoliday = Boolean(
    activeGame.homeId === state.userTeamId &&
      isHolidayHostBroadcastSlot(activeGame.broadcastSlot)
  );

  // Build canonical live completedOverride & snapshot for both commit buttons and Tab C Studio Desk
  const liveHomeQ = userIsHome ? gamecastMatchState.userQ : gamecastMatchState.oppQ;
  const liveAwayQ = userIsHome ? gamecastMatchState.oppQ : gamecastMatchState.userQ;
  const liveHomePassYds = userIsHome ? gamecastMatchState.userPassYds : gamecastMatchState.oppPassYds;
  const liveHomeRushYds = userIsHome ? gamecastMatchState.userRushYds : gamecastMatchState.oppRushYds;
  const liveHomeTotalYds = userIsHome ? gamecastMatchState.userTotalYards : gamecastMatchState.oppTotalYards;
  const liveHomeTO = userIsHome ? gamecastMatchState.userTurnovers : gamecastMatchState.oppTurnovers;
  const liveAwayPassYds = userIsHome ? gamecastMatchState.oppPassYds : gamecastMatchState.userPassYds;
  const liveAwayRushYds = userIsHome ? gamecastMatchState.oppRushYds : gamecastMatchState.userRushYds;
  const liveAwayTotalYds = userIsHome ? gamecastMatchState.oppTotalYards : gamecastMatchState.userTotalYards;
  const liveAwayTO = userIsHome ? gamecastMatchState.oppTurnovers : gamecastMatchState.userTurnovers;

  const buildCompletedOverride = (
    postMatchNavigation: 'DASHBOARD' | 'PRESS_PODIUM'
  ): GamecastCompletedOverride => ({
    fromGamecast: true,
    gameId: activeGame.id,
    week: activeGame.week,
    userScore: gamecastMatchState.userScore,
    oppScore: gamecastMatchState.oppScore,
    userYards: gamecastMatchState.userTotalYards,
    oppYards: gamecastMatchState.oppTotalYards,
    userPassYds: gamecastMatchState.userPassYds,
    userRushYds: gamecastMatchState.userRushYds,
    oppPassYds: gamecastMatchState.oppPassYds,
    oppRushYds: gamecastMatchState.oppRushYds,
    userQ: gamecastMatchState.userQ.slice(0, 4),
    oppQ: gamecastMatchState.oppQ.slice(0, 4),
    scoringPlays: gamecastMatchState.scoringPlays,
    userFirstDowns: gamecastMatchState.userFirstDowns,
    oppFirstDowns: gamecastMatchState.oppFirstDowns,
    userTurnovers: gamecastMatchState.userTurnovers,
    oppTurnovers: gamecastMatchState.oppTurnovers,
    wentOT: gamecastMatchState.wentOT,
    postMatchNavigation,
  });

  const userMvpLine =
    gamecastMatchState.userStats.qbYds >= gamecastMatchState.userStats.rbYds
      ? {
          name: starQb?.name || `${userTeamObj.abbr} QB1`,
          pos: 'QB',
          line: `${gamecastMatchState.userStats.qbComp}/${gamecastMatchState.userStats.qbAtt}, ${gamecastMatchState.userStats.qbYds} YDS, ${gamecastMatchState.userStats.qbTd} TD${gamecastMatchState.userStats.qbInt ? `, ${gamecastMatchState.userStats.qbInt} INT` : ''}`,
        }
      : {
          name: starRb?.name || `${userTeamObj.abbr} RB1`,
          pos: 'RB',
          line: `${gamecastMatchState.userStats.rbCar} CAR, ${gamecastMatchState.userStats.rbYds} YDS, ${gamecastMatchState.userStats.rbTd} TD`,
        };

  useEffect(() => {
    if (!onLiveSnapshotChange) return;
    const isGameStartedNow =
      gamecastMatchState.matchStage === 'LIVE' ||
      gamecastMatchState.matchStage === 'FINAL' ||
      gamecastMatchState.playSeq > 0;
    const isHalftimeNow =
      gamecastMatchState.quarter === 3 &&
      gamecastMatchState.clockSec >= 895 &&
      gamecastMatchState.matchStage === 'KICKOFF';
    onLiveSnapshotChange({
      gameId: activeGame.id,
      playSeq: gamecastMatchState.playSeq,
      quarter: gamecastMatchState.quarter,
      gameStarted: isGameStartedNow,
      isHalftime: isHalftimeNow,
      isFinal: gamecastMatchState.isFinal,
      wentOT: gamecastMatchState.wentOT,
      homeAbbr: homeTeam.abbr,
      awayAbbr: awayTeam.abbr,
      homeScore: liveHomeScore,
      awayScore: liveAwayScore,
      homeQ: liveHomeQ.slice(0, 4),
      awayQ: liveAwayQ.slice(0, 4),
      homePassYds: liveHomePassYds,
      homeRushYds: liveHomeRushYds,
      homeTotalYds: liveHomeTotalYds,
      homeTO: liveHomeTO,
      awayPassYds: liveAwayPassYds,
      awayRushYds: liveAwayRushYds,
      awayTotalYds: liveAwayTotalYds,
      awayTO: liveAwayTO,
      mvpLeader: userMvpLine,
      highlights:
        gamecastMatchState.scoringPlays.length > 0
          ? gamecastMatchState.scoringPlays
          : commentaryHistory.slice(0, 6),
      completedOverride: buildCompletedOverride('DASHBOARD'),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeGame.id,
    gamecastMatchState.isFinal,
    gamecastMatchState.quarter,
    gamecastMatchState.playSeq,
    gamecastMatchState.userScore,
    gamecastMatchState.oppScore,
  ]);

  // Around the League simultaneous live scoreboard wire (synced deterministically to live quarter & clock!)
  const aroundLeagueGames = (() => {
    const teamLookup: Record<string, FranchiseOwner> = {};
    state.owners.forEach((o) => {
      teamLookup[o.id] = o;
    });
    const elapsedFrac = gamecastMatchState.isFinal
      ? 1
      : gamecastMatchState.matchStage === 'COIN_TOSS'
      ? 0
      : (() => {
          const qNum =
            typeof gamecastMatchState.quarter === 'number'
              ? gamecastMatchState.quarter
              : 4;
          const qElapsed = Math.max(0, 900 - gamecastMatchState.clockSec) / 900;
          return Math.min(0.98, Math.max(0.02, ((qNum - 1) + qElapsed) / 4));
        })();

    const rawList: { id: string; homeId: string; awayId: string; played: boolean; homeScore: number; awayScore: number; tag: string }[] =
      state.phase === 'Playoffs' && state.playoffs?.games?.length
        ? state.playoffs.games
            .filter((g) => g.id !== activeGame.id)
            .map((g) => ({
              id: g.id,
              homeId: g.homeId,
              awayId: g.awayId,
              played: g.played,
              homeScore: g.homeScore,
              awayScore: g.awayScore,
              tag: g.round,
            }))
        : (state.schedule[Math.max(0, Math.min(state.schedule.length - 1, (activeGame.week || state.week) - 1))] || [])
            .filter((g) => g.id !== activeGame.id)
            .slice(0, 10)
            .map((g) => ({
              id: g.id,
              homeId: g.homeId,
              awayId: g.awayId,
              played: g.played,
              homeScore: g.homeScore,
              awayScore: g.awayScore,
              tag: BROADCAST_SLOT_META[g.broadcastSlot || 'REGIONAL_1PM']?.shortLabel || '1PM',
            }));

    return rawList.map((g, idx) => {
      const h = teamLookup[g.homeId];
      const a = teamLookup[g.awayId];
      if (!h || !a) return null;
      if (g.played) {
        return {
          id: g.id,
          awayAbbr: a.abbr,
          homeAbbr: h.abbr,
          awayColor: a.color,
          homeColor: h.color,
          awayScore: g.awayScore,
          homeScore: g.homeScore,
          status: 'FINAL',
          tag: g.tag,
        };
      }
      // Deterministic projected full-game totals scaled by current live clock elapsedFrac
      const seed = (state.seasonYear * 31 + (activeGame.week || 1) * 17 + idx * 23 + h.ovr * 3 + a.ovr * 5) % 97;
      const projHome = Math.max(10, Math.min(38, Math.round(17 + (h.off - a.def) * 0.25 + (seed % 11))));
      const projAway = Math.max(10, Math.min(38, Math.round(16 + (a.off - h.def) * 0.25 + ((seed * 3) % 11))));
      const snapPts = (raw: number) => {
        if (elapsedFrac <= 0.01) return 0;
        const scaled = Math.round(raw * elapsedFrac);
        // Quantize gently toward realistic football score steps
        const tds = Math.floor(scaled / 7);
        const rem = scaled % 7;
        return tds * 7 + (rem >= 3 ? 3 : 0);
      };
      const status =
        elapsedFrac >= 1
          ? 'FINAL'
          : elapsedFrac <= 0.01
          ? 'PRE'
          : typeof gamecastMatchState.quarter === 'number'
          ? `Q${gamecastMatchState.quarter} ${formatGamecastClock(gamecastMatchState.clockSec)}`
          : 'OT';
      return {
        id: g.id,
        awayAbbr: a.abbr,
        homeAbbr: h.abbr,
        awayColor: a.color,
        homeColor: h.color,
        awayScore: snapPts(projAway),
        homeScore: snapPts(projHome),
        status,
        tag: g.tag,
      };
    }).filter((x): x is NonNullable<typeof x> => Boolean(x));
  })();

  const kickingTeamAbbr =
    (gamecastMatchState.pendingKickoffBy || (gamecastMatchState.possession === 'USER' ? 'OPP' : 'USER')) === 'USER'
      ? userTeamObj.abbr
      : oppTeamObj.abbr;
  const receivingTeamAbbr = kickingTeamAbbr === userTeamObj.abbr ? oppTeamObj.abbr : userTeamObj.abbr;

  return (
    <div
      data-testid="gamecast-top-scoreboard-panel"
      className="relative overflow-hidden bg-[#0b101b] border border-slate-800/80 rounded-xl p-2 space-y-2"
    >
      {/* v7.0.7: Away-vs-Home Split Team-Color Top Accent Bar */}
      <div
        data-testid="gamecast-split-accent-bar"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1"
        style={{
          background: `linear-gradient(90deg, ${awayTeam.color || '#38bdf8'} 0%, ${
            awayTeam.color || '#38bdf8'
          } 48%, ${homeTeam.color || '#10b981'} 52%, ${homeTeam.color || '#10b981'} 100%)`,
        }}
      />

      {/* COMPACT BROADCAST SCOREBUG & SIM ACTION STRIP */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-mono text-[10px] font-black uppercase tracking-wider shrink-0">
            GAMECAST
          </span>
          <span
            data-testid="gamecast-live-score-strip"
            className="px-2 py-0.5 rounded bg-[#111827] border border-[#1f2b3e] font-mono text-xs font-black text-white tabular-nums shrink-0"
          >
            {awayTeam.abbr} {liveAwayScore} — {homeTeam.abbr} {liveHomeScore}
          </span>
          <span
            data-testid="gamecast-live-clock-down-strip"
            className="font-mono text-[11px] text-amber-300 font-bold truncate"
          >
            {activeQuarterClock} · {activeDownLabel} · Ball on {activeFieldYardLabel} ({possTeam.abbr} Ball · Play #{gamecastMatchState.playSeq})
          </span>
          {blackoutUniformActive && (
            <span className="text-[10px] font-mono text-cyan-300 font-bold shrink-0">
              · BLACKOUT KIT
            </span>
          )}
          {twoWayMetrics.activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 font-mono text-[10px] font-bold shrink-0">
              ⚡ IRONMAN +{twoWayMetrics.totalBigPlayExplosivenessBonusPct}%
            </span>
          )}
          {latestTurkeyLegMvp && (
            <span className="text-[10px] font-mono text-amber-300 font-bold shrink-0">
              🦃 {latestTurkeyLegMvp.playerPos} {latestTurkeyLegMvp.playerName}
            </span>
          )}
          {activeGameIsHostedHoliday && onOpenHalftimeSpectacleModal && (
            <button
              type="button"
              onClick={() =>
                onOpenHalftimeSpectacleModal(
                  activeGame.week,
                  activeGame.broadcastSlot || 'THANKSGIVING_EVE_NETFLIX'
                )
              }
              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <Music className="w-3 h-3" />
              Halftime Concert
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <div className="flex items-center gap-0.5 bg-[#111827] p-0.5 rounded-lg border border-[#1f2b3e]">
            <button
              type="button"
              data-testid="gamecast-btn-autocoach-mode"
              onClick={() =>
                setPlayCallerMode((prev) =>
                  prev === 'LUXURY_BOX_AUTO' ? 'TACTICAL_PLAY_CALLER' : 'LUXURY_BOX_AUTO'
                )
              }
              className={`px-2 py-1 rounded text-[11px] font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                playCallerMode === 'LUXURY_BOX_AUTO'
                  ? 'bg-emerald-600 text-[#060911] font-bold animate-pulse'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {playCallerMode === 'LUXURY_BOX_AUTO' ? '⚡ Auto: ON' : 'Auto-Coach'}
            </button>
            <button
              type="button"
              data-testid="gamecast-btn-playcaller-mode"
              onClick={() => setPlayCallerMode('TACTICAL_PLAY_CALLER')}
              className={`px-2 py-1 rounded text-[11px] font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                playCallerMode === 'TACTICAL_PLAY_CALLER'
                  ? 'bg-amber-500 text-[#060911] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Play-Caller
            </button>
          </div>

          <button
            type="button"
            data-testid="gamecast-btn-snap-play"
            onClick={() => handleExecuteTacticalPlaySnap(selectedOffPlay, selectedDefPlay)}
            className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" />
            Snap Ball
          </button>

          <button
            type="button"
            data-testid="gamecast-btn-step-drive"
            onClick={handleStepDrive}
            className="px-2 py-1 rounded bg-[#111827] hover:bg-slate-800 text-slate-200 border border-[#1f2b3e] font-mono font-bold text-[11px] cursor-pointer whitespace-nowrap"
          >
            Drive
          </button>

          <button
            type="button"
            data-testid="gamecast-btn-sim-quarter"
            onClick={handleSimQuarterDrive}
            className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-mono font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <FastForward className="w-3 h-3" />
            Sim Qtr
          </button>

          <button
            type="button"
            data-testid="gamecast-btn-halftime-redphone"
            onClick={handleTriggerHalftimeRedPhone}
            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-mono font-bold text-[11px] cursor-pointer whitespace-nowrap"
          >
            ☎️ Red Phone
          </button>

          <button
            type="button"
            onClick={() => setShowFormationsBar((v) => !v)}
            className="px-2 py-1 rounded bg-[#111827] hover:bg-slate-800 text-slate-300 hover:text-white border border-[#1f2b3e] font-mono font-bold text-[10px] cursor-pointer whitespace-nowrap"
          >
            {showFormationsBar ? 'Formations ▴' : 'Formations ▾'}
          </button>

          <button
            type="button"
            data-testid="gamecast-btn-sim-full-game"
            onClick={handleSimFullGameToFinal}
            className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" />
            Sim Game
          </button>
        </div>
      </div>

      {/* FINAL SCORE & POST-GAME BROADCAST RECAP BANNER */}
      {gamecastMatchState.isFinal && (
        <div
          data-testid="gamecast-final-recap-banner"
          data-user-score={gamecastMatchState.userScore}
          data-opp-score={gamecastMatchState.oppScore}
          data-user-yards={gamecastMatchState.userTotalYards}
          data-opp-yards={gamecastMatchState.oppTotalYards}
          data-went-ot={gamecastMatchState.wentOT ? 'true' : 'false'}
          className="bg-gradient-to-r from-emerald-950/80 via-[#111827] to-amber-950/70 border-2 border-amber-400/70 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xl"
        >
          <div className="space-y-0.5">
            <div className="text-xs font-mono font-extrabold text-amber-300 uppercase tracking-wider">
              🏆 FINAL{gamecastMatchState.wentOT ? ' (OT)' : ''} · {formatCanonicalCalendarLabel(state, true)} · {awayTeam.abbr} {liveAwayScore} — {homeTeam.abbr} {liveHomeScore}
            </div>
            <div className="text-xs font-mono text-slate-300">
              {userTeamObj.abbr}: {gamecastMatchState.userTotalYards} Yds ({gamecastMatchState.userPassYds} Pass / {gamecastMatchState.userRushYds} Rush · {gamecastMatchState.userTurnovers} TO) · {oppTeamObj.abbr}: {gamecastMatchState.oppTotalYards} Yds ({gamecastMatchState.oppPassYds} Pass / {gamecastMatchState.oppRushYds} Rush · {gamecastMatchState.oppTurnovers} TO)
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenPostGameDesk && (
              <button
                type="button"
                data-testid="gamecast-open-studio-desk-btn"
                onClick={onOpenPostGameDesk}
                className="px-3 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 text-cyan-300 border border-cyan-500/50 font-mono text-xs font-bold cursor-pointer transition"
              >
                📺 Studio Desk &amp; Box Score
              </button>
            )}
            {onSimulateNextWeekFull && (
              <>
                <button
                  type="button"
                  data-testid="gamecast-complete-matchday-advance-btn"
                  onClick={() => {
                    playExecutiveSoundCue('CROWD_SURGE', state.soundMuted);
                    onSimulateNextWeekFull(buildCompletedOverride('DASHBOARD'));
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer shadow-lg"
                >
                  ✓ Complete Matchday &amp; Advance &rarr;
                </button>
                <button
                  type="button"
                  data-testid="gamecast-complete-matchday-podium-btn"
                  onClick={() => {
                    playExecutiveSoundCue('CHIME', state.soundMuted);
                    onSimulateNextWeekFull(buildCompletedOverride('PRESS_PODIUM'));
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-[#060911] border border-amber-400/60 font-mono text-xs font-extrabold cursor-pointer transition"
                >
                  🎙️ Complete &amp; Press Podium &rarr;
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {gamecastMatchState.touchdownBannerTeamAbbr && !gamecastMatchState.isFinal && (
        <div
          data-testid="gamecast-touchdown-alert-banner"
          className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-200 font-mono text-xs font-extrabold flex items-center justify-between"
        >
          <span>
            🏈 TOUCHDOWN {gamecastMatchState.touchdownBannerTeamAbbr}! +7 POINTS ON THE BOARD — KICKOFF READY!
          </span>
          <span>
            {awayTeam.abbr} {liveAwayScore} — {homeTeam.abbr} {liveHomeScore}
          </span>
        </div>
      )}

      {halftimeDirectiveBanner && (
        <div
          data-testid="gamecast-halftime-banner"
          className="px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs font-mono flex items-center justify-between gap-2"
        >
          <span>{halftimeDirectiveBanner}</span>
          <button
            type="button"
            onClick={() => setHalftimeDirectiveBanner(null)}
            className="text-rose-400 hover:text-white underline text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SYSTEM UPDATE 5.2 (Ecosystem D): LIVE OWNER BOX RED-PHONE SIDELINE INTERVENTION CONSOLE */}
      {redPhoneModalOpen && (
        <div
          data-testid="gamecast-redphone-intervention-modal"
          className="bg-gradient-to-r from-rose-950/85 via-[#111827] to-slate-900 border-2 border-rose-500/70 rounded-xl p-3 space-y-2.5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/30 pb-2">
            <div>
              <div className="text-[11px] font-mono font-extrabold text-rose-400 uppercase tracking-wider">
                ☎️ LIVE OWNER BOX RED-PHONE SIDELINE INTERVENTION CONSOLE
              </div>
              <div className="text-[11px] text-slate-300">
                Override the Coaching Headset in real time — every directive immediately mutates Cash, Depth Chart, Promises &amp; Momentum:
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRedPhoneModalOpen(false)}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="redphone-action-speech"
              onClick={() => handleSelectRedPhoneDirective('FIERY_HALFTIME_SPEECH_BONUS')}
              className="p-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/50 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-white">
                🔥 1. Fiery Halftime Speech &amp; $250K Win Bonus
              </div>
              <div className="text-[10px] font-mono text-rose-200 mt-0.5">
                -$0.25M Cash &rarr; +12% 2nd-Half Momentum &amp; Stamina Recovery
              </div>
            </button>

            <button
              type="button"
              data-testid="redphone-action-bench-swap"
              onClick={() => handleSelectRedPhoneDirective('BENCH_STRUGGLING_STARTER_SWAP')}
              className="p-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/50 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-white">
                🔄 2. Bench Struggling Starter / Promote Backup
              </div>
              <div className="text-[10px] font-mono text-amber-200 mt-0.5">
                Swaps 1st &amp; 2nd string on live Depth Chart &amp; Gamecast field
              </div>
            </button>

            <button
              type="button"
              data-testid="redphone-action-force-feed"
              onClick={() => handleSelectRedPhoneDirective('FORCE_FEED_STAR_PLAYMAKER')}
              className="p-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/50 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-white">
                🎯 3. Force-Feed Star ({starWr?.name || 'WR1'})
              </div>
              <div className="text-[10px] font-mono text-emerald-200 mt-0.5">
                60% target share &amp; satisfies Owner Promise quota
              </div>
            </button>

            <button
              type="button"
              data-testid="redphone-action-no-punt"
              onClick={() => handleSelectRedPhoneDirective('AGGRESSIVE_4TH_DOWN_NO_PUNT')}
              className="p-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-500/50 text-left transition cursor-pointer"
            >
              <div className="text-xs font-bold text-white">
                🎲 4. Mandate 4th-Down &apos;No-Punt&apos; Directive
              </div>
              <div className="text-[10px] font-mono text-cyan-200 mt-0.5">
                Go for it on 4th-and-short rest of game (+15 Fan Pulse)
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* GAMECAST 3.0 ZERO-SCROLL 2-COLUMN BROADCAST COCKPIT (lg:grid-cols-12) */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
        {/* LEFT COCKPIT (8 COLS): FIELD + LIVE BOOTH + PLAY-CALLER + SIDELINE REACTIONS */}
        <div className="lg:col-span-8 space-y-2 min-w-0">
          {showFormationsBar && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-[#111827] border border-[#1f2b3e] rounded-lg p-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-mono text-emerald-400 font-bold mr-1">OFF:</span>
                {(
                  [
                    ['SHOTGUN_11_3WR', 'Shotgun 11'],
                    ['I_FORMATION_HEAVY', 'I-Form'],
                    ['SINGLEBACK_WIDE_ZONE', 'Singleback'],
                    ['EMPTY_5_WIDE', 'Empty 5'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOffAlignment(id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition cursor-pointer ${
                      offAlignment === id
                        ? 'bg-emerald-500 text-[#060911] font-bold'
                        : 'bg-[#0b101b] text-slate-300 hover:text-white border border-[#1f2b3e]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-mono text-sky-400 font-bold mr-1">DEF:</span>
                  {(
                    [
                      ['BASE_4_3_UNDER', '4-3 Under'],
                      ['Split-Safety_3_4_TWO_GAP', '3-4 Split'],
                      ['NICKEL_4_2_5_PRESS', 'Nickel Press'],
                      ['COVER_0_ALL_OUT_BLITZ', 'Cover-0'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDefAlignment(id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition cursor-pointer ${
                        defAlignment === id
                          ? 'bg-sky-500 text-[#060911] font-bold'
                          : 'bg-[#0b101b] text-slate-300 hover:text-white border border-[#1f2b3e]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setGamecastMatchState((prev) => ({
                      ...prev,
                      matchStage: 'LIVE',
                      pendingKickoffBy: null,
                      down: 4,
                      toGo: 2,
                      ballYardLine: Math.max(58, Math.min(88, prev.ballYardLine)),
                      impactBadge: '4TH & 2 SITUATIONAL ALERT!',
                      pbpCall: `Jim Vance (Play-by-Play): "Stopped two yards short of the line to gain! Big fourth-down decision coming up from the headset!"`,
                      colorAnalystCall: `Coach Troy Sterling (Analyst): "Analytics chart says go for the jugular right here on 4th-and-2."`,
                      fourthDownPromptActive: true,
                    }))
                  }
                  className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 text-[10px] font-bold transition cursor-pointer"
                >
                  4th &amp; 2 Test
                </button>
              </div>
            </div>
          )}

          {/* ==================================================================== */}
          {/* v7.5.7: ESPN-STYLE SMOOTH ANIMATED VECTOR SVG FIELD (ZERO 22-DOT)    */}
          {/* ==================================================================== */}
          {(() => {
            const traj = computeGamecastTrajectoryVector(
              gamecastMatchState.lastSnapAudit,
              gamecastMatchState.matchStage,
              gamecastMatchState.playSeq,
              offenseDirection
            );
            const trajMidX = (traj.startX + traj.endX) / 2;
            const runEndY =
              traj.spanYards <= 5
                ? 170 + (gamecastMatchState.playSeq % 2 === 0 ? -10 : 10)
                : targetSvgY;
            const runMarker =
              traj.strokeColor === '#facc15'
                ? 'url(#gc-arrow-td)'
                : traj.strokeColor === '#f43f5e'
                ? 'url(#gc-arrow-loss)'
                : 'url(#gc-arrow-run)';
            const ballEndY =
              traj.style === 'RUN' ? runEndY : traj.style === 'KICK' ? 170 : targetSvgY;
            const pinX = traj.visible ? traj.endX : losX;
            const pinY = traj.visible ? ballEndY : 170;
            const badgeX = Math.max(150, Math.min(850, trajMidX));
            const badgeY =
              traj.style === 'RUN'
                ? Math.max(78, Math.min(170, runEndY) - 26)
                : Math.max(54, Math.min(170, ballEndY) - traj.arcLiftPx - 14);
            const possColor = possTeam.color || '#10b981';

            // Compute Last Play Headline, Drive Summary, and Player Portrait Spotlight Chips
            const audit = gamecastMatchState.lastSnapAudit;
            const lastPlayHeadline = (() => {
              if (gamecastMatchState.matchStage === 'COIN_TOSS') return 'PRE-GAME COIN TOSS';
              if (gamecastMatchState.matchStage === 'KICKOFF' && gamecastMatchState.playSeq <= 0) {
                return 'OPENING KICKOFF SET';
              }
              if (!audit) return activeImpactBadge.toUpperCase();
              const pt = String(audit.playType || '').toUpperCase();
              const yds = audit.yardsGained;
              if (audit.isTd) {
                return `${Math.max(1, Math.abs(yds))}-YD TD ${
                  pt.includes('RUN') || pt === 'QB_SNEAK' ? 'RUN' : 'PASS'
                }`;
              }
              if (audit.isSack) return `SACK (${yds} YDS)`;
              if (audit.isTurnover) return pt === 'INTERCEPTION' ? 'INTERCEPTION' : 'TURNOVER';
              if (audit.isIncomplete) return 'INCOMPLETE PASS';
              if (pt === 'KICKOFF') return 'KICKOFF RETURN';
              if (pt === 'PUNT') return 'PUNT';
              if (pt === 'FIELD_GOAL') return `FIELD GOAL`;
              if (pt === 'QB_SNEAK') return `${yds}-YD QB SNEAK`;
              if (pt.includes('RUN')) return `${yds >= 0 ? `${yds}-YD` : `${yds} YD`} RUN`;
              if (pt === 'SCREEN') return `${yds}-YD SCREEN PASS`;
              return `${yds}-YD PASS`;
            })();

            const drivePlaysCount = Math.max(
              currentDriveArrows.length,
              gamecastMatchState.playSeq > 0 ? 1 : 0
            );
            const driveYardsTotal = currentDriveArrows.reduce(
              (acc, a) => acc + (Number.isFinite(a.yardsGained) ? a.yardsGained : 0),
              0
            );
            const driveTopSec = drivePlaysCount * 29;
            const driveTopStr = `${Math.floor(driveTopSec / 60)}:${String(
              driveTopSec % 60
            ).padStart(2, '0')}`;
            const driveSummaryLabel =
              gamecastMatchState.playSeq <= 0
                ? 'Opening Drive Pending'
                : `Drive: ${drivePlaysCount} ${drivePlaysCount === 1 ? 'play' : 'plays'}, ${driveYardsTotal} yds, ${driveTopStr}`;

            const isUserOffNow = (audit?.offenseSide || gamecastMatchState.possession) === 'USER';
            const offStats = isUserOffNow
              ? gamecastMatchState.userStats
              : gamecastMatchState.oppStats;
            const isRunLast = Boolean(
              audit &&
                (audit.playType === 'RUN_INSIDE' ||
                  audit.playType === 'RUN_OUTSIDE' ||
                  audit.playType === 'QB_SNEAK')
            );
            const offTeamActive = isUserOffNow ? userTeamObj : oppTeamObj;
            const defTeamActive = isUserOffNow ? oppTeamObj : userTeamObj;

            const spotlightChips: Array<{
              id: string;
              name: string;
              pos: string;
              age: number;
              teamColor: string;
              teamAbbr: string;
              statLine: string;
              side: 'OFF' | 'DEF';
            }> = (() => {
              const qbPlayer = isUserOffNow ? starQb : oppQb.player;
              const qbName = isUserOffNow ? starQb?.name || 'Quarterback' : oppQb.name;
              const rbPlayer = isUserOffNow ? starRb : oppRb.player;
              const rbName = isUserOffNow ? starRb?.name || 'Running Back' : oppRb.name;
              const wrPlayer = isUserOffNow ? starWr : oppWr1.player;
              const wrName = isUserOffNow ? starWr?.name || 'Wide Receiver' : oppWr1.name;
              const defPlaymaker = isUserOffNow
                ? audit?.isSack || isRunLast
                  ? oppEdge.player
                  : oppCb.player
                : audit?.isSack || isRunLast
                ? starEdge
                : starCb;
              const defPlaymakerName = isUserOffNow
                ? audit?.isSack || isRunLast
                  ? oppEdge.name
                  : oppCb.name
                : audit?.isSack || isRunLast
                ? starEdge?.name || 'Edge Rusher'
                : starCb?.name || 'Cornerback';
              const defPos = audit?.isSack || isRunLast ? 'EDGE' : 'CB';

              const chips: Array<{
                id: string;
                name: string;
                pos: string;
                age: number;
                teamColor: string;
                teamAbbr: string;
                statLine: string;
                side: 'OFF' | 'DEF';
              }> = [];

              if (isRunLast) {
                chips.push({
                  id: rbPlayer?.id || `spot_rb_${offTeamActive.id}`,
                  name: rbName,
                  pos: 'RB',
                  age: rbPlayer?.age || 25,
                  teamColor: offTeamActive.color || '#10b981',
                  teamAbbr: offTeamActive.abbr,
                  statLine: `${offStats.rbCar} CAR, ${offStats.rbYds} YDS${
                    offStats.rbTd > 0 ? `, ${offStats.rbTd} TD` : ''
                  }`,
                  side: 'OFF',
                });
              } else {
                chips.push({
                  id: qbPlayer?.id || `spot_qb_${offTeamActive.id}`,
                  name: qbName,
                  pos: 'QB',
                  age: qbPlayer?.age || 27,
                  teamColor: offTeamActive.color || '#10b981',
                  teamAbbr: offTeamActive.abbr,
                  statLine: `${offStats.qbComp}/${offStats.qbAtt}, ${offStats.qbYds} YDS${
                    offStats.qbTd > 0 ? `, ${offStats.qbTd} TD` : ''
                  }`,
                  side: 'OFF',
                });
                chips.push({
                  id: wrPlayer?.id || `spot_wr_${offTeamActive.id}`,
                  name: wrName,
                  pos: 'WR1',
                  age: wrPlayer?.age || 26,
                  teamColor: offTeamActive.color || '#10b981',
                  teamAbbr: offTeamActive.abbr,
                  statLine: `${offStats.wr1Rec} REC, ${offStats.wr1Yds} YDS${
                    offStats.wr1Td > 0 ? `, ${offStats.wr1Td} TD` : ''
                  }`,
                  side: 'OFF',
                });
              }

              const defTackles = Math.max(
                1,
                Math.round(gamecastMatchState.playSeq / 4) + (isRunLast ? 2 : 1)
              );
              const defSacks = audit?.isSack ? 1.0 : gamecastMatchState.playSeq >= 12 ? 0.5 : 0;
              chips.push({
                id: defPlaymaker?.id || `spot_def_${defTeamActive.id}`,
                name: defPlaymakerName,
                pos: defPos,
                age: defPlaymaker?.age || 26,
                teamColor: defTeamActive.color || '#38bdf8',
                teamAbbr: defTeamActive.abbr,
                statLine: audit?.isTurnover
                  ? `${defTackles} TKL, 1 INT`
                  : defSacks > 0
                  ? `${defTackles} TKL, ${defSacks.toFixed(1)} SCK`
                  : `${defTackles} TKL, ${Math.max(1, Math.floor(gamecastMatchState.playSeq / 8))} PD`,
                side: 'DEF',
              });

              return chips;
            })();

            return (
              <div className="space-y-2.5">
                <div className="relative w-full rounded-xl overflow-hidden border border-slate-700/80 bg-[#051a13] shadow-xl select-none">
                  <svg
                    data-testid="gamecast-100yd-svg"
                    data-field-mode="espn-vector"
                    data-ball-yard={ballYardLine}
                    data-play-seq={gamecastMatchState.playSeq}
                    viewBox="0 0 1000 340"
                    className="w-full h-auto max-h-[205px] xl:max-h-[245px] block"
                    aria-label="ESPN-Style Animated 100-Yard Gamecast Field"
                  >
                    <defs>
                      <linearGradient id="espn_turf_dark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#052e22" />
                        <stop offset="50%" stopColor="#074432" />
                        <stop offset="100%" stopColor="#04261c" />
                      </linearGradient>
                      <radialGradient id="espn_stadium_vignette" cx="50%" cy="48%" r="65%">
                        <stop offset="55%" stopColor="#000000" stopOpacity="0" />
                        <stop offset="100%" stopColor="#020617" stopOpacity="0.48" />
                      </radialGradient>
                      <linearGradient id="espn_ez_away" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={awayTeam.color || '#1e293b'} stopOpacity="0.96" />
                        <stop offset="100%" stopColor="#060911" stopOpacity="0.92" />
                      </linearGradient>
                      <linearGradient id="espn_ez_home" x1="1" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={homeTeam.color || '#065f46'} stopOpacity="0.96" />
                        <stop offset="100%" stopColor="#060911" stopOpacity="0.92" />
                      </linearGradient>
                      <marker
                        id="gc-arrow-run"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#10b981" />
                      </marker>
                      <marker
                        id="gc-arrow-td"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#facc15" />
                      </marker>
                      <marker
                        id="gc-arrow-loss"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f43f5e" />
                      </marker>
                      <filter id="espn_pin_shadow" x="-30%" y="-30%" width="160%" height="160%">
                        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000000" floodOpacity="0.7" />
                      </filter>
                    </defs>

                    {/* Dark-Mode Broadcast Turf Base + Subtle Angled Perspective Framing */}
                    <rect x="0" y="0" width="1000" height="340" fill="#031510" />
                    <rect x="80" y="10" width="840" height="320" fill="url(#espn_turf_dark)" />

                    {/* Alternating 5-Yard Mowed Turf Bands */}
                    {Array.from({ length: 20 }).map((_, idx) => (
                      <rect
                        key={`band_${idx}`}
                        x={80 + idx * 42}
                        y="10"
                        width="42"
                        height="320"
                        fill={idx % 2 === 0 ? '#0b5c43' : '#063d2d'}
                        fillOpacity="0.28"
                      />
                    ))}

                    {/* Subtle Stadium Floodlight Sheen & Perspective Sideline Rails */}
                    <rect x="80" y="10" width="840" height="320" fill="url(#espn_stadium_vignette)" />
                    <line x1="0" y1="10" x2="1000" y2="10" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" />
                    <line x1="0" y1="330" x2="1000" y2="330" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" />

                    {/* Left Endzone (Away) */}
                    <rect x="0" y="10" width="80" height="320" fill="url(#espn_ez_away)" />
                    <line x1="80" y1="10" x2="80" y2="330" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2.5" />
                    <text
                      x="40"
                      y="170"
                      textAnchor="middle"
                      fill="#ffffff"
                      fillOpacity="0.92"
                      fontSize="26"
                      fontFamily="monospace"
                      fontWeight="900"
                      letterSpacing="5"
                      transform="rotate(-90 40 170)"
                    >
                      {awayTeam.abbr}
                    </text>

                    {/* Right Endzone (Home) */}
                    <rect x="920" y="10" width="80" height="320" fill="url(#espn_ez_home)" />
                    <line x1="920" y1="10" x2="920" y2="330" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2.5" />
                    <text
                      x="960"
                      y="170"
                      textAnchor="middle"
                      fill="#ffffff"
                      fillOpacity="0.92"
                      fontSize="26"
                      fontFamily="monospace"
                      fontWeight="900"
                      letterSpacing="5"
                      transform="rotate(90 960 170)"
                    >
                      {homeTeam.abbr}
                    </text>

                    {/* Subtle Midfield Broadcast Crest */}
                    <g opacity="0.24">
                      <circle
                        cx="500"
                        cy="170"
                        r="34"
                        fill={homeTeam.color || '#065f46'}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x="500"
                        y="176"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="16"
                        fontFamily="monospace"
                        fontWeight="900"
                        letterSpacing="2"
                      >
                        {homeTeam.abbr}
                      </text>
                    </g>

                    {/* Crisp Yard Lines & Numbers (10 to 90) */}
                    {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((yd) => {
                      const x = yardToSvgX(yd, 'LEFT_TO_RIGHT');
                      const num = yd <= 50 ? yd : 100 - yd;
                      return (
                        <g key={`ydline_${yd}`}>
                          <line
                            x1={x}
                            y1="10"
                            x2={x}
                            y2="330"
                            stroke="#ffffff"
                            strokeOpacity={yd === 50 ? '0.45' : '0.26'}
                            strokeWidth={yd === 50 ? '2.4' : '1.3'}
                          />
                          <text
                            x={x}
                            y="34"
                            textAnchor="middle"
                            fill="#ffffff"
                            fillOpacity="0.65"
                            fontSize="13"
                            fontFamily="monospace"
                            fontWeight="800"
                          >
                            {num}
                          </text>
                          <text
                            x={x}
                            y="316"
                            textAnchor="middle"
                            fill="#ffffff"
                            fillOpacity="0.65"
                            fontSize="13"
                            fontFamily="monospace"
                            fontWeight="800"
                          >
                            {num}
                          </text>
                        </g>
                      );
                    })}

                    {/* Hash Marks Down Center Field */}
                    {Array.from({ length: 99 }).map((_, i) => {
                      const hx = 80 + (i + 1) * 8.4;
                      return (
                        <g key={`hash_${i}`} stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1">
                          <line x1={hx} y1="120" x2={hx} y2="126" />
                          <line x1={hx} y1="214" x2={hx} y2="220" />
                        </g>
                      );
                    })}

                    {/* ANIMATED ELEMENT 1: GPU-Composited Blue Line of Scrimmage */}
                    <g
                      data-testid="gamecast-los-line-group"
                      className="gamecast-gpu-glide"
                      style={{ transform: `translateX(${losX}px)` }}
                    >
                      <line
                        data-testid="gamecast-los-line"
                        x1="0"
                        y1="10"
                        x2="0"
                        y2="330"
                        stroke="#38bdf8"
                        strokeWidth="3.2"
                      />
                    </g>

                    {/* ANIMATED ELEMENT 2: GPU-Composited Yellow 1st-Down Marker */}
                    <g
                      data-testid="gamecast-firstdown-line-group"
                      className="gamecast-gpu-glide"
                      style={{ transform: `translateX(${Math.min(920, firstDownX)}px)` }}
                    >
                      <line
                        data-testid="gamecast-firstdown-line"
                        x1="0"
                        y1="10"
                        x2="0"
                        y2="330"
                        stroke="#facc15"
                        strokeWidth="3.2"
                        strokeDasharray="7 4"
                      />
                    </g>

                    {/* HORIZONTAL DRIVE-CHART OVERLAY (CLICKABLE DRIVE ARROWS) */}
                    {showDriveOverlay && (
                      <g data-testid="gamecast-drive-chart-overlay" opacity="0.9">
                        {(currentDriveArrows.length > 0
                          ? currentDriveArrows
                          : [
                              {
                                playId: `${activeGame.id}_preview_0`,
                                playSeq: 0,
                                startYard: prevYardLine,
                                endYard: ballYardLine,
                                yardsGained: ballYardLine - prevYardLine,
                                category: (activeVectorType === 'RUN_GAIN'
                                  ? 'RUN'
                                  : 'PASS_COMPLETE') as FilmPlayCategory,
                                shortLabel: `${
                                  ballYardLine - prevYardLine >= 0 ? '+' : ''
                                }${ballYardLine - prevYardLine}y`,
                              },
                            ]
                        ).map((dp, idx) => {
                          const x1 = yardToSvgX(dp.startYard, offenseDirection);
                          const x2 = yardToSvgX(dp.endYard, offenseDirection);
                          const laneY = 46 + (idx % 3) * 15;
                          const col =
                            dp.category === 'TOUCHDOWN'
                              ? '#facc15'
                              : dp.category === 'RUN'
                              ? '#10b981'
                              : dp.category === 'PASS_COMPLETE'
                              ? '#38bdf8'
                              : '#f43f5e';
                          return (
                            <g
                              key={`drv_arrow_${dp.playId}_${idx}`}
                              className="cursor-pointer"
                              onClick={() => {
                                if (livePlayFilm.some((f) => f.id === dp.playId)) {
                                  setInspectedFilmPlayId(dp.playId);
                                } else if (livePlayFilm[0]) {
                                  setInspectedFilmPlayId(livePlayFilm[0].id);
                                }
                              }}
                            >
                              <title>{`Drive Play #${idx + 1}: ${dp.shortLabel} (Click for X's & O's Film)`}</title>
                              <line
                                x1={x1}
                                y1={laneY}
                                x2={x2}
                                y2={laneY}
                                stroke={col}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeDasharray={dp.category === 'PASS_INCOMPLETE' ? '5 4' : 'none'}
                              />
                              <circle
                                cx={x2}
                                cy={laneY}
                                r="4"
                                fill={col}
                                stroke="#060911"
                                strokeWidth="1.2"
                              />
                              <text
                                x={(x1 + x2) / 2}
                                y={laneY - 4}
                                textAnchor="middle"
                                fill="#ffffff"
                                fontSize="8.5"
                                fontFamily="monospace"
                                fontWeight="800"
                              >
                                {dp.shortLabel}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    )}

                    {/* ANIMATED ELEMENT 3: stroke-dashoffset Play Trajectory Path (400ms) */}
                    {traj.visible && (
                      <g
                        key={`traj_seq_${gamecastMatchState.playSeq}`}
                        data-testid="gamecast-play-drive-vector"
                      >
                        {traj.style === 'RUN' ? (
                          <path
                            data-testid="gamecast-ball-vector"
                            data-trajectory-style={traj.style}
                            data-play-type={traj.playType}
                            data-start-yard={traj.startYard}
                            data-end-yard={traj.endYard}
                            data-span-yards={traj.spanYards}
                            pathLength={1}
                            d={`M ${traj.startX} 170 L ${traj.endX} ${runEndY}`}
                            fill="none"
                            stroke={traj.strokeColor}
                            strokeWidth="5.2"
                            strokeLinecap="round"
                            markerEnd={runMarker}
                            className="gamecast-trajectory-draw"
                          />
                        ) : (
                          <>
                            <line
                              x1={traj.startX}
                              y1="170"
                              x2={traj.endX}
                              y2={ballEndY}
                              stroke="#000000"
                              strokeOpacity="0.34"
                              strokeWidth="3.2"
                            />
                            <path
                              data-testid="gamecast-ball-vector"
                              data-trajectory-style={traj.style}
                              data-play-type={traj.playType}
                              data-start-yard={traj.startYard}
                              data-end-yard={traj.endYard}
                              data-span-yards={traj.spanYards}
                              pathLength={traj.isDashed ? undefined : 1}
                              d={`M ${traj.startX} 170 Q ${trajMidX} ${Math.max(
                                28,
                                Math.min(170, ballEndY) - traj.arcLiftPx
                              )} ${traj.endX} ${ballEndY}`}
                              fill="none"
                              stroke={traj.strokeColor}
                              strokeWidth="4.6"
                              strokeDasharray={traj.isDashed ? '8 5' : undefined}
                              strokeLinecap="round"
                              className={
                                traj.isDashed
                                  ? 'gamecast-trajectory-kick-reveal'
                                  : 'gamecast-trajectory-draw'
                              }
                            />
                          </>
                        )}
                        {traj.yardageBadge && (
                          <g transform={`translate(${badgeX}, ${badgeY})`}>
                            <rect
                              x="-46"
                              y="-11"
                              width="92"
                              height="21"
                              rx="5"
                              fill="#060911"
                              fillOpacity="0.94"
                              stroke={traj.strokeColor}
                              strokeWidth="1.6"
                            />
                            <text
                              x="0"
                              y="3"
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="9.5"
                              fontFamily="monospace"
                              fontWeight="900"
                            >
                              {traj.yardageBadge}
                            </text>
                          </g>
                        )}
                      </g>
                    )}

                    {/* ANIMATED ELEMENT 4: GPU-Composited Team Logo Ball Pin */}
                    <g
                      data-testid="gamecast-team-logo-pin"
                      data-poss-abbr={possTeam.abbr}
                      className="gamecast-gpu-glide"
                      style={{ transform: `translate(${pinX}px, ${pinY}px)` }}
                      filter="url(#espn_pin_shadow)"
                    >
                      {/* Outer Pulse Ring + Broadcast Shield Pin */}
                      <circle
                        cx="0"
                        cy="0"
                        r="19"
                        fill={possColor}
                        fillOpacity="0.22"
                        stroke={possColor}
                        strokeWidth="1.4"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="14.5"
                        fill="#060911"
                        stroke={possColor}
                        strokeWidth="2.8"
                      />
                      {/* Direction Arrow Chevron */}
                      <polygon
                        points={
                          offenseDirection === 'LEFT_TO_RIGHT'
                            ? '16,-5 23,0 16,5'
                            : '-16,-5 -23,0 -16,5'
                        }
                        fill="#facc15"
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="900"
                      >
                        {possTeam.abbr}
                      </text>
                    </g>
                  </svg>

                  {/* INLINE INTERACTIVE COIN TOSS OVERLAY */}
                  {!gamecastMatchState.isFinal && gamecastMatchState.matchStage === 'COIN_TOSS' && (
                    <div
                      data-testid="gamecast-coin-toss-overlay"
                      className="absolute inset-x-3 bottom-2.5 bg-[#060911]/92 backdrop-blur-md border border-amber-400/70 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xl"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-black text-amber-400 uppercase tracking-wider">
                          🪙 OFFICIAL PRE-GAME COIN TOSS · {formatCanonicalCalendarLabel(state, true)}
                        </div>
                        <div className="text-xs font-bold text-white">
                          {gamecastMatchState.coinTossWinner === 'USER'
                            ? `${userTeamObj.abbr} won the toss (${gamecastMatchState.coinTossCall})! Receive Q1 kickoff or Defer to 2nd half?`
                            : `Captains at midfield — call Heads or Tails to decide opening kickoff possession:`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {gamecastMatchState.coinTossWinner === 'USER' ? (
                          <>
                            <button
                              type="button"
                              data-testid="gamecast-toss-receive"
                              onClick={() => handleCoinTossDecision('RECEIVE')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                            >
                              Receive Opening Kickoff
                            </button>
                            <button
                              type="button"
                              data-testid="gamecast-toss-defer"
                              onClick={() => handleCoinTossDecision('DEFER')}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                            >
                              Defer to 2nd Half
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              data-testid="gamecast-coin-heads"
                              onClick={() => handleCoinTossCall('HEADS')}
                              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                            >
                              🪙 Call Heads
                            </button>
                            <button
                              type="button"
                              data-testid="gamecast-coin-tails"
                              onClick={() => handleCoinTossCall('TAILS')}
                              className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                            >
                              🪙 Call Tails
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* INLINE KICKOFF RETURN OVERLAY */}
                  {!gamecastMatchState.isFinal && gamecastMatchState.matchStage === 'KICKOFF' && (
                    <div
                      data-testid="gamecast-kickoff-overlay"
                      className="absolute inset-x-3 bottom-2.5 bg-[#060911]/92 backdrop-blur-md border border-emerald-400/70 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xl"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-wider">
                          🏈 SPECIAL TEAMS KICKOFF READY
                        </div>
                        <div className="text-xs font-bold text-white">
                          {kickingTeamAbbr} kicking off to {receivingTeamAbbr} · Return units set across the field
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="gamecast-btn-execute-kickoff"
                        onClick={handleExecuteKickoff}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        🏈 Kick Off &amp; Return
                      </button>
                    </div>
                  )}
                </div>

                {/* ==================================================================== */}
                {/* v7.5.7: ESPN-STYLE "LAST PLAY" & PLAYER PORTRAIT SPOTLIGHT CARD      */}
                {/* ==================================================================== */}
                <div
                  key={`lastplay_${gamecastMatchState.playSeq}`}
                  data-testid="gamecast-last-play-spotlight"
                  className="gamecast-lastplay-enter bg-[#111827] border border-[#1f2b3e] rounded-xl px-3.5 py-2.5 space-y-2 shadow-md"
                  style={{
                    borderLeftWidth: '3px',
                    borderLeftColor: possColor,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono font-black text-amber-300 uppercase tracking-wider shrink-0">
                        LAST PLAY
                      </span>
                      <span
                        data-testid="gamecast-last-play-headline"
                        className="text-xs sm:text-[13px] font-mono font-black text-white uppercase tracking-tight"
                      >
                        {lastPlayHeadline}
                      </span>
                      <span className="text-[10.5px] font-mono text-slate-400 whitespace-nowrap">
                        · {driveSummaryLabel}
                      </span>
                    </div>
                    {livePlayFilm.length > 0 && (
                      <button
                        type="button"
                        data-testid="gamecast-lastplay-film-btn"
                        onClick={() => setInspectedFilmPlayId(livePlayFilm[0].id)}
                        className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-400 border border-amber-400/50 text-amber-300 hover:text-[#060911] font-mono text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        🎬 X&apos;s &amp; O&apos;s Film
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 leading-snug">
                    {localizeBroadcastCrewLine(gamecastMatchState.pbpCall, activeBroadcastCrew)}
                  </p>

                  {/* Compact Player Portrait Stat Chips (Offense + Defense) */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {spotlightChips.map((chip) => (
                      <div
                        key={chip.id}
                        data-testid="gamecast-spotlight-player-chip"
                        className="flex items-center gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2 py-1 min-w-0"
                      >
                        <ComicNoirAvatar
                          personId={chip.id}
                          name={chip.name}
                          roleLabel={chip.pos}
                          entityType="PLAYER"
                          age={chip.age}
                          teamColor={chip.teamColor}
                          teamAbbr={chip.teamAbbr}
                          size="xs"
                          hideBottomStamp
                          className="!w-7 !h-7 !rounded-full shrink-0"
                        />
                        <div className="leading-tight min-w-0">
                          <div className="flex items-center gap-1 text-[10.5px] font-bold text-white whitespace-nowrap">
                            <span
                              className={`text-[9px] font-mono font-black uppercase px-1 rounded ${
                                chip.side === 'OFF'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}
                            >
                              {chip.pos}
                            </span>
                            <span>{chip.name}</span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                            {chip.statLine}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SITUATIONAL 4TH-DOWN & 2-POINT ANALYTICS DECISION PROMPT */}
          {isFourthDownSituation && (
            <div className="bg-amber-950/40 border-2 border-amber-500/70 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-[10px] font-mono font-bold text-amber-300">
                  CRITICAL 4TH-DOWN ANALYTICS PROMPT · {activeDownLabel} @ {activeFieldYardLabel}
                </div>
                <p className="text-xs text-slate-200">
                  Analytics recommends <strong className="text-emerald-400">Go For It (+{(staff31Metrics.tier6Analytics4thDownWinProbPct + 4.2).toFixed(1)}% WP)</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleResolveFourthDownDecision('GO_FOR_IT')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                >
                  Go For It
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveFourthDownDecision('KICK_FG')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer"
                >
                  Kick {Math.max(22, 117 - ballYardLine)}-Yd FG
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveFourthDownDecision('PIN_DEEP_PUNT')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-mono text-xs font-bold cursor-pointer"
                >
                  Punt
                </button>
              </div>
            </div>
          )}

          {/* EXPANDED TACTICAL PLAY-CALLER OVERRIDE CONSOLE (v7.5.3: SIDELINE-ONLY LOCK!) */}
          {playCallerMode === 'TACTICAL_PLAY_CALLER' && (() => {
            const isOnSidelines = ownerVantagePoint === 'SIDELINES';
            const vantageDisplayName =
              ownerVantagePoint === 'PRESS_BOX'
                ? 'Press Box Suite'
                : ownerVantagePoint === 'TUNNEL_LOCKER'
                ? 'Tunnel / Locker Room'
                : "Owner's Luxury Box";
            return (
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2">
              {!isOnSidelines && (
                <div
                  data-testid="gamecast-sideline-playcall-lock-banner"
                  className="px-3 py-2 rounded-lg bg-slate-950/90 border border-amber-500/55 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
                >
                  <span className="text-amber-300 font-bold">
                    🔒 Move to Sidelines (Field Level) to Call Plays · Currently in {vantageDisplayName}
                  </span>
                  {onQuickMoveToSidelines && (
                    <button
                      type="button"
                      data-testid="gamecast-quick-move-sidelines-btn"
                      onClick={onQuickMoveToSidelines}
                      className="px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-[#060911] font-extrabold text-[10.5px] cursor-pointer transition whitespace-nowrap"
                    >
                      Move to Sidelines
                    </button>
                  )}
                </div>
              )}
              {meddlingCount > 0 && lastMeddlingAlert && (
                <div
                  data-testid="gamecast-sideline-meddling-banner"
                  className="px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/55 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-amber-200"
                >
                  <span className="font-bold">
                    ⚠️ SIDELINE MEDDLING ({meddlingCount} Override{meddlingCount === 1 ? '' : 's'})
                  </span>
                  <span className="text-amber-100/90 truncate">{lastMeddlingAlert}</span>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                    Offensive Play-Calls {isOnSidelines ? '(Click to Snap)' : '(Sidelines Only)'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'INSIDE_TRENCH_POWER',
                          title: '1. Trench Power Run',
                          sub: `+${prepBalance.trenchRunBlockPct}% Push · Chews Clock`,
                        },
                        {
                          id: 'WEST_COAST_TIMING_RPO',
                          title: '2. West-Coast RPO',
                          sub: `+${prepBalance.passEfficiencyPct}% Rhythm · WR1`,
                        },
                        {
                          id: 'VERTICAL_PA_DEEP_SHOT',
                          title: '3. PA Deep Shot',
                          sub: 'Explosive 25+ Yd Chunk',
                        },
                        {
                          id: 'SCREEN_MISDIRECTION_COUNTER',
                          title: '4. Screen Counter',
                          sub: `+${staff31Metrics.tier6QcCounterEfficiencyBonusPct}% vs Blitz`,
                        },
                      ] as const
                    ).map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        disabled={!isOnSidelines}
                        data-sideline-locked={!isOnSidelines ? 'true' : 'false'}
                        title={!isOnSidelines ? 'Move to Sidelines (Field Level) to Call Plays' : card.title}
                        data-testid={
                          card.id === 'WEST_COAST_TIMING_RPO'
                            ? 'gamecast-off-west-coast'
                            : `gamecast-off-${card.id.toLowerCase()}`
                        }
                        onClick={() => {
                          if (!isOnSidelines) return;
                          handleExecuteTacticalPlaySnap(card.id, selectedDefPlay, undefined, card.title);
                        }}
                        className={`p-2.5 rounded-lg border text-left transition h-full flex flex-col justify-between ${
                          !isOnSidelines
                            ? 'bg-[#0b101b]/55 border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                            : selectedOffPlay === card.id
                            ? 'bg-emerald-600/20 border-emerald-400 text-white cursor-pointer'
                            : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-emerald-500/50 cursor-pointer'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-white leading-snug">{card.title}</div>
                        <div className="text-[10px] font-mono text-emerald-400 leading-snug mt-1">
                          {card.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono text-sky-400 font-bold uppercase tracking-wider">
                    Defensive Counters {isOnSidelines ? '(Click to Snap)' : '(Sidelines Only)'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'STACK_BOX_RUN_BLITZ',
                          title: '1. Stack Box Blitz',
                          sub: 'Stuffs Inside Run',
                        },
                        {
                          id: 'PRESS_MAN_ISLAND',
                          title: '2. Press-Man Island',
                          sub: `+${prepBalance.pressJamBonusPct}% Perimeter Jam`,
                        },
                        {
                          id: 'TWO_HIGH_COVER34_SHELL',
                          title: '3. Two-High Cover-3/4',
                          sub: 'Caps Deep Shot',
                        },
                        {
                          id: 'ZERO_BLITZ_ALL_OUT',
                          title: '4. Zero-Blitz Heat',
                          sub: 'High Sack Pressure',
                        },
                      ] as const
                    ).map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        disabled={!isOnSidelines}
                        data-sideline-locked={!isOnSidelines ? 'true' : 'false'}
                        title={!isOnSidelines ? 'Move to Sidelines (Field Level) to Call Plays' : card.title}
                        data-testid={
                          card.id === 'TWO_HIGH_COVER34_SHELL'
                            ? 'gamecast-def-two-high'
                            : `gamecast-def-${card.id.toLowerCase()}`
                        }
                        onClick={() => {
                          if (!isOnSidelines) return;
                          handleExecuteTacticalPlaySnap(selectedOffPlay, card.id, undefined, card.title);
                        }}
                        className={`p-2.5 rounded-lg border text-left transition h-full flex flex-col justify-between ${
                          !isOnSidelines
                            ? 'bg-[#0b101b]/55 border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                            : selectedDefPlay === card.id
                            ? 'bg-sky-600/20 border-sky-400 text-white cursor-pointer'
                            : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-sky-500/50 cursor-pointer'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-white leading-snug">{card.title}</div>
                        <div className="text-[10px] font-mono text-sky-400 leading-snug mt-1">
                          {card.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            );
          })()}

          {/* LIVE SIDELINE TACTICAL ADJUSTMENT BUTTONS (v7.5.6: LOCKED TO SIDELINES ONLY) */}
          {(() => {
            const isOnSidelinesForRx = ownerVantagePoint === 'SIDELINES';
            return (
              <div
                data-testid="gamecast-sideline-reactions-bar"
                data-sideline-locked={!isOnSidelinesForRx ? 'true' : 'false'}
                className="grid grid-cols-2 xl:grid-cols-4 gap-2"
              >
                {reactions.map((rx) => {
                  const isSel = activeReaction === rx.id;
                  return (
                    <button
                      key={rx.id}
                      type="button"
                      data-testid={`gamecast-tactical-rx-${rx.id.toLowerCase()}`}
                      disabled={!isOnSidelinesForRx}
                      aria-disabled={!isOnSidelinesForRx ? 'true' : undefined}
                      data-sideline-locked={!isOnSidelinesForRx ? 'true' : 'false'}
                      title={
                        !isOnSidelinesForRx
                          ? 'Move to Sidelines (Field Level) to Adjust Tactics'
                          : rx.label
                      }
                      onClick={() => {
                        if (!isOnSidelinesForRx) return;
                        onSelectSidelineReaction(rx.id);
                        handleExecuteTacticalPlaySnap(selectedOffPlay, selectedDefPlay, rx.id);
                      }}
                      className={`px-3 py-2 rounded-lg border text-left transition h-full flex flex-col justify-between ${
                        !isOnSidelinesForRx
                          ? 'bg-[#0b101b]/55 border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                          : isSel
                          ? 'bg-emerald-600/20 border-emerald-400 text-white cursor-pointer'
                          : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-white leading-snug">
                        {!isOnSidelinesForRx ? '🔒 ' : ''}
                        {rx.label}
                      </div>
                      <div className="text-[10px] font-mono text-emerald-400 leading-snug mt-1">
                        {isOnSidelinesForRx ? rx.effect : 'Sidelines Only'}
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* v7.4.4 BIG-SCREEN LEFT LOWER DOCK: LIVE BOX SCORE & LEADERS + COMPACT BOTTOMLINE */}
          <div
            data-testid="gamecast-live-box-score"
            className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-[#1f2b3e] pb-1.5">
              <span className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-wider">
                📊 LIVE BOX SCORE &amp; LEADERS · {formatCanonicalCalendarLabel(state, true)}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Win Prob: <strong className="text-emerald-400">{homeTeam.abbr} {momentumHomePct}%</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
              {/* Left 5 cols: Quarter Linescore + Win Prob Bar + Team Stats */}
              <div className="md:col-span-5 space-y-2 min-w-0">
                <table className="w-full text-center font-mono text-[11px] tabular-nums">
                  <thead>
                    <tr className="text-slate-400 border-b border-[#1f2b3e] text-[10px]">
                      <th className="py-1 text-left">TEAM</th>
                      <th>Q1</th>
                      <th>Q2</th>
                      <th>Q3</th>
                      <th>Q4</th>
                      {gamecastMatchState.wentOT && <th>OT</th>}
                      <th className="text-right">T</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2b3e]">
                    <tr>
                      <td className="py-1 text-left font-bold text-white flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: awayTeam.color || '#38bdf8' }}
                        />
                        {awayTeam.abbr}
                      </td>
                      <td className="py-1 text-slate-300">{liveAwayQ[0]}</td>
                      <td className="py-1 text-slate-300">{liveAwayQ[1]}</td>
                      <td className="py-1 text-slate-300">{liveAwayQ[2]}</td>
                      <td className="py-1 text-slate-300">{liveAwayQ[3]}</td>
                      {gamecastMatchState.wentOT && <td className="py-1 text-amber-300">{liveAwayQ[4]}</td>}
                      <td className="py-1 text-right font-black text-white">{liveAwayScore}</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-left font-bold text-white flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: homeTeam.color || '#10b981' }}
                        />
                        {homeTeam.abbr}
                      </td>
                      <td className="py-1 text-slate-300">{liveHomeQ[0]}</td>
                      <td className="py-1 text-slate-300">{liveHomeQ[1]}</td>
                      <td className="py-1 text-slate-300">{liveHomeQ[2]}</td>
                      <td className="py-1 text-slate-300">{liveHomeQ[3]}</td>
                      {gamecastMatchState.wentOT && <td className="py-1 text-amber-300">{liveHomeQ[4]}</td>}
                      <td className="py-1 text-right font-black text-emerald-400">{liveHomeScore}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="w-full h-2 bg-[#060911] rounded-full overflow-hidden flex border border-[#1f2b3e]">
                  <div
                    style={{ width: `${100 - momentumHomePct}%`, backgroundColor: awayTeam.color || '#38bdf8' }}
                    className="h-full transition-all duration-300"
                  />
                  <div
                    style={{ width: `${momentumHomePct}%`, backgroundColor: homeTeam.color || '#10b981' }}
                    className="h-full transition-all duration-300"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px] tabular-nums bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2">
                  <div>
                    <div className="text-slate-500">TOTAL YDS</div>
                    <div data-testid="gamecast-live-total-yds" className="text-white font-bold mt-0.5">
                      {liveAwayTotalYds} - {liveHomeTotalYds}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">PASS / RUSH</div>
                    <div className="text-slate-200 font-bold mt-0.5">
                      {liveAwayPassYds}/{liveAwayRushYds} · {liveHomePassYds}/{liveHomeRushYds}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">TURNOVERS</div>
                    <div className="text-amber-400 font-bold mt-0.5">
                      {liveAwayTO} - {liveHomeTO}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 7 cols: Both Clubs' Live Stat Leaders Side-by-Side */}
              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] font-mono tabular-nums min-w-0">
                <div className="space-y-1 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 min-w-0">
                  <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400 uppercase">
                    <span>{userTeamObj.abbr} Live Leaders</span>
                    <span className="text-slate-400">1st: {gamecastMatchState.userFirstDowns}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-white truncate">QB {starQb?.name || 'QB1'}</span>
                    <span className="text-emerald-300 shrink-0">
                      {gamecastMatchState.userStats.qbComp}/{gamecastMatchState.userStats.qbAtt} · {gamecastMatchState.userStats.qbYds}y · {gamecastMatchState.userStats.qbTd}TD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-white truncate">RB {starRb?.name || 'RB1'}</span>
                    <span className="text-sky-300 shrink-0">
                      {gamecastMatchState.userStats.rbCar}c · {gamecastMatchState.userStats.rbYds}y · {gamecastMatchState.userStats.rbTd}TD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-white truncate">WR1 {starWr?.name || 'WR1'}</span>
                    <span className="text-amber-300 shrink-0">
                      {gamecastMatchState.userStats.wr1Rec}r · {gamecastMatchState.userStats.wr1Yds}y · {gamecastMatchState.userStats.wr1Td}TD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-slate-300">
                    <span className="truncate">TE {starTe?.name || 'TE1'}</span>
                    <span className="shrink-0">
                      {gamecastMatchState.userStats.teRec}r · {gamecastMatchState.userStats.teYds}y
                    </span>
                  </div>
                </div>

                <div className="space-y-1 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2 min-w-0">
                  <div className="flex items-center justify-between text-[10px] font-bold text-cyan-400 uppercase">
                    <span>{oppTeamObj.abbr} Live Leaders</span>
                    <span className="text-slate-400">1st: {gamecastMatchState.oppFirstDowns}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-slate-200">
                    <span data-testid="gamecast-opp-leader-qb" className="truncate">
                      QB {oppQb.name}
                    </span>
                    <span className="text-cyan-300 shrink-0">
                      {gamecastMatchState.oppStats.qbComp}/{gamecastMatchState.oppStats.qbAtt} · {gamecastMatchState.oppStats.qbYds}y · {gamecastMatchState.oppStats.qbTd}TD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-slate-200">
                    <span data-testid="gamecast-opp-leader-rb" className="truncate">
                      RB {oppRb.name}
                    </span>
                    <span className="text-sky-300 shrink-0">
                      {gamecastMatchState.oppStats.rbCar}c · {gamecastMatchState.oppStats.rbYds}y · {gamecastMatchState.oppStats.rbTd}TD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-slate-200">
                    <span data-testid="gamecast-opp-leader-wr1" className="truncate">
                      WR1 {oppWr1.name}
                    </span>
                    <span className="text-amber-300 shrink-0">
                      {gamecastMatchState.oppStats.wr1Rec}r · {gamecastMatchState.oppStats.wr1Yds}y · {gamecastMatchState.oppStats.wr1Td}TD
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* COMPACT BOTTOMLINE · AROUND THE LEAGUE TICKER */}
          <div
            data-testid="gamecast-around-the-league-wire"
            data-bottomline-ticker="true"
            className="bg-[#111827] border border-cyan-500/35 rounded-xl p-2.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-1.5">
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 font-mono text-[10px] font-black uppercase tracking-wider">
                📡 BOTTOMLINE · {state.phase === 'Playoffs' ? 'PLAYOFF WIRE' : 'AROUND THE LEAGUE'}
              </span>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                {aroundLeagueGames.length} {aroundLeagueGames.length === 1 ? 'Game' : 'Games'}
              </span>
            </div>
            {aroundLeagueGames.length === 0 ? (
              <div className="text-[11px] font-mono text-slate-400 leading-snug">
                Primetime standalone spotlight — all eyes on {awayTeam.abbr} {liveAwayScore} @ {homeTeam.abbr} {liveHomeScore}.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[120px] overflow-y-auto pr-0.5 font-mono text-[10px] tabular-nums">
                {aroundLeagueGames.map((lg) => (
                  <div
                    key={lg.id}
                    className="px-2 py-1.5 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between gap-1 min-w-0"
                  >
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-slate-300 font-bold">{lg.awayAbbr}</span>
                      <span className={lg.awayScore >= lg.homeScore ? 'text-white font-black' : 'text-slate-400'}>
                        {lg.awayScore}
                      </span>
                      <span className="text-slate-600">-</span>
                      <span className="text-slate-300 font-bold">{lg.homeAbbr}</span>
                      <span className={lg.homeScore >= lg.awayScore ? 'text-white font-black' : 'text-slate-400'}>
                        {lg.homeScore}
                      </span>
                    </div>
                    <span className={`text-[9px] font-bold shrink-0 ${lg.status === 'FINAL' ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {lg.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ==================================================================== */}
        {/* RIGHT RAIL (4 COLS · v7.4.4): TALL SCROLLABLE BROADCAST PLAY-BY-PLAY */}
        {/* ==================================================================== */}
        <div
          data-testid="gamecast-cbs-right-rail"
          className="lg:col-span-4 space-y-2.5 min-w-0"
        >
          <div
            data-testid="gamecast-commentary-feed"
            data-feed-count={commentaryHistory.length + 1}
            data-play-seq={gamecastMatchState.playSeq}
            data-network-brand={activeNetworkBrand.id}
            data-network-color={activeNetworkBrand.accentHex}
            style={{
              borderWidth: '1.5px',
              borderStyle: 'solid',
              borderColor: activeNetworkBrand.borderHex,
              boxShadow: `0 0 22px -10px ${activeNetworkBrand.glowRgba}`,
            }}
            className="relative overflow-hidden bg-[#111827] rounded-xl p-3 pt-3.5 space-y-2.5 flex flex-col"
          >
            {/* Subtle Network Top-Edge Accent Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px]"
              style={{
                background: `linear-gradient(90deg, ${activeNetworkBrand.accentHex}, ${activeNetworkBrand.borderHex} 65%, transparent)`,
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#1f2b3e] pb-2 text-[10px] font-mono">
              <div
                data-testid="gamecast-network-brand-header"
                className="flex items-center gap-1.5 min-w-0"
              >
                <BroadcastNetworkLogoSvg networkId={activeNetworkBrand.id} size={20} />
                <span
                  className={`font-black uppercase tracking-wide whitespace-nowrap ${activeNetworkBrand.textClass}`}
                >
                  {activeNetworkBrand.shortName} · LIVE
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="gamecast-toggle-drive-overlay-btn"
                  onClick={() => setShowDriveOverlay((v) => !v)}
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-bold transition cursor-pointer whitespace-nowrap ${
                    showDriveOverlay
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Drive: {showDriveOverlay ? 'ON' : 'OFF'}
                </button>
                {livePlayFilm.length > 0 && (
                  <button
                    type="button"
                    data-testid="gamecast-open-film-btn"
                    onClick={() => setInspectedFilmPlayId(livePlayFilm[0].id)}
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500 border border-amber-400/50 text-amber-300 hover:text-slate-950 text-[9px] font-black transition cursor-pointer whitespace-nowrap"
                  >
                    🎬 Xs &amp; Os Film
                  </button>
                )}
              </div>
            </div>

            {/* Featured Active Broadcast Booth Call with Network-Matched Commentator SVG Portraits */}
            <div
              data-testid="gamecast-broadcast-booth-card"
              data-broadcast-crew={activeBroadcastCrew.networkKey}
              data-network-brand={activeNetworkBrand.id}
              style={{ borderColor: activeNetworkBrand.softBorderHex }}
              className="rounded-lg bg-[#0b101b] border p-2.5 space-y-2"
            >
              <div
                data-testid="gamecast-booth-portraits"
                data-broadcast-crew={activeBroadcastCrew.networkKey}
                className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#1f2b3e]"
              >
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  {[
                    activeBroadcastCrew.pxp,
                    activeBroadcastCrew.analyst,
                    activeBroadcastCrew.sideline,
                  ].map((v) => (
                    <div
                      key={v.id}
                      data-testid={`booth-avatar-${v.id}`}
                      className="flex items-center gap-1.5 bg-[#111827] border border-[#1f2b3e] rounded-md px-1.5 py-0.5"
                    >
                      <ComicNoirAvatar
                        personId={v.id}
                        name={v.name}
                        roleLabel={v.role}
                        entityType="MEDIA_PERSONALITY"
                        age={v.age}
                        gender={v.gender}
                        size="xs"
                        hideBottomStamp
                        className="!w-6 !h-6 !rounded-full shrink-0"
                      />
                      <div className="leading-tight">
                        <div className="text-[10px] font-bold text-white whitespace-nowrap">
                          {v.name.replace('Coach ', '')}
                        </div>
                        <div className="text-[8.5px] font-mono text-amber-300/90 uppercase">
                          {v.role}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                  WR1 Tgts: <strong>{gamecastMatchState.divaWrTargets}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (livePlayFilm[0]) setInspectedFilmPlayId(livePlayFilm[0].id);
                }}
                className={`flex items-start gap-2 text-left w-full text-xs text-white font-semibold leading-snug ${
                  livePlayFilm.length > 0 ? 'hover:text-amber-200 cursor-pointer' : ''
                }`}
                title={livePlayFilm.length > 0 ? 'Click to open Xs-and-Os Chalkboard Film Room' : undefined}
              >
                <span data-testid="pbp-inline-avatar" className="shrink-0 mt-0.5">
                  <ComicNoirAvatar
                    personId={activeBroadcastCrew.pxp.id}
                    name={activeBroadcastCrew.pxp.name}
                    roleLabel={activeBroadcastCrew.pxp.role}
                    entityType="MEDIA_PERSONALITY"
                    age={activeBroadcastCrew.pxp.age}
                    gender={activeBroadcastCrew.pxp.gender}
                    size="xs"
                    hideBottomStamp
                    className="!w-5 !h-5 !rounded-full shrink-0"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  {localizeBroadcastCrewLine(gamecastMatchState.pbpCall, activeBroadcastCrew)}
                </span>
              </button>
              <div className="flex items-start gap-2 text-[11px] font-mono text-sky-300 leading-snug">
                <span data-testid="pbp-inline-avatar" className="shrink-0 mt-0.5">
                  <ComicNoirAvatar
                    personId={activeBroadcastCrew.analyst.id}
                    name={activeBroadcastCrew.analyst.name}
                    roleLabel={activeBroadcastCrew.analyst.role}
                    entityType="MEDIA_PERSONALITY"
                    age={activeBroadcastCrew.analyst.age}
                    gender={activeBroadcastCrew.analyst.gender}
                    size="xs"
                    hideBottomStamp
                    className="!w-5 !h-5 !rounded-full shrink-0"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  {localizeBroadcastCrewLine(
                    livePlayFilm[0]?.analystNote || gamecastMatchState.colorAnalystCall,
                    activeBroadcastCrew
                  )}
                </span>
              </div>
              {gamecastMatchState.sidelineReporterCall && (
                <div className="flex items-start gap-2 text-[10.5px] font-mono text-amber-200/85 leading-snug">
                  <span data-testid="pbp-inline-avatar" className="shrink-0 mt-0.5">
                    <ComicNoirAvatar
                      personId={activeBroadcastCrew.sideline.id}
                      name={activeBroadcastCrew.sideline.name}
                      roleLabel={activeBroadcastCrew.sideline.role}
                      entityType="MEDIA_PERSONALITY"
                      age={activeBroadcastCrew.sideline.age}
                      gender={activeBroadcastCrew.sideline.gender}
                      size="xs"
                      hideBottomStamp
                      className="!w-5 !h-5 !rounded-full shrink-0"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    {localizeBroadcastCrewLine(
                      gamecastMatchState.sidelineReporterCall,
                      activeBroadcastCrew
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Tall Scrollable Play-by-Play History (10+ Clickable Plays Visible) */}
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-0.5">
              <span className="uppercase tracking-wider font-bold">
                Live Play Feed ({commentaryHistory.length})
              </span>
              <span className="text-[9.5px] text-amber-300/90">Click any play for X&apos;s &amp; O&apos;s</span>
            </div>
            <div
              data-testid="gamecast-tall-pbp-scroll"
              className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1 font-mono text-[10.5px] text-slate-300/95"
            >
              {commentaryHistory.map((item, idx) => {
                const matchedFilm = livePlayFilm[idx] || livePlayFilm[0] || null;
                const isVipNote = item.startsWith('[VIP Suite');
                const localizedLine = localizeBroadcastCrewLine(item, activeBroadcastCrew);
                const speakerMember =
                  /Sideline|Brooke Mercer|Lisa Salters|Melissa Starkman|Kaylee Lane/i.test(localizedLine)
                    ? activeBroadcastCrew.sideline
                    : /Analyst|Color|Troy Sterling|Troy Aikland|Cris Collingsworth|Kirk Cole/i.test(localizedLine)
                    ? activeBroadcastCrew.analyst
                    : activeBroadcastCrew.pxp;
                return (
                  <button
                    type="button"
                    key={`${idx}_${item.slice(0, 28)}`}
                    data-testid={`gamecast-commentary-line-${idx}`}
                    onClick={() => {
                      if (matchedFilm) setInspectedFilmPlayId(matchedFilm.id);
                    }}
                    className={`flex items-start gap-2 w-full text-left px-2.5 py-1.5 rounded-lg border leading-snug transition cursor-pointer ${
                      idx === 0 ? 'gamecast-feed-item-enter ' : ''
                    }${
                      isVipNote
                        ? 'bg-amber-950/30 border-amber-500/40 text-amber-200 hover:border-amber-400 font-semibold'
                        : idx === 0
                        ? 'bg-emerald-950/25 border-emerald-500/35 text-white hover:border-amber-400/60'
                        : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                    }`}
                    title={matchedFilm ? 'Click to open Xs-and-Os Play Chalkboard & Replay' : undefined}
                  >
                    {!isVipNote && (
                      <span data-testid="pbp-inline-avatar" className="shrink-0 mt-0.5">
                        <ComicNoirAvatar
                          personId={speakerMember.id}
                          name={speakerMember.name}
                          roleLabel={speakerMember.role}
                          entityType="MEDIA_PERSONALITY"
                          age={speakerMember.age}
                          gender={speakerMember.gender}
                          size="xs"
                          hideBottomStamp
                          className="!w-5 !h-5 !rounded-full shrink-0"
                        />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">{localizedLine}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* BROADCAST FILM ROOM: CLICKABLE XS-AND-OS PLAY CHALKBOARD & REPLAY MODAL */}
      {inspectedFilmPlayId && livePlayFilm.length > 0 && (
        <PlayChalkboardModal
          plays={[...livePlayFilm].reverse()}
          activePlayId={inspectedFilmPlayId}
          broadcastCrew={activeBroadcastCrew}
          onSelectPlayId={(id) => setInspectedFilmPlayId(id)}
          onClose={() => setInspectedFilmPlayId(null)}
        />
      )}
    </div>
  );
};

function clampWinProb(n: number) {
  return Math.max(8, Math.min(96, Math.round(n)));
}

// ============================================================================
// 5. PRESS CONFERENCE PODIUM DELEGATION, 6 MOODS & PLAYER INTERVIEW GATEKEEPER
// ============================================================================

interface PressConferencePodiumAndMediaGatekeeperPanelProps {
  state: LeagueState;
  hideInnerBanner?: boolean;
  onSelectPodiumSpeaker: (speaker: PodiumSpeakerId) => void;
  onSelectPodiumMood: (mood: PressConferenceMoodId) => void;
  onConductPressConference: () => void;
  onResolvePlayerMediaInterview: (
    requestId: string,
    decision: 'APPROVE_UNFILTERED' | 'APPROVE_PR_HANDLER' | 'DECLINE_BLACKOUT'
  ) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const PressConferencePodiumAndMediaGatekeeperPanel: React.FC<
  PressConferencePodiumAndMediaGatekeeperPanelProps
> = ({
  state,
  hideInnerBanner = false,
  onSelectPodiumSpeaker,
  onSelectPodiumMood,
  onConductPressConference,
  onResolvePlayerMediaInterview,
  onOpenRpgModal,
}) => {
  const pc = state.pressConference || {
    week: state.week,
    speaker: 'HC' as PodiumSpeakerId,
    mood: 'CALM_FOCUSED' as PressConferenceMoodId,
    questionPrompt: `"How are ownership, the front office, and the coaching staff handling expectations this week?"`,
    completedThisWeek: false,
    lastTranscriptSummary: 'Select speaker and mood to conduct press conference.',
  };
  const requests = state.playerMediaRequests || [];
  const approval = state.fiveWayApproval || buildInitialFiveWayApproval();
  const liveFanPulse = Math.min(100, Math.max(0, Math.round(state.fanMorale ?? approval.fanPulse ?? 76)));
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const ownerDisplayName = state.ownerProfile?.ownerName || userTeam?.ownerName || 'Managing Partner';
  const hc = state.staff.find((s) => s.id === 'hc') || state.staff[0];
  const gm = state.staff.find((s) => s.id === 'gm') || state.staff[0];
  const rawCeoName = state.cSuite?.ceo?.name || 'Victoria Sterling';
  const ceoCapRating = state.cSuite?.ceo?.capitalMarketsRating || 91;
  const rawPresName = state.cSuite?.president?.name || 'Julian Vance';
  const presSponsorRating = state.cSuite?.president?.corporatePartnerships || 90;

  const ceoVacant = isStaffSeatNameVacant(rawCeoName);
  const presVacant = isStaffSeatNameVacant(rawPresName);
  const gmVacant = isStaffSeatNameVacant(gm?.name);
  const hcVacant = isStaffSeatNameVacant(hc?.name);

  const isSelectedSpeakerVacant =
    (pc.speaker === 'CEO' && ceoVacant) ||
    (pc.speaker === 'PRESIDENT' && presVacant) ||
    (pc.speaker === 'GM' && gmVacant) ||
    (pc.speaker === 'HC' && hcVacant);
  const effectiveSpeaker: PodiumSpeakerId = isSelectedSpeakerVacant ? 'OWNER' : pc.speaker;

  const speakers: {
    id: PodiumSpeakerId;
    title: string;
    subtitle: string;
    effect: string;
    isVacant?: boolean;
  }[] = [
    {
      id: 'OWNER',
      title: `1. Take the Podium Yourself (Owner ${ownerDisplayName})`,
      subtitle: 'Managing Partner & Chairman',
      effect:
        'Directly shifts Fan Pulse, Sponsor Confidence & City Council approval; shields HC from Hot-Seat heat after losses (-5 HC Autonomy if hogging spotlight after wins)',
      isVacant: false,
    },
    {
      id: 'CEO',
      title: ceoVacant
        ? '2. CEO Seat Currently Vacant'
        : `2. Delegate to CEO (${rawCeoName})`,
      subtitle: ceoVacant
        ? '🚨 Hire CEO in Staff Free Agency to Unlock'
        : `C-Suite Capital & Boardroom (${ceoCapRating} Cap Mkts)`,
      effect:
        'C-SUITE PR SHIELD: Handles corporate, relocation & Sponsor Boycott PR crises — shields Head Coach from distractions & cuts corporate sponsor pullout penalties by 50%!',
      isVacant: ceoVacant,
    },
    {
      id: 'PRESIDENT',
      title: presVacant
        ? '3. Team President Seat Currently Vacant'
        : `3. Delegate to Team President (${rawPresName})`,
      subtitle: presVacant
        ? '🚨 Hire President in Staff Free Agency to Unlock'
        : `C-Suite Stadium & Sponsors (${presSponsorRating} Partnerships)`,
      effect:
        'C-SUITE PR SHIELD: Handles ticket pricing, stadium turf, City Hall & Sponsor Boycott PR — shields Head Coach from distractions & cuts sponsor pullout penalties by 50%!',
      isVacant: presVacant,
    },
    {
      id: 'GM',
      title: gmVacant
        ? '4. General Manager Seat Currently Vacant'
        : `4. Delegate to General Manager (${gm.name})`,
      subtitle: gmVacant
        ? '🚨 Hire GM in Staff Free Agency to Unlock'
        : `Front Office Architect (${gm.rating} OVR)`,
      effect:
        'Ideal for contract holdout, salary cap, trade deadline, or draft questions (+8 Front-Office Alignment & Cap Credibility)',
      isVacant: gmVacant,
    },
    {
      id: 'HC',
      title: hcVacant
        ? '5. Head Coach Seat Currently Vacant'
        : `5. Delegate to Head Coach (${hc.name})`,
      subtitle: hcVacant
        ? '🚨 Hire Head Coach in Staff Free Agency to Unlock'
        : `Field General (${hc.rating} OVR)`,
      effect:
        'Ideal for game-plan and locker-room culture focus (+6 Coach Relationship & Team Discipline)',
      isVacant: hcVacant,
    },
  ];

  const syncedBeatQuestion = buildStageSyncedBeatCorpsQuestion(state);

  return (
    <div
      data-testid="press-podium-gatekeeper-panel"
      className="bg-[#111827] border border-slate-800/80 rounded-xl overflow-hidden"
    >
      {!hideInnerBanner && (
        <>
          <SceneArtBanner
            sceneId="pressConference"
            heightClass="h-32 sm:h-40"
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
            className="rounded-none border-x-0 border-t-0"
          >
            <div className="flex flex-wrap items-end justify-between gap-2 w-full">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
                  Live Press Conference Podium · {formatCanonicalCalendarLabel(state, true)} Media Corps
                </div>
                <div className="text-base sm:text-lg font-extrabold text-white drop-shadow">
                  {userTeam?.city} {userTeam?.name} Broadcast Briefing
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono text-emerald-300 font-bold backdrop-blur-sm">
                Media {approval.mediaApproval}% · Fan Pulse {liveFanPulse}%
              </span>
            </div>
          </SceneArtBanner>

          <div className="p-4 bg-[#0b101b] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold uppercase">
                  EXECUTIVE PODIUM DELEGATION &amp; MEDIA GATEKEEPER
                </span>
                <span className="text-xs font-mono text-emerald-400">
                  Media Approval: {approval.mediaApproval}% · Fan Pulse: {liveFanPulse}%
                </span>
              </div>
              <h4 className="text-base font-bold text-white mt-1">
                Press Conference Podium
              </h4>
            </div>
          </div>
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#1f2b3e]">
        {/* Left 7 Cols: Podium Speaker Delegation & 6 Moods */}
        <div className="lg:col-span-7 p-4 space-y-4">
          <div>
            <div className="text-xs font-mono font-bold text-slate-300 uppercase mb-2">
              Step 1 · Select Who Steps Up to the Press Conference Microphone (5-Tier Executive &amp; Coaching Podium):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {speakers.map((sp) => {
                const active = effectiveSpeaker === sp.id;
                const isCSuite = sp.id === 'CEO' || sp.id === 'PRESIDENT';
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={sp.isVacant}
                    data-testid={`podium-speaker-${sp.id}`}
                    onClick={() => !sp.isVacant && onSelectPodiumSpeaker(sp.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      sp.isVacant
                        ? 'bg-[#0b101b]/50 border-rose-500/30 opacity-60 cursor-not-allowed'
                        : active
                        ? isCSuite
                          ? 'bg-amber-500/20 border-amber-400 shadow cursor-pointer'
                          : 'bg-emerald-600/20 border-emerald-500 shadow cursor-pointer'
                        : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600 cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">
                      {sp.title}
                    </div>
                    <div
                      className={`text-[10px] font-mono mt-0.5 ${
                        sp.isVacant
                          ? 'text-rose-400'
                          : isCSuite
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {sp.subtitle}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                      {sp.effect}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-mono font-bold text-slate-300 uppercase mb-2">
              Step 2 · Select Press Conference Mood (6 Authentic Tones):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {PODIUM_MOOD_CATALOG.map((m) => {
                const active = pc.mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`podium-mood-${m.id}`}
                    onClick={() => onSelectPodiumMood(m.id)}
                    className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{m.label}</div>
                    <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                      {m.effectBadge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Stage-Synced Beat Writer Prompt & Podium Action Button */}
          <div
            id="media-podium-briefing-card"
            data-testid="podium-beat-corps-question"
            data-stage-sync={syncedBeatQuestion.stageKey}
            data-notification-highlight={!pc.completedThisWeek ? 'true' : undefined}
            className={`bg-[#0b101b] rounded-xl p-3.5 space-y-2.5 transition ${
              !pc.completedThisWeek
                ? 'border border-amber-400/70 ring-2 ring-amber-400/90 shadow-lg shadow-amber-500/15'
                : 'border border-[#1f2b3e]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-amber-300 font-bold flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 shrink-0" />
                {syncedBeatQuestion.headerLabel}:
              </span>
              <div className="flex items-center gap-2">
                {!pc.completedThisWeek && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-amber-300 font-mono text-[10px] font-bold animate-pulse">
                    🔔 ACTION NEEDED
                  </span>
                )}
                <span className="text-[11px] font-mono text-slate-400">
                  Speaker:{' '}
                  <strong className="text-white">
                    {effectiveSpeaker === 'OWNER'
                      ? `Owner ${ownerDisplayName}`
                      : effectiveSpeaker}
                  </strong>{' '}
                  · Mood:{' '}
                  <strong className="text-emerald-400">
                    {PODIUM_MOOD_CATALOG.find((m) => m.id === pc.mood)?.label}
                  </strong>
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-200 italic">{syncedBeatQuestion.questionPrompt}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1f2b3e]">
              <span className="text-[11px] font-mono text-emerald-400">
                {pc.lastTranscriptSummary}
              </span>
              <button
                type="button"
                data-testid="podium-deliver-briefing-btn"
                onClick={onConductPressConference}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs inline-flex items-center gap-1.5 shadow cursor-pointer shrink-0"
              >
                <Mic className="w-3.5 h-3.5" />
                {pc.completedThisWeek
                  ? 'Hold Follow-Up Press Briefing'
                  : 'Step to Podium & Deliver Briefing'}
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Weekly Player Media Interview Gatekeeper */}
        <div
          id="media-podium-interviews-card"
          data-notification-highlight={requests.some((r) => !r.resolved) ? 'true' : undefined}
          className={`lg:col-span-5 p-4 space-y-3 transition ${
            requests.some((r) => !r.resolved)
              ? 'ring-2 ring-inset ring-amber-400/90 bg-amber-500/[0.04] shadow-lg shadow-amber-500/15'
              : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-sky-400" />
              Weekly Player Media Interview Requests ({requests.length})
            </span>
            {requests.some((r) => !r.resolved) ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/70 text-amber-300 font-mono text-[10px] font-bold animate-pulse">
                🔔 ACTION NEEDED ({requests.filter((r) => !r.resolved).length})
              </span>
            ) : (
              <span className="text-[11px] font-mono text-slate-400">
                Approve · PR Handler · Blackout
              </span>
            )}
          </div>

          <div className="space-y-3">
            {requests.map((req, idx) => {
              const syncedTopic = buildStageSyncedPlayerInterviewTopics(state, idx, {
                name: req.playerName,
                pos: req.playerPos,
              });
              return (
                <div
                  key={req.id}
                  data-testid={`player-interview-request-${idx}`}
                  data-notification-highlight={!req.resolved ? 'true' : undefined}
                  className={`bg-[#0b101b] rounded-xl p-3.5 space-y-2.5 transition ${
                    !req.resolved
                      ? 'border border-amber-400/70 ring-1 ring-amber-400/50'
                      : 'border border-[#1f2b3e]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                        <span className="text-emerald-400 font-mono">
                          {req.playerPos}
                        </span>
                        <span>{req.playerName}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                          {req.archetype} ({req.egoVolatility} Ego)
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-sky-400 mt-0.5">
                        Outlet: {req.outletName} · Topic: {syncedTopic.topicHeadline}
                      </div>
                    </div>
                    {onOpenRpgModal && (
                      <button
                        type="button"
                        data-testid={`interview-talk-rpg-${idx}`}
                        onClick={() =>
                          onOpenRpgModal({
                            entityType: 'PLAYER',
                            entityId: req.playerId,
                            contextPayload: {
                              openRpgTab: true,
                              playerName: req.playerName,
                              playerPos: req.playerPos,
                            },
                            meetingContext: {
                              sourceKind: 'MEDIA_INTERVIEW',
                              sourceId: req.id,
                              mediaOutlet: req.outletName,
                              mediaTopic: syncedTopic.topicHeadline,
                              headline: syncedTopic.topicHeadline,
                              summary: syncedTopic.quotePreview,
                              targetUnitOrPlayer: `${req.playerPos} ${req.playerName}`,
                            },
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-500 text-slate-300 hover:text-[#060911] font-mono text-[10px] font-bold transition shrink-0 cursor-pointer"
                      >
                        Talk RPG
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 italic bg-[#111827] p-2.5 rounded-lg border border-[#1f2b3e]">
                    {syncedTopic.quotePreview}
                  </p>

                  {req.resolved ? (
                    <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-[11px] font-mono text-emerald-300">
                      ✓ {req.outcomeSummary}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        data-testid={`interview-approve-${idx}`}
                        onClick={() =>
                          onResolvePlayerMediaInterview(
                            req.id,
                            'APPROVE_UNFILTERED'
                          )
                        }
                        className="p-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-bold">
                          1. Approve Unfiltered
                        </div>
                        <div className="text-[9px] font-mono opacity-90">
                          +8% Media · +10 Morale (Ego Risk)
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid={`interview-chaperone-${idx}`}
                        onClick={() =>
                          onResolvePlayerMediaInterview(
                            req.id,
                            'APPROVE_PR_HANDLER'
                          )
                        }
                        className="p-2 rounded-lg bg-sky-600/20 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/40 text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-bold">
                          2. PR Chaperone
                        </div>
                        <div className="text-[9px] font-mono opacity-90">
                          +4% Media · Zero Scandal Risk
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid={`interview-blackout-${idx}`}
                        onClick={() =>
                          onResolvePlayerMediaInterview(req.id, 'DECLINE_BLACKOUT')
                        }
                        className="p-2 rounded-lg bg-rose-600/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 text-left transition cursor-pointer"
                      >
                      <div className="text-[11px] font-bold">
                        3. Media Blackout
                      </div>
                      <div className="text-[9px] font-mono opacity-90">
                        +3% Practice Focus · -10% Media
                      </div>
                    </button>
                  </div>
                )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. CAREER START POINT SELECTOR (FEBRUARY OFFSEASON vs. AUGUST PRESEASON)
// ============================================================================

interface CareerStartPointSelectorCardsProps {
  selectedMode: CareerStartModeId;
  onSelectMode: (mode: CareerStartModeId) => void;
}

export const CareerStartPointSelectorCards: React.FC<
  CareerStartPointSelectorCardsProps
> = ({ selectedMode, onSelectMode }) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
          Select Campaign Entry Point (February vs. August)
        </span>
        <span className="text-[11px] font-mono text-slate-400">
          Applies to New Franchise &amp; Dynasty Reset
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectMode('FEBRUARY_ARCHITECT')}
          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
            selectedMode === 'FEBRUARY_ARCHITECT'
              ? 'bg-emerald-600/20 border-emerald-400 shadow-lg'
              : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Option 1: Start in February Offseason (Full Architect Mode)
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
              FEB OFFSEASON
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Launches your campaign in February right before 31-Man Staff Hiring,
            Franchise Tags, Combine Workouts, Free Agency Wave 1, and the 7-Round
            Draft (+$18M Offseason Liquidity Bonus) so you build the roster from
            Day 1.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectMode('AUGUST_FIELD_GENERAL')}
          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
            selectedMode === 'AUGUST_FIELD_GENERAL'
              ? 'bg-sky-600/20 border-sky-400 shadow-lg'
              : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Option 2: Jump Straight to August Preseason / Week 1 (Field General Mode)
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px] font-bold">
              AUG / WEEK 1
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Launches directly into August Training Camp Position Battles,
            Monday–Friday Weekly Practice &amp; Film Prep, and the Week 1 Regular
            Season opener.
          </p>
        </button>
      </div>
    </div>
  );
};
