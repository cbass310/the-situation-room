import {
  CpuToCpuTradeLogEntry,
  DraftPickAsset,
  FranchiseOwner,
  IncomingCpuTradeOffer,
  LeagueState,
  MathematicalFrictionDilemma,
  Player,
  StaffMember,
  TcrProgressionEvent,
  TeamStatusPostureId,
  TeamStatusPostureMeta,
  TerminalMogulEngineManifest,
} from './types';

// ============================================================================
// 1. EXTRACTABLE "TERMINAL MOGUL ENGINE" UNIVERSAL CARTRIDGE MANIFEST
// ============================================================================

export const TERMINAL_MOGUL_ENGINE_MANIFEST: TerminalMogulEngineManifest = {
  engineName: 'Terminal Mogul Engine',
  engineVersion: '1.0.0',
  activeCartridgeId: 'PRO_FOOTBALL_NFU',
  supportedCartridges: [
    'PRO_FOOTBALL_NFU',
    'PRO_BASKETBALL_82_0',
    'PRO_WRESTLING_SCT',
    'PRO_BASEBALL_DIAMOND',
  ],
  ledgerBooksCount: 6,
  rosterRules: {
    activeRosterMax: 53,
    practiceSquadMax: 16,
    positionGroups: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'],
  },
  cbaCapRules: {
    salaryCapM: 255.4,
    salaryFloorPct: 0.89,
    compPickRounds: [3, 4, 5],
  },
  statCategories: [
    'Passing',
    'Rushing',
    'Receiving',
    'Blocking',
    'Defense',
    'Kicking',
    'Punting',
    'Returns',
  ],
  teamPostureStates: [
    'ALL_IN_BUYER',
    'PLAYOFF_BUBBLE',
    'PANIC_HOT_SEAT',
    'FIRE_SALE_SELLER',
    'YOUTH_EVALUATION',
  ],
};

const clampVal = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const round2Val = (n: number) => Math.round(n * 100) / 100;
const playerCapHitM = (p: Player) =>
  round2Val((p.baseSalary || 0) + (p.signingBonusProrated || 0));

// ============================================================================
// 2. DYNAMIC IN-SEASON TEAM STATUS POSTURE & MID-SEASON FIRE-SALE PIVOT ENGINE
// ============================================================================

export function getTeamPostureBadgeMeta(postureId: TeamStatusPostureId): TeamStatusPostureMeta {
  switch (postureId) {
    case 'ALL_IN_BUYER':
      return {
        postureId,
        badgeLabel: '🟢 ALL-IN BUYER',
        shortLabel: 'ALL-IN BUYER',
        colorTone: 'emerald',
        reasonSummary: 'Title Contender actively dealing future picks for 84+ OVR veteran starters.',
        tradeDiscountPct: 0,
      };
    case 'PLAYOFF_BUBBLE':
      return {
        postureId,
        badgeLabel: '🔵 PLAYOFF BUBBLE',
        shortLabel: 'BUBBLE PUSH',
        colorTone: 'sky',
        reasonSummary: 'Steady postseason contender seeking targeted upgrades at weakest unit.',
        tradeDiscountPct: 0,
      };
    case 'PANIC_HOT_SEAT':
      return {
        postureId,
        badgeLabel: '🟠 PANIC HOT-SEAT',
        shortLabel: 'PANIC OVERDRIVE',
        colorTone: 'amber',
        reasonSummary: 'Underperforming Win-Now club on ownership red alert—desperation trade or shakeup imminent.',
        tradeDiscountPct: 5,
      };
    case 'FIRE_SALE_SELLER':
      return {
        postureId,
        badgeLabel: '🔴 FIRE-SALE SELLER',
        shortLabel: 'FIRE-SALE PIVOT',
        colorTone: 'rose',
        reasonSummary: 'Mid-season collapse pivot: Age 28+ & $10M+ vets on Trade Block at 20% Fire-Sale Discount for picks & youth.',
        tradeDiscountPct: 20,
      };
    case 'YOUTH_EVALUATION':
    default:
      return {
        postureId: 'YOUTH_EVALUATION',
        badgeLabel: '🌱 YOUTH EVAL',
        shortLabel: 'YOUTH REBUILD',
        colorTone: 'violet',
        reasonSummary: 'Shifting depth chart snaps to under-24 rookies & backups to accelerate TCR breakouts and draft positioning.',
        tradeDiscountPct: 15,
      };
  }
}

export function evaluateTeamStatusPosture(
  owner: FranchiseOwner,
  week: number,
  phase: LeagueState['phase'],
  overridePosture?: TeamStatusPostureId | null
): { posture: TeamStatusPostureId; reason: string } {
  if (overridePosture) {
    return {
      posture: overridePosture,
      reason: `Ownership Manual Posture Directive (${getTeamPostureBadgeMeta(overridePosture).shortLabel})`,
    };
  }

  const wins = owner.wins || 0;
  const losses = owner.losses || 0;
  const gp = wins + losses;
  const winPct = gp > 0 ? wins / gp : 0.5;
  const isWinNowExpectation =
    owner.ovr >= 82 ||
    owner.blueprintId === 'GRIDIRON_BOWL_JUGGERNAUT' ||
    owner.archetype === 'Big-Market Mogul';

  // Offseason / Early Pre-Week 4 baseline projection
  if (phase === 'Offseason' || gp < 3) {
    if (owner.ovr >= 84 || owner.blueprintId === 'GRIDIRON_BOWL_JUGGERNAUT') {
      return {
        posture: 'ALL_IN_BUYER',
        reason: `Preseason Contender (${owner.ovr} OVR) targeting championship reinforcements`,
      };
    }
    if (owner.ovr <= 76 || owner.blueprintId === 'YOUTH_REBUILD_HOARDER') {
      return {
        posture: 'YOUTH_EVALUATION',
        reason: `Rebuilding core (${owner.ovr} OVR) prioritizing draft capital & under-24 snaps`,
      };
    }
    return {
      posture: 'PLAYOFF_BUBBLE',
      reason: `Balanced contender (${owner.ovr} OVR) evaluating early-season trajectory`,
    };
  }

  // Late season Weeks 12-18: 4+ games under .500 -> Youth Evaluation & Draft Positioning
  if (week >= 12 && losses - wins >= 4) {
    return {
      posture: 'YOUTH_EVALUATION',
      reason: `${wins}-${losses} (4+ games under .500 in Wk ${week}) — shifting reps to under-24 youth for TCR & draft slot`,
    };
  }

  // Weeks 7-11 Collapse Pivot (NY Jets / NBA 2K Association model: 2-6, 3-6, 3-7)
  if (week >= 7 && winPct <= 0.375 && losses >= 4) {
    return {
      posture: 'FIRE_SALE_SELLER',
      reason: `Collapsed to ${wins}-${losses} by Wk ${week} — Fire-Sale Seller (20% Veteran Trade Discount for Picks & Youth)`,
    };
  }

  // Weeks 4-6 Mid-Season Panic / Hot-Seat Overdrive for Win-Now expectations (1-3, 2-4, 2-5)
  if (week >= 4 && week <= 8 && isWinNowExpectation && winPct <= 0.42 && losses >= 3) {
    return {
      posture: 'PANIC_HOT_SEAT',
      reason: `Preseason Win-Now team (${owner.ovr} OVR) stumbling at ${wins}-${losses} — HC & GM on Immediate Hot Seat!`,
    };
  }

  // Contender / All-In Buyer (Win% >= .600)
  if (winPct >= 0.6) {
    return {
      posture: 'ALL_IN_BUYER',
      reason: `Title Contender (${wins}-${losses}, ${(winPct * 100).toFixed(0)}%) aggressively shopping picks for 84+ OVR starters`,
    };
  }

  // Playoff Bubble (.450 - .599)
  if (winPct >= 0.43) {
    return {
      posture: 'PLAYOFF_BUBBLE',
      reason: `In the playoff hunt (${wins}-${losses}) seeking targeted positional upgrades`,
    };
  }

  return {
    posture: week >= 11 ? 'YOUTH_EVALUATION' : 'FIRE_SALE_SELLER',
    reason: `Below-.500 club (${wins}-${losses}) pivoting toward draft assets & youth snaps`,
  };
}

