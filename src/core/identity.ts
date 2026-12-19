/**
 * Terminal Mogul Core — Layer 6: Noir Character Identity & Dossier Registry
 * Pure TypeScript deterministic procedural portrait metadata and dossier records.
 * Zero DOM, Canvas, React, Three.js, or Supabase imports.
 */

import { hashString32 } from './ratingsSim';

export type PortraitGender = 'male' | 'female';
export type PortraitStage = 'rookie' | 'prime' | 'exec';

export interface CharacterDossier {
  id: string;
  name: string;
  title: string;
  faction: string;
  gender: PortraitGender;
  stage: PortraitStage;
  portraitUrl: string;
  mirrored: boolean;
  monogram: string;
  accentHex: string;
  clearance: 'TS/SCI' | 'SECRET' | 'RESTRICTED' | 'HOSTILE';
  bio: string;
  tags: string[];
}

export interface IdentityRegistry {
  dossiers: Record<string, CharacterDossier>;
}

export function computeMonogram(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z\s-]/g, '')
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return 'XX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function resolveNoirPortrait(
  key: string,
  _gender: PortraitGender,
  _stage: PortraitStage = 'exec'
): { portraitUrl: string; mirrored: boolean } {
  const h = hashString32(key);
  return {
    portraitUrl: `procedural-noir://${key}`,
    mirrored: ((h >>> 5) & 1) === 1,
  };
}

export interface CreateDossierInput {
  id: string;
  name: string;
  title: string;
  faction: string;
  gender: PortraitGender;
  stage?: PortraitStage;
  accentHex?: string;
  clearance?: CharacterDossier['clearance'];
  bio: string;
  tags?: string[];
}

export function createCharacterDossier(input: CreateDossierInput): CharacterDossier {
  const stage = input.stage ?? 'exec';
  const { portraitUrl, mirrored } = resolveNoirPortrait(
    `${input.id}:${input.name}`,
    input.gender,
    stage
  );
  return {
    id: input.id,
    name: input.name,
    title: input.title,
    faction: input.faction,
    gender: input.gender,
    stage,
    portraitUrl,
    mirrored,
    monogram: computeMonogram(input.name),
    accentHex: input.accentHex ?? '#33FF66',
    clearance: input.clearance ?? 'TS/SCI',
    bio: input.bio,
    tags: input.tags ?? [],
  };
}

export function createIdentityRegistry(
  initialDossiers: readonly CharacterDossier[] = []
): IdentityRegistry {
  const dossiers: Record<string, CharacterDossier> = {};
  for (const d of initialDossiers) {
    dossiers[d.id] = d;
  }
  return { dossiers };
}

export function registerDossier(
  registry: IdentityRegistry,
  dossier: CharacterDossier
): IdentityRegistry {
  return {
    dossiers: {
      ...registry.dossiers,
      [dossier.id]: dossier,
    },
  };
}

export function getDossier(
  registry: IdentityRegistry,
  id: string
): CharacterDossier | undefined {
  return registry.dossiers[id];
}
