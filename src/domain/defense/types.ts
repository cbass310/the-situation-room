/**
 * The Situation Room — Defense Domain Type Schema
 * 100% Pure TypeScript (Zero DOM, Canvas, Three.js, or Supabase imports).
 */

import type {
  CalendarState,
  CommsFeedState,
  DilemmaEvent,
  IdentityRegistry,
  LedgerState,
  RpgBranchingState,
  SimResolutionResult,
  SimRiskProfile,
} from '../../core';

export type MilitaryBranchId =
  | 'SPACE_FORCE'
  | 'AIR_FORCE'
  | 'NAVY'
  | 'MARINES'
  | 'ARMY';

export type RegionId =
  | 'RED_SEA'
  | 'EASTERN_EUROPE'
  | 'LEVANT'
  | 'PERSIAN_GULF'
  | 'INDO_PACIFIC'
  | 'KOREAN_PENINSULA'
  | 'WESTERN_HEMISPHERE';

export type DefconLevel = 5 | 4 | 3 | 2 | 1;

export type ClearanceTier = 1 | 2 | 3;

export type RulesOfEngagement = SimRiskProfile;

export interface TheaterRegion {
  id: RegionId;
  name: string;
  code: string;
  /** Normalized map projection coordinates (0..1). */
  mapX: number;
  mapY: number;
  threatLevel: number;
  alliedAccess: number;
  carrierStationed: boolean;
  reconCoveragePct: number;
}

export interface MilitaryBranchState {
  id: MilitaryBranchId;
  name: string;
  shortName: string;
  specialty: string;
  /** Operational readiness (0-100). */
  readiness: number;
  /** Operational fatigue (0-100). */
  fatigue: number;
  /** Modernization tech level (1-5). */
  techLevel: number;
  /** Base weekly sustainment cost in $ Billions. */
  weeklyUpkeepB: number;
  /** Currently deployed theater region, or null if CONUS/garrisoned. */
  deployedRegionId: RegionId | null;
  /** Consecutive weeks deployed overseas (matters for ISOLATIONIST POTUS & fatigue). */
  deployedWeeks: number;
  /** Default clearance tier for primary ops. */
  defaultClearanceTier: ClearanceTier;
  /** Cooldown weeks after major op before another strike. */
  cooldownWeeks: number;
}

export type StakeholderId = 'POTUS' | 'VP' | 'SEC_STATE' | 'HOUSE' | 'SENATE';

export type IdeologyId = 'HAWKISH' | 'CENTRIST' | 'DOVISH' | 'NATIONALIST' | 'INSTITUTIONALIST';

export type PotusArchetypeId =
  | 'DIPLOMAT'
  | 'DISRUPTOR'
  | 'TECHNOCRAT'
  | 'IRON_HAWK'
  | 'ISOLATIONIST';

export type VpTraitId = 'LOYAL_ATTACK_DOG' | 'AMBITIOUS_HEIR';
export type SecStateTraitId = 'COALITION_BUILDER' | 'REALPOLITIK';
export type CongressTraitId =
  | 'FISCAL_HAWK'
  | 'DEFENSE_HAWK'
  | 'CONSTITUTIONAL_WATCHDOG';

export type StakeholderTraitId =
  | PotusArchetypeId
  | VpTraitId
  | SecStateTraitId
  | CongressTraitId;

export interface StakeholderState {
  id: StakeholderId;
  name: string;
  title: string;
  dossierId: string;
  /** Approval rating (0-100). */
  approval: number;
  ideology: IdeologyId;
  traitId: StakeholderTraitId;
  /** Explicit political red line shown in Washington Oversight. */
  redLine: string;
  /** Whether the red line has been tripped this term. */
  redLineBreached: boolean;
}

export interface PotusRuleModifiers {
  archetype: PotusArchetypeId;
  label: string;
  summary: string;
  /** Minimum intel % required by POTUS before greenlighting Tier 2/3 strikes cleanly. */
  intelThresholdPct: number;
  /** Multiplier on Allied Trust gains/drains. */
  alliedTrustBonus: number;
  /** Bonus Political Capital on aggressive ROE strikes. */
  aggressiveStrikePcBonus: number;
  /** Base multiplier for 25th Amendment instability risk. */
  amendment25RiskMult: number;
  /** Multiplier on R&D upgrade cost (0.75 for TECHNOCRAT). */
  rdCostMult: number;
  /** Readiness/tech bonus for Space Force & Air Force. */
  spaceAirBiasBonus: number;
  /** Quarterly budget appropriation multiplier (1.20 for IRON_HAWK). */
  budgetAppropriationMult: number;
  /** Extra flashpoint escalation pressure per quarter. */
  flashpointEscalationDelta: number;
  /** Approval penalty per week when branches are deployed overseas past threshold. */
  longDeploymentPenalty: number;
  longDeploymentWeekThreshold: number;
}

