import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileWarning,
  Flame,
  Gavel,
  Megaphone,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CaptainSlotId,
  LeagueState,
  OwnerPerksBudget,
  Player,
} from './types';
import {
  buildInitialWeeklyPrepSchedule,
  calcPlayerCapHit,
  calcPlayerDeadCap,
  calculateCaptaincyShield,
  evaluateNflpaReportCard,
  evaluateWeeklyPrepBalance,
  fmtM,
  fmtM2,
} from './engine';
import { NoirPortraitCard } from './NoirSvgStudio';

const CAPTAIN_SLOTS: {
  slotId: CaptainSlotId;
  label: string;
  unitFilter: 'OFF' | 'DEF' | 'ST' | 'ALL';
}[] = [
  { slotId: 'OFF1', label: 'Offense Captain #1', unitFilter: 'OFF' },
  { slotId: 'OFF2', label: 'Offense Captain #2', unitFilter: 'OFF' },
  { slotId: 'DEF1', label: 'Defense Captain #1', unitFilter: 'DEF' },
  { slotId: 'DEF2', label: 'Defense Captain #2', unitFilter: 'DEF' },
  { slotId: 'ST1', label: 'Special Teams Captain', unitFilter: 'ST' },
  { slotId: 'AT_LARGE', label: 'At-Large Franchise Captain', unitFilter: 'ALL' },
];

