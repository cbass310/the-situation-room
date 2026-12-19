import { useEffect, useState } from 'react';
import { Newspaper, Radio, X } from 'lucide-react';
import {
  filterCommsByChannel,
  getTickerMessages,
  type CommsChannel,
  type CommsFeedState,
  type CommsMessage,
} from '../core';

interface ClassifiedCableTickerProps {
  comms: CommsFeedState;
}

const CHANNEL_BADGES: Record<
  CommsChannel,
  { label: string; badgeClass: string; textClass: string }
> = {
  GNN: {
    label: 'GNN',
    badgeClass: 'bg-red-600/20 border-red-500/70 text-red-400',
    textClass: 'text-red-400',
  },
  PNN: {
    label: 'PNN',
    badgeClass: 'bg-blue-600/20 border-amber-400/70 text-blue-300',
    textClass: 'text-blue-300',
  },
  'MS-NOW': {
    label: 'MS-NOW',
    badgeClass: 'bg-teal-600/20 border-teal-400/70 text-teal-300',
    textClass: 'text-teal-300',
  },
  CLASSIFIED: {
    label: 'CLASSIFIED',
    badgeClass: 'bg-[#33FF66]/15 border-[#33FF66]/55 text-[#33FF66]',
    textClass: 'text-[#33FF66]',
  },
};

function MediaLogModal({
  comms,
  onClose,
}: {
  comms: CommsFeedState;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<'ALL' | CommsChannel>('ALL');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const rows = filterCommsByChannel(comms, filter);
  const filters: Array<'ALL' | CommsChannel> = ['ALL', 'GNN', 'PNN', 'MS-NOW', 'CLASSIFIED'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="tactical-panel max-w-3xl w-full max-h-[88dvh] flex flex-col overflow-hidden rounded-lg border border-[#232B3A] bg-[#0E121A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 py-3 border-b border-[#232B3A] bg-[#131823] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#33FF66]">
            <Newspaper className="w-4 h-4" />
            <span>MEDIA &amp; CLASSIFIED CABLE LOG ({rows.length})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media log"
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded border border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="shrink-0 px-4 py-2.5 border-b border-[#232B3A] bg-[#11151D] flex flex-wrap gap-1.5">
          {filters.map((f) => {
            const active = filter === f;
            const style =
              f !== 'ALL'
                ? active
                  ? CHANNEL_BADGES[f].badgeClass
                  : 'border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-slate-200'
                : active
                ? 'border-[#FFB000] bg-[#FFB000]/15 text-[#FFB000]'
                : 'border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-slate-200';
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`min-h-[32px] px-2.5 py-1 rounded border font-mono text-[11px] font-bold transition cursor-pointer ${style}`}
              >
                {f}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {rows.length === 0 ? (
            <div className="text-center font-mono text-xs text-slate-400 py-8">
              No cables logged for {filter} yet.
            </div>
          ) : (
            rows.map((msg) => {
              const ch = (msg.channel ?? 'CLASSIFIED') as CommsChannel;
              const badge = CHANNEL_BADGES[ch];
              return (
                <div
                  key={msg.id}
                  className="rounded border border-[#232B3A] bg-[#11151D] p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded border font-extrabold ${badge.badgeClass}`}>
                        {badge.label}
                      </span>
                      <span className="text-slate-400 font-semibold">{msg.source}</span>
                      <span className="text-slate-500">[{msg.stamp}]</span>
                    </div>
                    <span className="text-[#FFB000] font-bold">{msg.priority}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-100 leading-snug">{msg.headline}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function ClassifiedCableTicker({ comms }: ClassifiedCableTickerProps) {
  const [logOpen, setLogOpen] = useState(false);

  const items = getTickerMessages(comms, 18);
  const displayItems: CommsMessage[] =
    items.length > 0
      ? items
      : [
          {
            id: 'boot-0',
            week: 1,
            stamp: 'T1 Y1 WK 01',
            priority: 'INTEL',
            category: 'INTEL',
            channel: 'CLASSIFIED',
            source: 'NMCC',
            headline: 'Encrypted cable channels synchronized across all combatant commands.',
            unread: false,
          },
        ];

  const doubled = [...displayItems, ...displayItems];

  return (
    <>
      <footer
        onClick={() => setLogOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setLogOpen(true);
        }}
        title="Click to open 3-Network Cable Spin & Classified Log"
        className="shrink-0 h-10 border-t border-[#232B3A] bg-[#080A0E] hover:border-t-[#33FF66]/60 flex items-center overflow-hidden cursor-pointer transition"
      >
        <div className="shrink-0 h-full px-3 bg-[#11151D] border-r border-[#232B3A] flex items-center gap-1.5 z-10">
          <Radio className="w-3.5 h-3.5 text-[#33FF66] animate-pulse" />
          <span className="font-mono text-[10px] font-bold tracking-widest uppercase text-[#33FF66] whitespace-nowrap">
            CABLE / PRESS
          </span>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <div className="cable-ticker-track gap-6 px-4">
            {doubled.map((msg, idx) => {
              const ch = (msg.channel ?? 'CLASSIFIED') as CommsChannel;
              const badge = CHANNEL_BADGES[ch];
              return (
                <div key={`${msg.id}-${idx}`} className="flex items-center gap-2 shrink-0 font-mono text-xs">
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${badge.badgeClass}`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-slate-500 text-[10px]">[{msg.stamp}]</span>
                  <span className="text-slate-200">{msg.headline}</span>
                  <span className="text-[#232B3A] pl-3">///</span>
                </div>
              );
            })}
          </div>
        </div>
      </footer>

      {logOpen && <MediaLogModal comms={comms} onClose={() => setLogOpen(false)} />}
    </>
  );
}
