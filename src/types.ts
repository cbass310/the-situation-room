export type MarketSize = 'Small' | 'Medium' | 'Large' | 'Mega';

export type OwnerArchetype =
  | 'Big-Market Mogul'
  | 'Old-Guard Traditionalist'
  | 'Cutthroat Strategist'
  | 'Analytics Disruptor'
  | 'Cost-Cutter';

export type OffensiveGamePlanId =
  | 'trench_run'
  | 'west_coast'
  | 'vertical_pa'
  | 'max_protect';

export type DefensiveGamePlanId =
  | 'stuff_run'
  | 'bracket_wr'
  | 'zero_blitz'
  | 'two_high_shell';

export type PracticeRepMode = '90_10' | '70_30' | '50_50';

export type PlayerPersonalityArchetype =
  | 'Ring-First Field General'
  | 'Film-Room Grinder'
  | 'Hometown Loyalist'
  | 'Quiet Lunch-Pail Pro'
  | 'Chip-on-Shoulder Underdog'
  | 'Spotlight Diva'
  | 'Trench Enforcer / Alpha'
  | 'Mercenary Bag-Chaser'
  | 'Volatile Hothead';

export type CaptainSlotId = 'OFF1' | 'OFF2' | 'DEF1' | 'DEF2' | 'ST1' | 'AT_LARGE';

export interface FranchiseOwner {
  id: string;
  city: string;
  name: string;
  abbr: string;
  conf: 'AGC' | 'NGC' | 'NFU';
  div: string;
  market: MarketSize;
  color: string;
  isUser: boolean;
  ownerName: string;
  archetype: OwnerArchetype;
  netWorthB: number;
  relationship: number;
  allied: boolean;
  favors: number;
  tvStance: 'Pro-Streaming' | 'Regional Broadcast' | 'Maximize Cash';
  revShareStance: 'Increase Pool' | 'Protect Local Rev' | 'Balanced';
  lobbyBoost: number;
  ovr: number;
  off: number;
  def: number;
  coachRating: number;
  wins: number;
  losses: number;
  ties?: number;
  pf: number;
  pa: number;
  streak: number;
  defWeakness: OffensiveGamePlanId;
  offTendency: DefensiveGamePlanId;
  capSpaceM: number;
  priorStandingsRank: number; // 1 (worst prior record = #1 waiver priority in Wks 1-3) to 32 (defending champ)
  rivalRoster: Player[];
  rivalPicks: DraftPickAsset[];
  // System Update 1.7: Commissioner Franchise Editor & Expansion Team fields
  stadiumName?: string;
  stadiumCapacity?: number;
  roofType?: 'Open-Air' | 'Fixed Dome' | 'Retractable Roof' | 'Translucent Canopy';
  teamLiquidCashM?: number;
  isExpansionTeam?: boolean;
  // System Update 3.4: Franchise Competitive Blueprint
  blueprintId?: FranchiseBlueprintId;
  blueprintTitle?: string;
  // System Update 3.5: Business, Stadium & Civic Blueprint
  businessBlueprintId?: BusinessVenueBlueprintId;
  businessBlueprintTitle?: string;
  // System Update 5.6: Dynamic In-Season Team Status Posture & Interim HC
  franchiseStatusPosture?: TeamStatusPostureId;
  postureReason?: string;
  interimHeadCoachActive?: boolean;
  interimSparkWeeksLeft?: number;
}

export interface Player {
  id: string;
  name: string;
  pos: 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'K' | 'P';
  jerseyNumber?: number;
  unit: 'OFF' | 'DEF' | 'ST';
  age: number;
  accruedSeasons: number; // <4 goes to 24-Hr Waiver Wire; >=4 Vested Veteran (bypasses waivers pre-Wk 9, routed to waivers post-Wk 9)
  ovr: number;
  pot: number;
  footballIq?: number; // 40 to 99 (Commissioner Player Editor)
  durability: number;
  morale: number;
  fatigue: number; // 0 (fresh) to 100 (exhausted)
  schemeFit: number; // 60 to 100
  xp: number; // 0 to 100 toward +1 OVR
  pitchCount: boolean;
  medicalTentForced?: boolean; // If forced onto full snaps via Sunday Medical Tent while red-flagged
  leadership: number; // 1 to 100
  egoVolatility: number; // 1 to 100
  personalityArchetype: PlayerPersonalityArchetype;
  captainSlot: CaptainSlotId | null;
  captainStars: number;
  suspendedGames: number;
  suspensionReason: string | null;
  injuryWeeks: number;
  injuryType: string | null;
  baseSalary: number;
  signingBonusProrated: number;
  guaranteedRemaining: number;
  yearsLeft: number;
  onTradeBlock?: boolean;
  // System Update 1.4: CBA Article 13 Incentives & NFL Honors / Hall of Fame Tracking
  ltbeIncentiveM?: number; // Counts 100% against current year cap; credited back next year if unearned
  nltbeIncentiveM?: number; // Counts $0 against current year cap; deducted from cash & charged to next year cap if earned
  incentiveMetric?: string; // e.g., '12.0+ Sacks', '1,250+ Rec Yards', '1st-Team All-Pro', 'Playoff Berth', '48-Man Per-Game Active Roster (16g)'
  incentiveProgressPct?: number; // 0 to 100
  incentiveEarned?: boolean;
  incentiveBenchedByOwner?: boolean;
  priorSeasonGamesPlayed?: number; // For 48-man per-game active roster LTBE vs NLTBE split
  perGameRosterBonusM?: number; // Total per-game active roster bonus pool ($0.5M - $3.0M)
  cantonHofScore?: number; // Phase 6 Canton Hall of Fame Score (+25 MVP, +15 OPOY/DPOY, +14 1st-Team All-Pro)
  cfaCompPickPoints?: number; // Phase 4 Appendix V Compensatory Pick CFA points (+20 for 1st-Team All-Pro)
  allProTier?: '1ST_TEAM' | '2ND_TEAM' | null;
  fogStripped?: boolean; // 100% Scouting Fog-of-War stripped via 50/50 Open Competition Training Camp Battle
  turkeyLegMvpSeason?: number | null; // System Update 2.8: Thanksgiving Turkey Leg / Turducken MVP badge
  // System Update 3.4: Position-Weighted Physicals, College Bio & Sub-Attributes
  college?: string;
  heightStr?: string;
  weightLbs?: number;
  subRoleArchetype?: string;
  playstyleArchetype?: string;
  speedRating?: number;
  strengthRating?: number;
  awarenessRating?: number;
  injuryProneRating?: number;
  // System Update 4.1: Dev Trait Breakthrough & Team/Player Contract Option Clauses
  devTrait?: 'Normal' | 'Star' | 'Superstar' | 'X-Factor';
  contractOption?: {
    type: 'TEAM_OPTION' | 'PLAYER_OPTION';
    buyoutPct: number; // e.g., 10% buyout for Team Option
    optionYearSalaryM: number;
    decisionStatus: 'PENDING' | 'EXERCISED' | 'DECLINED';
  } | null;
  // System Update 4.8: Living World Entity Database (Alma Mater, Hometown & Generational Bloodline)
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  isBloodRelativeLegacy?: boolean;
  bloodlineRelation?: 'Son' | 'Nephew' | 'Younger Brother';
  bloodlineLegendName?: string;
  bloodlineLegendTeamAbbr?: string;
  // System Update 5.2: 10 Named Power Agents Representation
  agentId?: string;
  agentName?: string;
  agentAgencyName?: string;
  // System Update 6.4: Executive Dossier Bio, Personality Class & Role Expectation
  daysOld?: number;
  dateOfBirth?: string;
  acquiredVia?: string;
  personalityClass?:
    | 'Captain'
    | 'Leader'
    | 'Sparkplug'
    | 'Quiet Pro'
    | 'Outspoken'
    | 'Disruptive';
  roleExpectation?: string;
  lastGameSnaps?: number;
  // Patch 6.5.2: Dynamic Career Aging, Positional Prime Window & Skill Regression Engine
  careerArcPhase?:
    | 'ASCENDING'
    | 'PEAK_PRIME_PROTECTED'
    | 'SAVVY_VETERAN_PLATEAU'
    | 'POST_PRIME_DECLINE';
  primeWindowStart?: number;
  primeWindowEnd?: number;
  lastAgingDeltaNote?: string;
  accelerationRating?: number;
  staminaRating?: number;
}

export interface IncentiveDilemmaEvent {
  id: string;
  week: number;
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  playerOvr: number;
  bonusAmountM: number;
  metric: string;
  progressSummary: string;
  resolved: boolean;
  resolutionChoice?: 'PLAY_NORMALLY' | 'PAY_EARLY_GOOD_FAITH' | 'BENCH_TO_BLOCK';
}

export interface SuperBowlBidState {
  targetSeasonYear: number;
  hasDomeOrRetractableRoof: boolean;
  warmWeatherMarket: boolean;
  coldWeatherWaiverGranted: boolean;
  step1VenueQualified: boolean;
  step2CouncilApproved: boolean; // Step 2: 4-of-7 City Council vote ($8M municipal co-share)
  step2CouncilYesVotes: number;
  step3BoardroomWon: boolean; // Step 3: 32-Owner Boardroom Host Vote
  step3UserVotes: number;
  rivalFinalists: {
    teamId: string;
    city: string;
    stadiumName: string;
    projectedVotes: number;
  }[];
  lobbyingSpentM: number;
  favorsCommitted: number;
  hostedCount: number;
  ownerLegacyPoints: number; // +25 Owner Legacy Points
  dynastyHomeSuperBowlAchieved: boolean;
}

export type AwardCategoryId = 'MVP' | 'OPOY' | 'DPOY' | 'OROY' | 'DROY' | 'COTY' | 'EOTY';

export interface AwardCandidate {
  id: string;
  name: string;
  roleOrPos: string;
  teamId: string;
  teamAbbr: string;
  isUser: boolean;
  ovr: number;
  age: number;
  statLine: string;
  voteScore: number;
  hofBoost: number;
  cfaPointsBoost: number;
}

export interface LockerRoomClash {
  id: string;
  week: number;
  instigatorId: string;
  instigatorName: string;
  instigatorArchetype: PlayerPersonalityArchetype;
  counterpartId: string;
  counterpartName: string;
  counterpartArchetype: PlayerPersonalityArchetype;
  reason: string;
  resolved: boolean;
}

export interface MediaScandalEvent {
  id: string;
  week: number;
  tier: 1 | 2 | 3;
  playerId: string;
  playerName: string;
  playerPos: string;
  playerOvr: number;
  headline: string;
  description: string;
  capCreditM: number;
  recoupableBonusM: number;
  resolved: boolean;
  resolutionNote?: string;
}

export interface NflpaGrievance {
  id: string;
  week: number;
  type: 'INJURY_CUT' | 'MEDICAL_TENT_MALPRACTICE' | 'EXCESSIVE_FINE_OTA' | 'NLTBE_INCENTIVE_BENCHING';
  playerName: string;
  claimAmountM: number;
  summary: string;
  status: 'PENDING' | 'LOST_ARBITRATION' | 'WON_ARBITRATION' | 'SETTLED';
  rulingNote?: string;
}

export interface OwnerPerksBudget {
  charterFlights: boolean; // $3.5M/yr
  organicDining: boolean; // $2.0M/yr
  familyDaycare: boolean; // $1.2M/yr
}

export type StaffRoleId =
  | 'gm'
  | 'scout'
  | 'cmo'
  | 'rehab'
  // Tier 1: Head Coach & Assistant Head Coach (2)
  | 'hc'
  | 'asst_hc'
  // Tier 2: The 3 Coordinators (3)
  | 'oc'
  | 'dc'
  | 'stc'
  // Tier 3: Passing/Run Game Coordinators & Senior Assistants (3)
  | 'db_coach' // Defensive Pass Game Coordinator / DBs ("Coordinator-in-Waiting" + governs DB depth chart)
  | 'off_pgc' // Offensive Pass Game Specialist / Analyst ("Coordinator-in-Waiting")
  | 'sr_def_asst' // Senior Defensive Assistant ("Coordinator-in-Waiting")
  // Tier 4: Primary Position Coaches (7)
  | 'qb_coach'
  | 'rb_coach'
  | 'wr_coach'
  | 'te_coach'
  | 'ol_coach'
  | 'dl_coach'
  | 'lb_coach'
  // Tier 5: Assistant Position & Sub-Package Coaches (6)
  | 'asst_ol'
  | 'asst_qb_wr'
  | 'asst_lb'
  | 'asst_db_saf'
  | 'def_asst_nickel'
  | 'asst_st'
  // Tier 6: Quality Control (QC), Strength & Conditioning, and Analytics Ops (10)
  | 'off_qc_1'
  | 'off_qc_2'
  | 'def_qc_1'
  | 'def_qc_2'
  | 'head_sc'
  | 'asst_sc_1'
  | 'asst_sc_2'
  | 'asst_sc_3'
  | 'asst_sc_4'
  | 'dir_research_ops';

export interface StaffMember {
  id: StaffRoleId;
  role: string;
  dept: 'Front Office' | 'Coaching' | 'Position Coach' | 'Medical' | 'Strength & Analytics';
  bearsTier?: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 1-6 = 31-Man Chicago Bears Coaching & Performance Architecture; 0 = Front Office/Medical
  positionGroup?: 'QB' | 'RB' | 'WR/TE' | 'TE' | 'OL' | 'DL' | 'LB' | 'DB' | 'ST' | 'ALL';
  side?: 'OFF' | 'DEF' | 'ST' | 'ALL';
  unit?: 'OFF' | 'DEF' | 'ST' | 'ALL';
  specialtyTag?: string;
  name: string;
  age?: number;
  rating: number;
  teachingRating: number;
  schemeAdaptation: number;
  ownerRelationship: number; // -100 to +100
  trustScore?: number; // 0 to 100
  ambition: 'Coordinator Track' | 'HC Aspirant' | 'Loyal Veteran' | 'Rising Tactician';
  salary: number;
  years: number;
  desc: string;
  awardsWon?: ('COTY' | 'EOTY')[];
  tradeDraftRoundBonus?: number; // +1 Draft Round trade buyout value when winning COTY/EOTY
  isMinorityCandidate?: boolean; // Eligible for NFL Resolution JC-2A (2 Special 3rd-Round Comp Picks if hired away as rival HC/GM)
  promotableToRoles?: StaffRoleId[]; // Internal Promotion Ladder targets
  // System Update 4.8: Living World Entity Database & Retiring Player-to-Coach Pipeline
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  isBloodRelativeLegacy?: boolean;
  isFormerNfuPlayer?: boolean;
  formerNfuPlayerBadge?: string;
  formerNfuTeamAbbr?: string;
  formerNfuCareerSeasons?: number;
  formerNfuCareerHeadline?: string;
  formerPlayerLockerRoomBonusPct?: number; // +10% Player Relationship & Locker Room Credibility Bonus
  // System Update 5.6: Mid-Season Interim Head Coach Promotion
  isInterim?: boolean;
  interimPromotedWeek?: number;
  interimSparkWeeksLeft?: number;
  formerRoleBeforeInterim?: string;
  // Patch 6.3.9: Explicit vacant-seat flag so empty chairs render hiring cards with zero fake stats
  isVacant?: boolean;
  // Patch 6.5.2: Coach & Executive Dynamic Career Arc Tracking
  careerArcPhase?: 'RISING_INNOVATOR' | 'PRIME_ARCHITECT' | 'VENERABLE_DEAN';
  lastAgingDeltaNote?: string;
}

export interface UnderlyingStaffPoachAlert {
  id: string;
  seasonYear: number;
  week: number;
  targetStaffId: StaffRoleId;
  targetStaffName: string;
  targetStaffRole: string;
  targetStaffTier: number; // 0 = Front Office (Assistant GM / Scout), 3-6 = Coaching Tiers
  targetStaffRating: number;
  targetStaffSalaryM: number;
  suitorTeamId: string;
  suitorTeamName: string;
  suitorTeamAbbr: string;
  suitorTeamCity: string;
  offeredRoleTitle: string;
  offeredSalaryM: number;
  retentionBonusM: number;
  internalPromotionTargetRoleId: StaffRoleId;
  internalPromotionTargetRoleTitle: string;
  nextTierBackfillStaffId?: StaffRoleId;
  nextTierBackfillName?: string;
  nextTierBackfillRole?: string;
  isJc2aGmEligible?: boolean; // Two 3rd-Round JC-2A Comp Picks if Asst GM / Director of Scouting hired as rival GM
  resolved: boolean;
  resolutionChoice?: 'PROMOTE_INTERNALLY' | 'COUNTER_TITLE_BONUS' | 'BLESS_AND_AUTO_PROMOTE';
  resolutionSummary?: string;
}

export interface DepthChartSlot {
  slotId: string;
  label: string;
  unit: 'OFF' | 'DEF' | 'ST';
  eligiblePositions: Player['pos'][];
  coachId: StaffRoleId;
  string1Id: string | null;
  string2Id: string | null;
  string3Id: string | null;
}

export interface CityCouncilMember {
  id: string;
  name: string;
  district: string;
  faction: 'Pro-Business Booster' | 'Fiscal Conservative' | 'Community Advocate';
  ideologyLabel?: string; // e.g., "Pro-Stadium Booster", "Taxpayer Fiscal Hawk", "Union Labor Advocate", "Transit & Green Zoning", "Suburban Growth Ally"
  supportScore: number; // 0 to 100 (>= 55 votes YES)
  relationship?: number;
}

export interface MunicipalProposal {
  id: 'tax_abatement' | 'transit_grant' | 'hotel_cofund';
  title: string;
  summary: string;
  effectLabel: string;
  status: 'PENDING' | 'PASSED' | 'REJECTED';
}

export interface DraftPickAsset {
  id: string;
  year: number;
  round: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  overallSlot: number; // 1 to 224 for Jimmy Johnson vs Rich Hill Trade Value Charts
  fromTeamAbbr: string;
  note: string;
  isCompensatory?: boolean;
  compReason?: string;
}

export interface WaiverWirePlayer {
  id: string;
  player: Player; // Inherited contract has signingBonusProrated = 0 (waiving team ate the bonus)
  formerTeamAbbr: string;
  waivedWeek: number;
  status: 'ON_WAIVERS_24HR' | 'CLEARED_STREET_FA' | 'PRACTICE_SQUAD_ELIGIBLE';
  routingReason?: string;
  aiClaimantTeamIds: string[]; // Rival AI teams that have queued a waiver claim
  userClaimed: boolean;
}

export interface CompetingTradeOffer {
  id: string;
  rivalTeamId: string;
  rivalTeamName: string;
  rivalAbbr: string;
  rivalArchetype: OwnerArchetype;
  targetPlayerId: string;
  requestedRetentionPct: number;
  offeredPlayers: Player[];
  offeredPicks: DraftPickAsset[];
  gmNote: string;
  acceptanceScore: number;
}

export interface BoxScoreLeader {
  unit: 'PASS' | 'RUSH' | 'REC' | 'DEF';
  name: string;
  line: string;
}

export interface GameBoxScore {
  homeScore: number;
  awayScore: number;
  wentOT: boolean;
  homeQ: number[];
  awayQ: number[];
  tacticalEdgeNote?: string;
  teamStats: {
    homePassYds: number;
    awayPassYds: number;
    homeRushYds: number;
    awayRushYds: number;
    homeTotalYds: number;
    awayTotalYds: number;
    homeTO: number;
    awayTO: number;
  };
  homeLeaders: BoxScoreLeader[];
  awayLeaders: BoxScoreLeader[];
  plays: string[];
  // SYSTEM UPDATE 4.0: BLOWN LEAD & HISTORIC COLLAPSE TELEMETRY
  maxUserLead?: number;
  maxLeadScoreSnapshot?: string; // e.g., "31-10 (3rd Qtr · 1:10)"
  secondHalfPointsAllowed?: number;
  isHistoricCollapse?: boolean;
  isPrimetimeOrDivisionalLoss?: boolean;
  peakUserScore?: number;
  peakOppScore?: number;
  peakQuarterLabel?: string; // e.g., "3RD"
  peakClockLabel?: string; // e.g., "1:10"
  // SYSTEM UPDATE 5.8: COMPLETE OOTP / MADDEN 08 FULL BOX SCORE, LEADERS & RECEIPT PAYLOAD
  extended58?: ExtendedGameBoxScorePayload;
}

export type BroadcastSlotId =
  | 'REGIONAL_1PM'
  | 'NATIONAL_425PM'
  | 'SNF'
  | 'MNF'
  | 'TNF'
  | 'THANKSGIVING_EVE_NETFLIX'
  | 'THANKSGIVING_EARLY_CBS'
  | 'THANKSGIVING_LATE_FOX'
  | 'THANKSGIVING_NIGHT_NBC'
  | 'BLACK_FRIDAY_PRIME'
  | 'CHRISTMAS_NETFLIX'
  | 'WEEK18_NETFLIX_SAT'
  | 'WEEK18_TBD'
  | 'WEEK18_GAME272';

export interface ScheduledGame {
  id: string;
  week: number;
  homeId: string;
  awayId: string;
  played: boolean;
  homeScore: number;
  awayScore: number;
  boxScore: GameBoxScore | null;
  broadcastSlot?: BroadcastSlotId;
  broadcastNetworkName?: string;
  flexStatus?: 'ORIGINAL' | 'FLEXED_IN' | 'FLEXED_OUT' | 'WEEK18_FINALE_LOCKED';
  flexReason?: string;
  shortWeekRestDays?: 3 | 4 | 7;
}

export interface PlayoffMatchup {
  id: string;
  round: string;
  conf?: 'AGC' | 'NGC' | 'NFU' | 'BOWL';
  homeId: string;
  awayId: string;
  homeSeed: number;
  awaySeed: number;
  played: boolean;
  homeScore: number;
  awayScore: number;
  winnerId: string | null;
  boxScore?: GameBoxScore;
  gateWindfallM?: number; // 100% Sellout at 1.5x Playoff Ticket Pricing + Unshared Suites/Concessions/Parking
  reseedNote?: string;
}

export type PlayoffSeedTeam = FranchiseOwner & {
  seed: number;
  isDivisionWinner: boolean;
  tiebreakerReason: string;
};

export interface PlayoffBracket {
  round: number;
  roundNames: Record<number, string>;
  agcSeeds: PlayoffSeedTeam[];
  nfuSeeds: PlayoffSeedTeam[];
  userQualified: boolean;
  userSeed: number | null;
  byeRecoveryApplied?: boolean;
  reseedLog?: string[];
  totalUserPlayoffGateWindfallM?: number;
  games: PlayoffMatchup[];
  championId: string | null;
}

export interface BoardroomProposal {
  id: string;
  title: string;
  category: string;
  summary: string;
  effectLabel: string;
  status: 'PENDING' | 'PASSED' | 'REJECTED';
  userLean: 'YES' | 'NO';
  type:
    | 'streaming'
    | 'cap_hike'
    | 'expand_18'
    | 'rev_share'
    | 'lux_tax'
    | 'preseason_dereg'
    | 'expansion_34'
    | 'gameday_jersey_patch';
  finalYes?: number;
}