export const CaptainsAndLockerRoomPanel: React.FC<{
  state: LeagueState;
  onAssignCaptain: (slotId: CaptainSlotId, playerId: string) => void;
  onResolveClash: (choice: 'SUMMIT' | 'FINE' | 'FEATURE') => void;
  onTriggerClashTest: () => void;
  onTriggerScandalTest?: (tier: 1 | 2 | 3) => void;
  onSelectPlayer?: (playerId: string) => void;
}> = ({
  state,
  onAssignCaptain,
  onResolveClash,
  onTriggerClashTest,
  onSelectPlayer,
}) => {
  const shield = calculateCaptaincyShield(state.roster, state.staff);
  const hc = state.staff.find((s) => s.id === 'hc');
  const activeClash = state.activeClash && !state.activeClash.resolved ? state.activeClash : null;

  return (
    <div className="bg-[#111827] border border-slate-800/80 rounded-md p-4 space-y-4">
      {/* Header & Live Captaincy Shield Meter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" /> 6-Patch Team Captains &amp; Locker Room Culture Engine
          </div>
          <h3 className="text-base font-display font-bold uppercase tracking-wider text-white mt-0.5">
            Official &ldquo;C&rdquo; Gold Patch Designations &middot; Diva / Alpha Faction Control
          </h3>
        </div>
        <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300 font-bold">
          Captaincy Shield {shield.shieldScore}/100
        </span>
      </div>

      {/* Live CaptaincyShield Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center bg-slate-950/70 border border-slate-800/90 rounded p-3">
        <div className="lg:col-span-5 flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded flex flex-col items-center justify-center border font-mono font-bold ${
              shield.suppressesDrama
                ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <span className="text-[10px] uppercase tracking-tighter leading-none">SHIELD</span>
            <span className="text-lg leading-tight">{shield.shieldScore}</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Captaincy Shield ({shield.shieldScore}/100)
              </span>
              <span
                className={`text-[10px] font-mono uppercase font-semibold ${
                  shield.suppressesDrama ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {shield.suppressesDrama ? '50% DRAMA SUPPRESSION ACTIVE' : 'BELOW 80 THRESHOLD'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Avg Captain Leadership: <span className="font-mono text-white">{shield.avgLeadership}</span> &middot; HC Authority:{' '}
              <span className="font-mono text-white">{hc?.rating || 80}</span> &middot; Field Generals:{' '}
              <span className="font-mono text-amber-300">{shield.fieldGeneralsCount}</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
            <span>LOCKER ROOM SHIELD THRESHOLD (80+)</span>
            <span className="text-white">{shield.shieldScore}%</span>
          </div>
          <div className="w-full h-2 bg-slate-900 rounded-sm overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all ${
                shield.suppressesDrama ? 'bg-amber-400' : 'bg-sky-500'
              }`}
              style={{ width: `${shield.shieldScore}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Warning: Stripping a veteran Captain&apos;s &ldquo;C&rdquo; patch or cutting/trading a Captain drops Chemistry by <span className="text-rose-400 font-mono">-18%</span>.
          </div>
        </div>

        <div className="lg:col-span-3 flex flex-col justify-between bg-slate-900/80 border border-slate-800 rounded p-2.5 text-[11px]">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Locker Room Chemistry</span>
            <span
              className={`font-mono font-bold ${
                state.lockerRoomChemistry >= 75
                  ? 'text-emerald-400'
                  : state.lockerRoomChemistry >= 55
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {state.lockerRoomChemistry}%
            </span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span className="text-slate-400">High-Ego Players (&ge;85)</span>
            <span className="font-mono text-amber-300">
              {state.roster.filter((p) => p.egoVolatility >= 85).length} Rostered
            </span>
          </div>
        </div>
      </div>

      {/* Interactive 6-Patch Captain Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {CAPTAIN_SLOTS.map((slot) => {
          const currentCap = state.roster.find((p) => p.captainSlot === slot.slotId) || null;
          const candidates = state.roster
            .filter(
              (p) =>
                (slot.unitFilter === 'ALL' || p.unit === slot.unitFilter) &&
                (!p.captainSlot || p.captainSlot === slot.slotId)
            )
            .sort((a, b) => b.leadership + b.ovr - (a.leadership + a.ovr));

          const starsCount = currentCap ? Math.max(1, currentCap.captainStars || 1) : 1;

          return (
            <div
              key={slot.slotId}
              className="bg-slate-950/80 border border-slate-800/90 rounded p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {/* Gold "C" Captain Patch Badge */}
                  <div className="w-10 h-11 rounded bg-gradient-to-b from-amber-400/25 to-amber-600/20 border border-amber-400/70 flex flex-col items-center justify-center shrink-0 shadow-inner">
                    <span className="font-display font-black text-base leading-none text-amber-300">
                      C
                    </span>
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {[1, 2, 3, 4].map((st) => (
                        <Star
                          key={st}
                          className={`w-2 h-2 ${
                            st <= starsCount
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400/90">
                      {slot.label}
                    </div>
                    {currentCap ? (
                      <button
                        onClick={() => onSelectPlayer && onSelectPlayer(currentCap.id)}
                        className="text-xs font-bold text-white hover:text-amber-300 transition-colors text-left cursor-pointer"
                      >
                        {currentCap.pos} {currentCap.name} ({currentCap.ovr} OVR)
                      </button>
                    ) : (
                      <div className="text-xs font-semibold text-rose-400">Vacant Captain Patch</div>
                    )}
                    {currentCap && (
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        LDR <span className="text-emerald-400 font-bold">{currentCap.leadership}</span> &middot; EGO{' '}
                        <span className={currentCap.egoVolatility >= 85 ? 'text-rose-400' : 'text-slate-300'}>
                          {currentCap.egoVolatility}
                        </span>{' '}
                        &middot; {currentCap.personalityArchetype}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-1.5 border-t border-slate-800/80 flex items-center gap-2">
                <label className="text-[10px] font-mono text-slate-400 uppercase shrink-0">
                  Patch:
                </label>
                <select
                  value={currentCap?.id || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onAssignCaptain(slot.slotId, e.target.value);
                    }
                  }}
                  aria-label={`Select ${slot.label}`}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.pos} {c.name} ({c.ovr} OVR · LDR {c.leadership} · {c.personalityArchetype})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Diva / Alpha Locker Room Faction Clash Alert */}
      {activeClash ? (
        <div className="bg-amber-950/30 border border-amber-600/50 rounded p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Locker Room Faction Clash Alert &middot; Week {activeClash.week}
              </span>
            </div>
            <span className="text-[10px] font-mono text-amber-200/90 uppercase">
              {activeClash.instigatorName} ({activeClash.instigatorArchetype}) vs. {activeClash.counterpartName} ({activeClash.counterpartArchetype})
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">{activeClash.reason}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
            <button
              onClick={() => onResolveClash('SUMMIT')}
              className="px-3 py-2 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold">1. Hold Closed-Door Players/Coach Summit</div>
              <div className="text-[10px] font-mono text-emerald-200/80 mt-0.5">
                Uses Captaincy Shield ({shield.shieldScore}) &rarr; +{shield.suppressesDrama ? '6%' : '3%'} Chemistry, zero union risk
              </div>
            </button>

            <button
              onClick={() => onResolveClash('FINE')}
              className="px-3 py-2 rounded bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 border border-rose-500/40 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold">2. Fine Instigator ($25k Conduct Fine)</div>
              <div className="text-[10px] font-mono text-rose-200/80 mt-0.5">
                +2 HC Authority &middot; -12 Player Morale &middot; High risk of NFPG Excessive Fine Grievance
              </div>
            </button>

            <button
              onClick={() => onResolveClash('FEATURE')}
              className="px-3 py-2 rounded bg-sky-600/20 hover:bg-sky-600/30 text-sky-200 border border-sky-500/40 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold">3. Promise Featured Game-Plan Touches</div>
              <div className="text-[10px] font-mono text-sky-200/80 mt-0.5">
                Appeases {activeClash.instigatorName} (+14 Morale) &middot; Annoys Trench Alphas (-3% Chemistry)
              </div>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              No active Diva/Alpha locker room clashes right now. Captaincy Shield ({shield.shieldScore}/100) is patrolling faction egos.
            </span>
          </div>
          <button
            onClick={onTriggerClashTest}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-[10px] font-mono uppercase tracking-wider cursor-pointer"
          >
            Audit / Trigger Faction Clash
          </button>
        </div>
      )}
    </div>
  );
};

export const MediaScandalCrisisBanner: React.FC<{
  state: LeagueState;
  onResolveScandal: (choice: string) => void;
}> = ({ state, onResolveScandal }) => {
  const scandal = state.activeScandal;
  if (!scandal || scandal.resolved) return null;

  const player = state.roster.find((p) => p.id === scandal.playerId);
  const deadCapFull = player ? calcPlayerDeadCap(player) : 0;
  const recoupedSavings = scandal.recoupableBonusM;

  return (
    <div
      className={`rounded-md border p-4 space-y-3 shadow-xl ${
        scandal.tier === 3
          ? 'bg-rose-950/45 border-rose-500/70'
          : scandal.tier === 2
          ? 'bg-amber-950/45 border-amber-500/70'
          : 'bg-slate-900 border-amber-500/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-2.5">
        <div className="flex items-center gap-2">
          <Megaphone
            className={`w-4 h-4 ${
              scandal.tier === 3 ? 'text-rose-400' : 'text-amber-400'
            }`}
          />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            OFF-FIELD MEDIA SCANDAL &middot; TIER {scandal.tier} CRISIS DESK &middot; WEEK {scandal.week}
          </span>
        </div>
        <span className="text-[11px] font-mono text-amber-300">
          {scandal.playerPos} {scandal.playerName} ({scandal.playerOvr} OVR) &middot; Cap Hit: {fmtM2(player ? calcPlayerCapHit(player) : 0)}
        </span>
      </div>

      <div>
        <h4 className="text-sm font-bold text-white">{scandal.headline}</h4>
        <p className="text-xs text-slate-200 mt-1 leading-relaxed">{scandal.description}</p>
      </div>

      {scandal.tier === 1 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <button
            onClick={() => onResolveScandal('TIER1_FINE')}
            className="p-2.5 rounded bg-slate-950/90 hover:bg-slate-900 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-white">1. Levy Internal Club Fine ($50k)</div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              +2% Commissioner Approval &middot; -8 Player Morale &middot; Risks NFPG Fine Grievance
            </div>
          </button>
          <button
            onClick={() => onResolveScandal('TIER1_BENCH')}
            className="p-2.5 rounded bg-amber-950/60 hover:bg-amber-900/60 border border-amber-600/50 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-amber-200">2. 1st-Quarter Bench Suspension</div>
            <div className="text-[10px] font-mono text-amber-300/80 mt-0.5">
              +3 HC Authority &middot; +3% Locker Room Chemistry &middot; -10 Player Morale
            </div>
          </button>
          <button
            onClick={() => onResolveScandal('TIER1_SWEEP')}
            className="p-2.5 rounded bg-slate-950/90 hover:bg-slate-900 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-slate-200">3. Sweep Under Rug</div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Protects Player Morale (+4) &middot; -3% Fan Morale &middot; -4% Chemistry
            </div>
          </button>
        </div>
      )}

      {scandal.tier === 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 border border-amber-500/40 rounded p-3">
          <div className="text-xs text-amber-200">
            <span className="font-bold uppercase">Mandatory 6-Game Unpaid League Suspension:</span> Under CBA Policy, 6/17ths of{' '}
            {scandal.playerName}&apos;s base salary (<span className="font-mono font-bold text-emerald-400">+{fmtM2(scandal.capCreditM)}</span>) is
            automatically credited back to your <span className="text-white font-semibold">Available Salary Cap Space</span> and{' '}
            <span className="text-white font-semibold">Owner Liquid Cash</span>.
          </div>
          <button
            onClick={() => onResolveScandal('TIER2_ACKNOWLEDGE')}
            className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
          >
            Acknowledge 6-Game Unpaid Suspension (+{fmtM2(scandal.capCreditM)} Cap & Cash Credit)
          </button>
        </div>
      )}

      {scandal.tier === 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          <button
            onClick={() => onResolveScandal('TIER3_BACK_PLAYER')}
            className="p-3 rounded bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/60 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-rose-200">1. Back the Player Publicly & Appeal</div>
            <div className="text-[10px] font-mono text-rose-300/90 mt-1">
              Keeps {scandal.playerName} active on field &middot; Incurs <span className="font-bold">-$10.0M Corporate Sponsor Pullout</span> &amp;{' '}
              <span className="font-bold">-15% Fan Morale</span>
            </div>
          </button>

          <button
            onClick={() => onResolveScandal('TIER3_EXEMPT_LIST')}
            className="p-3 rounded bg-amber-950/60 hover:bg-amber-900/70 border border-amber-500/60 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-amber-200">2. Place on Paid Commissioner&apos;s Exempt List</div>
            <div className="text-[10px] font-mono text-amber-300/90 mt-1">
              Freezes $10M sponsor boycott while investigation runs &middot; Player sits out 4 weeks with full pay
            </div>
          </button>

          <button
            onClick={() => onResolveScandal('TIER3_CBA_RECOUP_CUT')}
            className="p-3 rounded bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-500/60 text-left cursor-pointer"
          >
            <div className="text-xs font-bold text-emerald-200">
              3. Release for Conduct &amp; File CBA Article 4 Bonus Recoupment
            </div>
            <div className="text-[10px] font-mono text-emerald-300/90 mt-1">
              Cuts player immediately &middot; Claws back <span className="font-bold">+{fmtM2(recoupedSavings)}</span> signing bonus cash &amp; restores 50% of{' '}
              {fmtM2(deadCapFull)} dead cap!
            </div>
          </button>
        </div>
      )}
    </div>
  );
};

export const SundayMedicalTentPanel: React.FC<{
  state: LeagueState;
  onToggleMedicalTentOverride: (playerId: string) => void;
}> = ({ state, onToggleMedicalTentOverride }) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const cmoStaff = (state.staff || []).find(
    (s) => s.id === 'cmo' || /Medical Officer|CMO/i.test(s.role)
  );
  const redFlagPlayers = state.roster.filter(
    (p) => p.injuryWeeks === 0 && (p.pitchCount || p.durability < 74 || p.fatigue >= 30)
  );
  const injuredPlayers = state.roster.filter((p) => p.injuryWeeks > 0);
  const irPlayers = state.roster.filter((p) => p.injuryWeeks >= 4);
  const avgFatigue =
    state.roster.length > 0
      ? state.roster.reduce((sum, p) => sum + (p.fatigue || 0), 0) / state.roster.length
      : 0;
  const teamAvgFreshnessPct = Math.max(0, Math.min(100, Math.round(100 - avgFatigue)));

  const prepSchedule = state.weeklyPrepSchedule || buildInitialWeeklyPrepSchedule();
  const currentWeekGames = state.schedule?.[Math.max(0, state.week - 1)] || [];
  const currentUserGame = currentWeekGames.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const effectiveSlot =
    state.phase === 'Regular Season'
      ? currentUserGame?.broadcastSlot || 'REGIONAL_1PM'
      : 'REGIONAL_1PM';
  const prepBalance = evaluateWeeklyPrepBalance(
    prepSchedule,
    effectiveSlot,
    state.practiceFacility
  );

  return (
    <div className="space-y-4">
      {/* Top Training Room Telemetry Strip synced live with CMO & Practice Planner */}
      <div
        data-testid="medical-training-room-telemetry-strip"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 font-mono"
      >
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase">Chief Medical Officer</div>
          <div className="text-xs font-bold text-white mt-0.5 truncate" title={cmoStaff?.name}>
            {cmoStaff?.name || 'Dr. Caroline Childs'}
          </div>
          <div className="text-[10px] text-emerald-400 font-bold mt-0.5">
            {cmoStaff?.rating || 84} OVR · Rehab Lead
          </div>
        </div>
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase">Active Injured / IR</div>
          <div className="text-base font-black text-rose-400 mt-0.5 tabular-nums">
            {injuredPlayers.length}{' '}
            <span className="text-xs text-slate-400 font-normal">
              ({irPlayers.length} IR)
            </span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">CBA Art. 44 Protected</div>
        </div>
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase">Red-Flagged Count</div>
          <div className="text-base font-black text-amber-300 mt-0.5 tabular-nums">
            {redFlagPlayers.length}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Snap-Count Watchlist</div>
        </div>
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase">Team Avg Freshness</div>
          <div
            className={`text-base font-black mt-0.5 tabular-nums ${
              teamAvgFreshnessPct >= 80
                ? 'text-emerald-400'
                : teamAvgFreshnessPct >= 65
                ? 'text-amber-300'
                : 'text-rose-400'
            }`}
          >
            {teamAvgFreshnessPct}%
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
            <div
              className={`h-full ${
                teamAvgFreshnessPct >= 80
                  ? 'bg-emerald-500'
                  : teamAvgFreshnessPct >= 65
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${teamAvgFreshnessPct}%` }}
            />
          </div>
        </div>
        <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3">
          <div className="text-[10px] text-slate-400 uppercase">Soft-Tissue Risk</div>
          <div
            data-testid="medical-synced-soft-tissue-risk"
            className={`text-base font-black mt-0.5 tabular-nums ${
              prepBalance.softTissueInjuryRiskPct >= 20
                ? 'text-rose-400'
                : prepBalance.softTissueInjuryRiskPct >= 12
                ? 'text-amber-300'
                : 'text-emerald-400'
            }`}
          >
            {prepBalance.softTissueInjuryRiskPct}%
          </div>
          <div className="text-[10px] text-cyan-300 mt-0.5 truncate">
            Synced w/ Practice Load
          </div>
        </div>
      </div>

      {/* Clean 2-Panel Medical Workspace: Active Injuries & IR Rehab | Sunday Workload & CMO Overrides */}
      <div
        data-testid="medical-2panel-workspace"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        {/* Left Panel: Active Injuries & IR Rehab */}
        <div
          data-testid="medical-active-injuries-panel"
          className="lg:col-span-5 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-rose-400 font-bold">
                Training Room &amp; IR Rehab
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5">
                Active Injuries &amp; Return Timelines ({injuredPlayers.length})
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-slate-300">
              {irPlayers.length} IR Eligible
            </span>
          </div>

          {injuredPlayers.length === 0 ? (
            <div className="bg-emerald-950/20 border border-emerald-500/35 rounded-xl p-4 text-center space-y-1">
              <div className="text-xs font-mono font-bold text-emerald-400">
                ✅ Clean Bill of Health — 0 Active Injuries
              </div>
              <p className="text-[11px] text-slate-400">
                All active 53-man roster players are cleared for practice and game-day availability.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {injuredPlayers.map((p) => {
                const isIr = p.injuryWeeks >= 4;
                return (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-lg bg-[#0b101b] border border-slate-800 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0">
                        <NoirPortraitCard
                          personId={p.id}
                          name={p.name}
                          roleLabel={p.pos}
                          entityType="PLAYER"
                          age={p.age}
                          teamColor={userTeam?.color || '#10b981'}
                          teamAbbr={userTeam?.abbr || 'NFU'}
                          size="xs"
                          hideBottomStamp
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {p.pos} {p.name}{' '}
                          <span className="font-mono text-[10px] text-slate-400 font-normal">
                            ({p.ovr} OVR)
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Durability {p.durability} · Est. Return: {p.injuryWeeks} wk{p.injuryWeeks === 1 ? '' : 's'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                        isIr
                          ? 'bg-rose-500/20 border border-rose-500/45 text-rose-300'
                          : 'bg-amber-500/20 border border-amber-500/45 text-amber-300'
                      }`}
                    >
                      {isIr ? `IR · ${p.injuryWeeks}W` : `OUT · ${p.injuryWeeks}W`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {injuredPlayers.length > 0 && (
            <div className="text-[11px] font-mono text-amber-300/90 bg-amber-950/25 border border-amber-700/40 rounded-lg p-2.5 leading-snug">
              CBA Article 44 Protection: Releasing an injured player triggers an automatic NFPG Injury Grievance ($3M–$6M liability).
            </div>
          )}
        </div>

        {/* Right Panel: Sunday Workload & CMO Overrides */}
        <div
          data-testid="medical-sunday-workload-panel"
          className="lg:col-span-7 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" /> Sunday Workload &amp; CMO Overrides
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5">
                Red-Flagged Players ({redFlagPlayers.length}) · Snap-Count &amp; Grievance Risk
              </h3>
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              Forcing Full Workload risks <span className="text-amber-300">$3M–$6M NFPG Grievance</span>
            </div>
          </div>

          {redFlagPlayers.length === 0 ? (
            <div className="bg-emerald-950/20 border border-emerald-500/35 rounded-xl p-4 text-center space-y-1">
              <div className="text-xs font-mono font-bold text-emerald-400">
                ✅ Zero Red-Flagged Snap Restrictions This Week
              </div>
              <p className="text-[11px] text-slate-400">
                No active players are currently carrying elevated soft-tissue fatigue or durability flags.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {redFlagPlayers.slice(0, 8).map((p, idx) => {
                const snapCap = 55 + ((p.ovr + idx * 5) % 18);
                const freshnessPct = Math.max(5, Math.min(100, 100 - (p.fatigue || 0)));
                return (
                  <div
                    key={p.id}
                    data-testid={`medical-redflag-card-${p.id}`}
                    className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      p.medicalTentForced
                        ? 'bg-rose-950/30 border-rose-600/60'
                        : 'bg-[#0b101b] border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0">
                        <NoirPortraitCard
                          personId={p.id}
                          name={p.name}
                          roleLabel={p.pos}
                          entityType="PLAYER"
                          age={p.age}
                          teamColor={userTeam?.color || '#10b981'}
                          teamAbbr={userTeam?.abbr || 'NFU'}
                          size="xs"
                          hideBottomStamp
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="text-xs font-bold text-white truncate">
                            {p.pos} {p.name}{' '}
                            <span className="font-mono text-[10px] text-emerald-300">
                              {p.ovr}
                            </span>
                          </div>
                          <span
                            className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              p.medicalTentForced
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                            }`}
                          >
                            {p.medicalTentForced ? 'FORCED FULL' : `${snapCap} SNAPS`}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          DUR <strong className="text-amber-300">{p.durability}</strong> · Freshness{' '}
                          <strong
                            className={
                              freshnessPct >= 75
                                ? 'text-emerald-400'
                                : freshnessPct >= 55
                                ? 'text-amber-300'
                                : 'text-rose-400'
                            }
                          >
                            {freshnessPct}%
                          </strong>
                        </div>
                        {/* Visual Freshness / Fatigue Progress Bar */}
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              freshnessPct >= 75
                                ? 'bg-emerald-500'
                                : freshnessPct >= 55
                                ? 'bg-amber-400'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${freshnessPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleMedicalTentOverride(p.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                        p.medicalTentForced
                          ? 'bg-slate-900 hover:bg-slate-800 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 border-rose-500/40'
                      }`}
                    >
                      {p.medicalTentForced
                        ? 'Respect CMO Snap Limit (85% Load)'
                        : 'Override CMO: Force Full Workload (+2 OVR)'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const NflpaGrievanceAndReportCardPanel: React.FC<{
  state: LeagueState;
  onTogglePerk?: (perkKey: keyof OwnerPerksBudget) => void;
  onSimulateLeak: () => void;
  onSettleGrievance: (grievanceId: string, action: 'SETTLE' | 'ARBITRATE') => void;
}> = ({ state, onSimulateLeak, onSettleGrievance }) => {
  const report = evaluateNflpaReportCard(state);
  const pendingGrievances = state.grievances.filter((g) => g.status === 'PENDING');
  const resolvedGrievances = state.grievances.filter((g) => g.status !== 'PENDING');

  const gradeColor = (g: string) => {
    if (g.startsWith('A')) return 'text-emerald-400';
    if (g.startsWith('B')) return 'text-sky-400';
    if (g.startsWith('C')) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="bg-[#111827] border border-slate-800/80 rounded-md p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-sky-400 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" /> NFPG Union Grievances &amp; &ldquo;Leaked&rdquo; 11-Category Team Report Card
          </div>
          <h3 className="text-base font-display font-bold uppercase tracking-wider text-white mt-0.5">
            CBA Article 51 Survey Grades (A+ to F-)
          </h3>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-right">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Club Owner Grade (15% Wt)</div>
            <div className={`text-sm font-mono font-bold ${gradeColor(report.ownerGrade)}`}>
              {report.ownerGrade} &middot; Overall: {report.overallGrade} ({report.weightedScore}/100)
            </div>
          </div>
          <button
            onClick={onSimulateLeak}
            className="px-3 py-2 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-mono font-semibold cursor-pointer"
          >
            Leak Report Card to Media Wire
          </button>
        </div>
      </div>

      {/* CBA Article 51 Legal Context & Free Agency / Extension Modifier Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 bg-slate-950/80 border border-slate-800 rounded p-3">
        <div className="lg:col-span-7 space-y-1">
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-amber-400 shrink-0" />
            <span>CBA Article 51 Arbitration Ruling: Official Publication Banned &mdash; Media Leaks Persist</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Per the league&apos;s CBA Article 51 grievance victory, the NFPG is barred from publicly releasing its annual 11-category survey grades.
            However, locker room sources leak the internal scorecard to national insiders every offseason. Your grades directly impact player contract
            extension demands and weekly fatigue recovery.
          </p>
        </div>

        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded p-2.5 flex flex-col justify-center">
          <div className="text-[10px] font-mono uppercase text-slate-400">
            Live Contract Extension &amp; Free Agency Impact
          </div>
          <div
            className={`text-xs font-mono font-bold mt-0.5 ${
              report.isEliteOwner
                ? 'text-emerald-400'
                : report.isCheapOwner
                ? 'text-rose-400'
                : 'text-sky-300'
            }`}
          >
            {report.aavModifierLabel}
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-1">
            Active Player Perks Burn: <span className="text-white">{fmtM2(report.annualPerksCostM)}/yr</span> ({fmtM2(report.weeklyPerksCostM)}/wk · Manage in Finances)
          </div>
        </div>
      </div>

      {/* 11-Category Weighted Survey Table */}
      <div className="overflow-x-auto border border-slate-800 rounded">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950 text-[10px] font-mono uppercase text-slate-400 border-b border-slate-800">
              <th className="py-2 px-3">NFPG Survey Category</th>
              <th className="py-2 px-3">Survey Weight</th>
              <th className="py-2 px-3">Raw Score</th>
              <th className="py-2 px-3">Leaked Grade</th>
              <th className="py-2 px-3">Primary Operational Driver</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-xs">
            {report.categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-slate-900/50">
                <td className="py-2 px-3 font-semibold text-white">{cat.name}</td>
                <td className="py-2 px-3 font-mono text-slate-300">{cat.weightPct}%</td>
                <td className="py-2 px-3 font-mono text-slate-300">{cat.score}/100</td>
                <td className={`py-2 px-3 font-mono font-bold text-sm ${gradeColor(cat.grade)}`}>
                  {cat.grade}
                </td>
                <td className="py-2 px-3 text-[11px] text-slate-400">{cat.driverNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Active NFPG Arbitrator Grievance Engine */}
      <div className="bg-slate-950/80 border border-slate-800 rounded p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              Active NFPG Arbitrator Grievance Docket ({pendingGrievances.length} Pending &middot; {resolvedGrievances.length} Closed)
            </span>
          </div>
          {state.practiceXpPenaltyWeeks > 0 && (
            <span className="text-[11px] font-mono text-rose-400">
              OTA / Excessive Fine Ruling Penalty Active: -35% Weekly Practice XP ({state.practiceXpPenaltyWeeks} wks left)
            </span>
          )}
        </div>

        {pendingGrievances.length === 0 ? (
          <div className="text-xs text-slate-400">
            No pending NFPG union grievances on the docket. Cutting an injured player, forcing a red-flagged player in the Sunday Medical Tent who gets
            hurt, or over-fining divas will trigger neutral arbitrator hearings here.
          </div>
        ) : (
          <div className="space-y-2">
            {pendingGrievances.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded bg-rose-950/30 border border-rose-600/50 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 max-w-2xl">
                  <div className="text-xs font-bold text-rose-200">
                    [{g.type === 'INJURY_CUT' ? 'CBA Art. 44 Injury Protection Grievance' : g.type === 'MEDICAL_TENT_MALPRACTICE' ? 'Medical Tent Workload Grievance' : 'Excessive Fine / OTA Contact Grievance'}]{' '}
                    {g.playerName} &middot; Claim: <span className="font-mono text-white">{fmtM2(g.claimAmountM)}</span>
                  </div>
                  <p className="text-[11px] text-slate-300">{g.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSettleGrievance(g.id, 'SETTLE')}
                    className="px-3 py-1.5 rounded bg-amber-600/25 hover:bg-amber-600/35 text-amber-200 border border-amber-500/40 text-xs font-mono cursor-pointer"
                  >
                    Settle Claim ({fmtM2(g.claimAmountM * 0.65)})
                  </button>
                  <button
                    onClick={() => onSettleGrievance(g.id, 'ARBITRATE')}
                    className="px-3 py-1.5 rounded bg-rose-600/25 hover:bg-rose-600/35 text-rose-200 border border-rose-500/40 text-xs font-mono cursor-pointer"
                  >
                    Fight in Arbitration (Full {fmtM2(g.claimAmountM)} Risk)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {resolvedGrievances.length > 0 && (
          <div className="pt-2 border-t border-slate-800/80 space-y-1">
            <div className="text-[10px] font-mono uppercase text-slate-500">Recent Arbitration Rulings</div>
            {resolvedGrievances.slice(0, 3).map((g) => (
              <div key={g.id} className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>
                  Wk {g.week} &middot; {g.playerName}: {g.rulingNote}
                </span>
                <span className="text-slate-300 font-bold">{g.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