export function syncAll32TeamPostures(state: LeagueState): LeagueState {
  const nextOwners = state.owners.map((o) => {
    const override = o.isUser ? state.userPostureOverride || null : null;
    const evalRes = evaluateTeamStatusPosture(o, state.week, state.phase, override);
    return {
      ...o,
      franchiseStatusPosture: evalRes.posture,
      postureReason: evalRes.reason,
    };
  });
  const userOwner = nextOwners.find((o) => o.id === state.userTeamId) || nextOwners[0];

  return {
    ...state,
    owners: nextOwners,
    franchiseStatusPosture: userOwner?.franchiseStatusPosture || 'PLAYOFF_BUBBLE',
    engineManifest: state.engineManifest || {
      ...TERMINAL_MOGUL_ENGINE_MANIFEST,
      cbaCapRules: {
        ...TERMINAL_MOGUL_ENGINE_MANIFEST.cbaCapRules,
        salaryCapM: state.salaryCap || 255.4,
      },
    },
  };
}

export function getSynchronizedMandatesForPosture(
  targetPosture: TeamStatusPostureId
): Pick<NonNullable<LeagueState['ownerMandates']>, 'hcMandate' | 'gmMandate' | 'ceoMandate'> {
  if (targetPosture === 'ALL_IN_BUYER') {
    return {
      hcMandate: 'WIN_NOW',
      gmMandate: 'AGGRESSIVE_WIN_NOW',
      ceoMandate: 'VENUE_NAMING_MAX',
    };
  }
  if (targetPosture === 'FIRE_SALE_SELLER') {
    return {
      hcMandate: 'REBUILD_YOUTH',
      gmMandate: 'CAP_DEBT_DISCIPLINE',
      ceoMandate: 'DEBT_PAYDOWN_CREDIT',
    };
  }
  if (targetPosture === 'YOUTH_EVALUATION') {
    return {
      hcMandate: 'REBUILD_YOUTH',
      gmMandate: 'DRAFT_HOMEGROWN_CORE',
      ceoMandate: 'DEBT_PAYDOWN_CREDIT',
    };
  }
  // PLAYOFF_BUBBLE / default
  return {
    hcMandate: 'FIX_WEAKEST_UNIT',
    gmMandate: 'DRAFT_HOMEGROWN_CORE',
    ceoMandate: 'FAN_PULSE_SELLOUT',
  };
}

/**
 * Allows the User Owner to execute an immediate Mid-Season Franchise Posture Pivot
 * (e.g., pivoting into FIRE_SALE_SELLER puts Age 28+ & $10M+ vets on the Trade Block
 * at a 20% Fire-Sale Discount, synchronizes HC/GM/CEO C-Suite Mandates, and spawns immediate CPU Buyer trade offers!).
 */
