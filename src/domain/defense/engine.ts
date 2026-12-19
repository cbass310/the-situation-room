/**
 * The Situation Room — Master Defense Domain Simulation Engine
 * 100% Pure TypeScript (Zero DOM, Canvas, Three.js, or Supabase imports).
 * Orchestrates the 7-layer Terminal Mogul Core with defense rules,
 * 5 branches, administration matrix, syndicates, confirmation hearing,
 * War Powers clock, live ops, dilemmas, flashpoints, and legacy grading.
 */

import {
  advanceCalendarWeek,
  applyMasterLedgerTransaction,
  canAfford,
  createCalendarState,
  createCommsFeedState,
  createLedgerState,
  createRpgBranchingState,
  createSeededRng,
  formatCalendarStamp,
  hydrateDilemmaEvent,
  mixSeed32,
  popDueRipples,
  pushCommsMessage,
  resolveDilemmaChoice,
  resolveStepByStepSimulation,
  selectEligibleDilemmas,
  selectEligibleWildcards,
  type DilemmaEvent,
  type SimModifier,
  type SimStepSpec,
  type TokenMap,
} from '../../core';
import {
  buildBaseIdentityRegistry,
  CONFIRMATION_HEARING_QUESTIONS,
  createInitialBranches,
  createInitialFlashpoints,
  createInitialRegions,
  createInitialSyndicates,
  OPERATION_BLUEPRINTS,
  POTUS_NAMES_BY_ARCHETYPE,
  SITUATION_ROOM_SCHEMA_VERSION,
} from './config';
import {
  advanceWeeklyIntelAndPlots,
  getNextActionableNode,
  neutralizeSyndicateTier,
} from './intel';
import { syncAdministrationIdentities } from './careerCycle';
import {
  adjustStakeholderApproval,
  computeCongressionalApproval,
  computeQuarterlyBudgetMultiplier,
  createInitialAdministration,
  evaluateOperationAuthorization,
  getDepartmentBranding,
  getPotusRules,
  resolveMidtermElection,
  resolvePresidentialElection,
} from './politics';
import { pushThreeNetworkSpin } from './mediaSpin';
import type {
  DefconLevel,
  DefenseGameState,
  EndgameTrackId,
  FlashpointTheaterId,
  LegacyReport,
  LiveOperationRecord,
  MilitaryBranchId,
  OperationProposal,
  OperationTypeId,
  PotusArchetypeId,
  RegionId,
  RulesOfEngagement,
  SyndicateId,
  SyndicateTierId,
} from './types';

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));
const round2 = (v: number): number => Math.round(v * 100) / 100;

export interface NewCampaignOptions {
  secDefName?: string;
  potusArchetype?: PotusArchetypeId;
  seed?: number;
  skipConfirmation?: boolean;
}

export function createInitialDefenseState(
  options: NewCampaignOptions = {}
): DefenseGameState {
  const secDefName = (options.secDefName ?? 'SecDef Jordan Hayes').trim() || 'SecDef Jordan Hayes';
  const potusArchetype: PotusArchetypeId = options.potusArchetype ?? 'DIPLOMAT';
  const seed = (options.seed ?? 0x51a71001) >>> 0;
  const calendar = createCalendarState();
  const stamp = formatCalendarStamp(calendar);
  const potusName = POTUS_NAMES_BY_ARCHETYPE[potusArchetype];

  let comms = createCommsFeedState(90);
  comms = pushCommsMessage(comms, {
    week: 1,
    stamp,
    priority: 'PRIORITY',
    category: 'POLITICS',
    source: 'WHITE HOUSE',
    headline: `${potusName} nominates ${secDefName} as U.S. Secretary of Defense.`,
  });
  comms = pushCommsMessage(comms, {
    week: 1,
    stamp,
    priority: 'INTEL',
    category: 'INTEL',
    source: 'USSPACECOM',
    headline: 'Three hostile syndicates active: Crimson Meridian (Red Sea), Black Static (E. Europe), Iron Crescent (Levant).',
  });

  const ledger = createLedgerState({
    initialBalance: 115,
    quarterlyAllocation: 118,
    reserveFloor: 20,
  });

  return {
    version: SITUATION_ROOM_SCHEMA_VERSION,
    secDefName,
    careerPhase: options.skipConfirmation ? 'ACTIVE_COMMAND' : 'CONFIRMATION_HEARING',
    seed,
    calendar,
    ledger,
    comms,
    rpg: createRpgBranchingState(),
    identities: buildBaseIdentityRegistry(potusName),

    defcon: 4,
    politicalCapital: 55,
    alliedTrust: 68,
    publicConfidence: 62,
    legacyScore: 52,

    regions: createInitialRegions(),
    branches: createInitialBranches(),
    administration: createInitialAdministration(potusArchetype, seed),
    syndicates: createInitialSyndicates(),
    flashpoints: createInitialFlashpoints(),

    warPowers: {
      active: false,
      daysElapsed: 0,
      maxDays: 60,
      regionId: null,
      operationTitle: null,
      aumfRequested: false,
      aumfApproved: false,
      violated: false,
    },
    confirmation: {
      completed: Boolean(options.skipConfirmation),
      currentQuestionIndex: 0,
      answers: [],
      projectedYesVotes: 54,
      finalYesVotes: options.skipConfirmation ? 62 : 0,
      finalNoVotes: options.skipConfirmation ? 38 : 0,
      vpTieBreakerUsed: false,
      confirmed: Boolean(options.skipConfirmation),
    },

    activeDilemma: null,
    lastDilemmaReceipt: null,
    activeLiveOp: null,
    opHistory: [],
    pendingElection: null,
    constitutionalEndgame: null,
    legacyReport: null,
    eRingMovesLeft: 3,
    seenERingIds: [],

    metrics: {
      operationsSucceeded: 0,
      operationsFailed: 0,
      totalCasualties: 0,
      totalCollateral: 0,
      warPowersViolations: 0,
      aumfsPassed: 0,
      flashpointsContained: 0,
      lameDuckTerm: false,
    },
  };
}

/**
 * Answers one question in the 3-question Senate Armed Services Confirmation Hearing.
 * After question 3, produces a live roll-call vote (e.g. 64-36 or 51-50 VP tie-break)
 * that sets starting Political Capital and Congressional Approval.
 */
export function answerConfirmationQuestion(
  state: DefenseGameState,
  optionId: string
): DefenseGameState {
  if (state.confirmation.completed) return state;
  const qIndex = state.confirmation.currentQuestionIndex;
  const question = CONFIRMATION_HEARING_QUESTIONS[qIndex];
  if (!question) return state;

  const chosen =
    question.options.find((o) => o.id === optionId) ?? question.options[0];
  const projectedYes = clamp(state.confirmation.projectedYesVotes + chosen.voteDelta, 48, 86);

  let nextAdmin = adjustStakeholderApproval(
    state.administration,
    'HOUSE',
    chosen.houseDelta
  );
  nextAdmin = adjustStakeholderApproval(nextAdmin, 'SENATE', chosen.senateDelta);
  nextAdmin = adjustStakeholderApproval(nextAdmin, 'POTUS', chosen.potusDelta);

  const nextAnswers = [
    ...state.confirmation.answers,
    { questionId: question.id, optionId: chosen.id, label: chosen.label },
  ];

  const isFinalQuestion = qIndex + 1 >= CONFIRMATION_HEARING_QUESTIONS.length;
  const stamp = formatCalendarStamp(state.calendar);

  let nextComms = pushCommsMessage(state.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: 'ROUTINE',
    category: 'POLITICS',
    source: 'SASC HEARING',
    headline: `${question.senatorName}: ${chosen.rebuttal}`,
  });

  if (!isFinalQuestion) {
    return {
      ...state,
      politicalCapital: clamp(state.politicalCapital + chosen.pcDelta, 0, 100),
      alliedTrust: clamp(state.alliedTrust + chosen.alliedDelta, 0, 100),
      administration: nextAdmin,
      comms: nextComms,
      confirmation: {
        ...state.confirmation,
        currentQuestionIndex: qIndex + 1,
        answers: nextAnswers,
        projectedYesVotes: projectedYes,
      },
    };
  }

  // Final roll-call tally — if 50 or below, VP breaks a 50-50 tie (51-50)
  const vpTieBreakerUsed = projectedYes <= 50;
  const finalYesVotes = vpTieBreakerUsed ? 51 : projectedYes;
  const finalNoVotes = vpTieBreakerUsed ? 50 : 100 - finalYesVotes;

  const voteMarginPcBonus = vpTieBreakerUsed
    ? -6
    : finalYesVotes >= 65
    ? 10
    : finalYesVotes >= 58
    ? 5
    : 0;

  nextComms = pushCommsMessage(nextComms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: 'PRIORITY',
    category: 'POLITICS',
    source: 'U.S. SENATE',
    headline: vpTieBreakerUsed
      ? `SENATE CONFIRMS SECDEF 51-50 ON VP TIE-BREAK — BRUISING MANDATE ON CAPITOL HILL.`
      : `SENATE CONFIRMS ${state.secDefName.toUpperCase()} BY ${finalYesVotes}-${finalNoVotes} BIPARTISAN ROLL CALL.`,
  });
  nextComms = pushThreeNetworkSpin(nextComms, {
    week: state.calendar.totalWeek,
    stamp,
    eventKind: 'HEARING',
    subject: vpTieBreakerUsed
      ? `${state.secDefName} confirmed 51-50 on VP tie-break`
      : `${state.secDefName} confirmed ${finalYesVotes}-${finalNoVotes}`,
    deptCode: getDepartmentBranding(nextAdmin).code,
  });

  return {
    ...state,
    politicalCapital: clamp(
      state.politicalCapital + chosen.pcDelta + voteMarginPcBonus,
      10,
      100
    ),
    alliedTrust: clamp(state.alliedTrust + chosen.alliedDelta, 0, 100),
    administration: nextAdmin,
    comms: nextComms,
    confirmation: {
      completed: true,
      currentQuestionIndex: qIndex,
      answers: nextAnswers,
      projectedYesVotes: projectedYes,
      finalYesVotes,
      finalNoVotes,
      vpTieBreakerUsed,
      confirmed: true,
    },
  };
}