export interface MailChoice {
  id: string;
  label: string;
  cashDelta?: number;
  moraleDelta?: number;
  commishDelta?: number;
  allyOwnerId?: string;
  ownerRelTargetId?: string;
  setAllied?: boolean;
  relDelta?: number;
  playerId?: string;
  playerMorale?: number;
  staffId?: StaffRoleId;
  staffRelDelta?: number;
  mayorDelta?: number;
  chemistryDelta?: number;
  promiseEntry?: {
    targetId: string;
    targetName: string;
    targetRole: string;
    entityType: OwnerPromiseOrGrudgeEntry['entityType'];
    category: OwnerPromiseOrGrudgeEntry['category'];
    promiseText: string;
    keptRewardSummary: string;
    brokenPenaltySummary: string;
    dueWeeksOffset?: number;
  };
  openRpgTarget?: {
    entityType: 'COMMISSIONER' | 'RIVAL_OWNER' | 'PLAYER' | 'STAFF' | 'COUNCIL_MAYOR' | 'MEDIA_PERSONALITY' | 'SPONSOR_CEO';
    entityId: string;
    forcedTopicId?: RpgTopicId;
    contextPayload?: Record<string, string | number | boolean | undefined>;
    meetingContext?: RpgMeetingContext;
  };
}

export interface InboxMessage {
  id: string;
  week: number;
  sender: string;
  role: string;
  category: 'League / CBA' | 'Action Required' | 'Boardroom' | 'Roster / Agents';
  subject: string;
  body: string;
  read: boolean;
  resolved: boolean;
  choices: MailChoice[] | null;
  chosenLabel?: string;
  senderStaffId?: string;
  senderOwnerId?: string;
  senderPlayerId?: string;
  scenarioId?: string;
  scenarioPillar?: 'LOCKER_ROOM' | 'FRONT_OFFICE' | 'CITY_HALL' | 'BOARDROOM' | 'MEDIA_SPONSORS';
  isWelcomeMessage?: boolean;
  stageLabel?: string;
  actionTab?: string;
  actionTabLabel?: string;
  financeGrade?: string;
  coachingGrade?: string;
}

export interface TabNotificationTarget {
  id: string;
  tabId: string;
  subTabPillId?: string;
  targetCardDomId: string;
  summaryLabel: string;
  count: number;
  severity: 'amber' | 'rose' | 'sky';
}

export interface WeeklyLedgerEntry {
  week: number;
  opponent: string;
  isHome: boolean;
  attendance: number;
  gateReceipts: number;
  ancillaryRev: number;
  broadcastRev: number;
  sponsorRev: number;
  municipalTaxCredit: number;
  bonusRecoupmentCredit: number;
  totalRevenue: number;
  weeklyPlayerPayroll: number;
  weeklyStaffPayroll: number;
  weeklyMaint: number;
  weeklyPerksCost: number;
  grievanceAndSponsorPenalty: number;
  luxTaxPenalty: number;
  totalExpenses: number;
  netIncome: number;
  endingCash: number;
  deadCapApplied?: number;
  ihmaForeignRev?: number;
  localMediaAndHardKnocksRev?: number;
  localRevEqualizationM?: number;
  expansionDebtAndPeExpense?: number;
  debtServiceOutflow?: number;
}

export interface IhmaMarketTerritory {
  id: string;
  country: string;
  region: string;
  tier: 1 | 2 | 3;
  bidCostM: number; // Tier 1: $6.0M, Tier 2: $4.0M, Tier 3: $3.5M
  baseAnnualCashM: number; // Tier 1: $14.0M, Tier 2: $9.0M (+25% if <= 2 licensees), Tier 3: $8.0M
  forbesBrandEquityM: number; // Tier 1: +$180M, Tier 2: +$100M, Tier 3: +$85M
  ippScoutingBoostPct: number; // Tier 3: +20% Scouting/Potential boost to 17th-Slot IPP prospect pipeline
  otherLicenseeTeamAbbrs: string[];
  licensedByUser: boolean;
  yearsRemaining: number; // 5-year renewable licenses
}

export interface IppPathwayProspect {
  id: string;
  name: string;
  originCountry: string;
  pos: Player['pos'];
  unit: Player['unit'];
  age: number;
  ovr: number;
  basePot: number;
  boostedPot: number;
  athleticTrait: string;
  promotedToActive53: boolean;
}

export type InternationalVenueId =
  | 'london_wembley'
  | 'london_tottenham'
  | 'munich_allianz'
  | 'madrid_bernabeu'
  | 'paris_stade'
  | 'mexico_azteca'
  | 'brazil_maracana'
  | 'melbourne_mcg';

export interface InternationalSeriesGameState {
  venueId: InternationalVenueId;
  city: string;
  stadiumName: string;
  country: string;
  capacity: number;
  scheduledWeek: number;
  opponentTeamId: string;
  isDesignatedHomeTeam: boolean;
  flightPlan: 'SLEEP_POD_CHARTER' | 'ECONOMY_FRIDAY';
  charterPaid: boolean;
  postTripByePlacement: 'IMMEDIATE_AFTER_FLIGHT' | 'SAVE_FOR_DECEMBER';
  hostBonusClaimed: boolean;
}

export type TrainingCampBattleRepMode =
  | '50_50_OPEN'
  | '75_25_CHALLENGER'
  | '80_20_PROTECT_VET';

export interface TrainingCampBattle {
  id: string;
  slotId: string;
  slotLabel: string;
  unit: 'OFF' | 'DEF' | 'ST';
  starterId: string;
  challengerId: string;
  repMode: TrainingCampBattleRepMode;
  resolved: boolean;
  winnerId?: string;
  outcomeSummary?: string;
}

export interface TrainingCampState {
  battles: TrainingCampBattle[];
  jointPracticePartnerTeamId: string;
  jointPracticeCompleted: boolean;
  brawlTriggered: boolean;
  brawlResolved: boolean;
  brawlResolution?: 'BACK_PLAYERS_SET_TONE' | 'CAPTAINS_BREAK_IT_UP';
  trenchPhysicalityBoostWeeksLeft: number; // +6% Trench Physicality OVR boost for Weeks 1-3
}

export interface ScheduleFlexTrackerState {
  snfFlexesUsedWeeks5To10: number; // Max 2 in Weeks 5-10, any week in Weeks 11-17
  mnfFlexesUsedWeeks12To17: number; // Any week in Weeks 12-17
  tnfFlexesUsedWeeks13To17: number; // Max 2 in Weeks 13-17 (21 days notice)
  week18Game272Assigned: boolean;
  tnfShortWeekBlockedByLobby: boolean;
  hcHotSeatTemp: number; // 0° to 100° (+15° on Flex-Out, 1.35x on losses with Shock-Jock Radio)
  flexHistoryLog: string[];
}

export type HardKnocksEditorialMode = 'PRODUCER_UNFILTERED_CUT' | 'OWNER_EDITORIAL_VETO';

export interface HardKnocksState {
  firstYearHeadCoach: boolean;
  tenYearExemptionShieldActive: boolean;
  exemptionYearsRemaining: number;
  inSeasonDivisionLastYear: boolean;
  trainingCampEditionActive: boolean;
  trainingCampStatus:
    | 'ELIGIBLE_FOR_MANDATE'
    | 'MANDATED_BY_COMMISSIONER'
    | 'VOLUNTEERED_BY_OWNER'
    | 'EXEMPT_SHIELDED';
  inSeasonFeaturedDivision: string;
  inSeasonCamerasActiveForUser: boolean;
  offseasonEditionVolunteered: boolean;
  offseasonDraftVisitLeakRiskPct: number;
  offseasonStarWalkedTriggered: boolean;
  editorialMode: HardKnocksEditorialMode;
  cultHeroPlayerId: string | null;
  cultHeroPlayerName: string | null;
  cultHeroJerseySalesBonusClaimed: boolean;
}

export type PreseasonTvOptionId =
  | 'LOCAL_OTA_AFFILIATE'
  | 'REGIONAL_CABLE_RSN'
  | 'DTC_STREAMING_OUT_OF_MARKET';

export type FlagshipRadioOptionId =
  | 'HERITAGE_50KW_FAMILY'
  | 'SYNDICATED_SHOCK_JOCK';

export type WeeklyShowHostId =
  | 'HEAD_COACH'
  | 'FRANCHISE_QB'
  | 'OWNER_AND_GM';

export interface LocalMediaRightsState {
  preseasonTvOption: PreseasonTvOptionId;
  preseasonTvNetworkName: string; // Made-up network name
  preseasonTvContractYearsLeft: number;
  outOfMarketDeregulationPassed: boolean;
  flagshipRadioOption: FlagshipRadioOptionId;
  flagshipRadioStationName: string; // Made-up station call letters & name
  inHouseMediaStudioBuilt: boolean; // $2.5M CapEx -> +$4.5M/yr digital sponsor cash & -30% scandal morale drop shield
  weeklyShowHost?: WeeklyShowHostId;
}

export type ExpansionFinancingPackageId =
  | 'EQUITY_HEAVY'
  | 'LEVERAGED_BUYOUT'
  | 'PE_PARTNER_10PCT';

export interface ExpansionExposedPlayer {
  id: string;
  player: Player;
  originTeamId: string;
  originTeamAbbr: string;
  originTeamName: string;
  originTeamColor: string;
  isCapDumpVeteran: boolean;
  absorbedBaseSalaryM: number;
  absorbedBonusAccelerationM: number; // 100% of remaining prorated signing bonus absorbed by Expansion Team
  totalExpansionCapHitM: number;
  draftedByUser: boolean;
  pulledBackByTeam: boolean;
  sideDealOfferId?: string;
}

export interface ExpansionSideDealOffer {
  id: string;
  originTeamId: string;
  originTeamAbbr: string;
  originTeamName: string;
  originTeamColor: string;
  exposedPlayerId: string;
  exposedPlayerName: string;
  exposedPlayerPos: Player['pos'];
  exposedPlayerOvr: number;
  exposedPlayerAge: number;
  totalCapHitAbsorbedM: number;
  bonusDeadCapClearedForOriginM: number;
  inducementPickRound: 4 | 5;
  inducementPickYear: number;
  gmQuote: string;
  accepted: boolean;
}

export interface ExpansionDraftModeState {
  active: boolean;
  isExpansionFranchiseCareer: boolean;
  currentStep: 1 | 2 | 3 | 4;
  completed: boolean;
  presetId: string;
  customCity: string;
  customName: string;
  customAbbr: string;
  customColor: string;
  customMarket: MarketSize;
  customConf: 'AGC' | 'NGC' | 'NFU';
  customDiv: string;
  customStadiumName: string;
  customRoofType: 'Open-Air' | 'Fixed Dome' | 'Retractable Roof';
  sisterTeamId: string;
  sisterTeamCity: string;
  sisterTeamName: string;
  sisterTeamAbbr: string;
  sisterTeamColor: string;
  sisterTeamConf: 'AGC' | 'NGC' | 'NFU';
  sisterTeamDiv: string;
  financingPackage: ExpansionFinancingPackageId;
  annualDebtServiceM: number; // $45M/yr (Equity Heavy), $140M/yr (LBO), or $0M/yr (PE Partner)
  peProfitSharePct: number; // 10% for PE Partner Co-Bid, 0% otherwise
  gmName: string;
  gmRating: number;
  hiredStaffRoles: Record<string, boolean>;
  exposedPool: ExpansionExposedPlayer[];
  teamDraftedCounts: Record<string, number>;
  teamPulledBackPlayerIds: Record<string, string>;
  sideDealOffers: ExpansionSideDealOffer[];
  coinTossCall: 'HEADS' | 'TAILS' | null;
  coinTossResult: 'HEADS' | 'TAILS' | null;
  coinTossWon: boolean | null;
}

export interface DraftProspect {
  id: string;
  rank: number;
  name: string;
  pos: Player['pos'];
  college: string;
  age: number;
  ovr: number;
  pot: number;
  archetype: PlayerPersonalityArchetype;
  fortyYardDash: number;
  footballIq: number;
  medicalGrade: 'Clean (A)' | 'Minor History (B)' | 'Red Flag Knee/Back (D)';
  projectedRound: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  // System Update 4.8: Living World Bio & Generational Bloodline Prospect Metadata
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  isBloodRelativeLegacy?: boolean;
  bloodlineRelation?: 'Son' | 'Nephew' | 'Younger Brother';
  bloodlineLegendName?: string;
  bloodlineLegendTeamAbbr?: string;
  // System Update 5.2: GM High-Conviction Sleeper 100% Unmask & Target Tracking
  isFullyScouted?: boolean;
  ownerTargetedProspect?: boolean;
  schemeFitBonusPct?: number;
}

// System Update 1.8: Offseason Coaching Carousel Poaching Event & Resolution JC-2A
export interface CoachingCarouselPoachEvent {
  id: string;
  targetStaffId: StaffRoleId;
  targetStaffName: string;
  targetStaffCurrentRole: string;
  targetStaffRating: number;
  targetStaffSalaryM: number;
  suitorTeamId: string;
  suitorTeamName: string;
  suitorTeamAbbr: string;
  poachingTeamAbbr?: string;
  poachingTeamName?: string;
  poachingOfferSalaryM?: number;
  offeredRoleTitle: 'Head Coach' | 'Offensive Coordinator' | 'Defensive Coordinator' | 'General Manager';
  offeredSalaryM: number;
  isResolutionJc2aEligible: boolean; // True if minority Coordinator/Exec hired as rival HC/GM -> awards 2 Special 3rd-Round Comp Picks
  internalReplacementId: StaffRoleId;
  internalReplacementName: string;
  internalReplacementCurrentRole: string;
  manuallyTriggered?: boolean;
  resolved: boolean;
  resolutionOutcome?: string;
}

// System Update 1.8 & 5.5: Universal 20-Archetype Click-Anyone Owner RPG Dialogue Engine
export type RpgNpcEntityType =
  | 'PLAYER'
  | 'STAFF'
  | 'RIVAL_OWNER'
  | 'RIVAL_STAFF'
  | 'RIVAL_PLAYER'
  | 'MEDIA_PERSONALITY'
  | 'SUPER_AGENT'
  | 'COUNCIL_MAYOR'
  | 'COMMISSIONER'
  | 'SPONSOR_CEO';

// System Patch 4.2 & Update 5.5: Strict Context-Locked & Role-Scoped RPG Topic Routing IDs
export type RpgTopicId =
  | 'MAYOR_STADIUM_LEASE_AND_BONDS'
  | 'CEO_STADIUM_NAMING_RIGHTS'
  | 'CEO_PRACTICE_FACILITY_UPGRADE'
  | 'CEO_DEBT_AND_CREDIT_REFINANCE'
  | 'HC_CHAMPIONSHIP_VICTORY_LAP'
  | 'HC_OFFSEASON_SCHEME_AND_STAFF_CAROUSEL'
  | 'HC_POST_LOSS_OR_GAMEPLAN'
  | 'HC_ALIGNMENT_AND_SCHEME_PACT'
  | 'POSITION_COACH_UNIT_DEVELOPMENT'
  | 'COORDINATOR_SCHEME_AND_UNIT'
  | 'SPECIALIST_ANALYTICS_MEDICAL_SC'
  | 'GM_DRAFT_PROSPECT_PITCH'
  | 'GM_FREE_AGENCY_CAP_FLOOR'
  | 'GM_CBA_FLOOR_COMPLIANCE'
  | 'GM_FRANCHISE_TAG_DECISION'
  | 'GM_HIGH_CONVICTION_SLEEPER'
  | 'PLAYER_EXTENSION_OR_ROLE'
  | 'PLAYER_PROMISE_AND_ROLE_RESOLUTION'
  | 'PLAYER_PR_CRISIS_CURFEW'
  | 'PLAYER_STAR_FRANCHISE_CORNERSTONE'
  | 'PLAYER_HIGH_CAP_BENCH_CASUALTY'
  | 'PLAYER_HUNGRY_BACKUP_DEVELOPER'
  | 'PLAYER_PRACTICE_SQUAD_PROSPECT'
  | 'MEDIA_PERSONALITY_PRESS_ROOM'
  | 'COMMISSIONER_LEAGUE_AGENDA'
  | 'COMMISSIONER_OWNERS_SUMMIT'
  | 'RIVAL_OWNER_BOARDROOM_VOTE'
  | 'RIVAL_OWNER_DIPLOMACY_VENDETTA'
  | 'RIVAL_STAFF_TRADE_AND_POACH'
  | 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE'
  | 'SUPER_AGENT_AGENCY_SUMMIT'
  | 'BOARDROOM_RESOLUTION_WHIP'
  | 'FREE_AGENT_STAFF_JOB_INTERVIEW'
  | 'FREE_AGENT_PLAYER_RECRUITMENT'
  | 'ANALYTICS_MOVE_ON_BRIEFING'
  | 'ANALYTICS_TARGET_UPGRADE_BRIEFING';

export interface MediaPersonalityProfile {
  id: string;
  name: string;
  outletName: string;
  mediaRole:
    | 'National TV Broadcaster'
    | 'Newspaper Beat Columnist'
    | 'Shock-Jock Radio Host'
    | 'Former NFU Player Analyst';
  editorialStance: 'Insider Ally' | 'Hostile Critic' | 'Fair Analyst';
  audienceReachLabel: string;
  baseRelationship: number; // 0 to 100
  signatureCatchphrase: string;
  formerTeamAbbr?: string;
  formerPos?: string;
  almaMaterCollege?: string;
}

export type RpgMeetingSourceKind =
  | 'ASSISTANT_QUEUE'
  | 'WEEKLY_SUMMIT'
  | 'INBOX'
  | 'SUITE_HOLDIN'
  | 'SUITE_TURF_WAR'
  | 'MEDIA_INTERVIEW'
  | 'STAFF_POACH'
  | 'ROSTER_ALERT'
  | 'ADHOC';

export interface RpgMeetingContext {
  sourceKind: RpgMeetingSourceKind;
  sourceId?: string;
  sourceAlertId?: string;
  sourceInboxId?: string;
  summitCard?: 'FOOTBALL_OPS' | 'BUSINESS_OPS';
  headline?: string;
  summary?: string;
  financialAskM?: number;
  secondaryCashDeltaM?: number;
  targetUnitOrPlayer?: string;
  partyAName?: string;
  partyAPitch?: string;
  partyBName?: string;
  partyBPitch?: string;
  turfScenarioId?: string;
  mediaOutlet?: string;
  mediaTopic?: string;
  poachAlertId?: string;
  suitorTeamName?: string;
  offeredRoleTitle?: string;
  offeredSalaryM?: number;
}

export interface RpgNpcTarget {
  entityType: RpgNpcEntityType;
  entityId: string;
  forcedTopicId?: RpgTopicId;
  contextPayload?: Record<string, string | number | boolean | undefined>;
  udfaCandidate?: UdfaHiddenDevCandidate;
  sourceAlertId?: string;
  meetingContext?: RpgMeetingContext;
}

export type PlayoffFinishTier =
  | 'MISSED_PLAYOFFS'
  | 'WILD_CARD'
  | 'DIVISIONAL'
  | 'CONFERENCE_FINAL'
  | 'GRIDIRON_BOWL_RUNNER_UP'
  | 'GRIDIRON_BOWL_CHAMPION';

export interface LastSeasonSummary {
  year: number;
  record: string;
  playoffFinish: PlayoffFinishTier;
  championshipOpponent: string;
  finalScore: string;
  mvpName: string;
}

export interface PhaseAwareMediaStory {
  id: string;
  category: string;
  outlet: string;
  headline: string;
  subhead: string;
  body: string;
  tag: string;
  phaseLock: string;
  isAiGenerated?: boolean;
}

export interface RpgConversationEntry {
  id: string;
  timestampLabel: string;
  speaker: 'NPC' | 'OWNER';
  text: string;
  effectBadge?: string;
}

// System Update 1.8: Corporate Naming Rights & Jersey Patch Portfolio
export type NamingRightsSectorId =
  | 'HEALTHCARE'
  | 'FINANCIAL'
  | 'TECH_TELECOM'
  | 'AIRLINES'
  | 'CRYPTO_FINTECH'
  | 'REGIONAL_GROCERY';

export interface NamingRightsOffer {
  id: string;
  assetType: 'STADIUM_MARQUEE' | 'TRAINING_PRACTICE_PATCH' | 'GAMEDAY_JERSEY_PATCH';
  companyName: string;
  brandPrefix: string; // e.g., "Aegis Health Field" or "NovaCoin Crypto Arena"
  patchMonogram: string; // e.g., "AEG", "NVC", "VGD" for 3x3 Jersey Chest Patch preview
  patchColorHex: string;
  ceoName: string;
  ceoArchetype: string;
  ceoRelationship: number; // -100 to +100
  sector: NamingRightsSectorId;
  annualCashM: number; // $18M-$48M/yr Stadium, $6M-$12M/yr Practice Patch, $22M-$38M/yr Game-Day Patch
  totalYears: number;
  yearsRemaining: number;
  annualBankruptcyRiskPct: number; // 15% for High-Risk Crypto/Fintech, 0-2% for blue-chip sectors
  forbesBrandEquityBonusM: number;
  puristFanMoraleDelta: number; // -6% one-time Purist Fan Morale trade-off on Game-Day Jersey Patch
  tagline: string;
}

export interface NamingRightsPortfolioState {
  activeStadiumDeal: NamingRightsOffer | null;
  activeTrainingPatchDeal: NamingRightsOffer | null;
  activeGameDayPatchDeal: NamingRightsOffer | null;
  gameDayJerseyPatchLegalized: boolean; // Unlocked via 24-Vote Boardroom Resolution
  availableOffers: NamingRightsOffer[];
  cryptoDefaultCount: number;
}

// System Update 4.7: Living Multi-Year Sponsorship Contracts (Countdown, ROI, Escalators, Buyout & Clawback)
export type SponsorContractSlotId = 'marquee' | 'trainingCenter' | 'jerseyPatch';

export interface ActiveSponsorContract {
  slot: SponsorContractSlotId;
  offerId: string;
  sponsorName: string;
  venueOrAssetTitle: string;
  sector: NamingRightsSectorId;
  baseAnnualCashM: number;
  currentAnnualCashM: number;
  yearsRemaining: number;
  totalTermYears: number;
  yearsCompleted: number;
  signedSeasonYear: number;
  playoffEscalatorApplied: boolean;
  championshipEscalatorApplied: boolean;
  fanPulseEscalatorApplied: boolean;
  clawbackPenaltyActive: boolean;
  breachWarningActive: boolean;
  breachWarningDismissed?: boolean;
  forbesBrandEquityBonusM?: number;
  annualBankruptcyRiskPct?: number;
  ceoName: string;
  patchMonogram: string;
  patchColorHex: string;
}

export interface ActiveSponsorContractsState {
  marquee: ActiveSponsorContract | null;
  trainingCenter: ActiveSponsorContract | null;
  jerseyPatch: ActiveSponsorContract | null;
}