export function executeMidSeasonPosturePivot(
  state: LeagueState,
  targetPosture: TeamStatusPostureId
): {
  nextState: LeagueState;
  headline: string;
  fireSaleCount: number;
} {
  const meta = getTeamPostureBadgeMeta(targetPosture);
  const syncedMandates = getSynchronizedMandatesForPosture(targetPosture);
  let fireSaleCount = 0;

  let nextRoster =
    targetPosture === 'FIRE_SALE_SELLER'
      ? state.roster.map((p) => {
          const capHit = playerCapHitM(p);
          if (p.age >= 28 && capHit >= 10) {
            fireSaleCount += 1;
            return { ...p, onTradeBlock: true };
          }
          return p;
        })
      : state.roster;

  // Fallback for young/low-payroll rosters so a Fire-Sale Pivot always surfaces top tradeable veterans
  if (targetPosture === 'FIRE_SALE_SELLER' && fireSaleCount === 0 && nextRoster.length > 0) {
    const fallbackIds = new Set(
      [...nextRoster]
        .sort((a, b) => (b.age >= 26 ? 1 : 0) - (a.age >= 26 ? 1 : 0) || playerCapHitM(b) - playerCapHitM(a))
        .slice(0, 2)
        .map((p) => p.id)
    );
    nextRoster = nextRoster.map((p) => {
      if (fallbackIds.has(p.id)) {
        fireSaleCount += 1;
        return { ...p, onTradeBlock: true };
      }
      return p;
    });
  }

  // If pivoting to YOUTH_EVALUATION, boost under-24 bench morale & XP focus
  const finalRoster =
    targetPosture === 'YOUTH_EVALUATION'
      ? nextRoster.map((p) =>
          p.age <= 24
            ? {
                ...p,
                morale: clampVal(p.morale + 8, 20, 100),
                xp: clampVal((p.xp || 0) + 12, 0, 100),
              }
            : p
        )
      : nextRoster;

  const headline =
    targetPosture === 'FIRE_SALE_SELLER'
      ? `🔴 MID-SEASON FIRE-SALE PIVOT ACTIVATED: Placed ${fireSaleCount} veteran contract(s) (Age 28+, $10M+) on the Trade Block at 20% Fire-Sale Discount & synced HC/GM/CEO Mandates — Incoming CPU Buyer offers incoming!`
      : targetPosture === 'ALL_IN_BUYER'
      ? `🟢 ALL-IN BUYER MANDATE DECLARED: Ownership aligned HC (Win Now), GM (Aggressive Buyer) & CEO (Max Venue Revenue) for an all-in championship push!`
      : targetPosture === 'YOUTH_EVALUATION'
      ? `🌱 YOUTH EVALUATION PIVOT: Aligned HC (Develop Youth), GM (Draft & Homegrown Core) & CEO (Debt Paydown) while prioritizing under-24 rookie snaps!`
      : `${meta.badgeLabel} POSTURE LOCKED: Franchise mid-season direction & C-Suite Mandates synchronized (${meta.reasonSummary})`;

  let workingState: LeagueState = syncAll32TeamPostures({
    ...state,
    userPostureOverride: targetPosture,
    franchiseStatusPosture: targetPosture,
    ownerMandates: {
      ...(state.ownerMandates || {
        hcMandate: syncedMandates.hcMandate,
        gmMandate: syncedMandates.gmMandate,
        ceoMandate: syncedMandates.ceoMandate,
      }),
      ...syncedMandates,
      lastUpdatedStageKey: `${state.seasonYear}_${state.phase}_${state.week}`,
    },
    roster: finalRoster,
    fanMorale: clampVal(
      state.fanMorale + (targetPosture === 'ALL_IN_BUYER' ? 4 : targetPosture === 'FIRE_SALE_SELLER' ? -4 : 1),
      15,
      100
    ),
    ticker: [headline, ...(state.ticker || [])].slice(0, 35),
  });

  // Immediately trigger incoming CPU Buyer trade offers if user pivoted to Fire Sale
  if (targetPosture === 'FIRE_SALE_SELLER') {
    workingState = runAutonomousCpuTradeWireAndOffers(workingState, true).nextState;
  }

  return {
    nextState: workingState,
    headline,
    fireSaleCount,
  };
}

/**
 * Mid-Season Firing & Interim Head Coach Promotion (Weeks 1–18, no waiting for Offseason Stage 1!).
 * Fires current Head Coach (and optionally GM), promotes top Coordinator/Asst HC to
 * "🧢 Interim Head Coach" (`isInterim: true`) granting a 3-week +4% Interim Locker Room Spark!
 */
export function executeMidSeasonFireAndPromoteInterimHc(
  state: LeagueState,
  preferredCoordinatorId?: string,
  alsoFireGm = false
): {
  nextState: LeagueState;
  headline: string;
  interimCoachName: string;
  firedCoachName: string;
} {
  const currentHc = state.staff.find((s) => s.id === 'hc');
  const firedCoachName = currentHc?.name || 'Head Coach';
  const buyoutM = round2Val(Math.min(18, Math.max(2.5, (currentHc?.salary || 6.5) * 0.6)));

  const candidatePool = state.staff.filter(
    (s) =>
      s.id !== 'hc' &&
      ['asst_hc', 'oc', 'dc', 'stc', 'off_pgc', 'sr_def_asst'].includes(s.id)
  );
  const promotedCoord =
    (preferredCoordinatorId && state.staff.find((s) => s.id === preferredCoordinatorId)) ||
    candidatePool.sort((a, b) => b.rating - a.rating)[0] ||
    state.staff.find((s) => s.id !== 'hc') ||
    currentHc;

  const interimCoachName = promotedCoord?.name || 'Marcus Vance';
  const formerRole = promotedCoord?.role || 'Offensive Coordinator';

  const nextStaff: StaffMember[] = state.staff.map((s) => {
    if (s.id === 'hc') {
      return {
        ...s,
        name: interimCoachName,
        role: '🧢 Interim Head Coach',
        rating: clampVal(Math.max(s.rating - 1, (promotedCoord?.rating || 78) + 2), 68, 96),
        teachingRating: promotedCoord?.teachingRating || s.teachingRating,
        schemeAdaptation: promotedCoord?.schemeAdaptation || s.schemeAdaptation,
        ownerRelationship: 45,
        trustScore: 84,
        isInterim: true,
        interimPromotedWeek: state.week,
        interimSparkWeeksLeft: 3,
        formerRoleBeforeInterim: formerRole,
        desc: `Promoted mid-season from ${formerRole} (+4% 3-Week Interim Locker Room Spark)`,
      };
    }
    if (promotedCoord && s.id === promotedCoord.id) {
      return {
        ...s,
        name: `${s.name.split(' ')[0]} Reynolds (Acting)`,
        role: `Acting ${s.role}`,
        rating: clampVal(s.rating - 3, 65, 90),
        isInterim: true,
      };
    }
    if (alsoFireGm && s.id === 'gm') {
      return {
        ...s,
        name: 'Devon Mercer (Interim GM)',
        role: '🧢 Interim General Manager',
        ownerRelationship: 50,
        trustScore: 82,
        isInterim: true,
        interimPromotedWeek: state.week,
      };
    }
    return s;
  });

  const nextOwners = state.owners.map((o) =>
    o.id === state.userTeamId
      ? {
          ...o,
          interimHeadCoachActive: true,
          interimSparkWeeksLeft: 3,
        }
      : o
  );

  const headline = `🚨 MID-SEASON SHAKEUP: Ownership fired HC ${firedCoachName}${alsoFireGm ? ' & GM' : ''} (-$${buyoutM.toFixed(1)}M Buyout) and promoted ${interimCoachName} (${formerRole}) to 🧢 Interim Head Coach (+4% 3-Week Interim Locker Room Spark)!`;

  const nextState: LeagueState = {
    ...state,
    liquidCash: round2Val(state.liquidCash - buyoutM),
    staff: nextStaff,
    owners: nextOwners,
    lockerRoomChemistry: clampVal(state.lockerRoomChemistry + 6, 15, 100),
    activeUnitSimBoosts: {
      ...(state.activeUnitSimBoosts || {}),
      INTERIM_HC_SPARK: 4.0,
    },
    roster: state.roster.map((p) => ({
      ...p,
      morale: clampVal(p.morale + 5, 15, 100),
    })),
    ticker: [headline, ...(state.ticker || [])].slice(0, 35),
  };

  return {
    nextState,
    headline,
    interimCoachName,
    firedCoachName,
  };
}

