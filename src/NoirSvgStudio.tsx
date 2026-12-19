import React, { useEffect, useState } from 'react';
import {
  Building2,
  Crown,
  Layers,
  Shield,
  Sparkles,
  Tag,
  Trophy,
} from 'lucide-react';
import {
  LeagueState,
  Player,
  RpgNpcEntityType,
} from './types';
import { useBrandAssets } from './brandAssetsStore';
import { extractDisplaySurname } from './engine';
import {
  ComicNoirAvatar,
  DraftDayVsNowComparisonCard,
  deriveComicNoirFaceDna,
  resolveComicNoirAgingProfile,
  type ComicNoirWardrobeMode,
} from './ComicNoirAvatar';
import {
  ACTIVE_PORTRAIT_FAMILY_IDS,
  PORTRAIT_PACK_MANIFEST,
  resolvePortraitFamilyForPerson,
  resolvePortraitStageForPerson,
  type PortraitStage,
} from './portraitPackManifest';

export {
  ComicNoirAvatar,
  DraftDayVsNowComparisonCard,
  deriveComicNoirFaceDna,
  resolveComicNoirAgingProfile,
  ACTIVE_PORTRAIT_FAMILY_IDS,
  PORTRAIT_PACK_MANIFEST,
  resolvePortraitFamilyForPerson,
  resolvePortraitStageForPerson,
  type ComicNoirWardrobeMode,
  type PortraitStage,
};

// ============================================================================
// 1. PROCEDURAL TEAM HERALDRY CREST & LOGO GENERATOR (32 TEAMS + 24 MARKETS)
// ============================================================================

export type HeraldryMotif =
  | 'CROWN'
  | 'RAPTOR'
  | 'TRIDENT'
  | 'BULL_STALLION'
  | 'GATEWAY_STALLION'
  | 'NAVAL_ANCHOR'
  | 'PYRAMID_CROWN'
  | 'PINE_AXE'
  | 'LIGHTNING'
  | 'FORGE_SHIELD'
  | 'STAR'
  | 'NORTH_LEAF'
  | 'AZTEC_SUN'
  | 'APEX_PREDATOR'
  | 'TITAN_HELM'
  | 'LIBERTY_TORCH'
  | 'FORGE_ANVIL'
  | 'ALPINE_PEAK'
  | 'MUSKETEER_STAR';

export function resolveTeamHeraldryMotif(abbrOrId: string, name = ''): HeraldryMotif {
  const key = `${abbrOrId}_${name}`.toUpperCase();
  if (key.includes('STL') || key.includes('ST. LOUIS') || key.includes('STALLION')) {
    return 'GATEWAY_STALLION';
  }
  if (key.includes('SDA') || key.includes('ARMADA') || key.includes('NFK') || key.includes('ADMIRAL')) {
    return 'NAVAL_ANCHOR';
  }
  if (key.includes('MEM') || key.includes('PHARAOH')) {
    return 'PYRAMID_CROWN';
  }
  if (key.includes('POR') || key.includes('LUMBERJACK')) {
    return 'PINE_AXE';
  }
  if (
    key.includes('NJT') ||
    key.includes('TITAN') ||
    key.includes('SENTINEL') ||
    key.includes('WAS') ||
    key.includes('OAK') ||
    key.includes('INVADER')
  ) {
    return 'TITAN_HELM';
  }
  if (key.includes('PHI') || key.includes('LIBERTY')) {
    return 'LIBERTY_TORCH';
  }
  if (
    key.includes('CHI') ||
    key.includes('FORGE') ||
    key.includes('PIT') ||
    key.includes('FOUNDRY') ||
    key.includes('CLE') ||
    key.includes('RUST') ||
    key.includes('BHM') ||
    key.includes('IRONMEN') ||
    key.includes('OKC') ||
    key.includes('ROUGHNECK') ||
    key.includes('SAC') ||
    key.includes('MINER')
  ) {
    return 'FORGE_ANVIL';
  }
  if (
    key.includes('DEN') ||
    key.includes('APEX') ||
    key.includes('CASCADE') ||
    key.includes('SLC') ||
    key.includes('PIONEER')
  ) {
    return 'ALPINE_PEAK';
  }
  if (key.includes('BOS') || key.includes('MINUTEMEN') || key.includes('EDM') || key.includes('AURORA')) {
    return 'MUSKETEER_STAR';
  }
  if (
    key.includes('LDN') ||
    key.includes('LON') ||
    key.includes('MONARCH') ||
    key.includes('ROYAL') ||
    key.includes('MTL') ||
    key.includes('RDU') ||
    key.includes('BARON') ||
    key.includes('MUN') ||
    key.includes('EMP') ||
    key.includes('NYE') ||
    key.includes('KCA') ||
    key.includes('KNG')
  ) {
    return 'CROWN';
  }
  if (
    key.includes('MEX') ||
    key.includes('AZT') ||
    key.includes('PHX') ||
    key.includes('SOL') ||
    key.includes('ORL') ||
    key.includes('APOLLO') ||
    key.includes('SCORPION')
  ) {
    return 'AZTEC_SUN';
  }
  if (
    key.includes('TOR') ||
    key.includes('NORTH') ||
    key.includes('HUSK')
  ) {
    return 'NORTH_LEAF';
  }
  if (
    key.includes('SD') ||
    key.includes('SEA') ||
    key.includes('MIA') ||
    key.includes('SHARK') ||
    key.includes('TPA') ||
    key.includes('CORSAIR') ||
    key.includes('HNL') ||
    key.includes('ISLANDER') ||
    key.includes('VAN') ||
    key.includes('ORCA')
  ) {
    return 'TRIDENT';
  }
  if (
    key.includes('DAL') ||
    key.includes('HOU') ||
    key.includes('AUS') ||
    key.includes('SAT') ||
    key.includes('SAN') ||
    key.includes('RANGER') ||
    key.includes('LAR') ||
    key.includes('STAR') ||
    key.includes('OUTLAW') ||
    key.includes('NSH')
  ) {
    return 'STAR';
  }
  if (
    key.includes('BUF') ||
    key.includes('STAMPEDE') ||
    key.includes('IND') ||
    key.includes('LOU') ||
    key.includes('THOROUGHBRED') ||
    key.includes('CGY') ||
    key.includes('WRANGLER')
  ) {
    return 'BULL_STALLION';
  }
  if (
    key.includes('LAC') ||
    key.includes('BOLT') ||
    key.includes('VOLT') ||
    key.includes('SJC') ||
    key.includes('OMA') ||
    key.includes('EXPRESS')
  ) {
    return 'LIGHTNING';
  }
  if (
    key.includes('ATL') ||
    key.includes('PHOENIX') ||
    key.includes('BAL') ||
    key.includes('IRONBIRD') ||
    key.includes('ARI') ||
    key.includes('HAW') ||
    key.includes('FAL') ||
    key.includes('CLB') ||
    key.includes('AVIATOR')
  ) {
    return 'RAPTOR';
  }
  if (
    key.includes('DET') ||
    key.includes('CIN') ||
    key.includes('JAX') ||
    key.includes('CAR') ||
    key.includes('PROWLER') ||
    key.includes('GATOR') ||
    key.includes('WOLF') ||
    key.includes('LION') ||
    key.includes('PAN')
  ) {
    return 'APEX_PREDATOR';
  }
  return 'FORGE_SHIELD';
}

function resolveMetallicSecondaryColor(abbr: string, fallback: string): string {
  const code = abbr.toUpperCase();
  const palette: Record<string, string> = {
    STL: '#fbbf24',
    SDA: '#38bdf8',
    OAK: '#cbd5e1',
    SAT: '#fdba74',
    ORL: '#fef08a',
    AUS: '#f59e0b',
    SLC: '#7dd3fc',
    OKC: '#fca5a5',
    POR: '#86efac',
    CLB: '#e2e8f0',
    RDU: '#93c5fd',
    SAC: '#fde047',
    BHM: '#f97316',
    MEM: '#fbbf24',
    LOU: '#fde68a',
    NFK: '#5eead4',
    OMA: '#fde047',
    HNL: '#67e8f9',
    TOR: '#e2e8f0',
    MTL: '#93c5fd',
    VAN: '#34d399',
    CGY: '#fcd34d',
    EDM: '#6ee7b7',
    MEX: '#fbbf24',
  };
  return palette[code] || fallback;
}