// System Update 4.7: Cloud Auth & Global Owner/GM Leaderboard
export interface CloudUserProfile {
  id: string;
  authUserId?: string;
  handle: string;
  email: string;
  provider: 'google' | 'apple' | 'discord' | 'email';
  avatarInitials: string;
  connectedToSupabase: boolean;
  lastSyncedAt: string | null;
  // Commercial Launch v7.0.0: Live Supabase `mogul_profiles.is_premium_unlocked` sync
  isPremiumUnlocked?: boolean;
  premiumUnlockedAt?: string | null;
}

export interface GlobalLeaderboardEntry {
  id: string;
  handle: string;
  teamAbbr: string;
  teamName: string;
  teamColor: string;
  rings: number;
  wins: number;
  losses: number;
  ties: number;
  seasonsPlayed: number;
  playoffAppearances: number;
  avgDraftGrade: string;
  avgDraftScore: number;
  franchiseValueB: number;
  mogulScore: number;
  currentSeasonDiff: number;
  currentSeasonProfitM: number;
  fanPulse: number;
  mvpsWon: number;
  execOfYearWon: number;
  allUnionSelections: number;
  isCurrentUser?: boolean;
}

// ============================================================================
// SYSTEM UPDATE 2.0: JOINT HC/GM DOSSIER, 5-WAY APPROVAL, MON-FRI PREP PLANNER,
// FORMATION SUB-PACKAGES, GAMECAST LIVE, PODIUM DELEGATION & CAREER START MODE
// ============================================================================

export type CareerStartModeId = 'FEBRUARY_ARCHITECT' | 'AUGUST_FIELD_GENERAL';

export type CoachCareerSkillId =
  | 'FILM_STUDY_GURU'
  | 'BUMP_AND_RUN_SPECIALIST'
  | 'RED_ZONE_ARCHITECT'
  | 'CAP_ROSTER_WHISPERER'
  | 'MEDIA_SAVANT';

export interface CoachCareerSkillTrack {
  skillId: CoachCareerSkillId;
  label: string;
  holderRole: 'HC' | 'OC' | 'DC' | 'GM';
  tier: number; // 1 to 5
  xp: number; // 0 to 100
  effectSummary: string;
}

export interface FiveWayApprovalState {
  ownerTrust: number; // 0-100
  lockerRoomApproval: number; // 0-100
  coachingStaffApproval: number; // 0-100
  mediaApproval: number; // 0-100
  fanPulse: number; // 0-100
}

export type WeeklyPrepDayId = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';

export type PracticeDrillId =
  | 'FILM_STUDY'
  | 'PASS_SKELETON_7ON7'
  | 'BUMP_AND_RUN_PRESS'
  | 'FULL_PADS_TRENCH'
  | 'BLITZ_PICKUP_3RD_DOWN'
  | 'RED_ZONE_WALKTHROUGH';

export type OffensiveSubPackageId =
  | '11_PERSONNEL_BASE'
  | '12_PERSONNEL_HEAVY_PA'
  | '3RD_DOWN_SCAT_BLITZ_PICKUP'
  | 'GOAL_LINE_JUMBO';

export type DefensiveSubPackageId =
  | 'BASE_43_34_RUN_FRONT'
  | 'NICKEL_5DB_SLOT'
  | 'DIME_NASCAR_4EDGE'
  | 'GOAL_LINE_HEAVY';

export interface FormationSubPackagesState {
  activeOffensePackage: OffensiveSubPackageId;
  activeDefensePackage: DefensiveSubPackageId;
  offenseSnapShares: Record<OffensiveSubPackageId, number>;
  defenseSnapShares: Record<DefensiveSubPackageId, number>;
  autoSubFatigueThresholdPct: number; // 65 to 85
}

export type SidelineTacticalReactionId =
  | 'BUMP_AND_RUN_PRESS'
  | 'DIAL_3RD_DOWN_BLITZ'
  | 'ROTATE_FRESH_DL'
  | 'SLOW_TEMPO_CHEW_CLOCK';

export type PodiumSpeakerId = 'OWNER' | 'CEO' | 'PRESIDENT' | 'GM' | 'HC';

export type CSuiteArchetype =
  | 'Wall Street Rainmaker'
  | 'Civic & Stadium MasterBuilder'
  | 'Football-First Cap Strategist'
  | 'Cost-Cutting Hatchet Man';

export interface CSuiteExecutive {
  id: 'ceo' | 'team_president';
  roleTitle: 'Chief Executive Officer (CEO)' | 'Team President';
  name: string;
  age: number;
  archetype: CSuiteArchetype;
  salaryM: number; // Paid from Owner Liquid Cash (exempt from Player Salary Cap)
  yearsRemaining: number;
  goldenParachuteBuyoutM: number; // $8M-$18M guaranteed buyout if fired under contract
  ownerRelationship: number; // -100 to +100
  trust: number; // 0 to 100
  // CEO primary attributes (1-100)
  capitalMarketsRating: number; // Boosts Forbes Valuation multiplier +0.2x to +0.8x & lowers Stadium Bond interest
  boardroomInfluence: number; // Grants +1 to +2 bonus vote weight on 24-Vote Boardroom Resolutions & IHMA bids
  escrowDiscipline: number; // Optimizes cash flow & signing bonus escrow management
  // Team President primary attributes (1-100)
  corporatePartnerships: number; // Increases Naming Rights, Training Facility & Jersey Patch offers by +15% to +25%
  civicLobbying: number; // Boosts 7-Seat City Council & Mayor Approval by +10% to +20%
  venueOperations: number; // Slows Stadium Condition decay by 30% & reduces CapEx upgrade costs by 15%
  // System Update 4.8: Living World Bio
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  isBloodRelativeLegacy?: boolean;
  // Patch 6.3.9: Explicit vacant-seat flag so empty chairs render hiring cards with zero fake stats
  isVacant?: boolean;
}

export type CSuiteAgendaTaskId =
  | 'LOBBY_CITY_HALL'
  | 'PITCH_NAMING_SUITES'
  | 'AUDIT_TURF_CONCOURSE'
  | 'WORK_COMMITTEE_PHONES'
  | 'COORDINATE_CAP_ESCROW';

export interface CSuiteTurfWarEvent {
  id: string;
  week: number;
  type: 'ESCROW_SIGNING_CLASH' | 'MEGA_CONCERT_TURF_CLASH';
  title: string;
  cSuiteSideLabel: string;
  footballOpsSideLabel: string;
  description: string;
  resolved: boolean;
  resolution?: 'SIDE_CSUITE' | 'SIDE_FOOTBALL_OPS' | 'BROKER_COMPROMISE';
  outcomeSummary?: string;
}

export interface CSuitePoachOfferEvent {
  id: string;
  week: number;
  targetRole: 'ceo' | 'team_president';
  executiveName: string;
  suitorName: string;
  offeredSalaryM: number;
  resolved: boolean;
}

export interface CSuiteState {
  ceo: CSuiteExecutive;
  president: CSuiteExecutive;
  candidatePool: CSuiteExecutive[];
  corporateToFootballAlignment: number; // 0 to 100%
  weeklyBusinessAgenda: Record<WeeklyPrepDayId, CSuiteAgendaTaskId>;
  activeTurfWar: CSuiteTurfWarEvent | null;
  activePoachOffer: CSuitePoachOfferEvent | null;
  megaConcertTurfInjuryPenaltyActive: boolean;
  podiumSponsorShieldActive: boolean;
}

export type PressConferenceMoodId =
  | 'CALM_FOCUSED'
  | 'HAPPY_ENTHUSIASTIC'
  | 'DISAPPOINTED_ACCOUNTABLE'
  | 'FIERY_CHALLENGE'
  | 'PROTECTIVE_SHIELD'
  | 'DEFIANT_ATTACK';

export interface PlayerMediaInterviewRequest {
  id: string;
  week: number;
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  archetype: PlayerPersonalityArchetype;
  egoVolatility: number;
  outletName: string;
  topicHeadline: string;
  quotePreview: string;
  resolved: boolean;
  decision?: 'APPROVE_UNFILTERED' | 'APPROVE_PR_HANDLER' | 'DECLINE_BLACKOUT';
  outcomeSummary?: string;
}

export interface WeeklyPressConferenceState {
  week: number;
  speaker: PodiumSpeakerId;
  mood: PressConferenceMoodId;
  questionPrompt: string;
  completedThisWeek: boolean;
  lastTranscriptSummary: string;
}

export interface LeagueState {
  schemaVersion?: string; // e.g., "7.0.0"
  ownerLegacyScore?: number;
  lastSavedAtIso?: string;
  seasonYear: number;
  // Commercial Launch v7.0.0: 50-Season Dynasty Arc & Endless Sandbox Mode
  dynastySeasonNumber?: number; // 1 through 50 (or 51+ in Endless Mode)
  endlessModeEnabled?: boolean;
  dynasty50FinaleShown?: boolean;
  activeFlags?: {
    godMode?: boolean;
    [key: string]: boolean | undefined;
  };
  phase: 'Regular Season' | 'Playoffs' | 'Offseason';
  week: number;
  playoffRound?: number; // Patch 6.5.8 canonical 1-indexed playoff round: 1=Wild Card, 2=Divisional, 3=Conf. Champ, 4=Gridiron Bowl, 5=Offseason/Crowned
  seasonLength: number;
  userTeamId: string;
  liquidCash: number;
  salaryCap: number;
  salaryFloor: number;
  deadCapThisYear: number;
  deadCapNextYear: number; // Post-June 1 deferred dead cap acceleration
  capCreditsThisYear: number; // Credited from unpaid 6-game PED/Betting suspensions or Article 4 recoupments
  // System Update 1.4: CBA Article 13 LTBE Carryover Credits & NLTBE Earned Cap Charges for Next Year
  ltbeNextYearCarryoverCreditM: number;
  nltbeNextYearCapChargeM: number;
  activeIncentiveDilemma: IncentiveDilemmaEvent | null;
  faRecruitingBonusPts: number; // Boosted when paying NLTBE incentives early in good faith
  nflpaReportCardBonusPts: number; // Boosted when helping players hit NLTBE incentives
  superBowlBid: SuperBowlBidState;
  honorsAwardedThisSeason: boolean;
  // System Update 1.5: IHMA 22-Country Global Markets, 8-City International Series & August Training Camp
  ihmaMarkets: IhmaMarketTerritory[];
  ippProspect: IppPathwayProspect;
  internationalGame: InternationalSeriesGameState;
  trainingCamp: TrainingCampState;
  // System Update 1.6: Prime-Time Schedule Flexing, 3-Edition Hard Knocks & Local Preseason/Radio Media Rights
  flexTracker: ScheduleFlexTrackerState;
  hardKnocks: HardKnocksState;
  localMedia: LocalMediaRightsState;
  // System Update 1.7: 33rd & 34th Expansion Draft Mode & 250-Player Custom Draft Class
  expansionMode: ExpansionDraftModeState;
  customDraftClass: DraftProspect[];
  // System Update 1.8: 31-Man Bears Staff Carousel, Click-Anyone Owner RPG & Naming Rights Portfolio
  walkAroundTokensRemaining: number; // 3 tokens per week to initiate proactive RPG meetings
  activeRpgTarget: RpgNpcTarget | null;
  rpgConversationLogs: Record<string, RpgConversationEntry[]>;
  activeCoachingPoachEvent: CoachingCarouselPoachEvent | null;
  coachingPoachPending?: boolean;
  coachingPoachRotationIndex?: number;
  // Patch 6.3.9: Full 6-Tier Underlying Staff Upward Mobility & 32-Team Poaching Carousel (Tiers 3-6 + Asst GM)
  underlyingStaffCarouselAlerts?: UnderlyingStaffPoachAlert[];
  underlyingStaffPoachRotationIndex?: number;
  // Patch 6.5.6: 32-Team League-Wide Poaching Wire hijacks, Geographical Division Realignment & 3-Booth Media Network
  hijackedPoachingWireIds?: string[];
  divisionRealignmentHistory?: DivisionRealignmentRecord[];
  mediaBroadcastBoothsState?: MediaBroadcastBoothsState;
  namingRights: NamingRightsPortfolioState;
  activeSponsorContracts?: ActiveSponsorContractsState;
  // System Update 2.0: 5-Way Approval, Coach Career Skills, Mon-Fri Prep Schedule, Formation Sub-Packages, Podium & Media Interviews
  careerStartMode?: CareerStartModeId;
  fiveWayApproval?: FiveWayApprovalState;
  coachCareerSkills?: CoachCareerSkillTrack[];
  weeklyPrepSchedule?: Record<WeeklyPrepDayId, PracticeDrillId>;
  formationSubPackages?: FormationSubPackagesState;
  activeSidelineReaction?: SidelineTacticalReactionId | null;
  playerMediaRequests?: PlayerMediaInterviewRequest[];
  pressConference?: WeeklyPressConferenceState;
  // System Update 2.1: Front Office C-Suite Expansion (CEO & Team President), Corporate Dossier, Mon-Fri Business Agenda & Turf Wars
  cSuite?: CSuiteState;
  // System Update 2.2: 4-Path New Stadium Construction Console (PSLs, Referendums, Overruns) & 24-City Hungry Markets Relocation/Expansion Database
  stadiumMasterPlan?: StadiumMasterPlanState;
  hungryMarkets?: HungryMarketCandidate[];
  // System Update 2.3: Owner RPG Promise & Grudge Memory Ledger, Audio Mute & Multi-Season Rollover Checklist
  ownerPromisesLedger?: OwnerPromiseOrGrudgeEntry[];
  ownerCredibilityScore?: number; // 0 to 100
  soundMuted?: boolean;
  seasonRolloverChecklist?: SeasonRolloverChecklistState | null;
  // System Update 2.5: Capitalism II Credit Rating & 4-Lender Loan Desk, Margin Calls, Art Modell 1995 Relocation Bailout & Forced Sale Game Over
  creditDesk?: CapitalismCreditDeskState;
  // System Update 2.6: Comprehensive League Settings & Customization Tab
  leagueSettings?: LeagueSettingsAndCustomizationState;
  // System Update 2.7: Hoisted Offseason Top-30 Pre-Draft Visit Tracker
  top30VisitedProspectIds?: Record<string, boolean>;
  // Patch 2.7.1: Expiring Contracts / Franchise Tag Pool, Franchise History Ledger, Dead Cap Ledger & Offseason Stage
  expiringContractsPool?: ExpiringContractPlayer[];
  franchiseTagUsedThisOffseason?: boolean;
  franchiseTaggedPlayerName?: string | null;
  franchiseHistory?: FranchiseHistorySeasonSummary[];
  deadCapLedgerBreakdown?: DeadCapLedgerItem[];
  // QA System Upgrade 2.7.3: Automated E2E UI & Feature Smoke Test Audit Telemetry
  lastUiFeatureAudit?: UiFeatureAuditReport;
  // System Patch 4.2.5: Tracks the stage/week key last viewed in News so the News badge auto-clears
  newsFeedReadStageKey?: string;
  // System Patch 4.4.2: Tracks 89% CBA floor acknowledgment for the current stage & manually dismissed notification banners
  cbaFloorAcknowledgedStageKey?: string | null;
  dismissedNotificationBannerKeys?: Record<string, boolean>;
  // v7.7.6: Bye Week Focus & Post-Bye "State of the Team" Readiness State
  byeWeekState?: {
    selectedFocus: 'EXTRA_RECOVERY' | 'SELF_SCOUT_PREP' | 'LOCKER_ROOM_RESET';
    postByeTacticalBoostWeek?: number | null;
    postByeTacticalBoostSeasonYear?: number | null;
    postByeTacticalBoostPct?: number;
    stateOfTeamEmailSentSeasonYears?: number[];
  };
  // v7.7.6: Persisted flag so the New-Franchise Mayor's Welcome Memorandum triggers strictly once
  hasSignedFranchiseDeed?: boolean;
  // System Update 4.3: The True Owner RPG Engine — Binding Owner Mandates & Weekly Executive Summit
  ownerMandates?: OwnerMandatesState;
  executiveSummit?: WeeklyExecutiveSummitState;
  // System Update 4.4: Annual NFU Owners Meetings & Commissioner's Legislative Summit (Palm Beach Resort)
  annualOwnersMeetings?: AnnualOwnersMeetingsState;
  // System Update 4.6: Retired Jersey Numbers & Ring of Honor Archive
  retiredJerseys?: RetiredJerseyNumberRecord[];
  // System Update 2.8: 5-Game Thanksgiving & Christmas Streaming Gauntlet, Halftime Mega-Concerts, Mini-Bye & Black Friday Blackout Uniform
  holidayGauntlet?: HolidayBroadcastGauntletState;
  // System Update 2.9: Practice Facility & HQ Campus Management ("The Star" 20k Mini-Stadium, Bowl/Shrine Events, Country Club vs Bunker & 5 NFLPA Sub-Rooms)
  practiceFacility?: PracticeFacilityCampusState;
  // System Update 3.0: Owner's Luxury Box Matchday VIP Guest Hosting Log
  luxuryBoxHostLog?: {
    id: string;
    seasonYear: number;
    week: number;
    guestName: string;
    guestRole: string;
    effectSummary: string;
  }[];
  // System Update 3.1: Owner RPG Character Creator, Backstory Archetype & Inaugural Podium Promise
  ownerProfile?: OwnerProfileConfig;
  // System Update 3.3: Visual Drag-and-Drop Depth Chart Formation Package, Cross-Training & 16+1 Practice Squad
  activeDepthFormationPackage?: DepthFormationPackageId;
  crossTrainingTracker?: Record<string, CrossTrainingProgressRecord>;
  practiceSquad?: Player[];
  // System Update 3.7: Tactile Depth Chart Padlocks, Undo Stack, Unit Chemistry Tenure & Two-Way Ironman
  lockedDepthChartSlots?: Record<string, boolean>;
  depthChartSwapHistory?: DepthChartSwapHistoryEntry[];
  lastSundayDepthChart?: DepthChartSlot[];
  depthStarterTenureWeeks?: Record<string, number>;
  twoWayGadgetAssignments?: Record<string, TwoWayGadgetAssignment>;
  depthChartAuthorityMode?: 'OWNER_GM_MANUAL' | 'HC_DELEGATED_AUTO';
  staffHiringAuthorityMode?: 'OWNER_MANUAL' | 'DELEGATED_GM_HC';
  // System Update 3.8: Executive Assistant & Chief of Staff Engine
  executiveAssistant?: ExecutiveAssistantProfile;
  // System Patch 4.2 & 4.6.1: Persistent Season Outcome Memory & Reigning Championship Parade Single-Trigger State
  isReigningChampion?: boolean;
  lastSeasonSummary?: LastSeasonSummary | null;
  championshipParadeClaimedYear?: number | null;
  victoryParadeHosted?: boolean;
  paradeCompletedForSeason?: number | null;
  isReigningChampionBannerVisible?: boolean;
  // System Update 3.4: 32-Team Procedural Universe Engine (Zero Cloned Rosters/Staffs)
  universeGenerationMode?: UniverseGenerationMode;
  universeSeed?: string;
  uniqueNamedEntitiesCount?: number;
  allTeamsLeagueRosters?: Record<string, TeamFullOrganization>;
  proceduralFreeAgentPool?: Player[];
  // System Update 3.6: 6-Stage Offseason War Room Interactive Tracking
  offseasonScoutingHoursRemaining?: number;
  offseasonTapeScoutedIds?: Record<string, boolean>;
  offseasonDraftState?: {
    currentOverallPick: number;
    currentRound: number;
    draftCompleted: boolean;
    userDraftedRookies: {
      pickNo: number;
      round: number;
      prospect: DraftProspect;
    }[];
    recentPicksLog: {
      pickNo: number;
      round: number;
      teamAbbr: string;
      playerName: string;
      pos: string;
      college: string;
      ovr: number;
    }[];
    udfaBlitzCompleted: boolean;
  };
  ringOfHonorInductees?: {
    playerId: string;
    name: string;
    pos: string;
    jerseyNumber: number;
    seasonYear: number;
    ovr: number;
  }[];
  offseasonRetiredDecisions?: Record<
    string,
    'RETURNED_ONE_MORE_RUN' | 'RETIRED_RING_OF_HONOR' | 'RETIRED_DECLINED' | 'CONVERTED_TO_COACH'
  >;
  offseasonQualifyingFaSignedCount?: number;
  offseasonQualifyingFaLostCount?: number;
  // System Update 4.1: End-of-Season Awards, Black Monday Wire, 350+ Staff FA Market, Dev Lab & FA Frenzy
  endOfSeasonAwards?: EndOfSeasonAwardsCeremonyState;
  blackMondayWire?: BlackMondayTurnoverWireState;
  // System Update 6.2: Universal 32-Team Live Transaction Bus & Synced League Wire Feed
  leagueTransactionsLedger?: LeagueTransactionRecord[];
  newsFeed?: LeagueWireStoryItem[];
  staffMarketplace?: StaffMarketplaceState;
  offseasonDevLab?: OffseasonDevLabState;
  freeAgentFrenzy?: FreeAgentFrenzyState;
  pendingDraftTradeUpOffers?: DraftTradeUpOffer[];
  postDraftUdfaFrenzyPool?: UdfaHiddenDevCandidate[];
  // System Update 4.8: College Hoops 2K8-Style Living World Entity Registry
  worldEntityRegistry?: WorldEntityRegistryState;
  // v7.3.0 Book VII: The World Ripple & Momentum Ledger (rolling 5-item delta log, zero save bloat)
  worldRippleLedger?: WorldRippleLedgerState;
  // v7.6.4: 6-game rolling cooldown of fired Matchday VIP Suite scenario IDs (max 6 strings)
  recentVipSuiteIds?: string[];
  // v7.6.5: 6-week rolling cooldown of emitted League News / Radio / Insider template IDs (max 48 strings)
  recentNewsTemplateIds?: string[];
  // v7.6.6: 6-week rolling cooldown of emitted Dashboard Fan Pulse social post template IDs (max 18 strings)
  recentSocialPostTemplateIds?: string[];
  // v7.4.3: Rare Multi-Season Civic Disruption / Force Majeure event (0 KB when null)
  civicDisruption?: CivicDisruptionEvent | null;
  fanMorale: number;
  commishApproval: number;
  lockerRoomChemistry: number;
  ownerPerks: OwnerPerksBudget;
  activeClash: LockerRoomClash | null;
  activeScandal: MediaScandalEvent | null;
  grievances: NflpaGrievance[];
  practiceXpPenaltyWeeks: number; // From losing an OTA / Excessive Fine NFLPA grievance
  sponsorBoycottPenaltyM: number; // From backing a Tier 3 conduct scandal player
  bonusRecoupmentThisWeekM: number; // From CBA Article 4 Signing Bonus Recoupment
  waiverWire: WaiverWirePlayer[]; // 24-Hour Waiver Wire & Cleared Street Free Agents / Practice Squad pool
  compPickFormulaNeutralWins: number; // Count of waiver claims / street FA signings that do NOT cancel Phase 4 Appendix V Comp Picks
  gamePlan: {
    offensivePlan: OffensiveGamePlanId;
    defensivePlan: DefensiveGamePlanId;
    practiceIntensity: 'Light Walkthrough' | 'Balanced Pro' | 'Full-Pads Grind';
  };
  practiceReps: {
    OFF: PracticeRepMode;
    DEF: PracticeRepMode;
    ST: PracticeRepMode;
  };
  depthChart: DepthChartSlot[];
  draftPicks: DraftPickAsset[];
  cityHall: {
    mayorName: string;
    mayorApproval: number;
    politicalCapital?: number;
    council: CityCouncilMember[];
    proposals: MunicipalProposal[];
    taxAbatementActive: boolean;
    transitGrantActive: boolean;
    hotelCoFundAvailable: boolean;
    entertainmentDistrictActive?: boolean;
    relocationThreatActive: boolean;
    localMedianIncomeK?: number;
    priceElasticityMult?: number;
  };
  rules: {
    broadcastBonusPerWeek: number;
    suiteRevShareTax: boolean;
    luxuryTaxApron: boolean;
    uncappedYear?: boolean;
    supermajorityThreshold?: number; // Default 24 of 32 (or 26 of 34); adjustable 17-28 in Commissioner Mode
    tradeDeadlineWeek?: number; // Default Week 9; adjustable Week 6-14 in Commissioner Mode
    // System Update 4.4 + Patch 4.4.3: Ratified Annual NFU Owners Meetings Legislative Effects
    regularSeasonGames?: number; // Default 17; expands to 18 when 18-Game Expansion passes
    totalRegularSeasonWeeks?: number; // Default 18; expands to 20 (18 games + 2 byes) when 18-Game Expansion passes
    byeWeeksPerTeam?: number; // Default 1; expands to 2 when 18-Game Expansion passes
    activeRosterLimit?: number; // Default 53; expands to 55 when 18-Game Expansion passes
    schedule18GamesRatified?: boolean; // +$22.0M/yr Bucket 1 TV, +$14.0M Salary Cap, 18 Games, 55-Man Roster
    bucket1TvBoostAnnualM?: number; // Cumulative Bucket 1 National TV annual boost from ratified Owners Meetings rules
    cbaFloorPct?: number; // Default 0.89 (89%); lowers to 0.82 (82%) if CBA Option A passes
    softLuxuryCapApronM?: number; // Default 0; +$20.0M soft cap apron w/ 100% Luxury Tax if CBA Option B passes
    peMaxStakePct?: number; // Default 10%; doubles to 20% when Private Equity Deregulation passes
    deregulatedPeStakeSoldPct?: number; // Tracks extra 0..10% sold via Deregulated PE Desk (+$160M cash)
    playoffs16TeamUnlocked?: boolean; // Unlocks 16-Team Expanded Playoff Bracket (8 Seeds/Conf, +$14M home gate)
    playoffTeamsCount?: number; // Default 14; expands to 16 when Resolution #4 passes
    gridironVaultDtcUnlocked?: boolean; // Unlocks +$18.5M/yr GridironVault+ DTC streaming tier
    enactedLegislationIds?: OwnersMeetingResolutionId[]; // v7.5.2/v7.5.4 Offseason Carousel enacted bylaw IDs
    localRevenueEqualization15Pct?: boolean; // v7.5.4: 15% unshared local revenue equalization pool (Mega/Large -> Small/Mid)
    streamingDeregulated?: boolean; // True when Out-of-Market Preseason Streaming Deregulation passes
    globalSeries10GameUnlocked?: boolean; // Adds +$9.5M/yr International Global Series distributions
  };
  stadium: {
    name: string;
    lowerCap: number;
    clubCap: number;
    suiteCap: number;
    luxurySuitesCount?: number;
    condition: number;
    trainingGrade: string;
    medicalGrade: string;
    roofType?: 'Open-Air' | 'Translucent Canopy' | 'Fixed Dome' | 'Retractable Roof';
    stadiumAgeYears?: number;
    leaseYearsRemaining?: number;
    structuralMaxCondition?: number;
    hospitalityGrade?: string;
    concourseAnnualRevBonusM?: number;
    suiteGateBonusAnnualM?: number;
    homeFieldEdgePts?: number;
    proShopPricingTier?: 'FAN_FRIENDLY' | 'STANDARD_AUTHENTIC' | 'LUXURY_COLLECTOR';
    alternateJerseyDropLaunchedSeason?: number | null;
  };
  pricing: {
    lowerTicket: number;
    clubTicket: number;
    suiteTicket: number;
    concessions: number;
    parking: number;
    merch: number;
  };
  owners: FranchiseOwner[];
  roster: Player[];
  staff: StaffMember[];
  schedule: ScheduledGame[][];
  playoffs: PlayoffBracket | null;
  proposals: BoardroomProposal[];
  inbox: InboxMessage[];
  ledger: WeeklyLedgerEntry[];
  ticker: string[];
  // SYSTEM UPDATE 4.0: OWNER POST-COLLAPSE TUNNEL WALK & LOCKER ROOM CONFRONTATION ENGINE
  postCollapseConfrontation?: PostCollapseConfrontationState;
  // SYSTEM UPDATE 5.2: CENTRAL RPG CONSEQUENCE TELEMETRY & 4 LIVING-WORLD RPG ECOSYSTEMS
  activeCapUsedM?: number;
  cbaFloor89PctM?: number;
  cbaFloorCompliant?: boolean;
  cbaFloorDeferredThisOffseason?: boolean;
  agentRelationships?: Record<string, SuperAgentRelationshipEntry>;
  rivalOwnerVendettas?: RivalOwnerVendettaEntry[];
  activeHoldInCrisis?: LockerRoomHoldInCrisisState | null;
  activeFrontOfficeTurfWar?: FrontOfficeTurfWarSummitState | null;
  gamecastRedPhoneState?: GamecastRedPhoneInterventionState;
  // SYSTEM UPDATE 5.3: 6-BOOK SUPER MASTER LEDGER (MasterFranchiseLedger) SYNCHRONIZED LENS FIELDS
  userTeam?: {
    id: string;
    city: string;
    name: string;
    abbr: string;
    ovr: number;
    offOvr: number;
    defOvr: number;
    teamOvrDecimal: number;
    offOvrDecimal: number;
    defOvrDecimal: number;
    coachRating: number;
  };
  depthChartTelemetry?: MasterLedgerDepthChartTelemetry;
  salaryCapM?: number;
  capSpaceM?: number;
  highCapBenchCasualties?: HighCapBenchCasualtyEntry[];
  stadiumName?: string;
  activeStadiumSponsor?: string | null;
  liquidCashM?: number;
  totalDebtM?: number;
  creditRating?: FranchiseCreditRating;
  franchiseValuationB?: number;
  structuralMaxCondition?: number;
  stadiumCondition?: number;
  practiceFacilityTier?: 1 | 2 | 3 | 4;
  practiceFacilitySubRoomsOwned?: number;
  activePromisesLedger?: OwnerPromiseOrGrudgeEntry[];
  rpgScenarioCooldowns?: Record<string, number>; // v7.5.4: scenarioId -> last triggered absolute week (prevents back-to-back repeats)
  doorKnockCooldowns?: Record<string, number>; // v7.5.5: Door-Knock Queue 40-scenario cooldowns
  lastPoachRaidAbsWeek?: number; // v7.5.5: Cooldown gate for Rival Poach Raid Door-Knock alerts
  masterLedger?: MasterFranchiseLedgerSnapshot;
  lastMasterLedgerTxSummary?: string | null;
  inboxAllMarkedReadForStage?: string | null;
  cosAllBriefingsClearedForStage?: string | null;
  cosAllClearedForStageKey?: string | null;
  // SYSTEM UPDATE 5.5: UNIVERSAL 20-ARCHETYPE LIVING WORLD RPG CONSEQUENCE LEDGER
  mediaRelationships?: Record<string, number>;
  mediaEditorialStanceOverrides?: Record<string, 'Insider Ally' | 'Hostile Critic' | 'Fair Analyst'>;
  mediaBlackoutPersonalityIds?: string[];
  activeUnitSimBoosts?: Record<string, number>;
  priorityPositionScoutingTargets?: string[];
  protectedCoordinatorPromotionIds?: string[];
  scoutedRivalTeamIds?: string[];
  targetedGameplanPlayerIds?: string[];
  awardCampaignPlayerIds?: string[];
  backchannelPoachStaffIds?: string[];
  backchannelFaPlayerIds?: string[];
  gridironBowlHostBidActive?: boolean;
  tradeLeverageBonusPct?: number;
  // SYSTEM UPDATE 5.6: TERMINAL MOGUL ENGINE MANIFEST, DYNAMIC POSTURE, FIRE-SALE PIVOT & 5 AUTONOMOUS DRIVETRAIN SUBSYSTEMS
  engineManifest?: TerminalMogulEngineManifest;
  userPostureOverride?: TeamStatusPostureId | null;
  franchiseStatusPosture?: TeamStatusPostureId;
  incomingCpuTradeOffers?: IncomingCpuTradeOffer[];
  cpuToCpuTradeLog?: CpuToCpuTradeLogEntry[];
  tcrProgressionLog?: TcrProgressionEvent[];
  mathFrictionDilemmas?: MathematicalFrictionDilemma[];
  compPicksAwardedLog?: string[];
  practiceRepStaminaSummary?: {
    offSplitLabel: string;
    defSplitLabel: string;
    weeklyStaminaDelta: number;
    injuryRiskModifierPct: number;
    sundaySimEdgePct: number;
  };
  // SYSTEM UPDATE 5.7: DEEPENED 5-MODULE BILLIONAIRE OWNERSHIP SUITE STATE
  ownershipSuite?: OwnershipSuiteDeepState;
  // SYSTEM UPDATE 5.8: MATCHDAY BROADCAST LOOP PRE-GAME DIRECTIVE & MEDIA PREDICTIONS CACHE
  preGameDirectiveActive?: PreGameOwnerDirectiveId;
  preGamePredictionsCache?: Record<string, PreGameMediaPrediction[]>;
  // SYSTEM PATCH 6.3.4: CHIEF OF STAFF MASTER LEDGER DELEGATION EXECUTION RECEIPTS & FLAGS
  weeklySummitBusinessResolved?: boolean;
  weeklySummitFootballResolved?: boolean;
  activeHoldInResolved?: boolean;
  activeTurfWarResolved?: boolean;
  nextMatchupSimEdge?: number;
  cosExecutedActionsLog?: CosExecutedActionReceiptEntry[];
}

