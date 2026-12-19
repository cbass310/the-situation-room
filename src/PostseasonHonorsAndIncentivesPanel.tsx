import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Crown,
  DollarSign,
  Flame,
  Gavel,
  Landmark,
  Scale,
  Shield,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  AwardCategoryId,
  FranchiseOwner,
  LeagueState,
  Player,
  PlayoffBracket,
  PlayoffMatchup,
} from './types';
import {
  buildPlayoffBracket,
  calcPlayerCapHit,
  calculatePlayoffHomeGateWindfall,
  computeLiveNflHonorsAndAllPro,
  getActiveCompetitionRegime,
  getCanonicalPlayoffRoundInfo,
  getLeagueBranding,
} from './engine';
import { TeamCrestSVG } from './NoirSvgStudio';

// ============================================================================
// 1A. CAPITALISM PLAYOFF HOME GATE WINDFALL CARD (MOUNTED IN FINANCES)
// ============================================================================

export const CapitalismPlayoffHomeGateWindfallCard: React.FC<{ state: LeagueState }> = ({
  state,
}) => {
  const gateWindfall = calculatePlayoffHomeGateWindfall(state);
  const earnedWindfallM = state.playoffs?.totalUserPlayoffGateWindfallM || 0;

  return (
    <div
      data-testid="finances-playoff-gate-windfall-card"
      className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-4 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 truncate">
            Playoff Home Gate Windfall (1.5x Pricing)
          </h4>
        </div>
        <span className="text-[11px] font-mono font-bold text-white bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 rounded shrink-0">
          Per Home Playoff Game: +${gateWindfall.totalWindfallM.toFixed(2)}M Cash
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2 text-xs">
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">100% Sellout</div>
          <div className="font-mono font-bold text-white mt-0.5 truncate">
            {gateWindfall.totalCapacity.toLocaleString()} Fans
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">1.5x Lower Bowl</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${gateWindfall.lowerRevM.toFixed(2)}M
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">1.5x Club Level</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${gateWindfall.clubRevM.toFixed(2)}M
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">Luxury Suites</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${gateWindfall.suiteLeaseRevM.toFixed(2)}M
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">Concessions</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${gateWindfall.concessionsRevM.toFixed(2)}M
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 min-w-0">
          <div className="text-[10px] text-slate-400 truncate">Parking &amp; Merch</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${(gateWindfall.parkingRevM + gateWindfall.merchRevM).toFixed(2)}M
          </div>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-emerald-500/30 min-w-0">
          <div className="text-[10px] text-emerald-300 truncate">Earned Gate</div>
          <div className="font-mono font-bold text-emerald-400 mt-0.5 truncate">
            +${earnedWindfallM.toFixed(2)}M
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 1. AUTHENTIC 14/16-TEAM PLAYOFF WORKSPACE (HERO BANNER + 4-PILL ZERO-SCROLL)
// ============================================================================

type PlayoffsWorkspaceSubTab = 'picture' | 'agc_bracket' | 'ngc_bracket' | 'gridiron_bowl';

interface PlayoffBracketAndGateTreePanelProps {
  state: LeagueState;
  onAdvancePlayoffRound?: () => void;
  onLaunchPlayoffTournament?: () => void;
  onOpenTeamDossier?: (teamId: string) => void;
}

export const PlayoffBracketAndGateTreePanel: React.FC<PlayoffBracketAndGateTreePanelProps> = ({
  state,
  onAdvancePlayoffRound,
  onOpenTeamDossier,
}) => {
  const [playoffsSubTab, setPlayoffsSubTab] = useState<PlayoffsWorkspaceSubTab>('picture');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  const regime = getActiveCompetitionRegime(state);
  const is16Team = regime.is16TeamPlayoffs;
  const seedsPerConf = regime.seedsPerConference;
  const totalPlayoffTeams = regime.playoffTeamsCount;
  const roundInfo = getCanonicalPlayoffRoundInfo(state);
  const existingPlayoffsMatchesFormat = Boolean(
    state.playoffs &&
      (state.playoffs.games.some((g) => g.played) ||
        state.playoffs.agcSeeds.length === seedsPerConf)
  );
  const bracket: PlayoffBracket =
    existingPlayoffsMatchesFormat && state.playoffs
      ? state.playoffs
      : buildPlayoffBracket(state.owners, state.userTeamId, is16Team);
  const isLivePostseason = Boolean(state.playoffs);
  const gateWindfall = calculatePlayoffHomeGateWindfall(state);
  const branding = getLeagueBranding(state);

  const getTeam = (id: string): FranchiseOwner | undefined =>
    state.owners.find((o) => o.id === id);

  const agcSeedIds = new Set(bracket.agcSeeds.map((s) => s.id));
  const ngcSeedIds = new Set(bracket.nfuSeeds.map((s) => s.id));

  const isAgcGame = (g: PlayoffMatchup) =>
    g.conf === 'AGC' ||
    (!g.conf && (agcSeedIds.has(g.homeId) || agcSeedIds.has(g.awayId)));
  const isNgcGame = (g: PlayoffMatchup) =>
    g.conf === 'NGC' ||
    g.conf === 'NFU' ||
    (!g.conf && (ngcSeedIds.has(g.homeId) || ngcSeedIds.has(g.awayId)));

  const computeTiebreakerMetrics = (team: FranchiseOwner) => {
    let confW = 0;
    let confL = 0;
    let divW = 0;
    let divL = 0;
    let sovWins = 0;
    let sovGames = 0;
    let h2hWins = 0;
    let h2hLosses = 0;
    const defeatedOpps: string[] = [];

    for (const wk of state.schedule || []) {
      for (const g of wk) {
        if (!g.played) continue;
        if (g.homeId !== team.id && g.awayId !== team.id) continue;
        const isHome = g.homeId === team.id;
        const oppId = isHome ? g.awayId : g.homeId;
        const opp = getTeam(oppId);
        if (!opp) continue;
        const teamScore = isHome ? g.homeScore : g.awayScore;
        const oppScore = isHome ? g.awayScore : g.homeScore;
        const won = teamScore > oppScore;
        const lost = teamScore < oppScore;
        const sameConf = opp.conf === team.conf;
        const sameDiv = opp.div === team.div;
        if (sameConf) {
          if (won) confW++;
          else if (lost) confL++;
        }
        if (sameDiv) {
          if (won) divW++;
          else if (lost) divL++;
        }
        if (won) {
          sovWins += opp.wins;
          sovGames += Math.max(1, opp.wins + opp.losses + (opp.ties || 0));
          defeatedOpps.push(opp.abbr);
        }
        if (agcSeedIds.has(opp.id) || ngcSeedIds.has(opp.id)) {
          if (won) h2hWins++;
          else if (lost) h2hLosses++;
        }
      }
    }
    const sovPct = sovGames > 0 ? (sovWins / sovGames).toFixed(3) : '.500';
    const gp = team.wins + team.losses + (team.ties || 0);
    const winPct = gp > 0 ? ((team.wins + (team.ties || 0) * 0.5) / gp).toFixed(3) : '.000';
    const diff = team.pf - team.pa;
    return {
      winPct,
      sovPct,
      confRecord: `${confW}-${confL}`,
      divRecord: `${divW}-${divL}`,
      h2hPlayoffField: `${h2hWins}-${h2hLosses}`,
      pointDiff: diff >= 0 ? `+${diff}` : `${diff}`,
      keyWinCount: defeatedOpps.length,
    };
  };

  const buildBubbleList = (
    confSeeds: typeof bracket.agcSeeds,
    confFilter: (o: FranchiseOwner) => boolean
  ) => {
    const seedSet = new Set(confSeeds.map((s) => s.id));
    return state.owners
      .filter((o) => confFilter(o) && !seedSet.has(o.id))
      .sort((a, b) => {
        const gpa = Math.max(1, a.wins + a.losses + (a.ties || 0));
        const gpb = Math.max(1, b.wins + b.losses + (b.ties || 0));
        const pctA = (a.wins + (a.ties || 0) * 0.5) / gpa;
        const pctB = (b.wins + (b.ties || 0) * 0.5) / gpb;
        return pctB - pctA || b.wins - a.wins || (b.pf - b.pa) - (a.pf - a.pa);
      })
      .slice(0, 3);
  };

  const agcBubble = buildBubbleList(
    bracket.agcSeeds,
    (o) => o.conf === 'AGC' || o.div.startsWith('AGC') || o.div.startsWith('AFC')
  );
  const ngcBubble = buildBubbleList(
    bracket.nfuSeeds,
    (o) => o.conf === 'NGC' || o.conf === 'NFU' || o.div.startsWith('NGC') || o.div.startsWith('NFC')
  );

  const renderMatchupCard = (game: PlayoffMatchup) => {
    const home = getTeam(game.homeId);
    const away = getTeam(game.awayId);
    if (!home || !away) return null;
    const isUserInvolved = home.id === state.userTeamId || away.id === state.userTeamId;
    const isUserHome = home.id === state.userTeamId;

    return (
      <div
        key={game.id}
        data-testid={`playoff-matchup-card-${game.id}`}
        className={`rounded-lg border p-2.5 transition-all ${
          isUserInvolved
            ? 'border-emerald-500/50 bg-emerald-950/20 shadow-md shadow-emerald-950/30'
            : 'border-slate-800 bg-slate-950/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-2">
          <span className="text-amber-300 font-semibold">{game.round}</span>
          {game.reseedNote && (
            <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 text-[9px]">
              {game.reseedNote}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          {/* Away Team */}
          <div
            data-testid={`playoff-matchup-away-${game.id}`}
            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs ${
              game.played && game.winnerId === away.id
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-white font-bold'
                : 'bg-slate-900/80 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px] font-bold shrink-0">
                #{game.awaySeed}
              </span>
              <TeamCrestSVG team={away} size={20} className="w-5 h-5 shrink-0" />
              <div className="min-w-0 flex-1 leading-tight">
                <button
                  type="button"
                  data-testid="clickable-team-name"
                  onClick={() => onOpenTeamDossier?.(away.id)}
                  className={`text-left text-[11.5px] font-semibold leading-snug hover:underline cursor-pointer break-words ${
                    away.id === state.userTeamId ? 'text-emerald-300 font-bold' : ''
                  }`}
                >
                  {away.city} {away.name}
                </button>
                <div className="text-[10px] font-mono text-slate-500">
                  ({away.wins}-{away.losses}{away.ties ? `-${away.ties}` : ''}) · AWAY
                </div>
              </div>
            </div>
            <span className="font-mono font-bold text-sm shrink-0 pl-1">
              {game.played ? game.awayScore : '—'}
            </span>
          </div>

          {/* Home Team */}
          <div
            data-testid={`playoff-matchup-home-${game.id}`}
            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs ${
              game.played && game.winnerId === home.id
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-white font-bold'
                : 'bg-slate-900/80 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span
                title="Home Field Advantage"
                className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold shrink-0"
              >
                #{game.homeSeed}
              </span>
              <TeamCrestSVG team={home} size={20} className="w-5 h-5 shrink-0" />
              <div className="min-w-0 flex-1 leading-tight">
                <button
                  type="button"
                  data-testid="clickable-team-name"
                  onClick={() => onOpenTeamDossier?.(home.id)}
                  className={`text-left text-[11.5px] font-semibold leading-snug hover:underline cursor-pointer break-words ${
                    home.id === state.userTeamId ? 'text-emerald-300 font-bold' : ''
                  }`}
                >
                  {home.city} {home.name}
                </button>
                <div className="text-[10px] font-mono text-amber-400/80">
                  ({home.wins}-{home.losses}{home.ties ? `-${home.ties}` : ''}) · HOME
                </div>
              </div>
            </div>
            <span className="font-mono font-bold text-sm shrink-0 pl-1">
              {game.played ? game.homeScore : '—'}
            </span>
          </div>
        </div>

        {isUserHome && (
          <div className="mt-2 pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px] text-emerald-300 font-mono">
            <span>Home Playoff Gate:</span>
            <span className="font-bold">
              +${(game.gateWindfallM || gateWindfall.totalWindfallM).toFixed(2)}M Unshared
            </span>
          </div>
        )}
      </div>
    );
  };

  const wcGames = bracket.games.filter((g) => g.round === 'Wild Card');
  const divGames = bracket.games.filter((g) => g.round === 'Divisional Round');
  const confGames = bracket.games.filter((g) => g.round === 'Conference Championship');
  const sbGame = bracket.games.find((g) => g.round === 'Gridiron Bowl');

  const agcTopSeed = bracket.agcSeeds[0];
  const ngcTopSeed = bracket.nfuSeeds[0];

  const renderConferenceBracket = (confKey: 'AGC' | 'NGC') => {
    const isAgc = confKey === 'AGC';
    const confAbbr = isAgc ? branding.conf1Abbr : branding.conf2Abbr;
    const confName = isAgc ? branding.conf1Name : branding.conf2Name;
    const confTopSeed = isAgc ? agcTopSeed : ngcTopSeed;
    const filterFn = isAgc ? isAgcGame : isNgcGame;
    const confWc = wcGames.filter(filterFn);
    const confDiv = divGames.filter(filterFn);
    const confTitle = confGames.filter(filterFn);

    return (
      <div
        data-testid={`playoffs-conference-bracket-${confKey.toLowerCase()}`}
        className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-4 shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
              {confName} ({confAbbr}) Interactive Bracket Tree
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Wild Card Weekend &rarr; Dynamic Divisional Reseed &rarr; {confAbbr} Championship
            </p>
          </div>
          {!is16Team && confTopSeed && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs font-mono text-amber-200">
              <TeamCrestSVG team={getTeam(confTopSeed.id)} size={20} className="shrink-0" />
              <span>
                <strong>{confAbbr} #1 Bye:</strong> {confTopSeed.city} {confTopSeed.name} ({confTopSeed.wins}-{confTopSeed.losses})
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Column 1: Wild Card */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1.5">
              {is16Team
                ? `1. ${confAbbr} Wild Card (#1v#8, #2v#7, #3v#6, #4v#5)`
                : `1. ${confAbbr} Wild Card (#2v#7, #3v#6, #4v#5)`}
            </div>
            {confWc.map((g) => renderMatchupCard(g))}
          </div>

          {/* Column 2: Divisional Round */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400 border-b border-slate-800 pb-1.5">
              2. {confAbbr} Divisional Round (Dynamic Reseed)
            </div>
            {confDiv.length > 0 ? (
              confDiv.map((g) => renderMatchupCard(g))
            ) : (
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400 space-y-2">
                <div className="font-semibold text-slate-200">
                  {is16Team ? '16-Team Dynamic Reseeding Active:' : `${confAbbr} Reseeding Rule:`}
                </div>
                {is16Team ? (
                  <p>
                    All 8 {confAbbr} seeds compete in Wild Card Weekend. Once concluded, the 4 survivors reseed so the highest remaining seed hosts the lowest remaining seed.
                  </p>
                ) : (
                  <p>
                    Once Wild Card Weekend concludes,{' '}
                    <span className="text-amber-300 font-bold">
                      #1 {confTopSeed?.city} {confTopSeed?.name}
                    </span>{' '}
                    hosts the{' '}
                    <span className="text-emerald-300 font-semibold">
                      lowest surviving {confAbbr} seed (#4–#7)
                    </span>
                    , while the middle two survivors clash at the higher seed&apos;s stadium.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Column 3: Conference Championship */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-purple-400 border-b border-slate-800 pb-1.5">
              3. {confAbbr} Championship Game
            </div>
            {confTitle.length > 0 ? (
              confTitle.map((g) => renderMatchupCard(g))
            ) : (
              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400 space-y-2">
                <div className="font-semibold text-purple-300">
                  {confAbbr} Title Game
                </div>
                <p>
                  Awaiting {confAbbr} Divisional Round survivors to battle for the conference crown and a ticket to the Gridiron Bowl.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderGridironBowlSpotlight = () => {
    const userTeam = getTeam(state.userTeamId) || state.owners[0];
    const agcFinalist = sbGame ? getTeam(sbGame.awayId) : agcTopSeed ? getTeam(agcTopSeed.id) : undefined;
    const ngcFinalist = sbGame ? getTeam(sbGame.homeId) : ngcTopSeed ? getTeam(ngcTopSeed.id) : undefined;
    const hostVenueName =
      state.superBowlBid?.step3BoardroomWon
        ? `${state.stadium.name} (${userTeam.city})`
        : 'Neutral-Site Championship Dome (League Showcase Venue)';
    const historyEntries = (state.franchiseHistory || []).slice(0, 8);

    return (
      <div
        data-testid="playoffs-gridiron-bowl-spotlight"
        className="space-y-4"
      >
        <div className="bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#0b101b] border border-amber-500/45 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                🏆 WORLD CHAMPIONSHIP SPOTLIGHT · {state.seasonYear} SEASON FINALE
              </div>
              <h4 className="text-lg font-extrabold text-white mt-0.5 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                The Gridiron Bowl — {branding.conf1Abbr} Champion vs. {branding.conf2Abbr} Champion
              </h4>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-500/35 text-xs font-mono text-amber-200">
              🏟️ Host Venue: <strong className="text-white">{hostVenueName}</strong>
            </div>
          </div>

          {sbGame ? (
            <div className="max-w-xl mx-auto">
              {renderMatchupCard(sbGame)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-950/85 border border-slate-800 rounded-xl p-4">
              {/* Projected AGC Champion */}
              <div className="flex flex-col items-center text-center gap-2">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/35 text-[10px] font-mono font-bold text-sky-300 uppercase">
                  Projected {branding.conf1Abbr} Champion (#1)
                </span>
                {agcFinalist && <TeamCrestSVG team={agcFinalist} size={48} />}
                <div className="text-sm font-extrabold text-white">
                  {agcFinalist ? `${agcFinalist.city} ${agcFinalist.name}` : `${branding.conf1Abbr} Champion TBD`}
                </div>
                {agcFinalist && (
                  <div className="text-xs font-mono text-slate-400">
                    ({agcFinalist.wins}-{agcFinalist.losses}) · {agcFinalist.ovr} OVR ({agcFinalist.off} OFF / {agcFinalist.def} DEF)
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center justify-center text-center gap-1.5">
                <Crown className="w-8 h-8 text-amber-400" />
                <div className="text-xs font-mono font-black tracking-widest text-amber-300 uppercase">
                  VS
                </div>
                <div className="text-[11px] text-slate-400">
                  Neutral-Site Championship between {branding.conf1Abbr} Champion and {branding.conf2Abbr} Champion.
                </div>
              </div>

              {/* Projected NGC Champion */}
              <div className="flex flex-col items-center text-center gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono font-bold text-emerald-300 uppercase">
                  Projected {branding.conf2Abbr} Champion (#1)
                </span>
                {ngcFinalist && <TeamCrestSVG team={ngcFinalist} size={48} />}
                <div className="text-sm font-extrabold text-white">
                  {ngcFinalist ? `${ngcFinalist.city} ${ngcFinalist.name}` : `${branding.conf2Abbr} Champion TBD`}
                </div>
                {ngcFinalist && (
                  <div className="text-xs font-mono text-slate-400">
                    ({ngcFinalist.wins}-{ngcFinalist.losses}) · {ngcFinalist.ovr} OVR ({ngcFinalist.off} OFF / {ngcFinalist.def} DEF)
                  </div>
                )}
              </div>
            </div>
          )}

          {bracket.championId && (
            <div className="p-4 rounded-xl bg-amber-500/20 border border-amber-400 text-center">
              <Crown className="w-7 h-7 text-amber-300 mx-auto mb-1" />
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-200">
                {state.seasonYear} World Champions
              </div>
              <div className="text-base font-black text-white mt-0.5">
                {getTeam(bracket.championId)?.city} {getTeam(bracket.championId)?.name}
              </div>
            </div>
          )}
        </div>

        {/* Trophy History */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              Gridiron Bowl Trophy History &amp; Dynasty Roll
            </h5>
            <span className="text-[11px] font-mono text-slate-400">
              {historyEntries.length} Recorded Season{historyEntries.length === 1 ? '' : 's'}
            </span>
          </div>
          {historyEntries.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-mono">
              {historyEntries.map((h) => (
                <div
                  key={`bowl_hist_${h.year}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800"
                >
                  <div>
                    <span className="text-amber-300 font-bold">{h.year}</span>{' '}
                    <span className="text-white font-sans font-semibold">
                      🏆 {h.superBowlChamp || 'Champion Recorded'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 truncate max-w-[180px]">
                    Your Club: {h.wins}-{h.losses} · {h.playoffResult}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-400 bg-slate-950/75 border border-slate-800 rounded-lg p-3">
              Season {state.seasonYear} is the inaugural championship chase of your dynasty. Crown the first Gridiron Bowl champion to etch your club into the trophy ledger.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Hero Banner with /banners/playoffs_hero.webp */}
      <div
        data-testid="playoffs-hero-header"
        className="scene-art-banner relative overflow-hidden bg-[#111827] border border-amber-500/35 rounded-xl p-4 shadow-xl"
      >
        <img
          src="/banners/playoffs_hero.webp"
          alt="Postseason Stadium Atmosphere"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 !m-0 w-full h-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="scene-art-banner-scrim pointer-events-none absolute inset-0 !m-0 bg-gradient-to-r from-[#060911]/92 via-[#0b101b]/80 to-[#060911]/88"
        />

        <div className="relative z-10 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <h3
                data-testid="playoff-bracket-format-heading"
                className="text-base font-extrabold uppercase tracking-wider text-white drop-shadow"
              >
                {is16Team
                  ? `16-Team ${branding.leagueAbbr} Postseason Hub`
                  : `14-Team ${branding.leagueAbbr} Postseason Hub`}
              </h3>
              <span
                data-testid="playoff-active-round-pill"
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                  isLivePostseason
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}
              >
                {isLivePostseason
                  ? `ACTIVE POSTSEASON • ${roundInfo.fullLabel}`
                  : `LIVE ${totalPlayoffTeams}-TEAM PROJECTED PLAYOFF PICTURE`}
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-3xl">
              {is16Team
                ? 'Expanded 18-Game Format: Seeds #1–#4 are Division Winners; Seeds #5–#8 are Wild Cards with dynamic Divisional reseeding.'
                : 'Seeds #1–#4 go to Division Winners; Seeds #5–#7 to Wild Cards. Only the #1 Seed earns a Wild Card Bye (+15% Health) and hosts the lowest Divisional survivor.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLivePostseason && !roundInfo.isComplete && onAdvancePlayoffRound && (
              <button
                type="button"
                onClick={onAdvancePlayoffRound}
                data-testid="playoff-bracket-sim-round-btn"
                className="gm-btn-primary px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Sim {roundInfo.fullLabel}
              </button>
            )}
          </div>
        </div>

        {/* Compact #1 Bye Teams Strip */}
        <div
          data-testid="playoffs-top-bye-strip"
          className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-2.5"
        >
          {[
            { confAbbr: branding.conf1Abbr, team: agcTopSeed },
            { confAbbr: branding.conf2Abbr, team: ngcTopSeed },
          ].map(({ confAbbr, team }) => {
            const fullOwner = team ? getTeam(team.id) : undefined;
            return (
              <div
                key={`bye_${confAbbr}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#060911]/85 border border-amber-500/35 backdrop-blur-sm text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#060911] font-mono text-[10px] font-black shrink-0">
                    {confAbbr} #1 {is16Team ? 'SEED' : 'BYE'}
                  </span>
                  {fullOwner && <TeamCrestSVG team={fullOwner} size={22} className="shrink-0" />}
                  <span className="font-bold text-white truncate">
                    {team ? `${team.city} ${team.name}` : 'TBD'}
                  </span>
                </div>
                {team && (
                  <span className="font-mono text-[11px] text-amber-300 font-bold shrink-0">
                    {team.wins}-{team.losses}{team.ties ? `-${team.ties}` : ''} · {team.ovr} OVR
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Dynamic Reseeding & Bye Recovery Log (only if live postseason log exists) */}
        {bracket.reseedLog && bracket.reseedLog.length > 0 && (
          <div className="relative z-10 p-2.5 rounded-lg bg-slate-950/90 border border-slate-800 space-y-1">
            {bracket.reseedLog.map((entry, idx) => (
              <div key={idx} className="text-[11px] font-mono text-amber-300 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{entry}</span>
              </div>
            ))}
          </div>
        )}

        {/* Crisp Horizontal 4-Pill Sub-Tab Bar */}
        <div
          className="relative z-10 flex flex-wrap gap-1.5 bg-[#060911]/90 p-1 rounded-xl border border-[#1f2b3e] backdrop-blur-sm"
          role="tablist"
          aria-label="Playoffs Sub-Tab Navigation"
        >
          {(
            [
              { id: 'picture', label: '📊 Playoff Picture' },
              { id: 'agc_bracket', label: `🏈 ${branding.conf1Abbr} Bracket` },
              { id: 'ngc_bracket', label: `🏈 ${branding.conf2Abbr} Bracket` },
              { id: 'gridiron_bowl', label: '🏆 Gridiron Bowl' },
            ] as { id: PlayoffsWorkspaceSubTab; label: string }[]
          ).map((pill) => {
            const active = playoffsSubTab === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`playoffs-subtab-${pill.id === 'agc_bracket' ? 'agc' : pill.id === 'ngc_bracket' ? 'ngc' : pill.id === 'gridiron_bowl' ? 'bowl' : 'picture'}`}
                onClick={() => setPlayoffsSubTab(pill.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'gm-tab-pill-active'
                    : 'border border-transparent text-slate-300 hover:text-white hover:bg-[#111827]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {/* PILL 1 (DEFAULT): UNIFIED 2-COLUMN PLAYOFF PICTURE + EXPANDABLE TIEBREAKER DRAWER + IN THE HUNT */}
      {playoffsSubTab === 'picture' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(
            [
              {
                conf: branding.conf1Abbr,
                title: `${branding.conf1Name.toUpperCase()} (${branding.conf1Abbr} ${seedsPerConf} SEEDS)`,
                seeds: bracket.agcSeeds,
                bubble: agcBubble,
              },
              {
                conf: branding.conf2Abbr,
                title: `${branding.conf2Name.toUpperCase()} (${branding.conf2Abbr} ${seedsPerConf} SEEDS)`,
                seeds: bracket.nfuSeeds,
                bubble: ngcBubble,
              },
            ] as const
          ).map((group) => (
            <div
              key={group.conf}
              data-testid={`playoffs-picture-${group.conf === branding.conf1Abbr ? 'agc' : 'ngc'}`}
              className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-2 shadow-lg"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {group.title}
                </h4>
                <span className="text-[10px] font-mono text-slate-400">
                  Click any team for tiebreaker, SOV &amp; H2H math
                </span>
              </div>

              <div className="space-y-1.5">
                {group.seeds.map((team) => {
                  const fullOwner = getTeam(team.id) || team;
                  const isExpanded = expandedTeamId === team.id;
                  const tb = isExpanded ? computeTiebreakerMetrics(fullOwner) : null;

                  return (
                    <div
                      key={team.id}
                      data-testid={`playoff-seed-card-${team.id}`}
                      className={`rounded-lg border text-xs transition ${
                        team.id === state.userTeamId
                          ? 'bg-emerald-500/15 border-emerald-500/45 text-white'
                          : team.seed === 1
                          ? 'bg-amber-500/10 border-amber-500/35 text-slate-100'
                          : 'bg-slate-950/75 border-slate-800/85 text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`playoff-seed-toggle-${team.id}`}
                        onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer hover:bg-white/[0.03] rounded-lg transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                              team.seed === 1
                                ? 'bg-amber-400 text-slate-950'
                                : team.isDivisionWinner
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            #{team.seed}
                          </span>
                          <TeamCrestSVG
                            team={fullOwner}
                            abbr={team.abbr}
                            teamName={team.name}
                            primaryColor={team.color}
                            size={26}
                            className="w-6 h-6 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-white">
                                {team.city} {team.name}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400">
                                ({team.wins}-{team.losses}{team.ties ? `-${team.ties}` : ''})
                              </span>
                              {team.seed === 1 && (
                                <span
                                  data-testid={`seed-one-badge-${group.conf.toLowerCase()}`}
                                  className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]"
                                >
                                  {is16Team ? 'HOSTS #8' : 'BYE'}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono truncate">
                              {team.tiebreakerReason}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px] text-slate-400">
                          <span className="text-white font-bold">{team.ovr} OVR</span>
                          <span className="text-[10px] text-slate-500">{isExpanded ? '▴' : '▾'}</span>
                        </div>
                      </button>

                      {isExpanded && tb && (
                        <div
                          data-testid={`playoff-seed-detail-${team.id}`}
                          className="px-3 pb-3 pt-2 border-t border-slate-800/80 bg-slate-950/60 rounded-b-lg space-y-2 font-mono text-[11px]"
                        >
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
                              <div className="text-[9px] text-slate-400 uppercase">Win % / Diff</div>
                              <div className="text-white font-bold">{tb.winPct} ({tb.pointDiff})</div>
                            </div>
                            <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
                              <div className="text-[9px] text-slate-400 uppercase">SOV / Field H2H</div>
                              <div className="text-emerald-300 font-bold">{tb.sovPct} · {tb.h2hPlayoffField}</div>
                            </div>
                            <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
                              <div className="text-[9px] text-slate-400 uppercase">Conf / Div</div>
                              <div className="text-sky-300 font-bold">{tb.confRecord} · {tb.divRecord}</div>
                            </div>
                            <div className="bg-slate-900/90 border border-slate-800 rounded p-2">
                              <div className="text-[9px] text-slate-400 uppercase">OFF / DEF / PF-PA</div>
                              <div className="text-amber-300 font-bold">{fullOwner.off}/{fullOwner.def} · {team.pf}-{team.pa}</div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300">
                            <span>Tiebreaker Basis: <strong className="text-white">{team.tiebreakerReason}</strong></span>
                            <button
                              type="button"
                              data-testid="clickable-team-name"
                              onClick={() => onOpenTeamDossier?.(team.id)}
                              className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-bold cursor-pointer transition"
                            >
                              Open Franchise Dossier →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Cutoff Line + In The Hunt Bubble Teams (#8-#10) */}
                <div
                  data-testid="playoffs-cutoff-line"
                  data-cutoff-seeds={seedsPerConf}
                  className="px-3 py-1 rounded bg-amber-500/15 border-y border-amber-400/70 text-[10px] font-mono font-extrabold text-amber-300 uppercase tracking-wider text-center my-2"
                >
                  ━━━ PLAYOFF CUTOFF LINE · IN THE HUNT (#{seedsPerConf + 1}–#{seedsPerConf + 3}) ━━━
                </div>

                {group.bubble.map((team, bIdx) => {
                  const seedNum = seedsPerConf + 1 + bIdx;
                  const isExpanded = expandedTeamId === team.id;
                  const tb = isExpanded ? computeTiebreakerMetrics(team) : null;
                  return (
                    <div
                      key={team.id}
                      className={`rounded-lg border text-xs ${
                        team.id === state.userTeamId
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                          : 'bg-slate-950/50 border-slate-800/70 text-slate-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left cursor-pointer hover:bg-white/[0.03] rounded-lg transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 text-center font-mono text-[11px] font-bold text-slate-500 shrink-0">
                            #{seedNum}
                          </span>
                          <TeamCrestSVG team={team} size={22} className="shrink-0 opacity-85" />
                          <span className="font-sans font-semibold text-slate-200 truncate">
                            {team.city} {team.name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            ({team.wins}-{team.losses}{team.ties ? `-${team.ties}` : ''})
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px]">
                          <span>{team.ovr} OVR</span>
                          <span className="text-[10px] text-slate-500">{isExpanded ? '▴' : '▾'}</span>
                        </div>
                      </button>

                      {isExpanded && tb && (
                        <div className="px-3 pb-2.5 pt-2 border-t border-slate-800/70 bg-slate-950/60 rounded-b-lg flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
                          <span>
                            Win% <strong className="text-white">{tb.winPct}</strong> · SOV <strong className="text-emerald-300">{tb.sovPct}</strong> · Conf <strong>{tb.confRecord}</strong> · Diff <strong>{tb.pointDiff}</strong> · OFF/DEF <strong>{team.off}/{team.def}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenTeamDossier?.(team.id)}
                            className="text-emerald-300 hover:underline font-bold cursor-pointer"
                          >
                            Dossier →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PILL 2: AGC BRACKET */}
      {playoffsSubTab === 'agc_bracket' && renderConferenceBracket('AGC')}

      {/* PILL 3: NGC BRACKET */}
      {playoffsSubTab === 'ngc_bracket' && renderConferenceBracket('NGC')}

      {/* PILL 4: GRIDIRON BOWL SPOTLIGHT */}
      {playoffsSubTab === 'gridiron_bowl' && renderGridironBowlSpotlight()}
    </div>
  );
};

// ============================================================================
// 2. GRIDIRON BOWL NEUTRAL-SITE HOST CITY BIDDING (BOARDROOM + CITY COUNCIL)
// ============================================================================

interface SuperBowlHostBiddingPanelProps {
  state: LeagueState;
  onExpandStadiumForBid: () => void;
  onBuildDomeRoofForBid: () => void;
  onRequestColdWeatherWaiver: () => void;
  onVerifyStep1Venue: () => void;
  onCallStep2CityCouncilVote: () => void;
  onLobbySuperBowlCommittee: () => void;
  onCallStep3BoardroomVote: () => void;
  onExecuteHostedSuperBowlPayoff: () => void;
}

export const SuperBowlHostBiddingPanel: React.FC<SuperBowlHostBiddingPanelProps> = ({
  state,
  onExpandStadiumForBid,
  onBuildDomeRoofForBid,
  onRequestColdWeatherWaiver,
  onVerifyStep1Venue,
  onCallStep2CityCouncilVote,
  onLobbySuperBowlCommittee,
  onCallStep3BoardroomVote,
  onExecuteHostedSuperBowlPayoff,
}) => {
  const bid = state.superBowlBid;
  const totalCap = state.stadium.lowerCap + state.stadium.clubCap + state.stadium.suiteCap;
  const capOk = totalCap >= 70000;
  const condOk = state.stadium.condition >= 80;
  const climateOk =
    bid.warmWeatherMarket || bid.hasDomeOrRetractableRoof || bid.coldWeatherWaiverGranted;
  const allStep1CriteriaMet = capOk && condOk && climateOk;

  const councilYesProjected = state.cityHall.council.filter(
    (c) => (c.relationship ?? c.supportScore) + ((state.cityHall.politicalCapital || 0) >= 50 ? 12 : 0) >= 48
  ).length;

  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Gridiron Bowl Neutral-Site Host City Bidding Pipeline ({state.stadium.name})
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Qualify your stadium, pass the 4-of-7 City Council Municipal Bid Package ($8M co-share), and defeat 2 rival AI finalist cities in the 32-Owner Boardroom Vote for a +$75M Unshared Cash & +$350M Enterprise Valuation windfall.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
            <span className="text-slate-400">Owner Legacy Pts: </span>
            <span className="text-amber-300 font-bold">{bid.ownerLegacyPoints}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
            <span className="text-slate-400">Gridiron Bowls Hosted: </span>
            <span className="text-emerald-400 font-bold">{bid.hostedCount}</span>
          </div>
        </div>
      </div>

      {bid.dynastyHomeSuperBowlAchieved && (
        <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-400 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
            <Crown className="w-4 h-4 text-amber-300" />
            <span>HOME-STADIUM GRIDIRON BOWL DYNASTY ACHIEVEMENT UNLOCKED!</span>
          </div>
          <span className="text-[11px] font-mono text-amber-300">
            Hosted & Reached Gridiron Bowl in Home Stadium
          </span>
        </div>
      )}

      {/* 3-Step Pipeline Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* STEP 1: VENUE ELIGIBILITY CHECK */}
        <div
          className={`rounded-xl border p-4 flex flex-col justify-between ${
            bid.step1VenueQualified
              ? 'border-emerald-500/40 bg-emerald-950/15'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Step 1: Venue Eligibility Check
              </span>
              {bid.step1VenueQualified ? (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                  CERTIFIED
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">
                  PENDING
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Capacity &ge; 70,000 Seats</span>
                <span className={`font-mono font-bold ${capOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {totalCap.toLocaleString()} / 70,000
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Stadium Condition &ge; 80%</span>
                <span className={`font-mono font-bold ${condOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {state.stadium.condition}% / 80%
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Climate / Roof Mandate</span>
                <span className={`font-mono font-bold ${climateOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {bid.warmWeatherMarket
                    ? 'Warm Market (>=50°F)'
                    : bid.hasDomeOrRetractableRoof
                    ? 'Retractable Dome'
                    : bid.coldWeatherWaiverGranted
                    ? 'Commish Waiver'
                    : 'Cold Open-Air'}
                </span>
              </div>
            </div>

            {/* Actionable Facility Upgrades to Pass Step 1 */}
            <div className="space-y-1.5 pt-1">
              {!capOk && (
                <button
                  onClick={onExpandStadiumForBid}
                  className="w-full py-1.5 px-3 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-semibold cursor-pointer"
                >
                  Expand Lower Bowl +5,500 Seats ($9.5M Cash)
                </button>
              )}
              {!climateOk && (
                <div className="space-y-1.5">
                  <button
                    onClick={onBuildDomeRoofForBid}
                    className="w-full py-1.5 px-3 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold cursor-pointer"
                  >
                    Construct Retractable Dome Roof ($24.0M Cash)
                  </button>
                  <button
                    onClick={onRequestColdWeatherWaiver}
                    className="w-full py-1.5 px-3 rounded bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 text-xs font-semibold cursor-pointer"
                  >
                    Petition Commissioner Cold-Weather Waiver (Req 75% Approval)
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={onVerifyStep1Venue}
            disabled={!allStep1CriteriaMet || bid.step1VenueQualified}
            className={`mt-3 w-full py-2 px-3 rounded-lg font-bold text-xs cursor-pointer ${
              bid.step1VenueQualified
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : allStep1CriteriaMet
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {bid.step1VenueQualified
              ? 'Step 1 Venue Certified by League Office'
              : 'Certify Step 1 Venue Eligibility'}
          </button>
        </div>

        {/* STEP 2: CITY COUNCIL MUNICIPAL BID PACKAGE */}
        <div
          className={`rounded-xl border p-4 flex flex-col justify-between ${
            bid.step2CouncilApproved
              ? 'border-emerald-500/40 bg-emerald-950/15'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Step 2: City Council Bid Package
              </span>
              {bid.step2CouncilApproved ? (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                  PASSED ({bid.step2CouncilYesVotes}-of-7)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">
                  REQ 4-OF-7 VOTES
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400">
              Requires a 4-of-7 City Hall vote approving Municipal Hotel/Ticket Tax Exemptions, Homeland Security task forces, and Hybrid Grass Field Resodding ($8.0M franchise co-share).
            </p>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Franchise Resodding & Security Co-Share</span>
                <span className="font-mono font-bold text-amber-300">$8.0M Cash</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Projected City Council Whip Count</span>
                <span
                  className={`font-mono font-bold ${
                    councilYesProjected >= 4 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {councilYesProjected} / 7 YES Votes
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Municipal Tax Exemption Package</span>
                <span className="font-mono text-emerald-300">100% Hospitality Waiver</span>
              </div>
            </div>
          </div>

          <button
            onClick={onCallStep2CityCouncilVote}
            disabled={!bid.step1VenueQualified || bid.step2CouncilApproved}
            className={`mt-3 w-full py-2 px-3 rounded-lg font-bold text-xs cursor-pointer ${
              bid.step2CouncilApproved
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : bid.step1VenueQualified
                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {bid.step2CouncilApproved
              ? `Municipal Bid Approved (${bid.step2CouncilYesVotes}-of-7)`
              : 'Call 4-of-7 City Council Vote ($8.0M Co-Share)'}
          </button>
        </div>

        {/* STEP 3: 32-OWNER BOARDROOM HOST VOTE & PAYOFF */}
        <div
          className={`rounded-xl border p-4 flex flex-col justify-between ${
            bid.step3BoardroomWon
              ? 'border-emerald-500/40 bg-emerald-950/15'
              : 'border-slate-800 bg-slate-950/80'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                Step 3: 32-Owner Boardroom Ballot
              </span>
              {bid.step3BoardroomWon ? (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                  WON BID ({bid.step3UserVotes} VOTES)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px]">
                  3-CITY FINALIST BALLOT
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-xs">
              {bid.rivalFinalists.map((riv) => (
                <div
                  key={riv.teamId}
                  className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800"
                >
                  <span>Rival Finalist: {riv.stadiumName}</span>
                  <span className="font-mono text-rose-300 font-bold">
                    ~{riv.projectedVotes} Votes
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-emerald-500/30">
                <span>Lobbying & Luxury Box Favors Committed</span>
                <span className="font-mono text-emerald-400 font-bold">
                  ${bid.lobbyingSpentM.toFixed(1)}M ({bid.favorsCommitted} Favors)
                </span>
              </div>
            </div>

            {!bid.step3BoardroomWon && (
              <button
                onClick={onLobbySuperBowlCommittee}
                disabled={!bid.step2CouncilApproved}
                className={`w-full py-1.5 px-3 rounded text-xs font-semibold cursor-pointer ${
                  bid.step2CouncilApproved
                    ? 'bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Host VIP Owner Suite Gala & Lobby Committee ($3.0M Cash)
              </button>
            )}
          </div>

          <div className="space-y-1.5 mt-3">
            {!bid.step3BoardroomWon ? (
              <button
                onClick={onCallStep3BoardroomVote}
                disabled={!bid.step2CouncilApproved}
                className={`w-full py-2 px-3 rounded-lg font-bold text-xs cursor-pointer ${
                  bid.step2CouncilApproved
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Call 32-Owner Gridiron Bowl Host Ballot
              </button>
            ) : (
              <button
                onClick={onExecuteHostedSuperBowlPayoff}
                className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Execute Gridiron Bowl Host Windfall (+$75M Cash / +$350M Val)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. LIVE NFU HONORS AWARD RACES & ALL-PRO TRACKER
// ============================================================================

interface NflHonorsAndAllProPanelProps {
  state: LeagueState;
  onConferNflHonorsAwards: () => void;
}

export const NflHonorsAndAllProPanel: React.FC<NflHonorsAndAllProPanelProps> = ({
  state,
  onConferNflHonorsAwards,
}) => {
  const [selectedCat, setSelectedCat] = useState<AwardCategoryId>('MVP');
  const honors = computeLiveNflHonorsAndAllPro(state);

  const catLabels: { id: AwardCategoryId; label: string; badge: string }[] = [
    { id: 'MVP', label: 'NFU MVP', badge: '+25 Gridiron Pantheon HOF Pts' },
    { id: 'OPOY', label: 'Off. Player (OPOY)', badge: '+15 Gridiron Pantheon HOF Pts' },
    { id: 'DPOY', label: 'Def. Player (DPOY)', badge: '+15 Gridiron Pantheon HOF Pts' },
    { id: 'OROY', label: 'Off. Rookie (OROY)', badge: '+8 HOF / Morale' },
    { id: 'DROY', label: 'Def. Rookie (DROY)', badge: '+8 HOF / Morale' },
    { id: 'COTY', label: 'Coach of Year (COTY)', badge: '+1 Draft Rd Trade Value' },
    { id: 'EOTY', label: 'Executive / GM (EOTY)', badge: '+1 Draft Rd Trade Value' },
  ];

  const activeCandidates = honors.categories[selectedCat] || [];

  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Live NFU Honors Award Races & 1st/2nd-Team All-Union Tracker
            </h3>
            {state.honorsAwardedThisSeason && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                SEASON {state.seasonYear} HONORS CONFERRED
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Winning MVP (+25 pts), OPOY/DPOY (+15 pts), or 1st-Team All-Union (+14 pts) boosts Gridiron Pantheon Hall of Fame Scores; expiring 1st-Team All-Union stars add +20 CFA Points to the Appendix V Compensatory Pick formula; COTY/EOTY adds +1 Draft Round to Staff Trade Buyouts.
          </p>
        </div>

        <button
          onClick={onConferNflHonorsAwards}
          disabled={state.honorsAwardedThisSeason}
          className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
            state.honorsAwardedThisSeason
              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
          }`}
        >
          <Trophy className="w-4 h-4" />
          {state.honorsAwardedThisSeason
            ? 'NFU Honors Conferred for Current Season'
            : 'Confer Official NFU Honors & All-Union Accolades'}
        </button>
      </div>

      {/* Category Selector Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {catLabels.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCat(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCat === cat.id
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
            }`}
          >
            <span>{cat.label}</span>
            <span
              className={`ml-1.5 text-[10px] font-mono ${
                selectedCat === cat.id ? 'text-slate-900' : 'text-amber-400'
              }`}
            >
              ({cat.badge})
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 Cols: Top 5 Leaderboard for Selected Award */}
        <div className="lg:col-span-7 bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
            <span>Top 5 Live Ballot — {catLabels.find((c) => c.id === selectedCat)?.label}</span>
            <span className="font-mono text-[11px] text-slate-400">AP 50-Voter Panel Projection</span>
          </div>

          {activeCandidates.map((cand, idx) => (
            <div
              key={cand.id}
              className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${
                cand.isUser
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                  : idx === 0
                  ? 'bg-amber-500/10 border-amber-500/30 text-slate-100'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-bold ${
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  #{idx + 1}
                </span>
                <div>
                  <div className="font-bold flex items-center gap-1.5">
                    <span>{cand.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                      {cand.teamAbbr} • {cand.roleOrPos}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ({cand.ovr} OVR)
                    </span>
                    {cand.isUser && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                        YOUR FRANCHISE
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {cand.statLine}
                  </div>
                </div>
              </div>

              <div className="text-right font-mono">
                <div className="text-xs font-bold text-amber-300">
                  {cand.voteScore} Vote Pts
                </div>
                <div className="text-[10px] text-emerald-400">
                  +{cand.hofBoost} Gridiron Pantheon HOF {cand.cfaPointsBoost > 0 ? `• +${cand.cfaPointsBoost} CFA Pts` : ''}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right 5 Cols: 1st-Team & 2nd-Team All-Pro Roster Selections & Hooks */}
        <div className="lg:col-span-5 bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
              <span>1st-Team All-Union Selections (Your Franchise)</span>
              <span className="font-mono text-[10px] text-amber-300">+14 HOF / +20 CFA Pts</span>
            </div>
            <div className="space-y-1.5">
              {honors.firstTeamAllPro.map((ap) => {
                const livePlayer = state.roster.find((p) => p.id === ap.id);
                return (
                  <div
                    key={ap.id}
                    className="flex items-center justify-between p-2 rounded bg-slate-900 border border-emerald-500/30 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {ap.pos} {ap.name}{' '}
                        <span className="text-emerald-400 font-mono">({ap.ovr} OVR)</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Gridiron Pantheon HOF Score: {livePlayer?.cantonHofScore || 45} pts (+14) •{' '}
                        {ap.expiring ? (
                          <span className="text-amber-300">Expiring FA: +20 Appendix V CFA Pts</span>
                        ) : (
                          <span>Under Contract ({livePlayer?.yearsLeft} yrs)</span>
                        )}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold">
                      1ST-TEAM ALL-UNION
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
              2nd-Team All-Union Selections (+7 Gridiron Pantheon HOF / +10 CFA Pts)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {honors.secondTeamAllPro.map((ap) => (
                <div
                  key={ap.id}
                  className="p-2 rounded bg-slate-900 border border-slate-800 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-200">
                    {ap.pos} {ap.name}
                  </span>
                  <span className="font-mono text-[10px] text-sky-300">{ap.ovr} OVR</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. CBA ARTICLE 13 CONTRACT INCENTIVES: LTBE vs. NLTBE & WEEK 17/18 BENCHING DILEMMA
// ============================================================================

interface CbaArticle13IncentivesPanelProps {
  state: LeagueState;
  onResolveIncentiveDilemma: (
    choice: 'PLAY_NORMALLY' | 'PAY_EARLY_GOOD_FAITH' | 'BENCH_TO_BLOCK'
  ) => void;
  onAddPlayerIncentiveClause: (
    playerId: string,
    kind: 'LTBE' | 'NLTBE' | 'PER_GAME_ACTIVE',
    amountM: number,
    metric: string
  ) => void;
  onSimulateStarterIncentiveTrigger: (playerId: string) => void;
  onCycleIncentiveDilemmaPlayer?: (playerId: string) => void;
}

export const CbaArticle13IncentivesPanel: React.FC<CbaArticle13IncentivesPanelProps> = ({
  state,
  onResolveIncentiveDilemma,
  onAddPlayerIncentiveClause,
  onSimulateStarterIncentiveTrigger,
  onCycleIncentiveDilemmaPlayer,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    state.roster[0]?.id || ''
  );
  const [clauseKind, setClauseKind] = useState<'LTBE' | 'NLTBE' | 'PER_GAME_ACTIVE'>('NLTBE');
  const [clauseAmountM, setClauseAmountM] = useState<number>(2.5);
  const [clauseMetric, setClauseMetric] = useState<string>(
    '12.5+ Sacks / 1,250 Scrimmage Yds / All-Union Selection'
  );

  const totalLtbeOnCapM = state.roster.reduce(
    (sum, p) => sum + (p.ltbeIncentiveM || 0),
    0
  );
  const totalNltbePendingM = state.roster.reduce(
    (sum, p) => sum + (p.nltbeIncentiveM || 0),
    0
  );
  const totalPerGameBonusesM = state.roster.reduce(
    (sum, p) => sum + (p.perGameRosterBonusM || 0),
    0
  );

  const playersWithIncentives = state.roster.filter(
    (p) =>
      (p.ltbeIncentiveM || 0) > 0 ||
      (p.nltbeIncentiveM || 0) > 0 ||
      (p.perGameRosterBonusM || 0) > 0
  );

  const dilemma = state.activeIncentiveDilemma;

  return (
    <div className="space-y-4">
      {/* CBA Article 13 Section 6(c) Summary Metrics Bar */}
      <div className="bg-slate-900/90 border border-sky-500/30 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-sky-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                CBA Article 13 Section 6(c) Contract Incentives: LTBE vs. NLTBE & 48-Man Active Bonuses
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              LTBE (Likely To Be Earned) counts 100% against THIS season&apos;s Cap immediately; unearned LTBE credits roll over to next year&apos;s Cap. NLTBE (Not Likely To Be Earned) counts $0 now, but if earned deducts Owner Liquid Cash immediately and charges NEXT year&apos;s Salary Cap.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-950 border border-amber-500/30">
            <div className="text-[10px] text-amber-300 uppercase font-mono">
              Active LTBE on {state.seasonYear} Cap
            </div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">
              ${totalLtbeOnCapM.toFixed(2)}M
            </div>
            <div className="text-[10px] text-slate-400">Counts 100% on Current Cap</div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-950 border border-sky-500/30">
            <div className="text-[10px] text-sky-300 uppercase font-mono">
              Active NLTBE Escalators
            </div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">
              ${totalNltbePendingM.toFixed(2)}M
            </div>
            <div className="text-[10px] text-slate-400">$0 Current Cap Hit at Signing</div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-950 border border-purple-500/30">
            <div className="text-[10px] text-purple-300 uppercase font-mono">
              48-Man Per-Game Roster Bonuses
            </div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">
              ${totalPerGameBonusesM.toFixed(2)}M
            </div>
            <div className="text-[10px] text-slate-400">Injury Cap Shield (NLTBE &gt; Prior GP)</div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/40">
            <div className="text-[10px] text-emerald-300 uppercase font-mono">
              {state.seasonYear + 1} Unearned LTBE Credit
            </div>
            <div className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
              +${(state.ltbeNextYearCarryoverCreditM || 0).toFixed(2)}M
            </div>
            <div className="text-[10px] text-slate-400">Next Season Cap Carryover</div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-950 border border-rose-500/40">
            <div className="text-[10px] text-rose-300 uppercase font-mono">
              {state.seasonYear + 1} Earned NLTBE Cap Charge
            </div>
            <div className="text-sm font-mono font-bold text-rose-400 mt-0.5">
              -${(state.nltbeNextYearCapChargeM || 0).toFixed(2)}M
            </div>
            <div className="text-[10px] text-slate-400">Deducted from Next Year Cap</div>
          </div>
        </div>
      </div>

      {/* THE WEEK 17/18 INCENTIVE THRESHOLD OWNER DILEMMA */}
      {dilemma && (
        <div
          className={`rounded-xl border p-4 ${
            dilemma.resolved
              ? 'bg-slate-900/70 border-slate-800'
              : 'bg-amber-950/20 border-amber-500/50 shadow-lg shadow-amber-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Week 17/18 NLTBE Incentive Threshold Owner Dilemma — {dilemma.playerPos}{' '}
                {dilemma.playerName} (${dilemma.bonusAmountM.toFixed(2)}M Bonus)
              </h4>
            </div>
            <span className="px-2 py-0.5 rounded bg-slate-950 border border-amber-500/40 text-[10px] font-mono text-amber-300">
              {dilemma.resolved
                ? `RESOLVED: ${dilemma.resolutionChoice}`
                : 'URGENT FRONT OFFICE DIRECTIVE REQUIRED'}
            </span>
          </div>

          <p className="text-xs text-slate-200 mb-3">{dilemma.progressSummary}</p>

          {!dilemma.resolved ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <button
                onClick={() => onResolveIncentiveDilemma('PLAY_NORMALLY')}
                className="p-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-left transition-all cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-300">
                  1. Play Him Normally / Help Him Hit Bonus
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Pays -${dilemma.bonusAmountM.toFixed(2)}M Owner Cash &amp; next-year NLTBE Cap Charge. Grants <span className="text-emerald-300 font-semibold">+10 Locker Room Chemistry</span> &amp; <span className="text-emerald-300 font-semibold">+8 NFPG Report Card</span>.
                </div>
              </button>

              <button
                onClick={() => onResolveIncentiveDilemma('PAY_EARLY_GOOD_FAITH')}
                className="p-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-left transition-all cursor-pointer"
              >
                <div className="text-xs font-bold text-sky-300">
                  2. Pay Out Bonus Early in Good Faith
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Honor the -${dilemma.bonusAmountM.toFixed(2)}M payout immediately even if he rests. Grants <span className="text-sky-300 font-semibold">+18 Player Loyalty</span> &amp; <span className="text-sky-300 font-semibold">+12 Free Agency Recruiting Rep</span>.
                </div>
              </button>

              <button
                onClick={() => onResolveIncentiveDilemma('BENCH_TO_BLOCK')}
                className="p-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-left transition-all cursor-pointer"
              >
                <div className="text-xs font-bold text-rose-300">
                  3. Order Coach to Bench / Limit Snaps to Block Payout
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Saves +${dilemma.bonusAmountM.toFixed(2)}M Cash &amp; Next-Year Cap Space, but inflicts <span className="text-rose-300 font-semibold">-35 Player Morale, -15 Chemistry</span> &amp; triggers an <span className="text-rose-300 font-semibold">NFPG Union Grievance</span>!
                </div>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Executive resolution logged. You can trigger another starter&apos;s Week 17/18 NLTBE threshold dilemma from the table below.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Interactive Add / Structure CBA Article 13 Incentive Clause Builder */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Attach / Structure CBA Article 13 Incentive Clause ($0.5M – $5.0M) or 48-Man Active Roster Bonus
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              Select Roster Player
            </label>
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
            >
              {state.roster.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.pos} {p.name} ({p.ovr} OVR • Cap ${calcPlayerCapHit(p).toFixed(2)}M)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              CBA Article 13 Classification
            </label>
            <select
              value={clauseKind}
              onChange={(e) =>
                setClauseKind(e.target.value as 'LTBE' | 'NLTBE' | 'PER_GAME_ACTIVE')
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
            >
              <option value="NLTBE">NLTBE ($0 Current Cap • Next-Yr Charge if Hit)</option>
              <option value="LTBE">LTBE (100% Current Cap • Next-Yr Credit if Missed)</option>
              <option value="PER_GAME_ACTIVE">48-Man Per-Game Active Bonus (Injury Cap Shield)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              Bonus Amount: ${clauseAmountM.toFixed(2)}M
            </label>
            <input
              type="range"
              min={0.5}
              max={5.0}
              step={0.25}
              value={clauseAmountM}
              onChange={(e) => setClauseAmountM( parseFloat(e.target.value) )}
              className="w-full accent-emerald-400"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
              Statistical / Playtime Trigger
            </label>
            <input
              type="text"
              value={clauseMetric}
              onChange={(e) => setClauseMetric(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
            />
          </div>

          <div className="md:col-span-2">
            <button
              onClick={() =>
                onAddPlayerIncentiveClause(
                  selectedPlayerId,
                  clauseKind,
                  clauseAmountM,
                  clauseMetric
                )
              }
              className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Attach Clause
            </button>
          </div>
        </div>
      </div>

      {/* Active Roster Incentives Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Active CBA Article 13 Contract Incentive Ledger ({playersWithIncentives.length} Contracts)
          </h4>
          <span className="text-[11px] font-mono text-slate-400">
            Click &quot;Trigger Week 17/18 Dilemma&quot; or &quot;Reconcile Incentive&quot; on any starter
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                <th className="py-2 px-2">Player</th>
                <th className="py-2 px-2">Base + Prorated</th>
                <th className="py-2 px-2">LTBE (On Cap Now)</th>
                <th className="py-2 px-2">NLTBE ($0 Cap Now)</th>
                <th className="py-2 px-2">48-Man Per-Game</th>
                <th className="py-2 px-2">Threshold &amp; Progress</th>
                <th className="py-2 px-2">Current Cap Hit</th>
                <th className="py-2 px-2 text-right">Executive Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {playersWithIncentives.map((p) => (
                <tr key={p.id} className="hover:bg-slate-950/60">
                  <td className="py-2 px-2 font-semibold text-white">
                    <span className="text-amber-300 font-mono mr-1">{p.pos}</span>
                    {p.name}{' '}
                    <span className="text-[10px] font-mono text-slate-400">
                      ({p.ovr} OVR)
                    </span>
                  </td>
                  <td className="py-2 px-2 font-mono text-slate-300">
                    ${(p.baseSalary + p.signingBonusProrated).toFixed(2)}M
                  </td>
                  <td className="py-2 px-2 font-mono">
                    {(p.ltbeIncentiveM || 0) > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        ${(p.ltbeIncentiveM || 0).toFixed(2)}M (LTBE)
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2 font-mono">
                    {(p.nltbeIncentiveM || 0) > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">
                        ${(p.nltbeIncentiveM || 0).toFixed(2)}M (NLTBE)
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2 font-mono">
                    {(p.perGameRosterBonusM || 0) > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        ${(p.perGameRosterBonusM || 0).toFixed(2)}M ({p.priorSeasonGamesPlayed || 12}/17 LTBE)
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2">
                    <div className="text-[11px] text-slate-200">{p.incentiveMetric}</div>
                    <div className="w-32 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full ${
                          p.incentiveEarned
                            ? 'bg-emerald-400'
                            : p.incentiveBenchedByOwner
                            ? 'bg-rose-500'
                            : 'bg-amber-400'
                        }`}
                        style={{ width: `${Math.min(100, p.incentiveProgressPct || 75)}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-2 px-2 font-mono font-bold text-emerald-400">
                    ${calcPlayerCapHit(p).toFixed(2)}M
                  </td>
                  <td className="py-2 px-2 text-right space-x-1.5">
                    {onCycleIncentiveDilemmaPlayer && (p.nltbeIncentiveM || 0) > 0 && (
                      <button
                        onClick={() => onCycleIncentiveDilemmaPlayer(p.id)}
                        className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-mono cursor-pointer"
                      >
                        Week 17/18 Dilemma
                      </button>
                    )}
                    <button
                      onClick={() => onSimulateStarterIncentiveTrigger(p.id)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono cursor-pointer"
                    >
                      {p.incentiveEarned ? 'Earned (Settled)' : 'Reconcile Bonus'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
