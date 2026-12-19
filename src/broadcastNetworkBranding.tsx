import React from 'react';
import type { BroadcastSlotId } from './types';

export type BroadcastNetworkBrandId =
  | 'ESN'
  | 'SBC'
  | 'AETHER'
  | 'CINESTREAM'
  | 'NETWORK1'
  | 'APEX'
  | 'METRO';

export interface BroadcastNetworkBrand {
  id: BroadcastNetworkBrandId;
  shortName: string;
  displayName: string;
  windowLabel: string;
  accentHex: string;
  borderHex: string;
  softBorderHex: string;
  badgeBgRgba: string;
  glowRgba: string;
  textHex: string;
  textClass: string;
}

export const NETWORK_BRANDING: Record<BroadcastNetworkBrandId, BroadcastNetworkBrand> = {
  ESN: {
    id: 'ESN',
    shortName: 'ESN',
    displayName: 'ESN Monday Night Primetime',
    windowLabel: 'Monday Night Primetime',
    accentHex: '#E50914',
    borderHex: 'rgba(229, 9, 20, 0.58)',
    softBorderHex: 'rgba(229, 9, 20, 0.34)',
    badgeBgRgba: 'rgba(229, 9, 20, 0.16)',
    glowRgba: 'rgba(229, 9, 20, 0.22)',
    textHex: '#FCA5A5',
    textClass: 'text-rose-300',
  },
  SBC: {
    id: 'SBC',
    shortName: 'SBC',
    displayName: 'SBC Sunday Night Showcase',
    windowLabel: 'Sunday Night Showcase',
    accentHex: '#F59E0B',
    borderHex: 'rgba(245, 158, 11, 0.58)',
    softBorderHex: 'rgba(245, 158, 11, 0.34)',
    badgeBgRgba: 'rgba(245, 158, 11, 0.16)',
    glowRgba: 'rgba(245, 158, 11, 0.20)',
    textHex: '#FDE68A',
    textClass: 'text-amber-300',
  },
  AETHER: {
    id: 'AETHER',
    shortName: 'AETHER',
    displayName: 'Aether Thursday Night Prime',
    windowLabel: 'Thursday Night Prime',
    accentHex: '#06B6D4',
    borderHex: 'rgba(6, 182, 212, 0.58)',
    softBorderHex: 'rgba(6, 182, 212, 0.34)',
    badgeBgRgba: 'rgba(6, 182, 212, 0.16)',
    glowRgba: 'rgba(6, 182, 212, 0.22)',
    textHex: '#67E8F9',
    textClass: 'text-cyan-300',
  },
  CINESTREAM: {
    id: 'CINESTREAM',
    shortName: 'CINESTREAM GLOBAL',
    displayName: 'CineStream Global',
    windowLabel: 'Global Holiday Showcase',
    accentHex: '#8B5CF6',
    borderHex: 'rgba(139, 92, 246, 0.58)',
    softBorderHex: 'rgba(139, 92, 246, 0.34)',
    badgeBgRgba: 'rgba(139, 92, 246, 0.16)',
    glowRgba: 'rgba(139, 92, 246, 0.22)',
    textHex: '#C4B5FD',
    textClass: 'text-purple-300',
  },
  NETWORK1: {
    id: 'NETWORK1',
    shortName: 'NETWORK 1 NATIONAL',
    displayName: 'Network 1 National',
    windowLabel: 'Thanksgiving Classic',
    accentHex: '#60A5FA',
    borderHex: 'rgba(96, 165, 250, 0.58)',
    softBorderHex: 'rgba(96, 165, 250, 0.34)',
    badgeBgRgba: 'rgba(96, 165, 250, 0.16)',
    glowRgba: 'rgba(96, 165, 250, 0.22)',
    textHex: '#BFDBFE',
    textClass: 'text-sky-300',
  },
  APEX: {
    id: 'APEX',
    shortName: 'APEX PRIME',
    displayName: 'Apex Prime Global',
    windowLabel: 'National 4:25 PM / Black Friday',
    accentHex: '#3B82F6',
    borderHex: 'rgba(59, 130, 246, 0.58)',
    softBorderHex: 'rgba(59, 130, 246, 0.34)',
    badgeBgRgba: 'rgba(59, 130, 246, 0.16)',
    glowRgba: 'rgba(59, 130, 246, 0.22)',
    textHex: '#93C5FD',
    textClass: 'text-sky-300',
  },
  METRO: {
    id: 'METRO',
    shortName: 'METRO GRIDIRON',
    displayName: 'Metro Gridiron Network',
    windowLabel: 'Regional 1:00 PM Sunday',
    accentHex: '#10B981',
    borderHex: 'rgba(16, 185, 129, 0.55)',
    softBorderHex: 'rgba(16, 185, 129, 0.32)',
    badgeBgRgba: 'rgba(16, 185, 129, 0.15)',
    glowRgba: 'rgba(16, 185, 129, 0.20)',
    textHex: '#6EE7B7',
    textClass: 'text-emerald-300',
  },
};

