/**
 * Bespoke Geopolitical Comic-Book Noir SVG Portrait Generator for The Situation Room.
 * Renders crisp, high-contrast procedural portraits tailored to each role:
 * - Presidents & VPs (tailored dark suits, flag lapel pins, executive rim lighting)
 * - SecState & Congressional leaders (diplomatic / Capitol Hill styling, optional glasses)
 * - 5 Joint Chiefs (dress military uniforms with branch insignia & hue accents)
 * - Intel / DNI & Press Corps (briefing headsets / sharp modern collars)
 * - Syndicate Leaders & Operatives (shadowed silhouettes, surveillance scanlines, crimson/amber)
 * Zero external image dependencies — works flawlessly in both Bunker Dark & Daylight themes.
 */

import type { CharacterDossier } from '../core';

type RoleArchetype =
  | 'POTUS'
  | 'VP'
  | 'SEC_STATE'
  | 'CONGRESS'
  | 'MILITARY_SPACE'
  | 'MILITARY_AIR'
  | 'MILITARY_NAVY'
  | 'MILITARY_MARINES'
  | 'MILITARY_ARMY'
  | 'INTEL'
  | 'PRESS'
  | 'SYNDICATE'
  | 'SECDEF';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function classifyRole(dossier?: CharacterDossier, fallbackName = ''): RoleArchetype {
  const hay = `${dossier?.id ?? ''} ${dossier?.title ?? ''} ${dossier?.faction ?? ''} ${fallbackName}`.toLowerCase();

  if (hay.includes('crimson') || hay.includes('black static') || hay.includes('iron crescent') || hay.includes('syn-') || dossier?.clearance === 'HOSTILE') {
    return 'SYNDICATE';
  }
  if (hay.includes('space force') || hay.includes('space operations')) return 'MILITARY_SPACE';
  if (hay.includes('air force')) return 'MILITARY_AIR';
  if (hay.includes('navy') || hay.includes('naval')) return 'MILITARY_NAVY';
  if (hay.includes('marine')) return 'MILITARY_MARINES';
  if (hay.includes('army') || hay.includes('joint chiefs') || hay.includes('cjcs')) return 'MILITARY_ARMY';
  if (hay.includes('president') && !hay.includes('vice')) return 'POTUS';
  if (hay.includes('vice president') || hay.includes('stakeholder-vp')) return 'VP';
  if (hay.includes('state') || hay.includes('foggy')) return 'SEC_STATE';
  if (hay.includes('speaker') || hay.includes('house') || hay.includes('senate') || hay.includes('leader') || hay.includes('capitol')) {
    return 'CONGRESS';
  }
  if (hay.includes('press') || hay.includes('correspondent') || hay.includes('media') || hay.includes('gnn') || hay.includes('pnn') || hay.includes('ms-now')) {
    return 'PRESS';
  }
  if (hay.includes('dni') || hay.includes('intelligence') || hay.includes('cia') || hay.includes('cyber')) {
    return 'INTEL';
  }
  return 'SECDEF';
}

const ROLE_PALETTE: Record<
  RoleArchetype,
  { bgTop: string; bgBot: string; rim: string; suit: string; collar: string; accent: string; badge: string }