export function enterActiveCommandFromHearing(
  state: DefenseGameState
): DefenseGameState {
  if (!state.confirmation.completed) return state;
  return {
    ...state,
    careerPhase: 'ACTIVE_COMMAND',
  };
}

/**
 * Calculates R&D upgrade cost for a branch (applying TECHNOCRAT -25% modifier).
 */
export function getBranchUpgradeCostB(
  state: DefenseGameState,
  branchId: MilitaryBranchId
): number {
  const branch = state.branches[branchId];
  const baseCost = branch.techLevel * 12;
  const potusMult = getPotusRules(state.administration.potusArchetype).rdCostMult;
  return round2(baseCost * potusMult);
}

export function upgradeBranchTech(
  state: DefenseGameState,
  branchId: MilitaryBranchId
): { nextState: DefenseGameState; ok: boolean; reason?: string } {
  const branch = state.branches[branchId];
  if (branch.techLevel >= 5) {
    return { nextState: state, ok: false, reason: 'Branch already at maximum Tech Level 5.' };
  }
  const cost = getBranchUpgradeCostB(state, branchId);
  if (!canAfford(state.ledger, cost)) {
    return {
      nextState: state,
      ok: false,
      reason: `Insufficient defense budget ($${cost.toFixed(1)}B required).`,
    };
  }

  const nextTier = branch.techLevel + 1;
  const stamp = formatCalendarStamp(state.calendar);
  const ledgerApplied = applyMasterLedgerTransaction(state, {
    week: state.calendar.totalWeek,
    stamp,
    source: 'R_AND_D',
    label: `${branch.shortName} Tech Modernization Tier ${nextTier}`,
    budgetDeltaB: -cost,
    branchDeltas: {
      [branchId]: {
        techLevel: 1,
        readiness: 6,
        upkeepMod: 0.25,
      },
    },
    tags: ['R_AND_D', branchId, `T${nextTier}`],
  });

  const nextComms = pushCommsMessage(ledgerApplied.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: 'ROUTINE',
    category: 'BUDGET',
    source: 'PENTAGON R&D',
    headline: `${branch.name} upgraded to Tech Level ${ledgerApplied.branches[branchId].techLevel} ($${cost.toFixed(1)}B).`,
  });

  return {
    ok: true,
    nextState: {
      ...ledgerApplied,
      comms: nextComms,
    },
  };
}

export function redeployBranch(
  state: DefenseGameState,
  branchId: MilitaryBranchId,
  regionId: RegionId | null
): DefenseGameState {
  const branch = state.branches[branchId];
  const prevRegionId = branch.deployedRegionId;
  const nextRegions = { ...state.regions };

  if (branchId === 'NAVY') {
    if (prevRegionId) {
      nextRegions[prevRegionId] = {
        ...nextRegions[prevRegionId],
        carrierStationed: false,
      };
    }
    if (regionId) {
      nextRegions[regionId] = {
        ...nextRegions[regionId],
        carrierStationed: true,
      };
    }
  }

  const nextBranch = {
    ...branch,
    deployedRegionId: regionId,
    deployedWeeks: regionId ? (prevRegionId === regionId ? branch.deployedWeeks : 1) : 0,
  };

  // If withdrawing Tier 3 deployed forces and War Powers clock was active for that region, stand down clock
  let nextWarPowers = state.warPowers;
  if (
    !regionId &&
    (branchId === 'NAVY' || branchId === 'ARMY') &&
    state.warPowers.active &&
    !state.warPowers.aumfApproved &&
    state.warPowers.regionId === prevRegionId
  ) {
    nextWarPowers = {
      ...state.warPowers,
      active: false,
      daysElapsed: 0,
      regionId: null,
      operationTitle: null,
    };
  }

  const stamp = formatCalendarStamp(state.calendar);
  const nextComms = pushCommsMessage(state.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: 'ROUTINE',
    category: 'OPS',
    source: 'JOINT STAFF',
    headline: regionId
      ? `${branch.shortName} redeployed forward to ${state.regions[regionId].name}.`
      : `${branch.shortName} recalled to CONUS garrison for readiness recovery.`,
  });

  return {
    ...state,
    regions: nextRegions,
    warPowers: nextWarPowers,
    comms: nextComms,
    branches: {
      ...state.branches,
      [branchId]: nextBranch,
    },
  };
}

/**
 * Builds a structured operation proposal ready for Situation Room pitch & authorization.
 */
export function buildOperationProposal(
  state: DefenseGameState,
  opType: OperationTypeId,
  regionId: RegionId,
  roe: RulesOfEngagement,
  targetSyndicateId?: SyndicateId
): OperationProposal {
  const bp = OPERATION_BLUEPRINTS[opType];
  const branch = state.branches[bp.branchId];
  const potusRules = getPotusRules(state.administration.potusArchetype);

  const syn = targetSyndicateId ? state.syndicates[targetSyndicateId] : undefined;
  const actionableNode = syn ? getNextActionableNode(syn) : null;
  const intelPct = syn ? syn.intelPct : state.regions[regionId].reconCoveragePct;

  const techBonus = (branch.techLevel - 1) * 5;
  const spaceAirBias =
    (bp.branchId === 'SPACE_FORCE' || bp.branchId === 'AIR_FORCE')
      ? potusRules.spaceAirBiasBonus
      : 0;
  const roeMod = roe === 'AGGRESSIVE' ? 8 : roe === 'STRICT' ? -5 : 0;
  const fatiguePenalty = Math.round(branch.fatigue * 0.25);
  const effective =
    branch.readiness * 0.65 +
    techBonus +
    intelPct * 0.22 +
    spaceAirBias +
    roeMod -
    fatiguePenalty;
  const diff = actionableNode ? actionableNode.difficulty : bp.baseDifficulty;
  const estSuccess = clamp(52 + (effective - diff) * 1.4, 15, 96);

  return {
    id: `op-${state.calendar.totalWeek}-${state.opHistory.length + 1}`,
    opType,
    title: actionableNode
      ? `${bp.label}: ${actionableNode.codename}`
      : `${bp.label} (${state.regions[regionId].code})`,
    branchId: bp.branchId,
    regionId,
    targetSyndicateId,
    targetTier: actionableNode?.tier,
    clearanceTier: bp.clearanceTier,
    roe,
    budgetCostB: bp.budgetCostB,
    pcCost: bp.pcCost,
    intelRequiredPct: bp.clearanceTier === 1 ? 0 : potusRules.intelThresholdPct,
    estimatedSuccessPct: estSuccess,
  };
}

/**
 * Authorizes and resolves an operation step-by-step via src/core/ratingsSim.ts
 * (APPROACH -> ENGAGEMENT -> EXTRACTION).
 */
