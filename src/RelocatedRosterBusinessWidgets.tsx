import React, { useMemo, useState } from 'react';
import {
  LeagueState,
  OwnerPerksBudget,
  Player,
  RpgNpcTarget,
  TwoWayGadgetRoleId,
} from './types';
import {
  TWO_WAY_GADGET_ROLES_META,
  calcPlayerCapHit,
  calcSnapWeightedDepthChartMetrics,
  evaluateFreeAgentFrenzyProfile,
  evaluateNflpaReportCard,
  evaluateTwoWayIronmanMetrics,
  fmtM,
  fmtM2,
  getMaxRosterLimitForPhase,
  getPlayerAthleticSpeed,
  getPlayerPlaystyleArchetype,
  getPlayerSchemeFit,
  isEligibleForTwoWayGadget,
  simulateTradeBlockCapAndOffers,
} from './engine';
import { NoirPortraitCard } from './NoirSvgStudio';
import { Search, Shield, Sparkles, UserPlus, Zap } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

// ============================================================================
// 1. FINANCES -> CONTRACTS: STARTERS VS BENCH CAP EFFICIENCY,
//    HIGH-CAP BENCH CASUALTIES & LIVE CBA NLTBE BONUS EXPOSURE
// ============================================================================

export interface FinancesCapEfficiencySectionProps {
  state: LeagueState;
  compact3Col?: boolean;
  onSwapDepthStrings: (slotId: string, swapType: '1_2' | '2_3' | '1_3') => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onOpenTradeMachineForPlayer?: (playerId: string) => void;
  onAcceptQuickTradeBlockOffer?: (
    playerId: string,
    rivalTeamId: string,
    pickRound: number
  ) => void;
}

export const FinancesCapEfficiencyAndExposureSection: React.FC<
  FinancesCapEfficiencySectionProps