export interface CosExecutedActionReceiptEntry {
  id: string;
  timestamp: string;
  weekLabel: string;
  cosName: string;
  briefingId: string;
  title: string;
  ledgerDeltaSummary: string;
}

export interface ExpiringContractPlayer {
  player: Player;
  priorBaseSalaryM: number;
  marketAavDemandM: number;
  franchiseTagCost1YrM: number;
  transitionTagCost1YrM: number;
  compPickTierProjected: '3rd Rd Comp' | '4th Rd Comp' | '5th Rd Comp' | '6th Rd Comp' | 'None';
  rivalAiTopBidderAbbr: string;
  rivalAiTopOfferAavM: number;
  status: 'PENDING_DECISION' | 'FRANCHISE_TAGGED' | 'TRANSITION_TAGGED' | 'RE_SIGNED' | 'DEPARTED_UFA' | 'RETIRED';
}

export type ExecutiveReportCardGrade = 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';

export type ExecutiveReportCardSeatId = 'owner' | 'president' | 'ceo' | 'gm' | 'hc';

export type BlackMondayExecutiveVerdictAction =
  | 'BONUS_EXTEND'
  | 'HOT_SEAT_ULTIMATUM'
  | 'FIRE_BLACK_MONDAY';

export interface ExecutiveSeatReportCard {
  seatId: ExecutiveReportCardSeatId;
  icon: string;
  seatTitle: string;
  personName: string;
  roleSubtitle: string;
  mandateLabel: string;
  letterGrade: ExecutiveReportCardGrade;
  numericScore: number; // 0 to 100
  expectationSummary: string;
  actualOutcomeSummary: string;
  evaluationBullets: string[];
  canTakeVerdict: boolean;
  verdictTaken?: BlackMondayExecutiveVerdictAction | null;
  verdictOutcomeNote?: string | null;
}

export interface SeasonFinaleExecutiveReportCardsDossier {
  owner: ExecutiveSeatReportCard;
  president: ExecutiveSeatReportCard;
  ceo: ExecutiveSeatReportCard;
  gm: ExecutiveSeatReportCard;
  hc: ExecutiveSeatReportCard;
}

export interface SeasonFinaleTeamLeaderCard {
  categoryId:
    | 'PASSING'
    | 'RUSHING'
    | 'RECEIVING'
    | 'PASS_RUSH'
    | 'TACKLES_BALLHAWK'
    | 'TRENCH_SPECIAL_TEAMS';
  icon: string;
  categoryTitle: string;
  playerId: string;
  playerName: string;
  pos: string;
  ovr: number;
  teamAbbr: string;
  primaryStatHeadline: string;
  statPills: { label: string; value: string }[];
  secondaryHighlightNote?: string;
}

export interface SeasonFinaleTeamLeadersDossier {
  passing: SeasonFinaleTeamLeaderCard;
  rushing: SeasonFinaleTeamLeaderCard;
  receiving: SeasonFinaleTeamLeaderCard;
  passRush: SeasonFinaleTeamLeaderCard;
  tacklesBallhawk: SeasonFinaleTeamLeaderCard;
  trenchSpecialTeams: SeasonFinaleTeamLeaderCard;
}

export interface FranchiseHistorySeasonSummary {
  year: number;
  teamCity: string;
  teamName: string;
  teamAbbr: string;
  record: string;
  wins: number;
  losses: number;
  playoffResult: string;
  pointsFor: number;
  pointsAgainst: number;
  enterpriseValueB: number;
  mvp: string;
  superBowlChamp: string;
  // System Update 5.4: Complete Page 1 + Page 2 Season Finale Dossier & 5-Tier Executive Mandate Report Cards
  divisionFinish?: string;
  teamOvr?: number;
  offOvr?: number;
  defOvr?: number;
  pfRank?: number;
  paRank?: number;
  turnoverDiff?: number;
  liquidCashM?: number;
  totalDebtM?: number;
  creditRating?: string;
  fanPulse?: number;
  allUnionSelectionsCount?: number;
  promisesKeptCount?: number;
  promisesBrokenCount?: number;
  rookieClassGrade?: ExecutiveReportCardGrade;
  teamLeaders?: SeasonFinaleTeamLeadersDossier;
  executiveReportCards?: SeasonFinaleExecutiveReportCardsDossier;
  majorTrophies?: {
    trophyId: string;
    trophyName: string;
    winnerName: string;
    pos: string;
    teamAbbr: string;
    statLine: string;
    isUserTeam: boolean;
  }[];
  allUnionSelections?: {
    slot: string;
    playerName: string;
    pos: string;
    teamAbbr: string;
    ovr: number;
    statLine: string;
    isUserTeam: boolean;
  }[];
}

export interface DeadCapLedgerItem {
  id: string;
  seasonYear: number;
  sourceLabel: string;
  category: 'POST_JUNE_1_ACCELERATION' | 'NLTBE_EARNED_ESCALATOR' | 'LTBE_UNEARNED_CARRYOVER_CREDIT' | 'STANDARD_CUT_OR_TRADE';
  amountM: number; // Positive = Cap Charge, Negative = Cap Credit
  notes: string;
}

export type HungryMarketTierId =
  | 'TIER_A_FORMER_NFL_VENUE_READY'
  | 'TIER_B_TECH_GROWTH_METROS'
  | 'TIER_C_HEARTLAND_BOUTIQUE'
  | 'TIER_D_CANADIAN_METROS'
  | 'TIER_E_LATAM_MEGA_CAPITAL';

export interface HungryMarketCandidate {
  id: string; // e.g., 'HM_STL', 'HM_TOR', 'HM_MEX'
  rank: number; // 1 to 24
  city: string;
  stateOrProvince: string;
  country: 'USA' | 'Canada' | 'Mexico';
  suggestedNickname: string;
  suggestedAbbr: string;
  primaryColor: string;
  tier: HungryMarketTierId;
  tierLabel: string;
  marketSize: MarketSize;
  suggestedConf: 'AGC' | 'NGC' | 'NFU';
  suggestedDiv: string;
  proposedStadiumName: string;
  proposedRoofType: 'Open-Air' | 'Translucent Canopy' | 'Fixed Dome' | 'Retractable Roof';
  proposedCapacity: number;
  proposedSuites: number;
  publicSubsidyPct: number; // 60% to 85%
  forbesValuationMultiplier: number; // e.g., 10.2x to 12.5x
  day1FanPulsePct: number; // 88% to 99%
  suiteCorporateDemandRating: number; // 78 to 99
  unsharedSponsorOrIhmaBonusM: number; // +$0M to +$28M/yr
  homeFieldOvrEdge: number; // e.g., +2.0 OVR (SLC) or +4.5 OVR (Mexico City 7,200-ft altitude)
  visitingTeamFatiguePenaltyPct: number; // e.g., 10% (Honolulu Pacific Jet-Lag)
  faTaxSalaryModifierPct: number; // e.g., -4% (Austin 0% state tax) or +6% (Toronto Canadian tax)
  mayorName: string;
  mayorTitle: string;
  mayorRelationship: number; // -100 to +100
  mayorPitchQuote: string;
  rivalOwnerAngerIds: string[]; // Rival team IDs angered by encroaching territory
  rivalOwnerPenaltyRel: number; // e.g., -60 to -85
  sweetheartPackageSummary: string;
  luxuryBoxTourCompleted: boolean;
}

export type StadiumConstructionPathId =
  | 'PATH_1_TRANSLUCENT_CANOPY_RENO'
  | 'PATH_2_SUBURBAN_DOME_VILLAGE'
  | 'PATH_3_DOWNTOWN_MEGA_DOME'
  | 'PATH_4_OUT_OF_MARKET_RELOCATION';

export type StadiumConstructionStageId =
  | 'PLANNING'
  | 'SITE_PREP'
  | 'STEEL_TOPPING_OUT'
  | 'GRAND_OPENING_COMPLETE';

export interface StadiumMasterPlanState {
  stadiumAgeYears: number; // e.g., 26 yrs
  leaseYearsRemaining: number; // e.g., 4 yrs
  structuralMaxCondition?: number; // 100% for <22 yrs, degrades to 45%-55% at 35-50+ yrs
  relocationCrossroadsUltimatumActive?: boolean;
  enterpriseValuationBonusB?: number;
  annualMunicipalTaxReliefM?: number;
  nonRelocationClauseActive: boolean;
  nonRelocationBreakPenaltyM: number; // e.g., $185M municipal clawback if broken early
  suburbanMayorName: string;
  suburbanMayorRelationship: number;
  suburbanLeverageBonusPct: number; // +25% leverage on downtown council when suburban or hungry-city tour is active
  selectedPath: StadiumConstructionPathId;
  // Financial levers
  pslPricePerSeat: number; // $0 to $20,000/seat
  pslTotalRaisedM: number; // $0 to $600M debt-free
  pslFanPulseHitPct: number; // 0% to -18%
  negotiatedPublicSubsidyPct: number; // 30% to 80%
  tvCampaignSpendM: number; // $0M to $10M "Yes on Stadium Jobs" campaign
  councilVotePassed: boolean;
  voterReferendumPassed: boolean;
  lastReferendumYesPct: number | null;
  contractorMode: 'FIXED_PRICE_GUARANTEE' | 'AGGRESSIVE_FAST_TRACK';
  // Multi-Year Construction & Temporary Venue Tracker
  activeConstructionProject: {
    pathId: StadiumConstructionPathId;
    projectTitle: string;
    targetCity: string;
    targetStadiumName: string;
    targetRoofType: 'Open-Air' | 'Translucent Canopy' | 'Fixed Dome' | 'Retractable Roof';
    totalCostB: number;
    publicShareM: number;
    pslShareM: number;
    ownerPrivateDebtM: number;
    annualDebtServiceM: number;
    totalSeasonsRequired: number;
    seasonsRemaining: number;
    stage: StadiumConstructionStageId;
    playingInTempCollegeVenue: boolean;
    tempVenueName: string;
    costOverrunIncurredM: number;
    suburbanMixedUseDistrictBonusM: number; // +$45M/yr unshared non-CBA cash for Path 2
  } | null;
  // Out-of-Market Relocation Boardroom Filing
  selectedRelocationCityId: string;
  relocationAgreementSigned: boolean;
  leagueRelocationFeeBribeM: number; // $450M to $750M distributed to 31 rival owners
  relocationBoardroomVotePassed: boolean;
  activeHomeAltitudeOvrEdge: number; // +2.0 (SLC) or +4.5 (Mexico City)
  activeVisitorJetLagPenaltyPct: number; // 10% (Honolulu)
  activeSuburbanRetailVillageAnnualCashM: number; // +$45M/yr unshared cash once Path 2 opens
  // v7.4.3: Gated 24-City Relocation Market unlock flags
  relocationBackchannelUnlocked?: boolean;
  leaseNegotiationDeadlock?: boolean;
}

export type CivicDisruptionScenarioId =
  | 'AI_DATA_CENTER_LAND_GRAB'
  | 'BILLIONAIRE_REAL_ESTATE_MOGUL'
  | 'NATURAL_DISASTER_STRUCTURAL_CRISIS';

export type CivicDisruptionResolutionPath =
  | 'FIGHT_CITY_HALL'
  | 'PRIVATE_REBUILD'
  | 'EMERGENCY_RELOCATION';

export interface CivicDisruptionEvent {
  id: string;
  scenarioId: CivicDisruptionScenarioId;
  seasonYear: number;
  week: number;
  title: string;
  headline: string;
  description: string;
  lobbyCostM: number;
  privateRebuildCostM: number;
  bucket2RevenueThreatPct: number;
  stadiumConditionHit: number;
  resolved: boolean;
  resolutionPath?: CivicDisruptionResolutionPath;
  resolutionSummary?: string;
}

export type GameSaveState = LeagueState;

export type CheckpointSlotId = 'slot_1' | 'slot_2' | 'slot_3';

export interface CheckpointSlotRecord {
  slotId: CheckpointSlotId;
  slotTitle: string;
  slotSubtitle: string;
  savedAtIso: string | null;
  teamId: string | null;
  teamName: string | null;
  teamAbbr: string | null;
  teamColor: string | null;
  seasonYear: number | null;
  phase: string | null;
  week: number | null;
  record: string | null;
  liquidCashM: number | null;
  enterpriseValuationB: number | null;
  ownerLegacyScore: number | null;
  serializedState: string | null;
}

// ============================================================================
// SYSTEM UPDATE 2.3: OWNER RPG "PROMISE & GRUDGE LEDGER" & MULTI-SEASON ROLLOVER
// ============================================================================

export type OwnerPromiseCategory =
  | 'PLAYER_TARGETS_REPS'
  | 'PLAYER_EXTENSION'
  | 'COACH_SCHEME_BACKING'
  | 'STAFF_AUTONOMY_DEAL'
  | 'BOARDROOM_VOTE_IOU'
  | 'CITY_HALL_CHARITY_PACT';