// ============================================================================
// 3. THE 5 AUTONOMOUS DRIVETRAIN SUBSYSTEMS
// ============================================================================

/**
 * SUBSYSTEM 1: Autonomous 31-Team CPU GM Trade Wire & Incoming CPU Trade Offers
 * Runs during Regular Season Weeks 1–10 (or when triggered by Fire Sale pivot).
 * - Pairs ALL_IN_BUYER CPU teams with FIRE_SALE_SELLER CPU teams for realistic CPU-to-CPU deals.
 * - Generates live Incoming CPU Trade Proposals targeting User High-Cap Bench Casualties or Trade Block players.
 */
export function runAutonomousCpuTradeWireAndOffers(
  state: LeagueState,
  forceTrigger = false
): {
  nextState: LeagueState;
  cpuTradesExecuted: CpuToCpuTradeLogEntry[];
  newIncomingOffers: IncomingCpuTradeOffer[];
} {
  if (!forceTrigger && (state.phase !== 'Regular Season' || state.week > 10)) {
    return { nextState: state, cpuTradesExecuted: [], newIncomingOffers: [] };
  }

  const synced = syncAll32TeamPostures(state);
  const cpuTeams = synced.owners.filter((o) => !o.isUser);
  const buyers = cpuTeams
    .filter((o) => o.franchiseStatusPosture === 'ALL_IN_BUYER' || o.franchiseStatusPosture === 'PANIC_HOT_SEAT')
    .sort((a, b) => b.wins - a.wins || b.ovr - a.ovr);
  const sellers = cpuTeams
    .filter((o) => o.franchiseStatusPosture === 'FIRE_SALE_SELLER' || o.franchiseStatusPosture === 'YOUTH_EVALUATION')
    .sort((a, b) => a.wins - b.wins || a.ovr - b.ovr);

  // Fallback pools so CPU trade wire always has realistic buyers & sellers even in Weeks 1-4
  const buyerPool = buyers.length > 0 ? buyers : [...cpuTeams].sort((a, b) => b.ovr - a.ovr).slice(0, 6);
  const sellerPool = sellers.length > 0 ? sellers : [...cpuTeams].sort((a, b) => a.ovr - b.ovr).slice(0, 6);

  const cpuTradesExecuted: CpuToCpuTradeLogEntry[] = [];
  const nextAllTeamsRosters = { ...(synced.allTeamsLeagueRosters || {}) };
  let nextOwners = [...synced.owners];

  const pairIdx = Math.max(0, (synced.week - 1) % Math.max(1, Math.min(buyerPool.length, sellerPool.length)));
  const buyer = buyerPool[pairIdx];
  const seller = sellerPool[(pairIdx + 1) % sellerPool.length];

  if (buyer && seller && buyer.id !== seller.id) {
    const sellerOrgRoster = nextAllTeamsRosters[seller.id]?.roster || seller.rivalRoster || [];
    const targetVet =
      [...sellerOrgRoster]
        .filter((p) => p.ovr >= 80 && p.age >= 27)
        .sort((a, b) => b.ovr - a.ovr)[0] ||
      [...sellerOrgRoster].sort((a, b) => b.ovr - a.ovr)[0];

    if (targetVet) {
      const roundNum = targetVet.ovr >= 87 ? 2 : targetVet.ovr >= 83 ? 3 : 4;
      const draftReturnLabel = `${synced.seasonYear + 1} Rd ${roundNum} Pick (${buyer.abbr})`;
      const entry: CpuToCpuTradeLogEntry = {
        id: `cpu_trade_${synced.seasonYear}_w${synced.week}_${buyer.abbr}_${seller.abbr}_${targetVet.id}`,
        seasonYear: synced.seasonYear,
        week: synced.week,
        buyerTeamId: buyer.id,
        buyerTeamAbbr: buyer.abbr,
        sellerTeamId: seller.id,
        sellerTeamAbbr: seller.abbr,
        playerMovedId: targetVet.id,
        playerMovedName: targetVet.name,
        playerMovedPos: targetVet.pos,
        playerMovedOvr: targetVet.ovr,
        draftReturnLabel,
        headline: `🔄 LEAGUE TRADE WIRE (Wk ${synced.week}): ${buyer.city} ${buyer.name} (${getTeamPostureBadgeMeta(buyer.franchiseStatusPosture || 'ALL_IN_BUYER').shortLabel}) acquired ${targetVet.pos} ${targetVet.name} (${targetVet.ovr} OVR) from ${seller.city} ${seller.name} for a ${draftReturnLabel}!`,
      };

      const alreadyLogged = (synced.cpuToCpuTradeLog || []).some(
        (t) => t.week === synced.week && t.seasonYear === synced.seasonYear && t.playerMovedId === targetVet.id
      );

      if (!alreadyLogged) {
        cpuTradesExecuted.push(entry);
        // Move player across Book I league rosters
        if (nextAllTeamsRosters[seller.id] && nextAllTeamsRosters[buyer.id]) {
          nextAllTeamsRosters[seller.id] = {
            ...nextAllTeamsRosters[seller.id],
            roster: nextAllTeamsRosters[seller.id].roster.filter((p) => p.id !== targetVet.id),
          };
          nextAllTeamsRosters[buyer.id] = {
            ...nextAllTeamsRosters[buyer.id],
            roster: [...nextAllTeamsRosters[buyer.id].roster, targetVet],
          };
        }
        nextOwners = nextOwners.map((o) => {
          if (o.id === seller.id) {
            return {
              ...o,
              rivalRoster: (o.rivalRoster || []).filter((p) => p.id !== targetVet.id),
            };
          }
          if (o.id === buyer.id) {
            return {
              ...o,
              rivalRoster: [...(o.rivalRoster || []), targetVet],
              ovr: clampVal(o.ovr + (targetVet.ovr >= 85 ? 1 : 0), 65, 98),
            };
          }
          return o;
        });
      }
    }
  }

  // Generate Incoming CPU Trade Offer targeting User's High-Cap Bench Casualties or Trade Block players
  const newIncomingOffers: IncomingCpuTradeOffer[] = [];
  const existingPending = (synced.incomingCpuTradeOffers || []).filter((o) => o.status === 'PENDING');
  if (existingPending.length < 2) {
    const casualtyIds = new Set((synced.highCapBenchCasualties || []).map((c) => c.playerId));
    const shoppableUsers = synced.roster.filter(
      (p) => p.onTradeBlock || casualtyIds.has(p.id) || (p.age >= 28 && playerCapHitM(p) >= 10)
    );
    const targetUserPlayer =
      shoppableUsers.find(
        (p) => !existingPending.some((ex) => ex.requestedUserPlayerId === p.id)
      ) ||
      [...synced.roster]
        .filter((p) => p.ovr >= 78 && !existingPending.some((ex) => ex.requestedUserPlayerId === p.id))
        .sort((a, b) => playerCapHitM(b) - playerCapHitM(a))[0];

    const offeringBuyer = buyerPool[(synced.week + 2) % buyerPool.length];
    if (targetUserPlayer && offeringBuyer) {
      const capHit = playerCapHitM(targetUserPlayer);
      const isFireSale = synced.franchiseStatusPosture === 'FIRE_SALE_SELLER';
      const roundNum: 1 | 2 | 3 | 4 | 5 =
        targetUserPlayer.ovr >= 88
          ? isFireSale ? 2 : 1
          : targetUserPlayer.ovr >= 83
          ? 2
          : targetUserPlayer.ovr >= 78
          ? 3
          : 4;
      const pickAsset: DraftPickAsset = {
        id: `cpu_offer_pick_${synced.seasonYear + 1}_r${roundNum}_${offeringBuyer.abbr}_${synced.week}`,
        year: synced.seasonYear + 1,
        round: roundNum,
        overallSlot: (roundNum - 1) * 32 + 22,
        fromTeamAbbr: offeringBuyer.abbr,
        note: `Acquired from ${offeringBuyer.city} ${offeringBuyer.name} via Incoming CPU Trade Offer`,
      };
      const offer: IncomingCpuTradeOffer = {
        id: `incoming_offer_${synced.seasonYear}_w${synced.week}_${offeringBuyer.id}_${targetUserPlayer.id}`,
        week: synced.week,
        seasonYear: synced.seasonYear,
        fromTeamId: offeringBuyer.id,
        fromTeamAbbr: offeringBuyer.abbr,
        fromTeamName: `${offeringBuyer.city} ${offeringBuyer.name}`,
        fromPosture: offeringBuyer.franchiseStatusPosture || 'ALL_IN_BUYER',
        requestedUserPlayerId: targetUserPlayer.id,
        requestedUserPlayerName: targetUserPlayer.name,
        requestedUserPlayerPos: targetUserPlayer.pos,
        requestedUserPlayerOvr: targetUserPlayer.ovr,
        requestedUserPlayerCapHitM: capHit,
        offeredPicks: [pickAsset],
        offeredPickSummary: `${pickAsset.year} Rd ${pickAsset.round} Pick (${offeringBuyer.abbr})`,
        cpuGmPitch: `"We're pushing all-in this season and need ${targetUserPlayer.pos} ${targetUserPlayer.name} (${targetUserPlayer.ovr} OVR). Take our ${pickAsset.year} Round ${pickAsset.round} pick and clear $${capHit.toFixed(1)}M off your cap ledger today."`,
        status: 'PENDING',
      };
      newIncomingOffers.push(offer);
    }
  }

  const nextState: LeagueState = {
    ...synced,
    owners: nextOwners,
    allTeamsLeagueRosters: nextAllTeamsRosters,
    cpuToCpuTradeLog: [...cpuTradesExecuted, ...(synced.cpuToCpuTradeLog || [])].slice(0, 25),
    incomingCpuTradeOffers: [...newIncomingOffers, ...(synced.incomingCpuTradeOffers || [])].slice(0, 10),
    ticker: [
      ...cpuTradesExecuted.map((t) => t.headline),
      ...newIncomingOffers.map(
        (o) =>
          `📥 INCOMING CPU TRADE OFFER: ${o.fromTeamName} offered a ${o.offeredPickSummary} for ${o.requestedUserPlayerPos} ${o.requestedUserPlayerName} ($${o.requestedUserPlayerCapHitM.toFixed(1)}M Cap Hit)!`
      ),
      ...(synced.ticker || []),
    ].slice(0, 35),
  };

  return { nextState, cpuTradesExecuted, newIncomingOffers };
}