export interface AdministrationMatrix {
  potusArchetype: PotusArchetypeId;
  /** Ordinal number of the sitting President (starts at 48, increments on new President election). */
  potusOrdinal?: number;
  /** Dynamic Pentagon branding: Department of Defense (DoD) vs Department of War (DoW). */
  departmentBrand?: 'DoD' | 'DoW';
  partyControl: 'UNIFIED' | 'DIVIDED_HOUSE' | 'DIVIDED_CONGRESS';
  stakeholders: Record<StakeholderId, StakeholderState>;
  /** 0-100 instability / constitutional stress meter tracking 25th Amendment risk. */
  cabinetInstability: number;
  /** 0-100 House impeachment momentum meter. */
  impeachmentPressure: number;
}

export type SyndicateId = 'CRIMSON_MERIDIAN' | 'BLACK_STATIC' | 'IRON_CRESCENT';

export type SyndicateTierId = 'FINANCIER' | 'LIEUTENANT' | 'SAFE_HOUSE' | 'LEADER';

export interface SyndicateNode {
  tier: SyndicateTierId;
  unlockIntelPct: 25 | 50 | 75 | 100;
  codename: string;
  realName: string;
  role: string;
  dossierId: string;
  unlocked: boolean;
  neutralized: boolean;
  difficulty: number;
  recommendedBranch: MilitaryBranchId;
}

export interface VillainSyndicate {
  id: SyndicateId;
  name: string;
  regionId: RegionId;
  specialty: string;
  summary: string;
  /** 0-100 intel penetration from Space Force & covert ops. */
  intelPct: number;
  /** Weeks until next syndicate plot/attack executes. */
  plotTimerWeeks: number;
  /** Max plot cycle length. */
  plotCycleWeeks: number;
  /** Threat intensity (0-100). */
  threatRating: number;
  /** Whether the syndicate leader has been neutralized. */
  dismantled: boolean;
  nodes: SyndicateNode[];
}

export type OperationTypeId =
  | 'SPACE_RECON'
  | 'CYBER_DISRUPTION'
  | 'PRECISION_AIRSTRIKE'
  | 'HVT_RAID'
  | 'CARRIER_BLOCKADE'
  | 'ARMY_STABILIZATION';

export interface OperationProposal {
  id: string;
  opType: OperationTypeId;
  title: string;
  branchId: MilitaryBranchId;
  regionId: RegionId;
  targetSyndicateId?: SyndicateId;
  targetTier?: SyndicateTierId;
  clearanceTier: ClearanceTier;
  roe: RulesOfEngagement;
  budgetCostB: number;
  pcCost: number;
  intelRequiredPct: number;
  estimatedSuccessPct: number;
}

export interface OperationAuthorizationResult {
  approved: boolean;
  clearanceTier: ClearanceTier;
  requiresAumf: boolean;
  aumfGranted: boolean;
  startsWarPowersClock: boolean;
  potusVerdict: 'AUTONOMOUS' | 'APPROVED' | 'RELUCTANT_APPROVAL' | 'VETOED';
  vpAdvice: string;
  secStateAdvice: string;
  congressNote: string;
  pcDelta: number;
  potusApprovalDelta: number;
  congressApprovalDelta: number;
}

export interface LiveOperationRecord {
  id: string;
  week: number;
  stamp: string;
  proposal: OperationProposal;
  authorization: OperationAuthorizationResult;
  simulation: SimResolutionResult;
  intelGained: number;
  threatReduced: number;
  nodeNeutralized?: SyndicateTierId;
  summaryLine: string;
}

export interface WarPowersClockState {
  active: boolean;
  daysElapsed: number;
  maxDays: 60;
  regionId: RegionId | null;
  operationTitle: string | null;
  aumfRequested: boolean;
  aumfApproved: boolean;
  violated: boolean;
}

export interface ConfirmationQuestion {
  id: string;
  senatorName: string;
  senatorParty: 'MAJORITY' | 'OPPOSITION' | 'MODERATE';
  committeeRole: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    stance: 'HAWK' | 'DOVE' | 'INSTITUTIONAL';
    voteDelta: number;
    pcDelta: number;
    houseDelta: number;
    senateDelta: number;
    potusDelta: number;
    alliedDelta: number;
    rebuttal: string;
  }>;
}

export interface ConfirmationHearingState {
  completed: boolean;
  currentQuestionIndex: number;
  answers: Array<{ questionId: string; optionId: string; label: string }>;
  projectedYesVotes: number;
  finalYesVotes: number;
  finalNoVotes: number;
  vpTieBreakerUsed: boolean;
  confirmed: boolean;
}