export type OwnerPromiseStatus = 'ACTIVE_PROMISE' | 'KEPT_PROMISE' | 'BROKEN_GRUDGE';

export interface OwnerPromiseOrGrudgeEntry {
  id: string;
  createdWeek: number;
  seasonYear: number;
  dueWeek: number;
  targetId: string;
  targetName: string;
  targetRole: string;
  entityType: RpgNpcTarget['entityType'];
  category: OwnerPromiseCategory;
  promiseText: string;
  keptRewardSummary: string;
  brokenPenaltySummary: string;
  status: OwnerPromiseStatus;
  resolvedWeek?: number;
  resolutionNote?: string;
}

export interface SeasonRolloverChecklistState {
  seasonYearCompleted: number;
  nextSeasonYear: number;
  step1HonorsCompleted: boolean;
  step1Summary: string;
  step2CbaCarryoverCompleted: boolean;
  step2Summary: string;
  step3RetirementsHofCompleted: boolean;
  step3Summary: string;
  step4AgesContractsStadiumCompleted: boolean;
  step4Summary: string;
  step5CoachingCarouselCompleted: boolean;
  step5Summary: string;
  step6DraftAndScheduleCompleted: boolean;
  step6Summary: string;
}

// ============================================================================
// SYSTEM UPDATE 2.5: CAPITALISM II CREDIT & 4-LENDER LOAN DESK, MARGIN CALLS,
// ART MODELL 1995 BALTIMORE MIDNIGHT RELOCATION BAILOUT & FORCED SALE GAME OVER
// ============================================================================

export type FranchiseCreditRating =
  | 'AAA'
  | 'AA'
  | 'BBB'
  | 'BB Junk'
  | 'CCC Distressed';

export type CapitalismLoanLenderType =
  | 'WALL_STREET_SYNDICATE_BANK'
  | 'LEAGUE_COMMISSIONER_ADVANCE'
  | 'PREDATORY_RIVAL_OWNER_BRIDGE'
  | 'CITY_HALL_MUNICIPAL_BAILOUT';

export interface CapitalismLoanNote {
  id: string;
  lenderType: CapitalismLoanLenderType;
  lenderName: string;
  rivalOwnerId?: string;
  pledgedDraftPickId?: string;
  pledgedDraftPickLabel?: string;
  boardroomVoteLocksRemaining?: number;
  missedPaymentsCount?: number;
  foreclosedPickSeized?: boolean;
  originalPrincipalM: number;
  remainingBalanceM: number;
  aprPct: number;
  termYears: number;
  weeklyPaymentM: number;
  createdWeek: number;
  seasonYear: number;
  covenantNote: string;
}

export interface ArtModellFormerCityHeritage {
  formerCity: string;
  formerName: string;
  formerAbbr: string;
  formerColor: string;
  leftBehindInSeason: number;
  bailoutCity: string;
  bailoutNewName: string;
  legacyPenaltyRedeemedBySuperBowl: boolean;
}

export interface ForcedSaleGameOverState {
  active: boolean;
  headline: string;
  subheadline: string;
  reason: 'BANKRUPTCY_AUCTION' | 'REFUSED_BAILOUT_INSOLVENCY' | 'BOARDROOM_24_VOTE_OUSTER';
  seasonsSurvived: number;
  careerWins: number;
  careerLosses: number;
  superBowlTitles: number;
  peakForbesValuationB: number;
  finalOwnerLegacyScore: number;
  finalLegacyRankLabel: string;
  auctionBuyerName: string;
  auctionSalePriceB: number;
}

export interface CapitalismCreditDeskState {
  creditRating: FranchiseCreditRating;
  baselineSyndicateDebtM?: number; // Baseline NFL revolving syndicate note (starts at $120M and amortizes weekly or via early cash paydown)
  totalFranchiseDebtM: number;
  leagueDebtCeilingM: number; // $700M NFL League Debt Ceiling
  weeklyDebtServiceOutflowM: number;
  activeLoans: CapitalismLoanNote[];
  leagueAusterityMandateActive: boolean;
  municipalTicketCapActive: boolean;
  namingRightsFactoredThroughYear: number | null;
  ownerEquityStakePct: number; // Default 100%, can dilute by 20% via Vulture PE down to 60%
  marginCallActive: boolean;
  marginCallWeeksRemaining: number; // 2 weeks (14 days) countdown
  marginCallTriggeredReason: string | null;
  insolvencyCrisisModalOpen: boolean;
  artModellRelocationPenaltyPts: number; // -100 until Super Bowl won in new city
  formerCityHeritageLeftBehind: ArtModellFormerCityHeritage | null;
  forcedSaleGameOver: ForcedSaleGameOverState | null;
}

// ============================================================================
// SYSTEM UPDATE 2.6: COMPREHENSIVE "LEAGUE SETTINGS & CUSTOMIZATION" TAB
// ============================================================================

export type AppThemeModeId = 'OBSIDIAN_DARK' | 'MIDNIGHT_SLATE' | 'BROADCAST_DAYLIGHT';

export interface LeagueSettingsAndCustomizationState {
  // 1. Account, Appearance & Save Backup
  themeMode: AppThemeModeId;
  sfxVolumePct: number; // 0 to 100
  soundEffectsEnabled?: boolean; // Default true (Update 6.1 Web Audio Synthesizer)
  customLeagueFileUrl: string;
  // 2. Finances, Capitalism & Trades
  salaryCapM: number; // $150M to $500M (Default $255M)
  capGrowthRatePct: number; // 0% to 15% (Default 7%)
  luxuryTaxMultiplier: number; // 1.0x to 3.0x (Default 1.5x)
  leagueMinSalaryM: number; // $0.50M to $2.00M (Default $0.75M)
  signingBonusCashEscrowRule: boolean; // ON = Authentic NFL CBA, OFF = Casual Cap-Only
  bankruptcyForcedSaleEnabled: boolean; // ON = Ironman Mogul, OFF = Safe Sandbox
  tradeDeadlineWeek: number; // Week 6 to Week 14 (Default 9)
  aiTradeFaAggressionPct: number; // 50% to 150% (Default 100%)
  boardroomSupermajorityThreshold: number; // 18 to 28 Votes (Default 24)
  // 3. Player Development & Roster Management
  progressionRatePct: number; // 0% to 200% (Default 100%)
  regressionRatePct: number; // 0% to 200% (Default 100%)
  injuryFrequencyPct: number; // 0% to 200% (Default 100%)
  suspensionScandalFrequencyPct: number; // 0% to 200% (Default 100%)
  preseasonGamesCount: number; // OFF (0) to 4 Games (Default 3)
  minimumRetirementAge: number; // 28 to 40 yrs (Default 32 yrs)
  enforce53ManRosterLimit: boolean; // Default true
  enablePracticeSquadPoaching: boolean; // Default true
  enableIr8ReturnLimit: boolean; // Default true
  // 4. Special Game Modes & Fog-of-War Immersion
  godModeCommissioner: boolean; // Default false [COMMISSIONER]
  saveModifiedByGodMode: boolean; // Default false
  mogulChaosMode: boolean; // Default false [EXPERIMENTAL]
  mcAfeeSpecialTeamsMode: boolean; // Default false [SPECIAL TEAMS]
  boomstickMode?: boolean; // Patch 3.6.1 IP-safe alias synced with mcAfeeSpecialTeamsMode
  chaosDraftHighVariance: boolean; // Default false [HIGH VARIANCE]
  showPredictedFavorite: boolean; // Default true
  showCoachOvrOnHiringMarket: boolean; // Default false (shows Elite / Above Average / Average / Below Average / Poor tier chips)
  showPlayerExactOvr: boolean; // Default false
  enableAiSpotlightPregameShow: boolean; // Default true
  autoDelegatePracticeDrillsToHc: boolean; // Default false
  autoDelegateBusinessAgendaToCSuite: boolean; // Default false
  // System Update 3.1: Production Mode vs. Developer QA & Smoke-Test Drawer Toggle (Ctrl+Shift+D)
  showDevQaConsole?: boolean; // Default false (hidden unless explicitly toggled on in Secret Developer Vault)
  // System Update 3.2: League, Conference, Union & Broadcast Naming Customizer
  branding?: LeagueBrandingConfig;
  // System Update 3.4: Procedural 32-Team Universe Seed & Generation Mode
  universeGenerationMode?: UniverseGenerationMode;
  universeSeed?: string;
  // System Patch 4.2: Optional Live Gemini AI Dynamic Narrative Engine (server-side proxy)
  enableLiveGeminiNarrative?: boolean;
}

export interface LeagueBrandingConfig {
  leagueName: string; // Default: "National Football Union"
  leagueAbbr: string; // Default: "NFU"
  conf1Name: string; // Default: "American Gridiron Conference"
  conf1Abbr: string; // Default: "AGC"
  conf2Name: string; // Default: "National Gridiron Conference"
  conf2Abbr: string; // Default: "NGC"
  championshipTitle: string; // Default: "Gridiron Bowl"
  unionName: string; // Default: "National Football Players Guild"
  unionAbbr: string; // Default: "NFPG"
  broadcastPartners: string; // Default: "SBC, GBN, APEX, ESN, Aether Stream, CineStream"
}

// ============================================================================
// QA SYSTEM UPGRADE 2.7.3: AUTOMATED E2E UI & FEATURE SMOKE TEST TELEMETRY
// ============================================================================

export interface UiFeatureAuditReport {
  lastSmokeTestRun: string;
  tabsRenderedCleanly: string; // e.g., "16/16"
  totalButtonsScanned: number;
  deadButtonsFound: number;
  themeToggleVerified: {
    darkModeCssApplied: boolean;
    lightModeCssApplied: boolean;
  };
  settingsTogglesVerified: {
    coachOvrFogOfWarWorks: boolean;
    chaosModesWork: boolean;
    slidersPersistToState: boolean;
    teamSwitcherGridWorks: boolean;
  };
  gamecastLiveVerified: {
    svgFieldMounted: boolean;
    formationDots22Rendered: boolean;
    playCallerOverrideButtonsWork: boolean;
    commentaryFeedUpdating: boolean;
  };
  rpgModalVerified: {
    multiTurnBranchingWorks: boolean;
    noirSvgPortraitRendered: boolean;
    closeAndEscapeWorks: boolean;
  };
  practiceFacilityVerified?: {
    tierUpgradeButtonsVerified: boolean;
    miniStadiumEventButtonsVerified: boolean;
    countryClubToggleWorks: boolean;
    subRoomUpgradesVerified: boolean;
  };
  topBarGamecastButtonVerified?: boolean;
  subTabPillsVerified?: boolean;
  titleScreenAndOwnerCreatorVerified?: boolean;
  offseasonRosterDeduplicated?: boolean;
  ipSafetyAndBrandingVerified?: boolean;
  visualDepthChartDragDropVerified?: boolean;
  unique32TeamRostersVerified?: boolean;
  uniqueNamedEntitiesCount?: number;
  unique32TeamBusinessAndVenuesVerified?: boolean;
  uniqueCorporateSponsorsCount?: number;
  all6OffseasonStageScreensVerified?: boolean;
  tactileDepthChartEnhancementsVerified?: boolean;
  executiveAssistantBriefingsVerified?: boolean;
  cleanBsFootballNavigationVerified?: boolean;
  uiAlignmentAndSlowTickerVerified?: boolean;
  endOfSeasonAwardsAndAllProVerified?: boolean;
  retirementsFiringsAndReleasesWireVerified?: boolean;
  staffFreeAgentDatabaseAnd32TeamPoachingVerified?: boolean;
  ootpDevLabAndMaddenFrenzyVerified?: boolean;
  rpgTopicRoutingCoherent?: boolean;
  phaseAndChampionContextCoherent?: boolean;
  rpgAndMediaContextCoherenceVerified?: boolean;
  mobileHamburgerDrawerVerified?: boolean;
  assistantAgendaAutoClearsOnResolveVerified?: boolean;
  walkBuildingFloatingPopupVerified?: boolean;
  financesCardZeroOverflowVerified?: boolean;
  mediaAndDocsFourPillPreservedVerified?: boolean;
  dashboardMediaPulseStageSyncedVerified?: boolean;
  dedicatedMediaSidebarTabVerified?: boolean;
  formationPackagesInGamePlanSubView3Verified?: boolean;
  inboxLiveStaffAndStageSyncedVerified?: boolean;
  dedicatedInboxTabAndLiveStaffEmailsVerified?: boolean;
  notificationSubPillAndCardHighlightVerified?: boolean;
  ownerMandateSetterAndAccountabilityVerified?: boolean;
  weeklyGmCoachAndCeoPresidentBriefingsVerified?: boolean;
  ownerPrivateJetAndGmDelegationVerified?: boolean;
  responsiveBottomBarTabletMobileOnlyVerified?: boolean;
  annualOwnersMeetingsAndCommissionerDocketVerified?: boolean;
  ownersMeetingRollCallAndRuleEffectsVerified?: boolean;
  lenderFacilitySingleLoanLimitAndDebtSweepVerified?: boolean;
  agendaToRpgExactSubjectAndTagMatchVerified?: boolean;
  zeroFalseNotificationsWhenAllClearVerified?: boolean;
  ownerMandateZeroTruncationVerified?: boolean;
  financesFloorAlertRoutesToClearActionVerified?: boolean;
  ownersMeetingStrictOneVoteAndLiveRuleEffectsVerified?: boolean;
  chiefOfStaffAutoDelegateAllAndRowButtonsVerified?: boolean;
  chiefOfStaffTwoTierZeroOverlapVerified?: boolean;
  stadiumLeaseRenewalAnd30To50YrObsolescenceVerified?: boolean;
  teamValuationAnd32TeamPowerRankingsVerified?: boolean;
  ceoPracticeFacilityRpgTopicAndUpgradeVerified?: boolean;
  championshipSocialAndRadioPulseSyncedVerified?: boolean;
  lightModeContrastAndHomeScreenToggleVerified?: boolean;
  roleDistinctExecutiveAndCoachAvatarsVerified?: boolean;
  dedicatedHistoryTabAndRecordBookVerified?: boolean;
  victoryParadeSingleTriggerAndDismissVerified?: boolean;
  coachingSixTierStrictRoleHierarchyVerified?: boolean;
  staffLightModeAndSnapCountTerminologyVerified?: boolean;
  awardsArchivedFromDashboardToHistoryVerified?: boolean;
  gamecastLiveProgressionAndControlsVerified?: boolean;
  gamecastFinalScoreCommitsToScheduleAndStandingsVerified?: boolean;
  gamecastOvertimeAndRealisticScoringVerified?: boolean;
  dynamic31TeamCoachingCarouselPoachingVerified?: boolean;
  stadiumToSponsorsShortcutAndCountdownEscalatorsVerified?: boolean;
  globalOwnerLeaderboardAndSupabaseCloudAuthVerified?: boolean;
  rosterPlayerFreeAgencySubTabVerified?: boolean;
  topBarDeclutteredAndSaveMovedToSettingsVerified?: boolean;
  staffCoachesMergedSingle31CardTreeVerified?: boolean;
  cleanSignInButtonAndStaffTabOrderVerified?: boolean;
  coachingCarouselOffseasonOnlyGatedVerified?: boolean;
  stadiumAndFinancesCleanSeparationVerified?: boolean;
  livingWorldZeroDuplicateNamesAndTeamDeclusterVerified?: boolean;
  retiringPlayerToCoachLivingPipelineVerified?: boolean;
  stadiumVenueMergedAndMerchSalesVerified?: boolean;
  madden08StatsHubAnd8PositionCategoriesVerified?: boolean;
  canonicalTeamOvrSyncedAcrossSidebarHeaderAndDepthChartVerified?: boolean;
  depthChartNumericOvrAndSimulateTradeButtonVerified?: boolean;
  universalClickablePersonDossierModalVerified?: boolean;
  rpgAndActionConsequenceMatrixVerified?: boolean;
  livingWorldRpgScenariosAndSuperAgentsVerified?: boolean;
  masterLedgerSixBookCrossTabParityVerified?: boolean;
  seasonFinaleTwoPageReportCardAndHistoryArchiveVerified?: boolean;
  roleScopedPositionCoachAndPlayerRpgAccuracyVerified?: boolean;
  universalWorldEntitiesRpgMediaCommissionerRivalsVerified?: boolean;
  dynamicInSeasonTeamStatusFireSaleAndInterimCoachVerified?: boolean;
  terminalMogulUniversalEngineAnd5DrivetrainSubsystemsVerified?: boolean;
  ownershipSuiteDeepSystemsAndMasterLedgerConsequencesVerified?: boolean;
  preGamePracticeMediaGateAndPostGameBoxScoreModalVerified?: boolean;
  dedicatedOwnerSuiteTabAndCleanStandingsStatusColumnVerified?: boolean;
  commercialFrontDoorManualAndSupabaseCloudSlotsVerified?: boolean;
  visualBeautificationWebAudioSfxAndMultiSeasonStressVerified?: boolean;
  liveLeagueTransactionWireSigningsHiresTradesDraftAndDeduplicationVerified?: boolean;
  executiveDossier6TabScoutingChemistryAndStaffCohesionVerified?: boolean;
  rpgMeetingContextAlignmentVerified?: {
    assistantContextMatched: boolean;
    inboxContextMatched: boolean;
    phaseLabelAccurate: boolean;
    noGenericFallbackDetected: boolean;
    assistantCardTested?: string;
    assistantModalSeen?: string;
    inboxSubjectTested?: string;
    inboxModalSeen?: string;
  };
  gamecast30CockpitCoinTossBoxScoreAndPlayoffLabelsVerified?: {
    coinTossAndKickoffVerified: boolean;
    twoColumnBoxScoreAndLeagueWireVerified: boolean;
    postGameDeskLockedUntilFinalAndNoStaleBleed: boolean;
    playoffRoundLabelsAndNoTypoVerified: boolean;
    luxuryBoxLedgerParityVerified: boolean;
  };
  comicNoirAvatarsAndAgingVerified?: {
    deterministicSvgAndWardrobeOk: boolean;
    distinctVisualAgingAcrossBracketsOk: boolean;
    draftDayVsNowComparisonVerified: boolean;
  };
  draftStageAndProspectCardVerified?: {
    fourZoneBroadcastStageOk: boolean;
    prospectQuickInspectModalAnd8KeyBarsOk: boolean;
    combinePositionalRanksAndLogOk: boolean;
    prevNextAndTargetNavigationOk: boolean;
  };
  broadcastFilmRoomAndPlayChalkboardVerified?: {
    preGameKeysToTheGameVerified: boolean;
    liveDriveOverlayAndChalkboardVerified: boolean;
    postGameInteractiveWpChartVerified: boolean;
    chalkboardReplayAndPrevNextVerified: boolean;
  };
  consumerHygieneAndGamecastVantageVerified?: {
    signInModalConsumerHygieneOk: boolean;
    bottomLineAndWalkBuildingHiddenOk: boolean;
    ownerVantagePointQuarterGuardOk: boolean;
  };
  failedChecks: string[];
}

export type LeagueTransactionType =
  | 'FA_SIGNING'
  | 'CONTRACT_EXTENSION'
  | 'STAFF_HIRE'
  | 'TRADE'
  | 'DRAFT_PICK'
  | 'RELEASE'
  | 'FIRING'
  | 'RETIREMENT';

export interface LeagueTransactionRecord {
  id: string;
  seasonYear: number;
  phase: string;
  week: number;
  stageLabel: string;
  type: LeagueTransactionType;
  teamAbbr: string;
  teamName: string;
  teamId?: string;
  formerTeamAbbr?: string;
  formerTeamName?: string;
  personId: string;
  personName: string;
  posOrRole: string;
  tierLabel?: string;
  ovr: number;
  pot?: number;
  age: number;
  contractSummary: string;
  capDeltaM: number;
  superAgentName?: string;
  schemeFit?: string;
  collegeAlmaMater?: string;
  draftRound?: number;
  draftPickOverall?: number;
  tradePartnerAbbr?: string;
  tradePartnerName?: string;
  tradePackageA?: string;
  tradePackageB?: string;
  postureTagA?: string;
  postureTagB?: string;
  details: string;
  headline: string;
  isUserTeam: boolean;
  timestampIso?: string;
}

export interface LeagueWireStoryItem {
  id: string;
  category: 'TRANSACTION' | 'MEDIA' | 'STORYLINE';
  txType?: LeagueTransactionType;
  tag: string;
  outlet: string;
  headline: string;
  subhead: string;
  body: string;
  phaseLock: string;
  seasonYear: number;
  week: number;
  stageLabel: string;
  teamAbbr?: string;
  personId?: string;
  personName?: string;
  entityType?: 'PLAYER' | 'STAFF' | 'RIVAL_OWNER' | 'MEDIA_PERSONALITY';
  isUserTeam?: boolean;
}

export type MogulSfxType =
  | 'CLICK_TACTILE'
  | 'LEDGER_COMMIT'
  | 'WHISTLE_KICKOFF'
  | 'CROWD_ROAR_TD'
  | 'GAVEL_VOTE';

export interface MultiSeasonDynastyStressReport {
  passed: boolean;
  seasonsSimulated: number;
  teamsAudited: number;
  nanOrUndefinedCount: number;
  capViolationsCount: number;
  ovrDriftViolationsCount: number;
  duplicatePlayerIdsCount: number;
  minTeamOvr: number;
  maxTeamOvr: number;
  avgTeamOvr: number;
  minCapSpaceM: number;
  maxCapSpaceM: number;
  issues: string[];
  summary: string;
}

export interface GamecastCompletedOverride {
  fromGamecast: true;
  gameId?: string;
  week?: number;
  userScore: number;
  oppScore: number;
  userYards: number;
  oppYards: number;
  userPassYds?: number;
  userRushYds?: number;
  oppPassYds?: number;
  oppRushYds?: number;
  userQ?: number[];
  oppQ?: number[];
  scoringPlays?: string[];
  userFirstDowns?: number;
  oppFirstDowns?: number;
  userTurnovers?: number;
  oppTurnovers?: number;
  wentOT?: boolean;
  postMatchNavigation?: 'DASHBOARD' | 'PRESS_PODIUM';
}

export interface GamecastLivePlayerStatLine {
  name: string;
  pos: string;
  line: string;
}

export interface GamecastLiveBoxSnapshot {
  gameId: string;
  playSeq?: number;
  quarter?: number | string;
  gameStarted?: boolean;
  isHalftime?: boolean;
  isFinal: boolean;
  wentOT: boolean;
  homeAbbr: string;
  awayAbbr: string;
  homeScore: number;
  awayScore: number;
  homeQ: number[];
  awayQ: number[];
  homePassYds: number;
  homeRushYds: number;
  homeTotalYds: number;
  homeTO: number;
  awayPassYds: number;
  awayRushYds: number;
  awayTotalYds: number;
  awayTO: number;
  mvpLeader: GamecastLivePlayerStatLine;
  highlights: string[];
  completedOverride: GamecastCompletedOverride;
}