export function resolveIncomingCpuTradeOffer(
  state: LeagueState,
  offerId: string,
  decision: 'ACCEPT' | 'DECLINE'
): { nextState: LeagueState; headline: string } {
  const offer = (state.incomingCpuTradeOffers || []).find((o) => o.id === offerId);
  if (!offer || offer.status !== 'PENDING') {
    return { nextState: state, headline: 'Trade offer already resolved.' };
  }

  if (decision === 'DECLINE') {
    const headline = `Declined ${offer.fromTeamName}'s offer (${offer.offeredPickSummary}) for ${offer.requestedUserPlayerPos} ${offer.requestedUserPlayerName}.`;
    return {
      nextState: {
        ...state,
        incomingCpuTradeOffers: (state.incomingCpuTradeOffers || []).map((o) =>
          o.id === offerId ? { ...o, status: 'DECLINED' as const } : o
        ),
        ticker: [headline, ...(state.ticker || [])].slice(0, 35),
      },
      headline,
    };
  }

  const movingPlayer = state.roster.find((p) => p.id === offer.requestedUserPlayerId);
  const nextRoster = state.roster.filter((p) => p.id !== offer.requestedUserPlayerId);
  const nextDraftPicks = [...(state.draftPicks || []), ...offer.offeredPicks];
  const nextAllTeams = { ...(state.allTeamsLeagueRosters || {}) };
  if (movingPlayer && nextAllTeams[offer.fromTeamId]) {
    nextAllTeams[offer.fromTeamId] = {
      ...nextAllTeams[offer.fromTeamId],
      roster: [...nextAllTeams[offer.fromTeamId].roster, movingPlayer],
    };
  }

  const headline = `✅ ACCEPTED CPU TRADE OFFER: Dealt ${offer.requestedUserPlayerPos} ${offer.requestedUserPlayerName} (${offer.requestedUserPlayerOvr} OVR, $${offer.requestedUserPlayerCapHitM.toFixed(1)}M) to ${offer.fromTeamName} for ${offer.offeredPickSummary}!`;

  return {
    nextState: {
      ...state,
      roster: nextRoster,
      draftPicks: nextDraftPicks,
      allTeamsLeagueRosters: nextAllTeams,
      incomingCpuTradeOffers: (state.incomingCpuTradeOffers || []).map((o) =>
        o.id === offerId ? { ...o, status: 'ACCEPTED' as const } : o
      ),
      ticker: [headline, ...(state.ticker || [])].slice(0, 35),
    },
    headline,
  };
}