export function executeMilitaryOperation(
  state: DefenseGameState,
  proposal: OperationProposal,
  requestAumf: boolean
): { nextState: DefenseGameState; record: LiveOperationRecord | null; error?: string } {
  const branch = state.branches[proposal.branchId];
  const bp = OPERATION_BLUEPRINTS[proposal.opType];

  if (!canAfford(state.ledger, proposal.budgetCostB)) {
    return {
      nextState: state,
      record: null,
      error: `Insufficient budget ($${proposal.budgetCostB.toFixed(1)}B required).`,
    };
  }
  if (state.politicalCapital < proposal.pcCost) {
    return {
      nextState: state,
      record: null,
      error: `Insufficient Political Capital (${proposal.pcCost} PC required).`,
    };
  }
  if (branch.readiness < 25) {
    return {
      nextState: state,
      record: null,
      error: `${branch.shortName} readiness critically low (${branch.readiness}%). Rest or modernize first.`,
    };
  }

  const auth = evaluateOperationAuthorization(state, proposal, requestAumf);
  const stamp = formatCalendarStamp(state.calendar);

  if (!auth.approved) {
    let nextAdmin = adjustStakeholderApproval(
      state.administration,
      'POTUS',
      auth.potusApprovalDelta
    );
    const nextComms = pushCommsMessage(state.comms, {
      week: state.calendar.totalWeek,
      stamp,
      priority: 'PRIORITY',
      category: 'POLITICS',
      source: 'SITUATION ROOM',
      headline: `OPERATION VETOED: ${proposal.title} blocked by NSC review.`,
    });
    return {
      nextState: {
        ...state,
        politicalCapital: clamp(state.politicalCapital + auth.pcDelta, 0, 100),
        administration: nextAdmin,
        comms: nextComms,
      },
      record: null,
      error: auth.congressNote,
    };
  }

  // Build modifiers & 3-stage operational steps: APPROACH -> ENGAGEMENT -> EXTRACTION
  const potusRules = getPotusRules(state.administration.potusArchetype);
  const syn = proposal.targetSyndicateId
    ? state.syndicates[proposal.targetSyndicateId]
    : undefined;
  const targetNode =
    syn && proposal.targetTier
      ? syn.nodes.find((n) => n.tier === proposal.targetTier)
      : undefined;
  const intelPct = syn ? syn.intelPct : state.regions[proposal.regionId].reconCoveragePct;

  const modifiers: SimModifier[] = [
    { label: `${branch.shortName} Tech L${branch.techLevel}`, delta: (branch.techLevel - 1) * 5 },
    { label: `Intel Penetration (${intelPct}%)`, delta: Math.round((intelPct - 35) * 0.25) },
    { label: `Fatigue Load (${branch.fatigue}%)`, delta: -Math.round(branch.fatigue * 0.24) },
  ];

  if (
    (proposal.branchId === 'SPACE_FORCE' || proposal.branchId === 'AIR_FORCE') &&
    potusRules.spaceAirBiasBonus > 0
  ) {
    modifiers.push({
      label: 'Technocrat Space/Air Doctrine',
      delta: potusRules.spaceAirBiasBonus,
    });
  }
  if (targetNode && targetNode.recommendedBranch === proposal.branchId) {
    modifiers.push({ label: 'Optimal Branch Matchup', delta: 7 });
  }

  const baseDiff = targetNode ? targetNode.difficulty : bp.baseDifficulty;
  const steps: SimStepSpec[] = [
    {
      id: 'APPROACH',
      label: 'PHASE I: APPROACH & INSERTION',
      baseDifficulty: baseDiff - 6,
      weight: 1.0,
      variance: 14,
      successLine: `${branch.shortName} task force penetrated ${state.regions[proposal.regionId].code} air/sea corridor undetected.`,
      partialLine: `Approach encountered contested radar sweeps; tactical reroute preserved momentum.`,
      failureLine: `Hostile early-warning pickets compromised ingress vector, forcing evasive maneuvers.`,
    },
    {
      id: 'ENGAGEMENT',
      label: 'PHASE II: TARGET ENGAGEMENT',
      baseDifficulty: baseDiff + 2,
      weight: 1.6,
      variance: 18,
      successLine: `Primary objective struck cleanly under ${proposal.roe} ROE; hostile C2 network shattered.`,
      partialLine: `Target degraded under heavy resistance; secondary assets escaped into urban cover.`,
      failureLine: `Hostile countermeasures blunted strike package; primary objective remains operational.`,
    },
    {
      id: 'EXTRACTION',
      label: 'PHASE III: EXTRACTION & BDA',
      baseDifficulty: baseDiff - 4,
      weight: 1.0,
      variance: 15,
      successLine: `All units cleared theater safely; orbital battle-damage assessment confirms mission objectives.`,
      partialLine: `Force extracted under sporadic fire; minor platform damage and elevated crew fatigue.`,
      failureLine: `Contested extraction required emergency CSAR cover; casualties and media fallout reported.`,
    },
  ];

  const simSeed = mixSeed32(state.seed, state.calendar.totalWeek * 7919 + state.opHistory.length * 31);
  const sim = resolveStepByStepSimulation({
    seed: simSeed,
    baseRating: branch.readiness,
    riskProfile: proposal.roe,
    modifiers,
    steps,
  });

  const isSuccess =
    sim.outcome === 'DECISIVE_VICTORY' ||
    sim.outcome === 'MISSION_SUCCESS' ||
    sim.outcome === 'PYRRHIC_SUCCESS';

  const intelGained = isSuccess
    ? Math.round(bp.intelGainBase * (sim.outcome === 'DECISIVE_VICTORY' ? 1.25 : 1.0))
    : Math.round(bp.intelGainBase * 0.35);

  const threatReduced = isSuccess
    ? Math.round(bp.threatReduceBase * (sim.outcome === 'DECISIVE_VICTORY' ? 1.3 : 1.0))
    : 3;

  // Update War Powers Clock
  let nextWarPowers = { ...state.warPowers };
  let aumfsPassedDelta = 0;
  if (auth.aumfGranted && !state.warPowers.aumfApproved) {
    aumfsPassedDelta = 1;
    nextWarPowers = {
      ...nextWarPowers,
      aumfRequested: true,
      aumfApproved: true,
      active: false,
      daysElapsed: 0,
      violated: false,
    };
  } else if (auth.startsWarPowersClock && !nextWarPowers.active) {
    nextWarPowers = {
      ...nextWarPowers,
      active: true,
      daysElapsed: 7,
      regionId: proposal.regionId,
      operationTitle: proposal.title,
      aumfRequested: requestAumf,
      aumfApproved: false,
    };
  }

  // Political & Allied consequences
  const alliedDeltaRaw =
    proposal.roe === 'STRICT' && isSuccess
      ? 4
      : proposal.roe === 'AGGRESSIVE'
      ? -Math.round(sim.collateralIndex * 0.25)
      : isSuccess
      ? 1
      : -4;
  const alliedDelta = Math.round(
    alliedDeltaRaw > 0 ? alliedDeltaRaw * potusRules.alliedTrustBonus : alliedDeltaRaw
  );

  const secStateDelta =
    proposal.roe === 'AGGRESSIVE' && state.administration.stakeholders.SEC_STATE.traitId === 'COALITION_BUILDER'
      ? -6
      : isSuccess
      ? 2
      : 0;
  const secStateBreach =
    proposal.roe === 'AGGRESSIVE' && state.administration.stakeholders.SEC_STATE.traitId === 'COALITION_BUILDER';

  const pcNet =
    -proposal.pcCost +
    auth.pcDelta +
    (sim.outcome === 'DECISIVE_VICTORY' ? 7 : isSuccess ? 3 : -5);
  const publicDelta = (isSuccess ? 3 : -5) - Math.round(sim.casualtyIndex * 0.3);
  const readinessDelta = -(isSuccess ? 4 : 11) - Math.round(sim.casualtyIndex * 0.4);

  // Determine whether a syndicate node is neutralized before logging legacy bonus
  let nodeNeutralized: SyndicateTierId | undefined;
  if (
    syn &&
    isSuccess &&
    targetNode &&
    proposal.opType !== 'SPACE_RECON' &&
    (sim.outcome === 'DECISIVE_VICTORY' || sim.outcome === 'MISSION_SUCCESS')
  ) {
    nodeNeutralized = targetNode.tier;
  }

  const legacyDelta =
    nodeNeutralized === 'LEADER' ? 12 : nodeNeutralized ? 5 : isSuccess ? 2 : -4;

  // Apply unified atomic Master Ledger transaction
  const ledgerApplied = applyMasterLedgerTransaction(state, {
    week: state.calendar.totalWeek,
    stamp,
    source: 'LIVE_OP',
    label: proposal.title,
    budgetDeltaB: -proposal.budgetCostB,
    politicalCapitalDelta: pcNet,
    alliedTrustDelta: alliedDelta,
    publicConfidenceDelta: publicDelta,
    legacyScoreDelta: legacyDelta,
    stakeholderDeltas: {
      POTUS: auth.potusApprovalDelta + (isSuccess ? 3 : -6),
      HOUSE: auth.congressApprovalDelta + (isSuccess ? 1 : -4),
      SENATE: auth.congressApprovalDelta + (isSuccess ? 2 : -4),
      SEC_STATE: secStateDelta,
    },
    breachRedLines: secStateBreach ? ['SEC_STATE'] : undefined,
    branchDeltas: {
      [proposal.branchId]: {
        readiness: readinessDelta,
        fatigue: bp.fatigueCost,
      },
    },
    intelDeltas: syn ? { [syn.id]: intelGained } : undefined,
    tags: [proposal.branchId, proposal.regionId, proposal.roe, sim.outcome],
  });

  // Update branch deployment metadata
  const updatedBranch = {
    ...ledgerApplied.branches[proposal.branchId],
    deployedRegionId: proposal.regionId,
    deployedWeeks: branch.deployedRegionId === proposal.regionId ? branch.deployedWeeks + 1 : 1,
  };

  // Update regions
  const nextRegions = { ...state.regions };
  nextRegions[proposal.regionId] = {
    ...nextRegions[proposal.regionId],
    threatLevel: clamp(nextRegions[proposal.regionId].threatLevel - threatReduced, 5, 100),
    reconCoveragePct: clamp(
      nextRegions[proposal.regionId].reconCoveragePct + Math.round(intelGained * 0.6),
      10,
      100
    ),
    carrierStationed:
      proposal.branchId === 'NAVY' ? true : nextRegions[proposal.regionId].carrierStationed,
  };

  // Update syndicate threatRating, plotTimer, & optional node neutralization
  const nextSyndicates = { ...ledgerApplied.syndicates };
  if (syn) {
    let updatedSyn = {
      ...nextSyndicates[syn.id],
      threatRating: clamp(nextSyndicates[syn.id].threatRating - threatReduced, 0, 100),
      plotTimerWeeks: isSuccess
        ? Math.min(nextSyndicates[syn.id].plotCycleWeeks, nextSyndicates[syn.id].plotTimerWeeks + 2)
        : nextSyndicates[syn.id].plotTimerWeeks,
    };
    if (nodeNeutralized) {
      updatedSyn = neutralizeSyndicateTier(updatedSyn, nodeNeutralized);
    }
    nextSyndicates[syn.id] = updatedSyn;
  }

  const summaryLine = nodeNeutralized
    ? `${sim.outcome.replace(/_/g, ' ')} — ${syn?.name} ${nodeNeutralized} NEUTRALIZED (${sim.casualtyIndex} casualties).`
    : `${sim.outcome.replace(/_/g, ' ')} — Intel +${intelGained}%, Threat -${threatReduced} (${sim.casualtyIndex} casualties).`;

  const record: LiveOperationRecord = {
    id: proposal.id,
    week: state.calendar.totalWeek,
    stamp,
    proposal,
    authorization: auth,
    simulation: sim,
    intelGained,
    threatReduced,
    nodeNeutralized,
    summaryLine,
  };

  let nextComms = pushCommsMessage(ledgerApplied.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: isSuccess ? 'PRIORITY' : 'FLASH',
    category: 'OPS',
    source: branch.shortName,
    headline: `${proposal.title}: ${summaryLine}`,
  });
  nextComms = pushThreeNetworkSpin(nextComms, {
    week: state.calendar.totalWeek,
    stamp,
    eventKind: 'OPERATION',
    subject: proposal.title,
    regionName: state.regions[proposal.regionId].name,
    branchShort: branch.shortName,
    isAggressive: proposal.roe === 'AGGRESSIVE',
    isSuccess,
    deptCode: getDepartmentBranding(ledgerApplied.administration).code,
  });

  return {
    record,
    nextState: {
      ...ledgerApplied,
      seed: sim.nextSeed,
      comms: nextComms,
      regions: nextRegions,
      branches: {
        ...ledgerApplied.branches,
        [proposal.branchId]: updatedBranch,
      },
      syndicates: nextSyndicates,
      warPowers: nextWarPowers,
      activeLiveOp: record,
      opHistory: [record, ...state.opHistory].slice(0, 60),
      metrics: {
        ...state.metrics,
        operationsSucceeded: state.metrics.operationsSucceeded + (isSuccess ? 1 : 0),
        operationsFailed: state.metrics.operationsFailed + (isSuccess ? 0 : 1),
        totalCasualties: state.metrics.totalCasualties + sim.casualtyIndex,
        totalCollateral: state.metrics.totalCollateral + sim.collateralIndex,
        aumfsPassed: state.metrics.aumfsPassed + aumfsPassedDelta,
      },
    },
  };
}

