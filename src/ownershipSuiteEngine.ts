import {
  DocuseriesEditorialChoiceId,
  GridironBowlHostBidActionId,
  InternationalSeriesCharterChoiceId,
  LeagueState,
  OwnershipSuiteDeepState,
  Player,
  PracticeHqSpyCounterIntelChoiceId,
  PrivateEquityPartnerId,
  RetiredJerseyNumberRecord,
  RingOfHonorAmbassadorAssignment,
  RingOfHonorAmbassadorRoleId,
  StadiumDistrictParcelId,
} from './types';

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2Val(v: number): number {
  return Math.round(v * 100) / 100;
}

export interface StadiumDistrictParcelMeta {
  id: StadiumDistrictParcelId;
  icon: string;
  title: string;
  capExM: number;
  annualUnsharedCashM: number;
  valuationBonusB: number;
  hostBidBonusPct: number;
  fanPulseBonus: number;
  eliminatesTrafficPenalty: boolean;
  benefitTag: string;
  description: string;
}

export const STADIUM_DISTRICT_PARCELS_CATALOG: StadiumDistrictParcelMeta[] = [
  {
    id: 'LUXURY_HOTEL_CONVENTION',
    icon: '🏨',
    title: 'Team-Branded Luxury Hotel & Convention Center',
    capExM: 45,
    annualUnsharedCashM: 9.5,
    valuationBonusB: 0.14,
    hostBidBonusPct: 15,
    fanPulseBonus: 2,
    eliminatesTrafficPenalty: false,
    benefitTag: '+$9.5M/yr Unshared Cash & +15% Gridiron Bowl Host Bid Score',
    description:
      '450-key flagship resort hotel anchored directly to the stadium plaza, guaranteeing NFU VIP room blocks for Gridiron Bowl Host Bids.',
  },
  {
    id: 'RETAIL_SPORTSBOOK_PLAZA',
    icon: '🎰',
    title: 'Retail Promenade, Sportsbook & Tailgate Plaza',
    capExM: 35,
    annualUnsharedCashM: 11.0,
    valuationBonusB: 0.11,
    hostBidBonusPct: 5,
    fanPulseBonus: 6,
    eliminatesTrafficPenalty: false,
    benefitTag: '+$11.0M/yr Unshared Cash & +6% Fan Pulse',
    description:
      'Year-round flagship team superstore, flagship legal sportsbook lounge, and 15,000-capacity outdoor tailgate amphitheater.',
  },
  {
    id: 'MIXED_USE_OFFICE_TOWERS',
    icon: '🏢',
    title: 'Mixed-Use Corporate Office & Luxury Residential Towers',
    capExM: 60,
    annualUnsharedCashM: 14.5,
    valuationBonusB: 0.35,
    hostBidBonusPct: 4,
    fanPulseBonus: 1,
    eliminatesTrafficPenalty: false,
    benefitTag: '+$14.5M/yr Unshared Cash & +$0.35B Franchise Valuation',
    description:
      'Class-A corporate sponsor headquarters and luxury penthouses creating an institutional 100-acre mixed-use real estate moat.',
  },
  {
    id: 'TRANSIT_HUB_VIP_HELIPAD',
    icon: '🚁',
    title: 'Dedicated Transit Hub & VIP Owner Helipad',
    capExM: 25,
    annualUnsharedCashM: 6.0,
    valuationBonusB: 0.09,
    hostBidBonusPct: 6,
    fanPulseBonus: 3,
    eliminatesTrafficPenalty: true,
    benefitTag: '+$6.0M/yr Suite Premium & Eliminates Gameday Traffic Penalty',
    description:
      'Express rail station + private billionaire helipad eliminating gameday egress delays and supercharging corporate suite renewals.',
  },
];

export interface PrivateEquityPartnerMeta {
  id: PrivateEquityPartnerId;
  partnerName: string;
  managingPartnerName: string;
  strategyLabel: string;
  valuationMultiplier: number;
  pitchSummary: string;
}

export const PRIVATE_EQUITY_FUNDS_CATALOG: PrivateEquityPartnerMeta[] = [
  {
    id: 'ARCTOS_SPORTS',
    partnerName: 'Arctos Sports Partners',
    managingPartnerName: 'Ian Charlesworth',
    strategyLabel: 'Institutional Liquidity & Stadium Growth',
    valuationMultiplier: 1.0,
    pitchSummary:
      'NFU Article-8 approved passive LP fund offering instant debt-free liquidity for stadium CapEx or LBO deleveraging with zero voting control.',
  },
  {
    id: 'SIXTH_STREET',
    partnerName: 'Sixth Street Legends Capital',
    managingPartnerName: 'Alan Waxman-Vance',
    strategyLabel: 'Hospitality & Mixed-Use Real Estate Synergy',
    valuationMultiplier: 1.04,
    pitchSummary:
      'Specializes in Stadium District real estate co-investment and global commercial expansion at a 4% trophy-asset valuation premium.',
  },
  {
    id: 'DYNASTY_EQUITY',
    partnerName: 'Dynasty Equity Partners',
    managingPartnerName: 'Jonathan Nelson-Kerr',
    strategyLabel: 'Long-Term Legacy Minority Capital',
    valuationMultiplier: 0.98,
    pitchSummary:
      'Patient family-office friendly LP syndicate featuring low friction buyback terms when your cash war chest rebounds.',
  },
];

const POSITION_NUMBER_RANGES: Record<Player['pos'], [number, number]> = {
  QB: [1, 19],
  K: [1, 19],
  P: [1, 19],
  RB: [20, 49],
  CB: [20, 49],
  S: [20, 49],
  LB: [50, 59],
  OL: [60, 79],
  WR: [80, 89],
  TE: [80, 89],
  DL: [90, 99],
};