export function resolveBroadcastNetworkBrand(
  slot?: BroadcastSlotId | string | null,
  networkName?: string | null
): BroadcastNetworkBrand {
  const net = String(networkName || '').trim();
  const s = String(slot || '').trim().toUpperCase();

  // 1. Explicit high-signal network name matches
  if (/cinestream|netflix/i.test(net)) return NETWORK_BRANDING.CINESTREAM;
  if (/network\s*1|\bgbn\b|gridiron broadcast network/i.test(net)) return NETWORK_BRANDING.NETWORK1;
  if (/apex|foxtrot|\bafbn\b/i.test(net)) return NETWORK_BRANDING.APEX;
  if (/\besn\b|monday night/i.test(net)) return NETWORK_BRANDING.ESN;
  if (/\bsbc\b|sunday night/i.test(net)) return NETWORK_BRANDING.SBC;
  if (/aether|thursday night/i.test(net)) return NETWORK_BRANDING.AETHER;

  // 2. Canonical BroadcastSlotId matches
  if (s === 'MNF') return NETWORK_BRANDING.ESN;
  if (s === 'SNF' || s === 'THANKSGIVING_NIGHT_NBC' || s === 'WEEK18_GAME272') {
    return NETWORK_BRANDING.SBC;
  }
  if (s === 'TNF') return NETWORK_BRANDING.AETHER;
  if (
    s === 'THANKSGIVING_EVE_NETFLIX' ||
    s === 'CHRISTMAS_NETFLIX' ||
    s === 'WEEK18_NETFLIX_SAT'
  ) {
    return NETWORK_BRANDING.CINESTREAM;
  }
  if (s === 'THANKSGIVING_EARLY_CBS') return NETWORK_BRANDING.NETWORK1;
  if (s === 'BLACK_FRIDAY_PRIME' || s === 'NATIONAL_425PM' || s === 'THANKSGIVING_LATE_FOX') {
    return NETWORK_BRANDING.APEX;
  }

  // 3. Regional / Vanguard fallback
  if (/metro gridiron|\bmgn\b|vanguard/i.test(net)) return NETWORK_BRANDING.METRO;
  return NETWORK_BRANDING.METRO;
}

export interface BroadcastNetworkLogoSvgProps {
  networkId: BroadcastNetworkBrandId;
  size?: number;
  className?: string;
}

/**
 * Crisp 20px-22px geometric SVG broadcast logo bug for every NFU partner network.
 * Pure vector paths with zero external assets or save-state footprint.
 */
