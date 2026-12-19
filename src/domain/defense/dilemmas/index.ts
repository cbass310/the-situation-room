/**
 * The Situation Room — 145-Beat Narrative & Global Flashpoint Catalog
 * 100% Pure TypeScript (Zero DOM, Canvas, Three.js, or Supabase imports).
 * Combines 6 weekly dilemma JSON packs (120 events) + 5 flashpoint arcs (25 events).
 */

import type { DilemmaEvent } from '../../../core';
import congressRaw from './congress.json';
import mediaRaw from './media.json';
import diplomacyRaw from './diplomacy.json';
import pentagonRaw from './pentagon.json';
import electionsRaw from './elections.json';
import syndicateRaw from './syndicate.json';
import flashpointsRaw from './flashpoints.json';
import historicalArchiveRaw from './historicalArchive.json';
import blackSwanWildcardsRaw from './blackSwanWildcards.json';

export const CONGRESS_DILEMMAS = congressRaw as unknown as DilemmaEvent[];
export const MEDIA_DILEMMAS = mediaRaw as unknown as DilemmaEvent[];
export const DIPLOMACY_DILEMMAS = diplomacyRaw as unknown as DilemmaEvent[];
export const PENTAGON_DILEMMAS = pentagonRaw as unknown as DilemmaEvent[];
export const ELECTIONS_DILEMMAS = electionsRaw as unknown as DilemmaEvent[];
export const SYNDICATE_DILEMMAS = syndicateRaw as unknown as DilemmaEvent[];
export const FLASHPOINT_EVENTS = flashpointsRaw as unknown as DilemmaEvent[];
export const HISTORICAL_ARCHIVE_DILEMMAS = historicalArchiveRaw as unknown as DilemmaEvent[];
export const BLACK_SWAN_WILDCARDS = blackSwanWildcardsRaw as unknown as DilemmaEvent[];

export const WEEKLY_DILEMMAS: readonly DilemmaEvent[] = [
  ...CONGRESS_DILEMMAS,
  ...MEDIA_DILEMMAS,
  ...DIPLOMACY_DILEMMAS,
  ...PENTAGON_DILEMMAS,
  ...ELECTIONS_DILEMMAS,
  ...SYNDICATE_DILEMMAS,
];

export const DOW_REBRAND_DILEMMA: DilemmaEvent = {
  id: 'exec_dow_rebrand',
  category: 'EXECUTIVE',
  title: 'Executive Order: The Department of War Rebrand',
  briefing:
    'The West Wing transmits a draft Executive Order renaming the Pentagon from the "Department of Defense" back to its pre-1947 title: the "Department of War" (DoW). {POTUS} insists the word "Defense" sounds weak on cable news and wants the new seal installed by Friday.',
  speakerId: 'stakeholder-potus',
  speakerName: '{POTUS}',
  speakerRole: 'President of the United States',
  urgency: 'CRITICAL',
  unique: true,
  choices: [
    {
      id: 'embrace_dow_rebrand',
      label: 'Embrace the Rebrand — Restore "Department of War" (DoW)',
      subtitle: '+10 POTUS, -8 SecState, -6 Allied Trust · Activates DoW branding across header, manual & cables.',
      stance: 'HAWK',
      effect: {
        statDeltas: { potusApproval: 10, secStateApproval: -8, alliedTrust: -6, pc: 4 },
        setFlags: ['dow_rebrand_active'],
        actionTags: ['SET_DEPARTMENT_WAR'],
        tickerMessage: 'EXECUTIVE ORDER: Pentagon formally rebranded as the Department of War (DoW)!',
        outcomeSummary: 'New "Department of War" seals roll into the E-Ring. Hawks cheer; allied capitals issue alarmed statements.',
      },
    },
    {
      id: 'slow_walk_dow_rebrand',
      label: 'Quietly Slow-Walk It — Retain "Department of Defense" (DoD)',
      subtitle: '-6 POTUS, +6 Senate · Keeps institutional DoD branding and reassures treaty allies.',
      stance: 'INSTITUTIONAL',
      effect: {
        statDeltas: { potusApproval: -6, senateApproval: 6, alliedTrust: 3, legacyScore: 3 },
        setFlags: ['dod_rebrand_resisted'],
        actionTags: ['KEEP_DEPARTMENT_DEFENSE'],
        tickerMessage: 'Pentagon counsel quietly stalls proposed "Department of War" rename pending statutory review.',
        outcomeSummary: 'Senate institutionalists thank you privately for holding the line on DoD norms.',
      },
    },
  ],
};

