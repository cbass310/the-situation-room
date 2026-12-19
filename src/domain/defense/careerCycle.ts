/**
 * The Situation Room — Multi-Term Career Cycle Engine (`CareerCycle`)
 * Pure TypeScript: 4-Year Presidential Terms (208 weeks/term, 52 weeks/year,
 * 13-week quarterly reviews), Midterm (Week 104) & Presidential (Week 208) milestones,
 * and Bipartisan Holdover Retention (Legacy or Senate Approval >= 70%).
 */

import {
  createCharacterDossier,
  registerDossier,
  weeksUntilNextQuarter,
} from '../../core';
import type { DefenseGameState } from './types';

export const WEEKS_PER_YEAR = 52;
export const WEEKS_PER_QUARTER = 13;
export const YEARS_PER_TERM = 4;
export const WEEKS_PER_TERM = WEEKS_PER_YEAR * YEARS_PER_TERM; // 208
export const MIDTERM_WEEK_IN_TERM = WEEKS_PER_YEAR * 2; // 104
export const PRESIDENTIAL_ELECTION_WEEK_IN_TERM = WEEKS_PER_TERM; // 208
export const HOLDOVER_RETENTION_THRESHOLD = 70;

export interface CareerCycle {
  term: number;
  yearInTerm: number;
  weekInYear: number;
  weekInTerm: number;
  totalWeek: number;
  calendarYear: number;
  quarter: 1 | 2 | 3 | 4;
  weeksPerTerm: number;
  weeksUntilQuarterReview: number;
  weeksUntilMidterm: number | null;
  weeksUntilPresidentialElection: number;
  isLameDuckTerm: boolean;
  bipartisanHoldoverEligible: boolean;
  senateApproval: number;
  legacyScore: number;
  yearsServed: number;
}

export function getCareerCycle(state: DefenseGameState): CareerCycle {
  const cal = state.calendar;
  const senateApproval = state.administration.stakeholders.SENATE.approval;
  const weeksUntilMidterm =
    cal.weekInTerm < MIDTERM_WEEK_IN_TERM
      ? MIDTERM_WEEK_IN_TERM - cal.weekInTerm
      : null;

  return {
    term: cal.term,
    yearInTerm: cal.yearInTerm,
    weekInYear: cal.weekInYear,
    weekInTerm: cal.weekInTerm,
    totalWeek: cal.totalWeek,
    calendarYear: cal.calendarYear,
    quarter: cal.quarter,
    weeksPerTerm: WEEKS_PER_TERM,
    weeksUntilQuarterReview: weeksUntilNextQuarter(cal),
    weeksUntilMidterm,
    weeksUntilPresidentialElection: Math.max(
      0,
      PRESIDENTIAL_ELECTION_WEEK_IN_TERM - cal.weekInTerm
    ),
    isLameDuckTerm: state.metrics.lameDuckTerm,
    bipartisanHoldoverEligible:
      state.legacyScore >= HOLDOVER_RETENTION_THRESHOLD ||
      senateApproval >= HOLDOVER_RETENTION_THRESHOLD,
    senateApproval,
    legacyScore: state.legacyScore,
    yearsServed: Math.floor((cal.totalWeek - 1) / WEEKS_PER_YEAR),
  };
}

/**
 * Synchronizes the POTUS identity dossier whenever a new President enters office
 * during a multi-term bipartisan holdover transition.
 */
export function syncAdministrationIdentities(state: DefenseGameState): DefenseGameState {
  const potus = state.administration.stakeholders.POTUS;
  const updatedPotusDossier = createCharacterDossier({
    id: 'stakeholder-potus',
    name: potus.name,
    title: potus.title,
    faction: 'White House',
    gender: potus.name.includes('Eleanor') ? 'female' : 'male',
    stage: 'exec',
    accentHex: '#FFB000',
    clearance: 'TS/SCI',
    bio: `Commander-in-Chief (${state.administration.potusArchetype}). Red line: ${potus.redLine}`,
    tags: ['EXECUTIVE', 'NSC', state.administration.potusArchetype],
  });

  return {
    ...state,
    identities: registerDossier(state.identities, updatedPotusDossier),
  };
}