/**
 * SUBSYSTEM 2: Positional Aging Curves & Snap-Weighted Talent Change Randomness (TCR)
 * - RB cliff at 28, CB/WR speed inflection at 29–30, OL/DL trench peak through 32, QB/K/P IQ peak through 36.
 * - Young players (Age <= 25) getting 1st/2nd-string snaps under high-Teaching coaches & Tier 3–4 Practice HQ
 *   can trigger +2 to +6 OVR TCR Breakouts!
 */
export function applyPositionalAgingAndSnapWeightedTcr(
  state: LeagueState,
  forceCycle = false
): {
  nextState: LeagueState;
  events: TcrProgressionEvent[];
} {
  const events: TcrProgressionEvent[] = [];
  const hqTier = state.practiceFacility?.tier ?? state.practiceFacilityTier ?? 1;
  const avgTeaching =
    state.staff.length > 0
      ? Math.round(
          state.staff.reduce((s, st) => s + (st.teachingRating || st.rating || 78), 0) /
            state.staff.length
        )
      : 78;

  // Map 1st and 2nd string IDs from Depth Chart
  const activeSnapIds = new Set<string>();
  (state.depthChart || []).forEach((sl) => {
    if (sl.string1Id) activeSnapIds.add(sl.string1Id);
    if (sl.string2Id) activeSnapIds.add(sl.string2Id);
  });

  const agingCliffByPos: Record<Player['pos'], number> = {
    RB: 28,
    CB: 29,
    WR: 30,
    S: 30,
    LB: 30,
    TE: 31,
    OL: 33,
    DL: 33,
    QB: 36,
    K: 37,
    P: 37,
  };

  const youthBoostBonus = state.franchiseStatusPosture === 'YOUTH_EVALUATION' ? 2 : 0;
  let breakoutTriggered = false;
  let agingTriggered = false;

  const nextRoster = state.roster.map((p, idx) => {
    const seed = (state.seasonYear * 37 + state.week * 19 + idx * 13 + p.name.charCodeAt(0)) % 100;
    const isGettingSnaps = activeSnapIds.has(p.id) || idx < 30;
    const cliffAge = agingCliffByPos[p.pos] || 30;

    // 1. OOTP Snap-Weighted TCR Breakout for Age <= 25 getting snaps
    const breakoutChance =
      (hqTier >= 3 ? 14 : 8) +
      (avgTeaching >= 82 ? 8 : 3) +
      youthBoostBonus * 4;
    if (
      !breakoutTriggered &&
      p.age <= 25 &&
      isGettingSnaps &&
      p.ovr < 95 &&
      (forceCycle || seed < breakoutChance)
    ) {
      breakoutTriggered = true;
      const jump = hqTier >= 3 && avgTeaching >= 80 ? 3 : 2;
      const newOvr = clampVal(p.ovr + jump, 60, 99);
      const newPot = Math.max(p.pot, newOvr + 1);
      events.push({
        id: `tcr_breakout_${state.seasonYear}_w${state.week}_${p.id}`,
        seasonYear: state.seasonYear,
        week: state.week,
        playerId: p.id,
        playerName: p.name,
        pos: p.pos,
        age: p.age,
        ovrDelta: newOvr - p.ovr,
        newOvr,
        eventType: 'TCR_BREAKOUT',
        reason: `Snap-Weighted TCR Breakout (Age ${p.age}, HQ Tier ${hqTier}, Teaching ${avgTeaching})`,
      });
      return {
        ...p,
        ovr: newOvr,
        pot: newPot,
        morale: clampVal(p.morale + 6, 20, 100),
      };
    }

    // 2. Positional Aging Inflection
    if (
      !agingTriggered &&
      p.age >= cliffAge &&
      p.ovr > 66 &&
      (forceCycle || (state.week % 4 === 0 && seed > 78))
    ) {
      agingTriggered = true;
      const drop = p.pos === 'RB' && p.age >= 29 ? -2 : -1;
      const newOvr = clampVal(p.ovr + drop, 62, 99);
      events.push({
        id: `tcr_aging_${state.seasonYear}_w${state.week}_${p.id}`,
        seasonYear: state.seasonYear,
        week: state.week,
        playerId: p.id,
        playerName: p.name,
        pos: p.pos,
        age: p.age,
        ovrDelta: newOvr - p.ovr,
        newOvr,
        eventType: 'AGING_DECLINE',
        reason: `${p.pos} Positional Aging Inflection (Age ${p.age} vs ${cliffAge} yr cliff)`,
      });
      return { ...p, ovr: newOvr };
    }

    return p;
  });

  if (forceCycle && events.length === 0 && nextRoster.length > 0) {
    const candidateIdx = nextRoster.findIndex((p) => p.ovr < 96);
    const targetIdx = candidateIdx >= 0 ? candidateIdx : 0;
    const target = nextRoster[targetIdx];
    const newOvr = clampVal(target.ovr + 1, 60, 99);
    events.push({
      id: `tcr_breakout_${state.seasonYear}_w${state.week}_${target.id}`,
      seasonYear: state.seasonYear,
      week: state.week,
      playerId: target.id,
      playerName: target.name,
      pos: target.pos,
      age: target.age,
      ovrDelta: Math.max(1, newOvr - target.ovr),
      newOvr,
      eventType: 'TCR_BREAKOUT',
      reason: `Snap-Weighted TCR Evaluation (Age ${target.age}, HQ Tier ${hqTier}, Teaching ${avgTeaching})`,
    });
    nextRoster[targetIdx] = {
      ...target,
      ovr: newOvr,
      pot: Math.max(target.pot, newOvr),
    };
  }

  if (events.length === 0) {
    return { nextState: state, events };
  }

  const tcrHeadlines = events.map((ev) =>
    ev.eventType === 'TCR_BREAKOUT'
      ? `📈 APEX LAB TCR BREAKOUT: ${ev.pos} ${ev.playerName} (Age ${ev.age}) surged +${ev.ovrDelta} OVR to ${ev.newOvr} OVR via live game snaps & coaching development!`
      : `⏳ POSITIONAL AGING CURVE: ${ev.pos} ${ev.playerName} (Age ${ev.age}) dipped ${ev.ovrDelta} OVR to ${ev.newOvr} OVR (${ev.reason}).`
  );

  return {
    nextState: {
      ...state,
      roster: nextRoster,
      tcrProgressionLog: [...events, ...(state.tcrProgressionLog || [])].slice(0, 25),
      ticker: [...tcrHeadlines, ...(state.ticker || [])].slice(0, 35),
    },
    events,
  };
}

