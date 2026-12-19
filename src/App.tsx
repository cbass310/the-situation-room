import {
  createCalendarState,
  createCommsFeedState,
  createIdentityRegistry,
  createLedgerState,
  createRpgBranchingState,
  formatCalendarStamp,
} from './core';

export default function App() {
  const cal = createCalendarState();
  const ledger = createLedgerState({ initialBalance: 120, quarterlyAllocation: 95 });
  const comms = createCommsFeedState();
  const rpg = createRpgBranchingState();
  const identity = createIdentityRegistry();

  return (
    <div className="min-h-dvh bg-[#0A0C10] text-slate-100 flex items-center justify-center p-6 font-mono">
      <div className="max-w-xl w-full border border-[#232B3A] bg-[#11151D] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#232B3A] pb-3">
          <span className="text-[#33FF66] tracking-widest text-xs font-bold">
            TERMINAL MOGUL CORE // 7-LAYER ENGINE READY
          </span>
          <span className="text-[#FFB000] text-xs">{formatCalendarStamp(cal)}</span>
        </div>
        <h1 className="font-display text-3xl tracking-wide uppercase">The Situation Room</h1>
        <p className="text-xs text-slate-400">
          Core layers online: Calendar ({cal.calendarYear}), Ledger (${ledger.balance}B), Comms ({comms.messages.length}), RPG Flags ({Object.keys(rpg.flags).length}), Identity ({Object.keys(identity.dossiers).length}).
        </p>
      </div>
    </div>
  );
}
