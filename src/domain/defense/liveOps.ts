/**
 * The Situation Room — Live Ops Pitch & Step-by-Step Telemetry Helper
 * Pure TypeScript wrapper over src/core/ratingsSim.ts and politics authorization.
 */

import { OPERATION_BLUEPRINTS } from './config';
import { buildOperationProposal } from './engine';
import { evaluateOperationAuthorization } from './politics';
import type {
  DefenseGameState,
  LiveOperationRecord,
  OperationAuthorizationResult,
  OperationProposal,
  OperationTypeId,
  RegionId,
  RulesOfEngagement,
  SyndicateId,
} from './types';

export interface OperationPitchPreview {
  proposal: OperationProposal;
  authorizationPreview: OperationAuthorizationResult;
  description: string;
  canAffordBudget: boolean;
  canAffordPc: boolean;
  readinessSufficient: boolean;
}

export function previewOperationPitch(
  state: DefenseGameState,
  opType: OperationTypeId,
  regionId: RegionId,
  roe: RulesOfEngagement,
  requestAumf: boolean,
  targetSyndicateId?: SyndicateId
): OperationPitchPreview {
  const proposal = buildOperationProposal(state, opType, regionId, roe, targetSyndicateId);
  const authorizationPreview = evaluateOperationAuthorization(state, proposal, requestAumf);
  const bp = OPERATION_BLUEPRINTS[opType];
  const branch = state.branches[bp.branchId];

  return {
    proposal,
    authorizationPreview,
    description: bp.description,
    canAffordBudget: state.ledger.balance >= proposal.budgetCostB,
    canAffordPc: state.politicalCapital >= proposal.pcCost,
    readinessSufficient: branch.readiness >= 25,
  };
}

export interface LiveOpPhaseCard {
  index: number;
  phaseCode: 'APPROACH' | 'ENGAGEMENT' | 'EXTRACTION';
  label: string;
  status: string;
  roll: number;
  difficulty: number;
  margin: number;
  telemetryLine: string;
}

export function extractLiveOpPhaseFeed(record: LiveOperationRecord): LiveOpPhaseCard[] {
  return record.simulation.steps.map((s, idx) => ({
    index: idx + 1,
    phaseCode: (s.stepId as 'APPROACH' | 'ENGAGEMENT' | 'EXTRACTION') ?? 'APPROACH',
    label: s.label,
    status: s.status,
    roll: s.roll,
    difficulty: s.difficulty,
    margin: s.margin,
    telemetryLine: s.telemetryLine,
  }));
}

export function getRecommendedSyndicateForRegion(
  state: DefenseGameState,
  regionId: RegionId
): SyndicateId | undefined {
  const found = Object.values(state.syndicates).find(
    (s) => !s.dismantled && s.regionId === regionId
  );
  return found?.id;
}
