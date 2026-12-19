/**
 * The Situation Room — Washington Politics & Administration Matrix Engine
 * Pure TypeScript: POTUS archetypes, clashing Cabinet/Congress traits,
 * Tier 1/2/3 authorization gates, 60-Day War Powers enforcement, and elections.
 */

import { createSeededRng } from '../../core';
import {
  CONGRESS_TRAIT_META,
  POTUS_ARCHETYPE_RULES,
  POTUS_NAMES_BY_ARCHETYPE,
  SEC_STATE_TRAIT_META,
  VP_TRAIT_META,
} from './config';
import type {
  AdministrationMatrix,
  CongressTraitId,
  DefenseGameState,
  ElectionTransitionState,
  IdeologyId,
  OperationAuthorizationResult,
  OperationProposal,
  PotusArchetypeId,
  PotusRuleModifiers,
  SecStateTraitId,
  StakeholderId,
  VpTraitId,
} from './types';

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

export function getPotusRules(archetype: PotusArchetypeId): PotusRuleModifiers {
  return POTUS_ARCHETYPE_RULES[archetype];
}

export function getDepartmentBranding(admin: AdministrationMatrix): {
  code: 'DoD' | 'DoW';
  fullName: string;
  shortName: string;
  isWarDept: boolean;
} {
  const isWar = admin.departmentBrand === 'DoW';
  return {
    code: isWar ? 'DoW' : 'DoD',
    fullName: isWar ? 'Department of War' : 'Department of Defense',
    shortName: isWar ? 'DEPT OF WAR' : 'DEPT OF DEFENSE',
    isWarDept: isWar,
  };
}