export function buildInitialOwnershipSuiteState(state?: Partial<LeagueState>): OwnershipSuiteDeepState {
  const retiredNums = new Set<number>();
  (state?.retiredJerseys || []).forEach((r) => retiredNums.add(r.jerseyNumber));
  (state?.ringOfHonorInductees || []).forEach((r) => retiredNums.add(r.jerseyNumber));
  if (retiredNums.size === 0) {
    // Derive deterministic team-matched retired numbers if retiredJerseys hasn't been hydrated yet
    const userTeam = state?.owners?.find((o) => o.id === state?.userTeamId) || state?.owners?.[0];
    const abbr = (userTeam?.abbr || 'NJT').toUpperCase();
    const presetNumbers: Record<string, number[]> = {
      CIN: [14, 54, 88],
      NJT: [12, 56, 88],
      NJS: [12, 56, 88],
      NYE: [12, 56, 88],
      MIA: [13, 39, 99],
      PHI: [15, 20, 92],
      BUF: [12, 34, 78],
      DAL: [8, 22, 88],
      PIT: [12, 58, 75],
      KCA: [16, 58, 88],
      SFO: [16, 42, 80],
      GBY: [4, 15, 92],
      CHI: [34, 51, 54],
      BOS: [12, 54, 87],
      BAL: [20, 52, 75],
      DEN: [7, 24, 84],
    };
    if (presetNumbers[abbr]) {
      presetNumbers[abbr].forEach((n) => retiredNums.add(n));
    } else {
      let hash = 0;
      for (let i = 0; i < abbr.length; i++) {
        hash = (hash * 31 + abbr.charCodeAt(i)) >>> 0;
      }
      const qbNums = [4, 7, 8, 9, 10, 11, 13, 14, 15, 16, 18];
      const defNums = [52, 54, 55, 58, 90, 92, 94, 97, 99];
      const skillNums = [21, 28, 32, 80, 81, 84, 85, 87, 89];
      retiredNums.add(qbNums[hash % qbNums.length]);
      retiredNums.add(defNums[Math.abs(hash >>> 2) % defNums.length]);
      retiredNums.add(skillNums[Math.abs(hash >>> 4) % skillNums.length]);
    }
  }
  return {
    docuseriesLastRuling: null,
    docuseriesDraftLeakRiskPct: 0,
    docuseriesMerchBonusPct: 0,
    intlCharterSelection: null,
    intlCharterWeekApplied: null,
    intlGlobalRoadshowActivatedSeason: null,
    permanentGlobalJerseySalesMultPct: 0,
    retiredJerseyNumbers: Array.from(retiredNums).sort((a, b) => a - b),
    ringOfHonorAmbassadors: [],
    ringOfHonorHeritageValuationBonusM: 0,
    activeSpyAlertWeek: null,
    lastSpyCounterIntelChoice: null,
    lastSpyCounterIntelSummary: null,
    isdAnnualTenancyRevM: state?.practiceFacility?.isdCoFundingApproved ? 18.0 : 0,
    isdBondNegotiatedSeasonYear: state?.practiceFacility?.isdCoFundingApproved
      ? state?.seasonYear || 2026
      : null,
    ownedDistrictParcels: {
      LUXURY_HOTEL_CONVENTION: false,
      RETAIL_SPORTSBOOK_PLAZA: false,
      MIXED_USE_OFFICE_TOWERS: false,
      TRANSIT_HUB_VIP_HELIPAD: false,
    },
    districtAnnualUnsharedYieldM: 0,
    districtValuationBonusB: 0,
    districtHostBidBonusPct: 0,
    districtTrafficPenaltyEliminated: false,
    activePrivateEquityStake: null,
    hostBidVipGalaCount: 0,
    hostBidCouncilWhipBonus: 0,
    hostBidOwnerBallotWhipBonus: 0,
    hostBidCrownedSeasonYear: null,
    hostBidCrownedVenueName: null,
    ownerLegacyBonusPts: 0,
  };
}

/**
 * Guarantees every active roster player has a valid positional jerseyNumber
 * AND strictly enforces Book I Retired Jersey Locks so no active player ever
 * wears an immortalized Ring of Honor jersey number.
 */
export function enforceRetiredJerseyLocks(state: LeagueState): LeagueState {
  const baseSuite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const hasExplicitRetired = Array.isArray(state.retiredJerseys) && state.retiredJerseys.length > 0;
  const lockedSet = new Set<number>(
    hasExplicitRetired
      ? state.retiredJerseys!.map((r) => r.jerseyNumber)
      : baseSuite.retiredJerseyNumbers || []
  );
  (state.retiredJerseys || []).forEach((r) => lockedSet.add(r.jerseyNumber));
  (state.ringOfHonorInductees || []).forEach((r) => lockedSet.add(r.jerseyNumber));
  if (lockedSet.size === 0) {
    buildInitialOwnershipSuiteState(state).retiredJerseyNumbers.forEach((n) => lockedSet.add(n));
  }

  const usedNumbers = new Set<number>(lockedSet);
  const pickOpenNumber = (pos: Player['pos'], seedIdx: number): number => {
    const [minN, maxN] = POSITION_NUMBER_RANGES[pos] || [1, 99];
    const span = maxN - minN + 1;
    for (let offset = 0; offset < span; offset++) {
      const candidate = minN + ((seedIdx * 3 + offset) % span);
      if (!usedNumbers.has(candidate)) {
        usedNumbers.add(candidate);
        return candidate;
      }
    }
    for (let n = 1; n <= 99; n++) {
      if (!usedNumbers.has(n)) {
        usedNumbers.add(n);
        return n;
      }
    }
    return 99;
  };

  let changed = false;
  const nextRoster = state.roster.map((p, idx) => {
    if (
      typeof p.jerseyNumber === 'number' &&
      p.jerseyNumber >= 1 &&
      p.jerseyNumber <= 99 &&
      !lockedSet.has(p.jerseyNumber) &&
      !usedNumbers.has(p.jerseyNumber)
    ) {
      usedNumbers.add(p.jerseyNumber);
      return p;
    }
    changed = true;
    return {
      ...p,
      jerseyNumber: pickOpenNumber(p.pos, idx),
    };
  });

  const sortedLocked = Array.from(lockedSet).sort((a, b) => a - b);
  const suiteChanged =
    !state.ownershipSuite ||
    sortedLocked.length !== (state.ownershipSuite.retiredJerseyNumbers || []).length ||
    sortedLocked.some((n, i) => n !== state.ownershipSuite?.retiredJerseyNumbers?.[i]);

  if (!changed && !suiteChanged) return state;

  return {
    ...state,
    roster: nextRoster,
    ownershipSuite: {
      ...baseSuite,
      retiredJerseyNumbers: sortedLocked,
    },
  };
}

