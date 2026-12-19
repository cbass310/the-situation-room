import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  MessageSquare,
  Scissors,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AllUnion25PositionSelection,
  BlackMondayCapCasualtyRecord,
  BlackMondayExecutiveVerdictAction,
  BlackMondayFiringRecord,
  ExecutiveReportCardGrade,
  ExecutiveSeatReportCard,
  LeagueState,
  LeagueTransactionRecord,
  RpgNpcTarget,
  SeasonFinaleTeamLeaderCard,
} from './types';
import {
  buildBlackMondayTurnoverWire,
  buildEndOfSeasonAwardsCeremony,
  buildSeasonFinaleFranchiseDossier,
  deduplicateBlackMondayWire,
  ensureAutonomous32TeamTransactionsLedger,
  fmtM2,
  formatRecordWLT,
  getCoachOvrTierChip,
} from './engine';
import { SceneArtBanner } from './SceneArtBanner';
import { TeamCrestSVG } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

// ============================================================================
// 1. END-OF-SEASON AWARDS GALA & 25-POSITION 1ST/2ND-TEAM ALL-UNION SHOWCASE
// ============================================================================

export interface EndOfSeasonAwardsGalaPanelProps {
  state: LeagueState;
  onConferAwardsAndBreakthroughs: () => void;
  compact?: boolean;
  displayYear?: number;
}

