/**
 * The Situation Room — Clearance Tiers & 60-Day War Powers Resolution Engine
 * Pure TypeScript helper layer for Tier 1/2/3 authorization & constitutional risk.
 */

import type { ClearanceTier, DefenseGameState, WarPowersClockState } from './types';

export interface ClearanceTierSpec {
  tier: ClearanceTier;
  code: string;
  label: string;
  authority: string;
  summary: string;
}

export const CLEARANCE_TIER_SPECS: Record<ClearanceTier, ClearanceTierSpec> = {
  1: {
    tier: 1,
    code: 'TIER 1',
    label: 'Covert / Recon',
    authority: 'SecDef Autonomous',
    summary: 'Orbital SIGINT sweeps and cyber disruption executed directly under Title 10/50 standing authority.',
  },
  2: {
    tier: 2,
    code: 'TIER 2',
    label: 'Precision Strike / Raid',
    authority: 'POTUS Sign-Off + VP/SecState Advice',
    summary: 'Requires Oval Office authorization; VP and SecState weigh in on political and allied fallout.',
  },
  3: {
    tier: 3,
    code: 'TIER 3',
    label: 'Carrier Blockade / Stabilization',
    authority: 'POTUS + Congressional AUMF',
    summary: 'Sustained theater deployments require a Congressional AUMF; launching without one starts the 60-Day War Powers Clock.',
  },
};

export interface WarPowersBadge {
  active: boolean;
  aumfApproved: boolean;
  violated: boolean;
  daysElapsed: number;
  daysRemaining: number;
  severity: 'NOMINAL' | 'AUMF' | 'WARNING' | 'CRITICAL' | 'VIOLATION';
  label: string;
}

export function getWarPowersBadge(warPowers: WarPowersClockState): WarPowersBadge {
  if (warPowers.aumfApproved) {
    return {
      active: false,
      aumfApproved: true,
      violated: false,
      daysElapsed: 0,
      daysRemaining: 60,
      severity: 'AUMF',
      label: 'AUMF ACTIVE',
    };
  }

  if (!warPowers.active) {
    return {
      active: false,
      aumfApproved: false,
      violated: false,
      daysElapsed: 0,
      daysRemaining: 60,
      severity: 'NOMINAL',
      label: 'WAR POWERS: CLEAR',
    };
  }

  const daysRemaining = Math.max(0, warPowers.maxDays - warPowers.daysElapsed);
  if (warPowers.violated || warPowers.daysElapsed > warPowers.maxDays) {
    return {
      active: true,
      aumfApproved: false,
      violated: true,
      daysElapsed: warPowers.daysElapsed,
      daysRemaining: 0,
      severity: 'VIOLATION',
      label: `WPR VIOLATION · DAY ${warPowers.daysElapsed}`,
    };
  }

  if (warPowers.daysElapsed >= 45) {
    return {
      active: true,
      aumfApproved: false,
      violated: false,
      daysElapsed: warPowers.daysElapsed,
      daysRemaining,
      severity: 'CRITICAL',
      label: `WPR DAY ${warPowers.daysElapsed}/60`,
    };
  }

  return {
    active: true,
    aumfApproved: false,
    violated: false,
    daysElapsed: warPowers.daysElapsed,
    daysRemaining,
    severity: 'WARNING',
    label: `WPR DAY ${warPowers.daysElapsed}/60`,
  };
}

export function getImpeachmentRiskLevel(
  state: DefenseGameState
): 'LOW' | 'ELEVATED' | 'SEVERE' | 'IMMINENT' {
  const p = state.administration.impeachmentPressure;
  if (p >= 75 || (state.warPowers.violated && p >= 55)) return 'IMMINENT';
  if (p >= 50 || state.warPowers.violated) return 'SEVERE';
  if (p >= 28) return 'ELEVATED';
  return 'LOW';
}
