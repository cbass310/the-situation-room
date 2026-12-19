import React, { useEffect, useMemo, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  X,
  Trophy,
  Activity,
  Shield,
  Tv,
  Play,
  Award,
  DollarSign,
  Stethoscope,
  ClipboardCheck,
  BarChart3,
  Clock,
  TrendingUp,
} from 'lucide-react';
import {
  LeagueState,
  PreGameOwnerDirectiveId,
  RpgNpcTarget,
  ScheduledGame,
} from './types';
import {
  buildMatchupPreviewDossier,
  buildPreGamePracticeAndMediaDossier,
  ensureExtendedGameBoxScore,
  formatCanonicalCalendarLabel,
} from './engine';
import type { LuxuryBoxVipGuestType } from './MatchdayCommandCenter';
import { ComicNoirAvatar, TeamCrestSVG, renderPersonAvatar } from './NoirSvgStudio';
import {
  BroadcastNetworkLogoSvg,
  resolveBroadcastNetworkBrand,
} from './broadcastNetworkBranding';
import {
  buildPreGameKeysToTheGame,
  resolveGameFilmRecords,
} from './broadcastFilmEngine';
import { PlayChalkboardModal } from './PlayChalkboardModal';
import { resolveBroadcastCrewForGame } from './SystemUpdate20Panels';
import { WinProbabilityChart } from './WinProbabilityChart';

