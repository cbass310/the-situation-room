import React, { useMemo, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  GraduationCap,
  MapPin,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { FranchiseOwner, LeagueState, Player, RpgNpcTarget } from './types';
import { NoirPortraitCard, TeamCrestSVG } from './NoirSvgStudio';
import { calcPlayerCapHit, fmtM2 } from './engine';
import {
  buildLeagueAdvancedAnalytics,
  formatOrdinalRank,
  formatSignedEpa,
  formatSignedPct,
  TeamAdvancedAnalytics,
} from './advancedAnalyticsEngine';

export type StatsSubTabId = 'leaders' | 'individual' | 'teams' | 'analytics' | 'comparison';

export type IndividualStatCategoryId =
  | 'passing'
  | 'rushing'
  | 'receiving'
  | 'blocking'
  | 'defense'
  | 'kicking'
  | 'punting'
  | 'returns';

export type TeamStatsSubCategoryId =
  | 'offense'
  | 'defense'
  | 'turnovers'
  | 'situational';

export type LeadersScopeId = 'ALL_32' | 'AGC' | 'NGC' | 'USER_TEAM';

import {
  buildMadden08LeagueStatsSuite,
  type SynthesizedPlayerSeasonStats,
  type SynthesizedTeamSeasonStats,
} from './leagueStatsSuite';
export {
  buildMadden08LeagueStatsSuite,
  type SynthesizedPlayerSeasonStats,
  type SynthesizedTeamSeasonStats,
} from './leagueStatsSuite';

interface Madden08FranchiseStatsPanelProps {
  state: LeagueState;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onOpenPlayerModal?: (player: Player) => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
}

export const Madden08FranchiseStatsPanel: React.FC<Madden08FranchiseStatsPanelProps> = ({
  state,
  onOpenRpgModal,
  onOpenTeamDossier,
}) => {
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  // Determine default scheduled opponent for Team-vs-Team Tale of the Tape
  const scheduledOppId = useMemo(() => {
    const weekIdx = Math.max(0, Math.min(state.schedule.length - 1, state.week - 1));
    const weekGames = state.schedule[weekIdx] || [];
    const userGame = weekGames.find(
      (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
    );
    if (userGame) {
      return userGame.homeId === state.userTeamId ? userGame.awayId : userGame.homeId;
    }
    const rival = state.owners.find(
      (o) => o.id !== state.userTeamId && o.div === userTeam.div
    );
    return rival?.id || state.owners.find((o) => o.id !== state.userTeamId)?.id || '2';
  }, [state.schedule, state.week, state.userTeamId, state.owners, userTeam.div]);

  const [subTab, setSubTab] = useState<StatsSubTabId>('leaders');
  const [leadersScope, setLeadersScope] = useState<LeadersScopeId>('ALL_32');
  const [individualTeamFilter, setIndividualTeamFilter] = useState<string>('ALL_32');
  const [individualCategory, setIndividualCategory] =
    useState<IndividualStatCategoryId>('passing');
  const [sortCol, setSortCol] = useState<string>('primary');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const [teamSubCat, setTeamSubCat] = useState<TeamStatsSubCategoryId>('offense');
  const [teamSortCol, setTeamSortCol] = useState<string>('primary');
  const [teamSortAsc, setTeamSortAsc] = useState<boolean>(false);

  const [comparisonOppId, setComparisonOppId] = useState<string>(scheduledOppId);
  const [careerModalPlayer, setCareerModalPlayer] =
    useState<SynthesizedPlayerSeasonStats | null>(null);
  const [analyticsSortCol, setAnalyticsSortCol] = useState<string>('totalDvoaPct');
  const [analyticsSortAsc, setAnalyticsSortAsc] = useState<boolean>(false);
  const [gvaPosFilter, setGvaPosFilter] = useState<string>('ALL');
  const [gvaScopeFilter, setGvaScopeFilter] = useState<'ALL_32' | 'USER_TEAM'>('ALL_32');

  const { allPlayers, teamStats } = useMemo(
    () => buildMadden08LeagueStatsSuite(state),
    [state]
  );

  const advancedAnalytics = useMemo(
    () => buildLeagueAdvancedAnalytics(state),
    [state]
  );

  const userTeamAnalytics =
    advancedAnalytics.teamById[state.userTeamId] || advancedAnalytics.teams[0];

  const sortedAnalyticsTeams = useMemo(() => {
    const getVal = (t: TeamAdvancedAnalytics, col: string): number | string => {
      switch (col) {
        case 'team':
          return `${t.team.city} ${t.team.name}`;
        case 'record':
          return t.gp > 0 ? t.wins / t.gp : 0;
        case 'epaPerPlay':
          return t.epaPerPlay;
        case 'passEpaPerPlay':
          return t.passEpaPerPlay;
        case 'rushEpaPerPlay':
          return t.rushEpaPerPlay;
        case 'offDvoaPct':
          return t.offDvoaPct;
        case 'defDvoaPct':
          return t.defDvoaPct;
        case 'totalDvoaPct':
        default:
          return t.totalDvoaPct;
      }
    };
    return [...advancedAnalytics.teams].sort((a, b) => {
      const va = getVal(a, analyticsSortCol);
      const vb = getVal(b, analyticsSortCol);
      if (typeof va === 'string' && typeof vb === 'string') {
        return analyticsSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      const na = Number(va) || 0;
      const nb = Number(vb) || 0;
      if (na !== nb) return analyticsSortAsc ? na - nb : nb - na;
      return a.totalDvoaRank - b.totalDvoaRank;
    });
  }, [advancedAnalytics.teams, analyticsSortCol, analyticsSortAsc]);

  const handleToggleAnalyticsSort = (colId: string) => {
    if (analyticsSortCol === colId) {
      setAnalyticsSortAsc((prev) => !prev);
    } else {
      setAnalyticsSortCol(colId);
      // Lower/more-negative Def DVOA is better (#1), and A-Z for team name
      setAnalyticsSortAsc(colId === 'defDvoaPct' || colId === 'team');
    }
  };

  const { topGvaLeaders, bottomGvaLeaders } = useMemo(() => {
    let pool = advancedAnalytics.players.filter((pl) =>
      advancedAnalytics.isPreKickoffZeroGames ? pl.isStarter : pl.gp > 0
    );
    if (gvaScopeFilter === 'USER_TEAM') {
      pool = pool.filter((pl) => pl.isUserTeam);
    }
    if (gvaPosFilter !== 'ALL') {
      pool = pool.filter((pl) => pl.player.pos === gvaPosFilter);
    }
    const desc = [...pool].sort(
      (a, b) => b.gvaGrade - a.gvaGrade || b.player.ovr - a.player.ovr
    );
    const asc = [...pool]
      .filter((pl) => pl.isStarter || gvaScopeFilter === 'USER_TEAM')
      .sort((a, b) => a.gvaGrade - b.gvaGrade || a.player.ovr - b.player.ovr);
    return {
      topGvaLeaders: desc.slice(0, 10),
      bottomGvaLeaders: asc.slice(0, 10),
    };
  }, [advancedAnalytics, gvaPosFilter, gvaScopeFilter]);

  const userTeamStats =
    teamStats.find((t) => t.team.id === state.userTeamId) || teamStats[0];

  // Filter players for Pill 1 (Spotlight Leaders)
  const scopedLeaderPlayers = useMemo(() => {
    if (leadersScope === 'USER_TEAM') {
      return allPlayers.filter((x) => x.team.id === state.userTeamId);
    }
    if (leadersScope === 'AGC') {
      return allPlayers.filter((x) => x.team.conf === 'AGC');
    }
    if (leadersScope === 'NGC') {
      return allPlayers.filter((x) => x.team.conf === 'NGC');
    }
    return allPlayers;
  }, [allPlayers, leadersScope, state.userTeamId]);

  const isPreWeek1ZeroGames = useMemo(
    () => state.owners.every((t) => (t.wins || 0) + (t.losses || 0) + (t.ties || 0) === 0),
    [state.owners]
  );

  // Build 8 Spotlight Leader Cards for Pill 1
  const spotlightCards = useMemo(() => {
    const topPassers = [...scopedLeaderPlayers]
      .filter((x) =>
        isPreWeek1ZeroGames ? x.player.pos === 'QB' && x.isStarter : x.player.pos === 'QB' && x.att > 0
      )
      .sort((a, b) => b.passYds - a.passYds || b.passTd - a.passTd || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topRushers = [...scopedLeaderPlayers]
      .filter((x) => (isPreWeek1ZeroGames ? x.player.pos === 'RB' && x.isStarter : x.rushAtt > 0))
      .sort((a, b) => b.rushYds - a.rushYds || b.rushTd - a.rushTd || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topReceivers = [...scopedLeaderPlayers]
      .filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'WR' || x.player.pos === 'TE') && x.isStarter
          : x.rec > 0
      )
      .sort((a, b) => b.recYds - a.recYds || b.rec - a.rec || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topPassRushers = [...scopedLeaderPlayers]
      .filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'DL' || x.player.pos === 'LB') && x.isStarter
          : x.sacks > 0 || x.player.pos === 'DL' || x.player.pos === 'LB'
      )
      .sort((a, b) => b.sacks - a.sacks || b.qbHits - a.qbHits || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topTacklers = [...scopedLeaderPlayers]
      .filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'LB' || x.player.pos === 'S' || x.player.pos === 'DL') && x.isStarter
          : x.totalTak > 0
      )
      .sort((a, b) => b.totalTak - a.totalTak || b.soloTak - a.soloTak || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topBallhawks = [...scopedLeaderPlayers]
      .filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'CB' || x.player.pos === 'S') && x.isStarter
          : x.defInt > 0 || x.player.pos === 'CB' || x.player.pos === 'S'
      )
      .sort((a, b) => b.defInt - a.defInt || b.pd - a.pd || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topTrenchBlockers = [...scopedLeaderPlayers]
      .filter((x) => (isPreWeek1ZeroGames ? x.player.pos === 'OL' && x.isStarter : x.player.pos === 'OL'))
      .sort((a, b) => b.pancakes - a.pancakes || a.sacksAllowed - b.sacksAllowed || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    const topKickers = [...scopedLeaderPlayers]
      .filter((x) => (isPreWeek1ZeroGames ? x.player.pos === 'K' && x.isStarter : x.player.pos === 'K'))
      .sort((a, b) => b.kickPts - a.kickPts || b.fgPct - a.fgPct || b.player.ovr - a.player.ovr)
      .slice(0, 5);

    return [
      {
        id: 'passing',
        title: '1. Passing Yards & TDs',
        subtitle: 'YDS · TD · INT · COMP% · QBR',
        accent: 'emerald',
        items: topPassers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.passYds.toLocaleString()} YDS`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.passTd} TD · ${x.passInt} INT · ${x.compPct}% · ${x.qbr} QBR`,
      },
      {
        id: 'rushing',
        title: '2. Rushing Yards & TDs',
        subtitle: 'YDS · ATT · YPC · TD · BTK',
        accent: 'cyan',
        items: topRushers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.rushYds.toLocaleString()} YDS`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.rushAtt} ATT · ${x.ypc} YPC · ${x.rushTd} TD · ${x.btk} BTK`,
      },
      {
        id: 'receiving',
        title: '3. Rec Yards & Receptions',
        subtitle: 'YDS · REC · YPR · TD · YAC',
        accent: 'amber',
        items: topReceivers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.recYds.toLocaleString()} YDS`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.rec} REC · ${x.ypr} YPR · ${x.recTd} TD · ${x.yac} YAC`,
      },
      {
        id: 'pass_rush',
        title: '4. Pass Rush & Sacks',
        subtitle: 'SACKS · TFL · QB HITS · FF',
        accent: 'rose',
        items: topPassRushers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.sacks.toFixed(1)} SACKS`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.tfl} TFL · ${x.qbHits} QB HITS · ${x.ff} FF`,
      },
      {
        id: 'tackles',
        title: '5. Defensive Tackles',
        subtitle: 'TOTAL TAK · SOLO · TFL · PD',
        accent: 'sky',
        items: topTacklers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.totalTak} TOTAL TAK`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.soloTak} SOLO · ${x.tfl} TFL · ${x.pd} PD`,
      },
      {
        id: 'interceptions',
        title: '6. Interceptions',
        subtitle: 'INT · PD · INT YDS · INT TD',
        accent: 'purple',
        items: topBallhawks,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) => `${x.defInt} INT`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.pd} PD · ${x.intYds} INT YDS · ${x.intTd} INT TD`,
      },
      {
        id: 'blocking',
        title: '7. Offensive Line Leaders',
        subtitle: 'PANCAKE BLOCKS · SACKS ALLOWED · PASS BLK %',
        accent: 'amber',
        items: topTrenchBlockers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.pancakes} PANCAKES`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.sacksAllowed} SACKS ALLOWED · ${x.passBlockPct}% PASS BLK`,
      },
      {
        id: 'kicking',
        title: '8. Kicking & Special Teams',
        subtitle: 'PTS · FGM/FGA · FG% · LONG · RET TD',
        accent: 'teal',
        items: topKickers,
        formatPrimary: (x: SynthesizedPlayerSeasonStats) => `${x.kickPts} PTS`,
        formatSecondary: (x: SynthesizedPlayerSeasonStats) =>
          `${x.fgm}/${x.fga} FG (${x.fgPct}%) · ${x.fgLong} LNG · ${x.totalReturnTd} RET TD`,
      },
    ];
  }, [scopedLeaderPlayers, isPreWeek1ZeroGames]);

  // Filter & Sort Players for Pill 2 (Individual Player Stats)
  const filteredIndividualPlayers = useMemo(() => {
    let base = allPlayers;
    if (individualTeamFilter === 'USER_TEAM') {
      base = base.filter((x) => x.team.id === state.userTeamId);
    } else if (individualTeamFilter === 'AGC') {
      base = base.filter((x) => x.team.conf === 'AGC');
    } else if (individualTeamFilter === 'NGC') {
      base = base.filter((x) => x.team.conf === 'NGC');
    } else if (individualTeamFilter !== 'ALL_32') {
      base = base.filter((x) => x.team.id === individualTeamFilter);
    }

    // Filter strictly to active contributors (or projected starters at 0-0-0 prior to Week 1 Kickoff)
    if (individualCategory === 'passing') {
      base = base.filter((x) => (isPreWeek1ZeroGames ? x.player.pos === 'QB' && x.isStarter : x.att > 0));
    } else if (individualCategory === 'rushing') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames ? (x.player.pos === 'RB' || x.player.pos === 'QB') && x.isStarter : x.rushAtt > 0
      );
    } else if (individualCategory === 'receiving') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'WR' || x.player.pos === 'TE' || x.player.pos === 'RB') && x.isStarter
          : x.tgts > 0
      );
    } else if (individualCategory === 'blocking') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'OL' || x.player.pos === 'TE') && x.isStarter
          : (x.player.pos === 'OL' || x.player.pos === 'TE') && x.gp > 0 && x.pancakes > 0
      );
    } else if (individualCategory === 'defense') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'DL' || x.player.pos === 'LB' || x.player.pos === 'CB' || x.player.pos === 'S') &&
            x.isStarter
          : (x.player.pos === 'DL' ||
              x.player.pos === 'LB' ||
              x.player.pos === 'CB' ||
              x.player.pos === 'S') &&
            x.gp > 0 &&
            (x.totalTak > 0 || x.sacks > 0 || x.defInt > 0)
      );
    } else if (individualCategory === 'kicking') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames ? x.player.pos === 'K' && x.isStarter : x.player.pos === 'K' && x.fga > 0
      );
    } else if (individualCategory === 'punting') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames ? x.player.pos === 'P' && x.isStarter : x.player.pos === 'P' && x.punts > 0
      );
    } else if (individualCategory === 'returns') {
      base = base.filter((x) =>
        isPreWeek1ZeroGames
          ? (x.player.pos === 'WR' || x.player.pos === 'RB' || x.player.pos === 'CB') && x.isStarter
          : x.kr > 0 || x.pr > 0
      );
    }

    const getVal = (item: SynthesizedPlayerSeasonStats, col: string): number | string => {
      switch (col) {
        case 'player':
          return item.player.name;
        case 'team':
          return item.team.abbr;
        case 'pos':
          return item.player.pos;
        case 'ovr':
          return item.player.ovr;
        case 'gp':
          return item.gp;
        case 'gs':
          return item.gs;
        // Passing
        case 'qbr':
          return item.qbr;
        case 'comp':
          return item.comp;
        case 'att':
          return item.att;
        case 'compPct':
          return item.compPct;
        case 'passYds':
          return item.passYds;
        case 'passYpg':
          return item.passYpg;
        case 'ypa':
          return item.ypa;
        case 'passTd':
          return item.passTd;
        case 'passInt':
          return item.passInt;
        case 'passLong':
          return item.passLong;
        case 'sacked':
          return item.sacked;
        // Rushing
        case 'rushAtt':
          return item.rushAtt;
        case 'rushYds':
          return item.rushYds;
        case 'ypc':
          return item.ypc;
        case 'rushYpg':
          return item.rushYpg;
        case 'rushTd':
          return item.rushTd;
        case 'rushLong':
          return item.rushLong;
        case 'fum':
          return item.fum;
        case 'btk':
          return item.btk;
        case 'rush20Plus':
          return item.rush20Plus;
        // Receiving
        case 'rec':
          return item.rec;
        case 'tgts':
          return item.tgts;
        case 'recYds':
          return item.recYds;
        case 'ypr':
          return item.ypr;
        case 'recYpg':
          return item.recYpg;
        case 'recTd':
          return item.recTd;
        case 'recLong':
          return item.recLong;
        case 'yac':
          return item.yac;
        case 'drops':
          return item.drops;
        case 'recFirstDowns':
          return item.recFirstDowns;
        // Blocking (OL)
        case 'pancakes':
          return item.pancakes;
        case 'sacksAllowed':
          return item.sacksAllowed;
        case 'pressuresAllowed':
          return item.pressuresAllowed;
        case 'runBlockGrade':
          return item.runBlockGrade;
        case 'passBlockGrade':
          return item.passBlockGrade;
        // Defense
        case 'totalTak':
          return item.totalTak;
        case 'soloTak':
          return item.soloTak;
        case 'astTak':
          return item.astTak;
        case 'tfl':
          return item.tfl;
        case 'sacks':
          return item.sacks;
        case 'qbHits':
          return item.qbHits;
        case 'defInt':
          return item.defInt;
        case 'pd':
          return item.pd;
        case 'ff':
          return item.ff;
        case 'fr':
          return item.fr;
        case 'defTd':
          return item.defTd;
        // Kicking
        case 'kickPts':
          return item.kickPts;
        case 'fgm':
          return item.fgm;
        case 'fga':
          return item.fga;
        case 'fgPct':
          return item.fgPct;
        case 'fgLong':
          return item.fgLong;
        case 'xpm':
          return item.xpm;
        case 'xpa':
          return item.xpa;
        case 'xpPct':
          return item.xpPct;
        // Punting
        case 'punts':
          return item.punts;
        case 'puntYds':
          return item.puntYds;
        case 'grossAvg':
          return item.grossAvg;
        case 'netAvg':
          return item.netAvg;
        case 'in20':
          return item.in20;
        case 'puntLong':
          return item.puntLong;
        case 'touchbacks':
          return item.touchbacks;
        // Returns
        case 'kr':
          return item.kr;
        case 'krYds':
          return item.krYds;
        case 'krAvg':
          return item.krAvg;
        case 'krTd':
          return item.krTd;
        case 'pr':
          return item.pr;
        case 'prYds':
          return item.prYds;
        case 'prAvg':
          return item.prAvg;
        case 'prTd':
          return item.prTd;
        case 'primary':
        default: {
          if (individualCategory === 'passing') return item.passYds;
          if (individualCategory === 'rushing') return item.rushYds;
          if (individualCategory === 'receiving') return item.recYds;
          if (individualCategory === 'blocking') return item.pancakes;
          if (individualCategory === 'defense') return item.totalTak;
          if (individualCategory === 'kicking') return item.kickPts;
          if (individualCategory === 'punting') return item.grossAvg;
          return item.krYds + item.prYds;
        }
      }
    };

    const sorted = [...base].sort((a, b) => {
      const va = getVal(a, sortCol);
      const vb = getVal(b, sortCol);
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      const na = Number(va) || 0;
      const nb = Number(vb) || 0;
      if (na !== nb) return sortAsc ? na - nb : nb - na;
      return b.player.ovr - a.player.ovr;
    });

    return sorted.slice(0, 80);
  }, [allPlayers, individualTeamFilter, individualCategory, sortCol, sortAsc, state.userTeamId, isPreWeek1ZeroGames]);

  // Sort 32-Team Stats for Pill 3
  const sortedTeamStats = useMemo(() => {
    const getTeamVal = (item: SynthesizedTeamSeasonStats, col: string): number | string => {
      switch (col) {
        case 'team':
          return item.team.city + ' ' + item.team.name;
        case 'gp':
          return item.gp;
        case 'ptsPerGame':
          return item.ptsPerGame;
        case 'totalOffYds':
          return item.totalOffYds;
        case 'offYpg':
          return item.offYpg;
        case 'passYpg':
          return item.passYpg;
        case 'rushYpg':
          return item.rushYpg;
        case 'ydsPerPlay':
          return item.ydsPerPlay;
        case 'firstDownsPerGame':
          return item.firstDownsPerGame;
        case 'sacksAllowed':
          return item.sacksAllowed;
        case 'ptsAllowedPerGame':
          return item.ptsAllowedPerGame;
        case 'defYpgAllowed':
          return item.defYpgAllowed;
        case 'passYpgAllowed':
          return item.passYpgAllowed;
        case 'rushYpgAllowed':
          return item.rushYpgAllowed;
        case 'defSacks':
          return item.defSacks;
        case 'defInts':
          return item.defInts;
        case 'forcedFumbles':
          return item.forcedFumbles;
        case 'defTds':
          return item.defTds;
        case 'turnoverMargin':
          return item.turnoverMargin;
        case 'takeaways':
          return item.takeaways;
        case 'giveaways':
          return item.giveaways;
        case 'penalties':
          return item.penalties;
        case 'penaltyYpg':
          return item.penaltyYpg;
        case 'thirdDownPct':
          return item.thirdDownPct;
        case 'fourthDownPct':
          return item.fourthDownPct;
        case 'redZoneTdPct':
          return item.redZoneTdPct;
        case 'goalToGoPct':
          return item.goalToGoPct;
        case 'topSeconds':
          return item.topSeconds;
        case 'primary':
        default: {
          if (teamSubCat === 'offense') return item.offYpg;
          if (teamSubCat === 'defense') return -item.defYpgAllowed; // Lower allowed is better by default
          if (teamSubCat === 'turnovers') return item.turnoverMargin;
          return item.thirdDownPct;
        }
      }
    };

    return [...teamStats].sort((a, b) => {
      const va = getTeamVal(a, teamSortCol);
      const vb = getTeamVal(b, teamSortCol);
      if (typeof va === 'string' && typeof vb === 'string') {
        return teamSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      const na = Number(va) || 0;
      const nb = Number(vb) || 0;
      return teamSortAsc ? na - nb : nb - na;
    });
  }, [teamStats, teamSubCat, teamSortCol, teamSortAsc]);

  const handleToggleSort = (colId: string) => {
    if (sortCol === colId) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(colId);
      setSortAsc(colId === 'sacksAllowed' || colId === 'drops');
    }
  };

  const handleToggleTeamSort = (colId: string) => {
    if (teamSortCol === colId) {
      setTeamSortAsc((prev) => !prev);
    } else {
      setTeamSortCol(colId);
      setTeamSortAsc(
        colId === 'ptsAllowedPerGame' ||
          colId === 'defYpgAllowed' ||
          colId === 'passYpgAllowed' ||
          colId === 'rushYpgAllowed' ||
          colId === 'sacksAllowed' ||
          colId === 'giveaways' ||
          colId === 'penaltyYpg'
      );
    }
  };

  // Build Year-by-Year Career Stats for the Madden 08 Player Career Stat Card Modal
  const buildPlayerCareerYearByYear = (entry: SynthesizedPlayerSeasonStats) => {
    const p = entry.player;
    const seasonsPlayed = Math.max(1, Math.min(14, p.age - 21));
    const rows: {
      year: number;
      teamAbbr: string;
      gp: number;
      col1Label: string;
      col1Val: string;
      col2Label: string;
      col2Val: string;
      col3Label: string;
      col3Val: string;
      col4Label: string;
      col4Val: string;
    }[] = [];

    for (let i = 0; i < seasonsPlayed; i++) {
      const yr = state.seasonYear - i;
      const isCurrent = i === 0;
      const ageFactor = isCurrent ? 1 : Math.max(0.58, 1 - i * 0.06);
      const fullGp = isCurrent ? entry.gp : 17;
      const scale = isCurrent ? 1 : (17 / Math.max(1, entry.gp)) * ageFactor;

      if (p.pos === 'QB') {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'PASS YDS',
          col1Val: Math.round(entry.passYds * scale).toLocaleString(),
          col2Label: 'PASS TD',
          col2Val: String(Math.round(entry.passTd * scale)),
          col3Label: 'INT',
          col3Val: String(Math.round(entry.passInt * scale)),
          col4Label: 'QBR',
          col4Val: entry.qbr.toFixed(1),
        });
      } else if (p.pos === 'RB') {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'RUSH YDS',
          col1Val: Math.round(entry.rushYds * scale).toLocaleString(),
          col2Label: 'RUSH TD',
          col2Val: String(Math.round(entry.rushTd * scale)),
          col3Label: 'YPC',
          col3Val: entry.ypc.toFixed(1),
          col4Label: 'REC YDS',
          col4Val: Math.round(entry.recYds * scale).toLocaleString(),
        });
      } else if (p.pos === 'WR' || p.pos === 'TE') {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'REC',
          col1Val: String(Math.round(entry.rec * scale)),
          col2Label: 'REC YDS',
          col2Val: Math.round(entry.recYds * scale).toLocaleString(),
          col3Label: 'REC TD',
          col3Val: String(Math.round(entry.recTd * scale)),
          col4Label: 'YAC',
          col4Val: Math.round(entry.yac * scale).toLocaleString(),
        });
      } else if (p.pos === 'OL') {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'PANCAKES',
          col1Val: String(Math.round(entry.pancakes * scale)),
          col2Label: 'SACKS ALW',
          col2Val: String(Math.round(entry.sacksAllowed * scale)),
          col3Label: 'PASS BLK %',
          col3Val: `${entry.passBlockPct}%`,
          col4Label: 'RUN/PASS GRD',
          col4Val: `${entry.runBlockGrade}/${entry.passBlockGrade}`,
        });
      } else if (
        p.pos === 'DL' ||
        p.pos === 'LB' ||
        p.pos === 'CB' ||
        p.pos === 'S'
      ) {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'TOTAL TAK',
          col1Val: String(Math.round(entry.totalTak * scale)),
          col2Label: 'SACKS',
          col2Val: (Math.round(entry.sacks * scale * 2) / 2).toFixed(1),
          col3Label: 'INT',
          col3Val: String(Math.round(entry.defInt * scale)),
          col4Label: 'PD / FF',
          col4Val: `${Math.round(entry.pd * scale)} / ${Math.round(entry.ff * scale)}`,
        });
      } else if (p.pos === 'K') {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'PTS',
          col1Val: String(Math.round(entry.kickPts * scale)),
          col2Label: 'FGM/FGA',
          col2Val: `${Math.round(entry.fgm * scale)}/${Math.round(entry.fga * scale)}`,
          col3Label: 'FG%',
          col3Val: `${entry.fgPct}%`,
          col4Label: 'LONG',
          col4Val: `${entry.fgLong} YD`,
        });
      } else {
        rows.push({
          year: yr,
          teamAbbr: entry.team.abbr,
          gp: fullGp,
          col1Label: 'PUNTS',
          col1Val: String(Math.round(entry.punts * scale)),
          col2Label: 'GROSS AVG',
          col2Val: `${entry.grossAvg}`,
          col3Label: 'NET AVG',
          col3Val: `${entry.netAvg}`,
          col4Label: 'IN 20',
          col4Val: String(Math.round(entry.in20 * scale)),
        });
      }
    }
    return rows;
  };

  // Comparison Opponent Stats for Pill 4
  const oppTeamStats =
    teamStats.find((t) => t.team.id === comparisonOppId) ||
    teamStats.find((t) => t.team.id !== state.userTeamId) ||
    teamStats[0];

  const taleOfTheTapeBars = useMemo(() => {
    const u = userTeamStats;
    const o = oppTeamStats;
    return [
      {
        id: 'ppg',
        label: '1. Points Per Game & Rank',
        userVal: u.ptsPerGame,
        oppVal: o.ptsPerGame,
        userFormatted: `${u.ptsPerGame} PPG (#${u.scoringRank})`,
        oppFormatted: `${o.ptsPerGame} PPG (#${o.scoringRank})`,
        higherIsBetter: true,
      },
      {
        id: 'papg',
        label: '2. Points Allowed & Rank',
        userVal: u.ptsAllowedPerGame,
        oppVal: o.ptsAllowedPerGame,
        userFormatted: `${u.ptsAllowedPerGame} PA/G (#${u.ptsAllowedRank})`,
        oppFormatted: `${o.ptsAllowedPerGame} PA/G (#${o.ptsAllowedRank})`,
        higherIsBetter: false,
      },
      {
        id: 'total_off',
        label: '3. Total Offense YPG & Rank',
        userVal: u.offYpg,
        oppVal: o.offYpg,
        userFormatted: `${u.offYpg} YPG (#${u.offRank})`,
        oppFormatted: `${o.offYpg} YPG (#${o.offRank})`,
        higherIsBetter: true,
      },
      {
        id: 'pass_off',
        label: '4. Passing Offense YPG & Rank',
        userVal: u.passYpg,
        oppVal: o.passYpg,
        userFormatted: `${u.passYpg} YPG (#${u.passOffRank})`,
        oppFormatted: `${o.passYpg} YPG (#${o.passOffRank})`,
        higherIsBetter: true,
      },
      {
        id: 'rush_off',
        label: '5. Rushing Offense YPG & Rank',
        userVal: u.rushYpg,
        oppVal: o.rushYpg,
        userFormatted: `${u.rushYpg} YPG (#${u.rushOffRank})`,
        oppFormatted: `${o.rushYpg} YPG (#${o.rushOffRank})`,
        higherIsBetter: true,
      },
      {
        id: 'total_def',
        label: '6. Total Defense YPG & Rank',
        userVal: u.defYpgAllowed,
        oppVal: o.defYpgAllowed,
        userFormatted: `${u.defYpgAllowed} YPG (#${u.defRank})`,
        oppFormatted: `${o.defYpgAllowed} YPG (#${o.defRank})`,
        higherIsBetter: false,
      },
      {
        id: 'pass_rush',
        label: '7. Sacks & Pass Rush Rank',
        userVal: u.defSacks,
        oppVal: o.defSacks,
        userFormatted: `${u.defSacks} Sacks (#${u.sacksRank})`,
        oppFormatted: `${o.defSacks} Sacks (#${o.sacksRank})`,
        higherIsBetter: true,
      },
      {
        id: 'turnovers',
        label: '8. Turnover Differential & Rank',
        userVal: u.turnoverMargin,
        oppVal: o.turnoverMargin,
        userFormatted: `${u.turnoverMargin >= 0 ? `+${u.turnoverMargin}` : u.turnoverMargin} (#${u.turnoverRank})`,
        oppFormatted: `${o.turnoverMargin >= 0 ? `+${o.turnoverMargin}` : o.turnoverMargin} (#${o.turnoverRank})`,
        higherIsBetter: true,
      },
      {
        id: 'third_down',
        label: '9. 3rd Down Efficiency & Rank',
        userVal: u.thirdDownPct,
        oppVal: o.thirdDownPct,
        userFormatted: `${u.thirdDownPct}% (#${u.thirdDownRank})`,
        oppFormatted: `${o.thirdDownPct}% (#${o.thirdDownRank})`,
        higherIsBetter: true,
      },
      {
        id: 'red_zone',
        label: '10. Red Zone TD % & Rank',
        userVal: u.redZoneTdPct,
        oppVal: o.redZoneTdPct,
        userFormatted: `${u.redZoneTdPct}% (#${u.redZoneRank})`,
        oppFormatted: `${o.redZoneTdPct}% (#${o.redZoneRank})`,
        higherIsBetter: true,
      },
      {
        id: 'off_ovr',
        label: '11. Offensive Unit OVR Grade',
        userVal: u.team.off,
        oppVal: o.team.off,
        userFormatted: `${u.team.off} OFF OVR`,
        oppFormatted: `${o.team.off} OFF OVR`,
        higherIsBetter: true,
      },
      {
        id: 'def_ovr',
        label: '12. Defensive Unit OVR Grade',
        userVal: u.team.def,
        oppVal: o.team.def,
        userFormatted: `${u.team.def} DEF OVR`,
        oppFormatted: `${o.team.def} DEF OVR`,
        higherIsBetter: true,
      },
    ];
  }, [userTeamStats, oppTeamStats]);

  const renderSortHeader = (colId: string, label: string, alignLeft = false) => {
    const active = sortCol === colId;
    return (
      <th
        key={colId}
        className={`py-2.5 px-2.5 text-[11px] font-mono uppercase tracking-wider ${
          alignLeft ? 'text-left' : 'text-right'
        }`}
      >
        <button
          type="button"
          data-testid={`sort-col-${colId}`}
          onClick={() => handleToggleSort(colId)}
          className={`inline-flex items-center gap-1 cursor-pointer transition ${
            active
              ? 'text-emerald-400 font-extrabold'
              : 'text-slate-400 hover:text-white font-bold'
          }`}
        >
          <span>{label}</span>
          {active &&
            (sortAsc ? (
              <ChevronUp className="w-3 h-3 text-emerald-400" />
            ) : (
              <ChevronDown className="w-3 h-3 text-emerald-400" />
            ))}
        </button>
      </th>
    );
  };

  const renderTeamSortHeader = (colId: string, label: string, alignLeft = false) => {
    const active = teamSortCol === colId;
    return (
      <th
        key={colId}
        className={`py-2.5 px-2.5 text-[11px] font-mono uppercase tracking-wider ${
          alignLeft ? 'text-left' : 'text-right'
        }`}
      >
        <button
          type="button"
          data-testid={`team-sort-col-${colId}`}
          onClick={() => handleToggleTeamSort(colId)}
          className={`inline-flex items-center gap-1 cursor-pointer transition ${
            active
              ? 'text-emerald-400 font-extrabold'
              : 'text-slate-400 hover:text-white font-bold'
          }`}
        >
          <span>{label}</span>
          {active &&
            (teamSortAsc ? (
              <ChevronUp className="w-3 h-3 text-emerald-400" />
            ) : (
              <ChevronDown className="w-3 h-3 text-emerald-400" />
            ))}
        </button>
      </th>
    );
  };

  return (
    <div
      data-testid="madden08-franchise-stats-hub"
      className="space-y-4"
    >
      {/* HEADER & TOP KPI RANK STRIP WITH /banners/stats_hero.webp */}
      <div
        data-testid="stats-hero-header"
        className="scene-art-banner relative overflow-hidden bg-[#111827] border border-[#1f2b3e] rounded-2xl p-4 md:p-5 shadow-xl"
      >
        <img
          src="/banners/stats_hero.webp"
          alt="Franchise Analytics War Room"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 !m-0 w-full h-full object-cover object-center opacity-45"
        />
        <div
          aria-hidden="true"
          className="scene-art-banner-scrim pointer-events-none absolute inset-0 !m-0 bg-gradient-to-r from-[#060911]/92 via-[#0b101b]/82 to-[#060911]/90"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/45 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
              FRANCHISE ANALYTICS &amp; ALMANAC
            </span>
            <span className="text-xs font-mono text-slate-300">
              Season {state.seasonYear} ·{' '}
              {state.phase === 'Offseason'
                ? `Offseason Stage ${state.week}`
                : `${state.phase} Week ${state.week}`}
            </span>
          </div>
          <h1 className="text-lg md:text-xl font-extrabold text-white tracking-tight flex items-center gap-2 drop-shadow">
            <BarChart3 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Stats</span>
          </h1>
          {isPreWeek1ZeroGames && (
            <div
              data-testid="stats-pre-week1-kickoff-banner"
              className="mt-1.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 font-mono text-[11px] font-semibold backdrop-blur-sm"
            >
              Season stats populate after Week 1 Kickoff. Projected starters are listed below at 0.
            </div>
          )}
        </div>

        {/* User Franchise Quick League Rank KPI Strip */}
        <div
          data-testid="stats-user-team-rank-strip"
          className="relative z-10 bg-[#060911]/85 border border-[#1f2b3e] backdrop-blur-sm rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-3 font-mono text-xs shrink-0"
        >
          <div className="flex items-center gap-2 pr-2 border-r border-[#1f2b3e]">
            <TeamCrestSVG team={userTeam} size={28} />
            <div>
              <div className="text-[10px] text-slate-400 uppercase">{userTeam.city}</div>
              <div className="font-bold text-white">{userTeam.name}</div>
            </div>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">OFFENSE</span>
            <span className="font-bold text-emerald-400">
              #{userTeamStats.offRank} ({userTeamStats.offYpg} YPG)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">DEFENSE</span>
            <span className="font-bold text-cyan-400">
              #{userTeamStats.defRank} ({userTeamStats.defYpgAllowed} YPG)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">SCORING</span>
            <span className="font-bold text-amber-400">
              #{userTeamStats.scoringRank} ({userTeamStats.ptsPerGame} PPG)
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">TURNOVER MARGIN</span>
            <span
              className={`font-bold ${
                userTeamStats.turnoverMargin >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              #{userTeamStats.turnoverRank} (
              {userTeamStats.turnoverMargin >= 0
                ? `+${userTeamStats.turnoverMargin}`
                : userTeamStats.turnoverMargin}
              )
            </span>
          </div>
        </div>
        </div>
      </div>

      {/* 4 SUB-TAB PILLS */}
      <div className="flex flex-wrap items-center gap-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-1.5">
        {[
          {
            id: 'leaders' as StatsSubTabId,
            testId: 'subtab-stats-leaders',
            label: '🌟 League & Team Leaders',
          },
          {
            id: 'individual' as StatsSubTabId,
            testId: 'subtab-stats-individual',
            label: '🏃 Individual Player Stats',
          },
          {
            id: 'teams' as StatsSubTabId,
            testId: 'subtab-stats-teams',
            label: '🛡️ 32-Team Stats & Rankings',
          },
          {
            id: 'analytics' as StatsSubTabId,
            testId: 'subtab-stats-analytics',
            label: '📊 Advanced Analytics',
          },
          {
            id: 'comparison' as StatsSubTabId,
            testId: 'subtab-stats-comparison',
            label: '🆚 Team-vs-Team Stat Comparison',
          },
        ].map((pill) => {
          const active = subTab === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              data-testid={pill.testId}
              onClick={() => setSubTab(pill.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                active
                  ? 'gm-tab-pill-active'
                  : 'border border-transparent text-slate-300 hover:bg-[#111827] hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          SUB-PILL 1: LEAGUE & TEAM LEADERS (8 SPOTLIGHT BENTO CARDS)
         ===================================================================== */}
      {subTab === 'leaders' && (
        <div className="space-y-4">
          {/* Clean Scope Filter Bar */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5 flex flex-wrap items-center gap-1.5">
            {[
              {
                id: 'ALL_32' as LeadersScopeId,
                testId: 'leaders-scope-all',
                label: '🏈 All 32 Teams',
              },
              {
                id: 'AGC' as LeadersScopeId,
                testId: 'leaders-scope-agc',
                label: '🅰️ AGC Conference',
              },
              {
                id: 'NGC' as LeadersScopeId,
                testId: 'leaders-scope-ngc',
                label: '🅽 NGC Conference',
              },
              {
                id: 'USER_TEAM' as LeadersScopeId,
                testId: 'leaders-scope-user',
                label: `⭐ My Franchise Leaders (${userTeam.name})`,
              },
            ].map((sc) => (
              <button
                key={sc.id}
                type="button"
                data-testid={sc.testId}
                onClick={() => setLeadersScope(sc.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer border whitespace-nowrap ${
                  leadersScope === sc.id
                    ? 'bg-amber-400 text-[#060911] border-amber-300'
                    : 'bg-[#0b101b] hover:bg-slate-800 text-slate-300 border-[#1f2b3e]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* 8 Spotlight Leader Cards (Responsive 4x2 Grid with Team-Color Backdrop Wash) */}
          <div
            data-testid="stats-spotlight-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            {spotlightCards.map((card) => {
              const leader = card.items[0];
              const washColor =
                leadersScope === 'USER_TEAM'
                  ? userTeam.color || '#10b981'
                  : leader?.team.color || userTeam.color || '#10b981';
              const isDaylight = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';
              return (
                <div
                  key={card.id}
                  data-testid={`spotlight-leader-card-${card.id}`}
                  className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 flex flex-col justify-between gap-2.5 min-w-0 overflow-hidden"
                  style={{
                    backgroundImage: isDaylight
                      ? `linear-gradient(135deg, ${washColor}1a 0%, transparent 62%)`
                      : `linear-gradient(135deg, ${washColor}33 0%, rgba(17, 24, 39, 0.94) 68%)`,
                    borderTopColor: `${washColor}66`,
                    borderLeftColor: `${washColor}55`,
                  }}
                >
                  <div className="min-w-0">
                    {/* Header */}
                    <div className="pb-2 mb-2 border-b border-[#1f2b3e]">
                      <div className="text-[12px] font-extrabold text-white leading-tight truncate" title={card.title}>
                        {card.title}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5 leading-snug truncate">
                        {card.subtitle}
                      </div>
                    </div>

                    {/* #1 Leader Portrait Banner (Full Name Guaranteed Visible) */}
                    {leader && (
                      <button
                        type="button"
                        data-testid={`spotlight-leader-banner-${card.id}`}
                        onClick={() => setCareerModalPlayer(leader)}
                        className={`w-full text-left rounded-xl p-2 mb-2 border transition cursor-pointer flex items-start gap-2.5 ${
                          leader.isUserTeam
                            ? 'bg-emerald-950/40 border-emerald-500/60 hover:bg-emerald-950/60'
                            : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-600'
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          <NoirPortraitCard
                            name={leader.player.name}
                            roleLabel={leader.player.pos}
                            entityType="PLAYER"
                            teamColor={leader.team.color}
                            size="xs"
                            className="stats-leader-avatar-box"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            data-testid={`spotlight-leader-name-${card.id}`}
                            className="text-[12px] font-extrabold text-white leading-tight whitespace-normal break-words"
                          >
                            #1 {leader.player.name}
                          </div>
                          <div className="text-[11px] font-bold font-mono text-emerald-400 leading-snug mt-0.5 whitespace-normal break-words">
                            {leader.team.abbr} · {leader.player.pos} — {card.formatPrimary(leader)}
                          </div>
                          {leader.hasArticle13IncentiveWatch && (
                            <span
                              data-testid="article-13-bonus-watch-tag"
                              className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-bold"
                            >
                              🎯 Article 13 Bonus Watch
                            </span>
                          )}
                        </div>
                      </button>
                    )}

                    {/* Top 5 Rows (2-Line Compact Layout — Full Player Names) */}
                    <div className="space-y-1.5">
                      {card.items.map((item, idx) => (
                        <button
                          key={item.player.id}
                          type="button"
                          onClick={() => setCareerModalPlayer(item)}
                          className={`w-full text-left py-1.5 px-2 rounded-lg border text-[11px] leading-snug transition cursor-pointer ${
                            item.isUserTeam
                              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200 shadow-xs'
                              : 'bg-[#0b101b]/80 border-[#1f2b3e] text-slate-300 hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-1.5">
                            <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-1">
                              <span
                                data-testid="spotlight-row-player-name"
                                className="font-sans font-bold text-[11.5px] text-white leading-tight whitespace-normal break-words"
                              >
                                #{idx + 1} {item.player.name}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                ({item.team.abbr} · {item.player.pos})
                              </span>
                            </div>
                            <span className="text-emerald-400 font-extrabold text-[11px] font-mono shrink-0 ml-1 whitespace-nowrap">
                              {card.formatPrimary(item)}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5 leading-snug">
                            {card.formatSecondary(item)}
                          </div>
                          {item.hasArticle13IncentiveWatch && idx > 0 && (
                            <div className="mt-0.5">
                              <span
                                data-testid="article-13-bonus-watch-tag"
                                className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-bold"
                              >
                                🎯 Article 13 Bonus Watch
                              </span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-PILL 2: INDIVIDUAL PLAYER STATS (8 MADDEN 08 POSITION CATEGORIES)
         ===================================================================== */}
      {subTab === 'individual' && (
        <div className="space-y-4">
          {/* Dual Filter Bar: Team Dropdown + 8 Madden 08 Position Category Pills */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <label
                  htmlFor="madden08-team-filter"
                  className="text-xs font-mono font-bold text-slate-300"
                >
                  Filter Scope / Team:
                </label>
                <select
                  id="madden08-team-filter"
                  data-testid="individual-stats-team-filter"
                  value={individualTeamFilter}
                  onChange={(e) => setIndividualTeamFilter(e.target.value)}
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-1.5 text-xs font-mono text-white"
                >
                  <option value="ALL_32">All 32 NFU Teams (League-Wide)</option>
                  <option value="USER_TEAM">My Team ({userTeam.city} {userTeam.name})</option>
                  <option value="AGC">AGC Conference (16 Teams)</option>
                  <option value="NGC">NGC Conference (16 Teams)</option>
                  {state.owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.city} {o.name} ({o.abbr})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 8 Madden 08 Category Pills (L1/R1 Style) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#1f2b3e]">
              {[
                { id: 'passing' as IndividualStatCategoryId, label: '1. Passing' },
                { id: 'rushing' as IndividualStatCategoryId, label: '2. Rushing' },
                { id: 'receiving' as IndividualStatCategoryId, label: '3. Receiving' },
                { id: 'blocking' as IndividualStatCategoryId, label: '4. Blocking (OL)' },
                { id: 'defense' as IndividualStatCategoryId, label: '5. Defense' },
                { id: 'kicking' as IndividualStatCategoryId, label: '6. Kicking' },
                { id: 'punting' as IndividualStatCategoryId, label: '7. Punting' },
                { id: 'returns' as IndividualStatCategoryId, label: '8. Returns (KR/PR)' },
              ].map((cat) => {
                const active = individualCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`stats-cat-${cat.id}`}
                    onClick={() => {
                      setIndividualCategory(cat.id);
                      setSortCol('primary');
                      setSortAsc(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer border ${
                      active
                        ? 'bg-emerald-500 text-[#060911] border-emerald-400 shadow-xs'
                        : 'bg-[#0b101b] hover:bg-slate-800 text-slate-300 border-[#1f2b3e]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sortable Individual Player Stats Table */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table
                data-testid={`individual-stats-table-${individualCategory}`}
                className="w-full text-xs font-mono tabular-nums"
              >
                <thead className="bg-[#0b101b] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="py-2.5 px-2.5 text-left text-[11px] text-slate-500">RK</th>
                    {renderSortHeader('player', 'Player', true)}
                    {renderSortHeader('team', 'Team')}
                    {renderSortHeader('pos', 'Pos')}
                    {renderSortHeader('ovr', 'OVR')}
                    {individualCategory !== 'returns' && renderSortHeader('gp', 'GP')}

                    {individualCategory === 'passing' && (
                      <>
                        {renderSortHeader('qbr', 'QBR')}
                        {renderSortHeader('comp', 'COMP')}
                        {renderSortHeader('att', 'ATT')}
                        {renderSortHeader('compPct', 'COMP%')}
                        {renderSortHeader('passYds', 'YDS')}
                        {renderSortHeader('passYpg', 'YPG')}
                        {renderSortHeader('ypa', 'YPA')}
                        {renderSortHeader('passTd', 'TD')}
                        {renderSortHeader('passInt', 'INT')}
                        {renderSortHeader('passLong', 'LONG')}
                        {renderSortHeader('sacked', 'SACKED')}
                      </>
                    )}

                    {individualCategory === 'rushing' && (
                      <>
                        {renderSortHeader('rushAtt', 'ATT')}
                        {renderSortHeader('rushYds', 'YDS')}
                        {renderSortHeader('ypc', 'AVG (YPC)')}
                        {renderSortHeader('rushYpg', 'YPG')}
                        {renderSortHeader('rushTd', 'TD')}
                        {renderSortHeader('rushLong', 'LONG')}
                        {renderSortHeader('fum', 'FUM')}
                        {renderSortHeader('btk', 'BTK')}
                        {renderSortHeader('rush20Plus', '20+ YD')}
                      </>
                    )}

                    {individualCategory === 'receiving' && (
                      <>
                        {renderSortHeader('rec', 'REC')}
                        {renderSortHeader('tgts', 'TGTS')}
                        {renderSortHeader('recYds', 'YDS')}
                        {renderSortHeader('ypr', 'AVG (YPR)')}
                        {renderSortHeader('recYpg', 'YPG')}
                        {renderSortHeader('recTd', 'TD')}
                        {renderSortHeader('recLong', 'LONG')}
                        {renderSortHeader('yac', 'YAC')}
                        {renderSortHeader('drops', 'DROPS')}
                        {renderSortHeader('recFirstDowns', '1ST DOWNS')}
                      </>
                    )}

                    {individualCategory === 'blocking' && (
                      <>
                        {renderSortHeader('gs', 'GS')}
                        {renderSortHeader('pancakes', 'PANCAKES')}
                        {renderSortHeader('sacksAllowed', 'SACKS ALLOWED')}
                        {renderSortHeader('pressuresAllowed', 'PRESSURES ALLOWED')}
                        {renderSortHeader('runBlockGrade', 'RUN BLOCK GRADE')}
                        {renderSortHeader('passBlockGrade', 'PASS BLOCK GRADE')}
                      </>
                    )}

                    {individualCategory === 'defense' && (
                      <>
                        {renderSortHeader('totalTak', 'TAK (Total)')}
                        {renderSortHeader('soloTak', 'SOLO')}
                        {renderSortHeader('astTak', 'AST')}
                        {renderSortHeader('tfl', 'TFL')}
                        {renderSortHeader('sacks', 'SACKS')}
                        {renderSortHeader('qbHits', 'QB HITS')}
                        {renderSortHeader('defInt', 'INT')}
                        {renderSortHeader('pd', 'PD')}
                        {renderSortHeader('ff', 'FF')}
                        {renderSortHeader('fr', 'FR')}
                        {renderSortHeader('defTd', 'DEF TD')}
                      </>
                    )}

                    {individualCategory === 'kicking' && (
                      <>
                        {renderSortHeader('kickPts', 'PTS')}
                        {renderSortHeader('fgm', 'FGM')}
                        {renderSortHeader('fga', 'FGA')}
                        {renderSortHeader('fgPct', 'FG%')}
                        {renderSortHeader('fgLong', 'LONG')}
                        <th className="py-2.5 px-2.5 text-right text-[11px] text-slate-400">1-39</th>
                        <th className="py-2.5 px-2.5 text-right text-[11px] text-slate-400">40-49</th>
                        <th className="py-2.5 px-2.5 text-right text-[11px] text-slate-400">50+</th>
                        {renderSortHeader('xpm', 'XPM')}
                        {renderSortHeader('xpa', 'XPA')}
                        {renderSortHeader('xpPct', 'XP%')}
                      </>
                    )}

                    {individualCategory === 'punting' && (
                      <>
                        {renderSortHeader('punts', 'PUNTS')}
                        {renderSortHeader('puntYds', 'YDS')}
                        {renderSortHeader('grossAvg', 'GROSS AVG')}
                        {renderSortHeader('netAvg', 'NET AVG')}
                        {renderSortHeader('in20', 'IN 20')}
                        {renderSortHeader('puntLong', 'LONG')}
                        {renderSortHeader('touchbacks', 'TOUCHBACKS')}
                      </>
                    )}

                    {individualCategory === 'returns' && (
                      <>
                        {renderSortHeader('kr', 'KR')}
                        {renderSortHeader('krYds', 'KR YDS')}
                        {renderSortHeader('krAvg', 'KR AVG')}
                        {renderSortHeader('krTd', 'KR TD')}
                        {renderSortHeader('pr', 'PR')}
                        {renderSortHeader('prYds', 'PR YDS')}
                        {renderSortHeader('prAvg', 'PR AVG')}
                        {renderSortHeader('prTd', 'PR TD')}
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredIndividualPlayers.map((row, idx) => (
                    <tr
                      key={row.player.id}
                      data-testid="individual-stat-player-row"
                      onClick={() => setCareerModalPlayer(row)}
                      className={`transition cursor-pointer ${
                        row.isUserTeam
                          ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200'
                          : 'hover:bg-slate-800/60 text-slate-200'
                      }`}
                    >
                      <td className="py-2 px-2.5 text-slate-500 font-bold">#{idx + 1}</td>
                      <td className="py-2 px-2.5 text-left font-sans font-bold text-white whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCareerModalPlayer(row);
                          }}
                          className="text-left hover:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>{row.player.name}</span>
                          {row.hasArticle13IncentiveWatch && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-bold">
                              🎯 Art. 13
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-300">
                        {row.team.abbr}
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-400">
                        {row.player.pos}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                        {row.player.ovr}
                      </td>
                      {individualCategory !== 'returns' && (
                        <td className="py-2 px-2.5 text-right">{row.gp}</td>
                      )}

                      {individualCategory === 'passing' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.qbr.toFixed(1)}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.comp}</td>
                          <td className="py-2 px-2.5 text-right">{row.att}</td>
                          <td className="py-2 px-2.5 text-right">{row.compPct}%</td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.passYds.toLocaleString()}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.passYpg}</td>
                          <td className="py-2 px-2.5 text-right">{row.ypa}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-white">
                            {row.passTd}
                          </td>
                          <td className="py-2 px-2.5 text-right text-rose-300">
                            {row.passInt}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.passLong}</td>
                          <td className="py-2 px-2.5 text-right text-slate-400">
                            {row.sacked}
                          </td>
                        </>
                      )}

                      {individualCategory === 'rushing' && (
                        <>
                          <td className="py-2 px-2.5 text-right">{row.rushAtt}</td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.rushYds.toLocaleString()}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.ypc}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.rushYpg}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-white">
                            {row.rushTd}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.rushLong}</td>
                          <td className="py-2 px-2.5 text-right text-rose-300">{row.fum}</td>
                          <td className="py-2 px-2.5 text-right text-amber-300">{row.btk}</td>
                          <td className="py-2 px-2.5 text-right">{row.rush20Plus}</td>
                        </>
                      )}

                      {individualCategory === 'receiving' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-bold text-white">
                            {row.rec}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.tgts}</td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.recYds.toLocaleString()}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.ypr}</td>
                          <td className="py-2 px-2.5 text-right">{row.recYpg}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-white">
                            {row.recTd}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.recLong}</td>
                          <td className="py-2 px-2.5 text-right text-cyan-300">{row.yac}</td>
                          <td className="py-2 px-2.5 text-right text-rose-300">{row.drops}</td>
                          <td className="py-2 px-2.5 text-right">{row.recFirstDowns}</td>
                        </>
                      )}

                      {individualCategory === 'blocking' && (
                        <>
                          <td className="py-2 px-2.5 text-right">{row.gs}</td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-amber-400">
                            {row.pancakes}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-emerald-300">
                            {row.sacksAllowed}
                          </td>
                          <td className="py-2 px-2.5 text-right text-slate-300">
                            {row.pressuresAllowed}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.runBlockGrade}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-emerald-400">
                            {row.passBlockGrade}
                          </td>
                        </>
                      )}

                      {individualCategory === 'defense' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.totalTak}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.soloTak}</td>
                          <td className="py-2 px-2.5 text-right">{row.astTak}</td>
                          <td className="py-2 px-2.5 text-right text-amber-300">{row.tfl}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-rose-300">
                            {row.sacks.toFixed(1)}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.qbHits}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.defInt}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.pd}</td>
                          <td className="py-2 px-2.5 text-right">{row.ff}</td>
                          <td className="py-2 px-2.5 text-right">{row.fr}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.defTd}
                          </td>
                        </>
                      )}

                      {individualCategory === 'kicking' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.kickPts}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.fgm}</td>
                          <td className="py-2 px-2.5 text-right">{row.fga}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.fgPct}%
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.fgLong}</td>
                          <td className="py-2 px-2.5 text-right">{row.fg1_39}</td>
                          <td className="py-2 px-2.5 text-right">{row.fg40_49}</td>
                          <td className="py-2 px-2.5 text-right">{row.fg50Plus}</td>
                          <td className="py-2 px-2.5 text-right">{row.xpm}</td>
                          <td className="py-2 px-2.5 text-right">{row.xpa}</td>
                          <td className="py-2 px-2.5 text-right">{row.xpPct}%</td>
                        </>
                      )}

                      {individualCategory === 'punting' && (
                        <>
                          <td className="py-2 px-2.5 text-right">{row.punts}</td>
                          <td className="py-2 px-2.5 text-right">
                            {row.puntYds.toLocaleString()}
                          </td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.grossAvg}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.netAvg}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.in20}</td>
                          <td className="py-2 px-2.5 text-right">{row.puntLong}</td>
                          <td className="py-2 px-2.5 text-right">{row.touchbacks}</td>
                        </>
                      )}

                      {individualCategory === 'returns' && (
                        <>
                          <td className="py-2 px-2.5 text-right">{row.kr}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-emerald-400">
                            {row.krYds}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.krAvg}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.krTd}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.pr}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.prYds}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.prAvg}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.prTd}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-PILL 3: 32-TEAM STATS & RANKINGS (4 SUB-CATEGORY TOGGLES)
         ===================================================================== */}
      {subTab === 'teams' && (
        <div className="space-y-4">
          {/* 4 Single-Row Sub-Category Toggles */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto">
            {[
              {
                id: 'offense' as TeamStatsSubCategoryId,
                testId: 'team-stats-subcat-offense',
                label: 'Team Offense',
              },
              {
                id: 'defense' as TeamStatsSubCategoryId,
                testId: 'team-stats-subcat-defense',
                label: 'Team Defense',
              },
              {
                id: 'turnovers' as TeamStatsSubCategoryId,
                testId: 'team-stats-subcat-turnovers',
                label: 'Turnovers & Discipline',
              },
              {
                id: 'situational' as TeamStatsSubCategoryId,
                testId: 'team-stats-subcat-situational',
                label: 'Efficiency',
              },
            ].map((sc) => (
              <button
                key={sc.id}
                type="button"
                data-testid={sc.testId}
                onClick={() => {
                  setTeamSubCat(sc.id);
                  setTeamSortCol('primary');
                  setTeamSortAsc(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer border whitespace-nowrap shrink-0 ${
                  teamSubCat === sc.id
                    ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                    : 'bg-[#0b101b] hover:bg-slate-800 text-slate-300 border-[#1f2b3e]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* 32-Team Table */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table
                data-testid={`team-stats-table-${teamSubCat}`}
                className="w-full text-xs font-mono tabular-nums"
              >
                <thead className="bg-[#0b101b] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="py-2.5 px-2.5 text-left text-[11px] text-slate-500">RANK</th>
                    {renderTeamSortHeader('team', 'Team', true)}
                    {renderTeamSortHeader('gp', 'GP')}

                    {teamSubCat === 'offense' && (
                      <>
                        {renderTeamSortHeader('ptsPerGame', 'PTS/G')}
                        {renderTeamSortHeader('totalOffYds', 'Total YDS')}
                        {renderTeamSortHeader('offYpg', 'YDS/G')}
                        {renderTeamSortHeader('passYpg', 'Pass YDS/G')}
                        {renderTeamSortHeader('rushYpg', 'Rush YDS/G')}
                        {renderTeamSortHeader('ydsPerPlay', 'YDS/Play')}
                        {renderTeamSortHeader('firstDownsPerGame', '1st Downs/G')}
                        {renderTeamSortHeader('sacksAllowed', 'Sacks Allowed')}
                      </>
                    )}

                    {teamSubCat === 'defense' && (
                      <>
                        {renderTeamSortHeader('ptsAllowedPerGame', 'PTS Allowed/G')}
                        {renderTeamSortHeader('defYpgAllowed', 'Total YDS Allowed/G')}
                        {renderTeamSortHeader('passYpgAllowed', 'Pass YDS Allowed/G')}
                        {renderTeamSortHeader('rushYpgAllowed', 'Rush YDS Allowed/G')}
                        {renderTeamSortHeader('defSacks', 'Defensive Sacks')}
                        {renderTeamSortHeader('defInts', 'Interceptions')}
                        {renderTeamSortHeader('forcedFumbles', 'Forced Fumbles')}
                        {renderTeamSortHeader('defTds', 'Defensive TDs')}
                      </>
                    )}

                    {teamSubCat === 'turnovers' && (
                      <>
                        {renderTeamSortHeader('turnoverMargin', 'TO +/-')}
                        {renderTeamSortHeader('takeaways', 'Takeaways')}
                        {renderTeamSortHeader('giveaways', 'Giveaways')}
                        {renderTeamSortHeader('penalties', 'Penalties')}
                        {renderTeamSortHeader('penaltyYpg', 'Pen YDS/G')}
                      </>
                    )}

                    {teamSubCat === 'situational' && (
                      <>
                        {renderTeamSortHeader('thirdDownPct', '3rd Down Conv %')}
                        {renderTeamSortHeader('fourthDownPct', '4th Down Conv %')}
                        {renderTeamSortHeader('redZoneTdPct', 'Red Zone TD %')}
                        {renderTeamSortHeader('goalToGoPct', 'Goal-to-Go %')}
                        {renderTeamSortHeader('topSeconds', 'Time of Possession (TOP)')}
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sortedTeamStats.map((row, idx) => (
                    <tr
                      key={row.team.id}
                      data-testid="team-stats-row"
                      className={`transition ${
                        row.isUserTeam
                          ? 'bg-emerald-500/15 text-emerald-200 font-bold'
                          : 'hover:bg-slate-800/50 text-slate-200'
                      }`}
                    >
                      <td className="py-2 px-2.5 text-slate-400 font-bold">#{idx + 1}</td>
                      <td className="py-2 px-2.5 text-left font-sans font-bold text-white whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <TeamCrestSVG team={row.team} size={20} />
                          <button
                            type="button"
                            data-testid="clickable-team-name-link"
                            onClick={() => onOpenTeamDossier?.(row.team.id)}
                            className="text-left hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer"
                            title={`Inspect ${row.team.city} ${row.team.name} Franchise History & Roster`}
                          >
                            {row.team.city} {row.team.name}
                          </button>
                          <span className="text-[10px] font-mono text-slate-400">
                            ({row.team.wins}-{row.team.losses}{row.team.ties ? `-${row.team.ties}` : ''})
                          </span>
                          {row.isUserTeam && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[9px] font-bold">
                              YOUR TEAM
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right">{row.gp}</td>

                      {teamSubCat === 'offense' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.ptsPerGame}
                          </td>
                          <td className="py-2 px-2.5 text-right">
                            {row.totalOffYds.toLocaleString()}
                          </td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.offYpg}
                          </td>
                          <td className="py-2 px-2.5 text-right text-cyan-300">
                            {row.passYpg}
                          </td>
                          <td className="py-2 px-2.5 text-right text-amber-200">
                            {row.rushYpg}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.ydsPerPlay}</td>
                          <td className="py-2 px-2.5 text-right">{row.firstDownsPerGame}</td>
                          <td className="py-2 px-2.5 text-right text-rose-300">
                            {row.sacksAllowed}
                          </td>
                        </>
                      )}

                      {teamSubCat === 'defense' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.ptsAllowedPerGame}
                          </td>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.defYpgAllowed}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.passYpgAllowed}</td>
                          <td className="py-2 px-2.5 text-right">{row.rushYpgAllowed}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-rose-300">
                            {row.defSacks}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.defInts}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.forcedFumbles}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.defTds}
                          </td>
                        </>
                      )}

                      {teamSubCat === 'turnovers' && (
                        <>
                          <td
                            className={`py-2 px-2.5 text-right font-extrabold ${
                              row.turnoverMargin > 0
                                ? 'text-emerald-400'
                                : row.turnoverMargin < 0
                                ? 'text-rose-400'
                                : 'text-slate-300'
                            }`}
                          >
                            {row.turnoverMargin > 0
                              ? `+${row.turnoverMargin}`
                              : row.turnoverMargin}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-cyan-300">
                            {row.takeaways}
                          </td>
                          <td className="py-2 px-2.5 text-right text-rose-300">
                            {row.giveaways}
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.penalties}</td>
                          <td className="py-2 px-2.5 text-right">{row.penaltyYpg}</td>
                        </>
                      )}

                      {teamSubCat === 'situational' && (
                        <>
                          <td className="py-2 px-2.5 text-right font-extrabold text-emerald-400">
                            {row.thirdDownPct}%
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.fourthDownPct}%</td>
                          <td className="py-2 px-2.5 text-right font-bold text-amber-300">
                            {row.redZoneTdPct}%
                          </td>
                          <td className="py-2 px-2.5 text-right text-cyan-300">
                            {row.goalToGoPct}%
                          </td>
                          <td className="py-2 px-2.5 text-right">{row.topFormatted}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-PILL 4: TEAM-VS-TEAM STAT COMPARISON (TALE OF THE TAPE)
         ===================================================================== */}
      {subTab === 'comparison' && (
        <div className="space-y-4">
          {/* Opponent Selector Header */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-3">
              <Swords className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-white">
                  Gridiron Mogul Team-vs-Team Tale of the Tape (12 Statistical Matchup Bars)
                </div>
                <div className="text-xs text-slate-400">
                  Side-by-side statistical comparison between {userTeam.city} {userTeam.name} and any NFU opponent.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="tale-of-the-tape-opp"
                className="text-xs font-mono text-slate-300 font-bold"
              >
                Compare vs. Opponent:
              </label>
              <select
                id="tale-of-the-tape-opp"
                data-testid="tale-of-the-tape-opponent-select"
                value={comparisonOppId}
                onChange={(e) => setComparisonOppId(e.target.value)}
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-1.5 text-xs font-mono text-white"
              >
                {state.owners
                  .filter((o) => o.id !== state.userTeamId)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.city} {o.name} ({o.wins}-{o.losses} · {o.ovr} OVR)
                      {o.id === scheduledOppId ? ' [Scheduled Matchup]' : ''}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Head-to-Head Team Banner (Left-vs-Right Team-Color Wash) */}
          <div
            data-testid="tale-of-the-tape-header"
            className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 items-center"
            style={{
              backgroundImage:
                state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'
                  ? `linear-gradient(90deg, ${userTeam.color || '#10b981'}1c 0%, transparent 42%, transparent 58%, ${oppTeamStats.team.color || '#f59e0b'}1c 100%)`
                  : `linear-gradient(90deg, ${userTeam.color || '#10b981'}36 0%, rgba(17, 24, 39, 0.94) 44%, rgba(17, 24, 39, 0.94) 56%, ${oppTeamStats.team.color || '#f59e0b'}36 100%)`,
              borderLeftColor: `${userTeam.color || '#10b981'}77`,
              borderRightColor: `${oppTeamStats.team.color || '#f59e0b'}77`,
            }}
          >
            <div className="flex items-center gap-3">
              <TeamCrestSVG team={userTeam} size={46} />
              <div>
                <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase">
                  YOUR FRANCHISE ({userTeam.div})
                </div>
                <div className="text-base font-extrabold text-white">
                  {userTeam.city} {userTeam.name}
                </div>
                <div className="text-xs font-mono text-slate-400">
                  {userTeam.wins}-{userTeam.losses} · {userTeam.ovr} OVR ({userTeam.off} OFF / {userTeam.def} DEF)
                </div>
              </div>
            </div>

            <div className="text-center font-mono py-2 px-3 rounded-xl bg-[#0b101b] border border-[#1f2b3e]">
              {(() => {
                const userEdges = taleOfTheTapeBars.filter((b) =>
                  b.higherIsBetter ? b.userVal > b.oppVal : b.userVal < b.oppVal
                ).length;
                const oppEdges = taleOfTheTapeBars.filter((b) =>
                  b.higherIsBetter ? b.oppVal > b.userVal : b.oppVal < b.userVal
                ).length;
                return (
                  <>
                    <div className="text-[10px] text-slate-400 uppercase">
                      TALE OF THE TAPE CATEGORY EDGE
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      <span className="text-emerald-400">
                        {userTeam.abbr} {userEdges}
                      </span>{' '}
                      —{' '}
                      <span className="text-amber-400">
                        {oppTeamStats.team.abbr} {oppEdges}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex items-center justify-end gap-3 text-right">
              <div>
                <div className="text-[10px] font-mono text-amber-400 font-bold uppercase">
                  OPPONENT ({oppTeamStats.team.div})
                </div>
                <div className="text-base font-extrabold text-white">
                  {oppTeamStats.team.city} {oppTeamStats.team.name}
                </div>
                <div className="text-xs font-mono text-slate-400">
                  {oppTeamStats.team.wins}-{oppTeamStats.team.losses} · {oppTeamStats.team.ovr} OVR ({oppTeamStats.team.off} OFF / {oppTeamStats.team.def} DEF)
                </div>
              </div>
              <TeamCrestSVG team={oppTeamStats.team} size={46} />
            </div>
          </div>

          {/* 12 Head-to-Head Statistical Comparison Bars */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
            {taleOfTheTapeBars.map((bar) => {
              const userBetter = bar.higherIsBetter
                ? bar.userVal >= bar.oppVal
                : bar.userVal <= bar.oppVal;
              const absUser = Math.max(1, Math.abs(bar.userVal) + 15);
              const absOpp = Math.max(1, Math.abs(bar.oppVal) + 15);
              const total = absUser + absOpp;
              const userPct = Math.round((absUser / total) * 100);
              const oppPct = 100 - userPct;

              return (
                <div
                  key={bar.id}
                  data-testid="tale-of-the-tape-comparison-bar"
                  className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span
                      className={`font-bold ${
                        userBetter ? 'text-emerald-400' : 'text-slate-300'
                      }`}
                    >
                      {bar.userFormatted}{' '}
                      {userBetter && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">
                          EDGE
                        </span>
                      )}
                    </span>
                    <span className="font-sans font-bold text-white text-center">
                      {bar.label}
                    </span>
                    <span
                      className={`font-bold ${
                        !userBetter ? 'text-amber-400' : 'text-slate-300'
                      }`}
                    >
                      {!userBetter && (
                        <span className="mr-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                          EDGE
                        </span>
                      )}
                      {bar.oppFormatted}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
                    <div
                      style={{ width: `${userPct}%` }}
                      className={`h-full transition-all ${
                        userBetter ? 'bg-emerald-500' : 'bg-slate-600'
                      }`}
                    />
                    <div
                      style={{ width: `${oppPct}%` }}
                      className={`h-full transition-all ${
                        !userBetter ? 'bg-amber-400' : 'bg-slate-700'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-PILL 5: ADVANCED ANALYTICS (32-TEAM EPA/DVOA + GVA POSITIONAL GRADES)
         ===================================================================== */}
      {subTab === 'analytics' && (
        <div data-testid="stats-advanced-analytics-panel" className="space-y-4">
          {/* User Club EPA & DVOA Executive Summary Strip */}
          {userTeamAnalytics && (
            <div
              data-testid="analytics-user-summary-strip"
              className="bg-[#111827] border border-[#1f2b3e] rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TeamCrestSVG team={userTeam} size={30} />
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      {userTeam.city} {userTeam.name} — Efficiency Profile
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      EPA/Play · Weighted DVOA % · GVA Positional Grades (0–99)
                    </div>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-400 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2.5 py-1">
                  Note: Negative Def DVOA % = Stronger Defense
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono">
                {[
                  {
                    label: 'TOTAL DVOA',
                    val: formatSignedPct(userTeamAnalytics.totalDvoaPct),
                    rank: userTeamAnalytics.totalDvoaRank,
                    good: userTeamAnalytics.totalDvoaPct >= 0,
                  },
                  {
                    label: 'OFF DVOA',
                    val: formatSignedPct(userTeamAnalytics.offDvoaPct),
                    rank: userTeamAnalytics.offDvoaRank,
                    good: userTeamAnalytics.offDvoaPct >= 0,
                  },
                  {
                    label: 'DEF DVOA',
                    val: formatSignedPct(userTeamAnalytics.defDvoaPct),
                    rank: userTeamAnalytics.defDvoaRank,
                    good: userTeamAnalytics.defDvoaPct <= 0,
                  },
                  {
                    label: 'EPA / PLAY',
                    val: formatSignedEpa(userTeamAnalytics.epaPerPlay),
                    rank: userTeamAnalytics.epaRank,
                    good: userTeamAnalytics.epaPerPlay >= 0,
                  },
                  {
                    label: 'PASS EPA',
                    val: formatSignedEpa(userTeamAnalytics.passEpaPerPlay),
                    rank: userTeamAnalytics.passEpaRank,
                    good: userTeamAnalytics.passEpaPerPlay >= 0,
                  },
                  {
                    label: 'RUSH EPA',
                    val: formatSignedEpa(userTeamAnalytics.rushEpaPerPlay),
                    rank: userTeamAnalytics.rushEpaRank,
                    good: userTeamAnalytics.rushEpaPerPlay >= 0,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-2.5"
                  >
                    <div className="text-[10px] text-slate-400 uppercase">{kpi.label}</div>
                    <div
                      className={`text-base font-black tabular-nums mt-0.5 ${
                        advancedAnalytics.isPreKickoffZeroGames
                          ? 'text-slate-300'
                          : kpi.good
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {kpi.val}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      League Rank:{' '}
                      <span className="text-white font-bold">
                        {formatOrdinalRank(kpi.rank)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 32-TEAM EPA & DVOA SORTABLE TABLE */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-2xl overflow-hidden shadow-lg">
            <div className="px-4 py-3 border-b border-[#1f2b3e] bg-[#0b101b] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>32-Team EPA &amp; DVOA Leaderboard</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Click any column header to sort · Ranks 1st–32nd
              </div>
            </div>
            <div className="overflow-x-auto">
              <table
                data-testid="analytics-epa-dvoa-table"
                className="w-full text-xs font-mono tabular-nums"
              >
                <thead className="bg-[#0b101b] border-b border-[#1f2b3e]">
                  <tr>
                    <th className="py-2.5 px-2.5 text-left text-[11px] text-slate-400 uppercase">
                      RK
                    </th>
                    {[
                      { id: 'team', label: 'FRANCHISE', alignLeft: true },
                      { id: 'record', label: 'REC', alignLeft: false },
                      { id: 'totalDvoaPct', label: 'TOTAL DVOA', alignLeft: false },
                      { id: 'offDvoaPct', label: 'OFF DVOA', alignLeft: false },
                      { id: 'defDvoaPct', label: 'DEF DVOA', alignLeft: false },
                      { id: 'epaPerPlay', label: 'EPA/PLAY', alignLeft: false },
                      { id: 'passEpaPerPlay', label: 'PASS EPA', alignLeft: false },
                      { id: 'rushEpaPerPlay', label: 'RUSH EPA', alignLeft: false },
                    ].map((col) => {
                      const active = analyticsSortCol === col.id;
                      return (
                        <th
                          key={col.id}
                          className={`py-2.5 px-2.5 text-[11px] font-mono uppercase tracking-wider ${
                            col.alignLeft ? 'text-left' : 'text-right'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`analytics-sort-${col.id}`}
                            onClick={() => handleToggleAnalyticsSort(col.id)}
                            className={`inline-flex items-center gap-1 cursor-pointer transition ${
                              active
                                ? 'text-emerald-400 font-extrabold'
                                : 'text-slate-400 hover:text-white font-bold'
                            }`}
                          >
                            <span>{col.label}</span>
                            {active &&
                              (analyticsSortAsc ? (
                                <ChevronUp className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <ChevronDown className="w-3 h-3 text-emerald-400" />
                              ))}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sortedAnalyticsTeams.map((row, idx) => (
                    <tr
                      key={row.teamId}
                      data-testid={`analytics-team-row-${row.team.abbr}`}
                      className={`transition-colors ${
                        row.isUserTeam
                          ? 'bg-emerald-500/12 hover:bg-emerald-500/18'
                          : 'hover:bg-[#162033]/75'
                      }`}
                    >
                      <td className="py-2 px-2.5 text-slate-400 font-bold">
                        {formatOrdinalRank(idx + 1)}
                      </td>
                      <td className="py-2 px-2.5 text-left">
                        <button
                          type="button"
                          onClick={() => onOpenTeamDossier?.(row.teamId)}
                          className="inline-flex items-center gap-2 text-left hover:text-emerald-300 cursor-pointer"
                        >
                          <TeamCrestSVG team={row.team} size={22} />
                          <span className="font-bold text-white whitespace-nowrap">
                            {row.team.city} {row.team.name}
                          </span>
                          <span className="text-[10px] text-slate-400">({row.team.abbr})</span>
                        </button>
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-300">
                        {row.wins}-{row.losses}
                        {row.ties > 0 ? `-${row.ties}` : ''}
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={`font-black ${
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.totalDvoaPct >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {formatSignedPct(row.totalDvoaPct)}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({formatOrdinalRank(row.totalDvoaRank)})
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={`font-bold ${
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.offDvoaPct >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSignedPct(row.offDvoaPct)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          #{row.offDvoaRank}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={`font-bold ${
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.defDvoaPct <= 0
                              ? 'text-cyan-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {formatSignedPct(row.defDvoaPct)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          #{row.defDvoaRank}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={`font-bold ${
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.epaPerPlay >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {formatSignedEpa(row.epaPerPlay)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">#{row.epaRank}</span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.passEpaPerPlay >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }
                        >
                          {formatSignedEpa(row.passEpaPerPlay)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          #{row.passEpaRank}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right">
                        <span
                          className={
                            row.gp === 0
                              ? 'text-slate-300'
                              : row.rushEpaPerPlay >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }
                        >
                          {formatSignedEpa(row.rushEpaPerPlay)}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          #{row.rushEpaRank}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* GVA POSITIONAL GRADES — TOP & BOTTOM LEADERS */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>GVA Positional Grades (0–99)</span>
                </h3>
                <div className="text-[11px] font-mono text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-emerald-400">90+ Elite</span>
                  <span>·</span>
                  <span className="text-cyan-300">80–89 Blue-Chip</span>
                  <span>·</span>
                  <span className="text-sky-300">70–79 Solid</span>
                  <span>·</span>
                  <span className="text-amber-300">60–69 Average</span>
                  <span>·</span>
                  <span className="text-rose-400">&lt;60 Liability</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {(['ALL_32', 'USER_TEAM'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setGvaScopeFilter(sc)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition ${
                      gvaScopeFilter === sc
                        ? 'gm-tab-pill-active'
                        : 'bg-[#0b101b] border border-[#1f2b3e] text-slate-300 hover:text-white'
                    }`}
                  >
                    {sc === 'ALL_32' ? 'All 32 Teams' : userTeam.abbr}
                  </button>
                ))}
              </div>
            </div>

            {/* Position Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'].map(
                (pos) => (
                  <button
                    key={pos}
                    type="button"
                    data-testid={`gva-pos-chip-${pos}`}
                    onClick={() => setGvaPosFilter(pos)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition ${
                      gvaPosFilter === pos
                        ? 'gm-tab-pill-active'
                        : 'bg-[#0b101b] border border-[#1f2b3e] text-slate-300 hover:text-white'
                    }`}
                  >
                    {pos}
                  </button>
                )
              )}
            </div>

            {/* Side-by-Side Top GVA Leaders & Bottom GVA Watchlist */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top GVA Leaders */}
              <div
                data-testid="gva-top-leaders-card"
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-[#1f2b3e] flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                    Top GVA Performers ({gvaPosFilter})
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Highest Graded</span>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {topGvaLeaders.map((pl, idx) => (
                    <div
                      key={pl.playerId}
                      onClick={() => setCareerModalPlayer(pl.stats)}
                      className={`px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                        pl.isUserTeam
                          ? 'bg-emerald-500/10 hover:bg-emerald-500/15'
                          : 'hover:bg-[#162033]/75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[11px] font-mono font-bold text-slate-400 w-5 shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-white truncate">
                              {pl.player.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] font-mono font-bold text-slate-300 shrink-0">
                              {pl.player.pos} · {pl.team.abbr}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {pl.keyStatSnippet}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-black tabular-nums ${pl.tier.badgeClasses}`}
                        >
                          {pl.gvaGrade.toFixed(1)}
                        </span>
                        <span className={`text-[10px] font-bold hidden sm:inline ${pl.tier.textClass}`}>
                          {pl.tier.label}
                        </span>
                      </div>
                    </div>
                  ))}
                  {topGvaLeaders.length === 0 && (
                    <div className="p-4 text-center text-xs font-mono text-slate-400">
                      No qualifying players for this filter yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom GVA Watchlist */}
              <div
                data-testid="gva-bottom-watchlist-card"
                className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-[#1f2b3e] flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
                    Bottom GVA Watchlist ({gvaPosFilter})
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Lowest Graded Starters</span>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {bottomGvaLeaders.map((pl, idx) => (
                    <div
                      key={pl.playerId}
                      onClick={() => setCareerModalPlayer(pl.stats)}
                      className={`px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                        pl.isUserTeam
                          ? 'bg-rose-500/10 hover:bg-rose-500/15'
                          : 'hover:bg-[#162033]/75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[11px] font-mono font-bold text-slate-400 w-5 shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-white truncate">
                              {pl.player.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] font-mono font-bold text-slate-300 shrink-0">
                              {pl.player.pos} · {pl.team.abbr}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {pl.keyStatSnippet}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-black tabular-nums ${pl.tier.badgeClasses}`}
                        >
                          {pl.gvaGrade.toFixed(1)}
                        </span>
                        <span className={`text-[10px] font-bold hidden sm:inline ${pl.tier.textClass}`}>
                          {pl.tier.label}
                        </span>
                      </div>
                    </div>
                  ))}
                  {bottomGvaLeaders.length === 0 && (
                    <div className="p-4 text-center text-xs font-mono text-slate-400">
                      No qualifying starters for this filter yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MADDEN 08 PLAYER CAREER STAT CARD MODAL
         ===================================================================== */}
      {careerModalPlayer && (
        <ModalPortal
          data-testid="madden08-player-career-modal"
          backdropClassName="bg-black/75 backdrop-blur-xs"
          onBackdropClick={() => setCareerModalPlayer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-[#1f2b3e] shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 px-5 py-4 flex items-start justify-between gap-3 border-b border-[#1f2b3e]">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0">
                  <NoirPortraitCard
                    name={careerModalPlayer.player.name}
                    roleLabel={careerModalPlayer.player.pos}
                    entityType="PLAYER"
                    teamColor={careerModalPlayer.team.color}
                    size="sm"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                      {careerModalPlayer.team.city} {careerModalPlayer.team.name} ({careerModalPlayer.team.abbr})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold">
                      {careerModalPlayer.player.pos} · {careerModalPlayer.player.ovr} OVR ({careerModalPlayer.player.pot} POT)
                    </span>
                    {(() => {
                      const gvaInfo = advancedAnalytics.playerById[careerModalPlayer.player.id];
                      if (!gvaInfo) return null;
                      return (
                        <span
                          className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${gvaInfo.tier.badgeClasses}`}
                        >
                          GVA {gvaInfo.gvaGrade.toFixed(1)} · {gvaInfo.tier.label}
                        </span>
                      );
                    })()}
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1">
                    {careerModalPlayer.player.name}
                  </h3>
                  <div className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-3 mt-0.5">
                    <span className="inline-flex items-center gap-1 text-cyan-300">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {careerModalPlayer.player.college || 'Ohio State'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <MapPin className="w-3.5 h-3.5" />
                      {careerModalPlayer.team.city} Metro
                    </span>
                    <span>Age {careerModalPlayer.player.age}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="close-madden08-career-modal-btn"
                onClick={() => setCareerModalPlayer(null)}
                className="p-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 text-slate-400 hover:text-white border border-[#1f2b3e] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
            {/* Contract, Alma Mater & Awards Snapshot */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 block">CAP HIT / YR</span>
                <span className="text-emerald-400 font-bold">
                  {fmtM2(calcPlayerCapHit(careerModalPlayer.player))} ({careerModalPlayer.player.yearsLeft}y left)
                </span>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 block">ALMA MATER</span>
                <span className="text-cyan-300 font-bold truncate block">
                  {careerModalPlayer.player.college || 'Ohio State'}
                </span>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 block">DEV TRAIT &amp; ARCHETYPE</span>
                <span className="text-amber-300 font-bold">
                  {careerModalPlayer.player.devTrait || 'Star'} · {careerModalPlayer.player.personalityArchetype || 'Ring-First Field General'}
                </span>
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-2.5">
                <span className="text-[10px] text-slate-400 block">CAREER HONORS</span>
                <span className="text-white font-bold">
                  {careerModalPlayer.player.ovr >= 88
                    ? '2x All-Union Selection'
                    : careerModalPlayer.player.ovr >= 82
                    ? '1x All-Conference'
                    : 'NFU Varsity Starter'}
                </span>
              </div>
            </div>

            {/* Year-by-Year Career Stats Table */}
            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Year-by-Year NFU Career Statistics
              </div>
              <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden">
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead className="bg-[#0b101b] border-b border-[#1f2b3e] text-slate-400">
                    {(() => {
                      const rows = buildPlayerCareerYearByYear(careerModalPlayer);
                      const first = rows[0];
                      return (
                        <tr>
                          <th className="py-2 px-2.5 text-left">SEASON</th>
                          <th className="py-2 px-2.5 text-left">TEAM</th>
                          <th className="py-2 px-2.5 text-right">GP</th>
                          <th className="py-2 px-2.5 text-right">{first.col1Label}</th>
                          <th className="py-2 px-2.5 text-right">{first.col2Label}</th>
                          <th className="py-2 px-2.5 text-right">{first.col3Label}</th>
                          <th className="py-2 px-2.5 text-right">{first.col4Label}</th>
                        </tr>
                      );
                    })()}
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {buildPlayerCareerYearByYear(careerModalPlayer).map((r, i) => (
                      <tr
                        key={r.year}
                        className={i === 0 ? 'bg-emerald-500/10 text-emerald-200 font-bold' : 'text-slate-300'}
                      >
                        <td className="py-2 px-2.5 text-left">
                          {r.year} {i === 0 ? '(Current)' : ''}
                        </td>
                        <td className="py-2 px-2.5 text-left">{r.teamAbbr}</td>
                        <td className="py-2 px-2.5 text-right">{r.gp}</td>
                        <td className="py-2 px-2.5 text-right text-emerald-400 font-bold">
                          {r.col1Val}
                        </td>
                        <td className="py-2 px-2.5 text-right">{r.col2Val}</td>
                        <td className="py-2 px-2.5 text-right">{r.col3Val}</td>
                        <td className="py-2 px-2.5 text-right text-cyan-300">{r.col4Val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            </div>

            {/* Footer Actions */}
            <div className="shrink-0 px-5 py-3.5 bg-[#0b101b] flex items-center justify-end gap-2 border-t border-[#1f2b3e]">
              {onOpenRpgModal && (
                <button
                  type="button"
                  data-testid="clickable-person-name"
                  onClick={() => {
                    const pId = careerModalPlayer.player.id;
                    const isUser = careerModalPlayer.isUserTeam;
                    const tId = careerModalPlayer.team.id;
                    setCareerModalPlayer(null);
                    onOpenRpgModal({
                      entityType: isUser ? 'PLAYER' : 'RIVAL_PLAYER',
                      entityId: pId,
                      contextPayload: isUser ? undefined : { rivalTeamId: tId },
                    });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-bold cursor-pointer"
                >
                  {careerModalPlayer.isUserTeam
                    ? 'Meet Face-to-Face in Owner RPG →'
                    : `Open ${careerModalPlayer.team.abbr} Rival Dossier & Trade Scout →`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setCareerModalPlayer(null)}
                className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 text-slate-200 border border-[#1f2b3e] font-mono text-xs font-bold cursor-pointer"
              >
                Close Career Card
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
