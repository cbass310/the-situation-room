import {
  BusinessVenueBlueprintId,
  CapitalismCreditDeskState,
  CapitalismLoanNote,
  CityCouncilMember,
  FranchiseCreditRating,
  FranchiseOwner,
  LeagueState,
  LocalMediaRightsState,
  NamingRightsOffer,
  NamingRightsPortfolioState,
  NamingRightsSectorId,
  OwnerPerksBudget,
  PracticeFacilityAccessPolicy,
  PracticeFacilityCampusState,
  PracticeFacilitySubRoomId,
  PracticeFacilityTierId,
  StadiumMasterPlanState,
  TeamFullOrganization,
  WeeklyPracticeWeatherId,
} from './types';

// Local SeededRng contract matching ProceduralLeagueGenerator.ts
export interface BusinessSeededRng {
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  shuffle: <T>(arr: readonly T[]) => T[];
  chance: (p: number) => boolean;
}

export type UniquePersonNameFn = (
  rng: BusinessSeededRng,
  usedFullNames: Set<string>,
  opts?: { allowFemaleFirst?: boolean; allowSuffix?: boolean; prefix?: string }
) => string;

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2Num(v: number): number {
  return Math.round(v * 100) / 100;
}

export function computeStructuralMaxCondition(stadiumAgeYears: number): number {
  const age = Math.max(0, Math.round(stadiumAgeYears || 0));
  if (age < 22) return 100;
  if (age < 30) {
    return Math.max(66, Math.round(100 - (age - 21) * 1.5));
  }
  if (age < 35) {
    return Math.max(56, Math.min(65, Math.round(65 - (age - 30) * 1.8)));
  }
  return Math.max(45, Math.min(55, Math.round(55 - (age - 35) * 0.65)));
}

// ============================================================================
// 1. 8 DISTINCT BUSINESS, STADIUM & CIVIC BLUEPRINTS (UPDATE 3.5)
// ============================================================================

export interface BusinessVenueBlueprintSpec {
  id: BusinessVenueBlueprintId;
  title: string;
  shortTag: string;
  summary: string;
  stadiumCondition: number;
  totalCapacity: number;
  roofType: 'Open-Air' | 'Translucent Canopy' | 'Fixed Dome' | 'Retractable Roof';
  luxurySuitesCount: number;
  stadiumAgeYears: number;
  leaseYearsRemaining: number;
  practiceFacilityTier: PracticeFacilityTierId;
  practiceAccessPolicy: PracticeFacilityAccessPolicy;
  ownedSubRoomsCount: number; // 0 to 4
  trainingGrade: string;
  medicalGrade: string;
  ownerPerks: OwnerPerksBudget;
  namingRightsAnnualM: number; // 0 for Historic Unbranded Cathedral
  namingRightsYearsLeft: number;
  hasActiveGameDayJerseyPatch: boolean;
  jerseyPatchAnnualM: number;
  preferredSectorCluster: CorporateIndustryCluster;
  startingDebtM: number;
  creditRating: FranchiseCreditRating;
  liquidCashOverrideM: number | null;
  councilYesVotesTarget: number; // Out of 7 (e.g., 6, 2, 5, 4, 3)
  councilPrimaryIdeology: string;
  mayorApprovalRange: [number, number];
  taxAbatementInitiallyActive: boolean;
  fanPulseLoyaltyFloorPct?: number;
  historicUnbrandedStadium?: boolean;
}

export type CorporateIndustryCluster =
  | 'TECH_AI'
  | 'WALL_ST_FINTECH'
  | 'AUTO_MANUFACTURING'
  | 'ENERGY_AEROSPACE'
  | 'BEVERAGE_HOSPITALITY'
  | 'LOGISTICS_RETAIL'
  | 'HIGH_RISK_CRYPTO';

export const BUSINESS_VENUE_BLUEPRINT_ORDER: readonly BusinessVenueBlueprintId[] = [
  'CROWN_JEWEL_MEGAPLEX',
  'AGING_LEASE_CRISIS_BOWL',
  'HISTORIC_FOOTBALL_CATHEDRAL',
  'SUNBELT_CANOPY_TOURISM_HUB',
  'MEGA_MARKET_FINTECH_COLOSSUS',
  'BARE_BONES_PENNY_PINCHER',
  'TECH_CORRIDOR_INNOVATION_DOME',
  'DISTRESSED_LBO_DEBT_BOMB',
] as const;

export const BUSINESS_VENUE_BLUEPRINTS_META: Record<
  BusinessVenueBlueprintId,
  BusinessVenueBlueprintSpec
> = {
  CROWN_JEWEL_MEGAPLEX: {
    id: 'CROWN_JEWEL_MEGAPLEX',
    title: 'Crown Jewel Megaplex',
    shortTag: 'Crown Megaplex',
    summary:
      '95% Retractable Megaplex (165 Suites, 24-yr lease), Tier 4 20k-Seat HQ Mini-Stadium in Country Club Mode + 4 Sub-Rooms, $34M Naming + $16M Jersey Patch, $320M AAA Debt & 6-1 Pro-Team Council.',
    stadiumCondition: 95,
    totalCapacity: 73500,
    roofType: 'Retractable Roof',
    luxurySuitesCount: 165,
    stadiumAgeYears: 4,
    leaseYearsRemaining: 24,
    practiceFacilityTier: 4,
    practiceAccessPolicy: 'VIP_COUNTRY_CLUB',
    ownedSubRoomsCount: 4,
    trainingGrade: 'A+',
    medicalGrade: 'A',
    ownerPerks: { charterFlights: true, organicDining: true, familyDaycare: true },
    namingRightsAnnualM: 34.0,
    namingRightsYearsLeft: 14,
    hasActiveGameDayJerseyPatch: true,
    jerseyPatchAnnualM: 16.0,
    preferredSectorCluster: 'WALL_ST_FINTECH',
    startingDebtM: 320.0,
    creditRating: 'AAA',
    liquidCashOverrideM: 138.0,
    councilYesVotesTarget: 6,
    councilPrimaryIdeology: 'Pro-Stadium Booster',
    mayorApprovalRange: [76, 90],
    taxAbatementInitiallyActive: true,
  },
  AGING_LEASE_CRISIS_BOWL: {
    id: 'AGING_LEASE_CRISIS_BOWL',
    title: 'Aging Lease-Crisis Bowl',
    shortTag: 'Lease Crisis',
    summary:
      '54% Open-Air Bowl (48 Suites) with ONLY 2 Years left on lease! Tier 2 Bubble + 1 Sub-Room, expiring $9M Naming Rights & hostile 2-5 Downtown Council — primed for Suburban Dome whip-saw or Relocation.',
    stadiumCondition: 54,
    totalCapacity: 61500,
    roofType: 'Open-Air',
    luxurySuitesCount: 48,
    stadiumAgeYears: 34,
    leaseYearsRemaining: 2,
    practiceFacilityTier: 2,
    practiceAccessPolicy: 'IRONCLAD_BUNKER',
    ownedSubRoomsCount: 1,
    trainingGrade: 'C',
    medicalGrade: 'C-',
    ownerPerks: { charterFlights: false, organicDining: true, familyDaycare: false },
    namingRightsAnnualM: 9.0,
    namingRightsYearsLeft: 1,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'AUTO_MANUFACTURING',
    startingDebtM: 88.0,
    creditRating: 'BBB',
    liquidCashOverrideM: 82.0,
    councilYesVotesTarget: 2,
    councilPrimaryIdeology: 'Taxpayer Fiscal Hawk',
    mayorApprovalRange: [25, 41],
    taxAbatementInitiallyActive: false,
  },
  HISTORIC_FOOTBALL_CATHEDRAL: {
    id: 'HISTORIC_FOOTBALL_CATHEDRAL',
    title: 'Historic Football Cathedral',
    shortTag: 'Historic Cathedral',
    summary:
      '85% Open-Air Classic (76,000 seats, 95 Suites, 18-yr lease), Tier 3 Hydronic Heated Grass HQ + 3 Sub-Rooms, Unbranded Historic Name with 96% Fan Pulse floor, $0 Debt (AAA) & 5-2 Heartland Council.',
    stadiumCondition: 85,
    totalCapacity: 76000,
    roofType: 'Open-Air',
    luxurySuitesCount: 95,
    stadiumAgeYears: 18,
    leaseYearsRemaining: 18,
    practiceFacilityTier: 3,
    practiceAccessPolicy: 'IRONCLAD_BUNKER',
    ownedSubRoomsCount: 3,
    trainingGrade: 'A-',
    medicalGrade: 'A-',
    ownerPerks: { charterFlights: true, organicDining: true, familyDaycare: true },
    namingRightsAnnualM: 0,
    namingRightsYearsLeft: 0,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'LOGISTICS_RETAIL',
    startingDebtM: 0,
    creditRating: 'AAA',
    liquidCashOverrideM: 124.0,
    councilYesVotesTarget: 5,
    councilPrimaryIdeology: 'Union Labor Advocate',
    mayorApprovalRange: [74, 88],
    taxAbatementInitiallyActive: true,
    fanPulseLoyaltyFloorPct: 96,
    historicUnbrandedStadium: true,
  },
  SUNBELT_CANOPY_TOURISM_HUB: {
    id: 'SUNBELT_CANOPY_TOURISM_HUB',
    title: 'Sunbelt Canopy & Tourism Hub',
    shortTag: 'Sunbelt Canopy',
    summary:
      '89% Translucent Canopy Venue (68,500 seats, 110 Suites), Tier 2 HQ + 2 Sub-Rooms, $23M Resort/Airline Naming Rights, $115M AA Debt & 4-3 Tourism Council eager for Gridiron Bowl Host Bids.',
    stadiumCondition: 89,
    totalCapacity: 68500,
    roofType: 'Translucent Canopy',
    luxurySuitesCount: 110,
    stadiumAgeYears: 9,
    leaseYearsRemaining: 16,
    practiceFacilityTier: 2,
    practiceAccessPolicy: 'VIP_COUNTRY_CLUB',
    ownedSubRoomsCount: 2,
    trainingGrade: 'B+',
    medicalGrade: 'B',
    ownerPerks: { charterFlights: true, organicDining: true, familyDaycare: false },
    namingRightsAnnualM: 23.0,
    namingRightsYearsLeft: 9,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'BEVERAGE_HOSPITALITY',
    startingDebtM: 115.0,
    creditRating: 'AA',
    liquidCashOverrideM: 108.0,
    councilYesVotesTarget: 4,
    councilPrimaryIdeology: 'Suburban Growth Ally',
    mayorApprovalRange: [60, 76],
    taxAbatementInitiallyActive: true,
  },
  MEGA_MARKET_FINTECH_COLOSSUS: {
    id: 'MEGA_MARKET_FINTECH_COLOSSUS',
    title: 'Mega-Market FinTech Colossus',
    shortTag: 'FinTech Colossus',
    summary:
      '81% 82,000-Seat Mega-Bowl (185 Suites), Tier 3 HQ + 2 Sub-Rooms, $38M Wall Street Naming Rights + $18M Jersey Patch, $410M A-Rated Debt & 3-4 Tough Zoning Council.',
    stadiumCondition: 81,
    totalCapacity: 82000,
    roofType: 'Open-Air',
    luxurySuitesCount: 185,
    stadiumAgeYears: 14,
    leaseYearsRemaining: 15,
    practiceFacilityTier: 3,
    practiceAccessPolicy: 'VIP_COUNTRY_CLUB',
    ownedSubRoomsCount: 2,
    trainingGrade: 'B+',
    medicalGrade: 'B+',
    ownerPerks: { charterFlights: true, organicDining: true, familyDaycare: false },
    namingRightsAnnualM: 38.0,
    namingRightsYearsLeft: 11,
    hasActiveGameDayJerseyPatch: true,
    jerseyPatchAnnualM: 18.0,
    preferredSectorCluster: 'WALL_ST_FINTECH',
    startingDebtM: 410.0,
    creditRating: 'BBB',
    liquidCashOverrideM: 142.0,
    councilYesVotesTarget: 3,
    councilPrimaryIdeology: 'Transit & Green Zoning',
    mayorApprovalRange: [44, 60],
    taxAbatementInitiallyActive: false,
  },
  BARE_BONES_PENNY_PINCHER: {
    id: 'BARE_BONES_PENNY_PINCHER',
    title: 'Bare-Bones Penny-Pincher Compound',
    shortTag: 'Penny-Pincher',
    summary:
      '65% Open-Air Stadium (55 Suites, 6-yr lease), Tier 1 Outdoor Fields & Modular Trailers with 0 Sub-Rooms & D- NFPG grades, $11M Regional Sponsor, only $15M Debt & $170M Liquid Cash.',
    stadiumCondition: 65,
    totalCapacity: 63500,
    roofType: 'Open-Air',
    luxurySuitesCount: 55,
    stadiumAgeYears: 30,
    leaseYearsRemaining: 6,
    practiceFacilityTier: 1,
    practiceAccessPolicy: 'IRONCLAD_BUNKER',
    ownedSubRoomsCount: 0,
    trainingGrade: 'D-',
    medicalGrade: 'D-',
    ownerPerks: { charterFlights: false, organicDining: false, familyDaycare: false },
    namingRightsAnnualM: 11.0,
    namingRightsYearsLeft: 4,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'LOGISTICS_RETAIL',
    startingDebtM: 15.0,
    creditRating: 'AA',
    liquidCashOverrideM: 170.0,
    councilYesVotesTarget: 3,
    councilPrimaryIdeology: 'Taxpayer Fiscal Hawk',
    mayorApprovalRange: [38, 54],
    taxAbatementInitiallyActive: false,
  },
  TECH_CORRIDOR_INNOVATION_DOME: {
    id: 'TECH_CORRIDOR_INNOVATION_DOME',
    title: 'Tech-Corridor Innovation Dome',
    shortTag: 'Innovation Dome',
    summary:
      '92% 70,500-Seat Innovation Dome (140 Suites), Tier 3 HQ + 4 Sub-Rooms with A+ NFPG Report Card, $28M Cloud/AI Naming Rights, $175M AAA Debt & 5-2 Growth City Council.',
    stadiumCondition: 92,
    totalCapacity: 70500,
    roofType: 'Fixed Dome',
    luxurySuitesCount: 140,
    stadiumAgeYears: 6,
    leaseYearsRemaining: 21,
    practiceFacilityTier: 3,
    practiceAccessPolicy: 'VIP_COUNTRY_CLUB',
    ownedSubRoomsCount: 4,
    trainingGrade: 'A+',
    medicalGrade: 'A+',
    ownerPerks: { charterFlights: true, organicDining: true, familyDaycare: true },
    namingRightsAnnualM: 28.0,
    namingRightsYearsLeft: 12,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'TECH_AI',
    startingDebtM: 175.0,
    creditRating: 'AAA',
    liquidCashOverrideM: 128.0,
    councilYesVotesTarget: 5,
    councilPrimaryIdeology: 'Suburban Growth Ally',
    mayorApprovalRange: [70, 86],
    taxAbatementInitiallyActive: true,
  },
  DISTRESSED_LBO_DEBT_BOMB: {
    id: 'DISTRESSED_LBO_DEBT_BOMB',
    title: 'Distressed LBO Debt Bomb',
    shortTag: 'LBO Debt Bomb',
    summary:
      '73% Aged Indoor Dome (78 Suites, 7-yr lease), Tier 2 HQ + 1 Sub-Room, $15M Naming Rights, crushing $540M High LBO Debt at BB Junk Credit & only $45M Cash — urgent Debt/PE/City Hall rescue!',
    stadiumCondition: 73,
    totalCapacity: 65500,
    roofType: 'Fixed Dome',
    luxurySuitesCount: 78,
    stadiumAgeYears: 24,
    leaseYearsRemaining: 7,
    practiceFacilityTier: 2,
    practiceAccessPolicy: 'IRONCLAD_BUNKER',
    ownedSubRoomsCount: 1,
    trainingGrade: 'C+',
    medicalGrade: 'C',
    ownerPerks: { charterFlights: false, organicDining: true, familyDaycare: false },
    namingRightsAnnualM: 15.0,
    namingRightsYearsLeft: 5,
    hasActiveGameDayJerseyPatch: false,
    jerseyPatchAnnualM: 0,
    preferredSectorCluster: 'HIGH_RISK_CRYPTO',
    startingDebtM: 540.0,
    creditRating: 'BB Junk',
    liquidCashOverrideM: 45.0,
    councilYesVotesTarget: 3,
    councilPrimaryIdeology: 'Taxpayer Fiscal Hawk',
    mayorApprovalRange: [34, 52],
    taxAbatementInitiallyActive: false,
  },
};