/**
 * 1A. INSIDE THE BUNKER CUT-ROOM EDITORIAL SCREENING RULING (TX_DOCUSERIES_EDITORIAL_RULING)
 */
export function executeDocuseriesEditorialRuling(
  state: LeagueState,
  choiceId: DocuseriesEditorialChoiceId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const hc = state.staff.find((s) => s.id === 'hc');
  const starOrRookie =
    [...state.roster]
      .filter((p) => p.age <= 25 || p.ovr >= 85)
      .sort((a, b) => b.ovr - a.ovr)[0] || state.roster[0];

  if (choiceId === 'AIR_UNCENSORED_DRAMA') {
    const summaryHeadline = `🔥 CUT-ROOM RULING: Aired Uncensored Locker Room / War Room Drama (+$4.5M StreamMax Bonus, +8% Fan Pulse, -8 HC Trust, 15% Draft/Gameplan Leak Risk)`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash + 4.5),
      fanMorale: clampVal(state.fanMorale + 8, 15, 100),
      fiveWayApproval: state.fiveWayApproval
        ? {
            ...state.fiveWayApproval,
            fanPulse: clampVal(state.fanMorale + 8, 15, 100),
            mediaApproval: clampVal((state.fiveWayApproval.mediaApproval ?? 72) + 6, 15, 100),
          }
        : undefined,
      staff: state.staff.map((s) =>
        s.id === 'hc'
          ? { ...s, ownerRelationship: clampVal(s.ownerRelationship - 8, -100, 100) }
          : s
      ),
      hardKnocks: state.hardKnocks
        ? {
            ...state.hardKnocks,
            editorialMode: 'PRODUCER_UNFILTERED_CUT',
          }
        : state.hardKnocks,
      ownershipSuite: {
        ...suite,
        docuseriesLastRuling: {
          choiceId,
          week: state.week,
          seasonYear: state.seasonYear,
          summary: summaryHeadline,
        },
        docuseriesDraftLeakRiskPct: 15,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        '+$4.5M StreamMax Bonus Cash',
        '+8% Fan Pulse',
        `-8 HC Trust (${hc?.name || 'HC'})`,
        '15% Draft/Gameplan Leak Risk',
      ],
    };
  }

  if (choiceId === 'OWNER_EDITORIAL_VETO') {
    const summaryHeadline = `✂️ CUT-ROOM VETO: Scrubbed Sensitive War Room & Playbook Footage (-$2.0M Network Penalty, 100% Secrecy Protected, +10 HC & Locker Room Trust)`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash - 2.0),
      lockerRoomChemistry: clampVal(state.lockerRoomChemistry + 10, 15, 100),
      staff: state.staff.map((s) =>
        s.id === 'hc'
          ? { ...s, ownerRelationship: clampVal(s.ownerRelationship + 10, -100, 100) }
          : s
      ),
      hardKnocks: state.hardKnocks
        ? {
            ...state.hardKnocks,
            editorialMode: 'OWNER_EDITORIAL_VETO',
          }
        : state.hardKnocks,
      ownershipSuite: {
        ...suite,
        docuseriesLastRuling: {
          choiceId,
          week: state.week,
          seasonYear: state.seasonYear,
          summary: summaryHeadline,
        },
        docuseriesDraftLeakRiskPct: 0,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        '-$2.0M Network Veto Penalty',
        '100% Draft & Scheme Secrecy',
        '+10 HC Relationship',
        '+10 Locker Room Trust',
      ],
    };
  }

  // SPOTLIGHT_STAR_BREAKOUT
  const targetName = starOrRookie ? `${starOrRookie.pos} ${starOrRookie.name}` : 'Breakout Star';
  const summaryHeadline = `🎯 CUT-ROOM SPOTLIGHT: Featured ${targetName}'s Breakout Narrative (+6% Merch Sales Multiplier, +$1.2M Jersey Drop, +12 Player Morale)`;
  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + 1.2),
    fanMorale: clampVal(state.fanMorale + 4, 15, 100),
    roster: state.roster.map((p) =>
      starOrRookie && p.id === starOrRookie.id
        ? { ...p, morale: clampVal(p.morale + 12, 15, 100), xp: clampVal(p.xp + 12, 0, 100) }
        : p
    ),
    ownershipSuite: {
      ...suite,
      docuseriesLastRuling: {
        choiceId,
        week: state.week,
        seasonYear: state.seasonYear,
        summary: summaryHeadline,
      },
      docuseriesMerchBonusPct: (suite.docuseriesMerchBonusPct || 0) + 6,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };
  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      '+6% Merch Jersey Sales',
      '+$1.2M Jersey Drop Cash',
      `+12 Morale (${targetName})`,
    ],
  };
}

/**
 * 1B. INTERNATIONAL SERIES OVERSEAS CHARTER & GLOBAL ROADSHOW DESK (TX_INTERNATIONAL_SERIES_CHARTER)
 */