export function createInitialAdministration(
  potusArchetype: PotusArchetypeId = 'DIPLOMAT',
  seed = 104729
): AdministrationMatrix {
  const rng = createSeededRng(seed);
  const potusIdeologyMap: Record<PotusArchetypeId, IdeologyId> = {
    DIPLOMAT: 'INSTITUTIONALIST',
    DISRUPTOR: 'NATIONALIST',
    TECHNOCRAT: 'CENTRIST',
    IRON_HAWK: 'HAWKISH',
    ISOLATIONIST: 'DOVISH',
  };

  const vpTrait: VpTraitId =
    potusArchetype === 'DISRUPTOR' || potusArchetype === 'ISOLATIONIST'
      ? 'AMBITIOUS_HEIR'
      : rng.nextFloat() < 0.5
      ? 'LOYAL_ATTACK_DOG'
      : 'AMBITIOUS_HEIR';

  const secStateTrait: SecStateTraitId =
    potusArchetype === 'DIPLOMAT' || potusArchetype === 'TECHNOCRAT'
      ? 'COALITION_BUILDER'
      : 'REALPOLITIK';

  const houseTraits: CongressTraitId[] = [
    'FISCAL_HAWK',
    'DEFENSE_HAWK',
    'CONSTITUTIONAL_WATCHDOG',
  ];
  const houseTrait: CongressTraitId =
    potusArchetype === 'IRON_HAWK'
      ? 'DEFENSE_HAWK'
      : potusArchetype === 'DISRUPTOR'
      ? 'CONSTITUTIONAL_WATCHDOG'
      : rng.pick(houseTraits);

  const senateTrait: CongressTraitId =
    houseTrait === 'CONSTITUTIONAL_WATCHDOG'
      ? 'FISCAL_HAWK'
      : 'CONSTITUTIONAL_WATCHDOG';

  const potusRedLines: Record<PotusArchetypeId, string> = {
    DIPLOMAT: 'No strikes below 60% intel or without allied consultation.',
    DISRUPTOR: 'Never look weak on cable news or back down from an aggressive strike.',
    TECHNOCRAT: 'Keep Space & Air tech modernized; avoid messy ground quagmires.',
    IRON_HAWK: 'Project overwhelming force; never surrender strategic chokepoints.',
    ISOLATIONIST: 'No endless wars—recall branches before extended 6-week deployments.',
  };

  return {
    potusArchetype,
    potusOrdinal: 48,
    departmentBrand: 'DoD',
    partyControl: potusArchetype === 'DISRUPTOR' ? 'DIVIDED_HOUSE' : 'UNIFIED',
    cabinetInstability: potusArchetype === 'DISRUPTOR' ? 28 : 12,
    impeachmentPressure: 8,
    stakeholders: {
      POTUS: {
        id: 'POTUS',
        name: POTUS_NAMES_BY_ARCHETYPE[potusArchetype],
        title: `POTUS (${POTUS_ARCHETYPE_RULES[potusArchetype].label})`,
        dossierId: 'stakeholder-potus',
        approval: 68,
        ideology: potusIdeologyMap[potusArchetype],
        traitId: potusArchetype,
        redLine: potusRedLines[potusArchetype],
        redLineBreached: false,
      },
      VP: {
        id: 'VP',
        name: 'Vice President Claire Halvorsen',
        title: `VP (${VP_TRAIT_META[vpTrait].label})`,
        dossierId: 'stakeholder-vp',
        approval: 62,
        ideology: vpTrait === 'AMBITIOUS_HEIR' ? 'CENTRIST' : potusIdeologyMap[potusArchetype],
        traitId: vpTrait,
        redLine:
          vpTrait === 'AMBITIOUS_HEIR'
            ? 'Will quietly explore 25th Amendment options if Cabinet instability breaches 75.'
            : 'Demands total loyalty against Senate leaks and Cabinet dissent.',
        redLineBreached: false,
      },
      SEC_STATE: {
        id: 'SEC_STATE',
        name: 'Secretary Julian Mercer',
        title: `SecState (${SEC_STATE_TRAIT_META[secStateTrait].label})`,
        dossierId: 'stakeholder-secstate',
        approval: 64,
        ideology: secStateTrait === 'COALITION_BUILDER' ? 'INSTITUTIONALIST' : 'HAWKISH',
        traitId: secStateTrait,
        redLine:
          secStateTrait === 'COALITION_BUILDER'
            ? 'Opposes unilateral aggressive ROE strikes that fracture Allied Trust.'
            : 'Opposes paralysis when peer adversaries test deterrence.',
        redLineBreached: false,
      },
      HOUSE: {
        id: 'HOUSE',
        name: 'Speaker Denise Okafor',
        title: `House (${CONGRESS_TRAIT_META[houseTrait].label})`,
        dossierId: 'stakeholder-house',
        approval: 58,
        ideology: houseTrait === 'DEFENSE_HAWK' ? 'HAWKISH' : 'CENTRIST',
        traitId: houseTrait,
        redLine:
          houseTrait === 'FISCAL_HAWK'
            ? 'Freezes supplemental appropriations if Treasury falls below reserve floor.'
            : houseTrait === 'CONSTITUTIONAL_WATCHDOG'
            ? 'Drafts Articles of Impeachment if the 60-Day War Powers Clock is violated.'
            : 'Demands decisive force against active Syndicate attacks.',
        redLineBreached: false,
      },
      SENATE: {
        id: 'SENATE',
        name: 'Leader Thomas Caldwell',
        title: `Senate (${CONGRESS_TRAIT_META[senateTrait].label})`,
        dossierId: 'stakeholder-senate',
        approval: 60,
        ideology: senateTrait === 'CONSTITUTIONAL_WATCHDOG' ? 'INSTITUTIONALIST' : 'CENTRIST',
        traitId: senateTrait,
        redLine:
          senateTrait === 'CONSTITUTIONAL_WATCHDOG'
            ? 'Blocks AUMF extensions and conducts televised hearings on War Powers breaches.'
            : 'Requires bipartisan credibility (>=70% Senate approval) for holdover retention.',
        redLineBreached: false,
      },
    },
  };
}

