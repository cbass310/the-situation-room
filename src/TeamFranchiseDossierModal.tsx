import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Trophy,
  Users,
  Briefcase,
  Building2,
  ArrowLeftRight,
  Award,
  Shield,
  ChevronRight,
} from 'lucide-react';
import { FranchiseOwner, LeagueState, Player, RpgNpcTarget, StaffMember } from './types';
import {
  calcPlayerCapHit,
  evaluate32TeamMogulValuationAndPowerRankings,
  formatDivisionLabel,
  getLeagueBranding,
  getPlayerPlaystyleArchetype,
  getTeamPostureBadgeMeta,
  resolveTeamRecordWithTies,
} from './engine';
import { computeTeam11PositionLeagueRankings } from './executiveDossier64Engine';
import { resolveTeamRetiredJerseys } from './FranchiseAndLeagueHistoryPanel';
import { TeamCrestSVG } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

export type TeamDossierTabId = 'HISTORY' | 'ROSTER' | 'STAFF' | 'CAP_TRADE';

interface TeamFranchiseDossierModalProps {
  state: LeagueState;
  teamIdOrName: string;
  onClose: () => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onOpenTradeDeskForTeam: (teamId: string) => void;
  onNavigateStaffPoach?: () => void;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function resolveOwnerFromIdOrName(
  owners: FranchiseOwner[],
  teamIdOrName: string
): FranchiseOwner | null {
  const needle = (teamIdOrName || '').trim().toLowerCase();
  if (!needle) return null;
  return (
    owners.find((o) => o.id.toLowerCase() === needle) ||
    owners.find((o) => o.abbr.toLowerCase() === needle) ||
    owners.find((o) => `${o.city} ${o.name}`.toLowerCase() === needle) ||
    owners.find((o) => o.name.toLowerCase() === needle) ||
    owners.find((o) => `${o.city} ${o.name}`.toLowerCase().includes(needle)) ||
    null
  );
}

export const TeamFranchiseDossierModal: React.FC<TeamFranchiseDossierModalProps> = ({
  state,
  teamIdOrName,
  onClose,
  onOpenRpgModal,
  onOpenTradeDeskForTeam,
  onNavigateStaffPoach,
}) => {
  const [activeTab, setActiveTab] = useState<TeamDossierTabId>('HISTORY');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    setActiveTab('HISTORY');
  }, [teamIdOrName]);

  const team = useMemo(
    () => resolveOwnerFromIdOrName(state.owners || [], teamIdOrName),
    [state.owners, teamIdOrName]
  );

  const branding = useMemo(() => getLeagueBranding(state), [state]);

  const modalData = useMemo(() => {
    if (!team) return null;
    const isUser = team.id === state.userTeamId;
    const org = state.allTeamsLeagueRosters?.[team.id];
    const teamRoster: Player[] = isUser
      ? state.roster || []
      : org?.roster && org.roster.length > 0
      ? org.roster
      : team.rivalRoster || [];
    const teamStaff: StaffMember[] = isUser ? state.staff || [] : org?.staff || [];
    const teamCSuite = isUser ? state.cSuite : org?.cSuite;
    const teamStadium = isUser ? state.stadium : org?.stadium;
    const teamPicks: { year: number; round: number }[] = isUser
      ? state.draftPicks || []
      : (team.rivalPicks || []).map((pk: { year: number; round: number }) => ({
          year: pk.year,
          round: pk.round,
        }));

    const rec = resolveTeamRecordWithTies(team, state);
    const divPeers = (state.owners || [])
      .filter((o) => o.div === team.div)
      .map((o) => ({ owner: o, rec: resolveTeamRecordWithTies(o, state) }))
      .sort(
        (a, b) =>
          b.rec.pctNum - a.rec.pctNum ||
          b.rec.wins - a.rec.wins ||
          b.owner.pf - b.owner.pa - (a.owner.pf - a.owner.pa)
      );
    const divRank = Math.max(1, divPeers.findIndex((p) => p.owner.id === team.id) + 1);

    const mogulRows = evaluate32TeamMogulValuationAndPowerRankings(state);
    const mogulRow = mogulRows.find((r) => r.teamId === team.id);
    const posRankings = computeTeam11PositionLeagueRankings(state, team.id);

    const gm =
      teamStaff.find((s) => s.id === 'gm' || /General Manager/i.test(s.role || '')) || null;
    const hc =
      teamStaff.find((s) => s.id === 'hc' || /Head Coach/i.test(s.role || '') || s.bearsTier === 1) ||
      null;
    const oc =
      teamStaff.find((s) => s.id === 'oc' || /Offensive Coordinator/i.test(s.role || '')) || null;
    const dc =
      teamStaff.find((s) => s.id === 'dc' || /Defensive Coordinator/i.test(s.role || '')) || null;
    const stc =
      teamStaff.find((s) => s.id === 'stc' || /Special Teams/i.test(s.role || '')) || null;

    const ringOfHonor = resolveTeamRetiredJerseys(
      isUser ? state.retiredJerseys : undefined,
      team.abbr,
      team.name
    ).slice(0, 3);

    // Build Year-by-Year Franchise Historical Ledger
    const historyRows: {
      year: number;
      wins: number;
      losses: number;
      ties: number;
      playoffResult: string;
      teamMvp: string;
      pf: number;
      pa: number;
      coachAndGm: string;
      valuationB: number;
      isChampion: boolean;
      isConfChamp: boolean;
    }[] = [];

    const existingHistory = state.franchiseHistory || [];
    const seenYears = new Set<number>();

    if (isUser) {
      existingHistory.forEach((h) => {
        seenYears.add(h.year);
        const recParts = String(h.record || '').split('-').map((n) => parseInt(n, 10));
        const hTies = recParts.length >= 3 && Number.isFinite(recParts[2]) ? recParts[2] : 0;
        const isChamp = Boolean(
          /Champion/i.test(h.playoffResult || '') ||
            (h.superBowlChamp &&
              h.superBowlChamp.toLowerCase().includes(team.name.toLowerCase()))
        );
        const isConf = isChamp || /Gridiron Bowl|Conference Champ/i.test(h.playoffResult || '');
        historyRows.push({
          year: h.year,
          wins: h.wins || 0,
          losses: h.losses || 0,
          ties: hTies,
          playoffResult: h.playoffResult || 'Regular Season',
          teamMvp:
            h.mvp ||
            (teamRoster[0] ? `${teamRoster[0].pos} ${teamRoster[0].name}` : 'Franchise Leader'),
          pf: h.pointsFor || team.pf || 380,
          pa: h.pointsAgainst || team.pa || 340,
          coachAndGm: `${hc?.name || 'Head Coach'} / ${gm?.name || 'GM'}`,
          valuationB: h.enterpriseValueB || mogulRow?.enterpriseValuationB || 5.2,
          isChampion: isChamp,
          isConfChamp: isConf,
        });
      });
    } else {
      // Check past league history records for any championship / runner-up appearances by this franchise
      const fullTeamLabel = `${team.city} ${team.name}`.toLowerCase();
      existingHistory.forEach((h) => {
        if (seenYears.has(h.year)) return;
        seenYears.add(h.year);
        const seed = hashSeed(`${team.id}_${h.year}`);
        const wonIt =
          Boolean(h.superBowlChamp) &&
          (h.superBowlChamp.toLowerCase().includes(team.name.toLowerCase()) ||
            h.superBowlChamp.toLowerCase() === fullTeamLabel);
        const w = wonIt ? 13 + (seed % 3) : 5 + (seed % 9);
        const tCount = seed % 13 === 0 ? 1 : 0;
        const l = Math.max(0, 17 - w - tCount);
        const pf = 310 + w * 14 + (seed % 45);
        const pa = 430 - w * 10 + ((seed >> 3) % 45);
        const topPlayer = teamRoster[seed % Math.max(1, Math.min(6, teamRoster.length))];
        historyRows.push({
          year: h.year,
          wins: w,
          losses: l,
          ties: tCount,
          playoffResult: wonIt
            ? '🏆 Gridiron Bowl Champions'
            : w >= 12
            ? 'Conference Championship'
            : w >= 10
            ? 'Divisional Round'
            : w >= 9
            ? 'Wild Card Round'
            : 'Missed Playoffs',
          teamMvp: topPlayer ? `${topPlayer.pos} ${topPlayer.name}` : ringOfHonor[0]?.playerName || 'Team Captain',
          pf,
          pa,
          coachAndGm: `${hc?.name || 'Head Coach'} / ${gm?.name || 'GM'}`,
          valuationB: Number(
            Math.max(
              3.2,
              (mogulRow?.enterpriseValuationB || 5.0) - (state.seasonYear - h.year) * 0.14
            ).toFixed(2)
          ),
          isChampion: wonIt,
          isConfChamp: wonIt || w >= 13,
        });
      });
    }

    // Add baseline pre-2026 franchise archive seasons so every club has rich multi-year history on Day 1
    const baselineStart = Math.max(2020, state.seasonYear - 6);
    for (let yr = state.seasonYear - 1; yr >= baselineStart; yr--) {
      if (seenYears.has(yr)) continue;
      seenYears.add(yr);
      const seed = hashSeed(`${team.id}_hist_${yr}`);
      const w = 5 + (seed % 10);
      const tCount = seed % 11 === 0 ? 1 : 0;
      const l = Math.max(0, 17 - w - tCount);
      const pf = 305 + w * 15 + (seed % 40);
      const pa = 425 - w * 11 + ((seed >> 2) % 40);
      const isChamp = w >= 14 && seed % 3 === 0;
      const isConf = isChamp || (w >= 13 && seed % 2 === 0);
      const topPl = teamRoster[seed % Math.max(1, Math.min(5, teamRoster.length))];
      historyRows.push({
        year: yr,
        wins: w,
        losses: l,
        ties: tCount,
        playoffResult: isChamp
          ? '🏆 Gridiron Bowl Champions'
          : isConf
          ? 'Conference Finalist'
          : w >= 11
          ? 'Divisional Round'
          : w >= 9
          ? 'Wild Card Round'
          : 'Regular Season',
        teamMvp: topPl ? `${topPl.pos} ${topPl.name}` : ringOfHonor[0]?.playerName || 'Team Leader',
        pf,
        pa,
        coachAndGm: `${hc?.name || 'Head Coach'} / ${gm?.name || 'GM'}`,
        valuationB: Number(
          Math.max(
            3.1,
            (mogulRow?.enterpriseValuationB || 5.0) - (state.seasonYear - yr) * 0.16
          ).toFixed(2)
        ),
        isChampion: isChamp,
        isConfChamp: isConf,
      });
    }

    // Current season row at the top
    if (!seenYears.has(state.seasonYear)) {
      const topCurrent = [...teamRoster].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];
      historyRows.push({
        year: state.seasonYear,
        wins: rec.wins,
        losses: rec.losses,
        ties: rec.ties,
        playoffResult:
          state.phase === 'Offseason'
            ? divRank === 1
              ? 'Division Winner'
              : 'Season Complete'
            : `${state.phase} · Week ${state.week}`,
        teamMvp: topCurrent ? `${topCurrent.pos} ${topCurrent.name} (${topCurrent.ovr} OVR)` : 'Active Roster',
        pf: team.pf || 0,
        pa: team.pa || 0,
        coachAndGm: `${hc?.name || 'Head Coach'} / ${gm?.name || 'GM'}`,
        valuationB: mogulRow?.enterpriseValuationB || state.franchiseValuationB || 5.4,
        isChampion: false,
        isConfChamp: false,
      });
    }

    historyRows.sort((a, b) => b.year - a.year);

    const histTitles = historyRows.filter((r) => r.isChampion).length;
    const baseLegacyTitles = hashSeed(`${team.id}_legacy_titles`) % 4;
    const allTimeTitles = Math.max(histTitles, isUser ? histTitles : histTitles + baseLegacyTitles);
    const allTimeConfTitles = Math.max(
      allTimeTitles,
      historyRows.filter((r) => r.isConfChamp).length + (baseLegacyTitles > 0 ? 1 : 0)
    );
    const totalW = historyRows.reduce((s, r) => s + r.wins, 0);
    const totalL = historyRows.reduce((s, r) => s + r.losses, 0);
    const totalT = historyRows.reduce((s, r) => s + r.ties, 0);
    const allTimePct =
      totalW + totalL + totalT > 0
        ? ((totalW + 0.5 * totalT) / (totalW + totalL + totalT)).toFixed(3).replace(/^0/, '')
        : '.500';

    const capUsedM = Number(
      teamRoster.reduce((sum, p) => sum + calcPlayerCapHit(p), 0).toFixed(2)
    );
    const salaryCapM = state.salaryCapM || state.salaryCap || 288;
    const capSpaceM = Number(
      (isUser ? state.capSpaceM ?? salaryCapM - capUsedM : mogulRow?.capSpaceM ?? salaryCapM - capUsedM).toFixed(2)
    );

    const postureMeta = getTeamPostureBadgeMeta(team.franchiseStatusPosture || 'PLAYOFF_BUBBLE');

    return {
      isUser,
      teamRoster,
      teamStaff,
      teamCSuite,
      teamStadium,
      teamPicks,
      rec,
      divRank,
      mogulRow,
      posRankings,
      gm,
      hc,
      oc,
      dc,
      stc,
      ringOfHonor,
      historyRows,
      allTimeTitles,
      allTimeConfTitles,
      totalW,
      totalL,
      totalT,
      allTimePct,
      capUsedM,
      salaryCapM,
      capSpaceM,
      postureMeta,
    };
  }, [team, state]);

  if (!team || !modalData) return null;

  const {
    isUser,
    teamRoster,
    teamStaff,
    teamCSuite,
    teamStadium,
    teamPicks,
    rec,
    divRank,
    mogulRow,
    posRankings,
    gm,
    hc,
    oc,
    dc,
    stc,
    ringOfHonor,
    historyRows,
    allTimeTitles,
    allTimeConfTitles,
    totalW,
    totalL,
    totalT,
    allTimePct,
    capUsedM,
    salaryCapM,
    capSpaceM,
    postureMeta,
  } = modalData;

  const teamAccent = team.color || '#10b981';

  const handleOpenPlayer = (player: Player) => {
    onClose();
    onOpenRpgModal({
      entityType: isUser ? 'PLAYER' : 'RIVAL_PLAYER',
      entityId: player.id,
      contextPayload: { rivalTeamId: team.id },
    });
  };

  const handleOpenStaff = (staffMember: StaffMember | null, fallbackId: string) => {
    onClose();
    onOpenRpgModal({
      entityType: isUser ? 'STAFF' : 'RIVAL_STAFF',
      entityId: staffMember?.id || fallbackId,
      contextPayload: { rivalTeamId: team.id, rivalTeamName: `${team.city} ${team.name}` },
    });
  };

  return (
    <ModalPortal
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div
        data-testid="team-franchise-dossier-modal"
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0d1424] border border-slate-700/80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="shrink-0 p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-[#0b101b] via-[#111827] to-[#0b101b]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                data-testid="team-dossier-header-shield"
                className="shrink-0 flex items-center justify-center rounded-xl bg-[#070b14] border border-slate-700/80 p-1 shadow-lg"
              >
                <TeamCrestSVG team={team} size={54} className="shrink-0" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                  <span>{formatDivisionLabel(team.div, branding)}</span>
                  <span>·</span>
                  <span>#{divRank} in Division</span>
                  <span>·</span>
                  <span className="text-emerald-400 font-bold">{postureMeta.shortLabel}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5 truncate">
                  {team.city} {team.name}
                  {isUser && <span className="ml-2 text-sm font-mono text-emerald-400">(Your Franchise)</span>}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-300 mt-1 tabular-nums">
                  <span>
                    Record: <strong className="text-white">{rec.recordLabel}</strong> ({rec.pctLabel})
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    OVR <strong className="text-emerald-400">{team.ovr}</strong> (OFF {team.off} / DEF {team.def})
                  </span>
                  <span className="text-slate-600">·</span>
                  <span>
                    Owner: <strong className="text-slate-100">{team.ownerName}</strong> ({team.archetype})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono mt-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenStaff(gm, 'gm')}
                    className="text-cyan-300 hover:text-cyan-200 hover:underline cursor-pointer"
                  >
                    GM: {gm?.name || 'General Manager'} ({gm?.rating || 82})
                  </button>
                  <span className="text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => handleOpenStaff(hc, 'hc')}
                    className="text-amber-300 hover:text-amber-200 hover:underline cursor-pointer"
                  >
                    HC: {hc?.name || 'Head Coach'} ({hc?.rating || 83})
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="team-dossier-close-btn"
              onClick={onClose}
              aria-label="Close Franchise Dossier"
              className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 4-Tab Bar */}
          <div
            className="mt-4 flex flex-wrap gap-1.5 bg-[#060911] p-1 rounded-xl border border-slate-800"
            role="tablist"
          >
            {(
              [
                { id: 'HISTORY', testId: 'team-dossier-tab-history', label: 'History & Champions', icon: <Trophy className="w-3.5 h-3.5" /> },
                { id: 'ROSTER', testId: 'team-dossier-tab-roster', label: 'Key Starters & 11-Pos Ranks', icon: <Users className="w-3.5 h-3.5" /> },
                { id: 'STAFF', testId: 'team-dossier-tab-staff', label: 'Front Office & Coaching', icon: <Briefcase className="w-3.5 h-3.5" /> },
                { id: 'CAP_TRADE', testId: 'team-dossier-tab-cap', label: 'Cap, Stadium & Trade Desk', icon: <Building2 className="w-3.5 h-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                data-testid={t.testId}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {activeTab === 'HISTORY' && (
            <div data-testid="team-dossier-panel-history" className="space-y-4">
              {/* All-Time Franchise Trophy & Valuation KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Gridiron Bowl Titles</div>
                  <div className="text-xl font-black text-amber-300 mt-0.5">{allTimeTitles}</div>
                </div>
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Conference Titles</div>
                  <div className="text-xl font-black text-sky-300 mt-0.5">{allTimeConfTitles}</div>
                </div>
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Logged Record / Win %</div>
                  <div className="text-xl font-black text-white mt-0.5">
                    {totalW}-{totalL}-{totalT} <span className="text-sm text-emerald-400">({allTimePct})</span>
                  </div>
                </div>
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400">Enterprise Valuation</div>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">
                    ${(mogulRow?.enterpriseValuationB || state.franchiseValuationB || 5.4).toFixed(2)}B
                  </div>
                </div>
              </div>

              {/* 3 Franchise Ring of Honor Legends */}
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-300">
                  <Award className="w-4 h-4" />
                  <span>Franchise Ring of Honor Legends ({team.city} {team.name})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {ringOfHonor.map((leg) => (
                    <div
                      key={leg.id}
                      className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 flex items-center gap-2.5"
                    >
                      <div className="relative shrink-0 flex items-center gap-1.5">
                        <TeamCrestSVG team={team} size={28} className="shrink-0" />
                        <span
                          className="px-1.5 py-0.5 rounded font-mono font-black text-xs text-white border border-white/15"
                          style={{ backgroundColor: teamAccent }}
                        >
                          #{leg.jerseyNumber}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{leg.playerName}</div>
                        <div className="text-[11px] font-mono text-slate-400 truncate">
                          {leg.pos} · {leg.yearsPlayed}
                        </div>
                        <div className="text-[10px] text-amber-300/90 truncate">{leg.careerHighlight}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Year-by-Year Franchise Historical Ledger */}
              <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#0b101b] border-b border-slate-800 text-xs font-mono font-bold text-emerald-400">
                  Year-by-Year Franchise Historical Ledger ({historyRows.length} Seasons)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead className="bg-[#0b101b]/70 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-2.5">YEAR</th>
                        <th className="p-2.5">W-L-T</th>
                        <th className="p-2.5">PLAYOFF RESULT</th>
                        <th className="p-2.5">TEAM MVP</th>
                        <th className="p-2.5 text-right">PF / PA</th>
                        <th className="p-2.5">HC / GM</th>
                        <th className="p-2.5 text-right">VALUATION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {historyRows.map((row) => (
                        <tr
                          key={row.year}
                          className={row.isChampion ? 'bg-amber-500/10' : 'hover:bg-slate-800/30'}
                        >
                          <td className="p-2.5 font-bold text-white">{row.year}</td>
                          <td className="p-2.5 font-bold text-emerald-300 whitespace-nowrap">
                            {row.wins}-{row.losses}-{row.ties}
                          </td>
                          <td className="p-2.5 font-sans text-slate-200 whitespace-nowrap">
                            {row.playoffResult}
                          </td>
                          <td className="p-2.5 font-sans text-slate-300 whitespace-nowrap">
                            {row.teamMvp}
                          </td>
                          <td className="p-2.5 text-right text-slate-300 whitespace-nowrap">
                            {row.pf} / {row.pa}
                          </td>
                          <td className="p-2.5 font-sans text-slate-400 whitespace-nowrap">
                            {row.coachAndGm}
                          </td>
                          <td className="p-2.5 text-right text-emerald-400 font-bold whitespace-nowrap">
                            ${row.valuationB.toFixed(2)}B
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ROSTER' && (
            <div data-testid="team-dossier-panel-roster" className="space-y-3">
              <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#0b101b] border-b border-slate-800 flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-emerald-400">
                    Key Starters &amp; 11-Position League Unit Ranks (1st–32nd)
                  </span>
                  <span className="text-slate-400">Click any player to inspect full dossier</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono tabular-nums">
                    <thead className="bg-[#0b101b]/70 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-2.5">POS</th>
                        <th className="p-2.5">UNIT RANK</th>
                        <th className="p-2.5">KEY STARTER</th>
                        <th className="p-2.5 text-right">OVR</th>
                        <th className="p-2.5 text-right">AGE</th>
                        <th className="p-2.5">PLAYSTYLE ARCHETYPE</th>
                        <th className="p-2.5 text-right">CAP HIT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {posRankings.map((row) => {
                        const starter = teamRoster.find((p) => p.id === row.starterId) || null;
                        const rankColor =
                          row.leagueRank <= 8
                            ? 'text-emerald-400'
                            : row.leagueRank <= 16
                            ? 'text-cyan-300'
                            : row.leagueRank <= 24
                            ? 'text-amber-300'
                            : 'text-rose-400';
                        return (
                          <tr key={row.posKey} className="hover:bg-slate-800/40">
                            <td className="p-2.5 font-bold text-white">{row.displayLabel}</td>
                            <td className={`p-2.5 font-bold ${rankColor}`}>
                              {row.rankOrdinal} / 32
                            </td>
                            <td className="p-2.5 font-sans font-semibold text-white">
                              {starter ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPlayer(starter)}
                                  className="hover:text-emerald-300 hover:underline cursor-pointer text-left"
                                >
                                  {starter.name}
                                </button>
                              ) : (
                                <span className="text-slate-400">{row.starterName}</span>
                              )}
                            </td>
                            <td className="p-2.5 text-right font-bold text-emerald-300">
                              {starter?.ovr || row.starterOvr}
                            </td>
                            <td className="p-2.5 text-right text-slate-300">
                              {starter?.age ?? '—'}
                            </td>
                            <td className="p-2.5 font-sans text-slate-300">
                              {starter ? getPlayerPlaystyleArchetype(starter) : 'Standard Starter'}
                            </td>
                            <td className="p-2.5 text-right text-amber-300">
                              {starter ? `$${calcPlayerCapHit(starter).toFixed(2)}M` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'STAFF' && (
            <div data-testid="team-dossier-panel-staff" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-amber-300">
                    C-Suite &amp; Front Office Leadership
                  </div>
                  <div className="divide-y divide-slate-800/70 text-xs font-mono">
                    {[
                      {
                        role: 'Managing Owner',
                        name: team.ownerName,
                        meta: team.archetype,
                        onClick: () => {
                          onClose();
                          onOpenRpgModal({ entityType: 'RIVAL_OWNER', entityId: team.id });
                        },
                      },
                      {
                        role: 'Team President',
                        name: teamCSuite?.president?.name || `${team.city} Team President`,
                        meta: `Rating ${
                          teamCSuite?.president
                            ? Math.round(
                                (teamCSuite.president.corporatePartnerships +
                                  teamCSuite.president.civicLobbying +
                                  teamCSuite.president.venueOperations) /
                                  3
                              )
                            : 82
                        }`,
                        onClick: () => handleOpenStaff(null, 'president'),
                      },
                      {
                        role: 'Chief Executive Officer',
                        name: teamCSuite?.ceo?.name || `${team.city} CEO`,
                        meta: `Rating ${
                          teamCSuite?.ceo
                            ? Math.round(
                                (teamCSuite.ceo.capitalMarketsRating +
                                  teamCSuite.ceo.boardroomInfluence +
                                  teamCSuite.ceo.escrowDiscipline) /
                                  3
                              )
                            : 83
                        }`,
                        onClick: () => handleOpenStaff(null, 'ceo'),
                      },
                      {
                        role: 'General Manager',
                        name: gm?.name || 'General Manager',
                        meta: `OVR ${gm?.rating || 82} · ${gm?.specialtyTag || gm?.ambition || 'Balanced Roster Build'}`,
                        onClick: () => handleOpenStaff(gm, 'gm'),
                      },
                    ].map((exec) => (
                      <div key={exec.role} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-slate-400">{exec.role}</div>
                          <button
                            type="button"
                            onClick={exec.onClick}
                            className="font-sans font-bold text-white hover:text-emerald-300 hover:underline cursor-pointer"
                          >
                            {exec.name}
                          </button>
                        </div>
                        <span className="text-slate-300 text-right">{exec.meta}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-cyan-300">
                      Coaching Staff &amp; Scheme Profile
                    </span>
                    {!isUser && onNavigateStaffPoach && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateStaffPoach();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 text-[11px] font-mono font-bold cursor-pointer transition"
                      >
                        Poach / Interview Staff
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-800/70 text-xs font-mono">
                    {[
                      { label: 'Head Coach', member: hc, fallbackId: 'hc' },
                      { label: 'Offensive Coordinator', member: oc, fallbackId: 'oc' },
                      { label: 'Defensive Coordinator', member: dc, fallbackId: 'dc' },
                      { label: 'Special Teams Coord.', member: stc, fallbackId: 'stc' },
                    ].map((slot) => (
                      <div key={slot.label} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-slate-400">{slot.label}</div>
                          <button
                            type="button"
                            onClick={() => handleOpenStaff(slot.member, slot.fallbackId)}
                            className="font-sans font-bold text-white hover:text-emerald-300 hover:underline cursor-pointer"
                          >
                            {slot.member?.name || `Active ${slot.label}`}
                          </button>
                        </div>
                        <div className="text-right">
                          <div className="text-emerald-300 font-bold">
                            {slot.member?.rating || 80} OVR
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {slot.member?.specialtyTag || slot.member?.ambition || 'Pro-Style Scheme'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'CAP_TRADE' && (
            <div data-testid="team-dossier-panel-cap" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Stadium Venue Card */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-2.5 font-mono text-xs tabular-nums">
                  <div className="flex items-center gap-2 font-bold text-emerald-400">
                    <Shield className="w-4 h-4" />
                    <span>Home Stadium &amp; Venue Profile</span>
                  </div>
                  <div className="divide-y divide-slate-800/70">
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-slate-400">Venue Name</span>
                      <span className="font-sans font-bold text-white text-right">
                        {teamStadium?.name || `${team.city} Memorial Stadium`}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-slate-400">Total Capacity</span>
                      <span className="text-white font-bold">
                        {(
                          (teamStadium?.lowerCap || 46000) +
                          (teamStadium?.clubCap || 16000) +
                          (teamStadium?.suiteCap || 4500)
                        ).toLocaleString()}{' '}
                        Seats
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-slate-400">Roof Configuration</span>
                      <span className="text-sky-300 font-bold">
                        {teamStadium?.roofType || 'Open-Air'}
                      </span>
                    </div>
                    <div className="py-2 flex justify-between gap-2">
                      <span className="text-slate-400">Structural Condition</span>
                      <span className="text-emerald-400 font-bold">
                        {Math.round(teamStadium?.condition ?? 82)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cap Space & Draft Picks War Chest */}
                <div className="bg-[#111827] border border-slate-800 rounded-xl p-4 space-y-3 font-mono text-xs tabular-nums">
                  <div className="font-bold text-amber-300">Salary Cap &amp; Draft Picks War Chest</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-2.5">
                      <div className="text-[10px] text-slate-400">Active Cap Used</div>
                      <div className="text-base font-bold text-white mt-0.5">
                        ${capUsedM.toFixed(1)}M / ${salaryCapM.toFixed(0)}M
                      </div>
                    </div>
                    <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-2.5">
                      <div className="text-[10px] text-slate-400">Available Cap Space</div>
                      <div
                        className={`text-base font-bold mt-0.5 ${
                          capSpaceM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {capSpaceM >= 0 ? `+$${capSpaceM.toFixed(1)}M` : `-$${Math.abs(capSpaceM).toFixed(1)}M`}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 mb-1.5">
                      Upcoming Draft Picks ({teamPicks.length || 7} Scheduled)
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                      {(teamPicks.length > 0
                        ? teamPicks.slice(0, 8).map((pk: { year: number; round: number }) => `${pk.year} Rd ${pk.round}`)
                        : [1, 2, 3, 4, 5, 6, 7].map((rd: number) => `${state.seasonYear + 1} Rd ${rd}`)
                      ).map((label: string, idx: number) => (
                        <span
                          key={`${label}_${idx}`}
                          className="px-2 py-0.5 rounded bg-[#0b101b] border border-slate-800"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {!isUser && (
                <div className="bg-[#111827] border border-emerald-500/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">
                      Ready to Negotiate a Player or Draft Pick Deal with {team.city} {team.name}?
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Jump directly to the Trade Machine with {team.city} {team.name} pre-selected as your trade partner.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="team-dossier-propose-trade-btn"
                    onClick={() => {
                      onClose();
                      onOpenTradeDeskForTeam(team.id);
                    }}
                    className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs flex items-center gap-2 cursor-pointer transition whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                    <span>Propose Trade With {team.name} in Trade Machine</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};