/**
 * Attempts a dedicated Congressional AUMF vote for an active War Powers Clock.
 */
export function lobbyCongressForAumf(
  state: DefenseGameState
): { nextState: DefenseGameState; passed: boolean; message: string } {
  if (!state.warPowers.active || state.warPowers.aumfApproved) {
    return {
      nextState: state,
      passed: state.warPowers.aumfApproved,
      message: 'No pending War Powers authorization required.',
    };
  }
  if (state.politicalCapital < 8) {
    return {
      nextState: state,
      passed: false,
      message: 'Requires at least 8 Political Capital to whip an AUMF floor vote.',
    };
  }

  const congressAvg = computeCongressionalApproval(state.administration);
  const threshold = state.defcon <= 3 ? 46 : 54;
  const passed = congressAvg >= threshold;
  const stamp = formatCalendarStamp(state.calendar);

  if (passed) {
    const ledgerApplied = applyMasterLedgerTransaction(state, {
      week: state.calendar.totalWeek,
      stamp,
      source: 'AUMF',
      label: `AUMF Floor Vote Passed (${congressAvg}% Congress)`,
      politicalCapitalDelta: -8,
      legacyScoreDelta: 3,
      tags: ['AUMF', 'PASSED'],
    });
    const nextComms = pushCommsMessage(ledgerApplied.comms, {
      week: state.calendar.totalWeek,
      stamp,
      priority: 'PRIORITY',
      category: 'POLITICS',
      source: 'CAPITOL HILL',
      headline: `CONGRESS PASSES AUMF FOR ${state.warPowers.operationTitle ?? 'THEATER OPS'} — 60-DAY CLOCK CLEARED.`,
    });
    return {
      passed: true,
      message: `AUMF passed both chambers (Congress approval ${congressAvg}%). War Powers Clock cleared.`,
      nextState: {
        ...ledgerApplied,
        comms: nextComms,
        warPowers: {
          ...ledgerApplied.warPowers,
          active: false,
          daysElapsed: 0,
          aumfRequested: true,
          aumfApproved: true,
          violated: false,
        },
        metrics: {
          ...state.metrics,
          aumfsPassed: state.metrics.aumfsPassed + 1,
        },
      },
    };
  }

  const ledgerApplied = applyMasterLedgerTransaction(state, {
    week: state.calendar.totalWeek,
    stamp,
    source: 'AUMF',
    label: `AUMF Floor Vote Failed (${congressAvg}% vs ${threshold}%)`,
    politicalCapitalDelta: -8,
    tags: ['AUMF', 'FAILED'],
  });
  const nextComms = pushCommsMessage(ledgerApplied.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: 'FLASH',
    category: 'POLITICS',
    source: 'CAPITOL HILL',
    headline: `AUMF VOTE FAILS ON HOUSE FLOOR (${congressAvg}% vs ${threshold}% needed) — WAR POWERS CLOCK STILL TICKING.`,
  });
  return {
    passed: false,
    message: `AUMF vote failed (Congress approval ${congressAvg}% < ${threshold}% needed).`,
    nextState: {
      ...ledgerApplied,
      comms: nextComms,
      warPowers: {
        ...ledgerApplied.warPowers,
        aumfRequested: true,
      },
    },
  };
}

/**
 * Builds the live numeric stat map and token map used by the Phase 3
 * 145-beat narrative and flashpoint engine.
 */
export function buildDilemmaStatsSnapshot(state: DefenseGameState): Record<string, number> {
  const activeSyndicates = Object.values(state.syndicates).filter((s) => !s.dismantled).length;
  const avgReadiness = Math.round(
    Object.values(state.branches).reduce((acc, b) => acc + b.readiness, 0) / 5
  );
  const maxFatigue = Math.max(...Object.values(state.branches).map((b) => b.fatigue));
  const deployedCount = Object.values(state.branches).filter((b) => b.deployedRegionId !== null).length;

  return {
    week: state.calendar.totalWeek,
    weekInTerm: state.calendar.weekInTerm,
    term: state.calendar.term,
    defcon: state.defcon,
    budget: state.ledger.balance,
    pc: state.politicalCapital,
    alliedTrust: state.alliedTrust,
    publicConfidence: state.publicConfidence,
    legacyScore: state.legacyScore,
    potusApproval: state.administration.stakeholders.POTUS.approval,
    vpApproval: state.administration.stakeholders.VP.approval,
    secStateApproval: state.administration.stakeholders.SEC_STATE.approval,
    houseApproval: state.administration.stakeholders.HOUSE.approval,
    senateApproval: state.administration.stakeholders.SENATE.approval,
    congressApproval: computeCongressionalApproval(state.administration),
    cabinetInstability: state.administration.cabinetInstability,
    impeachmentPressure: state.administration.impeachmentPressure,
    warPowersDays: state.warPowers.active ? state.warPowers.daysElapsed : 0,
    warPowersViolations: state.metrics.warPowersViolations,
    activeSyndicates,
    avgReadiness,
    maxFatigue,
    deployedCount,
    totalCasualties: state.metrics.totalCasualties,
  };
}

