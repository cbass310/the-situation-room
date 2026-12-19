import { Radio } from 'lucide-react';
import { getTickerMessages, type CommsFeedState, type CommsPriority } from '../core';

interface ClassifiedCableTickerProps {
  comms: CommsFeedState;
}

const PRIORITY_COLORS: Record<CommsPriority, string> = {
  FLASHPOINT: 'text-[#FF3B30] border-[#FF3B30]/60 bg-[#FF3B30]/15',
  FLASH: 'text-[#FF3B30] border-[#FF3B30]/50 bg-[#FF3B30]/10',
  PRIORITY: 'text-[#FFB000] border-[#FFB000]/50 bg-[#FFB000]/10',
  INTEL: 'text-[#33FF66] border-[#33FF66]/45 bg-[#33FF66]/10',
  ROUTINE: 'text-slate-300 border-[#232B3A] bg-[#151A24]',
};

export function ClassifiedCableTicker({ comms }: ClassifiedCableTickerProps) {
  const items = getTickerMessages(comms, 14);
  const displayItems =
    items.length > 0
      ? items
      : [
          {
            id: 'boot-0',
            week: 1,
            stamp: 'T1 Y1 WK 01',
            priority: 'INTEL' as CommsPriority,
            category: 'INTEL' as const,
            source: 'NMCC',
            headline: 'Encrypted cable channels synchronized across all combatant commands.',
            unread: false,
          },
        ];

  // Duplicate list for seamless infinite scroll
  const doubled = [...displayItems, ...displayItems];

  return (
    <footer className="shrink-0 h-9 border-t border-[#232B3A] bg-[#080A0E] flex items-center overflow-hidden">
      <div className="shrink-0 h-full px-3 bg-[#11151D] border-r border-[#232B3A] flex items-center gap-1.5 z-10">
        <Radio className="w-3.5 h-3.5 text-[#33FF66] animate-pulse" />
        <span className="font-mono text-[10px] font-bold tracking-widest uppercase text-[#33FF66] whitespace-nowrap">
          CABLE FEED
        </span>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <div className="cable-ticker-track gap-6 px-4">
          {doubled.map((msg, idx) => (
            <div key={`${msg.id}-${idx}`} className="flex items-center gap-2 shrink-0 font-mono text-xs">
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${PRIORITY_COLORS[msg.priority]}`}
              >
                {msg.priority}
              </span>
              <span className="text-slate-500 text-[10px]">[{msg.stamp}]</span>
              <span className="text-slate-400 font-semibold">{msg.source}:</span>
              <span className="text-slate-200">{msg.headline}</span>
              <span className="text-[#232B3A] pl-3">///</span>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