export function adjustStakeholderApproval(
  admin: AdministrationMatrix,
  id: StakeholderId,
  delta: number,
  breachRedLine = false
): AdministrationMatrix {
  const current = admin.stakeholders[id];
  return {
    ...admin,
    stakeholders: {
      ...admin.stakeholders,
      [id]: {
        ...current,
        approval: clamp(current.approval + delta, 0, 100),
        redLineBreached: current.redLineBreached || breachRedLine,
      },
    },
  };
}

export function computeCongressionalApproval(admin: AdministrationMatrix): number {
  return Math.round(
    (admin.stakeholders.HOUSE.approval + admin.stakeholders.SENATE.approval) / 2
  );
}

/**
 * Evaluates clearance tier authorization (Tier 1 Autonomous, Tier 2 POTUS + Cabinet advice,
 * Tier 3 POTUS + Congressional AUMF or 60-Day War Powers Clock).
 */
export function evaluateOperationAuthorization(
  state: DefenseGameState,
  proposal: OperationProposal,
  requestAumf: boolean
): OperationAuthorizationResult {
  const admin = state.administration;
  const potusRules = getPotusRules(admin.potusArchetype);
  const vpTrait = admin.stakeholders.VP.traitId as VpTraitId;
  const secStateTrait = admin.stakeholders.SEC_STATE.traitId as SecStateTraitId;
  const houseApproval = admin.stakeholders.HOUSE.approval;
  const senateApproval = admin.stakeholders.SENATE.approval;
  const potusApproval = admin.stakeholders.POTUS.approval;

  // Tier 1: Covert / Recon — SecDef Autonomous
  if (proposal.clearanceTier === 1) {
    return {
      approved: true,
      clearanceTier: 1,
      requiresAumf: false,
      aumfGranted: false,
      startsWarPowersClock: false,
      potusVerdict: 'AUTONOMOUS',
      vpAdvice: 'VP Office notified via TS/SCI digest. No West Wing intervention required.',
      secStateAdvice: 'Foggy Bottom confirms orbital/cyber tasking remains below diplomatic threshold.',
      congressNote: 'Gang of Eight receives routine quarterly oversight summary.',
      pcDelta: 0,
      potusApprovalDelta: 0,
      congressApprovalDelta: 0,
    };
  }

  // Gather Cabinet advice for Tier 2 & Tier 3
  const targetIntel = proposal.targetSyndicateId
    ? state.syndicates[proposal.targetSyndicateId].intelPct
    : state.regions[proposal.regionId].reconCoveragePct;

  const intelBelowPotusThreshold = targetIntel < potusRules.intelThresholdPct;

  const vpAdvice =
    vpTrait === 'LOYAL_ATTACK_DOG'
      ? proposal.roe === 'AGGRESSIVE'
        ? 'VP Halvorsen: "Hit them hard and own the news cycle. I will back you on the Sunday shows."'
        : 'VP Halvorsen: "I will defend the President’s order on Capitol Hill—just deliver clean results."'
      : 'VP Halvorsen: "If this goes sideways, the Cabinet will ask why we took this exposure."';

  const secStateAdvice =
    secStateTrait === 'COALITION_BUILDER'
      ? proposal.roe === 'AGGRESSIVE'
        ? 'SecState Mercer: "Aggressive ROE risks shattering allied overflight agreements. Recommend STRICT."'
        : 'SecState Mercer: "Our coalition partners can absorb this if we maintain disciplined ROE."'
      : 'SecState Mercer: "Credible force buys leverage at the negotiating table. Proceed decisively."';

  // POTUS sign-off check
  let potusVerdict: OperationAuthorizationResult['potusVerdict'] = 'APPROVED';
  let potusApprovalDelta = 0;
  let pcDelta = 0;

  if (potusApproval < 22 && intelBelowPotusThreshold) {
    potusVerdict = 'VETOED';
  } else if (intelBelowPotusThreshold && admin.potusArchetype === 'DIPLOMAT') {
    if (state.politicalCapital < proposal.pcCost + 6) {
      potusVerdict = 'VETOED';
    } else {
      potusVerdict = 'RELUCTANT_APPROVAL';
      potusApprovalDelta -= 5;
      pcDelta -= 4;
    }
  } else if (proposal.roe === 'AGGRESSIVE') {
    pcDelta += potusRules.aggressiveStrikePcBonus;
    if (admin.potusArchetype === 'DIPLOMAT') potusApprovalDelta -= 3;
    if (admin.potusArchetype === 'IRON_HAWK' || admin.potusArchetype === 'DISRUPTOR') {
      potusApprovalDelta += 3;
    }
  }

  if (vpTrait === 'LOYAL_ATTACK_DOG' && proposal.clearanceTier === 2) {
    pcDelta += 2;
  }

  if (potusVerdict === 'VETOED') {
    return {
      approved: false,
      clearanceTier: proposal.clearanceTier,
      requiresAumf: proposal.clearanceTier === 3,
      aumfGranted: false,
      startsWarPowersClock: false,
      potusVerdict: 'VETOED',
      vpAdvice,
      secStateAdvice,
      congressNote: 'Operation halted at National Security Council review—raise Intel % or POTUS trust.',
      pcDelta: -2,
      potusApprovalDelta: -2,
      congressApprovalDelta: 0,
    };
  }

  // Tier 2: Precision Strike / HVT Raid — POTUS Sign-off + Cabinet Advice
  if (proposal.clearanceTier === 2) {
    return {
      approved: true,
      clearanceTier: 2,
      requiresAumf: false,
      aumfGranted: false,
      startsWarPowersClock: false,
      potusVerdict,
      vpAdvice,
      secStateAdvice,
      congressNote: '48-hour War Powers notification dispatched to Congressional leadership.',
      pcDelta,
      potusApprovalDelta,
      congressApprovalDelta: 0,
    };
  }

  // Tier 3: Carrier Blockade / Army Stabilization — POTUS + Congressional AUMF
  const congressAvg = Math.round((houseApproval + senateApproval) / 2);
  let aumfGranted = state.warPowers.aumfApproved;
  let startsWarPowersClock = false;
  let congressApprovalDelta = 0;
  let congressNote = '';

  if (aumfGranted) {
    congressNote = 'Existing Congressional AUMF covers sustained Tier 3 theater deployment.';
  } else if (requestAumf) {
    const aumfPassThreshold =
      state.defcon <= 3 ? 46 : admin.partyControl === 'UNIFIED' ? 52 : 60;
    if (congressAvg >= aumfPassThreshold) {
      aumfGranted = true;
      congressApprovalDelta += 4;
      pcDelta -= 4;
      congressNote = `Bipartisan AUMF passed House & Senate (avg approval ${congressAvg}%). Full constitutional authorization granted.`;
    } else {
      aumfGranted = false;
      startsWarPowersClock = true;
      congressApprovalDelta -= 4;
      congressNote = `AUMF stalled in committee (need ${aumfPassThreshold}% Congressional approval). Deploying under Article II starts the 60-Day War Powers Clock!`;
    }
  } else {
    startsWarPowersClock = true;
    const watchdogMult =
      admin.stakeholders.HOUSE.traitId === 'CONSTITUTIONAL_WATCHDOG' ||
      admin.stakeholders.SENATE.traitId === 'CONSTITUTIONAL_WATCHDOG'
        ? 1.5
        : 1.0;
    congressApprovalDelta -= Math.round(5 * watchdogMult);
    congressNote =
      'Bypassed Congress without an AUMF. 60-Day War Powers Clock is now ticking—secure an AUMF or withdraw before Day 60.';
  }

  return {
    approved: true,
    clearanceTier: 3,
    requiresAumf: true,
    aumfGranted,
    startsWarPowersClock,
    potusVerdict,
    vpAdvice,
    secStateAdvice,
    congressNote,
    pcDelta,
    potusApprovalDelta,
    congressApprovalDelta,
  };
}

