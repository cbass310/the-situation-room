import { useState } from 'react';
import {
  Anchor,
  ChevronDown,
  ChevronUp,
  Cpu,
  Crosshair,
  Footprints,
  Plane,
  Rocket,
  Shield,
  Users,
} from 'lucide-react';
import {
  getBranchUpgradeCostB,
  type DefenseGameState,
  type MilitaryBranchId,
  type RegionId,
} from '../domain/defense';

interface RightBranchDeckProps {
  state: DefenseGameState;
  selectedRegionId: RegionId;
  eRingMovesLeft: number;
  onWalkERing: () => void;
  onUpgradeBranch: (branchId: MilitaryBranchId) => void;
  onRedeployBranch: (branchId: MilitaryBranchId, regionId: RegionId | null) => void;
  onOpenProposeOp: (branchId?: MilitaryBranchId) => void;
  onInspectBranch: (branchId: MilitaryBranchId) => void;
}

const BRANCH_ORDER: MilitaryBranchId[] = [
  'SPACE_FORCE',
  'AIR_FORCE',
  'NAVY',
  'MARINES',
  'ARMY',
];

const BRANCH_ICONS: Record<MilitaryBranchId, typeof Rocket> = {
  SPACE_FORCE: Rocket,
  AIR_FORCE: Plane,
  NAVY: Anchor,
  MARINES: Shield,
  ARMY: Users,
};