export interface RetiredJerseyNumberRecord {
  id: string;
  jerseyNumber: number;
  playerName: string;
  pos: string;
  teamAbbr: string;
  yearsPlayed: string;
  inductedSeasonYear: number;
  careerHighlight: string;
  ovrPeak: number;
  championshipRings: number;
  allUnionSelections: number;
}

export interface MogulFranchisePowerRankingRow {
  teamId: string;
  abbr: string;
  city: string;
  name: string;
  div: string;
  market: MarketSize;
  isUser: boolean;
  wins: number;
  losses: number;
  enterpriseValuationB: number;
  netOwnerEquityB: number;
  liquidCashM: number;
  totalDebtM: number;
  creditRating: FranchiseCreditRating;
  facilitiesCompositeScore: number;
  stadiumName: string;
  stadiumCondition: number;
  stadiumAgeYears: number;
  structuralMaxCondition: number;
  leaseYearsRemaining: number;
  roofType: string;
  practiceFacilityTier: number;
  ownedSubRoomsCount: number;
  rosterOvr: number;
  offOvr: number;
  defOvr: number;
  capSpaceM: number;
  coachingCompositeOvr: number;
  hcName: string;
  hcOvr: number;
  ocName: string;
  dcName: string;
  frontOfficeCompositeOvr: number;
  gmName: string;
  gmOvr: number;
  ceoName: string;
  ceoOvr: number;
  presidentName: string;
  overallMogulRank: number;
  netEquityRank: number;
  liquidCashRank: number;
  facilitiesRank: number;
  rosterRank: number;
  coachingStaffRank: number;
  frontOfficeRank: number;
}

// ============================================================================
// SYSTEM UPDATE 2.8: 5-GAME THANKSGIVING & CHRISTMAS STREAMING GAUNTLET,
// COMPRESSED PRACTICE WEEKS, HALFTIME MEGA-CONCERTS & BLACK FRIDAY FLASH SALE
// ============================================================================

export type HolidayHalftimeShowOptionId =
  | 'MARCHING_BAND'
  | 'POP_HIPHOP_HEADLINER'
  | 'ROCK_HALL_OF_FAME_ICON';

export type ChristmasTravelOptionId = 'LUXURY_FAMILY_CHARTER' | 'STANDARD_BUSINESS';

export interface HolidayHalftimeBookingRecord {
  seasonYear: number;
  week: number;
  slot: BroadcastSlotId;
  optionId: HolidayHalftimeShowOptionId;
  actName: string;
  costM: number;
  vipRevenueM: number;
  netCashDeltaM: number;
  fanPulseDelta: number;
  globalBrandEquityPct: number;
  turfWearPct: number;
  hcFocusPenalty: number;
}

export interface TurkeyLegMvpRecord {
  id: string;
  seasonYear: number;
  week: number;
  slotLabel: string;
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  statLine: string;
  jerseySalesCashM: number;
}

export interface HolidayBroadcastGauntletState {
  // Boardroom Broadcast Committee host bids secured this season
  hostedShowcaseSlots: BroadcastSlotId[];
  lobbyHistoryLog: string[];
  // Halftime Mega-Concert bookings (U2 at SoFi Style)
  week12HalftimeBooking: HolidayHalftimeBookingRecord | null;
  week16HalftimeBooking: HolidayHalftimeBookingRecord | null;
  // Christmas Day Executive Desk Family Travel choice
  christmasTravelDecision: {
    seasonYear: number;
    optionId: ChristmasTravelOptionId;
    costM: number;
    moraleDelta: number;
    nflpaFamilyGradeDelta: number;
  } | null;
  // 10-Day Mini-Bye Recovery (+18% Roster Health Recovery for Week 13 after Wed/Thu Thanksgiving)
  miniByeRecoveryActiveForWeek: number | null;
  miniByeRecoveryAppliedWeeks: number[];
  // Thanksgiving Turkey Leg / Turducken MVP Awards
  turkeyLegMvpAwards: TurkeyLegMvpRecord[];
  // Black Friday "Blackout / Comic-Noir Alternate Uniform" & E-Commerce Flash Sale
  blackoutUniformActive: boolean;
  blackFridayFlashSaleSeasonYear: number | null;
  blackFridayFlashSaleCashDropM: number;
  // Week 18 Netflix Saturday Playoff-Clinching Showcase + NFL Honors on Netflix
  nflHonorsNetflixActive: boolean;
}

// ============================================================================
// SYSTEM UPDATE 2.9: PRACTICE FACILITY & HQ CAMPUS MANAGEMENT
// ("THE STAR" 20,000-SEAT INDOOR MINI-STADIUM, COLLEGE BOWL & SHRINE BOWL,
// SCHOOL DISTRICT ISD CO-FUNDING, WEATHER PROTECTION & COUNTRY CLUB VS BUNKER)
// ============================================================================

export type PracticeFacilityTierId = 1 | 2 | 3 | 4;

export type PracticeFacilityAccessPolicy = 'VIP_COUNTRY_CLUB' | 'IRONCLAD_BUNKER';

export type PracticeFacilitySubRoomId =
  | 'MICHELIN_DINING'
  | 'CRYO_HYPERBARIC_WING'
  | 'OLYMPIC_SMART_WEIGHT_ROOM'
  | 'FAMILY_LOUNGE_DAYCARE'
  | 'EXECUTIVE_LOCKER_SLEEP_PODS';

export type HqMiniStadiumEventId =
  | 'COLLEGE_BOWL_GAME'
  | 'EAST_WEST_SHRINE_BOWL'
  | 'HS_STATE_CHAMPIONSHIPS_ISD'
  | 'ARENA_CONCERT_COMBAT_TOUR'
  | 'VIP_TRAINING_CAMP_DECKS';

export type WeeklyPracticeWeatherId =
  | 'CLEAR_IDEAL'
  | 'HEAVY_RAIN'
  | 'BLIZZARD_SNOW'
  | 'EXTREME_HEAT';

export interface PracticeFacilityCampusState {
  tier: PracticeFacilityTierId;
  campusName: string;
  isdCoFundingApproved: boolean; // Suburban School District ISD & Municipal Tax Bond ($550M -> $295M Owner Share for Tier 4)
  accessPolicy: PracticeFacilityAccessPolicy;
  subRooms: Record<PracticeFacilitySubRoomId, boolean>;
  bookedEventsSeasonYear: number;
  bookedEventsThisSeason: Record<HqMiniStadiumEventId, boolean>;
  shrineBowlRevealedCount: number;
  shrineBowlRevealedProspectNames: string[];
  currentWeekWeather: WeeklyPracticeWeatherId;
  spyLeakTriggeredWeek: number | null;
  totalUnsharedEventCashLifetimeM: number;
}

// ============================================================================
// SYSTEM UPDATE 3.1: CINEMATIC "TERMINAL SOFTWARE" TITLE SCREEN &
// 3-STEP OWNER RPG CHARACTER CREATOR, BACKSTORY ARCHETYPES & PODIUM PROMISES
// ============================================================================

export type OwnerBackstoryArchetypeId =
  | 'TECH_AI_MOGUL'
  | 'DYNASTY_HEIR'
  | 'WALL_STREET_PE'
  | 'HOF_LEGEND';

export type OwnerPortraitStyleId =
  | 'SILICON_TITAN'
  | 'DYNASTY_PATRIARCH'
  | 'WALL_STREET_SHARK'
  | 'HOF_COMMANDER';

export type OwnerInauguralPromiseId =
  | 'WIN_CHAMPIONSHIP_3YR'
  | 'BUILD_MEGA_DOME_HQ'
  | 'CAP_DISCIPLINED_JUGGERNAUT';

export interface OwnerProfileConfig {
  ownerName: string;
  portraitStyleId: OwnerPortraitStyleId;
  archetypeId: OwnerBackstoryArchetypeId;
  archetypeTitle: string;
  inauguralPromiseId: OwnerInauguralPromiseId;
  inauguralPromiseTitle: string;
  inauguralPromiseStartSeason: number;
  inauguralPromiseDeadlineSeason: number;
  inauguralPromiseFulfilled: boolean;
  // Permanent RPG & Capitalism modifiers wired directly into simulation math
  namingRightsAndStreamingBonusPct: number; // e.g., +20% for Tech & AI Mogul
  analyticsGmSynergyBonus: number; // e.g., +15 for Tech & AI Mogul
  localFanPulseFloorPct: number; // e.g., +15% floor bump for Dynasty Heir
  loanAprDiscountPct: number; // e.g., 2.0% discount for Wall Street PE Titan
  forbesValuationBonusMult: number; // e.g., +0.5x (+$0.50B / +5% scale) for Wall Street PE Titan
  faRecruitingDiscountPct: number; // e.g., +15% discount for HOF Legend
  hcAlignmentBonus: number; // e.g., +15 for HOF Legend
  lboAcquisitionDebtM: number; // e.g., $140M for HOF Legend
  assistantPersonaId?: ExecutiveAssistantPersonaId;
}

export interface OwnerCreatorLaunchConfig {
  ownerName: string;
  portraitStyleId: OwnerPortraitStyleId;
  archetypeId: OwnerBackstoryArchetypeId;
  inauguralPromiseId: OwnerInauguralPromiseId;
  assistantPersonaId?: ExecutiveAssistantPersonaId;
  universeGenerationMode?: UniverseGenerationMode;
  universeSeed?: string;
}

// ============================================================================
// SYSTEM UPDATE 3.3: VISUAL DRAG-AND-DROP ROSTER DEPTH CHART BOARD,
// OUT-OF-POSITION CROSS-TRAINING, CAP EFFICIENCY & NLTBE INCENTIVE EXPOSURE
// ============================================================================

export type DepthFormationPackageId =
  | 'BASE_12_DOWN'
  | 'SHOTGUN_3RD_PASS'
  | 'NICKEL_425_DIME'
  | 'GOAL_LINE_JUMBO';

export type DepthChartAutoSortMode =
  | 'BEST_SCHEME_OVR'
  | 'YOUTH_DEV'
  | 'CAP_INCENTIVE_PROTECT';

export interface CrossTrainingProgressRecord {
  playerId: string;
  slotId: string;
  weeksRemaining: number; // Starts at 3 weeks of Position Coach drills -> 0 removes penalty
  initialPenaltyOvr: number; // 3 for adjacent, 8 for cross-unit
  relation: 'ADJACENT' | 'CROSS_UNIT';
}

// ============================================================================
// SYSTEM UPDATE 3.4: 32-TEAM PROCEDURAL NAME, RATING & PERSONALITY UNIVERSE
// ============================================================================

export type FranchiseBlueprintId =
  | 'GRIDIRON_BOWL_JUGGERNAUT'
  | 'ROOKIE_QB_WINDOW'
  | 'ELITE_DEF_QB_NEEDY'
  | 'AGING_DYNASTY_CAP_HELL'
  | 'YOUTH_REBUILD_HOARDER'
  | 'OFFENSIVE_TRACK_TEAM'
  | 'BLUE_COLLAR_TRENCH'
  | 'BIG_MARKET_DIVA_CIRCUS';

export type UniverseGenerationMode = 'FRESH_RANDOMIZED' | 'CANONICAL_SEEDED';

export type BusinessVenueBlueprintId =
  | 'CROWN_JEWEL_MEGAPLEX'
  | 'AGING_LEASE_CRISIS_BOWL'
  | 'HISTORIC_FOOTBALL_CATHEDRAL'
  | 'SUNBELT_CANOPY_TOURISM_HUB'
  | 'MEGA_MARKET_FINTECH_COLOSSUS'
  | 'BARE_BONES_PENNY_PINCHER'
  | 'TECH_CORRIDOR_INNOVATION_DOME'
  | 'DISTRESSED_LBO_DEBT_BOMB';

export interface TeamFullOrganization {
  teamId: string;
  abbr: string;
  blueprintId: FranchiseBlueprintId;
  blueprintTitle: string;
  blueprintSummary: string;
  businessBlueprintId: BusinessVenueBlueprintId;
  businessBlueprintTitle: string;
  businessBlueprintSummary: string;
  offensiveScheme: OffensiveGamePlanId;
  defensiveScheme: DefensiveGamePlanId;
  roster: Player[]; // 53-man active roster
  practiceSquad: Player[]; // 17-man (16+1) practice squad
  staff: StaffMember[]; // Unique 35-man coaching/front-office/medical staff
  cSuite: CSuiteState; // Unique CEO & Team President
  cityHall: LeagueState['cityHall']; // Unique Mayor & 7 City Councilors
  deadCapThisYear: number;
  deadCapNextYear: number;
  liquidCashM: number;
  lockerRoomChemistry: number;
  fanMorale: number;
  fanPulseLoyaltyFloorPct?: number;
  stadiumName: string;
  roofType: 'Open-Air' | 'Fixed Dome' | 'Retractable Roof' | 'Translucent Canopy';
  // SYSTEM UPDATE 3.5: Per-Team Hoisted Business, Venue, Facility, Sponsorship & Debt State
  stadium: LeagueState['stadium'];
  pricing: LeagueState['pricing'];
  stadiumMasterPlan: StadiumMasterPlanState;
  practiceFacility: PracticeFacilityCampusState;
  namingRights: NamingRightsPortfolioState;
  creditDesk: CapitalismCreditDeskState;
  ownerPerks: OwnerPerksBudget;
  localMedia: LocalMediaRightsState;
  ledger: WeeklyLedgerEntry[];
  localMedianIncomeK: number;
  priceElasticityMult: number;
}

// ============================================================================
// SYSTEM UPDATE 3.7: TACTILE DEPTH CHART MICRO-INTERACTIONS, UNIT CHEMISTRY
// TETHERS, STARTER PADLOCKS & UNDO STACK, TWO-WAY IRONMAN & MATCHUP EXPLOITS
// ============================================================================

export type TwoWayGadgetRoleId =
  | 'SHOTGUN_SLOT_WR3'
  | 'GOAL_LINE_WILDCAT'
  | 'RETURN_SPECIALIST_KR_PR'
  | 'SUB_PACKAGE_EDGE_SPY';

export interface TwoWayGadgetAssignment {
  playerId: string;
  roleId: TwoWayGadgetRoleId;
  roleLabel: string;
  packageContext: string;
  bigPlayBonusPct: number; // +15% Big-Play Explosiveness
  merchDemandBonusPct: number; // +25% Player Jersey Merch demand
  staminaDrainMult: number; // 1.75x Game-Day Stamina Drain
  rawInjuryRiskAddPct: number; // +12% Soft-Tissue Injury Risk before Cryo/S&C mitigation
}

export interface DepthChartSwapHistoryEntry {
  id: string;
  timestampIso: string;
  summary: string;
  previousDepthChart: DepthChartSlot[];
  modifiedSlots: string[];
}

export type UnitChemistryTierId = 'LOCKED_IN' | 'DEVELOPING' | 'BROKEN_NEW';

export interface UnitChemistryTetherSummary {
  unitId: 'OL_WALL' | 'PASS_BATTERY' | 'DEF_TRENCH' | 'SECONDARY_SHELL';
  unitGroup: 'OFF' | 'DEF';
  label: string;
  slotIds: string[];
  minSharedWeeks: number;
  avgSharedWeeks: number;
  tier: UnitChemistryTierId;
  ovrDelta: number; // +3.0, +1.0, or -1.5
  blitzLeakReductionPct: number; // 35, 12, or 0
  badgeLabel: string;
  summaryText: string;
  edges: {
    fromSlotId: string;
    toSlotId: string;
    sharedWeeks: number;
    tier: UnitChemistryTierId;
  }[];
}

export interface OpponentMatchupSlotComparison {
  slotId: string;
  userStarterId: string | null;
  userStarterName: string;
  userEffectiveOvr: number;
  oppSlotLabel: string;
  oppStarterName: string;
  oppOvr: number;
  deltaOvr: number;
  classification: 'EXPLOIT' | 'LIABILITY' | 'NEUTRAL';
  badgeText: string;
}

// ============================================================================
// SYSTEM UPDATE 3.8: EXECUTIVE ASSISTANT & CHIEF OF STAFF ENGINE
// ============================================================================

export type ExecutiveAssistantPersonaId =
  | 'ELENA_ROSTOVA'
  | 'MARCUS_STERLING'
  | 'CHLOE_VANCE'
  | 'VICTOR_THORNE';

export interface ExecutiveAssistantPersonaMeta {
  id: ExecutiveAssistantPersonaId;
  name: string;
  fullTitle: string;
  shortSubtitle: string;
  specialtyTag: string;
  perkSummary: string;
  greetingStyle: string;
  teamColor: string;
  accentColor: string;
  moodOrStatus: 'ELITE' | 'HAPPY' | 'NEUTRAL' | 'TENSE' | 'FURIOUS';
  focusCategories: AssistantBriefingCategory[];
}

export type AssistantBriefingPriority =
  | 'CRITICAL'
  | 'MEETING_REQUEST'
  | 'TACTICAL_TIP'
  | 'OPPORTUNITY';

export type AssistantBriefingCategory =
  | 'CEO_BUSINESS'
  | 'HEAD_COACH_OPS'
  | 'GM_DRAFT_SCOUTING'
  | 'LOCKER_ROOM_ROSTER'
  | 'CITY_HALL_FINANCE'
  | 'BOARDROOM_POLITICS';

export type AssistantNavTabId =
  | 'desk'
  | 'standings'
  | 'playoffs'
  | 'schedule'
  | 'stats'
  | 'league_news'
  | 'media'
  | 'inbox'
  | 'history'
  | 'coaching_room'
  | 'roster'
  | 'staff'
  | 'locker_room'
  | 'cap_incentives'
  | 'trades_waivers'
  | 'offseason_draft'
  | 'resigning'
  | 'draft_preview'
  | 'draft'
  | 'free_agency'
  | 'finance'
  | 'stadium'
  | 'suite'
  | 'boardroom'
  | 'city_hall'
  | 'commissioner'
  | 'league_settings';

export type AssistantCoachingSubTabId =
  | 'briefing'
  | 'gameplan'
  | 'depth_chart'
  | 'position_battles'
  | 'roster_table';

export interface AssistantDeepLinkTarget {
  tab: AssistantNavTabId;
  coachingSubTab?: AssistantCoachingSubTabId;
  financeSubTab?: 'pl_pricing' | 'csuite' | 'naming_jersey' | 'practice_hq' | 'credit_loans';
  openGamecastLive?: boolean;
}

export interface AssistantBriefingAction {
  id: string;
  label: string;
  kind: 'RPG_MEETING' | 'NAVIGATE' | 'DELEGATE' | 'AUTHORIZE_SCOUT' | 'MONDAY_MANDATE';
  rpgTarget?: RpgNpcTarget;
  deepLink?: AssistantDeepLinkTarget;
  delegateKey?:
    | 'DELEGATE_CEO_BUSINESS'
    | 'DELEGATE_HC_SCRIPT'
    | 'AUTHORIZE_GM_SCOUT'
    | 'DELEGATE_MAYOR_LOBBY'
    | 'DELEGATE_LOCKER_ROOM'
    | 'DELEGATE_SUMMIT_FOOTBALL_OPS'
    | 'DELEGATE_SUMMIT_BUSINESS_OPS'
    | 'DELEGATE_SUITE_TURF_WAR';
  prospectId?: string;
  prospectName?: string;
  mondayMandateId?: MondayFollowUpMandateId;
}

export interface AssistantBriefingItem {
  id: string;
  alertId?: string;
  priority: AssistantBriefingPriority;
  category: AssistantBriefingCategory;
  speakerName: string;
  speakerRole: string;
  headline: string;
  message: string;
  isCriticalDeadline?: boolean;
  deadlineBadge?: string;
  actions: AssistantBriefingAction[];
}

export interface AssistantGuidedChecklistStep {
  id:
    | 'REVIEW_CSUITE_NAMING'
    | 'SET_PRACTICE_DRILLS'
    | 'CHECK_DEPTH_MATCHUPS'
    | 'RESOLVE_SUITE_DILEMMAS'
    | 'PLAY_GAMECAST_LIVE'
    | 'ADVANCE_WEEK'
    | string;
  stepNumber: number;
  label: string;
  subtitle: string;
  completed: boolean;
  deepLink: AssistantDeepLinkTarget;
}

export interface ExecutiveAssistantProfile {
  personaId: ExecutiveAssistantPersonaId;
  name: string;
  title: string;
  specialty: string;
  perkSummary: string;
  gatekeeperInterceptionEnabled: boolean;
  guidedChecklistEnabled: boolean;
  autoDelegateRoutineEnabled?: boolean; // Patch 4.4.3: Auto-Pilot toggle to delegate routine weekly briefings & dilemmas
  dismissedBriefingKeys: Record<string, boolean>; // keyed by `${seasonYear}-${phase}-${week}-${briefingId}`
  resolvedAlertIds?: string[]; // Patch 4.2.2: deterministic alertIds resolved/delegated this week/stage
  resolvedStageBriefingIds?: Record<string, string[]>; // Patch 6.4.3: per-stage resolved briefing IDs preventing procedural pool backfill
  checklistFlags: {
    visitedCSuiteOrNaming: boolean;
    reviewedDepthMatchups: boolean;
    playedGamecastLive: boolean;
    advancedAtLeastOnce: boolean;
  };
  delegatedMeetingsCount: number;
  scoutAuthorizedProspectIds: Record<string, boolean>;
}

export interface AssistantBriefingsPayload {
  persona: ExecutiveAssistantPersonaMeta;
  morningGreeting: string;
  briefings: AssistantBriefingItem[];
  criticalDeadlines: AssistantBriefingItem[];
  unreadCount: number;
  urgentCount: number;
  checklistSteps: AssistantGuidedChecklistStep[];
  checklistCompletedCount: number;
}

// ============================================================================
// SYSTEM UPDATE 4.0: OWNER POST-COLLAPSE TUNNEL WALK & LOCKER ROOM CONFRONTATION
// ============================================================================

export type TunnelWalkMediaChoiceId =
  | 'SILENT_STARE'
  | 'NOBODY_JOB_SAFE'
  | 'PUT_ON_ME';

export type LockerRoomSpeechChoiceId =
  | 'ERUPT_FLIP_SPREAD'
  | 'PULL_COORDINATORS_BACK_OFFICE'
  | 'CONTROLLED_ADDRESS';

export type CoordinatorUltimatumActionId =
  | 'WIN_OR_FIRED_ULTIMATUM'
  | 'FIRE_COORDINATOR_ON_SPOT';

export type MondayFollowUpMandateId =
  | 'TUESDAY_FULL_PADS_DRILLS'
  | 'BENCH_4Q_CULPRIT'
  | 'CLOSED_DOOR_LEADERSHIP_COUNCIL';

