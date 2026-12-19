import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CreditCard,
  DollarSign,
  FileWarning,
  Flame,
  Gavel,
  Landmark,
  Lock,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  CapitalismLoanLenderType,
  HungryMarketCandidate,
  LeagueState,
  RpgNpcTarget,
} from './types';
import {
  buildInitialCapitalismCreditDeskState,
  calculateForbesEnterpriseValuationB,
  calculateOwnerLegacyScore,
  calculateWeeklyLoanPaymentM,
  evaluateFranchiseCreditAndDebtMetrics,
  getOwnerDialogueName,
} from './engine';
import { TeamHeraldryCrestSvg } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

// ============================================================================
// 1. URGENT 14-DAY BANK MARGIN CALL & NFPG ESCROW DEFAULT WARNING BANNER
// ============================================================================

interface BankMarginCallWarningBannerProps {
  state: LeagueState;
  onJumpToCreditDesk: () => void;
  onOpenInsolvencyModal: () => void;
  onFactorNamingRights: () => void;
  onSurplusCashDebtSweep?: () => void;
}

export const BankMarginCallWarningBanner: React.FC<BankMarginCallWarningBannerProps> = ({
  state,
  onJumpToCreditDesk,
  onOpenInsolvencyModal,
  onFactorNamingRights,
  onSurplusCashDebtSweep,
}) => {
  const cd = state.creditDesk || buildInitialCapitalismCreditDeskState();
  const metrics = evaluateFranchiseCreditAndDebtMetrics(state);

  if (!cd.marginCallActive && !metrics.shouldTriggerMarginCall) {
    return null;
  }

  const weeksLeft = cd.marginCallActive ? cd.marginCallWeeksRemaining : 2;
  const isCashInsolvent = state.liquidCash < 0;
  const isDebtCeilingWithSurplusCash =
    !isCashInsolvent &&
    metrics.totalFranchiseDebtM > metrics.leagueDebtCeilingM &&
    state.liquidCash > 50;

  return (
    <div
      data-testid="bank-margin-call-banner"
      className="bg-gradient-to-r from-rose-950/95 via-[#1f0910] to-rose-950/90 border-2 border-rose-500 rounded-xl p-4 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300 shrink-0 animate-pulse">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-rose-500 text-white">
                {isDebtCeilingWithSurplusCash
                  ? 'NFU OPERATING DEBT CEILING BREACH WARNING'
                  : '14-DAY BANK MARGIN CALL & NFPG ESCROW DEFAULT WARNING'}
              </span>
              <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-500/40 px-2 py-0.5 rounded">
                Countdown: {weeksLeft} Week{weeksLeft === 1 ? '' : 's'} ({weeksLeft * 7} Days) Until Receivership
              </span>
              <span className="text-xs font-mono font-bold text-rose-300">
                Credit Rating: {metrics.creditRating}
              </span>
            </div>
            <h3 className="text-sm md:text-base font-bold text-white mt-1">
              {isDebtCeilingWithSurplusCash
                ? `Total Franchise Debt ($${metrics.totalFranchiseDebtM.toFixed(1)}M) exceeds the $${metrics.leagueDebtCeilingM}M NFU Operating Debt Ceiling — Use Your $${state.liquidCash.toFixed(1)}M Liquid Cash to Pay Down Principal!`
                : isCashInsolvent
                ? `Liquid Cash Insolvency (< $0.0M): Owner Liquid Cash ($${state.liquidCash.toFixed(2)}M) breached the NFPG Signing Bonus Escrow threshold!`
                : cd.marginCallTriggeredReason ||
                  `Total Franchise Debt ($${metrics.totalFranchiseDebtM.toFixed(1)}M) breached the $${metrics.leagueDebtCeilingM}M NFU Operating Debt Ceiling!`}
            </h3>
            <p className="text-xs text-rose-200/90 mt-0.5">
              {isDebtCeilingWithSurplusCash ? (
                <>
                  You hold <strong>${state.liquidCash.toFixed(1)}M</strong> in Liquid Cash—do <strong>not</strong> take additional loans! Apply your surplus Liquid Cash immediately to pay down debt principal below the <strong>$650M</strong> safe ceiling, restore your Credit Rating, and clear this Margin Call.
                </>
              ) : isCashInsolvent ? (
                <>
                  Restore Liquid Cash above <strong>$0.0M</strong> within {weeksLeft} week(s) via the 4-Lender Credit Desk, 3-Year Naming Rights Factoring, player salary dumps, or Vulture PE dilution—or face Chapter 11 League Receivership if cash remains below <strong>-$75.0M</strong>!
                </>
              ) : (
                <>
                  Reduce Total Franchise Debt below <strong>${metrics.leagueDebtCeilingM}M</strong> within {weeksLeft} week(s) by paying down principal in the Debt Ledger or retiring active loans!
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isDebtCeilingWithSurplusCash && onSurplusCashDebtSweep && (
            <button
              type="button"
              data-testid="margin-call-surplus-debt-sweep-btn"
              onClick={onSurplusCashDebtSweep}
              className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer transition"
            >
              💸 Apply Surplus Liquid Cash to Pay Down Debt Below $650M Ceiling
            </button>
          )}
          <button
            onClick={onJumpToCreditDesk}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Landmark className="w-4 h-4" />
            Open 4-Lender Credit Desk
          </button>
          {!isDebtCeilingWithSurplusCash && !metrics.namingRightsAlreadyFactored && metrics.netFactoringCashM > 0 && (
            <button
              onClick={onFactorNamingRights}
              className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
            >
              <DollarSign className="w-3.5 h-3.5" />
              Factor 3-Yr Sponsors (+${metrics.netFactoringCashM.toFixed(1)}M)
            </button>
          )}
          <button
            onClick={onOpenInsolvencyModal}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-400/50 text-rose-200 font-mono text-xs font-bold cursor-pointer"
          >
            Chapter 11 / Midnight Mayflower Bailout Options
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. CAPITALISM II CREDIT RATING & 4-LENDER LOAN DESK PANEL
// ============================================================================

interface CapitalismCreditAndLoanDeskPanelProps {
  state: LeagueState;
  onTakeLoan: (params: {
    lenderType: CapitalismLoanLenderType;
    principalM: number;
    termYears: number;
    rivalOwnerId?: string;
    pledgedDraftPickId?: string;
  }) => void;
  onRepayLoan: (loanId: string, fraction: 0.5 | 1.0) => void;
  onPayOffFranchiseDebtEarly?: (amountM: number | 'ALL') => void;
  onSurplusCashDebtSweep?: () => void;
  onSellDeregulatedPeStake?: () => void;
  onFactorNamingRights: () => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onOpenInsolvencyModal: () => void;
  privateEquityNode?: React.ReactNode;
}

export const CapitalismCreditAndLoanDeskPanel: React.FC<
  CapitalismCreditAndLoanDeskPanelProps
> = ({
  state,
  onTakeLoan,
  onRepayLoan,
  onPayOffFranchiseDebtEarly,
  onSurplusCashDebtSweep,
  onSellDeregulatedPeStake,
  onFactorNamingRights,
  onOpenRpgModal,
  onOpenInsolvencyModal,
  privateEquityNode,
}) => {
  const cd = state.creditDesk || buildInitialCapitalismCreditDeskState();
  const metrics = evaluateFranchiseCreditAndDebtMetrics(state);

  // Patch 4.4.1: Strict 1 Active Unpaid Facility Per Lender limit (blocks infinite stacking loop)
  const activeWallStreetLoan =
    (cd.activeLoans || []).find(
      (ln) => ln.lenderType === 'WALL_STREET_SYNDICATE_BANK' && ln.remainingBalanceM > 0
    ) || null;
  const activeLeagueAdvanceLoan =
    (cd.activeLoans || []).find(
      (ln) => ln.lenderType === 'LEAGUE_COMMISSIONER_ADVANCE' && ln.remainingBalanceM > 0
    ) || null;
  const activeRivalBridgeLoan =
    (cd.activeLoans || []).find(
      (ln) => ln.lenderType === 'PREDATORY_RIVAL_OWNER_BRIDGE' && ln.remainingBalanceM > 0
    ) || null;
  const activeCityBailoutLoan =
    (cd.activeLoans || []).find(
      (ln) => ln.lenderType === 'CITY_HALL_MUNICIPAL_BAILOUT' && ln.remainingBalanceM > 0
    ) || null;

  // Lender 1: Wall Street Syndicate Bank state ($25M - $250M, 5-10 Yrs)
  const [bankAmountM, setBankAmountM] = useState<number>(75);
  const [bankTermYrs, setBankTermYrs] = useState<number>(7);

  // Lender 2: League Office & Commissioner Emergency Advance ($50M - $150M at 3.0% APR)
  const [leagueAmountM, setLeagueAmountM] = useState<number>(80);

  // Lender 3: Predatory Rival AI Owner Bridge Loan ($20M - $100M at 11.0% APR)
  const [rivalAmountM, setRivalAmountM] = useState<number>(50);
  const [selectedRivalId, setSelectedRivalId] = useState<string>(
    metrics.predatoryRivalLenders[0]?.id || state.owners.find((o) => !o.isUser)?.id || 'DAL'
  );
  const eligibleDraftPicks = state.draftPicks.filter(
    (pk) =>
      (pk.round === 2 || pk.round === 3) &&
      !cd.activeLoans.some(
        (ln) => ln.pledgedDraftPickId === pk.id && ln.remainingBalanceM > 0
      )
  );
  const [selectedPickId, setSelectedPickId] = useState<string>(
    eligibleDraftPicks[0]?.id || state.draftPicks[0]?.id || ''
  );

  // Lender 4: City Hall Municipal Emergency Bailout ($30M - $120M at 1.5% APR)
  const [cityAmountM, setCityAmountM] = useState<number>(60);

  const bankWeeklyPayM = calculateWeeklyLoanPaymentM(
    bankAmountM,
    metrics.wallStreetBankAprPct,
    bankTermYrs,
    state.seasonLength
  );
  const leagueWeeklyPayM = calculateWeeklyLoanPaymentM(
    leagueAmountM,
    3.0,
    5,
    state.seasonLength
  );
  const rivalWeeklyPayM = calculateWeeklyLoanPaymentM(
    rivalAmountM,
    11.0,
    3,
    state.seasonLength
  );
  const cityWeeklyPayM = calculateWeeklyLoanPaymentM(
    cityAmountM,
    1.5,
    8,
    state.seasonLength
  );

  const ratingBadgeClass =
    metrics.creditRating === 'AAA'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
      : metrics.creditRating === 'AA'
      ? 'bg-sky-500/20 text-sky-300 border-sky-500/50'
      : metrics.creditRating === 'BBB'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
      : 'bg-rose-500/20 text-rose-300 border-rose-500/50';

  const debtPctOfCeiling = Math.min(
    100,
    Math.round((metrics.totalFranchiseDebtM / metrics.leagueDebtCeilingM) * 100)
  );

  const selectedRivalOwner =
    metrics.predatoryRivalLenders.find((o) => o.id === selectedRivalId) ||
    metrics.predatoryRivalLenders[0] ||
    state.owners.find((o) => !o.isUser)!;

  return (
    <div
      data-testid="finances-loans-3col"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
    >
      {/* LEFT COLUMN: Debt Ceiling Utilization, Early Paydown, Receivables Factoring & Active Loan Facilities */}
      <div className="lg:col-span-4 space-y-3.5">
        {/* Credit Rating & Debt Ceiling Card */}
        <div className="bg-[#111827] border border-emerald-500/35 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                Credit &amp; Debt Ceiling Desk
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5">
                Debt Utilization &amp; Early Paydown
              </h3>
            </div>
            <span className={`text-[11px] font-mono font-black px-2 py-0.5 rounded border ${ratingBadgeClass}`}>
              {metrics.creditRating} · {cd.ownerEquityStakePct}% Equity
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">TOTAL DEBT</div>
              <div
                className={`text-sm font-bold mt-0.5 ${
                  metrics.totalFranchiseDebtM > metrics.leagueDebtCeilingM
                    ? 'text-rose-400'
                    : metrics.totalFranchiseDebtM > 500
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                ${metrics.totalFranchiseDebtM.toFixed(1)}M / ${metrics.leagueDebtCeilingM.toFixed(0)}M
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
              <div className="text-[10px] text-slate-400">WEEKLY SERVICE</div>
              <div className="text-sm font-bold text-rose-400 mt-0.5">
                -${metrics.weeklyLoanServiceM.toFixed(2)}M/wk
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Ceiling Utilization ({debtPctOfCeiling}%)</span>
              <span className="text-emerald-400 font-bold">
                ${metrics.debtHeadroomM.toFixed(1)}M Headroom
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-all ${
                  debtPctOfCeiling >= 95
                    ? 'bg-rose-500'
                    : debtPctOfCeiling >= 72
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${debtPctOfCeiling}%` }}
              />
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              Base ${metrics.baselineSyndicateDebtM.toFixed(1)}M · Active ${metrics.activeLoanBalanceM.toFixed(1)}M · Stadium ${metrics.stadiumPrivateDebtM.toFixed(1)}M
            </div>
          </div>

          {(onPayOffFranchiseDebtEarly || onSurplusCashDebtSweep) && metrics.totalFranchiseDebtM > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="text-[10px] font-mono text-slate-300">
                <strong className="text-emerald-400">Auto-Amortization:</strong> -$0.85M/wk · Cash:{' '}
                <strong className="text-white">${state.liquidCash.toFixed(1)}M</strong>
              </div>
              {onSurplusCashDebtSweep && metrics.totalFranchiseDebtM > 650 && state.liquidCash > 50 && (
                <button
                  type="button"
                  data-testid="credit-desk-surplus-debt-sweep-btn"
                  onClick={onSurplusCashDebtSweep}
                  className="w-full px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[11px] font-black shadow cursor-pointer"
                >
                  💸 Sweep Surplus Cash Below $650M Ceiling
                </button>
              )}
              {onPayOffFranchiseDebtEarly && (
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={state.liquidCash < 15 || metrics.totalFranchiseDebtM <= 0}
                    onClick={() => onPayOffFranchiseDebtEarly(15)}
                    className="px-2 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold cursor-pointer"
                  >
                    Pay $15M
                  </button>
                  <button
                    type="button"
                    disabled={state.liquidCash < 40 || metrics.totalFranchiseDebtM <= 0}
                    onClick={() => onPayOffFranchiseDebtEarly(40)}
                    className="px-2 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold cursor-pointer"
                  >
                    Pay $40M
                  </button>
                  <button
                    type="button"
                    disabled={state.liquidCash < Math.min(metrics.totalFranchiseDebtM, 10) || metrics.totalFranchiseDebtM <= 0}
                    onClick={() => onPayOffFranchiseDebtEarly('ALL')}
                    className="px-2 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-mono text-[10px] font-bold cursor-pointer"
                  >
                    Pay Max
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Active Covenants */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            {metrics.leagueAusterityMandateActive && (
              <div className="text-[10px] font-mono px-2 py-1 rounded bg-amber-950/80 border border-amber-500/50 text-amber-300 font-bold">
                COVENANT: League Austerity Mandate (Caps FA &gt;$15M/yr until 50% repaid)
              </div>
            )}
            {metrics.municipalTicketCapActive && (
              <div className="text-[10px] font-mono px-2 py-1 rounded bg-sky-950/80 border border-sky-500/50 text-sky-300 font-bold">
                COVENANT: Municipal Bailout (+10-Yr Lease · $125 Bowl Ticket Cap)
              </div>
            )}
            {cd.formerCityHeritageLeftBehind && (
              <div className="text-[10px] font-mono px-2 py-1 rounded bg-rose-950/80 border border-rose-500/50 text-rose-300 font-bold">
                1995 Settlement: Heritage left in {cd.formerCityHeritageLeftBehind.formerCity}
              </div>
            )}
            {!metrics.leagueAusterityMandateActive &&
              !metrics.municipalTicketCapActive &&
              !cd.formerCityHeritageLeftBehind && (
                <div className="text-[10px] font-mono text-slate-400">
                  No restrictive League Austerity or Municipal Ticket Cap covenants active.
                </div>
              )}
          </div>
        </div>

        {/* Receivables Factoring Desk */}
        <div
          data-testid="loans-receivables-factoring-desk"
          className="bg-[#111827] border border-amber-500/40 rounded-xl p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
              Receivables Factoring Desk · 18% Haircut
            </span>
          </div>
          <div className="text-xs font-bold text-white">
            Advance 3 Years of Naming Rights &amp; Patch Cash Now
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Gross 3-Yr: <strong className="text-white">${metrics.gross3YrNamingM.toFixed(1)}M</strong> · Fee: -${metrics.haircut18PctM.toFixed(1)}M
          </div>
          <button
            type="button"
            disabled={metrics.namingRightsAlreadyFactored || metrics.netFactoringCashM <= 0}
            onClick={onFactorNamingRights}
            className={`w-full px-3 py-2 rounded-lg font-mono text-xs font-bold flex items-center justify-center gap-1.5 ${
              !metrics.namingRightsAlreadyFactored && metrics.netFactoringCashM > 0
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 shrink-0" />
            <span>
              {metrics.namingRightsAlreadyFactored
                ? `Factored Through ${cd.namingRightsFactoredThroughYear}`
                : `Factor 3-Yr Receivables (+$${metrics.netFactoringCashM.toFixed(1)}M)`}
            </span>
          </button>
        </div>

        {/* Active Franchise Loan Facilities (Zero-Clip Compact Cards with Pay 50% & Pay 100%) */}
        <div
          data-testid="loans-active-facilities-ledger"
          className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">
              Active Franchise Loan Facilities ({cd.activeLoans.length})
            </span>
            <span className="text-[10px] font-mono text-amber-300 font-bold">
              ${metrics.activeLoanBalanceM.toFixed(1)}M Bal
            </span>
          </div>
          {cd.activeLoans.length === 0 ? (
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-[11px] font-mono text-slate-400">
              No active supplemental loan facilities drawn. Base franchise note amortizes automatically.
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
              {cd.activeLoans.map((ln) => (
                <div
                  key={ln.id}
                  data-testid={`active-loan-card-${ln.id}`}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{ln.lenderName}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Orig ${ln.originalPrincipalM.toFixed(1)}M · {ln.aprPct.toFixed(2)}% APR ·{' '}
                        <span className="text-rose-400">-${ln.weeklyPaymentM.toFixed(2)}M/wk</span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                      ${ln.remainingBalanceM.toFixed(1)}M
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug">
                    {ln.covenantNote}
                    {ln.missedPaymentsCount ? (
                      <span className="ml-1 px-1 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">
                        Missed: {ln.missedPaymentsCount}/2
                      </span>
                    ) : null}
                  </div>
                  {ln.remainingBalanceM > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
                      <button
                        type="button"
                        data-testid={`loan-pay-50-${ln.id}`}
                        onClick={() => onRepayLoan(ln.id, 0.5)}
                        className="w-full py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/35 font-mono text-[10px] font-bold cursor-pointer text-center"
                      >
                        Pay 50% (-${(ln.remainingBalanceM * 0.5).toFixed(1)}M)
                      </button>
                      <button
                        type="button"
                        data-testid={`loan-pay-100-${ln.id}`}
                        onClick={() => onRepayLoan(ln.id, 1.0)}
                        className="w-full py-1.5 px-2 rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/45 font-mono text-[10px] font-bold cursor-pointer text-center"
                      >
                        Pay 100% (-${ln.remainingBalanceM.toFixed(1)}M)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CENTER COLUMN: THE 4 LENDER FACILITIES */}
      <div className="lg:col-span-4 space-y-3">
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
          <div className="border-b border-slate-800 pb-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-bold">
              4 Institutional &amp; Emergency Lender Facilities
            </div>
            <h4 className="text-sm font-bold text-white mt-0.5">
              Wall Street · League G-4 · Rival Shark · City Hall
            </h4>
          </div>

          <div className="space-y-3">
        {/* LENDER 1: WALL STREET SYNDICATE BANK CREDIT LINE */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                Lender 1 · Wall Street Syndicate Bank
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {metrics.wallStreetBankAprPct.toFixed(2)}% APR (CEO -{metrics.ceoRateDiscountPct.toFixed(2)}%)
              </span>
            </div>
            <h4 className="text-sm font-bold text-white">
              Senior Secured Revolving Credit Line ($25M – $250M · 5–10 Yr Term)
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Interest rate dynamically reduced by your CEO&apos;s Capital Markets Rating ({metrics.ceoCapMarkets} OVR) and {metrics.creditRating} Credit Rating. Automatically garnishes weekly principal + interest from your Bucket 1 National TV Broadcast Share.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">Principal Draw:</span>
                  <span className="text-emerald-400 font-bold">${bankAmountM}M</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={250}
                  step={5}
                  value={bankAmountM}
                  onChange={(e) => setBankAmountM(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-400">Amortization Term:</span>
                  <span className="text-sky-400 font-bold">{bankTermYrs} Years</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={10}
                  step={1}
                  value={bankTermYrs}
                  onChange={(e) => setBankTermYrs(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono text-slate-300">
              TV Garnishment: <strong className="text-rose-400">-${bankWeeklyPayM.toFixed(2)}M/wk</strong>
            </div>
            <button
              type="button"
              data-testid="lender-draw-btn-WALL_STREET_SYNDICATE_BANK"
              disabled={Boolean(activeWallStreetLoan)}
              onClick={() =>
                onTakeLoan({
                  lenderType: 'WALL_STREET_SYNDICATE_BANK',
                  principalM: bankAmountM,
                  termYears: bankTermYrs,
                })
              }
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold ${
                activeWallStreetLoan
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/40 cursor-not-allowed text-[11px]'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
              }`}
            >
              {activeWallStreetLoan
                ? `🔒 Active Facility Open ($${activeWallStreetLoan.remainingBalanceM.toFixed(1)}M Balance) — Pay Down 50% or 100% in Debt Ledger Below Before Re-Drawing`
                : `Draw +$${bankAmountM}M Bank Credit Line`}
            </button>
          </div>
        </div>

        {/* LENDER 2: LEAGUE OFFICE & COMMISSIONER EMERGENCY ADVANCE */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold">
                Lender 2 · Park Ave League Office Advance
              </span>
              <span className="text-xs font-mono font-bold text-sky-400">
                3.00% APR · Requires Commish &ge; 55%
              </span>
            </div>
            <h4 className="text-sm font-bold text-white">
              Commissioner G-4 / Payroll Emergency Liquidity Advance ($50M – $150M)
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              <strong>String Attached:</strong> Places your front office under a <em>League Finance Committee Austerity Mandate</em>—blocks Wave-1 Free Agent bids over <strong>$15.0M/yr</strong> and caps Signing Bonus Escrow restructures until 50% of the loan is repaid.
            </p>

            <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-400">Emergency Advance Amount:</span>
                <span className="text-sky-400 font-bold">${leagueAmountM}M (5-Yr Note)</span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={10}
                value={leagueAmountM}
                onChange={(e) => setLeagueAmountM(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono text-slate-300">
              Commish Approval:{' '}
              <strong className={state.commishApproval >= 55 ? 'text-emerald-400' : 'text-rose-400'}>
                {state.commishApproval}%
              </strong>{' '}
              · Service: <strong className="text-rose-400">-${leagueWeeklyPayM.toFixed(2)}M/wk</strong>
            </div>
            <button
              type="button"
              data-testid="lender-draw-btn-LEAGUE_COMMISSIONER_ADVANCE"
              disabled={state.commishApproval < 55 || Boolean(activeLeagueAdvanceLoan)}
              onClick={() =>
                onTakeLoan({
                  lenderType: 'LEAGUE_COMMISSIONER_ADVANCE',
                  principalM: leagueAmountM,
                  termYears: 5,
                })
              }
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold ${
                activeLeagueAdvanceLoan
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/40 cursor-not-allowed text-[11px]'
                  : state.commishApproval >= 55
                  ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {activeLeagueAdvanceLoan
                ? `🔒 Active Facility Open ($${activeLeagueAdvanceLoan.remainingBalanceM.toFixed(1)}M Balance) — Pay Down 50% or 100% in Debt Ledger Below Before Re-Drawing`
                : state.commishApproval >= 55
                ? `Accept +$${leagueAmountM}M League Advance`
                : 'Blocked (Commish < 55%)'}
            </button>
          </div>
        </div>

        {/* LENDER 3: PREDATORY RIVAL AI OWNER BRIDGE LOAN */}
        <div className="bg-slate-950 border border-amber-500/35 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                Lender 3 · Predatory Rival Owner Bridge Loan
              </span>
              <span className="text-xs font-mono font-bold text-amber-300">
                11.00% APR · Pick + 2 Vote Locks
              </span>
            </div>
            <h4 className="text-sm font-bold text-white">
              Billionaire Shark Bridge Facility ($20M – $100M · 3-Yr Term)
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              <strong>Collateral String Attached:</strong> Pledge a Conditional <strong>2nd or 3rd-Round Draft Pick</strong> AND lock your <strong>YES Vote</strong> to that rival owner&apos;s next 2 Boardroom Resolutions. Missing 2 weekly payments while below $0 cash triggers automatic foreclosure &amp; pick seizure!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Rival Shark Lender:
                </label>
                <select
                  value={selectedRivalOwner?.id || ''}
                  onChange={(e) => setSelectedRivalId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                >
                  {metrics.predatoryRivalLenders.map((ro) => (
                    <option key={ro.id} value={ro.id}>
                      {ro.ownerName} ({ro.abbr} · {ro.archetype})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Pledged Draft Pick Collateral:
                </label>
                <select
                  value={selectedPickId}
                  onChange={(e) => setSelectedPickId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-mono"
                >
                  {eligibleDraftPicks.length > 0 ? (
                    eligibleDraftPicks.map((pk) => (
                      <option key={pk.id} value={pk.id}>
                        {pk.year} Round {pk.round} ({pk.fromTeamAbbr})
                      </option>
                    ))
                  ) : (
                    <option value="">No Unpledged Rd 2/3 Pick</option>
                  )}
                </select>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-400">Bridge Cash:</span>
                  <span className="text-amber-300 font-bold">${rivalAmountM}M</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={rivalAmountM}
                  onChange={(e) => setRivalAmountM(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  selectedRivalOwner &&
                  onOpenRpgModal({
                    entityType: 'RIVAL_OWNER',
                    entityId: selectedRivalOwner.id,
                  })
                }
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-mono text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                RPG Haggle with {selectedRivalOwner?.ownerName?.split(' ')[0] || 'Rival'}
              </button>
              <span className="text-xs font-mono text-rose-400 font-bold">
                -${rivalWeeklyPayM.toFixed(2)}M/wk
              </span>
            </div>

            <button
              type="button"
              data-testid="lender-draw-btn-PREDATORY_RIVAL_OWNER_BRIDGE"
              disabled={eligibleDraftPicks.length === 0 || Boolean(activeRivalBridgeLoan)}
              onClick={() =>
                onTakeLoan({
                  lenderType: 'PREDATORY_RIVAL_OWNER_BRIDGE',
                  principalM: rivalAmountM,
                  termYears: 3,
                  rivalOwnerId: selectedRivalOwner?.id,
                  pledgedDraftPickId: selectedPickId || eligibleDraftPicks[0]?.id,
                })
              }
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold ${
                activeRivalBridgeLoan
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/40 cursor-not-allowed text-[11px]'
                  : eligibleDraftPicks.length > 0
                  ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {activeRivalBridgeLoan
                ? `🔒 Active Facility Open ($${activeRivalBridgeLoan.remainingBalanceM.toFixed(1)}M Balance) — Pay Down 50% or 100% in Debt Ledger Below Before Re-Drawing`
                : `Sign +$${rivalAmountM}M Shark Bridge Note`}
            </button>
          </div>
        </div>

        {/* LENDER 4: CITY HALL MUNICIPAL EMERGENCY BAILOUT */}
        <div className="bg-slate-950 border border-indigo-500/35 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                Lender 4 · City Hall Municipal Emergency Bailout
              </span>
              <span className="text-xs font-mono font-bold text-indigo-300">
                1.50% APR · Needs 4-of-7 Council Vote
              </span>
            </div>
            <h4 className="text-sm font-bold text-white">
              Civic Preservation Bond Bailout ($30M – $120M · 8-Yr Term)
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              <strong>String Attached:</strong> Requires passing a 4-of-7 City Council vote at City Hall. Extends your stadium&apos;s Non-Relocation Lease by <strong>+10 Years</strong> and caps Lower/Upper Bowl ticket prices at Fair Market Value (<strong>$125 max</strong>) to protect local working-class fans.
            </p>

            <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slate-400">Municipal Bond Bailout Draw:</span>
                <span className="text-indigo-300 font-bold">${cityAmountM}M (1.5% APR)</span>
              </div>
              <input
                type="range"
                min={30}
                max={120}
                step={10}
                value={cityAmountM}
                onChange={(e) => setCityAmountM(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono text-slate-300">
              Council Support:{' '}
              <strong className={metrics.councilYesCount >= 4 ? 'text-emerald-400' : 'text-rose-400'}>
                {metrics.councilYesCount}/7 Votes
              </strong>{' '}
              · Service: <strong className="text-rose-400">-${cityWeeklyPayM.toFixed(2)}M/wk</strong>
            </div>
            <button
              type="button"
              data-testid="lender-draw-btn-CITY_HALL_MUNICIPAL_BAILOUT"
              disabled={metrics.councilYesCount < 4 || Boolean(activeCityBailoutLoan)}
              onClick={() =>
                onTakeLoan({
                  lenderType: 'CITY_HALL_MUNICIPAL_BAILOUT',
                  principalM: cityAmountM,
                  termYears: 8,
                })
              }
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-bold ${
                activeCityBailoutLoan
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/40 cursor-not-allowed text-[11px]'
                  : metrics.councilYesCount >= 4
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {activeCityBailoutLoan
                ? `🔒 Active Facility Open ($${activeCityBailoutLoan.remainingBalanceM.toFixed(1)}M Balance) — Pay Down 50% or 100% in Debt Ledger Below Before Re-Drawing`
                : metrics.councilYesCount >= 4
                ? `Ratify +$${cityAmountM}M City Hall Bailout`
                : `Blocked (${metrics.councilYesCount}/7 Council Votes)`}
            </button>
          </div>
        </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Institutional Minority Equity Infusions + LP Deregulation + Chapter 11 / Midnight Mayflower Bailout Desk */}
      <div className="lg:col-span-4 space-y-3.5">
        {privateEquityNode}

        {/* Private Equity & Sovereign Wealth Minority Stake Cap (10% -> 20% when ratified) */}
        <div
          data-testid="pe-deregulation-stake-card"
          className={`rounded-xl p-3.5 border space-y-2.5 ${
            (state.rules?.peMaxStakePct || 10) >= 20
              ? 'bg-emerald-950/25 border-emerald-500/45'
              : 'bg-[#111827] border-slate-800'
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-[10px] font-mono font-bold text-amber-300 uppercase">
                NFU LP Equity Cap: {state.rules?.peMaxStakePct || 10}% Max
              </span>
              {(state.rules?.peMaxStakePct || 10) >= 20 ? (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono text-[9px] font-bold">
                  ✓ 20% RATIFIED
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 font-mono text-[9px] font-bold">
                  10% STANDARD
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              {(state.rules?.peMaxStakePct || 10) >= 20
                ? 'Deregulation ratified! Sell an extra 10% non-voting LP tranche for +$160.0M in debt-free cash (0% APR).'
                : 'Ratify "Private Equity Stake Deregulation (10% → 20%)" at Annual Owners Meetings to unlock +$160.0M debt-free LP capital.'}
            </p>
          </div>
          {(state.rules?.peMaxStakePct || 10) >= 20 && (
            <button
              type="button"
              data-testid="sell-deregulated-pe-10pct-btn"
              disabled={(state.rules?.deregulatedPeStakeSoldPct || 0) >= 10 || !onSellDeregulatedPeStake}
              onClick={() => onSellDeregulatedPeStake?.()}
              className={`w-full px-3 py-2 rounded-lg font-mono text-xs font-extrabold transition ${
                (state.rules?.deregulatedPeStakeSoldPct || 0) >= 10
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-[#060911] shadow cursor-pointer'
              }`}
            >
              {(state.rules?.deregulatedPeStakeSoldPct || 0) >= 10
                ? '✓ Extra 10% LP Tranche Sold (+$160M)'
                : 'Sell +10% Deregulated LP Stake (+$160.0M)'}
            </button>
          )}
        </div>

        {/* Chapter 11 / Midnight Mayflower Bailout Desk Card */}
        <div
          data-testid="loans-chapter11-bailout-card"
          className="bg-[#111827] border border-rose-500/45 rounded-xl p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-rose-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                Emergency Restructuring &amp; Receivership
              </div>
              <h4 className="text-xs font-bold text-white">
                Chapter 11 / Midnight Mayflower Bailout Desk
              </h4>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Inspect emergency Chapter 11 receivership protection, distressed Vulture PE dilution, or Midnight Mayflower relocation bailouts if liquid cash hits insolvency.
          </p>
          <button
            type="button"
            onClick={onOpenInsolvencyModal}
            className="w-full px-3 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Gavel className="w-3.5 h-3.5 text-rose-400" />
            <span>Open Chapter 11 / Midnight Mayflower Desk</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. CHAPTER 11 INSOLVENCY CRISIS MODAL: "Midnight Mayflower 1995 BALTIMORE" MIDNIGHT
//    RELOCATION BAILOUT vs. VULTURE PE DILUTION vs. FORCED SALE GAME OVER
// ============================================================================

interface Chapter11InsolvencyAndArtModellModalProps {
  state: LeagueState;
  onClose: () => void;
  onAcceptArtModellRelocationBailout: (mayorMarket: HungryMarketCandidate) => void;
  onAcceptVulturePeDilution: () => void;
  onTriggerForcedSaleGameOver: (
    reason: 'BANKRUPTCY_AUCTION' | 'REFUSED_BAILOUT_INSOLVENCY' | 'BOARDROOM_24_VOTE_OUSTER'
  ) => void;
}

export const Chapter11InsolvencyAndArtModellModal: React.FC<
  Chapter11InsolvencyAndArtModellModalProps
> = ({
  state,
  onClose,
  onAcceptArtModellRelocationBailout,
  onAcceptVulturePeDilution,
  onTriggerForcedSaleGameOver,
}) => {
  const cd = state.creditDesk || buildInitialCapitalismCreditDeskState();
  const metrics = evaluateFranchiseCreditAndDebtMetrics(state);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const forbesValB = calculateForbesEnterpriseValuationB(state);

  // Vulture PE Dilution: 20% stake at a 40% distressed valuation discount
  const canSellVulturePe = cd.ownerEquityStakePct >= 80;
  const vultureGross20PctM = Math.round(forbesValB * 1000 * 0.2);
  const vultureDistressedCashM = Math.round(vultureGross20PctM * 0.6); // 40% distressed haircut

  const isHardInsolvencyLock =
    state.liquidCash <= -75.0 && cd.marginCallActive && cd.marginCallWeeksRemaining <= 0;

  return (
    <ModalPortal backdropClassName="bg-black/90 backdrop-blur-md">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-slate-900 border-2 border-rose-500 shadow-2xl">
        {/* Top Modal Header */}
        <div className="shrink-0 bg-gradient-to-r from-rose-950 via-slate-950 to-rose-950 px-5 sm:px-6 py-4 border-b border-rose-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300 shrink-0">
              <Gavel className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-rose-600 text-white">
                  CHAPTER 11 INSOLVENCY &amp; LEAGUE RECEIVERSHIP CRISIS
                </span>
                <span className="text-xs font-mono text-amber-300">
                  Liquid Cash: ${state.liquidCash.toFixed(2)}M · Total Debt: ${metrics.totalFranchiseDebtM.toFixed(1)}M
                </span>
              </div>
              <h2 className="text-lg font-black text-white mt-0.5">
                The &ldquo;The Midnight Mayflower Relocation&rdquo; Escape Clause vs. Forced Sale Game Over
              </h2>
            </div>
          </div>

          {!isHardInsolvencyLock && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          <div className="bg-slate-950 border-l-4 border-rose-500 rounded-r-xl p-4 text-xs md:text-sm text-slate-200 leading-relaxed">
            <strong>Syndicate Receivership Notice:</strong> With your Liquid Cash balance under severe strain and Wall Street syndicate covenants triggered, Commissioner Arthur Vance and lead creditor banks have convened an emergency receivership hearing. Choose one of the final survival lifelines below—or surrender the franchise in a Forced Bankruptcy Auction.
          </div>

          {/* SURVIVAL OPTION A: THE Midnight Mayflower 1995 MIDNIGHT RELOCATION BAILOUT (2 HUNGRY MAYORS) */}
          <div className="bg-slate-950 border-2 border-amber-500/60 rounded-xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono font-black uppercase tracking-wider px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  SURVIVAL OPTION A · THE &ldquo;Midnight Mayflower 1995 BALTIMORE&rdquo; MIDNIGHT RELOCATION BAILOUT
                </span>
                <h3 className="text-base font-bold text-white mt-1">
                  $180M Tax-Free Municipal Relocation Bailout + Debt Assumption (Wipes Cash to +$65.0M)
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-rose-400 bg-rose-950/70 border border-rose-500/40 px-2.5 py-1 rounded">
                Midnight Mayflower Relocation Rule: Leave {userTeam.city} Name, Colors &amp; Ring of Honor Behind (-100 Legacy Pts)
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Just like Midnight Mayflower&apos;s 1995 midnight pact with Baltimore to escape bank insolvency in Cleveland, two hungry Mayors from the 24-City North American database have flown in on private jets with an immediate <strong>$180M Tax-Free Municipal Bailout + Operating Debt Assumption</strong> that resets your Liquid Cash to <strong>+$65.0M</strong> and clears all active bank margin calls.
              <br />
              <span className="text-amber-300 font-semibold">
                Authentic 1995 Settlement Catch:
              </span>{' '}
              You must leave the <strong>{userTeam.city} {userTeam.name}</strong> intellectual property, team colors, and Ring of Honor history behind in {userTeam.city}, rebrand immediately in your new city, and carry a <strong>-100 Pt &ldquo;Infamous Relocation Betrayer&rdquo;</strong> hit to Owner Legacy (redeemable only by winning a future Gridiron Bowl in your new home!).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {metrics.bailoutMayorCandidates.map((hm) => (
                <div
                  key={hm.id}
                  className="bg-slate-900 border border-amber-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <TeamHeraldryCrestSvg
                          abbr={hm.suggestedAbbr}
                          teamName={`${hm.city} ${hm.suggestedNickname}`}
                          primaryColor={hm.primaryColor}
                          size={38}
                        />
                        <div>
                          <div className="text-sm font-black text-white">
                            {hm.city} {hm.suggestedNickname} ({hm.suggestedAbbr})
                          </div>
                          <div className="text-[11px] font-mono text-amber-300">
                            {hm.mayorName} · {hm.proposedStadiumName} ({hm.proposedRoofType})
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                        Cash → +$65.0M
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 italic bg-slate-950/80 p-2.5 rounded border border-slate-800">
                      &ldquo;Sign our midnight memorandum of understanding tonight, {getOwnerDialogueName(state)}. My city will wire $180M to pay off your syndicate margin call, hand you the keys to {hm.proposedStadiumName} ({hm.publicSubsidyPct}% public bond), and welcome the new {hm.city} {hm.suggestedNickname}!&rdquo;
                    </p>

                    <div className="text-[11px] font-mono text-emerald-400">
                      Perks: {hm.sweetheartPackageSummary}
                    </div>
                  </div>

                  <button
                    onClick={() => onAcceptArtModellRelocationBailout(hm)}
                    className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-black flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    Accept {hm.city} Midnight Bailout &amp; Rebrand as {hm.city} {hm.suggestedNickname} &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* SURVIVAL OPTION B & GAME OVER OPTION C (2-COLUMN ROW) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SURVIVAL OPTION B: DISTRESSED VULTURE PRIVATE EQUITY DILUTION */}
            <div className="bg-slate-950 border border-sky-500/50 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40">
                    SURVIVAL OPTION B · VULTURE PRIVATE EQUITY DILUTION
                  </span>
                  <span className="text-xs font-mono text-sky-300 font-bold">
                    Current Equity: {cd.ownerEquityStakePct}%
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">
                  Sell 20% Distressed Minority Equity Stake at a 40% Valuation Haircut (+${vultureDistressedCashM}M Cash)
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Keep the <strong>{userTeam.city} {userTeam.name}</strong> in {userTeam.city} by selling an emergency <strong>20% Limited Partner equity stake</strong> to a Wall Street Vulture Private Equity fund at a 40% distressed valuation discount (normal 20% value: ${vultureGross20PctM}M &rarr; distressed cash wire: <strong>+${vultureDistressedCashM}M</strong>).
                  <br />
                  <span className="text-slate-400 font-mono text-[11px]">
                    Requirement: Owner must still hold &ge; 80% Team Equity under NFU Controlling Owner rules.
                  </span>
                </p>
              </div>

              <button
                disabled={!canSellVulturePe}
                onClick={onAcceptVulturePeDilution}
                className={`w-full py-2.5 px-4 rounded-lg font-mono text-xs font-black ${
                  canSellVulturePe
                    ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer shadow-lg'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {canSellVulturePe
                  ? `Dilute 20% Equity (${cd.ownerEquityStakePct}% → ${cd.ownerEquityStakePct - 20}%) for +$${vultureDistressedCashM}M Cash`
                  : `Unavailable (Equity Stake ${cd.ownerEquityStakePct}% Already at 60% Controlling Floor)`}
              </button>
            </div>

            {/* GAME OVER OPTION C: LEAGUE RECEIVERSHIP & FORCED FRANCHISE SALE */}
            <div className="bg-rose-950/30 border-2 border-rose-500/70 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-rose-600 text-white">
                    GAME OVER OPTION C · LEAGUE RECEIVERSHIP &amp; FORCED SALE
                  </span>
                  <span className="text-xs font-mono text-rose-300 font-bold">
                    24-Owner Ouster / Auction
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">
                  Refuse Relocation &amp; Surrender the {userTeam.city} {userTeam.name} to League Bankruptcy Auction
                </h4>
                <p className="text-xs text-rose-100/90 leading-relaxed">
                  If you refuse the midnight relocation bailout and cannot (or will not) dilute further equity, the NFU Finance Committee invokes Article VIII to place the <strong>{userTeam.city} {userTeam.name}</strong> into immediate League Receivership and auction your controlling stake to the highest billionaire bidder.
                </p>
              </div>

              <button
                onClick={() => onTriggerForcedSaleGameOver('BANKRUPTCY_AUCTION')}
                className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-black shadow-lg cursor-pointer"
              >
                Surrender Franchise to League Bankruptcy Auction (GAME OVER) &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 4. FORCED FRANCHISE SALE — GAME OVER COMIC-NOIR NEWSPAPER FRONT PAGE MODAL
// ============================================================================

interface ForcedSaleGameOverNewspaperModalProps {
  state: LeagueState;
  onRestoreCheckpointOrReset: () => void;
  onLaunchNewDynastyCareer: () => void;
}

export const ForcedSaleGameOverNewspaperModal: React.FC<
  ForcedSaleGameOverNewspaperModalProps
> = ({ state, onRestoreCheckpointOrReset, onLaunchNewDynastyCareer }) => {
  const gameOver = state.creditDesk?.forcedSaleGameOver;
  if (!gameOver || !gameOver.active) return null;

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  return (
    <ModalPortal backdropClassName="bg-black/95 backdrop-blur-md">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0d111a] border-4 border-rose-500/80 shadow-2xl">
        {/* Top Comic-Noir Newspaper Masthead */}
        <div className="shrink-0 bg-[#05070c] border-b-4 border-double border-slate-600 px-5 sm:px-6 py-4 text-center relative">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-400 border-b border-slate-800 pb-1.5 mb-2">
            <span>VOL. XCIX · NO. 24 · SPECIAL INSOLVENCY EDITION</span>
            <span className="text-rose-400 font-bold">PARK AVENUE FINANCE COMMITTEE DISPATCH</span>
            <span>PRICE: $5.00 · {state.seasonYear} SEASON</span>
          </div>
          <div className="font-display text-2xl md:text-4xl font-black tracking-tight text-white uppercase">
            THE GRIDIRON CHRONICLE
          </div>
          <div className="text-[11px] font-mono text-amber-400 mt-1">
            &ldquo;ALL THE BOARDROOM BLOODSHED THAT&apos;S FIT TO PRINT&rdquo;
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {/* Giant Front-Page Banner Headline */}
          <div className="bg-slate-950 border-2 border-rose-500/60 rounded-xl p-5 text-center space-y-2 shadow-inner">
            <div className="inline-block px-3 py-0.5 rounded bg-rose-600 text-white font-mono text-xs font-black uppercase tracking-widest">
              FORCED FRANCHISE SALE — GAME OVER
            </div>
            <h1 className="text-xl md:text-3xl font-black text-white uppercase tracking-tight leading-tight">
              {gameOver.headline}
            </h1>
            <p className="text-xs md:text-sm font-mono text-rose-300">
              {gameOver.subheadline}
            </p>
          </div>

          {/* Comic-Noir SVG Newspaper Illustration + Lead Column */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {/* Procedural Comic-Noir SVG Front-Page Photo Engraving */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center justify-between">
              <svg
                viewBox="0 0 260 190"
                className="w-full h-44 rounded-lg border border-slate-800 bg-[#050811]"
              >
                <defs>
                  <pattern
                    id="noir_news_dots"
                    width="5"
                    height="5"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="2" cy="2" r="1" fill="#f43f5e" fillOpacity="0.18" />
                  </pattern>
                </defs>
                <rect width="260" height="190" fill="url(#noir_news_dots)" />
                {/* Spotlight beams */}
                <polygon points="0,0 90,0 165,190 40,190" fill="#f43f5e" fillOpacity="0.12" />
                <polygon points="260,0 180,0 110,190 215,190" fill="#f59e0b" fillOpacity="0.1" />
                {/* Stadium & Skyline Silhouette in Background */}
                <rect x="20" y="75" width="28" height="85" fill="#0f172a" />
                <rect x="54" y="55" width="34" height="105" fill="#0f172a" />
                <path
                  d="M95 160 L110 105 Q175 82 240 105 L252 160 Z"
                  fill="#111827"
                  stroke="#f43f5e"
                  strokeWidth="2"
                />
                {/* Auction Block & Gavel */}
                <rect x="70" y="142" width="120" height="22" rx="3" fill="#1e293b" stroke="#f8fafc" strokeWidth="1.5" />
                <g transform="translate(115, 78) rotate(-28)">
                  <rect x="0" y="0" width="44" height="18" rx="3" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.8" />
                  <rect x="18" y="18" width="8" height="44" rx="2" fill="#e2e8f0" />
                </g>
                {/* Stamped SEIZED Banner */}
                <g transform="translate(130, 122) rotate(-10)">
                  <rect
                    x="-78"
                    y="-16"
                    width="156"
                    height="30"
                    rx="4"
                    fill="#be123c"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="13"
                    fontFamily="monospace"
                    fontWeight="900"
                  >
                    SEIZED BY NFU
                  </text>
                </g>
              </svg>
              <div className="text-[10px] font-mono text-slate-400 text-center mt-2">
                FIG 1. Commissioner Arthur Vance bangs the gavel at Park Avenue as {gameOver.auctionBuyerName} acquires the {userTeam.city} {userTeam.name} for ${gameOver.auctionSalePriceB.toFixed(2)}B.
              </div>
            </div>

            {/* Lead Newspaper Column & Career Legacy Scoreboard */}
            <div className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong>NEW YORK (AP) —</strong> Following a tense 14-day syndicate margin call and an emergency executive session of the NFU Finance Committee, league receivership trustees officially seized controlling equity of the <strong>{userTeam.city} {userTeam.name}</strong> late last night.
                </p>
                <p>
                  In a court-ordered Chapter 11 courthouse auction, sovereign syndicate group <strong>{gameOver.auctionBuyerName}</strong> purchased the distressed franchise for <strong>${gameOver.auctionSalePriceB.toFixed(2)} Billion</strong>, immediately assuming all defaulted bank notes and NFPG signing bonus escrow obligations.
                </p>
              </div>

              {/* Complete Career Legacy Scoreboard */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-xs font-mono font-bold uppercase text-amber-400">
                    FINAL OWNER CAREER LEGACY SCOREBOARD
                  </span>
                  <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Rank: {gameOver.finalLegacyRankLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-center">
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">SEASONS</div>
                    <div className="text-base font-black text-white">
                      {gameOver.seasonsSurvived}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">W-L RECORD</div>
                    <div className="text-base font-black text-emerald-400">
                      {gameOver.careerWins}-{gameOver.careerLosses}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">GRIDIRON BOWLS</div>
                    <div className="text-base font-black text-amber-400">
                      {gameOver.superBowlTitles}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">PEAK FORBES</div>
                    <div className="text-base font-black text-sky-400">
                      ${gameOver.peakForbesValuationB.toFixed(2)}B
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">LEGACY SCORE</div>
                    <div className="text-base font-black text-rose-400">
                      {gameOver.finalOwnerLegacyScore}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action Footer: Restore Last Saved Checkpoint or Launch New Dynasty Career */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-[#05070c] border-t border-slate-800 flex flex-wrap items-center justify-end gap-3">
          <button
            onClick={onRestoreCheckpointOrReset}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Restore Last Saved Checkpoint / Open Save Manager
          </button>
          <button
            onClick={onLaunchNewDynastyCareer}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Launch New Dynasty Career
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
