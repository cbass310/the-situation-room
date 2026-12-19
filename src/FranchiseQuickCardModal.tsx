import React, { useEffect } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  X,
  Trophy,
  TrendingUp,
  DollarSign,
  Users,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import { FranchiseOwner, LeagueState } from './types';
import {
  computeUserTeamRatings,
  fmtM,
  fmtM2,
  formatDivisionLabel,
  formatRecordWLT,
  getLeagueBranding,
  projectHomeAttendance,
} from './engine';
import { TeamCrestSVG } from './NoirSvgStudio';
import { computeCoachAlignmentPct } from './worldRippleEngine';
import type { NavTabId } from './BentoDashboardAndCoachingHub';

interface FranchiseQuickCardModalProps {
  state: LeagueState;
  userTeam: FranchiseOwner;
  capMetrics: {
    activeCap: number;
    deadCap: number;
    totalCapUsed: number;
    capSpace: number;
  };
  onClose: () => void;
  onNavigateTab: (tab: NavTabId) => void;
  onSwitchFranchise: () => void;
}

const ordinal = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

export const FranchiseQuickCardModal: React.FC<FranchiseQuickCardModalProps> = ({
  state,
  userTeam,
  capMetrics,
  onClose,
  onNavigateTab,
  onSwitchFranchise,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const ratings = computeUserTeamRatings(
    state.roster,
    state.staff,
    state.depthChart,
    state.practiceReps
  );
  const stPlayers = state.roster.filter((p) => p.pos === 'K' || p.pos === 'P');
  const stOvr =
    state.masterLedger?.book1PersonnelAndOvr?.stOvr ??
    (stPlayers.length > 0
      ? Math.round(stPlayers.reduce((s, p) => s + p.ovr, 0) / stPlayers.length)
      : ratings.ovr);
  const branding = getLeagueBranding(state);

  // Division Rank across the user's 4-team division
  const divTeams = [...state.owners]
    .filter((o) => o.conf === userTeam.conf && o.div === userTeam.div)
    .sort((a, b) => {
      const aGp = Math.max(1, a.wins + a.losses + (a.ties || 0));
      const bGp = Math.max(1, b.wins + b.losses + (b.ties || 0));
      const aPct = (a.wins + (a.ties || 0) * 0.5) / aGp;
      const bPct = (b.wins + (b.ties || 0) * 0.5) / bGp;
      if (bPct !== aPct) return bPct - aPct;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.pf - b.pa - (a.pf - a.pa);
    });
  const divRank = Math.max(1, divTeams.findIndex((o) => o.id === userTeam.id) + 1);

  // League Offensive & Defensive Stat Ranks (1..32) — uses actual PPG/Opp PPG once games played, else OFF/DEF OVR
  const anyGamesPlayed = state.owners.some((o) => o.wins + o.losses + (o.ties || 0) > 0);
  const offRanked = [...state.owners].sort((a, b) => {
    if (anyGamesPlayed) {
      const aPpg = a.pf / Math.max(1, a.wins + a.losses + (a.ties || 0));
      const bPpg = b.pf / Math.max(1, b.wins + b.losses + (b.ties || 0));
      if (bPpg !== aPpg) return bPpg - aPpg;
    }
    return b.off - a.off;
  });
  const defRanked = [...state.owners].sort((a, b) => {
    if (anyGamesPlayed) {
      const aPa = a.pa / Math.max(1, a.wins + a.losses + (a.ties || 0));
      const bPa = b.pa / Math.max(1, b.wins + b.losses + (b.ties || 0));
      if (aPa !== bPa) return aPa - bPa;
    }
    return b.def - a.def;
  });
  const offRank = Math.max(1, offRanked.findIndex((o) => o.id === userTeam.id) + 1);
  const defRank = Math.max(1, defRanked.findIndex((o) => o.id === userTeam.id) + 1);

  const userGp = userTeam.wins + userTeam.losses + (userTeam.ties || 0);
  const userPpg = userGp > 0 ? (userTeam.pf / userGp).toFixed(1) : null;
  const userPapg = userGp > 0 ? (userTeam.pa / userGp).toFixed(1) : null;

  const streakVal = userTeam.streak || 0;
  const streakLabel =
    streakVal > 0 ? `W${streakVal}` : streakVal < 0 ? `L${Math.abs(streakVal)}` : 'Even';
  const streakColor =
    streakVal > 0
      ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/50'
      : streakVal < 0
      ? 'text-rose-300 bg-rose-500/15 border-rose-400/50'
      : 'text-slate-300 bg-slate-800/80 border-slate-600';

  const fanPulse = Math.min(99, Math.max(5, Math.round(state.fanMorale)));
  const ownerApproval = Math.min(99, Math.max(5, Math.round(state.commishApproval)));
  const coachAlignment = computeCoachAlignmentPct(state);
  const teamChemistry = Math.min(99, Math.max(5, Math.round(state.lockerRoomChemistry)));
  const attProj = projectHomeAttendance(state);
  const meterReasons = state.worldRippleLedger?.lastMeterReasons || {};
  const hcName =
    state.staff.find((s) => s.id === 'hc' || s.role === 'Head Coach')?.name || 'Head Coach';

  return (
    <ModalPortal
      data-testid="franchise-quick-card-modal"
      backdropClassName="bg-slate-950/80 backdrop-blur-sm"
      onBackdropClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${userTeam.city} ${userTeam.name} Franchise Quick-Card`}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-[#243248] shadow-2xl text-white">
        {/* Team-Color Diagonal Gradient Header */}
        <div
          className="px-5 py-4 border-b border-[#1f2b3e] flex items-center justify-between gap-3 shrink-0"
          style={{
            background: `linear-gradient(130deg, ${userTeam.color || '#10b981'}48 0%, rgba(11,16,27,0.96) 66%)`,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="shrink-0">
              <TeamCrestSVG team={userTeam} size={52} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-300">
                Franchise Quick-Card · Season {state.seasonYear} · {state.phase}
              </div>
              <h2 className="text-lg font-extrabold text-white leading-tight truncate">
                {userTeam.city} {userTeam.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-[#060911]/90 border border-[#1f2b3e] text-white font-bold tabular-nums">
                  {formatRecordWLT(userTeam.wins, userTeam.losses, userTeam.ties)}
                </span>
                <span className="text-slate-300">
                  {ordinal(divRank)} in {formatDivisionLabel(`${userTeam.conf} ${userTeam.div}`, branding)}
                </span>
                <span
                  data-testid="quickcard-streak-badge"
                  className={`px-2 py-0.5 rounded border text-[11px] font-bold ${streakColor}`}
                >
                  Streak: {streakLabel}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="franchise-quick-card-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#060911]/90 hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer transition shrink-0"
            aria-label="Close Franchise Quick-Card"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {/* Row 1: OVR / OFF / DEF / ST Ratings */}
          <div
            data-testid="quickcard-ratings-row"
            className="grid grid-cols-4 gap-2.5 font-mono tabular-nums"
          >
            {[
              { label: 'TEAM OVR', val: ratings.ovr, accent: 'text-emerald-400 border-emerald-500/40' },
              { label: 'OFFENSE', val: ratings.off, accent: 'text-sky-300 border-sky-500/35' },
              { label: 'DEFENSE', val: ratings.def, accent: 'text-amber-300 border-amber-500/35' },
              { label: 'SPECIAL TEAMS', val: stOvr, accent: 'text-purple-300 border-purple-500/35' },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-xl bg-[#111827] border p-3 text-center ${item.accent}`}
              >
                <div className="text-[10px] text-slate-400 font-bold">{item.label}</div>
                <div className="text-2xl font-black mt-0.5">{item.val}</div>
              </div>
            ))}
          </div>

          {/* Row 2: League Offensive/Defensive Ranks + Cap Space & Liquid Cash */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs tabular-nums">
            <div
              data-testid="quickcard-league-ranks"
              className="rounded-xl bg-[#111827] border border-[#1f2b3e] p-3.5 space-y-2"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" />
                NFU League Stat Ranks (32 Clubs)
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Offensive Rank</span>
                <span className="font-bold text-white">
                  #{offRank} of 32 {userPpg ? `(${userPpg} PPG)` : `(${ratings.off} OFF)`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Defensive Rank</span>
                <span className="font-bold text-white">
                  #{defRank} of 32 {userPapg ? `(${userPapg} PA/G)` : `(${ratings.def} DEF)`}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-[#1f2b3e]">
                <span>Projected Gate Fill</span>
                <span className="text-emerald-300 font-bold">{attProj.fillPct}% Capacity</span>
              </div>
            </div>

            <div
              data-testid="quickcard-financials"
              className="rounded-xl bg-[#111827] border border-[#1f2b3e] p-3.5 space-y-2"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                Master Ledger Cap &amp; Treasury
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Cap Space</span>
                <span
                  className={`font-bold ${
                    capMetrics.capSpace >= 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {fmtM2(capMetrics.capSpace)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Liquid Cash</span>
                <span className="font-bold text-white">{fmtM2(state.liquidCash)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-[#1f2b3e]">
                <span>Salary Cap Used</span>
                <span className="text-slate-200 font-semibold">
                  {fmtM(capMetrics.totalCapUsed)} / {fmtM(state.salaryCap)}
                </span>
              </div>
            </div>
          </div>

          {/* Row 3: Live Book VII Momentum Meters */}
          <div
            data-testid="quickcard-book7-meters"
            className="rounded-xl bg-[#111827] border border-[#1f2b3e] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Live Franchise Pulse
              </span>
              <span className="text-slate-400">HC: {hcName}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  label: 'Fan Pulse',
                  val: fanPulse,
                  bar: fanPulse >= 65 ? 'bg-emerald-500' : 'bg-amber-500',
                  hint: meterReasons.fanPulse,
                },
                {
                  label: 'Owner Approval',
                  val: ownerApproval,
                  bar: ownerApproval >= 65 ? 'bg-sky-400' : 'bg-amber-500',
                  hint: meterReasons.ownerApproval,
                },
                {
                  label: 'Coach Alignment',
                  val: coachAlignment,
                  bar: coachAlignment >= 65 ? 'bg-purple-400' : 'bg-amber-500',
                  hint: meterReasons.coachAlignment,
                },
                {
                  label: 'Team Chemistry',
                  val: teamChemistry,
                  bar: teamChemistry >= 70 ? 'bg-emerald-400' : 'bg-rose-400',
                  hint: meterReasons.teamChemistry,
                },
              ].map((m) => (
                <div
                  key={m.label}
                  title={m.hint ? `Latest Momentum: ${m.hint}` : m.label}
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold truncate">{m.label}</span>
                    <span className="font-mono font-black text-white tabular-nums">{m.val}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${m.bar}`} style={{ width: `${m.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Shortcuts */}
        <div className="px-5 py-3 bg-[#111827] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('roster');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Roster
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('finance');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <DollarSign className="w-3.5 h-3.5 text-amber-400" />
              Finances
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('standings');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-[#1f2b3e] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-cyan-400" />
              Standings
            </button>
          </div>
          <button
            type="button"
            data-testid="quickcard-switch-franchise-btn"
            onClick={() => {
              onClose();
              onSwitchFranchise();
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            Switch Franchise / New Career
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