// Shared horizontal Tale-of-the-Tape / Team Telemetry comparison bar
const ComparisonBarRow: React.FC<{
  label: string;
  awayValDisplay: string;
  homeValDisplay: string;
  awayNum: number;
  homeNum: number;
  higherIsBetter?: boolean;
  awayColor?: string;
  homeColor?: string;
  compact?: boolean;
  glow?: boolean;
}> = ({
  label,
  awayValDisplay,
  homeValDisplay,
  awayNum,
  homeNum,
  higherIsBetter = true,
  awayColor = '#38bdf8',
  homeColor = '#10b981',
  compact = false,
  glow = false,
}) => {
  const sum = Math.max(0.001, Math.abs(awayNum) + Math.abs(homeNum));
  const bothZero = awayNum === 0 && homeNum === 0;
  const awayPct = bothZero
    ? 50
    : Math.max(12, Math.min(88, Math.round((Math.abs(awayNum) / sum) * 100)));
  const homePct = 100 - awayPct;
  const awayWins = higherIsBetter ? awayNum > homeNum : awayNum < homeNum;
  const homeWins = higherIsBetter ? homeNum > awayNum : homeNum < awayNum;

  return (
    <div
      className={`${
        compact ? 'py-1.5' : 'py-2'
      } border-b border-[#1f2b3e]/75 last:border-b-0`}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums mb-1">
        <span
          className={`shrink-0 ${
            awayWins ? 'text-white font-extrabold' : 'text-slate-400 font-medium'
          }`}
        >
          {awayValDisplay}
        </span>
        <span className="text-[11px] font-sans font-semibold text-slate-300 tracking-wide text-center truncate">
          {label}
        </span>
        <span
          className={`shrink-0 ${
            homeWins ? 'text-white font-extrabold' : 'text-slate-400 font-medium'
          }`}
        >
          {homeValDisplay}
        </span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden bg-[#060911] gap-0.5 p-[1px] border border-[#1a2537]">
        <div
          style={{
            width: `${awayPct}%`,
            backgroundColor: awayColor,
            boxShadow: glow && awayWins ? `0 0 10px ${awayColor}88` : undefined,
          }}
          className={`gm-telemetry-bar h-full rounded-l-full ${
            awayWins ? 'opacity-100' : 'opacity-40'
          }`}
        />
        <div
          style={{
            width: `${homePct}%`,
            backgroundColor: homeColor,
            boxShadow: glow && homeWins ? `0 0 10px ${homeColor}88` : undefined,
          }}
          className={`gm-telemetry-bar h-full rounded-r-full ${
            homeWins ? 'opacity-100' : 'opacity-40'
          }`}
        />
      </div>
    </div>
  );
};

function computeTeamPasserRating(comp: number, att: number, yds: number, td: number, ints: number): number {
  if (att <= 0) return 0;
  const a = Math.max(0, Math.min(2.375, (comp / att - 0.3) * 5));
  const b = Math.max(0, Math.min(2.375, (yds / att - 3) * 0.25));
  const c = Math.max(0, Math.min(2.375, (td / att) * 20));
  const d = Math.max(0, Math.min(2.375, 2.375 - (ints / att) * 25));
  return ((a + b + c + d) / 6) * 100;
}

function parseTopSeconds(topStr: string): number {
  const [m, s] = String(topStr || '30:00').split(':').map((v) => Number(v) || 0);
  return m * 60 + s;
}

// ============================================================================
// 1. SIDE-BY-SIDE MATCHUP PREVIEW ("TALE OF THE TAPE") MODAL
// ============================================================================

interface MatchupPreviewTaleOfTapeModalProps {
  state: LeagueState;
  game: ScheduledGame;
  onClose: () => void;
  onOpenPreGameGate: (game: ScheduledGame) => void;
  onLaunchWatchLive: (game: ScheduledGame) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
}

export const MatchupPreviewTaleOfTapeModal: React.FC<MatchupPreviewTaleOfTapeModalProps> = ({
  state,
  game,
  onClose,
  onOpenPreGameGate,
  onLaunchWatchLive,
  onOpenRpgModal,
}) => {
  const preview = useMemo(() => buildMatchupPreviewDossier(state, game), [state, game]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { away, home } = preview;

  const openPerson = (
    entityType: 'PLAYER' | 'COACH',
    entityId: string,
    displayName: string,
    roleLabel: string,
    teamId: string
  ) => {
    const isUserClub = teamId === state.userTeamId;
    const resolvedType =
      entityType === 'COACH'
        ? isUserClub
          ? 'STAFF'
          : 'RIVAL_STAFF'
        : isUserClub
        ? 'PLAYER'
        : 'RIVAL_PLAYER';
    onOpenRpgModal({
      entityType: resolvedType,
      entityId,
      contextPayload: { displayName, roleLabel, teamId },
    });
  };

  return (
    <ModalPortal
      data-testid="matchup-preview-modal"
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-5xl max-h-[88dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b111d] border border-[#243248] shadow-2xl">
        {/* Broadcast Header */}
        <div className="shrink-0 px-5 py-4 bg-[#111827] border-b border-[#1f2b3e] flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-emerald-400">
              {game.week > state.seasonLength || state.phase === 'Playoffs'
                ? formatCanonicalCalendarLabel(state)
                : `Week ${preview.week}`}{' '}
              Tale of the Tape · {preview.broadcastLabel} · {preview.networkName}
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">
              {away.city} {away.name} at {home.city} {home.name}
            </h2>
          </div>
          <button
            type="button"
            data-testid="matchup-preview-close-btn"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#0b111d] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer transition"
            aria-label="Close Matchup Preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-6">
          {/* Team Hero Banner + Venue / Odds */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pb-5 border-b border-[#1f2b3e]">
            <div className="md:col-span-4 flex items-center gap-3.5">
              <TeamCrestSVG
                abbr={away.abbr}
                teamName={away.name}
                primaryColor={away.color}
                size={52}
              />
              <div>
                <div className="text-xs font-mono text-slate-400">
                  Away · {away.wins}-{away.losses}
                  {away.ties > 0 ? `-${away.ties}` : ''} · {away.postureLabel}
                </div>
                <div className="text-base font-bold text-white">
                  {away.city} {away.name}
                </div>
                <div className="text-xs font-mono tabular-nums text-sky-400 mt-0.5">
                  {away.ovr} OVR · {away.off} OFF · {away.def} DEF
                </div>
              </div>
            </div>

            <div className="md:col-span-4 text-center space-y-1 font-mono text-xs">
              <div className="text-slate-300 font-semibold">{preview.stadiumName}</div>
              <div className="text-slate-400">{preview.weatherLabel}</div>
              <div className="text-amber-300 font-bold tabular-nums pt-0.5">
                Line: {preview.spreadLabel} · O/U {preview.overUnder.toFixed(1)}
              </div>
            </div>

            <div className="md:col-span-4 flex items-center justify-end gap-3.5 text-right">
              <div>
                <div className="text-xs font-mono text-slate-400">
                  Home · {home.wins}-{home.losses}
                  {home.ties > 0 ? `-${home.ties}` : ''} · {home.postureLabel}
                </div>
                <div className="text-base font-bold text-white">
                  {home.city} {home.name}
                </div>
                <div className="text-xs font-mono tabular-nums text-emerald-400 mt-0.5">
                  {home.ovr} OVR · {home.off} OFF · {home.def} DEF
                </div>
              </div>
              <TeamCrestSVG
                abbr={home.abbr}
                teamName={home.name}
                primaryColor={home.color}
                size={52}
              />
            </div>
          </div>

          {/* 1. Side-by-Side Team Ratings Comparison Bars */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                Side-by-Side Ratings &amp; Statistical Comparison
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {away.abbr} vs. {home.abbr}
              </span>
            </div>
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg px-4 py-2">
              <ComparisonBarRow
                label="Canonical Team OVR"
                awayValDisplay={`${away.ovr} OVR`}
                homeValDisplay={`${home.ovr} OVR`}
                awayNum={away.ovr}
                homeNum={home.ovr}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Offense OVR"
                awayValDisplay={`${away.off} OFF`}
                homeValDisplay={`${home.off} OFF`}
                awayNum={away.off}
                homeNum={home.off}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Defense OVR"
                awayValDisplay={`${away.def} DEF`}
                homeValDisplay={`${home.def} DEF`}
                awayNum={away.def}
                homeNum={home.def}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Pass Protection vs. Pass Rush"
                awayValDisplay={`${away.passProGrade} Pro / ${away.passRushGrade} Rush`}
                homeValDisplay={`${home.passProGrade} Pro / ${home.passRushGrade} Rush`}
                awayNum={away.off + away.def}
                homeNum={home.off + home.def}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Run Game vs. Front Seven"
                awayValDisplay={`${away.runGameGrade} Run / ${away.frontSevenGrade} F7`}
                homeValDisplay={`${home.runGameGrade} Run / ${home.frontSevenGrade} F7`}
                awayNum={away.off}
                homeNum={home.off}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Points Per Game (NFU Rank)"
                awayValDisplay={`${away.ppg.toFixed(1)} PPG (#${away.ppgRank})`}
                homeValDisplay={`${home.ppg.toFixed(1)} PPG (#${home.ppgRank})`}
                awayNum={away.ppg}
                homeNum={home.ppg}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Points Allowed (NFU Rank)"
                awayValDisplay={`${away.pa.toFixed(1)} PA (#${away.paRank})`}
                homeValDisplay={`${home.pa.toFixed(1)} PA (#${home.paRank})`}
                awayNum={away.pa}
                homeNum={home.pa}
                higherIsBetter={false}
                awayColor={away.color}
                homeColor={home.color}
              />
              <ComparisonBarRow
                label="Total Offense (YPG)"
                awayValDisplay={`${away.totalYpg} YPG`}
                homeValDisplay={`${home.totalYpg} YPG`}
                awayNum={away.totalYpg}
                homeNum={home.totalYpg}
                awayColor={away.color}
                homeColor={home.color}
              />
            </div>
          </div>

          {/* 2. Head-to-Head Key Starters & Coaching Matchups (All Names Clickable) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400" />
                Head-to-Head Key Starters
              </h3>
              <div className="divide-y divide-[#1f2b3e] text-xs">
                {[
                  { label: 'Starting QB', a: away.qbStarter, h: home.qbStarter },
                  { label: 'Top Skill Weapon', a: away.skillStar, h: home.skillStar },
                  { label: 'Defensive Anchor', a: away.defStar, h: home.defStar },
                ].map((row) => (
                  <div key={row.label} className="py-2.5 grid grid-cols-12 items-center gap-2">
                    <div className="col-span-5">
                      <button
                        type="button"
                        onClick={() => openPerson('PLAYER', row.a.id, row.a.name, row.a.pos, away.teamId)}
                        className="text-left text-sky-300 hover:text-sky-200 hover:underline font-semibold cursor-pointer"
                      >
                        {row.a.name}
                      </button>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {away.abbr} {row.a.pos} · {row.a.ovr} OVR
                      </div>
                    </div>
                    <div className="col-span-2 text-center text-[11px] font-mono text-slate-500">
                      {row.label}
                    </div>
                    <div className="col-span-5 text-right">
                      <button
                        type="button"
                        onClick={() => openPerson('PLAYER', row.h.id, row.h.name, row.h.pos, home.teamId)}
                        className="text-right text-emerald-300 hover:text-emerald-200 hover:underline font-semibold cursor-pointer"
                      >
                        {row.h.name}
                      </button>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {home.abbr} {row.h.pos} · {row.h.ovr} OVR
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-amber-400" />
                Head Coach &amp; Coordinator Chess Match
              </h3>
              <div className="divide-y divide-[#1f2b3e] text-xs">
                {[
                  { label: 'Head Coach', a: away.hc, h: home.hc },
                  { label: 'Off. Coord', a: away.oc, h: home.oc },
                  { label: 'Def. Coord', a: away.dc, h: home.dc },
                ].map((row) => (
                  <div key={row.label} className="py-2.5 grid grid-cols-12 items-center gap-2">
                    <div className="col-span-5">
                      <button
                        type="button"
                        onClick={() => openPerson('COACH', row.a.id, row.a.name, row.a.role, away.teamId)}
                        className="text-left text-sky-300 hover:text-sky-200 hover:underline font-semibold cursor-pointer"
                      >
                        {row.a.name}
                      </button>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {away.abbr} · {row.a.rating} RTG
                      </div>
                    </div>
                    <div className="col-span-2 text-center text-[11px] font-mono text-slate-500">
                      {row.label}
                    </div>
                    <div className="col-span-5 text-right">
                      <button
                        type="button"
                        onClick={() => openPerson('COACH', row.h.id, row.h.name, row.h.role, home.teamId)}
                        className="text-right text-emerald-300 hover:text-emerald-200 hover:underline font-semibold cursor-pointer"
                      >
                        {row.h.name}
                      </button>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {home.abbr} · {row.h.rating} RTG
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 py-3.5 bg-[#111827] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0b111d] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold cursor-pointer transition whitespace-nowrap"
          >
            Back to Schedule
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="matchup-preview-open-pregame-btn"
              onClick={() => onOpenPreGameGate(game)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono text-xs font-bold cursor-pointer transition whitespace-nowrap"
            >
              📋 Open Pre-Kickoff Practice &amp; Media Predictions
            </button>
            <button
              type="button"
              data-testid="matchup-preview-watch-live-btn"
              onClick={() => onLaunchWatchLive(game)}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-bold cursor-pointer transition whitespace-nowrap"
            >
              🎬 Watch Live (Gamecast)
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 2. PRE-KICKOFF POP-UP GATE: PRACTICE REPORT, COACH OUTLOOK & 3 MEDIA PICKS
// ============================================================================

interface PreGamePracticeAndMediaGateModalProps {
  state: LeagueState;
  game: ScheduledGame;
  selectedDirective: PreGameOwnerDirectiveId;
  onSelectDirective: (directiveId: PreGameOwnerDirectiveId) => void;
  onConfirmSimulateNow: (directiveId: PreGameOwnerDirectiveId) => void;
  onConfirmWatchLive: (directiveId: PreGameOwnerDirectiveId) => void;
  onClose: () => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onHostLuxuryBoxVipGuest?: (guestType: LuxuryBoxVipGuestType) => void;
}

export const PreGamePracticeAndMediaGateModal: React.FC<PreGamePracticeAndMediaGateModalProps> = ({
  state,
  game,
  selectedDirective,
  onSelectDirective,
  onConfirmSimulateNow,
  onConfirmWatchLive,
  onClose,
  onOpenRpgModal,
  onHostLuxuryBoxVipGuest,
}) => {
  const dossier = useMemo(() => buildPreGamePracticeAndMediaDossier(state, game), [state, game]);
  const keysReport = useMemo(() => buildPreGameKeysToTheGame(state, game), [state, game]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { preview } = dossier;
  const userClub = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const hcStaff = state.staff.find((s) => s.id === 'hc' || s.role === 'HC');
  const ocStaff = state.staff.find((s) => s.id === 'oc' || s.role === 'OC');
  const dcStaff = state.staff.find((s) => s.id === 'dc' || s.role === 'DC');
  const effectiveSimEdge =
    dossier.simEdgePct +
    (selectedDirective === 'WIN_BONUS_POOL_250K' &&
    state.preGameDirectiveActive !== 'WIN_BONUS_POOL_250K'
      ? 4.5
      : 0);

  return (
    <ModalPortal
      data-testid="pregame-practice-media-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Pre-Kickoff Briefing"
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-5xl max-h-[88dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b111d] border border-[#243248] shadow-2xl">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 bg-[#111827] border-b border-[#1f2b3e] flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-amber-400">
              Pre-Kickoff Briefing · Week {dossier.week} · {preview.away.abbr} @ {preview.home.abbr} · {preview.spreadLabel} (O/U {preview.overUnder.toFixed(1)})
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">
              Weekly Practice Report, Coach Outlook &amp; Broadcast Media Predictions
            </h2>
          </div>
          <button
            type="button"
            data-testid="pregame-close-btn"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#0b111d] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer transition"
            aria-label="Close Pre-Game Gate"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-6">
          {/* SECTION 1: MON-FRI PRACTICE EXECUTION & POSITIONAL BREAKOUTS */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                1. Monday–Friday Practice Execution &amp; Positional Unit Grades
              </h3>
              <div className="text-xs font-mono tabular-nums text-slate-300">
                {dossier.practiceIntensityLabel} · Tier {dossier.practiceFacilityTier} HQ · Stamina{' '}
                <strong className="text-emerald-400">{dossier.starterStaminaPct}%</strong> · Sim Edge{' '}
                <strong className={effectiveSimEdge >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {effectiveSimEdge >= 0 ? '+' : ''}
                  {effectiveSimEdge.toFixed(1)}%
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {dossier.unitGrades.map((ug) => {
                const matchedCoach = state.staff.find(
                  (s) => s.id === ug.coachId || s.name === ug.coachName
                );
                const staffId = matchedCoach?.id || ug.coachId;
                return (
                  <button
                    key={ug.coachId}
                    type="button"
                    data-testid={`pregame-practice-card-${ug.coachId}`}
                    onClick={() =>
                      onOpenRpgModal({
                        entityType: 'STAFF',
                        entityId: staffId,
                        contextPayload: { displayName: ug.coachName, roleLabel: ug.roleTitle },
                      })
                    }
                    title={`Inspect ${ug.roleTitle}: ${ug.coachName}`}
                    className="bg-[#111827] hover:bg-[#141e32] border border-[#1f2b3e] hover:border-sky-400/55 rounded-lg p-3.5 space-y-2 text-left transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div className="space-y-1.5 w-full">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            data-testid={`pregame-practice-avatar-${ug.coachId}`}
                            className="shrink-0"
                          >
                            <ComicNoirAvatar
                              personId={staffId}
                              name={ug.coachName}
                              roleLabel={ug.roleTitle}
                              entityType="STAFF"
                              avatarCategory="COACH"
                              age={matchedCoach?.age ?? 41}
                              teamId={userClub?.id}
                              teamColor={userClub?.color || '#10b981'}
                              teamAbbr={userClub?.abbr}
                              wardrobeMode="COACH_HEADSET"
                              size="xs"
                              hideBottomStamp
                              className="!w-9 !h-9 !rounded-lg shrink-0"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-sky-300 group-hover:underline leading-snug">
                              {ug.coachName}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 leading-tight mt-0.5">
                              {ug.roleTitle}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-black text-emerald-400 tabular-nums shrink-0 whitespace-nowrap">
                          Grade {ug.grade}
                        </span>
                      </div>
                      <div className="text-xs text-slate-200 font-medium">{ug.drillName}</div>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      +{ug.xpBonus} XP to {ug.highlightPlayers.join(' & ')}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#111827] border border-[#1f2b3e] rounded-lg px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-300">
              <Stethoscope className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Medical Clearance ({dossier.medicalDirectorName}):</strong>{' '}
                {dossier.medicalNotes}
              </div>
            </div>
          </section>

          {/* SECTION 1B: BROADCAST "KEYS TO THE GAME" MISMATCH CARD & UNIT MATCHUP BARS */}
          <section
            data-testid="pregame-keys-to-the-game-card"
            className="space-y-3 pt-4 border-t border-[#1f2b3e]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400" />
                Keys to the Game · Broadcast Mismatch Scouting Card
              </h3>
              <span className="text-[11px] font-mono text-amber-300 font-bold">
                {keysReport.awayAbbr} @ {keysReport.homeAbbr} Unit Matchup Breakdown
              </span>
            </div>

            {/* 3 Auto-Generated Mismatch Bullets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {keysReport.bullets.map((b, idx) => (
                <div
                  key={b.id}
                  data-testid="pregame-key-bullet"
                  className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono font-black uppercase text-amber-300">
                      Key #{idx + 1} · {b.favoredTeamAbbr} Edge
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                      +{b.edgeDelta} OVR
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white leading-snug">{b.headline}</div>
                  <p className="text-[11px] text-slate-400 leading-snug">{b.detail}</p>
                </div>
              ))}
            </div>

            {/* Side-by-Side "When Away / Home Has the Ball" Unit Rating Bars */}
            <div
              data-testid="pregame-unit-matchup-bars"
              className="grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              {[
                {
                  title: `When ${keysReport.awayAbbr} Has the Ball`,
                  offColor: keysReport.awayColor,
                  defColor: keysReport.homeColor,
                  rows: keysReport.whenAwayHasBall,
                },
                {
                  title: `When ${keysReport.homeAbbr} Has the Ball`,
                  offColor: keysReport.homeColor,
                  defColor: keysReport.awayColor,
                  rows: keysReport.whenHomeHasBall,
                },
              ].map((panel) => (
                <div
                  key={panel.title}
                  className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3 space-y-2"
                >
                  <div className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                    {panel.title}
                  </div>
                  <div className="space-y-2">
                    {panel.rows.map((r) => (
                      <div key={r.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-slate-200 font-semibold">
                            {r.offLabel} <strong className="text-white">{r.offRating}</strong>
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              r.edgeDelta > 0
                                ? 'text-emerald-400'
                                : r.edgeDelta < 0
                                ? 'text-rose-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {r.edgeDelta > 0 ? `+${r.edgeDelta} Off` : r.edgeDelta < 0 ? `+${Math.abs(r.edgeDelta)} Def` : 'Even'}
                          </span>
                          <span className="text-slate-200 font-semibold">
                            <strong className="text-white">{r.defRating}</strong> {r.defLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 h-1.5">
                          <div className="bg-slate-800 rounded-l-full overflow-hidden flex justify-end">
                            <div
                              className="h-full rounded-l-full"
                              style={{
                                width: `${Math.min(100, Math.max(25, r.offRating))}%`,
                                backgroundColor: panel.offColor,
                              }}
                            />
                          </div>
                          <div className="bg-slate-800 rounded-r-full overflow-hidden">
                            <div
                              className="h-full rounded-r-full"
                              style={{
                                width: `${Math.min(100, Math.max(25, r.defRating))}%`,
                                backgroundColor: panel.defColor,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 2: HEAD COACH & COORDINATOR TACTICAL OUTLOOK */}
          <section className="space-y-3 pt-4 border-t border-[#1f2b3e]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-amber-400" />
                2. Coaching Staff Matchup Diagnosis
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Click any coach to inspect staff dossier
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                {
                  key: 'hc',
                  staffId: hcStaff?.id || 'hc',
                  age: hcStaff?.age ?? 48,
                  roleLabel: 'Head Coach',
                  coachName: dossier.hcName,
                  outlook: dossier.hcOutlook,
                  accentText: 'text-amber-300',
                  hoverBorder: 'hover:border-amber-400/55',
                },
                {
                  key: 'oc',
                  staffId: ocStaff?.id || 'oc',
                  age: ocStaff?.age ?? 42,
                  roleLabel: 'Offensive Coordinator',
                  coachName: dossier.ocName,
                  outlook: dossier.ocOutlook,
                  accentText: 'text-emerald-300',
                  hoverBorder: 'hover:border-emerald-400/55',
                },
                {
                  key: 'dc',
                  staffId: dcStaff?.id || 'dc',
                  age: dcStaff?.age ?? 44,
                  roleLabel: 'Defensive Coordinator',
                  coachName: dossier.dcName,
                  outlook: dossier.dcOutlook,
                  accentText: 'text-sky-300',
                  hoverBorder: 'hover:border-sky-400/55',
                },
              ].map((coachItem) => (
                <button
                  key={coachItem.key}
                  type="button"
                  data-testid={`pregame-diagnosis-card-${coachItem.key}`}
                  onClick={() =>
                    onOpenRpgModal({
                      entityType: 'STAFF',
                      entityId: coachItem.staffId,
                      contextPayload: {
                        displayName: coachItem.coachName,
                        roleLabel: coachItem.roleLabel,
                      },
                    })
                  }
                  title={`Inspect ${coachItem.roleLabel}: ${coachItem.coachName}`}
                  className={`bg-[#111827] hover:bg-[#141e32] border border-[#1f2b3e] ${coachItem.hoverBorder} rounded-lg p-3.5 space-y-2 text-left transition cursor-pointer group flex flex-col justify-start`}
                >
                  <div className="flex items-center gap-2.5 w-full">
                    <div
                      data-testid={`pregame-diagnosis-avatar-${coachItem.key}`}
                      className="shrink-0"
                    >
                      <ComicNoirAvatar
                        personId={coachItem.staffId}
                        name={coachItem.coachName}
                        roleLabel={coachItem.roleLabel}
                        entityType="STAFF"
                        avatarCategory="COACH"
                        age={coachItem.age}
                        teamId={userClub?.id}
                        teamColor={userClub?.color || '#10b981'}
                        teamAbbr={userClub?.abbr}
                        wardrobeMode="COACH_HEADSET"
                        size="xs"
                        hideBottomStamp
                        className="!w-[38px] !h-[38px] !rounded-lg shrink-0"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 leading-tight">
                        {coachItem.roleLabel}
                      </div>
                      <div
                        className={`font-mono text-xs font-bold ${coachItem.accentText} group-hover:underline leading-snug mt-0.5`}
                      >
                        {coachItem.coachName}
                      </div>
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{coachItem.outlook}</p>
                </button>
              ))}
            </div>
          </section>

          {/* SECTION 3: 3 NAMED MEDIA PERSONALITIES' SCORE PREDICTIONS */}
          <section
            data-testid="pregame-media-predictions-desk"
            className="space-y-3 pt-4 border-t border-[#1f2b3e]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Tv className="w-4 h-4 text-cyan-400" />
                3. Media Pick &apos;Em &amp; Broadcast Prediction Desk
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Click any analyst to open their Living World dossier
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {dossier.mediaPredictions.map((pred) => {
                const pickedUser = pred.predictedWinnerId === state.userTeamId;
                return (
                  <div
                    key={pred.analystId}
                    data-testid={`pregame-media-pick-${pred.analystId}`}
                    className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0">
                        {renderPersonAvatar({
                          name: pred.analystName,
                          roleLabel: pred.roleLabel,
                          entityType: 'MEDIA_PERSONALITY',
                          size: 'sm',
                          teamAbbr: pred.predictedWinnerAbbr,
                        })}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRpgModal({
                              entityType: 'MEDIA_PERSONALITY',
                              entityId: pred.analystId,
                              contextPayload: {
                                displayName: pred.analystName,
                                roleLabel: `${pred.roleLabel} · ${pred.outlet}`,
                              },
                            })
                          }
                          className="text-xs font-bold text-white hover:text-cyan-300 hover:underline text-left cursor-pointer truncate block"
                        >
                          {pred.analystName}
                        </button>
                        <div className="text-[11px] text-slate-400 truncate">{pred.outlet}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {pred.roleLabel} · {pred.stanceLabel}
                        </div>
                      </div>
                    </div>

                    <div className="py-2 px-3 rounded bg-[#0b111d] border border-[#1f2b3e] flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className={pickedUser ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                        Pick: {pred.predictedWinnerAbbr}
                      </span>
                      <span className="text-white font-bold">
                        {preview.away.abbr} {pred.predictedAwayScore} - {preview.home.abbr}{' '}
                        {pred.predictedHomeScore}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">&ldquo;{pred.rationale}&rdquo;</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 4: OWNER PRE-KICKOFF DIRECTIVE */}
          <section className="space-y-3 pt-4 border-t border-[#1f2b3e]">
            <h3 className="text-sm font-bold text-white">
              4. Owner Pre-Kickoff Locker Room &amp; Gameplan Directive
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'STANDARD_COACHING_PLAN' as PreGameOwnerDirectiveId,
                    title: '📋 Standard Coaching Staff Gameplan ($0)',
                    detail: 'Full trust in coordinator gameplan with zero extra cash outlay.',
                  },
                  {
                    id: 'WIN_BONUS_POOL_250K' as PreGameOwnerDirectiveId,
                    title: '💰 Pledge $250K Locker-Room Win Bonus Pool',
                    detail: '-$0.25M cash only if won → +4.5% Team Momentum & +8 Player Morale.',
                  },
                  {
                    id: 'CONSERVATIVE_SNAP_CAP' as PreGameOwnerDirectiveId,
                    title: '🛡️ Conservative Snap Cap & Injury Protection',
                    detail: 'Protects 1st-string stamina & routes extra live reps to 2nd-string youth.',
                  },
                ]
              ).map((opt) => {
                const active = selectedDirective === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`pregame-directive-${opt.id}`}
                    onClick={() => onSelectDirective(opt.id)}
                    className={`text-left p-3.5 rounded-lg border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-950/35 border-emerald-400 text-white'
                        : 'bg-[#111827] border-[#1f2b3e] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{opt.title}</div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      {opt.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 5 (Gamecast 3.0): PRE-KICKOFF OWNER'S LUXURY BOX VIP SUITE QUICK-PICK */}
          {onHostLuxuryBoxVipGuest && (
            <section
              data-testid="pregame-vip-suite-quickpick"
              className="space-y-2.5 pt-4 border-t border-[#1f2b3e]"
            >
              {(() => {
                const hostedEntry = (state.luxuryBoxHostLog || []).find(
                  (entry) => entry.seasonYear === state.seasonYear && entry.week === state.week
                );
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">
                        5. Owner&apos;s Luxury Box VIP Guest ({formatCanonicalCalendarLabel(state, true)})
                      </h3>
                      <span className="text-[11px] font-mono text-amber-300">
                        {hostedEntry
                          ? `✓ Hosted: ${hostedEntry.guestName}`
                          : 'Optional Pre-Kickoff Hospitality · 1 Guest per Matchday'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'MAYOR' as LuxuryBoxVipGuestType, label: '🏛️ Host Mayor', sub: '-$0.50M · +12% Mayor' },
                          { id: 'SWING_COUNCIL' as LuxuryBoxVipGuestType, label: '🗳️ Swing Council', sub: '-$0.50M · +18% Vote' },
                          { id: 'RIVAL_OWNER' as LuxuryBoxVipGuestType, label: '🤝 Rival Owner', sub: '-$0.75M · +14 Rel' },
                          { id: 'SPONSOR_CEO' as LuxuryBoxVipGuestType, label: '💰 Sponsor CEO', sub: '+$2.50M · +3% Fans' },
                        ]
                      ).map((vip) => (
                        <button
                          key={vip.id}
                          type="button"
                          disabled={Boolean(hostedEntry)}
                          onClick={() => onHostLuxuryBoxVipGuest(vip.id)}
                          className={`p-2.5 rounded-lg border text-left transition ${
                            hostedEntry
                              ? 'bg-[#0b111d] border-[#1f2b3e] opacity-55 cursor-not-allowed'
                              : 'bg-[#111827] hover:border-amber-400/70 border-[#1f2b3e] cursor-pointer'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{vip.label}</div>
                          <div className="text-[10px] font-mono text-emerald-400 mt-0.5">{vip.sub}</div>
                        </button>
                      ))}
                    </div>
                  </>
                );
              })()}
            </section>
          )}
        </div>

        {/* Bottom Launch Bar */}
        <div className="shrink-0 px-5 py-3.5 bg-[#111827] border-t border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0b111d] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 text-xs font-semibold cursor-pointer transition whitespace-nowrap"
          >
            Cancel
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="pregame-launch-gamecast-btn"
              onClick={() => onConfirmWatchLive(selectedDirective)}
              className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-bold cursor-pointer transition whitespace-nowrap"
            >
              Watch Live: Gamecast
            </button>
            <button
              type="button"
              data-testid="pregame-confirm-sim-btn"
              onClick={() => onConfirmSimulateNow(selectedDirective)}
              className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Simulate Game / Box Score</span>
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. POST-GAME BOX SCORE, STAT LEADERS, OWNER GAME BALL & GATE RECEIPT MODAL
// ============================================================================

interface PostGameBoxScoreRecapModalProps {
  state: LeagueState;
  game: ScheduledGame;
  onAwardGameBall: (gameId: string, mvpPlayerId: string, mvpName: string) => void;
  onCallAccountabilityMeeting?: (gameId: string, oppAbbr: string) => void;
  onClose: () => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onOpenPressPodium?: () => void;
}

export const PostGameBoxScoreRecapModal: React.FC<PostGameBoxScoreRecapModalProps> = ({
  state,
  game,
  onAwardGameBall,
  onCallAccountabilityMeeting,
  onClose,
  onOpenRpgModal,
  onOpenPressPodium: _onOpenPressPodium,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    'team_stats' | 'player_box' | 'scoring_plays' | 'win_prob'
  >('team_stats');
  const [accountabilityHeldLocal, setAccountabilityHeldLocal] = useState<boolean>(false);
  const [inspectedFilmPlayId, setInspectedFilmPlayId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const away = state.owners.find((o) => o.id === game.awayId) || state.owners[0];
  const home = state.owners.find((o) => o.id === game.homeId) || state.owners[1] || state.owners[0];
  const baseBox = game.boxScore;
  const ext = useMemo(() => ensureExtendedGameBoxScore(state, game), [state, game]);
  const filmRecords = useMemo(() => resolveGameFilmRecords(state, game), [state, game]);
  const networkBrand = useMemo(
    () => resolveBroadcastNetworkBrand(game.broadcastSlot, game.broadcastNetworkName),
    [game.broadcastSlot, game.broadcastNetworkName]
  );

  const venueName =
    home.id === state.userTeamId
      ? state.stadium?.name || `${home.city} Stadium`
      : home.stadiumName || `${home.city} Stadium`;

  const awayQ = baseBox?.awayQ || [7, 7, 3, 3];
  const homeQ = baseBox?.homeQ || [7, 7, 7, 3];
  const wentOT = Boolean(baseBox?.wentOT);
  const awayOt = wentOT ? Math.max(0, game.awayScore - awayQ.reduce((a, b) => a + b, 0)) : 0;
  const homeOt = wentOT ? Math.max(0, game.homeScore - homeQ.reduce((a, b) => a + b, 0)) : 0;

  const gameBallAlreadyAwarded = Boolean(ext.gameBallAwardedToPlayerId);
  const userInvolved = game.homeId === state.userTeamId || game.awayId === state.userTeamId;
  const userIsHome = game.homeId === state.userTeamId;
  const userScoreFinal = userIsHome ? game.homeScore : game.awayScore;
  const oppScoreFinal = userIsHome ? game.awayScore : game.homeScore;
  const userWonGame = userInvolved && userScoreFinal > oppScoreFinal;
  const userLostGame = userInvolved && userScoreFinal < oppScoreFinal;
  const oppTeamAbbr = userIsHome ? away.abbr : home.abbr;

  // Strictly resolve Game Ball recipient from USER's roster (never an opponent player!)
  const userTopLeader = userIsHome
    ? ext.categoryLeaders.home.passing
    : ext.categoryLeaders.away.passing;
  const userRosterFallback = [...(state.roster || [])].sort((a, b) => b.ovr - a.ovr)[0];
  const mvpIsOnUserRoster =
    ext.mvp.teamId === state.userTeamId &&
    state.roster.some((p) => p.id === ext.mvp.playerId || p.name === ext.mvp.name);
  const gameBallRecipientId = mvpIsOnUserRoster
    ? ext.mvp.playerId
    : state.roster.find((p) => p.id === userTopLeader.playerId || p.name === userTopLeader.name)
        ?.id ||
      userRosterFallback?.id ||
      ext.mvp.playerId;
  const gameBallRecipientName = mvpIsOnUserRoster
    ? ext.mvp.name
    : state.roster.find((p) => p.id === gameBallRecipientId)?.name ||
      userRosterFallback?.name ||
      userTopLeader.name;
  const accountabilityAlreadyHeld =
    accountabilityHeldLocal ||
    Boolean(
      (state.activeFlags as Record<string, unknown> | undefined)?.[`accountability_${game.id}`]
    );

  const nextWeekDisplay =
    state.phase === 'Regular Season' ? Math.min(state.seasonLength, state.week) : state.week;

  const openPlayerDossier = (playerId: string, name: string, pos: string, teamId: string) => {
    onOpenRpgModal({
      entityType: 'PLAYER',
      entityId: playerId,
      contextPayload: { displayName: name, roleLabel: pos, teamId },
    });
  };

  // Precompute TEAM totals for ESPN-style side-by-side Box Score tables
  const buildTeamBoxTotals = (box: typeof ext.playerBoxScore.away) => {
    const passComp = box.passing.reduce((s, p) => s + p.comp, 0);
    const passAtt = box.passing.reduce((s, p) => s + p.att, 0);
    const passYds = box.passing.reduce((s, p) => s + p.yds, 0);
    const passTd = box.passing.reduce((s, p) => s + p.td, 0);
    const passInt = box.passing.reduce((s, p) => s + p.int, 0);
    const passAvg = passAtt > 0 ? passYds / passAtt : 0;
    const passRtg = computeTeamPasserRating(passComp, passAtt, passYds, passTd, passInt);

    const rushCar = box.rushing.reduce((s, r) => s + r.car, 0);
    const rushYds = box.rushing.reduce((s, r) => s + r.yds, 0);
    const rushTd = box.rushing.reduce((s, r) => s + r.td, 0);
    const rushAvg = rushCar > 0 ? rushYds / rushCar : 0;
    const rushLng = box.rushing.reduce((m, r) => Math.max(m, r.lng), 0);

    const recRec = box.receiving.reduce((s, r) => s + r.rec, 0);
    const recTgt = box.receiving.reduce((s, r) => s + r.tgt, 0);
    const recYds = box.receiving.reduce((s, r) => s + r.yds, 0);
    const recTd = box.receiving.reduce((s, r) => s + r.td, 0);
    const recYac = box.receiving.reduce((s, r) => s + r.yac, 0);
    const recAvg = recRec > 0 ? recYds / recRec : 0;

    const defTkl = box.defense.reduce((s, d) => s + d.tkl, 0);
    const defSck = box.defense.reduce((s, d) => s + d.sacks, 0);
    const defTfl = box.defense.reduce((s, d) => s + d.tfl, 0);
    const defInt = box.defense.reduce((s, d) => s + d.int, 0);
    const defPd = box.defense.reduce((s, d) => s + d.pd, 0);

    return {
      pass: { comp: passComp, att: passAtt, yds: passYds, avg: passAvg, td: passTd, int: passInt, rtg: passRtg },
      rush: { car: rushCar, yds: rushYds, avg: rushAvg, td: rushTd, lng: rushLng },
      rec: { rec: recRec, tgt: recTgt, yds: recYds, avg: recAvg, td: recTd, yac: recYac },
      def: { tkl: defTkl, sck: defSck, tfl: defTfl, int: defInt, pd: defPd },
    };
  };

  const awayTotals = useMemo(
    () => buildTeamBoxTotals(ext.playerBoxScore.away),
    [ext.playerBoxScore.away]
  );
  const homeTotals = useMemo(
    () => buildTeamBoxTotals(ext.playerBoxScore.home),
    [ext.playerBoxScore.home]
  );

  // Biggest Win Probability swing play for the dedicated Win Probability tab
  const biggestSwingPlay = useMemo(() => {
    if (!filmRecords.length) return null;
    return [...filmRecords].sort(
      (a, b) => Math.abs(b.possWpDeltaPct) - Math.abs(a.possWpDeltaPct)
    )[0];
  }, [filmRecords]);

  const awayThirdPct = Math.round(
    (ext.extendedTeamStats.away.thirdDownMade /
      Math.max(1, ext.extendedTeamStats.away.thirdDownAtt)) *
      100
  );
  const homeThirdPct = Math.round(
    (ext.extendedTeamStats.home.thirdDownMade /
      Math.max(1, ext.extendedTeamStats.home.thirdDownAtt)) *
      100
  );

  return (
    <ModalPortal
      data-testid="postgame-boxscore-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Post-Game Final Box Score"
      backdropClassName="bg-black/82 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div
        className="gm-modal-surface w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#090e18] border border-[#243248] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        style={{
          borderTopWidth: '3px',
          borderTopColor: networkBrand.accentHex,
        }}
      >
        {/* A. TERMINAL SOFTWARE MATCHUP HEADER & 4-TAB BAR */}
        <div
          data-testid="postgame-terminal-header"
          className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-[#1f2b3e] space-y-2.5 shrink-0"
          style={{
            background: `linear-gradient(180deg, ${networkBrand.glowRgba} 0%, rgba(15, 23, 38, 0.96) 55%, #0d1422 100%)`,
          }}
        >
          {/* Top Broadcast Telemetry Strip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                data-testid="postgame-network-pill"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold tracking-wider uppercase border shrink-0"
                style={{
                  backgroundColor: networkBrand.badgeBgRgba,
                  borderColor: networkBrand.softBorderHex,
                  color: networkBrand.textHex,
                }}
              >
                <BroadcastNetworkLogoSvg networkId={networkBrand.id} size={16} />
                <span>
                  {networkBrand.shortName} · {wentOT ? 'FINAL / OT' : 'FINAL'}
                </span>
              </span>
              <span className="text-[11px] font-mono text-slate-300 truncate">
                Final Score ·{' '}
                {game.week > state.seasonLength || state.phase === 'Playoffs'
                  ? game.broadcastNetworkName || formatCanonicalCalendarLabel(state)
                  : `Week ${game.week}`}{' '}
                · {venueName}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#0b111d]/90 hover:bg-slate-800 border border-[#243248] text-slate-300 hover:text-white cursor-pointer transition shrink-0"
              aria-label="Close Post-Game Box Score"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Centered Hero Scoreboard */}
          <div
            data-testid="postgame-hero-scoreboard"
            className="grid grid-cols-12 items-center gap-2 bg-[#070b13]/85 border border-[#1d2a3d] rounded-xl px-3 sm:px-5 py-2.5"
          >
            {/* Away Club */}
            <div className="col-span-5 flex items-center gap-2.5 sm:gap-3.5 min-w-0">
              <div
                className="shrink-0 rounded-xl p-1 border"
                style={{
                  borderColor: `${away.color}66`,
                  background: `linear-gradient(135deg, ${away.color}26, rgba(6,9,17,0.9))`,
                }}
              >
                <TeamCrestSVG abbr={away.abbr} teamName={away.name} primaryColor={away.color} size={44} />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-black text-white leading-tight truncate">
                  {away.city} {away.name}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                  <span className="text-slate-200 font-bold">
                    {away.wins}-{away.losses}
                    {(away.ties || 0) > 0 ? `-${away.ties}` : ''}
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="uppercase tracking-wider text-[10px]">AWAY</span>
                </div>
              </div>
            </div>

            {/* Center Final Score Readout */}
            <div className="col-span-2 flex flex-col items-center justify-center font-mono tabular-nums">
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-white whitespace-nowrap leading-none">
                <span
                  className={
                    game.awayScore >= game.homeScore ? 'text-emerald-400' : 'text-slate-400'
                  }
                >
                  {game.awayScore}
                </span>
                <span className="text-slate-600 mx-1.5">-</span>
                <span
                  className={
                    game.homeScore >= game.awayScore ? 'text-emerald-400' : 'text-slate-400'
                  }
                >
                  {game.homeScore}
                </span>
              </div>
              <span className="mt-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-[10px] font-extrabold tracking-widest text-amber-300 uppercase">
                {wentOT ? 'FINAL / OT' : 'FINAL'}
              </span>
            </div>

            {/* Home Club */}
            <div className="col-span-5 flex items-center justify-end gap-2.5 sm:gap-3.5 min-w-0 text-right">
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-black text-white leading-tight truncate">
                  {home.city} {home.name}
                </div>
                <div className="flex items-center justify-end gap-1.5 text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                  <span className="uppercase tracking-wider text-[10px]">HOME</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-200 font-bold">
                    {home.wins}-{home.losses}
                    {(home.ties || 0) > 0 ? `-${home.ties}` : ''}
                  </span>
                </div>
              </div>
              <div
                className="shrink-0 rounded-xl p-1 border"
                style={{
                  borderColor: `${home.color}66`,
                  background: `linear-gradient(135deg, ${home.color}26, rgba(6,9,17,0.9))`,
                }}
              >
                <TeamCrestSVG abbr={home.abbr} teamName={home.name} primaryColor={home.color} size={44} />
              </div>
            </div>
          </div>

          {/* Clean 4-Tab Pill Bar */}
          <div
            data-testid="postgame-boxscore-tabs-row"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <div className="inline-flex flex-wrap items-center gap-1 bg-[#060911] p-1 rounded-lg border border-[#1f2b3e]">
              {(
                [
                  { id: 'team_stats', label: 'Overview', testId: 'postgame-subtab-team_stats' },
                  { id: 'player_box', label: 'Box Score', testId: 'postgame-subtab-player_box' },
                  {
                    id: 'scoring_plays',
                    label: 'Scoring Summary',
                    testId: 'postgame-subtab-scoring_plays',
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={tab.testId}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-md font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    activeSubTab === tab.id
                      ? 'bg-emerald-500 text-[#060911] shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                data-testid="postgame-toggle-wp-btn"
                aria-expanded={activeSubTab === 'win_prob'}
                onClick={() =>
                  setActiveSubTab((prev) => (prev === 'win_prob' ? 'team_stats' : 'win_prob'))
                }
                className={`px-3.5 py-1.5 rounded-md font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeSubTab === 'win_prob'
                    ? 'bg-cyan-400 text-[#060911] shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                Win Probability
              </button>
            </div>
            <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-slate-400">
              <span>{networkBrand.displayName}</span>
            </div>
          </div>
        </div>

        {/* B. SCROLLABLE BODY (LINESCORE STRIP + ACTIVE TAB VIEW) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 py-3.5 space-y-4">
          {/* Full-Width Linescore Breakdown Strip */}
          <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
            <table
              data-testid="postgame-linescore-table"
              className="w-full text-center font-mono text-xs tabular-nums border-collapse"
            >
              <thead>
                <tr className="bg-[#080c15] text-[10px] uppercase tracking-wider text-slate-400 border-b border-[#1f2b3e]">
                  <th className="py-1.5 px-3 text-left font-bold">CLUB</th>
                  <th className="py-1.5 px-2.5 w-14">Q1</th>
                  <th className="py-1.5 px-2.5 w-14">Q2</th>
                  <th className="py-1.5 px-2.5 w-14">Q3</th>
                  <th className="py-1.5 px-2.5 w-14">Q4</th>
                  {wentOT && <th className="py-1.5 px-2.5 w-14 text-amber-300">OT</th>}
                  <th className="py-1.5 px-3.5 w-20 text-right font-bold text-slate-200">FINAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2538]">
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-2 px-3 text-left">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-1 h-4 rounded-full shrink-0"
                        style={{ backgroundColor: away.color }}
                      />
                      <TeamCrestSVG
                        abbr={away.abbr}
                        teamName={away.name}
                        primaryColor={away.color}
                        size={18}
                      />
                      <span className="font-sans font-bold text-white">{away.city} {away.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({away.abbr})</span>
                    </div>
                  </td>
                  {awayQ.slice(0, 4).map((q, i) => (
                    <td key={i} className="py-2 px-2.5 text-slate-300">
                      {q}
                    </td>
                  ))}
                  {wentOT && <td className="py-2 px-2.5 text-amber-300 font-bold">{awayOt}</td>}
                  <td
                    className={`py-2 px-3.5 text-right text-sm font-black ${
                      game.awayScore >= game.homeScore ? 'text-emerald-400' : 'text-slate-300'
                    }`}
                  >
                    {game.awayScore}
                  </td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-2 px-3 text-left">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-1 h-4 rounded-full shrink-0"
                        style={{ backgroundColor: home.color }}
                      />
                      <TeamCrestSVG
                        abbr={home.abbr}
                        teamName={home.name}
                        primaryColor={home.color}
                        size={18}
                      />
                      <span className="font-sans font-bold text-white">{home.city} {home.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({home.abbr})</span>
                    </div>
                  </td>
                  {homeQ.slice(0, 4).map((q, i) => (
                    <td key={i} className="py-2 px-2.5 text-slate-300">
                      {q}
                    </td>
                  ))}
                  {wentOT && <td className="py-2 px-2.5 text-amber-300 font-bold">{homeOt}</td>}
                  <td
                    className={`py-2 px-3.5 text-right text-sm font-black ${
                      game.homeScore >= game.awayScore ? 'text-emerald-400' : 'text-slate-300'
                    }`}
                  >
                    {game.homeScore}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* TAB 1: OVERVIEW (2-COLUMN TEAM TELEMETRY + MVP & TOP PERFORMERS) */}
          <div key={activeSubTab} className="gm-view-enter">
          {activeSubTab === 'team_stats' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Column: Team Telemetry Glowing Bars */}
              <div
                data-testid="postgame-team-stats-bars"
                className="lg:col-span-6 bg-[#0e1524] border border-[#1f2b3e] rounded-xl p-4"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[#1f2b3e]">
                  <div className="flex items-center gap-2 text-xs font-mono font-extrabold text-cyan-300 uppercase tracking-wider">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Team Telemetry
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-200">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: away.color }}
                      />
                      {away.abbr}
                    </span>
                    <span className="text-slate-600">vs</span>
                    <span className="inline-flex items-center gap-1.5 text-slate-200">
                      {home.abbr}
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: home.color }}
                      />
                    </span>
                  </div>
                </div>

                <div>
                  <ComparisonBarRow
                    compact
                    glow
                    label="Total Yards"
                    awayValDisplay={`${ext.extendedTeamStats.away.totalYds}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.totalYds}`}
                    awayNum={ext.extendedTeamStats.away.totalYds}
                    homeNum={ext.extendedTeamStats.home.totalYds}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Passing Yards"
                    awayValDisplay={`${ext.extendedTeamStats.away.passYds}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.passYds}`}
                    awayNum={ext.extendedTeamStats.away.passYds}
                    homeNum={ext.extendedTeamStats.home.passYds}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Rushing Yards"
                    awayValDisplay={`${ext.extendedTeamStats.away.rushYds}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.rushYds}`}
                    awayNum={ext.extendedTeamStats.away.rushYds}
                    homeNum={ext.extendedTeamStats.home.rushYds}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="1st Downs"
                    awayValDisplay={`${ext.extendedTeamStats.away.firstDowns}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.firstDowns}`}
                    awayNum={ext.extendedTeamStats.away.firstDowns}
                    homeNum={ext.extendedTeamStats.home.firstDowns}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="3rd-Down Efficiency"
                    awayValDisplay={`${ext.extendedTeamStats.away.thirdDownMade}/${ext.extendedTeamStats.away.thirdDownAtt} (${awayThirdPct}%)`}
                    homeValDisplay={`${ext.extendedTeamStats.home.thirdDownMade}/${ext.extendedTeamStats.home.thirdDownAtt} (${homeThirdPct}%)`}
                    awayNum={awayThirdPct}
                    homeNum={homeThirdPct}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="4th-Down Efficiency"
                    awayValDisplay={`${ext.extendedTeamStats.away.fourthDownMade}/${ext.extendedTeamStats.away.fourthDownAtt}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.fourthDownMade}/${ext.extendedTeamStats.home.fourthDownAtt}`}
                    awayNum={ext.extendedTeamStats.away.fourthDownMade}
                    homeNum={ext.extendedTeamStats.home.fourthDownMade}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Turnovers"
                    awayValDisplay={`${ext.extendedTeamStats.away.turnovers}`}
                    homeValDisplay={`${ext.extendedTeamStats.home.turnovers}`}
                    awayNum={ext.extendedTeamStats.away.turnovers}
                    homeNum={ext.extendedTeamStats.home.turnovers}
                    higherIsBetter={false}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Sacks / Pressures"
                    awayValDisplay={`${ext.extendedTeamStats.away.sacks} SCK · ${ext.extendedTeamStats.away.qbPressures} PRS`}
                    homeValDisplay={`${ext.extendedTeamStats.home.sacks} SCK · ${ext.extendedTeamStats.home.qbPressures} PRS`}
                    awayNum={
                      ext.extendedTeamStats.away.sacks +
                      ext.extendedTeamStats.away.qbPressures * 0.25
                    }
                    homeNum={
                      ext.extendedTeamStats.home.sacks +
                      ext.extendedTeamStats.home.qbPressures * 0.25
                    }
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Penalties"
                    awayValDisplay={`${ext.extendedTeamStats.away.penalties} (${ext.extendedTeamStats.away.penaltyYds} yds)`}
                    homeValDisplay={`${ext.extendedTeamStats.home.penalties} (${ext.extendedTeamStats.home.penaltyYds} yds)`}
                    awayNum={ext.extendedTeamStats.away.penaltyYds}
                    homeNum={ext.extendedTeamStats.home.penaltyYds}
                    higherIsBetter={false}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                  <ComparisonBarRow
                    compact
                    glow
                    label="Time of Possession"
                    awayValDisplay={ext.extendedTeamStats.away.timeOfPossession}
                    homeValDisplay={ext.extendedTeamStats.home.timeOfPossession}
                    awayNum={parseTopSeconds(ext.extendedTeamStats.away.timeOfPossession)}
                    homeNum={parseTopSeconds(ext.extendedTeamStats.home.timeOfPossession)}
                    awayColor={away.color}
                    homeColor={home.color}
                  />
                </div>
              </div>

              {/* Right Column: Prominent MVP Card + Top Performers Portrait Chips */}
              <div className="lg:col-span-6 space-y-3.5">
                {/* Player of the Game (MVP) Card */}
                <div
                  data-testid="postgame-mvp-card"
                  className="bg-gradient-to-br from-[#182236] via-[#101829] to-[#0a0f1a] border border-amber-500/45 rounded-xl p-4 space-y-3 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 pb-2">
                    <div className="flex items-center gap-2 text-xs font-mono font-black text-amber-300 uppercase tracking-wider">
                      <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      Player of the Game (MVP)
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 font-mono text-[10px] font-bold">
                      {ext.mvp.teamAbbr} · {ext.mvp.pos}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div
                      data-testid="postgame-mvp-portrait"
                      className="shrink-0 rounded-xl p-0.5 border-2 border-amber-400/65 shadow-md"
                    >
                      <ComicNoirAvatar
                        personId={ext.mvp.playerId || ext.mvp.name}
                        name={ext.mvp.name}
                        roleLabel={ext.mvp.pos}
                        entityType="PLAYER"
                        avatarCategory="PLAYER"
                        age={26}
                        teamColor={ext.mvp.teamId === home.id ? home.color : away.color}
                        teamAbbr={ext.mvp.teamAbbr}
                        size="lg"
                        hideBottomStamp
                        className="!w-[72px] !h-[72px] sm:!w-20 sm:!h-20"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          openPlayerDossier(
                            ext.mvp.playerId,
                            ext.mvp.name,
                            ext.mvp.pos,
                            ext.mvp.teamId
                          )
                        }
                        className="text-lg sm:text-xl font-black text-white hover:text-amber-300 hover:underline cursor-pointer text-left leading-tight truncate block w-full"
                      >
                        {ext.mvp.name}
                      </button>
                      <div className="text-[11px] font-mono text-slate-300">
                        {ext.mvp.teamId === home.id
                          ? `${home.city} ${home.name}`
                          : `${away.city} ${away.name}`}
                      </div>
                      <div
                        data-testid="postgame-modal-mvp-statline"
                        className="text-xs font-mono font-bold tabular-nums text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5 leading-snug"
                      >
                        {ext.mvp.statLine}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top Performers Portrait Chips (Passing, Rushing, Receiving, Defense) */}
                <div
                  data-testid="postgame-category-leaders"
                  className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#1f2b3e]">
                    <span className="text-xs font-mono font-extrabold text-slate-200 uppercase tracking-wider">
                      Top Performers
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {away.abbr} vs. {home.abbr}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(
                      [
                        {
                          label: 'PASS',
                          a: ext.categoryLeaders.away.passing,
                          h: ext.categoryLeaders.home.passing,
                          pos: 'QB',
                        },
                        {
                          label: 'RUSH',
                          a: ext.categoryLeaders.away.rushing,
                          h: ext.categoryLeaders.home.rushing,
                          pos: 'RB',
                        },
                        {
                          label: 'REC',
                          a: ext.categoryLeaders.away.receiving,
                          h: ext.categoryLeaders.home.receiving,
                          pos: 'WR',
                        },
                        {
                          label: 'DEF',
                          a: ext.categoryLeaders.away.defense,
                          h: ext.categoryLeaders.home.defense,
                          pos: 'DEF',
                        },
                      ] as const
                    ).map((cat) => (
                      <div
                        key={cat.label}
                        className="grid grid-cols-11 gap-2 items-center bg-[#090e18] border border-[#1a2538] rounded-lg px-2.5 py-1.5"
                      >
                        {/* Away Top Performer Chip */}
                        <div className="col-span-5 flex items-center gap-2 min-w-0">
                          <ComicNoirAvatar
                            personId={cat.a.playerId || cat.a.name}
                            name={cat.a.name}
                            roleLabel={cat.pos}
                            entityType="PLAYER"
                            avatarCategory="PLAYER"
                            age={25}
                            teamColor={away.color}
                            teamAbbr={away.abbr}
                            size="sm"
                            hideBottomStamp
                            className="!w-8 !h-8 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                openPlayerDossier(cat.a.playerId, cat.a.name, cat.pos, away.id)
                              }
                              className="text-xs font-bold text-sky-300 hover:text-white hover:underline cursor-pointer truncate block w-full text-left"
                            >
                              {cat.a.name}
                            </button>
                            <div className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                              {cat.a.summary}
                            </div>
                          </div>
                        </div>

                        {/* Category Pill */}
                        <div className="col-span-1 flex justify-center">
                          <span className="px-1.5 py-0.5 rounded bg-[#131d30] border border-[#243248] font-mono text-[9px] font-extrabold text-slate-300 tracking-wider">
                            {cat.label}
                          </span>
                        </div>

                        {/* Home Top Performer Chip */}
                        <div className="col-span-5 flex items-center justify-end gap-2 min-w-0 text-right">
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                openPlayerDossier(cat.h.playerId, cat.h.name, cat.pos, home.id)
                              }
                              className="text-xs font-bold text-emerald-300 hover:text-white hover:underline cursor-pointer truncate block w-full text-right"
                            >
                              {cat.h.name}
                            </button>
                            <div className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                              {cat.h.summary}
                            </div>
                          </div>
                          <ComicNoirAvatar
                            personId={cat.h.playerId || cat.h.name}
                            name={cat.h.name}
                            roleLabel={cat.pos}
                            entityType="PLAYER"
                            avatarCategory="PLAYER"
                            age={25}
                            teamColor={home.color}
                            teamAbbr={home.abbr}
                            size="sm"
                            hideBottomStamp
                            className="!w-8 !h-8 shrink-0"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Compact Media Prediction Receipt */}
                {ext.mediaPredictionsResult && (
                  <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-cyan-300">
                      {ext.mediaPredictionsResult.headline}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {ext.mediaPredictionsResult.picks
                        .map(
                          (p) =>
                            `${p.analystName.split(' ')[0]} (${p.predictedWinnerAbbr} ${p.predictedAwayScore}-${p.predictedHomeScore})`
                        )
                        .join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ESPN-STYLE 2-COLUMN SIDE-BY-SIDE BOX SCORE TABLES */}
          {activeSubTab === 'player_box' && (
            <div
              data-testid="postgame-player-boxscore-tables"
              className="space-y-4"
            >
              {/* Side-by-Side Club Header Banner */}
              <div
                data-testid="postgame-espn-side-by-side-box"
                className="grid grid-cols-1 lg:grid-cols-2 gap-4"
              >
                {/* PASSING — AWAY vs HOME */}
                {(
                  [
                    {
                      team: away,
                      box: ext.playerBoxScore.away,
                      totals: awayTotals,
                      sideLabel: 'AWAY',
                    },
                    {
                      team: home,
                      box: ext.playerBoxScore.home,
                      totals: homeTotals,
                      sideLabel: 'HOME',
                    },
                  ] as const
                ).map(({ team, box, totals, sideLabel }) => (
                  <div
                    key={`${team.id}-column`}
                    data-testid={`postgame-box-col-${sideLabel.toLowerCase()}`}
                    className="space-y-3.5"
                  >
                    {/* Club Header Pill */}
                    <div
                      className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#0e1524] border border-[#1f2b3e]"
                      style={{ borderLeftWidth: '4px', borderLeftColor: team.color }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamCrestSVG
                          abbr={team.abbr}
                          teamName={team.name}
                          primaryColor={team.color}
                          size={22}
                        />
                        <span className="font-bold text-sm text-white truncate">
                          {team.city} {team.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                        {sideLabel} · {team.abbr}
                      </span>
                    </div>

                    {/* 1. PASSING TABLE */}
                    <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#090e18] border-b border-[#1f2b3e] flex items-center justify-between">
                        <span className="font-mono text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">
                          {team.abbr} Passing
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-mono text-[11px] tabular-nums">
                          <thead>
                            <tr className="text-slate-400 border-b border-[#1a2538] text-[10px]">
                              <th className="py-1.5 px-3 font-semibold">PLAYER</th>
                              <th className="py-1.5 px-2 text-right">C/ATT</th>
                              <th className="py-1.5 px-2 text-right">YDS</th>
                              <th className="py-1.5 px-2 text-right">AVG</th>
                              <th className="py-1.5 px-2 text-right">TD</th>
                              <th className="py-1.5 px-2 text-right">INT</th>
                              <th className="py-1.5 px-3 text-right">RTG</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#182234]">
                            {box.passing.map((p) => (
                              <tr key={`${team.id}-${p.playerId}-pass`} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => openPlayerDossier(p.playerId, p.name, p.pos, team.id)}
                                    className="text-white hover:text-emerald-300 hover:underline cursor-pointer font-medium text-left"
                                  >
                                    {p.name}
                                  </button>
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {p.comp}/{p.att}
                                </td>
                                <td className="py-1.5 px-2 text-right text-white font-bold">{p.yds}</td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {(p.att > 0 ? p.yds / p.att : 0).toFixed(1)}
                                </td>
                                <td className="py-1.5 px-2 text-right text-emerald-400">{p.td}</td>
                                <td className="py-1.5 px-2 text-right text-rose-400">{p.int}</td>
                                <td className="py-1.5 px-3 text-right text-amber-300">
                                  {p.rating.toFixed(1)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-[#080c15] border-t border-[#26354d] font-bold text-slate-200">
                              <td className="py-1.5 px-3 text-[10px] tracking-wider text-slate-300">
                                TEAM
                              </td>
                              <td className="py-1.5 px-2 text-right">
                                {totals.pass.comp}/{totals.pass.att}
                              </td>
                              <td className="py-1.5 px-2 text-right text-white">{totals.pass.yds}</td>
                              <td className="py-1.5 px-2 text-right">{totals.pass.avg.toFixed(1)}</td>
                              <td className="py-1.5 px-2 text-right text-emerald-400">
                                {totals.pass.td}
                              </td>
                              <td className="py-1.5 px-2 text-right text-rose-400">
                                {totals.pass.int}
                              </td>
                              <td className="py-1.5 px-3 text-right text-amber-300">
                                {totals.pass.rtg.toFixed(1)}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* 2. RUSHING TABLE */}
                    <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#090e18] border-b border-[#1f2b3e]">
                        <span className="font-mono text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">
                          {team.abbr} Rushing
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-mono text-[11px] tabular-nums">
                          <thead>
                            <tr className="text-slate-400 border-b border-[#1a2538] text-[10px]">
                              <th className="py-1.5 px-3 font-semibold">PLAYER</th>
                              <th className="py-1.5 px-2 text-right">CAR</th>
                              <th className="py-1.5 px-2 text-right">YDS</th>
                              <th className="py-1.5 px-2 text-right">AVG</th>
                              <th className="py-1.5 px-2 text-right">TD</th>
                              <th className="py-1.5 px-3 text-right">LNG</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#182234]">
                            {box.rushing.map((r) => (
                              <tr key={`${team.id}-${r.playerId}-rush`} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => openPlayerDossier(r.playerId, r.name, r.pos, team.id)}
                                    className="text-white hover:text-emerald-300 hover:underline cursor-pointer font-medium text-left"
                                  >
                                    {r.name}
                                  </button>
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-300">{r.car}</td>
                                <td className="py-1.5 px-2 text-right text-white font-bold">{r.yds}</td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {r.ypc.toFixed(1)}
                                </td>
                                <td className="py-1.5 px-2 text-right text-emerald-400">{r.td}</td>
                                <td className="py-1.5 px-3 text-right text-slate-400">{r.lng}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-[#080c15] border-t border-[#26354d] font-bold text-slate-200">
                              <td className="py-1.5 px-3 text-[10px] tracking-wider text-slate-300">
                                TEAM
                              </td>
                              <td className="py-1.5 px-2 text-right">{totals.rush.car}</td>
                              <td className="py-1.5 px-2 text-right text-white">{totals.rush.yds}</td>
                              <td className="py-1.5 px-2 text-right">{totals.rush.avg.toFixed(1)}</td>
                              <td className="py-1.5 px-2 text-right text-emerald-400">
                                {totals.rush.td}
                              </td>
                              <td className="py-1.5 px-3 text-right text-slate-300">
                                {totals.rush.lng}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* 3. RECEIVING TABLE */}
                    <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#090e18] border-b border-[#1f2b3e]">
                        <span className="font-mono text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">
                          {team.abbr} Receiving
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-mono text-[11px] tabular-nums">
                          <thead>
                            <tr className="text-slate-400 border-b border-[#1a2538] text-[10px]">
                              <th className="py-1.5 px-3 font-semibold">PLAYER</th>
                              <th className="py-1.5 px-2 text-right">REC</th>
                              <th className="py-1.5 px-2 text-right">TGT</th>
                              <th className="py-1.5 px-2 text-right">YDS</th>
                              <th className="py-1.5 px-2 text-right">AVG</th>
                              <th className="py-1.5 px-2 text-right">TD</th>
                              <th className="py-1.5 px-3 text-right">YAC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#182234]">
                            {box.receiving.map((rc) => (
                              <tr key={`${team.id}-${rc.playerId}-rec`} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => openPlayerDossier(rc.playerId, rc.name, rc.pos, team.id)}
                                    className="text-white hover:text-emerald-300 hover:underline cursor-pointer font-medium text-left"
                                  >
                                    {rc.name}
                                  </button>
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-300">{rc.rec}</td>
                                <td className="py-1.5 px-2 text-right text-slate-400">{rc.tgt}</td>
                                <td className="py-1.5 px-2 text-right text-white font-bold">{rc.yds}</td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {(rc.rec > 0 ? rc.yds / rc.rec : 0).toFixed(1)}
                                </td>
                                <td className="py-1.5 px-2 text-right text-emerald-400">{rc.td}</td>
                                <td className="py-1.5 px-3 text-right text-slate-300">{rc.yac}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-[#080c15] border-t border-[#26354d] font-bold text-slate-200">
                              <td className="py-1.5 px-3 text-[10px] tracking-wider text-slate-300">
                                TEAM
                              </td>
                              <td className="py-1.5 px-2 text-right">{totals.rec.rec}</td>
                              <td className="py-1.5 px-2 text-right text-slate-400">
                                {totals.rec.tgt}
                              </td>
                              <td className="py-1.5 px-2 text-right text-white">{totals.rec.yds}</td>
                              <td className="py-1.5 px-2 text-right">{totals.rec.avg.toFixed(1)}</td>
                              <td className="py-1.5 px-2 text-right text-emerald-400">
                                {totals.rec.td}
                              </td>
                              <td className="py-1.5 px-3 text-right text-slate-300">
                                {totals.rec.yac}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* 4. DEFENSE TABLE */}
                    <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#090e18] border-b border-[#1f2b3e]">
                        <span className="font-mono text-[11px] font-extrabold text-sky-400 uppercase tracking-wider">
                          {team.abbr} Defense
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-mono text-[11px] tabular-nums">
                          <thead>
                            <tr className="text-slate-400 border-b border-[#1a2538] text-[10px]">
                              <th className="py-1.5 px-3 font-semibold">PLAYER</th>
                              <th className="py-1.5 px-2 text-right">TKL</th>
                              <th className="py-1.5 px-2 text-right">SCK</th>
                              <th className="py-1.5 px-2 text-right">TFL</th>
                              <th className="py-1.5 px-2 text-right">INT</th>
                              <th className="py-1.5 px-3 text-right">PD</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#182234]">
                            {box.defense.map((d) => (
                              <tr key={`${team.id}-${d.playerId}-def`} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => openPlayerDossier(d.playerId, d.name, d.pos, team.id)}
                                    className="text-white hover:text-sky-300 hover:underline cursor-pointer font-medium text-left"
                                  >
                                    {d.name}{' '}
                                    <span className="text-slate-500 text-[10px]">{d.pos}</span>
                                  </button>
                                </td>
                                <td className="py-1.5 px-2 text-right text-white font-bold">{d.tkl}</td>
                                <td className="py-1.5 px-2 text-right text-amber-300">{d.sacks}</td>
                                <td className="py-1.5 px-2 text-right text-slate-300">{d.tfl}</td>
                                <td className="py-1.5 px-2 text-right text-emerald-400">{d.int}</td>
                                <td className="py-1.5 px-3 text-right text-slate-300">{d.pd}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-[#080c15] border-t border-[#26354d] font-bold text-slate-200">
                              <td className="py-1.5 px-3 text-[10px] tracking-wider text-slate-300">
                                TEAM
                              </td>
                              <td className="py-1.5 px-2 text-right text-white">{totals.def.tkl}</td>
                              <td className="py-1.5 px-2 text-right text-amber-300">
                                {totals.def.sck}
                              </td>
                              <td className="py-1.5 px-2 text-right">{totals.def.tfl}</td>
                              <td className="py-1.5 px-2 text-right text-emerald-400">
                                {totals.def.int}
                              </td>
                              <td className="py-1.5 px-3 text-right">{totals.def.pd}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* 5. SPECIALISTS & OFFENSIVE LINE (COMPACT) */}
                    <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#090e18] border-b border-[#1f2b3e]">
                        <span className="font-mono text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
                          {team.abbr} Kicking &amp; Punting
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-mono text-[11px] tabular-nums">
                          <thead>
                            <tr className="text-slate-400 border-b border-[#1a2538] text-[10px]">
                              <th className="py-1.5 px-3 font-semibold">SPECIALIST</th>
                              <th className="py-1.5 px-2 text-right">FG</th>
                              <th className="py-1.5 px-2 text-right">XP</th>
                              <th className="py-1.5 px-2 text-right">PNT</th>
                              <th className="py-1.5 px-3 text-right">AVG</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#182234]">
                            {box.kicking.map((k) => (
                              <tr key={`${team.id}-${k.playerId}-kick`} className="hover:bg-white/[0.02]">
                                <td className="py-1.5 px-3 font-sans">
                                  <button
                                    type="button"
                                    onClick={() => openPlayerDossier(k.playerId, k.name, k.pos, team.id)}
                                    className="text-white hover:text-amber-300 hover:underline cursor-pointer font-medium text-left"
                                  >
                                    {k.name} <span className="text-slate-500 text-[10px]">{k.pos}</span>
                                  </button>
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-200">
                                  {k.pos === 'K' ? `${k.fgMade}/${k.fgAtt}` : '—'}
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-200">
                                  {k.pos === 'K' ? `${k.xpMade}/${k.xpAtt}` : '—'}
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {k.pos === 'P' ? k.punts : '—'}
                                </td>
                                <td className="py-1.5 px-3 text-right text-slate-300">
                                  {k.pos === 'P' ? k.puntAvg.toFixed(1) : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SCORING SUMMARY (CLICKABLE FOR XS & OS FILM ROOM) */}
          {activeSubTab === 'scoring_plays' && (
            <div
              data-testid="postgame-scoring-plays-log"
              className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl divide-y divide-[#1a2538] overflow-hidden"
            >
              {ext.scoringPlays.map((sp, i) => {
                const matchedFilm =
                  filmRecords.find((f) => f.pbpText === sp.description) ||
                  filmRecords[Math.min(filmRecords.length - 1, i)] ||
                  null;
                const scoringTeam = sp.teamAbbr === away.abbr ? away : home;
                return (
                  <button
                    type="button"
                    key={i}
                    data-testid={`postgame-play-film-btn-${i}`}
                    onClick={() => {
                      if (matchedFilm) setInspectedFilmPlayId(matchedFilm.id);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-800/50 transition flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                    title="Click to open Xs-and-Os Play Chalkboard & Replay"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-bold text-amber-300 w-16 shrink-0 tabular-nums">
                        <Clock className="w-3 h-3 inline mr-1 opacity-70" />
                        {sp.quarter} {sp.clock}
                      </span>
                      <span
                        className="font-mono font-extrabold px-1.5 py-0.5 rounded text-[10px] shrink-0"
                        style={{
                          backgroundColor: `${scoringTeam.color}28`,
                          color: '#ffffff',
                          border: `1px solid ${scoringTeam.color}66`,
                        }}
                      >
                        {sp.teamAbbr}
                      </span>
                      <span className="text-slate-200">{sp.description}</span>
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-mono text-[9px] font-bold shrink-0">
                        Xs &amp; Os Film →
                      </span>
                    </div>
                    <span className="font-mono font-bold text-white tabular-nums shrink-0">
                      {away.abbr} {sp.awayScoreAfter} - {home.abbr} {sp.homeScoreAfter}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 4: DEDICATED WIN PROBABILITY TAB */}
          {activeSubTab === 'win_prob' && (
            <div data-testid="postgame-win-prob-panel" className="space-y-3">
              <WinProbabilityChart
                plays={filmRecords}
                awayAbbr={away.abbr}
                awayColor={away.color}
                homeAbbr={home.abbr}
                homeColor={home.color}
                onSelectPlay={(playId) => setInspectedFilmPlayId(playId)}
              />
              {biggestSwingPlay && (
                <div className="bg-[#0e1524] border border-[#1f2b3e] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      Turning Point · {biggestSwingPlay.quarterLabel} {biggestSwingPlay.clockLabel} ·{' '}
                      {biggestSwingPlay.possTeamAbbr}{' '}
                      {biggestSwingPlay.possWpDeltaPct >= 0 ? '+' : ''}
                      {biggestSwingPlay.possWpDeltaPct.toFixed(1)}% WP
                    </div>
                    <div className="text-xs text-slate-200 mt-0.5">
                      {biggestSwingPlay.pbpText}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedFilmPlayId(biggestSwingPlay.id)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-mono text-xs font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                  >
                    Open Film Room
                  </button>
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* C. SPACIOUS BOTTOM MODAL FOOTER (GAMEDAY RECEIPT + SIDE-BY-SIDE ACTIONS) */}
        <div
          data-testid="postgame-modal-footer"
          className="px-4 sm:px-5 py-3 bg-[#0d1422] border-t border-[#1f2b3e] space-y-2.5 shrink-0"
        >
          {ext.gamedayFinancials && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-300 pb-2 border-b border-[#1c283d]">
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <DollarSign className="w-3.5 h-3.5 shrink-0" />
                Owner&apos;s Suite Gameday Receipt (
                {ext.gamedayFinancials.attendance.toLocaleString()} Fans)
              </span>
              <span className="text-slate-300">
                Gate ${ext.gamedayFinancials.gateM.toFixed(2)}M · Suites $
                {ext.gamedayFinancials.suitesM.toFixed(2)}M · F&amp;B $
                {ext.gamedayFinancials.concessionsM.toFixed(2)}M · Merch $
                {ext.gamedayFinancials.merchM.toFixed(2)}M ={' '}
                <strong className="text-emerald-400">
                  +${ext.gamedayFinancials.netCashM.toFixed(2)}M
                </strong>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {userWonGame ? (
              <button
                type="button"
                data-testid="postgame-award-gameball-btn"
                data-recipient-name={gameBallRecipientName}
                title={
                  gameBallAlreadyAwarded
                    ? `Owner's Game Ball awarded to ${gameBallRecipientName} (+15 Morale & +40 XP)`
                    : `Award Owner's Game Ball & $100K Bonus to ${gameBallRecipientName} (+15 Morale & +40 XP)`
                }
                disabled={gameBallAlreadyAwarded}
                onClick={() => onAwardGameBall(game.id, gameBallRecipientId, gameBallRecipientName)}
                className={`px-4 py-2 rounded-lg font-mono text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  gameBallAlreadyAwarded
                    ? 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 cursor-default'
                    : 'bg-amber-500 hover:bg-amber-400 text-[#060911] cursor-pointer shadow-sm'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                <span>
                  {gameBallAlreadyAwarded ? 'Game Ball Awarded' : 'Award Game Ball'}
                </span>
              </button>
            ) : userLostGame ? (
              <button
                type="button"
                data-testid="postgame-accountability-meeting-btn"
                title="Call Closed-Door Accountability Meeting (+4% Chemistry · +3 HC Alignment · -2 Morale)"
                disabled={accountabilityAlreadyHeld}
                onClick={() => {
                  setAccountabilityHeldLocal(true);
                  onCallAccountabilityMeeting?.(game.id, oppTeamAbbr);
                }}
                className={`px-4 py-2 rounded-lg font-mono text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  accountabilityAlreadyHeld
                    ? 'bg-slate-800 border border-slate-600 text-slate-300 cursor-default'
                    : 'bg-rose-600/25 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/60 cursor-pointer'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>
                  {accountabilityAlreadyHeld ? 'Meeting Held' : 'Accountability Meeting'}
                </span>
              </button>
            ) : (
              <div
                data-testid="postgame-ai-final-badge"
                className="px-3.5 py-2 rounded-lg bg-[#090e18] border border-[#1f2b3e] font-mono text-xs text-slate-300"
              >
                League Final · {game.awayScore >= game.homeScore ? away.abbr : home.abbr} defeats{' '}
                {game.awayScore >= game.homeScore ? home.abbr : away.abbr} (
                {Math.max(game.awayScore, game.homeScore)}-{Math.min(game.awayScore, game.homeScore)}
                )
              </div>
            )}

            <button
              type="button"
              data-testid="postgame-close-btn"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition whitespace-nowrap shadow-sm"
            >
              Box Score &amp; Continue to{' '}
              {state.phase === 'Regular Season'
                ? `Week ${nextWeekDisplay}`
                : formatCanonicalCalendarLabel(state, true)}
            </button>
          </div>
        </div>
      </div>

      {/* BROADCAST FILM ROOM: CLICKABLE XS-AND-OS CHALKBOARD MODAL */}
      {inspectedFilmPlayId && filmRecords.length > 0 && (
        <PlayChalkboardModal
          plays={filmRecords}
          activePlayId={inspectedFilmPlayId}
          broadcastCrew={resolveBroadcastCrewForGame(game.broadcastSlot, game.broadcastNetworkName)}
          onSelectPlayId={(id) => setInspectedFilmPlayId(id)}
          onClose={() => setInspectedFilmPlayId(null)}
        />
      )}
    </ModalPortal>
  );
};