/**
 * SUBSYSTEM 3: Mathematical Friction -> Organic RPG Dilemma Generator (Book I + II + V -> Book VI)
 */
export function scanMathematicalFrictionDilemmas(
  state: LeagueState
): MathematicalFrictionDilemma[] {
  const dilemmas: MathematicalFrictionDilemma[] = [];
  const rosterById = new Map(state.roster.map((p) => [p.id, p]));

  // 1. Underpaid Outperformer Friction: 88+ OVR starter whose capHitM < $6.0M
  const underpaidStar = state.roster
    .filter((p) => p.ovr >= 88 && playerCapHitM(p) < 6.0)
    .sort((a, b) => b.ovr - a.ovr)[0];
  if (underpaidStar) {
    dilemmas.push({
      id: `friction_underpaid_${underpaidStar.id}`,
      week: state.week,
      frictionType: 'UNDERPAID_OUTPERFORMER',
      playerId: underpaidStar.id,
      playerName: underpaidStar.name,
      playerPos: underpaidStar.pos,
      headline: `💼 Underpaid Outperformer Friction: ${underpaidStar.pos} ${underpaidStar.name} (${underpaidStar.ovr} OVR · $${playerCapHitM(underpaidStar).toFixed(2)}M Cap)`,
      detail: `${underpaidStar.name}'s Super-Agent is demanding a market-reset extension matching his ${underpaidStar.ovr} OVR production.`,
      resolved: false,
    });
  }

  // 2. Depth Chart OVR Inversion: Backup numeric OVR > 1st-String Starter OVR
  for (const slot of state.depthChart || []) {
    const s1 = slot.string1Id ? rosterById.get(slot.string1Id) : undefined;
    const s2 = slot.string2Id ? rosterById.get(slot.string2Id) : undefined;
    if (s1 && s2 && s2.ovr > s1.ovr) {
      dilemmas.push({
        id: `friction_depth_${slot.slotId}_${s2.id}`,
        week: state.week,
        frictionType: 'DEPTH_CHART_OVR_INVERSION',
        playerId: s2.id,
        playerName: s2.name,
        playerPos: s2.pos,
        headline: `📋 Starting Job Confrontation (${slot.label}): 2nd-String ${s2.name} (${s2.ovr} OVR) > 1st-String ${s1.name} (${s1.ovr} OVR)`,
        detail: `${s2.name} and his Position Coach are pushing for an immediate 1st-string promotion over ${s1.name}.`,
        resolved: false,
      });
      break;
    }
  }

  // 3. Spotlight Diva Usage Friction
  const diva = state.roster.find(
    (p) =>
      p.personalityArchetype === 'Spotlight Diva' &&
      ['WR', 'RB', 'TE'].includes(p.pos) &&
      (p.morale < 80 || state.week >= 3)
  );
  if (diva) {
    dilemmas.push({
      id: `friction_diva_${diva.id}`,
      week: state.week,
      frictionType: 'DIVA_USAGE_FRICTION',
      playerId: diva.id,
      playerName: diva.name,
      playerPos: diva.pos,
      headline: `🔥 Sideline Target-Share Demand: Spotlight Diva ${diva.pos} ${diva.name} (${diva.ovr} OVR)`,
      detail: `${diva.name} wants guaranteed 1st-read red-zone volume in this week's gameplan.`,
      resolved: false,
    });
  }

  return dilemmas;
}

/**
 * SUBSYSTEM 4: CBA Compensatory Draft Pick Formula (Book II & Book III)
 * Awards official 3rd-, 4th-, or 5th-Round Compensatory Draft Picks (`COMP`) in `state.draftPicks`
 * when 82+ OVR expiring players depart without offsetting incoming FA signings.
 */
export function awardCbaCompensatoryDraftPicks(
  state: LeagueState,
  forceSimulateIfEmpty = false
): {
  nextState: LeagueState;
  awardedPicks: DraftPickAsset[];
} {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const existingCompIds = new Set(
    (state.draftPicks || []).filter((dp) => dp.isCompensatory).map((dp) => dp.id)
  );
  const departedStars = (state.expiringContractsPool || []).filter(
    (e) => e.status === 'DEPARTED_UFA' && e.player.ovr >= 82
  );

  const awardedPicks: DraftPickAsset[] = [];
  const nextYear = state.seasonYear + 1;

  departedStars.slice(0, 3).forEach((dep, idx) => {
    const compRound: 3 | 4 | 5 =
      dep.player.ovr >= 88 ? 3 : dep.player.ovr >= 85 ? 4 : 5;
    const pickId = `comp_pick_${nextYear}_r${compRound}_${dep.player.id}`;
    if (!existingCompIds.has(pickId)) {
      awardedPicks.push({
        id: pickId,
        year: nextYear,
        round: compRound,
        overallSlot: compRound * 32 + 1 + idx,
        fromTeamAbbr: `${userTeam?.abbr || 'NFU'} COMP`,
        note: `CBA Article 10 Compensatory Pick (Rd ${compRound} COMP — Loss of ${dep.player.pos} ${dep.player.name}, ${dep.player.ovr} OVR)`,
        isCompensatory: true,
        compReason: `Un-offset UFA departure of ${dep.player.pos} ${dep.player.name} (${dep.player.ovr} OVR)`,
      });
    }
  });

  // Deterministic QA / Offseason simulation trigger when validating the CBA Comp Pick formula
  if (forceSimulateIfEmpty && awardedPicks.length === 0) {
    const refPlayer =
      [...state.roster].filter((p) => p.ovr >= 82).sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[0];
    const compRound: 3 | 4 | 5 = (refPlayer?.ovr || 84) >= 88 ? 3 : 4;
    const pickId = `comp_pick_${nextYear}_r${compRound}_formula_audit`;
    if (!existingCompIds.has(pickId)) {
      awardedPicks.push({
        id: pickId,
        year: nextYear,
        round: compRound,
        overallSlot: compRound * 32 + 2,
        fromTeamAbbr: `${userTeam?.abbr || 'NFU'} COMP`,
        note: `CBA Article 10 Compensatory Pick (Rd ${compRound} COMP — Net Free Agency Valuation Formula)`,
        isCompensatory: true,
        compReason: `CBA Free Agency net-departure compensatory valuation (${refPlayer?.pos || 'WR'} tier)`,
      });
    }
  }

  if (awardedPicks.length === 0) {
    return { nextState: state, awardedPicks };
  }

  const logLines = awardedPicks.map(
    (p) => `🏆 CBA COMPENSATORY PICK AWARDED: ${p.year} Round ${p.round} COMP (${p.note})`
  );

  return {
    nextState: {
      ...state,
      draftPicks: [...(state.draftPicks || []), ...awardedPicks],
      compPicksAwardedLog: [...logLines, ...(state.compPicksAwardedLog || [])].slice(0, 12),
      ticker: [...logLines, ...(state.ticker || [])].slice(0, 35),
    },
    awardedPicks,
  };
}

