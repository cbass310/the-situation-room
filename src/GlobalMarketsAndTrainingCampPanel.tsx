import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  DollarSign,
  Flame,
  Globe,
  Plane,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  IhmaMarketTerritory,
  InternationalSeriesCharterChoiceId,
  InternationalVenueId,
  LeagueState,
  Player,
  TrainingCampBattleRepMode,
} from './types';
import {
  INTERNATIONAL_VENUES,
  buildInitialOwnershipSuiteState,
  calculateCaptaincyShield,
  calculateIhmaMarketAnnualYieldM,
  calculateTotalIhmaAnnualRevenue,
  projectHomeAttendance,
} from './engine';
import { TeamCrestSVG } from './NoirSvgStudio';
import { resolveInternationalVenueVisual } from './stadiumVisualManifest';

// ============================================================================
// 1. NFU GLOBAL MARKETS PROGRAM — IHMA 22-COUNTRY COMMERCIAL RIGHTS BIDDING
// ============================================================================

interface GlobalMarketsIhmaPanelProps {
  state: LeagueState;
  onBidIhmaMarket: (marketId: string) => void;
  onRelinquishIhmaMarket: (marketId: string) => void;
  onPromoteIppProspect: () => void;
}

export const GlobalMarketsIhmaPanel: React.FC<GlobalMarketsIhmaPanelProps> = ({
  state,
  onBidIhmaMarket,
  onRelinquishIhmaMarket,
  onPromoteIppProspect,
}) => {
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const ihmaSummary = calculateTotalIhmaAnnualRevenue(state.ihmaMarkets);

  const visibleMarkets = state.ihmaMarkets.filter((m) =>
    tierFilter === 0 ? true : m.tier === tierFilter
  );

  const tierMeta: Record<
    1 | 2 | 3,
    { title: string; badgeClass: string; desc: string }
  > = {
    1: {
      title: 'Tier 1 Mega-Hub ($6.0M Bid)',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      desc: '+$14.0M/yr Unshared Foreign Merch & Sponsor Cash • +$180M Forbes Brand Equity',
    },
    2: {
      title: 'Tier 2 Euro/LatAm Growth ($4.0M Bid)',
      badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      desc: '+$9.0M/yr Unshared Cash (+25% Exclusivity Bonus = +$11.25M/yr if <= 2 Teams) • +$100M Brand Equity',
    },
    3: {
      title: 'Tier 3 Scouting & Sovereign Wealth Hub ($3.5M Bid)',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      desc: '+$8.0M/yr Sponsor Cash • +$85M Brand Equity • +20% 17th-Slot IPP Prospect Scouting/Potential Boost',
    },
  };

  return (
    <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              NFU Global Markets Program (IHMA) — 22-Country Commercial Rights &amp; IPP Pipeline
            </h3>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
              {ihmaSummary.licensedCount} / 4 ACTIVE LICENSES (5-YR RENEWABLE)
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Bid on up to 4 international territories across Tier 1 Mega-Hubs, Tier 2 Euro/LatAm Growth Markets (+25% exclusivity bonus when &le; 2 teams hold rights), and Tier 3 Scouting &amp; Sovereign Wealth Hubs (+20% 17th-Slot IPP Prospect Potential boost).
          </p>
        </div>
      </div>

      {/* Top 4 KPI Cards + 17th-Slot IPP Prospect Pipeline Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              Active IHMA Licenses
            </div>
            <div className="text-base font-mono font-bold text-white mt-1">
              {ihmaSummary.licensedCount} / 4 Max
            </div>
            <div className="text-[10px] text-emerald-400 mt-0.5">
              Commish Approval: {state.commishApproval}%
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-emerald-500/30">
            <div className="text-[10px] font-mono uppercase text-emerald-300">
              Unshared Foreign Cash
            </div>
            <div className="text-base font-mono font-bold text-emerald-400 mt-1">
              +${ihmaSummary.totalAnnualCashM.toFixed(2)}M/yr
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              +${(ihmaSummary.totalAnnualCashM / state.seasonLength).toFixed(2)}M/wk P&amp;L
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-sky-500/30">
            <div className="text-[10px] font-mono uppercase text-sky-300">
              Forbes Brand Equity
            </div>
            <div className="text-base font-mono font-bold text-sky-400 mt-1">
              +${ihmaSummary.totalBrandEquityM}M
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Permanent Valuation Lift
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-amber-500/30">
            <div className="text-[10px] font-mono uppercase text-amber-300">
              17th-Slot IPP Boost
            </div>
            <div className="text-base font-mono font-bold text-amber-300 mt-1">
              +{ihmaSummary.totalIppScoutingBoostPct}% POT
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Tier 3 / Oceania Pipeline
            </div>
          </div>
        </div>

        {/* 17th-Slot International Player Pathway (IPP) Prospect Card */}
        <div className="lg:col-span-5 p-3 rounded-lg bg-slate-950 border border-amber-500/40 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
                  17th-Slot International Player Pathway (IPP) Exemption
                </span>
              </div>
              <div className="text-xs font-bold text-white mt-0.5">
                {state.ippProspect.pos} {state.ippProspect.name} (Age {state.ippProspect.age} •{' '}
                {state.ippProspect.originCountry})
              </div>
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                {state.ippProspect.athleticTrait}
              </div>
            </div>
            <div className="text-right font-mono shrink-0">
              <div className="text-xs font-bold text-white">{state.ippProspect.ovr} OVR</div>
              <div className="text-[11px] text-emerald-400 font-bold">
                POT {state.ippProspect.basePot} &rarr; {state.ippProspect.boostedPot}
              </div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-400">
              {state.ippProspect.promotedToActive53
                ? 'Signed to Active 53-Man Roster ($0.95M Min Cap Hit)'
                : 'Currently on 17th-Slot IPP Practice Squad ($0 Cap Hit)'}
            </span>
            <button
              onClick={onPromoteIppProspect}
              disabled={state.ippProspect.promotedToActive53}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                state.ippProspect.promotedToActive53
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {state.ippProspect.promotedToActive53
                ? 'Promoted to Active 53'
                : `Promote to 53-Man Roster (${state.ippProspect.boostedPot} POT)`}
            </button>
          </div>
        </div>
      </div>

      {/* Tier Filter Tabs — 1 Crisp Horizontal Row */}
      <div
        data-testid="ihma-4pill-filter-bar"
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {[
          { id: 0 as const, label: 'All (22)' },
          { id: 1 as const, label: 'Mega Hubs' },
          { id: 2 as const, label: 'Euro / LatAm' },
          { id: 3 as const, label: 'Sovereign Hubs' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`ihma-filter-tier-${tab.id}`}
            onClick={() => setTierFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              tierFilter === tab.id
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 22-Country IHMA Grid — 3-Column Zero-Clip Fit */}
      <div
        data-testid="ihma-countries-grid"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto overflow-x-hidden pr-1"
      >
        {visibleMarkets.map((mkt) => {
          const yieldInfo = calculateIhmaMarketAnnualYieldM(mkt);
          const totalHoldersIfJoined =
            mkt.otherLicenseeTeamAbbrs.length + 1;
          const wouldEarnExclusivity = mkt.tier === 2 && totalHoldersIfJoined <= 2;

          return (
            <div
              key={mkt.id}
              className={`min-w-0 rounded-lg border p-3 flex flex-col justify-between transition ${
                mkt.licensedByUser
                  ? 'bg-emerald-950/25 border-emerald-500/50'
                  : 'bg-slate-950/85 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="font-bold text-sm text-white flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{mkt.country}</span>
                    {mkt.licensedByUser && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] shrink-0">
                        LICENSED ({mkt.yearsRemaining}Y)
                      </span>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${
                      tierMeta[mkt.tier].badgeClass
                    }`}
                  >
                    TIER {mkt.tier}
                  </span>
                </div>

                <div className="text-[11px] text-slate-400 mt-0.5 truncate">{mkt.region}</div>

                <div className="mt-2 pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                  <div className="min-w-0">
                    <span className="text-slate-500 block text-[10px] truncate">ANNUAL UNSHARED CASH</span>
                    <span className="text-emerald-400 font-bold">
                      +${yieldInfo.annualCashM.toFixed(2)}M/yr
                    </span>
                    {(yieldInfo.hasExclusivityBonus || wouldEarnExclusivity) && (
                      <span className="ml-1 text-[9px] text-amber-300 font-bold">
                        (+25% EXCL)
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-slate-500 block text-[10px] truncate">FORBES BRAND EQUITY</span>
                    <span className="text-sky-300 font-bold">
                      +${mkt.forbesBrandEquityM}M
                    </span>
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 min-w-0">
                  <span className="truncate">
                    Rivals: {mkt.otherLicenseeTeamAbbrs.join(', ')}
                  </span>
                  {mkt.ippScoutingBoostPct > 0 && (
                    <span className="text-amber-300 font-bold shrink-0">
                      +{mkt.ippScoutingBoostPct}% IPP
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3">
                {mkt.licensedByUser ? (
                  <button
                    onClick={() => onRelinquishIhmaMarket(mkt.id)}
                    className="w-full py-1.5 px-3 rounded bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    Relinquish Territory License (Frees 1/4 Slot)
                  </button>
                ) : (
                  <button
                    onClick={() => onBidIhmaMarket(mkt.id)}
                    disabled={ihmaSummary.licensedCount >= 4}
                    className={`w-full py-1.5 px-3 rounded text-xs font-bold cursor-pointer ${
                      ihmaSummary.licensedCount >= 4
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {ihmaSummary.licensedCount >= 4
                      ? 'Max 4 IHMA Licenses Held'
                      : `Bid Commercial Rights ($${mkt.bidCostM.toFixed(1)}M Cash)`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 2. 8-CITY NFU INTERNATIONAL SERIES GAMES & TRAVEL LOGISTICS
// ============================================================================

interface InternationalSeriesLogisticsPanelProps {
  state: LeagueState;
  onSelectInternationalVenue: (venueId: InternationalVenueId) => void;
  onVolunteerInternationalHomeGame: () => void;
  onSelectInternationalFlightPlan: (plan: 'SLEEP_POD_CHARTER' | 'ECONOMY_FRIDAY') => void;
  onTogglePostTripByePlacement: (
    mode: 'IMMEDIATE_AFTER_FLIGHT' | 'SAVE_FOR_DECEMBER'
  ) => void;
  onInternationalCharterAction?: (choice: InternationalSeriesCharterChoiceId) => void;
}

export const InternationalSeriesLogisticsPanel: React.FC<
  InternationalSeriesLogisticsPanelProps
> = ({
  state,
  onSelectInternationalVenue,
  onVolunteerInternationalHomeGame,
  onSelectInternationalFlightPlan,
  onTogglePostTripByePlacement,
  onInternationalCharterAction,
}) => {
  const intl = state.internationalGame;
  const suite = state.ownershipSuite || buildInitialOwnershipSuiteState(state);
  const opp = state.owners.find((o) => o.id === intl.opponentTeamId) || state.owners[1];
  const avgDomesticGateM = projectHomeAttendance(state).totalHomeRev;
  const isVipCharterSelected =
    suite.intlCharterSelection === 'VIP_WIDEBODY' || intl.flightPlan === 'SLEEP_POD_CHARTER';
  const isCommercialSelected =
    suite.intlCharterSelection === 'STANDARD_COMMERCIAL' ||
    (!isVipCharterSelected && intl.flightPlan === 'ECONOMY_FRIDAY');

  // Check if the chosen international venue is in one of the user's licensed IHMA Global Markets
  const venueInLicensedIhma = state.ihmaMarkets.some(
    (m) => m.licensedByUser && m.country.toLowerCase() === intl.country.toLowerCase()
  );
  const hostBonusM = venueInLicensedIhma ? 20.0 : 12.0;
  const totalHostPayoffM = avgDomesticGateM + hostBonusM;
  const intlVenueVisual = resolveInternationalVenueVisual(`${intl.city} ${intl.stadiumName}`);

  return (
    <div className="bg-slate-900/90 border border-sky-500/30 rounded-xl p-4 space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-sky-500/30 h-32 sm:h-36 bg-[#060911]">
        <img
          src={intlVenueVisual.url}
          alt={`${intl.stadiumName} (${intl.city}, ${intl.country})`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050811]/92 via-[#070d1a]/75 to-[#050811]/55" />
        <div className="relative z-10 h-full p-3.5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Plane className="w-4 h-4 text-sky-400 shrink-0" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-white truncate">
                8-City NFU International Series &amp; Transoceanic Logistics Desk
              </h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                venueInLicensedIhma
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-sky-500/20 border border-sky-500/40 text-sky-300'
              }`}
            >
              {venueInLicensedIhma
                ? `LICENSED IHMA TERRITORY (+$20.0M HOST BONUS)`
                : `STANDARD INTERNATIONAL VENUE (+$12.0M HOST BONUS)`}
            </span>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <p className="text-xs text-slate-200 max-w-3xl leading-snug">
              <strong className="text-white">{intl.stadiumName}</strong> ({intl.city}, {intl.country}) · {intlVenueVisual.label} · Gate Reimbursement + ${hostBonusM.toFixed(1)}M Host Bonus.
            </p>
            <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700/80 text-[10.5px] font-mono text-amber-300 font-bold shrink-0">
              Week {intl.scheduledWeek} vs. {opp.city} {opp.name}
            </span>
          </div>
        </div>
      </div>

      {/* 8 Global Venues Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {INTERNATIONAL_VENUES.map((v) => {
          const isSelected = intl.venueId === v.venueId;
          const isLicensed = state.ihmaMarkets.some(
            (m) => m.licensedByUser && m.country.toLowerCase() === v.country.toLowerCase()
          );
          return (
            <button
              key={v.venueId}
              onClick={() => onSelectInternationalVenue(v.venueId)}
              className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                isSelected
                  ? 'bg-sky-500/20 border-sky-400 text-white shadow'
                  : 'bg-slate-950/85 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-sky-300 font-bold truncate">{v.city}</span>
                {isLicensed && (
                  <span className="text-emerald-400 font-bold" title="Licensed IHMA Market (+$20M Host Bonus)">
                    ★IHMA
                  </span>
                )}
              </div>
              <div className="text-[11px] font-bold text-white truncate mt-0.5">
                {v.stadiumName}
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                {v.capacity.toLocaleString()} Cap
              </div>
            </button>
          );
        })}
      </div>

      {/* 3-Column Operations Console: Host Financial Payoff | Flight Charter Choice | Post-Flight Bye Placement */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Designated International Home Team Financial Payoff */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                1. Designated Host Economics (Week {intl.scheduledWeek})
              </span>
              <span className="text-[10px] font-mono text-amber-300">
                vs. {opp.city} {opp.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Volunteering as the Designated International Home Team at{' '}
              <strong className="text-white">{intl.stadiumName}</strong> ({intl.city},{' '}
              {intl.country}) reimburses 100% of your domestic home gate plus an unshared league international expansion payout (-4% local Fan Morale for sacrificing a domestic date).
            </p>

            <div className="mt-2.5 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Domestic Gate Reimbursement:</span>
                <span className="text-white font-bold">+${avgDomesticGateM.toFixed(2)}M</span>
              </div>
              <div className="flex justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">
                  Intl Host Bonus ({venueInLicensedIhma ? 'IHMA License' : 'Base'}):
                </span>
                <span className="text-emerald-400 font-bold">+${hostBonusM.toFixed(2)}M</span>
              </div>
              <div className="flex justify-between p-1.5 rounded bg-emerald-950/30 border border-emerald-500/40">
                <span className="text-emerald-200 font-bold">Total Liquid Cash Windfall:</span>
                <span className="text-emerald-300 font-bold">+${totalHostPayoffM.toFixed(2)}M</span>
              </div>
            </div>
          </div>

          <button
            onClick={onVolunteerInternationalHomeGame}
            disabled={intl.hostBonusClaimed}
            className={`w-full py-2 px-3 rounded-lg font-bold text-xs cursor-pointer ${
              intl.hostBonusClaimed
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {intl.hostBonusClaimed
              ? `Designated Host Bonus Claimed (+$${totalHostPayoffM.toFixed(2)}M)`
              : `Volunteer as Designated International Home Team (+$${totalHostPayoffM.toFixed(2)}M)`}
          </button>
        </div>

        {/* Column 2: Canonical Transoceanic Charter & Global Brand Roadshow */}
        <div
          data-testid="finances-canonical-charter-column"
          className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3 min-w-0"
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                2. Transoceanic Charter &amp; Roadshow
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-emerald-300">
                Merch +{suite.permanentGlobalJerseySalesMultPct || 0}%
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Overseas travel inflicts a base -12% Jet-Lag penalty. Choose your charter package and activate your Global Brand Roadshow through the Master Ledger:
            </p>

            <div className="space-y-2 pt-0.5">
              <button
                type="button"
                data-testid="schedule-intl-vip-charter-btn"
                onClick={() => {
                  if (onInternationalCharterAction) {
                    onInternationalCharterAction('VIP_WIDEBODY_CHARTER');
                  } else {
                    onSelectInternationalFlightPlan('SLEEP_POD_CHARTER');
                  }
                }}
                className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  isVipCharterSelected
                    ? 'bg-emerald-500/15 border-emerald-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-emerald-300 truncate">
                    ✈️ VIP Widebody Sleep-Pod Charter
                  </span>
                  <span className="font-mono text-amber-300 shrink-0">-$1.5M</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Eliminates Jet-Lag penalty, boosts <strong className="text-emerald-300">A+ NFPG Travel Grade</strong>, and adds <strong className="text-emerald-300">+5% Next-Week Sim Edge</strong>.
                </div>
              </button>

              <button
                type="button"
                data-testid="schedule-intl-commercial-charter-btn"
                onClick={() => {
                  if (onInternationalCharterAction) {
                    onInternationalCharterAction('STANDARD_COMMERCIAL_CHARTER');
                  } else {
                    onSelectInternationalFlightPlan('ECONOMY_FRIDAY');
                  }
                }}
                className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  isCommercialSelected
                    ? 'bg-rose-500/15 border-rose-500/50 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-rose-300 truncate">
                    💺 Standard Commercial Charter
                  </span>
                  <span className="font-mono text-slate-400 shrink-0">$0</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Saves $1.5M cash, but roster suffers <strong className="text-rose-300">Red-Eye Jet-Lag Fatigue (-8% Stamina)</strong>.
                </div>
              </button>

              <button
                type="button"
                data-testid="schedule-intl-global-roadshow-btn"
                disabled={suite.intlGlobalRoadshowActivatedSeason === state.seasonYear}
                onClick={() => onInternationalCharterAction?.('ACTIVATE_GLOBAL_ROADSHOW')}
                className={`w-full p-2.5 rounded-lg border text-left transition ${
                  suite.intlGlobalRoadshowActivatedSeason === state.seasonYear
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-200 cursor-not-allowed'
                    : 'bg-indigo-600/20 hover:bg-indigo-600/30 border-indigo-400/50 text-white cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className={suite.intlGlobalRoadshowActivatedSeason === state.seasonYear ? 'text-amber-300 truncate' : 'text-indigo-200 truncate'}>
                    {suite.intlGlobalRoadshowActivatedSeason === state.seasonYear
                      ? '🌐 Global Brand Roadshow Active'
                      : '🌐 Activate Global Brand Roadshow'}
                  </span>
                  <span className="font-mono text-emerald-300 shrink-0">+$15.0M</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Unshared Bucket-3 overseas merch tour &amp; <strong className="text-amber-300">+18% Permanent Global Jersey Multiplier</strong>.
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Column 3: Post-Trip Bye Week */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3 min-w-0">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                3. Post-Trip Bye Week
              </span>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">CBA Travel Rule</span>
            </div>
            <p className="text-xs text-slate-400">
              Decide whether to take your automatic Bye Week immediately following the return flight from {intl.city} or waive it to preserve a late-season December recovery week:
            </p>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => onTogglePostTripByePlacement('IMMEDIATE_AFTER_FLIGHT')}
                className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  intl.postTripByePlacement === 'IMMEDIATE_AFTER_FLIGHT'
                    ? 'bg-sky-500/15 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-sky-300">
                  Take Immediate Post-Flight Bye (Week {intl.scheduledWeek + 1})
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  100% immediate Jet-Lag &amp; Fatigue recovery upon returning from {intl.city}; +4 Locker Room Chemistry.
                </div>
              </button>

              <button
                onClick={() => onTogglePostTripByePlacement('SAVE_FOR_DECEMBER')}
                className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  intl.postTripByePlacement === 'SAVE_FOR_DECEMBER'
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-amber-300">
                  Waive Early Bye — Save Bye for Late November / December
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Play Week {intl.scheduledWeek + 1} without a break (lingering Jet-Lag if Economy flight), but gain a late-season +15% Playoff Push health recovery in Week 14.
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2B. GLOBAL SERIES SCHEDULE WIDGET (FOR SCHEDULE -> GLOBAL SUB-TAB)
// ============================================================================

interface GlobalSeriesSchedulePanelProps {
  state: LeagueState;
  onJumpToWeek?: (weekNum: number) => void;
  onOpenFinancesTravelOps?: () => void;
  onOpenTeamDossier?: (teamId: string) => void;
}

const GLOBAL_SERIES_KICKOFF_META: Record<
  InternationalVenueId,
  { defaultWeek: number; kickoffEt: string; localTime: string; network: string; regionTag: string }
> = {
  london_wembley: {
    defaultWeek: 5,
    kickoffEt: 'SUN 9:30 AM ET',
    localTime: '2:30 PM BST',
    network: 'NFU Network Int’l',
    regionTag: 'UK · LONDON',
  },
  london_tottenham: {
    defaultWeek: 6,
    kickoffEt: 'SUN 9:30 AM ET',
    localTime: '2:30 PM BST',
    network: 'CineStream Global',
    regionTag: 'UK · LONDON',
  },
  munich_allianz: {
    defaultWeek: 7,
    kickoffEt: 'SUN 9:30 AM ET',
    localTime: '3:30 PM CET',
    network: 'NFU Network Int’l',
    regionTag: 'GERMANY · BAVARIA',
  },
  madrid_bernabeu: {
    defaultWeek: 8,
    kickoffEt: 'SUN 9:30 AM ET',
    localTime: '3:30 PM CET',
    network: 'Apex Prime Global',
    regionTag: 'SPAIN · MADRID',
  },
  paris_stade: {
    defaultWeek: 9,
    kickoffEt: 'SUN 9:30 AM ET',
    localTime: '3:30 PM CET',
    network: 'CineStream Global',
    regionTag: 'FRANCE · PARIS',
  },
  mexico_azteca: {
    defaultWeek: 10,
    kickoffEt: 'MON 8:15 PM ET',
    localTime: '7:15 PM CST',
    network: 'Titan Primetime Global',
    regionTag: 'MEXICO · CDMX',
  },
  brazil_maracana: {
    defaultWeek: 4,
    kickoffEt: 'FRI 8:15 PM ET',
    localTime: '9:15 PM BRT',
    network: 'Apex Prime Global',
    regionTag: 'BRAZIL · SOUTH AMERICA',
  },
  melbourne_mcg: {
    defaultWeek: 11,
    kickoffEt: 'SAT 10:00 PM ET',
    localTime: '2:00 PM AEDT',
    network: 'CineStream Global',
    regionTag: 'AUSTRALIA · PACIFIC',
  },
};

export const GlobalSeriesSchedulePanel: React.FC<GlobalSeriesSchedulePanelProps> = ({
  state,
  onJumpToWeek,
  onOpenFinancesTravelOps,
  onOpenTeamDossier,
}) => {
  const intl = state.internationalGame;
  const ownerMap: Record<string, (typeof state.owners)[0]> = {};
  state.owners.forEach((o) => {
    ownerMap[o.id] = o;
  });

  const userTeam = ownerMap[state.userTeamId] || state.owners[0];
  const usedGameIds = new Set<string>();

  const slateRows = INTERNATIONAL_VENUES.map((venue, idx) => {
    const meta = GLOBAL_SERIES_KICKOFF_META[venue.venueId];
    const isUserVenue = intl.venueId === venue.venueId;
    const targetWeek = isUserVenue
      ? Math.max(1, Math.min(state.seasonLength || 18, intl.scheduledWeek || meta.defaultWeek))
      : Math.max(1, Math.min(state.seasonLength || 18, meta.defaultWeek));
    const weekGames = state.schedule?.[targetWeek - 1] || [];

    let matchedGame = isUserVenue
      ? weekGames.find((g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId)
      : weekGames.find(
          (g) =>
            !usedGameIds.has(g.id) &&
            g.homeId !== state.userTeamId &&
            g.awayId !== state.userTeamId
        );
    if (!matchedGame) {
      matchedGame = weekGames.find((g) => !usedGameIds.has(g.id)) || weekGames[idx % Math.max(1, weekGames.length)];
    }
    if (matchedGame) usedGameIds.add(matchedGame.id);

    const awayTeam =
      (matchedGame && ownerMap[matchedGame.awayId]) ||
      (isUserVenue ? ownerMap[intl.opponentTeamId] : state.owners[(idx * 3 + 1) % state.owners.length]) ||
      state.owners[1];
    const homeTeam =
      (matchedGame && ownerMap[matchedGame.homeId]) ||
      (isUserVenue ? userTeam : state.owners[(idx * 3 + 2) % state.owners.length]) ||
      state.owners[0];
    const isLicensedIhma = state.ihmaMarkets.some(
      (m) => m.licensedByUser && m.country.toLowerCase() === venue.country.toLowerCase()
    );
    const involvesUser =
      isUserVenue || homeTeam.id === state.userTeamId || awayTeam.id === state.userTeamId;

    return {
      venue,
      meta,
      week: targetWeek,
      game: matchedGame,
      awayTeam,
      homeTeam,
      isUserVenue,
      involvesUser,
      isLicensedIhma,
    };
  }).sort((a, b) => a.week - b.week);

  const userSlateRow = slateRows.find((r) => r.isUserVenue) || slateRows[0];

  return (
    <div
      data-testid="schedule-global-series-slate"
      className="bg-slate-900/90 border border-sky-500/35 rounded-xl p-4 space-y-4 shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Globe className="w-5 h-5 text-sky-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              {state.seasonYear} 8-City International Series Global Schedule
            </h3>
            <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono text-[10px] font-bold">
              8 GLOBAL SHOWCASES · 4 CONTINENTS
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Official league-wide International Series calendar across London (Wembley &amp; Tottenham), Munich, Madrid, Paris, Mexico City, Rio de Janeiro, and Melbourne. Manage your club&apos;s overseas charter, host reimbursement, and jet-lag logistics inside Finances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {userSlateRow && (
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-sky-500/40 text-xs font-mono text-sky-200">
              Your Club: <strong className="text-white">Wk {userSlateRow.week} · {userSlateRow.venue.city}</strong>
            </div>
          )}
          {onOpenFinancesTravelOps && (
            <button
              type="button"
              data-testid="global-schedule-open-finances-ops-btn"
              onClick={onOpenFinancesTravelOps}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-xs font-bold transition whitespace-nowrap cursor-pointer"
            >
              ✈️ Charter &amp; Host Economics in Finances →
            </button>
          )}
        </div>
      </div>

      {/* 8-City Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {slateRows.map((row) => (
          <div
            key={row.venue.venueId}
            data-testid={`global-series-matchup-${row.venue.venueId}`}
            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${
              row.involvesUser
                ? 'bg-emerald-950/25 border-emerald-500/50 shadow-md shadow-emerald-950/30'
                : 'bg-slate-950/85 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono text-[10px] font-bold shrink-0">
                  WEEK {row.week}
                </span>
                <span className="text-[11px] font-mono text-amber-300 font-bold truncate">
                  {row.meta.kickoffEt}
                </span>
                <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
                  ({row.meta.localTime})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {row.isLicensedIhma && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[9px] font-bold">
                    ★ IHMA
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono text-[10px]">
                  {row.meta.network}
                </span>
              </div>
            </div>

            {/* Venue & City */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-white truncate">
                  {row.venue.stadiumName}
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {row.venue.city}, {row.venue.country} · {row.venue.capacity.toLocaleString()} Cap
                </div>
              </div>
              {row.involvesUser && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                  YOUR CLUB
                </span>
              )}
            </div>

            {/* Participating Matchup Row */}
            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <TeamCrestSVG team={row.awayTeam} size={24} className="shrink-0" />
                <button
                  type="button"
                  onClick={() => onOpenTeamDossier?.(row.awayTeam.id)}
                  className={`text-xs font-semibold truncate hover:underline cursor-pointer ${
                    row.awayTeam.id === state.userTeamId ? 'text-emerald-300 font-bold' : 'text-slate-100'
                  }`}
                >
                  {row.awayTeam.abbr}
                </button>
                <span className="text-[10px] font-mono text-slate-500">
                  ({row.awayTeam.wins}-{row.awayTeam.losses})
                </span>
                <span className="text-[11px] font-mono text-slate-500 px-1">@</span>
                <TeamCrestSVG team={row.homeTeam} size={24} className="shrink-0" />
                <button
                  type="button"
                  onClick={() => onOpenTeamDossier?.(row.homeTeam.id)}
                  className={`text-xs font-semibold truncate hover:underline cursor-pointer ${
                    row.homeTeam.id === state.userTeamId ? 'text-emerald-300 font-bold' : 'text-slate-100'
                  }`}
                >
                  {row.homeTeam.abbr}
                </button>
                <span className="text-[10px] font-mono text-slate-500">
                  ({row.homeTeam.wins}-{row.homeTeam.losses})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {row.game?.played ? (
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-xs font-bold text-white tabular-nums">
                    FINAL {row.game.awayScore}-{row.game.homeScore}
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-amber-300">Scheduled</span>
                )}
                {onJumpToWeek && (
                  <button
                    type="button"
                    onClick={() => onJumpToWeek(row.week)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono text-sky-300 cursor-pointer transition"
                  >
                    Wk {row.week} →
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 3. AUGUST TRAINING CAMP POSITION BATTLES & RIVAL JOINT PRACTICES
// ============================================================================

interface AugustTrainingCampAndJointPracticePanelProps {
  state: LeagueState;
  onSetCampBattleRepMode: (battleId: string, mode: TrainingCampBattleRepMode) => void;
  onResolveCampBattle: (battleId: string) => void;
  onSelectJointPracticePartner: (rivalTeamId: string) => void;
  onRunJointPractice: () => void;
  onResolveCampBrawl: (choice: 'BACK_PLAYERS_SET_TONE' | 'CAPTAINS_BREAK_IT_UP') => void;
}

export const AugustTrainingCampAndJointPracticePanel: React.FC<
  AugustTrainingCampAndJointPracticePanelProps
> = ({
  state,
  onSetCampBattleRepMode,
  onResolveCampBattle,
  onSelectJointPracticePartner,
  onRunJointPractice,
  onResolveCampBrawl,
}) => {
  const camp = state.trainingCamp;
  const playerMap: Record<string, Player> = {};
  state.roster.forEach((p) => {
    playerMap[p.id] = p;
  });

  const partnerTeam =
    state.owners.find((o) => o.id === camp.jointPracticePartnerTeamId) ||
    state.owners.find((o) => !o.isUser)!;
  const captainShield = calculateCaptaincyShield(state.roster, state.staff);

  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              August Training Camp Position Battles &amp; Rival Franchise Joint Practices
            </h3>
            {camp.trenchPhysicalityBoostWeeksLeft > 0 && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                +6% TRENCH PHYSICALITY BOOST ACTIVE ({camp.trenchPhysicalityBoostWeeksLeft} WKS LEFT)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Allocate training camp reps across 3 contested starting jobs where a 2nd-String challenger is within 6 OVR/POT points of the starter, and schedule a 3-Day Joint Practice with a rival franchise.
          </p>
        </div>
      </div>

      {/* 3 Active Depth Chart Position Battles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {camp.battles.map((battle) => {
          const starter = playerMap[battle.starterId];
          const challenger = playerMap[battle.challengerId];
          if (!starter || !challenger) return null;

          return (
            <div
              key={battle.id}
              className={`rounded-xl border p-3.5 flex flex-col justify-between space-y-3 ${
                battle.resolved
                  ? 'bg-emerald-950/15 border-emerald-500/40'
                  : 'bg-slate-950/90 border-slate-800'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {battle.slotLabel} ({battle.unit}) Battle
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-300">
                    {battle.resolved ? 'BATTLE RESOLVED' : 'ACTIVE COMPETITION'}
                  </span>
                </div>

                {/* 1st-String Veteran Starter vs 2nd-String Challenger */}
                <div className="space-y-1.5 text-xs">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-amber-300 block">
                        1ST-STRING INCUMBENT
                      </span>
                      <span className="font-bold text-white">
                        {starter.pos} {starter.name} (Age {starter.age})
                      </span>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold text-white">{starter.ovr} OVR</div>
                      <div className="text-[10px] text-slate-400">
                        POT {starter.pot} • Morale {starter.morale}%
                      </div>
                    </div>
                  </div>

                  <div className="p-2 rounded bg-slate-900 border border-sky-500/30 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-sky-300 block">
                        2ND-STRING CHALLENGER
                      </span>
                      <span className="font-bold text-white">
                        {challenger.pos} {challenger.name} (Age {challenger.age})
                      </span>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold text-sky-300">{challenger.ovr} OVR</div>
                      <div className="text-[10px] text-emerald-400">
                        POT {challenger.pot} • {challenger.fogStripped ? '100% Exact' : 'Scouted'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rep Allocation Mode Selector */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Camp Rep Allocation Strategy:
                  </div>
                  {(
                    [
                      {
                        mode: '50_50_OPEN' as const,
                        title: '50/50 Open Competition',
                        desc: 'Winner earns +3 OVR Wk 1 Momentum & +12 Morale; strips 100% Scouting Fog-of-War',
                      },
                      {
                        mode: '75_25_CHALLENGER' as const,
                        title: '75/25 Showcase Young Challenger',
                        desc: '2.5x Position Coach XP (+2 OVR breakout); -15 Veteran Morale & Trade Demand risk',
                      },
                      {
                        mode: '80_20_PROTECT_VET' as const,
                        title: '80/20 Protect Veteran Starter',
                        desc: '+5 Locker Room Captain Chemistry, -40% camp injury risk, slow rookie growth',
                      },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.mode}
                      disabled={battle.resolved}
                      onClick={() => onSetCampBattleRepMode(battle.id, opt.mode)}
                      className={`w-full p-2 rounded border text-left transition cursor-pointer ${
                        battle.repMode === opt.mode
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-amber-200">{opt.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {battle.resolved ? (
                <div className="p-2 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-200 font-mono">
                  {battle.outcomeSummary}
                </div>
              ) : (
                <button
                  onClick={() => onResolveCampBattle(battle.id)}
                  className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Execute &amp; Resolve {battle.slotLabel} Camp Battle
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Rival Franchise 3-Day Joint Practices & Camp Brawl Dilemma */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Rival Franchise 3-Day Joint Practices &amp; Sideline Brawl Engine
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Practicing with an Ally Owner&apos;s team grants <strong className="text-emerald-300">+200% Scheme Mastery XP</strong> and <strong className="text-emerald-300">+5 Owner Relationship</strong>. High-volatility Trench Enforcers &amp; Hotheads risk sparking a Training Camp Sideline Brawl.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={camp.jointPracticePartnerTeamId}
              onChange={(e) => onSelectJointPracticePartner(e.target.value)}
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white"
            >
              {state.owners
                .filter((o) => !o.isUser)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.city} {o.name} ({o.ovr} OVR •{' '}
                    {o.allied ? 'ALLY +200% Scheme XP' : `Rel ${o.relationship >= 0 ? '+' : ''}${o.relationship}`})
                  </option>
                ))}
            </select>

            <button
              onClick={onRunJointPractice}
              className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {camp.jointPracticeCompleted
                ? `Run Additional Joint Session vs. ${partnerTeam.abbr}`
                : `Schedule 3-Day Joint Practice vs. ${partnerTeam.city} ${partnerTeam.name}`}
            </button>
          </div>
        </div>

        {/* Training Camp Joint Practice Sideline Brawl Modal / Alert */}
        {camp.brawlTriggered && !camp.brawlResolved && (
          <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                <Flame className="w-4 h-4 text-rose-400" />
                <span>
                  TRAINING CAMP JOINT PRACTICE SIDELINE BRAWL vs. {partnerTeam.city.toUpperCase()}{' '}
                  {partnerTeam.name.toUpperCase()}!
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-950 border border-rose-500/40 text-[10px] font-mono text-rose-300">
                Captaincy Shield: {captainShield.shieldScore}/100
              </span>
            </div>

            <p className="text-xs text-slate-200">
              During 11-on-11 red-zone drills against the {partnerTeam.city} {partnerTeam.name}, your{' '}
              <strong>&quot;Trench Enforcer / Alpha&quot;</strong> and <strong>&quot;Volatile Hothead&quot;</strong> starters cleared the benches after a late whistle in the trenches. National cameras captured the brawl—issue your immediate Owner directive:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                onClick={() => onResolveCampBrawl('BACK_PLAYERS_SET_TONE')}
                className="p-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-left transition cursor-pointer"
              >
                <div className="text-xs font-bold text-amber-300">
                  1. Back Your Players &amp; Let Them Set the Physical Tone
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Grants <strong className="text-emerald-300">+6% Trench Physicality OVR Boost for Weeks 1–3</strong> and <strong className="text-emerald-300">+8% Fan Morale</strong>, but incurs a <strong className="text-rose-300">-$200,000 (-$0.20M) Commissioner Cash Fine</strong> and <strong className="text-rose-300">-15 Relationship with {partnerTeam.ownerName}</strong>.
                </div>
              </button>

              <button
                onClick={() => onResolveCampBrawl('CAPTAINS_BREAK_IT_UP')}
                className="p-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-left transition cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-300">
                  2. Order HC &amp; Team Captains to Break It Up &amp; Fine Instigators
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Saves the $200,000 league fine, grants <strong className="text-emerald-300">+5% Commissioner Approval</strong>, and tests your Captaincy Shield ({captainShield.shieldScore}/100 &rarr; {captainShield.shieldScore >= 75 ? '+6 Locker Room Chemistry' : '-4 Chemistry from Hothead pushback'}).
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