/**
 * Computes quarterly budget appropriation multiplier based on POTUS archetype
 * and Congressional Fiscal/Defense Hawk traits.
 */
export function computeQuarterlyBudgetMultiplier(state: DefenseGameState): number {
  const potusMult = getPotusRules(state.administration.potusArchetype).budgetAppropriationMult;
  const houseTrait = state.administration.stakeholders.HOUSE.traitId as CongressTraitId;
  const senateTrait = state.administration.stakeholders.SENATE.traitId as CongressTraitId;

  const houseMod = CONGRESS_TRAIT_META[houseTrait].budgetMod;
  const senateMod = CONGRESS_TRAIT_META[senateTrait].budgetMod;
  const congressAvgApproval = computeCongressionalApproval(state.administration);
  const approvalFactor = 0.85 + (congressAvgApproval / 100) * 0.3;

  return Math.round(potusMult * ((houseMod + senateMod) / 2) * approvalFactor * 100) / 100;
}

/**
 * Evaluates Year 2 / Week 104 Midterm Elections based on war performance,
 * casualties, and public confidence.
 */
export function resolveMidtermElection(state: DefenseGameState): {
  nextAdmin: AdministrationMatrix;
  transition: ElectionTransitionState;
} {
  const winRatio =
    state.metrics.operationsSucceeded /
    Math.max(1, state.metrics.operationsSucceeded + state.metrics.operationsFailed);
  const performanceScore =
    state.publicConfidence * 0.45 +
    winRatio * 35 +
    state.alliedTrust * 0.2 -
    state.metrics.totalCasualties * 0.45 -
    state.metrics.warPowersViolations * 14;

  const houseFlipped = performanceScore < 54;
  const senateFlipped = performanceScore < 44;

  let nextAdmin: AdministrationMatrix = {
    ...state.administration,
    stakeholders: { ...state.administration.stakeholders },
  };

  if (houseFlipped) {
    const newHouseTrait: CongressTraitId =
      state.metrics.warPowersViolations > 0 ? 'CONSTITUTIONAL_WATCHDOG' : 'FISCAL_HAWK';
    nextAdmin.stakeholders.HOUSE = {
      ...nextAdmin.stakeholders.HOUSE,
      name: 'Speaker Marcus Gallagher',
      title: `House (${CONGRESS_TRAIT_META[newHouseTrait].label})`,
      traitId: newHouseTrait,
      ideology: newHouseTrait === 'CONSTITUTIONAL_WATCHDOG' ? 'INSTITUTIONALIST' : 'DOVISH',
      approval: clamp(nextAdmin.stakeholders.HOUSE.approval - 10, 20, 85),
    };
  } else {
    nextAdmin.stakeholders.HOUSE = {
      ...nextAdmin.stakeholders.HOUSE,
      approval: clamp(nextAdmin.stakeholders.HOUSE.approval + 6, 20, 95),
    };
  }

  if (senateFlipped) {
    nextAdmin.stakeholders.SENATE = {
      ...nextAdmin.stakeholders.SENATE,
      name: 'Leader Evelyn Sato',
      title: `Senate (${CONGRESS_TRAIT_META.CONSTITUTIONAL_WATCHDOG.label})`,
      traitId: 'CONSTITUTIONAL_WATCHDOG',
      ideology: 'INSTITUTIONALIST',
      approval: clamp(nextAdmin.stakeholders.SENATE.approval - 8, 22, 85),
    };
  } else {
    nextAdmin.stakeholders.SENATE = {
      ...nextAdmin.stakeholders.SENATE,
      approval: clamp(nextAdmin.stakeholders.SENATE.approval + 5, 22, 95),
    };
  }

  nextAdmin.partyControl =
    houseFlipped && senateFlipped
      ? 'DIVIDED_CONGRESS'
      : houseFlipped || senateFlipped
      ? 'DIVIDED_HOUSE'
      : 'UNIFIED';

  const headline =
    houseFlipped && senateFlipped
      ? 'MIDTERM WAVE: OPPOSITION SWEEPS HOUSE & SENATE'
      : houseFlipped
      ? 'MIDTERM SHIFT: HOUSE FLIPS TO OVERSIGHT MAJORITY'
      : 'MIDTERM HOLD: ADMINISTRATION RETAINS CAPITOL HILL ALLIES';

  const summary =
    houseFlipped && senateFlipped
      ? `Voters punished operational strain (${state.metrics.totalCasualties} casualties). A hostile Congress now controls defense appropriations and War Powers oversight.`
      : houseFlipped
      ? 'The House gavel changes hands, tightening defense budget reviews and AUMF scrutiny for the back half of the term.'
      : 'Strong security results insulated the administration in the midterms, preserving appropriations momentum.';

  return {
    nextAdmin,
    transition: {
      kind: 'MIDTERM',
      termCompleted: state.calendar.term,
      incumbentReelected: true,
      bipartisanHoldoverEligible: true,
      retained: true,
      houseFlipped,
      senateFlipped,
      headline,
      summary,
    },
  };
}