> = ({
  state,
  compact3Col = false,
  onSwapDepthStrings,
  onOpenRpgModal,
  onOpenTradeMachineForPlayer,
  onAcceptQuickTradeBlockOffer,
}) => {
  const [benchCasualtyModalPlayerId, setBenchCasualtyModalPlayerId] = useState<string | null>(null);
  const maxRosterLimit = getMaxRosterLimitForPhase(state);
  const baseMetrics = useMemo(() => calcSnapWeightedDepthChartMetrics(state), [state]);

  const totalBarDenom = Math.max(
    1,
    baseMetrics.startersCapHitM + baseMetrics.backupsCapHitM + baseMetrics.injuredDeadCapM
  );
  const startersBarPct = Math.min(100, (baseMetrics.startersCapHitM / totalBarDenom) * 100);
  const backupsBarPct = Math.min(
    100 - startersBarPct,
    (baseMetrics.backupsCapHitM / totalBarDenom) * 100
  );
  const deadInjBarPct = Math.max(0, 100 - startersBarPct - backupsBarPct);

  const benchCasualtyModalSim = useMemo(() => {
    if (!benchCasualtyModalPlayerId) return null;
    const pl = state.roster.find((p) => p.id === benchCasualtyModalPlayerId);
    if (!pl) return null;
    return simulateTradeBlockCapAndOffers(pl, state);
  }, [state, benchCasualtyModalPlayerId]);

  const benchCasualtySlotMeta = useMemo(() => {
    if (!benchCasualtyModalPlayerId) return null;
    return (
      baseMetrics.highCapBenchCasualties.find(
        (c) => c.player.id === benchCasualtyModalPlayerId
      ) || null
    );
  }, [baseMetrics.highCapBenchCasualties, benchCasualtyModalPlayerId]);

  return (
    <section
      data-testid="finances-cap-efficiency-exposure-panel"
      className={compact3Col ? 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start' : 'space-y-3'}
    >
      {/* Starters vs. Bench Cap Efficiency Bar */}
      <div className={`${compact3Col ? 'lg:col-span-4' : ''} rounded-xl border border-[#1f2b3e] bg-[#111827] p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
              Salary Cap Allocation
            </div>
            <h4 className="text-sm font-bold text-white">
              Starters vs. Bench Cap Efficiency
            </h4>
          </div>
          <span className="text-xs font-mono font-bold text-slate-300">
            Roster: {state.roster.length}/{maxRosterLimit} · Cap Room:{' '}
            <span className={baseMetrics.capRoomM >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
              {fmtM(baseMetrics.capRoomM)}
            </span>
          </span>
        </div>

        <div className="h-3.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
          <div
            style={{ width: `${startersBarPct}%` }}
            className="h-full bg-emerald-500 transition-all duration-300"
            title={`Starting 22+: ${fmtM(baseMetrics.startersCapHitM)}`}
          />
          <div
            style={{ width: `${backupsBarPct}%` }}
            className="h-full bg-amber-500 transition-all duration-300"
            title={`Backups & Depth: ${fmtM(baseMetrics.backupsCapHitM)}`}
          />
          <div
            style={{ width: `${deadInjBarPct}%` }}
            className="h-full bg-rose-500 transition-all duration-300"
            title={`Injured & Dead Cap: ${fmtM(baseMetrics.injuredDeadCapM)}`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2">
            <div className="text-[10px] text-emerald-300/90 font-bold">Starting 22+ Cap</div>
            <div
              data-testid="depth-cap-starters-m"
              className="font-mono font-black text-white tabular-nums text-sm"
            >
              {fmtM(baseMetrics.startersCapHitM)}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              {baseMetrics.startersCapPct.toFixed(1)}% of Cap
            </div>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2">
            <div className="text-[10px] text-amber-300/90 font-bold">Backups &amp; Depth</div>
            <div
              data-testid="depth-cap-backups-m"
              className="font-mono font-black text-white tabular-nums text-sm"
            >
              {fmtM(baseMetrics.backupsCapHitM)}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              {baseMetrics.backupsCapPct.toFixed(1)}% of Cap
            </div>
          </div>
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-3 py-2">
            <div className="text-[10px] text-rose-300/90 font-bold">Injured / Dead Cap</div>
            <div className="font-mono font-black text-white tabular-nums text-sm">
              {fmtM(baseMetrics.injuredDeadCapM)}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              NLTBE Exp: {fmtM2(baseMetrics.totalProjectedNltbeCashExposureM)}
            </div>
          </div>
        </div>
      </div>

      {/* High-Cap Bench Casualties & Live CBA NLTBE Bonus Exposure */}
      <div className={compact3Col ? 'lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3.5' : 'grid grid-cols-1 lg:grid-cols-2 gap-3'}>
        <div
          data-testid="finances-high-cap-bench-casualties-card"
          className="rounded-xl border border-rose-500/40 bg-[#111827] p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-rose-300">
              🚨 High-Cap Bench Casualties ($10.0M+ on 2nd/3rd String)
            </div>
            <span className="text-[10px] font-mono text-slate-400 shrink-0">
              {baseMetrics.highCapBenchCasualties.length} Flagged
            </span>
          </div>
          {baseMetrics.highCapBenchCasualties.length === 0 ? (
            <div className="text-xs text-emerald-300/90 py-2">
              Zero $10M+ contracts sitting on your bench. Cap efficiency is clean.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {baseMetrics.highCapBenchCasualties.map((item) => (
                <div
                  key={item.player.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-950/25 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal?.({ entityType: 'PLAYER', entityId: item.player.id })
                      }
                      className="font-bold text-white hover:text-emerald-300 transition-colors text-left cursor-pointer"
                    >
                      {item.player.pos} {item.player.name} ({item.player.ovr} OVR · POT{' '}
                      {item.player.pot})
                    </button>{' '}
                    <span className="text-rose-300 font-mono font-bold">
                      {fmtM(item.capHitM)}
                    </span>{' '}
                    <span className="text-[10px] text-slate-400">
                      ({item.slotLabel} {item.tier === 2 ? '2nd' : '3rd'})
                    </span>
                    <div className="text-[10px] text-emerald-300 font-mono">
                      Net Cap Savings: {item.preJune1SavingsM >= 0 ? '+' : ''}
                      {fmtM(item.preJune1SavingsM)} (Post-Jun 1:{' '}
                      {item.postJune1SavingsM >= 0 ? '+' : ''}
                      {fmtM(item.postJune1SavingsM)})
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSwapDepthStrings(item.slotId, item.tier === 2 ? '1_2' : '1_3')
                      }
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 cursor-pointer"
                    >
                      ⬆️ Start 1st
                    </button>
                    <button
                      type="button"
                      data-testid="bench-casualty-sim-trade-btn"
                      onClick={() => setBenchCasualtyModalPlayerId(item.player.id)}
                      className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[10px] font-bold text-amber-200 cursor-pointer"
                    >
                      Simulate Trade
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          data-testid="finances-nltbe-exposure-card"
          className="rounded-xl border border-violet-500/40 bg-[#111827] p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-violet-300">
              📑 Live CBA NLTBE &amp; 48-Man Active Bonus Exposure
            </div>
            <span className="text-[10px] font-mono text-violet-200 shrink-0">
              Cash: {fmtM2(baseMetrics.totalProjectedNltbeCashExposureM)} · Next-Yr:{' '}
              {fmtM2(baseMetrics.totalProjectedNextYrCapExposureM)}
            </span>
          </div>
          {baseMetrics.nltbeExposureAlerts.length === 0 ? (
            <div className="text-xs text-slate-400 py-2">
              No active NLTBE escalators or 48-man roster bonuses currently exposed.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {baseMetrics.nltbeExposureAlerts.slice(0, 6).map((alert) => (
                <div
                  key={alert.player.id}
                  className="rounded-lg border border-violet-500/30 bg-violet-950/20 px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRpgModal?.({
                          entityType: 'PLAYER',
                          entityId: alert.player.id,
                          meetingContext: {
                            sourceKind: 'ROSTER_ALERT',
                            headline: `NLTBE Incentive Exposure: ${alert.player.pos} ${alert.player.name} (${alert.metricLabel})`,
                            summary: `${alert.metricLabel} at ${alert.progressPct}% pace with ${fmtM2(alert.cashExposureM)} cash exposure and ${fmtM2(alert.nextYearCapExposureM)} next-year cap impact.`,
                            financialAskM: alert.cashExposureM,
                            targetUnitOrPlayer: `${alert.player.pos} ${alert.player.name}`,
                          },
                        })
                      }
                      className="font-bold text-white hover:text-violet-300 text-left cursor-pointer"
                    >
                      {alert.player.pos} {alert.player.name}
                    </button>
                    <div className="text-[10px] font-mono text-slate-300">
                      {alert.metricLabel} · {alert.progressPct}% Pace
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10px] shrink-0">
                    <div className="text-violet-300 font-bold">
                      {fmtM2(alert.cashExposureM)} Cash
                    </div>
                    <div className="text-slate-400">
                      {fmtM2(alert.nextYearCapExposureM)} Next-Yr Cap
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Instant CPU Trade Offer Modal for High-Cap Bench Casualties */}
      {benchCasualtyModalSim && (
        <ModalPortal
          data-testid="bench-casualty-trade-sim-modal"
          backdropClassName="bg-black/75 backdrop-blur-xs"
          onBackdropClick={() => setBenchCasualtyModalPlayerId(null)}
        >
          <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/50 shadow-2xl">
            <div className="shrink-0 px-5 py-4 flex items-start justify-between gap-3 border-b border-slate-800">
              <div>
                <div className="text-[10px] font-mono font-extrabold text-amber-400 uppercase tracking-wider">
                  HIGH-CAP BENCH CASUALTY TRADE &amp; CAP RELIEF SIMULATOR
                </div>
                <h3 className="text-base font-black text-white mt-0.5">
                  {benchCasualtyModalSim.player.pos} {benchCasualtyModalSim.player.name} (
                  {benchCasualtyModalSim.player.ovr} OVR · {fmtM(benchCasualtyModalSim.currentCapHitM)})
                </h3>
              </div>
              <button
                type="button"
                data-testid="bench-casualty-close-modal-btn"
                onClick={() => setBenchCasualtyModalPlayerId(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="rounded-lg bg-slate-900 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Current Cap Hit</div>
                  <div className="font-black text-white mt-0.5">
                    {fmtM(benchCasualtyModalSim.currentCapHitM)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Pre-Jun 1 Relief</div>
                  <div
                    className={`font-black mt-0.5 ${
                      benchCasualtyModalSim.preJune1NetSavingsM >= 0
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {benchCasualtyModalSim.preJune1NetSavingsM >= 0 ? '+' : ''}
                    {fmtM(benchCasualtyModalSim.preJune1NetSavingsM)}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Post-Jun 1 Relief</div>
                  <div
                    className={`font-black mt-0.5 ${
                      benchCasualtyModalSim.postJune1NetSavingsThisYrM >= 0
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {benchCasualtyModalSim.postJune1NetSavingsThisYrM >= 0 ? '+' : ''}
                    {fmtM(benchCasualtyModalSim.postJune1NetSavingsThisYrM)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                  Live Rival AI Trade Offers ({benchCasualtyModalSim.rivalOffers.length})
                </div>
                {benchCasualtyModalSim.rivalOffers.map((offer, idx) => (
                  <div
                    key={offer.id}
                    className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        <span className="text-amber-300 font-mono">{offer.teamAbbr}</span>{' '}
                        {offer.teamName} &rarr;{' '}
                        <span className="text-emerald-300">{offer.packageSummary}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 italic">{offer.gmQuote}</div>
                    </div>
                    {onAcceptQuickTradeBlockOffer && (
                      <button
                        type="button"
                        data-testid={
                          idx === 0 ? 'bench-casualty-accept-cpu-offer-btn' : undefined
                        }
                        onClick={() => {
                          onAcceptQuickTradeBlockOffer(
                            benchCasualtyModalSim.player.id,
                            offer.teamId,
                            offer.pickRound
                          );
                          setBenchCasualtyModalPlayerId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-[11px] font-extrabold cursor-pointer"
                      >
                        Accept Deal
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#0b101b]">
              {benchCasualtySlotMeta && (
                <button
                  type="button"
                  data-testid="bench-casualty-promote-starter-btn"
                  onClick={() => {
                    onSwapDepthStrings(
                      benchCasualtySlotMeta.slotId,
                      benchCasualtySlotMeta.tier === 2 ? '1_2' : '1_3'
                    );
                    setBenchCasualtyModalPlayerId(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/45 text-emerald-200 font-mono text-xs font-bold cursor-pointer"
                >
                  ⬆️ Promote to 1st-String Starter
                </button>
              )}
              {onOpenTradeMachineForPlayer && (
                <button
                  type="button"
                  data-testid="bench-casualty-open-trade-machine-btn"
                  onClick={() => {
                    const pid = benchCasualtyModalSim.player.id;
                    setBenchCasualtyModalPlayerId(null);
                    onOpenTradeMachineForPlayer(pid);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/45 text-sky-200 font-mono text-xs font-bold cursor-pointer"
                >
                  Open in Trade Machine &rarr;
                </button>
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </section>
  );
};

// ============================================================================
// 2. FINANCES -> OVERVIEW / CONTRACTS: 3 NFPG PLAYER-PERK BUDGET TOGGLES
// ============================================================================

export const OwnerPlayerPerksBudgetPanel: React.FC<{
  state: LeagueState;
  onTogglePerk: (perkKey: keyof OwnerPerksBudget) => void;
  stacked?: boolean;
}> = ({ state, onTogglePerk, stacked = false }) => {
  const report = useMemo(() => evaluateNflpaReportCard(state), [state]);

  return (
    <section
      data-testid="finances-nfpg-player-perks-panel"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
            Team Operating Expenses &amp; Player Perks
          </div>
          <h4 className="text-sm font-bold text-white">
            NFPG Player-Perk Budget Toggles
          </h4>
        </div>
        <div className="text-xs font-mono text-slate-300">
          Burn: <strong className="text-white">{fmtM2(report.annualPerksCostM)}/yr</strong> (
          <span className="text-amber-300">{fmtM2(report.weeklyPerksCostM)}/wk</span>) · NFPG Grade:{' '}
          <strong className="text-emerald-400">{report.overallGrade}</strong>
        </div>
      </div>

      <div className={stacked ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 md:grid-cols-3 gap-3'}>
        <div
          className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 ${
            state.ownerPerks?.charterFlights
              ? 'bg-emerald-950/25 border-emerald-500/50'
              : 'bg-slate-950/70 border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">First-Class Team Charter</span>
              <span className="text-xs font-mono font-bold text-amber-300 shrink-0">$3.5M/yr</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Widebody 1st-class travel for all 53 players. Boosts Team Travel (9%) &amp; Club Owner (15%) grades.
            </p>
          </div>
          <button
            type="button"
            data-testid="finance-perk-toggle-charterFlights"
            onClick={() => onTogglePerk('charterFlights')}
            className={`w-full py-1.5 px-3 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
              state.ownerPerks?.charterFlights
                ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50 hover:bg-emerald-600/35'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            {state.ownerPerks?.charterFlights
              ? 'ACTIVE ($0.21M/wk) — Click to Cut'
              : 'INACTIVE — Fund Charter ($3.5M/yr)'}
          </button>
        </div>

        <div
          className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 ${
            state.ownerPerks?.organicDining
              ? 'bg-emerald-950/25 border-emerald-500/50'
              : 'bg-slate-950/70 border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">5-Star Organic Dining</span>
              <span className="text-xs font-mono font-bold text-amber-300 shrink-0">$2.0M/yr</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              3 chef-prepared daily meals + custom macro plans. Boosts Food/Dining (9%), Nutrition (6%) &amp; Owner grades.
            </p>
          </div>
          <button
            type="button"
            data-testid="finance-perk-toggle-organicDining"
            onClick={() => onTogglePerk('organicDining')}
            className={`w-full py-1.5 px-3 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
              state.ownerPerks?.organicDining
                ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50 hover:bg-emerald-600/35'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            {state.ownerPerks?.organicDining
              ? 'ACTIVE ($0.12M/wk) — Click to Cut'
              : 'INACTIVE — Fund Dining ($2.0M/yr)'}
          </button>
        </div>

        <div
          className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 ${
            state.ownerPerks?.familyDaycare
              ? 'bg-emerald-950/25 border-emerald-500/50'
              : 'bg-slate-950/70 border-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white">Game-Day Family Daycare</span>
              <span className="text-xs font-mono font-bold text-amber-300 shrink-0">$1.2M/yr</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Complimentary stadium childcare &amp; postgame family lounge. Boosts Family Treatment (6%) &amp; Owner grades.
            </p>
          </div>
          <button
            type="button"
            data-testid="finance-perk-toggle-familyDaycare"
            onClick={() => onTogglePerk('familyDaycare')}
            className={`w-full py-1.5 px-3 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
              state.ownerPerks?.familyDaycare
                ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50 hover:bg-emerald-600/35'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
          >
            {state.ownerPerks?.familyDaycare
              ? 'ACTIVE ($0.07M/wk) — Click to Cut'
              : 'INACTIVE — Fund Daycare ($1.2M/yr)'}
          </button>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 3. FINANCES -> SPONSORS & MERCHANDISING: TWO-WAY / GADGET IRONMAN PACKAGES
// ============================================================================

export const TwoWayIronmanMerchCard: React.FC<{
  state: LeagueState;
  onToggleTwoWayGadgetRole?: (playerId: string, roleId?: TwoWayGadgetRoleId | null) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({ state, onToggleTwoWayGadgetRole, onOpenRpgModal }) => {
  const twoWayMetrics = useMemo(() => evaluateTwoWayIronmanMetrics(state), [state]);
  const eligibleTwoWayCandidates = useMemo(
    () =>
      [...state.roster]
        .filter((p) => isEligibleForTwoWayGadget(p))
        .sort((a, b) => getPlayerAthleticSpeed(b) - getPlayerAthleticSpeed(a) || b.ovr - a.ovr)
        .slice(0, 8),
    [state.roster]
  );

  return (
    <div
      data-testid="depth-two-way-ironman-panel"
      className="rounded-xl border border-cyan-500/40 bg-[#111827] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
            Merchandising &amp; Jersey Demand Multiplier · Marketing Star Showcase
          </div>
          <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2 mt-0.5">
            <span>⚡ Two-Way / Gadget Ironman Cross-Ball Packages (Max 3)</span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-mono text-cyan-100">
              {twoWayMetrics.activeCount}/3 Active
            </span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Slot elite-speed (88+ SPD) or Versatile athletes onto cross-ball gadget packages: +15% Big-Play Explosiveness &amp; +25% Jersey Merch Demand vs. {twoWayMetrics.effectiveStaminaDrainMult}x Stamina Drain (Tier {twoWayMetrics.cryoWingTier} Cryo mitigates {twoWayMetrics.mitigationPct}%).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold">
          <span className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
            +{twoWayMetrics.totalBigPlayExplosivenessBonusPct}% Big-Play
          </span>
          <span className="px-2 py-1 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
            +{twoWayMetrics.totalJerseyMerchDemandMultiplierPct}% Merch
          </span>
        </div>
      </div>

      {twoWayMetrics.assignments.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {twoWayMetrics.assignments.map((item) => (
            <div
              key={item.playerId}
              className="rounded-lg border border-cyan-400/55 bg-cyan-950/25 p-2.5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRpgModal?.({ entityType: 'PLAYER', entityId: item.playerId })
                    }
                    className="text-xs font-black text-white hover:text-emerald-300 transition-colors truncate block text-left cursor-pointer"
                  >
                    {item.player.pos} {item.player.name}
                  </button>
                  <div className="text-[10px] font-mono text-cyan-200">
                    {item.player.ovr} OVR · SPD {item.speed} · STA{' '}
                    {Math.max(10, 100 - Math.round(item.player.fatigue))}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleTwoWayGadgetRole?.(item.playerId, null)}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-400 text-[10px] font-bold text-slate-300 hover:text-rose-200 cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <select
                value={item.roleId}
                onChange={(e) =>
                  onToggleTwoWayGadgetRole?.(
                    item.playerId,
                    e.target.value as TwoWayGadgetRoleId
                  )
                }
                className="w-full rounded bg-slate-950 border border-cyan-500/40 px-2 py-1 text-[11px] font-semibold text-cyan-100"
              >
                {TWO_WAY_GADGET_ROLES_META.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.label} ({role.shortLabel})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
          Eligible Athletes (88+ SPD / Versatile):
        </span>
        {eligibleTwoWayCandidates.map((cand) => {
          const assigned = Boolean(state.twoWayGadgetAssignments?.[cand.id]);
          return (
            <button
              key={cand.id}
              type="button"
              data-testid={`depth-twoway-toggle-${cand.id}`}
              onClick={() => onToggleTwoWayGadgetRole?.(cand.id)}
              className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                assigned
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                  : 'bg-slate-950 hover:bg-cyan-950/50 border-slate-700 hover:border-cyan-400/60 text-slate-200'
              }`}
            >
              {assigned ? '⚡ ' : '+ '}
              {cand.pos} {cand.name} (SPD {getPlayerAthleticSpeed(cand)})
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 4. TRADES TAB: DROP TO TRADE BLOCK / CAP SIMULATOR
// ============================================================================

export const TradeBlockCapSimulatorCard: React.FC<{
  state: LeagueState;
  onToggleTradeBlock?: (playerId: string) => void;
  onAcceptQuickTradeBlockOffer?: (
    playerId: string,
    rivalTeamId: string,
    pickRound: number
  ) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({
  state,
  onToggleTradeBlock,
  onAcceptQuickTradeBlockOffer,
  onOpenRpgModal,
}) => {
  const sortedByCap = useMemo(
    () => [...state.roster].sort((a, b) => calcPlayerCapHit(b) - calcPlayerCapHit(a)),
    [state.roster]
  );
  const [tradeSimPlayerId, setTradeSimPlayerId] = useState<string>(
    () =>
      state.roster.find((p) => p.onTradeBlock)?.id ||
      sortedByCap[0]?.id ||
      ''
  );

  const tradeSimulation = useMemo(() => {
    if (!tradeSimPlayerId) return null;
    const pl = state.roster.find((p) => p.id === tradeSimPlayerId);
    if (!pl) return null;
    return simulateTradeBlockCapAndOffers(pl, state);
  }, [state, tradeSimPlayerId]);

  return (
    <section
      data-testid="depth-dock-trade-block"
      className="rounded-xl border border-amber-500/40 bg-[#111827] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
            ⚖️ Trade Block &amp; Pre/Post-June 1 Cap Relief Simulator
          </h3>
          <p className="text-[11px] text-slate-400">
            Inspect any player&apos;s Pre/Post-June 1 Cap Savings, toggle Trade Block visibility, and accept live Rival AI pick packages.
          </p>
        </div>
        <select
          data-testid="trades-cap-sim-player-select"
          value={tradeSimPlayerId}
          onChange={(e) => setTradeSimPlayerId(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs font-mono text-white"
        >
          {sortedByCap.slice(0, 25).map((p) => (
            <option key={p.id} value={p.id}>
              {p.pos} · {p.name} ({p.ovr} OVR · {fmtM(calcPlayerCapHit(p))})
            </option>
          ))}
        </select>
      </div>

      {tradeSimulation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenRpgModal?.({
                      entityType: 'PLAYER',
                      entityId: tradeSimulation.player.id,
                    })
                  }
                  className="text-xs font-black text-white hover:text-emerald-300 transition-colors text-left cursor-pointer"
                >
                  {tradeSimulation.player.pos} {tradeSimulation.player.name}
                </button>
                <div className="text-[10px] font-mono text-slate-400">
                  {tradeSimulation.player.ovr} OVR · POT {tradeSimulation.player.pot} · Age{' '}
                  {tradeSimulation.player.age} · {tradeSimulation.player.yearsLeft}yr
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleTradeBlock?.(tradeSimulation.player.id)}
                className={`px-2.5 py-1 rounded text-[10px] font-black border transition-colors cursor-pointer ${
                  tradeSimulation.player.onTradeBlock
                    ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-amber-400/50'
                }`}
              >
                {tradeSimulation.player.onTradeBlock
                  ? '✓ On Trade Block'
                  : '📣 Add to Trade Block'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Cap Hit</div>
                <div className="font-mono font-black text-white">
                  {fmtM(tradeSimulation.currentCapHitM)}
                </div>
              </div>
              <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Pre-Jun 1</div>
                <div
                  className={`font-mono font-black ${
                    tradeSimulation.preJune1NetSavingsM >= 0
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {tradeSimulation.preJune1NetSavingsM >= 0 ? '+' : ''}
                  {fmtM(tradeSimulation.preJune1NetSavingsM)}
                </div>
                <div className="text-[9px] text-slate-500 font-mono">
                  Dead: {fmtM(tradeSimulation.preJune1DeadCapM)}
                </div>
              </div>
              <div className="rounded bg-slate-900 px-2 py-1.5 border border-slate-800">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Post-Jun 1</div>
                <div
                  className={`font-mono font-black ${
                    tradeSimulation.postJune1NetSavingsThisYrM >= 0
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {tradeSimulation.postJune1NetSavingsThisYrM >= 0 ? '+' : ''}
                  {fmtM(tradeSimulation.postJune1NetSavingsThisYrM)}
                </div>
                <div className="text-[9px] text-slate-500 font-mono">
                  Split: {fmtM(tradeSimulation.postJune1DeadCapThisYrM)}/
                  {fmtM(tradeSimulation.postJune1DeadCapNextYrM)}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Incoming Rival AI Trade Offers ({tradeSimulation.rivalOffers.length})
            </div>
            {tradeSimulation.rivalOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white">
                    <span className="text-amber-300 font-mono">{offer.teamAbbr}</span>{' '}
                    {offer.teamName} &rarr;{' '}
                    <span className="text-emerald-300">{offer.packageSummary}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 italic truncate">
                    {offer.gmQuote}
                  </div>
                </div>
                {onAcceptQuickTradeBlockOffer && (
                  <button
                    type="button"
                    onClick={() =>
                      onAcceptQuickTradeBlockOffer(
                        tradeSimulation.player.id,
                        offer.teamId,
                        offer.pickRound
                      )
                    }
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black shrink-0 cursor-pointer"
                  >
                    🤝 Accept Deal
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

// ============================================================================
// 5. ROSTER -> PRACTICE SQUAD: DEDICATED PRACTICE SQUAD & IR HUB
// ============================================================================

export const PracticeSquadAndIrHubCard: React.FC<{
  state: LeagueState;
  onPromotePracticeSquadPlayer: (playerId: string) => void;
  onDemotePlayerToPracticeSquad: (playerId: string) => void;
  onAutoTrimAndFillPracticeSquad: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({
  state,
  onPromotePracticeSquadPlayer,
  onDemotePlayerToPracticeSquad,
  onAutoTrimAndFillPracticeSquad,
  onOpenRpgModal,
}) => {
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const practiceSquad = state.practiceSquad || [];
  const injuredPlayers = useMemo(
    () =>
      state.roster
        .filter((p) => (p.injuryWeeks || 0) > 0)
        .sort((a, b) => (b.injuryWeeks || 0) - (a.injuryWeeks || 0)),
    [state.roster]
  );
  const demotableReserves = useMemo(
    () =>
      [...state.roster]
        .filter((p) => (p.injuryWeeks || 0) === 0)
        .sort((a, b) => a.ovr - b.ovr || b.age - a.age)
        .slice(0, 12),
    [state.roster]
  );
  const [selectedDemoteId, setSelectedDemoteId] = useState<string>(
    demotableReserves[0]?.id || ''
  );

  return (
    <div
      data-testid="depth-dock-practice-squad"
      className="space-y-4"
    >
      {/* Top Practice Squad & IR Quick-Swap Dock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-3">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                16+1 Practice Squad &amp; Active 53 Quick-Swap Dock
              </div>
              <h4 className="text-sm font-bold text-white">
                Practice Squad Roster ({practiceSquad.length}/17)
              </h4>
            </div>
            <button
              type="button"
              onClick={onAutoTrimAndFillPracticeSquad}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-xs font-bold cursor-pointer transition"
            >
              Fill Practice Squad
            </button>
          </div>

          {practiceSquad.length === 0 ? (
            <div className="text-xs font-mono text-slate-400 py-4 text-center">
              No players currently on the Practice Squad. Click &ldquo;Fill Practice Squad&rdquo; or waive/demote a depth player.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {practiceSquad.map((ps) => (
                <div
                  key={ps.id}
                  className="flex items-center justify-between gap-2.5 bg-[#0b101b] border border-[#1f2b3e] hover:border-emerald-500/50 rounded-lg px-3 py-2 text-xs transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <NoirPortraitCard
                      personId={ps.id}
                      name={ps.name}
                      roleLabel={ps.pos}
                      entityType="PLAYER"
                      age={ps.age}
                      teamColor={userTeam?.color}
                      teamAbbr={userTeam?.abbr}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRpgModal?.({ entityType: 'PLAYER', entityId: ps.id })
                          }
                          className="hover:text-emerald-300 transition-colors text-left cursor-pointer"
                        >
                          {ps.name}
                        </button>{' '}
                        <span className="text-emerald-400 font-mono text-[11px]">({ps.pos})</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        <span className="text-emerald-300 font-bold">{ps.ovr} OVR</span> ·{' '}
                        <span className="text-amber-300 font-bold">{ps.pot} POT</span> · Age{' '}
                        {ps.age}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-300/90 truncate">
                        {getPlayerPlaystyleArchetype(ps)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPromotePracticeSquadPlayer(ps.id)}
                    className="px-2.5 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-[11px] font-bold shrink-0 cursor-pointer transition"
                  >
                    ⬆️ Call Up
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Rail: Demote to PS + Active Injured / IR Medical Hub */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
              Active 53 &rarr; Practice Squad Demotion
            </div>
            <p className="text-[11px] text-slate-400">
              Waive a reserve from the Active {getMaxRosterLimitForPhase(state)} to open a roster spot and stash them on the Practice Squad.
            </p>
            <select
              value={selectedDemoteId}
              onChange={(e) => setSelectedDemoteId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg bg-[#060911] border border-[#1f2b3e] text-xs font-mono text-white"
            >
              {demotableReserves.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.pos} · {p.name} ({p.ovr} OVR · Age {p.age})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedDemoteId || practiceSquad.length >= 17}
              onClick={() => {
                if (selectedDemoteId) onDemotePlayerToPracticeSquad(selectedDemoteId);
              }}
              className="w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-500/45 text-amber-200 font-mono text-xs font-bold cursor-pointer transition"
            >
              ⬇️ Waive / Demote to Practice Squad
            </button>
          </div>

          <div
            data-testid="practice-squad-ir-medical-hub"
            className="bg-[#111827] border border-rose-500/35 rounded-xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-300">
                🏥 Injured Reserve &amp; Medical List
              </div>
              <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-mono font-bold text-rose-200">
                {injuredPlayers.length} Injured
              </span>
            </div>
            {injuredPlayers.length === 0 ? (
              <div className="text-xs text-emerald-300/90 py-2">
                Clean bill of health — zero players currently on the injury report.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {injuredPlayers.map((inj) => (
                  <button
                    key={inj.id}
                    type="button"
                    onClick={() =>
                      onOpenRpgModal?.({ entityType: 'PLAYER', entityId: inj.id })
                    }
                    className="w-full text-left px-3 py-2 rounded-lg bg-rose-950/30 hover:bg-rose-950/50 border border-rose-500/35 flex items-center justify-between gap-2 text-xs transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {inj.pos} {inj.name} ({inj.ovr} OVR)
                      </div>
                      <div className="text-[10px] font-mono text-rose-300 truncate">
                        {inj.injuryType || 'Soft-Tissue Strain'}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 font-mono text-[10px] font-bold shrink-0">
                      {inj.injuryWeeks}w Out
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. PHASE-AWARE SIDEBAR FREE AGENCY (IN-SEASON STREET FA & WAIVER WIRE)
// ============================================================================

const STREET_FA_POS_GROUPS: { id: string; label: string; matches: string[] }[] = [
  { id: 'ALL', label: 'All', matches: [] },
  { id: 'QB', label: 'QB', matches: ['QB'] },
  { id: 'RB', label: 'RB', matches: ['RB'] },
  { id: 'WR', label: 'WR', matches: ['WR'] },
  { id: 'TE', label: 'TE', matches: ['TE'] },
  { id: 'OL', label: 'OL', matches: ['OL', 'OT', 'OG', 'C'] },
  { id: 'DL', label: 'DL', matches: ['DL', 'EDGE', 'DE', 'DT'] },
  { id: 'LB', label: 'LB', matches: ['LB'] },
  { id: 'CB', label: 'CB', matches: ['CB'] },
  { id: 'S', label: 'S', matches: ['S'] },
  { id: 'K', label: 'K', matches: ['K'] },
  { id: 'P', label: 'P', matches: ['P'] },
];

export const InSeasonStreetFreeAgencyView: React.FC<{
  state: LeagueState;
  faPool: Player[];
  capSpaceM: number;
  onSignStreetFa1Yr: (player: Player, salaryM: number) => void;
  onToggleWaiverClaim: (waiverId: string) => void;
  onDelegateToGm: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({
  state,
  faPool,
  capSpaceM,
  onSignStreetFa1Yr,
  onToggleWaiverClaim,
  onDelegateToGm,
  onOpenRpgModal,
}) => {
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'OVR' | 'AGE' | 'SCHEME_FIT'>('OVR');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const maxRoster = getMaxRosterLimitForPhase(state);
  const rosterFull = state.roster.length >= maxRoster;

  const activeWaivers = useMemo(
    () =>
      (state.waiverWire || []).filter(
        (w) => w.status === 'ON_WAIVERS_24HR' && w.player
      ),
    [state.waiverWire]
  );

  const filteredStreetFas = useMemo(() => {
    const grp = STREET_FA_POS_GROUPS.find((g) => g.id === posFilter);
    const q = searchTerm.trim().toLowerCase();
    return faPool
      .filter((pl) => {
        if (grp && grp.id !== 'ALL') {
          if (!grp.matches.includes(String(pl.pos || '').toUpperCase())) return false;
        }
        if (
          q &&
          !pl.name.toLowerCase().includes(q) &&
          !String(pl.pos || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'AGE') return (a.age || 26) - (b.age || 26) || (b.ovr || 70) - (a.ovr || 70);
        if (sortBy === 'SCHEME_FIT') {
          const fitA = getPlayerSchemeFit(
            a,
            state.staff,
            state.gamePlan?.offensivePlan,
            state.gamePlan?.defensivePlan
          );
          const fitB = getPlayerSchemeFit(
            b,
            state.staff,
            state.gamePlan?.offensivePlan,
            state.gamePlan?.defensivePlan
          );
          return fitB.fitScore - fitA.fitScore || (b.ovr || 70) - (a.ovr || 70);
        }
        return (b.ovr || 70) - (a.ovr || 70) || (a.age || 26) - (b.age || 26);
      })
      .slice(0, 48);
  }, [faPool, posFilter, sortBy, searchTerm, state]);

  const isDaylight = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';

  return (
    <div
      data-testid="roster-player-free-agency-view"
      className="max-w-6xl mx-auto space-y-4"
    >
      {/* Clean Phase-Aware Header with Team-Color Wash */}
      <div
        data-testid="inseason-street-free-agency-view"
        className="border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        style={{
          background: isDaylight
            ? `linear-gradient(135deg, ${userTeam?.color || '#10b981'}26 0%, rgba(248,250,252,0.96) 72%)`
            : `linear-gradient(135deg, ${userTeam?.color || '#10b981'}3d 0%, rgba(17,24,39,0.95) 68%)`,
          borderTopColor: `${userTeam?.color || '#10b981'}80`,
          borderLeftColor: `${userTeam?.color || '#10b981'}80`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>
                In-Season Street Free Agents &amp; Waiver Wire · {state.phase} Week {state.week}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
              Fast 1-Year Injury-Replacement &amp; Depth Signings ({faPool.length} Available)
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Sign veteran street free agents to prorated 1-year deals or submit 24-hour waiver claims. Full multi-year Wave bidding opens in Offseason Stage 4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="px-2.5 py-1.5 rounded-lg bg-[#0b101b]/90 border border-[#1f2b3e] text-slate-200">
              Roster:{' '}
              <strong className={rosterFull ? 'text-amber-300' : 'text-emerald-400'}>
                {state.roster.length}/{maxRoster}
              </strong>
            </span>
            <span className="px-2.5 py-1.5 rounded-lg bg-[#0b101b]/90 border border-[#1f2b3e] text-slate-200">
              Cap Space:{' '}
              <strong className={capSpaceM >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {fmtM2(capSpaceM)}
              </strong>
            </span>
            <button
              type="button"
              data-testid="roster-fa-gm-delegate-btn"
              onClick={onDelegateToGm}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold transition cursor-pointer shadow-sm"
            >
              🤖 Let GM Fill Depth Need
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#060911]/85 border border-[#1f2b3e] rounded-lg p-2">
          <div className="flex flex-wrap items-center gap-1">
            {STREET_FA_POS_GROUPS.map((grp) => (
              <button
                key={grp.id}
                type="button"
                data-testid={`fa-pos-filter-${grp.id}`}
                onClick={() => setPosFilter(grp.id)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition cursor-pointer ${
                  posFilter === grp.id
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'bg-[#111827] text-slate-300 hover:text-white border border-[#1f2b3e]'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search player..."
                className="pl-7 pr-2.5 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-xs font-mono text-white w-36 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <select
              data-testid="fa-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'OVR' | 'AGE' | 'SCHEME_FIT')}
              className="px-2.5 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-xs font-mono text-slate-200"
            >
              <option value="OVR">Sort: Highest OVR</option>
              <option value="AGE">Sort: Youngest</option>
              <option value="SCHEME_FIT">Sort: Scheme Fit</option>
            </select>
          </div>
        </div>
      </div>

      {/* 24-Hour Waiver Wire Strip (Only when active waiver claims exist) */}
      {activeWaivers.length > 0 && (
        <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>24-Hour League Waiver Wire ({activeWaivers.length} Recently Waived)</span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Claims process via reverse standings order
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeWaivers.slice(0, 6).map((w) => (
              <div
                key={w.id}
                className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    {w.player.pos} {w.player.name} ({w.player.ovr} OVR)
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Age {w.player.age} · {fmtM2(w.player.baseSalary || 1.1)}/yr
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleWaiverClaim(w.id)}
                  className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold cursor-pointer shrink-0 ${
                    w.userClaimed
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200'
                  }`}
                >
                  {w.userClaimed ? '✓ Claimed' : 'Submit Claim'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Street Free Agent Signing Grid (1-Yr Deals, 6-Book Master Ledger Wired) */}
      <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#1f2b3e] flex items-center justify-between text-xs font-mono text-slate-400">
          <span>
            Available Street Free Agents ({filteredStreetFas.length} shown)
          </span>
          <span className="text-emerald-400">
            All 1-Yr Street Signings Reconcile 1:1 to Master Ledger
          </span>
        </div>

        <div className="divide-y divide-[#1f2b3e]">
          {filteredStreetFas.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No street free agents match your current filter.
            </div>
          ) : (
            filteredStreetFas.map((pl) => {
              const fit = getPlayerSchemeFit(
                pl,
                state.staff,
                state.gamePlan?.offensivePlan,
                state.gamePlan?.defensivePlan
              );
              const baseAskM = Math.max(0.95, pl.baseSalary || (pl.ovr >= 82 ? 4.5 : pl.ovr >= 76 ? 2.2 : 1.15));
              const street1YrM = Number(
                Math.max(0.95, Math.min(baseAskM * 0.78, pl.ovr >= 80 ? 5.5 : 2.4)).toFixed(2)
              );
              const canAfford = capSpaceM >= street1YrM || state.rules.uncappedYear;
              return (
                <div
                  key={pl.id}
                  data-testid={`inseason-fa-row-${pl.id}`}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#162033]/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <NoirPortraitCard
                      personId={pl.id}
                      name={pl.name}
                      roleLabel={pl.pos}
                      entityType="PLAYER"
                      age={pl.age}
                      teamColor="#334155"
                      teamAbbr="FA"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px] font-extrabold">
                          {pl.pos}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRpgModal?.({ entityType: 'PLAYER', entityId: pl.id })
                          }
                          className="text-sm font-bold text-white hover:text-emerald-300 truncate cursor-pointer text-left"
                        >
                          {pl.name}
                        </button>
                        <span className="text-[11px] font-mono text-slate-400">
                          Age {pl.age}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-cyan-300">{getPlayerPlaystyleArchetype(pl)}</span>
                        <span>·</span>
                        <span
                          className={
                            fit.tier === 'IDEAL'
                              ? 'text-emerald-300'
                              : fit.tier === 'SOLID'
                              ? 'text-sky-300'
                              : 'text-amber-300'
                          }
                        >
                          {fit.shortBadge}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                    <div className="text-center px-2.5 py-1 rounded bg-[#0b101b] border border-[#1f2b3e]">
                      <span className="text-emerald-400 font-black">{pl.ovr}</span>
                      <span className="text-slate-500"> / </span>
                      <span className="text-sky-300 font-bold">{pl.pot}</span>
                    </div>
                    <div className="text-right min-w-[78px]">
                      <div className="text-white font-bold">{fmtM2(street1YrM)}</div>
                      <div className="text-[10px] text-slate-400">1-Yr Street</div>
                    </div>
                    <button
                      type="button"
                      data-testid={`inseason-sign-1yr-btn-${pl.id}`}
                      disabled={!canAfford}
                      onClick={() => onSignStreetFa1Yr(pl, street1YrM)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#060911] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition shadow-xs"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Sign 1-Yr</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