export interface TunnelWalkSocialPostRecord {
  id: string;
  seasonYear: number;
  week: number;
  ownerName: string;
  teamCity: string;
  teamName: string;
  teamAbbr: string;
  teamColor: string;
  opponentCity: string;
  opponentName: string;
  opponentAbbr: string;
  opponentColor: string;
  maxUserLead: number;
  peakScoreLabel: string; // e.g., "31-10"
  peakQuarterLabel: string; // e.g., "3RD"
  peakClockLabel: string; // e.g., "1:10"
  finalScoreLabel: string; // e.g., "38-39"
  userFinalScore: number;
  oppFinalScore: number;
  secondHalfPointsAllowed: number;
  isHistoricCollapse: boolean;
  isPrimetimeOrDivisionalLoss: boolean;
  headline: string;
  commentsCount: number;
  repostsCount: string;
  likesCount: string;
  timestampLabel: string;
  mediaChoiceTaken?: TunnelWalkMediaChoiceId | null;
  lockerChoiceTaken?: LockerRoomSpeechChoiceId | null;
  coordinatorTargetRole?: 'OC' | 'DC' | null;
  coordinatorUltimatumTaken?: CoordinatorUltimatumActionId | null;
  mondayMandateTaken?: MondayFollowUpMandateId | null;
  confrontationResolved: boolean;
  culpritPlayerId?: string | null;
  culpritPlayerName?: string | null;
  culpritPlayerPos?: string | null;
}

export interface PostCollapseConfrontationState {
  activePost: TunnelWalkSocialPostRecord | null;
  socialFeedPosts: TunnelWalkSocialPostRecord[];
  nextWeekTrenchFocusOvrBonus: number;
  nextWeekCoordinatorDesperationPct: number;
  coordinatorOnNoticeRole: 'OC' | 'DC' | null;
  zeroBacklashBenchPlayerId: string | null;
  mondayFollowUpPending: boolean;
  mondayMandateResolvedThisWeek: boolean;
  lastResolvedSummary: string | null;
}

// ============================================================================
// SYSTEM UPDATE 4.1: END-OF-SEASON AWARDS & 25-POS ALL-UNION GALA,
// BLACK MONDAY TURNOVER WIRE, 350+ STAFF FA MARKET & 32-TEAM POACHING,
// OOTP OFFSEASON DEV LAB, CONTRACT OPTIONS & FREE AGENT / DRAFT FRENZY
// ============================================================================

export type PlayerDevTraitTier = 'Normal' | 'Star' | 'Superstar' | 'X-Factor';

export interface AwardVoteFinalist {
  rank: 1 | 2 | 3;
  entityId: string;
  name: string;
  posOrRole: string;
  teamAbbr: string;
  teamName: string;
  teamColor: string;
  isUserTeam: boolean;
  firstPlaceVotes: number;
  totalVotePoints: number;
  statLine: string;
  ovr: number;
}

export interface MajorAwardTrophyRecord {
  id:
    | 'MVP'
    | 'GRIDIRON_BOWL_MVP'
    | 'OPOY'
    | 'DPOY'
    | 'AGC_OPOY'
    | 'NGC_OPOY'
    | 'AGC_DPOY'
    | 'NGC_DPOY'
    | 'OROY'
    | 'DROY'
    | 'COACH_OF_YEAR'
    | 'EXECUTIVE_OF_YEAR'
    | 'BEST_OL_PROTECTOR'
    | 'RELENTLESS_PASS_RUSH';
  title: string;
  subtitle: string;
  category: 'INDIVIDUAL' | 'CONFERENCE' | 'ROOKIE' | 'LEADERSHIP' | 'TRENCH_UNIT';
  winner: AwardVoteFinalist;
  runnersUp: AwardVoteFinalist[];
}

export interface AllUnion25PositionSelection {
  slotKey: string; // e.g., QB, RB, WR1, WR2, Slot WR, TE, LT...
  side: 'OFFENSE' | 'DEFENSE' | 'SPECIAL_TEAMS';
  playerId: string;
  playerName: string;
  pos: string;
  teamAbbr: string;
  teamColor: string;
  isUserTeam: boolean;
  ovr: number;
  statLine: string;
  votes: number;
}

export interface EndOfSeasonAwardsCeremonyState {
  seasonYear: number;
  conferred: boolean;
  ceremonyModalOpen: boolean;
  majorTrophies: MajorAwardTrophyRecord[];
  firstTeamAllUnion: AllUnion25PositionSelection[];
  secondTeamAllUnion: AllUnion25PositionSelection[];
  allAgcTeam: AllUnion25PositionSelection[];
  allNgcTeam: AllUnion25PositionSelection[];
  userAwardBreakthroughLog: string[];
}

export interface BlackMondayRetirementRecord {
  id: string;
  entityId: string;
  entityType: 'PLAYER' | 'COACH' | 'EXECUTIVE';
  name: string;
  posOrRole: string;
  age: number;
  ovr: number;
  teamId: string;
  teamAbbr: string;
  teamName: string;
  isUserTeam: boolean;
  seasonsPlayed: number;
  careerGames: number;
  careerStarts: number;
  careerStatLine: string;
  allUnionNods: number;
  championshipRings: number;
  capFreedM: number;
  deadCapM: number;
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  convertedToCoachCandidate?: boolean;
  convertedToBroadcastAnalyst?: boolean;
}

export interface BlackMondayFiringRecord {
  id: string;
  staffCandidateId: string;
  name: string;
  age: number;
  roleId: StaffRoleId | 'ceo' | 'team_president';
  roleLabel: string;
  category: StaffMarketplaceCategoryId;
  rating: number;
  schemeFit: string;
  formerTeamId: string;
  formerTeamAbbr: string;
  formerTeamName: string;
  firingReason: string;
  seekingRedemption: boolean;
}

export interface BlackMondayCapCasualtyRecord {
  id: string;
  player: Player;
  formerTeamId: string;
  formerTeamAbbr: string;
  formerTeamName: string;
  priorSalaryM: number;
  deadCapHitM: number;
  releaseReason: string;
  signedByUser?: boolean;
}

export interface BlackMondayTurnoverWireState {
  seasonYear: number;
  retirements: BlackMondayRetirementRecord[];
  firings: BlackMondayFiringRecord[];
  capCasualties: BlackMondayCapCasualtyRecord[];
}

export type StaffMarketplaceCategoryId =
  | 'ALL'
  | 'C_SUITE'
  | 'FRONT_OFFICE'
  | 'HEAD_COACH'
  | 'COORDINATORS'
  | 'POSITION_COACHES'
  | 'ASSISTANTS_QC'
  | 'STRENGTH_COND';

export interface FreeAgentStaffCandidate {
  id: string;
  name: string;
  age: number;
  roleId: StaffRoleId | 'ceo' | 'team_president';
  roleLabel: string;
  category: Exclude<StaffMarketplaceCategoryId, 'ALL'>;
  rating: number;
  teachingRating: number;
  schemeAdaptation: number;
  schemeFit: string;
  specialtyTrait: string;
  desiredSalaryM: number;
  formerTeamAbbr: string;
  formerTeamName: string;
  seekingRedemption: boolean;
  hiredByTeamId: string | null;
  // System Update 4.8: Living World Bio & Retiring Player-to-Coach Pipeline
  almaMaterCollege?: string;
  hometownCity?: string;
  hometownState?: string;
  isFormerNfuPlayer?: boolean;
  formerNfuPlayerBadge?: string;
  formerNfuCareerSeasons?: number;
  formerNfuCareerHeadline?: string;
  formerPlayerLockerRoomBonusPct?: number;
  formerPlayerPos?: Player['pos'];
  coachTierLabel?: string;
}

export interface RetiredBroadcastAnalyst {
  id: string;
  name: string;
  formerPos: Player['pos'];
  formerTeamAbbr: string;
  formerTeamName: string;
  almaMaterCollege: string;
  hometownCity: string;
  hometownState: string;
  seasonsPlayed: number;
  careerStatHeadline: string;
  networkOutlet: string;
  retiredSeasonYear: number;
  signatureTakeStyle: string;
}

export interface WorldEntityRegistryState {
  usedFullNames: string[];
  historicalRetiredFullNames: string[];
  retiredBroadcastAnalysts: RetiredBroadcastAnalyst[];
  retiredPlayerCoachesTotal: number;
  lastDeclusteredSeason: number;
  nameBankFirstCount: number;
  nameBankSurnameCount: number;
  collegeDatabaseCount: number;
}

export interface StaffMarketplaceState {
  seasonYear: number;
  freeAgentPool: FreeAgentStaffCandidate[];
  rivalTeamVacancies: Record<string, string[]>; // teamId -> list of vacant role labels e.g. ['Head Coach', 'Defensive Coordinator']
  recentLeagueHiresLog: string[];
  carouselWave?: number;
}

export type DevLabProgramId =
  | 'QB_POCKET_PROCESSING'
  | 'EXPLOSIVE_ROUTE_SEPARATION'
  | 'TRENCH_PASS_BLOCK_ANCHOR'
  | 'PASS_RUSH_COUNTER_MOVES'
  | 'BALL_HAWK_COVERAGE_INSTINCTS'
  | 'VETERAN_DURABILITY_STAMINA';

export type DevLabOutcomeTier =
  | 'OUTSTANDING_BREAKTHROUGH'
  | 'SOLID_PROGRESS'
  | 'NO_CHANGE'
  | 'MINOR_CAMP_SETBACK';

export interface DevLabAssignmentRecord {
  id: string;
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  playerAge: number;
  beforeOvr: number;
  beforeDevTrait: PlayerDevTraitTier;
  programId: DevLabProgramId;
  programTitle: string;
  status: 'ENROLLED' | 'RESOLVED';
  outcomeTier?: DevLabOutcomeTier;
  ovrDelta?: number;
  afterDevTrait?: PlayerDevTraitTier;
  summary?: string;
}

export interface OffseasonDevLabState {
  seasonYear: number;
  assignments: DevLabAssignmentRecord[];
  completedSessionsCount: number;
}

export type FreeAgentDealbreakerId =
  | 'MAX_SIGNING_BONUS'
  | 'LONG_TERM_SECURITY'
  | 'CONTENDER_WIN_NOW'
  | 'IMMEDIATE_STARTER_ROLE'
  | 'WARM_WEATHER_TAX_FREE';

export interface FreeAgentFrenzyPlayerMeta {
  playerId: string;
  dealbreakerId: FreeAgentDealbreakerId;
  dealbreakerLabel: string;
  personaDna: string;
  interestPct: number; // 0 to 100
  strikesUsed: number; // 0 to 3
  maxStrikes: number; // 3
  withdrawn: boolean;
  activeOffer: {
    apyM: number;
    years: number;
    signingBonusPct: number;
    optionType: 'NONE' | 'TEAM_OPTION' | 'PLAYER_OPTION';
    isCompPickSafeStreet: boolean;
  } | null;
}

export interface FreeAgentFrenzyHaulRecap {
  wave: number;
  signedByUser: {
    playerId: string;
    name: string;
    pos: string;
    ovr: number;
    apyM: number;
    years: number;
    optionLabel: string;
  }[];
  signedByRivals: {
    playerId: string;
    name: string;
    pos: string;
    ovr: number;
    teamAbbr: string;
    apyM: number;
    years: number;
  }[];
}

export interface FreeAgentFrenzyState {
  seasonYear: number;
  currentWave: number; // Frenzy Hour / Wave 1..5
  playerMeta: Record<string, FreeAgentFrenzyPlayerMeta>;
  lastHaulRecap: FreeAgentFrenzyHaulRecap | null;
}

export interface DraftTradeUpOffer {
  id: string;
  fromTeamId: string;
  fromTeamAbbr: string;
  fromTeamName: string;
  fromTeamColor: string;
  targetNeedPos: string;
  userPickNo: number;
  offeredSummary: string;
  offeredPicks: DraftPickAsset[];
  chartValueDeltaPts: number;
  pitchQuote: string;
}

export interface UdfaHiddenDevCandidate {
  id: string;
  name: string;
  pos: Player['pos'];
  age: number;
  college: string;
  ovr: number;
  pot?: number;
  hiddenDevTrait: PlayerDevTraitTier;
  scoutedTag: string;
  signedByUser: boolean;
  signedByTeamAbbr: string | null;
}

// ============================================================================
// SYSTEM UPDATE 4.3: THE TRUE OWNER RPG ENGINE — OWNER MANDATES, WEEKLY
// EXECUTIVE SUMMIT (GM/HC & CEO/PRES NEEDS) & PRIVATE JET / GM DELEGATION
// ============================================================================

export type HcMandateId = 'WIN_NOW' | 'REBUILD_YOUTH' | 'FIX_WEAKEST_UNIT';
export type GmMandateId = 'AGGRESSIVE_WIN_NOW' | 'CAP_DEBT_DISCIPLINE' | 'DRAFT_HOMEGROWN_CORE';
export type CeoMandateId = 'DEBT_PAYDOWN_CREDIT' | 'VENUE_NAMING_MAX' | 'FAN_PULSE_SELLOUT';

export type AccountabilityGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';

export interface OwnerMandatesState {
  hcMandate: HcMandateId;
  gmMandate: GmMandateId;
  ceoMandate: CeoMandateId;
  lastUpdatedStageKey?: string;
}

export interface GmDelegationExecutionSummary {
  stageLabel: string;
  mandateLabel: string;
  actions: string[];
  totalSpentM: number;
  timestamp: string;
}

export interface WeeklyExecutiveSummitState {
  lastStageKey: string;
  footballOpsResolved: boolean;
  footballOpsOutcomeLabel?: string;
  footballOpsExecutedByCosName?: string;
  businessOpsResolved: boolean;
  businessOpsOutcomeLabel?: string;
  businessOpsExecutedByCosName?: string;
  lastFootballDirectiveId?: string;
  lastBusinessDirectiveId?: string;
  privateJetUsedPlayerIds: string[];
  lastGmDelegationSummary?: GmDelegationExecutionSummary | null;
}

// ============================================================================
// SYSTEM UPDATE 4.4: ANNUAL NFU OWNERS MEETINGS & COMMISSIONER'S LEGISLATIVE
// SUMMIT (PALM BEACH RESORT) — 24-VOTE SUPERMAJORITY & BACKROOM WHIP ENGINE
// ============================================================================

export type OwnersMeetingResolutionId =
  | 'EXPAND_18_GAMES_2_BYES'
  | 'LOCAL_REVENUE_EQUALIZATION_15_PCT'
  | 'CBA_FLOOR_OR_LUXURY_APRON'
  | 'PRIVATE_EQUITY_20_PCT_CAP'
  | 'TRADE_DEADLINE_W11_16_TEAM_PLAYOFFS'
  | 'STREAMING_DEREG_GLOBAL_10_GAMES'
  | 'PLAYOFF_BOTH_TEAMS_OT_POSSESSION'
  | 'ROOKIE_WAGE_SCALE_5TH_YEAR_CAP'
  | 'PRACTICE_SQUAD_20_MAN_EXPANSION'
  | 'UNLIMITED_IR_RETURN_SLOTS'
  | 'STADIUM_G4_DEBT_FORGIVENESS_MATCH'
  | 'THURSDAY_NIGHT_FLEX_WINDOW'
  | 'FRANCHISE_TAG_DISCOUNT_REFORM'
  | 'DYNAMIC_KICKOFF_RETURN_REVIVAL'
  | 'COMPENSATORY_PICK_COACH_PIPELINE'
  | 'GLOBAL_BROADCAST_REVENUE_FLOOR';

export type OwnersMeetingCbaVariant = 'FLOOR_82_PCT' | 'SOFT_APRON_PLUS_20M';

export type OwnersMeetingFactionId =
  | 'MEGA_MARKET_MOGULS'
  | 'SMALL_MARKET_SHARERS'
  | 'OLD_GUARD_TRADITIONALISTS'
  | 'LEVERAGED_LBO_SWING';

export type OwnersMeetingWhipActionId =
  | 'TRADE_IOU'
  | 'YACHT_DINNER'
  | 'COMMISSIONER_ENDORSEMENT'
  | 'SWING_OWNER_RPG';

export interface OwnersMeetingFactionTally {
  id: OwnersMeetingFactionId;
  label: string;
  totalOwners: number;
  baseYesOwners: number;
  undecidedOwners: number;
  stanceSummary: string;
}

export interface OwnersMeetingResolution {
  id: OwnersMeetingResolutionId;
  title: string;
  shortLabel: string;
  category: 'SCHEDULE & TV' | 'CBA & CAP' | 'EQUITY & CAPITAL' | 'COMPETITION' | 'MEDIA & GLOBAL';
  sponsorLabel: string;
  isOwnerProposed?: boolean;
  cbaVariant?: OwnersMeetingCbaVariant;
  summary: string;
  ratifiedEffectsBullets: string[];
  baseYesVotes: number; // Rival owners (out of 31) starting YES (Patch 4.4.3 strict +1 owner vote math)
  rivalBaseYesVotes?: number; // Explicit rival YES baseline out of 31 other owners
  baseNoVotes: number;
  undecidedSwingCount: number;
  whipDelta: number; // Positive pushes YES; negative organizes NO blockade
  whippedSwingVotes?: number; // Explicit whipped votes gained from Backroom Whip actions
  whipActionsUsed: OwnersMeetingWhipActionId[];
  swingOwnerTeamId: string;
  factions: OwnersMeetingFactionTally[];
  status: 'ON_DOCKET' | 'PASSED' | 'DEFEATED';
  finalYesVotes?: number;
  finalNoVotes?: number;
  userVoteCast?: 'YES' | 'NO';
  outcomeSummary?: string;
}

export interface OwnersMeetingVoteLogEntry {
  seasonYear: number;
  resolutionId: OwnersMeetingResolutionId;
  resolutionTitle: string;
  passed: boolean;
  yesVotes: number;
  noVotes: number;
  userVote: 'YES' | 'NO';
  effectSummary: string;
}

export interface AnnualOwnersMeetingsState {
  seasonYear: number;
  venueLabel: string;
  commissionerName: string;
  boardroomCredibility: number; // 0..100 (Lobby Commissioner uses 15)
  activeDocketIds: OwnersMeetingResolutionId[];
  legislativeQueue?: OwnersMeetingResolutionId[];
  ownerProposalAddedThisYear: boolean;
  resolutions: OwnersMeetingResolution[];
  ratifiedRuleIds: OwnersMeetingResolutionId[];
  historicVoteLog: OwnersMeetingVoteLogEntry[];
}

// ============================================================================
// SYSTEM UPDATE 5.2: CENTRAL RPG CONSEQUENCE EXECUTOR, 10 NAMED SUPER-AGENTS,
// LOCKER ROOM HOLD-INS, FRONT-OFFICE 2ND-FLOOR TURF WARS, RIVAL OWNER VENDETTAS
// & LIVE GAMECAST RED-PHONE SIDELINE INTERVENTIONS
// ============================================================================

export interface SuperAgentRelationshipEntry {
  agentId: string;
  agentName: string;
  agencyName: string;
  fullDisplayTitle: string; // e.g., "Agent Sterling Vance — Apex Sports Group"
  specialtyTag: string;
  relationshipScore: number; // -100 to +100 (>= +20 unlocks 5% Home-Team Discount; <= -15 triggers +12% Grudge Tax)
  dealsClosedCount: number;
  grudgesCount: number;
  lastInteractionNote: string;
}

export type HoldInRulingChoiceId =
  | 'RESTRUCTURE_SWEETEN_CONTRACT'
  | 'BACK_HC_CBA_MAX_FINE'
  | 'GRANT_TRADE_BLOCK_PERMISSION';

export interface LockerRoomHoldInCrisisState {
  id: string;
  week: number;
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  playerOvr: number;
  archetype: PlayerPersonalityArchetype;
  agentDisplayTitle: string;
  reasonHeadline: string;
  demandSummary: string;
  resolved: boolean;
  selectedRuling?: HoldInRulingChoiceId;
  outcomeSummary?: string;
}

export type FrontOfficeTurfWarScenarioId =
  | 'GM_VS_HC_TRADE_VS_DRAFT_PICKS'
  | 'CEO_VS_FOOTBALL_OPS_SUITES_VS_ESCROW';

export type FrontOfficeTurfWarChoiceId =
  | 'SIDE_WITH_PARTY_A'
  | 'SIDE_WITH_PARTY_B'
  | 'OWNER_EXECUTIVE_COMPROMISE';

export interface FrontOfficeTurfWarSummitState {
  id: string;
  week: number;
  scenarioId: FrontOfficeTurfWarScenarioId;
  title: string;
  partyAId: string;
  partyAName: string;
  partyARole: string;
  partyAPitch: string;
  partyAAlignment: number;
  partyBId: string;
  partyBName: string;
  partyBRole: string;
  partyBPitch: string;
  partyBAlignment: number;
  resolved: boolean;
  selectedChoice?: FrontOfficeTurfWarChoiceId;
  resignationThreatTriggered?: boolean;
  outcomeSummary?: string;
}

export type RivalVendettaActionId =
  | 'FILE_ARTICLE_19_TAMPERING_GRIEVANCE'
  | 'TARGETED_COORDINATOR_POACH'
  | 'HIGH_STAKES_OWNER_SUITE_WAGER';

export interface RivalOwnerVendettaEntry {
  rivalTeamId: string;
  rivalTeamName: string;
  rivalTeamAbbr: string;
  rivalOwnerName: string;
  vendettaScore: number; // 0 to 100 (higher = deeper blood feud)
  originReason: string;
  grievanceFiledThisSeason: boolean;
  poachRetaliationExecuted: boolean;
  suiteWagerActive: boolean;
  suiteWagerAmountM: number;
  lastActionSummary?: string;
}

export type GamecastRedPhoneDirectiveId =
  | 'FIERY_HALFTIME_SPEECH_BONUS'
  | 'BENCH_STRUGGLING_STARTER_SWAP'
  | 'FORCE_FEED_STAR_PLAYMAKER'
  | 'AGGRESSIVE_4TH_DOWN_NO_PUNT';

export interface GamecastRedPhoneInterventionState {
  halftimeSpeechDelivered: boolean;
  benchedStarterSwapped: boolean;
  swappedStarterName?: string;
  swappedBackupName?: string;
  forceFedPlaymakerId: string | null;
  forceFedPlaymakerName: string | null;
  noPuntDirectiveActive: boolean;
  momentumBonusPct: number;
  lastDirectiveSummary: string | null;
  interventionsCount: number;
}

export interface RpgStateDeltaAuditResult {
  allPassed: boolean;
  namingRightsMutated: boolean;
  facilityTierMutated: boolean;
  debtRefinanceMutated: boolean;
  mayorLeaseMutated: boolean;
  gmTagAndFloorMutated: boolean;
  playerPromiseOrHoldInMutated?: boolean;
  turfWarAndSuperAgentMutated: boolean;
  gamecastRedPhoneMutated: boolean;
  details: string[];
}

// ============================================================================
// SYSTEM UPDATE 5.3: THE 6-BOOK SUPER MASTER LEDGER (MasterFranchiseLedger)
// ============================================================================