export function executeInternationalSeriesCharter(
  state: LeagueState,
  choiceId: InternationalSeriesCharterChoiceId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);

  if (choiceId === 'VIP_WIDEBODY_CHARTER') {
    const summaryHeadline = `✈️ INT'L SERIES VIP CHARTER: Booked Widebody Recovery Jet (-$1.5M Cash -> Eliminated Overseas Jet-Lag Penalty & +5% Next-Week Sim Edge)`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash - 1.5),
      lockerRoomChemistry: clampVal(state.lockerRoomChemistry + 4, 15, 100),
      roster: state.roster.map((p) => ({
        ...p,
        fatigue: clampVal(p.fatigue - 10, 0, 100),
        morale: clampVal(p.morale + 3, 15, 100),
      })),
      activeUnitSimBoosts: {
        ...(state.activeUnitSimBoosts || {}),
        INTL_CHARTER_EDGE: 5.0,
      },
      ownershipSuite: {
        ...suite,
        intlCharterSelection: 'VIP_WIDEBODY',
        intlCharterWeekApplied: state.week,
      },
      internationalGame: state.internationalGame
        ? {
            ...state.internationalGame,
            flightPlan: 'SLEEP_POD_CHARTER',
            charterPaid: true,
          }
        : state.internationalGame,
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        '-$1.5M VIP Widebody Charter',
        'Jet-Lag Stamina Penalty Eliminated',
        '+5% Next-Week Sim Edge',
      ],
    };
  }

  if (choiceId === 'STANDARD_COMMERCIAL_CHARTER') {
    const summaryHeadline = `🛫 INT'L SERIES STANDARD CHARTER: Saved $1.5M Cash ($0 Extra -> -8% Roster Stamina Next Week due to Red-Eye Jet Lag)`;
    const nextState: LeagueState = {
      ...state,
      roster: state.roster.map((p) => ({
        ...p,
        fatigue: clampVal(p.fatigue + 8, 0, 100),
      })),
      activeUnitSimBoosts: {
        ...(state.activeUnitSimBoosts || {}),
        INTL_CHARTER_EDGE: -2.5,
      },
      ownershipSuite: {
        ...suite,
        intlCharterSelection: 'STANDARD_COMMERCIAL',
        intlCharterWeekApplied: state.week,
      },
      internationalGame: state.internationalGame
        ? {
            ...state.internationalGame,
            flightPlan: 'ECONOMY_FRIDAY',
          }
        : state.internationalGame,
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: ['$0 Extra Charter Cost', '-8% Roster Stamina (Jet Lag)'],
    };
  }

  // ACTIVATE_GLOBAL_ROADSHOW
  const summaryHeadline = `💷 INT'L GLOBAL ROADSHOW: Activated Overseas Merch & Broadcast Tour (+$15.0M Unshared Bucket-3 Cash & +18% Permanent Global Jersey Sales Multiplier)`;
  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + 15.0),
    fanMorale: clampVal(state.fanMorale + 5, 15, 100),
    ownershipSuite: {
      ...suite,
      intlGlobalRoadshowActivatedSeason: state.seasonYear,
      permanentGlobalJerseySalesMultPct: (suite.permanentGlobalJerseySalesMultPct || 0) + 18,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };
  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      '+$15.0M Unshared Bucket-3 Cash',
      '+18% Permanent Global Jersey Sales',
      '+5% Global Brand Pulse',
    ],
  };
}

/**
 * 2. RING OF HONOR ALUMNI AMBASSADORS, LEGEND INDUCTION & STRICT JERSEY LOCK (TX_RING_OF_HONOR_AMBASSADOR)
 */
