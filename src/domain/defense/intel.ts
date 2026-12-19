/**
 * The Situation Room — Intelligence, Fog of War & Syndicate Hierarchy Engine
 * Pure TypeScript: 4-tier hierarchy unlocking (25/50/75/100%), plot timers,
 * and Space Force orbital recon integration.
 */

import type {
  MilitaryBranchState,
  RegionId,
  SyndicateId,
  SyndicateNode,
  SyndicateTierId,
  TheaterRegion,
  VillainSyndicate,
} from './types';

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

/**
 * Synchronizes node unlock states against current intelPct:
 * FINANCIER (25%) -> LIEUTENANT (50%) -> SAFE_HOUSE (75%) -> LEADER (100%)
 */
export function syncSyndicateUnlockTiers(syndicate: VillainSyndicate): {
  updated: VillainSyndicate;
  newlyUnlocked: SyndicateNode[];
} {
  const newlyUnlocked: SyndicateNode[] = [];
  const nextNodes = syndicate.nodes.map((node) => {
    if (!node.unlocked && syndicate.intelPct >= node.unlockIntelPct) {
      const unlockedNode = { ...node, unlocked: true };
      newlyUnlocked.push(unlockedNode);
      return unlockedNode;
    }
    return node;
  });

  const leaderNeutralized = nextNodes.some(
    (n) => n.tier === 'LEADER' && n.neutralized
  );

  return {
    updated: {
      ...syndicate,
      nodes: nextNodes,
      dismantled: syndicate.dismantled || leaderNeutralized,
      threatRating: leaderNeutralized ? 0 : syndicate.threatRating,
    },
    newlyUnlocked,
  };
}

export function applySyndicateIntelGain(
  syndicate: VillainSyndicate,
  intelDelta: number
): { updated: VillainSyndicate; newlyUnlocked: SyndicateNode[] } {
  if (syndicate.dismantled) {
    return { updated: syndicate, newlyUnlocked: [] };
  }
  const nextIntel = clamp(syndicate.intelPct + intelDelta, 0, 100);
  return syncSyndicateUnlockTiers({
    ...syndicate,
    intelPct: nextIntel,
  });
}

export function getNextActionableNode(
  syndicate: VillainSyndicate
): SyndicateNode | null {
  if (syndicate.dismantled) return null;
  return syndicate.nodes.find((n) => n.unlocked && !n.neutralized) ?? null;
}

export function neutralizeSyndicateTier(
  syndicate: VillainSyndicate,
  tier: SyndicateTierId
): VillainSyndicate {
  const nextNodes = syndicate.nodes.map((n) =>
    n.tier === tier ? { ...n, unlocked: true, neutralized: true } : n
  );
  const isLeader = tier === 'LEADER';
  const remainingActive = nextNodes.filter((n) => !n.neutralized).length;

  return {
    ...syndicate,
    nodes: nextNodes,
    dismantled: isLeader || remainingActive === 0,
    threatRating: isLeader ? 0 : clamp(syndicate.threatRating - 18, 12, 100),
    plotTimerWeeks: isLeader ? 99 : Math.min(syndicate.plotCycleWeeks, syndicate.plotTimerWeeks + 3),
  };
}

export interface WeeklyIntelTickResult {
  syndicates: Record<SyndicateId, VillainSyndicate>;
  regions: Record<RegionId, TheaterRegion>;
  unlockedAlerts: Array<{ syndicateName: string; node: SyndicateNode }>;
  executedPlots: Array<{ syndicate: VillainSyndicate; regionName: string }>;
}

/**
 * Advances weekly passive Space Force recon coverage, intel decay/growth,
 * and syndicate plot countdown timers.
 */
export function advanceWeeklyIntelAndPlots(
  syndicates: Record<SyndicateId, VillainSyndicate>,
  regions: Record<RegionId, TheaterRegion>,
  spaceForce: MilitaryBranchState,
  technocratSpaceBonus: number
): WeeklyIntelTickResult {
  const nextSyndicates: Record<SyndicateId, VillainSyndicate> = { ...syndicates };
  const nextRegions: Record<RegionId, TheaterRegion> = { ...regions };
  const unlockedAlerts: Array<{ syndicateName: string; node: SyndicateNode }> = [];
  const executedPlots: Array<{ syndicate: VillainSyndicate; regionName: string }> = [];

  const sfPassiveGain = Math.max(
    1,
    Math.round(
      (spaceForce.readiness / 30) +
        spaceForce.techLevel * 1.4 +
        (technocratSpaceBonus > 0 ? 1 : 0)
    )
  );

  (Object.keys(nextSyndicates) as SyndicateId[]).forEach((synId) => {
    const syn = nextSyndicates[synId];
    if (syn.dismantled) return;

    const sfCoveringRegion = spaceForce.deployedRegionId === syn.regionId;
    const intelDelta = sfCoveringRegion ? sfPassiveGain : 1;

    const { updated, newlyUnlocked } = applySyndicateIntelGain(syn, intelDelta);
    for (const node of newlyUnlocked) {
      unlockedAlerts.push({ syndicateName: syn.name, node });
    }

    // Update region recon coverage & threat level
    const reg = nextRegions[syn.regionId];
    nextRegions[syn.regionId] = {
      ...reg,
      reconCoveragePct: clamp(
        reg.reconCoveragePct + (sfCoveringRegion ? 5 : -1),
        15,
        100
      ),
      threatLevel: clamp(updated.threatRating, 10, 100),
    };

    // Advance plot countdown timer
    const nextTimer = updated.plotTimerWeeks - 1;
    if (nextTimer <= 0) {
      executedPlots.push({ syndicate: updated, regionName: reg.name });
      nextSyndicates[synId] = {
        ...updated,
        plotTimerWeeks: updated.plotCycleWeeks,
        threatRating: clamp(updated.threatRating + 8, 20, 100),
      };
    } else {
      nextSyndicates[synId] = {
        ...updated,
        plotTimerWeeks: nextTimer,
      };
    }
  });

  return {
    syndicates: nextSyndicates,
    regions: nextRegions,
    unlockedAlerts,
    executedPlots,
  };
}
