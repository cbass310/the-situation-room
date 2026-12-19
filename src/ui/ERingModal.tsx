import { useEffect } from 'react';
import { Footprints, X } from 'lucide-react';
import { getDossier } from '../core';
import type { DefenseGameState, ERingEncounter } from '../domain/defense';
import { NoirPortrait } from './NoirPortrait';

interface ERingModalProps {
  state: DefenseGameState;
  encounter: ERingEncounter;
  movesLeft: number;
  onChoose: (choiceId: string) => void;
  onClose: () => void;
}

export function ERingModal({
  state,
  encounter,
  movesLeft,
  onChoose,
  onClose,
}: ERingModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dossier = getDossier(state.identities, encounter.speakerId);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="tactical-panel max-w-xl w-full rounded-lg border border-[#FFB000]/55 bg-[#0F131B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#232B3A] bg-[#131823] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#FFB000]">
            <Footprints className="w-4 h-4" />
            <span>WALK THE E-RING // {encounter.wing.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A] text-[#33FF66] font-bold">
              {movesLeft}/3 LEFT
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close E-Ring encounter"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded border border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <NoirPortrait
              dossier={dossier}
              fallbackName={encounter.speakerName}
              size="lg"
              accentHex="#FFB000"
            />
            <div className="min-w-0">
              <div className="font-display text-xl sm:text-2xl font-bold uppercase text-white leading-tight">
                {encounter.speakerName}
              </div>
              <div className="font-mono text-xs text-[#33FF66] mt-0.5">
                {encounter.speakerRole}
              </div>
              <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                OFF-THE-RECORD HALLWAY ENCOUNTER
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed bg-[#0A0C10] border border-[#232B3A] rounded p-3.5 italic">
            {encounter.prompt}
          </p>

          <div className="space-y-2">
            {encounter.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onChoose(ch.id)}
                className="w-full min-h-[54px] text-left p-3 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000] hover:bg-[#FFB000]/10 transition cursor-pointer space-y-0.5"
              >
                <div className="text-sm font-bold text-slate-100">{ch.label}</div>
                <div className="font-mono text-[11px] text-[#33FF66]">{ch.hint}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