export function executeRingOfHonorAction(
  state: LeagueState,
  params: {
    action: 'ASSIGN_AMBASSADOR' | 'INDUCT_LEGEND';
    legendId?: string;
    legendName?: string;
    jerseyNumber?: number;
    pos?: string;
    roleId?: RingOfHonorAmbassadorRoleId;
    ovrPeak?: number;
    yearsPlayed?: string;
    careerHighlight?: string;
    championshipRings?: number;
    allUnionSelections?: number;
    seedRetiredJerseys?: RetiredJerseyNumberRecord[];
  }
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  if (params.action === 'INDUCT_LEGEND') {
    const jerseyNum = params.jerseyNumber || 21;
    const legendName = params.legendName || 'Marcus Thorne';
    const pos = params.pos || 'WR';
    const ovrPeak = params.ovrPeak || 93;
    const newRecord: RetiredJerseyNumberRecord = {
      id: params.legendId || `roh_${state.userTeamId}_${jerseyNum}_${Date.now()}`,
      jerseyNumber: jerseyNum,
      playerName: legendName,
      pos,
      teamAbbr: userTeam.abbr,
      yearsPlayed: params.yearsPlayed || `${state.seasonYear - 11}–${state.seasonYear - 1}`,
      inductedSeasonYear: state.seasonYear,
      careerHighlight:
        params.careerHighlight ||
        `Inducted into ${userTeam.city} Ring of Honor (${ovrPeak} Peak OVR) · #${jerseyNum} Permanently Retired`,
      ovrPeak,
      championshipRings: params.championshipRings ?? 1,
      allUnionSelections: params.allUnionSelections ?? 4,
    };
    const baseRetired =
      Array.isArray(params.seedRetiredJerseys) && params.seedRetiredJerseys.length > 0
        ? params.seedRetiredJerseys
        : state.retiredJerseys || [];
    const alreadyExists = baseRetired.some(
      (r) => r.jerseyNumber === jerseyNum || r.playerName === legendName
    );
    const nextRetired = alreadyExists ? baseRetired : [...baseRetired, newRecord];
    const nextLockedNumbers = Array.from(
      new Set([
        ...nextRetired.map((r) => r.jerseyNumber),
        ...(nextRetired.length === 0 ? suite.retiredJerseyNumbers || [] : []),
        jerseyNum,
      ])
    ).sort((a, b) => a - b);

    const summaryHeadline = `🏛️ RING OF HONOR INDUCTION: #${jerseyNum} ${legendName} (${pos}) immortalized in rafters! +$65M Stadium Heritage Valuation & #${jerseyNum} Strictly Locked across Book I Roster!`;
    const draftedState: LeagueState = {
      ...state,
      fanMorale: clampVal(state.fanMorale + 6, 15, 100),
      retiredJerseys: nextRetired,
      ownershipSuite: {
        ...suite,
        retiredJerseyNumbers: nextLockedNumbers,
        ringOfHonorHeritageValuationBonusM:
          (suite.ringOfHonorHeritageValuationBonusM || 0) + (alreadyExists ? 0 : 65),
        ownerLegacyBonusPts: (suite.ownerLegacyBonusPts || 0) + (alreadyExists ? 0 : 15),
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    const lockedState = enforceRetiredJerseyLocks(draftedState);
    return {
      nextState: lockedState,
      summaryHeadline,
      consequenceBadges: [
        `#${jerseyNum} Permanently Locked`,
        '+$65M Heritage Valuation',
        '+6% Fan Pulse',
      ],
    };
  }

  // ASSIGN_AMBASSADOR ($0.50M/yr stipend)
  const roleId: RingOfHonorAmbassadorRoleId = params.roleId || 'POSITION_MENTOR';
  const targetLegend =
    (state.retiredJerseys || []).find(
      (r) => r.id === params.legendId || r.playerName === params.legendName
    ) ||
    (state.retiredJerseys || [])[0] || {
      id: params.legendId || 'roh_default_12',
      jerseyNumber: params.jerseyNumber || 12,
      playerName: params.legendName || 'Vance Sterling Sr.',
      pos: params.pos || 'QB',
    };

  const roleMeta: Record<
    RingOfHonorAmbassadorRoleId,
    { label: string; effect: string; cashDeltaM: number; fanDelta: number }
  > = {
    POSITION_MENTOR: {
      label: '🎓 Position Room Legend Mentor',
      effect: `+3% Weekly ${targetLegend.pos} Dev XP & +1 OVR Breakout Boost`,
      cashDeltaM: -0.5,
      fanDelta: 2,
    },
    FA_ALMA_MATER_CLOSER: {
      label: '🛩️ Private Jet FA & Alma Mater Closer',
      effect: `+12% Free Agency Closing Discount (${targetLegend.pos} & Alma Mater)`,
      cashDeltaM: -0.5,
      fanDelta: 2,
    },
    VIP_SUITE_HOST: {
      label: '🏟️ VIP Luxury Suite & Hospitality Host',
      effect: '+$4.0M/yr Unshared Bucket-3 Suite Revenue & +4% Heritage Fan Pulse',
      cashDeltaM: 3.5, // +$4.0M suite renewal revenue minus $0.50M annual stipend
      fanDelta: 4,
    },
  };

  const chosen = roleMeta[roleId];
  const assignment: RingOfHonorAmbassadorAssignment = {
    legendId: targetLegend.id,
    legendName: targetLegend.playerName,
    jerseyNumber: targetLegend.jerseyNumber,
    pos: targetLegend.pos,
    roleId,
    roleLabel: chosen.label,
    annualStipendM: 0.5,
    assignedSeasonYear: state.seasonYear,
    effectSummary: chosen.effect,
  };

  const nextAmbassadors = [
    assignment,
    ...(suite.ringOfHonorAmbassadors || []).filter((a) => a.legendId !== targetLegend.id),
  ];

  // Immediately grant Position Room Mentor XP/OVR nudge if POSITION_MENTOR
  const nextRoster =
    roleId === 'POSITION_MENTOR'
      ? state.roster.map((p) => {
          if (p.pos !== targetLegend.pos) return p;
          const boostedXp = p.xp + 15;
          const earnedOvr = boostedXp >= 100 && p.ovr < p.pot ? 1 : 0;
          return {
            ...p,
            xp: earnedOvr ? boostedXp - 100 : Math.min(99, boostedXp),
            ovr: clampVal(p.ovr + earnedOvr, 50, 99),
            morale: clampVal(p.morale + 4, 15, 100),
          };
        })
      : state.roster;

  const summaryHeadline = `🏛️ RING OF HONOR AMBASSADOR: #${targetLegend.jerseyNumber} ${targetLegend.playerName} (${targetLegend.pos}) appointed as ${chosen.label} (${chosen.effect})!`;
  const nextState = enforceRetiredJerseyLocks({
    ...state,
    liquidCash: round2Val(state.liquidCash + chosen.cashDeltaM),
    fanMorale: clampVal(state.fanMorale + chosen.fanDelta, 15, 100),
    roster: nextRoster,
    activeUnitSimBoosts: {
      ...(state.activeUnitSimBoosts || {}),
      ...(roleId === 'POSITION_MENTOR' ? { [`ROH_MENTOR_${targetLegend.pos}`]: 3.0 } : {}),
    },
    ownershipSuite: {
      ...suite,
      ringOfHonorAmbassadors: nextAmbassadors,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  });

  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      `$0.50M/yr Ambassador Stipend`,
      chosen.effect,
      roleId === 'VIP_SUITE_HOST' ? '+$3.5M Net Suite Cash' : `+${chosen.fanDelta}% Heritage Pulse`,
    ],
  };
}

/**
 * 3A. PRACTICE HQ RIVAL QC SPY COUNTER-INTELLIGENCE (TX_PRACTICE_HQ_SPY_COUNTER_INTEL)
 */
export function executePracticeHqSpyCounterIntel(
  state: LeagueState,
  choiceId: PracticeHqSpyCounterIntelChoiceId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const pf = state.practiceFacility;

  if (choiceId === 'FLIP_TO_IRONCLAD_BUNKER') {
    const summaryHeadline = `🔒 SPY INTERCEPTED — BUNKER LOCKDOWN: Flipped Practice HQ to Closed Media Bunker before kickoff! Rival scout expelled (+6 HC Trust, +2% Focus Edge).`;
    const nextState: LeagueState = {
      ...state,
      practiceFacility: pf
        ? {
            ...pf,
            accessPolicy: 'IRONCLAD_BUNKER',
            spyLeakTriggeredWeek: null,
          }
        : pf,
      staff: state.staff.map((s) =>
        s.id === 'hc'
          ? { ...s, ownerRelationship: clampVal(s.ownerRelationship + 6, -100, 100) }
          : s
      ),
      activeUnitSimBoosts: {
        ...(state.activeUnitSimBoosts || {}),
        SPY_COUNTER_EDGE: 2.0,
      },
      ownershipSuite: {
        ...suite,
        activeSpyAlertWeek: null,
        lastSpyCounterIntelChoice: choiceId,
        lastSpyCounterIntelSummary: summaryHeadline,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: ['Flipped to Ironclad Bunker', '+6 HC Trust', '+2% Focus Sim Edge'],
    };
  }

  if (choiceId === 'FEED_FAKE_PLAY_SIGNALS') {
    const summaryHeadline = `🕵️ COUNTER-INTEL TRAP SPRUNG: Fed the rival QC spy dummy walkthrough signals & decoy cadence (+4% Sim Edge Trap & +4 HC Relationship)!`;
    const nextState: LeagueState = {
      ...state,
      practiceFacility: pf ? { ...pf, spyLeakTriggeredWeek: null } : pf,
      staff: state.staff.map((s) =>
        s.id === 'hc'
          ? { ...s, ownerRelationship: clampVal(s.ownerRelationship + 4, -100, 100) }
          : s
      ),
      activeUnitSimBoosts: {
        ...(state.activeUnitSimBoosts || {}),
        SPY_COUNTER_EDGE: 4.0,
      },
      ownershipSuite: {
        ...suite,
        activeSpyAlertWeek: null,
        lastSpyCounterIntelChoice: choiceId,
        lastSpyCounterIntelSummary: summaryHeadline,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: ['+4% Sim Edge Trap!', '+4 HC Relationship', 'Decoy Script Fed'],
    };
  }

  // KEEP_TOUR_CASH
  const summaryHeadline = `💵 COUNTRY CLUB CASH GRAB: Kept VIP Tour gates wide open despite rival spy (+$1.5M Immediate Tour Cash, -3.5% Sim Edge & -8 HC Relationship).`;
  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + 1.5),
    practiceFacility: pf ? { ...pf, spyLeakTriggeredWeek: null } : pf,
    staff: state.staff.map((s) =>
      s.id === 'hc'
        ? { ...s, ownerRelationship: clampVal(s.ownerRelationship - 8, -100, 100) }
        : s
    ),
    activeUnitSimBoosts: {
      ...(state.activeUnitSimBoosts || {}),
      SPY_COUNTER_EDGE: -3.5,
    },
    ownershipSuite: {
      ...suite,
      activeSpyAlertWeek: null,
      lastSpyCounterIntelChoice: choiceId,
      lastSpyCounterIntelSummary: summaryHeadline,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };
  return {
    nextState,
    summaryHeadline,
    consequenceBadges: ['+$1.5M VIP Tour Cash', '-3.5% Sim Edge', '-8 HC Relationship'],
  };
}

/**
 * 3B. PRACTICE HQ SUBURBAN ISD TAX BOND & BOWL TENANCY PACT (TX_PRACTICE_HQ_ISD_BOND)
 */
export function executePracticeHqIsdBondNegotiation(state: LeagueState): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const pf = state.practiceFacility;
  const alreadyApproved = Boolean(pf?.isdCoFundingApproved && suite.isdAnnualTenancyRevM >= 18);
  const signingTrancheM = alreadyApproved ? 2.5 : 4.5;

  const summaryHeadline = `🏛️ SUBURBAN ISD TAX BOND RATIFIED: Tier-4 'The Crown' Megaplex CapEx slashed $550M → $295M! Unlocked +$18.0M/yr Unshared HS Championship & Medical Campus Tenancy (+$${signingTrancheM.toFixed(1)}M Signing Tranche)!`;

  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + signingTrancheM),
    practiceFacility: pf
      ? {
          ...pf,
          isdCoFundingApproved: true,
          totalUnsharedEventCashLifetimeM: round2Val(
            (pf.totalUnsharedEventCashLifetimeM || 0) + signingTrancheM
          ),
        }
      : pf,
    cityHall: {
      ...state.cityHall,
      mayorApproval: clampVal((state.cityHall?.mayorApproval ?? 65) + 8, 5, 100),
    },
    ownershipSuite: {
      ...suite,
      isdAnnualTenancyRevM: 18.0,
      isdBondNegotiatedSeasonYear: state.seasonYear,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };

  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      'Tier-4 CapEx: $550M → $295M',
      '+$18.0M/yr Unshared Tenancy',
      `+$${signingTrancheM.toFixed(1)}M Signing Tranche`,
      '+8 Mayor Approval',
    ],
  };
}