export const ALL_DEFENSE_EVENTS: readonly DilemmaEvent[] = [
  ...WEEKLY_DILEMMAS,
  ...FLASHPOINT_EVENTS,
  ...HISTORICAL_ARCHIVE_DILEMMAS,
  ...BLACK_SWAN_WILDCARDS,
  DOW_REBRAND_DILEMMA,
];

export interface EventCatalogValidation {
  ok: boolean;
  totalCount: number;
  corePlusExpansionCount: number;
  weeklyCount: number;
  flashpointCount: number;
  historicalCount: number;
  wildcardCount: number;
  duplicateIds: string[];
  danglingFollowUps: string[];
  packCounts: Record<string, number>;
}

export function validateDefenseEventCatalog(): EventCatalogValidation {
  const seen = new Set<string>();
  const duplicateIds: string[] = [];

  for (const ev of ALL_DEFENSE_EVENTS) {
    if (seen.has(ev.id)) {
      duplicateIds.push(ev.id);
    } else {
      seen.add(ev.id);
    }
  }

  const danglingFollowUps: string[] = [];
  for (const ev of ALL_DEFENSE_EVENTS) {
    for (const ch of ev.choices) {
      if (ch.effect.followUpEventId && !seen.has(ch.effect.followUpEventId)) {
        danglingFollowUps.push(`${ev.id}.${ch.id}->${ch.effect.followUpEventId}`);
      }
    }
  }

  const packCounts = {
    congress: CONGRESS_DILEMMAS.length,
    media: MEDIA_DILEMMAS.length,
    diplomacy: DIPLOMACY_DILEMMAS.length,
    pentagon: PENTAGON_DILEMMAS.length,
    elections: ELECTIONS_DILEMMAS.length,
    syndicate: SYNDICATE_DILEMMAS.length,
    flashpoints: FLASHPOINT_EVENTS.length,
    historicalArchive: HISTORICAL_ARCHIVE_DILEMMAS.length,
    blackSwanWildcards: BLACK_SWAN_WILDCARDS.length,
    executiveOrders: 1,
  };

  const corePlusExpansionCount =
    WEEKLY_DILEMMAS.length +
    FLASHPOINT_EVENTS.length +
    HISTORICAL_ARCHIVE_DILEMMAS.length +
    BLACK_SWAN_WILDCARDS.length;

  return {
    ok:
      corePlusExpansionCount === 195 &&
      WEEKLY_DILEMMAS.length === 120 &&
      FLASHPOINT_EVENTS.length === 25 &&
      HISTORICAL_ARCHIVE_DILEMMAS.length === 35 &&
      BLACK_SWAN_WILDCARDS.length === 15 &&
      duplicateIds.length === 0 &&
      danglingFollowUps.length === 0,
    totalCount: ALL_DEFENSE_EVENTS.length,
    corePlusExpansionCount,
    weeklyCount: WEEKLY_DILEMMAS.length,
    flashpointCount: FLASHPOINT_EVENTS.length,
    historicalCount: HISTORICAL_ARCHIVE_DILEMMAS.length,
    wildcardCount: BLACK_SWAN_WILDCARDS.length,
    duplicateIds,
    danglingFollowUps,
    packCounts,
  };
}
