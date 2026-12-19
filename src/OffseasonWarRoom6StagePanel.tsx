import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Crown,
  DollarSign,
  FastForward,
  Flame,
  Gavel,
  HeartPulse,
  MessageSquare,
  Repeat,
  Rocket,
  Scissors,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import {
  BlackMondayCapCasualtyRecord,
  BlackMondayFiringRecord,
  CSuiteExecutive,
  DevLabProgramId,
  DraftProspect,
  DraftTradeUpOffer,
  FreeAgentStaffCandidate,
  LeagueState,
  OwnersMeetingCbaVariant,
  OwnersMeetingResolutionId,
  OwnersMeetingWhipActionId,
  Player,
  RpgNpcTarget,
  StaffMember,
  StaffRoleId,
  TrainingCampBattleRepMode,
  UdfaHiddenDevCandidate,
} from './types';
import {
  OFFSEASON_6_STAGES_META,
  calcPlayerCapHit,
  calculateMarketScaledPlayerAavM,
  calculatePositionalFranchiseTagM,
  clampPlayerAavToPositionalCeiling,
  detectFranchiseStaffVacancies,
  extractDisplaySurname,
  findAlmaMaterPipelineMatch,
  fmtM,
  fmtM2,
  getCoachOvrTierChip,
  buildLeagueWide32TeamPoachingWire,
  getMaxRosterLimitForPhase,
  getOffseasonStageMeta,
  getPlayerCareerArcPhase,
  getPlayerPlaystyleArchetype,
  getPlayerSchemeFit,
  getSuperAgentNegotiationModifier,
} from './engine';
import type { LeagueWidePoachingWireMove } from './types';
import { NavTabId } from './BentoDashboardAndCoachingHub';
import { ComicNoirAvatar, NoirPortraitCard, TeamCrestSVG } from './NoirSvgStudio';
import { ProspectCombineCardModal } from './ProspectCombineCardModal';
import { computeStaffBoardRank } from './prospectAnalytics';
import { SceneArtBanner } from './SceneArtBanner';
import {
  isPublicBannerAvailable,
  OFFSEASON_STAGE_BANNER_SLOTS,
} from './portraitPackManifest';
import {
  BlackMondayTurnoverWirePanel,
} from './AwardsAndBlackMondayPanels';
import {
  CampHiddenDevUdfaGemsPanel,
  DraftTradeUpAndUdfaFrenzyPanel,
  FreeAgentFrenzyPanel,
  OffseasonDevelopmentLabPanel,
  StaffFreeAgentMarketplaceAndPoachingPanel,
  Stage2ContractOptionsQueuePanel,
} from './StaffMarketAndDevLabPanels';
import { DraftRecapGradesModal } from './DraftRecapGradesModal';
import { ChampionshipVictoryParadeCard } from './ChampionshipAndMediaPanels';
import { OwnerAcquisitionExecutiveDeskBar } from './OwnerMandateAndSummitPanels';
import { AnnualOwnersMeetingsSummitPanel } from './AnnualOwnersMeetingsPanel';
import {
  buildCombineIntelligenceBundle,
  buildDraftWarRoomRecommendations,
  CAMP_WEEK_FOCUS_OPTIONS,
  CampWeekFocusId,
  DraftWarRoomRecommendation,
  DraftWarRoomRpgOutcome,
  TrainingCampFinalReport,
} from './offseasonRpgEventsEngine';

export interface OffseasonOpenMarketStaffCandidate {
  id: string;
  name: string;
  targetRoleId: StaffRoleId | 'ceo' | 'team_president';
  roleLabel: string;
  category: 'HC' | 'COORD' | 'POS_COACH' | 'CSUITE';
  age: number;
  rating: number;
  teachingRating: number;
  schemeFit: string;
  salaryM: number;
  specialty: string;
}