export function RightBranchDeck({
  state,
  selectedRegionId,
  eRingMovesLeft,
  onWalkERing,
  onUpgradeBranch,
  onRedeployBranch,
  onOpenProposeOp,
  onInspectBranch,
}: RightBranchDeckProps) {
  const [rdOpenBranch, setRdOpenBranch] = useState<MilitaryBranchId | null>(null);
  const isTechnocrat = state.administration.potusArchetype === 'TECHNOCRAT';

  return (
    <aside className="tactical-panel flex flex-col h-full min-h-0 bg-[#0D1017] border-l border-[#232B3A]">
      <div className="shrink-0 px-3 py-2.5 border-b border-[#232B3A] bg-[#11151D] flex flex-wrap items-center justify-between gap-1">
        <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-slate-200">
          5-BRANCH READINESS DECK
        </span>
        {isTechnocrat && (
          <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-[#33FF66]/15 text-[#33FF66] font-bold">
            R&D -25%
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {BRANCH_ORDER.map((bId) => {
          const b = state.branches[bId];
          const Icon = BRANCH_ICONS[bId];
          const upgradeCost = getBranchUpgradeCostB(state, bId);
          const canUpgrade = b.techLevel < 5 && state.ledger.balance >= upgradeCost;
          const isRdOpen = rdOpenBranch === bId;

          return (
            <div
              key={bId}
              onClick={() => onInspectBranch(bId)}
              className="dossier-card rounded border border-[#232B3A] bg-[#11151D] p-2.5 space-y-2"
              title="Click to open Branch Command Brief"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded bg-[#151A24] border border-[#232B3A] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#33FF66]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-sm font-bold uppercase text-slate-100 leading-tight">
                        {b.name}
                      </span>
                      <span className="font-mono text-[10px] px-1 rounded bg-[#151A24] border border-[#232B3A] text-[#FFB000] font-bold">
                        T{b.techLevel}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{b.specialty}</div>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">
                  ${b.weeklyUpkeepB.toFixed(1)}B/wk
                </span>
              </div>

              {/* Readiness & Fatigue Meters */}
              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-slate-400">READY</span>
                    <span
                      className={
                        b.readiness >= 65
                          ? 'text-[#33FF66] font-bold'
                          : b.readiness >= 40
                          ? 'text-[#FFB000] font-bold'
                          : 'text-[#FF3B30] font-bold'
                      }
                    >
                      {b.readiness}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded bg-[#0A0C10] overflow-hidden border border-[#232B3A]">
                    <div
                      className={
                        b.readiness >= 65
                          ? 'h-full bg-[#33FF66]'
                          : b.readiness >= 40
                          ? 'h-full bg-[#FFB000]'
                          : 'h-full bg-[#FF3B30]'
                      }
                      style={{ width: `${b.readiness}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-slate-400">FATIGUE</span>
                    <span
                      className={
                        b.fatigue >= 65
                          ? 'text-[#FF3B30] font-bold'
                          : b.fatigue >= 35
                          ? 'text-[#FFB000] font-bold'
                          : 'text-slate-300'
                      }
                    >
                      {b.fatigue}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded bg-[#0A0C10] overflow-hidden border border-[#232B3A]">
                    <div
                      className={
                        b.fatigue >= 65
                          ? 'h-full bg-[#FF3B30]'
                          : b.fatigue >= 35
                          ? 'h-full bg-[#FFB000]'
                          : 'h-full bg-slate-500'
                      }
                      style={{ width: `${b.fatigue}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Deployment Status & Quick Actions — wrapped cleanly so zero clipping */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                <span className="font-mono text-[10px] leading-tight px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#1d2534] text-slate-300">
                  {b.deployedRegionId
                    ? `FWD: ${state.regions[b.deployedRegionId].code} (${b.deployedWeeks}w)`
                    : 'CONUS GARRISON · REST'}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRedeployBranch(
                        bId,
                        b.deployedRegionId === selectedRegionId ? null : selectedRegionId
                      );
                    }}
                    className="min-h-[30px] px-2 py-0.5 rounded border border-[#232B3A] bg-[#0A0C10] hover:border-[#33FF66]/50 font-mono text-[10px] text-slate-200 transition cursor-pointer"
                  >
                    {b.deployedRegionId === selectedRegionId ? 'RECALL' : 'DEPLOY'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRdOpenBranch(isRdOpen ? null : bId);
                    }}
                    className="min-h-[30px] px-2 py-0.5 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000]/60 font-mono text-[10px] text-[#FFB000] flex items-center gap-0.5 transition cursor-pointer"
                  >
                    <Cpu className="w-3 h-3" />
                    <span>R&D</span>
                    {isRdOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expandable R&D Upgrade Drawer */}
              {isRdOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="rounded border border-[#FFB000]/30 bg-[#0A0C10] p-2 space-y-2"
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-slate-300">
                      NEXT TECH TIER:{' '}
                      <strong className="text-[#FFB000]">
                        {b.techLevel >= 5 ? 'MAXED (L5)' : `L${b.techLevel + 1}`}
                      </strong>
                    </span>
                    {b.techLevel < 5 && (
                      <span className="text-slate-400">COST: ${upgradeCost.toFixed(1)}B</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    +5 operational rating edge, +6 immediate readiness, +$0.25B/wk sustainment.
                  </p>
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradeBranch(bId)}
                    className={`w-full min-h-[34px] rounded font-mono text-[11px] font-bold transition ${
                      canUpgrade
                        ? 'bg-[#FFB000] text-[#0A0C10] hover:bg-[#ffc233] cursor-pointer'
                        : 'bg-[#151A24] text-slate-500 border border-[#232B3A] cursor-not-allowed'
                    }`}
                  >
                    {b.techLevel >= 5
                      ? 'MAXIMUM MODERNIZATION'
                      : `FUND MODERNIZATION ($${upgradeCost.toFixed(1)}B)`}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Prominent Action Tray: Walk the E-Ring (3/3) + Propose Operation */}
      <div className="shrink-0 p-3 border-t border-[#232B3A] bg-[#11151D] space-y-2">
        <button
          type="button"
          disabled={eRingMovesLeft <= 0}
          onClick={onWalkERing}
          className={`w-full min-h-[38px] rounded border font-mono text-[11px] font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition ${
            eRingMovesLeft > 0
              ? 'border-[#FFB000]/65 bg-[#FFB000]/12 hover:bg-[#FFB000]/22 text-[#FFB000] cursor-pointer'
              : 'border-[#232B3A] bg-[#0A0C10] text-slate-500 cursor-not-allowed'
          }`}
        >
          <Footprints className="w-3.5 h-3.5 shrink-0" />
          <span>[ Walk the E-Ring ({eRingMovesLeft}/3) ]</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenProposeOp()}
          className="btn-neon-primary w-full min-h-[44px] rounded font-mono text-xs tracking-widest uppercase flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Crosshair className="w-4 h-4 shrink-0" />
          <span className="font-extrabold">[ PROPOSE OPERATION ]</span>
        </button>
      </div>
    </aside>
  );
}