export function buildLiveTokenMap(state: DefenseGameState): TokenMap {
  const rng = createSeededRng(state.seed ^ state.calendar.totalWeek);
  const activeSyns = Object.values(state.syndicates).filter((s) => !s.dismantled);
  const syn = activeSyns.length > 0 ? rng.pick(activeSyns) : state.syndicates.CRIMSON_MERIDIAN;
  const branches = Object.values(state.branches);
  const branch = rng.pick(branches);
  const region = state.regions[syn.regionId];

  return {
    SYNDICATE: syn.name,
    BRANCH: branch.name,
    BRANCH_SHORT: branch.shortName,
    REGION: region.name,
    POTUS: state.administration.stakeholders.POTUS.name,
    VP: state.administration.stakeholders.VP.name,
    SEC_STATE: state.administration.stakeholders.SEC_STATE.name,
    SECDEF: state.secDefName,
    TERM: state.calendar.term,
    YEAR: state.calendar.calendarYear,
  };
}

/**
 * Applies a player choice to the active dilemma modal, updating stats, flags,
 * delayed ripple queue, flashpoint arcs, and constitutional endgame triggers.
 */
export function applyDilemmaDecision(
  state: DefenseGameState,
  choiceId: string
): DefenseGameState {
  if (!state.activeDilemma) return state;
  const event = state.activeDilemma;
  const tokens = buildLiveTokenMap(state);

  const res = resolveDilemmaChoice(
    state.rpg,
    event,
    choiceId,
    state.calendar.totalWeek,
    tokens
  );

  const d = res.statDeltas;
  const potusRules = getPotusRules(state.administration.potusArchetype);
  const instabDelta = d.cabinetInstability
    ? Math.round(
        d.cabinetInstability > 0
          ? d.cabinetInstability * potusRules.amendment25RiskMult
          : d.cabinetInstability
      )
    : 0;

  const ledgerSource = event.isBlackSwan
    ? 'WILDCARD'
    : event.historicalInspiration
    ? 'HISTORICAL'
    : 'DILEMMA';
  const stamp = formatCalendarStamp(state.calendar);

  const ledgerApplied = applyMasterLedgerTransaction(state, {
    week: state.calendar.totalWeek,
    stamp,
    source: ledgerSource,
    label: `${event.title} (${res.choice.label})`,
    budgetDeltaB: d.budget,
    politicalCapitalDelta: d.pc,
    alliedTrustDelta: d.alliedTrust,
    publicConfidenceDelta: d.publicConfidence,
    legacyScoreDelta: d.legacyScore,
    defconDelta: d.defcon,
    cabinetInstabilityDelta: instabDelta,
    impeachmentPressureDelta: d.impeachmentPressure,
    stakeholderDeltas: {
      POTUS: d.potusApproval,
      VP: d.vpApproval,
      SEC_STATE: d.secStateApproval,
      HOUSE: (d.houseApproval ?? 0) + (d.congressApproval ?? 0),
      SENATE: (d.senateApproval ?? 0) + (d.congressApproval ?? 0),
    },
    branchDeltas:
      d.readiness || d.fatigue
        ? { ALL: { readiness: d.readiness, fatigue: d.fatigue } }
        : undefined,
    intelDeltas: d.intel ? { ALL: d.intel } : undefined,
    tags: [event.category, event.id, ...(res.actionTags.slice(0, 2))],
  });

  const nextAdmin = {
    ...ledgerApplied.administration,
    departmentBrand: res.actionTags.includes('SET_DEPARTMENT_WAR')
      ? ('DoW' as const)
      : res.actionTags.includes('KEEP_DEPARTMENT_DEFENSE')
      ? ('DoD' as const)
      : ledgerApplied.administration.departmentBrand ?? ('DoD' as const),
  };

  const nextDefcon = ledgerApplied.defcon;

  // Flashpoint arc tracking
  const nextFlashpoints = { ...state.flashpoints };
  let flashpointsContainedDelta = 0;
  if (event.arcId && event.arcId in nextFlashpoints) {
    const fpId = event.arcId as FlashpointTheaterId;
    const fp = nextFlashpoints[fpId];
    const isContained = res.actionTags.includes('CONTAIN_FLASHPOINT');
    const isEscalated = res.actionTags.includes('ESCALATE_FLASHPOINT');
    nextFlashpoints[fpId] = {
      ...fp,
      stage: Math.max(fp.stage, event.stage ?? fp.stage),
      heat: clamp(fp.heat + (isEscalated ? 15 : isContained ? -25 : 5), 0, 100),
      resolved: isContained || (event.stage === 5),
      outcome: isContained
        ? 'CONTAINED'
        : event.stage === 5
        ? isEscalated
          ? 'ESCALATED'
          : 'DETERRENCE_HELD'
        : fp.outcome,
    };
    if (isContained && !fp.resolved) {
      flashpointsContainedDelta = 1;
    }
  }

  // Constitutional Endgame Branches wired to Flashpoint climaxes & critical meters
  let nextCareerPhase = state.careerPhase;
  let nextEndgame = state.constitutionalEndgame;

  if (
    res.actionTags.includes('TRIGGER_25TH_AMENDMENT') ||
    nextAdmin.cabinetInstability >= 88
  ) {
    nextCareerPhase = 'CONSTITUTIONAL_ENDGAME';
    nextEndgame = {
      track: 'AMENDMENT_25_SECTION_4',
      title: '25TH AMENDMENT — SECTION 4 CABINET VOTE',
      briefing: `${nextAdmin.stakeholders.VP.name} enters your Pentagon office after midnight with a signed letter from half the Cabinet declaring ${nextAdmin.stakeholders.POTUS.name} unable to discharge the powers of Commander-in-Chief during an active DEFCON ${nextDefcon} crisis. Your signature is the deciding Cabinet vote—triggering a 21-day Congressional showdown.`,
      daysRemaining: 21,
      resolved: false,
    };
  } else if (
    res.actionTags.includes('TRIGGER_IMPEACHMENT_TRIAL') ||
    nextAdmin.impeachmentPressure >= 88
  ) {
    nextCareerPhase = 'CONSTITUTIONAL_ENDGAME';
    nextEndgame = {
      track: 'IMPEACHMENT_TRIAL',
      title: 'HOUSE ARTICLES OF IMPEACHMENT & SENATE TRIAL',
      briefing: `Citing unauthorized War Powers deployments and flashpoint escalation, the House Judiciary Committee has passed Articles of Impeachment. The Senate convenes as a Court of Impeachment requiring 67 votes for removal.`,
      resolved: false,
    };
  } else if (res.actionTags.includes('TRIGGER_HISTORIC_HERO')) {
    nextCareerPhase = 'CONSTITUTIONAL_ENDGAME';
    nextEndgame = {
      track: 'HISTORIC_HERO',
      title: 'HISTORIC DETERRENCE — CRISIS AVERTED',
      briefing: `Through verified intelligence, disciplined Rules of Engagement, and bipartisan statesmanship, you stared down a global flashpoint without crossing the nuclear threshold. Congress prepares a Joint Resolution of Commendation.`,
      resolved: false,
    };
  }

  let nextComms = pushCommsMessage(ledgerApplied.comms, {
    week: state.calendar.totalWeek,
    stamp,
    priority: event.urgency === 'FLASHPOINT' ? 'FLASHPOINT' : event.isBlackSwan ? 'FLASH' : 'PRIORITY',
    category: event.urgency === 'FLASHPOINT' ? 'FLASHPOINT' : 'POLITICS',
    source: event.isBlackSwan ? 'BLACK SWAN FLASH' : event.speakerRole.toUpperCase(),
    headline: res.tickerMessage,
  });

  const customHeadlines = res.choice.effect.networkHeadlines ?? event.networkHeadlines;
  if (customHeadlines && (customHeadlines.GNN || customHeadlines.PNN || customHeadlines['MS-NOW'])) {
    const channelEntries: Array<{ channel: 'GNN' | 'PNN' | 'MS-NOW'; source: string; text?: string }> = [
      { channel: 'GNN', source: 'GNN BREAKING', text: customHeadlines.GNN },
      { channel: 'PNN', source: 'PNN DEFENSE DESK', text: customHeadlines.PNN },
      { channel: 'MS-NOW', source: 'MS-NOW OVERSIGHT', text: customHeadlines['MS-NOW'] },
    ];
    for (const item of channelEntries) {
      if (!item.text) continue;
      nextComms = pushCommsMessage(nextComms, {
        week: state.calendar.totalWeek,
        stamp,
        priority: event.isBlackSwan ? 'FLASH' : 'PRIORITY',
        category: 'MEDIA',
        channel: item.channel,
        source: item.source,
        headline: item.text,
      });
    }
  } else {
    nextComms = pushThreeNetworkSpin(nextComms, {
      week: state.calendar.totalWeek,
      stamp,
      eventKind:
        event.id === 'exec_dow_rebrand'
          ? 'REBRAND'
          : event.urgency === 'FLASHPOINT'
          ? 'FLASHPOINT'
          : 'DILEMMA',
      subject: event.title,
      regionName: tokens.REGION ? String(tokens.REGION) : undefined,
      deptCode: getDepartmentBranding(nextAdmin).code,
    });
  }

  const nextState: DefenseGameState = {
    ...ledgerApplied,
    careerPhase: nextCareerPhase,
    comms: nextComms,
    rpg: res.nextState,
    administration: nextAdmin,
    flashpoints: nextFlashpoints,
    activeDilemma: null,
    lastDilemmaReceipt: {
      title: event.title,
      summary: res.outcomeSummary,
      deltas: res.statDeltas,
    },
    constitutionalEndgame: nextEndgame,
    metrics: {
      ...state.metrics,
      flashpointsContained: state.metrics.flashpointsContained + flashpointsContainedDelta,
    },
  };

  if (nextDefcon === 1) {
    return finalizeLegacyReport(nextState, 'DEFCON_1_COLLAPSE');
  }

  return nextState;
}