> = {
  POTUS: {
    bgTop: '#161D2D',
    bgBot: '#090C12',
    rim: '#FFB000',
    suit: '#111827',
    collar: '#E5E7EB',
    accent: '#B91C1C',
    badge: 'POTUS',
  },
  VP: {
    bgTop: '#1A1C2E',
    bgBot: '#090B12',
    rim: '#F59E0B',
    suit: '#171E2E',
    collar: '#F1F5F9',
    accent: '#1D4ED8',
    badge: 'VP',
  },
  SEC_STATE: {
    bgTop: '#122433',
    bgBot: '#081017',
    rim: '#38BDF8',
    suit: '#1E293B',
    collar: '#F8FAFC',
    accent: '#0284C7',
    badge: 'STATE',
  },
  CONGRESS: {
    bgTop: '#211930',
    bgBot: '#0B0912',
    rim: '#A78BFA',
    suit: '#1B1F2E',
    collar: '#F1F5F9',
    accent: '#7C3AED',
    badge: 'HILL',
  },
  MILITARY_SPACE: {
    bgTop: '#0E1C2B',
    bgBot: '#060A10',
    rim: '#38BDF8',
    suit: '#111827',
    collar: '#38BDF8',
    accent: '#33FF66',
    badge: 'USSF',
  },
  MILITARY_AIR: {
    bgTop: '#122030',
    bgBot: '#070C12',
    rim: '#60A5FA',
    suit: '#1E2B3D',
    collar: '#93C5FD',
    accent: '#60A5FA',
    badge: 'USAF',
  },
  MILITARY_NAVY: {
    bgTop: '#0E1729',
    bgBot: '#060A12',
    rim: '#FBBF24',
    suit: '#0F172A',
    collar: '#E2E8F0',
    accent: '#FBBF24',
    badge: 'USN',
  },
  MILITARY_MARINES: {
    bgTop: '#211216',
    bgBot: '#0B0709',
    rim: '#F87171',
    suit: '#15201A',
    collar: '#DC2626',
    accent: '#FBBF24',
    badge: 'USMC',
  },
  MILITARY_ARMY: {
    bgTop: '#141F17',
    bgBot: '#080D09',
    rim: '#33FF66',
    suit: '#1F2B21',
    collar: '#D4B978',
    accent: '#33FF66',
    badge: 'USA',
  },
  INTEL: {
    bgTop: '#0F221C',
    bgBot: '#060D0B',
    rim: '#33FF66',
    suit: '#111827',
    collar: '#94A3B8',
    accent: '#33FF66',
    badge: 'IC',
  },
  PRESS: {
    bgTop: '#241422',
    bgBot: '#0C080C',
    rim: '#F43F5E',
    suit: '#1F2430',
    collar: '#E2E8F0',
    accent: '#F43F5E',
    badge: 'PRESS',
  },
  SYNDICATE: {
    bgTop: '#2B0D0D',
    bgBot: '#090404',
    rim: '#FF3B30',
    suit: '#140E0E',
    collar: '#2D1414',
    accent: '#FF3B30',
    badge: 'HOST',
  },
  SECDEF: {
    bgTop: '#132018',
    bgBot: '#070B09',
    rim: '#33FF66',
    suit: '#111827',
    collar: '#F1F5F9',
    accent: '#33FF66',
    badge: 'SECDEF',
  },
};

const SKIN_TONES = ['#E6C4A6', '#D5A984', '#C08A63', '#9E6B47', '#F0D5BC', '#7C4F32'];
const HAIR_TONES = ['#1A1D24', '#332924', '#5A4A42', '#7C8594', '#CBD5E1', '#2B2118'];

interface NoirPortraitProps {
  dossier?: CharacterDossier;
  fallbackName?: string;
  size?: 'sm' | 'md' | 'lg';
  accentHex?: string;
}

