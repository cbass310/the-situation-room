import React, { useEffect, useState } from 'react';
import type { RpgNpcEntityType } from './types';
import {
  isFemaleFirstName,
  resolvePortraitAssetForPerson,
  type CharacterGender,
  type PortraitStage,
} from './portraitPackManifest';

// ============================================================================
// CURATED COMIC-NOIR WEBP PORTRAIT ENGINE WITH 3-STAGE DYNAMIC AGING
// & PROCEDURAL SVG FALLBACK (0-KB SAVE BLOAT)
// Driven strictly by immutable person ID / DNA seed + live age, role, team,
// and championships. Preserves exact family & orientation continuity from
// Draft Night (rookie) -> Prime Career (prime) -> Coaching / Exec / HOF (exec).
// ============================================================================

export type ComicNoirRoleCategory =
  | 'CHIEF_OF_STAFF'
  | 'CSUITE_EXECUTIVE'
  | 'MAYOR_POLITICIAN'
  | 'COACH'
  | 'MEDICAL_SC'
  | 'PLAYER';

export type ComicNoirWardrobeMode =
  | 'AUTO'
  | 'JERSEY'
  | 'DRAFT_CAP'
  | 'COACH_HEADSET'
  | 'EXEC_SUIT'
  | 'MEDIA_STUDIO'
  | 'MEDICAL_COAT'
  | 'HOF_GOLD_JACKET'
  | 'HOF_JACKET';

export type ComicNoirAgeBracket =
  | 'YOUTH_21_26'
  | 'PRIME_27_33'
  | 'VETERAN_34_45'
  | 'LEGEND_46_PLUS';

export interface ComicNoirFaceDna {
  dnaHash: string;
  seedNum: number;
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  faceShapeIdx: number; // 0..4
  eyeStyleIdx: number; // 0..3
  browStyleIdx: number; // 0..3
  noseStyleIdx: number; // 0..3
  mouthStyleIdx: number; // 0..2
  baseHairColor: string;
  hairStyleFamily: number; // 0..5 (fade, mohawk, locs, crop, wave, side-part)
  facialHairTendency: number; // 0..4 (0=clean, 1=stubble, 2=goatee, 3=beard, 4=mustache)
  glassesAffinity: boolean;
  isFeminine: boolean;
}

export interface ComicNoirAgingProfile {
  effectiveAge: number;
  bracket: ComicNoirAgeBracket;
  hairColor: string;
  templeGrayOpacity: number;
  beardStyle: 'NONE' | 'STUBBLE' | 'GOATEE' | 'FULL_BEARD' | 'MUSTACHE';
  beardColor: string;
  recedingHairline: boolean;
  wrinkleOpacity: number;
  cheekShadowOpacity: number;
  showGlasses: boolean;
}

export interface ComicNoirAvatarProps {
  /** Immutable person ID or shared DNA key; falls back to normalized name for career continuity */
  personId?: string;
  dnaSeed?: string;
  name: string;
  gender?: CharacterGender;
  roleLabel: string;
  entityType: RpgNpcEntityType | 'AGENT';
  avatarCategory?: ComicNoirRoleCategory;
  age?: number;
  teamId?: string;
  teamColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  jerseyNumber?: number;
  isCaptain?: boolean;
  captainStars?: number;
  championships?: number;
  archetypeLabel?: string;
  moodOrStatus?: 'ELITE' | 'HAPPY' | 'NEUTRAL' | 'TENSE' | 'FURIOUS';
  wardrobeMode?: ComicNoirWardrobeMode;
  isRetired?: boolean;
  isHallOfFame?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  teamAbbr?: string;
  hideBottomStamp?: boolean;
  className?: string;
}

function fnv1aHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function blendHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const SKIN_PALETTES: { base: string; shadow: string; highlight: string }[] = [
  { base: '#f0c4a0', shadow: '#b97e56', highlight: '#fce0c8' },
  { base: '#dfa87c', shadow: '#a46941', highlight: '#f2c8a4' },
  { base: '#c58657', shadow: '#874f29', highlight: '#dfa376' },
  { base: '#9e623a', shadow: '#653719', highlight: '#bc7f56' },
  { base: '#754427', shadow: '#44220f', highlight: '#935d3c' },
  { base: '#512d1a', shadow: '#2b1409', highlight: '#6f422a' },
];

const BASE_HAIR_COLORS = [
  '#14161c',
  '#1f1712',
  '#382418',
  '#563520',
  '#744a26',
  '#4e2518',
];

