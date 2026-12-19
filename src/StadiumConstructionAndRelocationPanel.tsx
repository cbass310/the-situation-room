import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  DollarSign,
  Globe,
  Hammer,
  Landmark,
  Lock,
  MapPin,
  MessageSquare,
  Plane,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Vote,
} from 'lucide-react';
import {
  CivicDisruptionResolutionPath,
  HungryMarketCandidate,
  HungryMarketTierId,
  LeagueState,
  RpgNpcTarget,
  StadiumConstructionPathId,
} from './types';
import {
  buildInitialHungryMarkets24,
  buildInitialStadiumMasterPlan,
  computeStructuralMaxCondition,
  evaluateRelocationMarketUnlock,
  evaluateStadiumFinancingBreakdown,
  fmtM,
  formatMayorDisplayName,
  isVenueInGoodStanding,
  STADIUM_CONSTRUCTION_PATHS_CATALOG,
} from './engine';
import { resolveConstructionPathStadiumVisual } from './stadiumVisualManifest';
import { TeamCrestSVG } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

export type StadiumLeaseCrossroadsActionId =
  | 'SIGN_5YR_BRIDGE_LEASE'
  | 'SIGN_15YR_RENO_GRANT_LEASE'
  | 'BREAK_GROUND_30YR_NEW_MEGAPLEX'
  | 'TRIGGER_RELOCATION_CROSSROADS_ULTIMATUM';

export interface StadiumLeaseRenewalAndObsolescenceDeskPanelProps {
  state: LeagueState;
  onExecuteLeaseCrossroadsAction?: (actionId: StadiumLeaseCrossroadsActionId, targetCityId?: string) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onJumpToExpansionTab?: () => void;
  onNavigateToSponsors?: () => void;
  compactMode?: boolean;
  columnMode?: boolean;
}

export const StadiumLeaseRenewalAndObsolescenceDeskPanel: React.FC<
  StadiumLeaseRenewalAndObsolescenceDeskPanelProps