export function NoirPortrait({
  dossier,
  fallbackName = 'NSC',
  size = 'md',
  accentHex,
}: NoirPortraitProps) {
  const role = classifyRole(dossier, fallbackName);
  const pal = ROLE_PALETTE[role];
  const subjectName = dossier?.name ?? fallbackName;
  const seed = hashStr(`${dossier?.id ?? ''}:${subjectName}`);
  const borderHex = accentHex ?? pal.rim;
  const isFemale =
    /\b(eleanor|claire|denise|priya|hannah|helena|patricia|evelyn|katherine|nadia|irina|maya|elena|mei-ling|sora)\b/i.test(
      subjectName
    )
      ? true
      : /\b(marcus|david|arthur|grant|julian|thomas|robert|rafael|chance|bret|devon|henry|alexei|suleiman|imad|tariq|viktor|faisal|rami|jordan)\b/i.test(
          subjectName
        )
      ? false
      : dossier?.gender === 'female';
  const isSyndicate = role === 'SYNDICATE';
  const isMilitary = role.startsWith('MILITARY_');
  const isExecutive = role === 'POTUS' || role === 'VP' || role === 'SECDEF';
  const hasGlasses = !isSyndicate && (seed % 3 === 0 || role === 'SEC_STATE' || role === 'INTEL');
  const skin = isSyndicate ? '#231A1A' : SKIN_TONES[seed % SKIN_TONES.length];
  const hair = isSyndicate ? '#0E0909' : HAIR_TONES[(seed >>> 3) % HAIR_TONES.length];
  const gradId = `noir-bg-${seed}`;
  const clipId = `noir-clip-${seed}`;

  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-20 h-20'
      : 'w-12 h-12';

  return (
    <div
      className={`${dims} relative shrink-0 overflow-hidden rounded border bg-[#0A0C10] select-none`}
      style={{ borderColor: `${borderHex}88`, boxShadow: `inset 0 0 12px ${borderHex}22` }}
      title={dossier?.name ?? fallbackName}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full block"
        role="img"
        aria-label={dossier?.name ?? fallbackName}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.bgTop} />
            <stop offset="100%" stopColor={pal.bgBot} />
          </linearGradient>
          <clipPath id={clipId}>
            <rect width="100" height="100" rx="4" />
          </clipPath>
          <pattern id={`scan-${seed}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="1" fill={borderHex} fillOpacity="0.18" />
          </pattern>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Noir Backdrop */}
          <rect width="100" height="100" fill={`url(#${gradId})`} />

          {/* Subtle Radial Key Light Behind Head */}
          <circle cx="50" cy="40" r="32" fill={borderHex} opacity={isSyndicate ? '0.18' : '0.12'} />

          {/* Tactical Horizontal Grid Lines for Intel / Syndicate */}
          {(isSyndicate || role === 'INTEL') && (
            <g stroke={borderHex} strokeOpacity="0.16" strokeWidth="0.8">
              <line x1="0" y1="20" x2="100" y2="20" />
              <line x1="0" y1="40" x2="100" y2="40" />
              <line x1="0" y1="60" x2="100" y2="60" />
              <line x1="0" y1="80" x2="100" y2="80" />
            </g>
          )}

          {/* Shoulders & Tailored Suit / Military Uniform */}
          <path
            d="M10 102 C14 75 30 68 50 68 C70 68 86 75 90 102 Z"
            fill={pal.suit}
            stroke={borderHex}
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />

          {/* Lapels / Shirt / Tie */}
          {isMilitary ? (
            <>
              <polygon points="50,68 38,88 50,96 62,88" fill="#0B0F17" />
              {/* Military Rank Bars & Shoulder Epaulettes */}
              <rect x="20" y="72" width="12" height="4" rx="1" fill={pal.accent} />
              <rect x="68" y="72" width="12" height="4" rx="1" fill={pal.accent} />
              {/* Service Ribbon Rack */}
              <rect x="57" y="84" width="14" height="3" fill="#EF4444" />
              <rect x="57" y="87" width="14" height="2.5" fill="#FBBF24" />
              <rect x="57" y="89.5" width="14" height="2.5" fill="#3B82F6" />
              {/* Branch Stars / Insignia */}
              <circle cx="34" cy="86" r="2.2" fill={pal.accent} />
              <circle cx="39" cy="86" r="2.2" fill={pal.accent} />
            </>
          ) : isSyndicate ? (
            <>
              {/* High Tactical Collar */}
              <path
                d="M32 72 L50 84 L68 72 L64 100 L36 100 Z"
                fill="#0D0707"
                stroke="#FF3B30"
                strokeWidth="0.9"
                strokeOpacity="0.5"
              />
            </>
          ) : (
            <>
              <polygon points="40,68 50,95 60,68" fill={pal.collar} />
              <polygon points="47,70 53,70 52,96 48,96" fill={pal.accent} />
              {/* Lapel edges */}
              <path d="M40 68 L30 78 L42 98" fill="none" stroke="#334155" strokeWidth="1.5" />
              <path d="M60 68 L70 78 L58 98" fill="none" stroke="#334155" strokeWidth="1.5" />
              {/* Executive Flag Lapel Pin */}
              {isExecutive && (
                <g>
                  <rect x="61" y="77" width="7" height="4.5" rx="0.5" fill="#DC2626" />
                  <rect x="61" y="77" width="3" height="2.5" fill="#1D4ED8" />
                </g>
              )}
            </>
          )}

          {/* Neck */}
          <rect x="43" y="55" width="14" height="16" rx="4" fill={skin} />
          <rect x="43" y="55" width="14" height="7" fill="#000000" opacity="0.24" />

          {/* Back Hair (for female silhouettes) */}
          {isFemale && !isSyndicate && (
            <path
              d="M31 36 C28 52 29 66 36 72 L64 72 C71 66 72 52 69 36 Z"
              fill={hair}
            />
          )}

          {/* Head */}
          <ellipse cx="50" cy="40" rx="16.5" ry="20" fill={skin} />

          {/* Comic-Noir Hard Side Shadow */}
          <path
            d="M50 20 A16.5 20 0 0 1 66.5 40 A16.5 20 0 0 1 50 60 L50 20 Z"
            fill="#000000"
            opacity={isSyndicate ? '0.45' : '0.26'}
          />

          {/* Hair / Military Peaked Cap / Syndicate Hood */}
          {isSyndicate ? (
            <path
              d="M27 42 C27 21 38 14 50 14 C62 14 73 21 73 42 L68 38 C64 25 36 25 32 38 Z"
              fill="#0A0505"
              stroke="#FF3B30"
              strokeWidth="0.9"
              strokeOpacity="0.65"
            />
          ) : isMilitary ? (
            <>
              {/* Crisp Dress Military Cap */}
              <path
                d="M30 28 C30 16 70 16 70 28 L66 31 L34 31 Z"
                fill={pal.suit}
                stroke={pal.accent}
                strokeWidth="0.8"
              />
              <rect x="31" y="27" width="38" height="4" rx="1" fill="#090C12" />
              <circle cx="50" cy="22" r="2.6" fill={pal.accent} />
            </>
          ) : isFemale ? (
            <path
              d="M32 35 C32 19 68 19 68 35 C65 25 48 24 34 31 Z"
              fill={hair}
            />
          ) : (
            <g fill={hair}>
              <path d="M33 35 C32 18 68 18 67 35 L64 31 C61 25 44 24 35 30 Z" />
              <rect x="33" y="31" width="2.4" height="7" rx="1" />
              <rect x="64.6" y="31" width="2.4" height="7" rx="1" />
            </g>
          )}

          {/* Eyes / Noir Glasses / Syndicate Red Visor Slit */}
          {isSyndicate ? (
            <rect x="37" y="37" width="26" height="3.2" rx="1" fill="#FF3B30" opacity="0.88" />
          ) : (
            <>
              <line x1="39.5" y1="35.2" x2="47" y2="36" stroke={hair} strokeWidth="1.6" strokeLinecap="round" />
              <line x1="53" y1="36" x2="60.5" y2="35.2" stroke={hair} strokeWidth="1.6" strokeLinecap="round" />
              <ellipse cx="43.5" cy="39" rx="2.1" ry="1.4" fill="#0F172A" />
              <ellipse cx="56.5" cy="39" rx="2.1" ry="1.4" fill="#0F172A" />
              {hasGlasses && (
                <g fill="none" stroke="#CBD5E1" strokeWidth="1.4">
                  <rect x="38" y="35.5" width="10.5" height="7" rx="1.5" />
                  <rect x="51.5" y="35.5" width="10.5" height="7" rx="1.5" />
                  <line x1="48.5" y1="39" x2="51.5" y2="39" />
                </g>
              )}
              {/* Nose & Mouth Line */}
              <path d="M50 39 L49 46 L51.5 46" fill="none" stroke="#000000" strokeOpacity="0.35" strokeWidth="1" />
              <line x1="45" y1="51" x2="55" y2="50.5" stroke="#000000" strokeOpacity="0.48" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}

          {/* Rim Light Accent Edge */}
          <path
            d="M34 32 A16.5 20 0 0 0 42 56"
            fill="none"
            stroke={borderHex}
            strokeWidth="1.1"
            strokeOpacity="0.55"
          />

          {/* Subtle Scanline Overlay */}
          <rect width="100" height="100" fill={`url(#scan-${seed})`} opacity="0.45" />

          {/* Corner Classified Bracket & Tiny Role Badge (readable on md/lg) */}
          {size === 'lg' && (
            <g>
              <rect x="4" y="83" width="38" height="13" rx="2" fill="#0A0C10" fillOpacity="0.88" stroke={borderHex} strokeWidth="0.8" />
              <text
                x="23"
                y="92"
                textAnchor="middle"
                fontSize="7"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill={borderHex}
              >
                {pal.badge}
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