export function normalizeDnaSeedKey(personId?: string, name?: string, dnaSeed?: string): string {
  if (dnaSeed && dnaSeed.trim().length > 0) return dnaSeed.trim().toLowerCase();
  // Prefer normalized name when personId is a temporary role-scoped id (e.g. coach/analyst/hof)
  // so retired players moving into Coaching, Broadcast Booth, or HOF keep 100% identical face DNA.
  const normName = (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (normName.length >= 3) return `person::${normName}`;
  if (personId && personId.trim().length > 0) return `id::${personId.trim().toLowerCase()}`;
  return 'person::default';
}

export function deriveComicNoirFaceDna(
  seedKey: string,
  nameForGender = '',
  explicitGender?: CharacterGender
): ComicNoirFaceDna {
  const h1 = fnv1aHash(seedKey);
  const h2 = fnv1aHash(`${seedKey}::features`);
  const h3 = fnv1aHash(`${seedKey}::style`);
  const skin = SKIN_PALETTES[h1 % SKIN_PALETTES.length];
  const isFeminine =
    explicitGender === 'female'
      ? true
      : explicitGender === 'male'
      ? false
      : isFemaleFirstName(nameForGender || seedKey);

  return {
    dnaHash: (h1 >>> 0).toString(16).padStart(8, '0'),
    seedNum: h1,
    skinBase: skin.base,
    skinShadow: skin.shadow,
    skinHighlight: skin.highlight,
    faceShapeIdx: (h1 >> 3) % 5,
    eyeStyleIdx: (h2 >> 1) % 4,
    browStyleIdx: (h2 >> 4) % 4,
    noseStyleIdx: (h2 >> 7) % 4,
    mouthStyleIdx: (h2 >> 10) % 3,
    baseHairColor: BASE_HAIR_COLORS[h3 % BASE_HAIR_COLORS.length],
    hairStyleFamily: (h3 >> 3) % 6,
    facialHairTendency: isFeminine ? 0 : (h3 >> 6) % 5,
    glassesAffinity: ((h3 >> 10) % 10) < 4,
    isFeminine,
  };
}

export function inferDefaultAgeForRole(
  avatarCategory: ComicNoirRoleCategory,
  entityType: RpgNpcEntityType | 'AGENT',
  roleLabel: string,
  seedNum: number
): number {
  const rl = (roleLabel || '').toLowerCase();
  if (rl.includes('prospect') || rl.includes('rookie') || rl.includes('draft')) {
    return 21 + (seedNum % 3);
  }
  if (avatarCategory === 'PLAYER') return 23 + (seedNum % 9);
  if (avatarCategory === 'CHIEF_OF_STAFF') return 35 + (seedNum % 9);
  if (entityType === 'MEDIA_PERSONALITY' || /analyst|anchor|insider|host|booth|columnist/i.test(rl)) {
    return 38 + (seedNum % 18);
  }
  if (avatarCategory === 'COACH') {
    if (/head coach|\bhc\b/i.test(rl)) return 44 + (seedNum % 15);
    return 36 + (seedNum % 14);
  }
  if (avatarCategory === 'MAYOR_POLITICIAN' || entityType === 'RIVAL_OWNER' || /owner|commissioner/i.test(rl)) {
    return 50 + (seedNum % 16);
  }
  if (avatarCategory === 'MEDICAL_SC') return 37 + (seedNum % 14);
  return 42 + (seedNum % 16);
}

export function resolveComicNoirAgingProfile(
  age: number,
  dna: ComicNoirFaceDna,
  avatarCategory: ComicNoirRoleCategory
): ComicNoirAgingProfile {
  const effectiveAge = Math.max(19, Math.min(82, Math.round(age)));
  let bracket: ComicNoirAgeBracket = 'YOUTH_21_26';
  if (effectiveAge >= 46) bracket = 'LEGEND_46_PLUS';
  else if (effectiveAge >= 34) bracket = 'VETERAN_34_45';
  else if (effectiveAge >= 27) bracket = 'PRIME_27_33';

  // Hair graying progression
  let hairColor = dna.baseHairColor;
  let templeGrayOpacity = 0;
  if (bracket === 'VETERAN_34_45') {
    const t = Math.min(0.62, 0.24 + ((effectiveAge - 34) / 12) * 0.38);
    hairColor = blendHex(dna.baseHairColor, '#94a3b8', t);
    templeGrayOpacity = 0.72;
  } else if (bracket === 'LEGEND_46_PLUS') {
    const t = Math.min(0.92, 0.68 + ((effectiveAge - 46) / 20) * 0.24);
    hairColor = blendHex(dna.baseHairColor, '#e2e8f0', t);
    templeGrayOpacity = 0.92;
  }

  // Facial hair maturity progression
  let beardStyle: ComicNoirAgingProfile['beardStyle'] = 'NONE';
  if (!dna.isFeminine && dna.facialHairTendency > 0) {
    if (bracket === 'YOUTH_21_26') {
      beardStyle = dna.facialHairTendency >= 2 ? 'STUBBLE' : 'NONE';
    } else if (bracket === 'PRIME_27_33') {
      beardStyle =
        dna.facialHairTendency === 4
          ? 'MUSTACHE'
          : dna.facialHairTendency === 3
          ? 'FULL_BEARD'
          : dna.facialHairTendency === 2
          ? 'GOATEE'
          : 'STUBBLE';
    } else if (bracket === 'VETERAN_34_45') {
      beardStyle =
        dna.facialHairTendency === 4
          ? 'MUSTACHE'
          : dna.facialHairTendency >= 2
          ? 'FULL_BEARD'
          : 'GOATEE';
    } else {
      beardStyle =
        dna.facialHairTendency === 4
          ? 'MUSTACHE'
          : dna.facialHairTendency === 3
          ? 'FULL_BEARD'
          : dna.facialHairTendency === 2
          ? 'GOATEE'
          : 'NONE';
    }
  }

  const beardColor =
    bracket === 'LEGEND_46_PLUS'
      ? blendHex(dna.baseHairColor, '#cbd5e1', 0.78)
      : bracket === 'VETERAN_34_45'
      ? blendHex(dna.baseHairColor, '#94a3b8', 0.44)
      : dna.baseHairColor;

  const recedingHairline = !dna.isFeminine && bracket === 'LEGEND_46_PLUS' && dna.seedNum % 3 !== 0;
  const wrinkleOpacity =
    bracket === 'LEGEND_46_PLUS'
      ? 0.56
      : bracket === 'VETERAN_34_45'
      ? 0.3
      : bracket === 'PRIME_27_33'
      ? 0.1
      : 0;
  const cheekShadowOpacity =
    bracket === 'LEGEND_46_PLUS'
      ? 0.5
      : bracket === 'VETERAN_34_45'
      ? 0.42
      : bracket === 'PRIME_27_33'
      ? 0.34
      : 0.22;

  const isExecutiveOrCoach =
    avatarCategory === 'COACH' ||
    avatarCategory === 'CSUITE_EXECUTIVE' ||
    avatarCategory === 'CHIEF_OF_STAFF' ||
    avatarCategory === 'MAYOR_POLITICIAN' ||
    avatarCategory === 'MEDICAL_SC';

  const showGlasses =
    dna.glassesAffinity &&
    ((bracket === 'VETERAN_34_45' && isExecutiveOrCoach) ||
      (bracket === 'LEGEND_46_PLUS' && avatarCategory !== 'PLAYER'));

  return {
    effectiveAge,
    bracket,
    hairColor,
    templeGrayOpacity,
    beardStyle,
    beardColor,
    recedingHairline,
    wrinkleOpacity,
    cheekShadowOpacity,
    showGlasses,
  };
}

type ResolvedWardrobeMode = Exclude<ComicNoirWardrobeMode, 'AUTO' | 'HOF_JACKET'>;

function resolveWardrobeMode(
  requested: ComicNoirWardrobeMode | undefined,
  avatarCategory: ComicNoirRoleCategory,
  entityType: RpgNpcEntityType | 'AGENT',
  roleLabel: string
): ResolvedWardrobeMode {
  if (requested === 'HOF_JACKET') return 'HOF_GOLD_JACKET';
  if (requested && requested !== 'AUTO') return requested;
  const rl = (roleLabel || '').toLowerCase();
  if (
    entityType === 'MEDIA_PERSONALITY' ||
    /insider|analyst|broadcaster|booth|radio|columnist|reporter|press|anchor/i.test(rl)
  ) {
    return 'MEDIA_STUDIO';
  }
  if (avatarCategory === 'PLAYER') {
    if (/prospect|draftee|draft class/i.test(rl)) return 'DRAFT_CAP';
    return 'JERSEY';
  }
  if (avatarCategory === 'COACH') return 'COACH_HEADSET';
  if (avatarCategory === 'MEDICAL_SC') return 'MEDICAL_COAT';
  return 'EXEC_SUIT';
}

interface CornerBadgeSpec {
  text: string;
  tone: 'draft' | 'hof' | 'coach' | 'exec' | 'media' | 'medical' | 'jersey';
}

function resolveCornerBadge(
  wardrobe: ResolvedWardrobeMode,
  avatarCategory: ComicNoirRoleCategory,
  entityType: RpgNpcEntityType | 'AGENT',
  roleLabel: string,
  size: 'xs' | 'sm' | 'md' | 'lg' | 'xl',
  derivedNumber: number
): CornerBadgeSpec | null {
  if (size === 'xs') return null;

  if (wardrobe === 'DRAFT_CAP') {
    return { text: size === 'sm' ? 'DRAFT' : 'DRAFT DAY', tone: 'draft' };
  }
  if (wardrobe === 'HOF_GOLD_JACKET') {
    return { text: 'HOF', tone: 'hof' };
  }
  if (wardrobe === 'MEDIA_STUDIO' || entityType === 'MEDIA_PERSONALITY') {
    return { text: 'MEDIA', tone: 'media' };
  }
  if (avatarCategory === 'MEDICAL_SC' || wardrobe === 'MEDICAL_COAT') {
    return { text: 'MED', tone: 'medical' };
  }
  if (avatarCategory === 'COACH' || wardrobe === 'COACH_HEADSET') {
    const rl = (roleLabel || '').toLowerCase();
    if (/head coach|\bhc\b/i.test(rl)) return { text: 'HC', tone: 'coach' };
    if (/offensive coordinator|\boc\b/i.test(rl)) return { text: 'OC', tone: 'coach' };
    if (/defensive coordinator|\bdc\b/i.test(rl)) return { text: 'DC', tone: 'coach' };
    if (/special teams|\bstc\b/i.test(rl)) return { text: 'STC', tone: 'coach' };
    return { text: 'COACH', tone: 'coach' };
  }
  if (avatarCategory === 'CHIEF_OF_STAFF') {
    return { text: 'COS', tone: 'exec' };
  }
  if (avatarCategory === 'MAYOR_POLITICIAN') {
    return { text: 'CIVIC', tone: 'exec' };
  }
  if (avatarCategory === 'CSUITE_EXECUTIVE') {
    const rl = (roleLabel || '').toLowerCase();
    if (/general manager|\bgm\b/i.test(rl)) return { text: 'GM', tone: 'exec' };
    if (/\bceo\b|chief executive/i.test(rl)) return { text: 'CEO', tone: 'exec' };
    if (/commissioner/i.test(rl)) return { text: 'COMM', tone: 'exec' };
    if (/owner|managing partner/i.test(rl) || entityType === 'RIVAL_OWNER') {
      return { text: 'OWNER', tone: 'exec' };
    }
    if (/agent/i.test(rl) || entityType === 'SUPER_AGENT' || entityType === 'AGENT') {
      return { text: 'AGENT', tone: 'exec' };
    }
    return { text: 'EXEC', tone: 'exec' };
  }
  if (avatarCategory === 'PLAYER' && wardrobe === 'JERSEY') {
    return { text: `#${derivedNumber}`, tone: 'jersey' };
  }
  return null;
}

const BADGE_TONE_CLASSES: Record<CornerBadgeSpec['tone'], string> = {
  draft: 'bg-emerald-950/90 text-emerald-300 border-emerald-400/70',
  hof: 'bg-amber-500/95 text-slate-950 border-amber-200/90',
  coach: 'bg-slate-950/90 text-sky-300 border-sky-400/70',
  exec: 'bg-slate-950/90 text-amber-300 border-amber-400/70',
  media: 'bg-sky-950/90 text-cyan-200 border-cyan-400/70',
  medical: 'bg-emerald-950/90 text-teal-200 border-teal-400/70',
  jersey: 'bg-slate-950/85 text-white border-white/30',
};

interface ProceduralComicNoirFallbackSvgProps {
  uid: string;
  name: string;
  gender?: CharacterGender;
  roleLabel: string;
  avatarCategory: ComicNoirRoleCategory;
  dna: ComicNoirFaceDna;
  aging: ComicNoirAgingProfile;
  wardrobe: ResolvedWardrobeMode;
  teamColor: string;
  secColor: string;
  rimColor: string;
  derivedNumber: number;
  isCaptain: boolean;
  captainStars: number;
  championships: number;
  hasCoachHeadset: boolean;
  moodOrStatus: 'ELITE' | 'HAPPY' | 'NEUTRAL' | 'TENSE' | 'FURIOUS';
  teamAbbr: string;
  showStamp: boolean;
}

const ProceduralComicNoirFallbackSvg: React.FC<ProceduralComicNoirFallbackSvgProps> = ({
  uid,
  name,
  roleLabel,
  avatarCategory,
  dna,
  aging,
  wardrobe,
  teamColor,
  secColor,
  rimColor,
  derivedNumber,
  isCaptain,
  captainStars,
  championships,
  hasCoachHeadset,
  moodOrStatus,
  teamAbbr,
  showStamp,
}) => {
  const jawPaths = [
    'M37 46 C37 26 46 21 60 21 C74 21 83 26 83 46 L81 69 C78 81 70 87 60 88 C50 87 42 81 39 69 Z',
    'M36 45 C36 25 46 20 60 20 C74 20 84 25 84 45 L83 71 C80 82 71 87 60 87 C49 87 40 82 37 71 Z',
    'M38 46 C38 27 47 21 60 21 C73 21 82 27 82 46 L79 68 C75 81 68 88 60 89 C52 88 45 81 41 68 Z',
    'M36 47 C36 27 47 21 60 21 C73 21 84 27 84 47 L81 68 C78 79 70 86 60 87 C50 86 42 79 39 68 Z',
    'M38 45 C38 26 48 21 60 21 C72 21 82 26 82 45 L80 67 C76 79 69 86 60 87 C51 86 44 79 40 67 Z',
  ];
  const jawPath = jawPaths[dna.faceShapeIdx % jawPaths.length];

  return (
    <svg
      viewBox="0 0 120 140"
      className="w-full h-full block"
      aria-label={`${name} Comic-Noir Portrait (Age ${aging.effectiveAge})`}
    >
      <defs>
        <radialGradient id={`${uid}_bg`} cx="50%" cy="34%" r="68%">
          <stop offset="0%" stopColor={rimColor} stopOpacity="0.48" />
          <stop offset="62%" stopColor="#0c1322" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#04070e" stopOpacity="1" />
        </radialGradient>
        <pattern
          id={`${uid}_dots`}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(24)"
        >
          <circle cx="2" cy="2" r="0.95" fill={rimColor} fillOpacity="0.2" />
        </pattern>
      </defs>

      <rect width="120" height="140" fill={`url(#${uid}_bg)`} />
      <rect width="120" height="140" fill={`url(#${uid}_dots)`} />
      <g opacity="0.14">
        <polygon points="0,14 120,0 120,10 0,24" fill="#ffffff" />
        <polygon points="0,38 120,24 120,31 0,45" fill="#ffffff" />
      </g>

      {dna.isFeminine && (
        <path
          d="M31 44 C30 22 44 13 60 13 C76 13 90 22 89 44 L91 84 C85 88 79 86 77 78 L43 78 C41 86 35 88 29 84 Z"
          fill={aging.hairColor}
          stroke="#05070d"
          strokeWidth="2.2"
        />
      )}
      {!dna.isFeminine && dna.hairStyleFamily === 2 && aging.bracket !== 'LEGEND_46_PLUS' && (
        <g fill={aging.hairColor} stroke="#05070d" strokeWidth="1.6">
          <rect x="31" y="34" width="7" height="40" rx="3.5" />
          <rect x="35" y="38" width="6" height="42" rx="3" />
          <rect x="82" y="34" width="7" height="40" rx="3.5" />
          <rect x="79" y="38" width="6" height="42" rx="3" />
        </g>
      )}

      {wardrobe === 'JERSEY' && (
        <g data-wardrobe-layer="JERSEY">
          <path
            d="M7 140 C9 102 26 91 60 91 C94 91 111 102 113 140 Z"
            fill={teamColor}
            stroke="#05070d"
            strokeWidth="2.6"
          />
          <path d="M17 104 L34 94 L39 98 L21 110 Z" fill={secColor} stroke="#05070d" strokeWidth="1.2" />
          <path d="M103 104 L86 94 L81 98 L99 110 Z" fill={secColor} stroke="#05070d" strokeWidth="1.2" />
          <path d="M60 91 C94 91 111 102 113 140 L60 140 Z" fill="#000000" fillOpacity="0.22" />
          <path
            d="M44 92 L60 107 L76 92"
            fill="none"
            stroke={secColor}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M47 91 L60 104 L73 91" fill="#0b101b" stroke="#05070d" strokeWidth="1.4" />
          <text
            x="60"
            y="122"
            textAnchor="middle"
            fill="#ffffff"
            stroke="#05070d"
            strokeWidth="0.9"
            fontSize="16"
            fontFamily="monospace"
            fontWeight="900"
          >
            {derivedNumber}
          </text>
          {isCaptain && (
            <g>
              <rect x="78" y="104" width="13" height="13" rx="2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.3" />
              <text x="84.5" y="114" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="900" fontFamily="monospace">
                C
              </text>
              {captainStars > 1 && <circle cx="84.5" cy="119" r="1.5" fill="#fbbf24" />}
            </g>
          )}
        </g>
      )}

      {wardrobe === 'DRAFT_CAP' && (
        <g data-wardrobe-layer="DRAFT_CAP">
          <path
            d="M11 140 C13 104 29 93 60 93 C91 93 107 104 109 140 Z"
            fill="#111827"
            stroke="#05070d"
            strokeWidth="2.5"
          />
          <polygon points="44,93 60,121 38,116" fill={teamColor} stroke="#05070d" strokeWidth="1.4" />
          <polygon points="76,93 60,121 82,116" fill={teamColor} stroke="#05070d" strokeWidth="1.4" />
          <polygon points="48,93 60,115 72,93" fill="#f8fafc" stroke="#05070d" strokeWidth="1.2" />
          <polygon points="57,100 63,100 62,117 60,120 58,117" fill={secColor} />
        </g>
      )}

      {wardrobe === 'COACH_HEADSET' && (
        <g data-wardrobe-layer="COACH_HEADSET">
          <path
            d="M10 140 C12 103 28 92 60 92 C92 92 108 103 110 140 Z"
            fill="#0f172a"
            stroke="#05070d"
            strokeWidth="2.5"
          />
          <path d="M16 112 L42 94 L42 140 L10 140 Z" fill={teamColor} fillOpacity="0.88" />
          <path d="M104 112 L78 94 L78 140 L110 140 Z" fill={teamColor} fillOpacity="0.65" />
          <path d="M44 92 L60 105 L76 92" fill="#1e293b" stroke="#05070d" strokeWidth="1.8" />
          <line x1="60" y1="104" x2="60" y2="124" stroke="#cbd5e1" strokeWidth="2.2" />
          <circle cx="60" cy="107" r="2.2" fill={secColor} />
          <rect x="74" y="106" width="16" height="9" rx="2" fill="#060911" stroke={secColor} strokeWidth="1.1" />
          <text x="82" y="113" textAnchor="middle" fill="#ffffff" fontSize="6" fontFamily="monospace" fontWeight="800">
            {teamAbbr.slice(0, 3).toUpperCase()}
          </text>
        </g>
      )}

      {wardrobe === 'MEDIA_STUDIO' && (
        <g data-wardrobe-layer="MEDIA_STUDIO">
          <path
            d="M12 140 C14 104 30 93 60 93 C90 93 106 104 108 140 Z"
            fill="#172554"
            stroke="#05070d"
            strokeWidth="2.5"
          />
          <polygon points="45,93 60,122 75,93" fill="#f8fafc" stroke="#05070d" strokeWidth="1.3" />
          <polygon points="56,99 64,99 63,121 60,125 57,121" fill="#0ea5e9" stroke="#05070d" strokeWidth="0.9" />
          <polygon points="45,93 58,120 38,113" fill="#1e3a8a" stroke="#05070d" strokeWidth="1.2" />
          <polygon points="75,93 62,120 82,113" fill="#1e3a8a" stroke="#05070d" strokeWidth="1.2" />
          <rect x="44" y="108" width="4.5" height="6.5" rx="1.2" fill="#020617" stroke="#38bdf8" strokeWidth="0.9" />
          <circle cx="46.2" cy="109.8" r="1.1" fill="#38bdf8" />
        </g>
      )}

      {wardrobe === 'MEDICAL_COAT' && (
        <g data-wardrobe-layer="MEDICAL_COAT">
          <path
            d="M11 140 C13 104 29 93 60 93 C91 93 107 104 109 140 Z"
            fill="#e2e8f0"
            stroke="#05070d"
            strokeWidth="2.5"
          />
          <polygon points="48,93 60,120 72,93" fill="#0f172a" />
          <path d="M47 93 L58 119 L40 113 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.1" />
          <path d="M73 93 L62 119 L80 113 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.1" />
          <rect x="74" y="106" width="11" height="11" rx="2" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
          <path d="M79.5 108.5 V114.5 M76.5 111.5 H82.5" stroke="#10b981" strokeWidth="2" />
        </g>
      )}

      {wardrobe === 'HOF_GOLD_JACKET' && (
        <g data-wardrobe-layer="HOF_GOLD_JACKET">
          <path
            d="M11 140 C13 104 29 93 60 93 C91 93 107 104 109 140 Z"
            fill="#d97706"
            stroke="#05070d"
            strokeWidth="2.6"
          />
          <path d="M60 93 C91 93 107 104 109 140 L60 140 Z" fill="#92400e" fillOpacity="0.35" />
          <polygon points="46,93 60,121 74,93" fill="#f8fafc" stroke="#05070d" strokeWidth="1.2" />
          <polygon points="56,99 64,99 63,120 60,124 57,120" fill="#1e293b" />
          <polygon points="46,93 58,120 39,113" fill="#f59e0b" stroke="#05070d" strokeWidth="1.3" />
          <polygon points="74,93 62,120 81,113" fill="#b45309" stroke="#05070d" strokeWidth="1.3" />
          <circle cx="78" cy="111" r="5" fill="#0f172a" stroke="#fde68a" strokeWidth="1.2" />
          <text x="78" y="113" textAnchor="middle" fill="#fde68a" fontSize="5" fontWeight="900" fontFamily="monospace">
            HOF
          </text>
        </g>
      )}

      {wardrobe === 'EXEC_SUIT' && (
        <g data-wardrobe-layer="EXEC_SUIT">
          <path
            d="M11 140 C13 104 29 93 60 93 C91 93 107 104 109 140 Z"
            fill="#111827"
            stroke="#05070d"
            strokeWidth="2.5"
          />
          <polygon points="46,93 60,122 74,93" fill="#f8fafc" stroke="#05070d" strokeWidth="1.2" />
          {dna.isFeminine ? (
            <path
              d="M49 95 Q60 107 71 95 L66 111 L60 116 L54 111 Z"
              fill={rimColor}
              stroke="#05070d"
              strokeWidth="1"
            />
          ) : (
            <polygon
              points="56,99 64,99 63,121 60,125 57,121"
              fill={rimColor}
              stroke="#05070d"
              strokeWidth="1"
            />
          )}
          <polygon points="46,93 58,120 39,113" fill="#1f2937" stroke="#05070d" strokeWidth="1.2" />
          <polygon points="74,93 62,120 81,113" fill="#1f2937" stroke="#05070d" strokeWidth="1.2" />
        </g>
      )}

      {championships > 0 && (
        <g data-testid="avatar-championship-pin">
          <circle cx="44" cy="109" r="3.6" fill="#f59e0b" stroke="#05070d" strokeWidth="1.1" />
          <circle cx="44" cy="109" r="1.6" fill="#fef3c7" />
        </g>
      )}

      <path
        d="M49 79 L71 79 L73 97 Q60 105 47 97 Z"
        fill={dna.skinShadow}
        stroke="#05070d"
        strokeWidth="2"
      />
      <path d="M51 82 L59 82 L58 97 L50 96 Z" fill={dna.skinBase} fillOpacity="0.7" />
      <ellipse cx="36.5" cy="56" rx="4.2" ry="6.8" fill={dna.skinBase} stroke="#05070d" strokeWidth="1.8" />
      <ellipse cx="83.5" cy="56" rx="4.2" ry="6.8" fill={dna.skinShadow} stroke="#05070d" strokeWidth="1.8" />

      {wardrobe === 'MEDIA_STUDIO' && (
        <g data-wardrobe-accessory="IFB_EARPIECE">
          <circle cx="83" cy="58" r="2.1" fill="#38bdf8" stroke="#05070d" strokeWidth="0.9" />
          <path
            d="M83 60 C87 68 83 78 78 93"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="1.5"
            strokeDasharray="2.5 1.8"
          />
        </g>
      )}

      <path d={jawPath} fill={dna.skinBase} stroke="#05070d" strokeWidth="2.3" />
      <path
        d="M62 22 C75 22 83 28 83 46 L81 69 C78 80 70 86 60 88 C65 76 68 62 67 45 C66 34 64 26 62 22 Z"
        fill={dna.skinShadow}
        fillOpacity={aging.cheekShadowOpacity + 0.35}
      />
      <path
        d="M42 40 C43 32 48 27 54 26 C50 32 47 41 47 52 C44 49 42 45 42 40 Z"
        fill={dna.skinHighlight}
        fillOpacity="0.45"
      />
      <path d="M41 61 L48 66 L44 71 Z" fill={dna.skinShadow} fillOpacity={aging.cheekShadowOpacity} />
      <path d="M79 60 L71 66 L76 72 Z" fill="#05070d" fillOpacity={aging.cheekShadowOpacity * 0.65} />

      {aging.wrinkleOpacity > 0 && (
        <g
          data-aging-layer="wrinkles"
          stroke="#05070d"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity={aging.wrinkleOpacity}
          fill="none"
        >
          <path d="M47 36 Q60 34 73 36" />
          {aging.bracket === 'LEGEND_46_PLUS' && <path d="M50 32 Q60 30.5 70 32" />}
          <path d="M47 64 Q45 70 48 74" />
          <path d="M73 64 Q75 70 72 74" />
          <path d="M41 53 L43.5 54.5 M79 53 L76.5 54.5" />
        </g>
      )}

      <g stroke="#05070d" strokeLinecap="round" fill="none">
        {dna.browStyleIdx === 0 && (
          <>
            <path d="M44 45 L55 46.5" strokeWidth="2.8" />
            <path d="M65 46.5 L76 45" strokeWidth="2.8" />
          </>
        )}
        {dna.browStyleIdx === 1 && (
          <>
            <path d="M44 46 Q50 43 56 46" strokeWidth="2.6" />
            <path d="M64 46 Q70 43 76 46" strokeWidth="2.6" />
          </>
        )}
        {dna.browStyleIdx === 2 && (
          <>
            <path d="M44 44.5 L56 47" strokeWidth="3.1" />
            <path d="M64 47 L76 44.5" strokeWidth="3.1" />
          </>
        )}
        {dna.browStyleIdx === 3 && (
          <>
            <path d="M45 45.5 Q50 44 55 45.5" strokeWidth="2.1" />
            <path d="M65 45.5 Q70 44 75 45.5" strokeWidth="2.1" />
          </>
        )}
      </g>

      <g>
        <path
          d={
            dna.eyeStyleIdx % 2 === 0
              ? 'M45 51 Q50 48.5 55 51 Q50 54 45 51 Z'
              : 'M45 51.5 Q50 49.5 55 51.5 Q50 53.5 45 51.5 Z'
          }
          fill="#f8fafc"
          stroke="#05070d"
          strokeWidth="1.3"
        />
        <circle cx="50.5" cy="51.2" r="2.1" fill="#0f172a" />
        <circle cx="49.7" cy="50.5" r="0.7" fill="#ffffff" />
        <path
          d={
            dna.eyeStyleIdx % 2 === 0
              ? 'M65 51 Q70 48.5 75 51 Q70 54 65 51 Z'
              : 'M65 51.5 Q70 49.5 75 51.5 Q70 53.5 65 51.5 Z'
          }
          fill="#f8fafc"
          stroke="#05070d"
          strokeWidth="1.3"
        />
        <circle cx="69.5" cy="51.2" r="2.1" fill="#0f172a" />
        <circle cx="68.8" cy="50.5" r="0.7" fill="#ffffff" />
      </g>

      <path
        d={
          dna.noseStyleIdx === 0
            ? 'M60 49 L62 61 L56.5 63'
            : dna.noseStyleIdx === 1
            ? 'M59.5 49 L63 62 L57 63.5'
            : dna.noseStyleIdx === 2
            ? 'M60 50 L61.5 61.5 Q58 64 56 62'
            : 'M60 49 L62.5 60.5 L57 62.5'
        }
        fill="none"
        stroke="#05070d"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {aging.beardStyle === 'STUBBLE' && (
        <path
          data-aging-layer="stubble"
          d="M42 66 C44 79 51 86 60 87 C69 86 76 79 78 66 C75 74 68 80 60 80 C52 80 45 74 42 66 Z"
          fill={aging.beardColor}
          fillOpacity="0.34"
        />
      )}
      {aging.beardStyle === 'GOATEE' && (
        <path
          data-aging-layer="goatee"
          d="M52 69 Q60 66 68 69 L67 84 Q60 89 53 84 Z"
          fill={aging.beardColor}
          stroke="#05070d"
          strokeWidth="1.3"
        />
      )}
      {aging.beardStyle === 'FULL_BEARD' && (
        <path
          data-aging-layer="full-beard"
          d="M39 59 C40 77 48 88 60 89 C72 88 80 77 81 59 L77 65 C75 74 69 78 60 78 C51 78 45 74 43 65 Z"
          fill={aging.beardColor}
          stroke="#05070d"
          strokeWidth="1.6"
        />
      )}
      {aging.beardStyle === 'MUSTACHE' && (
        <path
          data-aging-layer="mustache"
          d="M50 69 Q60 65 70 69 Q65 72 60 70.5 Q55 72 50 69 Z"
          fill={aging.beardColor}
          stroke="#05070d"
          strokeWidth="1.1"
        />
      )}

      <path
        d={
          moodOrStatus === 'FURIOUS'
            ? 'M52 75 Q60 71.5 68 75'
            : moodOrStatus === 'HAPPY' || moodOrStatus === 'ELITE' || dna.mouthStyleIdx === 2
            ? 'M52 72.5 Q60 76.5 68 72.5'
            : 'M53 73.5 L67 73'
        }
        fill="none"
        stroke={aging.beardStyle === 'FULL_BEARD' ? '#e2e8f0' : '#05070d'}
        strokeOpacity={aging.beardStyle === 'FULL_BEARD' ? 0.8 : 0.95}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {aging.showGlasses && (
        <g data-aging-layer="glasses" stroke="#0f172a" strokeWidth="1.8" fill="#38bdf8" fillOpacity="0.14">
          <rect x="42.5" y="46.5" width="14.5" height="9.5" rx="2.2" />
          <rect x="63" y="46.5" width="14.5" height="9.5" rx="2.2" />
          <line x1="57" y1="50.5" x2="63" y2="50.5" strokeWidth="1.6" />
          <line x1="38" y1="50" x2="42.5" y2="50.5" strokeWidth="1.4" />
          <line x1="77.5" y1="50.5" x2="82" y2="50" strokeWidth="1.4" />
        </g>
      )}

      {wardrobe === 'DRAFT_CAP' ? (
        <g data-headwear-layer="DRAFT_CAP">
          <path d="M36 42 L39 48 L39 36 Z" fill={aging.hairColor} />
          <path d="M84 42 L81 48 L81 36 Z" fill={aging.hairColor} />
          <path
            d="M34 38 C35 17 47 12 60 12 C73 12 85 17 86 38 Z"
            fill={teamColor}
            stroke="#05070d"
            strokeWidth="2.3"
          />
          <path d="M47 14 C46 22 45 29 45 36" stroke="#05070d" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
          <path d="M73 14 C74 22 75 29 75 36" stroke="#05070d" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
          <rect x="49" y="19" width="22" height="11" rx="2.5" fill="#060911" stroke={secColor} strokeWidth="1.3" />
          <text
            x="60"
            y="27"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="7.2"
            fontFamily="monospace"
            fontWeight="900"
          >
            {teamAbbr.slice(0, 3).toUpperCase()}
          </text>
          <path d="M31 39 Q60 31 89 39 Q60 43 31 39 Z" fill={secColor} stroke="#05070d" strokeWidth="2" />
        </g>
      ) : (
        <g data-hair-layer={aging.recedingHairline ? 'receding' : `family-${dna.hairStyleFamily}`}>
          {dna.isFeminine ? (
            <path
              d="M33 48 C33 22 45 14 60 14 C75 14 87 22 87 48 C82 34 73 27 60 27 C47 27 38 34 33 48 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="2"
            />
          ) : aging.recedingHairline ? (
            <path
              d="M36 47 C36 33 41 26 46 27 C49 20 55 18 60 18 C65 18 71 20 74 27 C79 26 84 33 84 47 C81 39 77 35 73 34 C69 27 51 27 47 34 C43 35 39 39 36 47 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="1.9"
            />
          ) : dna.hairStyleFamily === 1 && aging.bracket === 'YOUTH_21_26' ? (
            <path
              d="M47 31 L50 12 L60 9 L70 12 L73 31 C65 27 55 27 47 31 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="2"
            />
          ) : dna.hairStyleFamily === 0 ? (
            <path
              d="M37 42 C37 22 46 15 60 15 C74 15 83 22 83 42 L80 34 C72 28 48 28 40 34 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="2"
            />
          ) : dna.hairStyleFamily === 2 ? (
            <path
              d="M35 44 C35 20 46 13 60 13 C74 13 85 20 85 44 C79 31 70 28 60 28 C50 28 41 31 35 44 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="2"
            />
          ) : (
            <path
              d="M36 46 C36 22 46 15 61 15 C75 15 84 22 84 45 C77 33 67 29 53 31 C45 32 40 37 36 46 Z"
              fill={aging.hairColor}
              stroke="#05070d"
              strokeWidth="2"
            />
          )}

          {aging.templeGrayOpacity > 0 && (
            <g data-aging-layer="temple-gray" opacity={aging.templeGrayOpacity}>
              <path d="M36 40 L41 35 L40 46 Z" fill="#cbd5e1" />
              <path d="M84 40 L79 35 L80 46 Z" fill="#cbd5e1" />
            </g>
          )}
        </g>
      )}

      {hasCoachHeadset && (
        <g data-testid="avatar-coach-headset">
          <path d="M33 52 C33 20 46 12 60 12 C74 12 87 20 87 52" fill="none" stroke="#0f172a" strokeWidth="4.2" />
          <path d="M33 52 C33 20 46 12 60 12 C74 12 87 20 87 52" fill="none" stroke={rimColor} strokeWidth="1.3" />
          <rect x="29" y="46" width="8.5" height="17" rx="3.5" fill="#0f172a" stroke={rimColor} strokeWidth="1.4" />
          <rect x="82.5" y="46" width="8.5" height="17" rx="3.5" fill="#0f172a" stroke={rimColor} strokeWidth="1.4" />
          <path d="M34 61 Q42 74 56 74" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="57" cy="74" rx="3.4" ry="2.2" fill="#020617" stroke={rimColor} strokeWidth="1" />
        </g>
      )}

      {showStamp && (
        <g>
          <rect x="0" y="124" width="120" height="16" fill="#03050a" fillOpacity="0.9" />
          <text
            x="60"
            y="135"
            textAnchor="middle"
            fill={rimColor}
            fontSize="8.8"
            fontFamily="monospace"
            fontWeight="800"
            letterSpacing="0.7"
          >
            {teamAbbr.slice(0, 4).toUpperCase()} ·{' '}
            {wardrobe === 'DRAFT_CAP'
              ? 'DRAFT DAY'
              : wardrobe === 'HOF_GOLD_JACKET'
              ? 'HALL OF FAME'
              : avatarCategory === 'PLAYER'
              ? `NO. ${derivedNumber}`
              : roleLabel.slice(0, 12).toUpperCase()}
          </text>
        </g>
      )}
    </svg>
  );
};

export const ComicNoirAvatar: React.FC<ComicNoirAvatarProps> = ({
  personId,
  dnaSeed,
  name,
  gender,
  roleLabel,
  entityType,
  avatarCategory,
  age,
  teamId,
  teamColor = '#10b981',
  secondaryColor,
  accentColor = '#f59e0b',
  jerseyNumber,
  isCaptain = false,
  captainStars = 1,
  championships = 0,
  archetypeLabel = '',
  moodOrStatus = 'NEUTRAL',
  wardrobeMode = 'AUTO',
  isRetired = false,
  isHallOfFame = false,
  size = 'md',
  teamAbbr = 'NFU',
  hideBottomStamp = false,
  className = '',
}) => {
  const resolvedCategory: ComicNoirRoleCategory =
    avatarCategory ||
    (entityType === 'PLAYER' ||
    entityType === 'RIVAL_PLAYER' ||
    wardrobeMode === 'DRAFT_CAP' ||
    wardrobeMode === 'JERSEY'
      ? 'PLAYER'
      : 'CSUITE_EXECUTIVE');
  const seedKey = normalizeDnaSeedKey(personId, name, dnaSeed);
  const dna = deriveComicNoirFaceDna(seedKey, name, gender);
  const effectiveAge =
    typeof age === 'number' && Number.isFinite(age)
      ? age
      : inferDefaultAgeForRole(resolvedCategory, entityType, roleLabel, dna.seedNum);
  const aging = resolveComicNoirAgingProfile(effectiveAge, dna, resolvedCategory);
  const wardrobe = resolveWardrobeMode(wardrobeMode, resolvedCategory, entityType, roleLabel);

  const resolvedPortrait = resolvePortraitAssetForPerson({
    personKey: seedKey,
    name,
    gender,
    age: aging.effectiveAge,
    roleCategory: resolvedCategory,
    entityType,
    roleLabel,
    wardrobeMode: wardrobe,
    isRetired,
    isHallOfFame: isHallOfFame || wardrobe === 'HOF_GOLD_JACKET',
  });

  const portraitStage: PortraitStage = resolvedPortrait.stage;
  const portraitUrl = resolvedPortrait.url;
  const portraitFamilyId = resolvedPortrait.familyId;
  const portraitMirrored = resolvedPortrait.mirrored;
  const resolvedGender = resolvedPortrait.gender;

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [portraitUrl]);

  const useWebpPortrait = Boolean(portraitUrl && !imgFailed);
  const hasCoachHeadset = resolvedCategory === 'COACH' || wardrobe === 'COACH_HEADSET';
  const derivedNumber = jerseyNumber ?? ((dna.seedNum % 89) + 1);
  const uid = `cn_${dna.dnaHash}_${aging.effectiveAge}_${wardrobe}_${size}`;
  const secColor = secondaryColor || accentColor || '#f59e0b';

  const dims =
    size === 'xs'
      ? 'w-9 h-9'
      : size === 'sm'
      ? 'w-12 h-14'
      : size === 'lg'
      ? 'w-24 h-28'
      : size === 'xl'
      ? 'w-28 h-32'
      : 'w-16 h-20';

  const rimColor =
    wardrobe === 'HOF_GOLD_JACKET'
      ? '#f59e0b'
      : moodOrStatus === 'FURIOUS'
      ? '#f43f5e'
      : moodOrStatus === 'TENSE'
      ? '#f59e0b'
      : moodOrStatus === 'ELITE'
      ? '#38bdf8'
      : teamColor;

  const showStamp = !hideBottomStamp && size !== 'xs';
  const cornerBadge = resolveCornerBadge(
    wardrobe,
    resolvedCategory,
    entityType,
    roleLabel,
    size,
    derivedNumber
  );

  const bottomStampText =
    wardrobe === 'DRAFT_CAP'
      ? `${teamAbbr.slice(0, 4).toUpperCase()} · DRAFT`
      : wardrobe === 'HOF_GOLD_JACKET'
      ? `${teamAbbr.slice(0, 4).toUpperCase()} · HOF`
      : resolvedCategory === 'PLAYER'
      ? `${teamAbbr.slice(0, 4).toUpperCase()} · #${derivedNumber}`
      : `${teamAbbr.slice(0, 4).toUpperCase()} · ${roleLabel.slice(0, 8).toUpperCase()}`;

  const isNeutralCivicNpc =
    entityType === 'COUNCIL_MAYOR' ||
    entityType === 'COMMISSIONER' ||
    entityType === 'MEDIA_PERSONALITY' ||
    entityType === 'SUPER_AGENT' ||
    entityType === 'AGENT' ||
    resolvedCategory === 'MAYOR_POLITICIAN';

  const avatarBackdropGradient = isNeutralCivicNpc
    ? 'linear-gradient(145deg, rgba(245,158,11,0.34) 0%, rgba(51,65,85,0.46) 54%, #070b14 100%)'
    : `linear-gradient(145deg, ${teamColor}48 0%, ${secColor}26 50%, #070b14 100%)`;

  return (
    <div
      data-testid={`noir-portrait-${resolvedCategory.toLowerCase()}`}
      data-avatar-engine="comic-noir-v2"
      data-avatar-role={resolvedCategory}
      data-avatar-name={name}
      data-avatar-gender={resolvedGender}
      data-avatar-dna={dna.dnaHash}
      data-avatar-age={aging.effectiveAge}
      data-avatar-age-bracket={aging.bracket}
      data-avatar-wardrobe={wardrobe}
      data-has-coach-headset={hasCoachHeadset ? 'true' : 'false'}
      data-avatar-headset={hasCoachHeadset ? 'true' : 'false'}
      data-championship-pin={championships > 0 ? 'true' : 'false'}
      data-portrait-mode={useWebpPortrait ? 'webp-pack' : 'svg-fallback'}
      data-portrait-family={portraitFamilyId}
      data-portrait-stage={portraitStage}
      data-portrait-mirrored={portraitMirrored ? 'true' : 'false'}
      data-team-id={teamId || undefined}
      style={{
        background: avatarBackdropGradient,
        borderColor: isNeutralCivicNpc ? 'rgba(245,158,11,0.45)' : `${teamColor}66`,
      }}
      className={`relative ${dims} rounded-xl overflow-hidden border shadow-lg shrink-0 select-none ${className}`}
      title={`${name} · ${roleLabel} · Age ${aging.effectiveAge}${archetypeLabel ? ` (${archetypeLabel})` : ''}`}
    >
      {useWebpPortrait && portraitUrl ? (
        <>
          {/* Curated Comic-Noir WebP Portrait (object-cover object-top, optional deterministic mirror) */}
          <img
            src={portraitUrl}
            alt={`${name} Comic-Noir Portrait (Age ${aging.effectiveAge})`}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover object-top block ${
              portraitMirrored ? '-scale-x-100' : ''
            }`}
          />

          {/* Non-mirrored Comic-Noir Panel Frame, Team-Color Rim-Light, Vignette & Championship Pin Overlay */}
          <svg
            viewBox="0 0 120 140"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none block"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`${uid}_vignette`} cx="50%" cy="42%" r="68%">
                <stop offset="52%" stopColor="#04070e" stopOpacity="0" />
                <stop offset="86%" stopColor="#04070e" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#02040a" stopOpacity="0.72" />
              </radialGradient>
              <linearGradient id={`${uid}_rim_left`} x1="0%" y1="15%" x2="36%" y2="55%">
                <stop offset="0%" stopColor={rimColor} stopOpacity="0.52" />
                <stop offset="55%" stopColor={rimColor} stopOpacity="0.1" />
                <stop offset="100%" stopColor={rimColor} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}_rim_right`} x1="100%" y1="15%" x2="64%" y2="55%">
                <stop offset="0%" stopColor={secColor} stopOpacity="0.44" />
                <stop offset="55%" stopColor={secColor} stopOpacity="0.08" />
                <stop offset="100%" stopColor={secColor} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}_frame_stroke`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={rimColor} stopOpacity="0.92" />
                <stop offset="50%" stopColor={secColor} stopOpacity="0.68" />
                <stop offset="100%" stopColor={rimColor} stopOpacity="0.88" />
              </linearGradient>
            </defs>

            {/* Subtle Corner Vignette */}
            <rect width="120" height="140" fill={`url(#${uid}_vignette)`} />

            {/* Dynamic Team-Color Rim-Lighting */}
            <rect width="120" height="140" fill={`url(#${uid}_rim_left)`} />
            <rect width="120" height="140" fill={`url(#${uid}_rim_right)`} />

            {/* Gritty Double-Inked Comic Panel Border */}
            <rect
              x="1.5"
              y="1.5"
              width="117"
              height="137"
              rx="8"
              fill="none"
              stroke="#05070d"
              strokeWidth="3"
            />
            <rect
              x="3"
              y="3"
              width="114"
              height="134"
              rx="6.5"
              fill="none"
              stroke={`url(#${uid}_frame_stroke)`}
              strokeWidth="1.6"
            />

            {/* Comic Corner Ink Accents */}
            <path
              d="M7 15 L7 7 L15 7 M105 7 L113 7 L113 15 M7 125 L7 133 L15 133 M105 133 L113 133 L113 125"
              fill="none"
              stroke={rimColor}
              strokeWidth="1.5"
              strokeOpacity="0.85"
              strokeLinecap="square"
            />

            {/* Subtle Gold Gridiron Bowl Championship Pin (non-mirrored) */}
            {championships > 0 && size !== 'xs' && (
              <g data-testid="avatar-championship-pin">
                <circle
                  cx="104"
                  cy={showStamp ? '110' : '124'}
                  r="6.2"
                  fill="#060911"
                  fillOpacity="0.88"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                <polygon
                  points={
                    showStamp
                      ? '104,105.8 105.4,108.6 108.5,109 106.2,111.1 106.8,114.2 104,112.7 101.2,114.2 101.8,111.1 99.5,109 102.6,108.6'
                      : '104,119.8 105.4,122.6 108.5,123 106.2,125.1 106.8,128.2 104,126.7 101.2,128.2 101.8,125.1 99.5,123 102.6,122.6'
                  }
                  fill="#fbbf24"
                />
              </g>
            )}
          </svg>

          {/* Non-Mirrored Corner Badge Overlay */}
          {cornerBadge && (
            <div
              data-testid="avatar-corner-badge"
              className={`pointer-events-none absolute top-1 left-1 z-10 max-w-[calc(100%-0.5rem)] truncate rounded border font-mono font-black uppercase leading-none shadow-sm ${
                size === 'sm'
                  ? 'px-1 py-[1.5px] text-[7px] tracking-tight'
                  : 'px-1.5 py-[2px] text-[8px] tracking-wider'
              } ${BADGE_TONE_CLASSES[cornerBadge.tone]}`}
            >
              {cornerBadge.text}
            </div>
          )}

          {/* Captain Patch Badge (non-mirrored, active players only) */}
          {isCaptain && resolvedCategory === 'PLAYER' && size !== 'xs' && size !== 'sm' && (
            <div
              data-testid="avatar-captain-badge"
              className="pointer-events-none absolute top-1 right-1 z-10 flex items-center justify-center rounded border border-amber-400/90 bg-slate-950/90 px-1 py-[1px] font-mono text-[8px] font-black leading-none text-amber-300 shadow"
              title={`Team Captain${captainStars > 1 ? ` (${captainStars}★)` : ''}`}
            >
              C
            </div>
          )}

          {/* Compact Non-Mirrored Bottom Stamp */}
          {showStamp && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 border-t border-white/10 bg-[#03060d]/85 px-1 py-[2px] text-center backdrop-blur-[1px]">
              <span
                className={`block truncate font-mono font-extrabold uppercase leading-none tracking-wider text-slate-100 ${
                  size === 'sm' ? 'text-[7px]' : 'text-[8px]'
                }`}
              >
                {bottomStampText}
              </span>
            </div>
          )}
        </>
      ) : (
        <ProceduralComicNoirFallbackSvg
          uid={uid}
          name={name}
          roleLabel={roleLabel}
          avatarCategory={resolvedCategory}
          dna={dna}
          aging={aging}
          wardrobe={wardrobe}
          teamColor={teamColor}
          secColor={secColor}
          rimColor={rimColor}
          derivedNumber={derivedNumber}
          isCaptain={isCaptain}
          captainStars={captainStars}
          championships={championships}
          hasCoachHeadset={hasCoachHeadset}
          moodOrStatus={moodOrStatus}
          teamAbbr={teamAbbr}
          showStamp={showStamp}
        />
      )}
    </div>
  );
};