export const EndOfSeasonAwardsGalaPanel: React.FC<EndOfSeasonAwardsGalaPanelProps> = ({
  state,
  onConferAwardsAndBreakthroughs,
  compact = false,
  displayYear,
}) => {
  const [selectedTeamGrid, setSelectedTeamGrid] = useState<
    'ALL_UNION_BOTH' | 'FIRST_ALL_UNION' | 'SECOND_ALL_UNION' | 'ALL_AGC' | 'ALL_NGC'
  >('ALL_UNION_BOTH');
  const [trophyFilter, setTrophyFilter] = useState<
    'ALL' | 'INDIVIDUAL' | 'CONFERENCE' | 'ROOKIE' | 'LEADERSHIP' | 'TRENCH_UNIT'
  >('ALL');

  const awards = useMemo(() => {
    const existing = state.endOfSeasonAwards;
    const hasStaleZeroRecord = Boolean(
      existing?.majorTrophies?.some(
        (t) =>
          /\b0-0\s+(Record|Finish)/i.test(t.winner?.statLine || '') ||
          (t.runnersUp || []).some((r) => /\b0-0\s+(Record|Finish)/i.test(r.statLine || ''))
      )
    );
    if (
      existing &&
      !hasStaleZeroRecord &&
      existing.majorTrophies.length >= 14 &&
      existing.firstTeamAllUnion.length >= 25 &&
      existing.secondTeamAllUnion.length >= 25
    ) {
      return existing;
    }
    return buildEndOfSeasonAwardsCeremony(state, false);
  }, [state]);

  const visibleTrophies = useMemo(() => {
    if (trophyFilter === 'ALL') return awards.majorTrophies;
    return awards.majorTrophies.filter((t) => t.category === trophyFilter);
  }, [awards.majorTrophies, trophyFilter]);

  const active25Grid: AllUnion25PositionSelection[] =
    selectedTeamGrid === 'FIRST_ALL_UNION'
      ? awards.firstTeamAllUnion
      : selectedTeamGrid === 'SECOND_ALL_UNION'
      ? awards.secondTeamAllUnion
      : selectedTeamGrid === 'ALL_AGC'
      ? awards.allAgcTeam
      : awards.allNgcTeam;

  const renderSlotCard = (sel: AllUnion25PositionSelection, tierPrefix: string) => {
    const safeSlotSlug = sel.slotKey.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return (
      <div
        key={`${tierPrefix}_${sel.slotKey}`}
        data-all-union-slot={sel.slotKey}
        data-testid={`all-union-slot-${tierPrefix}-${safeSlotSlug}`}
        className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
          sel.isUserTeam
            ? 'bg-emerald-950/40 border-emerald-400/70 ring-1 ring-amber-400/40'
            : 'bg-[#0b101b] border-[#1f2b3e]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-extrabold shrink-0 ${
              sel.side === 'OFFENSE'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                : sel.side === 'DEFENSE'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
            }`}
          >
            {sel.slotKey}
          </span>
          <div className="min-w-0">
            <div className="font-bold text-white truncate flex items-center gap-1.5">
              <span>{sel.playerName}</span>
              {sel.isUserTeam && (
                <span className="text-[9px] font-mono text-amber-300 uppercase">★ USER</span>
              )}
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate">
              {sel.statLine}
            </div>
          </div>
        </div>
        <div className="text-right font-mono shrink-0">
          <div className="font-bold text-white tabular-nums">
            {sel.teamAbbr} · {sel.ovr}
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">{sel.votes}/50 votes</div>
        </div>
      </div>
    );
  };

  const userFirstTeamCount = awards.firstTeamAllUnion.filter((s) => s.isUserTeam).length;
  const userSecondTeamCount = awards.secondTeamAllUnion.filter((s) => s.isUserTeam).length;
  const userTrophyCount = awards.majorTrophies.filter((t) => t.winner.isUserTeam).length;
  const effectiveYear = displayYear || awards.seasonYear;

  return (
    <section
      data-testid="end-of-season-awards-gala-panel"
      className="bg-[#111827] border border-slate-800/80 rounded-xl p-5 space-y-5"
    >
      {!compact && (
        <SceneArtBanner
          sceneId="honorsGala"
          heightClass="h-32 sm:h-40"
          isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
        >
          <div className="flex flex-wrap items-end justify-between gap-2 w-full">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
                NFU Honors Gala · Black-Tie Trophy Showcase
              </div>
              <div className="text-base sm:text-lg font-extrabold text-white drop-shadow">
                {effectiveYear} Trophy Showcase &amp; All-Union Selections
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-amber-500/40 text-[11px] font-mono text-amber-300 font-bold backdrop-blur-sm">
              {userTrophyCount} Trophies · {userFirstTeamCount} 1st-Team
            </span>
          </div>
        </SceneArtBanner>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1f2b3e] pb-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            <span>{effectiveYear} NFU Honors &amp; All-Union Awards</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Trophy Showcase &amp; All-Union Selections
          </h3>
          <p className="text-xs text-slate-400">
            Your Franchise: <strong className="text-amber-300">{userTrophyCount} Major Trophies</strong> ·{' '}
            <strong className="text-emerald-400">{userFirstTeamCount} 1st-Team All-Union</strong> ·{' '}
            <strong className="text-cyan-300">{userSecondTeamCount} 2nd-Team All-Union</strong>
          </p>
        </div>

        {(() => {
          const isAwardsWindowOpen =
            state.phase !== 'Regular Season' || (state.week || 1) >= 18;
          const conferDisabled = Boolean(awards.conferred || !isAwardsWindowOpen);
          return (
            <button
              type="button"
              data-testid="confer-awards-breakthroughs-btn"
              onClick={() => {
                if (!isAwardsWindowOpen || awards.conferred) return;
                onConferAwardsAndBreakthroughs();
              }}
              disabled={conferDisabled}
              title={
                !isAwardsWindowOpen
                  ? 'End-of-season awards ceremony unlocks after Week 18'
                  : undefined
              }
              className={`px-4 py-2.5 rounded-lg font-bold text-xs flex items-center gap-2 transition shrink-0 ${
                awards.conferred
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 cursor-default'
                  : !isAwardsWindowOpen
                  ? 'bg-slate-800/80 border border-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#060911] shadow-md cursor-pointer'
              }`}
            >
              {awards.conferred ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Awards Conferred · Escalators &amp; Dev Breakthroughs Applied</span>
                </>
              ) : !isAwardsWindowOpen ? (
                <>
                  <Sparkles className="w-4 h-4 text-slate-500" />
                  <span>🔒 Confer Awards &amp; Escalators (Unlocks After Week 18)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>🏆 Confer Awards, Pay CBA Escalators &amp; Trigger Dev Breakthroughs</span>
                </>
              )}
            </button>
          );
        })()}
      </div>

      {/* Breakthrough Payout Log */}
      {awards.userAwardBreakthroughLog.length > 0 && (
        <div className="bg-emerald-950/35 border border-emerald-500/40 rounded-lg p-3.5 space-y-1.5">
          <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
            Automated Award Progression, +15 HOF Legacy &amp; CBA Article 13 Escalators
          </div>
          <ul className="space-y-1 text-xs text-slate-200 font-mono">
            {awards.userAwardBreakthroughLog.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Major Trophies Filter Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Major Individual, Conference &amp; Trench Unit Trophies ({visibleTrophies.length})</span>
          </h4>
          <div className="flex flex-wrap gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e] text-[11px] font-mono">
            {(
              [
                ['ALL', 'All (14)'],
                ['INDIVIDUAL', 'Major'],
                ['CONFERENCE', 'AGC / NGC'],
                ['ROOKIE', 'Rookies'],
                ['LEADERSHIP', 'Coach & GM'],
                ['TRENCH_UNIT', 'Trench Units'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTrophyFilter(id)}
                className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                  trophyFilter === id
                    ? 'bg-amber-500 text-[#060911]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 ${
            compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
          } gap-3`}
        >
          {visibleTrophies.map((trophy) => {
            const w = trophy.winner;
            return (
              <div
                key={trophy.id}
                data-testid={`award-trophy-card-${trophy.id}`}
                className={`rounded-xl border p-3.5 space-y-2.5 transition ${
                  w.isUserTeam
                    ? 'bg-amber-950/25 border-amber-400/70 shadow-lg shadow-amber-500/10'
                    : 'bg-[#0b101b] border-[#1f2b3e]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
                      {trophy.title}
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                      <span>{w.name}</span>
                      {w.isUserTeam && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[9px] uppercase">
                          YOUR CLUB
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {w.teamAbbr} · {w.posOrRole} · {w.ovr} OVR
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-xs font-extrabold text-amber-300 tabular-nums">
                      {w.firstPlaceVotes} 1st-Pl Votes
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {w.totalVotePoints} pts
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-emerald-300 bg-[#060911] border border-[#1f2b3e] rounded px-2.5 py-1.5">
                  {w.statLine}
                </div>

                {/* 2nd & 3rd Place Ballot Breakdown */}
                <div className="space-y-1 pt-1 border-t border-[#1f2b3e]/70 text-[11px] font-mono">
                  {trophy.runnersUp.map((ru) => (
                    <div
                      key={`${trophy.id}_${ru.rank}`}
                      className="flex items-center justify-between gap-2 text-slate-400"
                    >
                      <span className={`truncate ${ru.isUserTeam ? 'text-emerald-300 font-bold' : ''}`}>
                        #{ru.rank} {ru.name} ({ru.teamAbbr} · {ru.posOrRole})
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {ru.firstPlaceVotes} 1st · {ru.totalVotePoints}p
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 25-Position 1st/2nd-Team All-Union & All-Conference Grids */}
      <div className="space-y-4 pt-2 border-t border-[#1f2b3e]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Crown className="w-4 h-4 text-emerald-400" />
            <span>25-Position All-Union &amp; Conference Selections</span>
          </h4>
          <div
            className="flex flex-wrap gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e] text-[11px] font-mono"
            role="tablist"
          >
            {(
              [
                ['ALL_UNION_BOTH', '1st & 2nd All-Union'],
                ['FIRST_ALL_UNION', '1st-Team All-Union'],
                ['SECOND_ALL_UNION', '2nd-Team All-Union'],
                ['ALL_AGC', 'All-AGC Team'],
                ['ALL_NGC', 'All-NGC Team'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selectedTeamGrid === id}
                data-testid={`all-union-grid-tab-${id}`}
                onClick={() => setSelectedTeamGrid(id)}
                className={`px-3 py-1 rounded font-bold transition cursor-pointer ${
                  selectedTeamGrid === id
                    ? 'bg-emerald-500 text-[#060911]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {selectedTeamGrid === 'ALL_UNION_BOTH' ? (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  1st-Team All-Union ({awards.firstTeamAllUnion.length} Slots)
                </h5>
                <span className="text-[11px] font-mono text-slate-400">
                  25 Positional Starters · Consensus League Ballots
                </span>
              </div>
              <div
                data-testid="all-union-25-position-grid"
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2"
              >
                {awards.firstTeamAllUnion.map((sel) => renderSlotCard(sel, 'first'))}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#1f2b3e]/80">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
                  2nd-Team All-Union ({awards.secondTeamAllUnion.length} Slots)
                </h5>
                <span className="text-[11px] font-mono text-slate-400">
                  25 Positional Runner-Up Stars
                </span>
              </div>
              <div
                data-testid="all-union-second-team-grid"
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2"
              >
                {awards.secondTeamAllUnion.map((sel) => renderSlotCard(sel, 'second'))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                {selectedTeamGrid === 'FIRST_ALL_UNION'
                  ? `1st-Team All-Union (${active25Grid.length} Slots)`
                  : selectedTeamGrid === 'SECOND_ALL_UNION'
                  ? `2nd-Team All-Union (${active25Grid.length} Slots)`
                  : selectedTeamGrid === 'ALL_AGC'
                  ? `All-AGC Conference Team (${active25Grid.length} Slots)`
                  : `All-NGC Conference Team (${active25Grid.length} Slots)`}
              </h5>
            </div>
            <div
              data-testid={
                selectedTeamGrid === 'SECOND_ALL_UNION'
                  ? 'all-union-second-team-grid'
                  : 'all-union-25-position-grid'
              }
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2"
            >
              {active25Grid.map((sel) =>
                renderSlotCard(sel, selectedTeamGrid.toLowerCase())
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

// ============================================================================
// 1B. INTERACTIVE 2-PAGE SEASON FINALE GALA & EXECUTIVE REPORT CARD MODAL
// (SYSTEM UPDATE 5.4: PAGE 1 LEAGUE HONORS & 25-POS ALL-UNION |
//  PAGE 2 FRANCHISE SEASON REVIEW, 6 TEAM LEADERS, 5-TIER MANDATE REPORT CARDS & BLACK MONDAY VERDICTS)
// ============================================================================

function getReportCardGradeBadgeStyle(grade: ExecutiveReportCardGrade): string {
  switch (grade) {
    case 'A+':
    case 'A':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60 shadow-emerald-500/10';
    case 'B+':
    case 'B':
      return 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60 shadow-cyan-500/10';
    case 'C':
      return 'bg-amber-500/20 text-amber-300 border-amber-400/60 shadow-amber-500/10';
    case 'D':
    case 'F':
    default:
      return 'bg-rose-500/20 text-rose-300 border-rose-400/60 shadow-rose-500/10';
  }
}

export const EndOfSeasonAwardsCeremonyModal: React.FC<{
  isOpen: boolean;
  state: LeagueState;
  onClose: () => void;
  onConferAwardsAndBreakthroughs: () => void;
  archivedSeasonYear?: number | null;
  readOnlyArchiveMode?: boolean;
  initialPage?: 1 | 2;
  onApplyBlackMondayVerdict?: (
    seatId: 'president' | 'ceo' | 'gm' | 'hc',
    verdict: BlackMondayExecutiveVerdictAction,
    year: number
  ) => void;
  onArchiveDossierAndClose?: (year: number) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}> = ({
  isOpen,
  state,
  onClose,
  onConferAwardsAndBreakthroughs,
  archivedSeasonYear = null,
  readOnlyArchiveMode = false,
  initialPage = 1,
  onApplyBlackMondayVerdict,
  onArchiveDossierAndClose,
  onOpenRpgModal,
}) => {
  const [activePage, setActivePage] = useState<1 | 2>(initialPage);
  const [localVerdictFeedback, setLocalVerdictFeedback] = useState<string | null>(null);

  // v7.4.6: Always align Honors Gala & Report Card to the completed season year
  // (in Offseason, state.seasonYear has already incremented to Year+1 while completed awards/history are Year)
  const targetYear =
    archivedSeasonYear ||
    state.endOfSeasonAwards?.seasonYear ||
    (state.phase === 'Offseason'
      ? Math.max(2026, (state.seasonYear || 2026) - 1)
      : state.seasonYear || 2026);

  const dossier = useMemo(() => {
    const existing = (state.franchiseHistory || []).find((h) => h.year === targetYear);
    return buildSeasonFinaleFranchiseDossier(state, targetYear, existing);
  }, [state, targetYear]);

  if (!isOpen) return null;

  const teamLeadersList: SeasonFinaleTeamLeaderCard[] = dossier.teamLeaders
    ? [
        dossier.teamLeaders.passing,
        dossier.teamLeaders.rushing,
        dossier.teamLeaders.receiving,
        dossier.teamLeaders.passRush,
        dossier.teamLeaders.tacklesBallhawk,
        dossier.teamLeaders.trenchSpecialTeams,
      ]
    : [];

  const reportCardsList: ExecutiveSeatReportCard[] = dossier.executiveReportCards
    ? [
        dossier.executiveReportCards.owner,
        dossier.executiveReportCards.president,
        dossier.executiveReportCards.ceo,
        dossier.executiveReportCards.gm,
        dossier.executiveReportCards.hc,
      ]
    : [];

  const handleOpenLeaderDossier = (leader: SeasonFinaleTeamLeaderCard) => {
    if (!onOpenRpgModal) return;
    const foundPlayer =
      state.roster.find(
        (p) =>
          p.id === leader.playerId ||
          p.name.trim().toLowerCase() === leader.playerName.trim().toLowerCase()
      ) || state.roster[0];
    onOpenRpgModal({
      entityType: 'PLAYER',
      entityId: foundPlayer ? foundPlayer.id : leader.playerId,
    });
  };

  const handleOpenExecutiveDossier = (card: ExecutiveSeatReportCard) => {
    if (!onOpenRpgModal) return;
    if (card.seatId === 'president' || card.seatId === 'ceo') {
      onOpenRpgModal({
        entityType: 'STAFF',
        entityId: card.seatId === 'president' ? 'president' : 'ceo',
      });
    } else {
      onOpenRpgModal({
        entityType: 'STAFF',
        entityId: card.seatId === 'gm' ? 'gm' : 'hc',
      });
    }
  };

  const handleVerdictClick = (
    seatId: 'president' | 'ceo' | 'gm' | 'hc',
    verdict: BlackMondayExecutiveVerdictAction,
    personName: string
  ) => {
    if (onApplyBlackMondayVerdict) {
      onApplyBlackMondayVerdict(seatId, verdict, targetYear);
    }
    const label =
      verdict === 'BONUS_EXTEND'
        ? `🏆 Awarded $1.0M Performance Bonus & +1-Yr Extension to ${personName} (+15 Rel)`
        : verdict === 'HOT_SEAT_ULTIMATUM'
        ? `⚠️ Issued Formal Hot-Seat Ultimatum to ${personName} for Next Season`
        : `🔥 Fired ${personName} on Black Monday & Opened Offseason Stage 1 Vacancy`;
    setLocalVerdictFeedback(label);
  };

  const handleArchiveAndProceed = () => {
    if (onArchiveDossierAndClose) {
      onArchiveDossierAndClose(targetYear);
    } else {
      onClose();
    }
  };

  return (
    <ModalPortal
      data-testid="awards-ceremony-modal"
      backdropClassName="bg-black/85 backdrop-blur-sm"
    >
      <div
        data-testid="season-finale-modal"
        className="w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/40 shadow-2xl"
      >
        {/* Sticky Modal Header & 2-Page Switcher */}
        <div className="shrink-0 px-4 sm:px-5 pt-4 pb-3 bg-[#0f172a] border-b border-[#1f2b3e] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                <span>
                  {readOnlyArchiveMode
                    ? `🏛️ Franchise Historical Archive Dossier · ${targetYear} Season`
                    : 'Season Finale Gala · Gridiron Bowl to Offseason Stage 1'}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px]">
                  Page {activePage} of 2
                </span>
              </div>
              <h2
                data-testid="honors-gala-modal-heading"
                className="text-lg sm:text-2xl font-bold text-white mt-0.5 truncate"
              >
                {targetYear} NFU Honors, Season Review &amp; Report Card
              </h2>
            </div>
            <button
              type="button"
              data-testid="awards-ceremony-modal-close-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#111827] hover:bg-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 2-Page Switcher Stepper Pills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-[#060911] p-1.5 rounded-xl border border-[#1f2b3e]">
            <button
              type="button"
              data-testid="finale-page-1-btn"
              onClick={() => setActivePage(1)}
              className={`px-4 py-2 rounded-lg font-mono text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                activePage === 1
                  ? 'bg-amber-500 text-[#060911] shadow-lg shadow-amber-500/20'
                  : 'bg-[#111827] text-slate-300 hover:text-white border border-[#1f2b3e]'
              }`}
            >
              <span>🏆 Trophy Showcase &amp; All-Union Selections</span>
              <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-black/20">
                14 Trophies · 50 All-Union
              </span>
            </button>

            <button
              type="button"
              data-testid="finale-page-2-btn"
              onClick={() => setActivePage(2)}
              className={`px-4 py-2 rounded-lg font-mono text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                activePage === 2
                  ? 'bg-emerald-500 text-[#060911] shadow-lg shadow-emerald-500/20'
                  : 'bg-[#111827] text-slate-300 hover:text-white border border-[#1f2b3e]'
              }`}
            >
              <span>📊 {targetYear} Report Card</span>
              <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-black/20">
                6 Leaders · 5 Grades
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          <SceneArtBanner
            sceneId="honorsGala"
            testId="honors-gala-hero-banner"
            heightClass="h-32 sm:h-40"
            isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
          >
            <div className="flex flex-wrap items-end justify-between gap-2 w-full">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
                  NFU Honors Gala &amp; Season Finale
                </div>
                <div
                  data-testid="honors-gala-banner-title"
                  className="text-base sm:text-lg font-extrabold text-white drop-shadow"
                >
                  {targetYear} NFU Honors, Season Review &amp; Report Card
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-amber-500/40 text-[11px] font-mono text-amber-300 font-bold backdrop-blur-sm">
                Page {activePage} of 2
              </span>
            </div>
          </SceneArtBanner>

        {/* PAGE 1: LEAGUE HONORS & 25-POSITION ALL-UNION */}
        {activePage === 1 && (
          <div data-testid="finale-page-1-content" className="space-y-4">
            <EndOfSeasonAwardsGalaPanel
              state={state}
              onConferAwardsAndBreakthroughs={onConferAwardsAndBreakthroughs}
              compact
              displayYear={targetYear}
            />
          </div>
        )}

        {/* PAGE 2: FRANCHISE SEASON REVIEW, 6 TEAM STAT LEADERS & 5-TIER EXECUTIVE MANDATE REPORT CARD */}
        {activePage === 2 && (
          <div data-testid="finale-page-2-content" className="space-y-5 pb-4">
            {localVerdictFeedback && (
              <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/50 px-4 py-2.5 text-xs font-mono text-emerald-200 flex items-center justify-between">
                <span>{localVerdictFeedback}</span>
                <button
                  type="button"
                  onClick={() => setLocalVerdictFeedback(null)}
                  className="text-emerald-300 hover:text-white font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* SECTION A: FRANCHISE SEASON SNAPSHOT & YEAR-OVER-YEAR FINANCIAL/FIELD SUMMARY */}
            <div
              data-testid="finale-season-snapshot-card"
              className="rounded-xl bg-[#070b12] border border-[#1f2b3e] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
                <div>
                  <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                    Section A · Annual Franchise Audit
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {dossier.year} {dossier.teamCity} {dossier.teamName} — Season Financial &amp; Field Summary
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold">
                  {dossier.playoffResult}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Final Record</div>
                  <div
                    data-testid="finale-final-record-value"
                    className="text-base font-extrabold text-white font-mono mt-0.5 tabular-nums"
                  >
                    {/^\d+-\d+-\d+$/.test((dossier.record || '').trim())
                      ? dossier.record
                      : formatRecordWLT(
                          dossier.wins,
                          dossier.losses,
                          state.owners.find((o) => o.id === state.userTeamId)?.ties ?? 0
                        )}
                  </div>
                  <div
                    data-testid="finale-division-finish-value"
                    className="text-[10px] font-mono text-emerald-400"
                  >
                    {(dossier.divisionFinish || '').replace(/\b(AGC|NGC|NFU)\s+\1\b/gi, '$1')}
                  </div>
                </div>

                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Team OVR</div>
                  <div className="text-base font-extrabold text-cyan-300 font-mono mt-0.5">
                    {dossier.teamOvr} OVR
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {dossier.offOvr} OFF / {dossier.defOvr} DEF
                  </div>
                </div>

                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Scoring &amp; Turnovers</div>
                  <div className="text-xs font-extrabold text-white font-mono mt-0.5">
                    {dossier.pointsFor} PF (#{dossier.pfRank}) · {dossier.pointsAgainst} PA (#{dossier.paRank})
                  </div>
                  <div className="text-[10px] font-mono text-amber-300">
                    Turnover Diff: {(dossier.turnoverDiff || 0) >= 0 ? `+${dossier.turnoverDiff}` : dossier.turnoverDiff}
                  </div>
                </div>

                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Enterprise Valuation</div>
                  <div className="text-base font-extrabold text-emerald-300 font-mono mt-0.5">
                    ${(dossier.enterpriseValueB || 6.15).toFixed(2)}B
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Cash: ${(dossier.liquidCashM || 120).toFixed(1)}M
                  </div>
                </div>

                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Debt &amp; Credit</div>
                  <div className="text-sm font-extrabold text-white font-mono mt-0.5">
                    ${(dossier.totalDebtM || 0).toFixed(1)}M Debt
                  </div>
                  <div className="text-[10px] font-mono text-cyan-300">
                    {dossier.creditRating || 'AA'} Wall St. Credit
                  </div>
                </div>

                <div className="rounded-lg bg-[#0b101b] border border-[#1f2b3e] p-2.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Fan Pulse &amp; Honors</div>
                  <div className="text-sm font-extrabold text-amber-300 font-mono mt-0.5">
                    {dossier.fanPulse || 78}% Fan Pulse
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300">
                    {dossier.allUnionSelectionsCount || 2} All-Union Nods
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION B: YOUR FRANCHISE STATISTICAL LEADERS & TEAM MVP SHOWCASE (6-CARD BENTO GRID) */}
            <div
              data-testid="finale-team-leaders-grid"
              className="rounded-xl bg-[#070b12] border border-[#1f2b3e] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
                <div>
                  <div className="text-[11px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                    Section B · Team Stat Leaders
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Statistical Leaders / Team Showcase
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Synced with 📈 Stats Hub &amp; 3-Stage Player Dossier
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {teamLeadersList.map((leader) => {
                  const rosterMatch =
                    state.roster.find((p) => p.id === leader.playerId && p.name?.trim()) ||
                    state.roster
                      .filter((p) => p.pos === leader.pos && p.name?.trim())
                      .sort((a, b) => b.ovr - a.ovr)[0];
                  const safeName =
                    (leader.playerName || '').trim() ||
                    rosterMatch?.name?.trim() ||
                    (leader.categoryId === 'PASSING'
                      ? 'Marcus Vance'
                      : `Franchise ${leader.pos} Leader`);
                  return (
                    <div
                      key={leader.categoryId}
                      data-testid={`finale-team-leader-card-${leader.categoryId.toLowerCase()}`}
                      className="rounded-xl bg-[#0b101b] border border-[#1f2b3e] hover:border-cyan-500/50 p-3.5 flex flex-col justify-between gap-2.5 min-w-0 transition-all"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="text-[11px] font-mono font-bold text-amber-300 truncate">
                            {leader.icon} {leader.categoryTitle}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-mono text-[10px] font-extrabold shrink-0">
                            {leader.pos} · {leader.ovr} OVR
                          </span>
                        </div>

                        <div className="min-w-0">
                          <button
                            type="button"
                            data-testid={`finale-leader-name-btn-${leader.categoryId.toLowerCase()}`}
                            onClick={() => handleOpenLeaderDossier(leader)}
                            className="block w-full text-sm font-extrabold text-white hover:text-amber-300 underline decoration-dotted underline-offset-4 cursor-pointer text-left leading-snug break-words"
                          >
                            {safeName}
                          </button>
                          <div className="text-[11px] font-mono text-emerald-300 mt-0.5 leading-snug break-words">
                            {leader.primaryStatHeadline}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          {leader.statPills.map((pill, idx) => (
                            <div
                              key={`${leader.categoryId}_pill_${idx}`}
                              className="rounded bg-[#060911] border border-[#1f2b3e] px-2 py-1 flex items-center justify-between gap-1 text-[10px] font-mono min-w-0"
                            >
                              <span className="text-slate-400 truncate">{pill.label}</span>
                              <span className="text-white font-bold tabular-nums shrink-0">
                                {pill.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {leader.secondaryHighlightNote && (
                        <div className="text-[10px] font-mono text-amber-300/90 border-t border-[#1f2b3e] pt-1.5 leading-snug">
                          {leader.secondaryHighlightNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION C: THE 5-TIER EXECUTIVE & COACHING MANDATE ACCOUNTABILITY REPORT CARD (A+ TO F) */}
            <div
              data-testid="finale-executive-report-cards"
              className="rounded-xl bg-[#070b12] border border-amber-500/40 p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
                <div>
                  <div className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                    Section C · Executive Grades (A+ to F)
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Staff Evaluation
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[11px] font-bold">
                  5 Leadership Seats Graded
                </span>
              </div>

              <div className="space-y-3">
                {reportCardsList.map((card) => (
                  <div
                    key={card.seatId}
                    data-testid={`finale-report-card-${card.seatId}`}
                    className="rounded-xl bg-[#0b101b] border border-[#1f2b3e] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-extrabold text-amber-300">
                            {card.icon} {card.seatTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenExecutiveDossier(card)}
                            className="text-[11px] font-mono text-cyan-300 hover:text-amber-300 underline decoration-dotted cursor-pointer"
                          >
                            [Inspect Dossier]
                          </button>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {card.roleSubtitle} · <span className="text-emerald-300">{card.mandateLabel}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right font-mono">
                          <div className="text-[10px] text-slate-400 uppercase">Mandate Score</div>
                          <div className="text-xs font-bold text-white">{card.numericScore}/100</div>
                        </div>
                        <div
                          data-testid={`finale-grade-badge-${card.seatId}`}
                          className={`px-3.5 py-1.5 rounded-xl border font-mono text-lg font-extrabold shadow ${getReportCardGradeBadgeStyle(
                            card.letterGrade
                          )}`}
                        >
                          {card.letterGrade}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                      <div
                        className={`rounded-lg p-2.5 ${
                          state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
                            ? 'bg-slate-100 border border-slate-300 text-slate-900'
                            : 'bg-[#060911] border border-[#1f2b3e]'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400 uppercase font-bold">
                          Pre-Season Mandate Expectation
                        </div>
                        <div className="text-slate-200 mt-0.5">{card.expectationSummary}</div>
                      </div>
                      <div
                        className={`rounded-lg p-2.5 ${
                          state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
                            ? 'bg-slate-100 border border-slate-300 text-slate-900'
                            : 'bg-[#060911] border border-[#1f2b3e]'
                        }`}
                      >
                        <div className="text-[10px] text-emerald-400 uppercase font-bold">
                          Actual Season Outcome
                        </div>
                        <div className="text-white font-bold mt-0.5">{card.actualOutcomeSummary}</div>
                      </div>
                    </div>

                    <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] font-mono text-slate-300">
                      {card.evaluationBullets.map((b, idx) => (
                        <li
                          key={`${card.seatId}_bullet_${idx}`}
                          data-testid={`finale-report-card-pill-${card.seatId}-${idx}`}
                          className={`rounded px-2.5 py-1.5 ${
                            state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
                              ? 'bg-slate-100 border border-slate-300 text-slate-800'
                              : 'bg-slate-900/80 border border-[#1f2b3e]/80 text-slate-200'
                          }`}
                        >
                          • {b}
                        </li>
                      ))}
                    </ul>

                    {card.verdictOutcomeNote && (
                      <div className="rounded-lg bg-amber-500/10 border border-amber-400/40 px-3 py-1.5 text-xs font-mono text-amber-200">
                        Official Owner Verdict: {card.verdictOutcomeNote}
                      </div>
                    )}

                    {/* Interactive Black Monday Verdict Controls for President, CEO, GM & Head Coach */}
                    {card.canTakeVerdict && !readOnlyArchiveMode && (
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#1f2b3e]">
                        <span className="text-[10px] font-mono uppercase font-bold text-slate-400 mr-1">
                          Verdict:
                        </span>
                        <button
                          type="button"
                          data-testid={`finale-verdict-bonus-${card.seatId}`}
                          title="Award $1.0M Performance Bonus & Extend (+15 Rel · -$1.0M)"
                          onClick={() =>
                            handleVerdictClick(
                              card.seatId as 'president' | 'ceo' | 'gm' | 'hc',
                              'BONUS_EXTEND',
                              card.personName
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold cursor-pointer transition-all ${
                            card.verdictTaken === 'BONUS_EXTEND'
                              ? 'bg-emerald-500 text-[#060911]'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                          }`}
                        >
                          Performance Bonus
                        </button>

                        <button
                          type="button"
                          data-testid={`finale-verdict-ultimatum-${card.seatId}`}
                          title="Issue Formal Hot-Seat Ultimatum for Next Season"
                          onClick={() =>
                            handleVerdictClick(
                              card.seatId as 'president' | 'ceo' | 'gm' | 'hc',
                              'HOT_SEAT_ULTIMATUM',
                              card.personName
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold cursor-pointer transition-all ${
                            card.verdictTaken === 'HOT_SEAT_ULTIMATUM'
                              ? 'bg-amber-500 text-[#060911]'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          Ultimatum / Hot Seat
                        </button>

                        <button
                          type="button"
                          data-testid={`finale-verdict-fire-${card.seatId}`}
                          title="Fire on Black Monday & Open Vacancy"
                          onClick={() =>
                            handleVerdictClick(
                              card.seatId as 'president' | 'ceo' | 'gm' | 'hc',
                              'FIRE_BLACK_MONDAY',
                              card.personName
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold cursor-pointer transition-all ${
                            card.verdictTaken === 'FIRE_BLACK_MONDAY'
                              ? 'bg-rose-500 text-white'
                              : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          Fire
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION D: PROMISE LEDGER AUDIT SUMMARY */}
            <div className="rounded-xl bg-[#070b12] border border-emerald-500/40 p-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider">
                  Section D · Promises &amp; History Archive
                </div>
                <div className="text-xs font-mono text-slate-200">
                  Promises Kept This Season:{' '}
                  <span className="text-emerald-300 font-bold">{dossier.promisesKeptCount ?? 1}</span> ·
                  Promises Broken:{' '}
                  <span className="text-rose-300 font-bold">{dossier.promisesBrokenCount ?? 0}</span> ·
                  Rookie Class &amp; U-24 Core Development Grade:{' '}
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold">
                    {dossier.rookieClassGrade || 'A-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>

        {/* Sticky Footer CTA Bar */}
        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#060911] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
          {activePage === 1 ? (
            <>
              <div className="text-xs font-mono text-slate-400">
                Step 1 of 2 Complete: Inspect your Franchise Statistical Leaders &amp; 5-Tier Executive Mandate Report Cards on Page 2.
              </div>
              <button
                type="button"
                data-testid="finale-goto-page-2-btn"
                onClick={() => setActivePage(2)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060911] font-extrabold text-xs font-mono shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                Next: View Your Franchise Season Dossier &amp; Executive Report Cards (Page 2/2) &rarr;
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActivePage(1)}
                className="px-3.5 py-2.5 rounded-xl bg-[#111827] hover:bg-[#1f2b3e] text-slate-300 font-mono text-xs font-bold border border-[#1f2b3e] cursor-pointer"
              >
                &larr; Back to Page 1 (League Honors)
              </button>

              <button
                type="button"
                data-testid="finale-archive-and-proceed-btn"
                onClick={handleArchiveAndProceed}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-extrabold text-xs font-mono shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                Proceed to Offseason &rarr;
              </button>
            </>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 2. SYSTEM UPDATE 6.2: 8-CATEGORY 32-TEAM LIVE TRANSACTION HUB
//    (ALL, FA SIGNINGS & EXTENSIONS, COACHING/EXEC HIRES, TRADES, DRAFT PICKS,
//     DEDUPLICATED CAP-CASUALTY RELEASES, BLACK MONDAY FIRINGS & RETIREMENTS)
// ============================================================================

export type TransactionHubCategoryTab =
  | 'ALL'
  | 'SIGNINGS'
  | 'STAFF_HIRES'
  | 'TRADES'
  | 'DRAFT_PICKS'
  | 'RELEASES'
  | 'FIRINGS'
  | 'RETIREMENTS';

export interface BlackMondayTurnoverWirePanelProps {
  state: LeagueState;
  onPitchOneMoreRun: (playerId: string) => void;
  onInductRingOfHonor: (playerId: string) => void;
  onConvertRetireeToCoach?: (playerId: string) => void;
  onHireFiredStaffFromWire: (firing: BlackMondayFiringRecord) => void;
  onSignCapCasualtyVeteran: (casualty: BlackMondayCapCasualtyRecord) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
}

export const BlackMondayTurnoverWirePanel: React.FC<BlackMondayTurnoverWirePanelProps> = ({
  state,
  onPitchOneMoreRun,
  onInductRingOfHonor,
  onConvertRetireeToCoach,
  onHireFiredStaffFromWire,
  onSignCapCasualtyVeteran,
  onOpenRpgModal,
}) => {
  const [wireTab, setWireTab] = useState<TransactionHubCategoryTab>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  // Strictly deduplicated Retirements, Firings, and Cap-Casualty Releases (0 overlap)
  const wire = useMemo(
    () =>
      deduplicateBlackMondayWire(
        state.blackMondayWire || buildBlackMondayTurnoverWire(state)
      ),
    [state]
  );

  // Full 32-team live transaction ledger (FA signings, extensions, staff hires, trades, draft picks, user moves)
  const txLedger = useMemo<LeagueTransactionRecord[]>(() => {
    if (
      Array.isArray(state.leagueTransactionsLedger) &&
      state.leagueTransactionsLedger.length > 0
    ) {
      return state.leagueTransactionsLedger;
    }
    return ensureAutonomous32TeamTransactionsLedger(state).leagueTransactionsLedger;
  }, [state]);

  const showExactCoachOvr = Boolean(state.leagueSettings?.showCoachOvrOnHiringMarket);
  const decisions = state.offseasonRetiredDecisions || {};

  const matchesTeam = (abbr?: string, partnerAbbr?: string, isUser?: boolean) => {
    if (teamFilter === 'ALL') return true;
    if (teamFilter === 'USER') {
      return Boolean(isUser || abbr === userTeam?.abbr || partnerAbbr === userTeam?.abbr);
    }
    return abbr === teamFilter || partnerAbbr === teamFilter;
  };

  // Filtered collections per category
  const signingsList = useMemo(
    () =>
      txLedger.filter(
        (t) =>
          (t.type === 'FA_SIGNING' || t.type === 'CONTRACT_EXTENSION') &&
          matchesTeam(t.teamAbbr, t.formerTeamAbbr, t.isUserTeam)
      ),
    [txLedger, teamFilter, userTeam?.abbr]
  );

  const staffHiresList = useMemo(
    () =>
      txLedger.filter(
        (t) =>
          t.type === 'STAFF_HIRE' &&
          matchesTeam(t.teamAbbr, t.formerTeamAbbr, t.isUserTeam)
      ),
    [txLedger, teamFilter, userTeam?.abbr]
  );

  const tradesList = useMemo(
    () =>
      txLedger.filter(
        (t) =>
          t.type === 'TRADE' &&
          matchesTeam(t.teamAbbr, t.tradePartnerAbbr || t.formerTeamAbbr, t.isUserTeam)
      ),
    [txLedger, teamFilter, userTeam?.abbr]
  );

  const draftPicksList = useMemo(
    () =>
      txLedger.filter(
        (t) =>
          t.type === 'DRAFT_PICK' && matchesTeam(t.teamAbbr, undefined, t.isUserTeam)
      ),
    [txLedger, teamFilter, userTeam?.abbr]
  );

  const visibleReleases = useMemo(
    () =>
      wire.capCasualties.filter((cc) =>
        matchesTeam(cc.formerTeamAbbr, undefined, cc.formerTeamId === state.userTeamId)
      ),
    [wire.capCasualties, teamFilter, state.userTeamId, userTeam?.abbr]
  );

  const visibleFirings = useMemo(
    () =>
      wire.firings.filter((f) =>
        matchesTeam(f.formerTeamAbbr, undefined, f.formerTeamId === state.userTeamId)
      ),
    [wire.firings, teamFilter, state.userTeamId, userTeam?.abbr]
  );

  const visibleRetirements = useMemo(
    () =>
      wire.retirements.filter((r) => matchesTeam(r.teamAbbr, undefined, r.isUserTeam)),
    [wire.retirements, teamFilter, userTeam?.abbr]
  );

  const ownerByAbbr = useMemo(() => {
    const map: Record<string, (typeof state.owners)[0]> = {};
    state.owners.forEach((o) => {
      map[o.abbr.toUpperCase()] = o;
    });
    return map;
  }, [state.owners]);

  const activeRosterPlayerKeys = useMemo(() => {
    const keys = new Set<string>();
    (state.roster || []).forEach((p) => {
      if (p.id) keys.add(p.id);
      if (p.name) keys.add(p.name.trim().toLowerCase());
    });
    Object.values(state.allTeamsLeagueRosters || {}).forEach((org) => {
      (org?.roster || []).forEach((p) => {
        if (p.id) keys.add(p.id);
        if (p.name) keys.add(p.name.trim().toLowerCase());
      });
    });
    return keys;
  }, [state.roster, state.allTeamsLeagueRosters]);

  // Unified chronological All Transactions feed (newest-first, synced to active week/stage & active roster)
  const allTransactionsFeed = useMemo<LeagueTransactionRecord[]>(() => {
    const base = txLedger.filter((t) => {
      if (!matchesTeam(t.teamAbbr, t.tradePartnerAbbr || t.formerTeamAbbr, t.isUserTeam)) {
        return false;
      }
      // During Regular Season / Playoffs, do not contradict live rosters by showing active rostered players as retired
      if (
        state.phase !== 'Offseason' &&
        t.type === 'RETIREMENT' &&
        (activeRosterPlayerKeys.has(t.personId) ||
          activeRosterPlayerKeys.has((t.personName || '').trim().toLowerCase()))
      ) {
        return false;
      }
      return true;
    });
    const seen = new Set(
      base.map((b) => `${b.type}|${b.personName.toLowerCase()}|${b.teamAbbr}`)
    );
    const extras: LeagueTransactionRecord[] = [];
    visibleReleases.slice(0, 12).forEach((cc) => {
      const k = `RELEASE|${cc.player.name.toLowerCase()}|${cc.formerTeamAbbr}`;
      if (seen.has(k)) return;
      seen.add(k);
      extras.push({
        id: `all_rel_${cc.id}`,
        seasonYear: wire.seasonYear,
        phase: state.phase,
        week: state.week,
        stageLabel:
          state.phase === 'Regular Season'
            ? `Reg Wk ${state.week}`
            : state.phase === 'Playoffs'
            ? `Playoffs Rd ${state.week}`
            : `Offseason Stg ${state.week}`,
        type: 'RELEASE',
        teamAbbr: cc.formerTeamAbbr,
        teamName: cc.formerTeamName,
        personId: cc.player.id,
        personName: cc.player.name,
        posOrRole: cc.player.pos,
        ovr: cc.player.ovr,
        age: cc.player.age,
        contractSummary: `Prior ${fmtM2(cc.priorSalaryM)}/yr · Dead ${fmtM2(cc.deadCapHitM)}`,
        capDeltaM: cc.priorSalaryM,
        details: cc.releaseReason,
        headline: `${cc.formerTeamAbbr} release ${cc.player.pos} ${cc.player.name} (${cc.player.ovr} OVR)`,
        isUserTeam: cc.formerTeamId === state.userTeamId,
      });
    });
    visibleFirings.slice(0, 10).forEach((f) => {
      const k = `FIRING|${f.name.toLowerCase()}|${f.formerTeamAbbr}`;
      if (seen.has(k)) return;
      seen.add(k);
      extras.push({
        id: `all_fire_${f.id}`,
        seasonYear: wire.seasonYear,
        phase: 'Offseason',
        week: 1,
        stageLabel: 'Offseason Stg 1 · Black Monday',
        type: 'FIRING',
        teamAbbr: f.formerTeamAbbr,
        teamName: f.formerTeamName,
        personId: f.roleId === 'team_president' ? 'hc' : f.roleId,
        personName: f.name,
        posOrRole: f.roleLabel,
        ovr: f.rating,
        age: f.age,
        contractSummary: 'Dismissed · Free Agent Pool',
        capDeltaM: 0,
        details: f.firingReason,
        headline: `${f.formerTeamAbbr} fire ${f.roleLabel} ${f.name}`,
        isUserTeam: f.formerTeamId === state.userTeamId,
      });
    });
    visibleRetirements.slice(0, 10).forEach((r) => {
      if (
        state.phase !== 'Offseason' &&
        (activeRosterPlayerKeys.has(r.entityId) ||
          activeRosterPlayerKeys.has((r.name || '').trim().toLowerCase()))
      ) {
        return;
      }
      const k = `RETIREMENT|${r.name.toLowerCase()}|${r.teamAbbr}`;
      if (seen.has(k)) return;
      seen.add(k);
      extras.push({
        id: `all_ret_${r.id}`,
        seasonYear: wire.seasonYear,
        phase: 'Offseason',
        week: 1,
        stageLabel: 'Offseason Stg 1 · Retirements',
        type: 'RETIREMENT',
        teamAbbr: r.teamAbbr,
        teamName: r.teamName,
        personId: r.entityId,
        personName: r.name,
        posOrRole: r.posOrRole,
        ovr: r.ovr,
        age: r.age,
        contractSummary: `${r.seasonsPlayed} Seasons · ${r.allUnionNods}x All-Union`,
        capDeltaM: r.capFreedM,
        details: r.careerStatLine,
        headline: `${r.teamAbbr} ${r.posOrRole} ${r.name} announces retirement (${r.seasonsPlayed} yrs)`,
        isUserTeam: r.isUserTeam,
      });
    });

    // Deterministic newest-first chronological sort:
    // Playoffs > Regular Season (highest week first) > Offseason Stage 6..1 (Stage 1 Staff/Retirements last during Reg Season)
    const computeChronoScore = (tx: LeagueTransactionRecord): number => {
      const yr = tx.seasonYear || state.seasonYear || 2026;
      const lbl = (tx.stageLabel || '').toLowerCase();
      const offStageMatch = lbl.match(/offseason\s*(?:stage|stg)\s*(\d+)/i);
      const isExplicitOffseasonLabel =
        Boolean(offStageMatch) ||
        lbl.includes('black monday') ||
        lbl.includes('retirement') ||
        lbl.includes('staff carousel') ||
        lbl.includes('fa frenzy') ||
        lbl.includes('draft');
      let phaseRank = 300; // Regular Season default
      let unitNum = tx.week || 1;
      if (isExplicitOffseasonLabel || tx.phase === 'Offseason') {
        phaseRank = 100;
        if (offStageMatch) {
          unitNum = Number(offStageMatch[1]) || 1;
        } else if (lbl.includes('draft')) {
          unitNum = 5;
        } else if (lbl.includes('fa frenzy')) {
          unitNum = 4;
        } else if (lbl.includes('black monday') || lbl.includes('retirement') || lbl.includes('staff carousel')) {
          unitNum = 1;
        }
      } else if (tx.phase === 'Playoffs' || lbl.includes('playoff') || lbl.includes('wild card') || lbl.includes('divisional') || lbl.includes('gridiron bowl')) {
        phaseRank = 600;
      } else {
        phaseRank = 300;
      }
      const isLiveNonSeed = !tx.id.startsWith('seed_') && !tx.id.startsWith('all_') ? 20 : 0;
      const userTieBreak = tx.isUserTeam ? 5 : 0;
      return yr * 100000 + phaseRank * 100 + unitNum * 30 + isLiveNonSeed + userTieBreak;
    };

    return [...base, ...extras]
      .map((item, idx) => ({ item, idx, score: computeChronoScore(item) }))
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .map((x) => x.item);
  }, [
    txLedger,
    visibleReleases,
    visibleFirings,
    visibleRetirements,
    teamFilter,
    wire.seasonYear,
    state.seasonYear,
    state.phase,
    state.week,
    state.userTeamId,
    userTeam?.abbr,
    activeRosterPlayerKeys,
  ]);

  const openPlayerDossier = (personId: string, personName: string, pos: string, teamAbbr?: string, ovr?: number) => {
    const userMatch = state.roster.find(
      (p) => p.id === personId || p.name.trim().toLowerCase() === personName.trim().toLowerCase()
    );
    if (userMatch) {
      onOpenRpgModal({ entityType: 'PLAYER', entityId: userMatch.id });
      return;
    }
    const matchedOwner = state.owners.find((o) => o.abbr === teamAbbr);
    onOpenRpgModal({
      entityType: 'RIVAL_PLAYER',
      entityId: personId || `tx_player_${personName}`,
      contextPayload: {
        rivalPlayerName: personName,
        rivalPlayerPos: pos,
        rivalPlayerOvr: ovr || 80,
        rivalTeamId: matchedOwner?.id,
        rivalTeamAbbr: teamAbbr || matchedOwner?.abbr,
        rivalTeamName: matchedOwner ? `${matchedOwner.city} ${matchedOwner.name}` : teamAbbr,
      },
    });
  };

  const openStaffDossier = (
    personId: string,
    personName: string,
    roleLabel: string,
    teamAbbr?: string,
    ovr?: number,
    isUser?: boolean
  ) => {
    if (isUser) {
      const staffMatch = state.staff.find(
        (s) => s.id === personId || s.name.trim().toLowerCase() === personName.trim().toLowerCase()
      );
      if (staffMatch) {
        onOpenRpgModal({ entityType: 'STAFF', entityId: staffMatch.id });
        return;
      }
    }
    const matchedOwner = state.owners.find((o) => o.abbr === teamAbbr);
    onOpenRpgModal({
      entityType: 'RIVAL_STAFF',
      entityId: personId || `tx_staff_${personName}`,
      contextPayload: {
        rivalCoachName: personName,
        rivalCoachRole: roleLabel,
        rivalCoachRating: ovr || 80,
        rivalTeamId: matchedOwner?.id,
        rivalTeamAbbr: teamAbbr || matchedOwner?.abbr,
        rivalTeamName: matchedOwner ? `${matchedOwner.city} ${matchedOwner.name}` : teamAbbr,
      },
    });
  };

  const txTypeLabel = (type: LeagueTransactionRecord['type']) => {
    switch (type) {
      case 'FA_SIGNING':
        return { text: 'FA SIGNING', cls: 'text-emerald-400' };
      case 'CONTRACT_EXTENSION':
        return { text: 'EXTENSION / TAG', cls: 'text-teal-300' };
      case 'STAFF_HIRE':
        return { text: 'STAFF HIRE', cls: 'text-sky-400' };
      case 'TRADE':
        return { text: 'TRADE', cls: 'text-amber-300' };
      case 'DRAFT_PICK':
        return { text: 'DRAFT PICK', cls: 'text-indigo-300' };
      case 'RELEASE':
        return { text: 'RELEASE', cls: 'text-cyan-300' };
      case 'FIRING':
        return { text: 'FIRING', cls: 'text-rose-400' };
      case 'RETIREMENT':
        return { text: 'RETIREMENT', cls: 'text-amber-400' };
    }
  };

  const categoryTabs: {
    id: TransactionHubCategoryTab;
    label: string;
    count: number;
  }[] = [
    {
      id: 'ALL',
      label: 'All Transactions',
      count: allTransactionsFeed.length,
    },
    {
      id: 'SIGNINGS',
      label: 'FA Signings & Extensions',
      count: signingsList.length,
    },
    {
      id: 'STAFF_HIRES',
      label: 'Coaching & Exec Hires',
      count: staffHiresList.length,
    },
    {
      id: 'TRADES',
      label: 'Trades',
      count: tradesList.length,
    },
    {
      id: 'DRAFT_PICKS',
      label: 'Draft Picks',
      count: draftPicksList.length,
    },
    {
      id: 'RELEASES',
      label: 'Cap-Casualty Releases',
      count: visibleReleases.length,
    },
    {
      id: 'FIRINGS',
      label: 'Black Monday Firings',
      count: visibleFirings.length,
    },
    {
      id: 'RETIREMENTS',
      label: 'Retirements',
      count: visibleRetirements.length,
    },
  ];

  return (
    <div data-testid="news-transactions-view">
      <section
        data-testid="black-monday-turnover-wire-panel"
        className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 space-y-3"
      >
        {/* Header + Compact Single-Row Type & Club Filter Dropdowns (Patch v7.0.6) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3">
          <div>
            <div className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>32-Team Live Transaction Ledger · {state.seasonYear} NFU Calendar</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Signings, Coaching Hires, Trades, Draft Picks &amp; League Turnover Wire
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="transaction-category-filter"
                className="text-[11px] font-mono text-slate-400 whitespace-nowrap"
              >
                Type:
              </label>
              <select
                id="transaction-category-filter"
                data-testid="transaction-category-filter"
                value={wireTab}
                onChange={(e) => setWireTab(e.target.value as TransactionHubCategoryTab)}
                className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-400 cursor-pointer"
              >
                {categoryTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label} ({tab.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="tx-team-filter-select"
                className="text-[11px] font-mono text-slate-400 whitespace-nowrap"
              >
                Club Filter:
              </label>
              <select
                id="tx-team-filter-select"
                data-testid="tx-team-filter-select"
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="bg-[#060911] border border-[#1f2b3e] rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-400 cursor-pointer"
              >
                <option value="ALL">All 32 NFU Teams</option>
                <option value="USER">Your Club ({userTeam?.abbr || 'USER'})</option>
                {[...state.owners]
                  .sort((a, b) => a.city.localeCompare(b.city))
                  .map((ow) => (
                    <option key={ow.id} value={ow.abbr}>
                      {ow.abbr} — {ow.city} {ow.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </div>

        {/* TAB 1: ALL TRANSACTIONS (UNIFIED 32-TEAM NEWEST-FIRST CHRONOLOGICAL WIRE — ZERO OVERFLOW) */}
        {wireTab === 'ALL' && (
          <div data-testid="tx-view-all" className="space-y-3">
            <div className="rounded-lg border border-[#1f2b3e] overflow-hidden">
              <table
                data-testid="tx-all-table"
                className="w-full table-fixed text-left text-xs font-mono tabular-nums"
              >
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="py-2.5 px-2.5 w-[13%]">WEEK / STAGE</th>
                    <th className="py-2.5 px-2 w-[11%]">TYPE</th>
                    <th className="py-2.5 px-2 w-[10%]">CLUB</th>
                    <th className="py-2.5 px-2.5 w-[22%]">PERSONNEL</th>
                    <th className="py-2.5 px-2.5 w-[34%]">TERMS</th>
                    <th className="py-2.5 px-2.5 w-[10%] text-right">INSPECT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {allTransactionsFeed.slice(0, 60).map((tx) => {
                    const meta = txTypeLabel(tx.type);
                    const isStaffTx = tx.type === 'STAFF_HIRE' || tx.type === 'FIRING';
                    const clubOwner = ownerByAbbr[(tx.teamAbbr || '').toUpperCase()];
                    const compactStage = (tx.stageLabel || '')
                      .replace(/Regular Season\s*/i, 'Reg ')
                      .replace(/Offseason Stage\s*(\d+).*/i, 'Off Stg $1')
                      .replace(/Offseason Stg\s*(\d+).*/i, 'Off Stg $1')
                      .replace(/Week\s*(\d+)/i, 'Wk $1');
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-[#182235]/60 ${
                          tx.isUserTeam ? 'bg-emerald-950/15' : ''
                        }`}
                      >
                        <td className="py-2 px-2.5 text-[10px] text-slate-400 truncate" title={tx.stageLabel}>
                          {compactStage}
                        </td>
                        <td className={`py-2 px-2 font-bold text-[10px] truncate ${meta.cls}`}>
                          {meta.text}
                        </td>
                        <td className="py-2 px-2 font-bold text-white">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamCrestSVG
                              team={clubOwner}
                              abbr={tx.teamAbbr}
                              teamName={tx.teamName}
                              size={18}
                              className="shrink-0"
                            />
                            <span className="truncate">{tx.teamAbbr}</span>
                            {tx.isUserTeam && (
                              <span className="text-[10px] text-emerald-400 shrink-0">★</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 min-w-0">
                          <button
                            type="button"
                            data-testid="clickable-person-name"
                            onClick={() =>
                              isStaffTx
                                ? openStaffDossier(
                                    tx.personId,
                                    tx.personName,
                                    tx.posOrRole,
                                    tx.teamAbbr,
                                    tx.ovr,
                                    tx.isUserTeam
                                  )
                                : openPlayerDossier(
                                    tx.personId,
                                    tx.personName,
                                    tx.posOrRole,
                                    tx.teamAbbr,
                                    tx.ovr
                                  )
                            }
                            className="block max-w-full truncate font-sans font-bold text-white hover:text-amber-300 underline decoration-slate-600 underline-offset-2 cursor-pointer text-left"
                            title={tx.personName}
                          >
                            {tx.personName}
                          </button>
                          <div className="text-[10px] text-slate-400 truncate">
                            {tx.posOrRole} · {tx.ovr} OVR · Age {tx.age}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 min-w-0">
                          <div className="font-sans text-slate-200 font-medium truncate" title={tx.headline}>
                            {tx.headline}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate" title={tx.contractSummary}>
                            {tx.contractSummary}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              isStaffTx
                                ? openStaffDossier(
                                    tx.personId,
                                    tx.personName,
                                    tx.posOrRole,
                                    tx.teamAbbr,
                                    tx.ovr,
                                    tx.isUserTeam
                                  )
                                : openPlayerDossier(
                                    tx.personId,
                                    tx.personName,
                                    tx.posOrRole,
                                    tx.teamAbbr,
                                    tx.ovr
                                  )
                            }
                            className="px-2 py-1 rounded bg-[#111827] hover:bg-[#1f2b3e] border border-[#1f2b3e] text-cyan-300 font-bold text-[10px] cursor-pointer whitespace-nowrap"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: FA SIGNINGS & CONTRACT EXTENSIONS */}
        {wireTab === 'SIGNINGS' && (
          <div data-testid="tx-view-signings" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              {signingsList.length} Free Agent signings, veteran pickups, Franchise Tags, and core contract extensions across all 32 teams.
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">PLAYER</th>
                    <th className="p-2.5">POS / AGE</th>
                    <th className="p-2.5">OVR</th>
                    <th className="p-2.5">SIGNING CLUB</th>
                    <th className="p-2.5">FORMER</th>
                    <th className="p-2.5">CONTRACT TERMS</th>
                    <th className="p-2.5">SUPER-AGENT</th>
                    <th className="p-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {signingsList.map((tx) => (
                    <tr
                      key={tx.id}
                      className={`hover:bg-[#182235]/60 ${
                        tx.isUserTeam ? 'bg-emerald-950/20' : ''
                      }`}
                    >
                      <td className="p-2.5">
                        <button
                          type="button"
                          data-testid="clickable-person-name"
                          onClick={() =>
                            openPlayerDossier(
                              tx.personId,
                              tx.personName,
                              tx.posOrRole,
                              tx.teamAbbr,
                              tx.ovr
                            )
                          }
                          className="font-sans font-bold text-white hover:text-amber-300 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer"
                        >
                          {tx.personName}
                        </button>
                        <div className="text-[10px] text-emerald-400">
                          {tx.type === 'CONTRACT_EXTENSION' ? 'Core Extension / Tag' : 'Free Agent Signing'}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-300 whitespace-nowrap">
                        {tx.posOrRole} · Age {tx.age}
                      </td>
                      <td className="p-2.5 font-bold text-amber-300">{tx.ovr}</td>
                      <td className="p-2.5 font-bold text-white whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <TeamCrestSVG team={ownerByAbbr[(tx.teamAbbr || '').toUpperCase()]} abbr={tx.teamAbbr} size={18} className="shrink-0" />
                          <span>{tx.teamAbbr}</span>
                          {tx.isUserTeam && <span className="text-emerald-400">★</span>}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-400">{tx.formerTeamAbbr || 'UFA'}</td>
                      <td className="p-2.5 text-emerald-300 font-medium">{tx.contractSummary}</td>
                      <td className="p-2.5 font-sans text-slate-300">
                        {tx.superAgentName || 'NFU Certified Agent'}
                      </td>
                      <td className="p-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openPlayerDossier(
                              tx.personId,
                              tx.personName,
                              tx.posOrRole,
                              tx.teamAbbr,
                              tx.ovr
                            )
                          }
                          className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-bold text-[11px] cursor-pointer"
                        >
                          Inspect Player
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: COACHING & EXECUTIVE HIRES / POACHES */}
        {wireTab === 'STAFF_HIRES' && (
          <div data-testid="tx-view-staff-hires" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              {staffHiresList.length} Head Coach, Coordinator, Position Coach (Tier 4–5), Specialist (Tier 6), GM, CEO &amp; Team President hires across all 32 teams.
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">COACH / EXECUTIVE</th>
                    <th className="p-2.5">NEW ROLE &amp; TIER</th>
                    <th className="p-2.5">HIRING CLUB</th>
                    <th className="p-2.5">PREVIOUS</th>
                    <th className="p-2.5">OVR &amp; SCHEME</th>
                    <th className="p-2.5">CONTRACT</th>
                    <th className="p-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {staffHiresList.map((tx) => {
                    const chip = getCoachOvrTierChip(tx.ovr);
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-[#182235]/60 ${
                          tx.isUserTeam ? 'bg-sky-950/20' : ''
                        }`}
                      >
                        <td className="p-2.5">
                          <button
                            type="button"
                            data-testid="clickable-person-name"
                            onClick={() =>
                              openStaffDossier(
                                tx.personId,
                                tx.personName,
                                tx.posOrRole,
                                tx.teamAbbr,
                                tx.ovr,
                                tx.isUserTeam
                              )
                            }
                            className="font-sans font-bold text-white hover:text-amber-300 underline decoration-sky-500/40 underline-offset-2 cursor-pointer"
                          >
                            {tx.personName}
                          </button>
                          <div className="text-[10px] text-slate-400">Age {tx.age}</div>
                        </td>
                        <td className="p-2.5">
                          <div className="text-sky-300 font-bold">{tx.posOrRole}</div>
                          <div className="text-[10px] text-slate-400">
                            {tx.tierLabel || 'Coaching & Front Office'}
                          </div>
                        </td>
                        <td className="p-2.5 font-bold text-white whitespace-nowrap">
                          {tx.teamAbbr}
                          {tx.isUserTeam && <span className="ml-1 text-emerald-400">★</span>}
                        </td>
                        <td className="p-2.5 text-slate-400">{tx.formerTeamAbbr || 'FA Pool'}</td>
                        <td className="p-2.5">
                          <div className="text-amber-300 font-bold">
                            {showExactCoachOvr ? `${tx.ovr} OVR` : chip.label}
                          </div>
                          <div className="font-sans text-[10px] text-slate-400">
                            {tx.schemeFit || 'Balanced Pro Scheme'}
                          </div>
                        </td>
                        <td className="p-2.5 text-emerald-300 whitespace-nowrap">
                          {tx.contractSummary}
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openStaffDossier(
                                tx.personId,
                                tx.personName,
                                tx.posOrRole,
                                tx.teamAbbr,
                                tx.ovr,
                                tx.isUserTeam
                              )
                            }
                            className="px-2.5 py-1 rounded bg-sky-500/15 hover:bg-sky-400 text-sky-300 hover:text-[#060911] border border-sky-500/40 font-bold text-[11px] cursor-pointer"
                          >
                            Inspect Staff
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: TRADES (USER & CPU-TO-CPU) */}
        {wireTab === 'TRADES' && (
          <div data-testid="tx-view-trades" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              {tradesList.length} completed User &amp; CPU-to-CPU trades with full player/pick packages, cap impact, and club posture tags.
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {tradesList.map((tx) => (
                <div
                  key={tx.id}
                  className={`rounded-lg border p-3.5 space-y-2 ${
                    tx.isUserTeam
                      ? 'bg-amber-950/20 border-amber-400/50'
                      : 'bg-[#0b101b] border-[#1f2b3e]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <div className="font-bold text-white">
                      {tx.teamAbbr}{' '}
                      <span className="text-amber-400 mx-1">⇄</span>{' '}
                      {tx.tradePartnerAbbr || tx.formerTeamAbbr || 'RIVAL'}
                    </div>
                    <span className="text-[10px] text-slate-400">{tx.stageLabel}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#060911] border border-[#1f2b3e] rounded-lg p-2.5">
                    <div>
                      <div className="text-[10px] font-mono text-emerald-400 font-bold">
                        {tx.teamAbbr} RECEIVES · {tx.postureTagA || 'BUYER'}
                      </div>
                      <button
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          openPlayerDossier(
                            tx.personId,
                            tx.personName,
                            tx.posOrRole,
                            tx.teamAbbr,
                            tx.ovr
                          )
                        }
                        className="text-left font-bold text-white hover:text-amber-300 underline decoration-slate-600 underline-offset-2 mt-0.5 cursor-pointer"
                      >
                        {tx.tradePackageA || `${tx.posOrRole} ${tx.personName} (${tx.ovr} OVR)`}
                      </button>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-rose-300 font-bold">
                        {tx.tradePartnerAbbr || tx.formerTeamAbbr} RECEIVES ·{' '}
                        {tx.postureTagB || 'SELLER'}
                      </div>
                      <div className="text-slate-200 font-medium mt-0.5">
                        {tx.tradePackageB || 'Draft Pick Compensation'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{tx.contractSummary}</span>
                    <button
                      type="button"
                      onClick={() =>
                        openPlayerDossier(
                          tx.personId,
                          tx.personName,
                          tx.posOrRole,
                          tx.teamAbbr,
                          tx.ovr
                        )
                      }
                      className="text-cyan-300 hover:text-white font-bold cursor-pointer"
                    >
                      Inspect Headliner →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: NFU DRAFT PICKS LEDGER */}
        {wireTab === 'DRAFT_PICKS' && (
          <div data-testid="tx-view-draft-picks" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              {draftPicksList.length} official {state.seasonYear} NFU Draft selections with Round, Overall Pick #, College Alma Mater, OVR/POT, and 4-Yr Rookie Deal.
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">RD / PICK</th>
                    <th className="p-2.5">TEAM</th>
                    <th className="p-2.5">ROOKIE</th>
                    <th className="p-2.5">POS &amp; OVR/POT</th>
                    <th className="p-2.5">ARCHETYPE / TRAIT</th>
                    <th className="p-2.5">COLLEGE</th>
                    <th className="p-2.5">4-YR ROOKIE DEAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {draftPicksList.map((tx) => (
                    <tr
                      key={tx.id}
                      className={`hover:bg-[#182235]/60 ${
                        tx.isUserTeam ? 'bg-indigo-950/25' : ''
                      }`}
                    >
                      <td className="p-2.5 font-bold text-indigo-300 whitespace-nowrap">
                        Rd {tx.draftRound || 1} · #{tx.draftPickOverall || 1}
                      </td>
                      <td className="p-2.5 font-bold text-white whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <TeamCrestSVG team={ownerByAbbr[(tx.teamAbbr || '').toUpperCase()]} abbr={tx.teamAbbr} size={18} className="shrink-0" />
                          <span>{tx.teamAbbr}</span>
                          {tx.isUserTeam && <span className="text-emerald-400">★</span>}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          data-testid="clickable-person-name"
                          onClick={() =>
                            openPlayerDossier(
                              tx.personId,
                              tx.personName,
                              tx.posOrRole,
                              tx.teamAbbr,
                              tx.ovr
                            )
                          }
                          className="font-sans font-bold text-white hover:text-amber-300 underline decoration-indigo-500/40 underline-offset-2 cursor-pointer"
                        >
                          {tx.personName}
                        </button>
                      </td>
                      <td className="p-2.5 whitespace-nowrap">
                        <span className="text-emerald-400 font-bold">{tx.posOrRole}</span> ·{' '}
                        <span className="text-amber-300 font-bold">{tx.ovr}</span>
                        {tx.pot ? <span className="text-slate-400"> / {tx.pot} POT</span> : null}
                      </td>
                      <td className="p-2.5 font-sans text-slate-300">
                        {tx.tierLabel || 'Pro-Ready Prospect'}
                      </td>
                      <td className="p-2.5 font-sans text-cyan-300">
                        {tx.collegeAlmaMater || 'Power-4 Program'}
                      </td>
                      <td className="p-2.5 text-slate-200 whitespace-nowrap">
                        {tx.contractSummary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: CAP-CASUALTY RELEASES & WAIVERS (DEDUPLICATED) */}
        {wireTab === 'RELEASES' && (
          <div data-testid="black-monday-releases-view" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              Deduplicated veteran cap-casualty cuts across cap-strapped franchises (0 overlap with Retirements). Signing any veteran immediately logs a new FA Signing!
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">PLAYER</th>
                    <th className="p-2.5">POS / AGE</th>
                    <th className="p-2.5">OVR</th>
                    <th className="p-2.5">FORMER TEAM</th>
                    <th className="p-2.5">PRIOR SALARY</th>
                    <th className="p-2.5">OLD TEAM DEAD CAP</th>
                    <th className="p-2.5">RELEASE NOTE</th>
                    <th className="p-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {visibleReleases.map((cc) => (
                    <tr key={cc.id} className="hover:bg-[#182235]/60">
                      <td className="p-2.5">
                        <button
                          type="button"
                          data-testid="clickable-person-name"
                          onClick={() =>
                            openPlayerDossier(
                              cc.player.id,
                              cc.player.name,
                              cc.player.pos,
                              cc.formerTeamAbbr,
                              cc.player.ovr
                            )
                          }
                          className="font-sans font-bold text-white hover:text-amber-300 underline decoration-slate-600 underline-offset-2 cursor-pointer"
                        >
                          {cc.player.name}
                        </button>
                      </td>
                      <td className="p-2.5 text-emerald-400">
                        {cc.player.pos} · Age {cc.player.age}
                      </td>
                      <td className="p-2.5 font-bold text-amber-300">{cc.player.ovr}</td>
                      <td className="p-2.5 text-slate-300">{cc.formerTeamAbbr}</td>
                      <td className="p-2.5 text-slate-200">{fmtM2(cc.priorSalaryM)}/yr</td>
                      <td className="p-2.5 text-rose-400">{fmtM2(cc.deadCapHitM)}</td>
                      <td className="p-2.5 font-sans text-slate-400">{cc.releaseReason}</td>
                      <td className="p-2.5 text-right whitespace-nowrap">
                        {cc.signedByUser ? (
                          <span className="text-emerald-400 font-bold">✓ Signed</span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`sign-cap-casualty-btn-${cc.id}`}
                            onClick={() => onSignCapCasualtyVeteran(cc)}
                            className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-[#060911] font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>✍️ Sign Vet</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: BLACK MONDAY FIRINGS */}
        {wireTab === 'FIRINGS' && (
          <div data-testid="black-monday-firings-view" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              Every fired Coach, Coordinator, GM, and Team President below enters the 350+ Free Agent Staff Database. Hiring any candidate logs a live Coaching &amp; Exec Hire!
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#1f2b3e]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="bg-[#060911] text-slate-400 uppercase text-[10px] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">NAME &amp; TAG</th>
                    <th className="p-2.5">ROLE</th>
                    <th className="p-2.5">FORMER TEAM</th>
                    <th className="p-2.5">GRADE</th>
                    <th className="p-2.5">SCHEME</th>
                    <th className="p-2.5">FIRING REASON</th>
                    <th className="p-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e] bg-[#0b101b]/70">
                  {visibleFirings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400 font-sans">
                        No Black Monday coaching or executive firings have been logged yet — Black Monday turnover occurs exclusively during <strong>Offseason Stage 1</strong> after a completed regular season.
                      </td>
                    </tr>
                  ) : (
                    visibleFirings.map((f) => {
                    const chip = getCoachOvrTierChip(f.rating);
                    return (
                      <tr key={f.id} className="hover:bg-[#182235]/60">
                        <td className="p-2.5">
                          <button
                            type="button"
                            data-testid="clickable-person-name"
                            onClick={() =>
                              openStaffDossier(
                                f.staffCandidateId,
                                f.name,
                                f.roleLabel,
                                f.formerTeamAbbr,
                                f.rating,
                                false
                              )
                            }
                            className="font-sans font-bold text-white hover:text-amber-300 underline decoration-rose-500/40 underline-offset-2 cursor-pointer"
                          >
                            {f.name}
                          </button>
                          <div className="text-[10px] text-rose-400 font-bold">
                            🔥 Seeking Redemption · Age {f.age}
                          </div>
                        </td>
                        <td className="p-2.5 text-emerald-400 font-bold">{f.roleLabel}</td>
                        <td className="p-2.5 text-slate-300">
                          {f.formerTeamAbbr} ({f.formerTeamName})
                        </td>
                        <td className="p-2.5">
                          {showExactCoachOvr ? (
                            <span
                              data-testid="coach-ovr-exact-badge"
                              data-fog-tier="false"
                              className="text-cyan-300 font-bold"
                            >
                              {f.rating} OVR
                            </span>
                          ) : (
                            <span
                              data-testid="coach-ovr-tier-chip"
                              data-fog-tier="true"
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${chip.badgeClass}`}
                            >
                              {chip.label}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 font-sans text-slate-300">{f.schemeFit}</td>
                        <td className="p-2.5 font-sans text-rose-300">{f.firingReason}</td>
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              data-testid={`hire-fired-staff-btn-${f.id}`}
                              onClick={() => onHireFiredStaffFromWire(f)}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-bold text-[11px] cursor-pointer"
                            >
                              👔 Hire Now
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openStaffDossier(
                                  f.staffCandidateId,
                                  f.name,
                                  f.roleLabel,
                                  f.formerTeamAbbr,
                                  f.rating,
                                  false
                                )
                              }
                              className="p-1.5 rounded bg-[#111827] hover:bg-[#1f2b3e] border border-[#1f2b3e] text-slate-300 cursor-pointer"
                              title="Interview in RPG Modal"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: RETIREMENTS (DEDUPLICATED PLAYERS, COACHES & EXECUTIVES) */}
        {wireTab === 'RETIREMENTS' && (
          <div data-testid="black-monday-retirements-view" className="space-y-3">
            <div className="text-xs font-mono text-slate-400">
              Showing {visibleRetirements.length} strictly deduplicated retiring players, coaches &amp; executives across all 32 teams (0 overlap with Cap-Casualty Releases).
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {visibleRetirements.slice(0, 32).map((ret) => {
                const dec = decisions[ret.entityId];
                return (
                  <div
                    key={ret.id}
                    className={`rounded-lg border p-3.5 space-y-2 ${
                      ret.isUserTeam
                        ? 'bg-amber-950/20 border-amber-500/50'
                        : 'bg-[#0b101b] border-[#1f2b3e]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5">
                          <span className="font-bold text-amber-300">
                            {ret.entityType} · {ret.posOrRole}
                          </span>
                          <span>·</span>
                          <span>
                            {ret.teamAbbr} · Age {ret.age}
                          </span>
                          {ret.isUserTeam && (
                            <span className="text-emerald-400 font-bold">★ YOUR CLUB</span>
                          )}
                        </div>
                        <button
                          type="button"
                          data-testid="clickable-person-name"
                          onClick={() =>
                            ret.entityType === 'PLAYER'
                              ? openPlayerDossier(
                                  ret.entityId,
                                  ret.name,
                                  ret.posOrRole,
                                  ret.teamAbbr,
                                  ret.ovr
                                )
                              : openStaffDossier(
                                  ret.entityId,
                                  ret.name,
                                  ret.posOrRole,
                                  ret.teamAbbr,
                                  ret.ovr,
                                  ret.isUserTeam
                                )
                          }
                          className="text-sm font-bold text-white hover:text-amber-300 underline decoration-slate-600 underline-offset-2 mt-1 cursor-pointer"
                        >
                          {ret.name}
                        </button>
                      </div>
                      <div className="text-right font-mono text-xs shrink-0 tabular-nums">
                        <div className="text-emerald-400 font-bold">
                          +{fmtM2(ret.capFreedM)} Cap Freed
                        </div>
                        <div className="text-[10px] text-rose-400">
                          {fmtM2(ret.deadCapM)} Dead Cap
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono tabular-nums bg-[#060911] border border-[#1f2b3e] rounded p-2 text-center">
                      <div>
                        <span className="text-slate-500 block">SEASONS</span>
                        <strong className="text-white">{ret.seasonsPlayed}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">G / GS</span>
                        <strong className="text-white">
                          {ret.careerGames}/{ret.careerStarts}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">ALL-UNION</span>
                        <strong className="text-amber-300">{ret.allUnionNods}x</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">RINGS</span>
                        <strong className="text-emerald-400">{ret.championshipRings}</strong>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-slate-300">{ret.careerStatLine}</div>

                    {ret.isUserTeam && ret.entityType === 'PLAYER' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {dec ? (
                          <span className="text-[11px] font-mono text-emerald-400 font-bold">
                            ✓ Decision Recorded: {dec.replace(/_/g, ' ')}
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onPitchOneMoreRun(ret.entityId)}
                              className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-[#060911] font-mono font-bold text-[11px] cursor-pointer"
                            >
                              🗣️ Pitch &apos;One More Run&apos; ($2.5M)
                            </button>
                            {onConvertRetireeToCoach && (
                              <button
                                type="button"
                                onClick={() => onConvertRetireeToCoach(ret.entityId)}
                                className="px-2.5 py-1.5 rounded bg-sky-500/20 hover:bg-sky-400 text-sky-300 hover:text-[#060911] border border-sky-500/40 font-mono font-bold text-[11px] cursor-pointer"
                              >
                                👔 Convert to Position Coach
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onInductRingOfHonor(ret.entityId)}
                              className="px-2.5 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono font-bold text-[11px] cursor-pointer"
                            >
                              🏛️ Induct into Team Ring of Honor
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