export const BroadcastNetworkLogoSvg: React.FC<BroadcastNetworkLogoSvgProps> = ({
  networkId,
  size = 20,
  className = '',
}) => {
  const brand = NETWORK_BRANDING[networkId] || NETWORK_BRANDING.METRO;
  const color = brand.accentHex;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-testid={`network-logo-svg-${brand.id.toLowerCase()}`}
      data-network-brand={brand.id}
      className={`shrink-0 ${className}`.trim()}
    >
      {brand.id === 'ESN' && (
        <>
          {/* Crimson Red · Bold slanted broadcast block bars with razor speed-cut */}
          <rect x="1.5" y="2.5" width="21" height="19" rx="4" fill="#18090C" stroke={color} strokeWidth="1.5" />
          <polygon points="5.5,7 19.5,7 18.6,9.6 4.6,9.6" fill={color} />
          <polygon points="4.9,11.1 18.9,11.1 18.0,13.6 4.0,13.6" fill="#FFFFFF" />
          <polygon points="4.3,15.1 18.3,15.1 17.4,17.6 3.4,17.6" fill={color} />
        </>
      )}

      {brand.id === 'SBC' && (
        <>
          {/* Broadcast Gold · 3-feather signal arc */}
          <rect x="1.5" y="2.5" width="21" height="19" rx="4" fill="#191306" stroke={color} strokeWidth="1.5" />
          <path d="M12 16.5 L6.2 9.2 C5.6 8.3 6.5 7.2 7.5 7.7 L11.4 13.8 Z" fill="#FDE68A" />
          <path d="M12 16.2 L10.6 7.0 C10.6 5.9 13.4 5.9 13.4 7.0 L12 16.2 Z" fill={color} />
          <path d="M12 16.5 L17.8 9.2 C18.4 8.3 17.5 7.2 16.5 7.7 L12.6 13.8 Z" fill="#FBBF24" />
          <path d="M6.5 17.8 Q12 15.6 17.5 17.8" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}

      {brand.id === 'AETHER' && (
        <>
          {/* Electric Teal · Minimalist orbital swoosh */}
          <rect x="1.5" y="2.5" width="21" height="19" rx="4" fill="#06181E" stroke={color} strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="7.8"
            ry="3.6"
            transform="rotate(-24 12 12)"
            stroke={color}
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12" r="2.6" fill="#ECFEFF" />
          <circle cx="17.8" cy="8.8" r="1.4" fill={color} />
        </>
      )}

      {brand.id === 'CINESTREAM' && (
        <>
          {/* Royal Violet · Clean globe-grid ring */}
          <rect x="1.5" y="2.5" width="21" height="19" rx="4" fill="#120B24" stroke={color} strokeWidth="1.5" />
          <circle cx="12" cy="12" r="6.4" stroke={color} strokeWidth="1.6" />
          <ellipse cx="12" cy="12" rx="3.1" ry="6.4" stroke="#DDD6FE" strokeWidth="1.25" />
          <line x1="5.8" y1="12" x2="18.2" y2="12" stroke="#DDD6FE" strokeWidth="1.25" />
          <path d="M7.2 8.7 Q12 10.2 16.8 8.7" stroke={color} strokeWidth="1.15" />
          <path d="M7.2 15.3 Q12 13.8 16.8 15.3" stroke={color} strokeWidth="1.15" />
        </>
      )}

      {brand.id === 'NETWORK1' && (
        <>
          {/* Classic Broadcast Navy/Silver · Sharp numeral-1 shield */}
          <path
            d="M12 2.4 L20.2 5.4 V12.4 C20.2 16.9 16.7 20.1 12 21.6 C7.3 20.1 3.8 16.9 3.8 12.4 V5.4 Z"
            fill="#0B172A"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M10.1 9.1 L12.5 7.4 H13.8 V16.4 H11.5 V9.8 L10.1 10.7 Z"
            fill="#F8FAFC"
          />
          <rect x="9.6" y="16.2" width="5.2" height="1.4" rx="0.6" fill={color} />
        </>
      )}

      {brand.id === 'APEX' && (
        <>
          {/* Steel Blue · Chevron apex shield */}
          <path
            d="M12 2.4 L20.2 5.4 V12.4 C20.2 16.9 16.7 20.1 12 21.6 C7.3 20.1 3.8 16.9 3.8 12.4 V5.4 Z"
            fill="#0A1426"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polyline
            points="7.2,13.3 12,8.1 16.8,13.3"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="8.5,16.5 12,12.7 15.5,16.5"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {brand.id === 'METRO' && (
        <>
          {/* Classic Emerald · Clean gridiron emblem */}
          <rect x="1.5" y="2.5" width="21" height="19" rx="4" fill="#071B15" stroke={color} strokeWidth="1.5" />
          <path
            d="M5.4 12 C7.4 7.7 16.6 7.7 18.6 12 C16.6 16.3 7.4 16.3 5.4 12 Z"
            fill="rgba(16, 185, 129, 0.22)"
            stroke={color}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="8.7" y1="12" x2="15.3" y2="12" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="10.4" y1="10.6" x2="10.4" y2="13.4" stroke="#ECFDF5" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="12" y1="10.4" x2="12" y2="13.6" stroke="#ECFDF5" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="13.6" y1="10.6" x2="13.6" y2="13.4" stroke="#ECFDF5" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