export type FlashpointTheaterId =
  | 'MIDDLE_EAST_NUCLEAR'
  | 'INDO_PACIFIC_STRAIT'
  | 'EASTERN_FLANK_NATO'
  | 'KOREAN_PENINSULA_CRISIS'
  | 'WESTERN_HEMISPHERE_ENERGY';

export interface FlashpointArcState {
  id: FlashpointTheaterId;
  name: string;
  regionId: RegionId;
  stage: number; // 0 = dormant, 1..5 = escalating stages
  heat: number; // 0-100
  resolved: boolean;
  outcome?: 'CONTAINED' | 'DETERRENCE_HELD' | 'ESCALATED';
}

export type CareerPhase =
  | 'TITLE'
  | 'CONFIRMATION_HEARING'
  | 'ACTIVE_COMMAND'
  | 'ELECTION_TRANSITION'
  | 'CONSTITUTIONAL_ENDGAME'
  | 'LEGACY_REPORT';

export type EndgameTrackId =
  | 'HISTORIC_HERO'
  | 'AMENDMENT_25_SECTION_4'
  | 'IMPEACHMENT_TRIAL'
  | 'HONORABLE_RETIREMENT'
  | 'NOT_RETAINED'
  | 'DEFCON_1_COLLAPSE';

export interface ElectionTransitionState {
  kind: 'MIDTERM' | 'PRESIDENTIAL';
  termCompleted: number;
  incumbentReelected: boolean;
  newPotusArchetype?: PotusArchetypeId;
  newPotusName?: string;
  bipartisanHoldoverEligible: boolean;
  retained: boolean;
  houseFlipped: boolean;
  senateFlipped: boolean;
  summary: string;
  headline: string;
}

export interface ConstitutionalEndgameState {
  track: 'AMENDMENT_25_SECTION_4' | 'IMPEACHMENT_TRIAL' | 'HISTORIC_HERO';
  title: string;
  briefing: string;
  /** For 25th Amendment Section 4: VP asks SecDef for deciding cabinet signature + 21-day Congressional vote. */
  cabinetSigned?: boolean;
  daysRemaining?: number;
  senateVoteForRemoval?: number;
  senateVoteToAcquit?: number;
  resolved: boolean;
  resolutionSummary?: string;
}

export interface LegacyReport {
  grade: 'S' | 'A' | 'B' | 'C';
  score: number;
  endgameTrack: EndgameTrackId;
  title: string;
  epitaph: string;
  termsServed: number;
  weeksServed: number;
  syndicatesDismantled: number;
  operationsSucceeded: number;
  operationsFailed: number;
  totalCasualties: number;
  flashpointsContained: number;
  finalDefcon: DefconLevel;
  finalAlliedTrust: number;
  highlights: string[];
}

export interface DefenseGameState {
  version: number;
  secDefName: string;
  careerPhase: CareerPhase;
  seed: number;
  calendar: CalendarState;
  ledger: LedgerState;
  comms: CommsFeedState;
  rpg: RpgBranchingState;
  identities: IdentityRegistry;

  defcon: DefconLevel;
  politicalCapital: number; // 0-100
  alliedTrust: number; // 0-100
  publicConfidence: number; // 0-100
  legacyScore: number; // 0-100

  regions: Record<RegionId, TheaterRegion>;
  branches: Record<MilitaryBranchId, MilitaryBranchState>;
  administration: AdministrationMatrix;
  syndicates: Record<SyndicateId, VillainSyndicate>;
  flashpoints: Record<FlashpointTheaterId, FlashpointArcState>;

  warPowers: WarPowersClockState;
  confirmation: ConfirmationHearingState;

  activeDilemma: DilemmaEvent | null;
  lastDilemmaReceipt: { title: string; summary: string; deltas: Record<string, number> } | null;
  activeLiveOp: LiveOperationRecord | null;
  opHistory: LiveOperationRecord[];
  pendingElection: ElectionTransitionState | null;
  constitutionalEndgame: ConstitutionalEndgameState | null;
  legacyReport: LegacyReport | null;

  /** Weekly "Walk the E-Ring" hallway encounter actions remaining (resets to 3 each week). */
  eRingMovesLeft?: number;
  seenERingIds?: string[];

  /** Metrics for midterm/election/legacy scoring. */
  metrics: {
    operationsSucceeded: number;
    operationsFailed: number;
    totalCasualties: number;
    totalCollateral: number;
    warPowersViolations: number;
    aumfsPassed: number;
    flashpointsContained: number;
    lameDuckTerm: boolean;
  };
}
