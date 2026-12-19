import { useState } from 'react';
import type { CharacterDossier } from '../core';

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
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-16 h-16 text-lg'
      : 'w-12 h-12 text-sm';

  const borderHex = accentHex ?? dossier?.accentHex ?? '#33FF66';
  const monogram =
    dossier?.monogram ??
    fallbackName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase();

  const portraitSrc = dossier?.portraitUrl
    ? `${import.meta.env.BASE_URL}${dossier.portraitUrl.replace(/^\//, '')}`
    : undefined;

  return (
    <div
      className={`${dims} relative shrink-0 overflow-hidden rounded border bg-[#0A0C10] flex items-center justify-center font-mono font-bold select-none`}
      style={{ borderColor: `${borderHex}66` }}
    >
      {portraitSrc && !imgFailed ? (
        <img
          src={portraitSrc}
          alt={dossier?.name ?? fallbackName}
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover object-top contrast-125 saturate-75 brightness-90 ${
            dossier.mirrored ? '-scale-x-100' : ''
          }`}
        />
      ) : (
        <span style={{ color: borderHex }}>{monogram}</span>
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,12,16,0.08) 0%, rgba(10,12,16,0.52) 100%)',
        }}
      />
    </div>
  );
}