/**
 * Evaluates Year 4 / Week 208 Presidential Election:
 * - Term 1 can result in Incumbent Re-election (Lame-Duck Term 2) OR New President elected.
 * - Term 2+ always elects a New President (22nd Amendment two-term limit for POTUS).
 * - If a New President is elected, the player undergoes a Bipartisan Holdover Retention Check:
 *   retained if Legacy Score >= 70 OR Senate Approval >= 70, loading a fresh POTUS archetype & Cabinet.
 */
export function resolvePresidentialElection(state: DefenseGameState): {
  nextAdmin: AdministrationMatrix;
  transition: ElectionTransitionState;
} {
  const rng = createSeededRng(state.seed ^ (state.calendar.totalWeek * 2654435761));
  const potusApproval = state.administration.stakeholders.POTUS.approval;
  const senateApproval = state.administration.stakeholders.SENATE.approval;

  // Can incumbent run again? Only if not already in a lame-duck 2nd term for this POTUS
  const canIncumbentRun = !state.metrics.lameDuckTerm;
  const reelectionScore =
    potusApproval * 0.45 +
    state.publicConfidence * 0.35 +
    state.legacyScore * 0.2 -
    state.metrics.totalCasualties * 0.3;

  const incumbentReelected = canIncumbentRun && reelectionScore >= 54;

  if (incumbentReelected) {
    const nextAdmin: AdministrationMatrix = {
      ...state.administration,
      cabinetInstability: clamp(state.administration.cabinetInstability - 8, 5, 100),
      stakeholders: {
        ...state.administration.stakeholders,
        POTUS: {
          ...state.administration.stakeholders.POTUS,
          approval: clamp(potusApproval + 6, 30, 95),
        },
      },
    };

    return {
      nextAdmin,
      transition: {
        kind: 'PRESIDENTIAL',
        termCompleted: state.calendar.term,
        incumbentReelected: true,
        bipartisanHoldoverEligible: true,
        retained: true,
        houseFlipped: false,
        senateFlipped: false,
        headline: `INCUMBENT RE-ELECTED: LAME-DUCK TERM ${state.calendar.term + 1} BEGINS`,
        summary: `${state.administration.stakeholders.POTUS.name} wins a second term and asks you to remain at the Pentagon for a historic second-term defense stewardship.`,
      },
    };
  }

  // New President elected — pick a distinct POTUS archetype
  const allArchetypes: PotusArchetypeId[] = [
    'DIPLOMAT',
    'DISRUPTOR',
    'TECHNOCRAT',
    'IRON_HAWK',
    'ISOLATIONIST',
  ];
  const candidates = allArchetypes.filter((a) => a !== state.administration.potusArchetype);
  const newArchetype = rng.pick(candidates);
  const newPotusName = POTUS_NAMES_BY_ARCHETYPE[newArchetype];

  const bipartisanHoldoverEligible = state.legacyScore >= 70 || senateApproval >= 70;
  const retained = bipartisanHoldoverEligible;

  const nextAdmin = createInitialAdministration(newArchetype, rng.getState());
  nextAdmin.potusOrdinal = (state.administration.potusOrdinal ?? 48) + 1;
  // Preserve elevated bipartisan Senate goodwill if retained as Robert Gates-style holdover
  if (retained) {
    nextAdmin.stakeholders.SENATE.approval = Math.max(70, senateApproval);
    nextAdmin.stakeholders.POTUS.approval = 64;
  }

  return {
    nextAdmin,
    transition: {
      kind: 'PRESIDENTIAL',
      termCompleted: state.calendar.term,
      incumbentReelected: false,
      newPotusArchetype: newArchetype,
      newPotusName,
      bipartisanHoldoverEligible,
      retained,
      houseFlipped: true,
      senateFlipped: false,
      headline: retained
        ? `NEW PRESIDENT ${newPotusName.toUpperCase()} — BIPARTISAN HOLDOVER RETAINED`
        : `NEW ADMINISTRATION TAKES OFFICE — PENTAGON TRANSITION CONCLUDES`,
      summary: retained
        ? `Despite a change of administrations (${POTUS_ARCHETYPE_RULES[newArchetype].label}), your Legacy (${state.legacyScore}%) and Senate standing (${senateApproval}%) secured a rare bipartisan holdover appointment into Term ${state.calendar.term + 1}.`
        : `${newPotusName} (${POTUS_ARCHETYPE_RULES[newArchetype].label}) enters the Oval Office and names a new Pentagon team. Your Legacy (${state.legacyScore}%) and Senate Approval (${senateApproval}%) fell short of the 70% bipartisan holdover threshold.`,
    },
  };
}

