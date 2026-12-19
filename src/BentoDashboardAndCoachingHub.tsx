import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Crosshair,
  HeartPulse,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  MessageSquare,
  Trophy,
  TrendingUp,
  Users,
  Calendar,
  AlertTriangle,
  Sparkles,
  Award,
  Sliders,
  Mail,
  Flame,
  ArrowUpRight,
  Radio,
} from 'lucide-react';
import {
  ChristmasTravelOptionId,
  CoachCareerSkillId,
  DefensiveGamePlanId,
  DefensiveSubPackageId,
  FranchiseOwner,
  LeagueState,
  MailChoice,
  OffensiveGamePlanId,
  OffensiveSubPackageId,
  Player,
  DepthChartAutoSortMode,
  DepthFormationPackageId,
  PodiumSpeakerId,
  PracticeDrillId,
  PracticeFacilityAccessPolicy,
  PracticeRepMode,
  PressConferenceMoodId,
  RpgNpcTarget,
  ScheduledGame,
  TrainingCampBattleRepMode,
  TwoWayGadgetRoleId,
  WeeklyPrepDayId,
  AssistantBriefingAction,
  AssistantBriefingsPayload,
  AssistantDeepLinkTarget,
  OwnerMandatesState,
  TeamStatusPostureId,
} from './types';
import { ExecutiveAssistantMorningBriefingCard } from './ExecutiveAssistantPanel';
import { ChampionshipVictoryParadeCard } from './ChampionshipAndMediaPanels';
import { buildDashboardFanPulseFeed } from './dashboardSocialFeedEngine';
import {
  OwnerMandatesCompactCard,
  WeeklyExecutiveSummitPanel,
} from './OwnerMandateAndSummitPanels';
import {
  BROADCAST_SLOT_META,
  BYE_WEEK_FOCUS_META,
  ByeWeekFocusChoiceId,
  DEFENSIVE_GAME_PLANS,
  OFFENSIVE_GAME_PLANS,
  OFFSEASON_6_STAGES_META,
  calcPlayerCapHit,
  calcPlayerDeadCap,
  computeLiveNflHonorsAndAllPro,
  evaluateBears31StaffMetrics,
  evaluateCoachReport,
  findAlmaMaterPipelineMatch,
  fmtM,
  fmtM2,
  formatDivisionLabel,
  getCanonicalPlayoffRoundInfo,
  getLeagueBranding,
  getMaxRosterLimitForPhase,
  getOffseasonStageMeta,
  getTargetRegularSeasonConfig,
  getUserScheduledByeWeeks,
  is16TeamPlayoffsActive,
  isStaffPoachingCarouselWindowOpen,
  isUserTeamOnByeWeek,
  resolveTeamRecordWithTies,
  round1,
  round2,
} from './engine';
import { TeamCrestSVG } from './NoirSvgStudio';
import { InteractiveDepthChartPanel } from './DepthChartAndStaffPanel';
import { AugustTrainingCampAndJointPracticePanel } from './GlobalMarketsAndTrainingCampPanel';
import {
  FormationSubstitutionPackagesPanel,
  JointHcGmConditionDossierPanel,
  MondayToFridayPracticeAndFilmPlanner,
  PressConferencePodiumAndMediaGatekeeperPanel,
} from './SystemUpdate20Panels';
import { TeamPositionRankingsMatrixCard } from './FrontOfficeAnalytics64Panels';
import { computeCoachAlignmentPct } from './worldRippleEngine';

export type NavTabId =
  // Category 1: LEAGUE
  | 'desk'
  | 'standings'
  | 'playoffs'
  | 'schedule'
  | 'stats'
  | 'league_news'
  | 'media'
  | 'inbox'
  | 'history'
  // Category 2: TEAM
  | 'roster'
  | 'staff'
  | 'finance'
  | 'stadium'
  | 'suite'
  // Category 3: PLAYERS (Direct 1-click acquisition tools)
  | 'resigning'
  | 'draft_preview'
  | 'draft'
  | 'free_agency'
  | 'trades_waivers'
  // Category 4: OTHER
  | 'commissioner'
  | 'league_settings'
  // Legacy deep-link aliases (kept for 100% backwards compatibility)
  | 'coaching_room'
  | 'locker_room'
  | 'cap_incentives'
  | 'offseason_draft'
  | 'boardroom'
  | 'city_hall';

export type CoachingHubSubTabId =
  | 'briefing'
  | 'gameplan'
  | 'depth_chart'
  | 'position_battles'
  | 'roster_table';

// ============================================================================
// 1. TOP 18-WEEK SEASON SCHEDULE RIBBON
// ============================================================================

interface Top18WeekScheduleRibbonProps {
  state: LeagueState;
  onSelectWeekGame: (weekNum: number, gameId: string | null) => void;
  onOpenPlayoffs: () => void;
}