export type MasterLedgerTransactionType =
  | 'TX_CEO_NAMING_RIGHTS'
  | 'TX_CEO_PRACTICE_FACILITY'
  | 'TX_CEO_DEBT_REFINANCE'
  | 'TX_MAYOR_STADIUM_LEASE'
  | 'TX_GM_TAG_OR_EXTENSION'
  | 'TX_GM_CBA_FLOOR'
  | 'TX_PLAYER_PROMISE_OR_HOLDIN'
  | 'TX_GM_HC_TURF_WAR'
  | 'TX_GAMECAST_RED_PHONE'
  | 'TX_POSITION_COACH_UNIT_ACTION'
  | 'TX_COORDINATOR_SCHEME_ACTION'
  | 'TX_SPECIALIST_MEDICAL_ANALYTICS'
  | 'TX_MEDIA_INTERACTION'
  | 'TX_COMMISSIONER_LOBBY'
  | 'TX_RIVAL_OWNER_DIPLOMACY'
  | 'TX_RIVAL_STAFF_INTERACTION'
  | 'TX_RIVAL_PLAYER_ACTION'
  | 'TX_SUPER_AGENT_SUMMIT'
  | 'TX_MID_SEASON_POSTURE_PIVOT'
  | 'TX_MID_SEASON_INTERIM_HC_PROMOTION'
  | 'TX_RESOLVE_INCOMING_CPU_TRADE'
  | 'TX_DOCUSERIES_EDITORIAL_RULING'
  | 'TX_INTERNATIONAL_SERIES_CHARTER'
  | 'TX_RING_OF_HONOR_AMBASSADOR'
  | 'TX_PRACTICE_HQ_SPY_COUNTER_INTEL'
  | 'TX_PRACTICE_HQ_ISD_BOND'
  | 'TX_STADIUM_DISTRICT_PARCEL'
  | 'TX_PRIVATE_EQUITY_STAKE'
  | 'TX_GRIDIRON_BOWL_HOST_BID'
  | 'TX_PREGAME_OWNER_DIRECTIVE'
  | 'TX_POSTGAME_OWNER_GAME_BALL';

// ============================================================================
// SYSTEM UPDATE 5.6: TERMINAL MOGUL ENGINE CARTRIDGE MANIFEST & DRIVETRAIN TYPES
// ============================================================================

export type TeamStatusPostureId =
  | 'ALL_IN_BUYER'
  | 'PLAYOFF_BUBBLE'
  | 'PANIC_HOT_SEAT'
  | 'FIRE_SALE_SELLER'
  | 'YOUTH_EVALUATION';

export interface TeamStatusPostureMeta {
  postureId: TeamStatusPostureId;
  badgeLabel: string;
  shortLabel: string;
  colorTone: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
  reasonSummary: string;
  tradeDiscountPct: number;
}

export interface IncomingCpuTradeOffer {
  id: string;
  week: number;
  seasonYear: number;
  fromTeamId: string;
  fromTeamAbbr: string;
  fromTeamName: string;
  fromPosture: TeamStatusPostureId;
  requestedUserPlayerId: string;
  requestedUserPlayerName: string;
  requestedUserPlayerPos: Player['pos'];
  requestedUserPlayerOvr: number;
  requestedUserPlayerCapHitM: number;
  offeredPicks: DraftPickAsset[];
  offeredPickSummary: string;
  cpuGmPitch: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
}

export interface CpuToCpuTradeLogEntry {
  id: string;
  seasonYear: number;
  week: number;
  buyerTeamId: string;
  buyerTeamAbbr: string;
  sellerTeamId: string;
  sellerTeamAbbr: string;
  playerMovedId: string;
  playerMovedName: string;
  playerMovedPos: Player['pos'];
  playerMovedOvr: number;
  draftReturnLabel: string;
  headline: string;
}

export interface TcrProgressionEvent {
  id: string;
  seasonYear: number;
  week: number;
  playerId: string;
  playerName: string;
  pos: Player['pos'];
  age: number;
  ovrDelta: number;
  newOvr: number;
  eventType: 'TCR_BREAKOUT' | 'AGING_DECLINE';
  reason: string;
}

export interface MathematicalFrictionDilemma {
  id: string;
  week: number;
  frictionType: 'UNDERPAID_OUTPERFORMER' | 'DEPTH_CHART_OVR_INVERSION' | 'DIVA_USAGE_FRICTION';
  playerId: string;
  playerName: string;
  playerPos: Player['pos'];
  headline: string;
  detail: string;
  resolved: boolean;
}

export type TerminalMogulCartridgeId =
  | 'PRO_FOOTBALL_NFU'
  | 'PRO_BASKETBALL_82_0'
  | 'PRO_WRESTLING_SCT'
  | 'PRO_BASEBALL_DIAMOND';

export interface TerminalMogulEngineManifest {
  engineName: 'Terminal Mogul Engine';
  engineVersion: '1.0.0';
  activeCartridgeId: TerminalMogulCartridgeId;
  supportedCartridges: TerminalMogulCartridgeId[];
  ledgerBooksCount: 6;
  rosterRules: {
    activeRosterMax: number;
    practiceSquadMax: number;
    positionGroups: string[];
  };
  cbaCapRules: {
    salaryCapM: number;
    salaryFloorPct: number;
    compPickRounds: number[];
  };
  statCategories: string[];
  teamPostureStates: TeamStatusPostureId[];
}

export interface MasterLedgerDepthChartTelemetry {
  teamOvr: number;
  teamOvrDecimal: number;
  offOvr: number;
  offOvrDecimal: number;
  defOvr: number;
  defOvrDecimal: number;
  stOvr: number;
  stOvrDecimal: number;
  coachRating: number;
}

export interface HighCapBenchCasualtyEntry {
  playerId: string;
  playerName: string;
  pos: Player['pos'];
  ovr: number;
  pot: number;
  capHitM: number;
  deadCapM: number;
  netCapSavingsM: number;
}

export interface MasterFranchiseLedgerSnapshot {
  reconciledAtIso: string;
  book1PersonnelAndOvr: {
    uniqueNamedEntitiesCount: number;
    teamOvr: number;
    teamOvrDecimal: number;
    offOvr: number;
    offOvrDecimal: number;
    defOvr: number;
    defOvrDecimal: number;
    stOvr: number;
    coachRating: number;
  };
  book2CbaCapAndFloor: {
    salaryCapM: number;
    calculatedRosterCapSumM: number;
    deadCapThisYearM: number;
    capCreditsThisYearM: number;
    activeCapUsedM: number;
    capSpaceM: number;
    cbaFloor89PctM: number;
    cbaFloorCompliant: boolean;
    highCapBenchCasualtiesCount: number;
  };
  book3CorporateCashAndSponsors: {
    liquidCashM: number;
    totalDebtM: number;
    creditRating: FranchiseCreditRating;
    stadiumName: string;
    activeStadiumSponsor: string | null;
    marqueeVenueTitle: string | null;
    franchiseValuationB: number;
  };
  book4StadiumAndFacilities: {
    stadiumAgeYears: number;
    structuralMaxCondition: number;
    stadiumCondition: number;
    leaseYearsRemaining: number;
    practiceFacilityTier: 1 | 2 | 3 | 4;
    practiceFacilitySubRoomsOwned: number;
  };
  book5MatchdayAndStats: {
    seasonYear: number;
    phase: LeagueState['phase'];
    week: number;
    regularSeasonGames: number;
    wins: number;
    losses: number;
    ties: number;
  };
  book6RpgBusAndPromises: {
    activePromisesCount: number;
    keptPromisesCount: number;
    superAgentsCount: number;
    lastTransactionSummary: string | null;
  };
}

export interface MasterLedgerParityAuditResult {
  allParityPassed: boolean;
  ovrParity: boolean;
  capParity: boolean;
  sponsorVenueParity: boolean;
  structuralCapParity: boolean;
  details: string[];
}

// ============================================================================
// SYSTEM UPDATE 5.7: DEEPENED 5-MODULE BILLIONAIRE OWNERSHIP SUITE TYPES
// ============================================================================

export type DocuseriesEditorialChoiceId =
  | 'AIR_UNCENSORED_DRAMA'
  | 'OWNER_EDITORIAL_VETO'
  | 'SPOTLIGHT_STAR_BREAKOUT';

export type InternationalSeriesCharterChoiceId =
  | 'VIP_WIDEBODY_CHARTER'
  | 'STANDARD_COMMERCIAL_CHARTER'
  | 'ACTIVATE_GLOBAL_ROADSHOW';

export type RingOfHonorAmbassadorRoleId =
  | 'POSITION_MENTOR'
  | 'FA_ALMA_MATER_CLOSER'
  | 'VIP_SUITE_HOST';

export interface RingOfHonorAmbassadorAssignment {
  legendId: string;
  legendName: string;
  jerseyNumber: number;
  pos: string;
  roleId: RingOfHonorAmbassadorRoleId;
  roleLabel: string;
  annualStipendM: number; // $0.50M/yr
  assignedSeasonYear: number;
  effectSummary: string;
}

export type PracticeHqSpyCounterIntelChoiceId =
  | 'FLIP_TO_IRONCLAD_BUNKER'
  | 'FEED_FAKE_PLAY_SIGNALS'
  | 'KEEP_TOUR_CASH';

export type StadiumDistrictParcelId =
  | 'LUXURY_HOTEL_CONVENTION'
  | 'RETAIL_SPORTSBOOK_PLAZA'
  | 'MIXED_USE_OFFICE_TOWERS'
  | 'TRANSIT_HUB_VIP_HELIPAD';

export type PrivateEquityPartnerId =
  | 'ARCTOS_SPORTS'
  | 'SIXTH_STREET'
  | 'DYNASTY_EQUITY';

export interface PrivateEquityStakeRecord {
  partnerId: PrivateEquityPartnerId;
  partnerName: string;
  managingPartnerName: string;
  stakePct: 5 | 10;
  cashInfusedM: number;
  annualEbitdaDividendPct: number;
  soldSeasonYear: number;
  soldWeek: number;
  buybackPriceM: number;
}

export type GridironBowlHostBidActionId =
  | 'HOST_VIP_GALA_LOBBY'
  | 'WHIP_COUNCIL_VOTE'
  | 'EXECUTE_32_OWNER_BALLOT';

export interface OwnershipSuiteDeepState {
  // 1. Inside the Bunker Cut-Room & International Series Desk
  docuseriesLastRuling: {
    choiceId: DocuseriesEditorialChoiceId;
    week: number;
    seasonYear: number;
    summary: string;
  } | null;
  docuseriesDraftLeakRiskPct: number;
  docuseriesMerchBonusPct: number;
  intlCharterSelection: 'VIP_WIDEBODY' | 'STANDARD_COMMERCIAL' | null;
  intlCharterWeekApplied: number | null;
  intlGlobalRoadshowActivatedSeason: number | null;
  permanentGlobalJerseySalesMultPct: number;
  // 2. Ring of Honor Alumni Ambassadors & Strict Retired Jersey Locks
  retiredJerseyNumbers: number[];
  ringOfHonorAmbassadors: RingOfHonorAmbassadorAssignment[];
  ringOfHonorHeritageValuationBonusM: number;
  // 3. Practice HQ Spy Counter-Intelligence & Suburban ISD Tax Bond Tenancy
  activeSpyAlertWeek: number | null;
  lastSpyCounterIntelChoice: PracticeHqSpyCounterIntelChoiceId | null;
  lastSpyCounterIntelSummary: string | null;
  isdAnnualTenancyRevM: number;
  isdBondNegotiatedSeasonYear: number | null;
  // 4. Stadium District 4-Parcel Real Estate Village & 10% Private Equity Desk
  ownedDistrictParcels: Record<StadiumDistrictParcelId, boolean>;
  districtAnnualUnsharedYieldM: number;
  districtValuationBonusB: number;
  districtHostBidBonusPct: number;
  districtTrafficPenaltyEliminated: boolean;
  activePrivateEquityStake: PrivateEquityStakeRecord | null;
  // 5. 3-Step Gridiron Bowl Host Bidding & Live Vote Whipping
  hostBidVipGalaCount: number;
  hostBidCouncilWhipBonus: number;
  hostBidOwnerBallotWhipBonus: number;
  hostBidCrownedSeasonYear: number | null;
  hostBidCrownedVenueName: string | null;
  ownerLegacyBonusPts: number;
}

// ============================================================================
// SYSTEM UPDATE 5.8: OOTP / MADDEN 08 MATCHDAY BROADCAST LOOP TYPES
// ============================================================================

export type PreGameOwnerDirectiveId =
  | 'STANDARD_COACHING_PLAN'
  | 'WIN_BONUS_POOL_250K'
  | 'CONSERVATIVE_SNAP_CAP';

export interface PreGamePracticeUnitGrade {
  coachId: string;
  coachName: string;
  roleTitle: string;
  drillName: string;
  grade: 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C';
  xpBonus: number;
  highlightPlayers: string[];
}

export interface PreGameMediaPrediction {
  analystId: string;
  analystName: string;
  outlet: string;
  roleLabel: string;
  stanceLabel: string;
  predictedWinnerId: string;
  predictedWinnerAbbr: string;
  predictedAwayScore: number;
  predictedHomeScore: number;
  rationale: string;
}

export interface MatchupTeamPreviewSide {
  teamId: string;
  abbr: string;
  city: string;
  name: string;
  color: string;
  wins: number;
  losses: number;
  ties: number;
  ovr: number;
  off: number;
  def: number;
  passProGrade: string;
  passRushGrade: string;
  runGameGrade: string;
  frontSevenGrade: string;
  ppg: number;
  ppgRank: number;
  pa: number;
  paRank: number;
  totalYpg: number;
  postureLabel: string;
  qbStarter: { id: string; name: string; pos: string; ovr: number };
  skillStar: { id: string; name: string; pos: string; ovr: number };
  defStar: { id: string; name: string; pos: string; ovr: number };
  hc: { id: string; name: string; role: string; rating: number };
  oc: { id: string; name: string; role: string; rating: number };
  dc: { id: string; name: string; role: string; rating: number };
}

export interface MatchupPreviewComparison {
  gameId: string;
  week: number;
  isUserGame: boolean;
  played: boolean;
  broadcastLabel: string;
  networkName: string;
  stadiumName: string;
  weatherLabel: string;
  spreadLabel: string;
  overUnder: number;
  away: MatchupTeamPreviewSide;
  home: MatchupTeamPreviewSide;
}

export interface PreGameMatchdayDossier {
  gameId: string;
  week: number;
  phase: LeagueState['phase'];
  practiceIntensityLabel: string;
  practiceFacilityTier: number;
  unitGrades: PreGamePracticeUnitGrade[];
  starterStaminaPct: number;
  medicalDirectorName: string;
  medicalNotes: string;
  simEdgePct: number;
  hcName: string;
  ocName: string;
  dcName: string;
  hcOutlook: string;
  ocOutlook: string;
  dcOutlook: string;
  mediaPredictions: PreGameMediaPrediction[];
  preview: MatchupPreviewComparison;
}

export interface ExtendedGameBoxScoreTeamMetrics {
  totalYds: number;
  passYds: number;
  rushYds: number;
  yardsPerPlay: number;
  firstDowns: number;
  thirdDownMade: number;
  thirdDownAtt: number;
  fourthDownMade: number;
  fourthDownAtt: number;
  redZoneTd: number;
  redZoneAtt: number;
  sacks: number;
  qbPressures: number;
  turnovers: number;
  penalties: number;
  penaltyYds: number;
  timeOfPossession: string;
}

export interface ExtendedPlayerPassingLine {
  playerId: string;
  name: string;
  pos: string;
  comp: number;
  att: number;
  yds: number;
  td: number;
  int: number;
  rating: number;
}

export interface ExtendedPlayerRushingLine {
  playerId: string;
  name: string;
  pos: string;
  car: number;
  yds: number;
  td: number;
  ypc: number;
  lng: number;
}

export interface ExtendedPlayerReceivingLine {
  playerId: string;
  name: string;
  pos: string;
  rec: number;
  yds: number;
  td: number;
  tgt: number;
  yac: number;
}

export interface ExtendedPlayerOlLine {
  playerId: string;
  name: string;
  pos: string;
  snaps: number;
  pancakes: number;
  sacksAllowed: number;
  grade: string;
}

export interface ExtendedPlayerDefenseLine {
  playerId: string;
  name: string;
  pos: string;
  tkl: number;
  sacks: number;
  tfl: number;
  int: number;
  pd: number;
}

export interface ExtendedPlayerKickingLine {
  playerId: string;
  name: string;
  pos: string;
  fgMade: number;
  fgAtt: number;
  xpMade: number;
  xpAtt: number;
  punts: number;
  puntAvg: number;
}

export interface ExtendedTeamPlayerBoxScore {
  passing: ExtendedPlayerPassingLine[];
  rushing: ExtendedPlayerRushingLine[];
  receiving: ExtendedPlayerReceivingLine[];
  offensiveLine: ExtendedPlayerOlLine[];
  defense: ExtendedPlayerDefenseLine[];
  kicking: ExtendedPlayerKickingLine[];
}

export interface ExtendedGameBoxScoreScoringPlay {
  quarter: string;
  clock: string;
  teamAbbr: string;
  playType: 'TD' | 'FG' | 'SAFETY' | 'TURNOVER' | 'FOURTH_DOWN';
  description: string;
  awayScoreAfter: number;
  homeScoreAfter: number;
}

export interface ExtendedGameCategoryLeaders {
  passing: { playerId: string; name: string; summary: string };
  rushing: { playerId: string; name: string; summary: string };
  receiving: { playerId: string; name: string; summary: string };
  defense: { playerId: string; name: string; summary: string };
}

export interface ExtendedGameBoxScorePayload {
  mvp: {
    playerId: string;
    name: string;
    pos: string;
    teamId: string;
    teamAbbr: string;
    statLine: string;
  };
  categoryLeaders: {
    away: ExtendedGameCategoryLeaders;
    home: ExtendedGameCategoryLeaders;
  };
  extendedTeamStats: {
    away: ExtendedGameBoxScoreTeamMetrics;
    home: ExtendedGameBoxScoreTeamMetrics;
  };
  playerBoxScore: {
    away: ExtendedTeamPlayerBoxScore;
    home: ExtendedTeamPlayerBoxScore;
  };
  scoringPlays: ExtendedGameBoxScoreScoringPlay[];
  mediaPredictionsResult?: {
    headline: string;
    doubtersProvenWrong: number;
    totalAnalysts: number;
    fanPulseDelta: number;
    picks: PreGameMediaPrediction[];
  };
  gamedayFinancials?: {
    gateM: number;
    suitesM: number;
    concessionsM: number;
    merchM: number;
    netCashM: number;
    attendance: number;
  };
  gameBallAwardedToPlayerId?: string;
}

// ============================================================================
// PATCH 6.5.6: 32-TEAM POACHING WIRE, GEOGRAPHICAL DIVISION REALIGNMENT &
// 3-BOOTH PRIME-TIME MEDIA NETWORK
// ============================================================================

export interface LeagueWidePoachingWireMove {
  id: string;
  seasonYear: number;
  week: number;
  candidateName: string;
  candidateRating: number;
  candidateAge: number;
  fromTeamId: string;
  fromTeamAbbr: string;
  fromTeamName: string;
  fromRoleTitle: string;
  toTeamId: string;
  toTeamAbbr: string;
  toTeamName: string;
  toRoleId: StaffRoleId;
  toRoleTitle: string;
  offeredSalaryM: number;
  moveSummary: string;
  hijackedByUser?: boolean;
}

export interface DivisionRealignmentRecord {
  id: string;
  seasonYear: number;
  mode: 'RELOCATION' | 'EXPANSION';
  movedTeamId: string;
  movedTeamName: string;
  movedTeamAbbr: string;
  newCity: string;
  fromDivision: string;
  toDivision: string;
  swappedTeamId?: string;
  swappedTeamName?: string;
  swappedTeamAbbr?: string;
  swappedFromDivision?: string;
  swappedToDivision?: string;
  scheduleGamesPerTeam: number;
  divisionGamesPerTeam: number;
  summaryBanner: string;
}

export interface MediaBroadcastBoothsState {
  thursdayProductionMeetingWeek?: number;
  thursdayTacticalEdgePct?: number;
  sundayFlexShowcaseWeek?: number;
  mondayFilmRoomWeek?: number;
}

// ============================================================================
// BOOK VII (v7.3.0): THE WORLD RIPPLE & MOMENTUM LEDGER
// ============================================================================
export type WorldEventType =
  | 'GAMECAST_TUNNEL_VISIT'
  | 'GAMECAST_VIP_SUITE_ACTION'
  | 'GAMECAST_VIP_AUTO_RESOLVE'
  | 'GAMECAST_RED_PHONE_OVERRIDE'
  | 'POSTGAME_MATCH_RESULT'
  | 'POSTGAME_PLAYER_MILESTONE'
  | 'FRONT_OFFICE_CAPTAIN_DEPARTURE'
  | 'FRONT_OFFICE_TICKET_PRICING'
  | 'FRONT_OFFICE_CLASH_NEGLECT'
  | 'CIVIC_DISRUPTION_RULING'
  | 'RELOCATION_BACKCHANNEL'
  | 'OWNER_RPG_NEGOTIATION';

export interface WorldRippleDeltaSummary {
  fanPulse?: number;
  ownerApproval?: number;
  coachAlignment?: number;
  teamChemistry?: number;
  playerMorale?: number;
  mayorApproval?: number;
  mediaHeat?: number;
  simEdgePct?: number;
  jerseyHypeMult?: number;
  cashDeltaM?: number;
}

export interface WorldRippleEntry {
  id: string;
  week: number;
  eventType: WorldEventType;
  label: string;
  reasonTag: string;
  deltas: WorldRippleDeltaSummary;
  receiptLine: string;
}

export type ReputationScarDomain = 'AGENT_PLAYER' | 'CIVIC';

export interface ReputationScarEntry {
  id: string;
  domain: ReputationScarDomain;
  reason: string;
  targetName: string;
  createdWeek: number;
  weeksRemaining: number; // Decays over 6-10 weeks or offset by kept promises
  askingPricePremiumPct: number; // +5 to +12 for AGENT_PLAYER; 0 for CIVIC
  patiencePenalty: number; // Reduces initial negotiation patience
  requiresUpfrontEscrow: boolean; // True for CIVIC scars (City Hall demands cash escrow)
}

export interface RecentCashPayoutRecord {
  week: number;
  category: 'HOSPITALITY' | 'PERK' | 'CIVIC_GRANT' | 'BONUS';
}

export interface WorldRippleLedgerState {
  recentRipples: WorldRippleEntry[]; // Strictly capped at 5 rolling entries
  jerseyHypeMult: number; // 1.00 - 1.35 temporary star breakout / win streak merch surge
  jerseyHypeWeeksLeft: number;
  mediaHeat: number; // 5 - 99
  unresolvedClashPenaltyOvr: number; // 0 or -1.5 when activeClash goes unresolved
  lastTicketHikeRippleWeek?: number;
  reputationScars?: ReputationScarEntry[]; // Capped at 4 active scars (v7.4.7)
  recentCashPayoutWeeks?: RecentCashPayoutRecord[]; // Rolling 4-week window for diminishing returns (v7.4.7)
  lastMeterReasons: {
    fanPulse?: string;
    ownerApproval?: string;
    coachAlignment?: string;
    teamChemistry?: string;
  };
}