> = ({
  state,
  onExecuteLeaseCrossroadsAction,
  onOpenRpgModal,
  onJumpToExpansionTab,
  onNavigateToSponsors,
  compactMode = false,
  columnMode = false,
}) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const smp = state.stadiumMasterPlan || buildInitialStadiumMasterPlan(userTeam.city);
  const hungryMarkets = state.hungryMarkets || buildInitialHungryMarkets24();

  const stadiumAgeYears = Math.max(
    0,
    Math.round(smp.stadiumAgeYears ?? state.stadium.stadiumAgeYears ?? 24)
  );
  const leaseYearsRemaining = Math.max(
    0,
    Math.round(smp.leaseYearsRemaining ?? state.stadium.leaseYearsRemaining ?? 6)
  );
  const structuralMaxCondition = computeStructuralMaxCondition(stadiumAgeYears);
  const currentCondition = Math.min(
    structuralMaxCondition,
    Math.round(state.stadium.condition ?? 80)
  );
  const isStructurallyObsolete = stadiumAgeYears >= 30 || structuralMaxCondition <= 65;
  const isSevereDecayAge = stadiumAgeYears >= 35;
  const venueGoodStanding = isVenueInGoodStanding(state);
  const yearsUntilCapitalWindow = Math.max(1, 11 - stadiumAgeYears);

  const councilYesVotes = state.cityHall.council.filter(
    (c) => c.supportScore + Math.round((smp.suburbanLeverageBonusPct || 0) * 0.4) >= 55
  ).length;

  const mayorCleanName = formatMayorDisplayName(state.cityHall.mayorName);

  // Top 3 Relocation Sweetheart Offers (65%–75%+ free public stadium funding + Age-0 / 100% Condition megaplex)
  const sweetheartOffers = useMemo(() => {
    return [...hungryMarkets]
      .filter((hm) => hm.publicSubsidyPct >= 65)
      .sort((a, b) => b.publicSubsidyPct - a.publicSubsidyPct)
      .slice(0, 3);
  }, [hungryMarkets]);

  return (
    <div
      data-testid="stadium-lease-renewal-desk"
      data-lease-desk="stadium-lease-lifecycle-desk"
      data-stadium-age={stadiumAgeYears}
      data-structural-max={structuralMaxCondition}
      data-lease-years={leaseYearsRemaining}
      className="bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#0b101b] border-2 border-amber-500/40 rounded-xl p-4 space-y-3.5 shadow-xl"
    >
      <div
        data-testid="stadium-lease-lifecycle-desk"
        className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              MUNICIPAL STADIUM LEASE &amp; 30–50 YR STRUCTURAL LIFECYCLE
            </span>
            {onOpenRpgModal && !compactMode && (
              <button
                type="button"
                data-testid="lease-desk-open-mayor-rpg-btn"
                onClick={() =>
                  onOpenRpgModal({
                    entityType: 'COUNCIL_MAYOR',
                    entityId: 'MAYOR',
                    forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                  })
                }
                className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 cursor-pointer transition"
              >
                💬 Negotiate Lease w/ {mayorCleanName} ({state.cityHall.mayorApproval}%)
              </button>
            )}
            {onNavigateToSponsors && (
              <button
                type="button"
                data-testid="stadium-to-sponsors-btn"
                onClick={onNavigateToSponsors}
                className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/50 cursor-pointer transition"
              >
                🤝 Manage Stadium Naming Rights &amp; Sponsorships &rarr;
              </button>
            )}
          </div>
          <h4 className="text-base font-bold text-white mt-1">
            📜 Municipal Stadium Lease &amp; 30-50 Yr Structural Lifecycle Desk
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            {state.stadium.name} · Cosmetic maintenance can never exceed your stadium&apos;s{' '}
            <strong className="text-amber-300">
              Structural Max Ceiling ({structuralMaxCondition}%)
            </strong>
            . Venues 30–50+ years old require a New Ground-Up Megaplex or Relocation to reset age to 0 and ceiling to 100%.
          </p>
        </div>

        {/* 4 Core Lifecycle Telemetry Pills */}
        <div className={`grid ${columnMode ? 'grid-cols-2 w-full' : 'grid-cols-2 sm:grid-cols-4'} gap-2 text-xs font-mono`}>
          <div
            data-testid="stadium-lease-years-remaining"
            className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2"
          >
            <div className="text-[10px] text-slate-400">LEASE REMAINING</div>
            <div
              className={`font-bold text-sm ${
                leaseYearsRemaining <= 3 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {leaseYearsRemaining} Yr(s)
            </div>
          </div>

          <div
            data-testid="stadium-age-years"
            className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2"
          >
            <div className="text-[10px] text-slate-400">STADIUM AGE</div>
            <div
              className={`font-bold text-sm ${
                stadiumAgeYears >= 30 ? 'text-amber-400' : 'text-white'
              }`}
            >
              {stadiumAgeYears} Yrs
            </div>
          </div>

          <div
            data-testid="stadium-condition-vs-structural-max"
            className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2"
          >
            <div className="text-[10px] text-slate-400">COND vs. MAX CEILING</div>
            <div className="font-bold text-sm text-sky-300">
              {currentCondition}% / {structuralMaxCondition}% Max
            </div>
          </div>

          <div
            data-testid="stadium-council-yes-votes"
            className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2"
          >
            <div className="text-[10px] text-slate-400">CITY COUNCIL VOTES</div>
            <div
              className={`font-bold text-sm ${
                councilYesVotes >= 4 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {councilYesVotes}/7 Votes
            </div>
          </div>
        </div>
      </div>

      {/* v7.4.3 Lifecycle Lock: Modern venues (Condition >= 80% & Age <= 10 Yrs, no active Civic Disruption) show Venue In Good Standing instead of Structural Obsolescence / Rebuild pressures */}
      {venueGoodStanding ? (
        <div
          data-testid="venue-in-good-standing-card"
          className="rounded-xl px-4 py-3.5 border border-emerald-500/50 bg-emerald-950/30 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono font-extrabold text-emerald-300 uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Venue In Good Standing · Modern Championship Facility</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-mono font-bold text-emerald-200">
              Capital Window Locked
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong className="text-white">{state.stadium.name}</strong> is in prime structural condition (
            <strong className="text-emerald-300">{currentCondition}% Condition</strong> ·{' '}
            <strong className="text-white">Age {stadiumAgeYears} Yrs</strong> ·{' '}
            <strong className="text-sky-300">{leaseYearsRemaining} Yr(s) on Lease</strong>). Municipal new-stadium subsidies and structural obsolescence warnings remain locked until your next capital-planning window opens in{' '}
            <strong className="text-amber-300">{yearsUntilCapitalWindow} season(s)</strong> (Age 11+ or Condition &lt; 80%).
          </p>
        </div>
      ) : (
        <>
          {/* Structural Obsolescence Warning / Lifecycle Ceiling Banner */}
          <div
            data-testid="structural-obsolescence-warning-badge"
            className={`rounded-lg px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
              isStructurallyObsolete
                ? 'bg-rose-950/40 border-rose-500/60 text-rose-200'
                : 'bg-amber-950/25 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  isStructurallyObsolete ? 'text-rose-400' : 'text-amber-400'
                }`}
              />
              <span className="font-bold">
                🏗️ STRUCTURAL OBSOLESCENCE WARNING (Age {stadiumAgeYears} Yrs · Max Structural Ceiling{' '}
                {structuralMaxCondition}%)
              </span>
            </div>
            <span className="text-[11px] text-slate-300">
              {isSevereDecayAge
                ? '35–50+ Yr Obsolete Venue: -$10.0M/yr infrastructure decay · Ineligible for Gridiron Bowl Host Bids until New Ground-Up Stadium or Relocation!'
                : isStructurallyObsolete
                ? '30+ Yr Aging Structure: Maintenance capped at Structural Ceiling · Ground-Up Megaplex or Relocation recommended!'
                : 'Degrades -1.5%/yr after Age 22 down to 45%–55% Max Ceiling at Ages 35–50+ (Cosmetic upgrades capped at Ceiling)'}
            </span>
          </div>

          {/* 4 Concrete Lease & Crossroads Actions */}
          <div className={`grid grid-cols-1 ${columnMode ? '' : 'md:grid-cols-2'} gap-2.5`}>
            <button
              type="button"
              data-testid="lease-action-bridge-5yr"
              onClick={() => onExecuteLeaseCrossroadsAction?.('SIGN_5YR_BRIDGE_LEASE')}
              className="p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-sky-400/60 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
            >
              <div data-testid="lease-renew-5yr" className="text-xs font-bold text-sky-300">
                📝 Sign 5-Year Short-Term Bridge Lease (+5 Yrs Lease, $0 Bond, Keeps Relocation Leverage)
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Extends lease from {leaseYearsRemaining} to {leaseYearsRemaining + 5} yrs · Keeps Relocation Opt-Out Clause Active · Clears Lease Alert
              </div>
            </button>

            <button
              type="button"
              data-testid="lease-action-renewal-15yr"
              onClick={() => onExecuteLeaseCrossroadsAction?.('SIGN_15YR_RENO_GRANT_LEASE')}
              className="p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400/60 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
            >
              <div data-testid="lease-renew-15yr" className="text-xs font-bold text-emerald-300">
                🏛️ Sign 15-Year Municipal Lease Renewal &amp; Renovation Grant (+15 Yrs Lease, +$45M City Grant, +15% Cond up to Structural Max)
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                +{15} Yrs Lease · Boosts Condition to {Math.min(structuralMaxCondition, currentCondition + 15)}% (Max {structuralMaxCondition}%) · +$45M Cash Grant &amp; +$8.0M/yr Tax Relief
              </div>
            </button>

            <button
              type="button"
              data-testid="lease-action-new-megaplex-30yr"
              onClick={() => onExecuteLeaseCrossroadsAction?.('BREAK_GROUND_30YR_NEW_MEGAPLEX')}
              className="p-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/50 hover:border-emerald-400 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
            >
              <div data-testid="lease-build-30yr-megaplex" className="text-xs font-bold text-emerald-200">
                🏟️ Break Ground on New 30-Year 50/50 Public-Private Megaplex (+30 Yrs Lease, Resets Stadium Age to 0 &amp; Structural Max to 100%)
              </div>
              <div className="text-[11px] font-mono text-emerald-300/90">
                {councilYesVotes >= 4
                  ? `Council Approved (${councilYesVotes}/7 Votes) · `
                  : `Private Owner Co-Financing Bridge (${councilYesVotes}/7 Council) · `}
                Demolishes old venue &rarr; Age 0 Yrs, 100% Condition, 30-Yr Lease &amp; +$1.25B Franchise Valuation!
              </div>
            </button>

            <button
              type="button"
              data-testid="lease-action-crossroads-ultimatum"
              onClick={() => onExecuteLeaseCrossroadsAction?.('TRIGGER_RELOCATION_CROSSROADS_ULTIMATUM')}
              className="p-3 rounded-xl bg-amber-950/35 hover:bg-amber-900/45 border border-amber-500/50 hover:border-amber-400 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
            >
              <div data-testid="lease-relocation-ultimatum" className="text-xs font-bold text-amber-200">
                🚚 Trigger Stadium Crossroads Ultimatum: Demand 60% City Subsidy or Explore Relocation (🌍 Expansion)
              </div>
              <div className="text-[11px] font-mono text-amber-300/90">
                Pressures City Hall (+1 Swing Council Vote if Winning &gt; .550, -12% Local Fan Pulse) &amp; Unlocks 3 Rival City 65%–75% Free Megaplex Sweetheart Offers!
              </div>
            </button>
          </div>
        </>
      )}

      {/* 3 Rival City Relocation Sweetheart Offers (Unlocked strictly AFTER clicking Trigger Stadium Crossroads Ultimatum) */}
      {Boolean(smp.relocationCrossroadsUltimatumActive) && (
        <div
          data-testid="crossroads-sweetheart-relocation-offers"
          className="bg-slate-950/90 border border-amber-500/40 rounded-xl p-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono font-bold text-amber-300 uppercase">
              ✈️ 3 Rival City Relocation Sweetheart Offers (65%–75%+ Public Funding + Age-0 / 100% Condition Megaplex)
            </div>
            {onJumpToExpansionTab && (
              <button
                type="button"
                onClick={onJumpToExpansionTab}
                className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-mono font-bold cursor-pointer"
              >
                Open 🌍 Expansion &amp; Relocation Hub &rarr;
              </button>
            )}
          </div>
          <div className={`grid grid-cols-1 ${columnMode ? '' : 'md:grid-cols-3'} gap-2.5`}>
            {sweetheartOffers.map((offer) => (
              <div
                key={offer.id}
                data-testid={`sweetheart-relocation-card-${offer.id}`}
                className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-white">
                      {offer.city} {offer.suggestedNickname}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                      {offer.publicSubsidyPct}% Free Public Subsidy
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                    {offer.proposedStadiumName} ({offer.proposedRoofType}) · Age 0 / 100% Cond
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                    {formatMayorDisplayName(offer.mayorName)}: &ldquo;{offer.sweetheartPackageSummary}&rdquo;
                  </div>
                </div>
                <button
                  type="button"
                  data-testid={`accept-sweetheart-relocation-${offer.id}`}
                  onClick={() =>
                    onExecuteLeaseCrossroadsAction?.(
                      'TRIGGER_RELOCATION_CROSSROADS_ULTIMATUM',
                      offer.id
                    )
                  }
                  className="w-full py-1.5 px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-bold text-[11px] cursor-pointer transition"
                >
                  ✈️ Select {offer.city} Sweetheart Package ({offer.publicSubsidyPct}% Public Bond)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export interface StadiumConstructionConsolePanelProps {
  state: LeagueState;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onSelectStadiumPath: (pathId: StadiumConstructionPathId) => void;
  onChangePslPrice: (pricePerSeat: number) => void;
  onChangePublicSubsidyPct: (pct: number) => void;
  onChangeTvCampaignSpend: (spendM: number) => void;
  onChangeContractorMode: (mode: 'FIXED_PRICE_GUARANTEE' | 'AGGRESSIVE_FAST_TRACK') => void;
  onPitchSuburbanMayorLeverage: () => void;
  onCallCouncilAndVoterReferendum: () => void;
  onBreakGroundOnStadiumProject: () => void;
  onAdvanceStadiumConstructionPhase: () => void;
  onSelectRelocationCity: (cityId: string) => void;
  onChangeRelocationFeeBribe: (feeM: number) => void;
  onFileAndCallRelocationBoardroomVote: (cityId: string) => void;
  onExecuteLeaseCrossroadsAction?: (
    actionId: StadiumLeaseCrossroadsActionId,
    targetCityId?: string
  ) => void;
  onJumpToExpansionTab?: () => void;
  onNavigateToSponsors?: () => void;
  columnMode?: boolean;
}

export const StadiumConstructionConsolePanel: React.FC<
  StadiumConstructionConsolePanelProps
> = ({
  state,
  onOpenRpgModal,
  onSelectStadiumPath,
  onChangePslPrice,
  onChangePublicSubsidyPct,
  onChangeTvCampaignSpend,
  onChangeContractorMode,
  onPitchSuburbanMayorLeverage,
  onCallCouncilAndVoterReferendum,
  onBreakGroundOnStadiumProject,
  onAdvanceStadiumConstructionPhase,
  onSelectRelocationCity,
  onChangeRelocationFeeBribe,
  onFileAndCallRelocationBoardroomVote,
  onExecuteLeaseCrossroadsAction,
  onJumpToExpansionTab,
  onNavigateToSponsors,
  columnMode = false,
}) => {
  const [financingModalOpen, setFinancingModalOpen] = useState(false);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const smp = state.stadiumMasterPlan || buildInitialStadiumMasterPlan(userTeam.city);
  const hungryMarkets = state.hungryMarkets || buildInitialHungryMarkets24();
  const cSuite = state.cSuite;

  const fin = evaluateStadiumFinancingBreakdown(
    state,
    smp.selectedPath,
    smp.pslPricePerSeat,
    smp.negotiatedPublicSubsidyPct,
    smp.contractorMode
  );

  const councilYesVotes = state.cityHall.council.filter(
    (c) => c.supportScore + Math.round(smp.suburbanLeverageBonusPct * 0.4) >= 55
  ).length;

  const selectedHungryCity =
    hungryMarkets.find((hm) => hm.id === smp.selectedRelocationCityId) || hungryMarkets[0];

  // Calculate projected 24-Owner Boardroom Relocation Vote for Path 4
  const projectedRelocationYesVotes = useMemo(() => {
    const feeBonusVotes = Math.round(((smp.leagueRelocationFeeBribeM - 450) / 300) * 8);
    const ceoBonusVotes = (cSuite?.ceo?.boardroomInfluence || 75) >= 85 ? 2 : 1;
    const baseYes = state.owners.filter((o) => {
      if (o.isUser) return true;
      if (selectedHungryCity.rivalOwnerAngerIds.includes(o.id)) return false;
      return o.relationship >= 5 || o.allied || o.archetype === 'Big-Market Mogul';
    }).length;
    return Math.min(32, Math.max(12, baseYes + feeBonusVotes + ceoBonusVotes));
  }, [state.owners, smp.leagueRelocationFeeBribeM, selectedHungryCity, cSuite]);

  const structuralMax = computeStructuralMaxCondition(smp.stadiumAgeYears);
  const selectedPathSpec =
    STADIUM_CONSTRUCTION_PATHS_CATALOG.find((p) => p.id === smp.selectedPath) ||
    STADIUM_CONSTRUCTION_PATHS_CATALOG[0];

  if (isVenueInGoodStanding(state)) {
    const stadiumAge = Math.max(0, Math.round(smp.stadiumAgeYears ?? state.stadium.stadiumAgeYears ?? 0));
    const leaseYrs = Math.max(0, Math.round(smp.leaseYearsRemaining ?? state.stadium.leaseYearsRemaining ?? 15));
    const condPct = Math.min(structuralMax, Math.round(state.stadium.condition ?? 90));
    const nextWindowSeasons = Math.max(1, 11 - stadiumAge);
    return (
      <div
        data-testid="stadium-master-plan-good-standing-lock"
        className="bg-[#111827] border border-emerald-500/40 rounded-xl p-4 space-y-3 shadow-xl"
      >
        <div className="border-b border-[#1f2b3e] pb-3 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" /> VENUE IN GOOD STANDING
          </span>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
            Capital-Planning Window Closed
          </h3>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-white">{state.stadium.name}</strong> meets elite league facility benchmarks (
            <strong className="text-emerald-300">{condPct}% Condition</strong> ·{' '}
            <strong className="text-white">Age {stadiumAge} Yrs</strong>). The 4-Path New Stadium Master Plan automatically unlocks once the venue reaches{' '}
            <strong className="text-amber-300">Age 11+</strong> ({nextWindowSeasons} yr(s)), drops below{' '}
            <strong className="text-amber-300">80% Condition</strong>, or faces a Civic Disruption crisis.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
            <div className="text-[9.5px] text-slate-400">LEASE</div>
            <div className="text-emerald-300 font-bold">{leaseYrs} Yrs</div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
            <div className="text-[9.5px] text-slate-400">CONDITION</div>
            <div className="text-sky-300 font-bold">{condPct}%</div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5">
            <div className="text-[9.5px] text-slate-400">NEXT WINDOW</div>
            <div className="text-amber-300 font-bold">+{nextWindowSeasons} Yr(s)</div>
          </div>
        </div>
      </div>
    );
  }

  const renderFullMasterPlanBody = () => (
    <div
      data-testid={columnMode ? 'stadium-construction-console-modal-body' : 'stadium-construction-console'}
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-5"
    >
      {/* Top Header & Current Lease / Non-Relocation Telemetry */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1f2b3e] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              data-testid="stadium-construction-console-badge"
              className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
            >
              NEW STADIUM MASTER PLAN, PSL FINANCING &amp; MUNICIPAL REFERENDUM CONSOLE
            </span>
            {smp.activeSuburbanRetailVillageAnnualCashM > 0 && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                SUBURBAN MIXED-USE VILLAGE ACTIVE (+$45M/YR UNSHARED)
              </span>
            )}
            {smp.activeHomeAltitudeOvrEdge > 0 && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                HIGH-ALTITUDE HOME FORTRESS (+{smp.activeHomeAltitudeOvrEdge.toFixed(1)} OVR)
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-400" />
            4-Path New Stadium Construction Console, PSLs, Voter Referendums &amp; Suburban Leverage
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Jointly managed by Owner, CEO {cSuite?.ceo.name || 'Victoria Sterling'} (Bond Rate -
            {(6.5 - fin.annualInterestRatePct).toFixed(2)}%) &amp; Team President{' '}
            {cSuite?.president.name || 'Marcus Vance'} (Civic Lobbying +
            {cSuite?.president.civicLobbying || 84})
          </p>
        </div>

        {/* 5 Telemetry Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
            <div className="text-[10px] text-slate-400">VENUE &amp; AGE</div>
            <div className="text-white font-bold truncate" title={state.stadium.name}>
              {smp.stadiumAgeYears} Yrs Old
            </div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
            <div className="text-[10px] text-slate-400">COND / MAX</div>
            <div
              className={`font-bold ${
                state.stadium.condition >= 80 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {Math.round(state.stadium.condition)}% / {structuralMax}%
            </div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
            <div className="text-[10px] text-slate-400">LEASE REM</div>
            <div
              className={`font-bold ${
                smp.leaseYearsRemaining <= 2 ? 'text-amber-400' : 'text-white'
              }`}
            >
              {smp.leaseYearsRemaining} Seasons
            </div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
            <div className="text-[10px] text-slate-400">ROOF STATUS</div>
            <div className="text-sky-300 font-bold">{state.stadium.roofType || 'Open-Air'}</div>
          </div>
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-2">
            <div className="text-[10px] text-slate-400">NON-RELO CLAUSE</div>
            <div
              className={`font-bold ${
                smp.nonRelocationClauseActive ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {smp.nonRelocationClauseActive
                ? `Active ($${smp.nonRelocationBreakPenaltyM}M Break)`
                : 'Expired (Free)'}
            </div>
          </div>
        </div>
      </div>

      {/* Active Multi-Year Construction Tracker Banner (If Construction is Underway or Complete) */}
      {smp.activeConstructionProject && (
        <div className="bg-gradient-to-r from-emerald-950/60 via-[#0b101b] to-sky-950/50 border border-emerald-500/40 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-emerald-400 font-bold uppercase flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5" />
                MULTI-YEAR STADIUM CONSTRUCTION TRACKER · STAGE: {smp.activeConstructionProject.stage.replace(/_/g, ' ')}
              </div>
              <h4 className="text-base font-bold text-white mt-0.5">
                {smp.activeConstructionProject.targetStadiumName} ({smp.activeConstructionProject.targetCity} ·{' '}
                {smp.activeConstructionProject.targetRoofType})
              </h4>
              <div className="text-xs text-slate-300 font-mono mt-0.5">
                Total CapEx: ${(smp.activeConstructionProject.totalCostB).toFixed(2)}B · Public Bonds:{' '}
                {fmtM(smp.activeConstructionProject.publicShareM)} · PSL Fan Crowd-Fund:{' '}
                {fmtM(smp.activeConstructionProject.pslShareM)} · Owner Debt Service:{' '}
                {fmtM(smp.activeConstructionProject.annualDebtServiceM)}/yr
                {smp.activeConstructionProject.costOverrunIncurredM > 0 && (
                  <span className="text-rose-400 ml-2">
                    · Steel/Inflation Cost Overrun Incurred: -{fmtM(smp.activeConstructionProject.costOverrunIncurredM)}!
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {smp.activeConstructionProject.stage !== 'GRAND_OPENING_COMPLETE' ? (
                <button
                  onClick={onAdvanceStadiumConstructionPhase}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs transition cursor-pointer whitespace-nowrap"
                >
                  Advance Construction Milestone ({smp.activeConstructionProject.seasonsRemaining} Yr Left) &rarr;
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-mono text-xs font-bold">
                  ✓ GRAND OPENING RIBBON-CUTTING COMPLETE (100% CONDITION)
                </span>
              )}
            </div>
          </div>

          {/* 3-Step Visual Progress Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
            {[
              { id: 'SITE_PREP', label: 'Year 1: Excavation & Foundation Site Prep' },
              { id: 'STEEL_TOPPING_OUT', label: 'Year 2: Structural Steel & Roof Truss Topping Out' },
              { id: 'GRAND_OPENING_COMPLETE', label: 'Year 3: Luxury Suite Fit-Out & Grand Opening' },
            ].map((step, idx) => {
              const currentStage = smp.activeConstructionProject?.stage;
              const isDone =
                currentStage === 'GRAND_OPENING_COMPLETE' ||
                (currentStage === 'STEEL_TOPPING_OUT' && idx <= 1) ||
                (currentStage === 'SITE_PREP' && idx === 0);
              return (
                <div
                  key={step.id}
                  className={`p-2.5 rounded-lg border flex items-center justify-between ${
                    isDone
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold'
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-500'
                  }`}
                >
                  <span>{step.label}</span>
                  {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
              );
            })}
          </div>

          {smp.activeConstructionProject.playingInTempCollegeVenue && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>TEMPORARY DISPLACEMENT VENUE ACTIVE:</strong> Playing home games at{' '}
                {smp.activeConstructionProject.tempVenueName} during Translucent Canopy construction (-45% Luxury Suite revenue until Grand Opening).
              </span>
            </div>
          )}
        </div>
      )}

      {/* 1. THE 4 STADIUM CONSTRUCTION / RENOVATION / RELOCATION MASTER PLANS */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
            1. Select Stadium Master Plan Path (Canopy Renovation vs. Suburban Dome Village vs. Downtown Mega-Dome vs. 24-City Relocation)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                onOpenRpgModal({
                  entityType: 'COUNCIL_MAYOR',
                  entityId: 'MAYOR',
                  forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                })
              }
              className="px-2.5 py-1 rounded bg-[#0b101b] hover:bg-emerald-600/20 border border-[#1f2b3e] hover:border-emerald-500/40 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              RPG Meet Downtown {state.cityHall.mayorName} ({state.cityHall.mayorApproval}%)
            </button>
            <button
              onClick={() =>
                onOpenRpgModal({
                  entityType: 'COUNCIL_MAYOR',
                  entityId: 'SUBURBAN_MAYOR',
                  forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                })
              }
              className="px-2.5 py-1 rounded bg-[#0b101b] hover:bg-amber-600/20 border border-[#1f2b3e] hover:border-amber-500/40 text-xs font-mono text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              RPG Meet Suburban {smp.suburbanMayorName} (+25% Leverage)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {STADIUM_CONSTRUCTION_PATHS_CATALOG.map((path) => {
            const isSelected = smp.selectedPath === path.id;
            const pathVisual = resolveConstructionPathStadiumVisual(path.id, selectedHungryCity?.city);
            return (
              <div
                key={path.id}
                onClick={() => onSelectStadiumPath(path.id)}
                className={`rounded-xl border transition cursor-pointer flex flex-col justify-between overflow-hidden ${
                  isSelected
                    ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/50'
                    : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500'
                }`}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#1f2b3e] bg-[#060911]">
                  <img
                    src={pathVisual.url}
                    alt={`${path.fullTitle} — ${pathVisual.label}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060911]/85 via-transparent to-transparent" />
                  <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[9.5px] font-mono font-bold text-amber-300">
                    {pathVisual.label}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                      ${path.baseCostB.toFixed(1)}B · {path.buildSeasons} Yrs
                    </span>
                    <span className="text-[10px] font-mono text-sky-300 font-semibold">
                      +{path.forbesValuationJumpB.toFixed(2)}B Forbes Val
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-2">{path.fullTitle}</h4>
                  <div className="text-[11px] font-mono text-amber-300 mt-0.5">
                    {path.realWorldModel}
                  </div>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{path.summary}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#1f2b3e] grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                  <div>
                    <span className="text-slate-500">Capacity:</span>{' '}
                    <span className="text-white font-bold">
                      {path.targetCapacity.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Suites:</span>{' '}
                    <span className="text-emerald-400 font-bold">+{path.addedSuites}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Roof:</span>{' '}
                    <span className="text-sky-300">{path.targetRoofType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Unshared Cash:</span>{' '}
                    <span className="text-emerald-400 font-bold">
                      +${path.unsharedAnnualBonusM}M/yr
                    </span>
                  </div>
                </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. PSLs, MUNICIPAL BOND SPLIT, VOTER REFERENDUM & CONTRACTOR OVERRUN CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 Cols: 3 Financial Levers */}
        <div className="lg:col-span-7 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1f2b3e] pb-2.5">
            <div>
              <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                2. Stadium Financing Levers: PSLs, Public Bond Split &amp; Contractor Overrun Shield
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Crowd-fund up to $600M debt-free via Personal Seat Licenses and negotiate hotel/STAR bonds
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              Total Cost: ${(fin.totalProjectCostM / 1000).toFixed(2)}B
            </span>
          </div>

          {/* Lever A: Personal Seat License (PSL) Fan Campaign Slider ($0 to $20,000/seat -> up to $600M) */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between text-xs font-mono">
              <span className="text-white font-semibold">
                A. Personal Seat License (PSL) Campaign (${smp.pslPricePerSeat.toLocaleString()}/seat)
              </span>
              <span className="text-emerald-400 font-bold">
                Raises {fmtM(fin.pslTotalRaisedM)} Debt-Free ({fin.pslFanPulseHitPct > 0 ? `-${fin.pslFanPulseHitPct}% Fan Pulse` : '0% Fan Hit'})
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={20000}
              step={1250}
              value={smp.pslPricePerSeat}
              onChange={(e) => onChangePslPrice(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>$0 PSL (No Fan Backlash)</span>
              <span>$7,500 PSL (~$225M Raised)</span>
              <span>$15,000 PSL (~$450M)</span>
              <span>$20,000 Max PSL ($600M Debt-Free · -18% Fan Pulse)</span>
            </div>
          </div>

          {/* Lever B: Municipal Public Tax Subsidy % & TV Campaign */}
          <div className="space-y-1.5 pt-2 border-t border-[#1f2b3e]">
            <div className="flex flex-wrap items-center justify-between text-xs font-mono">
              <span className="text-white font-semibold">
                B. Public Tax Subsidy Bond Request ({fin.effectivePublicSubsidyPct}% Public /{' '}
                {100 - fin.effectivePublicSubsidyPct}% Private)
              </span>
              <span className="text-sky-300 font-bold">
                Public Bonds: {fmtM(fin.publicBondShareM)} · Projected Voter Poll:{' '}
                <strong
                  className={
                    fin.projectedVoterYesPct >= 50 ? 'text-emerald-400' : 'text-rose-400'
                  }
                >
                  {fin.projectedVoterYesPct}% YES
                </strong>
              </span>
            </div>
            {smp.selectedPath !== 'PATH_4_OUT_OF_MARKET_RELOCATION' ? (
              <>
                <input
                  type="range"
                  min={30}
                  max={80}
                  step={5}
                  value={smp.negotiatedPublicSubsidyPct}
                  onChange={(e) => onChangePublicSubsidyPct(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>30% Public (Easy Referendum Pass)</span>
                  <span>50% Public Partnership</span>
                  <span>80% Public STAR/Hotel Bonds (Hard Voter Poll)</span>
                </div>
              </>
            ) : (
              <div className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded px-3 py-1.5">
                Locked to {selectedHungryCity.city}&apos;s Pre-Approved Sweetheart Package:{' '}
                <strong>{selectedHungryCity.publicSubsidyPct}% Public Stadium Subsidy ({fmtM(fin.publicBondShareM)})</strong>
              </div>
            )}

            {/* TV Campaign & Suburban Extortion Leverage Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-300">&quot;Yes on Stadium Jobs&quot; TV Blitz:</span>
                  <span className="text-emerald-400 font-bold">
                    ${smp.tvCampaignSpendM.toFixed(1)}M (+{Math.round(smp.tvCampaignSpendM * 1.6)}% Poll)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={smp.tvCampaignSpendM}
                  onChange={(e) => onChangeTvCampaignSpend(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 flex flex-col justify-between">
                <div className="text-[11px] font-mono text-slate-300">
                  Suburban / Relocation Extortion Leverage:{' '}
                  <strong className="text-amber-300">+{smp.suburbanLeverageBonusPct}%</strong>
                </div>
                <button
                  onClick={onPitchSuburbanMayorLeverage}
                  className="mt-1.5 w-full py-1.5 px-2.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-[11px] transition cursor-pointer"
                >
                  Pit Suburban Mayor vs. Downtown (+25% Leverage)
                </button>
              </div>
            </div>
          </div>

          {/* Lever C: Contractor Guarantee vs. Fast-Track Build */}
          <div className="pt-2 border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono text-white font-semibold">
              C. Construction Contract Structure:
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onChangeContractorMode('FIXED_PRICE_GUARANTEE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                  smp.contractorMode === 'FIXED_PRICE_GUARANTEE'
                    ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                    : 'bg-[#111827] text-slate-300 border-[#1f2b3e]'
                }`}
              >
                Fixed-Price Guarantee (+10% Fee · $0 Overrun Risk)
              </button>
              <button
                onClick={() => onChangeContractorMode('AGGRESSIVE_FAST_TRACK')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                  smp.contractorMode === 'AGGRESSIVE_FAST_TRACK'
                    ? 'bg-amber-500 text-[#060911] border-amber-400'
                    : 'bg-[#111827] text-slate-300 border-[#1f2b3e]'
                }`}
              >
                Aggressive Fast-Track ($0 Upfront · $150M-$350M Overrun Risk)
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Financing Waterfall & Approval Action Box */}
        <div className="lg:col-span-5 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="text-xs font-mono font-bold text-sky-400 uppercase border-b border-[#1f2b3e] pb-2">
              Capital Stack &amp; Ballot / Boardroom Execution
            </div>

            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span>1. Public Municipal / STAR Bonds ({fin.effectivePublicSubsidyPct}%):</span>
                <span className="text-emerald-400 font-bold">{fmtM(fin.publicBondShareM)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>2. Personal Seat Licenses (PSLs Crowd-Funded):</span>
                <span className="text-emerald-400 font-bold">{fmtM(fin.pslTotalRaisedM)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>3. Owner Private Stadium Financing Debt:</span>
                <span className="text-amber-300 font-bold">{fmtM(fin.ownerPrivateDebtM)}</span>
              </div>
              <div className="flex justify-between text-slate-400 pt-1 border-t border-[#1f2b3e]">
                <span>Annual Private Debt Service ({fin.annualInterestRatePct}% CEO Rate):</span>
                <span className="text-rose-400 font-bold">-{fmtM(fin.annualDebtServiceM)}/yr</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Post-Opening Unshared Revenue &amp; Valuation Lift:</span>
                <span className="text-emerald-400 font-bold">
                  +${fin.pathMeta.unsharedAnnualBonusM}M/yr · +${fin.pathMeta.forbesValuationJumpB.toFixed(2)}B Val
                </span>
              </div>
            </div>

            {smp.selectedPath !== 'PATH_4_OUT_OF_MARKET_RELOCATION' ? (
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">7-Seat City Council Whip Count:</span>
                  <span
                    className={`font-bold ${
                      councilYesVotes >= 4 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {councilYesVotes} / 7 YES (4 Required)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Projected Public Voter Referendum:</span>
                  <span
                    className={`font-bold ${
                      fin.projectedVoterYesPct >= 50 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {fin.projectedVoterYesPct}% YES (50% Required)
                  </span>
                </div>
                {smp.lastReferendumYesPct !== null && (
                  <div className="text-[11px] text-sky-300">
                    Last Ballot Result: {smp.lastReferendumYesPct}% YES (
                    {smp.voterReferendumPassed ? 'APPROVED BY VOTERS' : 'DEFEATED AT BALLOT BOX'})
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 space-y-2.5 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-bold">
                    Target Relocation City: {selectedHungryCity.city}, {selectedHungryCity.stateOrProvince}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    {selectedHungryCity.publicSubsidyPct}% Public Funded
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-400">League Relocation Fee Bribe to 31 Owners:</span>
                    <span className="text-amber-300 font-bold">
                      ${smp.leagueRelocationFeeBribeM}M (${(smp.leagueRelocationFeeBribeM / 31).toFixed(1)}M/owner)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={450}
                    max={750}
                    step={25}
                    value={smp.leagueRelocationFeeBribeM}
                    onChange={(e) => onChangeRelocationFeeBribe(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-[#1f2b3e]">
                  <span className="text-slate-400">Projected 32-Owner Boardroom Vote:</span>
                  <span
                    className={`font-bold ${
                      projectedRelocationYesVotes >= 24 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {projectedRelocationYesVotes} / 32 YES (24 Supermajority Needed)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            {smp.selectedPath !== 'PATH_4_OUT_OF_MARKET_RELOCATION' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={onCallCouncilAndVoterReferendum}
                  className="py-2.5 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Vote className="w-4 h-4" />
                  1. Call Council &amp; Voter Referendum
                </button>
                <button
                  onClick={onBreakGroundOnStadiumProject}
                  disabled={!smp.voterReferendumPassed}
                  className={`py-2.5 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 ${
                    smp.voterReferendumPassed
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#060911] cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Hammer className="w-4 h-4" />
                  2. Break Ground on Stadium
                </button>
              </div>
            ) : (
              <button
                onClick={() => onFileAndCallRelocationBoardroomVote(selectedHungryCity.id)}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plane className="w-4 h-4" />
                Sign Relocation Agreement &amp; Call 24-Owner Boardroom Vote for {selectedHungryCity.city}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (columnMode) {
    return (
      <>
        <div
          data-testid="stadium-construction-console"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3.5 shadow-xl"
        >
          <div className="border-b border-[#1f2b3e] pb-3 space-y-1.5">
            <span
              data-testid="stadium-construction-console-badge"
              className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
            >
              NEW STADIUM MASTER PLAN &amp; FINANCING LEVERS
            </span>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
              4-Path New Stadium Master Plan
            </h3>
            <p className="text-[11px] text-slate-400">
              CEO {cSuite?.ceo.name || 'Executive'} (Bond Rate -{(6.5 - fin.annualInterestRatePct).toFixed(2)}%) · {state.stadium.roofType || 'Open-Air'}
            </p>
          </div>

          {smp.activeConstructionProject && (
            <div className="bg-emerald-950/35 border border-emerald-500/40 rounded-lg p-3 space-y-2">
              <div className="text-[10.5px] font-mono font-bold text-emerald-300 uppercase">
                🏗️ {smp.activeConstructionProject.targetStadiumName} ({smp.activeConstructionProject.stage.replace(/_/g, ' ')})
              </div>
              {smp.activeConstructionProject.stage !== 'GRAND_OPENING_COMPLETE' ? (
                <button
                  type="button"
                  onClick={onAdvanceStadiumConstructionPhase}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs cursor-pointer"
                >
                  Advance Milestone ({smp.activeConstructionProject.seasonsRemaining} Yr Left) &rarr;
                </button>
              ) : (
                <div className="text-[11px] font-mono text-emerald-300 font-bold">
                  ✓ Grand Opening Complete (100% Cond)
                </div>
              )}
            </div>
          )}

          {/* Compact Selectable 4-Path Master Plan List */}
          <div className="space-y-2">
            {STADIUM_CONSTRUCTION_PATHS_CATALOG.map((path) => {
              const isSelected = smp.selectedPath === path.id;
              const pathVisual = resolveConstructionPathStadiumVisual(path.id, selectedHungryCity?.city);
              return (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => onSelectStadiumPath(path.id)}
                  className={`w-full text-left p-2 rounded-lg border transition cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <img
                    src={pathVisual.url}
                    alt={pathVisual.label}
                    loading="lazy"
                    decoding="async"
                    className="w-20 aspect-[16/9] rounded object-cover object-center border border-slate-700/80 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                      <span className="font-bold text-emerald-300">
                        ${path.baseCostB.toFixed(1)}B · {path.buildSeasons}y
                      </span>
                      <span className="text-sky-300 font-semibold shrink-0">
                        +{path.forbesValuationJumpB.toFixed(2)}B
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white mt-0.5 leading-snug truncate">{path.fullTitle}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {path.targetCapacity.toLocaleString()} Seats · {path.targetRoofType}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Capital Stack Summary */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 space-y-2 text-[11px] font-mono">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
              Capital Stack · {selectedPathSpec.shortTitle || selectedPathSpec.fullTitle}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded p-2">
                <div className="text-[9.5px] text-slate-400">PUBLIC BOND ({fin.effectivePublicSubsidyPct}%)</div>
                <div className="text-emerald-400 font-bold">{fmtM(fin.publicBondShareM)}</div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded p-2">
                <div className="text-[9.5px] text-slate-400">PSL CROWD-FUND</div>
                <div className="text-sky-300 font-bold">{fmtM(fin.pslTotalRaisedM)}</div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded p-2">
                <div className="text-[9.5px] text-slate-400">OWNER DEBT</div>
                <div className="text-amber-300 font-bold">{fmtM(fin.annualDebtServiceM)}/yr</div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded p-2">
                <div className="text-[9.5px] text-slate-400">REFERENDUM</div>
                <div className={smp.voterReferendumPassed ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {smp.voterReferendumPassed ? 'PASSED ✓' : `${councilYesVotes}/7 Council`}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              data-testid="open-stadium-financing-modal-btn"
              onClick={() => setFinancingModalOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold transition cursor-pointer shadow"
            >
              ⚙️ Configure PSL / Bond Levers &amp; Referendum
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenRpgModal({
                  entityType: 'COUNCIL_MAYOR',
                  entityId: 'SUBURBAN_MAYOR',
                  forcedTopicId: 'MAYOR_STADIUM_LEASE_AND_BONDS',
                })
              }
              className="w-full py-1.5 px-2.5 rounded-lg bg-[#0b101b] hover:bg-amber-600/20 border border-[#1f2b3e] hover:border-amber-500/40 text-[11px] font-mono text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              RPG Pitch Suburban {smp.suburbanMayorName} (+25% Leverage)
            </button>
          </div>
        </div>

        {financingModalOpen && (
          <ModalPortal
            data-testid="stadium-master-plan-financing-modal"
            backdropClassName="bg-black/75 backdrop-blur-sm"
            onBackdropClick={() => setFinancingModalOpen(false)}
          >
            <div
              className="w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl border border-emerald-500/40 bg-[#060911] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#060911]">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  4-Path New Stadium Master Plan · PSL / Bond Sliders &amp; Referendum Console
                </span>
                <button
                  type="button"
                  data-testid="close-stadium-financing-modal-btn"
                  onClick={() => setFinancingModalOpen(false)}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-bold cursor-pointer"
                >
                  Close ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain p-4">
                {renderFullMasterPlanBody()}
              </div>
            </div>
          </ModalPortal>
        )}
      </>
    );
  }

  return renderFullMasterPlanBody();
};

// ============================================================================
// PART 2: THE 24-CITY "HUNGRY MARKETS" NORTH AMERICAN BIDDING DATABASE
// (18 U.S., 5 CANADA, 1 MEXICO CITY)
// ============================================================================

export interface HungryMarkets24ExplorerPanelProps {
  state: LeagueState;
  mode?: 'RELOCATION_AND_LEVERAGE' | 'EXPANSION_SELECTOR';
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onInviteMayorLuxuryBoxTour: (cityId: string) => void;
  onFileRelocationBoardroomVote: (cityId: string) => void;
  onSelectForExpansionTeam33?: (candidate: HungryMarketCandidate) => void;
  onSelectForExpansionSisterTeam34?: (candidate: HungryMarketCandidate) => void;
  onSecretRivalMayorMeeting?: () => void;
}

export const HungryMarkets24ExplorerPanel: React.FC<
  HungryMarkets24ExplorerPanelProps
> = ({
  state,
  mode = 'RELOCATION_AND_LEVERAGE',
  onOpenRpgModal,
  onInviteMayorLuxuryBoxTour,
  onFileRelocationBoardroomVote,
  onSelectForExpansionTeam33,
  onSelectForExpansionSisterTeam34,
  onSecretRivalMayorMeeting,
}) => {
  const hungryMarkets = useMemo(() => {
    const raw = state.hungryMarkets || buildInitialHungryMarkets24();
    const scrub = (s?: string) =>
      (s || '').replace(/\bNFLPA\b/gi, 'NFPG').replace(/\bNFL\b/gi, 'NFU');
    return raw.map((m) => ({
      ...m,
      city: scrub(m.city),
      tierLabel: scrub(m.tierLabel),
      suggestedNickname: scrub(m.suggestedNickname),
      proposedStadiumName: scrub(m.proposedStadiumName),
      sweetheartPackageSummary: scrub(m.sweetheartPackageSummary),
      mayorName: scrub(m.mayorName),
      mayorTitle: scrub(m.mayorTitle),
      mayorPitchQuote: scrub(m.mayorPitchQuote),
    }));
  }, [state.hungryMarkets]);
  const [tierFilter, setTierFilter] = useState<'ALL' | HungryMarketTierId>('ALL');
  const [countryFilter, setCountryFilter] = useState<'ALL' | 'USA' | 'Canada' | 'Mexico'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCityId, setSelectedCityId] = useState<string>(
    state.stadiumMasterPlan?.selectedRelocationCityId || 'HM_STL'
  );

  const filteredMarkets = useMemo(() => {
    return hungryMarkets.filter((m) => {
      if (tierFilter !== 'ALL' && m.tier !== tierFilter) return false;
      if (countryFilter !== 'ALL' && m.country !== countryFilter) return false;
      if (
        searchQuery.trim() &&
        !`${m.city} ${m.stateOrProvince} ${m.suggestedNickname} ${m.mayorName} ${m.proposedStadiumName}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [hungryMarkets, tierFilter, countryFilter, searchQuery]);

  const activeCity =
    hungryMarkets.find((m) => m.id === selectedCityId) ||
    filteredMarkets[0] ||
    hungryMarkets[0];

  const relocationUnlock = evaluateRelocationMarketUnlock(state);

  if (mode === 'RELOCATION_AND_LEVERAGE' && !relocationUnlock.unlocked) {
    return (
      <div
        data-testid="relocation-market-locked-card"
        className="w-full min-w-0 bg-gradient-to-br from-[#0e1525] via-[#111827] to-[#0a0f1c] border border-slate-700/80 rounded-xl p-5 space-y-4 shadow-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-3.5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-amber-300 border border-amber-500/40 uppercase tracking-wider">
              <Lock className="w-3 h-3" /> 24-City Relocation Market · Gated
            </span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              24-City North American Relocation Market (Locked)
            </h3>
            <p className="text-xs text-slate-400 max-w-3xl">
              League bylaws prohibit overt franchise relocation talks while City Hall relations and stadium leases remain stable. Satisfy any one of the four leverage conditions below—or initiate a covert backchannel dinner—to unlock all 24 hungry North American markets.
            </p>
          </div>
          {onSecretRivalMayorMeeting && (
            <button
              type="button"
              data-testid="secret-rival-mayor-meeting-btn"
              onClick={onSecretRivalMayorMeeting}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-mono text-xs font-extrabold transition cursor-pointer flex flex-col items-start gap-0.5 shrink-0"
            >
              <span>🕶️ Secretly Meet With Rival City Mayor</span>
              <span className="text-[10px] font-normal text-rose-300">
                Unlocks 24-City Market · 45% Beat Desk Leak Risk (-Fan Pulse &amp; -Mayor)
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Condition 1</div>
            <div className="font-bold text-white">Mayor / Council &lt; 50%</div>
            <div className="text-[11px] text-emerald-400">
              Current: Mayor {state.cityHall.mayorApproval}% · Council {relocationUnlock.avgCouncilSupport}%
            </div>
          </div>
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Condition 2</div>
            <div className="font-bold text-white">Lease / Vote Deadlock</div>
            <div className="text-[11px] text-slate-400">
              No active lease impasse or failed referendum
            </div>
          </div>
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Condition 3</div>
            <div className="font-bold text-white">Civic Disruption Crisis</div>
            <div className="text-[11px] text-slate-400">
              No active force majeure or land-grab event
            </div>
          </div>
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Condition 4</div>
            <div className="font-bold text-amber-300">Secret Mayor Backchannel</div>
            <div className="text-[11px] text-slate-400">
              High-risk covert dinner unlocks immediately
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="city-hall-24city-market"
      className="w-full min-w-0 bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-4"
    >
      {mode === 'RELOCATION_AND_LEVERAGE' && relocationUnlock.reasons.length > 0 && (
        <div
          data-testid="relocation-market-unlocked-banner"
          className="rounded-lg bg-amber-950/35 border border-amber-500/45 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-200"
        >
          <span className="font-bold">
            🔓 RELOCATION MARKET UNLOCKED: {relocationUnlock.reasons.join(' · ')}
          </span>
          <span className="text-[10px] text-amber-300/90 uppercase">24 Suitors Active</span>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1f2b3e] pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              24 FRANCHISE-HUNGRY NORTH AMERICAN MARKETS (18 U.S. · 5 CANADA · 1 MEXICO CITY)
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            24-City North American Relocation, Extortion Leverage &amp; Expansion Bidding Market
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Every candidate city features an interactive Mayor/Governor NPC, Sweetheart Public Stadium Bond package (60%–85%), and unique tax, altitude, or IHMA monopoly perks.
          </p>
        </div>

        {/* Search & Country Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 24 cities or mayors..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex gap-1 bg-[#0b101b] p-1 rounded-lg border border-[#1f2b3e] text-xs font-mono">
            {(['ALL', 'USA', 'Canada', 'Mexico'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCountryFilter(c)}
                className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                  countryFilter === c
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {c === 'ALL' ? 'All (24)' : c === 'USA' ? 'U.S. (18)' : c === 'Canada' ? 'Canada (5)' : 'Mexico (1)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5-Tier Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'ALL' as const, label: 'All 24 Markets' },
          { id: 'TIER_A_FORMER_NFL_VENUE_READY' as const, label: 'Tier A: Former NFU & Venue-Ready (5)' },
          { id: 'TIER_B_TECH_GROWTH_METROS' as const, label: 'Tier B: U.S. Tech & Growth Metros (7)' },
          { id: 'TIER_C_HEARTLAND_BOUTIQUE' as const, label: 'Tier C: Heartland & Honolulu (6)' },
          { id: 'TIER_D_CANADIAN_METROS' as const, label: 'Tier D: Top 5 Canadian Metros (5)' },
          { id: 'TIER_E_LATAM_MEGA_CAPITAL' as const, label: 'Tier E: Mexico City Azteca (1)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTierFilter(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
              tierFilter === t.id
                ? 'bg-amber-500 text-[#060911] border-amber-400 font-bold'
                : 'bg-[#0b101b] text-slate-300 border-[#1f2b3e] hover:border-slate-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Split Layout: 24-City Table (Left 7 Cols) + Selected City Sweetheart Dossier & 3 Strategic Actions (Right 5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          data-testid="expansion-24-markets-table-wrap"
          className="lg:col-span-7 min-w-0 bg-[#0b101b] border border-[#1f2b3e] rounded-xl overflow-hidden"
        >
          <div className="max-h-[470px] overflow-y-auto overflow-x-hidden">
            <table
              data-testid="expansion-24-markets-table"
              className="w-full table-fixed text-left text-[11px] font-mono tabular-nums"
            >
              <thead className="bg-[#060911] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                <tr>
                  <th className="w-8 px-1.5 py-2">#</th>
                  <th className="px-1.5 py-2">CITY &amp; BRAND</th>
                  <th className="w-14 px-1.5 py-2 text-right whitespace-nowrap">SUBSIDY</th>
                  <th className="w-14 px-1.5 py-2 text-right whitespace-nowrap">FORBES</th>
                  <th className="w-[104px] px-1.5 py-2 text-right whitespace-nowrap">SITE / EDGE</th>
                  <th className="w-[62px] pl-1 pr-2.5 py-2 text-right whitespace-nowrap">RPG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2b3e]">
                {filteredMarkets.map((m) => {
                  const isSel = activeCity.id === m.id;
                  return (
                    <tr
                      key={m.id}
                      data-testid={`expansion-market-row-${m.suggestedAbbr}`}
                      onClick={() => setSelectedCityId(m.id)}
                      className={`cursor-pointer transition ${
                        isSel ? 'bg-emerald-500/15' : 'hover:bg-[#182235]'
                      }`}
                    >
                      <td className="px-1.5 py-2 text-slate-500 font-bold whitespace-nowrap">#{m.rank}</td>
                      <td className="px-1.5 py-2 font-sans min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamCrestSVG
                            abbr={m.suggestedAbbr}
                            teamName={`${m.city} ${m.suggestedNickname}`}
                            primaryColor={m.primaryColor}
                            size={32}
                            className="w-8 h-8 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-[11.5px] text-white leading-snug">
                              {m.city}, {m.stateOrProvince}{' '}
                              <span className="text-slate-400 font-normal">
                                ({m.suggestedNickname})
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 leading-snug">
                              {m.marketSize} · {m.proposedStadiumName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-1.5 py-2 text-right font-bold text-emerald-400 whitespace-nowrap">
                        {m.publicSubsidyPct}%
                      </td>
                      <td className="px-1.5 py-2 text-right text-sky-300 font-bold whitespace-nowrap">
                        {m.forbesValuationMultiplier}x
                      </td>
                      <td className="px-1.5 py-2 text-right text-[10.5px] whitespace-nowrap">
                        {m.homeFieldOvrEdge >= 2.0 ? (
                          <span className="text-amber-300 font-bold">
                            +{m.homeFieldOvrEdge} OVR Alt
                          </span>
                        ) : m.visitingTeamFatiguePenaltyPct >= 10 ? (
                          <span className="text-sky-300 font-bold">
                            -{m.visitingTeamFatiguePenaltyPct}% Jet-Lag
                          </span>
                        ) : m.country === 'Canada' ? (
                          <span className="text-emerald-300 font-bold">
                            +${m.unsharedSponsorOrIhmaBonusM}M IHMA
                          </span>
                        ) : m.faTaxSalaryModifierPct < 0 ? (
                          <span className="text-emerald-400 font-bold">0% Tax FA</span>
                        ) : (
                          <span className="text-slate-300">
                            {m.day1FanPulsePct}% Pulse
                          </span>
                        )}
                      </td>
                      <td className="pl-1 pr-2.5 py-2 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenRpgModal({
                              entityType: 'COUNCIL_MAYOR',
                              entityId: m.id,
                            });
                          }}
                          className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/30 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3 shrink-0" />
                          Talk
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 5 Cols: Selected City Sweetheart Dossier & 3 Strategic Actions */}
        <div
          data-testid="expansion-city-dossier-card"
          className="lg:col-span-5 min-w-0 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col justify-between space-y-4 overflow-hidden"
        >
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#1f2b3e] pb-3">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <TeamCrestSVG
                  abbr={activeCity.suggestedAbbr}
                  teamName={`${activeCity.city} ${activeCity.suggestedNickname}`}
                  primaryColor={activeCity.primaryColor}
                  size={48}
                  className="w-12 h-12 shrink-0 mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-mono text-amber-400 font-bold leading-tight">
                    {activeCity.tierLabel} · Rank #{activeCity.rank}/24
                  </div>
                  <h4 className="text-base font-bold text-white mt-0.5 leading-snug break-words">
                    {activeCity.city} {activeCity.suggestedNickname} ({activeCity.stateOrProvince})
                  </h4>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5 leading-snug">
                    {activeCity.mayorName} ({activeCity.mayorTitle}) · Rel:{' '}
                    <strong className="text-emerald-400">+{activeCity.mayorRelationship}</strong>
                  </div>
                </div>
              </div>

              <button
                onClick={() =>
                  onOpenRpgModal({
                    entityType: 'COUNCIL_MAYOR',
                    entityId: activeCity.id,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                RPG Meet Mayor
              </button>
            </div>

            {/* Mayor Pitch Quote */}
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 text-xs text-slate-200 italic leading-relaxed">
              &ldquo;{activeCity.mayorPitchQuote}&rdquo;
            </div>

            {/* Key Economic & Stadium Package Telemetry Grid (Strict 2-Column Fit, Zero Right Overflow) */}
            <div
              data-testid="expansion-city-dossier-metrics-grid"
              className="grid grid-cols-2 gap-2 text-[11px] font-mono"
            >
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">PUBLIC SUBSIDY</div>
                <div className="text-emerald-400 font-bold text-xs mt-0.5 leading-snug break-words">
                  {activeCity.publicSubsidyPct}% Funded
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">FORBES MULT</div>
                <div className="text-sky-300 font-bold text-xs mt-0.5 leading-snug break-words">
                  {activeCity.forbesValuationMultiplier}x Valuation
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">PROPOSED SUITES</div>
                <div className="text-white font-bold text-xs mt-0.5 leading-snug break-words">
                  {activeCity.proposedSuites} Suites ({activeCity.suiteCorporateDemandRating}/100)
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">UNSHARED CASH</div>
                <div className="text-emerald-400 font-bold text-xs mt-0.5 leading-snug break-words">
                  +${activeCity.unsharedSponsorOrIhmaBonusM}M/yr
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">HOME / TAX EDGE</div>
                <div className="text-amber-300 font-bold text-xs mt-0.5 leading-snug break-words">
                  +{activeCity.homeFieldOvrEdge} OVR ·{' '}
                  {activeCity.faTaxSalaryModifierPct <= 0
                    ? `${activeCity.faTaxSalaryModifierPct}% FA Tax`
                    : `+${activeCity.faTaxSalaryModifierPct}% Tax`}
                </div>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-2.5 min-w-0">
                <div className="text-[10px] text-slate-400">TERRITORY ANGER</div>
                <div className="text-rose-400 font-bold text-xs mt-0.5 leading-snug break-words">
                  {activeCity.rivalOwnerAngerIds.join(', ')} ({activeCity.rivalOwnerPenaltyRel} Rel)
                </div>
              </div>
            </div>

            <div className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
              <strong>Sweetheart Package:</strong> {activeCity.proposedStadiumName} (
              {activeCity.proposedCapacity.toLocaleString()} seats, {activeCity.proposedRoofType}) —{' '}
              {activeCity.sweetheartPackageSummary}
            </div>
          </div>

          {/* 3 Strategic Owner Actions */}
          <div className="space-y-2 pt-2 border-t border-[#1f2b3e]">
            <button
              onClick={() => onInviteMayorLuxuryBoxTour(activeCity.id)}
              className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-xs transition cursor-pointer text-left flex items-center justify-between"
            >
              <span>
                1. Invite {activeCity.mayorName} for Private Luxury Box Visit / Leak Tour
              </span>
              <span className="text-[10px] shrink-0 ml-2">
                +20% Council Leverage · -15% Fan Pulse
              </span>
            </button>

            <button
              onClick={() => onFileRelocationBoardroomVote(activeCity.id)}
              className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs transition cursor-pointer text-left flex items-center justify-between"
            >
              <span>
                2. Sign Conditional Relocation Agreement &amp; File 24-Owner Boardroom Vote
              </span>
              <span className="text-[10px] shrink-0 ml-2">Move Franchise &rarr;</span>
            </button>

            {onSelectForExpansionTeam33 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => onSelectForExpansionTeam33(activeCity)}
                  className="py-2 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-[#060911] border border-sky-500/40 font-mono font-bold text-[11px] transition cursor-pointer"
                >
                  3A. Launch Expansion Team #33 Here
                </button>
                {onSelectForExpansionSisterTeam34 && (
                  <button
                    onClick={() => onSelectForExpansionSisterTeam34(activeCity)}
                    className="py-2 px-2.5 rounded-lg bg-purple-500/20 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/40 font-mono font-bold text-[11px] transition cursor-pointer"
                  >
                    3B. Set as Sister Team #34
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PART 3 (v7.4.3): MULTI-SEASON CIVIC DISRUPTION / FORCE MAJEURE CRISIS BANNER
// ============================================================================

export interface CivicDisruptionCrisisBannerProps {
  state: LeagueState;
  onResolveCivicDisruption: (path: CivicDisruptionResolutionPath) => void;
}

export const CivicDisruptionCrisisBanner: React.FC<CivicDisruptionCrisisBannerProps> = ({
  state,
  onResolveCivicDisruption,
}) => {
  const crisis = state.civicDisruption;
  if (!crisis || crisis.resolved) return null;

  const councilYesVotes = (state.cityHall?.council || []).filter(
    (c) =>
      c.supportScore + Math.round((state.stadiumMasterPlan?.suburbanLeverageBonusPct || 0) * 0.4) >=
      55
  ).length;

  return (
    <div
      data-testid="civic-disruption-crisis-card"
      className="w-full rounded-xl border-2 border-rose-500/70 bg-gradient-to-br from-rose-950/55 via-[#160f1d] to-[#0b101b] p-4 space-y-3.5 shadow-2xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rose-500/30 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-mono font-extrabold bg-rose-500/25 text-rose-200 border border-rose-400/60 uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" /> Civic Disruption · Force Majeure
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40">
              Bucket 2 Threat: -{crisis.bucket2RevenueThreatPct}% Stadium Revenue
            </span>
            {crisis.stadiumConditionHit > 0 && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-900/50 text-rose-200 border border-rose-500/40">
                -{crisis.stadiumConditionHit}% Condition Impact
              </span>
            )}
          </div>
          <h3 className="text-base font-extrabold text-white">{crisis.headline}</h3>
          <p className="text-xs text-slate-200 leading-relaxed max-w-4xl">{crisis.description}</p>
          {crisis.resolutionSummary && (
            <div className="text-[11px] font-mono text-amber-300 bg-amber-950/40 border border-amber-500/40 rounded px-2.5 py-1.5 mt-1.5">
              ⚠️ {crisis.resolutionSummary}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <button
          type="button"
          data-testid="civic-disruption-fight-btn"
          onClick={() => onResolveCivicDisruption('FIGHT_CITY_HALL')}
          className="p-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/55 text-left transition cursor-pointer space-y-1"
        >
          <div className="text-xs font-bold text-sky-200">
            1. 🏛️ Fight It in City Hall (-${crisis.lobbyCostM.toFixed(1)}M Lobbying)
          </div>
          <div className="text-[11px] font-mono text-slate-300">
            Call emergency 7-seat Council Roll Call (need 4/7 YES; currently {councilYesVotes}/7 before +7% lobbying push).
          </div>
        </button>

        <button
          type="button"
          data-testid="civic-disruption-rebuild-btn"
          onClick={() => onResolveCivicDisruption('PRIVATE_REBUILD')}
          className="p-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/55 text-left transition cursor-pointer space-y-1"
        >
          <div className="text-xs font-bold text-emerald-200">
            2. 🏗️ Privately Fund Rebuild (${crisis.privateRebuildCostM}M Capital &amp; Debt)
          </div>
          <div className="text-[11px] font-mono text-slate-300">
            Defeat the disruption privately, secure your footprint, and reset venue to Age 0 / 96% Condition (+8% Fan Pulse).
          </div>
        </button>

        <button
          type="button"
          data-testid="civic-disruption-relocate-btn"
          onClick={() => onResolveCivicDisruption('EMERGENCY_RELOCATION')}
          className="p-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/55 text-left transition cursor-pointer space-y-1"
        >
          <div className="text-xs font-bold text-amber-200">
            3. ✈️ Trigger Emergency Relocation
          </div>
          <div className="text-[11px] font-mono text-slate-300">
            Immediately unlock all 24 North American Relocation Markets &amp; sweetheart bids (-9% Fan Pulse, -12% Mayor).
          </div>
        </button>
      </div>
    </div>
  );
};