export const TeamHeraldryCrestSvg: React.FC<{
  abbr: string;
  teamName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: number;
  className?: string;
}> = ({
  abbr,
  teamName = '',
  primaryColor = '#10b981',
  secondaryColor,
  size = 44,
  className = '',
}) => {
  const motif = resolveTeamHeraldryMotif(abbr, teamName);
  const resolvedSecondary = secondaryColor || resolveMetallicSecondaryColor(abbr, '#f59e0b');
  const reactId = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const uid = `crest_${abbr.replace(/[^a-zA-Z0-9]/g, '')}_${reactId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      data-testid={`team-crest-svg-${abbr.slice(0, 4).toUpperCase()}`}
      data-crest-abbr={abbr.slice(0, 4).toUpperCase()}
      className={`shrink-0 select-none ${className}`}
      aria-label={`${abbr} Heraldry Crest`}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} />
          <stop offset="60%" stopColor="#090d16" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
        <linearGradient id={`${uid}_rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
          <stop offset="50%" stopColor={primaryColor} stopOpacity="0.95" />
          <stop offset="100%" stopColor={resolvedSecondary} stopOpacity="0.92" />
        </linearGradient>
        <pattern
          id={`${uid}_dots`}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1.5" cy="1.5" r="0.8" fill="#ffffff" fillOpacity="0.14" />
        </pattern>
      </defs>

      {/* Outer Heraldic Shield */}
      <path
        d="M40 3 L72 13 L72 41 C72 58 58 71 40 77 C22 71 8 58 8 41 L8 13 Z"
        fill={`url(#${uid}_bg)`}
        stroke={`url(#${uid}_rim)`}
        strokeWidth="3"
      />
      {/* Inner Metallic Crest Bezel */}
      <path
        d="M40 8 L67 17 L67 41 C67 55 55 66 40 72 C25 66 13 55 13 41 L13 17 Z"
        fill={`url(#${uid}_dots)`}
        stroke="#e2e8f0"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* Diagonal Noir Slash Shadow */}
      <path
        d="M40 8 L67 17 L67 41 C67 55 55 66 40 72 Z"
        fill="#000000"
        fillOpacity="0.28"
      />

      {/* Motif Emblem Vector */}
      {motif === 'CROWN' && (
        <path
          d="M21 44 L25 25 L34 34 L40 21 L46 34 L55 25 L59 44 Z"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
      {motif === 'STAR' && (
        <polygon
          points="40,18 45,31 59,31 48,39 52,52 40,44 28,52 32,39 21,31 35,31"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
      {motif === 'LIGHTNING' && (
        <polygon
          points="44,16 26,38 38,38 33,56 54,32 42,32"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
      {motif === 'TRIDENT' && (
        <path
          d="M27 22 L27 35 C27 41 33 43 40 43 C47 43 53 41 53 35 L53 22 M40 18 L40 54"
          fill="none"
          stroke={resolvedSecondary}
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {motif === 'NAVAL_ANCHOR' && (
        <g>
          <circle cx="40" cy="21" r="4.5" fill="none" stroke={resolvedSecondary} strokeWidth="2.8" />
          <path
            d="M40 25.5 L40 48 M30 30 L50 30 M24 38 C24 46 31 50 40 50 C49 50 56 46 56 38"
            fill="none"
            stroke={resolvedSecondary}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <polygon points="24,35 20,41 28,41" fill="#ffffff" />
          <polygon points="56,35 52,41 60,41" fill="#ffffff" />
        </g>
      )}
      {motif === 'GATEWAY_STALLION' && (
        <g>
          <path
            d="M20 48 C22 20 31 15 40 15 C49 15 58 20 60 48"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M31 46 C31 36 35 28 43 24 L49 27 L46 31 L50 35 L43 37 L42 46 Z"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
        </g>
      )}
      {motif === 'PYRAMID_CROWN' && (
        <g>
          <polygon
            points="40,17 60,48 20,48"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <polygon points="40,17 60,48 40,48" fill="#090d16" fillOpacity="0.28" />
          <circle cx="40" cy="34" r="4" fill="#090d16" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      )}
      {motif === 'PINE_AXE' && (
        <g>
          <polygon
            points="40,15 53,30 46,30 56,43 24,43 34,30 27,30"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.4"
          />
          <rect x="37.5" y="43" width="5" height="7" fill="#e2e8f0" />
        </g>
      )}
      {motif === 'RAPTOR' && (
        <path
          d="M19 36 C27 23 39 21 59 24 C51 31 53 37 61 40 C47 41 42 46 36 52 C34 44 27 41 19 36 Z"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
      {motif === 'BULL_STALLION' && (
        <path
          d="M20 23 C22 33 28 36 33 36 L47 36 C52 36 58 33 60 23 C62 36 54 44 47 48 L40 54 L33 48 C26 44 18 36 20 23 Z"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
      {motif === 'AZTEC_SUN' && (
        <g>
          <polygon
            points="40,16 44,24 53,20 50,29 59,34 50,39 53,48 44,44 40,52 36,44 27,48 30,39 21,34 30,29 27,20 36,24"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.3"
          />
          <circle cx="40" cy="34" r="6" fill="#090d16" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      )}
      {motif === 'NORTH_LEAF' && (
        <path
          d="M40 17 L45 27 L55 25 L49 35 L57 41 L43 43 L43 53 L37 53 L37 43 L23 41 L31 35 L25 25 L35 27 Z"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.4"
        />
      )}
      {motif === 'APEX_PREDATOR' && (
        <path
          d="M24 27 L31 20 L36 27 L44 27 L49 20 L56 27 L54 43 L40 52 L26 43 Z"
          fill={resolvedSecondary}
          stroke="#ffffff"
          strokeWidth="1.6"
        />
      )}
      {motif === 'TITAN_HELM' && (
        <g>
          {/* Spartan / Titan Plumed War Helm */}
          <path
            d="M40 13 C33 13 27 17 25 22 L55 22 C53 17 47 13 40 13 Z"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          <path
            d="M26 24 L54 24 L52 43 L44 49 L44 37 L40 34 L36 37 L36 49 L28 43 Z"
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.4"
          />
          <path d="M31 29 L38 31 L31 33 Z M49 29 L42 31 L49 33 Z" fill="#090d16" />
        </g>
      )}
      {motif === 'LIBERTY_TORCH' && (
        <g>
          {/* Liberty Flame & Torch */}
          <path
            d="M40 13 C46 19 49 25 45 31 C42 28 40 25 40 22 C37 25 36 28 35 31 C31 25 34 19 40 13 Z"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          <path
            d="M32 32 L48 32 L45 37 L43 49 L37 49 L35 37 Z"
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="1.2"
          />
        </g>
      )}
      {motif === 'FORGE_ANVIL' && (
        <g>
          {/* Heavy Industrial Steel Anvil & Spark */}
          <path
            d="M21 28 L57 28 L52 35 L46 37 L50 47 L28 47 L32 37 L24 34 Z"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.4"
          />
          <polygon points="40,15 43,21 49,21 44,24 46,27 40,24 34,27 36,24 31,21 37,21" fill="#fde68a" />
        </g>
      )}
      {motif === 'ALPINE_PEAK' && (
        <g>
          {/* Jagged Alpine Summit Peak */}
          <polygon
            points="18,47 33,22 41,34 48,18 62,47"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <polygon points="48,18 43,29 48,26 53,29" fill="#ffffff" />
        </g>
      )}
      {motif === 'MUSKETEER_STAR' && (
        <g>
          {/* Colonial Musketeer Compass Star */}
          <polygon
            points="40,15 44,29 58,33 44,37 40,51 36,37 22,33 36,29"
            fill={resolvedSecondary}
            stroke="#ffffff"
            strokeWidth="1.4"
          />
          <circle cx="40" cy="33" r="4" fill="#090d16" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      )}
      {motif === 'FORGE_SHIELD' && (
        <path
          d="M40 19 L55 26 L55 39 C55 47 48 52 40 55 C32 52 25 47 25 39 L25 26 Z"
          fill="none"
          stroke={resolvedSecondary}
          strokeWidth="3.2"
        />
      )}

      {/* Abbr Monogram Banner */}
      <rect
        x="14"
        y="52"
        width="52"
        height="15"
        rx="3"
        fill="#060911"
        stroke={primaryColor}
        strokeWidth="1.5"
      />
      <text
        x="40"
        y="63"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="10.5"
        fontFamily="monospace"
        fontWeight="900"
        letterSpacing="1"
      >
        {abbr.slice(0, 4).toUpperCase()}
      </text>
    </svg>
  );
};

// System Update 3.2: First-Class <TeamCrestSVG team={team} /> Component Wrapper
export const TeamCrestSVG: React.FC<{
  team?: {
    abbr: string;
    city?: string;
    name?: string;
    color?: string;
  } | null;
  abbr?: string;
  teamName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: number;
  className?: string;
}> = ({
  team,
  abbr,
  teamName,
  primaryColor,
  secondaryColor,
  size = 44,
  className = '',
}) => {
  const resolvedAbbr = team?.abbr || abbr || 'NJT';
  const resolvedName = team ? `${team.city || ''} ${team.name || ''}`.trim() : teamName || '';
  const resolvedColor = team?.color || primaryColor || '#1e40af';
  return (
    <TeamHeraldryCrestSvg
      abbr={resolvedAbbr}
      teamName={resolvedName}
      primaryColor={resolvedColor}
      secondaryColor={secondaryColor}
      size={size}
      className={className}
    />
  );
};

// ============================================================================
// 2. COMIC-NOIR PROCEDURAL SVG CHARACTER PORTRAIT (<NoirPortraitCard />)
// ============================================================================

export interface NoirPortraitCardProps {
  personId?: string;
  dnaSeed?: string;
  name: string;
  roleLabel: string;
  entityType: RpgNpcEntityType | 'AGENT';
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

export function hashIdentifier(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export type PersonAvatarRoleCategory =
  | 'CHIEF_OF_STAFF'
  | 'CSUITE_EXECUTIVE'
  | 'MAYOR_POLITICIAN'
  | 'COACH'
  | 'MEDICAL_SC'
  | 'PLAYER';

export function resolvePersonAvatarRoleCategory(
  name: string,
  roleLabel: string,
  entityType: RpgNpcEntityType | 'AGENT'
): PersonAvatarRoleCategory {
  if (entityType === 'PLAYER' || entityType === 'RIVAL_PLAYER') return 'PLAYER';
  if (entityType === 'COUNCIL_MAYOR') return 'MAYOR_POLITICIAN';
  if (entityType === 'SUPER_AGENT' || entityType === 'MEDIA_PERSONALITY') {
    return 'CSUITE_EXECUTIVE';
  }

  const combined = `${name || ''} ${roleLabel || ''}`.toLowerCase();

  // 1. Chief of Staff (Elena Rostova, Victor Thorne, Chloe Vance, Marcus Sterling)
  if (
    /chief of staff|executive assistant|elena rostova|victor thorne|chloe vance|marcus sterling/i.test(
      combined
    )
  ) {
    return 'CHIEF_OF_STAFF';
  }

  // 2. Mayors & City Council Politicians
  if (/mayor|city council|councilor|alderman|governor|municipal|civic/i.test(combined)) {
    return 'MAYOR_POLITICIAN';
  }

  // 3. Medical & S&C Staff
  if (
    /medical|doctor|physician|orthopedic|athletic trainer|head trainer|strength|conditioning|s&c|sports science|nutrition/i.test(
      combined
    )
  ) {
    return 'MEDICAL_SC';
  }

  // 4. C-Suite Executives (CEO, Team President, GM, Cap, Scouting, Rival Owners, Commissioner, Agents)
  if (
    entityType === 'RIVAL_OWNER' ||
    entityType === 'AGENT' ||
    /\bceo\b|chief executive|team president|\bpresident\b|\bgm\b|general manager|assistant gm|player personnel|scouting|scout|salary cap|capologist|analytics director|commissioner|managing partner|owner|agent/i.test(
      combined
    )
  ) {
    return 'CSUITE_EXECUTIVE';
  }

  // 5. Actual On-Field Coaches (HC, OC, DC, STC, Position Coaches, Quality Control)
  if (
    /\bhc\b|\boc\b|\bdc\b|\bstc\b|head coach|coordinator|coach|quality control|passing game|run game/i.test(
      combined
    )
  ) {
    return 'COACH';
  }

  // Default fallback for STAFF/RIVAL_STAFF if unspecified
  return entityType === 'STAFF' || entityType === 'RIVAL_STAFF' ? 'COACH' : 'CSUITE_EXECUTIVE';
}

export const NoirPortraitCard: React.FC<NoirPortraitCardProps> = ({
  personId,
  dnaSeed,
  name,
  roleLabel,
  entityType,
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
  const avatarCategory = resolvePersonAvatarRoleCategory(name, roleLabel, entityType);
  return (
    <ComicNoirAvatar
      personId={personId}
      dnaSeed={dnaSeed}
      name={name}
      roleLabel={roleLabel}
      entityType={entityType}
      avatarCategory={avatarCategory}
      age={age}
      teamId={teamId}
      teamColor={teamColor}
      secondaryColor={secondaryColor}
      accentColor={accentColor}
      jerseyNumber={jerseyNumber}
      isCaptain={isCaptain}
      captainStars={captainStars}
      championships={championships}
      archetypeLabel={archetypeLabel}
      moodOrStatus={moodOrStatus}
      wardrobeMode={wardrobeMode}
      isRetired={isRetired}
      isHallOfFame={isHallOfFame}
      size={size}
      teamAbbr={teamAbbr}
      hideBottomStamp={hideBottomStamp}
      className={className}
    />
  );
};

export function renderPersonAvatar(props: NoirPortraitCardProps): React.ReactElement {
  return <NoirPortraitCard {...props} />;
}

// ============================================================================
// 3. INTERACTIVE UNIFORM & CORPORATE JERSEY PATCH SHOWCASE STUDIO CARD
// ============================================================================

export const UniformAndJerseyPatchStudioCard: React.FC<{
  state: LeagueState;
  mode?: 'FULL' | 'UNIFORM_ONLY' | 'MERCH_ONLY';
  onNavigateNamingRights?: () => void;
  onToggleBlackoutUniform?: () => void;
  onLaunchAltJerseyDrop?: (templateLabel: string) => void;
  onSelectProShopPricingTier?: (
    tier: 'FAN_FRIENDLY' | 'STANDARD_AUTHENTIC' | 'LUXURY_COLLECTOR'
  ) => void;
}> = ({
  state,
  mode = 'FULL',
  onNavigateNamingRights,
  onToggleBlackoutUniform,
  onLaunchAltJerseyDrop,
  onSelectProShopPricingTier,
}) => {
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const topStars = [...state.roster]
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 8);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    topStars[0]?.id || ''
  );
  const [localKitEdition, setLocalKitEdition] = useState<
    'HOME_PRIMARY' | 'AWAY_WHITE' | 'PRACTICE_CAMP' | 'BLACKOUT_NOIR'
  >(
    state.holidayGauntlet?.blackoutUniformActive
      ? 'BLACKOUT_NOIR'
      : 'HOME_PRIMARY'
  );
  const [stripePattern, setStripePattern] = useState<
    'CLASSIC_TRIPLE' | 'MODERN_SLASH' | 'CLEAN_HERITAGE'
  >('CLASSIC_TRIPLE');

  const blackoutActive = Boolean(state.holidayGauntlet?.blackoutUniformActive);
  const kitEdition: 'HOME_PRIMARY' | 'AWAY_WHITE' | 'PRACTICE_CAMP' | 'BLACKOUT_NOIR' =
    blackoutActive ? 'BLACKOUT_NOIR' : localKitEdition;

  const handleSelectKitEdition = (
    id: 'HOME_PRIMARY' | 'AWAY_WHITE' | 'PRACTICE_CAMP' | 'BLACKOUT_NOIR'
  ) => {
    setLocalKitEdition(id);
    if (onToggleBlackoutUniform) {
      if (id === 'BLACKOUT_NOIR' && !blackoutActive) {
        onToggleBlackoutUniform();
      } else if (id !== 'BLACKOUT_NOIR' && blackoutActive) {
        onToggleBlackoutUniform();
      }
    }
  };

  const featuredPlayer: Player | undefined =
    state.roster.find((p) => p.id === selectedPlayerId) || topStars[0];

  const playerNum = featuredPlayer
    ? (hashIdentifier(featuredPlayer.id) % 89) + 1
    : 12;
  const playerLastName = featuredPlayer
    ? extractDisplaySurname(featuredPlayer.name).toUpperCase()
    : 'FRANCHISE';

  const activeGameDayPatch = state.namingRights?.activeGameDayPatchDeal || null;
  const activePracticePatch = state.namingRights?.activeTrainingPatchDeal || null;

  const displayedPatch =
    kitEdition === 'PRACTICE_CAMP'
      ? activePracticePatch || activeGameDayPatch
      : activeGameDayPatch || activePracticePatch;

  const primaryHex = userTeam.color || '#10b981';
  const isBlackoutNoir = kitEdition === 'BLACKOUT_NOIR';
  const jerseyBodyFill = isBlackoutNoir
    ? '#07090f'
    : kitEdition === 'HOME_PRIMARY'
    ? primaryHex
    : kitEdition === 'AWAY_WHITE'
    ? '#f1f5f9'
    : '#1e293b';
  const jerseyOutlineStroke = isBlackoutNoir ? primaryHex : '#e2e8f0';
  const numberFill = isBlackoutNoir
    ? primaryHex
    : kitEdition === 'AWAY_WHITE'
    ? primaryHex
    : '#ffffff';
  const numberStroke = isBlackoutNoir
    ? '#38bdf8'
    : kitEdition === 'AWAY_WHITE'
    ? '#0f172a'
    : '#f59e0b';
  const helmetShellFill = isBlackoutNoir ? '#05070c' : primaryHex;
  const helmetStroke = isBlackoutNoir ? primaryHex : '#ffffff';

  // Live Merchandise, Pro Shop & Jersey Sales Engine Calculations
  const proShopTier: 'FAN_FRIENDLY' | 'STANDARD_AUTHENTIC' | 'LUXURY_COLLECTOR' =
    state.stadium.proShopPricingTier ||
    (state.pricing.merch <= 105
      ? 'FAN_FRIENDLY'
      : state.pricing.merch >= 175
      ? 'LUXURY_COLLECTOR'
      : 'STANDARD_AUTHENTIC');
  const altDropActiveThisSeason =
    state.stadium.alternateJerseyDropLaunchedSeason === state.seasonYear;
  const starOvr = featuredPlayer?.ovr || topStars[0]?.ovr || 85;
  const winStreak = Math.max(0, userTeam.streak || 0);
  const merchMultiplier = Number(
    (
      1.0 +
      Math.max(0, (starOvr - 78) * 0.025) +
      winStreak * 0.06 +
      (state.fanMorale >= 75 ? 0.14 : state.fanMorale >= 60 ? 0.06 : 0) +
      (altDropActiveThisSeason ? 0.25 : 0) +
      (isBlackoutNoir ? 0.08 : 0)
    ).toFixed(2)
  );
  const merchPerFan =
    proShopTier === 'FAN_FRIENDLY'
      ? 24
      : proShopTier === 'LUXURY_COLLECTOR'
      ? 42
      : 32;
  const tierAnnualBonusM =
    proShopTier === 'LUXURY_COLLECTOR'
      ? 3.8
      : proShopTier === 'FAN_FRIENDLY'
      ? -1.2
      : 0;
  const altDropAnnualBonusM = altDropActiveThisSeason ? 4.5 : 0;
  const concourseRetailBoostM = Number(
    ((state.stadium.concourseAnnualRevBonusM || 0) * 0.35).toFixed(1)
  );
  const annualMerchRevenueM = Number(
    Math.max(
      9.5,
      18.6 * merchMultiplier +
        tierAnnualBonusM +
        altDropAnnualBonusM +
        concourseRetailBoostM
    ).toFixed(1)
  );

  // Top-3 Best-Selling Player Jerseys led by Featured Mannequin Star
  const top3SellingPlayers: Player[] = [
    ...(featuredPlayer ? [featuredPlayer] : []),
    ...topStars.filter((p) => p.id !== featuredPlayer?.id),
  ].slice(0, 3);

  const stripeTemplateLabel =
    stripePattern === 'CLASSIC_TRIPLE'
      ? 'Triple Stripe Throwback'
      : stripePattern === 'MODERN_SLASH'
      ? 'Noir Slash Alternate'
      : 'Clean Heritage Edition';

  const showUniformStudio = mode === 'FULL' || mode === 'UNIFORM_ONLY';
  const showMerchDesk = mode === 'FULL' || mode === 'MERCH_ONLY';

  return (
    <div
      data-testid={
        mode === 'UNIFORM_ONLY'
          ? 'stadium-uniform-showcase-studio'
          : 'stadium-uniform-and-merch-card'
      }
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 sm:p-5 space-y-4"
    >
      {showUniformStudio && (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3.5">
        <div className="flex items-center gap-3">
          <TeamHeraldryCrestSvg
            abbr={userTeam.abbr}
            teamName={userTeam.name}
            primaryColor={primaryHex}
            size={42}
          />
          <div>
            <div className="text-xs font-mono text-emerald-400">
              Official Franchise Equipment, Heraldry &amp; 3x3&quot; Chest Patch Studio
            </div>
            <h3 className="text-base font-bold text-white">
              {userTeam.city} {userTeam.name} · Front &amp; Back Uniform Showcase
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Kit Edition Switcher */}
          <div className="flex flex-wrap items-center gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
            {(
              [
                ['HOME_PRIMARY', 'Home Primary'],
                ['AWAY_WHITE', 'Road White'],
                ['BLACKOUT_NOIR', 'Blackout Noir Alt'],
                ['PRACTICE_CAMP', 'Practice Jersey'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectKitEdition(id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  kitEdition === id
                    ? id === 'BLACKOUT_NOIR'
                      ? 'bg-cyan-400 text-[#060911] font-bold'
                      : 'bg-emerald-600 text-[#060911] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Stripe Style Switcher */}
          <div className="flex items-center gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
            {(
              [
                ['CLASSIC_TRIPLE', 'Triple Stripe'],
                ['MODERN_SLASH', 'Noir Slash'],
                ['CLEAN_HERITAGE', 'Clean Sleeve'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStripePattern(id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  stripePattern === id
                    ? 'bg-amber-500 text-[#060911] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Unified Layout: Uniform Studio and/or Franchise Merchandise, Pro Shop & Jersey Sales Desk */}
      <div className={mode === 'FULL' ? 'grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch' : 'space-y-3'}>
        {showUniformStudio && (
        <div className={mode === 'FULL' ? 'xl:col-span-7 flex flex-col justify-between space-y-3' : 'space-y-3'}>
          {/* Player Selector & Active Sponsor Patch Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 font-mono">Featured Mannequin Star:</span>
              <select
                data-testid="uniform-featured-star-select"
                value={featuredPlayer?.id || ''}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="bg-[#111827] border border-[#1f2b3e] rounded px-2.5 py-1 text-xs text-white font-semibold focus:outline-none focus:border-emerald-500"
              >
                {topStars.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{hashIdentifier(p.id) % 89 + 1} {p.pos} {p.name} ({p.ovr} OVR
                    {p.captainSlot ? ` · Captain ${p.captainSlot}` : ''})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono">
              {displayedPatch ? (
                <span className="text-emerald-400 font-bold">
                  Active 3x3&quot; Chest Patch: {displayedPatch.companyName} (&quot;{displayedPatch.brandPrefix}&quot;) · +${displayedPatch.annualCashM.toFixed(1)}M/yr
                </span>
              ) : (
                <span className="text-amber-300">
                  No Corporate Jersey Chest Patch Signed Yet
                </span>
              )}
            </div>
          </div>

          {/* Large Detailed SVG Front Jersey, Back Jersey & Pro Helmet Showcase */}
          <div className="bg-[#060911] border border-[#1f2b3e] rounded-xl p-4 w-full min-h-[260px] flex items-center justify-center">
            <svg
              width="760"
              height="280"
              viewBox="0 0 760 280"
              className="w-full h-[240px] sm:h-[280px] block select-none"
              aria-label="Front and Back Team Jersey and Helmet Studio"
            >
          <defs>
            <pattern
              id="jersey_mesh_dots"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="0.9" fill="#000000" fillOpacity="0.18" />
            </pattern>
            <linearGradient id="noir_stage_glow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={primaryHex} stopOpacity="0.18" />
              <stop offset="50%" stopColor="#060911" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          {/* Studio Backdrop */}
          <rect width="760" height="280" rx="12" fill="url(#noir_stage_glow)" />

          {/* ============================================================== */}
          {/* 1. LEFT: FRONT JERSEY VIEW WITH CAPTAIN PATCH & SPONSOR PATCH */}
          {/* ============================================================== */}
          <g transform="translate(30, 18)">
            <text
              x="120"
              y="14"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              FRONT CHEST · {kitEdition.replace('_', ' ')}
            </text>

            {/* Jersey Silhouette */}
            <path
              d="M48 34 L88 24 L120 42 L152 24 L192 34 L224 84 L188 106 L172 78 L172 232 L68 232 L68 78 L52 106 L16 84 Z"
              fill={jerseyBodyFill}
              stroke={jerseyOutlineStroke}
              strokeWidth="2.4"
            />
            <path
              d="M48 34 L88 24 L120 42 L152 24 L192 34 L224 84 L188 106 L172 78 L172 232 L68 232 L68 78 L52 106 L16 84 Z"
              fill="url(#jersey_mesh_dots)"
            />

            {/* Collar V-Neck & NFU Shield At Apex */}
            <path
              d="M88 24 L120 52 L152 24"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="4"
            />
            <polygon
              points="116,44 124,44 124,52 120,56 116,52"
              fill="#f59e0b"
            />

            {/* Sleeve Stripe Pattern */}
            {stripePattern === 'CLASSIC_TRIPLE' && (
              <g>
                <line x1="25" y1="68" x2="57" y2="88" stroke="#f59e0b" strokeWidth="4" />
                <line x1="30" y1="60" x2="62" y2="80" stroke="#ffffff" strokeWidth="4" />
                <line x1="183" y1="88" x2="215" y2="68" stroke="#f59e0b" strokeWidth="4" />
                <line x1="178" y1="80" x2="210" y2="60" stroke="#ffffff" strokeWidth="4" />
              </g>
            )}
            {stripePattern === 'MODERN_SLASH' && (
              <g>
                <polygon points="34,52 72,40 62,76 24,84" fill="#f59e0b" opacity="0.85" />
                <polygon points="206,52 168,40 178,76 216,84" fill="#f59e0b" opacity="0.85" />
              </g>
            )}

            {/* Left Chest: Official Corporate Sponsor 3x3" Jersey Patch */}
            <g transform="translate(76, 60)">
              <rect
                x="0"
                y="0"
                width="36"
                height="24"
                rx="3"
                fill={displayedPatch ? '#060911' : '#0f172a'}
                stroke={displayedPatch ? '#10b981' : '#475569'}
                strokeWidth="1.6"
                strokeDasharray={displayedPatch ? 'none' : '3 2'}
              />
              <text
                x="18"
                y="11"
                textAnchor="middle"
                fill={displayedPatch ? '#10b981' : '#64748b'}
                fontSize="6.5"
                fontFamily="monospace"
                fontWeight="900"
              >
                {displayedPatch
                  ? displayedPatch.companyName.slice(0, 7).toUpperCase()
                  : '3x3 PATCH'}
              </text>
              <text
                x="18"
                y="19"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="5.5"
                fontFamily="monospace"
              >
                {displayedPatch ? `$${displayedPatch.annualCashM}M` : 'OPEN SLOT'}
              </text>
            </g>

            {/* Right Chest: Official Gold Captain "C" Patch */}
            <g transform="translate(134, 60)">
              <rect
                x="0"
                y="0"
                width="30"
                height="22"
                rx="3"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="1.4"
              />
              <text
                x="15"
                y="13"
                textAnchor="middle"
                fill="#060911"
                fontSize="10"
                fontFamily="monospace"
                fontWeight="900"
              >
                C★★
              </text>
              <text
                x="15"
                y="20"
                textAnchor="middle"
                fill="#060911"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="900"
              >
                CAPT
              </text>
            </g>

            {/* Front Chest Wordmark & Large Tack-Twill Number */}
            <text
              x="120"
              y="102"
              textAnchor="middle"
              fill={numberFill}
              fontSize="9"
              fontFamily="monospace"
              fontWeight="900"
              letterSpacing="1.5"
            >
              {userTeam.name.toUpperCase()}
            </text>
            <text
              x="120"
              y="174"
              textAnchor="middle"
              fill={numberFill}
              stroke={numberStroke}
              strokeWidth="2"
              fontSize="64"
              fontFamily="monospace"
              fontWeight="900"
            >
              {playerNum}
            </text>

            {/* Jock Tag at Bottom Left Hem */}
            <rect
              x="76"
              y="204"
              width="34"
              height="18"
              rx="2"
              fill="#060911"
              stroke="#94a3b8"
              strokeWidth="1"
            />
            <text
              x="93"
              y="216"
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="7"
              fontFamily="monospace"
              fontWeight="700"
            >
              {userTeam.abbr}·{state.seasonYear}
            </text>
          </g>

          {/* ============================================================== */}
          {/* 2. CENTER: BACK JERSEY VIEW WITH NAMEPLATE & DORSAL NUMBER */}
          {/* ============================================================== */}
          <g transform="translate(275, 18)">
            <text
              x="120"
              y="14"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              DORSAL NAMEPLATE · #{playerNum} {playerLastName}
            </text>

            <path
              d="M48 34 L88 24 L152 24 L192 34 L224 84 L188 106 L172 78 L172 232 L68 232 L68 78 L52 106 L16 84 Z"
              fill={jerseyBodyFill}
              stroke={jerseyOutlineStroke}
              strokeWidth="2.4"
            />
            <path
              d="M48 34 L88 24 L152 24 L192 34 L224 84 L188 106 L172 78 L172 232 L68 232 L68 78 L52 106 L16 84 Z"
              fill="url(#jersey_mesh_dots)"
            />

            {/* Stitched Nameplate Box */}
            <rect
              x="72"
              y="54"
              width="96"
              height="24"
              rx="3"
              fill={kitEdition === 'AWAY_WHITE' ? '#e2e8f0' : '#0b101b'}
              stroke={numberStroke}
              strokeWidth="1.5"
            />
            <text
              x="120"
              y="70"
              textAnchor="middle"
              fill={numberFill}
              fontSize="13"
              fontFamily="monospace"
              fontWeight="900"
              letterSpacing="1.2"
            >
              {playerLastName.slice(0, 10)}
            </text>

            {/* Back Number */}
            <text
              x="120"
              y="168"
              textAnchor="middle"
              fill={numberFill}
              stroke={numberStroke}
              strokeWidth="2"
              fontSize="68"
              fontFamily="monospace"
              fontWeight="900"
            >
              {playerNum}
            </text>
          </g>

          {/* ============================================================== */}
          {/* 3. RIGHT: PRO CARBON HELMET, FACEMASK & HERALDRY DECAL */}
          {/* ============================================================== */}
          <g transform="translate(530, 26)">
            <text
              x="100"
              y="8"
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              SPEEDFLEX HELMET &amp; VISOR
            </text>

            {/* Helmet Shell Profile */}
            <path
              d="M32 128 C28 66 56 34 102 34 C148 34 176 66 172 118 C170 144 150 162 126 164 L112 138 L78 138 L66 166 C44 162 34 148 32 128 Z"
              fill={helmetShellFill}
              stroke={helmetStroke}
              strokeWidth="2.8"
            />
            {/* Noir Rim Highlight */}
            <path
              d="M46 76 C62 46 92 40 128 44"
              fill="none"
              stroke={isBlackoutNoir ? '#38bdf8' : '#ffffff'}
              strokeWidth="4"
              strokeLinecap="round"
              opacity={isBlackoutNoir ? '0.85' : '0.55'}
            />

            {/* Helmet Side Decal Badge */}
            <circle
              cx="94"
              cy="94"
              r="24"
              fill="#060911"
              stroke={isBlackoutNoir ? primaryHex : '#f59e0b'}
              strokeWidth="2.6"
            />
            <text
              x="94"
              y="99"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="14"
              fontFamily="monospace"
              fontWeight="900"
            >
              {userTeam.abbr}
            </text>

            {/* Tinted Speedflex Visor & Carbon Facemask */}
            <path
              d="M126 92 L175 96 L170 122 L122 118 Z"
              fill="#090d16"
              stroke="#38bdf8"
              strokeWidth="1.8"
            />
            <path
              d="M122 116 L184 116 L180 156 L118 156 Z"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3"
            />
            <line x1="122" y1="128" x2="182" y2="128" stroke="#e2e8f0" strokeWidth="2.5" />
            <line x1="120" y1="142" x2="180" y2="142" stroke="#e2e8f0" strokeWidth="2.5" />
            <line x1="152" y1="116" x2="150" y2="156" stroke="#e2e8f0" strokeWidth="2.5" />

            {/* Sponsor & Merch Telemetry Plate Below Helmet */}
            <rect
              x="16"
              y="184"
              width="168"
              height="44"
              rx="6"
              fill="#0b101b"
              stroke="#1f2b3e"
              strokeWidth="1.5"
            />
            <text
              x="100"
              y="201"
              textAnchor="middle"
              fill="#10b981"
              fontSize="9.5"
              fontFamily="monospace"
              fontWeight="800"
            >
              MERCH PRICE: ${state.pricing.merch} · FAN PULSE {state.fanMorale}%
            </text>
            <text
              x="100"
              y="217"
              textAnchor="middle"
              fill="#f59e0b"
              fontSize="9"
              fontFamily="monospace"
            >
              {displayedPatch
                ? `PATCH PARTNER: ${displayedPatch.brandPrefix.toUpperCase()}`
                : 'CHEST PATCH AVAILABLE FOR BID'}
            </text>
          </g>
        </svg>
      </div>
    </div>
        )}

        {/* Right Side / Standalone: Live Franchise Merchandise, Pro Shop & Jersey Sales Desk */}
        {showMerchDesk && (
        <div
          data-testid="stadium-merch-sales-desk"
          className={`${mode === 'FULL' ? 'xl:col-span-5' : ''} bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between space-y-3.5`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
              <div>
                <div className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                  BUCKET 2/3 RETAIL &amp; APPAREL ENGINE
                </div>
                <h4 className="text-sm font-bold text-white">
                  🎽 Franchise Merchandise, Pro Shop &amp; Jersey Sales Desk
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-bold">
                +${annualMerchRevenueM.toFixed(1)}M/yr
              </span>
            </div>

            {/* Merchandise Revenue KPIs */}
            <div
              data-testid="merch-revenue-kpis"
              className="grid grid-cols-3 gap-2 font-mono text-xs"
            >
              <div
                data-testid="merch-kpi-annual-rev"
                className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5"
              >
                <div className="text-[10px] text-slate-400">ANNUAL MERCH REV</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  ${annualMerchRevenueM.toFixed(1)}M/yr
                </div>
              </div>
              <div
                data-testid="merch-kpi-per-fan"
                className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5"
              >
                <div className="text-[10px] text-slate-400">PRO SHOP SPEND</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  ${merchPerFan}/fan
                </div>
              </div>
              <div
                data-testid="merch-kpi-hype-mult"
                className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5"
              >
                <div className="text-[10px] text-slate-400">JERSEY HYPE MULT</div>
                <div className="text-sm font-bold text-amber-300 mt-0.5">
                  {merchMultiplier.toFixed(2)}x
                </div>
              </div>
            </div>

            {/* Top-3 Best-Selling Player Jerseys Leaderboard */}
            <div
              data-testid="merch-top3-jerseys-leaderboard"
              className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300 font-bold">
                  🏆 Top-3 Best-Selling Player Jerseys
                </span>
                <span className="text-slate-400">Volume &amp; Royalty Share</span>
              </div>
              <div className="space-y-1.5">
                {top3SellingPlayers.map((pl, idx) => {
                  const jNum = (hashIdentifier(pl.id) % 89) + 1;
                  const sharePct = idx === 0 ? 38 : idx === 1 ? 24 : 16;
                  const unitsSoldK = Math.round(
                    (annualMerchRevenueM * sharePct * 1.45) / Math.max(1, idx + 1)
                  );
                  return (
                    <div
                      key={pl.id}
                      data-testid={`merch-top-jersey-row-${idx + 1}`}
                      className="flex flex-col gap-1 bg-[#060911] border border-[#1f2b3e] rounded px-2.5 py-2 text-xs font-mono"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              idx === 0
                                ? 'bg-amber-400 text-[#060911]'
                                : idx === 1
                                ? 'bg-slate-300 text-[#060911]'
                                : 'bg-amber-700 text-white'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="font-sans font-bold text-white leading-snug">
                            #{jNum} {pl.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-emerald-400 shrink-0 whitespace-nowrap">
                          {pl.pos} · {pl.ovr} OVR
                        </span>
                      </div>
                      <div className="flex items-center justify-end text-[10.5px] text-amber-300">
                        {unitsSoldK}K Sold · {sharePct}% Share
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3 Interactive Merch & Retail Actions */}
          <div className="space-y-2.5 pt-2 border-t border-[#1f2b3e]">
            {/* Action 1: Limited-Edition Alternate / Throwback Jersey Drop */}
            <button
              type="button"
              data-testid="merch-launch-alt-jersey-drop-btn"
              onClick={() => onLaunchAltJerseyDrop?.(stripeTemplateLabel)}
              className={`w-full py-2 px-3 rounded-lg font-mono text-xs font-bold transition cursor-pointer text-left flex items-center justify-between gap-2 ${
                altDropActiveThisSeason
                  ? 'bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/50'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#060911] shadow'
              }`}
            >
              <span>
                {altDropActiveThisSeason
                  ? `✅ ${state.seasonYear} Alternate Drop Active (${stripeTemplateLabel} · +$4.5M Booked)`
                  : '🔥 Launch Limited-Edition Alternate / Throwback Jersey Drop (+$4.5M Instant Merch Cash · +4% Fan Pulse)'}
              </span>
            </button>

            {/* Action 2: Pro Shop Pricing Tier Toggle */}
            <div data-testid="merch-pricing-tier-group" className="space-y-1">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                🛍️ Pro Shop Pricing Tier (Current Jersey Price: ${state.pricing.merch})
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {
                      id: 'FAN_FRIENDLY' as const,
                      testId: 'merch-tier-fan-friendly',
                      title: 'Fan-Friendly',
                      sub: '$95 · +5% Pulse',
                    },
                    {
                      id: 'STANDARD_AUTHENTIC' as const,
                      testId: 'merch-tier-standard',
                      title: 'Standard Authentic',
                      sub: '$135 · Balanced',
                    },
                    {
                      id: 'LUXURY_COLLECTOR' as const,
                      testId: 'merch-tier-luxury',
                      title: 'Luxury Collector',
                      sub: '$195 · +$3.8M/yr',
                    },
                  ]
                ).map((t) => {
                  const active = proShopTier === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={t.testId}
                      onClick={() => onSelectProShopPricingTier?.(t.id)}
                      className={`p-1.5 rounded-lg border text-left font-mono transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[10.5px] font-bold leading-tight">{t.title}</div>
                      <div className="text-[10px] text-emerald-300 leading-tight mt-0.5">{t.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action 3: Re-Negotiate 3x3" Jersey Patch Sponsor -> Finances -> Sponsors */}
            {onNavigateNamingRights && (
              <button
                type="button"
                data-testid="merch-renegotiate-patch-btn"
                onClick={onNavigateNamingRights}
                className="w-full py-2 px-3 rounded-lg bg-[#111827] hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono text-xs font-bold transition cursor-pointer flex items-center justify-between"
              >
                <span>🤝 Re-Negotiate 3x3&quot; Jersey Patch Sponsor &rarr;</span>
                <span className="text-[11px] text-amber-300">
                  {displayedPatch ? `+$${displayedPatch.annualCashM.toFixed(1)}M/yr` : 'Open Slot'}
                </span>
              </button>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. DYNAMIC ARCHITECTURAL STADIUM & ENTERTAINMENT DISTRICT SVG CUTAWAY
// ============================================================================

export const ArchitecturalStadiumCutawaySvg: React.FC<{
  state: LeagueState;
  onNavigateCityHall?: () => void;
  embeddedInHeroCard?: boolean;
}> = ({ state, onNavigateCityHall, embeddedInHeroCard = false }) => {
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const plan = state.stadiumMasterPlan;
  const activeBuild = plan?.activeConstructionProject || null;
  const activeStadiumSponsor = state.namingRights?.activeStadiumDeal || null;

  const roofType =
    activeBuild?.stage === 'GRAND_OPENING_COMPLETE'
      ? activeBuild.targetRoofType
      : state.stadium.roofType ||
        (plan?.selectedPath === 'PATH_1_TRANSLUCENT_CANOPY_RENO'
          ? 'Translucent Canopy'
          : plan?.selectedPath === 'PATH_2_SUBURBAN_DOME_VILLAGE'
          ? 'Fixed Dome'
          : plan?.selectedPath === 'PATH_3_DOWNTOWN_MEGA_DOME'
          ? 'Retractable Roof'
          : 'Open-Air');

  const isDistrictUnlocked =
    Boolean(state.cityHall.entertainmentDistrictActive) ||
    plan?.selectedPath === 'PATH_2_SUBURBAN_DOME_VILLAGE' ||
    (plan?.activeSuburbanRetailVillageAnnualCashM || 0) > 0;

  const totalCapacity =
    state.stadium.lowerCap + state.stadium.clubCap + state.stadium.suiteCap;
  const suiteBoxesCount =
    state.stadium.luxurySuitesCount || Math.max(40, Math.round(state.stadium.suiteCap / 38));
  const stadiumAgeYears = Math.max(
    0,
    Math.round(plan?.stadiumAgeYears ?? state.stadium.stadiumAgeYears ?? 24)
  );
  const playingSurfaceTooltip =
    roofType === 'Fixed Dome' || roofType === 'Retractable Roof'
      ? 'Climate-Controlled FieldTurf Pro'
      : state.stadium.condition >= 85
      ? 'Hydronic Kentucky Bluegrass'
      : 'Hybrid Bermuda / Pro Matrix Turf';
  const playingSurfaceLabel =
    roofType === 'Fixed Dome' || roofType === 'Retractable Roof'
      ? 'Climate Dome'
      : state.stadium.condition >= 85
      ? 'Hydronic Grass'
      : 'Pro Matrix Turf';
  const gridironBowlHostGrade =
    stadiumAgeYears >= 35
      ? 'Ineligible (>35y)'
      : stadiumAgeYears >= 30
      ? 'C+ (Reno Needed)'
      : roofType !== 'Open-Air' && state.stadium.condition >= 85
      ? 'A+ Host Ready'
      : state.stadium.condition >= 80
      ? 'A- Host Ready'
      : 'B (Refurbish)';
  const suiteCapCompactK =
    state.stadium.suiteCap >= 1000
      ? `${(state.stadium.suiteCap / 1000).toFixed(1).replace(/\.0$/, '')}K`
      : String(state.stadium.suiteCap);
  const marqueeTitle = (
    activeStadiumSponsor?.brandPrefix ||
    state.stadium.name ||
    `${userTeam.city} Field`
  ).toUpperCase();

  const primaryHex = userTeam.color || '#10b981';
  const isLightTheme = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';

  return (
    <div
      data-testid="stadium-architectural-cutaway-svg"
      className={
        embeddedInHeroCard
          ? 'bg-[#0b111d] border border-[#1f2b3e] rounded-xl p-3.5 h-full flex flex-col justify-start gap-3'
          : 'bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 flex flex-col justify-start gap-3.5'
      }
    >
      {!embeddedInHeroCard && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-amber-400">
              Architectural Blueprint Cutaway · Roof Configuration, Luxury Suites &amp; Mixed-Use District
            </div>
            <h3 className="text-base font-bold text-white">
              {state.stadium.name} · {totalCapacity.toLocaleString()} Seats ({suiteBoxesCount} Luxury Suites · {roofType})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="text-slate-300">
              Condition: <strong className="text-emerald-400">{Math.round(state.stadium.condition)}%</strong>
            </span>
            {onNavigateCityHall && (
              <button
                type="button"
                onClick={onNavigateCityHall}
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-sans font-semibold transition cursor-pointer"
              >
                4-Path Stadium Master Plan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Panoramic Architectural SVG Cutaway — Uncropped Full-View Aspect Ratio */}
      <div
        className={`relative w-full h-48 md:h-52 rounded-xl overflow-hidden border ${
          isLightTheme ? 'border-slate-300 bg-slate-200' : 'border-[#1f2b3e] bg-[#050811]'
        }`}
      >
        <svg
          viewBox="0 0 920 300"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block select-none"
          aria-label="Architectural Stadium Cutaway Illustration"
        >
          <defs>
            <linearGradient id="stad_night_sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isLightTheme ? '#dbeafe' : '#040710'} />
              <stop offset="65%" stopColor={isLightTheme ? '#e2e8f0' : '#0b1325'} />
              <stop offset="100%" stopColor={isLightTheme ? '#cbd5e1' : '#0f1b33'} />
            </linearGradient>
            <linearGradient id="stad_canopy_glass" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.32" />
            </linearGradient>
            <radialGradient id="stad_floodlight" cx="50%" cy="30%" r="55%">
              <stop offset="0%" stopColor={primaryHex} stopOpacity={isLightTheme ? '0.24' : '0.35'} />
              <stop offset="100%" stopColor={isLightTheme ? '#e2e8f0' : '#040710'} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Sky & Floodlight Aura */}
          <rect width="920" height="300" fill="url(#stad_night_sky)" />
          <ellipse cx="460" cy="145" rx="360" ry="135" fill="url(#stad_floodlight)" />

          {/* Distant City Skyline Silhouette */}
          <g
            fill={isLightTheme ? '#94a3b8' : '#080e1c'}
            fillOpacity={isLightTheme ? '0.38' : '1'}
            stroke={isLightTheme ? '#64748b' : '#1e293b'}
            strokeWidth="1"
          >
            <rect x="25" y="130" width="38" height="130" />
            <rect x="68" y="105" width="44" height="155" />
            <rect x="118" y="145" width="32" height="115" />
            <rect x="770" y="135" width="36" height="125" />
            <rect x="812" y="98" width="46" height="162" />
            <rect x="864" y="140" width="34" height="120" />
          </g>

          {/* ============================================================== */}
          {/* LEFT & RIGHT MIXED-USE ENTERTAINMENT DISTRICT / TRAINING WINGS */}
          {/* ============================================================== */}
          {isDistrictUnlocked ? (
            <g>
              {/* Left Luxury Hotel & Sportsbook Tower */}
              <rect
                x="44"
                y="92"
                width="96"
                height="168"
                rx="4"
                fill="#0b1324"
                stroke="#f59e0b"
                strokeWidth="1.8"
              />
              <text
                x="92"
                y="108"
                textAnchor="middle"
                fill="#f59e0b"
                fontSize="8"
                fontFamily="monospace"
                fontWeight="900"
              >
                MOGUL HOTEL &amp; PLAZA
              </text>
              {/* Illuminated Hotel Suite Windows */}
              {[0, 1, 2, 3, 4, 5].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`lh_${r}_${c}`}
                    x={56 + c * 20}
                    y={118 + r * 20}
                    width="12"
                    height="11"
                    fill={(r + c) % 2 === 0 ? '#fde68a' : '#1e293b'}
                    opacity="0.8"
                  />
                ))
              )}

              {/* Right Retail Village & Team Performance Center */}
              <rect
                x="780"
                y="112"
                width="102"
                height="148"
                rx="4"
                fill="#0b1324"
                stroke="#10b981"
                strokeWidth="1.8"
              />
              <text
                x="831"
                y="128"
                textAnchor="middle"
                fill="#10b981"
                fontSize="8"
                fontFamily="monospace"
                fontWeight="900"
              >
                RETAIL &amp; VIP DISTRICT
              </text>
              <text
                x="831"
                y="141"
                textAnchor="middle"
                fill="#a7f3d0"
                fontSize="7.5"
                fontFamily="monospace"
              >
                +$45M/YR UNSHARED
              </text>
              {[0, 1, 2, 3, 4].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`rh_${r}_${c}`}
                    x={792 + c * 21}
                    y={150 + r * 20}
                    width="13"
                    height="11"
                    fill={(r + c) % 2 === 1 ? '#6ee7b7' : '#1e293b'}
                    opacity="0.8"
                  />
                ))
              )}
            </g>
          ) : (
            <g>
              {/* Left Training Facility Wing */}
              <rect
                x="52"
                y="188"
                width="92"
                height="72"
                rx="4"
                fill="#0b1324"
                stroke="#38bdf8"
                strokeWidth="1.4"
              />
              <text
                x="98"
                y="212"
                textAnchor="middle"
                fill="#38bdf8"
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="800"
              >
                TRAINING WING ({state.stadium.trainingGrade})
              </text>
              <text
                x="98"
                y="228"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="7.5"
                fontFamily="monospace"
              >
                MEDICAL CENTER ({state.stadium.medicalGrade})
              </text>
            </g>
          )}

          {/* ============================================================== */}
          {/* CENTER STADIUM ARCHITECTURAL BOWL, TIERS & LUXURY SUITES       */}
          {/* ============================================================== */}
          <g>
            {/* Outer Architectural Facade Columns */}
            <path
              d="M158 260 L192 126 L728 126 L762 260 Z"
              fill="#0d1629"
              stroke={primaryHex}
              strokeWidth="2.5"
            />

            {/* Architectural Structural Ribs */}
            {[210, 260, 310, 360, 410, 460, 510, 560, 610, 660, 710].map(
              (xPos) => (
                <line
                  key={`rib_${xPos}`}
                  x1={xPos}
                  y1="126"
                  x2={xPos + (xPos < 460 ? -12 : 12)}
                  y2="260"
                  stroke="#1e293b"
                  strokeWidth="2"
                />
              )
            )}

            {/* Tier 3: Glowing Golden Luxury Suite Skyboxes */}
            <rect
              x="204"
              y="142"
              width="512"
              height="18"
              rx="2"
              fill="#060a14"
              stroke="#f59e0b"
              strokeWidth="1.4"
            />
            {Array.from({ length: 18 }).map((_, idx) => (
              <rect
                key={`suite_${idx}`}
                x={210 + idx * 28}
                y="145"
                width="22"
                height="12"
                rx="1"
                fill={idx < Math.min(18, Math.round(suiteBoxesCount / 12)) ? '#fbbf24' : '#1e293b'}
                opacity="0.9"
              />
            ))}
            <text
              x="460"
              y="137"
              textAnchor="middle"
              fill="#fde68a"
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="800"
            >
              {suiteBoxesCount} EXECUTIVE LUXURY SUITES (${state.pricing.suiteTicket.toLocaleString()}/SUITE · 100% UNSHARED EXEMPT CASH)
            </text>

            {/* Tier 2: Club Mezzanine Bowl */}
            <path
              d="M214 166 L706 166 L724 202 L196 202 Z"
              fill="#111c33"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />
            <text
              x="460"
              y="188"
              textAnchor="middle"
              fill="#7dd3fc"
              fontSize="9"
              fontFamily="monospace"
              fontWeight="700"
            >
              CLUB MEZZANINE BOWL · {state.stadium.clubCap.toLocaleString()} SEATS (${state.pricing.clubTicket})
            </text>

            {/* Tier 1: Lower Bowl & 100-Yard Emerald Turf Cutaway */}
            <path
              d="M196 206 L724 206 L746 244 L174 244 Z"
              fill="#0b1322"
              stroke="#64748b"
              strokeWidth="1.2"
            />
            {/* 100-Yard Turf Field Inside Cutaway */}
            <polygon
              points="235,232 685,232 715,256 205,256"
              fill="#065f46"
              stroke="#ffffff"
              strokeWidth="1.6"
            />
            {/* Yard Lines on Cutaway Turf */}
            {[280, 325, 370, 415, 460, 505, 550, 595, 640].map((yx) => (
              <line
                key={`yl_${yx}`}
                x1={yx}
                y1="232"
                x2={yx + (yx - 460) * 0.08}
                y2="256"
                stroke="#a7f3d0"
                strokeWidth="1"
                opacity="0.65"
              />
            ))}
            {/* Endzones */}
            <polygon points="235,232 262,232 238,256 205,256" fill={primaryHex} opacity="0.8" />
            <polygon points="658,232 685,232 715,256 682,256" fill={primaryHex} opacity="0.8" />
          </g>

          {/* ============================================================== */}
          {/* ROOF CONFIGURATION: OPEN-AIR vs CANOPY vs MEGA-DOME            */}
          {/* ============================================================== */}
          {roofType === 'Open-Air' ? (
            <g>
              {/* Open-Air Stadium Light Towers */}
              <rect x="195" y="72" width="8" height="54" fill="#475569" />
              <rect x="182" y="62" width="34" height="12" rx="2" fill="#f8fafc" stroke={primaryHex} strokeWidth="1.5" />
              <rect x="717" y="72" width="8" height="54" fill="#475569" />
              <rect x="704" y="62" width="34" height="12" rx="2" fill="#f8fafc" stroke={primaryHex} strokeWidth="1.5" />
            </g>
          ) : roofType === 'Translucent Canopy' ? (
            <g>
              {/* Sweeping Translucent ETFE Canopy Arch */}
              <path
                d="M174 126 Q460 36 746 126 L710 126 Q460 62 210 126 Z"
                fill="url(#stad_canopy_glass)"
                stroke="#38bdf8"
                strokeWidth="2.2"
              />
              {/* Suspension Cables */}
              {[250, 320, 390, 460, 530, 600, 670].map((cx) => (
                <line
                  key={`cbl_${cx}`}
                  x1={cx}
                  y1="82"
                  x2={cx}
                  y2="126"
                  stroke="#7dd3fc"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              ))}
            </g>
          ) : (
            <g>
              {/* Retractable / Fixed Mega-Dome Steel Truss Arch */}
              <path
                d="M168 126 C230 34 690 34 752 126 Z"
                fill="url(#stad_canopy_glass)"
                stroke="#e2e8f0"
                strokeWidth="3"
              />
              <path
                d="M192 126 C250 54 670 54 728 126"
                fill="none"
                stroke={primaryHex}
                strokeWidth="2.5"
              />
              {/* Retractable Oculus Track Panels */}
              <rect
                x="395"
                y="54"
                width="130"
                height="10"
                rx="3"
                fill="#090d16"
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* ============================================================== */}
          {/* ILLUMINATED CORPORATE NAMING RIGHTS ROOF MARQUEE               */}
          {/* ============================================================== */}
          <g transform="translate(275, 86)">
            <rect
              x="0"
              y="0"
              width="370"
              height="32"
              rx="6"
              fill="#050811"
              stroke={activeStadiumSponsor ? '#10b981' : primaryHex}
              strokeWidth="2.4"
            />
            <text
              x="185"
              y="15"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="12"
              fontFamily="monospace"
              fontWeight="900"
              letterSpacing="1.6"
            >
              {marqueeTitle.slice(0, 30)}
            </text>
            <text
              x="185"
              y="26"
              textAnchor="middle"
              fill={activeStadiumSponsor ? '#10b981' : '#f59e0b'}
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              {activeStadiumSponsor
                ? `OFFICIAL NAMING PARTNER: ${activeStadiumSponsor.companyName.toUpperCase()} (+$${activeStadiumSponsor.annualCashM}M/YR)`
                : `ROOF: ${roofType.toUpperCase()} · LEASE: ${plan?.leaseYearsRemaining ?? 4} YRS REM`}
            </text>
          </g>

          {/* SYSTEM UPDATE 5.7: RING OF HONOR RETIRED JERSEY NUMBER RAFTER BANNERS */}
          <g data-testid="stadium-rafters-retired-jerseys" transform="translate(690, 44)">
            {(state.ownershipSuite?.retiredJerseyNumbers && state.ownershipSuite.retiredJerseyNumbers.length > 0
              ? state.ownershipSuite.retiredJerseyNumbers
              : (state.retiredJerseys && state.retiredJerseys.length > 0
                  ? state.retiredJerseys.map((r) => r.jerseyNumber)
                  : [12, 56, 88])
            )
              .slice(0, 5)
              .map((num, idx) => (
                <g key={num} transform={`translate(${idx * 38}, 0)`}>
                  <rect
                    x="0"
                    y="0"
                    width="32"
                    height="36"
                    rx="3"
                    fill="#0f172a"
                    stroke="#f59e0b"
                    strokeWidth="1.4"
                  />
                  <text
                    x="16"
                    y="12"
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize="6"
                    fontFamily="monospace"
                    fontWeight="800"
                  >
                    ROH
                  </text>
                  <text
                    x="16"
                    y="27"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="900"
                  >
                    #{num}
                  </text>
                </g>
              ))}
          </g>

          {/* ============================================================== */}
          {/* ACTIVE MULTI-YEAR CONSTRUCTION CRANES OVERLAY (IF BUILDING)    */}
          {/* ============================================================== */}
          {activeBuild && activeBuild.stage !== 'GRAND_OPENING_COMPLETE' && (
            <g>
              {/* Left Tower Crane */}
              <line x1="150" y1="260" x2="150" y2="28" stroke="#f59e0b" strokeWidth="4" />
              <line x1="125" y1="34" x2="265" y2="34" stroke="#f59e0b" strokeWidth="3.5" />
              <line x1="150" y1="28" x2="235" y2="34" stroke="#fde68a" strokeWidth="1.2" />
              <line x1="245" y1="34" x2="245" y2="75" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 2" />
              {/* Right Tower Crane */}
              <line x1="770" y1="260" x2="770" y2="28" stroke="#f59e0b" strokeWidth="4" />
              <line x1="655" y1="34" x2="795" y2="34" stroke="#f59e0b" strokeWidth="3.5" />
              <rect
                x="310"
                y="16"
                width="300"
                height="22"
                rx="4"
                fill="#78350f"
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
              <text
                x="460"
                y="30"
                textAnchor="middle"
                fill="#fef3c7"
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight="900"
              >
                ACTIVE BUILD: {activeBuild.stage} ({activeBuild.seasonsRemaining} SEASONS LEFT)
              </text>
            </g>
          )}

          {/* Ground Plaza & Concourse Promenade */}
          <rect x="0" y="260" width="920" height="40" fill="#04070e" />
          <line x1="0" y1="260" x2="920" y2="260" stroke={primaryHex} strokeWidth="2" />
          <text
            x="460"
            y="283"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="10"
            fontFamily="monospace"
          >
            LOWER BOWL {state.stadium.lowerCap.toLocaleString()} (${state.pricing.lowerTicket}) · CLUB {state.stadium.clubCap.toLocaleString()} (${state.pricing.clubTicket}) · PARKING ${state.pricing.parking} · CONCESSIONS ${state.pricing.concessions}
          </text>
        </svg>
      </div>

      {/* 4 Live Architectural Blueprint Tiles: Roof Status | Playing Surface | Luxury Suites | Gridiron Bowl Host Grade */}
      <div
        data-testid="stadium-cutaway-live-pills"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono shrink-0"
      >
        <div className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-2.5 py-2 min-w-0">
          <div className="text-[10px] text-slate-400">ROOF STATUS</div>
          <div className="text-[11px] font-bold text-sky-300 leading-tight mt-0.5 whitespace-nowrap">
            {roofType}
          </div>
        </div>
        <div className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-2.5 py-2 min-w-0">
          <div className="text-[10px] text-slate-400">PLAYING SURFACE</div>
          <div
            className="text-[11px] font-bold text-emerald-400 leading-tight mt-0.5 whitespace-nowrap"
            title={playingSurfaceTooltip}
          >
            {playingSurfaceLabel}
          </div>
        </div>
        <div className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-2.5 py-2 min-w-0">
          <div className="text-[10px] text-slate-400">LUXURY SUITES</div>
          <div
            className="text-[11px] font-bold text-amber-300 leading-tight mt-0.5 whitespace-nowrap"
            title={`${suiteBoxesCount} Luxury Suites (${state.stadium.suiteCap.toLocaleString()} VIP Capacity)`}
          >
            {suiteBoxesCount} Suites ({suiteCapCompactK})
          </div>
        </div>
        <div className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-2.5 py-2 min-w-0">
          <div className="text-[10px] text-slate-400">BOWL HOST GRADE</div>
          <div
            className="text-[11px] font-bold text-white leading-tight mt-0.5 whitespace-nowrap"
            title={gridironBowlHostGrade}
          >
            {gridironBowlHostGrade}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// COMMERCIAL BRANDING v7.0.2: COMIC-NOIR SKYBOX KEY ART BACKDROP LAYER
// - Replaces legacy coach/player SVG silhouettes across Startup Hub & Workspace
// - Live-synced with Developer Vault Key Art override via useBrandAssets()
// - Responsive: hidden md:block (768px+ Laptops, Tablets & Desktops)
// ============================================================================

export interface NoirStudioSilhouetteBackdropProps {
  team: {
    id: string;
    abbr: string;
    city: string;
    name: string;
    color: string;
    primary?: string;
    secondary?: string;
    accent?: string;
  };
  isLightMode?: boolean;
  /** Living World v7.0.5: explicit 3-theme mode support */
  themeMode?: 'OBSIDIAN_DARK' | 'MIDNIGHT_SLATE' | 'BROADCAST_DAYLIGHT';
  /** Optional class override (e.g. absolute inside Home Hub modal vs fixed on workspace) */
  positionClass?: string;
  /** Startup Home Hub uses richer visibility; Workspace uses tuned glass backdrop */
  variant?: 'startup' | 'workspace';
}

export const NoirStudioSilhouetteBackdrop: React.FC<NoirStudioSilhouetteBackdropProps> = ({
  team,
  isLightMode = false,
  themeMode,
  positionClass = 'fixed inset-0',
  variant = 'workspace',
}) => {
  const { assets: brandAssets } = useBrandAssets();
  const [keyArtFailed, setKeyArtFailed] = useState<boolean>(false);

  useEffect(() => {
    setKeyArtFailed(false);
  }, [brandAssets.keyArtUrl]);

  const resolvedTheme: 'OBSIDIAN_DARK' | 'MIDNIGHT_SLATE' | 'BROADCAST_DAYLIGHT' =
    themeMode || (isLightMode ? 'BROADCAST_DAYLIGHT' : 'OBSIDIAN_DARK');
  const isLight = resolvedTheme === 'BROADCAST_DAYLIGHT';
  const isSlate = resolvedTheme === 'MIDNIGHT_SLATE';
  const isStartup = variant === 'startup';

  const primaryHex = team.primary || team.color || '#10b981';
  const accentHex = isSlate ? '#38bdf8' : isLight ? '#0f172a' : '#f59e0b';
  const rimHex = isSlate ? '#22d3ee' : isLight ? '#334155' : '#10b981';

  const imageOpacityClass = isStartup
    ? isLight
      ? 'opacity-[0.14] grayscale contrast-125'
      : isSlate
      ? 'opacity-[0.38]'
      : 'opacity-[0.44]'
    : isLight
    ? 'opacity-[0.055] grayscale contrast-110'
    : isSlate
    ? 'opacity-[0.26]'
    : 'opacity-[0.28]';

  const svgOpacityClass = isStartup
    ? isLight
      ? 'opacity-[0.14]'
      : isSlate
      ? 'opacity-[0.34]'
      : 'opacity-[0.38]'
    : isLight
    ? 'opacity-[0.05]'
    : isSlate
    ? 'opacity-[0.28]'
    : 'opacity-[0.30]';

  return (
    <div
      data-testid="desktop-noir-silhouette-backdrop"
      data-backdrop-theme={isLight ? 'light' : isSlate ? 'slate' : 'dark'}
      data-backdrop-style={isLight ? 'blueprint-ink' : 'obsidian-noir'}
      data-backdrop-variant={variant}
      aria-hidden="true"
      className={`hidden md:block ${positionClass} pointer-events-none select-none z-0 overflow-hidden`}
    >
      {/* Base Atmospheric Canvas */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 90% 70% at 50% 18%, #f8fafc 0%, #e2e8f0 68%, #cbd5e1 100%)'
            : isSlate
            ? 'radial-gradient(ellipse 90% 75% at 50% 18%, #162544 0%, #0f172a 62%, #091020 100%)'
            : 'radial-gradient(ellipse 90% 75% at 50% 18%, #111827 0%, #060911 64%, #02050b 100%)',
        }}
      />

      {/* Comic-Noir Stadium Key Art Image Layer (v7.4.4: legacy ghost SVG silhouettes removed cleanly) */}
      {!keyArtFailed ? (
        <img
          src={brandAssets.keyArtUrl}
          alt=""
          referrerPolicy="no-referrer"
          data-testid="skybox-key-art-backdrop-img"
          onError={() => setKeyArtFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ${imageOpacityClass}`}
        />
      ) : (
        <div
          data-testid="skybox-key-art-backdrop-img"
          className="absolute inset-0 pointer-events-none"
        />
      )}

      {/* Subtle Edge-Only Legibility Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 84% 78% at 50% 42%, rgba(248,250,252,0.08) 0%, rgba(241,245,249,0.34) 74%, rgba(226,232,240,0.52) 100%)'
            : isSlate
            ? 'radial-gradient(ellipse 84% 78% at 50% 42%, rgba(15,23,42,0.10) 0%, rgba(15,23,42,0.36) 72%, rgba(9,16,32,0.58) 100%)'
            : 'radial-gradient(ellipse 84% 78% at 50% 42%, rgba(2,6,23,0.08) 0%, rgba(2,6,23,0.36) 72%, rgba(2,6,23,0.58) 100%)',
        }}
      />
    </div>
  );
};