/**
 * 4A. STADIUM DISTRICT 4-PARCEL MIXED-USE REAL ESTATE VILLAGE (TX_STADIUM_DISTRICT_PARCEL)
 */
export function executeStadiumDistrictParcelPurchase(
  state: LeagueState,
  parcelId: StadiumDistrictParcelId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const meta =
    STADIUM_DISTRICT_PARCELS_CATALOG.find((p) => p.id === parcelId) ||
    STADIUM_DISTRICT_PARCELS_CATALOG[0];

  if (suite.ownedDistrictParcels?.[meta.id]) {
    const summaryHeadline = `${meta.icon} ${meta.title} is already operational (+$${meta.annualUnsharedCashM.toFixed(1)}M/yr Unshared Bucket-3 Cash).`;
    return {
      nextState: state,
      summaryHeadline,
      consequenceBadges: ['Already Developed'],
    };
  }

  const nextOwned = {
    ...(suite.ownedDistrictParcels || {
      LUXURY_HOTEL_CONVENTION: false,
      RETAIL_SPORTSBOOK_PLAZA: false,
      MIXED_USE_OFFICE_TOWERS: false,
      TRANSIT_HUB_VIP_HELIPAD: false,
    }),
    [meta.id]: true,
  };

  // Recompute cumulative district telemetry from owned parcels
  let annualYieldM = 0;
  let valBonusB = 0;
  let hostBidBonusPct = 0;
  let trafficElim = false;
  STADIUM_DISTRICT_PARCELS_CATALOG.forEach((p) => {
    if (nextOwned[p.id]) {
      annualYieldM += p.annualUnsharedCashM;
      valBonusB += p.valuationBonusB;
      hostBidBonusPct += p.hostBidBonusPct;
      if (p.eliminatesTrafficPenalty) trafficElim = true;
    }
  });

  // Allow owner to deploy cash directly; if cash is short, finance difference via municipal real-estate construction note
  const cashPaidM = Math.min(Math.max(0, state.liquidCash), meta.capExM);
  const financedDebtM = round2Val(Math.max(0, meta.capExM - cashPaidM));
  const launchQuarterYieldM = round2Val(meta.annualUnsharedCashM * 0.25);

  const summaryHeadline = `${meta.icon} STADIUM DISTRICT DEVELOPED: Built ${meta.title} (-$${meta.capExM}M CapEx${financedDebtM > 0 ? ` incl. $${financedDebtM.toFixed(1)}M RE Note` : ''}) -> ${meta.benefitTag}!`;

  const nextCreditDesk =
    state.creditDesk && financedDebtM > 0
      ? {
          ...state.creditDesk,
          totalFranchiseDebtM: round2Val(
            (state.creditDesk.totalFranchiseDebtM || 0) + financedDebtM
          ),
        }
      : state.creditDesk;

  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash - cashPaidM + launchQuarterYieldM),
    creditDesk: nextCreditDesk,
    fanMorale: clampVal(state.fanMorale + meta.fanPulseBonus, 15, 100),
    ownershipSuite: {
      ...suite,
      ownedDistrictParcels: nextOwned,
      districtAnnualUnsharedYieldM: round2Val(annualYieldM),
      districtValuationBonusB: round2Val(valBonusB),
      districtHostBidBonusPct: hostBidBonusPct,
      districtTrafficPenaltyEliminated: trafficElim,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };

  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      `-$${meta.capExM}M CapEx`,
      `+$${meta.annualUnsharedCashM.toFixed(1)}M/yr Unshared Yield`,
      meta.valuationBonusB >= 0.3
        ? `+$${meta.valuationBonusB.toFixed(2)}B Valuation`
        : meta.hostBidBonusPct >= 15
        ? `+${meta.hostBidBonusPct}% Host Bid Score`
        : meta.eliminatesTrafficPenalty
        ? 'Traffic Penalty Eliminated'
        : `+${meta.fanPulseBonus}% Fan Pulse`,
    ],
  };
}