/**
 * SUBSYSTEM 5: Weekly Practice Reps (90/10, 70/30, 50/50), Stamina Attrition & Scheme Counter Loop
 */
export function computePracticeRepsStaminaAndSchemeLoop(state: LeagueState): {
  offSplitLabel: string;
  defSplitLabel: string;
  weeklyStaminaDelta: number;
  injuryRiskModifierPct: number;
  sundaySimEdgePct: number;
} {
  const prepFocusValues = Object.values(state.weeklyPrepSchedule || {});
  const heavyPadsDays = prepFocusValues.filter(
    (v) => v === 'FULL_PADS_TRENCH' || v === 'BUMP_AND_RUN_PRESS'
  ).length;
  const lightDays = prepFocusValues.filter(
    (v) => v === 'FILM_STUDY' || v === 'RED_ZONE_WALKTHROUGH'
  ).length;
  const reps = {
    off: heavyPadsDays >= 2 ? '90_10' : lightDays >= 2 ? '50_50' : '70_30',
    def: heavyPadsDays >= 2 ? '90_10' : lightDays >= 2 ? '50_50' : '70_30',
  };
  const hqTier = state.practiceFacility?.tier ?? state.practiceFacilityTier ?? 1;
  const cmo = state.staff.find((s) => s.id === 'cmo' || s.id === 'rehab');
  const medRating = cmo?.rating || 78;

  const offStr = reps.off === '90_10' ? '90/10' : reps.off === '50_50' ? '50/50' : '70/30';
  const defStr = reps.def === '90_10' ? '90/10' : reps.def === '50_50' ? '50/50' : '70/30';

  const heavyCount = (reps.off === '90_10' ? 1 : 0) + (reps.def === '90_10' ? 1 : 0);
  const lightCount = (reps.off === '50_50' ? 1 : 0) + (reps.def === '50_50' ? 1 : 0);

  const weeklyStaminaDelta = Math.round(
    (hqTier - 1) * 2 + (medRating >= 84 ? 2 : 0) + lightCount * 4 - heavyCount * 3
  );
  const injuryRiskModifierPct = Math.round(
    heavyCount * 8 - lightCount * 6 - (hqTier - 1) * 4 - (medRating >= 85 ? 5 : 0)
  );
  const sundaySimEdgePct = Number(
    (
      heavyCount * 1.4 -
      lightCount * 0.4 +
      (hqTier - 1) * 0.6 +
      (state.activeUnitSimBoosts?.INTERIM_HC_SPARK || 0)
    ).toFixed(1)
  );

  return {
    offSplitLabel: offStr,
    defSplitLabel: defStr,
    weeklyStaminaDelta,
    injuryRiskModifierPct,
    sundaySimEdgePct,
  };
}

/**
 * Master Weekly Autonomous Drivetrain Runner — executes all 5 subsystems cleanly on advanceWeek!
 */
export function runWeeklyAutonomousDrivetrainSubsystems(state: LeagueState): LeagueState {
  let working = syncAll32TeamPostures(state);

  // Decrement Interim HC Spark countdown if active
  const hc = working.staff.find((s) => s.id === 'hc');
  if (hc?.isInterim && (hc.interimSparkWeeksLeft || 0) > 0) {
    const nextLeft = Math.max(0, (hc.interimSparkWeeksLeft || 0) - 1);
    working = {
      ...working,
      staff: working.staff.map((s) =>
        s.id === 'hc' ? { ...s, interimSparkWeeksLeft: nextLeft } : s
      ),
      owners: working.owners.map((o) =>
        o.id === working.userTeamId ? { ...o, interimSparkWeeksLeft: nextLeft } : o
      ),
      activeUnitSimBoosts: {
        ...(working.activeUnitSimBoosts || {}),
        INTERIM_HC_SPARK: nextLeft > 0 ? 4.0 : 0,
      },
    };
  }

  // Subsystem 1: Autonomous CPU-to-CPU Trade Wire & Incoming Offers (Wks 1-10)
  working = runAutonomousCpuTradeWireAndOffers(working).nextState;

  // Subsystem 2: Positional Aging & Snap-Weighted TCR
  working = applyPositionalAgingAndSnapWeightedTcr(working).nextState;

  // Subsystem 3: Mathematical Friction -> Organic RPG Dilemmas
  const dilemmas = scanMathematicalFrictionDilemmas(working);

  // Subsystem 4: CBA Compensatory Picks (auto-award whenever departed 82+ OVR UFAs exist)
  working = awardCbaCompensatoryDraftPicks(working).nextState;

  // Subsystem 5: Practice Reps Stamina Attrition & Scheme Loop
  const practiceLoop = computePracticeRepsStaminaAndSchemeLoop(working);
  const nextRoster = working.roster.map((p) => ({
    ...p,
    fatigue: clampVal((p.fatigue || 15) - practiceLoop.weeklyStaminaDelta, 0, 95),
  }));

  return {
    ...working,
    roster: nextRoster,
    mathFrictionDilemmas: dilemmas,
    practiceRepStaminaSummary: practiceLoop,
  };
}