// ============================================================================
// 2. 160+ PROCEDURAL CORPORATE SPONSOR & NAMING RIGHTS DATABASE (100% IP-SAFE)
// ============================================================================

export interface CorporateSponsorBrandSeed {
  companyName: string;
  monogram: string;
  colorHex: string;
  cluster: CorporateIndustryCluster;
  sector: NamingRightsSectorId;
  venueSuffix: 'Field' | 'Stadium' | 'Dome' | 'Arena' | 'Park' | 'Center';
  bankruptcyRiskPct: number;
  tagline: string;
}

export const PROCEDURAL_CORPORATE_SPONSORS_DB: readonly CorporateSponsorBrandSeed[] = [
  // CLUSTER 1: TECH & CLOUD AI (24 brands)
  { companyName: 'AetherCloud Systems', monogram: 'AET', colorHex: '#06b6d4', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Enterprise sovereign cloud infrastructure and spatial telemetry.' },
  { companyName: 'Helios Quantum Labs', monogram: 'HQL', colorHex: '#38bdf8', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Dome', bankruptcyRiskPct: 2, tagline: 'Next-gen photonic silicon and high-speed data centers.' },
  { companyName: 'Stratos Neural Networks', monogram: 'STR', colorHex: '#0ea5e9', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Arena', bankruptcyRiskPct: 2, tagline: 'Autonomous fleet AI and real-time edge analytics.' },
  { companyName: 'Hyperion Fiber Corp', monogram: 'HYP', colorHex: '#2563eb', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Coast-to-coast 100Gbps fiber backbone carrier.' },
  { companyName: 'Kestrel Robotics', monogram: 'KES', colorHex: '#0284c7', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Center', bankruptcyRiskPct: 2, tagline: 'Precision warehouse automation and industrial vision.' },
  { companyName: 'Cobalt Logic Software', monogram: 'CBL', colorHex: '#1d4ed8', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Mission-critical cloud cybersecurity for global enterprises.' },
  { companyName: 'Veridian Semiconductors', monogram: 'VRD', colorHex: '#10b981', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Ultra-efficient tensor accelerators and foundry chips.' },
  { companyName: 'Orbital Wireless Group', monogram: 'ORB', colorHex: '#6366f1', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Low-earth satellite 6G stadium connectivity.' },
  { companyName: 'PulseGrid Compute', monogram: 'PGC', colorHex: '#8b5cf6', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Field', bankruptcyRiskPct: 2, tagline: 'Distributed AI inference clusters and liquid-cooled racks.' },
  { companyName: 'Nexus Photonics', monogram: 'NXS', colorHex: '#0891b2', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Optical switching hardware powering global exchanges.' },
  { companyName: 'Vortex Cloud Telemetry', monogram: 'VTX', colorHex: '#06b6d4', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Stadium', bankruptcyRiskPct: 2, tagline: 'Real-time stadium broadcast & athletic sensor clouds.' },
  { companyName: 'Lumina AI Holdings', monogram: 'LUM', colorHex: '#4f46e5', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Dome', bankruptcyRiskPct: 2, tagline: 'Enterprise copilots and multimodal design intelligence.' },
  { companyName: 'Redwood Silicon Foundry', monogram: 'RSF', colorHex: '#0f766e', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Domestic 2-nanometer chip fabrication pioneer.' },
  { companyName: 'Spectra Broadband', monogram: 'SPC', colorHex: '#3b82f6', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Regional gigabit home internet and mobile carrier.' },
  { companyName: 'Meridian Data Vaults', monogram: 'MDV', colorHex: '#1e40af', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'Zero-trust sovereign cloud storage campuses.' },
  { companyName: 'Cinder Compute Systems', monogram: 'CCS', colorHex: '#f97316', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Arena', bankruptcyRiskPct: 3, tagline: 'GPU cloud orchestration for film and simulation.' },
  { companyName: 'Tachyon Telecom', monogram: 'TAC', colorHex: '#0ea5e9', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Ultra-low-latency metro wireless and private 5G.' },
  { companyName: 'Axiom Cyber Defense', monogram: 'AXM', colorHex: '#475569', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Zero-day enterprise firewall and threat intelligence.' },
  { companyName: 'Solstice Microelectronics', monogram: 'SOL', colorHex: '#eab308', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Automotive and aerospace power-management silicon.' },
  { companyName: 'Vector Spatial Tech', monogram: 'VEC', colorHex: '#14b8a6', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Arena', bankruptcyRiskPct: 2, tagline: '3D stadium digital twins and broadcast AR optics.' },
  { companyName: 'Zephyr Dataworks', monogram: 'ZPH', colorHex: '#22d3ee', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Park', bankruptcyRiskPct: 2, tagline: 'Streaming analytics pipelines for live sports.' },
  { companyName: 'Quasar Cloud Storage', monogram: 'QSR', colorHex: '#7c3aed', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'High-availability cold archival and edge CDNs.' },
  { companyName: 'Cirrus Mobile Networks', monogram: 'CIR', colorHex: '#0284c7', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Nationwide unlimited 5G carrier with stadium lounges.' },
  { companyName: 'Boreal Analytics Corp', monogram: 'BOR', colorHex: '#0d9488', cluster: 'TECH_AI', sector: 'TECH_TELECOM', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Predictive logistics and enterprise AI decisioning.' },

  // CLUSTER 2: WALL STREET & FINTECH (24 brands)
  { companyName: 'Vanguard Atlantic Bancorp', monogram: 'VAB', colorHex: '#1d4ed8', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Blue-chip institutional banking and sovereign wealth custody.' },
  { companyName: 'Sovereign Trust Financial', monogram: 'STF', colorHex: '#0f172a', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Century-old commercial bank with AAA municipal bond desk.' },
  { companyName: 'Citadel Meridian Capital', monogram: 'CMC', colorHex: '#1e3a8a', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Global asset management and private credit syndicate.' },
  { companyName: 'Keystone Harbor Bank', monogram: 'KHB', colorHex: '#0369a1', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Regional mortgage and corporate treasury powerhouse.' },
  { companyName: 'Pinnacle Clearinghouse', monogram: 'PCH', colorHex: '#047857', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Instant interbank settlement and merchant payments.' },
  { companyName: 'Sterling Mutual Insurance', monogram: 'SMI', colorHex: '#b45309', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'AAA-rated commercial underwriting and retirement annuities.' },
  { companyName: 'ClearLedger Payments', monogram: 'CLP', colorHex: '#059669', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Cashless stadium checkout and real-time merchant rail.' },
  { companyName: 'Granite Reserve Bank', monogram: 'GRB', colorHex: '#334155', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Conservative regional savings and small-business lender.' },
  { companyName: 'Northstar Brokerage Group', monogram: 'NBG', colorHex: '#2563eb', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Zero-commission institutional trading and wealth advisory.' },
  { companyName: 'Beacon Liberty Indemnity', monogram: 'BLI', colorHex: '#dc2626', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'National property, casualty, and sports event insurer.' },
  { companyName: 'Apex Treasury Partners', monogram: 'ATP', colorHex: '#d97706', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Mid-market corporate M&A and structured credit.' },
  { companyName: 'Monarch Credit Union', monogram: 'MCU', colorHex: '#7c3aed', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Member-owned regional credit union beloved by local fans.' },
  { companyName: 'Harborview Securities', monogram: 'HVS', colorHex: '#0e7490', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Fixed-income municipal underwriter and wealth advisor.' },
  { companyName: 'Aurelia Global Markets', monogram: 'AGM', colorHex: '#ca8a04', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Cross-border foreign exchange and corporate hedging.' },
  { companyName: 'Crescent Fiduciary Trust', monogram: 'CFT', colorHex: '#15803d', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Multi-generational family office and estate trust.' },
  { companyName: 'Redstone Merchant Pay', monogram: 'RMP', colorHex: '#b91c1c', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Center', bankruptcyRiskPct: 2, tagline: 'Point-of-sale fintech powering 400,000 hospitality venues.' },
  { companyName: 'Dominion Assurance Corp', monogram: 'DAC', colorHex: '#1e293b', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Fortune-100 risk management and corporate benefits.' },
  { companyName: 'Velocity Card Services', monogram: 'VCS', colorHex: '#4f46e5', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Co-branded stadium rewards cards and lounge access.' },
  { companyName: 'Ironbridge Equity Group', monogram: 'IEG', colorHex: '#475569', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Infrastructure debt funds and real-estate lending.' },
  { companyName: 'Founders National Bank', monogram: 'FNB', colorHex: '#065f46', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Main-street retail banking across 18 states.' },
  { companyName: 'Cobalt Payroll & HR', monogram: 'CPH', colorHex: '#0284c7', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Cloud payroll and workforce finance for mid-sized firms.' },
  { companyName: 'Bayside Mutual Life', monogram: 'BML', colorHex: '#0f766e', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Policyholder-owned insurance and civic philanthropy.' },
  { companyName: 'Summit Street Bancshares', monogram: 'SSB', colorHex: '#1d4ed8', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Premier commercial lending across metro corridors.' },
  { companyName: 'Triton Payment Systems', monogram: 'TPS', colorHex: '#0891b2', cluster: 'WALL_ST_FINTECH', sector: 'FINANCIAL', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'Tap-to-pay ticketing and biometric turnstile rails.' },

  // CLUSTER 3: HEAVY AUTO & MANUFACTURING (22 brands)
  { companyName: 'Ironclad Motors', monogram: 'ICM', colorHex: '#475569', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Heavy-duty electric pickups and domestic assembly plants.' },
  { companyName: 'Crucible Steelworks', monogram: 'CSW', colorHex: '#b45309', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Structural stadium steel and green arc-furnace alloys.' },
  { companyName: 'Heartland Tractor & Diesel', monogram: 'HTD', colorHex: '#15803d', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Precision agricultural machinery and fleet powertrains.' },
  { companyName: 'Valkyrie Automotive Group', monogram: 'VAG', colorHex: '#dc2626', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Performance SUVs and nationwide dealership network.' },
  { companyName: 'Titan Forge Industries', monogram: 'TFI', colorHex: '#52525b', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Heavy bridge engineering and rail-car manufacturing.' },
  { companyName: 'Overland Tire & Rubber', monogram: 'OTR', colorHex: '#ca8a04', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'All-weather touring tires and commercial fleet service.' },
  { companyName: 'Monolith Concrete & Stone', monogram: 'MCS', colorHex: '#64748b', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'High-strength civil aggregates and stadium foundations.' },
  { companyName: 'Pioneer Electric Vehicles', monogram: 'PEV', colorHex: '#059669', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 3, tagline: 'Next-generation solid-state battery delivery vans.' },
  { companyName: 'Great Lakes Tool & Die', monogram: 'GLT', colorHex: '#1e40af', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Union-built industrial tools and CNC precision rigs.' },
  { companyName: 'Atlas Heavy Equipment', monogram: 'AHE', colorHex: '#d97706', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Earthmovers, cranes, and stadium construction fleets.' },
  { companyName: 'Cavalier Coachworks', monogram: 'CCW', colorHex: '#991b1b', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Heritage American sedans and motorsport engineering.' },
  { companyName: 'Foundry Ridge Alloys', monogram: 'FRA', colorHex: '#334155', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Aerospace-grade aluminum and titanium rolling mills.' },
  { companyName: 'Sentinel Power Tools', monogram: 'SPT', colorHex: '#ea580c', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Job-site cordless drills and trade contractor gear.' },
  { companyName: 'Redline Drivetrain Corp', monogram: 'RDC', colorHex: '#b91c1c', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Hybrid transmissions and commercial axle assemblies.' },
  { companyName: 'Keystone Glass & Facades', monogram: 'KGF', colorHex: '#0284c7', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'Architectural curtain walls and stadium translucent roofs.' },
  { companyName: 'Hammerhead Marine & Auto', monogram: 'HMA', colorHex: '#0369a1', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Outboard propulsion and coastal recreational vehicles.' },
  { companyName: 'Midwest Stamping Co', monogram: 'MSC', colorHex: '#4b5563', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Tier-1 automotive chassis components across 9 plants.' },
  { companyName: 'Bison Commercial Trucks', monogram: 'BCT', colorHex: '#92400e', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Long-haul Class 8 tractors and hydrogen rigs.' },
  { companyName: 'Vanguard HVAC & Climate', monogram: 'VHC', colorHex: '#0e7490', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 0, tagline: 'Industrial dome climate control and green chillers.' },
  { companyName: 'Buckeye Bearings & Gear', monogram: 'BBG', colorHex: '#dc2626', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Precision turbine bearings and heavy robotics gears.' },
  { companyName: 'Summit Battery Gigafactory', monogram: 'SBG', colorHex: '#10b981', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 2, tagline: 'Grid-scale lithium storage and EV cell manufacturing.' },
  { companyName: 'Liberty Rail & Locomotive', monogram: 'LRL', colorHex: '#1e3a8a', cluster: 'AUTO_MANUFACTURING', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Freight locomotives and municipal transit railcars.' },

  // CLUSTER 4: ENERGY & AEROSPACE (22 brands)
  { companyName: 'Helios Clean Energy', monogram: 'HCE', colorHex: '#eab308', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Utility-scale solar arrays and zero-carbon stadium power.' },
  { companyName: 'Centurion Aerospace', monogram: 'CAE', colorHex: '#1e3a8a', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Commercial jetliner wings and satellite launch vehicles.' },
  { companyName: 'Lone Star Grid & LNG', monogram: 'LSG', colorHex: '#d97706', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Gulf export terminals and natural gas pipelines.' },
  { companyName: 'Valkyrie Jet Propulsion', monogram: 'VJP', colorHex: '#334155', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Next-gen turbofan engines and sustainable aviation fuel.' },
  { companyName: 'Suncrest Petroleum', monogram: 'SCP', colorHex: '#ea580c', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Integrated refining and 2,800 highway fuel plazas.' },
  { companyName: 'Zephyr Wind Turbines', monogram: 'ZWT', colorHex: '#0ea5e9', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Offshore wind engineering and clean grid transmission.' },
  { companyName: 'Polaris Space Systems', monogram: 'PSS', colorHex: '#4f46e5', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 2, tagline: 'Orbital communications payloads and deep-space optics.' },
  { companyName: 'Cascade Hydro Power', monogram: 'CHP', colorHex: '#0284c7', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Pacific Northwest clean hydro utility and grid storage.' },
  { companyName: 'Permian Basin Energy', monogram: 'PBE', colorHex: '#b45309', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'Independent oilfield producer and carbon-capture leader.' },
  { companyName: 'Albatross Charter Aviation', monogram: 'ACA', colorHex: '#0369a1', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Private sports-team widebody charters and FBO terminals.' },
  { companyName: 'Solara Geothermal Corp', monogram: 'SGC', colorHex: '#16a34a', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: '24/7 baseload geothermal plants across Western states.' },
  { companyName: 'Falcon Avionics Group', monogram: 'FAG', colorHex: '#1d4ed8', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Cockpit flight decks and autonomous air-traffic radar.' },
  { companyName: 'Redwood Nuclear Fusion', monogram: 'RNF', colorHex: '#7c3aed', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 4, tagline: 'Small modular clean reactors powering regional grids.' },
  { companyName: 'Gulfstream Petrochemical', monogram: 'GPC', colorHex: '#0f766e', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Industrial polymers and coastal refining logistics.' },
  { companyName: 'Skyward Regional Airlines', monogram: 'SRA', colorHex: '#2563eb', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Center', bankruptcyRiskPct: 2, tagline: 'Direct hub-to-hub commercial flights with team lounges.' },
  { companyName: 'Horizon Fuel Cells', monogram: 'HFC', colorHex: '#0891b2', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Arena', bankruptcyRiskPct: 2, tagline: 'Green hydrogen microgrids for campuses and airports.' },
  { companyName: 'Trident Offshore Energy', monogram: 'TOE', colorHex: '#1e293b', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Deepwater engineering and maritime wind foundations.' },
  { companyName: 'Appalachian Grid Corp', monogram: 'AGC', colorHex: '#15803d', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Regulated electric utility serving 6 million households.' },
  { companyName: 'Stratosphere Air Cargo', monogram: 'SAC', colorHex: '#0369a1', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Overnight international freighter fleet and hub sorting.' },
  { companyName: 'Aegis Defense & Satellites', monogram: 'ADS', colorHex: '#475569', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 0, tagline: 'Precision orbital navigation and weather radar arrays.' },
  { companyName: 'Desert Sun Utilities', monogram: 'DSU', colorHex: '#f59e0b', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Southwest solar-plus-battery municipal power partner.' },
  { companyName: 'Pacific Jetways', monogram: 'PJW', colorHex: '#0ea5e9', cluster: 'ENERGY_AEROSPACE', sector: 'AIRLINES', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Trans-Pacific flagship airline and resort rewards club.' },

  // CLUSTER 5: BEVERAGE, HOSPITALITY & HEALTHCARE (24 brands)
  { companyName: 'Aegis Health Systems', monogram: 'AHS', colorHex: '#10b981', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Zero-default hospital network & sports medicine partner.' },
  { companyName: 'Sunbelt Resorts & Cruises', monogram: 'SRC', colorHex: '#06b6d4', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Coastal luxury resorts and vacation destination lines.' },
  { companyName: 'Golden Barley Brewing', monogram: 'GBB', colorHex: '#d97706', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Official tailgate lager & craft stadium taprooms.' },
  { companyName: 'Mercy Crest Medical', monogram: 'MCM', colorHex: '#059669', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Premier orthopedic research hospital and civic partner.' },
  { companyName: 'Palmetto Grand Hotels', monogram: 'PGH', colorHex: '#0284c7', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Convention hotels and luxury championship hospitality.' },
  { companyName: 'Summit Peak Hydration', monogram: 'SPH', colorHex: '#22c55e', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Electrolyte sideline sports drinks and recovery tonics.' },
  { companyName: 'St. Jude Beacon Clinics', monogram: 'SBC', colorHex: '#14b8a6', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Regional healthcare network beloved by community councils.' },
  { companyName: 'Coral Bay Vacations', monogram: 'CBV', colorHex: '#0ea5e9', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'All-inclusive tropical getaways and charter packages.' },
  { companyName: 'Copper Kettle Coffee Co', monogram: 'CKC', colorHex: '#92400e', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Artisan roastery with 1,900 neighborhood cafes.' },
  { companyName: 'BioPulse Sports Medicine', monogram: 'BSM', colorHex: '#0d9488', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Athletic longevity diagnostics and MRI imaging centers.' },
  { companyName: 'Red Rock Casino & Spa', monogram: 'RRC', colorHex: '#dc2626', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 2, tagline: 'Integrated entertainment resorts and arena live shows.' },
  { companyName: 'Frostline Sparkling Cola', monogram: 'FSC', colorHex: '#2563eb', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Iconic refreshment bottler across 80,000 retail doors.' },
  { companyName: 'Clearwater Orthopedics', monogram: 'CWO', colorHex: '#10b981', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Sports surgery specialists and rehab performance hubs.' },
  { companyName: 'Emerald Coast Airlines', monogram: 'ECA', colorHex: '#059669', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Sunbelt leisure carrier connecting 45 beach markets.' },
  { companyName: 'Oak Barrel Craft Spirits', monogram: 'OBC', colorHex: '#b45309', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Heritage bourbon distillery powering club-level lounges.' },
  { companyName: 'Vitality Care Partners', monogram: 'VCP', colorHex: '#0f766e', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Preventive healthcare insurance and family clinics.' },
  { companyName: 'Riviera Sky Resorts', monogram: 'RSR', colorHex: '#0891b2', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Destination golf spas and five-star stadium suites.' },
  { companyName: 'Canyon Springs Water', monogram: 'CSW', colorHex: '#38bdf8', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Alpine spring bottled water in zero-plastic aluminum.' },
  { companyName: 'Wellspring Health Group', monogram: 'WHG', colorHex: '#16a34a', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Multi-state academic medical network and trauma care.' },
  { companyName: 'Starlight Entertainment Resorts', monogram: 'SER', colorHex: '#9333ea', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Destination theme parks and live amphitheater venues.' },
  { companyName: 'Heartland Grill & Smokehouse', monogram: 'HGS', colorHex: '#b91c1c', cluster: 'BEVERAGE_HOSPITALITY', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Famous game-day barbecue chain across 30 states.' },
  { companyName: 'Samaritan Regional Medical', monogram: 'SRM', colorHex: '#047857', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Community hospital foundation with high civic trust.' },
  { companyName: 'Tropicana Bay Airways', monogram: 'TBA', colorHex: '#f59e0b', cluster: 'BEVERAGE_HOSPITALITY', sector: 'AIRLINES', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Warm-weather regional carrier and travel rewards club.' },
  { companyName: 'Apex Nutrition Labs', monogram: 'ANL', colorHex: '#22c55e', cluster: 'BEVERAGE_HOSPITALITY', sector: 'HEALTHCARE', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'NSF-certified athletic protein and electrolyte science.' },

  // CLUSTER 6: LOGISTICS & RETAIL (22 brands)
  { companyName: 'FreightLine Express', monogram: 'FLX', colorHex: '#7c3aed', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Next-day national parcel delivery and logistics hubs.' },
  { companyName: 'Heartland Market Grocers', monogram: 'HMG', colorHex: '#16a34a', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Beloved regional supermarket chain with 600 stores.' },
  { companyName: 'Timberline Home Supply', monogram: 'THS', colorHex: '#ea580c', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Lumber, hardware, and DIY warehouse megastores.' },
  { companyName: 'Anchor Port Shipping', monogram: 'APS', colorHex: '#0369a1', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Intermodal container terminals and coastal freight.' },
  { companyName: 'Prairie Fresh Foods', monogram: 'PFF', colorHex: '#15803d', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Farm-to-table regional grocers and organic bakeries.' },
  { companyName: 'SwiftRoute Logistics', monogram: 'SRL', colorHex: '#2563eb', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 1, tagline: 'Cold-chain trucking and automated fulfillment hubs.' },
  { companyName: 'Northwoods Outfitter Co', monogram: 'NWO', colorHex: '#065f46', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Outdoor sporting goods, tailgate gear, and apparel.' },
  { companyName: 'Cornerstone Hardware', monogram: 'CHW', colorHex: '#dc2626', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 0, tagline: 'Neighborhood hardware co-op across 1,400 towns.' },
  { companyName: 'BlueRibbon Supermarkets', monogram: 'BRS', colorHex: '#1d4ed8', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Family-owned supermarkets sponsoring youth football.' },
  { companyName: 'Continental Rail Freight', monogram: 'CRF', colorHex: '#334155', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Class-I freight corridors linking 40 industrial metros.' },
  { companyName: 'RedBarn Farm & Fleet', monogram: 'RBF', colorHex: '#b91c1c', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Heartland workwear, automotive, and rural supercenters.' },
  { companyName: 'MetroBox Parcel Corp', monogram: 'MBP', colorHex: '#92400e', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Center', bankruptcyRiskPct: 0, tagline: 'Same-day urban courier and e-commerce return hubs.' },
  { companyName: 'Summit Sporting Goods', monogram: 'SSG', colorHex: '#0284c7', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 1, tagline: 'Official youth league equipment and fan jersey retailer.' },
  { companyName: 'Harbor Wholesale Club', monogram: 'HWC', colorHex: '#0e7490', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 0, tagline: 'Membership warehouse clubs with tailgate bulk deals.' },
  { companyName: 'GreenValley Organics', monogram: 'GVO', colorHex: '#22c55e', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 1, tagline: 'Sustainable regional grocers and zero-waste kitchens.' },
  { companyName: 'IronHorse Trucking Co', monogram: 'IHT', colorHex: '#475569', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Arena', bankruptcyRiskPct: 1, tagline: 'Dedicated coast-to-coast dry-van carrier fleet.' },
  { companyName: 'Civic Pharmacy & Mart', monogram: 'CPM', colorHex: '#059669', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 0, tagline: 'Neighborhood drugstores and wellness retail clinics.' },
  { companyName: 'Crossroads Travel Plazas', monogram: 'CTP', colorHex: '#d97706', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Stadium', bankruptcyRiskPct: 0, tagline: 'Interstate EV superchargers and road-trip food halls.' },
  { companyName: 'Keystone Office & Supply', monogram: 'KOS', colorHex: '#4f46e5', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Center', bankruptcyRiskPct: 1, tagline: 'Commercial furnishings and stadium suite outfitter.' },
  { companyName: 'ClearStream Bottling', monogram: 'CSB', colorHex: '#0ea5e9', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Field', bankruptcyRiskPct: 0, tagline: 'Regional beverage distributor serving 14 pro venues.' },
  { companyName: 'Frontier Apparel Group', monogram: 'FAG2', colorHex: '#1e293b', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Park', bankruptcyRiskPct: 1, tagline: 'Heritage denim, cold-weather parkas, and fan gear.' },
  { companyName: 'Pacifica Cold Storage', monogram: 'PCS', colorHex: '#0369a1', cluster: 'LOGISTICS_RETAIL', sector: 'REGIONAL_GROCERY', venueSuffix: 'Dome', bankruptcyRiskPct: 0, tagline: 'Automated food distribution centers across West Coast.' },

  // CLUSTER 7: HIGH-RISK CRYPTO EXCHANGES (22 brands)
  { companyName: 'NovaCoin Global Exchange', monogram: 'NVC', colorHex: '#f59e0b', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Arena', bankruptcyRiskPct: 16, tagline: 'Sky-high cash offer backed by volatile token reserves (16% default risk!).' },
  { companyName: 'MoonVault Digital Assets', monogram: 'MVD', colorHex: '#a855f7', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Dome', bankruptcyRiskPct: 15, tagline: 'Hyper-growth Web3 derivatives exchange chasing marquee visibility.' },
  { companyName: 'KryptoPeak Trading', monogram: 'KPT', colorHex: '#ec4899', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Stadium', bankruptcyRiskPct: 18, tagline: 'Offshore perpetual futures exchange paying massive upfront bonuses.' },
  { companyName: 'ChainPulse Liquidity', monogram: 'CPL', colorHex: '#8b5cf6', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Field', bankruptcyRiskPct: 14, tagline: 'Algorithmic stablecoin issuer with aggressive stadium marketing.' },
  { companyName: 'BlockForge Markets', monogram: 'BFM', colorHex: '#f97316', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Center', bankruptcyRiskPct: 15, tagline: 'Retail crypto brokerage offering fan-token stadium perks.' },
  { companyName: 'HyperSwap Protocol', monogram: 'HSP', colorHex: '#06b6d4', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Arena', bankruptcyRiskPct: 17, tagline: 'Decentralized exchange paying 35% above market with solvency risk.' },
  { companyName: 'AetherMint Treasury', monogram: 'AMT', colorHex: '#6366f1', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Dome', bankruptcyRiskPct: 14, tagline: 'Institutional digital custody and tokenized stadium tickets.' },
  { companyName: 'VortexCoin Exchange', monogram: 'VCX', colorHex: '#ef4444', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Stadium', bankruptcyRiskPct: 18, tagline: 'High-leverage retail trading app facing regulator scrutiny.' },
  { companyName: 'Nebula Chain Financial', monogram: 'NCF', colorHex: '#7c3aed', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Field', bankruptcyRiskPct: 15, tagline: 'Layer-2 blockchain network funding celebrity sports commercials.' },
  { companyName: 'Satoshi Prime Markets', monogram: 'SPM', colorHex: '#eab308', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Arena', bankruptcyRiskPct: 16, tagline: 'Crypto lending desk paying top dollar for stadium marquees.' },
  { companyName: 'OrbitalToken Holdings', monogram: 'OTH', colorHex: '#0ea5e9', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Dome', bankruptcyRiskPct: 15, tagline: 'NFT sports collectibles and fan voting blockchain.' },
  { companyName: 'Solstice DeFi Capital', monogram: 'SDC', colorHex: '#f59e0b', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Center', bankruptcyRiskPct: 17, tagline: 'High-yield staking platform with volatile liquidity ratios.' },
  { companyName: 'QuantumBit Exchange', monogram: 'QBX', colorHex: '#10b981', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Stadium', bankruptcyRiskPct: 14, tagline: '24/7 digital asset trading desk sponsoring jersey patches.' },
  { companyName: 'ApexLedger Crypto', monogram: 'ALC', colorHex: '#3b82f6', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Field', bankruptcyRiskPct: 15, tagline: 'Global crypto debit cards and stadium merchant rebates.' },
  { companyName: 'FluxChain Ventures', monogram: 'FCV', colorHex: '#a855f7', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Arena', bankruptcyRiskPct: 16, tagline: 'Cross-chain bridge protocol chasing mainstream legitimacy.' },
  { companyName: 'ZenithCoin Clearing', monogram: 'ZCC', colorHex: '#ec4899', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Dome', bankruptcyRiskPct: 17, tagline: 'High-frequency crypto broker with aggressive naming bids.' },
  { companyName: 'CipherVault Exchange', monogram: 'CVE', colorHex: '#64748b', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Park', bankruptcyRiskPct: 14, tagline: 'Cold-storage crypto custodian expanding into pro sports.' },
  { companyName: 'LunarPay Digital', monogram: 'LPD', colorHex: '#8b5cf6', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Stadium', bankruptcyRiskPct: 16, tagline: 'Instant crypto-to-fiat checkout with high default volatility.' },
  { companyName: 'PrismBlock Exchange', monogram: 'PBX', colorHex: '#14b8a6', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Field', bankruptcyRiskPct: 15, tagline: 'Multi-asset token marketplace paying record sponsorship fees.' },
  { companyName: 'TitanHash Mining', monogram: 'THM', colorHex: '#ea580c', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Arena', bankruptcyRiskPct: 16, tagline: 'Industrial digital-asset data centers & sports sponsorships.' },
  { companyName: 'MirageCoin Global', monogram: 'MCG', colorHex: '#dc2626', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Dome', bankruptcyRiskPct: 19, tagline: 'Flashy offshore exchange offering jaw-dropping cash with 19% default risk.' },
  { companyName: 'Velox Web3 Sports', monogram: 'VWS', colorHex: '#0284c7', cluster: 'HIGH_RISK_CRYPTO', sector: 'CRYPTO_FINTECH', venueSuffix: 'Center', bankruptcyRiskPct: 14, tagline: 'Blockchain ticketing and fan-loyalty token ecosystem.' },
];

export const PROCEDURAL_CORPORATE_SPONSORS_COUNT = PROCEDURAL_CORPORATE_SPONSORS_DB.length;

// ============================================================================
// 3. PER-TEAM PROCEDURAL STADIUM, PRACTICE FACILITY, SPONSORSHIPS, DEBT & CITY HALL
// ============================================================================

const SUB_ROOM_PRIORITY_ORDER: readonly PracticeFacilitySubRoomId[] = [
  'OLYMPIC_SMART_WEIGHT_ROOM',
  'CRYO_HYPERBARIC_WING',
  'MICHELIN_DINING',
  'FAMILY_LOUNGE_DAYCARE',
  'EXECUTIVE_LOCKER_SLEEP_PODS',
];

const HISTORIC_STADIUM_TITLES = [
  'Memorial Field',
  'Founders Bowl',
  'Heritage Stadium',
  'Soldiers & Sailors Field',
  'Gridiron Cathedral',
  'Union Classic Park',
  'Civic Memorial Stadium',
  'Legion Field',
];

const COUNCIL_DISTRICTS = [
  'District 1 · Downtown Core',
  'District 2 · Waterfront & Port',
  'District 3 · Westside Labor Corridor',
  'District 4 · Northside Suburbs',
  'District 5 · Tech & University Ward',
  'District 6 · Southside Industrial',
  'District 7 · At-Large Metro',
];

const COUNCIL_IDEOLOGIES: readonly {
  label: string;
  faction: CityCouncilMember['faction'];
}[] = [
  { label: 'Pro-Stadium Booster', faction: 'Pro-Business Booster' },
  { label: 'Taxpayer Fiscal Hawk', faction: 'Fiscal Conservative' },
  { label: 'Union Labor Advocate', faction: 'Community Advocate' },
  { label: 'Transit & Green Zoning', faction: 'Community Advocate' },
  { label: 'Suburban Growth Ally', faction: 'Pro-Business Booster' },
];

const PRACTICE_WEATHER_OPTIONS: readonly WeeklyPracticeWeatherId[] = [
  'CLEAR_IDEAL',
  'HEAVY_RAIN',
  'BLIZZARD_SNOW',
  'EXTREME_HEAT',
];

function buildOfferFromSponsor(params: {
  id: string;
  brand: CorporateSponsorBrandSeed;
  assetType: NamingRightsOffer['assetType'];
  city: string;
  annualCashM: number;
  totalYears: number;
  yearsRemaining: number;
  ceoName: string;
  rng: BusinessSeededRng;
}): NamingRightsOffer {
  const { id, brand, assetType, city, annualCashM, totalYears, yearsRemaining, ceoName, rng } =
    params;
  const brandPrefix =
    assetType === 'STADIUM_MARQUEE'
      ? `${brand.companyName.split(' ')[0]} ${brand.companyName.split(' ')[1] || ''} ${brand.venueSuffix}`
          .replace(/\s+/g, ' ')
          .trim()
      : assetType === 'TRAINING_PRACTICE_PATCH'
      ? `${brand.companyName} Performance Complex (${city})`
      : `${brand.companyName} Game-Day Chest Patch`;

  return {
    id,
    assetType,
    companyName: brand.companyName,
    brandPrefix,
    patchMonogram: brand.monogram.slice(0, 3).toUpperCase(),
    patchColorHex: brand.colorHex,
    ceoName,
    ceoArchetype:
      brand.cluster === 'HIGH_RISK_CRYPTO'
        ? 'Hyper-Growth Crypto Evangelist'
        : brand.cluster === 'WALL_ST_FINTECH'
        ? 'Wall Street Institutional Titan'
        : brand.cluster === 'TECH_AI'
        ? 'Cloud & Silicon Visionary'
        : 'Regional Corporate Steward',
    ceoRelationship: rng.int(34, 72),
    sector: brand.sector,
    annualCashM: round2Num(annualCashM),
    totalYears,
    yearsRemaining,
    annualBankruptcyRiskPct: brand.bankruptcyRiskPct,
    forbesBrandEquityBonusM:
      brand.bankruptcyRiskPct >= 10
        ? rng.int(-20, 15)
        : Math.round(annualCashM * 2.4 + rng.int(10, 35)),
    puristFanMoraleDelta:
      assetType === 'GAMEDAY_JERSEY_PATCH'
        ? -6
        : brand.bankruptcyRiskPct >= 10
        ? -3
        : brand.sector === 'HEALTHCARE'
        ? 1
        : 0,
    tagline: brand.tagline,
  };
}

export interface ProceduralTeamBusinessBundle {
  businessBlueprintId: BusinessVenueBlueprintId;
  businessBlueprintTitle: string;
  businessBlueprintSummary: string;
  stadium: LeagueState['stadium'];
  pricing: LeagueState['pricing'];
  stadiumMasterPlan: StadiumMasterPlanState;
  practiceFacility: PracticeFacilityCampusState;
  namingRights: NamingRightsPortfolioState;
  creditDesk: CapitalismCreditDeskState;
  ownerPerks: OwnerPerksBudget;
  localMedia: LocalMediaRightsState;
  cityHall: LeagueState['cityHall'];
  liquidCashM: number;
  fanMorale: number;
  fanPulseLoyaltyFloorPct?: number;
  localMedianIncomeK: number;
  priceElasticityMult: number;
}

export function buildProceduralTeamBusinessAndVenueBundle(params: {
  owner: FranchiseOwner;
  blueprintId: BusinessVenueBlueprintId;
  seasonYear: number;
  teamPresidentCorporateRating: number;
  rng: BusinessSeededRng;
  usedFullNames: Set<string>;
  usedActiveStadiumSponsors: Set<string>;
  generateUniquePersonName: UniquePersonNameFn;
  templateCityHall: LeagueState['cityHall'];
  templateStadiumMasterPlan: StadiumMasterPlanState;
  templateLocalMedia: LocalMediaRightsState;
}): ProceduralTeamBusinessBundle {
  const {
    owner,
    blueprintId,
    seasonYear,
    teamPresidentCorporateRating,
    rng,
    usedFullNames,
    usedActiveStadiumSponsors,
    generateUniquePersonName,
    templateCityHall,
    templateStadiumMasterPlan,
    templateLocalMedia,
  } = params;

  const bp = BUSINESS_VENUE_BLUEPRINTS_META[blueprintId];

  // Market & Income Calibration (local median household income drives price elasticity!)
  const incomeRange: [number, number] =
    owner.market === 'Mega'
      ? [92, 118]
      : owner.market === 'Large'
      ? [76, 98]
      : owner.market === 'Medium'
      ? [62, 82]
      : [52, 70];
  const localMedianIncomeK = rng.int(incomeRange[0], incomeRange[1]);
  const priceElasticityMult = round2Num(clampNum(0.84 + ((localMedianIncomeK - 52) / 66) * 0.4, 0.84, 1.24));

  const marketMult =
    owner.market === 'Mega' ? 1.28 : owner.market === 'Large' ? 1.12 : owner.market === 'Medium' ? 0.98 : 0.86;
  const presMult = 0.85 + (teamPresidentCorporateRating / 100) * 0.3;

  // --------------------------------------------------------------------------
  // A. CORPORATE SPONSORSHIP & NAMING RIGHTS (160+ DB, ZERO SHARED STADIUM SPONSORS)
  // --------------------------------------------------------------------------
  const unusedPreferred = PROCEDURAL_CORPORATE_SPONSORS_DB.filter(
    (b) => b.cluster === bp.preferredSectorCluster && !usedActiveStadiumSponsors.has(b.companyName)
  );
  const unusedAny = PROCEDURAL_CORPORATE_SPONSORS_DB.filter(
    (b) => !usedActiveStadiumSponsors.has(b.companyName)
  );

  const pickUnusedSponsor = (preferPreferred: boolean): CorporateSponsorBrandSeed => {
    const pool = preferPreferred && unusedPreferred.length > 0 ? unusedPreferred : unusedAny;
    const chosen = rng.pick(pool.length > 0 ? pool : PROCEDURAL_CORPORATE_SPONSORS_DB);
    return chosen;
  };

  let activeStadiumDeal: NamingRightsOffer | null = null;
  let stadiumDisplayName = `${owner.city} ${rng.pick(HISTORIC_STADIUM_TITLES)}`;

  if (!bp.historicUnbrandedStadium && bp.namingRightsAnnualM > 0) {
    const stadiumSponsor = pickUnusedSponsor(true);
    usedActiveStadiumSponsors.add(stadiumSponsor.companyName);
    const dealYears = Math.max(bp.namingRightsYearsLeft + rng.int(2, 6), bp.namingRightsYearsLeft);
    const stadiumCeo = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: true,
      allowSuffix: false,
    });
    const scaledAnnualM = round2Num(bp.namingRightsAnnualM * (0.94 + rng.next() * 0.14));
    activeStadiumDeal = buildOfferFromSponsor({
      id: `nr_active_stad_${owner.abbr.toLowerCase()}`,
      brand: stadiumSponsor,
      assetType: 'STADIUM_MARQUEE',
      city: owner.city,
      annualCashM: scaledAnnualM,
      totalYears: dealYears,
      yearsRemaining: bp.namingRightsYearsLeft,
      ceoName: stadiumCeo,
      rng,
    });
    stadiumDisplayName = `${stadiumSponsor.companyName.split(' ')[0]} ${stadiumSponsor.venueSuffix} at ${owner.city}`;
    activeStadiumDeal.brandPrefix = stadiumDisplayName;
  } else {
    // Historic Unbranded Football Cathedral
    stadiumDisplayName = `${owner.city} ${rng.pick(HISTORIC_STADIUM_TITLES)}`;
  }

  // Unique Training / Practice Patch Partner
  const trainingPool = PROCEDURAL_CORPORATE_SPONSORS_DB.filter(
    (b) => b.companyName !== activeStadiumDeal?.companyName
  );
  const trainingBrand = rng.pick(trainingPool);
  const trainingCeo = generateUniquePersonName(rng, usedFullNames, {
    allowFemaleFirst: true,
    allowSuffix: false,
  });
  const activeTrainingPatchDeal = buildOfferFromSponsor({
    id: `nr_active_train_${owner.abbr.toLowerCase()}`,
    brand: trainingBrand,
    assetType: 'TRAINING_PRACTICE_PATCH',
    city: owner.city,
    annualCashM: round2Num((5.5 + rng.next() * 5.0) * marketMult * presMult),
    totalYears: rng.int(4, 8),
    yearsRemaining: rng.int(2, 6),
    ceoName: trainingCeo,
    rng,
  });

  // Optional Active Game-Day Jersey Patch (Crown Jewel Megaplex & Mega-Market FinTech Colossus)
  let activeGameDayPatchDeal: NamingRightsOffer | null = null;
  if (bp.hasActiveGameDayJerseyPatch && bp.jerseyPatchAnnualM > 0) {
    const patchPool = trainingPool.filter((b) => b.companyName !== trainingBrand.companyName);
    const patchBrand = rng.pick(patchPool);
    const patchCeo = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: true,
      allowSuffix: false,
    });
    activeGameDayPatchDeal = buildOfferFromSponsor({
      id: `nr_active_jersey_${owner.abbr.toLowerCase()}`,
      brand: patchBrand,
      assetType: 'GAMEDAY_JERSEY_PATCH',
      city: owner.city,
      annualCashM: round2Num(bp.jerseyPatchAnnualM * (0.95 + rng.next() * 0.12)),
      totalYears: 6,
      yearsRemaining: rng.int(3, 5),
      ceoName: patchCeo,
      rng,
    });
  }

  // 6 Unique Incoming Regional Sponsor Bids scaled to team Market Size, Fan Pulse & Team President rating
  const usedInTeamPortfolio = new Set<string>([
    ...(activeStadiumDeal ? [activeStadiumDeal.companyName] : []),
    activeTrainingPatchDeal.companyName,
    ...(activeGameDayPatchDeal ? [activeGameDayPatchDeal.companyName] : []),
  ]);
  const offerCandidates = rng
    .shuffle(
      PROCEDURAL_CORPORATE_SPONSORS_DB.filter(
        (b) => !usedInTeamPortfolio.has(b.companyName) && !usedActiveStadiumSponsors.has(b.companyName)
      )
    )
    .slice(0, 6);

  const availableOffers: NamingRightsOffer[] = offerCandidates.map((brand, idx) => {
    const assetType: NamingRightsOffer['assetType'] =
      idx < 3
        ? 'STADIUM_MARQUEE'
        : idx < 5
        ? 'TRAINING_PRACTICE_PATCH'
        : 'GAMEDAY_JERSEY_PATCH';
    const baseCash =
      assetType === 'STADIUM_MARQUEE'
        ? brand.cluster === 'HIGH_RISK_CRYPTO'
          ? 34 + rng.next() * 14
          : 18 + rng.next() * 18
        : assetType === 'GAMEDAY_JERSEY_PATCH'
        ? 16 + rng.next() * 14
        : 6 + rng.next() * 6;
    const totalYrs = assetType === 'STADIUM_MARQUEE' ? rng.int(8, 15) : rng.int(3, 6);
    const ceo = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: true,
      allowSuffix: false,
    });
    return buildOfferFromSponsor({
      id: `nr_bid_${owner.abbr.toLowerCase()}_${idx + 1}`,
      brand,
      assetType,
      city: owner.city,
      annualCashM: baseCash * marketMult * presMult,
      totalYears: totalYrs,
      yearsRemaining: totalYrs,
      ceoName: ceo,
      rng,
    });
  });

  const namingRights: NamingRightsPortfolioState = {
    activeStadiumDeal,
    activeTrainingPatchDeal,
    activeGameDayPatchDeal,
    gameDayJerseyPatchLegalized: bp.hasActiveGameDayJerseyPatch,
    availableOffers,
    cryptoDefaultCount: 0,
  };

  // --------------------------------------------------------------------------
  // B. STADIUM HARDWARE, CAPACITY, PRICING & MASTER PLAN (PER-TEAM)
  // --------------------------------------------------------------------------
  const totalCap = bp.totalCapacity + rng.int(-1500, 1500);
  const suiteCap = bp.luxurySuitesCount * 32; // ~32 seats/box avg across suites
  const clubCap = Math.round(totalCap * 0.17);
  const lowerCap = Math.max(36000, totalCap - clubCap - suiteCap);

  const computedAgeYears =
    bp.id === 'AGING_LEASE_CRISIS_BOWL'
      ? 35 + rng.int(0, 3) * 3
      : bp.stadiumAgeYears;
  const structuralMax = computeStructuralMaxCondition(computedAgeYears);
  const clampedCond = Math.min(
    structuralMax,
    clampNum(bp.stadiumCondition + rng.int(-2, 2), 45, 98)
  );

  const stadium: LeagueState['stadium'] = {
    name: stadiumDisplayName,
    lowerCap,
    clubCap,
    suiteCap,
    luxurySuitesCount: bp.luxurySuitesCount,
    condition: clampedCond,
    trainingGrade: bp.trainingGrade,
    medicalGrade: bp.medicalGrade,
    roofType: bp.roofType,
    stadiumAgeYears: computedAgeYears,
    leaseYearsRemaining: bp.leaseYearsRemaining,
    structuralMaxCondition: structuralMax,
  };

  const pricing: LeagueState['pricing'] = {
    lowerTicket: Math.round(clampNum(95 * priceElasticityMult + (stadium.condition - 70) * 0.65, 68, 185)),
    clubTicket: Math.round(clampNum(235 * priceElasticityMult + (stadium.condition - 70) * 1.4, 165, 420)),
    suiteTicket: Math.round(clampNum(620 * priceElasticityMult + (bp.luxurySuitesCount - 90) * 1.5, 420, 1250)),
    concessions: Math.round(clampNum(21 * priceElasticityMult, 15, 34)),
    parking: Math.round(clampNum(40 * priceElasticityMult, 25, 75)),
    merch: Math.round(clampNum(62 * priceElasticityMult, 48, 88)),
  };

  // Unique Suburban / Cross-Border Rival Mayor pulled from global usedFullNames registry!
  const suburbanMayorPerson = generateUniquePersonName(rng, usedFullNames, {
    allowFemaleFirst: true,
    allowSuffix: false,
  });

  const stadiumMasterPlan: StadiumMasterPlanState = {
    ...templateStadiumMasterPlan,
    stadiumAgeYears: computedAgeYears,
    leaseYearsRemaining: bp.leaseYearsRemaining,
    structuralMaxCondition: structuralMax,
    nonRelocationClauseActive: bp.leaseYearsRemaining > 2,
    nonRelocationBreakPenaltyM: bp.leaseYearsRemaining <= 2 ? 45.0 : Math.min(260, bp.leaseYearsRemaining * 16),
    suburbanMayorName: `Mayor ${suburbanMayorPerson.replace(/^(Mayor\s+)+/i, '')} (${owner.city} Metro Suburbs)`,
    suburbanMayorRelationship: bp.id === 'AGING_LEASE_CRISIS_BOWL' ? rng.int(64, 82) : rng.int(40, 66),
    negotiatedPublicSubsidyPct: bp.councilYesVotesTarget >= 5 ? 60 : bp.councilYesVotesTarget <= 2 ? 35 : 50,
    activeConstructionProject: null,
  };

  // --------------------------------------------------------------------------
  // C. PRACTICE FACILITY & HQ CAMPUS (TIERS 1-4 + 0-4 SUB-ROOMS)
  // --------------------------------------------------------------------------
  const subRooms: Record<PracticeFacilitySubRoomId, boolean> = {
    MICHELIN_DINING: false,
    CRYO_HYPERBARIC_WING: false,
    OLYMPIC_SMART_WEIGHT_ROOM: false,
    FAMILY_LOUNGE_DAYCARE: false,
    EXECUTIVE_LOCKER_SLEEP_PODS: false,
  };
  for (let i = 0; i < bp.ownedSubRoomsCount; i++) {
    subRooms[SUB_ROOM_PRIORITY_ORDER[i]] = true;
  }

  const tierCampusLabel =
    bp.practiceFacilityTier === 4
      ? `The ${owner.name} Star · 20,000-Seat HQ Mini-Stadium`
      : bp.practiceFacilityTier === 3
      ? `${owner.city} ${owner.name} 6,000-Seat Performance Center`
      : bp.practiceFacilityTier === 2
      ? `${owner.city} ${owner.name} Indoor Practice Bubble`
      : `${owner.city} ${owner.name} Outdoor Fields & Modular Compound`;

  const practiceFacility: PracticeFacilityCampusState = {
    tier: bp.practiceFacilityTier,
    campusName: tierCampusLabel,
    isdCoFundingApproved: bp.practiceFacilityTier === 4,
    accessPolicy: bp.practiceAccessPolicy,
    subRooms,
    bookedEventsSeasonYear: seasonYear,
    bookedEventsThisSeason: {
      COLLEGE_BOWL_GAME: false,
      EAST_WEST_SHRINE_BOWL: false,
      HS_STATE_CHAMPIONSHIPS_ISD: bp.practiceFacilityTier === 4,
      ARENA_CONCERT_COMBAT_TOUR: false,
      VIP_TRAINING_CAMP_DECKS: bp.practiceAccessPolicy === 'VIP_COUNTRY_CLUB',
    },
    shrineBowlRevealedCount: 0,
    shrineBowlRevealedProspectNames: [],
    currentWeekWeather: rng.pick(PRACTICE_WEATHER_OPTIONS),
    spyLeakTriggeredWeek: null,
    totalUnsharedEventCashLifetimeM: bp.practiceFacilityTier === 4 ? round2Num(24 + rng.next() * 18) : 0,
  };

  // --------------------------------------------------------------------------
  // D. CREDIT DESK, 4-LENDER LOANS & DEBT LEDGER (PER-TEAM)
  // --------------------------------------------------------------------------
  const activeLoans: CapitalismLoanNote[] = [];
  let baselineSyndicateDebtM = 0;

  if (bp.startingDebtM === 0) {
    baselineSyndicateDebtM = 0;
  } else if (bp.id === 'DISTRESSED_LBO_DEBT_BOMB') {
    baselineSyndicateDebtM = 140.0;
    const lboPrincipal = 400.0;
    const weeklyLbo = round2Num((lboPrincipal + lboPrincipal * 0.092 * 5 * 0.65) / (10 * 18));
    activeLoans.push({
      id: `loan_lbo_${owner.abbr.toLowerCase()}`,
      lenderType: 'WALL_STREET_SYNDICATE_BANK',
      lenderName: `${owner.city} Leveraged Buyout Senior Debt Tranche`,
      originalPrincipalM: lboPrincipal,
      remainingBalanceM: lboPrincipal,
      aprPct: 9.2,
      termYears: 10,
      weeklyPaymentM: weeklyLbo,
      createdWeek: 1,
      seasonYear,
      covenantNote: 'High-yield LBO acquisition note — BB junk rating requires urgent restructuring or equity injection.',
    });
  } else if (bp.startingDebtM >= 250) {
    baselineSyndicateDebtM = 95.0;
    const stadiumLoanPrincipal = round2Num(bp.startingDebtM - baselineSyndicateDebtM);
    const apr = bp.creditRating === 'AAA' ? 4.4 : 5.6;
    const weeklyPmt = round2Num((stadiumLoanPrincipal + stadiumLoanPrincipal * (apr / 100) * 5 * 0.65) / (15 * 18));
    activeLoans.push({
      id: `loan_stad_${owner.abbr.toLowerCase()}`,
      lenderType: 'LEAGUE_COMMISSIONER_ADVANCE',
      lenderName: `${owner.city} Megaplex Revenue Bond Facility`,
      originalPrincipalM: stadiumLoanPrincipal,
      remainingBalanceM: stadiumLoanPrincipal,
      aprPct: apr,
      termYears: 15,
      weeklyPaymentM: weeklyPmt,
      createdWeek: 1,
      seasonYear,
      covenantNote: 'Long-term stadium construction financing amortized over 15 seasons.',
    });
  } else {
    baselineSyndicateDebtM = bp.startingDebtM;
  }

  const activeLoansTotalM = round2Num(activeLoans.reduce((s, l) => s + l.remainingBalanceM, 0));
  const totalFranchiseDebtM = round2Num(baselineSyndicateDebtM + activeLoansTotalM);
  const weeklyBaselineOutflowM =
    baselineSyndicateDebtM > 0
      ? round2Num(Math.min(baselineSyndicateDebtM, 0.85) + baselineSyndicateDebtM * 0.0025)
      : 0;
  const weeklyDebtServiceOutflowM = round2Num(
    weeklyBaselineOutflowM + activeLoans.reduce((s, l) => s + l.weeklyPaymentM, 0)
  );

  const creditDesk: CapitalismCreditDeskState = {
    creditRating: bp.creditRating,
    baselineSyndicateDebtM,
    totalFranchiseDebtM,
    leagueDebtCeilingM: 700.0,
    weeklyDebtServiceOutflowM,
    activeLoans,
    leagueAusterityMandateActive: totalFranchiseDebtM >= 520,
    municipalTicketCapActive: false,
    namingRightsFactoredThroughYear: null,
    ownerEquityStakePct: bp.id === 'DISTRESSED_LBO_DEBT_BOMB' ? 80 : 100,
    marginCallActive: false,
    marginCallWeeksRemaining: 2,
    marginCallTriggeredReason: null,
    insolvencyCrisisModalOpen: false,
    artModellRelocationPenaltyPts: 0,
    formerCityHeritageLeftBehind: null,
    forcedSaleGameOver: null,
  };

  // --------------------------------------------------------------------------
  // E. 32 UNIQUE CITY HALLS (MAYOR + 7 COUNCILORS WITH EXACT IDEOLOGY & VOTE SPLIT)
  // --------------------------------------------------------------------------
  const mayorPerson = generateUniquePersonName(rng, usedFullNames, {
    allowFemaleFirst: true,
    allowSuffix: false,
  });
  const mayorApproval = rng.int(bp.mayorApprovalRange[0], bp.mayorApprovalRange[1]);

  // Calibrate 7 seats so `councilYesVotesTarget` start >= 58 (YES) and the remainder start 26..48 (NO)
  const seatIndices = rng.shuffle([0, 1, 2, 3, 4, 5, 6]);
  const yesSeatSet = new Set(seatIndices.slice(0, bp.councilYesVotesTarget));

  const council: CityCouncilMember[] = COUNCIL_DISTRICTS.map((district, idx) => {
    const isFemale = idx % 2 === 1;
    const prefix = isFemale ? 'Councilwoman' : 'Councilman';
    const personName = generateUniquePersonName(rng, usedFullNames, {
      allowFemaleFirst: isFemale,
      allowSuffix: false,
    });
    const isYes = yesSeatSet.has(idx);
    const chosenIdeology =
      idx === 0 || idx === 1
        ? COUNCIL_IDEOLOGIES.find((ci) => ci.label === bp.councilPrimaryIdeology) ||
          rng.pick(COUNCIL_IDEOLOGIES)
        : rng.pick(COUNCIL_IDEOLOGIES);

    return {
      id: `council_${owner.abbr.toLowerCase()}_${idx + 1}`,
      name: `${prefix} ${personName}`,
      district,
      faction: chosenIdeology.faction,
      ideologyLabel: chosenIdeology.label,
      supportScore: isYes ? rng.int(60, 88) : rng.int(26, 48),
      relationship: isYes ? rng.int(20, 68) : rng.int(-45, 8),
    };
  });

  const cityHall: LeagueState['cityHall'] = {
    ...templateCityHall,
    mayorName: `Mayor ${mayorPerson} (${owner.city})`,
    mayorApproval,
    politicalCapital: clampNum(Math.round(mayorApproval * 0.9), 20, 95),
    council,
    taxAbatementActive: bp.taxAbatementInitiallyActive,
    transitGrantActive: bp.id === 'TECH_CORRIDOR_INNOVATION_DOME' || bp.id === 'CROWN_JEWEL_MEGAPLEX',
    hotelCoFundAvailable: bp.id === 'SUNBELT_CANOPY_TOURISM_HUB',
    entertainmentDistrictActive: bp.id === 'CROWN_JEWEL_MEGAPLEX',
    relocationThreatActive: bp.id === 'AGING_LEASE_CRISIS_BOWL',
    localMedianIncomeK,
    priceElasticityMult,
  };

  // Liquid Cash & Fan Pulse calibrated to blueprint
  const marketCashBase =
    owner.market === 'Mega' ? 118 : owner.market === 'Large' ? 96 : owner.market === 'Medium' ? 80 : 68;
  const liquidCashM = round2Num(
    bp.liquidCashOverrideM !== null
      ? bp.liquidCashOverrideM + rng.int(-4, 5)
      : marketCashBase + rng.int(-6, 8)
  );
  const fanMorale = bp.fanPulseLoyaltyFloorPct
    ? Math.max(bp.fanPulseLoyaltyFloorPct, 94)
    : clampNum(Math.round(bp.stadiumCondition * 0.6 + 24 + rng.int(-5, 6)), 48, 96);

  return {
    businessBlueprintId: bp.id,
    businessBlueprintTitle: bp.title,
    businessBlueprintSummary: bp.summary,
    stadium,
    pricing,
    stadiumMasterPlan,
    practiceFacility,
    namingRights,
    creditDesk,
    ownerPerks: { ...bp.ownerPerks },
    localMedia: templateLocalMedia,
    cityHall,
    liquidCashM,
    fanMorale,
    fanPulseLoyaltyFloorPct: bp.fanPulseLoyaltyFloorPct,
    localMedianIncomeK,
    priceElasticityMult,
  };
}

// ============================================================================
// 4. QA SMOKE TEST AUDITOR (UPDATE 3.5.0)
// ============================================================================

export function audit32TeamBusinessAndVenuesUniqueness(state: LeagueState): {
  teamCount: number;
  uniqueStadiumNamesCount: number;
  distinctStadiumConditionsCount: number;
  distinctRoofTypesCount: number;
  distinctFacilityTiersCount: number;
  duplicateActiveStadiumSponsors: number;
  distinctCreditRatingsCount: number;
  distinctDebtLevelsCount: number;
  uniquePoliticiansCount: number;
  duplicatePoliticianNames: number;
  uniqueCorporateSponsorsCatalogCount: number;
  passed: boolean;
} {
  const orgMap: Record<string, TeamFullOrganization> = state.allTeamsLeagueRosters || {};
  const teamIds = Object.keys(orgMap);

  const stadiumNames = new Set<string>();
  const conditions = new Set<number>();
  const roofTypes = new Set<string>();
  const facilityTiers = new Set<number>();
  const activeStadiumSponsors = new Set<string>();
  let duplicateActiveStadiumSponsors = 0;
  const creditRatings = new Set<string>();
  const debtLevels = new Set<number>();
  const politicianNames = new Set<string>();
  let duplicatePoliticianNames = 0;

  const trackPolitician = (rawName: string | undefined) => {
    if (!rawName) return;
    // Strip prefixes like "Mayor " / "Councilman " / "Councilwoman " and "(City)" suffixes
    const normalized = rawName
      .replace(/^(Mayor|Councilman|Councilwoman)\s+/i, '')
      .replace(/\s*\([^)]*\)\s*$/g, '')
      .trim()
      .toLowerCase();
    if (!normalized) return;
    if (politicianNames.has(normalized)) {
      duplicatePoliticianNames += 1;
    } else {
      politicianNames.add(normalized);
    }
  };

  teamIds.forEach((tid) => {
    const org = orgMap[tid];
    if (!org) return;

    if (org.stadium?.name) stadiumNames.add(org.stadium.name.trim().toLowerCase());
    if (typeof org.stadium?.condition === 'number') conditions.add(org.stadium.condition);
    if (org.stadium?.roofType) roofTypes.add(org.stadium.roofType);
    if (org.practiceFacility?.tier) facilityTiers.add(org.practiceFacility.tier);

    const activeSponsorCompany = org.namingRights?.activeStadiumDeal?.companyName;
    if (activeSponsorCompany) {
      const sponsorKey = activeSponsorCompany.trim().toLowerCase();
      if (activeStadiumSponsors.has(sponsorKey)) {
        duplicateActiveStadiumSponsors += 1;
      } else {
        activeStadiumSponsors.add(sponsorKey);
      }
    }

    if (org.creditDesk?.creditRating) creditRatings.add(org.creditDesk.creditRating);
    if (typeof org.creditDesk?.totalFranchiseDebtM === 'number') {
      debtLevels.add(Math.round(org.creditDesk.totalFranchiseDebtM));
    }

    trackPolitician(org.cityHall?.mayorName);
    trackPolitician(org.stadiumMasterPlan?.suburbanMayorName);
    (org.cityHall?.council || []).forEach((c) => trackPolitician(c.name));
  });

  const passed =
    teamIds.length >= 32 &&
    stadiumNames.size >= 30 &&
    conditions.size >= 6 &&
    roofTypes.size >= 4 &&
    facilityTiers.size === 4 &&
    duplicateActiveStadiumSponsors === 0 &&
    creditRatings.size >= 3 &&
    debtLevels.size >= 6 &&
    politicianNames.size >= 256 &&
    duplicatePoliticianNames === 0;

  return {
    teamCount: teamIds.length,
    uniqueStadiumNamesCount: stadiumNames.size,
    distinctStadiumConditionsCount: conditions.size,
    distinctRoofTypesCount: roofTypes.size,
    distinctFacilityTiersCount: facilityTiers.size,
    duplicateActiveStadiumSponsors,
    distinctCreditRatingsCount: creditRatings.size,
    distinctDebtLevelsCount: debtLevels.size,
    uniquePoliticiansCount: politicianNames.size,
    duplicatePoliticianNames,
    uniqueCorporateSponsorsCatalogCount: PROCEDURAL_CORPORATE_SPONSORS_COUNT,
    passed,
  };
}

// ============================================================================
// 5. PATCH 3.6.1: ENUM MIGRATION & FULL ROOT-STATE BLUEPRINT HYDRATION
// ============================================================================

export function normalizePracticeFacilityAccessPolicy(
  rawPolicy: string | undefined | null
): PracticeFacilityAccessPolicy {
  if (rawPolicy === 'VIP_COUNTRY_CLUB' || rawPolicy === 'COUNTRY_CLUB_TOURS') {
    return 'VIP_COUNTRY_CLUB';
  }
  return 'IRONCLAD_BUNKER';
}

/**
 * Resolves the exact BusinessVenueBlueprintSpec for a team by blueprintId, title, or deterministic index.
 */
function resolveBlueprintSpecForTeam(
  state: LeagueState,
  teamId: string
): BusinessVenueBlueprintSpec {
  const org = state.allTeamsLeagueRosters?.[teamId];
  const owner = state.owners.find((o) => o.id === teamId) || state.owners[0];
  const byId = org?.businessBlueprintId || owner?.businessBlueprintId;
  if (byId && BUSINESS_VENUE_BLUEPRINTS_META[byId]) {
    return BUSINESS_VENUE_BLUEPRINTS_META[byId];
  }
  const byTitle = (org?.businessBlueprintTitle || owner?.businessBlueprintTitle || '').trim().toLowerCase();
  if (byTitle) {
    const matched = Object.values(BUSINESS_VENUE_BLUEPRINTS_META).find(
      (b) => b.title.toLowerCase() === byTitle
    );
    if (matched) return matched;
  }
  const idx = Math.max(0, state.owners.findIndex((o) => o.id === teamId));
  const fallbackId = BUSINESS_VENUE_BLUEPRINT_ORDER[idx % BUSINESS_VENUE_BLUEPRINT_ORDER.length];
  return BUSINESS_VENUE_BLUEPRINTS_META[fallbackId];
}

/**
 * Guarantees that ALL root-level business, stadium, practice facility, corporate naming rights,
 * credit/debt desk, and City Hall fields match the active user team's Business & Venue Blueprint
 * (fixing legacy saves where root fields remained stuck on Tier-1 / null-sponsor / default-debt fallbacks).
 */
export function syncRootStateFromBusinessBlueprint(state: LeagueState): {
  nextState: LeagueState;
  hydratedChanges: string[];
} {
  const hydratedChanges: string[] = [];
  const teamId = state.userTeamId;
  const owner = state.owners.find((o) => o.id === teamId) || state.owners[0];
  if (!owner) return { nextState: state, hydratedChanges };

  const orgMap: Record<string, TeamFullOrganization> = { ...(state.allTeamsLeagueRosters || {}) };
  const org = orgMap[teamId];
  const bp = resolveBlueprintSpecForTeam(state, teamId);

  // 1. Migrate legacy Practice Facility accessPolicy strings across ALL 32 orgs
  Object.keys(orgMap).forEach((tid) => {
    const o = orgMap[tid];
    if (o?.practiceFacility) {
      const norm = normalizePracticeFacilityAccessPolicy(o.practiceFacility.accessPolicy);
      if (o.practiceFacility.accessPolicy !== norm) {
        orgMap[tid] = {
          ...o,
          practiceFacility: {
            ...o.practiceFacility,
            accessPolicy: norm,
          },
        };
      }
    }
  });

  // 2. Hydrate Root Practice Facility (Tier, Sub-Rooms, Access Policy) from Blueprint / Org
  const curPf = state.practiceFacility;
  const curSubRoomCount = curPf?.subRooms
    ? Object.values(curPf.subRooms).filter(Boolean).length
    : 0;
  const orgPf = org?.practiceFacility;

  const pfIsStaleFallback =
    !curPf ||
    (bp.practiceFacilityTier > 1 && curPf.tier === 1) ||
    (bp.ownedSubRoomsCount > 0 && curSubRoomCount === 0 && curPf.tier < bp.practiceFacilityTier);

  let nextPf: PracticeFacilityCampusState;
  if (pfIsStaleFallback) {
    if (orgPf && orgPf.tier === bp.practiceFacilityTier) {
      nextPf = {
        ...orgPf,
        accessPolicy: normalizePracticeFacilityAccessPolicy(orgPf.accessPolicy),
      };
    } else {
      const freshSubRooms: Record<PracticeFacilitySubRoomId, boolean> = {
        MICHELIN_DINING: false,
        CRYO_HYPERBARIC_WING: false,
        OLYMPIC_SMART_WEIGHT_ROOM: false,
        FAMILY_LOUNGE_DAYCARE: false,
        EXECUTIVE_LOCKER_SLEEP_PODS: false,
      };
      for (let i = 0; i < bp.ownedSubRoomsCount; i++) {
        freshSubRooms[SUB_ROOM_PRIORITY_ORDER[i]] = true;
      }
      const campusName =
        bp.practiceFacilityTier === 4
          ? `The ${owner.name} Star · 20,000-Seat HQ Mini-Stadium`
          : bp.practiceFacilityTier === 3
          ? `${owner.city} ${owner.name} 6,000-Seat Performance Center`
          : bp.practiceFacilityTier === 2
          ? `${owner.city} ${owner.name} Indoor Practice Bubble`
          : `${owner.city} ${owner.name} Outdoor Fields & Modular Compound`;
      nextPf = {
        ...(curPf || {
          bookedEventsSeasonYear: state.seasonYear,
          bookedEventsThisSeason: {
            COLLEGE_BOWL_GAME: false,
            EAST_WEST_SHRINE_BOWL: false,
            HS_STATE_CHAMPIONSHIPS_ISD: bp.practiceFacilityTier === 4,
            ARENA_CONCERT_COMBAT_TOUR: false,
            VIP_TRAINING_CAMP_DECKS: bp.practiceAccessPolicy === 'VIP_COUNTRY_CLUB',
          },
          shrineBowlRevealedCount: 0,
          shrineBowlRevealedProspectNames: [],
          currentWeekWeather: 'CLEAR_IDEAL' as WeeklyPracticeWeatherId,
          spyLeakTriggeredWeek: null,
          totalUnsharedEventCashLifetimeM: bp.practiceFacilityTier === 4 ? 30 : 0,
        }),
        tier: bp.practiceFacilityTier,
        campusName,
        isdCoFundingApproved: bp.practiceFacilityTier === 4,
        accessPolicy: normalizePracticeFacilityAccessPolicy(bp.practiceAccessPolicy),
        subRooms: freshSubRooms,
      };
    }
    hydratedChanges.push(
      `Hydrated Practice Facility to Tier ${nextPf.tier} (${Object.values(nextPf.subRooms).filter(Boolean).length} sub-rooms, ${nextPf.accessPolicy}) per ${bp.title}`
    );
  } else {
    const normalizedPolicy = normalizePracticeFacilityAccessPolicy(curPf.accessPolicy);
    nextPf =
      normalizedPolicy !== curPf.accessPolicy
        ? { ...curPf, accessPolicy: normalizedPolicy }
        : curPf;
    if (normalizedPolicy !== curPf.accessPolicy) {
      hydratedChanges.push(`Migrated practiceFacilityAccessPolicy to ${normalizedPolicy}`);
    }
  }

  // 3. Hydrate Active Stadium Sponsor & Naming Rights (required for ALL blueprints except Historic Unbranded Cathedral)
  let nextNamingRights: NamingRightsPortfolioState = state.namingRights;
  const needsSponsorHydration =
    !bp.historicUnbrandedStadium &&
    bp.namingRightsAnnualM > 0 &&
    !state.namingRights?.activeStadiumDeal;

  if (needsSponsorHydration) {
    if (org?.namingRights?.activeStadiumDeal) {
      nextNamingRights = {
        ...org.namingRights,
      };
    } else {
      // Collect active sponsors used by other 31 teams to guarantee zero collision
      const usedCompanies = new Set<string>();
      Object.values(orgMap).forEach((o) => {
        if (o.teamId !== teamId && o.namingRights?.activeStadiumDeal?.companyName) {
          usedCompanies.add(o.namingRights.activeStadiumDeal.companyName.toLowerCase());
        }
      });
      const preferredBrand =
        PROCEDURAL_CORPORATE_SPONSORS_DB.find(
          (b) => b.cluster === bp.preferredSectorCluster && !usedCompanies.has(b.companyName.toLowerCase())
        ) ||
        PROCEDURAL_CORPORATE_SPONSORS_DB.find(
          (b) => !usedCompanies.has(b.companyName.toLowerCase())
        ) ||
        PROCEDURAL_CORPORATE_SPONSORS_DB[0];

      const hydratedDeal: NamingRightsOffer = {
        id: `nr_bp_hydrated_${owner.abbr.toLowerCase()}_${preferredBrand.monogram.toLowerCase()}`,
        assetType: 'STADIUM_MARQUEE',
        companyName: preferredBrand.companyName,
        brandPrefix: `${preferredBrand.companyName} Field`,
        patchMonogram: preferredBrand.monogram,
        patchColorHex: preferredBrand.colorHex,
        ceoName: `${owner.city} Executive Chairman`,
        ceoArchetype: 'Blue-Chip Corporate Partner',
        ceoRelationship: 68,
        sector: preferredBrand.sector,
        annualCashM: bp.namingRightsAnnualM,
        totalYears: Math.max(1, bp.namingRightsYearsLeft),
        yearsRemaining: Math.max(1, bp.namingRightsYearsLeft),
        annualBankruptcyRiskPct: preferredBrand.bankruptcyRiskPct,
        forbesBrandEquityBonusM: Math.round(bp.namingRightsAnnualM * 1.4),
        puristFanMoraleDelta: preferredBrand.bankruptcyRiskPct === 0 ? 1 : -2,
        tagline: preferredBrand.tagline,
      };
      nextNamingRights = {
        ...state.namingRights,
        activeStadiumDeal: hydratedDeal,
      };
    }
    hydratedChanges.push(
      `Hydrated activeStadiumSponsor to ${nextNamingRights.activeStadiumDeal?.companyName} ($${nextNamingRights.activeStadiumDeal?.annualCashM.toFixed(1)}M/yr) per ${bp.title}`
    );
  }

  // 4. Hydrate Credit Desk / Debt Ledger if root remained stuck on legacy default ($120M / ~$104M) on a distinct blueprint
  const baseCreditDesk: CapitalismCreditDeskState = state.creditDesk ||
    org?.creditDesk || {
      creditRating: bp.creditRating,
      leagueDebtCeilingM: 600,
      baselineSyndicateDebtM: bp.startingDebtM,
      totalFranchiseDebtM: bp.startingDebtM,
      ownerEquityStakePct: 100,
      privateEquitySoldPct: 0,
      activeLoans: [],
      weeklyDebtServiceOutflowM: 0,
      namingRightsFactoredThroughYear: null,
      marginCallActive: false,
      leagueAusterityMandateActive: false,
      municipalTicketCapActive: false,
      insolvencyCrisisModalOpen: false,
      totalInterestPaidLifetimeM: 0,
      emergencyBridgeCount: 0,
    };
  let nextCreditDesk: CapitalismCreditDeskState = baseCreditDesk;
  const curDebt = baseCreditDesk.totalFranchiseDebtM ?? 0;
  const curLoansCount = baseCreditDesk.activeLoans?.length ?? 0;
  const debtIsStaleFallback =
    !state.creditDesk ||
    (bp.startingDebtM >= 250 && curDebt < 180 && curLoansCount === 0) ||
    (bp.startingDebtM === 0 && curDebt > 0 && curLoansCount === 0);

  if (debtIsStaleFallback) {
    if (org?.creditDesk && (bp.startingDebtM === 0 || org.creditDesk.totalFranchiseDebtM >= 180)) {
      nextCreditDesk = { ...org.creditDesk };
    } else if (bp.startingDebtM === 0) {
      nextCreditDesk = {
        ...baseCreditDesk,
        creditRating: 'AAA',
        baselineSyndicateDebtM: 0,
        totalFranchiseDebtM: 0,
        weeklyDebtServiceOutflowM: 0,
        activeLoans: [],
      };
    } else {
      const baseSynd = bp.id === 'DISTRESSED_LBO_DEBT_BOMB' ? 140.0 : 95.0;
      const loanPrincipal = round2Num(Math.max(0, bp.startingDebtM - baseSynd));
      const apr = bp.creditRating === 'AAA' ? 4.4 : bp.creditRating === 'BB Junk' ? 9.2 : 5.6;
      const term = bp.id === 'DISTRESSED_LBO_DEBT_BOMB' ? 10 : 15;
      const weeklyLoan = round2Num((loanPrincipal + loanPrincipal * (apr / 100) * 5 * 0.65) / (term * 18));
      const weeklyBase = round2Num(Math.min(baseSynd, 0.85) + baseSynd * 0.0025);
      const loanNote: CapitalismLoanNote = {
        id: `loan_bp_${owner.abbr.toLowerCase()}`,
        lenderType:
          bp.id === 'DISTRESSED_LBO_DEBT_BOMB'
            ? 'WALL_STREET_SYNDICATE_BANK'
            : 'LEAGUE_COMMISSIONER_ADVANCE',
        lenderName:
          bp.id === 'DISTRESSED_LBO_DEBT_BOMB'
            ? `${owner.city} Leveraged Buyout Senior Debt Tranche`
            : `${owner.city} Megaplex Revenue Bond Facility`,
        originalPrincipalM: loanPrincipal,
        remainingBalanceM: loanPrincipal,
        aprPct: apr,
        termYears: term,
        weeklyPaymentM: weeklyLoan,
        createdWeek: 1,
        seasonYear: state.seasonYear,
        covenantNote: `${bp.title} franchise financing note.`,
      };
      nextCreditDesk = {
        ...baseCreditDesk,
        creditRating: bp.creditRating,
        baselineSyndicateDebtM: baseSynd,
        totalFranchiseDebtM: round2Num(baseSynd + loanPrincipal),
        weeklyDebtServiceOutflowM: round2Num(weeklyBase + weeklyLoan),
        activeLoans: loanPrincipal > 0 ? [loanNote] : [],
        leagueAusterityMandateActive: bp.startingDebtM >= 520,
      };
    }
    hydratedChanges.push(
      `Hydrated Credit Desk to ${nextCreditDesk.creditRating} / $${nextCreditDesk.totalFranchiseDebtM.toFixed(1)}M debt per ${bp.title}`
    );
  }

  // 5. Hydrate Stadium Name / Condition / Roof & City Hall Mayor if org has richer procedural venue
  let nextStadium = state.stadium;
  const otherTeamOwnsCurrentStadiumName = Object.values(orgMap).some(
    (o) => o.teamId !== teamId && o.stadium?.name && o.stadium.name === state.stadium.name
  );
  if (
    org?.stadium &&
    (state.stadium.name.endsWith('Gridiron Park') ||
      otherTeamOwnsCurrentStadiumName ||
      (nextNamingRights.activeStadiumDeal &&
        !state.stadium.name.includes(nextNamingRights.activeStadiumDeal.companyName.split(' ')[0]) &&
        org.stadium.name !== state.stadium.name &&
        bp.stadiumCondition !== state.stadium.condition &&
        state.stadium.condition === 86))
  ) {
    nextStadium = { ...org.stadium };
    hydratedChanges.push(`Hydrated Stadium to ${nextStadium.name} (${nextStadium.condition}% ${nextStadium.roofType})`);
  } else if (
    nextNamingRights.activeStadiumDeal &&
    state.stadium.name.endsWith('Gridiron Park')
  ) {
    nextStadium = {
      ...state.stadium,
      name: `${nextNamingRights.activeStadiumDeal.companyName} Stadium`,
      condition: bp.stadiumCondition,
      roofType: bp.roofType,
    };
    hydratedChanges.push(`Synced Stadium naming to ${nextStadium.name}`);
  }

  const effectiveAgeYears =
    state.stadiumMasterPlan?.stadiumAgeYears ??
    nextStadium.stadiumAgeYears ??
    org?.stadiumMasterPlan?.stadiumAgeYears ??
    org?.stadium?.stadiumAgeYears ??
    bp.stadiumAgeYears;
  const effectiveLeaseYears =
    state.stadiumMasterPlan?.leaseYearsRemaining ??
    nextStadium.leaseYearsRemaining ??
    org?.stadiumMasterPlan?.leaseYearsRemaining ??
    org?.stadium?.leaseYearsRemaining ??
    bp.leaseYearsRemaining;
  const effectiveStructuralMax = computeStructuralMaxCondition(effectiveAgeYears);

  nextStadium = {
    ...nextStadium,
    stadiumAgeYears: effectiveAgeYears,
    leaseYearsRemaining: effectiveLeaseYears,
    structuralMaxCondition: effectiveStructuralMax,
    condition: Math.min(effectiveStructuralMax, nextStadium.condition),
  };

  const nextStadiumMasterPlan: StadiumMasterPlanState | undefined = state.stadiumMasterPlan
    ? {
        ...state.stadiumMasterPlan,
        stadiumAgeYears: effectiveAgeYears,
        leaseYearsRemaining: effectiveLeaseYears,
        structuralMaxCondition: effectiveStructuralMax,
        suburbanMayorName: (state.stadiumMasterPlan.suburbanMayorName || '').replace(
          /^(Mayor\s+)+/i,
          'Mayor '
        ),
      }
    : org?.stadiumMasterPlan
    ? {
        ...org.stadiumMasterPlan,
        stadiumAgeYears: effectiveAgeYears,
        leaseYearsRemaining: effectiveLeaseYears,
        structuralMaxCondition: effectiveStructuralMax,
      }
    : undefined;

  let nextCityHall = state.cityHall;
  if (
    org?.cityHall &&
    (!state.cityHall?.mayorName ||
      state.cityHall.mayorName.includes('Default') ||
      otherTeamOwnsCurrentStadiumName)
  ) {
    nextCityHall = { ...org.cityHall };
  }
  if (nextCityHall?.mayorName) {
    nextCityHall = {
      ...nextCityHall,
      mayorName: nextCityHall.mayorName.replace(/^(Mayor\s+)+/i, 'Mayor '),
    };
  }

  // Sync updated root objects back into orgMap[teamId]
  if (orgMap[teamId]) {
    orgMap[teamId] = {
      ...orgMap[teamId],
      businessBlueprintId: bp.id,
      businessBlueprintTitle: bp.title,
      businessBlueprintSummary: bp.summary,
      practiceFacility: nextPf,
      namingRights: nextNamingRights,
      creditDesk: nextCreditDesk,
      stadium: nextStadium,
      stadiumMasterPlan: nextStadiumMasterPlan || orgMap[teamId].stadiumMasterPlan,
      stadiumName: nextStadium.name,
      roofType: nextStadium.roofType || bp.roofType,
      cityHall: nextCityHall,
    };
  }

  const nextOwners = state.owners.map((o) =>
    o.id === teamId
      ? {
          ...o,
          businessBlueprintId: bp.id,
          businessBlueprintTitle: bp.title,
          stadiumName: nextStadium.name,
          roofType: nextStadium.roofType || bp.roofType,
        }
      : o
  );

  return {
    nextState: {
      ...state,
      practiceFacility: nextPf,
      namingRights: nextNamingRights,
      creditDesk: nextCreditDesk,
      stadium: nextStadium,
      stadiumMasterPlan: nextStadiumMasterPlan || state.stadiumMasterPlan,
      cityHall: nextCityHall,
      owners: nextOwners,
      allTeamsLeagueRosters: orgMap,
    },
    hydratedChanges,
  };
}