/**
 * 4B. NFU ARTICLE-8 10% PRIVATE EQUITY & MINORITY LP STAKE DESK (TX_PRIVATE_EQUITY_STAKE)
 */
export function executePrivateEquityStakeAction(
  state: LeagueState,
  params: {
    action: 'SELL_STAKE' | 'BUYBACK_STAKE';
    partnerId?: PrivateEquityPartnerId;
    stakePct?: 5 | 10;
  }
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);

  if (params.action === 'BUYBACK_STAKE') {
    const existing = suite.activePrivateEquityStake;
    if (!existing) {
      return {
        nextState: state,
        summaryHeadline: 'Your family already holds 100% controlling equity in the franchise.',
        consequenceBadges: ['100% Family Ownership'],
      };
    }
    const buybackM = existing.buybackPriceM;
    const summaryHeadline = `🔄 PRIVATE EQUITY BUYBACK COMPLETE: Repurchased ${existing.stakePct}% minority stake from ${existing.partnerName} (-$${buybackM.toFixed(1)}M Cash) — 100% Family Ownership Restored!`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash - buybackM),
      ownershipSuite: {
        ...suite,
        activePrivateEquityStake: null,
        ownerLegacyBonusPts: (suite.ownerLegacyBonusPts || 0) + 12,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        `-$${buybackM.toFixed(1)}M Buyback`,
        '100% Family Equity Restored',
        '0% LP EBITDA Dividend',
      ],
    };
  }

  // SELL_STAKE (5% or 10% Non-Voting LP Equity -> +$180M to +$450M debt-free Liquid Cash)
  const partner =
    PRIVATE_EQUITY_FUNDS_CATALOG.find((p) => p.id === params.partnerId) ||
    PRIVATE_EQUITY_FUNDS_CATALOG[0];
  const stakePct: 5 | 10 = params.stakePct === 10 ? 10 : 5;
  const valuationB = state.franchiseValuationB || 4.2;
  const rawInfusionM = round2Val(valuationB * 1000 * (stakePct / 100) * partner.valuationMultiplier);
  const cashInfusedM = clampVal(rawInfusionM, 180, 450);
  const buybackPriceM = round2Val(cashInfusedM * 1.08);

  const summaryHeadline = `🏦 NFU ARTICLE-8 PRIVATE EQUITY DEAL: Sold ${stakePct}% Non-Voting LP Stake to ${partner.partnerName} (${partner.managingPartnerName}) for +$${cashInfusedM.toFixed(1)}M Instant Debt-Free Liquid Cash (${stakePct}% Annual EBITDA Dividend)!`;

  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + cashInfusedM),
    ownershipSuite: {
      ...suite,
      activePrivateEquityStake: {
        partnerId: partner.id,
        partnerName: partner.partnerName,
        managingPartnerName: partner.managingPartnerName,
        stakePct,
        cashInfusedM,
        annualEbitdaDividendPct: stakePct,
        soldSeasonYear: state.seasonYear,
        soldWeek: state.week,
        buybackPriceM,
      },
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };

  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      `+$${cashInfusedM.toFixed(1)}M Debt-Free Cash`,
      `${stakePct}% Non-Voting LP Stake`,
      `${stakePct}% Annual EBITDA Dividend`,
    ],
  };
}

/**
 * 5. 3-STEP GRIDIRON BOWL HOST BIDDING & LIVE COUNCIL / 32-OWNER VOTE WHIPPING (TX_GRIDIRON_BOWL_HOST_BID)
 */