/**
 * Resolves the 3 Constitutional Endgame Tracks:
 * - AMENDMENT_25_SECTION_4 (sign vs decline + 21-day Congressional vote)
 * - IMPEACHMENT_TRIAL (defend on constitutional grounds vs resign)
 * - HISTORIC_HERO (accept commendation & continue or retire in triumph)
 */
export function resolveConstitutionalEndgame(
  state: DefenseGameState,
  decision: 'SIGN_25TH' | 'REFUSE_25TH' | 'FIGHT_TRIAL' | 'RESIGN_HONORABLY' | 'CONTINUE_COMMAND' | 'RETIRE_TRIUMPH'
): DefenseGameState {
  const eg = state.constitutionalEndgame;
  if (!eg) return state;

  const stamp = formatCalendarStamp(state.calendar);

  if (eg.track === 'AMENDMENT_25_SECTION_4') {
    const congressAvg = computeCongressionalApproval(state.administration);
    if (decision === 'SIGN_25TH') {
      // 21-day Congressional vote requires two-thirds support (high Senate + House approval)
      const sustained = congressAvg >= 55 || state.legacyScore >= 65;
      const summary = sustained
        ? 'You added the deciding Cabinet signature under Section 4. After a tense 21-day standoff, two-thirds of Congress upheld the transfer of power to the Acting President. Nuclear command stabilized.'
        : 'You signed the Section 4 declaration, but Congress failed to reach the two-thirds threshold on Day 21. The President reclaimed authority and immediately dismissed you.';
      const updated: DefenseGameState = {
        ...state,
        legacyScore: clamp(state.legacyScore + (sustained ? 14 : -4), 0, 100),
        defcon: Math.min(5, state.defcon + 1) as DefconLevel,
        constitutionalEndgame: {
          ...eg,
          cabinetSigned: true,
          resolved: true,
          resolutionSummary: summary,
        },
        comms: pushCommsMessage(state.comms, {
          week: state.calendar.totalWeek,
          stamp,
          priority: 'FLASHPOINT',
          category: 'POLITICS',
          source: 'CONSTITUTIONAL DESK',
          headline: summary,
        }),
      };
      return finalizeLegacyReport(updated, 'AMENDMENT_25_SECTION_4');
    }

    // Refused to sign 25th Amendment — POTUS stays, instability drops if DEFCON contained
    return {
      ...state,
      careerPhase: 'ACTIVE_COMMAND',
      administration: {
        ...adjustStakeholderApproval(state.administration, 'POTUS', 15),
        cabinetInstability: 42,
      },
      constitutionalEndgame: null,
      comms: pushCommsMessage(state.comms, {
        week: state.calendar.totalWeek,
        stamp,
        priority: 'FLASHPOINT',
        category: 'POLITICS',
        source: 'CABINET ROOM',
        headline: 'SecDef declined to invoke 25th Amendment Section 4; civilian chain of command holds.',
      }),
    };
  }

  if (eg.track === 'IMPEACHMENT_TRIAL') {
    if (decision === 'RESIGN_HONORABLY') {
      return finalizeLegacyReport(
        {
          ...state,
          constitutionalEndgame: {
            ...eg,
            resolved: true,
            resolutionSummary:
              'You tendered your resignation before the Senate trial to spare the Department of Defense a constitutional rupture.',
          },
        },
        'IMPEACHMENT_TRIAL'
      );
    }

    const senateApproval = state.administration.stakeholders.SENATE.approval;
    const voteToRemove = clamp(82 - Math.round(senateApproval * 0.55) - Math.round(state.legacyScore * 0.2), 28, 76);
    const acquitted = voteToRemove < 67;
    const summary = acquitted
      ? `SENATE ACQUITTAL (${voteToRemove}-${100 - voteToRemove}): Falling short of the 67-vote conviction threshold, the Senate acquitted you. You return to the Pentagon scarred but standing.`
      : `SENATE CONVICTION (${voteToRemove}-${100 - voteToRemove}): Two-thirds of the Senate voted to convict and remove you from office over War Powers violations.`;

    if (acquitted) {
      return {
        ...state,
        careerPhase: 'ACTIVE_COMMAND',
        administration: {
          ...state.administration,
          impeachmentPressure: 30,
        },
        constitutionalEndgame: null,
        comms: pushCommsMessage(state.comms, {
          week: state.calendar.totalWeek,
          stamp,
          priority: 'FLASHPOINT',
          category: 'POLITICS',
          source: 'U.S. SENATE TRIAL',
          headline: summary,
        }),
      };
    }

    return finalizeLegacyReport(
      {
        ...state,
        constitutionalEndgame: {
          ...eg,
          senateVoteForRemoval: voteToRemove,
          senateVoteToAcquit: 100 - voteToRemove,
          resolved: true,
          resolutionSummary: summary,
        },
      },
      'IMPEACHMENT_TRIAL'
    );
  }

  // HISTORIC_HERO track
  if (decision === 'CONTINUE_COMMAND') {
    return {
      ...state,
      careerPhase: 'ACTIVE_COMMAND',
      legacyScore: clamp(state.legacyScore + 15, 0, 100),
      alliedTrust: clamp(state.alliedTrust + 10, 0, 100),
      defcon: Math.min(5, state.defcon + 1) as DefconLevel,
      constitutionalEndgame: null,
    };
  }

  return finalizeLegacyReport(
    {
      ...state,
      legacyScore: clamp(state.legacyScore + 18, 0, 100),
    },
    'HISTORIC_HERO'
  );
}

/**
 * Accepts the election outcome screen to enter next term or finalize legacy report.
 */
export function acknowledgeElectionTransition(
  state: DefenseGameState
): DefenseGameState {
  const tr = state.pendingElection;
  if (!tr) return state;

  if (tr.kind === 'PRESIDENTIAL' && !tr.retained) {
    return finalizeLegacyReport(
      {
        ...state,
        pendingElection: null,
      },
      'NOT_RETAINED'
    );
  }

  const synced = syncAdministrationIdentities({
    ...state,
    careerPhase: 'ACTIVE_COMMAND',
    pendingElection: null,
    metrics: {
      ...state.metrics,
      lameDuckTerm: tr.kind === 'PRESIDENTIAL' ? tr.incumbentReelected : state.metrics.lameDuckTerm,
    },
  });
  return synced;
}

/**
 * Generates the Presidential Library Legacy Report (S / A / B / C).
 */