export const LOBBY_PC_COST = 10;

/**
 * Spends 10 Political Capital to conduct direct executive/congressional outreach
 * with a stakeholder, lifting their approval (+10) and easing cabinet/impeachment heat slightly.
 */
export function lobbyStakeholder(
  state: DefenseGameState,
  stakeholderId: StakeholderId
): { nextState: DefenseGameState; ok: boolean; message: string } {
  if (state.politicalCapital < LOBBY_PC_COST) {
    return {
      nextState: state,
      ok: false,
      message: `Insufficient Political Capital (${LOBBY_PC_COST} PC required).`,
    };
  }
  const target = state.administration.stakeholders[stakeholderId];
  if (target.approval >= 98) {
    return {
      nextState: state,
      ok: false,
      message: `${target.name} is already firmly aligned (${target.approval}%).`,
    };
  }

  let nextAdmin = adjustStakeholderApproval(state.administration, stakeholderId, 10);
  if (stakeholderId === 'VP' || stakeholderId === 'POTUS') {
    nextAdmin = {
      ...nextAdmin,
      cabinetInstability: clamp(nextAdmin.cabinetInstability - 4, 0, 100),
    };
  }
  if (stakeholderId === 'HOUSE' || stakeholderId === 'SENATE') {
    nextAdmin = {
      ...nextAdmin,
      impeachmentPressure: clamp(nextAdmin.impeachmentPressure - 5, 0, 100),
    };
  }

  return {
    ok: true,
    message: `Private outreach to ${target.name} succeeded (+10% Approval, -${LOBBY_PC_COST} PC).`,
    nextState: {
      ...state,
      politicalCapital: clamp(state.politicalCapital - LOBBY_PC_COST, 0, 100),
      administration: nextAdmin,
    },
  };
}