export interface OffseasonWarRoom6StagePanelProps {
  state: LeagueState;
  forcedStage?: 1 | 2 | 3 | 4 | 5 | 6 | null;
  onNavigateTab: (tab: NavTabId) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onAdvanceOffseasonStage?: () => void;
  // Stage 1: Staff Carousel, Retirements & Gridiron Pantheon HOF
  onResolveCoachingPoachEvent: (
    decision: 'PROMOTE_AND_MATCH' | 'BLOCK_LATERAL' | 'GRANT_PERMISSION_JC2A'
  ) => void;
  onOfferStaffRetentionRaise: (staffId: string, raiseM: number) => void;
  onPromoteStaffInternally: (staffId: string) => void;
  onLetStaffWalkForCompCredit: (staffId: string, isMinorityEligible: boolean) => void;
  onHireOffseasonStaffCandidate: (candidate: OffseasonOpenMarketStaffCandidate) => void;
  onPitchOneMoreRun: (playerId: string) => void;
  onInductRingOfHonor: (playerId: string) => void;
  // Stage 2: Expiring Contracts & Franchise/Transition Tags + Year-Round Active Roster Extensions
  onReSignExpiringPlayer: (playerId: string, years: number) => void;
  onApplyFranchiseOrTransitionTag: (
    playerId: string,
    tagType: 'FRANCHISE' | 'NON_EXCLUSIVE_FRANCHISE' | 'TRANSITION'
  ) => void;
  onLetExpiringPlayerWalkForCompPick: (playerId: string) => void;
  onAutoReSignCoreStarters: () => void;
  onExtendActiveRosterPlayer?: (
    playerId: string,
    addYears: number,
    customAavM?: number,
    isEarlyBirdDiscount?: boolean
  ) => void;
  onEarmarkFranchiseTagActivePlayer?: (playerId: string, tagCostM: number) => void;
  onRestructureActiveRosterPlayer?: (playerId: string, pct?: number) => void;
  onOpenPlayerProfile?: (player: Player) => void;
  // Stage 3: Combine, Pro Days & Top-30 MRI Visits
  onScoutProspectTape: (prospectId: string) => void;
  onToggleTop30Visit: (prospectId: string) => void;
  onAutoAllocateScoutingAndTop30: () => void;
  // Stage 4: Multi-Wave Free Agency & Appendix V Comp Picks
  onSubmitOffseasonFaOffer: (
    player: Player,
    apyM: number,
    years: number,
    isCompPickSafeStreet: boolean
  ) => void;
  onGmAutoFillNeedsToFloor: () => void;
  // Stage 5: 7-Round Draft War Room & UDFA Blitz
  onDraftProspectToRoster: (
    prospectId: string,
    warRoomRecs?: DraftWarRoomRecommendation[]
  ) => void;
  onSimDraftNextPick: () => void;
  onSimDraftToUserPick: () => void;
  onTradeDraftPickUpOrDown: (direction: 'TRADE_UP' | 'TRADE_DOWN') => void;
  onAutoDraftEntireBoard: () => void;
  onSignUdfaBlitzTop10: () => void;
  // Stage 6: Training Camp Battles, Joint Practice & 53-Man Cutdowns
  onSetCampBattleRepMode: (battleId: string, mode: TrainingCampBattleRepMode) => void;
  onResolveCampBattle: (battleId: string) => void;
  onSelectJointPracticePartner: (rivalTeamId: string) => void;
  onRunStage6JointPractice: (intensity: 'CONTROLLED_TACTICAL' | 'FULL_CONTACT_TRENCH') => void;
  onResolveCampBrawl: (choice: 'BACK_PLAYERS_SET_TONE' | 'CAPTAINS_BREAK_IT_UP') => void;
  onCutCampBubblePlayer: (playerId: string) => void;
  onDemotePlayerToPracticeSquad: (playerId: string) => void;
  onAutoTrimAndFillPracticeSquad: () => void;
  // Update 4.1: Awards Gala, Black Monday Wire, 350+ Staff FA Market & Poaching, OOTP Dev Lab, Madden Frenzy & Draft Trade-Ups
  onConferAwardsAndBreakthroughs?: () => void;
  onHireFreeAgentStaff?: (
    candidate: FreeAgentStaffCandidate,
    targetSlotId: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onHireFiredStaffFromWire?: (firing: BlackMondayFiringRecord) => void;
  onPoachRivalStaffMember?: (
    rivalTeamId: string,
    rivalStaff: StaffMember,
    targetSlotId: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onSignCapCasualtyVeteran?: (casualty: BlackMondayCapCasualtyRecord) => void;
  onEnrollPlayerInDevLab?: (playerId: string, programId: DevLabProgramId) => void;
  onRunDevLabSessions?: () => void;
  onResolveContractOption?: (playerId: string, decision: 'EXERCISE' | 'DECLINE') => void;
  onSubmitFrenzyOffer?: (
    player: Player,
    apyM: number,
    years: number,
    signingBonusPct: number,
    optionType: 'NONE' | 'TEAM_OPTION' | 'PLAYER_OPTION'
  ) => void;
  onAdvanceFrenzyWave?: () => void;
  onAcceptDraftTradeUpOffer?: (offer: DraftTradeUpOffer) => void;
  onCounterDraftTradeUpOffer?: (offer: DraftTradeUpOffer) => void;
  onDeclineDraftTradeUpOffer?: (offer: DraftTradeUpOffer) => void;
  onSignHiddenDevUdfa?: (
    udfa: UdfaHiddenDevCandidate,
    destination?: 'ROSTER' | 'PRACTICE_SQUAD'
  ) => void;
  onClaimChampionshipParade?: () => void;
  // Update 4.3: Owner's Executive Desk GM Delegation & Private Jet VIP Closer
  onDelegateAcquisitionToGm?: (mode: 'RESIGNING' | 'FREE_AGENCY' | 'DRAFT') => void;
  onDismissGmDelegationSummary?: () => void;
  onSendOwnerPrivateJetPitch?: (player: Player, context: 'FREE_AGENCY' | 'RESIGNING') => void;
  // Update 4.4: Annual NFU Owners Meetings & Commissioner's Legislative Summit
  onWhipOwnersMeetingResolution?: (
    resolutionId: OwnersMeetingResolutionId,
    actionId: OwnersMeetingWhipActionId,
    direction: 'WHIP_YES' | 'BLOCK_NO'
  ) => void;
  onCallOwnersMeetingRollCallVote?: (
    resolutionId: OwnersMeetingResolutionId,
    userVote: 'YES' | 'NO'
  ) => void;
  onAddOwnersMeetingProposal?: (resolutionId: OwnersMeetingResolutionId) => void;
  onSelectOwnersMeetingCbaVariant?: (variant: OwnersMeetingCbaVariant) => void;
  onOpenSwingOwnerRpg?: (
    target: RpgNpcTarget,
    resolutionId: OwnersMeetingResolutionId,
    direction: 'WHIP_YES' | 'BLOCK_NO'
  ) => void;
  onReopenAwardsCeremonyModal?: () => void;
  onSyncOffseasonStage?: (stage: number) => void;
  onAdvanceStaffCarouselWave?: () => void;
  onAutoFillAllStaffVacancies?: () => void;
  onAutoHireLeadersAndAdvanceStage?: () => void;
  onPromoteInternalCandidateForSeat?: (
    sourceRoleId: StaffRoleId,
    targetRoleId: StaffRoleId
  ) => void;
  onHijackLeaguePoachingWireMove?: (move: LeagueWidePoachingWireMove) => void;
  // v7.1.4 Pass 2: Stage 5 War Room RPG Outcome + Stage 6 2-Week Camp Schedule & Final Report
  lastDraftWarRoomOutcome?: DraftWarRoomRpgOutcome | null;
  onDismissDraftWarRoomOutcome?: () => void;
  trainingCampFinalReport?: TrainingCampFinalReport | null;
  trainingCampReportModalOpen?: boolean;
  onSimulateTwoWeekTrainingCamp?: (
    week1Focus: CampWeekFocusId,
    week2Focus: CampWeekFocusId
  ) => void;
  onOpenTrainingCampReportModal?: () => void;
  onCloseTrainingCampReportModal?: () => void;
}

// Deterministic lightweight hash for Combine measurables & FA bidders
function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getCombineMeasurables(pr: DraftProspect) {
  const h = stableHash(pr.id + pr.name);
  const benchBase = ['OL', 'DL', 'DT', 'EDGE', 'LB'].includes(pr.pos)
    ? 25
    : ['TE', 'RB'].includes(pr.pos)
    ? 19
    : 14;
  const benchReps = benchBase + (h % 13);
  const vertBase = ['WR', 'CB', 'S', 'RB', 'TE'].includes(pr.pos) ? 35 : 29;
  const verticalIn = Number((vertBase + ((h >> 3) % 90) / 10).toFixed(1));
  const rasScore = Number(
    Math.min(
      9.99,
      Math.max(
        5.8,
        6.4 +
          (pr.ovr - 65) * 0.09 +
          (4.75 - pr.fortyYardDash) * 1.9 +
          ((h % 7) - 3) * 0.12
      )
    ).toFixed(2)
  );
  return { benchReps, verticalIn, rasScore };
}

function estimateFaMarketAsk(p: Player, facilityDiscount: boolean, salaryCapM = 255) {
  const baseMarket = calculateMarketScaledPlayerAavM(p.pos, p.ovr, salaryCapM);
  const discountMult = facilityDiscount ? 0.95 : 1.0;
  const apyM = clampPlayerAavToPositionalCeiling(
    p.pos,
    baseMarket * discountMult,
    salaryCapM,
    false
  );
  const years = p.age >= 32 ? 1 : p.ovr >= 82 ? 3 : p.ovr >= 75 ? 2 : 1;
  const bonusEscrowM = Number((apyM * years * 0.28).toFixed(2));
  const wave: 1 | 2 | 3 = p.ovr >= 82 ? 1 : p.ovr >= 75 ? 2 : 3;
  return { apyM, years, bonusEscrowM, wave };
}

const STAGE_PILL_DEFS = [
  { stage: 1, short: '1. Staff & HOF', title: 'Staff Carousel, Retirements & Gridiron Pantheon HOF' },
  { stage: 2, short: '2. Tags & Expiring', title: 'Expiring Contracts & Franchise/Transition Tags' },
  { stage: 3, short: '3. Combine & Summit', title: 'NFU Combine, Top-30 MRI & Palm Beach Owners Summit' },
  { stage: 4, short: '4. Free Agency', title: 'Multi-Wave Free Agency & Appendix V Comp Picks' },
  { stage: 5, short: '5. 7-Rd Draft', title: '7-Round NFU Draft War Room & UDFA Blitz' },
  { stage: 6, short: '6. Camp & Cuts', title: 'August Training Camp Battles, Joint Practices & 53-Man Cutdowns' },
];

const OffseasonStageHeroBanner: React.FC<{
  stage: 1 | 3 | 4 | 5 | 6;
  eyebrow: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  teamColor?: string;
  isLightTheme?: boolean;
  heightClass?: string;
  testId?: string;
}> = ({
  stage,
  eyebrow,
  title,
  subtitle,
  badgeText,
  teamColor = '#10b981',
  isLightTheme = false,
  heightClass = 'h-32 sm:h-40',
  testId,
}) => {
  const bannerUrl = OFFSEASON_STAGE_BANNER_SLOTS[stage];
  const fileReady = isPublicBannerAvailable(bannerUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [bannerUrl]);

  const showImg = fileReady && !imgFailed;
  const accentGrad =
    stage === 1
      ? 'from-emerald-950/60 via-[#0a1222] to-[#060911]'
      : stage === 3
      ? 'from-cyan-950/60 via-[#0a1222] to-[#060911]'
      : stage === 4
      ? 'from-amber-950/55 via-[#0a1222] to-[#060911]'
      : stage === 5
      ? 'from-indigo-950/60 via-[#0a1222] to-[#060911]'
      : 'from-rose-950/50 via-[#0a1222] to-[#060911]';

  return (
    <div
      data-testid={testId || `offseason-stage-${stage}-hero-banner`}
      data-banner-slot={bannerUrl}
      className={`scene-art-banner relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-800/80 bg-gradient-to-br ${accentGrad} select-none`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 0%, ${teamColor}, transparent 72%)`,
          opacity: isLightTheme ? 0.14 : 0.24,
        }}
      />
      {showImg ? (
        <img
          src={bannerUrl}
          alt={title}
          loading="eager"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 1280 280"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
        >
          <defs>
            <pattern id={`noirGrid_${stage}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke={teamColor} strokeOpacity="0.18" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="1280" height="280" fill={`url(#noirGrid_${stage})`} />
          <polygon points="0,280 340,0 440,0 100,280" fill={teamColor} fillOpacity="0.09" />
          <polygon points="940,280 1240,0 1280,0 1040,280" fill="#f59e0b" fillOpacity="0.08" />
          <line x1="0" y1="220" x2="1280" y2="220" stroke={teamColor} strokeOpacity="0.32" strokeWidth="1.5" />
        </svg>
      )}
      <div
        aria-hidden="true"
        className="scene-art-banner-scrim pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#050811]/95 via-[#070d1a]/50 to-[#050811]/25"
      />
      <div className="relative z-[3] w-full h-full flex flex-col justify-end p-3.5 sm:p-4">
        <div className="flex flex-wrap items-end justify-between gap-2 w-full">
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
              {eyebrow}
            </div>
            <div className="text-base sm:text-lg font-extrabold text-white drop-shadow leading-tight">
              {title}
            </div>
            {subtitle && (
              <div className="text-[11px] text-slate-300 drop-shadow mt-0.5 line-clamp-1">
                {subtitle}
              </div>
            )}
          </div>
          {badgeText && (
            <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono text-emerald-300 font-bold backdrop-blur-sm shrink-0">
              {badgeText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const OffseasonWarRoom6StagePanel: React.FC<OffseasonWarRoom6StagePanelProps> = ({
  state,
  forcedStage = null,
  onNavigateTab,
  onOpenRpgModal,
  onAdvanceOffseasonStage,
  onResolveCoachingPoachEvent,
  onOfferStaffRetentionRaise,
  onPromoteStaffInternally,
  onLetStaffWalkForCompCredit,
  onHireOffseasonStaffCandidate,
  onPitchOneMoreRun,
  onInductRingOfHonor,
  onReSignExpiringPlayer,
  onApplyFranchiseOrTransitionTag,
  onLetExpiringPlayerWalkForCompPick,
  onAutoReSignCoreStarters,
  onExtendActiveRosterPlayer,
  onEarmarkFranchiseTagActivePlayer,
  onRestructureActiveRosterPlayer,
  onOpenPlayerProfile,
  onScoutProspectTape,
  onToggleTop30Visit,
  onAutoAllocateScoutingAndTop30,
  onSubmitOffseasonFaOffer,
  onGmAutoFillNeedsToFloor,
  onDraftProspectToRoster,
  onSimDraftNextPick,
  onSimDraftToUserPick,
  onTradeDraftPickUpOrDown,
  onAutoDraftEntireBoard,
  onSignUdfaBlitzTop10,
  onSetCampBattleRepMode,
  onResolveCampBattle,
  onSelectJointPracticePartner,
  onRunStage6JointPractice,
  onResolveCampBrawl,
  onCutCampBubblePlayer,
  onDemotePlayerToPracticeSquad,
  onAutoTrimAndFillPracticeSquad,
  onConferAwardsAndBreakthroughs,
  onHireFreeAgentStaff,
  onHireFiredStaffFromWire,
  onPoachRivalStaffMember,
  onSignCapCasualtyVeteran,
  onEnrollPlayerInDevLab,
  onRunDevLabSessions,
  onResolveContractOption,
  onSubmitFrenzyOffer,
  onAdvanceFrenzyWave,
  onAcceptDraftTradeUpOffer,
  onCounterDraftTradeUpOffer,
  onDeclineDraftTradeUpOffer,
  onSignHiddenDevUdfa,
  onClaimChampionshipParade,
  onDelegateAcquisitionToGm,
  onDismissGmDelegationSummary,
  onSendOwnerPrivateJetPitch,
  onWhipOwnersMeetingResolution,
  onCallOwnersMeetingRollCallVote,
  onAddOwnersMeetingProposal,
  onSelectOwnersMeetingCbaVariant,
  onOpenSwingOwnerRpg,
  onReopenAwardsCeremonyModal,
  onSyncOffseasonStage,
  onAdvanceStaffCarouselWave,
  onAutoFillAllStaffVacancies,
  onAutoHireLeadersAndAdvanceStage,
  onPromoteInternalCandidateForSeat,
  onHijackLeaguePoachingWireMove,
  lastDraftWarRoomOutcome,
  onDismissDraftWarRoomOutcome,
  trainingCampFinalReport,
  trainingCampReportModalOpen,
  onSimulateTwoWeekTrainingCamp,
  onOpenTrainingCampReportModal,
  onCloseTrainingCampReportModal,
}) => {
  const [activeStageTab, setActiveStageTab] = useState<number>(() =>
    forcedStage
      ? forcedStage
      : state.phase === 'Offseason'
      ? Math.max(1, Math.min(6, state.week))
      : 1
  );

  // Sync to forcedStage when user navigates via direct PLAYERS sidebar links (Re-signing, Draft Preview, Draft, Free Agency)
  useEffect(() => {
    if (forcedStage) {
      setActiveStageTab(forcedStage);
    } else if (state.phase === 'Offseason') {
      setActiveStageTab(Math.max(1, Math.min(6, state.week)));
    }
  }, [forcedStage, state.phase, state.week]);

  // Stage 1-6 horizontal sub-tab pills & Vacancy Guardrail
  const [stage1SubTab, setStage1SubTab] = useState<
    'MY_STAFF' | 'POACHING' | 'OPEN_MARKET' | 'RETIREMENTS' | 'HOF'
  >('OPEN_MARKET');
  const [stage1FocusedSeat, setStage1FocusedSeat] = useState<
    (StaffRoleId | 'ceo' | 'team_president') | null
  >(null);
  const [stage1NeedsFilter, setStage1NeedsFilter] = useState<
    'CEO' | 'PRES' | 'GM' | 'HC' | 'OC' | 'DC' | 'STC' | 'POS' | 'MED' | null
  >(null);
  const [stage2SubTab, setStage2SubTab] = useState<
    'EXPIRING_TAGS' | 'CONTRACT_OPTIONS' | 'DEV_LAB'
  >('EXPIRING_TAGS');
  const [selectedStage2Modal, setSelectedStage2Modal] = useState<{
    player: Player;
    source: '1YR' | '2YR' | 'RESTRUCTURE' | 'EXPIRING_POOL';
  } | null>(null);
  const [stage2ModalYears, setStage2ModalYears] = useState<number>(3);
  const [stage2ModalAavMult, setStage2ModalAavMult] = useState<number>(1.0);
  const [stage3SubTab, setStage3SubTab] = useState<'COMBINE' | 'SUMMIT'>('COMBINE');
  const [stage4SubTab, setStage4SubTab] = useState<'FRENZY' | 'UFA_BOARD'>('FRENZY');
  const [stage6SubTab, setStage6SubTab] = useState<
    'SCHEDULE' | 'BATTLES' | 'JOINT_PRACTICE' | 'CUTDOWNS'
  >('SCHEDULE');
  const [warRoomRecsDrawerOpen, setWarRoomRecsDrawerOpen] = useState<boolean>(false);
  const [draftGradesModalOpen, setDraftGradesModalOpen] = useState<boolean>(false);
  const prevDraftCompletedRef = useRef<boolean>(Boolean(state.offseasonDraftState?.draftCompleted));

  useEffect(() => {
    const isNowCompleted = Boolean(state.offseasonDraftState?.draftCompleted);
    if (isNowCompleted && !prevDraftCompletedRef.current) {
      setDraftGradesModalOpen(true);
    }
    prevDraftCompletedRef.current = isNowCompleted;
  }, [state.offseasonDraftState?.draftCompleted]);
  const [campWeek1Focus, setCampWeek1Focus] = useState<CampWeekFocusId>('HEAVY_PADS');
  const [campWeek2Focus, setCampWeek2Focus] = useState<CampWeekFocusId>('SCHEME_INSTALL');
  const [dismissedPoachIds, setDismissedPoachIds] = useState<Record<string, string>>({});
  const [filledSuitorRoleSeats, setFilledSuitorRoleSeats] = useState<Record<string, string>>({});
  const [vacancyGuardrailOpen, setVacancyGuardrailOpen] = useState<boolean>(false);

  const combineIntel = useMemo(
    () => buildCombineIntelligenceBundle(state, state.customDraftClass || []),
    [state]
  );

  const ownersDocketStats = useMemo(() => {
    const summit = state.annualOwnersMeetings;
    const activeIds = summit?.activeDocketIds || [];
    const resolutions = summit?.resolutions || [];
    const activeRes = activeIds
      .map((id) => resolutions.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
    const total = activeRes.length > 0 ? activeRes.length : 3;
    const voted = activeRes.filter((r) => r.status !== 'ON_DOCKET').length;
    return { voted, total };
  }, [state.annualOwnersMeetings]);

  const vacancyTelemetry = useMemo(
    () => detectFranchiseStaffVacancies(state),
    [state]
  );

  useEffect(() => {
    if (vacancyTelemetry.criticalVacantSeats.length === 0 && vacancyGuardrailOpen) {
      setVacancyGuardrailOpen(false);
    }
  }, [vacancyTelemetry.criticalVacantSeats.length, vacancyGuardrailOpen]);

  // Stage 2 Tag selector state & Year-Round 3-Tier Re-Signing Filter
  const [selectedTagPlayerId, setSelectedTagPlayerId] = useState<string>('');
  const [selectedTagType, setSelectedTagType] = useState<'FRANCHISE' | 'NON_EXCLUSIVE_FRANCHISE' | 'TRANSITION'>('FRANCHISE');
  const [holdoutFilter, setHoldoutFilter] = useState<'ALL' | 'EXPIRING' | 'DISGRUNTLED'>('ALL');
  const [resignFilterTier, setResignFilterTier] = useState<'1YR' | '2YR' | 'RESTRUCTURE'>('1YR');

  // Stage 3 Combine filters
  const [combinePosFilter, setCombinePosFilter] = useState<string>('ALL');

  // Stage 4 Free Agency filters
  const [faWaveFilter, setFaWaveFilter] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [faPosFilter, setFaPosFilter] = useState<string>('ALL');
  const [compPickSafeOnly, setCompPickSafeOnly] = useState<boolean>(false);

  // Stage 5 Draft filters & Trade machine drawer
  const [draftPosFilter, setDraftPosFilter] = useState<string>('ALL');
  const [tradePickPanelOpen, setTradePickPanelOpen] = useState<boolean>(false);
  const [inspectedProspectId, setInspectedProspectId] = useState<string | null>(null);
  const [localTargetedIds, setLocalTargetedIds] = useState<Record<string, boolean>>({});
  const [draftSearchQuery, setDraftSearchQuery] = useState<string>('');
  const [tickerRoundFilter, setTickerRoundFilter] = useState<'ALL' | number>('ALL');

  // Stage 6 Camp Cutdown filters & Joint Practice intensity
  const [campIntensity, setCampIntensity] = useState<'CONTROLLED_TACTICAL' | 'FULL_CONTACT_TRENCH'>('CONTROLLED_TACTICAL');
  const [cutdownPosFilter, setCutdownPosFilter] = useState<string>('ALL');

  const userTeam = useMemo(
    () => state.owners.find((o) => o.id === state.userTeamId) || state.owners[0],
    [state.owners, state.userTeamId]
  );

  const capMetrics = useMemo(() => {
    const activeCap = Number(
      state.roster.reduce((sum, p) => sum + calcPlayerCapHit(p), 0).toFixed(2)
    );
    const totalUsed = Number(
      (activeCap + (state.deadCapThisYear || 0) - (state.capCreditsThisYear || 0)).toFixed(2)
    );
    const capSpace = Number((state.salaryCap - totalUsed).toFixed(2));
    return { activeCap, totalUsed, capSpace };
  }, [state.roster, state.deadCapThisYear, state.capCreditsThisYear, state.salaryCap]);
  const maxRosterLimit = getMaxRosterLimitForPhase(state);
  const currentStageMeta = getOffseasonStageMeta(state);
  const cbaFloorPct = state.rules?.cbaFloorPct || 0.89;
  const cbaFloorTargetM = Number((state.salaryCap * cbaFloorPct).toFixed(2));
  const cbaFloorMet = capMetrics.activeCap >= cbaFloorTargetM;

  const expiringPool = state.expiringContractsPool || [];
  const pendingExpiring = useMemo(
    () => expiringPool.filter((e) => e.status === 'PENDING_DECISION'),
    [expiringPool]
  );

  // Keep selectedTagPlayerId pointing to a valid pending expiring player
  const effectiveTagPlayerId = useMemo(() => {
    if (selectedTagPlayerId && pendingExpiring.some((e) => e.player.id === selectedTagPlayerId)) {
      return selectedTagPlayerId;
    }
    return pendingExpiring[0]?.player.id || '';
  }, [selectedTagPlayerId, pendingExpiring]);

  const selectedTagEntry = pendingExpiring.find((e) => e.player.id === effectiveTagPlayerId) || null;

  // Scouting resources (Stage 3)
  const visitedIds = state.top30VisitedProspectIds || {};
  const tapeScoutedIds = state.offseasonTapeScoutedIds || {};
  const visitedCount = Object.values(visitedIds).filter(Boolean).length;
  const scoutingHoursLeft = state.offseasonScoutingHoursRemaining ?? 300;
  const classicAutoUnlockedCount =
    (state.practiceFacility?.shrineBowlRevealedCount || 0) > 0 || (state.practiceFacility?.tier || 1) >= 3
      ? 25
      : 0;
  const classicUnlockedIds = useMemo(() => {
    if (classicAutoUnlockedCount === 0) return new Set<string>();
    return new Set(
      (state.customDraftClass || [])
        .filter((pr) => pr.age >= 22)
        .slice(0, 25)
        .map((pr) => pr.id)
    );
  }, [classicAutoUnlockedCount, state.customDraftClass]);

  const showExactCoachOvr = Boolean(state.leagueSettings?.showCoachOvrOnHiringMarket);
  const facilityTier = state.practiceFacility?.tier ?? 1;
  const hasFacilityFaDiscount = facilityTier >= 3;

  // =========================================================================
  // STAGE 1 DERIVED DATA: POACHING TARGETS, OPEN MARKET STAFF, RETIREMENTS, HOF
  // =========================================================================
  const stage1PoachCards = useMemo(() => {
    const cards: {
      id: string;
      staffId: string;
      name: string;
      currentRole: string;
      rating: number;
      salaryM: number;
      suitorId: string;
      suitorAbbr: string;
      suitorName: string;
      offeredRole: string;
      offeredSalaryM: number;
      isMinorityEligible: boolean;
      isPrimaryStateEvent: boolean;
      resolved: boolean;
      outcomeText?: string;
    }[] = [];

    const usedSuitorIds = new Set<string>();
    const usedSuitorRoleKeys = new Set<string>();
    const liveStaff = state.staff || [];
    const rivals = state.owners.filter((o) => o.id !== state.userTeamId && !o.isUser);

    if (state.activeCoachingPoachEvent) {
      const ev = state.activeCoachingPoachEvent;
      // Patch 6.5.6: Always bind poaching card to live incumbent currently holding that role in state.staff
      const liveIncumbent = liveStaff.find((s) => s.id === ev.targetStaffId);
      const suitorOwner = rivals.find(
        (r) => r.id === ev.suitorTeamId || r.abbr === (ev.poachingTeamAbbr || ev.suitorTeamAbbr)
      );
      const suitorId = suitorOwner?.id || ev.suitorTeamId;
      const suitorAbbr = suitorOwner?.abbr || ev.poachingTeamAbbr || ev.suitorTeamAbbr || 'RIV';
      const suitorName = suitorOwner
        ? `${suitorOwner.city} ${suitorOwner.name}`
        : ev.poachingTeamName || ev.suitorTeamName;
      const seatKey = `${suitorAbbr}::${ev.offeredRoleTitle.toLowerCase()}`;
      usedSuitorIds.add(suitorId);
      usedSuitorRoleKeys.add(seatKey);

      const seatClosedByPriorHire = filledSuitorRoleSeats[seatKey];
      cards.push({
        id: ev.id,
        staffId: ev.targetStaffId,
        name: liveIncumbent?.name || ev.targetStaffName,
        currentRole: liveIncumbent?.role || ev.targetStaffCurrentRole,
        rating: liveIncumbent?.rating ?? ev.targetStaffRating,
        salaryM: liveIncumbent?.salary ?? ev.targetStaffSalaryM,
        suitorId,
        suitorAbbr,
        suitorName,
        offeredRole: ev.offeredRoleTitle,
        offeredSalaryM: ev.offeredSalaryM,
        isMinorityEligible: ev.isResolutionJc2aEligible,
        isPrimaryStateEvent: true,
        resolved: Boolean(ev.resolved || seatClosedByPriorHire),
        outcomeText: ev.resolutionOutcome || seatClosedByPriorHire,
      });
    }

    // Always surface 2 high-performing Coordinators / Position Coaches being courted by DISTINCT rival clubs
    // Enforcing strict unique (suitorAbbr, offeredRole) lock across all poaching cards!
    const highPerformers = [...liveStaff]
      .filter((s) => s.id !== 'hc' && s.id !== state.activeCoachingPoachEvent?.targetStaffId)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 2);

    highPerformers.forEach((st, idx) => {
      const offeredRole =
        st.id === 'oc' || st.id === 'dc' || st.id === 'gm'
          ? 'Head Coach'
          : st.unit === 'OFF'
          ? 'Offensive Coordinator'
          : 'Defensive Coordinator';
      const baseStart = (stableHash(st.name + state.seasonYear) + idx * 7) % Math.max(1, rivals.length);
      let chosenSuitor = rivals[baseStart];
      for (let offset = 0; offset < rivals.length; offset++) {
        const cand = rivals[(baseStart + offset) % rivals.length];
        const candSeatKey = `${cand.abbr}::${offeredRole.toLowerCase()}`;
        if (!usedSuitorIds.has(cand.id) && !usedSuitorRoleKeys.has(candSeatKey)) {
          chosenSuitor = cand;
          break;
        }
      }
      const suitorId = chosenSuitor?.id || `rival_fallback_${idx}`;
      const suitorAbbr = chosenSuitor?.abbr || `RV${idx + 1}`;
      const suitorName = chosenSuitor ? `${chosenSuitor.city} ${chosenSuitor.name}` : 'Pacific Monarchs';
      const seatKey = `${suitorAbbr}::${offeredRole.toLowerCase()}`;
      usedSuitorIds.add(suitorId);
      usedSuitorRoleKeys.add(seatKey);

      const seatClosedByPriorHire = filledSuitorRoleSeats[seatKey];
      cards.push({
        id: `poach_carousel_${st.id}`,
        staffId: st.id,
        name: st.name,
        currentRole: st.role,
        rating: st.rating,
        salaryM: st.salary,
        suitorId,
        suitorAbbr,
        suitorName,
        offeredRole,
        offeredSalaryM: Number((st.salary + 1.8).toFixed(2)),
        isMinorityEligible: Boolean(st.isMinorityCandidate || idx === 0),
        isPrimaryStateEvent: false,
        resolved: Boolean(dismissedPoachIds[st.id] || seatClosedByPriorHire),
        outcomeText: dismissedPoachIds[st.id] || seatClosedByPriorHire,
      });
    });

    return cards;
  }, [
    state.activeCoachingPoachEvent,
    state.staff,
    state.owners,
    state.userTeamId,
    state.seasonYear,
    dismissedPoachIds,
    filledSuitorRoleSeats,
  ]);

  const leagueWidePoachingWire = useMemo(
    () => buildLeagueWide32TeamPoachingWire(state),
    [state]
  );

  // Unified Open Market now runs exclusively through StaffFreeAgentMarketplaceAndPoachingPanel (350+ procedural staffers).
  void onHireOffseasonStaffCandidate;
  void getCoachOvrTierChip;

  const userRetiringVeterans = useMemo(() => {
    const aged = [...state.roster]
      .filter((p) => p.age >= 32)
      .sort((a, b) => b.age - a.age || b.ovr - a.ovr);
    if (aged.length >= 2) return aged.slice(0, 4);
    return [...state.roster]
      .sort((a, b) => b.age - a.age || b.ovr - a.ovr)
      .slice(0, 3);
  }, [state.roster]);

  const leagueRetiringStars = useMemo(() => {
    const out: {
      id: string;
      name: string;
      pos: string;
      teamAbbr: string;
      teamColor: string;
      age: number;
      ovr: number;
      seasons: number;
      allUnionNods: number;
      rings: number;
      hofScore: number;
    }[] = [];

    const orgMap = state.allTeamsLeagueRosters || {};
    state.owners
      .filter((o) => o.id !== state.userTeamId)
      .slice(0, 12)
      .forEach((o) => {
        const roster = orgMap[o.id]?.roster || o.rivalRoster || [];
        const vet = [...roster].sort((a, b) => b.age - a.age || b.ovr - a.ovr)[0];
        if (vet) {
          const h = stableHash(vet.name);
          const seasons = Math.max(10, vet.age - 21);
          const allUnionNods = Math.min(11, Math.max(3, Math.round((vet.ovr - 72) / 2.2) + (h % 3)));
          const rings = vet.ovr >= 86 ? 2 : h % 2;
          const hofScore = Math.min(99, Math.round(58 + (vet.ovr - 74) * 1.4 + allUnionNods * 1.8 + rings * 5));
          out.push({
            id: vet.id,
            name: vet.name,
            pos: vet.pos,
            teamAbbr: o.abbr,
            teamColor: o.color || '#f59e0b',
            age: Math.max(34, vet.age),
            ovr: Math.max(82, vet.ovr),
            seasons,
            allUnionNods,
            rings,
            hofScore,
          });
        }
      });

    return out.sort((a, b) => b.hofScore - a.hofScore).slice(0, 4);
  }, [state.allTeamsLeagueRosters, state.owners, state.userTeamId]);

  // =========================================================================
  // STAGE 3 & 5 FILTERED PROSPECTS
  // =========================================================================
  const filterProspectsByPos = (list: DraftProspect[], filter: string) =>
    list.filter((p) => {
      if (filter === 'ALL') return true;
      if (filter === 'OL') return ['OT', 'OG', 'C', 'OL'].includes(p.pos);
      if (filter === 'DL') return ['DL', 'DT', 'EDGE', 'DE'].includes(p.pos);
      if (filter === 'DB') return ['CB', 'S', 'DB'].includes(p.pos);
      if (filter === 'ST') return ['K', 'P'].includes(p.pos);
      return p.pos === filter;
    });

  const combineProspects = useMemo(
    () => filterProspectsByPos(state.customDraftClass || [], combinePosFilter),
    [state.customDraftClass, combinePosFilter]
  );

  const draftProspects = useMemo(
    () => filterProspectsByPos(state.customDraftClass || [], draftPosFilter),
    [state.customDraftClass, draftPosFilter]
  );

  // =========================================================================
  // STAGE 4 FREE AGENCY POOL (150+ PROCEDURAL UFAs + STREET FAs)
  // =========================================================================
  const openMarketFreeAgents = useMemo(() => {
    const rivals = state.owners.filter((o) => o.id !== state.userTeamId);
    const seen = new Set<string>();
    const combined: {
      player: Player;
      isCompPickSafeStreet: boolean;
      apyM: number;
      years: number;
      bonusEscrowM: number;
      wave: 1 | 2 | 3;
      leadingRivalAbbr: string;
    }[] = [];

    // Street / Waiver Cleared FAs (Comp-Pick Safe!)
    (state.waiverWire || []).forEach((w) => {
      if (seen.has(w.player.id)) return;
      seen.add(w.player.id);
      const ask = estimateFaMarketAsk(w.player, hasFacilityFaDiscount);
      const rival = rivals[stableHash(w.player.name) % Math.max(1, rivals.length)];
      combined.push({
        player: w.player,
        isCompPickSafeStreet: true,
        ...ask,
        wave: 3,
        leadingRivalAbbr: rival?.abbr || 'DAL',
      });
    });

    // 150+ Procedural Free Agent Pool
    (state.proceduralFreeAgentPool || []).forEach((pl) => {
      if (seen.has(pl.id)) return;
      seen.add(pl.id);
      const ask = estimateFaMarketAsk(pl, hasFacilityFaDiscount);
      const rival = rivals[stableHash(pl.name) % Math.max(1, rivals.length)];
      const isStreetSafe = pl.ovr <= 73;
      combined.push({
        player: pl,
        isCompPickSafeStreet: isStreetSafe,
        ...ask,
        leadingRivalAbbr: rival?.abbr || 'MIA',
      });
    });

    return combined
      .filter((item) => {
        if (compPickSafeOnly && !item.isCompPickSafeStreet) return false;
        if (faWaveFilter !== 'ALL' && item.wave !== faWaveFilter) return false;
        if (faPosFilter === 'ALL') return true;
        if (faPosFilter === 'OL') return ['OT', 'OG', 'C', 'OL'].includes(item.player.pos);
        if (faPosFilter === 'DL') return ['DL', 'DT', 'EDGE', 'DE'].includes(item.player.pos);
        if (faPosFilter === 'DB') return ['CB', 'S', 'DB'].includes(item.player.pos);
        return item.player.pos === faPosFilter;
      })
      .sort((a, b) => b.player.ovr - a.player.ovr);
  }, [
    state.waiverWire,
    state.proceduralFreeAgentPool,
    state.owners,
    state.userTeamId,
    hasFacilityFaDiscount,
    compPickSafeOnly,
    faWaveFilter,
    faPosFilter,
  ]);

  const qualifyingFaLost =
    (state.offseasonQualifyingFaLostCount || 0) +
    expiringPool.filter((e) => e.status === 'DEPARTED_UFA' && e.compPickTierProjected !== 'None').length;
  const qualifyingFaSigned = state.offseasonQualifyingFaSignedCount || 0;
  const netCompPickBalance = qualifyingFaLost - qualifyingFaSigned;

  // =========================================================================
  // STAGE 5 DRAFT CLOCK & POSITIONAL NEEDS
  // =========================================================================
  const draftState = state.offseasonDraftState || {
    currentOverallPick: 1,
    currentRound: 1,
    draftCompleted: false,
    userDraftedRookies: [],
    recentPicksLog: [],
    udfaBlitzCompleted: false,
  };

  const draftOrderOwners = useMemo(() => {
    return [...state.owners].sort(
      (a, b) => a.wins - b.wins || a.ovr - b.ovr || a.abbr.localeCompare(b.abbr)
    );
  }, [state.owners]);

  const pickIndexInRound = (Math.max(1, draftState.currentOverallPick) - 1) % Math.max(1, draftOrderOwners.length);
  const teamOnTheClock = draftOrderOwners[pickIndexInRound] || userTeam;
  const isUserOnTheClock = teamOnTheClock.id === state.userTeamId && !draftState.draftCompleted;

  const userUpcomingPicks = useMemo(
    () =>
      [...(state.draftPicks || [])]
        .filter((pk) => pk.year <= state.seasonYear + 1)
        .sort((a, b) => a.round - b.round || a.overallSlot - b.overallSlot),
    [state.draftPicks, state.seasonYear]
  );

  const positionalNeedsChecklist = useMemo(() => {
    const targets: { label: string; positions: string[]; ideal: number }[] = [
      { label: 'QB', positions: ['QB'], ideal: 2 },
      { label: 'RB', positions: ['RB'], ideal: 4 },
      { label: 'WR', positions: ['WR'], ideal: 6 },
      { label: 'TE', positions: ['TE'], ideal: 3 },
      { label: 'OL', positions: ['OT', 'OG', 'C', 'OL'], ideal: 9 },
      { label: 'DL', positions: ['DL', 'DT', 'EDGE', 'DE'], ideal: 9 },
      { label: 'LB', positions: ['LB'], ideal: 6 },
      { label: 'CB', positions: ['CB'], ideal: 5 },
      { label: 'S', positions: ['S'], ideal: 4 },
    ];
    return targets.map((t) => {
      const count = state.roster.filter((p) => t.positions.includes(p.pos)).length;
      const topOvr =
        Math.max(
          0,
          ...state.roster.filter((p) => t.positions.includes(p.pos)).map((p) => p.ovr)
        );
      const status: 'NEED' | 'THIN' | 'SET' =
        count < Math.max(1, t.ideal - 1) || topOvr < 76
          ? 'NEED'
          : count < t.ideal
          ? 'THIN'
          : 'SET';
      return { ...t, count, topOvr, status };
    });
  }, [state.roster]);

  const stage5WarRoomRecs = useMemo(
    () =>
      buildDraftWarRoomRecommendations(
        state,
        state.customDraftClass || [],
        positionalNeedsChecklist,
        combineIntel.myGuyIds
      ),
    [state, positionalNeedsChecklist, combineIntel.myGuyIds]
  );

  // =========================================================================
  // STAGE 6 CAMP CUTDOWNS & BUBBLE PLAYERS
  // =========================================================================
  const bubbleCutdownList = useMemo(() => {
    return [...state.roster]
      .filter((p) => {
        if (cutdownPosFilter === 'ALL') return true;
        if (cutdownPosFilter === 'OL') return ['OT', 'OG', 'C', 'OL'].includes(p.pos);
        if (cutdownPosFilter === 'DL') return ['DL', 'DT', 'EDGE', 'DE'].includes(p.pos);
        if (cutdownPosFilter === 'DB') return ['CB', 'S', 'DB'].includes(p.pos);
        return p.pos === cutdownPosFilter;
      })
      .sort((a, b) => a.ovr - b.ovr || a.pot - b.pot);
  }, [state.roster, cutdownPosFilter]);

  const holdoutCandidates = useMemo(
    () =>
      state.roster.filter((p) => {
        if (holdoutFilter === 'EXPIRING') return p.yearsLeft <= 1;
        if (holdoutFilter === 'DISGRUNTLED') return p.morale < 65 || p.onTradeBlock;
        return (p.ovr >= 80 && p.yearsLeft <= 1) || p.morale < 65 || p.onTradeBlock;
      }),
    [state.roster, holdoutFilter]
  );

  // =========================================================================
  // PATCH 6.3.1: YEAR-ROUND 3-FILTER CONTRACT EXTENSION, HOLD-IN & RESTRUCTURE POOLS
  // =========================================================================
  const isPlayerActiveHoldIn = (p: Player): boolean => {
    if (!state.activeHoldInCrisis || state.activeHoldInCrisis.resolved) {
      return false;
    }
    return (
      p.id === state.activeHoldInCrisis.playerId ||
      p.name.trim().toLowerCase() === state.activeHoldInCrisis.playerName.trim().toLowerCase()
    );
  };

  const getPlayerDepthStringLabel = (playerId: string, _pos: Player['pos']): string => {
    const slots = Array.isArray(state.depthChart) ? state.depthChart : [];
    if (slots.some((s) => s.string1Id === playerId)) return '1st String Starter';
    if (slots.some((s) => s.string2Id === playerId)) return '2nd String Backup';
    if (slots.some((s) => s.string3Id === playerId)) return '3rd String Depth';
    return 'Rotation Depth';
  };

  const contractYearPlayers = useMemo(() => {
    return [...state.roster]
      .filter((p) => p.yearsLeft <= 1 || isPlayerActiveHoldIn(p))
      .sort((a, b) => {
        const aHold = isPlayerActiveHoldIn(a) ? 1 : 0;
        const bHold = isPlayerActiveHoldIn(b) ? 1 : 0;
        if (aHold !== bHold) return bHold - aHold;
        return b.ovr - a.ovr || calcPlayerCapHit(b) - calcPlayerCapHit(a);
      });
  }, [state.roster, state.activeHoldInCrisis]);

  const twoYearLeftPlayers = useMemo(() => {
    return [...state.roster]
      .filter((p) => p.yearsLeft === 2)
      .sort((a, b) => b.ovr - a.ovr || calcPlayerCapHit(b) - calcPlayerCapHit(a));
  }, [state.roster]);

  const multiYearPlayers = useMemo(() => {
    return [...state.roster]
      .filter((p) => p.yearsLeft >= 3)
      .sort((a, b) => calcPlayerCapHit(b) - calcPlayerCapHit(a) || b.ovr - a.ovr);
  }, [state.roster]);

  const practiceSquadCount = (state.practiceSquad || []).length;

  return (
    <div className="space-y-4">
      {/* ===================================================================== */}
      {/* 6-STAGE OFFSEASON COMMAND BAR & AUTO-SYNCED STAGE SUB-TAB PILLS       */}
      {/* STRICTLY SHOWN ONLY WHEN state.phase === 'Offseason' (PATCH 6.3.1)    */}
      {/* ===================================================================== */}
      {state.phase === 'Offseason' && (
        <div
          data-testid="offseason-warroom-6stage-header"
          className="bg-[#111827] border border-emerald-500/40 rounded-xl p-4 space-y-3 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                {state.seasonYear} Offseason War Room · 90-Man Cap ({state.roster.length}/{maxRosterLimit} Active · {practiceSquadCount}/17 Practice Squad)
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
                {currentStageMeta.fullTitle}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {OFFSEASON_6_STAGES_META[activeStageTab - 1]?.description || currentStageMeta.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-300 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-1.5">
                <span>
                  Cap: <strong className={capMetrics.capSpace >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{fmtM2(capMetrics.capSpace)}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span>
                  Cash: <strong className="text-amber-300">{fmtM(state.liquidCash)}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span>
                  Picks: <strong className="text-white">{state.draftPicks.length}</strong>
                </span>
              </div>
              {(() => {
                const completedAwardsYear =
                  state.endOfSeasonAwards?.seasonYear ||
                  Math.max(2026, (state.seasonYear || 2026) - 1);
                const honorsGalaCompleted =
                  Boolean(state.endOfSeasonAwards?.conferred) ||
                  (state.franchiseHistory || []).some(
                    (h) => h.year === completedAwardsYear && Boolean(h.executiveReportCards)
                  ) ||
                  (state.week || 1) >= 3;
                const ownersDocketCompleted =
                  (ownersDocketStats.total > 0 &&
                    ownersDocketStats.voted >= ownersDocketStats.total) ||
                  (state.week || 1) >= 4;
                return (
                  <>
                    {!honorsGalaCompleted && (
                      <button
                        type="button"
                        data-testid="reopen-nfu-honors-modal-btn"
                        title="Open NFU Honors Gala & Season Report Card"
                        onClick={() => {
                          if (onReopenAwardsCeremonyModal) {
                            onReopenAwardsCeremonyModal();
                          } else {
                            onNavigateTab('history');
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-400 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-xs transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Honors Gala
                      </button>
                    )}
                    {!ownersDocketCompleted && (
                      <button
                        type="button"
                        data-testid="reopen-owners-docket-btn"
                        title="Open Palm Beach Annual Owners Meetings Docket"
                        onClick={() => {
                          setActiveStageTab(3);
                          setStage3SubTab('SUMMIT');
                          if (state.phase === 'Offseason') {
                            onSyncOffseasonStage?.(3);
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-400 text-sky-300 hover:text-[#060911] border border-sky-500/40 font-mono font-bold text-xs transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Owners Docket ({ownersDocketStats.voted}/{ownersDocketStats.total})
                      </button>
                    )}
                  </>
                );
              })()}
              {onAdvanceOffseasonStage && (
                <button
                  type="button"
                  data-testid="offseason-warroom-advance-stage-btn"
                  onClick={() => {
                    if (
                      vacancyTelemetry.criticalVacantSeats.length > 0 &&
                      (state.week === 1 || state.week === 6)
                    ) {
                      setVacancyGuardrailOpen(true);
                      return;
                    }
                    onAdvanceOffseasonStage();
                  }}
                  title={
                    state.week < 6
                      ? `Advance Offseason Stage (${state.week}/6 → ${state.week + 1}/6)`
                      : `Launch ${state.seasonYear} Regular Season Week 1`
                  }
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer shadow-md whitespace-nowrap shrink-0"
                >
                  {state.week < 6 ? `Next Stage →` : `Start Season →`}
                </button>
              )}
              <span data-testid="annual-owners-meeting-docket" className="sr-only">
                Annual NFU Owners Meetings · Commissioner&apos;s Legislative Docket · {state.seasonYear} · 24/32 Supermajority · Propose Rule Change
              </span>
            </div>
          </div>

          {/* PATCH 6.3.7: CRITICAL LEADERSHIP VACANCY GUARDRAIL BANNER */}
          {vacancyTelemetry.criticalVacantSeats.length > 0 &&
            (vacancyGuardrailOpen || state.week === 1 || state.week === 6) && (
              <div
                data-testid="unfilled-leadership-vacancies-guardrail"
                className="rounded-xl bg-rose-950/40 border border-rose-500/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-mono font-extrabold text-rose-300 uppercase flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      ⚠️ UNFILLED LEADERSHIP VACANCIES ({vacancyTelemetry.criticalVacantSeats.map((s) => s.roleTitle).join(', ')})
                    </span>
                  </div>
                  <p className="text-xs text-slate-200">
                    Your franchise has {vacancyTelemetry.criticalVacantSeats.length} open leadership/coordinator seat(s). Hand-pick replacements in the Staff Free Agency War Room below or auto-hire the highest-rated available leaders before advancing to{' '}
                    {state.week < 6 ? `Stage ${state.week + 1}` : 'Regular Season Week 1'}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="stay-stage1-handpick-leaders-btn"
                    onClick={() => {
                      setActiveStageTab(1);
                      setVacancyGuardrailOpen(false);
                      const el = document.querySelector(
                        '[data-testid="stage1-staff-free-agency-war-room"]'
                      );
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 text-amber-300 border border-amber-400/50 font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    🔍 Stay in Stage 1 &amp; Hand-Pick Replacements
                  </button>
                  <button
                    type="button"
                    data-testid="auto-hire-leaders-and-advance-btn"
                    onClick={() => {
                      setVacancyGuardrailOpen(false);
                      if (onAutoHireLeadersAndAdvanceStage) {
                        onAutoHireLeadersAndAdvanceStage();
                      } else {
                        onAutoFillAllStaffVacancies?.();
                        onAdvanceOffseasonStage?.();
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap shadow"
                  >
                    ⚡ Auto-Hire Best Available Leaders &amp; Advance to {state.week < 6 ? `Stage ${state.week + 1}` : 'Week 1'} &rarr;
                  </button>
                </div>
              </div>
            )}

          {/* 6 Horizontal Stage Navigation Pills (Auto-Synced to state.week in Offseason) */}
          <div
            className="flex flex-wrap gap-1.5 bg-[#060911] p-1.5 rounded-xl border border-[#1f2b3e]"
            role="tablist"
            aria-label="Offseason War Room 6-Stage Navigation"
          >
            {STAGE_PILL_DEFS.map((sp) => {
              const isViewing = activeStageTab === sp.stage;
              const isLiveStage = state.week === sp.stage;
              const isCompleted = state.week > sp.stage || activeStageTab > sp.stage;
              return (
                <button
                  key={sp.stage}
                  type="button"
                  role="tab"
                  aria-selected={isViewing}
                  data-testid={`subtab-offseason-stage-${sp.stage}`}
                  onClick={() => {
                    setActiveStageTab(sp.stage);
                    if (state.phase === 'Offseason') {
                      onSyncOffseasonStage?.(sp.stage);
                    }
                  }}
                  className={`flex-1 min-w-[140px] px-3 py-2 rounded-lg font-mono text-xs font-bold transition flex items-center justify-between gap-1.5 cursor-pointer whitespace-nowrap ${
                    isViewing
                      ? 'bg-emerald-500 text-[#060911] shadow'
                      : isLiveStage
                      ? 'bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 hover:text-white'
                      : isCompleted
                      ? 'bg-[#111827] text-emerald-400/90 hover:text-white'
                      : 'bg-[#0b101b] text-slate-400 hover:text-white hover:bg-[#111827]'
                  }`}
                >
                  <span className="truncate">{sp.short}</span>
                  {isLiveStage && !isViewing && (
                    <span className="text-[10px] font-mono uppercase text-amber-300 shrink-0">LIVE</span>
                  )}
                  {isCompleted && !isViewing && (
                    <span className="text-emerald-400 text-[10px] shrink-0">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 1/6: STAFF CAROUSEL, RETIREMENTS & GRIDIRON PANTHEON HOF        */}
      {/* ===================================================================== */}
      {activeStageTab === 1 && (() => {
        const pendingPoachCount = stage1PoachCards.filter((c) => !c.resolved).length;
        return (
        <div data-testid="offseason-stage-1-screen" className="gm-view-enter space-y-4">
          <OffseasonStageHeroBanner
            stage={1}
            eyebrow="Stage 1/6 · Black Monday Staff Carousel, Poaching Defense & Gridiron Pantheon"
            title={`${userTeam?.city} ${userTeam?.name} Coaching Carousel & Front Office War Room`}
            subtitle="Lock your 37-seat coaching & C-Suite hierarchy, defend rising coordinators from rival interviews, and honor retiring franchise icons."
            badgeText={`Staff ${vacancyTelemetry.filledSeatsCount}/${vacancyTelemetry.totalSeats} Filled`}
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          />

          {/* SYSTEM PATCH 4.2: REIGNING GRIDIRON BOWL CHAMPIONS VICTORY PARADE CARD */}
          <ChampionshipVictoryParadeCard
            state={state}
            onClaimParade={onClaimChampionshipParade}
          />

          {/* HORIZONTAL SUB-TAB PILL BAR (v7.4.6 CLEAN 5-PILL BAR, ZERO RIGHT-SIDE CLUTTER) */}
          <div
            data-testid="stage1-horizontal-subtab-bar"
            className="flex flex-wrap items-center gap-1.5 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5"
          >
            <button
              type="button"
              data-testid="stage1-subtab-my-staff"
              onClick={() => setStage1SubTab('MY_STAFF')}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                stage1SubTab === 'MY_STAFF'
                  ? 'bg-emerald-500 text-[#060911] shadow'
                  : 'bg-[#111827] text-slate-300 hover:text-white'
              }`}
            >
              Staff
            </button>
            <button
              type="button"
              data-testid="stage1-subtab-poaching"
              onClick={() => setStage1SubTab('POACHING')}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                stage1SubTab === 'POACHING'
                  ? 'bg-amber-400 text-[#060911] shadow'
                  : 'bg-[#111827] text-slate-300 hover:text-white'
              }`}
            >
              <span>Alerts</span>
              {pendingPoachCount > 0 && (
                <span
                  data-testid="stage1-poaching-badge-count"
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                    stage1SubTab === 'POACHING'
                      ? 'bg-[#060911] text-amber-300'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {pendingPoachCount}
                </span>
              )}
            </button>
            <button
              type="button"
              data-testid="stage1-subtab-open-market"
              onClick={() => setStage1SubTab('OPEN_MARKET')}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                stage1SubTab === 'OPEN_MARKET'
                  ? 'bg-cyan-400 text-[#060911] shadow'
                  : 'bg-[#111827] text-slate-300 hover:text-white'
              }`}
            >
              Open Market
            </button>
            <button
              type="button"
              data-testid="stage1-subtab-retirements"
              onClick={() => setStage1SubTab('RETIREMENTS')}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                stage1SubTab === 'RETIREMENTS'
                  ? 'bg-amber-500 text-[#060911] shadow'
                  : 'bg-[#111827] text-slate-300 hover:text-white'
              }`}
            >
              Retirements
            </button>
            <button
              type="button"
              data-testid="stage1-subtab-hof"
              onClick={() => setStage1SubTab('HOF')}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                stage1SubTab === 'HOF'
                  ? 'bg-amber-300 text-[#060911] shadow'
                  : 'bg-[#111827] text-amber-300 hover:text-white border border-amber-500/30'
              }`}
            >
              Hall of Fame
            </button>
          </div>

          {/* PILL 1: MY STAFF (37/37 VACANCY TRACKER + FULL SEAT DIRECTORY) */}
          {stage1SubTab === 'MY_STAFF' && (
            <StaffFreeAgentMarketplaceAndPoachingPanel
              state={state}
              displayMode="MY_STAFF"
              onHireFreeAgentStaff={(cand, slot) => onHireFreeAgentStaff?.(cand, slot)}
              onPoachRivalStaffMember={(teamId, staff, slot) =>
                onPoachRivalStaffMember?.(teamId, staff, slot)
              }
              onOpenRpgModal={onOpenRpgModal}
              onAdvanceStaffCarouselWave={onAdvanceStaffCarouselWave}
              onAutoFillAllStaffVacancies={onAutoFillAllStaffVacancies}
              onPromoteInternalCandidateForSeat={onPromoteInternalCandidateForSeat}
              onRequestOpenMarketForSeat={(slotId) => {
                setStage1FocusedSeat(slotId);
                setStage1SubTab('OPEN_MARKET');
              }}
              onJumpToRetiringAndHofSection={() => setStage1SubTab('HOF')}
            />
          )}

          {/* PILL 2: POACHING ALERTS & 32-TEAM LEAGUE POACHING WIRE */}
          {stage1SubTab === 'POACHING' && (
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
              <div className="space-y-2.5">
                <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Active Rival Poaching Requests ({pendingPoachCount} Pending)
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {stage1PoachCards.map((card) => (
                    <div
                      key={card.id}
                      data-poach-card="true"
                      data-suitor-abbr={card.suitorAbbr}
                      data-target-role={card.offeredRole}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        card.resolved
                          ? 'bg-[#0b101b]/70 border-emerald-500/35'
                          : 'bg-[#0b101b] border-amber-500/40'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span className="text-amber-300 font-bold truncate">{card.currentRole}</span>
                          <span className="text-slate-400 tabular-nums shrink-0">OVR {card.rating}</span>
                        </div>
                        <div className="text-sm font-bold text-white">{card.name}</div>
                        <div className="text-xs text-slate-300">
                          Targeted by <strong className="text-white">{card.suitorName}</strong> ({card.suitorAbbr}) for{' '}
                          <strong className="text-emerald-300">{card.offeredRole}</strong> ({fmtM2(card.offeredSalaryM)}/yr vs current {fmtM2(card.salaryM)}/yr).
                        </div>
                        {card.isMinorityEligible && (
                          <div className="text-[11px] font-mono text-cyan-300">
                            NFU Resolution JC-2A Eligible · Letting walk awards Special 3rd-Rd Comp Credit
                          </div>
                        )}
                      </div>

                      {card.resolved ? (
                        <div className="text-xs font-mono text-emerald-300 pt-2 border-t border-[#1f2b3e]">
                          ✓ {card.outcomeText || 'Resolved'}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 pt-2 border-t border-[#1f2b3e]">
                          <button
                            type="button"
                            onClick={() => {
                              onOfferStaffRetentionRaise(card.staffId, 1.5);
                              setDismissedPoachIds((prev) => ({
                                ...prev,
                                [card.staffId]: `Retained with +$1.5M raise (${fmtM2(card.salaryM + 1.5)}/yr).`,
                              }));
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer text-left flex items-center justify-between"
                          >
                            <span>Offer +$1.5M Retention Raise</span>
                            <span className="tabular-nums">-$1.5M</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (card.isPrimaryStateEvent) {
                                onResolveCoachingPoachEvent('PROMOTE_AND_MATCH');
                              } else {
                                onPromoteStaffInternally(card.staffId);
                                setDismissedPoachIds((prev) => ({
                                  ...prev,
                                  [card.staffId]: 'Promoted internally (+2 OVR, +4% Chemistry).',
                                }));
                              }
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-[11px] cursor-pointer text-left"
                          >
                            Promote Internally
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const seatKey = `${card.suitorAbbr}::${card.offeredRole.toLowerCase()}`;
                              setFilledSuitorRoleSeats((prev) => ({
                                ...prev,
                                [seatKey]: `Seat filled: ${card.suitorName} hired ${card.name} as ${card.offeredRole}.`,
                              }));
                              if (card.isPrimaryStateEvent) {
                                onResolveCoachingPoachEvent('GRANT_PERMISSION_JC2A');
                              } else {
                                onLetStaffWalkForCompCredit(card.staffId, card.isMinorityEligible);
                                setDismissedPoachIds((prev) => ({
                                  ...prev,
                                  [card.staffId]: card.isMinorityEligible
                                    ? `Granted interview — ${card.suitorName} hired ${card.name} (${card.offeredRole}); Special 3rd-Rd JC-2A Comp Pick awarded!`
                                    : `Let walk to ${card.suitorName} (${card.offeredRole}) & promoted internal assistant.`,
                                }));
                              }
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-200 hover:text-[#060911] font-mono font-bold text-[11px] cursor-pointer text-left"
                          >
                            Let Walk &amp; Collect Minority/Staff Comp Credit
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {leagueWidePoachingWire.length > 0 && (
                <div
                  data-testid="league-wide-32team-poaching-wire-stage1"
                  className="space-y-2.5 pt-3 border-t border-[#1f2b3e]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                      🌐 32-Team League-Wide Coaching &amp; Front-Office Poaching Wire ({leagueWidePoachingWire.length} Rival Moves)
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      Other 31 Franchises Actively Poaching Coordinators, Position Coaches &amp; Asst GMs
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {leagueWidePoachingWire.map((mv) => (
                      <div
                        key={mv.id}
                        data-testid={`league-poach-wire-card-${mv.id}`}
                        className="rounded-lg bg-[#0b101b] border border-cyan-500/30 p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-bold">
                              {mv.fromTeamAbbr} → {mv.toTeamAbbr}
                            </span>
                            <span className="text-amber-300 font-bold tabular-nums">
                              {mv.candidateRating} OVR · ${mv.offeredSalaryM.toFixed(2)}M/yr
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white">
                            {mv.candidateName}{' '}
                            <span className="text-slate-400 font-normal">
                              ({mv.fromTeamAbbr} {mv.fromRoleTitle} → {mv.toTeamAbbr} {mv.toRoleTitle})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">{mv.moveSummary}</p>
                        </div>
                        <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          {mv.hijackedByUser ? (
                            <span className="text-[11px] font-mono font-bold text-emerald-400">
                              ✓ Hijacked &amp; Signed to Your Staff!
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`hijack-league-poach-btn-${mv.id}`}
                              onClick={() => onHijackLeaguePoachingWireMove?.(mv)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-500/45 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                            >
                              🦅 Hijack / Counter-Offer Candidate
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PILL 3: UNIFIED 2-COLUMN STAFF OPEN MARKET (LEFT 8-COL MARKET / RIGHT 4-COL VACANCIES & HIRING HAUL) */}
          {stage1SubTab === 'OPEN_MARKET' && (() => {
            const userStaffHires = (state.leagueTransactionsLedger || []).filter(
              (tx) =>
                tx.type === 'STAFF_HIRE' &&
                tx.teamAbbr === userTeam.abbr &&
                tx.seasonYear === state.seasonYear
            );
            const totalStaffPayrollM = Number(
              (
                state.staff.reduce((s, m) => s + (m.isVacant ? 0 : m.salary || 0), 0) +
                (state.cSuite?.ceo && !state.cSuite.ceo.isVacant ? state.cSuite.ceo.salaryM || 0 : 0) +
                (state.cSuite?.president && !state.cSuite.president.isVacant
                  ? state.cSuite.president.salaryM || 0
                  : 0)
              ).toFixed(2)
            );
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 min-w-0">
                  <StaffFreeAgentMarketplaceAndPoachingPanel
                    state={state}
                    displayMode="OPEN_MARKET"
                    externalFocusedSeatSlot={stage1FocusedSeat}
                    externalNeedsCategoryFilter={stage1NeedsFilter}
                    onHireFreeAgentStaff={(cand, slot) => onHireFreeAgentStaff?.(cand, slot)}
                    onPoachRivalStaffMember={(teamId, staff, slot) =>
                      onPoachRivalStaffMember?.(teamId, staff, slot)
                    }
                    onOpenRpgModal={onOpenRpgModal}
                    onAdvanceStaffCarouselWave={onAdvanceStaffCarouselWave}
                    onAutoFillAllStaffVacancies={onAutoFillAllStaffVacancies}
                    onPromoteInternalCandidateForSeat={onPromoteInternalCandidateForSeat}
                    onJumpToRetiringAndHofSection={() => setStage1SubTab('HOF')}
                  />
                </div>

                {/* STICKY RIGHT RAIL: EXECUTIVE & COACHING NEEDS GRID + HIRING HAUL & CASH TRACKER */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 self-start">
                  <div
                    data-testid="stage1-staff-vacancies-checklist"
                    className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono font-bold text-amber-300">
                          📋 Executive &amp; Coaching Needs ({userTeam.abbr})
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {37 - vacancyTelemetry.vacantSeats.length}/37 Seats Filled · Click any role to filter market
                        </div>
                      </div>
                      {(stage1FocusedSeat || stage1NeedsFilter) && (
                        <button
                          type="button"
                          onClick={() => {
                            setStage1FocusedSeat(null);
                            setStage1NeedsFilter(null);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-[#060911] font-mono text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Show All
                        </button>
                      )}
                    </div>

                    {/* 3x3 Clickable Executive & Coaching Needs Grid (matches FA Positional Needs style) */}
                    {(() => {
                      const findStaffById = (id: string) => state.staff.find((s) => s.id === id);
                      const posCoaches = state.staff.filter((s) => s.dept === 'Position Coach');
                      const medStaff = state.staff.filter(
                        (s) => s.dept === 'Medical' || s.dept === 'Strength & Analytics' || s.id === 'scout'
                      );
                      const evalSingle = (
                        isOpen: boolean,
                        ovr: number
                      ): { status: 'OPEN' | 'UPGRADE' | 'SET'; ovrLabel: string } => {
                        if (isOpen) return { status: 'OPEN', ovrLabel: 'Vacant' };
                        if (ovr < 78) return { status: 'UPGRADE', ovrLabel: `${ovr} OVR` };
                        return { status: 'SET', ovrLabel: `${ovr} OVR` };
                      };
                      const evalGroup = (
                        members: typeof state.staff
                      ): { status: 'OPEN' | 'UPGRADE' | 'SET'; ovrLabel: string } => {
                        const openCnt = members.filter((m) => m.isVacant).length;
                        const active = members.filter((m) => !m.isVacant);
                        const avg =
                          active.length > 0
                            ? Math.round(active.reduce((a, b) => a + (b.rating || 75), 0) / active.length)
                            : 0;
                        if (openCnt > 0) return { status: 'OPEN', ovrLabel: `${openCnt} Open` };
                        if (avg < 78) return { status: 'UPGRADE', ovrLabel: `Avg ${avg}` };
                        return { status: 'SET', ovrLabel: `Avg ${avg}` };
                      };

                      const ceo = state.cSuite?.ceo;
                      const pres = state.cSuite?.president;
                      const gmS = findStaffById('gm');
                      const hcS = findStaffById('hc');
                      const ocS = findStaffById('oc');
                      const dcS = findStaffById('dc');
                      const stcS = findStaffById('stc');

                      const staffNeedsTiles: Array<{
                        key: 'CEO' | 'PRES' | 'GM' | 'HC' | 'OC' | 'DC' | 'STC' | 'POS' | 'MED';
                        status: 'OPEN' | 'UPGRADE' | 'SET';
                        ovrLabel: string;
                      }> = [
                        { key: 'CEO', ...evalSingle(!ceo || Boolean(ceo.isVacant), ceo?.capitalMarketsRating || 78) },
                        {
                          key: 'PRES',
                          ...evalSingle(
                            !pres || Boolean(pres.isVacant),
                            pres
                              ? Math.round(
                                  ((pres.corporatePartnerships || 78) +
                                    (pres.civicLobbying || 78) +
                                    (pres.venueOperations || 78)) /
                                    3
                                )
                              : 78
                          ),
                        },
                        { key: 'GM', ...evalSingle(!gmS || Boolean(gmS.isVacant), gmS?.rating || 78) },
                        { key: 'HC', ...evalSingle(!hcS || Boolean(hcS.isVacant), hcS?.rating || 78) },
                        { key: 'OC', ...evalSingle(!ocS || Boolean(ocS.isVacant), ocS?.rating || 78) },
                        { key: 'DC', ...evalSingle(!dcS || Boolean(dcS.isVacant), dcS?.rating || 78) },
                        { key: 'STC', ...evalSingle(!stcS || Boolean(stcS.isVacant), stcS?.rating || 78) },
                        { key: 'POS', ...evalGroup(posCoaches) },
                        { key: 'MED', ...evalGroup(medStaff) },
                      ];

                      return (
                        <div
                          data-testid="stage1-staff-needs-grid"
                          className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums"
                        >
                          {staffNeedsTiles.map((tile) => {
                            const isActiveTile = stage1NeedsFilter === tile.key;
                            return (
                              <button
                                key={tile.key}
                                type="button"
                                data-testid={`stage1-staff-need-${tile.key.toLowerCase()}`}
                                onClick={() => {
                                  setStage1FocusedSeat(null);
                                  setStage1NeedsFilter(isActiveTile ? null : tile.key);
                                }}
                                className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                                  isActiveTile
                                    ? 'ring-2 ring-emerald-400 bg-emerald-950/50 border-emerald-400'
                                    : tile.status === 'OPEN'
                                    ? 'bg-rose-950/35 border-rose-500/45 hover:border-rose-400'
                                    : tile.status === 'UPGRADE'
                                    ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400'
                                    : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-white text-[11px]">{tile.key}</span>
                                  <span
                                    className={`text-[9px] px-1 py-0.5 rounded font-black ${
                                      tile.status === 'OPEN'
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : tile.status === 'UPGRADE'
                                        ? 'bg-amber-500/20 text-amber-300'
                                        : 'bg-emerald-500/15 text-emerald-300'
                                    }`}
                                  >
                                    {tile.status}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 mt-1 truncate">
                                  {tile.ovrLabel}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {onAutoFillAllStaffVacancies && vacancyTelemetry.vacantSeats.length > 0 && (
                      <button
                        type="button"
                        onClick={onAutoFillAllStaffVacancies}
                        className="w-full px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                      >
                        ⚡ Auto-Fill All {vacancyTelemetry.vacantSeats.length} Vacancies
                      </button>
                    )}
                  </div>

                  {/* STAFF HIRING HAUL & MASTER LEDGER CASH / OPEX TRACKER */}
                  <div
                    data-testid="stage1-staff-haul-cash-tracker"
                    className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        👔 {state.seasonYear} Staff Hiring Haul ({userStaffHires.length})
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        Cash: <strong className="text-emerald-300">{fmtM2(state.liquidCash)}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                      <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Owner Liquid Cash</div>
                        <div className="text-sm font-extrabold text-emerald-400">
                          {fmtM2(state.liquidCash)}
                        </div>
                      </div>
                      <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Staff &amp; Exec OpEx</div>
                        <div className="text-sm font-extrabold text-amber-300">
                          {fmtM2(totalStaffPayrollM)}/yr
                        </div>
                      </div>
                    </div>

                    {userStaffHires.length === 0 ? (
                      <div className="text-xs font-mono text-slate-400 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                        No hires logged yet in {state.seasonYear}. Click any candidate card on the left to inspect buyout math and sign.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                        {userStaffHires.map((tx) => (
                          <div
                            key={tx.id}
                            className="px-2.5 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between gap-2 text-xs font-mono"
                          >
                            <div className="min-w-0">
                              <div className="font-sans font-bold text-white truncate">
                                {tx.personName}
                              </div>
                              <div className="text-[10px] text-emerald-400 truncate">
                                {tx.posOrRole}
                              </div>
                            </div>
                            <span className="text-[10px] text-amber-300 shrink-0 font-bold">
                              {tx.contractSummary}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </aside>
              </div>
            );
          })()}

          {/* PILL 4: FRANCHISE & LEAGUE VETERAN RETIREMENTS */}
          {stage1SubTab === 'RETIREMENTS' && (
            <div
              id="stage1-retirements-and-hof-section"
              className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4"
            >
              <div className="border-b border-[#1f2b3e] pb-3">
                <div className="text-xs font-mono text-amber-400 font-bold">
                  Stage 1/6 · Veteran Retirements &amp; Ring of Honor
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Franchise &amp; League Veteran Retirements (+ &ldquo;One More Run&rdquo; Pitch)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Persuade aging franchise icons to return for one final title push, or retire their jersey into your Team Ring of Honor (+8% Fan Pulse, +$3.5M Throwback Jersey Cash).
                </p>
              </div>

              <div className="space-y-2.5">
                {userRetiringVeterans.map((vet) => {
                  const decision = state.offseasonRetiredDecisions?.[vet.id];
                  const seasonsPlayed = Math.max(8, vet.age - 21);
                  const allUnionNods = Math.max(1, Math.round((vet.ovr - 74) / 2.5));
                  const capSavingsM = Number(Math.max(0.8, vet.baseSalary).toFixed(2));
                  const deadCapM = Number(Math.max(0, vet.signingBonusProrated).toFixed(2));
                  return (
                    <div
                      key={vet.id}
                      className="rounded-xl bg-[#0b101b] border border-[#1f2b3e] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">
                            <span className="font-mono text-emerald-400 mr-1.5">{vet.pos}</span>
                            {vet.name}
                          </div>
                          <div className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
                            Age {vet.age} · {vet.ovr} OVR · {seasonsPlayed} Seasons · {allUnionNods}x All-Union · Cap Savings {fmtM2(capSavingsM)} · Dead Cap {fmtM2(deadCapM)}
                          </div>
                        </div>
                        {decision && (
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            {decision === 'RETURNED_ONE_MORE_RUN'
                              ? '✓ Returned for 1 Final Season'
                              : decision === 'RETIRED_RING_OF_HONOR'
                              ? '✓ Inducted into Ring of Honor'
                              : '✓ Retired with Honors'}
                          </span>
                        )}
                      </div>

                      {!decision && (
                        <div className="flex flex-wrap gap-2 pt-1.5 border-t border-[#1f2b3e]">
                          <button
                            type="button"
                            onClick={() => onPitchOneMoreRun(vet.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                          >
                            🗣️ Pitch &lsquo;One More Championship Run&rsquo; ($2.5M Bonus / RPG Persuasion)
                          </button>
                          <button
                            type="button"
                            onClick={() => onInductRingOfHonor(vet.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-[11px] cursor-pointer"
                          >
                            🏛️ Induct into Team Ring of Honor ($1.0M Ceremony)
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#1f2b3e]">
                <div className="text-xs font-mono font-bold text-slate-400 mb-2">
                  Notable League-Wide Veteran Retirements ({state.seasonYear})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {leagueRetiringStars.map((lg) => (
                    <div
                      key={lg.id}
                      className="px-3 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <span className="text-slate-200 truncate">
                        <strong className="text-amber-300">{lg.teamAbbr}</strong> {lg.pos} {lg.name} ({lg.age})
                      </span>
                      <span className="text-slate-400 shrink-0 ml-2">
                        {lg.seasons} yrs · {lg.allUnionNods}x All-Union
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PILL 5: GRIDIRON PANTHEON HALL OF FAME INDUCTION CLASS */}
          {stage1SubTab === 'HOF' && (
            <div className="bg-[#111827] border border-amber-500/35 rounded-xl p-5 space-y-4">
              <div className="border-b border-[#1f2b3e] pb-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-amber-400 font-bold">
                    Stage 1/6 · Gridiron Pantheon Enshrinement
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5 flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400" />
                    Gridiron Pantheon Hall of Fame Class
                  </h3>
                </div>
                <span className="text-xs font-mono text-amber-300 tabular-nums">
                  Class of {state.seasonYear}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {leagueRetiringStars.slice(0, 4).map((hof) => (
                  <div
                    key={`hof_${hof.id}`}
                    className="rounded-xl bg-gradient-to-b from-amber-950/35 via-[#0d1422] to-[#080d17] border border-amber-500/40 p-3 flex flex-col items-center text-center gap-2"
                  >
                    <NoirPortraitCard
                      personId={hof.id}
                      name={hof.name}
                      roleLabel={`${hof.pos} · Hall of Fame`}
                      entityType="PLAYER"
                      age={Math.max(40, hof.age)}
                      isHallOfFame
                      isRetired
                      wardrobeMode="HOF_GOLD_JACKET"
                      teamColor="#d97706"
                      accentColor="#fbbf24"
                      archetypeLabel="Gridiron Pantheon"
                      moodOrStatus="ELITE"
                      teamAbbr={hof.teamAbbr}
                      size="sm"
                    />
                    <div className="w-full space-y-1">
                      <div className="text-xs font-bold text-amber-200 truncate">{hof.name}</div>
                      <div className="text-[11px] font-mono text-slate-300 tabular-nums">
                        HOF Score: <strong className="text-amber-300">{hof.hofScore}/100</strong>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                        Peak {hof.ovr} OVR · {hof.allUnionNods}x All-Union · {hof.rings} Ring{hof.rings === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {(state.ringOfHonorInductees || []).length > 0 && (
                <div className="pt-2 border-t border-[#1f2b3e] text-xs font-mono text-amber-200">
                  Team Ring of Honor Retired Numbers:{' '}
                  {(state.ringOfHonorInductees || [])
                    .map((r) => `#${r.jerseyNumber} ${r.name} (${r.pos})`)
                    .join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* STAGE 2/6: EXPIRING CONTRACTS, IN-SEASON EXTENSIONS & HOLD-INS        */}
      {/* ===================================================================== */}
      {activeStageTab === 2 && (
        <div data-testid="offseason-stage-2-screen" className="gm-view-enter space-y-4">
          <SceneArtBanner
            sceneId="agentNegotiation"
            heightClass="h-32 sm:h-40"
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          >
            <div className="flex flex-wrap items-end justify-between gap-2 w-full">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
                  Contract &amp; Super-Agent Negotiation Desk · Re-signing &amp; Extensions
                </div>
                <div className="text-base sm:text-lg font-extrabold text-white drop-shadow">
                  {userTeam?.city} {userTeam?.name} Expiring Contracts &amp; Franchise Tags
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono text-emerald-300 font-bold backdrop-blur-sm">
                Cap Space {fmtM2(capMetrics.capSpace)}
              </span>
            </div>
          </SceneArtBanner>

          {/* UPDATE 4.3: OWNER'S EXECUTIVE DESK & GM DELEGATION BAR */}
          <OwnerAcquisitionExecutiveDeskBar
            state={state}
            stageMode="RESIGNING"
            onDelegateToGm={(mode) => onDelegateAcquisitionToGm?.(mode)}
            onDismissGmSummary={onDismissGmDelegationSummary}
          />

          {/* STAGE 2 HORIZONTAL SUB-TAB PILL BAR (OFFSEASON ONLY — PREVENTS STACKING OPTIONS + DEV LAB + EXPIRING) */}
          {state.phase === 'Offseason' && (
            <div
              data-testid="stage2-horizontal-subtab-bar"
              className="flex flex-wrap items-center justify-between gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="stage2-subtab-expiring"
                  onClick={() => setStage2SubTab('EXPIRING_TAGS')}
                  className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    stage2SubTab === 'EXPIRING_TAGS'
                      ? 'bg-emerald-500 text-[#060911] shadow'
                      : 'bg-[#111827] text-slate-300 hover:text-white'
                  }`}
                >
                  Expiring ({contractYearPlayers.length})
                </button>
                <button
                  type="button"
                  data-testid="stage2-subtab-options"
                  onClick={() => setStage2SubTab('CONTRACT_OPTIONS')}
                  className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    stage2SubTab === 'CONTRACT_OPTIONS'
                      ? 'bg-amber-400 text-[#060911] shadow'
                      : 'bg-[#111827] text-slate-300 hover:text-white'
                  }`}
                >
                  Club Options
                </button>
                <button
                  type="button"
                  data-testid="stage2-subtab-devlab"
                  onClick={() => setStage2SubTab('DEV_LAB')}
                  className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    stage2SubTab === 'DEV_LAB'
                      ? 'bg-cyan-400 text-[#060911] shadow'
                      : 'bg-[#111827] text-slate-300 hover:text-white'
                  }`}
                >
                  🧪 Offseason Dev Lab
                </button>
              </div>
              <span className="text-[11px] font-mono text-slate-400 px-2">
                Cap Space {fmtM2(capMetrics.capSpace)} · Floor {cbaFloorMet ? 'Met ✓' : `Need +${fmtM2(cbaFloorTargetM - capMetrics.activeCap)}`}
              </span>
            </div>
          )}

          {state.phase === 'Offseason' && stage2SubTab === 'CONTRACT_OPTIONS' && (
            <Stage2ContractOptionsQueuePanel
              state={state}
              onResolveContractOption={(playerId, decision) =>
                onResolveContractOption?.(playerId, decision)
              }
            />
          )}

          {state.phase === 'Offseason' && stage2SubTab === 'DEV_LAB' && (
            <OffseasonDevelopmentLabPanel
              state={state}
              onEnrollPlayerInDevLab={(playerId, progId) =>
                onEnrollPlayerInDevLab?.(playerId, progId)
              }
              onRunDevLabSessions={() => onRunDevLabSessions?.()}
            />
          )}

          {(state.phase !== 'Offseason' || stage2SubTab === 'EXPIRING_TAGS') && (
          <>
          {/* Top Summary Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Available Cap Space</div>
              <div className={`text-lg font-bold mt-0.5 ${capMetrics.capSpace >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {fmtM2(capMetrics.capSpace)}
              </div>
              <div className="text-[11px] text-slate-400">Cap Ceiling {fmtM(state.salaryCap)}</div>
            </div>
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">
                CBA {Math.round(cbaFloorPct * 100)}% Spending Floor
              </div>
              <div className={`text-lg font-bold mt-0.5 ${cbaFloorMet ? 'text-emerald-400' : 'text-amber-300'}`}>
                {fmtM(cbaFloorTargetM)}
              </div>
              <div className="text-[11px] text-slate-400">
                {cbaFloorMet
                  ? 'Floor Compliant ✓'
                  : `Need +${fmtM2(cbaFloorTargetM - capMetrics.activeCap)} to meet floor`}
              </div>
            </div>
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">
                {state.phase === 'Offseason' ? 'Expiring & 1-Yr Contracts' : 'Contract-Year & Hold-Ins'}
              </div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">
                {contractYearPlayers.length} Active · {twoYearLeftPlayers.length} Early-Bird (2 Yr)
              </div>
              <div className="text-[11px] text-slate-400">
                Active Roster {state.roster.length}/{maxRosterLimit}
              </div>
            </div>
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5">
              <div className="text-[11px] text-slate-400">Franchise / Transition Tag</div>
              <div className={`text-lg font-bold mt-0.5 ${state.franchiseTagUsedThisOffseason ? 'text-amber-300' : 'text-emerald-400'}`}>
                {state.franchiseTagUsedThisOffseason ? 'USED / EARMARKED' : '1 AVAILABLE'}
              </div>
              <div className="text-[11px] text-slate-400 leading-snug">
                {state.franchiseTagUsedThisOffseason
                  ? state.franchiseTaggedPlayerName || 'Tag Assigned'
                  : 'Exclusive, Non-Exclusive or Transition'}
              </div>
            </div>
          </div>

          {/* =================================================================== */}
          {/* UNIFIED 2-COLUMN RE-SIGNING & TAG WAR ROOM (LEFT 8-COL CLICKABLE    */}
          {/* CARDS + OFFER MODAL / RIGHT 4-COL STICKY NEEDS, HAUL & CAP TRACKER) */}
          {/* =================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 space-y-4 min-w-0">
          <div
            data-testid="inseason-resigning-extension-desk"
            className="bg-[#111827] border border-emerald-500/40 rounded-xl overflow-hidden shadow-xl"
          >
            <div className="p-4 bg-[#0b101b] border-b border-[#1f2b3e] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                    ✍️ {state.seasonYear} {state.phase} · Active Roster Extensions, Early-Bird Locking &amp; Restructures
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                    Click any player card to open the Contract Offer, Franchise Tag &amp; Restructure Modal
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('cap_incentives')}
                  className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-xs font-mono font-bold text-emerald-400 cursor-pointer whitespace-nowrap"
                >
                  Open Full CBA Cap Room &rarr;
                </button>
              </div>

              {/* 3 LIVE CONTRACT NEGOTIATION FILTERS */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="resign-filter-1yr"
                  onClick={() => setResignFilterTier('1YR')}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                    resignFilterTier === '1YR'
                      ? 'bg-emerald-500 text-[#060911] border-emerald-400 shadow'
                      : 'bg-[#111827] hover:bg-[#182235] text-slate-200 border-[#1f2b3e]'
                  }`}
                >
                  <span>🚨 Expiring &amp; Hold-Ins (1 Yr — {contractYearPlayers.length})</span>
                </button>

                <button
                  type="button"
                  data-testid="resign-filter-2yr"
                  onClick={() => setResignFilterTier('2YR')}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                    resignFilterTier === '2YR'
                      ? 'bg-cyan-500 text-[#060911] border-cyan-400 shadow'
                      : 'bg-[#111827] hover:bg-[#182235] text-slate-200 border-[#1f2b3e]'
                  }`}
                >
                  <span>⏳ Early-Bird Window (2 Yrs — {twoYearLeftPlayers.length})</span>
                </button>

                <button
                  type="button"
                  data-testid="resign-filter-restructure"
                  onClick={() => setResignFilterTier('RESTRUCTURE')}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                    resignFilterTier === 'RESTRUCTURE'
                      ? 'bg-amber-500 text-[#060911] border-amber-400 shadow'
                      : 'bg-[#111827] hover:bg-[#182235] text-slate-200 border-[#1f2b3e]'
                  }`}
                >
                  <span>📋 Restructure Core (3+ Yrs — {multiYearPlayers.length})</span>
                </button>
              </div>
            </div>

            {/* FILTER 1 & 2: SCANNABLE 2-LINE CLICKABLE PLAYER CARDS */}
            {(resignFilterTier === '1YR' || resignFilterTier === '2YR') && (
              <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto">
                {(resignFilterTier === '1YR' ? contractYearPlayers : twoYearLeftPlayers).map((p) => {
                  const isHoldIn = isPlayerActiveHoldIn(p);
                  const isEarlyBird = resignFilterTier === '2YR';
                  const capHitM = calcPlayerCapHit(p);
                  const agentMod = getSuperAgentNegotiationModifier(p, state);
                  const baseAsk = estimateFaMarketAsk(p, hasFacilityFaDiscount);
                  const earlyBirdMult = isEarlyBird ? 0.92 : 1.0;
                  const jetDiscountMult = state.executiveSummit?.privateJetUsedPlayerIds?.includes(p.id)
                    ? 0.9
                    : 1.0;
                  const askAavM = Number(
                    Math.max(
                      1.1,
                      (isHoldIn
                        ? Math.max(baseAsk.apyM * 1.12, capHitM + 4.5)
                        : baseAsk.apyM) *
                        agentMod.priceMultiplier *
                        earlyBirdMult *
                        jetDiscountMult
                    ).toFixed(2)
                  );
                  const askYears = p.age >= 31 ? 2 : 3;
                  return (
                    <div
                      key={p.id}
                      data-testid={`resign-player-row-${p.id}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setStage2ModalYears(askYears);
                        setStage2ModalAavMult(1.0);
                        setSelectedStage2Modal({ player: p, source: resignFilterTier });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setStage2ModalYears(askYears);
                          setStage2ModalAavMult(1.0);
                          setSelectedStage2Modal({ player: p, source: resignFilterTier });
                        }
                      }}
                      className={`rounded-lg border px-3 py-2.5 cursor-pointer transition group ${
                        isHoldIn
                          ? 'bg-rose-950/30 border-rose-500/60 hover:border-rose-400'
                          : 'bg-[#0b101b] border-[#1f2b3e] hover:bg-[#141e33] hover:border-emerald-500/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <NoirPortraitCard
                          personId={p.id}
                          name={p.name}
                          roleLabel={p.pos}
                          entityType="PLAYER"
                          age={p.age}
                          teamColor={userTeam.color}
                          teamAbbr={userTeam.abbr}
                          size="xs"
                          hideBottomStamp
                        />
                        <div className="min-w-0 flex-1">
                          {/* Line 1: POS, Name, Hold-In/Early-Bird badge, OVR/POT */}
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-black shrink-0">
                                {p.pos}
                              </span>
                              <span className="font-sans font-bold text-sm text-white group-hover:text-emerald-300 transition truncate" title={p.name}>
                                {p.name}
                              </span>
                              {isHoldIn && (
                                <span
                                  data-testid={`active-holdin-badge-${p.id}`}
                                  className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 font-mono text-[9px] font-extrabold shrink-0 whitespace-nowrap"
                                >
                                  🚨 HOLD-IN
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] font-bold text-emerald-400 shrink-0 whitespace-nowrap">
                              {p.ovr}/{p.pot}
                            </span>
                          </div>

                          {/* Line 2: Age, Cap Hit, Market Ask, Quick Offer CTA */}
                          <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-mono tabular-nums">
                            <div className="flex items-center gap-2 min-w-0 truncate text-slate-400">
                              <span className="shrink-0">Age {p.age}</span>
                              <span className="shrink-0">Cap {fmtM2(capHitM)}</span>
                              <span className="text-amber-300 font-bold shrink-0">
                                Ask {fmtM2(askAavM)}/yr
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 group-hover:bg-emerald-500 text-emerald-300 group-hover:text-[#060911] border border-emerald-500/40 font-bold text-[10px] shrink-0 whitespace-nowrap transition">
                              {isEarlyBird ? 'Extend -8% →' : 'Offer / Tag →'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {(resignFilterTier === '1YR' ? contractYearPlayers : twoYearLeftPlayers).length === 0 && (
                  <div className="col-span-full text-center py-6 text-xs font-mono text-slate-400">
                    No active roster players currently in this contract window.
                  </div>
                )}
              </div>
            )}

            {/* FILTER 3: CORE MULTI-YEAR RESTRUCTURE CARDS (3+ YRS LEFT) */}
            {resignFilterTier === 'RESTRUCTURE' && (
              <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto">
                {multiYearPlayers.map((p) => {
                  const capHitM = calcPlayerCapHit(p);
                  const spreadYrs = Math.min(5, Math.max(2, p.yearsLeft));
                  const convertAmt = Number((p.baseSalary * 0.5).toFixed(2));
                  const immediateSavingsM = Number(
                    Math.max(0.15, convertAmt - convertAmt / spreadYrs).toFixed(2)
                  );
                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setStage2ModalYears(p.yearsLeft);
                        setStage2ModalAavMult(1.0);
                        setSelectedStage2Modal({ player: p, source: 'RESTRUCTURE' });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setStage2ModalYears(p.yearsLeft);
                          setStage2ModalAavMult(1.0);
                          setSelectedStage2Modal({ player: p, source: 'RESTRUCTURE' });
                        }
                      }}
                      className="bg-[#0b101b] hover:bg-[#141e33] border border-[#1f2b3e] hover:border-amber-500/60 rounded-lg px-3 py-2.5 cursor-pointer transition group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <NoirPortraitCard
                          personId={p.id}
                          name={p.name}
                          roleLabel={p.pos}
                          entityType="PLAYER"
                          age={p.age}
                          teamColor={userTeam.color}
                          teamAbbr={userTeam.abbr}
                          size="xs"
                          hideBottomStamp
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-black shrink-0">
                                {p.pos}
                              </span>
                              <span className="font-sans font-bold text-sm text-white group-hover:text-amber-300 transition truncate" title={p.name}>
                                {p.name}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] font-bold text-emerald-400 shrink-0 whitespace-nowrap">
                              +{fmtM2(immediateSavingsM)} Save
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-mono tabular-nums">
                            <div className="flex items-center gap-2 min-w-0 truncate text-slate-400">
                              <span className="text-white font-bold shrink-0">{p.ovr} OVR</span>
                              <span className="shrink-0">{p.yearsLeft} Yrs</span>
                              <span className="text-amber-300 shrink-0">Hit {fmtM2(capHitM)}</span>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-amber-500/15 group-hover:bg-amber-500 text-amber-300 group-hover:text-[#060911] border border-amber-500/40 font-bold text-[10px] shrink-0 whitespace-nowrap transition">
                              Restructure →
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* OFFSEASON-ONLY: FRANCHISE TAG SELECTOR & CLICKABLE EXPIRING UFA CARDS */}
          {state.phase === 'Offseason' && (
            <>
              {/* Franchise & Transition Tag Selector Card */}
              <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-amber-400 font-bold">
                      CBA Article 10 · Franchise &amp; Transition Tag Command Card
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Lock 1 expiring star onto a guaranteed 1-year positional tender before Free Agency opens.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="stage2-auto-resign-core-btn"
                    onClick={onAutoReSignCoreStarters}
                    disabled={pendingExpiring.filter((e) => e.player.ovr >= 80).length === 0}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                  >
                    🤖 GM Auto-Re-Sign Core Starters (OVR ≥ 80)
                  </button>
                </div>

                {pendingExpiring.length > 0 && !state.franchiseTagUsedThisOffseason ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3.5">
                    <div className="lg:col-span-4">
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        Select Expiring Star
                      </label>
                      <select
                        value={effectiveTagPlayerId}
                        onChange={(e) => setSelectedTagPlayerId(e.target.value)}
                        className="w-full bg-[#111827] border border-[#1f2b3e] rounded-lg px-3 py-2 text-xs font-mono text-white"
                      >
                        {pendingExpiring.map((entry) => (
                          <option key={entry.player.id} value={entry.player.id}>
                            {entry.player.pos} {entry.player.name} ({entry.player.ovr} OVR · Ask {fmtM2(entry.marketAavDemandM)}/yr)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="text-[11px] font-mono text-slate-400 mb-1">Tag Designation</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'FRANCHISE', label: 'Exclusive Tag' },
                            { id: 'NON_EXCLUSIVE_FRANCHISE', label: 'Non-Excl. Tag' },
                            { id: 'TRANSITION', label: 'Transition Tag' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTagType(t.id)}
                            className={`px-2 py-2 rounded-lg font-mono text-[11px] font-bold cursor-pointer border ${
                              selectedTagType === t.id
                                ? 'bg-amber-500 text-[#060911] border-amber-400'
                                : 'bg-[#111827] text-slate-300 border-[#1f2b3e] hover:border-slate-600'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-3 flex flex-col gap-1">
                      <div className="text-[11px] font-mono text-amber-300 tabular-nums">
                        1-Yr Tender:{' '}
                        <strong>
                          {selectedTagEntry
                            ? fmtM2(
                                selectedTagType === 'FRANCHISE'
                                  ? selectedTagEntry.franchiseTagCost1YrM
                                  : selectedTagType === 'NON_EXCLUSIVE_FRANCHISE'
                                  ? Number((selectedTagEntry.franchiseTagCost1YrM * 0.92).toFixed(2))
                                  : selectedTagEntry.transitionTagCost1YrM
                              )
                            : '$0.00M'}
                        </strong>
                      </div>
                      <button
                        type="button"
                        data-testid="stage2-apply-selected-tag-btn"
                        onClick={() => {
                          if (effectiveTagPlayerId) {
                            onApplyFranchiseOrTransitionTag(effectiveTagPlayerId, selectedTagType);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                      >
                        Apply Tag Tender
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-mono text-slate-400 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3.5 py-2.5">
                    {state.franchiseTagUsedThisOffseason
                      ? `Tag Window Locked: Applied to ${state.franchiseTaggedPlayerName}.`
                      : 'No unsigned expiring players remain in the tag window.'}
                  </div>
                )}
              </div>

              {/* Expiring Pool Clickable 2-Line Cards */}
              {expiringPool.length > 0 && (
                <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
                  <div className="p-3.5 bg-[#0b101b] border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Offseason Pending UFA Expiring Pool ({expiringPool.length} Players)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Click any expiring player to re-sign, apply a Franchise/Transition Tag, send Private Jet, or let walk for Comp Picks.
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto">
                    {expiringPool.map((item) => {
                      const p = item.player;
                      const isPending = item.status === 'PENDING_DECISION';
                      const desiredYears = p.age >= 31 ? 2 : 3;
                      return (
                        <div
                          key={p.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            if (!isPending) return;
                            setStage2ModalYears(desiredYears);
                            setStage2ModalAavMult(1.0);
                            setSelectedStage2Modal({ player: p, source: 'EXPIRING_POOL' });
                          }}
                          onKeyDown={(e) => {
                            if ((e.key === 'Enter' || e.key === ' ') && isPending) {
                              e.preventDefault();
                              setStage2ModalYears(desiredYears);
                              setStage2ModalAavMult(1.0);
                              setSelectedStage2Modal({ player: p, source: 'EXPIRING_POOL' });
                            }
                          }}
                          className={`bg-[#0b101b] border rounded-lg px-3 py-2.5 transition group ${
                            isPending
                              ? 'border-[#1f2b3e] hover:bg-[#141e33] hover:border-amber-500/60 cursor-pointer'
                              : 'border-[#1f2b3e]/60 opacity-65'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <NoirPortraitCard
                              personId={p.id}
                              name={p.name}
                              roleLabel={p.pos}
                              entityType="PLAYER"
                              age={p.age}
                              teamColor={userTeam.color}
                              teamAbbr={userTeam.abbr}
                              size="xs"
                              hideBottomStamp
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-black shrink-0">
                                    {p.pos}
                                  </span>
                                  <span className="font-sans font-bold text-sm text-white group-hover:text-amber-300 truncate" title={p.name}>
                                    {p.name}
                                  </span>
                                </div>
                                <span className="font-mono text-[11px] font-bold text-emerald-400 shrink-0">
                                  {p.ovr}/{p.pot}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-mono tabular-nums">
                                <div className="flex items-center gap-2 min-w-0 truncate text-slate-400">
                                  <span className="shrink-0">Age {p.age}</span>
                                  <span className="text-amber-300 font-bold shrink-0">
                                    {fmtM2(item.marketAavDemandM)}/yr
                                  </span>
                                  <span className="text-cyan-300 text-[10px] truncate">
                                    {item.compPickTierProjected}
                                  </span>
                                </div>
                                {isPending ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-500/15 group-hover:bg-amber-500 text-amber-300 group-hover:text-[#060911] border border-amber-500/40 font-bold text-[10px] shrink-0 whitespace-nowrap transition">
                                    Negotiate →
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-emerald-400 shrink-0">
                                    {item.status.replace(/_/g, ' ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
            </div>

            {/* STICKY RIGHT RAIL (4 COLS): POSITIONAL NEEDS + RE-SIGNING HAUL & CAP/CASH TRACKER */}
            <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 self-start">
              <div
                data-testid="stage2-positional-needs-checklist"
                className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
              >
                <div>
                  <div className="text-xs font-mono font-bold text-amber-300">
                    📋 Positional Needs Checklist ({userTeam.abbr})
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Prioritize re-signings where depth is NEED or THIN
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                  {positionalNeedsChecklist.map((n) => (
                    <div
                      key={`stage2_need_${n.label}`}
                      className={`p-2 rounded-lg border ${
                        n.status === 'NEED'
                          ? 'bg-rose-950/35 border-rose-500/40'
                          : n.status === 'THIN'
                          ? 'bg-amber-950/30 border-amber-500/40'
                          : 'bg-[#0b101b] border-[#1f2b3e]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-white">{n.label}</strong>
                        <span
                          className={`text-[10px] font-bold ${
                            n.status === 'NEED'
                              ? 'text-rose-400'
                              : n.status === 'THIN'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                          }`}
                        >
                          {n.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {n.count}/{n.ideal} · Top {n.topOvr}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                const userExtensions = (state.leagueTransactionsLedger || []).filter(
                  (tx) =>
                    tx.type === 'CONTRACT_EXTENSION' &&
                    tx.teamAbbr === userTeam.abbr &&
                    tx.seasonYear === state.seasonYear
                );
                const floorPctProgress = Math.min(
                  100,
                  Math.max(0, Math.round((capMetrics.activeCap / Math.max(1, cbaFloorTargetM)) * 100))
                );
                return (
                  <div
                    data-testid="stage2-resigning-haul-tracker"
                    className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        ✍️ {state.seasonYear} Re-Signing &amp; Tag Haul ({userExtensions.length})
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        Cash: <strong className="text-cyan-300">{fmtM2(state.liquidCash)}</strong>
                      </span>
                    </div>

                    <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5 font-mono text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Cap Space Remaining</span>
                        <strong className={capMetrics.capSpace >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {fmtM2(capMetrics.capSpace)}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">CBA 89% Cash Floor</span>
                        <span className={cbaFloorMet ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                          {floorPctProgress}% ({fmtM(capMetrics.activeCap)} / {fmtM(cbaFloorTargetM)})
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${cbaFloorMet ? 'bg-emerald-400' : 'bg-amber-400'}`}
                          style={{ width: `${floorPctProgress}%` }}
                        />
                      </div>
                    </div>

                    {userExtensions.length === 0 ? (
                      <div className="text-xs font-mono text-slate-400 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                        No extensions or tags executed yet in {state.seasonYear}. Click any player card on the left to negotiate.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                        {userExtensions.map((tx) => (
                          <div
                            key={tx.id}
                            className="px-2.5 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between gap-2 text-xs font-mono"
                          >
                            <div className="min-w-0">
                              <div className="font-sans font-bold text-white truncate">
                                {tx.posOrRole} {tx.personName}
                              </div>
                              <div className="text-[10px] text-emerald-400 truncate">
                                {tx.contractSummary}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </aside>
          </div>

          {/* CLICKABLE STAGE 2 CONTRACT OFFER, TAG & EXTENSION POP-UP MODAL */}
          {selectedStage2Modal && (() => {
            const { player: p, source } = selectedStage2Modal;
            const isHoldIn = isPlayerActiveHoldIn(p);
            const isEarlyBird = source === '2YR';
            const isRestructure = source === 'RESTRUCTURE';
            const expEntry = expiringPool.find((e) => e.player.id === p.id);
            const capHitM = calcPlayerCapHit(p);
            const depthLabel = getPlayerDepthStringLabel(p.id, p.pos);
            const agentMod = getSuperAgentNegotiationModifier(p, state);
            const baseAsk = estimateFaMarketAsk(p, hasFacilityFaDiscount, state.salaryCap);
            const earlyBirdMult = isEarlyBird ? 0.92 : 1.0;
            const jetSent = Boolean(state.executiveSummit?.privateJetUsedPlayerIds?.includes(p.id));
            const jetDiscountMult = jetSent ? 0.9 : 1.0;
            const rawStage2Ask = expEntry
              ? expEntry.marketAavDemandM * agentMod.priceMultiplier * earlyBirdMult * jetDiscountMult
              : (isHoldIn
                  ? Math.max(baseAsk.apyM * 1.08, capHitM + 3.0)
                  : baseAsk.apyM) *
                agentMod.priceMultiplier *
                earlyBirdMult *
                jetDiscountMult;
            const marketAskAavM = clampPlayerAavToPositionalCeiling(
              p.pos,
              rawStage2Ask,
              state.salaryCap,
              agentMod.isGrudgeTax
            );
            const offerAavM = Number(Math.max(1.0, marketAskAavM * stage2ModalAavMult).toFixed(2));
            const totalPkgM = Number((offerAavM * stage2ModalYears).toFixed(2));
            const upfrontBonusCashM = Number((offerAavM * 0.35).toFixed(2));
            const tagCostM = expEntry
              ? calculatePositionalFranchiseTagM(
                  p.pos,
                  state.salaryCap,
                  state.roster,
                  p.baseSalary
                )
              : calculatePositionalFranchiseTagM(
                  p.pos,
                  state.salaryCap,
                  state.roster,
                  p.baseSalary
                );
            const spreadYrs = Math.min(5, Math.max(2, p.yearsLeft));
            const convertAmt = Number((p.baseSalary * 0.5).toFixed(2));
            const restructureSavingsM = Number(
              Math.max(0.15, convertAmt - convertAmt / spreadYrs).toFixed(2)
            );

            return (
              <ModalPortal
                data-testid="stage2-contract-offer-modal"
                onBackdropClick={() => setSelectedStage2Modal(null)}
              >
                <div
                  className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-emerald-500/60 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Sticky Header */}
                  <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1f2b3e] px-4 py-3.5 bg-[#0b101b]">
                    <div className="flex items-center gap-3 min-w-0">
                      <NoirPortraitCard
                        personId={p.id}
                        name={p.name}
                        roleLabel={p.pos}
                        entityType="PLAYER"
                        age={p.age}
                        teamColor={userTeam.color}
                        teamAbbr={userTeam.abbr}
                        size="md"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-mono text-xs font-black">
                            {p.pos}
                          </span>
                          <h4 className="text-lg font-extrabold text-white truncate">{p.name}</h4>
                          {isHoldIn && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 font-mono text-[10px] font-extrabold">
                              🚨 ACTIVE HOLD-IN
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-emerald-400 font-bold">
                          {p.ovr} OVR · {p.pot} POT · Age {p.age} · {depthLabel}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          🏈 {getPlayerPlaystyleArchetype(p)} · 💼 {agentMod.entry.fullDisplayTitle} ({agentMod.discountLabel})
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="stage2-contract-modal-close-btn"
                      onClick={() => setSelectedStage2Modal(null)}
                      className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer shrink-0"
                    >
                      ✕ Close
                    </button>
                  </div>

                  {/* Scrollable Body */}
                  <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
                  {isRestructure ? (
                    <div className="bg-[#111827] border border-amber-500/45 rounded-xl p-4 space-y-3 font-mono text-xs">
                      <div className="text-amber-300 font-bold uppercase tracking-wider text-[11px]">
                        💳 CBA 50% Base Salary → Prorated Signing Bonus Restructure
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-[#060911] rounded-lg p-2.5 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">Current Cap Hit</div>
                          <div className="text-sm font-extrabold text-white">{fmtM2(capHitM)}</div>
                        </div>
                        <div className="bg-[#060911] rounded-lg p-2.5 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">Base Converted</div>
                          <div className="text-sm font-extrabold text-cyan-300">{fmtM2(convertAmt)}</div>
                        </div>
                        <div className="bg-[#060911] rounded-lg p-2.5 border border-[#1f2b3e]">
                          <div className="text-[10px] text-slate-400">Yr-1 Cap Freed</div>
                          <div className="text-sm font-extrabold text-emerald-400">+{fmtM2(restructureSavingsM)}</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {onSendOwnerPrivateJetPitch && (
                        <div>
                          {jetSent ? (
                            <div
                              data-testid={`owner-private-jet-sent-${p.id}`}
                              className="w-full text-center px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-300 font-mono font-bold text-xs"
                            >
                              ✈️ Owner&apos;s Private Jet VIP Dinner Sent (-10% Asking AAV &amp; +15 Loyalty Locked)
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid={`owner-private-jet-btn-${p.id}`}
                              onClick={() => onSendOwnerPrivateJetPitch(p, 'RESIGNING')}
                              className="w-full px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-400/50 font-mono font-bold text-xs cursor-pointer transition"
                            >
                              ✈️ Send Owner&apos;s Private Jet VIP Dinner (-$1.50M Cash → -10% Asking AAV &amp; +15 Loyalty)
                            </button>
                          )}
                        </div>
                      )}

                      <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3 font-mono text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-emerald-400 font-bold uppercase text-[11px]">
                            Extension / Re-Signing Proposal {isEarlyBird ? '(Early-Bird -8% Active)' : ''}
                          </span>
                          <span className="text-slate-400">
                            Market Ask: <strong className="text-amber-300">{fmtM2(marketAskAavM)}/yr</strong>
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-300">Annual Average Value (AAV)</span>
                            <span className="text-white font-extrabold text-sm">
                              {fmtM2(offerAavM)}/yr ({Math.round(stage2ModalAavMult * 100)}% of Ask)
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.85}
                            max={1.25}
                            step={0.05}
                            value={stage2ModalAavMult}
                            onChange={(e) => setStage2ModalAavMult(Number(e.target.value))}
                            className="w-full accent-emerald-400 cursor-pointer"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="text-[11px] text-slate-400">Contract Term</div>
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((y) => (
                              <button
                                key={y}
                                type="button"
                                onClick={() => setStage2ModalYears(y)}
                                className={`flex-1 py-1.5 rounded font-bold cursor-pointer border transition ${
                                  stage2ModalYears === y
                                    ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                                    : 'bg-[#060911] text-slate-300 border-[#1f2b3e]'
                                }`}
                              >
                                {y} Yr{y > 1 ? 's' : ''}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1f2b3e] text-center">
                          <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                            <div className="text-[10px] text-slate-400">Total Value</div>
                            <div className="text-sm font-extrabold text-white">{fmtM2(totalPkgM)}</div>
                          </div>
                          <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                            <div className="text-[10px] text-slate-400">Yr-1 Cap Hit</div>
                            <div className="text-sm font-extrabold text-amber-300">{fmtM2(offerAavM)}</div>
                          </div>
                          <div className="bg-[#060911] rounded-lg p-2 border border-[#1f2b3e]">
                            <div className="text-[10px] text-slate-400">Bonus Cash</div>
                            <div className="text-sm font-extrabold text-cyan-300">{fmtM2(upfrontBonusCashM)}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  </div>

                  {/* Sticky Action Footer */}
                  <div className="shrink-0 px-4 py-3 border-t border-[#1f2b3e] bg-[#0b101b]">
                    {isRestructure ? (
                      <button
                        type="button"
                        data-testid={`resign-restructure-btn-${p.id}`}
                        onClick={() => {
                          onRestructureActiveRosterPlayer?.(p.id, 50);
                          setSelectedStage2Modal(null);
                        }}
                        className="w-full px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                      >
                        💳 Execute 50% Bonus Restructure (+{fmtM2(restructureSavingsM)} Cap Freed)
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStage2Modal(null);
                              onOpenRpgModal({
                                entityType: 'PLAYER',
                                entityId: p.id,
                                forcedTopicId: 'PLAYER_EXTENSION_OR_ROLE',
                              });
                            }}
                            className="px-3 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-xs cursor-pointer"
                          >
                            🗣️ Negotiate in RPG
                          </button>
                          {expEntry && (
                            <button
                              type="button"
                              onClick={() => {
                                onLetExpiringPlayerWalkForCompPick(p.id);
                                setSelectedStage2Modal(null);
                              }}
                              className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white font-mono font-bold text-xs cursor-pointer"
                            >
                              👋 Let Walk ({expEntry.compPickTierProjected})
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isEarlyBird && !state.franchiseTagUsedThisOffseason && (
                            <button
                              type="button"
                              data-testid={`resign-earmark-tag-btn-${p.id}`}
                              onClick={() => {
                                if (expEntry) {
                                  onApplyFranchiseOrTransitionTag(p.id, 'FRANCHISE');
                                } else {
                                  onEarmarkFranchiseTagActivePlayer?.(p.id, tagCostM);
                                }
                                setSelectedStage2Modal(null);
                              }}
                              className="px-3.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/45 font-mono font-bold text-xs cursor-pointer"
                            >
                              🏷️ Franchise Tag ({fmtM2(tagCostM)})
                            </button>
                          )}
                          <button
                            type="button"
                            data-testid={`resign-quick-sign-btn-${p.id}`}
                            onClick={() => {
                              if (source === 'EXPIRING_POOL') {
                                onReSignExpiringPlayer(p.id, stage2ModalYears);
                              } else if (onExtendActiveRosterPlayer) {
                                onExtendActiveRosterPlayer(p.id, stage2ModalYears, offerAavM, isEarlyBird);
                              } else {
                                onReSignExpiringPlayer(p.id, stage2ModalYears);
                              }
                              setSelectedStage2Modal(null);
                            }}
                            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer shadow"
                          >
                            ✍️ Sign {stage2ModalYears}-Yr Deal ({fmtM2(offerAavM)}/yr)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </ModalPortal>
            );
          })()}
          </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 3/6: NFU COMBINE, TOP-30 MRI & PALM BEACH OWNERS SUMMIT         */}
      {/* ===================================================================== */}
      {activeStageTab === 3 && (
        <div data-testid="offseason-stage-3-screen" className="gm-view-enter space-y-4">
          {state.phase === 'Offseason' && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="stage3-subtab-combine"
                  onClick={() => setStage3SubTab('COMBINE')}
                  className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer ${
                    stage3SubTab === 'COMBINE'
                      ? 'bg-cyan-500 text-[#060911] shadow'
                      : 'bg-[#111827] text-slate-300 hover:text-white'
                  }`}
                >
                  Combine
                </button>
                <button
                  type="button"
                  data-testid="stage3-subtab-summit"
                  onClick={() => setStage3SubTab('SUMMIT')}
                  className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer ${
                    stage3SubTab === 'SUMMIT'
                      ? 'bg-amber-400 text-[#060911] shadow'
                      : 'bg-[#111827] text-amber-300 hover:text-white border border-amber-500/30'
                  }`}
                >
                  Owners Summit ({ownersDocketStats.voted}/{ownersDocketStats.total})
                </button>
              </div>
              <span className="text-[11px] font-mono text-slate-400 px-2">
                {stage3SubTab === 'SUMMIT'
                  ? 'March League Meetings · 24/32 Supermajority Rule Votes'
                  : 'Indianapolis Combine · 320-Prospect Tape & CMO Medicals'}
              </span>
            </div>
          )}

          {state.phase === 'Offseason' && stage3SubTab === 'SUMMIT' ? (
            <div data-testid="stage3-palm-beach-summit-view">
              <AnnualOwnersMeetingsSummitPanel
                state={state}
                contextMode="OFFSEASON_STAGE"
                currentOffseasonStage={3}
                onNavigateHistory={() => onNavigateTab('history')}
                onWhipResolution={(resId, actionId, dir) =>
                  onWhipOwnersMeetingResolution?.(resId, actionId, dir)
                }
                onCallRollCallVote={(resId, vote) =>
                  onCallOwnersMeetingRollCallVote?.(resId, vote)
                }
                onAddOwnerProposal={(resId) => onAddOwnersMeetingProposal?.(resId)}
                onSelectCbaVariant={(variant) => onSelectOwnersMeetingCbaVariant?.(variant)}
                onOpenSwingOwnerRpg={(target, resId, dir) =>
                  onOpenSwingOwnerRpg ? onOpenSwingOwnerRpg(target, resId, dir) : onOpenRpgModal(target)
                }
                onOpenFullBoardroom={() => onNavigateTab('boardroom')}
                onOpenRpgModal={onOpenRpgModal}
              />
            </div>
          ) : (
          <>
          <OffseasonStageHeroBanner
            stage={3}
            eyebrow={
              state.phase === 'Offseason'
                ? 'Stage 3/6 · Indianapolis Scouting Combine, Pro Days & Top-30 MRI Visits'
                : `${state.seasonYear} College Scouting & Big Board Intelligence`
            }
            title="NFU Scouting Combine & 320-Prospect Intelligence Board"
            subtitle="Strip potential fog-of-war with film tape hours, CMO medical MRI checks, and regional Pro Day workouts."
            badgeText={`${scoutingHoursLeft}/300 Scouting Hrs · ${30 - visitedCount} Top-30 Left`}
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          />
          {/* Scouting Resource Header */}
          <div className="bg-[#111827] border border-cyan-500/40 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-400 font-bold">
                  {state.phase === 'Offseason'
                    ? 'Stage 3/6 · NFU Scouting Combine, Regional Pro Days & Top-30 Facility MRI Visits'
                    : `🎯 ${state.seasonYear} In-Season College Scouting & Upcoming Draft Class Big Board`}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  320-Prospect Scouting &amp; Chief Medical Officer Intelligence Board
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300 mt-1">
                  <span>
                    Scouting Hours: <strong className="text-cyan-300">{scoutingHoursLeft} / 300 hrs</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    Top-30 MRI Visits: <strong className="text-emerald-400">{30 - visitedCount} / 30 remaining</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className={classicAutoUnlockedCount > 0 ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                    {classicAutoUnlockedCount > 0
                      ? 'East-West Senior Gridiron Classic Hosted (25 Seniors 100% Auto-Scouted ✓)'
                      : 'Upgrade Practice Facility to Tier 3+ to host East-West Senior Gridiron Classic (+25 Auto-Scouted Seniors)'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                data-testid="stage3-auto-allocate-scouting-btn"
                onClick={onAutoAllocateScoutingAndTop30}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                ⚡ Auto-Allocate All Remaining Scouting Hours &amp; Top-30 Visits
              </button>
            </div>

            {/* Position Filter Bar */}
            <div className="flex flex-wrap gap-1 pt-2 border-t border-[#1f2b3e]">
              {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'ST'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setCombinePosFilter(pos)}
                  className={`px-2.5 py-1 rounded font-mono text-xs font-bold cursor-pointer ${
                    combinePosFilter === pos
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'bg-[#0b101b] text-slate-400 hover:text-white border border-[#1f2b3e]'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          {/* 2-COLUMN COMBINE INTELLIGENCE DESK: LEFT 8-COL 250-PROSPECT BOARD / RIGHT 4-COL MEDIA BUZZ & SCOUT "MY GUYS" */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive 250-Prospect Combine Table */}
          <div className="lg:col-span-8 bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden min-w-0">
            <div className="overflow-x-auto max-h-[620px]">
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">RK</th>
                    <th className="p-2.5">POS</th>
                    <th className="p-2.5">PROSPECT &amp; COLLEGE</th>
                    <th className="p-2.5">PROJ RD</th>
                    <th className="p-2.5">COMBINE (40 / BENCH / VERT / RAS)</th>
                    <th className="p-2.5">SCOUTED OVR</th>
                    <th className="p-2.5">POTENTIAL</th>
                    <th className="p-2.5">CMO MEDICAL</th>
                    <th className="p-2.5 text-right">SCOUTING ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e]">
                  {combineProspects.slice(0, 75).map((pr) => {
                    const pipelineMatch = findAlmaMaterPipelineMatch(
                      pr.almaMaterCollege || pr.college,
                      state.staff,
                      pr.pos
                    );
                    const isScoutTarget = combineIntel.myGuyIds.has(pr.id);
                    const isMriFull =
                      Boolean(visitedIds[pr.id]) ||
                      classicUnlockedIds.has(pr.id) ||
                      Boolean(pipelineMatch);
                    const isTapeScouted = Boolean(tapeScoutedIds[pr.id]);
                    const m = getCombineMeasurables(pr);
                    const ovrLow = Math.max(58, pr.ovr - (isTapeScouted ? 2 : 6));
                    const ovrHigh = Math.min(95, pr.ovr + (isTapeScouted ? 2 : 6));
                    const potTier =
                      pr.pot >= 90 ? 'Generational' : pr.pot >= 84 ? 'Pro Star' : pr.pot >= 78 ? 'Solid Starter' : 'Depth';
                    return (
                      <tr
                        key={pr.id}
                        data-testid={`combine-prospect-row-${pr.id}`}
                        onClick={() => setInspectedProspectId(pr.id)}
                        className={`hover:bg-[#182235]/70 cursor-pointer transition-colors ${
                          isScoutTarget ? 'bg-amber-950/15' : ''
                        }`}
                        title={`Click row to inspect ${pr.name}'s full Combine & Scouting Card`}
                      >
                        <td className="p-2.5 text-slate-400 font-bold">#{pr.rank}</td>
                        <td className="p-2.5 text-emerald-400 font-bold">{pr.pos}</td>
                        <td className="p-2.5 align-top">
                          <div className="flex items-start gap-2.5 py-0.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setInspectedProspectId(pr.id)}
                              className="shrink-0 cursor-pointer hover:scale-[1.03] transition"
                              title={`Inspect ${pr.name} Combine & Scouting Card`}
                            >
                              <ComicNoirAvatar
                                personId={pr.id}
                                name={pr.name}
                                roleLabel={`${pr.pos} Prospect`}
                                entityType="PLAYER"
                                avatarCategory="PLAYER"
                                age={pr.age}
                                wardrobeMode="DRAFT_CAP"
                                teamColor={userTeam.color}
                                teamAbbr={userTeam.abbr}
                                size="xs"
                                hideBottomStamp
                              />
                            </button>
                            <div className="flex flex-col items-start gap-1 min-w-0">
                            <div className="font-sans font-bold text-white flex flex-wrap items-center gap-1.5 leading-snug">
                              <button
                                type="button"
                                data-testid={`prospect-inspect-trigger-${pr.id}`}
                                onClick={() => setInspectedProspectId(pr.id)}
                                className="hover:text-emerald-300 underline decoration-dotted underline-offset-2 text-left cursor-pointer"
                                title={`Open ${pr.name} Quick-Inspect Combine Card`}
                              >
                                {pr.name}
                              </button>
                              {isScoutTarget && (
                                <span
                                  data-testid="scout-target-badge"
                                  className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[9px] font-black tracking-wide whitespace-nowrap"
                                >
                                  🎯 SCOUT TARGET
                                </span>
                              )}
                              {pr.isBloodRelativeLegacy && (
                                <span
                                  data-testid="generational-bloodline-badge"
                                  className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/50 text-purple-200 font-mono text-[9px] font-bold"
                                >
                                  🧬 Generational Bloodline ({pr.bloodlineRelation || 'Legacy'} of {pr.bloodlineLegendTeamAbbr || 'NFU'} Legend {pr.bloodlineLegendName || ''})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-sans text-slate-400 leading-tight">
                              🎓 {pr.almaMaterCollege || pr.college}
                              {(pr.hometownCity || pr.hometownState)
                                ? ` · 📍 ${[pr.hometownCity, pr.hometownState].filter(Boolean).join(', ')}`
                                : ''}
                              {' · '}Age {pr.age}
                            </div>
                            <span
                              data-testid="prospect-archetype-pill"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-mono text-[10px] font-semibold mt-0.5 whitespace-nowrap"
                            >
                              🏈 {pr.archetype || getPlayerPlaystyleArchetype(pr)}
                            </span>
                            {pipelineMatch && (
                              <div
                                data-testid="alma-mater-pipeline-badge"
                                className="text-[10px] font-mono text-emerald-300 mt-0.5"
                              >
                                🎓 Alma Mater Pipeline Match (+5% Scheme Fit &amp; True OVR Unmasked · {pipelineMatch.matchedCoachRole})
                              </div>
                            )}
                            </div>
                          </div>
                        </td>
                        <td className="p-2.5 text-amber-300">Rd {pr.projectedRound}</td>
                        <td className="p-2.5 text-slate-200">
                          <span className="text-cyan-300 font-bold">{pr.fortyYardDash.toFixed(2)}s</span>
                          {' · '}
                          <span>{m.benchReps} reps</span>
                          {' · '}
                          <span>{m.verticalIn}&quot;</span>
                          {' · '}
                          <span className={m.rasScore >= 9.0 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
                            RAS {m.rasScore}
                          </span>
                        </td>
                        <td className="p-2.5">
                          {isMriFull ? (
                            <span className="text-emerald-400 font-bold">{pr.ovr} TRUE OVR</span>
                          ) : (
                            <span className={isTapeScouted ? 'text-cyan-300 font-bold' : 'text-slate-300'}>
                              {ovrLow}-{ovrHigh} OVR
                            </span>
                          )}
                        </td>
                        <td className="p-2.5">
                          {isMriFull ? (
                            <span className="text-emerald-400 font-bold">{pr.pot} POT ★</span>
                          ) : (
                            <span className="text-slate-400">{potTier}</span>
                          )}
                        </td>
                        <td className="p-2.5">
                          {isMriFull ? (
                            <span
                              className={
                                pr.medicalGrade.includes('A')
                                  ? 'text-emerald-400 font-bold'
                                  : pr.medicalGrade.includes('B')
                                  ? 'text-amber-300'
                                  : 'text-rose-400 font-bold'
                              }
                            >
                              {pr.medicalGrade}
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              {isTapeScouted
                                ? pr.medicalGrade.includes('D')
                                  ? 'Flagged? (MRI Req)'
                                  : 'Likely Clean'
                                : 'Hidden Red Flag ?'}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={isMriFull || isTapeScouted || scoutingHoursLeft < 10}
                              onClick={(e) => {
                                e.stopPropagation();
                                onScoutProspectTape(pr.id);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-cyan-600 disabled:opacity-45 text-cyan-300 hover:text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                            >
                              {isTapeScouted || isMriFull ? 'Tape ✓' : '🔍 Scout Tape (10 Hrs)'}
                            </button>
                            <button
                              type="button"
                              disabled={isMriFull || visitedCount >= 30}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleTop30Visit(pr.id);
                              }}
                              className={`px-2.5 py-1 rounded font-mono font-bold text-[11px] cursor-pointer ${
                                isMriFull
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                                  : 'bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40 disabled:opacity-45'
                              }`}
                            >
                              {isMriFull ? 'MRI Verified ✓' : '🏥 Top-30 Visit + MRI'}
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

          {/* RIGHT RAIL (4 COLS): COMBINE INTELLIGENCE — MEDIA BUZZ & HEAD SCOUT "MY GUYS" */}
          <aside
            data-testid="stage3-combine-intel-rail"
            className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 self-start"
          >
            {/* FEED A: MEDIA BUZZ (RISERS, FALLERS & HIGH-RISK BUST ALERTS) */}
            <div
              data-testid="stage3-combine-media-buzz-feed"
              className="bg-[#111827] border border-cyan-500/40 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                    🎙️ Combine Media Buzz
                  </div>
                  <h4 className="text-xs font-extrabold text-white">
                    Risers, Interview Fallers &amp; Bust Alerts
                  </h4>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-[10px] font-mono font-bold text-cyan-300">
                  {combineIntel.mediaBuzz.length} Takes
                </span>
              </div>

              <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                {combineIntel.mediaBuzz.map((item) => {
                  const catStyles =
                    item.category === 'RISER'
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                      : item.category === 'FALLER'
                      ? 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                      : 'bg-rose-500/15 border-rose-500/50 text-rose-300';
                  const catLabel =
                    item.category === 'RISER'
                      ? '🔥 RISER'
                      : item.category === 'FALLER'
                      ? '📉 FALLER'
                      : '⚠️ BUST ALERT';
                  return (
                    <div
                      key={item.id}
                      data-testid={`combine-media-buzz-card-${item.category.toLowerCase()}`}
                      className="bg-[#0b101b] border border-[#1f2b3e] hover:border-cyan-500/50 rounded-lg p-2.5 space-y-1 transition"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-black whitespace-nowrap ${catStyles}`}
                        >
                          {catLabel}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 truncate">
                          {item.mediaVoiceName} · {item.outletName}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid={`combine-buzz-prospect-btn-${item.prospectId}`}
                        onClick={() => setInspectedProspectId(item.prospectId)}
                        className="text-left text-xs font-bold text-white hover:text-cyan-300 transition cursor-pointer leading-snug block"
                        title={`Inspect ${item.prospectName}'s Combine Card`}
                      >
                        <span className="text-emerald-400 font-mono mr-1">{item.prospectPos}</span>
                        <span className="underline decoration-dotted underline-offset-2">
                          {item.prospectName}
                        </span>
                        <span className="text-slate-400 font-mono font-normal ml-1.5 text-[10px]">
                          ({item.metricBadge})
                        </span>
                      </button>
                      <p className="text-[11px] text-slate-300 leading-snug">{item.take}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FEED B: HEAD SCOUT'S "MY GUYS" HIGH-CONVICTION SHORTLIST */}
            <div
              data-testid="stage3-head-scout-my-guys"
              className="bg-[#111827] border border-amber-500/45 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 truncate">
                    🎯 {combineIntel.headScoutName}&apos;s &ldquo;My Guys&rdquo;
                  </div>
                  <h4 className="text-xs font-extrabold text-white">
                    High-Conviction Scout Targets (Carried to Draft)
                  </h4>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-300 shrink-0">
                  {combineIntel.myGuys.length} Targets
                </span>
              </div>

              <div className="space-y-2 max-h-[270px] overflow-y-auto pr-1">
                {combineIntel.myGuys.map((guy) => (
                  <button
                    key={guy.prospectId}
                    type="button"
                    data-testid={`scout-my-guy-card-${guy.prospectId}`}
                    onClick={() => setInspectedProspectId(guy.prospectId)}
                    className="w-full text-left bg-[#0b101b] hover:bg-[#141e33] border border-[#1f2b3e] hover:border-amber-400/60 rounded-lg p-2.5 space-y-1.5 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ComicNoirAvatar
                        personId={guy.prospectId}
                        name={guy.prospectName}
                        roleLabel={`${guy.prospectPos} Prospect`}
                        entityType="PLAYER"
                        avatarCategory="PLAYER"
                        age={22}
                        wardrobeMode="DRAFT_CAP"
                        teamColor={userTeam.color}
                        teamAbbr={userTeam.abbr}
                        size="xs"
                        hideBottomStamp
                        className="!w-8 !h-8 !rounded-lg shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-white truncate">
                            <span className="text-emerald-400 font-mono mr-1">{guy.prospectPos}</span>
                            {guy.prospectName}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-black shrink-0">
                            SCOUT TARGET
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between gap-2 mt-0.5">
                          <span className="truncate">{guy.college} · Proj Rd {guy.projectedRound}</span>
                          <span className="text-cyan-300 font-bold shrink-0">
                            {guy.ovr}/{guy.pot}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-amber-100/90 italic leading-snug">
                      {guy.scoutQuote}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </aside>
          </div>
          </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 4/6: MULTI-WAVE FREE AGENCY & APPENDIX V COMP PICKS             */}
      {/* ===================================================================== */}
      {activeStageTab === 4 && (
        <div data-testid="offseason-stage-4-screen" className="gm-view-enter space-y-4">
          <OffseasonStageHeroBanner
            stage={4}
            eyebrow={
              state.phase === 'Offseason'
                ? 'Stage 4/6 · Multi-Wave Free Agency Frenzy & Appendix V Comp Picks'
                : `${state.seasonYear} Unrestricted Street Free Agents & Veteran Depth`
            }
            title={`${userTeam?.city} ${userTeam?.name} Free Agency War Room`}
            subtitle="Win bidding wars across 5 market waves, deploy the Owner Private Jet pitch, and stay compliant with the 89% CBA spending floor."
            badgeText={`Cap Space ${fmtM2(capMetrics.capSpace)} · ${openMarketFreeAgents.length} UFAs`}
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          />

          {/* UPDATE 4.3: OWNER'S EXECUTIVE DESK & GM DELEGATION BAR */}
          <OwnerAcquisitionExecutiveDeskBar
            state={state}
            stageMode="FREE_AGENCY"
            onDelegateToGm={(mode) => onDelegateAcquisitionToGm?.(mode)}
            onDismissGmSummary={onDismissGmDelegationSummary}
          />

          {/* STAGE 4 HORIZONTAL SUB-TAB PILL BAR */}
          <div
            data-testid="stage4-horizontal-subtab-bar"
            className="flex flex-wrap items-center justify-between gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="stage4-subtab-frenzy"
                onClick={() => setStage4SubTab('FRENZY')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage4SubTab === 'FRENZY'
                    ? 'bg-amber-400 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                FA Frenzy
              </button>
              <button
                type="button"
                data-testid="stage4-subtab-ufa-board"
                onClick={() => setStage4SubTab('UFA_BOARD')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage4SubTab === 'UFA_BOARD'
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                UFA Board ({openMarketFreeAgents.length})
              </button>
            </div>
            <button
              type="button"
              data-testid="stage4-auto-fill-floor-btn"
              title="Auto-fill roster needs to meet the 89% Salary Cap Floor"
              onClick={onGmAutoFillNeedsToFloor}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              GM Auto-Fill
            </button>
          </div>

          {/* PATCH 6.3.6: 2-COLUMN FREE AGENCY WAR ROOM (LEFT 8-COL BIDDING / RIGHT 4-COL STICKY POSITIONAL NEEDS & SIGNING HAUL) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT/MAIN PANE: FOCUSED FRENZY OR OPEN-MARKET UFA TABLE */}
            <div className="lg:col-span-8 space-y-4 min-w-0">
              {stage4SubTab === 'FRENZY' ? (
                <FreeAgentFrenzyPanel
                  state={state}
                  faPool={openMarketFreeAgents.map((item) => item.player)}
                  onSubmitFrenzyOffer={(pl, apy, yrs, bonusPct, opt) =>
                    onSubmitFrenzyOffer?.(pl, apy, yrs, bonusPct, opt)
                  }
                  onAdvanceFrenzyWave={() => onAdvanceFrenzyWave?.()}
                  onSendOwnerPrivateJetPitch={onSendOwnerPrivateJetPitch}
                  onOpenRpgModal={onOpenRpgModal}
                  externalPosFilter={faPosFilter}
                  onExternalPosFilterChange={(pos) => setFaPosFilter(pos)}
                />
              ) : (
              <>
              {/* Top Appendix V Compensatory Pick Tracker + CBA 89% Floor Alert */}
              <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-amber-400 font-bold">
                      {state.phase === 'Offseason'
                        ? 'Stage 4/6 · Multi-Wave Free Agency Floor & Appendix V Compensatory Formula'
                        : `✈️ ${state.seasonYear} In-Season Unrestricted Street Free Agents & Available Cap-Casualty Veterans Pool`}
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      {state.phase === 'Offseason'
                        ? `Open-Market UFA Bidding (${openMarketFreeAgents.length} Available Free Agents)`
                        : `Sign Instant In-Season Roster Depth & Veteran Starters (${openMarketFreeAgents.length} Available)`}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="stage4-comp-safe-toggle-btn"
                      onClick={() => setCompPickSafeOnly((prev) => !prev)}
                      className={`px-3 py-2 rounded-lg font-mono text-xs font-bold cursor-pointer border whitespace-nowrap ${
                        compPickSafeOnly
                          ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                          : 'bg-[#0b101b] text-slate-300 border-[#1f2b3e] hover:border-emerald-500/50'
                      }`}
                    >
                      {compPickSafeOnly
                        ? '✓ Filter: Comp-Pick Safe Street FAs Only'
                        : 'Filter: Comp-Pick Safe Street Free Agents Only'}
                    </button>
                    <button
                      type="button"
                      data-testid="stage4-auto-fill-floor-btn"
                      onClick={onGmAutoFillNeedsToFloor}
                      title="Auto-fill roster needs to meet the 89% Salary Cap Floor"
                      className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                    >
                      GM Auto-Fill
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                    <div className="text-slate-400">Appendix V Qualifying Ledger</div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      Lost {qualifyingFaLost} vs Signed {qualifyingFaSigned}
                    </div>
                    <div className="text-[11px] text-emerald-400">
                      {netCompPickBalance > 0
                        ? `Projected +${Math.min(4, netCompPickBalance)} Comp Pick(s) (Rd 3-7)`
                        : 'Balanced Net Formula (0 Projected)'}
                    </div>
                  </div>
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                    <div className="text-slate-400">CBA 89% Floor Alert</div>
                    <div className={`text-sm font-bold mt-0.5 ${cbaFloorMet ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {fmtM(capMetrics.activeCap)} / {fmtM(cbaFloorTargetM)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {cbaFloorMet ? '89% Floor Met ✓' : `Shortfall: ${fmtM2(cbaFloorTargetM - capMetrics.activeCap)}`}
                    </div>
                  </div>
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                    <div className="text-slate-400">Practice Facility Recruiting</div>
                    <div className={`text-sm font-bold mt-0.5 ${hasFacilityFaDiscount ? 'text-emerald-400' : 'text-slate-300'}`}>
                      Tier {facilityTier} HQ Campus
                    </div>
                    <div className="text-[11px] text-cyan-300">
                      {hasFacilityFaDiscount
                        ? '-5% World-Class Practice Facility Discount Active'
                        : 'Upgrade to Tier 3+ HQ for -5% FA Discount'}
                    </div>
                  </div>
                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                    <div className="text-slate-400">Comp-Safe Street Signings</div>
                    <div className="text-sm font-bold text-emerald-400 mt-0.5">
                      {state.compPickFormulaNeutralWins || 0} Neutral Wins
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Roster: {state.roster.length}/{maxRosterLimit}
                    </div>
                  </div>
                </div>

                {/* Wave & Position Filters */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1f2b3e]">
                  <div className="flex flex-wrap gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
                    {(
                      [
                        { id: 'ALL', label: 'All Waves' },
                        { id: 1, label: 'Wave 1: Headline Stars (82+)' },
                        { id: 2, label: 'Wave 2: Solid Starters (75-81)' },
                        { id: 3, label: 'Wave 3: Bargain & Street Depth' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={String(w.id)}
                        type="button"
                        onClick={() => setFaWaveFilter(w.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                          faWaveFilter === w.id
                            ? 'bg-amber-500 text-[#060911]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'DB'].map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setFaPosFilter(pos)}
                        className={`px-2 py-1 rounded font-mono text-[11px] font-bold cursor-pointer ${
                          faPosFilter === pos
                            ? 'bg-emerald-500 text-[#060911]'
                            : 'bg-[#0b101b] text-slate-400 hover:text-white border border-[#1f2b3e]'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Open-Market Free Agents Table */}
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-[540px]">
                  <table className="w-full text-left font-mono text-xs tabular-nums">
                    <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                      <tr>
                        <th className="p-2.5">WAVE</th>
                        <th className="p-2.5">POS</th>
                        <th className="p-2.5">PLAYER &amp; PERSONALITY</th>
                        <th className="p-2.5">AGE</th>
                        <th className="p-2.5">OVR</th>
                        <th className="p-2.5">SCHEME FIT</th>
                        <th className="p-2.5">MARKET ASK (APY / YRS / ESCROW)</th>
                        <th className="p-2.5">RIVAL BIDDER</th>
                        <th className="p-2.5 text-right">BIDDING ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1f2b3e]">
                      {openMarketFreeAgents.slice(0, 75).map((item) => {
                        const p = item.player;
                        const arc = getPlayerCareerArcPhase(p, state);
                        const arcBadgeCls =
                          arc.tone === 'emerald'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : arc.tone === 'cyan'
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                            : arc.tone === 'amber'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/35';
                        return (
                          <tr key={p.id} className="hover:bg-[#182235]/60">
                            <td className="p-2.5">
                              <span
                                className={
                                  item.wave === 1
                                    ? 'text-amber-300 font-bold'
                                    : item.wave === 2
                                    ? 'text-cyan-300 font-bold'
                                    : 'text-emerald-400'
                                }
                              >
                                W{item.wave}
                                {item.isCompPickSafeStreet ? ' · Street' : ''}
                              </span>
                            </td>
                            <td className="p-2.5 font-bold text-emerald-400">{p.pos}</td>
                            <td className="p-2.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-sans font-bold text-white">{p.name}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${arcBadgeCls}`}
                                  title={arc.trajectoryNote}
                                >
                                  {arc.shortLabel}
                                </span>
                              </div>
                              <div className="text-[11px] font-sans text-slate-400">
                                <span className="text-cyan-300 font-mono font-bold">
                                  🏈 {getPlayerPlaystyleArchetype(p)}
                                </span>{' '}
                                · {p.personalityArchetype}
                                {hasFacilityFaDiscount && (
                                  <span className="text-emerald-400 font-mono ml-1.5">· -5% HQ Discount</span>
                                )}
                              </div>
                            </td>
                            <td className="p-2.5 text-slate-300">{p.age}</td>
                            <td className="p-2.5 font-bold text-white">{p.ovr}</td>
                            <td className="p-2.5 text-cyan-300">
                              <div>{p.schemeFit}%</div>
                              <div className="text-[10px] font-mono text-emerald-300">
                                {
                                  getPlayerSchemeFit(
                                    p,
                                    state.staff,
                                    state.gamePlan?.offensivePlan,
                                    state.gamePlan?.defensivePlan
                                  ).shortBadge
                                }
                              </div>
                            </td>
                            <td className="p-2.5">
                              <span className="text-amber-300 font-bold">
                                {fmtM2(item.apyM)}/yr × {item.years}y
                              </span>
                              <span className="text-slate-400 block text-[10px]">
                                Escrow {fmtM2(item.bonusEscrowM)}
                              </span>
                            </td>
                            <td className="p-2.5 text-rose-300 font-bold">{item.leadingRivalAbbr}</td>
                            <td className="p-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSubmitOffseasonFaOffer(
                                      p,
                                      item.apyM,
                                      item.years,
                                      item.isCompPickSafeStreet
                                    )
                                  }
                                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                                >
                                  💰 Submit Offer / Outbid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenRpgModal({ entityType: 'PLAYER', entityId: p.id })}
                                  className="px-2.5 py-1 rounded bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40 font-mono font-bold text-[11px] cursor-pointer"
                                >
                                  💬 Pitch in RPG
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
              </>
              )}
            </div>

            {/* RIGHT PANE (4 COLS): STICKY POSITIONAL NEEDS CHECKLIST & FREE AGENCY SIGNING HAUL + CBA FLOOR BAR */}
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 self-start">
              {/* 1. POSITIONAL NEEDS CHECKLIST (CLICKABLE TO FILTER FA POOL) */}
              <div
                data-testid="fa-positional-needs-checklist"
                className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-amber-300">
                      📋 Positional Needs Checklist ({userTeam.abbr})
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      Click any position to filter the Free Agent pool ({faPosFilter})
                    </div>
                  </div>
                  {faPosFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setFaPosFilter('ALL')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-[#060911] font-mono text-[10px] font-bold cursor-pointer"
                    >
                      Reset (ALL)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                  {positionalNeedsChecklist.map((n) => {
                    const isSelectedPos = faPosFilter === n.label;
                    return (
                      <button
                        key={`fa_need_${n.label}`}
                        type="button"
                        data-testid={`fa-need-filter-btn-${n.label}`}
                        onClick={() => setFaPosFilter(isSelectedPos ? 'ALL' : n.label)}
                        className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                          isSelectedPos
                            ? 'ring-2 ring-emerald-400 bg-emerald-950/50 border-emerald-400'
                            : n.status === 'NEED'
                            ? 'bg-rose-950/35 border-rose-500/40 hover:border-rose-400'
                            : n.status === 'THIN'
                            ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400'
                            : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-white">{n.label}</strong>
                          <span
                            className={`text-[10px] font-bold ${
                              n.status === 'NEED'
                                ? 'text-rose-400'
                                : n.status === 'THIN'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            {n.status}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {n.count}/{n.ideal} · Top {n.topOvr}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. FREE AGENCY SIGNING HAUL & 89% CBA CASH FLOOR PROGRESS BAR */}
              {(() => {
                const userFaSignings = (state.leagueTransactionsLedger || []).filter(
                  (tx) =>
                    tx.type === 'FA_SIGNING' &&
                    tx.teamAbbr === userTeam.abbr &&
                    tx.seasonYear === state.seasonYear
                );
                const floorPctProgress = Math.min(
                  100,
                  Math.max(0, Math.round((capMetrics.activeCap / Math.max(1, cbaFloorTargetM)) * 100))
                );
                return (
                  <div
                    data-testid="fa-signing-haul-tracker"
                    className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        ✍️ {state.seasonYear} Free Agency Signing Haul ({userFaSignings.length} Signed)
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        Cap Left: <strong className="text-emerald-300">{fmtM2(capMetrics.capSpace)}</strong>
                      </span>
                    </div>

                    {/* 89% CBA Cash Floor Progress Bar */}
                    <div
                      data-testid="fa-cba-floor-progress-bar"
                      className="p-2.5 rounded-lg bg-[#0b101b] border border-[#1f2b3e] space-y-1.5 font-mono text-xs tabular-nums"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-300">
                          89% CBA Cash Floor Progress
                        </span>
                        <span className={cbaFloorMet ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                          {fmtM(capMetrics.activeCap)} / {fmtM(cbaFloorTargetM)} ({floorPctProgress}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            cbaFloorMet ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                          style={{ width: `${floorPctProgress}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {cbaFloorMet
                          ? '✓ Franchise satisfies the 89% CBA minimum cash spending floor.'
                          : `Need +${fmtM2(cbaFloorTargetM - capMetrics.activeCap)} in signings or use GM Auto-Fill Needs.`}
                      </div>
                    </div>

                    {userFaSignings.length > 0 ? (
                      <div className="space-y-1.5 max-h-[260px] overflow-y-auto">
                        {userFaSignings.map((tx) => (
                          <div
                            key={tx.id}
                            className="px-2.5 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between text-xs font-mono tabular-nums"
                          >
                            <div className="min-w-0">
                              <span className="text-emerald-400 font-bold mr-1.5">{tx.posOrRole}</span>
                              <span className="font-sans font-bold text-white truncate">{tx.personName}</span>
                              {tx.ovr && (
                                <span className="text-cyan-300 ml-1.5">({tx.ovr} OVR)</span>
                              )}
                            </div>
                            <span className="text-amber-300 font-bold shrink-0 ml-2 text-[11px]">
                              {tx.contractSummary}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-slate-400 bg-[#0b101b] border border-dashed border-[#1f2b3e] rounded-lg p-3">
                        No Free Agents signed this season yet. Submit a Frenzy offer on the left or click &ldquo;GM Auto-Fill Needs to CBA 89% Cap Floor&rdquo;.
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STAGE 5/6: 4-ZONE PRIMETIME DRAFT NIGHT BROADCAST STAGE & WAR ROOM    */}
      {/* ===================================================================== */}
      {activeStageTab === 5 && (() => {
        const allAvailableClass = state.customDraftClass || [];
        const filteredBestAvailable = draftProspects.filter((pr) => {
          if (!draftSearchQuery.trim()) return true;
          const q = draftSearchQuery.trim().toLowerCase();
          return (
            pr.name.toLowerCase().includes(q) ||
            pr.pos.toLowerCase().includes(q) ||
            (pr.almaMaterCollege || pr.college).toLowerCase().includes(q)
          );
        });
        const latestPick = draftState.recentPicksLog[0] || null;
        const spotlightProspect = filteredBestAvailable[0] || allAvailableClass[0] || null;
        const latestPickTeam = latestPick
          ? state.owners.find((o) => o.abbr === latestPick.teamAbbr) || teamOnTheClock
          : teamOnTheClock;
        const revealTeam = latestPick ? latestPickTeam : teamOnTheClock;
        const revealPos = latestPick ? latestPick.pos : spotlightProspect?.pos || 'QB';
        const revealOrdinal = (n: number) => {
          const s = ['th', 'st', 'nd', 'rd'];
          const v = n % 100;
          return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
        };

        // Compute Drafting Team's Current Positional Depth Chart for the revealed/spotlight position
        const samePosBucket = (pPos: string, targetPos: string) => {
          if (['OT', 'OG', 'C', 'OL'].includes(targetPos)) return ['OT', 'OG', 'C', 'OL'].includes(pPos);
          if (['DL', 'DT', 'EDGE', 'DE'].includes(targetPos)) return ['DL', 'DT', 'EDGE', 'DE'].includes(pPos);
          return pPos === targetPos;
        };
        const teamPosDepth =
          revealTeam.id === state.userTeamId
            ? [...state.roster]
                .filter((p) => samePosBucket(p.pos, revealPos))
                .sort((a, b) => b.ovr - a.ovr)
                .slice(0, 3)
                .map((p, idx) => ({
                  slot: idx === 0 ? '1ST' : idx === 1 ? '2ND' : '3RD',
                  name: p.name,
                  ovr: p.ovr,
                  age: p.age,
                }))
            : [
                {
                  slot: '1ST',
                  name: `${revealTeam.abbr} Incumbent ${revealPos}1`,
                  ovr: Math.min(92, Math.max(71, revealTeam.ovr + 1)),
                  age: 27 + (stableHash(revealTeam.id + revealPos) % 5),
                },
                {
                  slot: '2ND',
                  name: `${revealTeam.abbr} Backup ${revealPos}2`,
                  ovr: Math.min(84, Math.max(66, revealTeam.ovr - 6)),
                  age: 24 + (stableHash(revealTeam.id + revealPos + '2') % 5),
                },
                {
                  slot: '3RD',
                  name: `${revealTeam.abbr} Depth ${revealPos}3`,
                  ovr: Math.min(78, Math.max(62, revealTeam.ovr - 11)),
                  age: 23 + (stableHash(revealTeam.id + revealPos + '3') % 4),
                },
              ];

        const upcomingOrderQueue = Array.from({ length: 6 }, (_, offset) => {
          const overallNo = draftState.currentOverallPick + offset;
          if (overallNo > 224) return null;
          const rd = Math.min(7, Math.ceil(overallNo / 32));
          const slotIdx = (overallNo - 1) % Math.max(1, draftOrderOwners.length);
          const owner = draftOrderOwners[slotIdx] || userTeam;
          return { overallNo, rd, owner, isUser: owner.id === state.userTeamId };
        }).filter(Boolean) as { overallNo: number; rd: number; owner: typeof userTeam; isUser: boolean }[];

        const tickerPicks = draftState.recentPicksLog.filter((lp) =>
          tickerRoundFilter === 'ALL' ? true : lp.round === tickerRoundFilter
        );

        const spotlightStaffRank = spotlightProspect
          ? computeStaffBoardRank(spotlightProspect, allAvailableClass, state)
          : 1;

        return (
        <div data-testid="offseason-stage-5-screen" className="gm-view-enter space-y-3">
          <OffseasonStageHeroBanner
            stage={5}
            heightClass="h-24 sm:h-28"
            eyebrow={
              state.phase === 'Offseason'
                ? `Stage 5/6 · ${state.seasonYear} 7-Round NFU Draft Primetime Broadcast`
                : `${state.seasonYear + 1} Live Draft Stage & Big Board Preview`
            }
            title={`${userTeam?.city} ${userTeam?.name} Draft Night Broadcast Stage`}
            badgeText={`Round ${draftState.currentRound} · Pick #${draftState.currentOverallPick}`}
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          />

          {/* TOP WAR ROOM EXECUTIVE CONTROLS: DELEGATE TO GM (PROMINENT) + OPEN WAR ROOM + DRAFT GRADES */}
          {state.phase === 'Offseason' && (
            <OwnerAcquisitionExecutiveDeskBar
              state={state}
              stageMode="DRAFT"
              onDelegateToGm={(mode) => onDelegateAcquisitionToGm?.(mode)}
              onDismissGmSummary={onDismissGmDelegationSummary}
            />
          )}

          {/* WAR ROOM RECOMMENDATIONS COMPACT COMMAND STRIP & RPG FEEDBACK */}
          {(stage5WarRoomRecs.length > 0 || draftState.draftCompleted) && (
            <div
              data-testid="draft-war-room-recommendations-bar"
              className="bg-[#111827] border border-cyan-500/45 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 font-mono text-[10px] font-black uppercase tracking-wider shrink-0">
                  🎙️ War Room ({draftState.draftCompleted ? 'COMPLETE' : isUserOnTheClock && state.phase === 'Offseason' ? 'ON THE CLOCK' : 'VOICES'})
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  {stage5WarRoomRecs.map((rec) => (
                    <button
                      key={rec.voiceId}
                      type="button"
                      onClick={() => setWarRoomRecsDrawerOpen(true)}
                      className="px-2 py-0.5 rounded bg-[#0b101b] hover:bg-[#182235] border border-[#1f2b3e] hover:border-cyan-400/50 text-slate-200 cursor-pointer transition whitespace-nowrap"
                    >
                      <span className="text-amber-300 font-bold">
                        {rec.voiceId === 'HEAD_SCOUT'
                          ? 'Scout'
                          : rec.voiceId === 'GM'
                          ? 'GM'
                          : 'HC'}
                        :
                      </span>{' '}
                      <span className="text-emerald-400 font-bold">{rec.prospect.pos}</span>{' '}
                      <span>{rec.prospect.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {draftState.draftCompleted && (
                  <button
                    type="button"
                    data-testid="stage5-open-draft-grades-btn"
                    onClick={() => setDraftGradesModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-mono font-extrabold text-xs cursor-pointer whitespace-nowrap transition"
                  >
                    🏆 Draft Grades
                  </button>
                )}
                {stage5WarRoomRecs.length > 0 && (
                  <button
                    type="button"
                    data-testid="draft-war-room-recommendations-trigger"
                    onClick={() => setWarRoomRecsDrawerOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#060911] font-mono font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0 transition"
                  >
                    🎙️ Open War Room
                  </button>
                )}
              </div>
            </div>
          )}

          {lastDraftWarRoomOutcome && (
            <div
              data-testid="draft-war-room-rpg-outcome-banner"
              className={`rounded-xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                lastDraftWarRoomOutcome.alignedVoiceId === 'OWNER_OVERRIDE'
                  ? 'bg-amber-950/35 border-amber-400/60 text-amber-100'
                  : 'bg-emerald-950/35 border-emerald-500/50 text-emerald-100'
              }`}
            >
              <div className="min-w-0">
                <strong className="text-white">{lastDraftWarRoomOutcome.headline}:</strong>{' '}
                <span className="text-slate-200">{lastDraftWarRoomOutcome.summary}</span>
              </div>
              {onDismissDraftWarRoomOutcome && (
                <button
                  type="button"
                  onClick={onDismissDraftWarRoomOutcome}
                  className="px-2 py-0.5 rounded bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] cursor-pointer shrink-0"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {/* 3-WAY WAR ROOM RECOMMENDATIONS POP-OUT DRAWER */}
          {warRoomRecsDrawerOpen && (
            <ModalPortal
              align="end"
              data-testid="draft-war-room-recommendations-drawer"
              onBackdropClick={() => setWarRoomRecsDrawerOpen(false)}
            >
              <div
                className="w-full max-w-xl h-[100dvh] bg-[#0b101b] border-l border-cyan-500/55 shadow-2xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 px-5 py-4 border-b border-[#1f2b3e] bg-[#111827] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest">
                      🎙️ Front Office Consensus Check · Pick #{draftState.currentOverallPick}
                    </div>
                    <h4 className="text-base font-extrabold text-white mt-0.5">
                      War Room Recommendations
                    </h4>
                  </div>
                  <button
                    type="button"
                    data-testid="draft-war-room-recommendations-close-btn"
                    onClick={() => setWarRoomRecsDrawerOpen(false)}
                    className="px-2.5 py-1 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer"
                  >
                    ✕ Close
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg px-3 py-2 text-[11px] font-mono text-slate-300">
                    Siding with a voice boosts their trust/alignment (+5) and chemistry, with minor friction (-2) for the overruled voice. Picking an outside sleeper triggers an <strong className="text-amber-300">Owner&apos;s Executive Override</strong> (-3 temp Staff Alignment, higher Media/Morale upside).
                  </div>

                  {stage5WarRoomRecs.map((rec) => {
                    const accentCls =
                      rec.voiceId === 'HEAD_SCOUT'
                        ? 'border-amber-500/50 bg-amber-950/15'
                        : rec.voiceId === 'GM'
                        ? 'border-cyan-500/50 bg-cyan-950/15'
                        : 'border-emerald-500/50 bg-emerald-950/15';
                    const badgeCls =
                      rec.voiceId === 'HEAD_SCOUT'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                        : rec.voiceId === 'GM'
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50';

                    return (
                      <div
                        key={rec.voiceId}
                        data-testid={`war-room-rec-card-${rec.voiceId.toLowerCase()}`}
                        className={`rounded-xl border p-4 space-y-3 ${accentCls}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span
                              className={`inline-block px-2 py-0.5 rounded border font-mono text-[10px] font-black uppercase ${badgeCls}`}
                            >
                              {rec.voiceRoleLabel}
                            </span>
                            <div className="text-xs font-bold text-white mt-1">
                              {rec.staffName}{' '}
                              <span className="text-slate-400 font-mono text-[10px]">
                                · {rec.philosophyTag}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-300 font-bold text-right">
                            {rec.alignmentRewardLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                          <ComicNoirAvatar
                            personId={rec.prospect.id}
                            name={rec.prospect.name}
                            roleLabel={`${rec.prospect.pos} Prospect`}
                            entityType="PLAYER"
                            avatarCategory="PLAYER"
                            age={rec.prospect.age}
                            wardrobeMode="DRAFT_CAP"
                            teamColor={userTeam.color}
                            teamAbbr={userTeam.abbr}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-bold text-sm text-white truncate">
                                <span className="text-emerald-400 font-mono mr-1.5">
                                  {rec.prospect.pos}
                                </span>
                                {rec.prospect.name}
                              </div>
                              <span className="font-mono text-xs font-extrabold text-cyan-300 shrink-0">
                                {rec.prospect.ovr} OVR / {rec.prospect.pot} POT
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                              {rec.prospect.almaMaterCollege || rec.prospect.college} · Age{' '}
                              {rec.prospect.age} · Proj Rd {rec.prospect.projectedRound}
                            </div>
                            <p className="text-xs text-slate-200 italic mt-1.5 leading-snug">
                              &ldquo;{rec.pitch}&rdquo;
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid={`war-room-inspect-btn-${rec.voiceId.toLowerCase()}`}
                            onClick={() => {
                              setWarRoomRecsDrawerOpen(false);
                              setInspectedProspectId(rec.prospect.id);
                            }}
                            className="flex-1 px-3 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-xs cursor-pointer"
                          >
                            🔍 Inspect Combine Card
                          </button>
                          {state.phase === 'Offseason' && (
                            <button
                              type="button"
                              data-testid={`war-room-draft-btn-${rec.voiceId.toLowerCase()}`}
                              onClick={() => {
                                onDraftProspectToRoster(rec.prospect.id, stage5WarRoomRecs);
                                setWarRoomRecsDrawerOpen(false);
                              }}
                              className="flex-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-black text-xs cursor-pointer shadow"
                            >
                              ⚡ Draft {rec.prospect.pos} {extractDisplaySurname(rec.prospect.name)}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ModalPortal>
          )}
          {/* =============================================================== */}
          {/* 4-ZONE PRIMETIME DRAFT NIGHT BROADCAST STAGE (1280x720 FIT)     */}
          {/* =============================================================== */}
          <div
            data-testid="draft-night-4zone-stage"
            className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch"
          >
            {/* ZONE 1 — LEFT RAIL: ON THE CLOCK, UP NEXT & WAR ROOM CONTROLS */}
            <section
              data-testid="draft-stage-left-rail"
              className="lg:col-span-3 bg-[#111827] border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-2.5">
                {/* On The Clock Banner */}
                <div
                  className="rounded-xl p-3 border"
                  style={{
                    borderColor: isUserOnTheClock ? '#f59e0b' : `${teamOnTheClock.color}88`,
                    background: `linear-gradient(135deg, ${teamOnTheClock.color}30 0%, rgba(11,16,27,0.96) 72%)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {state.phase !== 'Offseason'
                        ? 'Projected #1 Pick'
                        : draftState.draftCompleted
                        ? 'Draft Complete'
                        : 'On The Clock'}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-200 bg-slate-950/80 px-1.5 py-0.5 rounded border border-slate-700">
                      Rd {draftState.currentRound} · #{draftState.currentOverallPick}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 mt-2">
                    <TeamCrestSVG
                      team={teamOnTheClock}
                      size={38}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">
                        {teamOnTheClock.city} {teamOnTheClock.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-300">
                        {teamOnTheClock.wins}-{teamOnTheClock.losses} ·{' '}
                        {isUserOnTheClock && state.phase === 'Offseason' ? (
                          <span className="text-emerald-400 font-black">YOUR PICK!</span>
                        ) : (
                          <span>{teamOnTheClock.abbr} War Room</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Speed & War Room Trade Controls */}
                {state.phase === 'Offseason' ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="stage5-sim-next-pick-btn"
                      disabled={draftState.draftCompleted}
                      onClick={onSimDraftNextPick}
                      className="px-2 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 disabled:opacity-45 border border-[#1f2b3e] text-slate-200 font-mono font-bold text-[10px] cursor-pointer truncate"
                    >
                      ⏭ Sim Pick
                    </button>
                    <button
                      type="button"
                      data-testid="stage5-sim-to-my-pick-btn"
                      disabled={draftState.draftCompleted}
                      onClick={onSimDraftToUserPick}
                      className="px-2 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 disabled:opacity-45 text-cyan-300 hover:text-[#060911] border border-cyan-500/40 font-mono font-bold text-[10px] cursor-pointer truncate"
                    >
                      ⏩ To My Pick
                    </button>
                    <button
                      type="button"
                      data-testid="stage5-trade-pick-machine-btn"
                      onClick={() => setTradePickPanelOpen((prev) => !prev)}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-[10px] cursor-pointer"
                    >
                      🔄 Trade Up / Trade Down Pick
                    </button>
                    <button
                      type="button"
                      data-testid="stage5-autodraft-board-btn"
                      disabled={draftState.draftCompleted}
                      onClick={onAutoDraftEntireBoard}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-[#060911] font-mono font-black text-[10px] cursor-pointer"
                    >
                      ⚡ Auto-Draft Remaining Board
                    </button>
                  </div>
                ) : (
                  <div
                    data-testid="inseason-draft-locked-banner"
                    className="rounded-lg bg-amber-950/30 border border-amber-500/40 p-2.5 space-y-1.5"
                  >
                    <div className="text-[10px] font-mono font-bold text-amber-300">
                      🔒 Live Draft Opens in Offseason Stage 5
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigateTab('draft_preview')}
                        className="flex-1 px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-mono font-bold text-[10px] cursor-pointer"
                      >
                        🔍 Scouting
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('trades_waivers')}
                        className="flex-1 px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 font-mono font-bold text-[10px] cursor-pointer"
                      >
                        🔄 Trade Picks
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Trade Up / Trade Down Drawer */}
                {tradePickPanelOpen && state.phase === 'Offseason' && (
                  <div className="p-2.5 rounded-lg bg-[#0b101b] border border-amber-500/45 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold text-amber-300">
                      War Room Pick Trade Desk
                    </div>
                    <button
                      type="button"
                      onClick={() => onTradeDraftPickUpOrDown('TRADE_UP')}
                      className="w-full px-2 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[10px] cursor-pointer"
                    >
                      ⬆ Trade Up (+6 Spots · Late Pick)
                    </button>
                    <button
                      type="button"
                      onClick={() => onTradeDraftPickUpOrDown('TRADE_DOWN')}
                      className="w-full px-2 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-[10px] cursor-pointer"
                    >
                      ⬇ Trade Down (-8 Spots · +Rd 3)
                    </button>
                  </div>
                )}

                {/* Up Next Draft Order Queue */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase text-slate-400">
                    <span>Up Next Order</span>
                    <span className="text-emerald-400">{userUpcomingPicks.length} Owned</span>
                  </div>
                  <div className="space-y-1">
                    {upcomingOrderQueue.map((slot) => (
                      <div
                        key={slot.overallNo}
                        className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] font-mono ${
                          slot.isUser
                            ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200 font-bold'
                            : slot.overallNo === draftState.currentOverallPick
                            ? 'bg-amber-500/10 border-amber-400/50 text-white'
                            : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] text-slate-400 w-7 shrink-0">
                            #{slot.overallNo}
                          </span>
                          <TeamCrestSVG
                            team={slot.owner}
                            size={18}
                          />
                          <span className="truncate font-bold">{slot.owner.abbr}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {slot.isUser ? 'YOURS' : `R${slot.rd}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* ZONE 2 — CENTER STAGE: PRIMETIME SELECTION REVEAL & TEAM DEPTH */}
            <section
              data-testid="draft-stage-center-reveal"
              className="lg:col-span-5 bg-[#111827] border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              {/* Team-Colored Primetime Reveal Header */}
              <div
                className="p-4 border-b border-slate-800 space-y-3"
                style={{
                  background: `linear-gradient(135deg, ${revealTeam.color}42 0%, rgba(11,16,27,0.96) 65%)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-950/85 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-black uppercase tracking-wider">
                    {latestPick
                      ? `PRIMETIME SELECTION · RD ${latestPick.round} · PICK #${latestPick.pickNo}`
                      : state.phase === 'Offseason'
                      ? `PRIMETIME DRAFT STAGE · PICK #${draftState.currentOverallPick}`
                      : `${state.seasonYear + 1} DRAFT NIGHT PREVIEW STAGE`}
                  </span>
                  <TeamCrestSVG
                    team={revealTeam}
                    size={28}
                  />
                </div>

                {/* Broadcast Announcement Copy */}
                <div className="text-xs font-mono uppercase tracking-wide text-slate-200">
                  {latestPick
                    ? `With the ${revealOrdinal(latestPick.pickNo)} pick, ${revealTeam.city} selects...`
                    : isUserOnTheClock && state.phase === 'Offseason'
                    ? `With the ${revealOrdinal(draftState.currentOverallPick)} pick, ${userTeam.city} is ON THE CLOCK...`
                    : `With the ${revealOrdinal(draftState.currentOverallPick)} pick, ${revealTeam.city} is eyeing...`}
                </div>

                {/* Draft-Cap Comic-Noir Avatar + Prospect Headline */}
                <div className="flex items-center gap-4">
                  <ComicNoirAvatar
                    personId={latestPick ? `pick_${latestPick.pickNo}_${latestPick.playerName}` : spotlightProspect?.id}
                    name={latestPick ? latestPick.playerName : spotlightProspect?.name || 'Top Prospect'}
                    roleLabel={`${revealPos} Draftee`}
                    entityType="PLAYER"
                    avatarCategory="PLAYER"
                    age={latestPick ? 21 : spotlightProspect?.age || 21}
                    wardrobeMode="DRAFT_CAP"
                    teamColor={revealTeam.color}
                    teamAbbr={revealTeam.abbr}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-xs font-black">
                        {revealPos}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-white font-mono text-xs font-bold">
                        {latestPick ? `${latestPick.ovr} OVR` : spotlightProspect ? `${spotlightProspect.ovr} OVR / ${spotlightProspect.pot} POT` : '—'}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-white leading-tight truncate">
                      {latestPick ? latestPick.playerName : spotlightProspect?.name || 'Draft Complete'}
                    </h3>
                    <div className="text-xs font-mono text-slate-300 truncate">
                      🎓 {latestPick ? latestPick.college : spotlightProspect?.almaMaterCollege || spotlightProspect?.college || 'NFU Collegiate Pool'}
                    </div>
                    {!latestPick && spotlightProspect && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setInspectedProspectId(spotlightProspect.id)}
                          className="px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-400/45 font-mono text-[10px] font-bold cursor-pointer"
                        >
                          🔍 Inspect Combine Card
                        </button>
                        {state.phase === 'Offseason' && isUserOnTheClock && (
                          <button
                            type="button"
                            onClick={() =>
                              onDraftProspectToRoster(spotlightProspect.id, stage5WarRoomRecs)
                            }
                            className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-[10px] font-black cursor-pointer"
                          >
                            🏈 Draft {spotlightProspect.name}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Your Board vs League Consensus Comparison Bar */}
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="rounded-lg bg-slate-950/85 border border-slate-800 px-3 py-2">
                    <div className="text-[9px] uppercase text-slate-400">Your Staff&apos;s Board</div>
                    <div className="text-sm font-black text-emerald-400 mt-0.5">
                      {latestPick
                        ? `Grade: ${latestPick.ovr >= 78 ? 'A+ Blue Chip' : latestPick.ovr >= 73 ? 'A- Starter' : 'B+ Upside'}`
                        : `Rank #${spotlightStaffRank} Overall`}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/85 border border-slate-800 px-3 py-2">
                    <div className="text-[9px] uppercase text-slate-400">League Consensus</div>
                    <div className="text-sm font-black text-cyan-300 mt-0.5">
                      {latestPick
                        ? `Drafted #${latestPick.pickNo} (Rd ${latestPick.round})`
                        : `Rank #${spotlightProspect?.rank ?? 1} · Proj. Rd ${spotlightProspect?.projectedRound ?? 1}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Drafting Team's Current Positional Depth Chart */}
              <div
                data-testid="draft-center-team-depth-chart"
                className="p-3.5 space-y-2 flex-1 bg-[#0b101b]/70"
              >
                <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300">
                  <span>
                    {revealTeam.abbr} Current {revealPos} Depth Chart
                  </span>
                  <span className="text-amber-300">Roster Impact View</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {teamPosDepth.map((d) => (
                    <div
                      key={`${d.slot}_${d.name}`}
                      className="rounded-lg bg-[#111827] border border-slate-800 px-2.5 py-2 space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="font-black text-emerald-400">{d.slot}</span>
                        <span className="font-bold text-white">{d.ovr} OVR</span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 truncate" title={d.name}>
                        {d.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">Age {d.age}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ZONE 3 — RIGHT RAIL: LIVE BEST AVAILABLE BOARD (CLICK FOR P1 MODAL) */}
            <section
              data-testid="draft-stage-best-available"
              className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="p-3 bg-[#0b101b] border-b border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-mono font-black text-white">
                    Best Available ({filteredBestAvailable.length})
                  </div>
                  <input
                    type="text"
                    value={draftSearchQuery}
                    onChange={(e) => setDraftSearchQuery(e.target.value)}
                    placeholder="Filter prospect..."
                    className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-[11px] text-slate-200 placeholder-slate-500 w-32"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'ST'].map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setDraftPosFilter(pos)}
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold cursor-pointer ${
                        draftPosFilter === pos
                          ? 'bg-emerald-500 text-[#060911]'
                          : 'bg-[#111827] text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-y-auto max-h-[430px] divide-y divide-[#1f2b3e] flex-1">
                {filteredBestAvailable.slice(0, 60).map((pr) => {
                  const pipelineMatch = findAlmaMaterPipelineMatch(
                    pr.almaMaterCollege || pr.college,
                    state.staff,
                    pr.pos
                  );
                  const isPinnedShortlist = Boolean(visitedIds[pr.id]);
                  const isTargeted = Boolean(pr.ownerTargetedProspect || localTargetedIds[pr.id]);
                  const gap = pr.pot - pr.ovr;
                  const trajLabel =
                    pr.age >= 25 && gap <= 2 ? 'Peaking' : gap >= 5 ? 'Rising' : 'Stalled';
                  return (
                    <div
                      key={pr.id}
                      data-testid={`draft-best-available-row-${pr.id}`}
                      className="px-2.5 py-2 hover:bg-[#182235]/80 transition flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        data-testid={`draft-prospect-open-card-${pr.id}`}
                        onClick={() => setInspectedProspectId(pr.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        title={`Inspect ${pr.name} Combine & Scouting Card`}
                      >
                        <ComicNoirAvatar
                          personId={pr.id}
                          name={pr.name}
                          roleLabel={`${pr.pos} Prospect`}
                          entityType="PLAYER"
                          avatarCategory="PLAYER"
                          age={pr.age}
                          wardrobeMode="DRAFT_CAP"
                          teamColor={userTeam.color}
                          teamAbbr={userTeam.abbr}
                          size="xs"
                          hideBottomStamp
                          className="!w-8 !h-8 !rounded-lg shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              #{pr.rank}
                            </span>
                            <span className="text-[10px] font-mono font-black text-emerald-400 shrink-0">
                              {pr.pos}
                            </span>
                            <span className="text-xs font-bold text-white truncate">
                              {isTargeted ? '★ ' : ''}
                              {pr.name}
                            </span>
                            {combineIntel.myGuyIds.has(pr.id) && (
                              <span
                                data-testid="scout-target-badge"
                                className="px-1 py-0.2 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[8px] font-black shrink-0 whitespace-nowrap"
                                title="Head Scout My Guy Target"
                              >
                                SCOUT TARGET
                              </span>
                            )}
                            {pr.isBloodRelativeLegacy && (
                              <span
                                data-testid="generational-bloodline-badge"
                                className="px-1 rounded bg-purple-500/20 text-purple-200 font-mono text-[9px] shrink-0"
                              >
                                🧬
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5 text-[9px] font-mono">
                            <span className="text-slate-400 truncate max-w-[115px]">
                              {pr.almaMaterCollege || pr.college}
                            </span>
                            <span
                              data-testid="prospect-archetype-pill"
                              className="px-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 truncate max-w-[100px]"
                            >
                              {pr.archetype || getPlayerPlaystyleArchetype(pr)}
                            </span>
                            <span
                              data-testid="draft-prospect-trajectory-pill"
                              className="px-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            >
                              {trajLabel}
                            </span>
                            {pipelineMatch && (
                              <span
                                data-testid="alma-mater-pipeline-badge"
                                className="text-emerald-300"
                                title="Alma Mater Pipeline Match"
                              >
                                🎓
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right font-mono leading-tight">
                          <div className="text-[11px] font-black text-white">{pr.ovr}</div>
                          <div className="text-[9px] text-amber-300">R{pr.projectedRound}</div>
                        </div>
                        {state.phase === 'Offseason' ? (
                          <button
                            type="button"
                            onClick={() => onDraftProspectToRoster(pr.id, stage5WarRoomRecs)}
                            className="px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-black text-[10px] cursor-pointer"
                          >
                            Draft
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`inseason-shortlist-prospect-btn-${pr.id}`}
                            onClick={() => onToggleTop30Visit(pr.id)}
                            className={`px-2 py-1 rounded font-mono font-bold text-[10px] cursor-pointer border ${
                              isPinnedShortlist
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-cyan-500/15 hover:bg-cyan-500/30 border-cyan-500/40 text-cyan-200'
                            }`}
                          >
                            {isPinnedShortlist ? '★' : '☆'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ZONE 4 — BOTTOM STRIP: HORIZONTAL ROUND PICK TICKER */}
            <section
              data-testid="draft-stage-round-ticker"
              className="lg:col-span-12 bg-[#0b101b] border border-slate-800 rounded-xl px-3 py-2 flex items-center gap-2.5 overflow-x-auto"
            >
              <div className="flex items-center gap-1 shrink-0 pr-2 border-r border-slate-800">
                <span className="text-[10px] font-mono font-black uppercase text-amber-300 mr-1">
                  PICK TICKER
                </span>
                {(['ALL', 1, 2, 3, 4, 5, 6, 7] as const).map((r) => (
                  <button
                    key={String(r)}
                    type="button"
                    onClick={() => setTickerRoundFilter(r)}
                    className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold cursor-pointer ${
                      tickerRoundFilter === r
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {r === 'ALL' ? 'All' : `R${r}`}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap text-[11px] font-mono">
                {tickerPicks.length > 0 ? (
                  tickerPicks.map((lp) => (
                    <span
                      key={`${lp.pickNo}_${lp.playerName}`}
                      className="px-2 py-0.5 rounded bg-[#111827] border border-slate-800 text-slate-200 inline-flex items-center gap-1.5"
                    >
                      <span className="text-amber-300 font-black">#{lp.pickNo}</span>
                      <span className="font-bold text-white">{lp.teamAbbr}</span>
                      <span className="text-emerald-400 font-bold">{lp.pos}</span>
                      <span>{lp.playerName}</span>
                    </span>
                  ))
                ) : (
                  upcomingOrderQueue.map((slot) => (
                    <span
                      key={slot.overallNo}
                      className="px-2 py-0.5 rounded bg-[#111827] border border-slate-800 text-slate-400 inline-flex items-center gap-1.5"
                    >
                      <span className="text-amber-300 font-bold">#{slot.overallNo}</span>
                      <span className="text-slate-200 font-bold">{slot.owner.abbr}</span>
                      <span>{slot.isUser ? 'YOUR PICK' : 'Pending'}</span>
                    </span>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* =============================================================== */}
          {/* TOP-PRIORITY DRAFT RAIL: POSITIONAL NEEDS & DRAFT CLASS HAUL    */}
          {/* (ABOVE WAR ROOM PHONE HOTLINE & POST-DRAFT UDFA FRENZY)         */}
          {/* =============================================================== */}
          {(() => {
            // Resilient Draft Class Haul: combine offseasonDraftState.userDraftedRookies with any
            // user-drafted rookies already on state.roster so manual, modal, auto-draft, and GM picks
            // ALWAYS appear immediately with zero desync.
            const baseHaul = [...(draftState.userDraftedRookies || [])];
            const seenNames = new Set(
              baseHaul.map((e) => e.prospect.name.trim().toLowerCase())
            );
            const rosterDraftedRookies = (state.roster || []).filter(
              (pl) =>
                (pl.id.startsWith('p_draft_') ||
                  pl.id.startsWith('p_autodraft_') ||
                  pl.id.startsWith('rookie_gm_')) &&
                !seenNames.has(pl.name.trim().toLowerCase())
            );
            const resolvedDraftClassHaul = [
              ...baseHaul,
              ...rosterDraftedRookies.map((pl, idx) => ({
                pickNo: Math.max(1, baseHaul.length + idx + 1),
                round: Math.min(7, Math.max(1, idx + 1)),
                prospect: {
                  id: pl.id,
                  name: pl.name,
                  pos: pl.pos,
                  age: pl.age,
                  ovr: pl.ovr,
                  pot: pl.pot,
                  college: pl.almaMaterCollege || pl.college || 'NFU Draft',
                },
              })),
            ];

            return (
              <div
                data-testid="stage5-needs-and-haul-top-row"
                className="grid grid-cols-1 lg:grid-cols-12 gap-4"
              >
                <div className="lg:col-span-6 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-mono font-bold text-amber-300">
                      📋 Positional Needs Checklist ({userTeam.abbr})
                    </div>
                    {draftPosFilter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setDraftPosFilter('ALL')}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-[#060911] font-mono text-[10px] font-bold cursor-pointer"
                      >
                        Reset ({draftPosFilter})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                    {positionalNeedsChecklist.map((n) => {
                      const isActiveNeed = draftPosFilter === n.label;
                      return (
                        <button
                          key={n.label}
                          type="button"
                          onClick={() => setDraftPosFilter(isActiveNeed ? 'ALL' : n.label)}
                          className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                            isActiveNeed
                              ? 'ring-2 ring-emerald-400 bg-emerald-950/50 border-emerald-400'
                              : n.status === 'NEED'
                              ? 'bg-rose-950/35 border-rose-500/40 hover:border-rose-400'
                              : n.status === 'THIN'
                              ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400'
                              : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <strong className="text-white">{n.label}</strong>
                            <span
                              className={`text-[10px] font-bold ${
                                n.status === 'NEED'
                                  ? 'text-rose-400'
                                  : n.status === 'THIN'
                                  ? 'text-amber-300'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {n.status}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {n.count}/{n.ideal} · Top {n.topOvr}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  data-testid="stage5-draft-class-haul-card"
                  className="lg:col-span-6 bg-[#111827] border border-emerald-500/40 rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
                >
                  {state.phase === 'Offseason' ? (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-mono font-bold text-emerald-400">
                            🏆 {state.seasonYear} Draft Class Haul ({resolvedDraftClassHaul.length} Selected)
                          </div>
                          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            Cap: <strong className="text-emerald-300">{fmtM2(capMetrics.capSpace)}</strong> · Cash:{' '}
                            <strong className="text-cyan-300">{fmtM2(state.liquidCash)}</strong>
                          </span>
                        </div>
                        {resolvedDraftClassHaul.length > 0 ? (
                          <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                            {resolvedDraftClassHaul.map((entry) => (
                              <div
                                key={`${entry.pickNo}_${entry.prospect.id}`}
                                data-testid={`draft-haul-entry-${entry.prospect.id}`}
                                className="px-2.5 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between text-xs font-mono tabular-nums"
                              >
                                <div className="min-w-0 flex items-center gap-2">
                                  <ComicNoirAvatar
                                    personId={entry.prospect.id}
                                    name={entry.prospect.name}
                                    roleLabel={`${entry.prospect.pos} Draftee`}
                                    entityType="PLAYER"
                                    avatarCategory="PLAYER"
                                    age={entry.prospect.age}
                                    wardrobeMode="DRAFT_CAP"
                                    teamColor={userTeam.color}
                                    teamAbbr={userTeam.abbr}
                                    size="xs"
                                    hideBottomStamp
                                    className="!w-7 !h-7 !rounded"
                                  />
                                  <span className="text-amber-300 shrink-0">R{entry.round} #{entry.pickNo}</span>
                                  <span className="text-emerald-400 font-bold shrink-0">{entry.prospect.pos}</span>
                                  <span className="font-sans font-bold text-white truncate">{entry.prospect.name}</span>
                                </div>
                                <span className="text-cyan-300 font-bold shrink-0 ml-2">
                                  {entry.prospect.ovr}/{entry.prospect.pot}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs font-mono text-slate-400 bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                            No rookies drafted yet. Click any prospect in Best Available to inspect their Combine card, or hit Draft when on the clock.
                          </div>
                        )}
                      </div>
                      {draftState.draftCompleted && (
                        <div className="pt-2.5 border-t border-[#1f2b3e] flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-emerald-300">
                            All 7 rounds finalized — scout Undrafted Hidden Gems in Stage 6 Camp!
                          </span>
                          <button
                            type="button"
                            onClick={() => setDraftGradesModalOpen(true)}
                            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-mono font-bold text-xs cursor-pointer shrink-0"
                          >
                            View Draft Grades
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div data-testid="inseason-tankathon-draft-order-card" className="space-y-2">
                      <div className="text-xs font-mono font-bold text-cyan-300">
                        🎓 {state.seasonYear + 1} Projected Top-16 Lottery Order &amp; Owned Picks ({userUpcomingPicks.length})
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px] tabular-nums">
                        {draftOrderOwners.slice(0, 12).map((tm, idx) => (
                          <div
                            key={tm.id}
                            className={`px-2 py-1 rounded border flex items-center justify-between ${
                              tm.id === state.userTeamId
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                                : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300'
                            }`}
                          >
                            <span>
                              #{idx + 1} <strong>{tm.abbr}</strong>
                            </span>
                            <span className="text-slate-400">
                              {tm.wins}-{tm.losses}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* WAR ROOM REVOLVING-DOOR TRADE HOTLINE (STAGE 5 DRAFT ONLY — UDFAs MOVED TO STAGE 6 CAMP) */}
          <DraftTradeUpAndUdfaFrenzyPanel
            state={state}
            onAcceptDraftTradeUpOffer={(offer) => onAcceptDraftTradeUpOffer?.(offer)}
            onCounterDraftTradeUpOffer={(offer) => onCounterDraftTradeUpOffer?.(offer)}
            onDeclineDraftTradeUpOffer={(offer) => onDeclineDraftTradeUpOffer?.(offer)}
            onOpenRpgModal={onOpenRpgModal}
          />
        </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* STAGE 6/6: TRAINING CAMP BATTLES, JOINT PRACTICES & 53-MAN CUTDOWNS   */}
      {/* ===================================================================== */}
      {activeStageTab === 6 && (
        <div data-testid="offseason-stage-6-screen" className="gm-view-enter space-y-4">
          <OffseasonStageHeroBanner
            stage={6}
            eyebrow="Stage 6/6 · August Training Camp, Joint Scrimmages & 53-Man Final Cutdowns"
            title={`${userTeam?.city} ${userTeam?.name} Training Camp & Final Cutdown Desk`}
            subtitle="Resolve starter position battles, run rival joint practices, and trim your 90-man camp roster to 53 + 17-Man Practice Squad."
            badgeText={`Roster ${state.roster.length}/53 · PS ${practiceSquadCount}/17`}
            teamColor={userTeam?.color}
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          />

          {/* STAGE 6 HORIZONTAL SUB-TAB PILL BAR */}
          <div
            data-testid="stage6-horizontal-subtab-bar"
            className="flex flex-wrap items-center justify-between gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="stage6-subtab-schedule"
                onClick={() => setStage6SubTab('SCHEDULE')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage6SubTab === 'SCHEDULE'
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                Camp Schedule {trainingCampFinalReport ? '✓' : ''}
              </button>
              <button
                type="button"
                data-testid="stage6-subtab-battles"
                onClick={() => setStage6SubTab('BATTLES')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage6SubTab === 'BATTLES'
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                Battles ({(state.trainingCamp?.battles || []).length})
              </button>
              <button
                type="button"
                data-testid="stage6-subtab-joint-practice"
                onClick={() => setStage6SubTab('JOINT_PRACTICE')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage6SubTab === 'JOINT_PRACTICE'
                    ? 'bg-cyan-400 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                Joint Practice {state.trainingCamp?.jointPracticeCompleted ? '✓' : ''}
              </button>
              <button
                type="button"
                data-testid="stage6-subtab-cutdowns"
                onClick={() => setStage6SubTab('CUTDOWNS')}
                className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  stage6SubTab === 'CUTDOWNS'
                    ? 'bg-amber-400 text-[#060911] shadow'
                    : 'bg-[#111827] text-slate-300 hover:text-white'
                }`}
              >
                Cutdowns ({state.roster.length}/53)
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {trainingCampFinalReport && onOpenTrainingCampReportModal && (
                <button
                  type="button"
                  data-testid="stage6-open-camp-report-btn"
                  onClick={onOpenTrainingCampReportModal}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-400 text-cyan-200 hover:text-[#060911] border border-cyan-400/50 font-mono font-bold text-xs cursor-pointer whitespace-nowrap transition"
                >
                  📋 View Camp Report
                </button>
              )}
              {onAdvanceOffseasonStage && (
                <button
                  type="button"
                  data-testid="stage6-launch-week1-quick-btn"
                  onClick={onAdvanceOffseasonStage}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  🚀 Launch Week 1 →
                </button>
              )}
            </div>
          </div>

          {/* PANEL 0: 2-WEEK TRAINING CAMP PRACTICE SCHEDULE */}
          {stage6SubTab === 'SCHEDULE' && (
            <div
              data-testid="stage6-two-week-camp-schedule"
              className="bg-[#111827] border border-emerald-500/40 rounded-xl p-5 space-y-4"
            >
              <div className="border-b border-[#1f2b3e] pb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                    Stage 6/6 · 2-Week Training Camp Practice Schedule
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    Set Camp Intensity for Week 1 &amp; Week 2 Before Joint Practice &amp; Final Cutdowns
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Balance young-player OVR breakouts, Scheme Fit installation, and veteran health before the Week 1 kickoff.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="stage6-simulate-2week-camp-btn"
                  onClick={() => onSimulateTwoWeekTrainingCamp?.(campWeek1Focus, campWeek2Focus)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-black text-xs cursor-pointer shadow whitespace-nowrap"
                >
                  {trainingCampFinalReport
                    ? '🔄 Re-Run 2-Week Camp & View Report'
                    : '⚡ Simulate 2-Week Training Camp → Generate Report'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(
                  [
                    {
                      weekNum: 1,
                      label: 'CAMP WEEK 1 · EARLY INSTALL & PADS',
                      selected: campWeek1Focus,
                      onSelect: setCampWeek1Focus,
                    },
                    {
                      weekNum: 2,
                      label: 'CAMP WEEK 2 · PRESEASON TUNE-UP',
                      selected: campWeek2Focus,
                      onSelect: setCampWeek2Focus,
                    },
                  ] as const
                ).map((wk) => (
                  <div
                    key={wk.weekNum}
                    className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-amber-300">
                        {wk.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Select 1 Focus
                      </span>
                    </div>
                    <div className="space-y-2">
                      {CAMP_WEEK_FOCUS_OPTIONS.map((opt) => {
                        const active = wk.selected === opt.id;
                        const activeRing =
                          opt.tone === 'amber'
                            ? 'bg-amber-950/35 border-amber-400 ring-1 ring-amber-400/50'
                            : opt.tone === 'cyan'
                            ? 'bg-cyan-950/35 border-cyan-400 ring-1 ring-cyan-400/50'
                            : 'bg-emerald-950/35 border-emerald-400 ring-1 ring-emerald-400/50';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`camp-wk${wk.weekNum}-focus-${opt.id.toLowerCase()}`}
                            onClick={() => wk.onSelect(opt.id)}
                            className={`w-full text-left rounded-lg border p-3 transition cursor-pointer ${
                              active
                                ? activeRing
                                : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-white">{opt.title}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap ${
                                  opt.tone === 'amber'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : opt.tone === 'cyan'
                                    ? 'bg-cyan-500/20 text-cyan-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                                }`}
                              >
                                {opt.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PANEL A: 3 ACTIVE TRAINING CAMP STARTER POSITION BATTLES */}
          {stage6SubTab === 'BATTLES' && (
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
            <div className="border-b border-[#1f2b3e] pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-emerald-400 font-bold">
                  Stage 6/6 · Panel A
                </div>
                <h3 className="text-base font-bold text-white mt-0.5 flex items-center gap-2">
                  <Swords className="w-4 h-4 text-emerald-400" />
                  3 Active Training Camp Starter Position Battles
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Allocate first-team practice rep splits between Veteran Incumbents and Young Challengers, then resolve battles for +2 to +4 OVR breakout buffs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('roster')}
                className="px-3 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-emerald-300 font-mono text-xs font-bold cursor-pointer"
              >
                Open Visual Depth Chart →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {(state.trainingCamp?.battles || []).map((battle) => {
                const vet = state.roster.find((p) => p.id === battle.starterId);
                const rook = state.roster.find((p) => p.id === battle.challengerId);
                return (
                  <div
                    key={battle.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      battle.resolved
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-[#0b101b] border-[#1f2b3e]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-amber-300 font-bold">{battle.slotLabel} Battle</span>
                        <span className={battle.resolved ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                          {battle.resolved ? 'RESOLVED ✓' : 'OPEN'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 rounded bg-[#111827] border border-[#1f2b3e]">
                          <div className="text-[10px] font-mono text-slate-400">VET INCUMBENT</div>
                          <div className="font-bold text-white truncate">{vet?.name || 'Starter'}</div>
                          <div className="font-mono text-[11px] text-emerald-400 tabular-nums">
                            {vet?.ovr ?? 80} OVR · Age {vet?.age ?? 29}
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111827] border border-[#1f2b3e]">
                          <div className="text-[10px] font-mono text-slate-400">CHALLENGER</div>
                          <div className="font-bold text-white truncate">{rook?.name || 'Challenger'}</div>
                          <div className="font-mono text-[11px] text-cyan-300 tabular-nums">
                            {rook?.ovr ?? 76} OVR · {rook?.pot ?? 88} POT
                          </div>
                        </div>
                      </div>
                    </div>

                    {battle.resolved ? (
                      <div className="text-xs text-emerald-300 pt-2 border-t border-[#1f2b3e]">
                        {battle.outcomeSummary}
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: '80_20_PROTECT_VET', label: '70/30 Vet' },
                              { id: '50_50_OPEN', label: '50/50 Open' },
                              { id: '75_25_CHALLENGER', label: '70/30 Rookie' },
                            ] as const
                          ).map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => onSetCampBattleRepMode(battle.id, mode.id)}
                              className={`px-2 py-1.5 rounded font-mono text-[10px] font-bold cursor-pointer border ${
                                battle.repMode === mode.id
                                  ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                                  : 'bg-[#111827] text-slate-300 border-[#1f2b3e] hover:border-slate-600'
                              }`}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onResolveCampBattle(battle.id)}
                          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                        >
                          Resolve Position Battle
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {/* PANEL B: RIVAL TEAM JOINT PRACTICE & PRESEASON SCRIMMAGE */}
          {stage6SubTab === 'JOINT_PRACTICE' && (
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-3.5">
            <div className="border-b border-[#1f2b3e] pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-cyan-400 font-bold">
                  Stage 6/6 · Panel B
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Rival Team Joint Practice &amp; Preseason Scrimmage
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {state.trainingCamp?.jointPracticeCompleted ? 'Completed ✓' : 'Ready to Schedule'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-4">
                <label className="block text-[11px] font-mono text-slate-400 mb-1">
                  Select Rival Partner Franchise
                </label>
                <select
                  value={state.trainingCamp?.jointPracticePartnerTeamId || ''}
                  onChange={(e) => onSelectJointPracticePartner(e.target.value)}
                  className="w-full bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2 text-xs font-mono text-white"
                >
                  {state.owners
                    .filter((o) => o.id !== state.userTeamId)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.city} {o.name} ({o.abbr} · {o.ovr} OVR · Rel {o.relationship >= 0 ? `+${o.relationship}` : o.relationship})
                      </option>
                    ))}
                </select>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCampIntensity('CONTROLLED_TACTICAL')}
                  className={`p-2 rounded-lg border text-left font-mono text-[11px] cursor-pointer ${
                    campIntensity === 'CONTROLLED_TACTICAL'
                      ? 'bg-emerald-500/20 border-emerald-400 text-white'
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400'
                  }`}
                >
                  <div className="font-bold">Controlled Tactical Work</div>
                  <div className="text-[10px] text-emerald-400">+5% Scheme Fit · 0% Fine Risk</div>
                </button>
                <button
                  type="button"
                  onClick={() => setCampIntensity('FULL_CONTACT_TRENCH')}
                  className={`p-2 rounded-lg border text-left font-mono text-[11px] cursor-pointer ${
                    campIntensity === 'FULL_CONTACT_TRENCH'
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400'
                  }`}
                >
                  <div className="font-bold">Full-Contact Trench War</div>
                  <div className="text-[10px] text-amber-300">+10% Toughness · 15% Brawl Risk</div>
                </button>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  data-testid="stage6-run-joint-practice-btn"
                  onClick={() => onRunStage6JointPractice(campIntensity)}
                  className="w-full py-2.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  {state.trainingCamp?.jointPracticeCompleted
                    ? 'Re-Run Joint Scrimmage'
                    : 'Run Joint Practice Scrimmage'}
                </button>
              </div>
            </div>

            {state.trainingCamp?.brawlTriggered && !state.trainingCamp?.brawlResolved && (
              <div className="p-3.5 rounded-lg bg-rose-950/35 border border-rose-500/50 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-rose-200">
                  <strong className="font-mono text-rose-300">SIDELINE BRAWL ERUPTED!</strong> Tempers flared in 11-on-11 goal-line drills. Choose your ownership response:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveCampBrawl('BACK_PLAYERS_SET_TONE')}
                    className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                  >
                    Back Players &amp; Set Tone (+6% Trench Boost, -$200k Fine)
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveCampBrawl('CAPTAINS_BREAK_IT_UP')}
                    className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                  >
                    Captains Break It Up (+5% Chemistry, $0 Fine)
                  </button>
                </div>
              </div>
            )}
          </div>
          )}

          {/* PANEL C: 90-MAN TO 53-MAN FINAL ROSTER CUTDOWNS & 16+1 PRACTICE SQUAD BUILDER */}
          {stage6SubTab === 'CUTDOWNS' && (
          <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
              <div>
                <div className="text-xs font-mono text-amber-400 font-bold">
                  Stage 6/6 · Panel C
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  90-Man to 53-Man Final Roster Cutdowns &amp; 16+1 Practice Squad Builder
                </h3>
                <div className="text-xs font-mono tabular-nums text-slate-300 mt-0.5">
                  Active Roster:{' '}
                  <strong className={state.roster.length === 53 ? 'text-emerald-400' : 'text-amber-300'}>
                    {state.roster.length} / 53 Limit
                  </strong>
                  {' · '}
                  Practice Squad:{' '}
                  <strong className="text-cyan-300">{practiceSquadCount} / 17 Slots (16+1)</strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="stage6-auto-trim-53-ps-btn"
                  onClick={onAutoTrimAndFillPracticeSquad}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  🤖 GM Auto-Trim Roster to 53 &amp; Fill 17-Man Practice Squad
                </button>
                {onAdvanceOffseasonStage && (
                  <button
                    type="button"
                    data-testid="stage6-launch-week1-btn"
                    onClick={onAdvanceOffseasonStage}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer whitespace-nowrap shadow-lg"
                  >
                    🚀 Complete Offseason &amp; Launch Regular Season Week 1
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setCutdownPosFilter(pos)}
                  className={`px-2 py-1 rounded font-mono text-[11px] font-bold cursor-pointer ${
                    cutdownPosFilter === pos
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'bg-[#0b101b] text-slate-400 hover:text-white border border-[#1f2b3e]'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto max-h-[380px] rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">POS</th>
                    <th className="p-2.5">BUBBLE PLAYER</th>
                    <th className="p-2.5">AGE</th>
                    <th className="p-2.5">OVR/POT</th>
                    <th className="p-2.5">BASE SALARY</th>
                    <th className="p-2.5">PS ELIGIBLE</th>
                    <th className="p-2.5 text-right">CUTDOWN DECISION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/40">
                  {bubbleCutdownList.slice(0, 30).map((p) => {
                    const psEligible = (p.accruedSeasons || 0) <= 2 || p.age <= 25;
                    return (
                      <tr key={p.id} className="hover:bg-[#182235]/60">
                        <td className="p-2.5 text-emerald-400 font-bold">{p.pos}</td>
                        <td className="p-2.5 font-sans font-bold text-white">{p.name}</td>
                        <td className="p-2.5 text-slate-300">{p.age}</td>
                        <td className="p-2.5">
                          <span className="text-white font-bold">{p.ovr}</span>
                          <span className="text-slate-400">/{p.pot}</span>
                        </td>
                        <td className="p-2.5 text-amber-300">{fmtM2(p.baseSalary)}</td>
                        <td className="p-2.5">
                          <span className={psEligible ? 'text-cyan-300' : 'text-slate-500'}>
                            {psEligible ? 'Yes (16+1)' : 'Veteran'}
                          </span>
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={practiceSquadCount >= 17 || state.roster.length <= 44}
                              onClick={() => onDemotePlayerToPracticeSquad(p.id)}
                              className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600 disabled:opacity-45 text-cyan-300 hover:text-[#060911] border border-cyan-500/40 font-mono font-bold text-[11px] cursor-pointer"
                            >
                              📋 Move to 16+1 Practice Squad
                            </button>
                            <button
                              type="button"
                              disabled={state.roster.length <= 44}
                              onClick={() => onCutCampBubblePlayer(p.id)}
                              className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600 disabled:opacity-45 text-rose-300 hover:text-white border border-rose-500/40 font-mono font-bold text-[11px] cursor-pointer"
                            >
                              ✂️ Waive / Cut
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

          {/* v7.4.9: UNDRAFTED FREE AGENT HIDDEN GEMS POOL (RELOCATED FROM STAGE 5 TO STAGE 6 CAMP & CUTS) */}
          <CampHiddenDevUdfaGemsPanel
            state={state}
            onSignHiddenDevUdfa={(udfa, dest) => onSignHiddenDevUdfa?.(udfa, dest)}
            onOpenRpgModal={onOpenRpgModal}
          />
        </div>
      )}
      {/* PROSPECT QUICK-INSPECT COMBINE POP-UP MODAL (STAGE 3 & STAGE 5) */}
      {inspectedProspectId && (() => {
        const allClass = state.customDraftClass || [];
        const activeBoard = activeStageTab === 3 ? combineProspects : draftProspects;
        const found =
          activeBoard.find((p) => p.id === inspectedProspectId) ||
          allClass.find((p) => p.id === inspectedProspectId);
        if (!found) return null;
        const mergedProspect = {
          ...found,
          ownerTargetedProspect: Boolean(found.ownerTargetedProspect || localTargetedIds[found.id]),
        };
        return (
          <ProspectCombineCardModal
            prospect={mergedProspect}
            orderedProspects={activeBoard.length > 0 ? activeBoard : allClass}
            allProspects={allClass}
            state={state}
            teamColor={userTeam.color}
            teamAbbr={userTeam.abbr}
            isUserOnTheClock={state.phase === 'Offseason' && isUserOnTheClock}
            scoutingHoursLeft={scoutingHoursLeft}
            visitedCount={visitedCount}
            onClose={() => setInspectedProspectId(null)}
            onSelectProspect={(id) => setInspectedProspectId(id)}
            onToggleTarget={(id) =>
              setLocalTargetedIds((prev) => ({ ...prev, [id]: !prev[id] }))
            }
            onScoutTape={onScoutProspectTape}
            onTop30Visit={onToggleTop30Visit}
            onDraftProspect={
              state.phase === 'Offseason'
                ? (pid) => onDraftProspectToRoster(pid, stage5WarRoomRecs)
                : undefined
            }
          />
        );
      })()}

      {/* POST-DRAFT 32-TEAM GRADES & GM/HC REACTION POP-UP MODAL (v7.4.9) */}
      <DraftRecapGradesModal
        state={state}
        open={draftGradesModalOpen}
        onClose={() => setDraftGradesModalOpen(false)}
        onAdvanceToCamp={
          state.phase === 'Offseason' && state.week === 5
            ? () => onAdvanceOffseasonStage?.()
            : undefined
        }
      />

      {/* FINAL TRAINING CAMP REPORT MODAL (STAGE 6 — EPHEMERAL / 0 KB SAVE BLOAT) */}
      {trainingCampReportModalOpen && trainingCampFinalReport && (
        <ModalPortal
          data-testid="training-camp-final-report-modal"
          onBackdropClick={() => onCloseTrainingCampReportModal?.()}
        >
          <div
            className="w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-emerald-500/60 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Header */}
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1f2b3e] px-4 py-3.5 bg-[#0b101b]">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400">
                  🏕️ {trainingCampFinalReport.seasonYear} August Training Camp Wrap · Final Report
                </div>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {userTeam?.city} {userTeam?.name} Training Camp Results Report
                </h3>
                <div className="text-xs font-mono text-slate-400 mt-0.5">
                  Wk 1: <strong className="text-slate-200">{trainingCampFinalReport.week1Label}</strong> · Wk 2:{' '}
                  <strong className="text-slate-200">{trainingCampFinalReport.week2Label}</strong>
                </div>
              </div>
              <button
                type="button"
                data-testid="training-camp-report-close-btn"
                onClick={() => onCloseTrainingCampReportModal?.()}
                className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white font-mono text-xs font-bold cursor-pointer shrink-0"
              >
                ✕ Close
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
            {/* Summary KPI Strip */}
            <div className="grid grid-cols-3 gap-2.5 font-mono text-xs text-center">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400">TEAM SCHEME FIT</div>
                <div className="text-sm font-extrabold text-cyan-300 mt-0.5">
                  +{trainingCampFinalReport.schemeFitGainPct}%
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400">LOCKER CHEMISTRY</div>
                <div className="text-sm font-extrabold text-emerald-400 mt-0.5">
                  {trainingCampFinalReport.chemistryDelta >= 0 ? '+' : ''}
                  {trainingCampFinalReport.chemistryDelta}
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <div className="text-[10px] text-slate-400">TEAM MORALE</div>
                <div className="text-sm font-extrabold text-amber-300 mt-0.5">
                  {trainingCampFinalReport.moraleDelta >= 0 ? '+' : ''}
                  {trainingCampFinalReport.moraleDelta}
                </div>
              </div>
            </div>

            {/* Camp Standouts */}
            <div className="bg-[#111827] border border-emerald-500/40 rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                🌟 Camp Standouts ({trainingCampFinalReport.standouts.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {trainingCampFinalReport.standouts.map((st) => (
                  <div
                    key={st.playerId}
                    className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 flex items-center gap-2.5"
                  >
                    <ComicNoirAvatar
                      personId={st.playerId}
                      name={st.name}
                      roleLabel={st.pos}
                      entityType="PLAYER"
                      avatarCategory="PLAYER"
                      age={st.age}
                      teamColor={userTeam.color}
                      teamAbbr={userTeam.abbr}
                      size="xs"
                      hideBottomStamp
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          <span className="text-emerald-400 font-mono mr-1">{st.pos}</span>
                          {st.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 font-mono text-[10px] font-black shrink-0">
                          +{st.deltaOvr} OVR ({st.ovrAfter})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{st.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sluggish Vets + Nagging Injuries Side-by-Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-mono font-bold text-amber-300 uppercase tracking-wider">
                  ⏳ Sluggish / Regressing Vets ({trainingCampFinalReport.regressingVets.length})
                </div>
                {trainingCampFinalReport.regressingVets.length === 0 ? (
                  <div className="text-xs font-mono text-slate-400">
                    All veterans passed August conditioning without regression.
                  </div>
                ) : (
                  trainingCampFinalReport.regressingVets.map((vt) => (
                    <div
                      key={vt.playerId}
                      className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white truncate">
                          <span className="text-amber-300 font-mono mr-1">{vt.pos}</span>
                          {vt.name} (Age {vt.age})
                        </span>
                        <span className="text-rose-400 font-mono font-bold shrink-0">
                          {vt.deltaOvr} OVR ({vt.ovrAfter})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">{vt.note}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-[#111827] border border-rose-500/40 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-mono font-bold text-rose-300 uppercase tracking-wider">
                  🩺 Nagging Camp Injuries ({trainingCampFinalReport.naggingInjuries.length})
                </div>
                {trainingCampFinalReport.naggingInjuries.length === 0 ? (
                  <div className="text-xs font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/40 rounded-lg p-2.5">
                    ✓ Clean Bill of Health — 0 Camp Injuries heading into Week 1!
                  </div>
                ) : (
                  trainingCampFinalReport.naggingInjuries.map((inj) => (
                    <div
                      key={inj.playerId}
                      className="bg-[#0b101b] border border-rose-500/35 rounded-lg p-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white truncate">
                          <span className="text-rose-300 font-mono mr-1">{inj.pos}</span>
                          {inj.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold shrink-0">
                          {inj.statusLabel}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">{inj.injuryNote}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Head Coach's Preseason Outlook */}
            <div className="bg-[#111827] border border-cyan-500/40 rounded-xl p-3.5 space-y-1.5">
              <div className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-wider">
                🎧 Head Coach {trainingCampFinalReport.hcName}&apos;s Preseason Outlook
              </div>
              <p className="text-xs text-slate-200 italic leading-relaxed">
                {trainingCampFinalReport.hcPreseasonOutlook}
              </p>
            </div>
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-[#1f2b3e] bg-[#0b101b]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onCloseTrainingCampReportModal?.();
                    setStage6SubTab('JOINT_PRACTICE');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-cyan-300 font-mono font-bold text-xs cursor-pointer"
                >
                  🏟️ Go to Joint Practice
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseTrainingCampReportModal?.();
                    setStage6SubTab('CUTDOWNS');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-amber-300 font-mono font-bold text-xs cursor-pointer"
                >
                  ✂️ Finalize 53-Man Cutdowns
                </button>
              </div>
              {onAdvanceOffseasonStage && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseTrainingCampReportModal?.();
                    onAdvanceOffseasonStage();
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-black text-xs cursor-pointer shadow"
                >
                  🚀 Launch {trainingCampFinalReport.seasonYear} Week 1 →
                </button>
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