export function finalizeLegacyReport(
  state: DefenseGameState,
  endgameTrack: EndgameTrackId
): DefenseGameState {
  const syndicatesDismantled = Object.values(state.syndicates).filter((s) => s.dismantled).length;
  const rawScore = clamp(
    state.legacyScore * 0.45 +
      state.alliedTrust * 0.2 +
      syndicatesDismantled * 10 +
      state.metrics.flashpointsContained * 8 -
      state.metrics.warPowersViolations * 12 -
      (endgameTrack === 'DEFCON_1_COLLAPSE' ? 40 : 0) -
      (endgameTrack === 'IMPEACHMENT_TRIAL' ? 18 : 0) +
      (endgameTrack === 'HISTORIC_HERO' ? 16 : 0),
    0,
    100
  );

  const grade: LegacyReport['grade'] =
    rawScore >= 85 ? 'S' : rawScore >= 70 ? 'A' : rawScore >= 52 ? 'B' : 'C';

  const titles: Record<EndgameTrackId, string> = {
    HISTORIC_HERO: 'Architect of the Long Peace',
    AMENDMENT_25_SECTION_4: 'Guardian of the Constitutional Order',
    IMPEACHMENT_TRIAL: 'Censure on Capitol Hill',
    HONORABLE_RETIREMENT: 'Distinguished Pentagon Statesman',
    NOT_RETAINED: 'One-Term Defense Steward',
    DEFCON_1_COLLAPSE: 'The Brink Uncontained',
  };

  const epitaphs: Record<LegacyReport['grade'], string> = {
    S: 'Historians rank your tenure alongside Marshall and Gates—dismantling terror networks while preserving constitutional restraint and allied deterrence.',
    A: 'Your Presidential Library archives record a formidable command that balanced hard military readiness with disciplined Washington statecraft.',
    B: 'A turbulent yet resilient tenure: you kept the Republic standing through crises, though political scars lingered on Capitol Hill.',
    C: 'Post-mortems from the Armed Services Committee cite overextension, strained alliances, and constitutional friction.',
  };

  const highlights: string[] = [
    `Served ${state.calendar.term} Term(s) across ${state.calendar.totalWeek} Weeks in the Pentagon.`,
    `Dismantled ${syndicatesDismantled} of 3 transnational villain syndicates.`,
    `Military Operations Record: ${state.metrics.operationsSucceeded} Succeeded / ${state.metrics.operationsFailed} Failed (${state.metrics.totalCasualties} casualty index).`,
    `Flashpoints Contained: ${state.metrics.flashpointsContained} · Congressional AUMFs Passed: ${state.metrics.aumfsPassed}.`,
    `Final Posture: DEFCON ${state.defcon} · Allied Trust ${state.alliedTrust}% · Treasury $${state.ledger.balance.toFixed(1)}B.`,
  ];

  const report: LegacyReport = {
    grade,
    score: rawScore,
    endgameTrack,
    title: titles[endgameTrack],
    epitaph: epitaphs[grade],
    termsServed: state.calendar.term,
    weeksServed: state.calendar.totalWeek,
    syndicatesDismantled,
    operationsSucceeded: state.metrics.operationsSucceeded,
    operationsFailed: state.metrics.operationsFailed,
    totalCasualties: state.metrics.totalCasualties,
    flashpointsContained: state.metrics.flashpointsContained,
    finalDefcon: state.defcon,
    finalAlliedTrust: state.alliedTrust,
    highlights,
  };

  return {
    ...state,
    careerPhase: 'LEGACY_REPORT',
    legacyReport: report,
  };
}

/**
 * Advances the simulation by 1 week:
 * - Processes branch upkeep, readiness recovery, and ISOLATIONIST deployment checks
 * - Processes quarterly Congressional appropriations every 13 weeks
 * - Ticks 60-Day War Powers Clock (7 days/week) and triggers violation penalties at Day 60
 * - Advances Space Force passive intel & Syndicate plot timers
 * - Checks Midterm (Week 104) & Presidential Election (Week 208) milestones
 * - Pulls due delayed ripples or selects an eligible dilemma/flashpoint event from the 145-beat library
 */