export function executeGridironBowlHostBidAction(
  state: LeagueState,
  actionId: GridironBowlHostBidActionId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
  projectedCouncilYesVotes: number;
  projectedOwnerBallotVotes: number;
} {
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const stadiumName = state.stadiumName || state.stadium?.name || 'Franchise Stadium';

  const countCouncilYes = (council: LeagueState['cityHall']['council']) =>
    council.filter((c) => c.supportScore >= 60).length;

  if (actionId === 'HOST_VIP_GALA_LOBBY') {
    // Flip up to 2 undecided/skeptical councilors to YES (>= 66 support) + boost allied owners + +6 ballot votes
    let flipped = 0;
    const nextCouncil = (state.cityHall?.council || []).map((c) => {
      if (c.supportScore < 60 && flipped < 2) {
        flipped += 1;
        return { ...c, supportScore: clampVal(Math.max(68, c.supportScore + 26), 10, 100) };
      }
      return { ...c, supportScore: clampVal(c.supportScore + 5, 10, 100) };
    });
    const nextOwners = state.owners.map((o, idx) =>
      !o.isUser && idx % 3 === 0
        ? { ...o, relationship: clampVal(o.relationship + 8, -100, 100) }
        : o
    );
    const yesCount = countCouncilYes(nextCouncil);
    const nextOwnerWhip = (suite.hostBidOwnerBallotWhipBonus || 0) + 6;
    const projectedBallotVotes = Math.min(
      32,
      11 + nextOwnerWhip + Math.round((suite.districtHostBidBonusPct || 0) / 5)
    );

    const summaryHeadline = `🥂 VIP OWNER SUITE GALA & LOBBY COMMITTEE (-$3.0M Cash): City Council Whip surged to ${yesCount}/7 YES Votes & 32-Owner Ballot projected at ${projectedBallotVotes} Votes!`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash - 3.0),
      commishApproval: clampVal(state.commishApproval + 6, 10, 100),
      gridironBowlHostBidActive: true,
      owners: nextOwners,
      cityHall: {
        ...state.cityHall,
        council: nextCouncil,
      },
      ownershipSuite: {
        ...suite,
        hostBidVipGalaCount: (suite.hostBidVipGalaCount || 0) + 1,
        hostBidCouncilWhipBonus: (suite.hostBidCouncilWhipBonus || 0) + 2,
        hostBidOwnerBallotWhipBonus: nextOwnerWhip,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        '-$3.0M VIP Gala Cost',
        `Council Whip: ${yesCount}/7 YES`,
        `Ballot Projection: ${projectedBallotVotes}/32 Votes`,
        '+6 Commish Approval',
      ],
      projectedCouncilYesVotes: yesCount,
      projectedOwnerBallotVotes: projectedBallotVotes,
    };
  }

  if (actionId === 'WHIP_COUNCIL_VOTE') {
    let flipped = 0;
    const nextCouncil = (state.cityHall?.council || []).map((c) => {
      if (c.supportScore < 60 && flipped < 1) {
        flipped += 1;
        return { ...c, supportScore: 70 };
      }
      return c;
    });
    const yesCount = countCouncilYes(nextCouncil);
    const nextOwnerWhip = (suite.hostBidOwnerBallotWhipBonus || 0) + 3;
    const projectedBallotVotes = Math.min(
      32,
      11 + nextOwnerWhip + Math.round((suite.districtHostBidBonusPct || 0) / 5)
    );
    const summaryHeadline = `🗳️ BACKROOM VOTE-SWAP PACT (-$1.5M Lobbying): Secured City Council YES swing vote (${yesCount}/7 YES) & +3 Owner Ballot commitments (${projectedBallotVotes}/32)!`;
    const nextState: LeagueState = {
      ...state,
      liquidCash: round2Val(state.liquidCash - 1.5),
      gridironBowlHostBidActive: true,
      cityHall: {
        ...state.cityHall,
        council: nextCouncil,
      },
      ownershipSuite: {
        ...suite,
        hostBidCouncilWhipBonus: (suite.hostBidCouncilWhipBonus || 0) + 1,
        hostBidOwnerBallotWhipBonus: nextOwnerWhip,
      },
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    };
    return {
      nextState,
      summaryHeadline,
      consequenceBadges: [
        '-$1.5M Lobbying',
        `Council Whip: ${yesCount}/7 YES`,
        `Ballot Projection: ${projectedBallotVotes}/32`,
      ],
      projectedCouncilYesVotes: yesCount,
      projectedOwnerBallotVotes: projectedBallotVotes,
    };
  }

  // EXECUTE_32_OWNER_BALLOT
  const councilYes = countCouncilYes(state.cityHall?.council || []);
  const alliedCount = state.owners.filter((o) => !o.isUser && (o.allied || o.relationship >= 35)).length;
  const userVotes = clampVal(
    13 +
      Math.min(8, alliedCount) +
      (suite.hostBidOwnerBallotWhipBonus || 0) +
      Math.round((suite.districtHostBidBonusPct || 0) / 4) +
      (state.commishApproval >= 75 ? 3 : 0),
    17,
    29
  );
  const rival1Votes = Math.max(2, Math.floor((32 - userVotes) * 0.6));
  const rival2Votes = Math.max(1, 32 - userVotes - rival1Votes);

  const summaryHeadline = `🏆 GRIDIRON BOWL HOST BALLOT VICTORY (${userVotes}-${rival1Votes}-${rival2Votes}): ${stadiumName} officially crowned Gridiron Bowl Host Venue! +$45.0M Unshared Host Committee Cash & +50 Owner Legacy Pts!`;

  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash + 45.0),
    fanMorale: clampVal(state.fanMorale + 8, 15, 100),
    commishApproval: clampVal(state.commishApproval + 5, 10, 100),
    gridironBowlHostBidActive: true,
    superBowlBid: state.superBowlBid
      ? {
          ...state.superBowlBid,
          targetSeasonYear: state.seasonYear + 2,
          step1VenueQualified: true,
          step2CouncilApproved: true,
          step2CouncilYesVotes: Math.max(4, councilYes),
          step3BoardroomWon: true,
          step3UserVotes: userVotes,
          hostedCount: (state.superBowlBid.hostedCount || 0) + 1,
          ownerLegacyPoints: (state.superBowlBid.ownerLegacyPoints || 0) + 50,
        }
      : state.superBowlBid,
    ownershipSuite: {
      ...suite,
      hostBidCrownedSeasonYear: state.seasonYear + 2,
      hostBidCrownedVenueName: stadiumName,
      ownerLegacyBonusPts: (suite.ownerLegacyBonusPts || 0) + 50,
    },
    ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
  };

  return {
    nextState,
    summaryHeadline,
    consequenceBadges: [
      `Won 32-Owner Ballot (${userVotes}-${rival1Votes}-${rival2Votes})`,
      '+$45.0M Unshared Host Revenue',
      '+50 Owner Legacy Pts',
      `Host Venue: ${stadiumName}`,
    ],
    projectedCouncilYesVotes: Math.max(4, councilYes),
    projectedOwnerBallotVotes: userVotes,
  };
}