// ============================================================================
// DRAFT DAY VS. NOW / HALL OF FAME PORTRAIT COMPARISON CARD
// Renders the exact same portrait family_XX & mirror orientation at Rookie
// stage (Draft Day) side-by-side against their Prime or Exec/HOF stage.
// ============================================================================

export interface DraftDayVsNowComparisonCardProps {
  personId?: string;
  name: string;
  pos: string;
  draftAge?: number;
  currentAge: number;
  teamId?: string;
  teamColor: string;
  secondaryColor?: string;
  teamAbbr: string;
  jerseyNumber?: number;
  championships?: number;
  mode?: 'ACTIVE' | 'HALL_OF_FAME';
  isRetired?: boolean;
  rightLabel?: string;
  subtitle?: string;
  className?: string;
}

export const DraftDayVsNowComparisonCard: React.FC<DraftDayVsNowComparisonCardProps> = ({
  personId,
  name,
  pos,
  draftAge = 21,
  currentAge,
  teamId,
  teamColor,
  secondaryColor = '#f59e0b',
  teamAbbr,
  jerseyNumber,
  championships = 0,
  mode = 'ACTIVE',
  isRetired = false,
  rightLabel,
  subtitle,
  className = '',
}) => {
  const safeDraftAge = Math.max(20, Math.min(23, draftAge));
  const safeCurrentAge = Math.max(safeDraftAge, currentAge);
  const yearsDelta = Math.max(0, safeCurrentAge - safeDraftAge);

  const rightStageLabel =
    mode === 'HALL_OF_FAME'
      ? 'HOF Legend'
      : isRetired || safeCurrentAge >= 38
      ? 'Veteran Legend'
      : safeCurrentAge >= 27
      ? 'Prime Veteran'
      : 'Rising Star';

  return (
    <div
      data-testid="draft-day-vs-now-comparison-card"
      className={`rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 space-y-2 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
          {mode === 'HALL_OF_FAME' ? 'Draft Day vs. Hall of Fame' : 'Draft Day vs. Now'}
        </span>
        <span className="text-[10px] font-mono text-slate-400">
          {subtitle || (yearsDelta > 0 ? `+${yearsDelta} Yrs Evolution` : 'Rookie Year')}
        </span>
      </div>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <div className="flex flex-col items-center gap-1" data-testid="comparison-portrait-draft-day">
          <ComicNoirAvatar
            personId={personId}
            name={name}
            roleLabel={`${pos} Draft Prospect`}
            entityType="PLAYER"
            avatarCategory="PLAYER"
            age={safeDraftAge}
            wardrobeMode="DRAFT_CAP"
            teamId={teamId}
            teamColor={teamColor}
            secondaryColor={secondaryColor}
            teamAbbr={teamAbbr}
            jerseyNumber={jerseyNumber}
            size="sm"
          />
          <span className="text-[9px] font-mono font-bold text-slate-300">
            Draft Day · Age {safeDraftAge}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center text-center px-1">
          <span className="text-xs font-mono font-black text-amber-400">→</span>
          <span className="text-[9px] font-mono text-slate-400 leading-tight">
            {mode === 'HALL_OF_FAME'
              ? 'Gold Jacket'
              : championships > 0
              ? `${championships}× Champ`
              : rightStageLabel}
          </span>
        </div>

        <div className="flex flex-col items-center gap-1" data-testid="comparison-portrait-current">
          <ComicNoirAvatar
            personId={personId}
            name={name}
            roleLabel={mode === 'HALL_OF_FAME' ? 'Hall of Fame' : `${pos}`}
            entityType="PLAYER"
            avatarCategory="PLAYER"
            age={safeCurrentAge}
            wardrobeMode={mode === 'HALL_OF_FAME' ? 'HOF_GOLD_JACKET' : 'JERSEY'}
            isRetired={isRetired}
            isHallOfFame={mode === 'HALL_OF_FAME'}
            teamId={teamId}
            teamColor={teamColor}
            secondaryColor={secondaryColor}
            teamAbbr={teamAbbr}
            jerseyNumber={jerseyNumber}
            championships={championships}
            size="sm"
          />
          <span className="text-[9px] font-mono font-bold text-emerald-300">
            {rightLabel || (mode === 'HALL_OF_FAME' ? `HOF · Age ${safeCurrentAge}` : `Now · Age ${safeCurrentAge}`)}
          </span>
        </div>
      </div>
    </div>
  );
};