export function advanceDefenseWeek(
  state: DefenseGameState,
  eventCatalog: readonly DilemmaEvent[] = []
): DefenseGameState {
  if (state.careerPhase !== 'ACTIVE_COMMAND') return state;

  const calAdv = advanceCalendarWeek(state.calendar);
  const nextCal = calAdv.nextState;
  const stamp = formatCalendarStamp(nextCal);
  const potusRules = getPotusRules(state.administration.potusArchetype);

  let nextComms = state.comms;
  let nextAdmin = { ...state.administration };
  let nextPc = state.politicalCapital;
  let nextAllied = state.alliedTrust;
  let nextPublic = state.publicConfidence;
  let nextDefcon = state.defcon;
  let nextLegacy = state.legacyScore;

  // 1. Branch weekly upkeep, recovery, & deployment tracking
  let totalUpkeep = 0;
  let longDeploymentPenalties = 0;
  const nextBranches = { ...state.branches };

  (Object.keys(nextBranches) as MilitaryBranchId[]).forEach((bId) => {
    const b = nextBranches[bId];
    const deployedMult = b.deployedRegionId ? 1.25 : 1.0;
    totalUpkeep += b.weeklyUpkeepB * deployedMult;

    if (b.deployedRegionId) {
      const nextDeployedWeeks = b.deployedWeeks + 1;
      if (
        potusRules.longDeploymentPenalty > 0 &&
        nextDeployedWeeks > potusRules.longDeploymentWeekThreshold
      ) {
        longDeploymentPenalties += potusRules.longDeploymentPenalty;
      }
      nextBranches[bId] = {
        ...b,
        deployedWeeks: nextDeployedWeeks,
        fatigue: clamp(b.fatigue + 2, 0, 100),
        readiness: clamp(b.readiness - (b.fatigue > 70 ? 2 : 0), 15, 100),
      };
    } else {
      nextBranches[bId] = {
        ...b,
        fatigue: clamp(b.fatigue - 7, 0, 100),
        readiness: clamp(b.readiness + 4, 15, 100),
      };
    }
  });

  if (longDeploymentPenalties > 0) {
    nextAdmin = adjustStakeholderApproval(
      nextAdmin,
      'POTUS',
      -longDeploymentPenalties,
      true
    );
    nextComms = pushCommsMessage(nextComms, {
      week: nextCal.totalWeek,
      stamp,
      priority: 'PRIORITY',
      category: 'POLITICS',
      source: 'WHITE HOUSE',
      headline: `${nextAdmin.stakeholders.POTUS.name} demands overseas drawdowns—extended deployment penalty (-${longDeploymentPenalties} POTUS approval).`,
    });
  }

  // 2. Ledger upkeep & quarterly appropriations (every 13 weeks) via Master Ledger
  let ledgerCarrier: DefenseGameState = {
    ...state,
    calendar: nextCal,
    ledger: state.ledger,
    politicalCapital: nextPc,
  };
  ledgerCarrier = applyMasterLedgerTransaction(ledgerCarrier, {
    week: nextCal.totalWeek,
    stamp,
    source: 'UPKEEP',
    label: 'Weekly Force Readiness & Sustainment',
    budgetDeltaB: -round2(totalUpkeep),
    tags: ['UPKEEP'],
  });
  if (calAdv.isQuarterBoundary) {
    const mult = computeQuarterlyBudgetMultiplier(state);
    const payout = round2(Math.max(0, ledgerCarrier.ledger.quarterlyAllocation * mult));
    ledgerCarrier = applyMasterLedgerTransaction(ledgerCarrier, {
      week: nextCal.totalWeek,
      stamp,
      source: 'QUARTERLY_APPROPRIATION',
      label: `Q${nextCal.quarter} FY${nextCal.calendarYear} Defense Appropriation (${Math.round(mult * 100)}%)`,
      budgetDeltaB: payout,
      politicalCapitalDelta: 6,
      tags: ['APPROPRIATION', `Q${nextCal.quarter}`],
    });
    nextPc = ledgerCarrier.politicalCapital;
    nextComms = pushCommsMessage(nextComms, {
      week: nextCal.totalWeek,
      stamp,
      priority: 'ROUTINE',
      category: 'BUDGET',
      source: 'OMB / APPROPRIATIONS',
      headline: `Quarterly Defense Appropriation cleared: +$${payout.toFixed(1)}B (${Math.round(mult * 100)}% baseline).`,
    });
  }
  const nextLedger = ledgerCarrier.ledger;

  // 3. 60-Day War Powers Clock enforcement
  let nextWarPowers = { ...state.warPowers };
  let warPowersViolationDelta = 0;
  if (nextWarPowers.active && !nextWarPowers.aumfApproved) {
    const nextDays = nextWarPowers.daysElapsed + 7;
    if (nextDays > nextWarPowers.maxDays) {
      warPowersViolationDelta = 1;
      const watchdogMult =
        nextAdmin.stakeholders.HOUSE.traitId === 'CONSTITUTIONAL_WATCHDOG' ||
        nextAdmin.stakeholders.SENATE.traitId === 'CONSTITUTIONAL_WATCHDOG'
          ? 1.5
          : 1.0;
      const drain = Math.round(9 * watchdogMult);
      nextAdmin = adjustStakeholderApproval(nextAdmin, 'HOUSE', -drain, true);
      nextAdmin = adjustStakeholderApproval(nextAdmin, 'SENATE', -drain, true);
      nextAdmin = {
        ...nextAdmin,
        impeachmentPressure: clamp(nextAdmin.impeachmentPressure + Math.round(16 * watchdogMult), 0, 100),
      };
      nextWarPowers = {
        ...nextWarPowers,
        daysElapsed: nextDays,
        violated: true,
      };
      nextComms = pushCommsMessage(nextComms, {
        week: nextCal.totalWeek,
        stamp,
        priority: 'FLASH',
        category: 'POLITICS',
        source: 'WAR POWERS ALERT',
        headline: `DAY ${nextDays} WAR POWERS VIOLATION: Unauthorized deployment triggers Congressional backlash & impeachment risk!`,
      });
      nextComms = pushThreeNetworkSpin(nextComms, {
        week: nextCal.totalWeek,
        stamp,
        eventKind: 'WAR_POWERS',
        subject: nextWarPowers.operationTitle ?? 'theater deployment',
        isViolation: true,
        deptCode: getDepartmentBranding(nextAdmin).code,
      });
    } else {
      nextWarPowers = {
        ...nextWarPowers,
        daysElapsed: nextDays,
      };
      if (nextDays >= 45) {
        nextComms = pushCommsMessage(nextComms, {
          week: nextCal.totalWeek,
          stamp,
          priority: 'PRIORITY',
          category: 'POLITICS',
          source: 'CAPITOL HILL',
          headline: `War Powers Clock at Day ${nextDays}/60 — secure AUMF or recall Tier 3 forces immediately.`,
        });
        nextComms = pushThreeNetworkSpin(nextComms, {
          week: nextCal.totalWeek,
          stamp,
          eventKind: 'WAR_POWERS',
          subject: `Day ${nextDays}/60 ${nextWarPowers.operationTitle ?? 'deployment'}`,
          isViolation: false,
          deptCode: getDepartmentBranding(nextAdmin).code,
        });
      }
    }
  }

  // 4. Space Force passive intel & Syndicate plots
  const intelTick = advanceWeeklyIntelAndPlots(
    state.syndicates,
    state.regions,
    nextBranches.SPACE_FORCE,
    potusRules.spaceAirBiasBonus
  );

  for (const unlock of intelTick.unlockedAlerts) {
    nextComms = pushCommsMessage(nextComms, {
      week: nextCal.totalWeek,
      stamp,
      priority: 'INTEL',
      category: 'INTEL',
      source: 'USSPACECOM SIGINT',
      headline: `FOG-OF-WAR PIERCED: ${unlock.syndicateName} ${unlock.node.tier} (${unlock.node.codename}) unlocked!`,
    });
  }

  for (const plot of intelTick.executedPlots) {
    nextPublic = clamp(nextPublic - 6, 0, 100);
    nextAllied = clamp(nextAllied - 4, 0, 100);
    nextAdmin = adjustStakeholderApproval(nextAdmin, 'POTUS', -4);
    if (nextDefcon > 2 && plot.syndicate.threatRating >= 75) {
      nextDefcon = (nextDefcon - 1) as DefconLevel;
    }
    nextComms = pushCommsMessage(nextComms, {
      week: nextCal.totalWeek,
      stamp,
      priority: 'FLASH',
      category: 'OPS',
      source: 'NMCC FLASH',
      headline: `SYNDICATE STRIKE: ${plot.syndicate.name} executes hostile plot in ${plot.regionName}!`,
    });
  }

  // 5. Passive Cabinet instability & flashpoint heat drift
  const vpAmbitious = nextAdmin.stakeholders.VP.traitId === 'AMBITIOUS_HEIR';
  const instabilityDrift =
    (nextAdmin.stakeholders.POTUS.approval < 38 ? 3 : -1) +
    (vpAmbitious && nextDefcon <= 3 ? 2 : 0) +
    (nextAdmin.potusArchetype === 'DISRUPTOR' && nextCal.totalWeek % 4 === 0 ? 2 : 0);
  nextAdmin = {
    ...nextAdmin,
    cabinetInstability: clamp(nextAdmin.cabinetInstability + instabilityDrift, 0, 100),
  };

  // Advance flashpoint heat slightly every quarter or under IRON_HAWK
  const nextFlashpoints = { ...state.flashpoints };
  if (nextCal.totalWeek % 4 === 0) {
    (Object.keys(nextFlashpoints) as FlashpointTheaterId[]).forEach((fpId) => {
      const fp = nextFlashpoints[fpId];
      if (!fp.resolved) {
        nextFlashpoints[fpId] = {
          ...fp,
          heat: clamp(fp.heat + 3 + Math.round(potusRules.flashpointEscalationDelta * 0.5), 10, 100),
        };
      }
    });
  }

  // Natural PC regen + legacy check
  nextPc = clamp(nextPc + 2, 0, 100);
  const dismantledCount = Object.values(intelTick.syndicates).filter((s) => s.dismantled).length;
  if (dismantledCount === 3 && nextCal.totalWeek % 4 === 0) {
    nextLegacy = clamp(nextLegacy + 2, 0, 100);
  }

  let nextState: DefenseGameState = {
    ...state,
    seed: mixSeed32(state.seed, nextCal.totalWeek * 3571),
    calendar: nextCal,
    ledger: nextLedger,
    comms: nextComms,
    defcon: nextDefcon,
    politicalCapital: nextPc,
    alliedTrust: nextAllied,
    publicConfidence: nextPublic,
    legacyScore: nextLegacy,
    regions: intelTick.regions,
    branches: nextBranches,
    administration: nextAdmin,
    syndicates: intelTick.syndicates,
    flashpoints: nextFlashpoints,
    warPowers: nextWarPowers,
    activeLiveOp: null,
    eRingMovesLeft: 3,
    metrics: {
      ...state.metrics,
      warPowersViolations: state.metrics.warPowersViolations + warPowersViolationDelta,
    },
  };

  // 6. Check Midterm (Week 104) & Presidential Election (Week 208) milestones
  if (calAdv.isTermEndWeek) {
    const { nextAdmin: postElecAdmin, transition } = resolvePresidentialElection(nextState);
    return {
      ...nextState,
      careerPhase: 'ELECTION_TRANSITION',
      administration: postElecAdmin,
      pendingElection: transition,
    };
  }
  if (calAdv.isMidtermWeek) {
    const { nextAdmin: postMidAdmin, transition } = resolveMidtermElection(nextState);
    return {
      ...nextState,
      careerPhase: 'ELECTION_TRANSITION',
      administration: postMidAdmin,
      pendingElection: transition,
    };
  }

  // 7. Trigger due delayed ripple OR select a weekly dilemma / flashpoint stage
  if (eventCatalog.length > 0 && !nextState.activeDilemma) {
    const { dueRipples, nextState: poppedRpg } = popDueRipples(
      nextState.rpg,
      nextCal.totalWeek
    );
    nextState = { ...nextState, rpg: poppedRpg };

    const tokens = buildLiveTokenMap(nextState);
    let chosenEvent: DilemmaEvent | null = null;

    if (dueRipples.length > 0) {
      const ripple = dueRipples[0];
      const found = eventCatalog.find((e) => e.id === ripple.eventId);
      if (found) {
        chosenEvent = hydrateDilemmaEvent(found, { ...tokens, ...(ripple.tokens ?? {}) });
      }
    }

    if (!chosenEvent) {
      const statsSnap = buildDilemmaStatsSnapshot(nextState);
      const rng = createSeededRng(nextState.seed ^ 0x55aa1234);

      // Early-term executive order: Department of War Rebrand for DISRUPTOR / IRON_HAWK (Weeks 2-4)
      if (
        (nextState.administration.potusArchetype === 'DISRUPTOR' ||
          nextState.administration.potusArchetype === 'IRON_HAWK') &&
        nextCal.weekInTerm >= 2 &&
        nextCal.weekInTerm <= 4 &&
        !nextState.rpg.triggeredEventIds.includes('exec_dow_rebrand')
      ) {
        const dowEvent = eventCatalog.find((e) => e.id === 'exec_dow_rebrand');
        if (dowEvent) {
          chosenEvent = hydrateDilemmaEvent(dowEvent, tokens);
        }
      }

      // Prioritize flashpoint escalation if any unresolved flashpoint crosses heat threshold
      const hotFlashpoint = Object.values(nextState.flashpoints).find(
        (fp) => !fp.resolved && fp.heat >= 45 + fp.stage * 10 && fp.stage < 5
      );
      if (!chosenEvent && hotFlashpoint && nextCal.totalWeek % 3 === 0) {
        const nextStage = hotFlashpoint.stage + 1;
        const fpEvent = eventCatalog.find(
          (e) =>
            e.arcId === hotFlashpoint.id &&
            e.stage === nextStage &&
            !nextState.rpg.triggeredEventIds.includes(e.id)
        );
        if (fpEvent) {
          chosenEvent = hydrateDilemmaEvent(fpEvent, tokens);
        }
      }

      // Rare Black Swan wildcard roll (6% chance/week, capped at 3 per 4-year term)
      if (!chosenEvent && nextCal.weekInTerm >= 4 && rng.nextFloat() < 0.06) {
        const termStartWeek = (nextCal.term - 1) * 208 + 1;
        const wildcards = selectEligibleWildcards(
          eventCatalog,
          statsSnap,
          nextState.rpg,
          termStartWeek,
          3
        );
        if (wildcards.length > 0) {
          chosenEvent = hydrateDilemmaEvent(rng.pick(wildcards), tokens);
        }
      }

      if (!chosenEvent) {
        const eligible = selectEligibleDilemmas(eventCatalog, statsSnap, nextState.rpg).filter(
          (e) => !e.arcId && !e.isBlackSwan && e.id !== 'exec_dow_rebrand'
        );
        if (eligible.length > 0) {
          chosenEvent = hydrateDilemmaEvent(rng.pick(eligible), tokens);
        }
      }
    }

    if (chosenEvent) {
      nextState = {
        ...nextState,
        activeDilemma: chosenEvent,
      };
    }
  }

  return nextState;
}