export const Top18WeekScheduleRibbon: React.FC<Top18WeekScheduleRibbonProps> = ({
  state,
  onSelectWeekGame,
  onOpenPlayoffs,
}) => {
  const teamMap: Record<string, FranchiseOwner> = {};
  state.owners.forEach((o) => {
    teamMap[o.id] = o;
  });

  const intlWeek = state.internationalGame?.scheduledWeek || -1;
  const userByeWeeks = getUserScheduledByeWeeks(state);
  const regCfg = getTargetRegularSeasonConfig(state);
  const regGamesLabel = regCfg.targetRegularSeasonGames;
  const totalWeeksToRender = Math.max(regCfg.totalRegularSeasonWeeks, state.schedule?.length || regCfg.totalRegularSeasonWeeks);

  return (
    <div className="bg-[#080d18] border-b border-[#1f2b3e] px-3 py-1.5">
      <div className="max-w-[1600px] mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <div className="shrink-0 pr-2 border-r border-[#1f2b3e] flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-emerald-400" />
          <span
            data-testid="slate-ribbon-label"
            className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400"
          >
            {state.seasonYear} Schedule
          </span>
        </div>

        {Array.from({ length: totalWeeksToRender }, (_, i) => i + 1).map((wk) => {
          const weekGames = state.schedule[wk - 1] || [];
          const isByeWeek = userByeWeeks.includes(wk);
          const userGame = isByeWeek
            ? undefined
            : weekGames.find(
                (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
              );
          const isCurrentWeek = state.phase === 'Regular Season' && state.week === wk;
          const isHome = userGame ? userGame.homeId === state.userTeamId : false;
          const opp = userGame
            ? teamMap[isHome ? userGame.awayId : userGame.homeId]
            : null;

          const slotMeta = BROADCAST_SLOT_META[userGame?.broadcastSlot || 'REGIONAL_1PM'];
          const isIntl = wk === intlWeek;

          let badgeLabel = slotMeta.shortLabel;
          if (isByeWeek) badgeLabel = 'BYE';
          else if (isIntl) badgeLabel = "INT'L";
          else if (userGame?.broadcastSlot === 'THANKSGIVING_EVE_NETFLIX') badgeLabel = 'WED CSG';
          else if (userGame?.broadcastSlot === 'THANKSGIVING_EARLY_CBS') badgeLabel = 'THU GBN';
          else if (userGame?.broadcastSlot === 'THANKSGIVING_LATE_FOX') badgeLabel = 'THU APX';
          else if (userGame?.broadcastSlot === 'THANKSGIVING_NIGHT_NBC') badgeLabel = 'THU SBC';
          else if (userGame?.broadcastSlot === 'BLACK_FRIDAY_PRIME') badgeLabel = 'BF AETH';
          else if (userGame?.broadcastSlot === 'CHRISTMAS_NETFLIX') badgeLabel = 'XMAS';
          else if (userGame?.broadcastSlot === 'WEEK18_NETFLIX_SAT') badgeLabel = 'SAT CSG';
          else if (userGame?.broadcastSlot === 'SNF') badgeLabel = 'SNF';
          else if (userGame?.broadcastSlot === 'MNF') badgeLabel = 'MNF';
          else if (userGame?.broadcastSlot === 'TNF') badgeLabel = 'TNF';
          else if (userGame?.broadcastSlot === 'NATIONAL_425PM') badgeLabel = '4:25';
          else badgeLabel = '1PM';

          const played = Boolean(userGame?.played);
          const userScore = userGame
            ? isHome
              ? userGame.homeScore
              : userGame.awayScore
            : 0;
          const oppScore = userGame
            ? isHome
              ? userGame.awayScore
              : userGame.homeScore
            : 0;
          const won = played && userScore > oppScore;
          const tied = played && userScore === oppScore;

          return (
            <button
              key={wk}
              data-testid={`slate-ribbon-wk-${wk}`}
              data-opp-abbr={opp?.abbr || 'BYE'}
              onClick={() => onSelectWeekGame(wk, userGame?.id || null)}
              className={`shrink-0 px-2.5 py-1 rounded-md border text-left transition flex items-center gap-2 font-mono text-[11px] cursor-pointer ${
                isCurrentWeek
                  ? 'bg-emerald-950/70 border-emerald-500 shadow-sm shadow-emerald-950'
                  : played
                  ? 'bg-[#0d1424] border-[#1f2b3e] hover:border-slate-500'
                  : 'bg-[#0b101b] border-[#182234] hover:border-slate-500'
              }`}
              title={
                opp
                  ? `Week ${wk}: ${isHome ? 'vs' : '@'} ${opp.city} ${opp.name} (${opp.wins}-${opp.losses}${
                      opp.ties ? `-${opp.ties}` : ''
                    }) · ${slotMeta.label}`
                  : `Week ${wk}: BYE WEEK`
              }
            >
              <div>
                <div className="flex items-center gap-1">
                  <span
                    className={`text-[9px] font-bold ${
                      isCurrentWeek ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    W{wk}
                  </span>
                  <span
                    className={`text-[8px] px-1 py-0.2 rounded font-bold ${
                      isIntl
                        ? 'bg-purple-500/20 text-purple-300'
                        : slotMeta.isPrimeTime
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {badgeLabel}
                  </span>
                </div>
                <div className="font-bold text-white whitespace-nowrap mt-0.5 flex items-center gap-1">
                  {opp ? (
                    <>
                      <span className="text-slate-400 font-normal text-[10px]">
                        {isHome ? 'vs' : '@'}
                      </span>
                      <span
                        data-testid={`slate-ribbon-logo-wk-${wk}`}
                        className="inline-flex items-center shrink-0"
                        aria-label={`${opp.city} ${opp.name}`}
                      >
                        <TeamCrestSVG team={opp} size={16} />
                      </span>
                      <span
                        data-testid={`slate-ribbon-abbr-wk-${wk}`}
                        className="text-[11px] font-bold tracking-tight text-white"
                      >
                        {opp.abbr}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">BYE</span>
                  )}
                </div>
              </div>

              {userGame && played && (
                <div className="pl-1 border-l border-[#1f2b3e] text-right">
                  <div className="flex items-center gap-1">
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-bold ${
                        won
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : tied
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                      }`}
                    >
                      {won ? 'W' : tied ? 'T' : 'L'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-200">
                      {userScore}-{oppScore}
                    </span>
                  </div>
                </div>
              )}
            </button>
          );
        })}

        {/* Playoff Rounds Pill — Synced via Canonical Master Ledger Playoff Round (Patch 6.5.8) */}
        {(() => {
          const roundInfo = getCanonicalPlayoffRoundInfo(state);
          const playoffFieldSize = is16TeamPlayoffsActive(state) ? 16 : 14;
          return (['WC', 'DIV', 'CONF', 'GB'] as const).map((rd) => {
            const isPlayoffActive =
              state.phase === 'Playoffs' && roundInfo.ribbonCode === rd;
            return (
              <button
                key={rd}
                data-testid={`slate-ribbon-playoff-${rd.toLowerCase()}`}
                data-active-playoff-round={isPlayoffActive ? 'true' : 'false'}
                onClick={onOpenPlayoffs}
                className={`shrink-0 px-2.5 py-1 rounded-md border font-mono text-[10px] transition cursor-pointer ${
                  isPlayoffActive
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200 font-bold ring-1 ring-amber-400/70 shadow-sm shadow-amber-950/60'
                    : 'bg-[#0b101b] border-[#1f2b3e] text-amber-400/80 hover:border-amber-500/50'
                }`}
                title={`Open ${playoffFieldSize}-Team Playoff Tournament Bracket`}
              >
                <div
                  className={`text-[8px] uppercase ${
                    isPlayoffActive ? 'text-amber-200 font-extrabold' : 'text-amber-400/70'
                  }`}
                >
                  POST
                </div>
                <div className="font-bold">{rd}</div>
              </button>
            );
          });
        })()}
      </div>
    </div>
  );
};

// ============================================================================
// 2. CIRCULAR SVG RADIAL PROGRESS GAUGE HELPER
// ============================================================================

const RadialGauge: React.FC<{
  label: string;
  value: number;
  subLabel: string;
  colorHex: string;
  driverHint?: string;
  tooltipTestId?: string;
}> = ({ label, value, subLabel, colorHex, driverHint, tooltipTestId }) => {
  const pct = Math.max(5, Math.min(99, Math.round(value)));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div
      data-testid={tooltipTestId}
      title={driverHint}
      className="h-full bg-[#0b101b] border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center gap-2 min-w-0"
    >
      <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 56 56">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="transparent"
            stroke="#1e293b"
            strokeWidth="5"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="transparent"
            stroke={colorHex}
            strokeWidth="5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute font-mono text-[10px] font-bold text-white tabular-nums">
          {pct}%
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-bold text-white leading-tight flex items-start gap-1">
          <span className="leading-tight break-words">{label}</span>
          {driverHint && (
            <span
              title={driverHint}
              aria-label={driverHint}
              className="text-[10px] text-slate-400 hover:text-emerald-300 cursor-help shrink-0 select-none"
            >
              ⓘ
            </span>
          )}
        </div>
        <div className="text-[10.5px] font-mono text-slate-400 mt-0.5 leading-snug whitespace-normal">
          {subLabel}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. BS-FOOTBALL 3-STAGE BENTO EXECUTIVE DASHBOARD
// ============================================================================

interface BentoExecutiveDashboardProps {
  state: LeagueState;
  userTeam: FranchiseOwner;
  nextOpp: FranchiseOwner | null;
  nextUserGame: ScheduledGame | null;
  capMetrics: {
    activeCap: number;
    deadCap: number;
    totalCapUsed: number;
    capSpace: number;
    overCap: boolean;
    underFloor: boolean;
  };
  attendanceProj: {
    totalHomeRev: number;
    fillPct: number;
    totalFans: number;
    totalCap: number;
  };
  onNavigateTab: (tab: NavTabId, subView?: CoachingHubSubTabId) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onResolveScandal: (choice: string) => void;
  onResolveClash: (choice: 'SUMMIT' | 'FINE' | 'FEATURE') => void;
  onResolveIncentiveDilemma: (choice: 'PLAY_NORMALLY' | 'PAY_EARLY_GOOD_FAITH' | 'BENCH_TO_BLOCK') => void;
  onResolveCoachingPoachEvent: (decision: 'PROMOTE_AND_MATCH' | 'BLOCK_LATERAL' | 'GRANT_PERMISSION_JC2A') => void;
  onHandleMailChoice: (mailId: string, choice: MailChoice) => void;
  onOpenPlayerModal: (player: Player, mode: 'restructure' | 'extend' | 'cut') => void;
  assistantBriefingData?: AssistantBriefingsPayload;
  onOpenAssistantDrawer?: () => void;
  onAssistantNavigateDeepLink?: (dest: AssistantDeepLinkTarget) => void;
  onExecuteAssistantAction?: (
    briefingId: string,
    action: AssistantBriefingAction,
    alertId?: string
  ) => void;
  onDismissAssistantBriefing?: (briefingId: string, alertId?: string) => void;
  onClaimChampionshipParade?: () => void;
  onUpdateOwnerMandates?: (next: Partial<OwnerMandatesState>) => void;
  onPivotFranchisePosture?: (posture: TeamStatusPostureId) => void;
  onResolveSummitFootballOps?: (decision: 'APPROVE' | 'DENY') => void;
  onResolveSummitBusinessOps?: (decision: 'APPROVE' | 'DENY') => void;
  onAutoDelegateAll?: () => void;
  onToggleAutoDelegateRoutine?: (enabled: boolean) => void;
  onReopenAwardsCeremonyModal?: () => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
  onOpenMatchupPreview?: (week: number, gameId: string) => void;
  onSelectByeWeekFocus?: (focus: ByeWeekFocusChoiceId) => void;
}

export const BentoExecutiveDashboard: React.FC<BentoExecutiveDashboardProps> = ({
  state,
  userTeam,
  nextOpp,
  nextUserGame,
  capMetrics,
  attendanceProj,
  onNavigateTab,
  onOpenRpgModal,
  onResolveScandal: _onResolveScandal,
  onResolveClash: _onResolveClash,
  onResolveIncentiveDilemma: _onResolveIncentiveDilemma,
  onResolveCoachingPoachEvent: _onResolveCoachingPoachEvent,
  onHandleMailChoice,
  onOpenPlayerModal,
  assistantBriefingData: _assistantBriefingData,
  onOpenAssistantDrawer: _onOpenAssistantDrawer,
  onAssistantNavigateDeepLink: _onAssistantNavigateDeepLink,
  onExecuteAssistantAction: _onExecuteAssistantAction,
  onDismissAssistantBriefing: _onDismissAssistantBriefing,
  onClaimChampionshipParade,
  onUpdateOwnerMandates,
  onPivotFranchisePosture,
  onResolveSummitFootballOps: _onResolveSummitFootballOps,
  onResolveSummitBusinessOps: _onResolveSummitBusinessOps,
  onAutoDelegateAll: _onAutoDelegateAll,
  onToggleAutoDelegateRoutine: _onToggleAutoDelegateRoutine,
  onReopenAwardsCeremonyModal,
  onOpenTeamDossier,
  onOpenMatchupPreview,
  onSelectByeWeekFocus,
}) => {
  const [openAccordion, setOpenAccordion] = useState<'draft' | 'cap' | 'young' | null>(null);
  const [showFullInboxDrawer, setShowFullInboxDrawer] = useState(false);
  const branding = getLeagueBranding(state);

  // Division Teams & Rank (sorted by official Win% including Ties)
  const divTeams = state.owners
    .filter((o) => o.div === userTeam.div)
    .sort((a, b) => {
      const ra = resolveTeamRecordWithTies(a, state);
      const rb = resolveTeamRecordWithTies(b, state);
      return rb.pctNum - ra.pctNum || rb.wins - ra.wins || b.pf - b.pa - (a.pf - a.pa);
    });
  const divRank = divTeams.findIndex((o) => o.id === userTeam.id) + 1;
  const firstPlaceTeam = divTeams[0];
  const userRecWithTies = resolveTeamRecordWithTies(userTeam, state);
  const firstPlaceRec = firstPlaceTeam ? resolveTeamRecordWithTies(firstPlaceTeam, state) : userRecWithTies;

  // Coach alignment average (Book VII dynamic 5%-99%, never static 100%)
  const hc = state.staff.find((s) => s.id === 'hc');
  const coachAlignmentPct = computeCoachAlignmentPct(state);
  const meterReasons = state.worldRippleLedger?.lastMeterReasons || {};

  // Coach report & tactical readiness
  const coachReport = evaluateCoachReport(state, nextOpp);
  const offPlanObj = OFFENSIVE_GAME_PLANS.find(
    (p) => p.id === state.gamePlan.offensivePlan
  );
  const defPlanObj = DEFENSIVE_GAME_PLANS.find(
    (p) => p.id === state.gamePlan.defensivePlan
  );
  const injuredCount = state.roster.filter((p) => p.injuryWeeks > 0).length;

  // Season Finance Totals
  const seasonFin = state.ledger.reduce(
    (acc, w) => ({
      rev: round2(acc.rev + w.totalRevenue),
      playerPay: round2(acc.playerPay + w.weeklyPlayerPayroll),
      staffPay: round2(acc.staffPay + w.weeklyStaffPayroll),
      exp: round2(acc.exp + w.totalExpenses),
      net: round2(acc.net + w.netIncome),
    }),
    { rev: 0, playerPay: 0, staffPay: 0, exp: 0, net: 0 }
  );
  const annualCoachingPayrollM = round2(
    state.staff.reduce((s, st) => s + st.salary, 0)
  );

  // Build unified queue of Active High-Priority Executive Dilemmas (only 1 rendered at a time!)
  type ActiveDilemmaItem =
    | { kind: 'CSUITE_TURF_WAR'; title: string; badge: string }
    | { kind: 'SCANDAL'; title: string; badge: string }
    | { kind: 'CLASH'; title: string; badge: string }
    | { kind: 'POACH'; title: string; badge: string }
    | { kind: 'INCENTIVE'; title: string; badge: string }
    | { kind: 'INBOX_ACTION'; mailId: string; title: string; badge: string };

  const activeDilemmas: ActiveDilemmaItem[] = [];
  if (state.cSuite?.activeTurfWar && !state.cSuite.activeTurfWar.resolved) {
    activeDilemmas.push({
      kind: 'CSUITE_TURF_WAR',
      title: state.cSuite.activeTurfWar.title,
      badge: 'C-Suite vs. GM Turf War',
    });
  }
  if (state.activeScandal && !state.activeScandal.resolved) {
    activeDilemmas.push({
      kind: 'SCANDAL',
      title: state.activeScandal.headline,
      badge: `Tier ${state.activeScandal.tier} PR Crisis`,
    });
  }
  if (state.activeClash && !state.activeClash.resolved) {
    activeDilemmas.push({
      kind: 'CLASH',
      title: `${state.activeClash.instigatorName} vs. ${state.activeClash.counterpartName}`,
      badge: 'Locker Room Clash',
    });
  }
  const poachCarouselWindowOpen = isStaffPoachingCarouselWindowOpen(state);
  if (
    state.activeCoachingPoachEvent &&
    !state.activeCoachingPoachEvent.resolved &&
    (poachCarouselWindowOpen || state.activeCoachingPoachEvent.manuallyTriggered)
  ) {
    activeDilemmas.push({
      kind: 'POACH',
      title: `${state.activeCoachingPoachEvent.suitorTeamName} Request to Interview ${state.activeCoachingPoachEvent.targetStaffName}`,
      badge: 'Coaching Carousel',
    });
  }
  const topOpenUnderlyingPoach = poachCarouselWindowOpen
    ? (state.underlyingStaffCarouselAlerts || []).find((a) => !a.resolved)
    : undefined;
  if (topOpenUnderlyingPoach) {
    activeDilemmas.push({
      kind: 'POACH',
      title: `${topOpenUnderlyingPoach.suitorTeamName} Poaching ${topOpenUnderlyingPoach.targetStaffName} (${topOpenUnderlyingPoach.targetStaffRole} → ${topOpenUnderlyingPoach.offeredRoleTitle})`,
      badge: 'Tier 3–6 Poach Raid',
    });
  }
  if (
    state.activeIncentiveDilemma &&
    !state.activeIncentiveDilemma.resolved &&
    state.phase === 'Regular Season' &&
    state.week >= 16
  ) {
    activeDilemmas.push({
      kind: 'INCENTIVE',
      title: `${state.activeIncentiveDilemma.playerPos} ${state.activeIncentiveDilemma.playerName} (${state.activeIncentiveDilemma.progressSummary} · ${state.activeIncentiveDilemma.metric})`,
      badge: 'CBA Art. 13 Bonus',
    });
  }
  state.inbox
    .filter((m) => !m.resolved && m.choices && m.choices.length > 0)
    .forEach((m) => {
      activeDilemmas.push({
        kind: 'INBOX_ACTION',
        mailId: m.id,
        title: m.subject,
        badge: m.category,
      });
    });

  // Team & League Leaders
  const honors = computeLiveNflHonorsAndAllPro(state);
  const topQb =
    state.roster
      .filter((p) => p.pos === 'QB')
      .sort((a, b) => b.ovr - a.ovr)[0] || state.roster[0];
  const topRb =
    state.roster
      .filter((p) => p.pos === 'RB')
      .sort((a, b) => b.ovr - a.ovr)[0] || state.roster[1];
  const topWr =
    state.roster
      .filter((p) => p.pos === 'WR' || p.pos === 'TE')
      .sort((a, b) => b.ovr - a.ovr)[0] || state.roster[2];
  const topDef =
    state.roster
      .filter((p) => p.pos === 'DL' || p.pos === 'LB')
      .sort((a, b) => b.ovr - a.ovr)[0] || state.roster[3];

  // Last Played Game for Media & Fan Social Card + Pre-Week-1 Zero-Game Stat Guard
  const playedWeeks = state.schedule
    .flat()
    .filter(
      (g) =>
        g.played &&
        (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
    );
  const lastUserGame = playedWeeks[playedWeeks.length - 1] || null;
  const starPlayer = [...state.roster].sort((a, b) => b.ovr - a.ovr)[0];

  // v7.6.6: 3-post rotating social feed (Verified Player, Superfan Account, Local Podcaster) every 10s
  const [socialPostIdx, setSocialPostIdx] = useState(0);
  const [socialCycleNonce, setSocialCycleNonce] = useState(0);

  const dashboardMediaPulse = React.useMemo(
    () => buildDashboardFanPulseFeed(state, starPlayer, lastUserGame),
    [state, starPlayer, lastUserGame]
  );

  useEffect(() => {
    setSocialPostIdx(0);
  }, [state.seasonYear, state.phase, state.week, state.userTeamId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSocialPostIdx((prev) => (prev + 1) % 3);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [state.seasonYear, state.phase, state.week, socialCycleNonce]);

  const actualGamesPlayed = Math.max(
    playedWeeks.length,
    (userTeam.wins || 0) + (userTeam.losses || 0) + (userTeam.ties || 0)
  );
  const isPreKickoffZeroGames = actualGamesPlayed === 0;
  const passYds = isPreKickoffZeroGames
    ? 0
    : Math.round(actualGamesPlayed * (195 + (topQb.ovr - 70) * 4.5));
  const passTds = isPreKickoffZeroGames
    ? 0
    : Math.max(1, Math.round(actualGamesPlayed * (1.2 + (topQb.ovr - 72) * 0.05)));
  const rushYds = isPreKickoffZeroGames
    ? 0
    : Math.round(actualGamesPlayed * (62 + (topRb.ovr - 70) * 2.1));
  const recYds = isPreKickoffZeroGames
    ? 0
    : Math.round(actualGamesPlayed * (68 + (topWr.ovr - 70) * 2.3));
  const rawSacks = isPreKickoffZeroGames
    ? 0
    : actualGamesPlayed * (0.45 + (topDef.ovr - 72) * 0.03);
  const sacks = Math.round(Math.max(0, rawSacks) * 2) / 2;

  // Stage C Accordion Data
  const currentYearPicks = state.draftPicks.filter(
    (p) => p.year === state.seasonYear + 1
  );
  const futureYearPicks = state.draftPicks.filter(
    (p) => p.year > state.seasonYear + 1
  );
  const topCapHits = [...state.roster]
    .map((p) => ({ ...p, capHit: calcPlayerCapHit(p), deadCap: calcPlayerDeadCap(p) }))
    .sort((a, b) => b.capHit - a.capHit)
    .slice(0, 5);
  const youngCore = [...state.roster]
    .filter((p) => p.age <= 25)
    .sort((a, b) => b.pot - a.pot || b.ovr - a.ovr)
    .slice(0, 6);

  return (
    <div className="space-y-4">
      {/* SYSTEM UPDATE 3.6 & PATCH 4.2.1: EXECUTIVE DASHBOARD OFFSEASON STAGE LAUNCH BANNER */}
      {state.phase === 'Offseason' && (() => {
        const stgNum = Math.max(1, Math.min(6, Math.round(state.week || 1)));
        const stgMeta = getOffseasonStageMeta(state);
        const cleanStageTitle = stgMeta.shortTitle
          .replace(/^Stage\s+\d+\/\d+\s*:\s*/i, '')
          .trim();
        return (
          <div className="space-y-2.5">
            <button
              type="button"
              data-testid="bento-offseason-action-banner"
              onClick={() => onNavigateTab('offseason_draft')}
              className="w-full text-left bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-amber-500/20 hover:from-amber-500/30 hover:via-emerald-500/25 hover:to-amber-500/30 border border-amber-400/70 rounded-xl px-4 py-3 shadow-lg shadow-amber-950/30 flex flex-wrap items-center justify-between gap-3 transition cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#060911] font-mono text-xs font-extrabold uppercase shrink-0 whitespace-nowrap">
                  STAGE {stgNum}/6 LIVE
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-mono font-extrabold text-amber-200 tracking-wide">
                    🚨 OFFSEASON STAGE {stgNum}/6: {cleanStageTitle} — Click to Open War Room &rarr;
                  </div>
                  <div className="text-[11px] text-emerald-200/90 truncate">
                    {stgMeta.description} · {state.roster.length}/{getMaxRosterLimitForPhase(state)} Offseason Roster
                  </div>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500 group-hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold shrink-0 whitespace-nowrap">
                Open Stage {stgNum} War Room &rarr;
              </span>
            </button>

            {stgNum === 1 && (
              <div
                data-testid="dashboard-awards-archived-compact-banner"
                className="bg-[#111827] border border-amber-500/40 rounded-xl py-2 px-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm"
              >
                <div className="flex items-center gap-2 text-xs font-mono text-amber-200">
                  <span>🏆</span>
                  <span>
                    <strong className="text-white">{state.seasonYear} NFU Honors &amp; 25-Slot All-Union Selections</strong>{' '}
                    Conferred &amp; Archived
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="dashboard-awards-view-history-btn"
                    onClick={() => onNavigateTab('history')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    🏛️ View in Franchise History &rarr;
                  </button>
                  {onReopenAwardsCeremonyModal && (
                    <button
                      type="button"
                      data-testid="dashboard-awards-reopen-gala-btn"
                      onClick={onReopenAwardsCeremonyModal}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-400 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      ✨ Re-Open Gala Showcase Modal
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* SYSTEM PATCH 4.2: REIGNING GRIDIRON BOWL CHAMPIONS VICTORY PARADE CARD */}
      <ChampionshipVictoryParadeCard
        state={state}
        onClaimParade={onClaimChampionshipParade}
      />

      {/* =================================================================== */}
      {/* ROW 1: FRANCHISE OVERVIEW, VITAL GAUGES & OWNER MANDATES BENTO ROW  */}
      {/* =================================================================== */}
      <div
        data-testid="dashboard-hero-bento-row"
        className="gm-light-team-accent relative overflow-hidden bg-gradient-to-r from-[#0d1729] via-[#111c33] to-[#0b1322] border border-slate-800/80 rounded-xl p-4 shadow-xl"
        style={
          {
            borderTopColor: `${userTeam.color || '#10b981'}55`,
            borderLeftColor: `${userTeam.color || '#10b981'}55`,
            '--gm-team-color': userTeam.color || '#10b981',
            '--gm-team-tint': `${userTeam.color || '#10b981'}12`,
          } as React.CSSProperties
        }
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
                ? 'none'
                : `linear-gradient(135deg, ${userTeam.color || '#10b981'}26 0%, ${userTeam.color || '#10b981'}0d 28%, transparent 56%)`,
          }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-36 ${
            state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
              ? 'opacity-0'
              : 'opacity-[0.14]'
          }`}
          style={{
            background: `radial-gradient(ellipse 75% 75% at 50% 0%, ${
              userTeam.color || '#10b981'
            }, transparent 72%)`,
          }}
        />
        <div className="relative grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
          {/* Team Identity, Record, OVR & Salary Cap Progress Bar */}
          <div className="xl:col-span-4 space-y-3 pr-0 xl:pr-4 xl:border-r border-[#1f2b3e]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <TeamCrestSVG team={userTeam} size={56} className="shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="clickable-team-name-link"
                      onClick={() => onOpenTeamDossier?.(userTeam.id)}
                      className="text-left text-lg font-display font-bold text-white hover:text-emerald-300 uppercase tracking-wide transition cursor-pointer"
                      title={`Inspect ${userTeam.city} ${userTeam.name} Franchise History & Roster`}
                    >
                      {userTeam.city} {userTeam.name}
                    </button>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold">
                      {userRecWithTies.recordLabel}
                    </span>
                    {state.phase === 'Offseason' && (state.franchiseHistory || [])[0] && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[11px] font-bold">
                        {state.seasonYear} Offseason ({(state.franchiseHistory || [])[0].year} Record:{' '}
                        {(state.franchiseHistory || [])[0].record})
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-400 mt-0.5">
                    #{divRank} in {formatDivisionLabel(userTeam.div, branding)} · {state.stadium.name} ·{' '}
                    <span className="text-emerald-400 font-bold">
                      {userTeam.ovr} OVR
                    </span>{' '}
                    ({userTeam.off} OFF / {userTeam.def} DEF)
                    {state.phase === 'Offseason' && (
                      <span className="text-amber-300 ml-1">
                        · {getOffseasonStageMeta(state).shortTitle}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Clean BS-Football Salary Cap Progress Bar */}
            <div className="bg-[#080d18] border border-[#1f2b3e] rounded-lg p-3">
              <div
                data-testid="dashboard-hero-cap-space-row"
                className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5"
              >
                <span className="text-white font-bold">
                  {fmtM(state.activeCapUsedM ?? capMetrics.totalCapUsed)} / {fmtM(state.salaryCapM ?? state.salaryCap)}
                </span>
                <span
                  className={`font-bold ${
                    capMetrics.overCap
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {fmtM2(state.capSpaceM ?? capMetrics.capSpace)} Cap Space
                </span>
              </div>
              <div className="w-full h-2 bg-[#050811] rounded-full overflow-hidden flex border border-[#1f2b3e]">
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      (capMetrics.activeCap / state.salaryCap) * 100
                    )}%`,
                  }}
                  className={
                    capMetrics.overCap ? 'bg-rose-500' : 'bg-emerald-500'
                  }
                />
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      (capMetrics.deadCap / state.salaryCap) * 100
                    )}%`,
                  }}
                  className="bg-amber-500"
                />
              </div>
            </div>
          </div>

          {/* 4 Circular SVG Radial Progress Gauges (Equal-Height Symmetric 2x2 Grid) */}
          <div className="xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 auto-rows-fr">
            <RadialGauge
              label="Fan Pulse"
              value={Math.min(99, Math.max(5, Math.round(state.fanMorale)))}
              subLabel={`${attendanceProj.fillPct}% Gate Fill`}
              tooltipTestId="dashboard-meter-fan-pulse"
              driverHint={
                meterReasons.fanPulse
                  ? `Latest Momentum: Fan Pulse ${meterReasons.fanPulse} · Also moved by: Wins, Gate Fill & Ticket Pricing`
                  : 'What moves it: Wins, Gate Fill, Star Extensions & Ticket Pricing'
              }
              colorHex={state.fanMorale >= 65 ? '#10b981' : '#f59e0b'}
            />
            <RadialGauge
              label="Owner Approval"
              value={Math.min(99, Math.max(5, Math.round(state.commishApproval)))}
              subLabel={`Mayor ${Math.min(99, Math.max(5, Math.round(state.cityHall.mayorApproval)))}%`}
              tooltipTestId="dashboard-meter-owner-approval"
              driverHint={
                meterReasons.ownerApproval
                  ? `Latest Momentum: Owner Approval ${meterReasons.ownerApproval} · Also moved by: Mandate Progress, Cap Health & Playoff Runs`
                  : 'What moves it: Mandate Progress, Cap Health & Playoff Runs'
              }
              colorHex={state.commishApproval >= 65 ? '#38bdf8' : '#f59e0b'}
            />
            <RadialGauge
              label="Coach Alignment"
              value={coachAlignmentPct}
              subLabel={`HC ${hc?.name.split(' ')[1] || 'Staff'}`}
              tooltipTestId="dashboard-meter-coach-alignment"
              driverHint={
                meterReasons.coachAlignment
                  ? `Latest Momentum: Coach Alignment ${meterReasons.coachAlignment} · Also moved by: Scheme Fit, Sideline Respect & Roster Support`
                  : 'What moves it: Scheme Fit, Roster Support & Ironclad Bunker Policy'
              }
              colorHex={coachAlignmentPct >= 65 ? '#a855f7' : '#f59e0b'}
            />
            <RadialGauge
              label="Team Chemistry"
              value={Math.min(99, Math.max(5, Math.round(state.lockerRoomChemistry)))}
              subLabel={`${state.roster.filter((p) => p.captainSlot).length}/6 Captains`}
              tooltipTestId="dashboard-meter-team-chemistry"
              driverHint={
                meterReasons.teamChemistry
                  ? `Latest Momentum: Team Chemistry ${meterReasons.teamChemistry} · Also moved by: Captains, Locker Room Leadership & Winning Streaks`
                  : 'What moves it: Captains, Locker Room Leadership & Winning Streaks'
              }
              colorHex={state.lockerRoomChemistry >= 70 ? '#10b981' : '#f43f5e'}
            />
          </div>

          {/* SYSTEM UPDATE 4.3 & 6.3.2: OWNER'S MANDATE & ACCOUNTABILITY SETTER + OWNER'S SUITE SHORTCUT */}
          <OwnerMandatesCompactCard
            state={state}
            onUpdateMandates={onUpdateOwnerMandates}
            onPivotFranchisePosture={onPivotFranchisePosture}
            onOpenOwnerSuite={() => onNavigateTab('suite')}
          />
        </div>
      </div>

      {/* =================================================================== */}
      {/* STAGE B: THE 3x2 SUMMARY BENTO GRID (EQUAL-HEIGHT CARDS)            */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* CARD 1: DIVISION STANDINGS */}
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between min-h-[265px]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#1f2b3e]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-[13px] font-bold text-white whitespace-nowrap">
                  {userTeam.div} Standings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('standings')}
                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 shrink-0 whitespace-nowrap cursor-pointer"
              >
                Full Standings <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead>
                <tr className="text-slate-500 border-b border-[#1f2b3e] text-[11px]">
                  <th className="py-1.5 pr-2">TEAM</th>
                  <th className="py-1.5 text-right whitespace-nowrap pl-1.5">W</th>
                  <th className="py-1.5 text-right whitespace-nowrap pl-1.5">L</th>
                  <th
                    data-testid="standings-col-ties"
                    className="py-1.5 text-right whitespace-nowrap pl-1.5"
                  >
                    T
                  </th>
                  <th className="py-1.5 text-right whitespace-nowrap pl-2">PF</th>
                  <th className="py-1.5 text-right whitespace-nowrap pl-2">PA</th>
                  <th className="py-1.5 text-right whitespace-nowrap pl-2">GB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]/60">
                {divTeams.map((t) => {
                  const rec = resolveTeamRecordWithTies(t, state);
                  const gb =
                    ((firstPlaceRec.wins - rec.wins) +
                      (rec.losses - firstPlaceRec.losses)) /
                    2;
                  return (
                    <tr
                      key={t.id}
                      className={
                        t.isUser
                          ? 'bg-emerald-500/10 text-emerald-300 font-bold'
                          : 'text-slate-300'
                      }
                    >
                      <td className="py-2 pr-2 font-sans font-semibold">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="shrink-0 flex items-center" data-testid={`div-standings-logo-${t.abbr}`}>
                            <TeamCrestSVG team={t} size={16} />
                          </span>
                          <button
                            type="button"
                            data-testid="clickable-team-name-link"
                            onClick={() => onOpenTeamDossier?.(t.id)}
                            className="truncate text-left hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer"
                            title={`Inspect ${t.city} ${t.name} Franchise History & Roster`}
                          >
                            {t.city} {t.name}
                          </button>
                        </div>
                      </td>
                      <td className="py-2 text-right font-bold text-white whitespace-nowrap tabular-nums pl-1.5">
                        {rec.wins}
                      </td>
                      <td className="py-2 text-right font-bold text-slate-300 whitespace-nowrap tabular-nums pl-1.5">
                        {rec.losses}
                      </td>
                      <td
                        className={`py-2 text-right whitespace-nowrap tabular-nums pl-1.5 ${
                          rec.ties > 0 ? 'text-amber-300 font-bold' : 'text-slate-500'
                        }`}
                      >
                        {rec.ties}
                      </td>
                      <td className="py-2 text-right whitespace-nowrap tabular-nums pl-2">{t.pf}</td>
                      <td className="py-2 text-right whitespace-nowrap tabular-nums pl-2">{t.pa}</td>
                      <td className="py-2 text-right text-slate-400 whitespace-nowrap tabular-nums pl-2">
                        {gb <= 0 ? '—' : gb.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-2.5 mt-2 border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono text-slate-400">
            <span className="leading-snug">
              Conf: {userTeam.conf} (Top {is16TeamPlayoffsActive(state) ? 8 : 7} Make Playoffs)
            </span>
            <span className="text-emerald-400 font-bold whitespace-nowrap shrink-0">
              Rank #{divRank} in Div
            </span>
          </div>
        </div>

        {/* CARD 2: FINANCES & CAP (ZERO-OVERFLOW HORIZONTAL LEDGER LIST) */}
        {(() => {
          const cbaFloorPct = state.rules?.cbaFloorPct || 0.89;
          const cbaFloorM = state.salaryCap * cbaFloorPct;
          const cbaFloorMet = capMetrics.activeCap >= cbaFloorM;
          const cbaShortfallM = Math.max(0, cbaFloorM - capMetrics.activeCap);
          const totalStaffAndCSuitePayrollM =
            annualCoachingPayrollM +
            (state.cSuite?.ceo?.salaryM || 7.2) +
            (state.cSuite?.president?.salaryM || 5.6);
          return (
            <div
              data-testid="finances-cap-snapshot-card"
              className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between min-h-[265px] min-w-0 overflow-hidden"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#1f2b3e]">
                  <div className="flex items-center gap-2 min-w-0">
                    <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                    <h3 className="text-sm font-bold text-white whitespace-nowrap">
                      Finances &amp; Cap
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('cap_incentives')}
                    className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Manage Cap &rarr;
                  </button>
                </div>

                <div
                  data-testid="finances-snapshot-ledger"
                  className="divide-y divide-slate-800/60 min-w-0 max-w-full overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Salary Cap</span>
                    <span className="text-white font-bold shrink-0 whitespace-nowrap">
                      {fmtM(state.salaryCapM ?? state.salaryCap)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Active Cap Used</span>
                    <span className="text-white font-bold shrink-0 whitespace-nowrap">
                      {fmtM(state.activeCapUsedM ?? capMetrics.totalCapUsed)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Available Cap Space</span>
                    <span
                      className={`font-bold shrink-0 whitespace-nowrap ${
                        capMetrics.overCap ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {fmtM2(state.capSpaceM ?? capMetrics.capSpace)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">
                      {Math.round(cbaFloorPct * 100)}% CBA Floor (${Math.round(cbaFloorM)}M)
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[11px] font-bold border shrink-0 whitespace-nowrap ${
                        cbaFloorMet
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {cbaFloorMet ? 'Compliant ✓' : `-${fmtM(cbaShortfallM)} Short`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Owner Liquid Cash</span>
                    <span className="text-emerald-400 font-bold shrink-0 whitespace-nowrap">
                      {fmtM(state.liquidCash)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Staff Payroll (Cash)</span>
                    <span className="text-amber-300 font-semibold shrink-0 whitespace-nowrap">
                      ${totalStaffAndCSuitePayrollM.toFixed(1)}M/yr
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5 text-xs font-mono tabular-nums min-w-0 max-w-full overflow-hidden">
                    <span className="text-slate-400 font-sans truncate">Active Roster</span>
                    <span className="text-slate-200 font-bold shrink-0 whitespace-nowrap">
                      {state.roster.length} / {getMaxRosterLimitForPhase(state)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2.5 mt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigateTab('finance')}
                  className="text-sky-400 hover:underline whitespace-nowrap truncate cursor-pointer"
                >
                  C-Suite &amp; P&amp;L &rarr;
                </button>
                <span className="text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  Next Gate: <strong className="text-emerald-400">{fmtM(attendanceProj.totalHomeRev)}</strong>
                </span>
              </div>
            </div>
          );
        })()}

        {/* CARD 3: NEXT MATCHUP / BYE WEEK FOCUS & COACHING READINESS */}
        {(() => {
          const isByeWeek = isUserTeamOnByeWeek(state);
          const selectedByeFocus: ByeWeekFocusChoiceId =
            state.byeWeekState?.selectedFocus || 'EXTRA_RECOVERY';
          const nextWeekScheduleGames =
            isByeWeek && Array.isArray(state.schedule)
              ? state.schedule[state.week] || []
              : [];
          const postByeUpcomingGame = isByeWeek
            ? nextWeekScheduleGames.find(
                (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
              ) || null
            : null;
          const postByeUpcomingOpp = postByeUpcomingGame
            ? state.owners.find(
                (o) =>
                  o.id ===
                  (postByeUpcomingGame.homeId === state.userTeamId
                    ? postByeUpcomingGame.awayId
                    : postByeUpcomingGame.homeId)
              ) || null
            : null;
          const byeFocusIds: ByeWeekFocusChoiceId[] = [
            'EXTRA_RECOVERY',
            'SELF_SCOUT_PREP',
            'LOCKER_ROOM_RESET',
          ];

          if (isByeWeek) {
            return (
              <div
                data-testid="dashboard-next-matchup-card"
                data-bye-week-card="true"
                className="gm-light-team-accent bg-[#111827] border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between min-h-[265px] min-w-0"
                style={
                  {
                    '--gm-team-color': userTeam.color || '#10b981',
                    '--gm-team-tint': `${userTeam.color || '#10b981'}12`,
                  } as React.CSSProperties
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                      <h3 className="text-sm font-bold text-white whitespace-nowrap">
                        BYE WEEK FOCUS
                      </h3>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] font-bold shrink-0 whitespace-nowrap">
                      Week {state.week} · BYE
                    </span>
                  </div>

                  {postByeUpcomingOpp && postByeUpcomingGame && (
                    <div
                      data-testid="bye-week-upcoming-preview"
                      className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-[#0b101b] border border-slate-800/80 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-slate-400 uppercase shrink-0">
                          Up Next (Wk {state.week + 1})
                        </span>
                        <span className="shrink-0 flex items-center">
                          <TeamCrestSVG team={postByeUpcomingOpp} size={16} />
                        </span>
                        <span className="font-semibold text-white truncate">
                          {postByeUpcomingGame.homeId === state.userTeamId ? 'vs' : '@'}{' '}
                          {postByeUpcomingOpp.city} {postByeUpcomingOpp.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-300 shrink-0 whitespace-nowrap tabular-nums">
                        ({postByeUpcomingOpp.wins}-{postByeUpcomingOpp.losses}
                        {postByeUpcomingOpp.ties ? `-${postByeUpcomingOpp.ties}` : ''}) ·{' '}
                        {postByeUpcomingOpp.ovr} OVR
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5" role="radiogroup" aria-label="Bye Week Focus">
                    {byeFocusIds.map((focusId) => {
                      const meta = BYE_WEEK_FOCUS_META[focusId];
                      const isSelected = selectedByeFocus === focusId;
                      return (
                        <button
                          key={focusId}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          data-testid={`bye-focus-option-${focusId}`}
                          onClick={() => onSelectByeWeekFocus?.(focusId)}
                          className={`w-full text-left rounded-lg px-2.5 py-2 border transition cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/40'
                              : 'bg-[#0b101b] border-slate-800/90 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`text-xs font-bold truncate ${
                                  isSelected ? 'text-emerald-300' : 'text-white'
                                }`}
                              >
                                {meta.title}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 truncate">
                                ({meta.department})
                              </span>
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold shrink-0 whitespace-nowrap ${
                                isSelected
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {isSelected ? '✓ Active' : meta.effectBadge}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                            {meta.shortSummary}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  data-testid="bye-focus-locked-confirmation"
                  className="mt-2.5 w-full py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono font-bold text-[11px] flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span className="truncate">
                      Locked In for Bye Week: {BYE_WEEK_FOCUS_META[selectedByeFocus].title}
                    </span>
                  </span>
                  <span className="text-[10px] text-emerald-200/90 shrink-0 whitespace-nowrap">
                    {BYE_WEEK_FOCUS_META[selectedByeFocus].effectBadge}
                  </span>
                </div>
              </div>
            );
          }

          return (
            <div
              data-testid="dashboard-next-matchup-card"
              className="gm-light-team-accent bg-[#111827] border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between min-h-[265px] min-w-0"
              style={
                {
                  '--gm-team-color': userTeam.color || '#10b981',
                  '--gm-team-tint': `${userTeam.color || '#10b981'}12`,
                } as React.CSSProperties
              }
            >
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2 min-w-0">
                <Crosshair className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-white whitespace-nowrap">
                  Next Matchup
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-[11px] font-bold shrink-0 whitespace-nowrap tabular-nums">
                +{coachReport.simAdvantagePct.toFixed(1)}% Edge
              </span>
            </div>

            {nextOpp && nextUserGame ? (
              <div className="space-y-2.5">
                <div
                  role="button"
                  tabIndex={0}
                  data-testid="dashboard-next-matchup-tape-trigger"
                  onClick={() =>
                    onOpenMatchupPreview?.(nextUserGame.week || state.week, nextUserGame.id)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenMatchupPreview?.(nextUserGame.week || state.week, nextUserGame.id);
                    }
                  }}
                  title={`Open Week ${nextUserGame.week || state.week} Tale of the Tape vs ${nextOpp.city} ${nextOpp.name}`}
                  className="bg-[#0b101b] border border-slate-800/80 hover:border-emerald-400/60 hover:bg-[#101829] rounded-lg p-3 flex items-center justify-between gap-2.5 transition cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      data-testid="next-matchup-opponent-logo"
                      className="shrink-0 flex items-center justify-center rounded-md group-hover:scale-105 transition"
                    >
                      <TeamCrestSVG team={nextOpp} size={28} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1.5 flex-wrap">
                        <span>
                          Week {state.week} ·{' '}
                          {
                            BROADCAST_SLOT_META[
                              nextUserGame.broadcastSlot || 'REGIONAL_1PM'
                            ].shortLabel
                          }
                        </span>
                        <span className="text-emerald-400/90 group-hover:text-emerald-300 font-semibold normal-case whitespace-nowrap">
                          Tale of the Tape ↗
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white group-hover:text-emerald-200 mt-0.5 flex flex-wrap items-baseline gap-x-1 transition">
                        <span>
                          {nextUserGame.homeId === state.userTeamId ? 'vs' : '@'}{' '}
                          {nextOpp.city} {nextOpp.name}
                        </span>
                        <span
                          data-testid="next-matchup-opponent-record"
                          className="whitespace-nowrap font-mono text-xs text-slate-300"
                        >
                          ({nextOpp.wins}-{nextOpp.losses}
                          {nextOpp.ties ? `-${nextOpp.ties}` : ''})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-sm font-bold text-amber-400 whitespace-nowrap">
                      {nextOpp.ovr} OVR
                    </div>
                    <div className="text-[10px] text-slate-400 whitespace-nowrap">
                      {nextOpp.off} OFF / {nextOpp.def} DEF
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded p-2 min-w-0">
                    <div className="text-[10px] text-slate-500">OFFENSIVE PLAN</div>
                    <div className="text-emerald-400 font-bold leading-snug whitespace-normal break-words mt-0.5">
                      {offPlanObj?.title}
                    </div>
                  </div>
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded p-2 min-w-0">
                    <div className="text-[10px] text-slate-500">DEFENSIVE PLAN</div>
                    <div className="text-sky-400 font-bold leading-snug whitespace-normal break-words mt-0.5">
                      {defPlanObj?.title}
                    </div>
                  </div>
                </div>

                {/* Compact BS-Football Injuries Rows */}
                <div className="pt-2 border-t border-[#1f2b3e]/70 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Injuries</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateTab('staff');
                      }}
                      className="text-emerald-400 hover:underline cursor-pointer"
                    >
                      Medical &rarr;
                    </button>
                  </div>
                  {injuredCount === 0 ? (
                    <div className="text-xs font-mono text-emerald-400">
                      0 Active Injuries · Full Squad Cleared
                    </div>
                  ) : (
                    state.roster
                      .filter((p) => p.injuryWeeks > 0)
                      .slice(0, 3)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="text-xs font-mono text-rose-300 flex items-center justify-between gap-2 min-w-0"
                        >
                          <span className="truncate">
                            <button
                              type="button"
                              data-testid={`dashboard-injured-player-${p.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id });
                              }}
                              title={`Inspect ${p.pos} ${p.name} Player Dossier`}
                              className="font-sans font-semibold text-rose-200 hover:text-white hover:underline underline-offset-2 transition cursor-pointer"
                            >
                              {p.name}
                            </button>{' '}
                            ({p.pos}) — {p.injuryType || 'Injury'} {p.injuryWeeks}w ·{' '}
                            {p.injuryWeeks >= 4 ? 'IR' : 'OUT'}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ) : (state.playoffs
                ? Boolean(state.playoffs.championId && state.playoffs.championId === state.userTeamId)
                : Boolean(
                    state.isReigningChampion ||
                      state.lastSeasonSummary?.playoffFinish === 'GRIDIRON_BOWL_CHAMPION'
                  )) ? (
              <div
                data-testid="dashboard-next-matchup-champion-banner"
                className="py-6 px-3 text-center text-xs font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/35 rounded-lg"
              >
                🏆 GRIDIRON BOWL CHAMPIONS ({userTeam.wins}-{userTeam.losses}) — Season Complete! Click &apos;Next Stage&apos; to Enter Championship Offseason →
              </div>
            ) : state.phase === 'Playoffs' && state.playoffs ? (
              (() => {
                const po = state.playoffs;
                const champClub = po.championId
                  ? state.owners.find((o) => o.id === po.championId)
                  : null;
                const userEliminatedGame = [...(po.games || [])]
                  .reverse()
                  .find(
                    (g) =>
                      g.played &&
                      (g.homeId === state.userTeamId || g.awayId === state.userTeamId) &&
                      g.winnerId !== state.userTeamId
                  );
                return (
                  <div
                    data-testid="dashboard-playoff-eliminated-banner"
                    className="py-5 px-3 text-center text-xs font-mono space-y-1.5 bg-slate-950/80 border border-slate-700/80 rounded-lg"
                  >
                    <div className="font-bold text-amber-300">
                      {champClub
                        ? `🏆 ${champClub.city} ${champClub.name} Won the ${state.seasonYear} Gridiron Bowl`
                        : userEliminatedGame
                        ? `Eliminated in ${userEliminatedGame.round} (${userTeam.wins}-${userTeam.losses})`
                        : `Playoffs Active · ${po.roundNames?.[po.round] || 'Postseason'}`}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {champClub
                        ? 'Click Enter Offseason in the header to begin Stage 1/6.'
                        : 'Simulate or watch the remaining Playoff Bracket rounds to crown a league champion.'}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="py-8 text-center text-xs font-mono text-emerald-400">
                {state.phase} Active — Open Playoffs &amp; Schedule
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateTab('staff', 'gameplan');
            }}
            className="gm-btn-primary mt-3 w-full py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Game Plan</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
          );
        })()}

        {/* ROW 3 starts directly with Team & League Leaders, Fan Pulse & Beat Desk, and Draft Capital & Top Cap Hit Watch */}

        {/* CARD 5: TEAM & LEAGUE LEADERS */}
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between min-h-[265px]">
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#1f2b3e]">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  Team &amp; League Leaders
                </h3>
              </div>
              <button
                type="button"
                data-testid="dashboard-leaders-stats-link"
                onClick={() => onNavigateTab('stats')}
                className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
              >
                Leaders &amp; Stats <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isPreKickoffZeroGames && (
              <div
                data-testid="dashboard-pre-week1-stats-notice"
                className="mb-2 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono text-slate-400"
              >
                Season stats populate after Week 1 Kickoff.
              </div>
            )}

            <div className="space-y-1.5 text-xs font-mono">
              {[
                {
                  cat: 'PASS',
                  player: topQb,
                  stat: isPreKickoffZeroGames
                    ? '0 YDS · 0 TD'
                    : `${passYds.toLocaleString()} YDS · ${passTds} TD`,
                },
                {
                  cat: 'RUSH',
                  player: topRb,
                  stat: isPreKickoffZeroGames
                    ? '0 YDS · 0.0 YPC'
                    : `${rushYds.toLocaleString()} YDS · ${(
                        rushYds / Math.max(12, actualGamesPlayed * 15)
                      ).toFixed(1)} YPC`,
                },
                {
                  cat: 'REC',
                  player: topWr,
                  stat: isPreKickoffZeroGames
                    ? '0 YDS · 0 REC'
                    : `${recYds.toLocaleString()} YDS · ${Math.round(recYds / 13.4)} REC`,
                },
                {
                  cat: 'RUSH/D',
                  player: topDef,
                  stat: isPreKickoffZeroGames
                    ? '0.0 SACKS · 0 QBH'
                    : `${sacks.toFixed(1)} SACKS · ${Math.round(sacks * 2.4)} QBH`,
                },
              ].map((row) => (
                <div
                  key={row.cat}
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-400 shrink-0">
                      {row.cat}
                    </span>
                    <button
                      type="button"
                      data-testid={`dashboard-leader-player-${row.cat.toLowerCase().replace(/[^a-z]/g, '')}`}
                      onClick={() =>
                        onOpenRpgModal({
                          entityType: 'PLAYER',
                          entityId: row.player.id,
                        })
                      }
                      className="text-white hover:text-emerald-300 hover:underline underline-offset-2 font-sans font-semibold text-xs text-left leading-tight min-w-0 transition cursor-pointer"
                      title={`Inspect ${row.player.pos} ${row.player.name} (${row.player.ovr} OVR) Player Dossier`}
                    >
                      {row.player.pos} {row.player.name}{' '}
                      <span className="font-mono text-[10px] text-slate-400">({row.player.ovr})</span>
                    </button>
                  </div>
                  <span className="text-emerald-400 font-bold shrink-0 text-[11px] tabular-nums whitespace-nowrap ml-auto">
                    {row.stat}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2.5 mt-2 border-t border-[#1f2b3e] flex items-center justify-between text-[11px] font-mono text-slate-400 min-w-0">
            {(() => {
              const mvpTop = honors.categories.MVP?.[0];
              const mvpName = mvpTop?.name || topQb.name;
              const mvpAbbr = mvpTop?.teamAbbr || userTeam.abbr;
              const openMvpDossier = () => {
                if (!mvpTop || mvpTop.isUser || mvpTop.teamId === state.userTeamId) {
                  const matchedUserPlayer =
                    state.roster.find(
                      (p) => p.id === mvpTop?.id || p.name === mvpTop?.name
                    ) || topQb;
                  onOpenRpgModal({
                    entityType: 'PLAYER',
                    entityId: matchedUserPlayer.id,
                  });
                  return;
                }
                const rivalTeam = state.owners.find(
                  (o) => o.id === mvpTop.teamId || o.abbr === mvpTop.teamAbbr
                );
                onOpenRpgModal({
                  entityType: 'RIVAL_PLAYER',
                  entityId: mvpTop.id,
                  contextPayload: {
                    rivalPlayerName: mvpTop.name,
                    rivalPlayerPos: mvpTop.roleOrPos,
                    rivalPlayerOvr: mvpTop.ovr,
                    rivalTeamId: rivalTeam?.id || mvpTop.teamId,
                    rivalTeamAbbr: rivalTeam?.abbr || mvpTop.teamAbbr,
                    rivalTeamName: rivalTeam
                      ? `${rivalTeam.city} ${rivalTeam.name}`
                      : mvpTop.teamAbbr,
                  },
                });
              };
              return (
                <span className="truncate min-w-0">
                  {isPreKickoffZeroGames ? 'Preseason MVP Watch: ' : 'NFU MVP Frontrunner: '}
                  <button
                    type="button"
                    data-testid="dashboard-mvp-frontrunner-btn"
                    onClick={openMvpDossier}
                    title={`Inspect ${mvpName} (${mvpAbbr}) Player Dossier`}
                    className="font-bold text-amber-300 hover:text-amber-200 hover:underline underline-offset-2 transition cursor-pointer"
                  >
                    {mvpName} ({mvpAbbr})
                  </button>
                </span>
              );
            })()}
          </div>
        </div>

        {/* CARD 6: FAN PULSE, SOCIAL FEED & BEAT DESK (v7.6.6 DYNAMIC SOCIAL POOL + NEWS-SYNCED WIRE) */}
        {(() => {
          const mediaPulse = dashboardMediaPulse;
          const posts = mediaPulse.socialPosts;
          const activeIdx = posts.length > 0 ? socialPostIdx % posts.length : 0;
          const activePost = posts[activeIdx] || {
            templateId: 'fallback',
            persona: 'VERIFIED_PLAYER' as const,
            personaBadge: 'Verified Player',
            handle: `@${starPlayer.name.replace(/\s+/g, '')}Official`,
            displayName: starPlayer.name,
            verified: true,
            text: mediaPulse.playerPostText,
            branch: mediaPulse.branch,
          };
          const personaBadgeTone =
            activePost.persona === 'SUPERFAN'
              ? 'text-amber-300'
              : activePost.persona === 'LOCAL_PODCASTER'
              ? 'text-emerald-300'
              : 'text-sky-300';
          return (
            <div
              data-testid="dashboard-media-pulse-card"
              data-stage-sync={mediaPulse.stageKey}
              data-social-branch={mediaPulse.branch}
              data-radio-tier={state.localMedia?.flagshipRadioOption || 'HERITAGE_50KW_FAMILY'}
              className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between min-h-[265px] overflow-hidden"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-[#1f2b3e] gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Radio className="w-4 h-4 text-sky-400 shrink-0" />
                    <h3 className="text-[13px] font-bold text-white leading-snug">
                      Fan Pulse, Social Feed &amp; Beat Desk
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('league_news')}
                    className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    Media Wire <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Slot 1: Dynamic 3-Post Rotating Social Card (Verified Player / Superfan / Local Podcaster) */}
                <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="font-bold text-white flex items-center gap-1 min-w-0 truncate">
                      <span data-testid="dashboard-social-handle" className="truncate">
                        {activePost.handle}
                      </span>
                      {activePost.verified && (
                        <span className="text-sky-400 shrink-0" aria-label="Verified">
                          ✓
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono text-[10px] font-semibold ${personaBadgeTone}`}>
                        {activePost.personaBadge}
                      </span>
                      <div className="flex items-center gap-1" role="tablist" aria-label="Social feed posts">
                        {posts.map((p, idx) => {
                          const isActive = idx === activeIdx;
                          return (
                            <button
                              key={p.templateId}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              aria-label={`Show ${p.personaBadge} post`}
                              title={`${p.personaBadge} (${p.handle})`}
                              data-testid={`dashboard-social-dot-${idx}`}
                              onClick={() => {
                                setSocialPostIdx(idx);
                                setSocialCycleNonce((n) => n + 1);
                              }}
                              className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-sky-400 scale-110'
                                  : 'bg-slate-600 hover:bg-slate-400'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <p
                    key={`${mediaPulse.stageKey}-${activePost.templateId}`}
                    data-testid="dashboard-media-player-post"
                    className="text-xs text-slate-300 leading-snug gm-view-enter"
                  >
                    {activePost.text}
                  </p>
                </div>

                {/* Slot 2: Local Radio Quote Synced Directly to v7.6.5 News Engine */}
                <div
                  data-testid="dashboard-media-radio-quote"
                  className={`bg-[#0b101b]/70 border-l-2 pl-2.5 py-1 text-[11px] text-slate-300 italic leading-snug ${
                    state.localMedia?.flagshipRadioOption === 'SYNDICATED_SHOCK_JOCK'
                      ? 'border-rose-400'
                      : 'border-amber-400'
                  }`}
                >
                  &ldquo;{mediaPulse.radioStationLabel}: {mediaPulse.radioQuoteText}&rdquo;
                </div>

                {/* Slot 3: Press Room / Beat Desk Wire Synced Directly to v7.6.5 News & Live Alerts */}
                <div
                  data-testid="dashboard-media-wire-line"
                  title={`WIRE: ${mediaPulse.wireHeadline}`}
                  className="text-[11px] font-mono text-slate-400 truncate"
                >
                  WIRE: {mediaPulse.wireHeadline}
                </div>
              </div>

              <div className="pt-2.5 mt-2 border-t border-[#1f2b3e] flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 gap-x-2 gap-y-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('media')}
                  className="text-amber-300 hover:underline font-semibold cursor-pointer text-left leading-snug"
                >
                  Podium ({state.pressConference?.speaker || 'HC'}) &amp;{' '}
                  {(state.playerMediaRequests || []).filter((r) => !r.resolved).length} Media Reqs &rarr;
                </button>
                <span className="shrink-0">
                  Media Approval:{' '}
                  <strong className="text-emerald-400">
                    {state.fiveWayApproval?.mediaApproval ?? 74}%
                  </strong>
                </span>
              </div>
            </div>
          );
        })()}

        {/* CARD 7 (ROW 3 COL 3): DRAFT CAPITAL & TOP CAP HIT WATCH */}
        <div
          data-testid="dashboard-draft-cap-watch-card"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between min-h-[265px] overflow-hidden"
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-[#1f2b3e] gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-[13px] font-bold text-white leading-snug">
                  Draft Capital &amp; Top Cap Hit Watch
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('resigning')}
                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 shrink-0 cursor-pointer"
              >
                Re-signing <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold">
                {currentYearPicks.length} Next-Draft Picks
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
                {state.draftPicks.length} Total Pick Assets
              </span>
            </div>

            <div className="space-y-1.5 text-xs font-mono tabular-nums">
              {topCapHits.slice(0, 3).map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0"
                >
                  <button
                    type="button"
                    data-testid={`dashboard-cap-watch-player-${idx}`}
                    onClick={() =>
                      onOpenRpgModal({
                        entityType: 'PLAYER',
                        entityId: p.id,
                      })
                    }
                    title={`Inspect ${p.pos} ${p.name} (${p.ovr} OVR) Player Dossier`}
                    className="font-sans font-semibold text-white hover:text-emerald-300 hover:underline underline-offset-2 leading-snug text-left min-w-0 transition cursor-pointer"
                  >
                    {p.pos} {p.name} ({p.ovr} OVR)
                  </button>
                  <button
                    type="button"
                    data-testid={`dashboard-cap-watch-contract-btn-${idx}`}
                    onClick={() =>
                      onOpenPlayerModal(p, p.yearsLeft >= 2 ? 'restructure' : 'extend')
                    }
                    title={`Open CBA Contract Desk for ${p.name}`}
                    className="text-[11px] text-amber-300 hover:text-amber-200 hover:underline underline-offset-2 font-bold shrink-0 whitespace-nowrap transition cursor-pointer"
                  >
                    {fmtM2(p.capHit)} · {p.yearsLeft}y
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2.5 mt-2 border-t border-[#1f2b3e] flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => onNavigateTab('draft')}
              className="text-cyan-300 hover:underline font-semibold cursor-pointer text-left leading-snug"
            >
              Draft Board &amp; Projected 1–32 Order &rarr;
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('suite')}
              className="text-amber-300 hover:underline font-semibold cursor-pointer shrink-0"
            >
              👑 Owner&apos;s Suite &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* SYSTEM UPDATE 6.4: 11-POSITION 1ST-32ND NFU LEAGUE RANKING MATRIX */}
      <TeamPositionRankingsMatrixCard
        state={state}
        onOpenPersonDossier={onOpenRpgModal}
      />

      {/* Optional Expandable Full Inbox Drawer when user clicks "Open Executive Inbox" */}
      {showFullInboxDrawer && (
        <div className="bg-[#111827] border border-emerald-500/40 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#1f2b3e] pb-2.5">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-400" />
              <span>Full Executive Communications Archive ({state.inbox.length})</span>
            </div>
            <button
              onClick={() => setShowFullInboxDrawer(false)}
              className="text-xs font-mono text-slate-400 hover:text-white"
            >
              Close Drawer &times;
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {state.inbox.slice(0, 12).map((m) => (
              <div
                key={m.id}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>
                    Week {m.week} · {m.sender} ({m.role})
                  </span>
                  <span
                    className={
                      !m.resolved && m.choices
                        ? 'text-amber-400 font-bold'
                        : 'text-emerald-400'
                    }
                  >
                    {!m.resolved && m.choices ? 'Action Required' : 'Logged'}
                  </span>
                </div>
                <div className="text-xs font-bold text-white">{m.subject}</div>
                <p className="text-[11px] text-slate-300 whitespace-pre-line line-clamp-3">
                  {m.body}
                </p>
                {!m.resolved && m.choices && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.choices.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => onHandleMailChoice(m.id, c)}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-[#060911] font-bold text-[11px]"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STAGE C: 3 COLLAPSIBLE BOTTOM SUMMARY ACCORDIONS                    */}
      {/* =================================================================== */}
      <div className="space-y-2">
        {/* Accordion 1: Draft Capital Summary */}
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg overflow-hidden">
          <button
            onClick={() =>
              setOpenAccordion((prev) => (prev === 'draft' ? null : 'draft'))
            }
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#182235] transition"
          >
            <div className="flex items-center gap-2.5">
              <ChevronDown
                className={`w-4 h-4 text-emerald-400 transition-transform ${
                  openAccordion === 'draft' ? 'rotate-180' : ''
                }`}
              />
              <span className="text-xs font-bold text-white">
                1. Draft Capital Summary
              </span>
              <span className="text-xs font-mono text-slate-400">
                ({currentYearPicks.length} picks next draft,{' '}
                {futureYearPicks.length} future picks ·{' '}
                {state.draftPicks.length} total assets)
              </span>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">
              {openAccordion === 'draft' ? 'Collapse' : 'Expand'}
            </span>
          </button>
          {openAccordion === 'draft' && (
            <div className="p-4 bg-[#0b101b] border-t border-[#1f2b3e] space-y-3">
              <div className="flex flex-wrap gap-2">
                {state.draftPicks.map((pk) => (
                  <div
                    key={pk.id}
                    className="px-2.5 py-1.5 rounded bg-[#111827] border border-[#1f2b3e] font-mono text-xs"
                  >
                    <span className="text-emerald-400 font-bold">
                      {pk.year} Rd {pk.round}
                    </span>{' '}
                    <span className="text-slate-400">
                      (#{pk.overallSlot} · via {pk.fromTeamAbbr})
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => onNavigateTab('offseason_draft')}
                  className="text-xs font-mono text-emerald-400 hover:underline"
                >
                  Open Offseason War Room &amp; 320-Prospect Draft Board &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accordion 2: Top Cap Hits & Contract Watch */}
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg overflow-hidden">
          <button
            onClick={() =>
              setOpenAccordion((prev) => (prev === 'cap' ? null : 'cap'))
            }
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#182235] transition"
          >
            <div className="flex items-center gap-2.5">
              <ChevronDown
                className={`w-4 h-4 text-amber-400 transition-transform ${
                  openAccordion === 'cap' ? 'rotate-180' : ''
                }`}
              />
              <span className="text-xs font-bold text-white">
                2. Top Cap Hits &amp; Contract Watch
              </span>
              <span className="text-xs font-mono text-slate-400">
                (Top 5 highest cap charges &amp; expiring veteran stars)
              </span>
            </div>
            <span className="text-[11px] font-mono text-amber-400">
              {openAccordion === 'cap' ? 'Collapse' : 'Expand'}
            </span>
          </button>
          {openAccordion === 'cap' && (
            <div className="p-4 bg-[#0b101b] border-t border-[#1f2b3e]">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                {topCapHits.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5 font-mono text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold text-white truncate">
                        {p.pos} {p.name}
                      </span>
                      <span className="text-emerald-400 font-bold">
                        {p.ovr}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Cap Hit:{' '}
                      <strong className="text-white">{fmtM2(p.capHit)}</strong> ·{' '}
                      {p.yearsLeft}y left
                    </div>
                    <div className="flex items-center gap-1 pt-1">
                      <button
                        onClick={() =>
                          onOpenPlayerModal(
                            p,
                            p.yearsLeft >= 2 ? 'restructure' : 'extend'
                          )
                        }
                        className="flex-1 py-1 rounded bg-slate-800 hover:bg-emerald-600 hover:text-[#060911] text-emerald-300 text-[10px] font-sans font-semibold"
                      >
                        {p.yearsLeft >= 2 ? 'Restructure' : 'Extend'}
                      </button>
                      <button
                        onClick={() =>
                          onOpenRpgModal({
                            entityType: 'PLAYER',
                            entityId: p.id,
                          })
                        }
                        className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]"
                      >
                        Talk
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Accordion 3: Young Core & Rookie Development Watch */}
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg overflow-hidden">
          <button
            onClick={() =>
              setOpenAccordion((prev) => (prev === 'young' ? null : 'young'))
            }
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#182235] transition"
          >
            <div className="flex items-center gap-2.5">
              <ChevronDown
                className={`w-4 h-4 text-sky-400 transition-transform ${
                  openAccordion === 'young' ? 'rotate-180' : ''
                }`}
              />
              <span className="text-xs font-bold text-white">
                3. Young Core &amp; Rookie Development Watch
              </span>
              <span className="text-xs font-mono text-slate-400">
                (Top under-25 high-POT players &amp; Tier 5 assistant coach XP curve)
              </span>
            </div>
            <span className="text-[11px] font-mono text-sky-400">
              {openAccordion === 'young' ? 'Collapse' : 'Expand'}
            </span>
          </button>
          {openAccordion === 'young' && (
            <div className="p-4 bg-[#0b101b] border-t border-[#1f2b3e]">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {youngCore.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1 font-mono text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold text-white truncate">
                        {p.pos} {p.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Age {p.age}
                      </span>
                    </div>
                    <div className="text-[11px]">
                      <span className="text-white font-bold">{p.ovr} OVR</span>{' '}
                      &rarr;{' '}
                      <span className="text-emerald-400 font-bold">
                        {p.pot} POT
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#060911] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${p.xp || 25}%` }}
                        className="h-full bg-sky-400"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                      <span>XP {p.xp || 25}/100</span>
                      <button
                        onClick={() =>
                          onOpenRpgModal({
                            entityType: 'PLAYER',
                            entityId: p.id,
                          })
                        }
                        className="text-emerald-400 hover:underline"
                      >
                        Mentor
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. DEDICATED "COACHING ROOM & ROSTER MANAGEMENT" WORKSPACE (WITH 4+1 SUB-TABS)
// ============================================================================

interface CoachingRoomAndRosterHubProps {
  state: LeagueState;
  nextOpp: FranchiseOwner | null;
  activeSubTab: CoachingHubSubTabId;
  onSelectSubTab: (sub: CoachingHubSubTabId) => void;
  onSelectOffPlan: (plan: OffensiveGamePlanId) => void;
  onSelectDefPlan: (plan: DefensiveGamePlanId) => void;
  onSelectIntensity: (intensity: LeagueState['gamePlan']['practiceIntensity']) => void;
  onSwapDepthStrings: (slotId: string, swapType: '1_2' | '2_3' | '1_3') => void;
  onAssignSlotPlayer: (slotId: string, tier: 1 | 2 | 3, playerId: string) => void;
  onChangePracticeReps: (unit: 'OFF' | 'DEF' | 'ST', mode: PracticeRepMode) => void;
  onSetCampBattleRepMode: (battleId: string, mode: TrainingCampBattleRepMode) => void;
  onResolveCampBattle: (battleId: string) => void;
  onSelectJointPracticePartner: (rivalTeamId: string) => void;
  onRunJointPractice: () => void;
  onResolveCampBrawl: (choice: 'BACK_PLAYERS_SET_TONE' | 'CAPTAINS_BREAK_IT_UP') => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  renderRosterSpreadsheetView: () => React.ReactNode;
  // System Update 2.0 Callbacks
  onTrainCoachCareerSkill: (skillId: CoachCareerSkillId) => void;
  onSignFreeAgentFit?: (waiverPlayerId: string) => void;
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
  onSelectOffensePackage: (pkg: OffensiveSubPackageId) => void;
  onSelectDefensePackage: (pkg: DefensiveSubPackageId) => void;
  onChangeAutoSubThreshold: (thresholdPct: number) => void;
  onSelectPodiumSpeaker: (speaker: PodiumSpeakerId) => void;
  onSelectPodiumMood: (mood: PressConferenceMoodId) => void;
  onConductPressConference: () => void;
  onResolvePlayerMediaInterview: (
    requestId: string,
    decision: 'APPROVE_UNFILTERED' | 'APPROVE_PR_HANDLER' | 'DECLINE_BLACKOUT'
  ) => void;
  onGmAutoSignDepthTo53?: () => void;
  // System Update 3.3 Visual Depth Chart Board Callbacks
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
  // System Update 3.7 Tactile Depth Chart Callbacks
  onToggleDepthSlotLock?: (slotId: string) => void;
  onUndoLastDepthSwap?: () => void;
  onRevertToLastSundayLineup?: () => void;
  onToggleTwoWayGadgetRole?: (playerId: string, roleId?: TwoWayGadgetRoleId | null) => void;
  hideInternalTabs?: boolean;
}

export const CoachingRoomAndRosterHub: React.FC<CoachingRoomAndRosterHubProps> = ({
  state,
  nextOpp,
  activeSubTab,
  onSelectSubTab,
  onSelectOffPlan,
  onSelectDefPlan,
  onSelectIntensity,
  onSwapDepthStrings,
  onAssignSlotPlayer,
  onChangePracticeReps,
  onSetCampBattleRepMode,
  onResolveCampBattle,
  onSelectJointPracticePartner,
  onRunJointPractice,
  onResolveCampBrawl,
  onOpenRpgModal,
  renderRosterSpreadsheetView,
  onTrainCoachCareerSkill,
  onSignFreeAgentFit,
  onAssignDayDrill,
  onApplyPresetWeek,
  onSelectChristmasTravel,
  onSetAccessPolicy,
  onSelectOffensePackage,
  onSelectDefensePackage,
  onChangeAutoSubThreshold,
  onSelectPodiumSpeaker,
  onSelectPodiumMood,
  onConductPressConference,
  onResolvePlayerMediaInterview,
  onGmAutoSignDepthTo53,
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
  hideInternalTabs = false,
}) => {
  const [gamePlanSubView, setGamePlanSubView] = useState<
    'practice' | 'scouting' | 'formations'
  >('practice');
  const formatCoordinatorLabel = (rolePrefix: string, rawName: string) => {
    const isPromoted = /\(Promoted\)/i.test(rawName);
    const cleanName = rawName.replace(/\s*\(Promoted\)/gi, '').trim();
    return isPromoted
      ? `— ${rolePrefix} ${cleanName} [Promoted]`
      : `— ${rolePrefix} ${cleanName}`;
  };
  const report = evaluateCoachReport(state, nextOpp);
  const bearsMetrics = evaluateBears31StaffMetrics(state.staff);
  const hc = state.staff.find((s) => s.id === 'hc')!;
  const ahc = state.staff.find((s) => s.id === 'asst_hc');
  const oc = state.staff.find((s) => s.id === 'oc')!;
  const dc = state.staff.find((s) => s.id === 'dc')!;
  const cmo = state.staff.find((s) => s.id === 'cmo')!;
  const scout = state.staff.find((s) => s.id === 'scout')!;
  const dirResearch = state.staff.find((s) => s.id === 'dir_research_ops');

  const oppOffTendencyObj = nextOpp
    ? DEFENSIVE_GAME_PLANS.find((d) => d.id === nextOpp.offTendency)
    : null;
  const oppDefWeaknessObj = nextOpp
    ? OFFENSIVE_GAME_PLANS.find((o) => o.id === nextOpp.defWeakness)
    : null;

  const subTabs: { id: CoachingHubSubTabId; label: string; badge?: string }[] = [
    { id: 'briefing', label: 'Briefing', badge: `${state.lockerRoomChemistry}%` },
    { id: 'gameplan', label: 'Game Plan', badge: `+${report.simAdvantagePct.toFixed(1)}%` },
    { id: 'depth_chart', label: 'Depth Chart', badge: '25' },
    { id: 'position_battles', label: 'Battles', badge: `${state.trainingCamp?.battles?.length || 3}` },
    {
      id: 'roster_table',
      label: `Active ${state.rules?.activeRosterLimit || 53}`,
      badge: `${state.roster.length}/${getMaxRosterLimitForPhase(state)}`,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Sub-Tab Pill Navigation Header (hidden when hosted inside BS-Football Roster/Staff shell) */}
      {!hideInternalTabs && (
      <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h3 className="text-base font-bold text-white">Coaching &amp; Roster</h3>
          </div>
          {onGmAutoSignDepthTo53 && (
            <button
              type="button"
              onClick={onGmAutoSignDepthTo53}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title={`GM automatically fills ${state.rules?.activeRosterLimit || 53}/${state.rules?.activeRosterLimit || 53} & meets the ${Math.round((state.rules?.cbaFloorPct || 0.89) * 100)}% CBA Spending Floor at Stage 6 or Regular Season`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Auto-Fill {state.rules?.activeRosterLimit || 53} ({state.roster.length}/{getMaxRosterLimitForPhase(state)})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#060911] p-1.5 rounded-lg border border-[#1f2b3e]">
          {subTabs.map((st) => {
            const active = activeSubTab === st.id;
            return (
              <button
                key={st.id}
                onClick={() => onSelectSubTab(st.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-[#060911] font-bold shadow'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                <span>{st.label}</span>
                {st.badge && (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                      active
                        ? 'bg-[#060911] text-emerald-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {st.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 1: COACH'S INTELLIGENCE BRIEFING & JOINT HC/GM DOSSIER   */}
      {/* ================================================================= */}
      {activeSubTab === 'briefing' && (
        <div className="space-y-4">
          <JointHcGmConditionDossierPanel
            state={state}
            nextOpp={nextOpp}
            onOpenRpgModal={onOpenRpgModal}
            onTrainCoachCareerSkill={onTrainCoachCareerSkill}
            onSignFreeAgentFit={onSignFreeAgentFit}
          />

          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
          <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-emerald-400">
                Sub-View 1 · Executive Football Briefing
              </div>
              <h4 className="text-sm font-bold text-white">
                HC State of the Team, OC/DC Tactical Audit &amp; CMO Medical Triage
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  onOpenRpgModal({ entityType: 'STAFF', entityId: 'hc' })
                }
                className="px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 text-xs font-semibold inline-flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Talk to HC {hc.name}
              </button>
              {ahc && (
                <button
                  onClick={() =>
                    onOpenRpgModal({ entityType: 'STAFF', entityId: 'asst_hc' })
                  }
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-[#060911] text-xs font-semibold inline-flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Talk to AHC {ahc.name}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#1f2b3e]">
            {/* Column 1: HC State of the Team */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-emerald-400" />
                  HC State of the Team ({hc.name})
                </span>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {hc.rating} OVR
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500">Locker Room Chemistry</div>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">
                    {state.lockerRoomChemistry}% Cohesion
                  </div>
                </div>
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500">Weakest Depth Unit</div>
                  <div className="text-amber-400 font-bold text-xs mt-1 truncate">
                    {report.weakestUnit.name} ({report.weakestUnit.avgOvr})
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                <div className="text-slate-400 font-mono mb-1">
                  Flagged Unit Starters:
                </div>
                <div className="font-mono text-white">
                  {report.weakestUnit.starterNames}
                </div>
              </div>

              <div>
                <div className="text-xs font-mono text-slate-400 mb-1.5">
                  Weekly Practice Intensity Directive
                </div>
                <div className="flex gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
                  {(
                    [
                      'Light Walkthrough',
                      'Balanced Pro',
                      'Full-Pads Grind',
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => onSelectIntensity(mode)}
                      className={`flex-1 py-1.5 px-2 rounded text-[11px] font-semibold transition whitespace-nowrap ${
                        state.gamePlan.practiceIntensity === mode
                          ? 'bg-emerald-600 text-[#060911] font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {mode === 'Light Walkthrough'
                        ? 'Light (-Fatigue)'
                        : mode === 'Balanced Pro'
                        ? 'Balanced'
                        : 'Full-Pads (+XP)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: OC & DC Tactical Audit */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-sky-400" />
                  OC &amp; DC Tactical Audit
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      onOpenRpgModal({ entityType: 'STAFF', entityId: 'oc' })
                    }
                    className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-[#060911] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <MessageSquare className="w-3 h-3" />
                    OC
                  </button>
                  <button
                    onClick={() =>
                      onOpenRpgModal({ entityType: 'STAFF', entityId: 'dc' })
                    }
                    className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-[#060911] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <MessageSquare className="w-3 h-3" />
                    DC
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">PASS PROT</div>
                  <div className="text-emerald-400 font-bold text-sm mt-0.5">
                    {report.passProtGrade} ({report.passProtScore})
                  </div>
                </div>
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">RED ZONE</div>
                  <div className="text-white font-bold text-sm mt-0.5">
                    {report.redZonePct}%
                  </div>
                </div>
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">RUN STOP</div>
                  <div className="text-sky-400 font-bold text-sm mt-0.5">
                    {report.runStopPct}%
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-300 space-y-2 leading-relaxed bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                <div>
                  <span className="text-emerald-400 font-mono font-bold">
                    OC {oc.name} ({oc.rating} OVR):
                  </span>{' '}
                  Scheme adaptation at {oc.schemeAdaptation}%. Pocket protection
                  holds{' '}
                  {report.passProtScore >= 82
                    ? 'cleanly against 5-man blitz pressures.'
                    : 'vulnerable to interior A-gap blitzes.'}
                </div>
                <div>
                  <span className="text-sky-400 font-mono font-bold">
                    DC {dc.name} ({dc.rating} OVR):
                  </span>{' '}
                  Front seven stops the run at {report.runStopPct}% efficiency on
                  early downs.
                </div>
                {dirResearch && (
                  <div className="pt-1 border-t border-[#1f2b3e] flex items-center justify-between text-[11px] font-mono text-purple-300">
                    <span>
                      Tier 6 Research ({dirResearch.name}): +
                      {bearsMetrics.tier6Analytics4thDownWinProbPct}% 4th-Down
                      Win Prob
                    </span>
                    <button
                      onClick={() =>
                        onOpenRpgModal({
                          entityType: 'STAFF',
                          entityId: 'dir_research_ops',
                        })
                      }
                      className="underline hover:text-white"
                    >
                      Talk
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Column 3: CMO Medical Triage */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-rose-400" />
                  CMO Medical Triage ({cmo.name})
                </span>
                <button
                  onClick={() =>
                    onOpenRpgModal({ entityType: 'STAFF', entityId: 'cmo' })
                  }
                  className="px-2 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <MessageSquare className="w-3 h-3" />
                  Talk to CMO
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">STARTERS OUT</div>
                  <div
                    className={`font-bold text-sm mt-0.5 ${
                      report.injuredStarters.length > 0
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {report.injuredStarters.length} Out
                  </div>
                </div>
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">SNAP LIMITS</div>
                  <div className="text-amber-400 font-bold text-sm mt-0.5">
                    {report.pitchCountPlayers.length} Active
                  </div>
                </div>
                <div className="bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                  <div className="text-slate-500 text-[10px]">S&amp;C SHIELD</div>
                  <div className="text-emerald-400 font-bold text-sm mt-0.5">
                    -{bearsMetrics.tier6ScSoftTissuePreventionPct}% Inj
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-300 space-y-2 bg-[#0b101b] p-3 rounded-lg border border-[#1f2b3e]">
                {report.injuredStarters.length > 0 ? (
                  <div className="space-y-1">
                    <div className="text-rose-400 font-semibold">
                      Injured Starters (Click to Talk):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {report.injuredStarters.map((p) => (
                        <button
                          key={p.id}
                          onClick={() =>
                            onOpenRpgModal({
                              entityType: 'PLAYER',
                              entityId: p.id,
                            })
                          }
                          className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500 hover:text-white text-[11px] font-mono"
                        >
                          {p.pos} {p.name} ({p.injuryType}, {p.injuryWeeks}w)
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-emerald-400">
                    All 1st-string depth chart starters are cleared for full
                    Sunday snaps.
                  </div>
                )}

                {report.pitchCountPlayers.length > 0 && (
                  <div className="pt-1 border-t border-[#1f2b3e]">
                    <div className="text-slate-400 text-[11px] mb-1">
                      Limited Snap Count Workload:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {report.pitchCountPlayers.slice(0, 4).map((p) => (
                        <button
                          key={p.id}
                          onClick={() =>
                            onOpenRpgModal({
                              entityType: 'PLAYER',
                              entityId: p.id,
                            })
                          }
                          className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-[#060911] text-[11px] font-mono"
                        >
                          {p.pos} {p.name} ({p.durability} DUR)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STAFF -> GAME PLAN: 3 CRISP SINGLE-ROW SUB-TABS (v7.2.1)          */}
      {/* ================================================================= */}
      {activeSubTab === 'gameplan' && (
        <div className="space-y-4">
          <div
            data-testid="gameplan-single-row-subnav"
            className="flex flex-nowrap overflow-x-auto gap-1.5 bg-[#060911] p-1 rounded-xl border border-[#1f2b3e] w-fit max-w-full"
            role="tablist"
            aria-label="Game Plan Sub-View Navigation"
          >
            {(
              [
                { id: 'practice', label: 'Practice Planner' },
                { id: 'scouting', label: 'Game Plan' },
                { id: 'formations', label: 'Formation Packages' },
              ] as const
            ).map((pill) => {
              const active = gamePlanSubView === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`subtab-gameplan-${pill.id}`}
                  onClick={() => setGamePlanSubView(pill.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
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

          {gamePlanSubView === 'practice' && (
            <MondayToFridayPracticeAndFilmPlanner
              state={state}
              onAssignDayDrill={onAssignDayDrill}
              onApplyPresetWeek={onApplyPresetWeek}
              onSelectChristmasTravel={onSelectChristmasTravel}
              onSetAccessPolicy={onSetAccessPolicy}
            />
          )}

          {gamePlanSubView === 'scouting' && (
            <div
              data-testid="gameplan-scouting-panel"
              className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1f2b3e]">
                <div>
                  <div className="text-xs font-mono text-emerald-400">
                    Sub-View 2 · Advance Tape &amp; Scheme Counter Matrix
                  </div>
                  <h4 className="text-base font-bold text-white">
                    Weekly Game Plan &amp; Opponent Scouting{' '}
                    {nextOpp
                      ? `vs ${nextOpp.city} ${nextOpp.name} (${nextOpp.ovr} OVR)`
                      : ''}
                  </h4>
                  {nextOpp && (
                    <p className="text-xs text-slate-300 font-mono mt-1">
                      Head Scout ({scout.name}) &amp; Tier 6 QC Advance Tape: Opponent
                      Defense is vulnerable to{' '}
                      <strong className="text-emerald-400">
                        {oppDefWeaknessObj?.title}
                      </strong>{' '}
                      · Opponent Offense leans on{' '}
                      <strong className="text-sky-400">
                        {oppOffTendencyObj?.countersTendency}
                      </strong>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRpgModal({ entityType: 'STAFF', entityId: 'scout' })
                    }
                    className="px-2.5 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Talk to Head Scout ({scout.name})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRpgModal({ entityType: 'STAFF', entityId: 'off_qc_1' })
                    }
                    className="px-2.5 py-1.5 rounded bg-purple-500/15 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Talk to Tier 6 QC Scout (+
                    {bearsMetrics.tier6QcCounterEfficiencyBonusPct.toFixed(1)}% Edge)
                  </button>
                  <div className="px-3 py-1.5 rounded-lg bg-[#0b101b] border border-emerald-500/40 font-mono text-xs text-emerald-400 font-bold">
                    Live Sim Advantage: +{report.simAdvantagePct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Offensive Game Plans (4 cards) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-400 gap-2">
                    <span data-testid="gameplan-oc-heading">
                      1. Offensive Game Plan {formatCoordinatorLabel('OC', oc.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal({ entityType: 'STAFF', entityId: 'oc' })
                      }
                      className="text-[11px] font-mono underline hover:text-white shrink-0 cursor-pointer"
                    >
                      Meet OC {oc.name.replace(/\s*\(Promoted\)/gi, '').trim()} &rarr;
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {OFFENSIVE_GAME_PLANS.map((plan) => {
                      const active = state.gamePlan.offensivePlan === plan.id;
                      const isCounter = nextOpp && nextOpp.defWeakness === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => onSelectOffPlan(plan.id)}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'bg-emerald-600/20 border-emerald-500 shadow-md'
                              : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-white">
                            <span>{plan.title}</span>
                            {isCounter && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px] font-mono text-emerald-300 border border-emerald-500/40">
                                SCOUT COUNTER
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                            {plan.desc}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-2">
                            Key Unit: {plan.focusUnit} · Targets: {plan.targetWeakness}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Defensive Game Plans (4 cards) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-sky-400 gap-2">
                    <span data-testid="gameplan-dc-heading">
                      2. Defensive Game Plan {formatCoordinatorLabel('DC', dc.name)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal({ entityType: 'STAFF', entityId: 'dc' })
                      }
                      className="text-[11px] font-mono underline hover:text-white shrink-0 cursor-pointer"
                    >
                      Meet DC {dc.name.replace(/\s*\(Promoted\)/gi, '').trim()} &rarr;
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {DEFENSIVE_GAME_PLANS.map((plan) => {
                      const active = state.gamePlan.defensivePlan === plan.id;
                      const isCounter = nextOpp && nextOpp.offTendency === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => onSelectDefPlan(plan.id)}
                          className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'bg-sky-600/20 border-sky-500 shadow-md'
                              : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-white">
                            <span>{plan.title}</span>
                            {isCounter && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-[10px] font-mono text-sky-300 border border-sky-500/40">
                                SCOUT COUNTER
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                            {plan.desc}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-2">
                            Counters: {plan.countersTendency}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {gamePlanSubView === 'formations' && (
            <FormationSubstitutionPackagesPanel
              state={state}
              onSelectOffensePackage={onSelectOffensePackage}
              onSelectDefensePackage={onSelectDefensePackage}
              onChangeAutoSubThreshold={onChangeAutoSubThreshold}
            />
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* ROSTER -> DEPTH CHART: VISUAL/MATRIX DEPTH CHART AT TOP (4.2.4)   */}
      {/* ================================================================= */}
      {activeSubTab === 'depth_chart' && (
        <div className="space-y-4">
          <InteractiveDepthChartPanel
            state={state}
            nextOpp={nextOpp}
            onSwapStrings={onSwapDepthStrings}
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
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 4: POSITION BATTLES & JOINT PRACTICES                    */}
      {/* ================================================================= */}
      {activeSubTab === 'position_battles' && (
        <div className="space-y-4">
          {/* Quick RPG Talk Buttons for Active Battle Starters & Challengers */}
          {state.trainingCamp?.battles &&
            state.trainingCamp.battles.length > 0 && (
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-amber-300">
                  Meet Face-to-Face with Position Battle Competitors:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {state.trainingCamp.battles.map((b) => {
                    const starterObj = state.roster.find((p) => p.id === b.starterId);
                    const challengerObj = state.roster.find((p) => p.id === b.challengerId);
                    return (
                      <React.Fragment key={b.id}>
                        <button
                          onClick={() =>
                            onOpenRpgModal({
                              entityType: 'PLAYER',
                              entityId: b.starterId,
                            })
                          }
                          className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/30 text-[11px] font-mono inline-flex items-center gap-1"
                        >
                          <MessageSquare className="w-3 h-3" />
                          {b.slotLabel} Vet: {starterObj?.name || 'Starter'}
                        </button>
                        <button
                          onClick={() =>
                            onOpenRpgModal({
                              entityType: 'PLAYER',
                              entityId: b.challengerId,
                            })
                          }
                          className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/30 text-[11px] font-mono inline-flex items-center gap-1"
                        >
                          <MessageSquare className="w-3 h-3" />
                          {b.slotLabel} Challenger: {challengerObj?.name || 'Challenger'}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            )}

          <AugustTrainingCampAndJointPracticePanel
            state={state}
            onSetCampBattleRepMode={onSetCampBattleRepMode}
            onResolveCampBattle={onResolveCampBattle}
            onSelectJointPracticePartner={onSelectJointPracticePartner}
            onRunJointPractice={onRunJointPractice}
            onResolveCampBrawl={onResolveCampBrawl}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 5: 53-MAN ROSTER & CONTRACT SPREADSHEET                  */}
      {/* ================================================================= */}
      {activeSubTab === 'roster_table' && renderRosterSpreadsheetView()}
    </div>
  );
};

// ============================================================================
// 5. OFFSEASON WAR ROOM, APPENDIX V COMP PICKS & 7-ROUND DRAFT BOARD PANEL
// ============================================================================

interface OffseasonWarRoomAndDraftPanelProps {
  state: LeagueState;
  onDraftProspectToRoster: (prospectId: string) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onNavigateTab: (tab: NavTabId) => void;
  onToggleTop30Visit?: (prospectId: string) => void;
  onAdvanceOffseasonStage?: () => void;
  onSelectOffseasonStage?: (stageNum: number) => void;
  onReSignExpiringPlayer?: (playerId: string, years: number) => void;
  onApplyFranchiseOrTransitionTag?: (
    playerId: string,
    tagType: 'FRANCHISE' | 'TRANSITION'
  ) => void;
  onLetExpiringPlayerWalkForCompPick?: (playerId: string) => void;
  onAutoTrimRosterTo53?: () => void;
}

export const OffseasonWarRoomAndDraftPanel: React.FC<
  OffseasonWarRoomAndDraftPanelProps
> = ({
  state,
  onDraftProspectToRoster,
  onOpenRpgModal,
  onNavigateTab,
  onToggleTop30Visit,
  onAdvanceOffseasonStage,
  onSelectOffseasonStage,
  onReSignExpiringPlayer,
  onApplyFranchiseOrTransitionTag,
  onLetExpiringPlayerWalkForCompPick,
  onAutoTrimRosterTo53,
}) => {
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [holdoutFilter, setHoldoutFilter] = useState<'ALL' | 'EXPIRING' | 'DISGRUNTLED'>('ALL');
  const [localVisitedIds, setLocalVisitedIds] = useState<Record<string, boolean>>({});
  const [activeStageTab, setActiveStageTab] = useState<number>(() =>
    state.phase === 'Offseason' ? Math.max(1, Math.min(6, state.week)) : 5
  );

  useEffect(() => {
    if (state.phase === 'Offseason') {
      setActiveStageTab(Math.max(1, Math.min(6, state.week)));
    }
  }, [state.phase, state.week]);

  const visitedIds = state.top30VisitedProspectIds || localVisitedIds;
  const maxRosterLimit = getMaxRosterLimitForPhase(state);
  const currentStageMeta = getOffseasonStageMeta(state);
  const expiringPool = state.expiringContractsPool || [];
  const pendingExpiring = expiringPool.filter((e) => e.status === 'PENDING_DECISION');

  const prospects = (state.customDraftClass || []).filter((p) => {
    if (posFilter === 'ALL') return true;
    if (posFilter === 'OFF') return ['QB', 'RB', 'WR', 'TE', 'OL'].includes(p.pos);
    if (posFilter === 'DEF') return ['DL', 'LB', 'CB', 'S', 'DB'].includes(p.pos);
    if (posFilter === 'ST') return ['K', 'P'].includes(p.pos);
    return p.pos === posFilter;
  });
  const visitedCount = Object.values(visitedIds).filter(Boolean).length;

  const holdoutCandidates = state.roster.filter((p) => {
    if (holdoutFilter === 'EXPIRING') return p.yearsLeft <= 1;
    if (holdoutFilter === 'DISGRUNTLED') return p.morale < 65 || p.onTradeBlock;
    return (p.ovr >= 80 && p.yearsLeft <= 1) || p.morale < 65 || p.onTradeBlock;
  });

  const stagePillDefs = [
    { stage: 1, label: '1. Staff Carousel' },
    { stage: 2, label: '2. Tags & Expiring' },
    { stage: 3, label: '3. Combine & Pro Days' },
    { stage: 4, label: '4. Free Agency' },
    { stage: 5, label: '5. 7-Round Draft' },
    { stage: 6, label: '6. Camp Cutdowns' },
  ];

  const sortedByOvrLowToHigh = [...state.roster].sort((a, b) => a.ovr - b.ovr);

  return (
    <div className="space-y-4">
      {/* SYSTEM UPDATE 3.0: FOCUSED 6-STAGE OFFSEASON COMMAND BAR & HORIZONTAL SUB-TAB PILLS */}
      <div className="bg-[#111827] border border-emerald-500/40 rounded-xl p-4 space-y-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
              {state.seasonYear} Offseason War Room · 90-Man Offseason Cap ({state.roster.length}/{maxRosterLimit} Active)
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              {state.phase === 'Offseason'
                ? currentStageMeta.fullTitle
                : `${state.seasonYear} Offseason War Room & Draft Board (In-Season Scouting Preview)`}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {OFFSEASON_6_STAGES_META[activeStageTab - 1]?.description || currentStageMeta.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="px-2.5 py-1 rounded bg-[#0b101b] border border-[#1f2b3e] text-slate-300">
                Expiring: <strong className="text-amber-400">{pendingExpiring.length}</strong>
              </span>
              <span className="px-2.5 py-1 rounded bg-[#0b101b] border border-[#1f2b3e] text-slate-300">
                Top-30: <strong className="text-emerald-400">{visitedCount}/30</strong>
              </span>
              <span className="px-2.5 py-1 rounded bg-[#0b101b] border border-[#1f2b3e] text-slate-300">
                Picks: <strong className="text-white">{state.draftPicks.length}</strong>
              </span>
            </div>
            {state.roster.length > 53 && onAutoTrimRosterTo53 && (
              <button
                type="button"
                onClick={onAutoTrimRosterTo53}
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
              >
                Trim {state.roster.length} &rarr; 53-Man
              </button>
            )}
            {state.phase === 'Offseason' && onAdvanceOffseasonStage && (
              <button
                type="button"
                onClick={onAdvanceOffseasonStage}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer shadow-md"
              >
                {state.week < 6
                  ? `Advance Stage (${state.week}/6 -> ${state.week + 1}/6)`
                  : `Launch ${state.seasonYear} Week 1 Kickoff`}
              </button>
            )}
          </div>
        </div>

        {/* 6 Horizontal Stage Sub-Tab Pills (One-Screen, One-Job) */}
        <div
          className="flex flex-wrap gap-1.5 bg-[#060911] p-1.5 rounded-xl border border-[#1f2b3e]"
          role="tablist"
          aria-label="Offseason War Room Stage Navigation"
        >
          {stagePillDefs.map((sp) => {
            const isViewing = activeStageTab === sp.stage;
            const isLiveStage = state.phase === 'Offseason' && state.week === sp.stage;
            const isCompleted = state.phase === 'Offseason' && state.week > sp.stage;
            return (
              <button
                key={sp.stage}
                type="button"
                role="tab"
                aria-selected={isViewing}
                data-testid={`subtab-offseason-stage-${sp.stage}`}
                onClick={() => {
                  setActiveStageTab(sp.stage);
                  if (state.phase === 'Offseason' && onSelectOffseasonStage) {
                    onSelectOffseasonStage(sp.stage);
                  }
                }}
                className={`flex-1 min-w-[140px] px-3 py-2 rounded-lg font-mono text-xs font-bold transition flex items-center justify-between gap-1.5 cursor-pointer ${
                  isViewing
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : isLiveStage
                    ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:text-white'
                    : isCompleted
                    ? 'bg-[#111827] text-emerald-400/90 hover:text-white'
                    : 'bg-[#0b101b] text-slate-400 hover:text-white hover:bg-[#111827]'
                }`}
              >
                <span className="truncate">{sp.label}</span>
                {isLiveStage && !isViewing && (
                  <span className="px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] shrink-0">
                    LIVE
                  </span>
                )}
                {isCompleted && !isViewing && (
                  <span className="text-emerald-400 text-[10px] shrink-0">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* STAGE 1: STAFF CAROUSEL & BLACK MONDAY HEADQUARTERS */}
      {activeStageTab === 1 && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
            <div>
              <div className="text-xs font-mono text-emerald-400 font-bold uppercase">
                Stage 1/6 · Black Monday Coaching Carousel &amp; Front Office Evaluations
              </div>
              <h4 className="text-base font-bold text-white mt-0.5">
                31-Coach Staff Retention, Coordinator Poaching Defense &amp; C-Suite Review
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('staff')}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
              >
                Open 31-Coach Staff &amp; Carousel &rarr;
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('finance')}
                className="px-3.5 py-2 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-xs cursor-pointer"
              >
                Review C-Suite Dossier &rarr;
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(state.staff || []).slice(0, 9).map((st) => (
              <div
                key={st.id}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                    {st.role}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5">{st.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    OVR {st.rating} · Salary {fmtM2(st.salary)} · Rel {st.ownerRelationship}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRpgModal({ entityType: 'STAFF', entityId: st.id })}
                  className="px-2.5 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <MessageSquare className="w-3 h-3" />
                  Meet
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STAGE 2: TAGS, EXPIRING CONTRACTS & HOLD-IN NEGOTIATIONS */}
      {activeStageTab === 2 && (
        <div className="space-y-4">
          <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-3">
              <div>
                <div className="text-xs font-mono text-amber-400 font-bold uppercase">
                  Stage 2/6 · Expiring Contracts &amp; Exclusive Franchise / Transition Tag Window ({pendingExpiring.length} Unsigned / {expiringPool.length} Total)
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Players whose contracts reached 0 years left move into this re-signing &amp; tag window so you can re-sign stars, apply 1 Franchise/Transition Tag, or collect Appendix V Compensatory Picks.
                </p>
              </div>
              <div className="text-xs font-mono">
                Franchise Tag Status:{' '}
                {state.franchiseTagUsedThisOffseason ? (
                  <span className="px-2 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold">
                    USED ({state.franchiseTaggedPlayerName || 'Tagged'})
                  </span>
                ) : (
                  <span className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold">
                    1 TAG AVAILABLE
                  </span>
                )}
              </div>
            </div>

            {expiringPool.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {expiringPool.map((item) => {
                  const p = item.player;
                  const isPending = item.status === 'PENDING_DECISION';
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                        isPending
                          ? 'bg-[#0b101b] border-[#1f2b3e]'
                          : item.status === 'RE_SIGNED' ||
                            item.status === 'FRANCHISE_TAGGED' ||
                            item.status === 'TRANSITION_TAGGED'
                          ? 'bg-emerald-950/25 border-emerald-500/40'
                          : 'bg-slate-950/60 border-slate-800 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">
                            <span className="text-emerald-400 font-mono mr-1">{p.pos}</span>
                            {p.name} ({p.ovr} OVR · Age {p.age})
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                              isPending
                                ? 'bg-amber-500/20 text-amber-300'
                                : item.status === 'DEPARTED_UFA'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {item.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-1 space-y-0.5">
                          <div>
                            Market Demand: <strong className="text-white">{fmtM2(item.marketAavDemandM)}/yr</strong> · Prior:{' '}
                            {fmtM2(item.priorBaseSalaryM)}
                          </div>
                          <div>
                            Franchise Tag (1-Yr):{' '}
                            <strong className="text-amber-300">{fmtM2(item.franchiseTagCost1YrM)}</strong> · Transition:{' '}
                            <strong className="text-sky-300">{fmtM2(item.transitionTagCost1YrM)}</strong>
                          </div>
                          <div>
                            Rival UFA Bidder:{' '}
                            <strong className="text-rose-300">
                              {item.rivalAiTopBidderAbbr} ({fmtM2(item.rivalAiTopOfferAavM)}/yr)
                            </strong>{' '}
                            · Comp Pick: <strong className="text-emerald-400">{item.compPickTierProjected}</strong>
                          </div>
                        </div>
                      </div>

                      {isPending && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#1f2b3e]">
                          <button
                            type="button"
                            onClick={() => onReSignExpiringPlayer && onReSignExpiringPlayer(p.id, 3)}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                          >
                            Re-Sign 3-Yr ({fmtM2(item.marketAavDemandM)}/yr)
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(state.franchiseTagUsedThisOffseason)}
                            onClick={() =>
                              onApplyFranchiseOrTransitionTag &&
                              onApplyFranchiseOrTransitionTag(p.id, 'FRANCHISE')
                            }
                            className={`px-2 py-1 rounded font-mono font-bold text-[11px] ${
                              state.franchiseTagUsedThisOffseason
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 cursor-pointer'
                            }`}
                          >
                            Franchise Tag
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(state.franchiseTagUsedThisOffseason)}
                            onClick={() =>
                              onApplyFranchiseOrTransitionTag &&
                              onApplyFranchiseOrTransitionTag(p.id, 'TRANSITION')
                            }
                            className={`px-2 py-1 rounded font-mono font-bold text-[11px] ${
                              state.franchiseTagUsedThisOffseason
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/40 cursor-pointer'
                            }`}
                          >
                            Transition Tag
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onLetExpiringPlayerWalkForCompPick &&
                              onLetExpiringPlayerWalkForCompPick(p.id)
                            }
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white font-mono text-[11px] cursor-pointer ml-auto"
                          >
                            Let Walk ({item.compPickTierProjected})
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-xs font-mono text-slate-400">
                No players are currently in the Offseason Expiring Contracts pool. When the League Year rolls over from Playoffs Week 5 into Offseason Stage 1, players with 0 years remaining will populate here for Re-Signing &amp; Franchise Tagging.
              </div>
            )}
          </div>

          {/* Contract Year Hold-In Watch */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-white">
                Contract Year Hold-In Watch &amp; Pending Free Agents ({holdoutCandidates.length} Players)
              </h4>
              <div className="flex items-center gap-2">
                <div className="flex gap-1 bg-[#0b101b] p-1 rounded border border-[#1f2b3e]">
                  {(['ALL', 'EXPIRING', 'DISGRUNTLED'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setHoldoutFilter(f)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${
                        holdoutFilter === f
                          ? 'bg-emerald-600 text-[#060911]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('cap_incentives')}
                  className="text-xs font-mono text-emerald-400 hover:underline cursor-pointer"
                >
                  Open CBA Cap Room &rarr;
                </button>
              </div>
            </div>
            {holdoutCandidates.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {holdoutCandidates.slice(0, 12).map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id })}
                        className="text-xs font-bold text-white hover:text-amber-300 underline decoration-dotted underline-offset-4 text-left cursor-pointer"
                      >
                        {p.pos} {p.name} ({p.ovr} OVR)
                      </button>
                      <div className="text-[11px] font-mono text-slate-400">
                        {p.personalityArchetype} · Base {fmtM2(p.baseSalary)} · {p.yearsLeft} yr left · Morale {p.morale}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id })}
                      className="px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Negotiate
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                All 80+ OVR starters are locked into multi-year contracts.
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGE 3: NFU COMBINE, PRO DAYS & TOP-30 PRIVATE VISITS */}
      {activeStageTab === 3 && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
          <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-cyan-400 font-bold uppercase">
                Stage 3/6 · Indianapolis Combine, Pro Days &amp; Top-30 Facility Visits ({visitedCount}/30 Used)
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">
                Strip Scouting Fog-of-War, Inspect 40-Yard Combine Testing &amp; Medical Red Flags
              </h4>
            </div>
            <div className="flex flex-wrap gap-1">
              {['ALL', 'OFF', 'DEF', 'ST', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                    posFilter === pos
                      ? 'bg-emerald-600 text-[#060911]'
                      : 'bg-[#111827] text-slate-400 hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e] shadow">
                <tr>
                  <th className="p-3">RK</th>
                  <th className="p-3">POS</th>
                  <th className="p-3">PROSPECT</th>
                  <th className="p-3">COLLEGE</th>
                  <th className="p-3">40-YD DASH</th>
                  <th className="p-3">MEDICAL</th>
                  <th className="p-3">OVR</th>
                  <th className="p-3">POT CEILING</th>
                  <th className="p-3 text-right">COMBINE VISIT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {prospects.slice(0, 60).map((pr) => {
                  const visited = Boolean(visitedIds[pr.id]);
                  return (
                    <tr key={pr.id} className="hover:bg-[#182235]/60">
                      <td className="p-3 font-bold text-slate-400">#{pr.rank}</td>
                      <td className="p-3 font-bold text-emerald-400">{pr.pos}</td>
                      <td className="p-3 font-sans font-bold text-white">{pr.name}</td>
                      <td className="p-3 font-sans text-slate-300">{pr.college}</td>
                      <td className="p-3 text-cyan-300 font-bold">{pr.fortyYardDash.toFixed(2)}s</td>
                      <td className="p-3">
                        <span
                          className={
                            pr.medicalGrade.includes('A')
                              ? 'text-emerald-400'
                              : pr.medicalGrade.includes('B')
                              ? 'text-amber-300'
                              : 'text-rose-400 font-bold'
                          }
                        >
                          {pr.medicalGrade}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-white">{pr.ovr}</td>
                      <td className="p-3">
                        {visited ? (
                          <span className="text-emerald-400 font-bold">{pr.pot} POT ★</span>
                        ) : (
                          <span className="text-slate-400">
                            {Math.max(pr.ovr, pr.pot - 4)}-{Math.min(99, pr.pot + 3)}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={visited || visitedCount >= 30}
                          onClick={() => {
                            if (onToggleTop30Visit) {
                              onToggleTop30Visit(pr.id);
                            } else {
                              setLocalVisitedIds((prev) => ({ ...prev, [pr.id]: true }));
                            }
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold cursor-pointer ${
                            visited
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                              : 'bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40'
                          }`}
                        >
                          {visited ? 'Top-30 Completed ✓' : 'Host Top-30 Visit'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STAGE 4: FREE AGENCY BIDDING & APPENDIX V COMP PICK LEDGER */}
      {activeStageTab === 4 && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
            <div>
              <div className="text-xs font-mono text-amber-400 font-bold uppercase">
                Stage 4/6 · Legal Tampering, Free Agency Bidding &amp; Appendix V Compensatory Formula
              </div>
              <h4 className="text-base font-bold text-white mt-0.5">
                Comp-Neutral Waiver Wins: {state.compPickFormulaNeutralWins || 0} · Active Roster {state.roster.length}/{maxRosterLimit}
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('trades_waivers')}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
              >
                Open Free Agency &amp; Trade Machine &rarr;
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('cap_incentives')}
                className="px-3.5 py-2 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-amber-300 font-mono font-bold text-xs cursor-pointer"
              >
                Check CBA Cap Space &amp; 89% Floor &rarr;
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5">
              <div className="text-slate-400">UNSIGNED INTERNAL UFAs</div>
              <div className="text-xl font-bold text-amber-300 mt-1">{pendingExpiring.length} Players</div>
              <p className="text-[11px] font-sans text-slate-400 mt-1">
                Re-sign or let walk in Stage 2 to balance your Appendix V Net Comp Pick ledger.
              </p>
            </div>
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5">
              <div className="text-slate-400">COMP-NEUTRAL WAIVER/STREET WINS</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">
                {state.compPickFormulaNeutralWins || 0} Signed
              </div>
              <p className="text-[11px] font-sans text-slate-400 mt-1">
                Claiming cut veterans or street FAs preserves your 3rd-to-7th round compensatory draft picks.
              </p>
            </div>
            <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5">
              <div className="text-slate-400">90-MAN OFFSEASON HEADROOM</div>
              <div className="text-xl font-bold text-cyan-300 mt-1">
                {Math.max(0, maxRosterLimit - state.roster.length)} Open Slots
              </div>
              <p className="text-[11px] font-sans text-slate-400 mt-1">
                Build out depth before the 7-Round NFU Draft and August Training Camp cutdowns.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 5: INTERACTIVE 250-PROSPECT 7-ROUND DRAFT WAR ROOM */}
      {activeStageTab === 5 && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
          <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-emerald-400 font-bold uppercase">
                Stage 5/6 · {state.seasonYear + 1} NFU Draft War Room ({state.draftPicks.length} Picks Held)
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">
                320-Prospect Big Board ({prospects.length} Filtered) — Host Top-30 Visits or Draft to Roster
              </h4>
            </div>
            <div className="flex flex-wrap gap-1">
              {['ALL', 'OFF', 'DEF', 'ST', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                    posFilter === pos
                      ? 'bg-emerald-600 text-[#060911]'
                      : 'bg-[#111827] text-slate-400 hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[540px]">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e] shadow">
                <tr>
                  <th className="p-3">RK</th>
                  <th className="p-3">POS</th>
                  <th className="p-3">PROSPECT</th>
                  <th className="p-3">COLLEGE</th>
                  <th className="p-3">PROJ RD</th>
                  <th className="p-3">40-YD</th>
                  <th className="p-3">OVR</th>
                  <th className="p-3">POT (TOP-30)</th>
                  <th className="p-3">MEDICAL</th>
                  <th className="p-3 text-right">WAR ROOM ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {prospects.slice(0, 80).map((pr) => {
                  const visited = Boolean(visitedIds[pr.id]);
                  const pipelineMatch = findAlmaMaterPipelineMatch(
                    pr.almaMaterCollege || pr.college,
                    state.staff,
                    pr.pos
                  );
                  const unmasked = visited || Boolean(pipelineMatch);
                  return (
                    <tr key={pr.id} className="hover:bg-[#182235]/60">
                      <td className="p-3 font-bold text-slate-400">#{pr.rank}</td>
                      <td className="p-3 font-bold text-emerald-400">{pr.pos}</td>
                      <td className="p-3 font-sans">
                        <div className="font-bold text-white flex flex-wrap items-center gap-1.5">
                          <span>{pr.name}</span>
                          {pr.isBloodRelativeLegacy && (
                            <span
                              data-testid="generational-bloodline-badge"
                              className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/50 text-purple-200 font-mono text-[9px] font-bold"
                            >
                              🧬 Generational Bloodline ({pr.bloodlineRelation || 'Legacy'} · {pr.bloodlineLegendTeamAbbr || 'NFU'})
                            </span>
                          )}
                        </div>
                        {pipelineMatch && (
                          <div
                            data-testid="alma-mater-pipeline-badge"
                            className="text-[10px] font-mono text-emerald-300 mt-0.5"
                          >
                            🎓 Alma Mater Pipeline Match (+5% Scheme Fit &amp; True OVR Unmasked · {pipelineMatch.matchedCoachRole})
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-sans text-slate-300">
                        <div>🎓 {pr.almaMaterCollege || pr.college}</div>
                        {(pr.hometownCity || pr.hometownState) && (
                          <div className="text-[10px] font-mono text-slate-400">
                            📍 {[pr.hometownCity, pr.hometownState].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-amber-300">Round {pr.projectedRound}</td>
                      <td className="p-3 text-slate-300">{pr.fortyYardDash.toFixed(2)}s</td>
                      <td className="p-3 font-bold text-white">
                        {unmasked ? (
                          <span className="text-emerald-300">{pr.ovr}</span>
                        ) : (
                          pr.ovr
                        )}
                      </td>
                      <td className="p-3">
                        {unmasked ? (
                          <span className="text-emerald-400 font-bold">{pr.pot} POT ★</span>
                        ) : (
                          <span className="text-slate-400">
                            {Math.max(pr.ovr, pr.pot - 4)}-{Math.min(99, pr.pot + 3)}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            pr.medicalGrade.includes('A')
                              ? 'text-emerald-400'
                              : pr.medicalGrade.includes('B')
                              ? 'text-amber-300'
                              : 'text-rose-400 font-bold'
                          }
                        >
                          {pr.medicalGrade}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={visited || visitedCount >= 30}
                            onClick={() => {
                              if (onToggleTop30Visit) {
                                onToggleTop30Visit(pr.id);
                              } else {
                                setLocalVisitedIds((prev) => ({
                                  ...prev,
                                  [pr.id]: true,
                                }));
                              }
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-sans font-semibold cursor-pointer ${
                              visited
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                                : 'bg-slate-800 hover:bg-sky-600 text-sky-300 hover:text-white'
                            }`}
                          >
                            {visited ? 'Visited ✓' : 'Top-30 Visit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDraftProspectToRoster(pr.id)}
                            className="px-2.5 py-1 rounded text-[11px] font-sans font-bold bg-emerald-600 hover:bg-emerald-500 text-[#060911] cursor-pointer"
                          >
                            Draft Prospect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STAGE 6: TRAINING CAMP & FINAL 53-MAN CUTDOWNS */}
      {activeStageTab === 6 && (
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
            <div>
              <div className="text-xs font-mono text-amber-400 font-bold uppercase">
                Stage 6/6 · Training Camp &amp; Final 53-Man Roster Cutdown Deadline
              </div>
              <h4 className="text-base font-bold text-white mt-0.5">
                Active Camp Roster: {state.roster.length} / 53 Target (Offseason Cap {maxRosterLimit})
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {state.roster.length > 53 && onAutoTrimRosterTo53 && (
                <button
                  type="button"
                  onClick={onAutoTrimRosterTo53}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  Auto-Trim {state.roster.length} &rarr; 53-Man Roster
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('roster')}
                className="px-3.5 py-2 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-emerald-300 font-mono font-bold text-xs cursor-pointer"
              >
                Open Depth Chart &amp; Battles &rarr;
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-300">
            Lowest-OVR Camp Bubble Players (inspect or cut via Cap Room, or click Auto-Trim to cut cleanly to 53):
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {sortedByOvrLowToHigh.slice(0, 12).map((p) => (
              <div
                key={p.id}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-white">
                    <span className="text-emerald-400 font-mono mr-1">{p.pos}</span>
                    {p.name} ({p.ovr} OVR)
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Age {p.age} · Base {fmtM2(p.baseSalary)} · {p.yearsLeft}y left
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id })}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600 hover:text-[#060911] text-slate-300 text-[11px] font-semibold cursor-pointer"
                >
                  Meet
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
