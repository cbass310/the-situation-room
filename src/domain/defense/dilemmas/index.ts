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

export const CONGRESS_DILEMMAS = congressRaw as unknown as DilemmaEvent[];
export const MEDIA_DILEMMAS = mediaRaw as unknown as DilemmaEvent[];
export const DIPLOMACY_DILEMMAS = diplomacyRaw as unknown as DilemmaEvent[];
export const PENTAGON_DILEMMAS = pentagonRaw as unknown as DilemmaEvent[];
export const ELECTIONS_DILEMMAS = electionsRaw as unknown as DilemmaEvent[];
export const SYNDICATE_DILEMMAS = syndicateRaw as unknown as DilemmaEvent[];
export const FLASHPOINT_EVENTS = flashpointsRaw as unknown as DilemmaEvent[];

export const WEEKLY_DILEMMAS: readonly DilemmaEvent[] = [
  ...CONGRESS_DILEMMAS,
  ...MEDIA_DILEMMAS,
  ...DIPLOMACY_DILEMMAS,
  ...PENTAGON_DILEMMAS,
  ...ELECTIONS_DILEMMAS,
  ...SYNDICATE_DILEMMAS,
];

export const ALL_DEFENSE_EVENTS: readonly DilemmaEvent[] = [
  ...WEEKLY_DILEMMAS,
  ...FLASHPOINT_EVENTS,
];

export interface EventCatalogValidation {
  ok: boolean;
  totalCount: number;
  weeklyCount: number;
  flashpointCount: number;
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
  };

  return {
    ok:
      ALL_DEFENSE_EVENTS.length === 145 &&
      WEEKLY_DILEMMAS.length === 120 &&
      FLASHPOINT_EVENTS.length === 25 &&
      duplicateIds.length === 0 &&
      danglingFollowUps.length === 0,
    totalCount: ALL_DEFENSE_EVENTS.length,
    weeklyCount: WEEKLY_DILEMMAS.length,
    flashpointCount: FLASHPOINT_EVENTS.length,
    duplicateIds,
    danglingFollowUps,
    packCounts,
  };
}
