import React, { useEffect, useState } from 'react';
import { SCENE_ASSET_SLOTS, SceneAssetSlotId, useBrandAssets } from './brandAssetsStore';

export interface SceneArtBannerProps {
  sceneId: SceneAssetSlotId;
  imageUrlOverride?: string;
  alt?: string;
  heightClass?: string;
  teamColor?: string;
  isLightTheme?: boolean;
  className?: string;
  testId?: string;
  children?: React.ReactNode;
}

/**
 * Bespoke Comic-Noir Architectural SVG Fallbacks for every scene slot so
 * even scenes whose .webp hasn't been uploaded yet render with dramatic,
 * editorial-grade atmosphere and zero broken image frames.
 */
const ComicNoirSceneFallbackSvg: React.FC<{
  sceneId: SceneAssetSlotId;
  teamColor?: string;
}> = ({ sceneId, teamColor = '#10b981' }) => {
  if (sceneId === 'ownersSummit') {
    return (
      <svg viewBox="0 0 1280 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <linearGradient id="pbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b1324" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#332419" />
          </linearGradient>
          <linearGradient id="pbSun" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.18" />
            <stop offset="100%" stopColor={teamColor} stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <rect width="1280" height="360" fill="url(#pbSky)" />
        <rect width="1280" height="360" fill="url(#pbSun)" />
        {/* Ocean horizon & Palm Beach resort arches */}
        <rect x="0" y="235" width="1280" height="125" fill="#09101d" />
        <line x1="0" y1="235" x2="1280" y2="235" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="2" />
        {[120, 320, 520, 720, 920, 1120].map((x) => (
          <g key={x} opacity="0.55">
            <path d={`M ${x - 75} 360 L ${x - 75} 145 Q ${x} 70 ${x + 75} 145 L ${x + 75} 360`} fill="none" stroke="#94a3b8" strokeWidth="4" />
            <line x1={x - 75} y1="145" x2={x - 75} y2="360" stroke="#020617" strokeWidth="8" />
          </g>
        ))}
        {/* Palm silhouettes */}
        <path d="M 95 235 Q 110 160 130 105 M 130 105 Q 85 95 55 125 M 130 105 Q 170 90 198 118 M 130 105 Q 150 65 182 72" stroke="#020617" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M 1185 235 Q 1165 160 1145 108 M 1145 108 Q 1100 95 1072 122 M 1145 108 Q 1185 92 1218 118" stroke="#020617" strokeWidth="7" fill="none" strokeLinecap="round" />
        {/* Boardroom mahogany table silhouette */}
        <polygon points="240,360 360,268 920,268 1040,360" fill="#0f172a" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2" />
      </svg>
    );
  }

  if (sceneId === 'pressConference') {
    return (
      <svg viewBox="0 0 1280 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <radialGradient id="pcSpot" cx="50%" cy="22%" r="65%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#0f172a" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width="1280" height="360" fill="url(#pcSpot)" />
        {/* Step-and-repeat backdrop grid */}
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={i * 96} y1="0" x2={i * 96} y2="360" stroke="#334155" strokeOpacity="0.22" strokeWidth="1" />
        ))}
        {/* Dramatic studio spotlights */}
        <polygon points="180,0 440,360 220,360" fill="#e2e8f0" opacity="0.06" />
        <polygon points="1100,0 840,360 1060,360" fill="#38bdf8" opacity="0.07" />
        {/* Podium & microphone cluster silhouette */}
        <rect x="570" y="210" width="140" height="150" rx="6" fill="#090f1d" stroke={teamColor} strokeOpacity="0.6" strokeWidth="2.5" />
        <path d="M 605 210 Q 615 170 632 162 M 640 210 L 640 156 M 675 210 Q 665 170 648 162" stroke="#cbd5e1" strokeWidth="3" fill="none" />
        <circle cx="632" cy="160" r="5" fill="#f8fafc" />
        <circle cx="640" cy="154" r="5" fill="#f8fafc" />
        <circle cx="648" cy="160" r="5" fill="#f8fafc" />
        {/* Camera flash flares in foreground crowd */}
        {[170, 310, 960, 1110].map((cx, idx) => (
          <circle key={cx} cx={cx} cy={275 + (idx % 2) * 20} r="18" fill="#ffffff" opacity="0.14" />
        ))}
      </svg>
    );
  }

  if (sceneId === 'honorsGala') {
    return (
      <svg viewBox="0 0 1280 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <radialGradient id="galaGlow" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#1e1b2e" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#05070e" />
          </radialGradient>
        </defs>
        <rect width="1280" height="360" fill="url(#galaGlow)" />
        {/* Stage curtains & golden beams */}
        <polygon points="640,-20 420,360 860,360" fill="#fbbf24" opacity="0.1" />
        <polygon points="240,0 520,360 360,360" fill="#fde68a" opacity="0.06" />
        <polygon points="1040,0 760,360 920,360" fill="#fde68a" opacity="0.06" />
        {/* Championship Trophy Silhouette */}
        <g transform="translate(640, 185)" opacity="0.82">
          <polygon points="-28,110 28,110 18,35 -18,35" fill="#b45309" stroke="#fde68a" strokeWidth="2" />
          <ellipse cx="0" cy="-12" rx="22" ry="38" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2.5" />
          <line x1="-8" y1="-22" x2="8" y2="-22" stroke="#fffbeb" strokeWidth="2" />
          <line x1="-8" y1="-12" x2="8" y2="-12" stroke="#fffbeb" strokeWidth="2" />
          <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#fffbeb" strokeWidth="2" />
        </g>
        <rect x="0" y="295" width="1280" height="65" fill="#070a12" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="2" />
      </svg>
    );
  }

  // Architectural Noir fallback for Stadium / Practice / Owner Suite / Draft War Room
  return (
    <svg viewBox="0 0 1280 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="archBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#090f1d" />
          <stop offset="55%" stopColor="#131e33" />
          <stop offset="100%" stopColor="#050811" />
        </linearGradient>
        <radialGradient id="archGlow" cx="50%" cy="20%" r="70%">
          <stop offset="0%" stopColor={teamColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1280" height="360" fill="url(#archBg)" />
      <rect width="1280" height="360" fill="url(#archGlow)" />
      <ellipse cx="640" cy="245" rx="420" ry="96" fill="none" stroke="#334155" strokeWidth="3" />
      <ellipse cx="640" cy="245" rx="280" ry="56" fill="#064e3b" fillOpacity="0.35" stroke="#34d399" strokeOpacity="0.45" strokeWidth="2" />
      <line x1="200" y1="245" x2="1080" y2="245" stroke="#475569" strokeOpacity="0.35" strokeDasharray="8 6" />
    </svg>
  );
};

export const SceneArtBanner: React.FC<SceneArtBannerProps> = ({
  sceneId,
  imageUrlOverride,
  alt,
  heightClass = 'h-40 sm:h-48',
  teamColor,
  isLightTheme = false,
  className = '',
  testId,
  children,
}) => {
  const { assets } = useBrandAssets();
  const src = imageUrlOverride || assets.sceneUrls[sceneId];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  return (
    <div
      data-testid={testId || `scene-art-banner-${sceneId}`}
      className={`scene-art-banner relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-800/80 bg-[#060911] select-none ${className}`}
    >
      {/* Team-color subtle ambient glow */}
      {teamColor && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background: `radial-gradient(ellipse 75% 55% at 50% 0%, ${teamColor}, transparent 72%)`,
            opacity: isLightTheme ? 0.1 : 0.2,
          }}
        />
      )}

      {/* Scene Image (Lazy + Async Decoded) or Graceful Comic-Noir SVG Fallback */}
      {!imgFailed && src ? (
        <img
          src={src}
          alt={
            alt ||
            SCENE_ASSET_SLOTS.find((s) => s.slot === sceneId)?.title ||
            'Gridiron Mogul Scene'
          }
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full">
          <ComicNoirSceneFallbackSvg sceneId={sceneId} teamColor={teamColor} />
        </div>
      )}

      {/* Measured Contrast Scrim so foreground text/overlays remain 100% crisp across Dark, Midnight & Light */}
      <div
        aria-hidden="true"
        className="scene-art-banner-scrim pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#050811]/92 via-[#070d1a]/42 to-[#050811]/30"
      />

      {/* Optional Foreground Content / Floating Zone Callouts */}
      {children && (
        <div className="relative z-[3] w-full h-full flex flex-col justify-end p-3.5 sm:p-4">
          {children}
        </div>
      )}
    </div>
  );
};
