import { FranchiseOwner, LeagueState, Player, StaffMember } from './types';
type LedgerTx = NonNullable<LeagueState['leagueTransactionsLedger']>[number];
import {
  calcPlayerCapHit,
  ensureAutonomous32TeamTransactionsLedger,
  resolveTeamRecordWithTies,
  sanitizeIpCleanText,
} from './engine';
import { computeTeam11PositionLeagueRankings } from './executiveDossier64Engine';
import { getOffseasonStageDisplayName } from './narrative42Engine';
import {
  CITY_MEDIA_DIRECTORY,
  buildUnifiedLeagueMediaRoster,
  getCityMediaProfile,
  type CityMediaOutletProfile,
} from './leagueMediaRoster';
import {
  NEWS_TEMPLATE_POOL,
  NewsSituationalCategory,
  NewsTemplateContext,
  appendNewsTemplateCooldown,
  compute32TeamPowerPulseRankings,
  extractLiveLeagueStorylines,
  selectNonRepeatingNewsTemplate,
  type LiveLeagueStorylines,
  type PowerPulseEntry,
} from './livingWorldNewsTemplates';
export {
  CITY_MEDIA_DIRECTORY,
  NEWS_TEMPLATE_POOL,
  appendNewsTemplateCooldown,
  compute32TeamPowerPulseRankings,
  extractLiveLeagueStorylines,
  getCityMediaProfile,
  type CityMediaOutletProfile,
  type LiveLeagueStorylines,
  type PowerPulseEntry,
};

export type LivingWorldMediaChannel =
  | 'BEAT_PAPER'
  | 'SPORTS_RADIO'
  | 'MOVES_FIRINGS'
  | 'INSIDER_SCOOP';

export interface LivingWorldMediaStory {
  id: string;
  templateId?: string;
  channel: LivingWorldMediaChannel;
  channelLabel: string;
  masthead: string;
  authorOrHost: string;
  authorRole: string;
  badgeTag: string;
  headline: string;
  subhead: string;
  summary: string;
  fullParagraphs: string[];
  stageLabel: string;
  phaseLock: string;
  teamId?: string;
  teamAbbr?: string;
  teamName?: string;
  personId?: string;
  personName?: string;
  personEntityType?: 'PLAYER' | 'RIVAL_PLAYER' | 'STAFF' | 'RIVAL_STAFF' | 'MEDIA_PERSONALITY';
  isUserTeam: boolean;
  tickerLine: string;
  txCategory?: string;
  powerRank?: number;
}

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getTeamStaffMember(
  state: LeagueState,
  team: FranchiseOwner,
  roleId: 'hc' | 'gm' | 'oc' | 'dc'
): StaffMember | null {
  const isUser = team.id === state.userTeamId;
  const staffList = isUser ? state.staff || [] : state.allTeamsLeagueRosters?.[team.id]?.staff || [];
  const regex =
    roleId === 'hc'
      ? /Head Coach/i
      : roleId === 'gm'
      ? /General Manager/i
      : roleId === 'oc'
      ? /Offensive Coordinator/i
      : /Defensive Coordinator/i;
  return (
    staffList.find((s) => !s.isVacant && (s.id === roleId || regex.test(s.role || ''))) || null
  );
}

function getRetiredIdentitySets(state: LeagueState): {
  retiredIds: Set<string>;
  retiredNames: Set<string>;
} {
  const retiredIds = new Set<string>();
  const retiredNames = new Set<string>();
  for (const r of state.blackMondayWire?.retirements || []) {
    if (r.entityId) retiredIds.add(r.entityId);
    if (r.name) retiredNames.add(r.name.trim().toLowerCase());
  }
  for (const tx of state.leagueTransactionsLedger || []) {
    if (tx.type === 'RETIREMENT') {
      if (tx.personId) retiredIds.add(tx.personId);
      if (tx.personName) retiredNames.add(tx.personName.trim().toLowerCase());
    }
  }
  return { retiredIds, retiredNames };
}

function getTeamStarPlayer(
  state: LeagueState,
  team: FranchiseOwner,
  preferredPos?: Player['pos'],
  excludeIds?: Set<string>
): Player | null {
  const isUser = team.id === state.userTeamId;
  const rawRoster = isUser
    ? state.roster || []
    : state.allTeamsLeagueRosters?.[team.id]?.roster || team.rivalRoster || [];
  if (rawRoster.length === 0) return null;

  const { retiredIds, retiredNames } = getRetiredIdentitySets(state);
  const activeRoster = rawRoster.filter(
    (p) =>
      !retiredIds.has(p.id) &&
      !retiredNames.has((p.name || '').trim().toLowerCase()) &&
      !(excludeIds && excludeIds.has(p.id))
  );
  const pool = activeRoster.length > 0 ? activeRoster : rawRoster.filter((p) => !(excludeIds && excludeIds.has(p.id)));
  if (pool.length === 0) return null;

  if (preferredPos) {
    const posPlayers = pool
      .filter((p) => p.pos === preferredPos)
      .sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
    if (posPlayers[0]) return posPlayers[0];
  }
  return [...pool].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0] || null;
}

function dedupeRepeatedPlayerPairings(text: string): string {
  if (!text) return text;
  // Prevent duplicate "First Last and First Last" or "First Last & First Last" in generated journalism
  return text.replace(
    /\b([A-Z][a-zA-Z'.-]+(?:\s+[A-Z][a-zA-Z'.-]+){1,2})\s+(and|&)\s+\1\b/g,
    '$1 $2 the supporting cast'
  );
}

const ROBOTIC_SYSTEM_LOG_PATTERN =
  /CHIEF OF STAFF AUTO-DELEGATION|resolved \d+ executive agenda|executed \d+ executive agenda|SUPERMAJORITY BLOCKED: OWNERS MEETINGS ROLL CALL|OWNERS MEETINGS ROLL CALL|BYLAW RATIFIED|6-Book Master Ledger/i;

export function isRoboticSystemLogLine(text: string): boolean {
  return ROBOTIC_SYSTEM_LOG_PATTERN.test(text || '');
}

/**
 * PATCH 6.4.8: 32-Team Living World Media, Local Beat Newspaper & Sports-Talk Radio Engine.
 * Synchronized deterministically to the exact seasonYear, phase, and week/stage from the
 * 6-Book Master Ledger across 4 Journalism Channels (18–24 stories per stage/week).
 */
// ============================================================================
// v7.5.6: WIN/LOSS & RECORD-AWARE BEAT REPORTER NEWS ENGINE
// Never calls losing teams "Juggernauts"; rotates 4 headline structures per arc
// so no two consecutive weeks repeat the same article boilerplate.
// ============================================================================

export type BeatReporterNewsArc =
  | 'WIN_HOT_STREAK'
  | 'CLOSE_LOSS_FRUSTRATION'
  | 'LOSING_SKID_HOT_SEAT'
  | 'UPSET_VICTORY'
  | 'PLAYOFF_PUSH';

export function classifyTeamNewsArc(
  team: FranchiseOwner,
  state: LeagueState
): {
  arc: BeatReporterNewsArc;
  lastGameResult: 'WIN' | 'LOSS' | 'TIE' | 'NONE';
  lastMargin: number;
  lastOppAbbr: string;
  isLosingRecord: boolean;
  isWinningRecord: boolean;
} {
  const rec = resolveTeamRecordWithTies(team, state);
  const wins = rec.wins;
  const losses = rec.losses;
  const gamesPlayed = wins + losses + rec.ties;
  const winPct = gamesPlayed > 0 ? wins / gamesPlayed : 0.5;
  const isLosingRecord = losses > wins;
  const isWinningRecord = wins > losses;

  // Find most recent played regular-season game for this team
  let lastGameResult: 'WIN' | 'LOSS' | 'TIE' | 'NONE' = 'NONE';
  let lastMargin = 0;
  let lastOppAbbr = '';
  let lastOppOvr = 78;
  const ownerMap = new Map((state.owners || []).map((o) => [o.id, o]));
  const sched = state.schedule || [];
  for (let wIdx = sched.length - 1; wIdx >= 0; wIdx--) {
    const g = (sched[wIdx] || []).find(
      (gm) => gm.played && (gm.homeId === team.id || gm.awayId === team.id)
    );
    if (g) {
      const isHome = g.homeId === team.id;
      const myPts = isHome ? g.homeScore : g.awayScore;
      const oppPts = isHome ? g.awayScore : g.homeScore;
      const oppObj = ownerMap.get(isHome ? g.awayId : g.homeId);
      lastOppAbbr = oppObj?.abbr || 'OPP';
      lastOppOvr = oppObj?.ovr || 78;
      lastMargin = myPts - oppPts;
      lastGameResult = myPts > oppPts ? 'WIN' : myPts < oppPts ? 'LOSS' : 'TIE';
      break;
    }
  }

  let arc: BeatReporterNewsArc;
  if (losses >= wins + 2 || (gamesPlayed >= 3 && winPct < 0.4)) {
    arc = 'LOSING_SKID_HOT_SEAT';
  } else if (lastGameResult === 'LOSS' && Math.abs(lastMargin) <= 7) {
    arc = 'CLOSE_LOSS_FRUSTRATION';
  } else if (lastGameResult === 'LOSS' && isLosingRecord) {
    arc = 'LOSING_SKID_HOT_SEAT';
  } else if (lastGameResult === 'WIN' && lastOppOvr >= (team.ovr || 78) + 3) {
    arc = 'UPSET_VICTORY';
  } else if ((state.week || 1) >= 10 && wins >= losses && gamesPlayed >= 6) {
    arc = 'PLAYOFF_PUSH';
  } else if (isWinningRecord || lastGameResult === 'WIN') {
    arc = 'WIN_HOT_STREAK';
  } else if (isLosingRecord) {
    arc = 'LOSING_SKID_HOT_SEAT';
  } else {
    arc = 'PLAYOFF_PUSH';
  }

  return {
    arc,
    lastGameResult,
    lastMargin,
    lastOppAbbr,
    isLosingRecord,
    isWinningRecord,
  };
}

function mapArcToSituationalCategory(
  arc: BeatReporterNewsArc,
  isLosingRecord: boolean
): NewsSituationalCategory {
  if (isLosingRecord || arc === 'LOSING_SKID_HOT_SEAT' || arc === 'CLOSE_LOSS_FRUSTRATION') {
    return 'LOSING_SKID_HOT_SEAT';
  }
  if (arc === 'UPSET_VICTORY') return 'UPSET_BREAKOUT';
  if (arc === 'PLAYOFF_PUSH') return 'DIVISION_RIVALRY';
  return 'CONTENDER_HOT_STREAK';
}

const _livingWorldWireCache = new WeakMap<LeagueState, LivingWorldMediaStory[]>();

export function generateLivingWorldMediaWire(state: LeagueState): LivingWorldMediaStory[] {
  const cached = _livingWorldWireCache.get(state);
  if (cached) return cached;

  const owners = state.owners || [];
  const userTeam = owners.find((o) => o.id === state.userTeamId) || owners[0];
  if (!userTeam) return [];

  const stageLabel =
    state.phase === 'Offseason'
      ? `${state.seasonYear} Offseason · ${getOffseasonStageDisplayName(state.week)}`
      : `${state.seasonYear} ${state.phase} · Week ${state.week}`;
  const phaseLock =
    state.phase === 'Offseason'
      ? `OFFSEASON_STAGE_${Math.max(1, Math.min(6, state.week || 1))}`
      : `${state.phase.toUpperCase().replace(/\s+/g, '_')}_W${state.week}`;

  const seed = hashKey(`${state.universeSeed || 'NFU'}_${state.seasonYear}_${state.phase}_${state.week}_${userTeam.id}`);
  const weekNum = state.week || 1;
  const seasonNum = state.seasonYear || 2026;
  const userMedia = getCityMediaProfile(userTeam);
  const userRec = resolveTeamRecordWithTies(userTeam, state);
  const userHc = getTeamStaffMember(state, userTeam, 'hc');
  const userGm = getTeamStaffMember(state, userTeam, 'gm');
  const userQb = getTeamStarPlayer(state, userTeam, 'QB') || getTeamStarPlayer(state, userTeam);
  const userStar = getTeamStarPlayer(
    state,
    userTeam,
    undefined,
    userQb ? new Set([userQb.id]) : undefined
  );
  const capSpaceM = Number((state.capSpaceM ?? 14.5).toFixed(1));
  const expiringCount =
    (state.expiringContractsPool || []).length ||
    (state.roster || []).filter((p) => (p.yearsLeft || 1) <= 1).length;
  const posRankings = computeTeam11PositionLeagueRankings(state, userTeam.id);
  const olRank = posRankings.find((r) => r.posKey === 'OL')?.leagueRank || 12;
  const qbRank = posRankings.find((r) => r.posKey === 'QB')?.leagueRank || 10;

  // v7.6.5 Dynamic Live League Storylines & Record-Aware 32-Team Power Pulse
  const storylines = extractLiveLeagueStorylines(state);
  const powerByTeamId = new Map(storylines.powerRankings.map((p) => [p.team.id, p]));
  const usedTemplatesThisWeek = new Set<string>();
  const recentCooldownSet = new Set<string>(state.recentNewsTemplateIds || []);

  // Identify upcoming opponent if in Regular Season / Playoffs
  const flatSchedule = (state.schedule || []).flat();
  const nextGame = flatSchedule.find(
    (g) =>
      !g.played &&
      g.week >= weekNum &&
      (g.homeId === userTeam.id || g.awayId === userTeam.id)
  );
  const nextOppId = nextGame
    ? nextGame.homeId === userTeam.id
      ? nextGame.awayId
      : nextGame.homeId
    : null;
  const rivals = owners.filter((o) => o.id !== userTeam.id);
  const divRivals = rivals.filter((o) => o.div === userTeam.div);
  const mainDivRival =
    divRivals[(seed + weekNum) % Math.max(1, divRivals.length)] ||
    storylines.tightestDivision.challenger.team ||
    rivals[0] ||
    userTeam;
  const nextOpp =
    (nextOppId ? owners.find((o) => o.id === nextOppId) : null) ||
    mainDivRival;

  // Dynamic unpinned contenders & strugglers derived from live Power Pulse rankings
  const topContender =
    storylines.powerRankings.find((p) => p.team.id !== userTeam.id)?.team ||
    rivals[0] ||
    userTeam;
  const secondContender =
    storylines.powerRankings.find(
      (p) => p.team.id !== userTeam.id && p.team.id !== topContender.id
    )?.team ||
    rivals[1] ||
    topContender;
  const topStruggler =
    storylines.worstSkid.team.id !== userTeam.id
      ? storylines.worstSkid.team
      : [...storylines.powerRankings].reverse().find((p) => p.team.id !== userTeam.id)?.team ||
        rivals[2] ||
        userTeam;
  const secondStruggler =
    [...storylines.powerRankings]
      .reverse()
      .find((p) => p.team.id !== userTeam.id && p.team.id !== topStruggler.id)?.team ||
    topStruggler;

  const buildCtx = (opts: {
    team: FranchiseOwner;
    rivalTeam: FranchiseOwner;
    stationOrPaper: string;
    hostOrWriter: string;
    starOverride?: Player | null;
    statBlurbOverride?: string;
    olRankOverride?: number;
    scoreSummary?: string;
  }): NewsTemplateContext => {
    const pEntry = powerByTeamId.get(opts.team.id);
    const rEntry = powerByTeamId.get(opts.rivalTeam.id);
    const star =
      opts.starOverride !== undefined
        ? opts.starOverride
        : getTeamStarPlayer(state, opts.team, 'QB') || getTeamStarPlayer(state, opts.team);
    const hc = getTeamStaffMember(state, opts.team, 'hc');
    const gm = getTeamStaffMember(state, opts.team, 'gm');
    let derivedBlurb = opts.statBlurbOverride || `${star?.ovr || opts.team.ovr} OVR impact`;
    if (!opts.statBlurbOverride && Array.isArray(state.schedule)) {
      for (let w = state.schedule.length - 1; w >= 0; w--) {
        const g = (state.schedule[w] || []).find(
          (gmItem) => gmItem.played && gmItem.boxScore && (gmItem.homeId === opts.team.id || gmItem.awayId === opts.team.id)
        );
        if (g && g.boxScore) {
          const leaders = g.homeId === opts.team.id ? g.boxScore.homeLeaders : g.boxScore.awayLeaders;
          const matchLdr =
            (star && leaders.find((l) => l.name === star.name)) ||
            leaders.find((l) => l.unit === 'PASS') ||
            leaders[0];
          if (matchLdr?.line) {
            derivedBlurb = matchLdr.line;
          }
          break;
        }
      }
    }
    return {
      team: opts.team,
      recLabel: pEntry?.recordLabel || resolveTeamRecordWithTies(opts.team, state).recordLabel,
      rivalTeam: opts.rivalTeam,
      rivalRecLabel:
        rEntry?.recordLabel || resolveTeamRecordWithTies(opts.rivalTeam, state).recordLabel,
      starName: star?.name || `${opts.team.name} Core`,
      starPos: star?.pos || 'STAR',
      starOvr: star?.ovr || opts.team.ovr || 80,
      statBlurb: derivedBlurb,
      hcName: hc?.name || 'Head Coach',
      gmName: gm?.name || 'General Manager',
      stationOrPaper: opts.stationOrPaper,
      hostOrWriter: opts.hostOrWriter,
      stageLabel,
      week: weekNum,
      seasonYear: seasonNum,
      olRank: opts.olRankOverride ?? (opts.team.id === userTeam.id ? olRank : Math.max(1, Math.min(32, 33 - Math.round((opts.team.off || 78) / 3)))),
      powerRank: pEntry?.rank || 16,
      ptDiff: pEntry?.ptDiff ?? (opts.team.pf || 0) - (opts.team.pa || 0),
      marginAbs: Math.abs(classifyTeamNewsArc(opts.team, state).lastMargin || 4),
      capSpaceM:
        opts.team.id === userTeam.id ? capSpaceM : Number((opts.team.capSpaceM ?? 14.5).toFixed(1)),
      fanPulse: Math.round(state.fanMorale || 78),
      scoreSummary: opts.scoreSummary,
    };
  };

  const stories: LivingWorldMediaStory[] = [];

  // ==========================================================================
  // CHANNEL 1: LOCAL BEAT NEWSPAPER COLUMNS (5 STORIES · ZERO SAME-WEEK DUPS)
  // ==========================================================================
  const isReigningChampOffseason = Boolean(
    state.phase === 'Offseason' &&
      (state.isReigningChampion ||
        state.lastSeasonSummary?.playoffFinish === 'GRIDIRON_BOWL_CHAMPION')
  );
  const champOppName = state.lastSeasonSummary?.championshipOpponent || 'Conference Champion';
  const champFinalScore = state.lastSeasonSummary?.finalScore || '31-24';
  const champMvpLabel =
    state.lastSeasonSummary?.mvpName || (userQb ? `${userQb.pos} ${userQb.name}` : 'Finals MVP');

  const userArcInfo = classifyTeamNewsArc(userTeam, state);
  const userCategory = mapArcToSituationalCategory(userArcInfo.arc, userArcInfo.isLosingRecord);
  const userBeatTpl = selectNonRepeatingNewsTemplate({
    bucket: 'BEAT_PAPER',
    category: userCategory,
    ctx: buildCtx({
      team: userTeam,
      rivalTeam: nextOpp,
      stationOrPaper: userMedia.paperName,
      hostOrWriter: userMedia.beatWriter,
      starOverride: userQb || userStar,
      olRankOverride: olRank,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 3 + seasonNum * 5,
  });

  const userBeat1Headline = isReigningChampOffseason
    ? `CHAMPIONS FOREVER: ${userTeam.city} ${userTeam.name} Set for Downtown VICTORY PARADE & GRIDIRON BOWL RING CEREMONY After ${champFinalScore} Triumph Over ${champOppName}`
    : state.phase === 'Offseason'
    ? `${userTeam.city} ${userTeam.name} Enter ${state.seasonYear} Offseason at a Crossroads — Can GM ${userGm?.name || 'Front Office'} & HC ${userHc?.name || 'Coaching Staff'} Deliver?`
    : userBeatTpl.headline;

  const userBeat1Subhead = isReigningChampOffseason
    ? `Owner ${userTeam.ownerName}, HC ${userHc?.name || 'Head Coach'}, and Gridiron Bowl MVP ${champMvpLabel} celebrate the title before launching a ${state.seasonYear} dynasty repeat push.`
    : state.phase === 'Offseason'
    ? `With ${capSpaceM >= 0 ? `$${capSpaceM}M in cap room` : `$${Math.abs(capSpaceM)}M to trim under the cap`} and ${expiringCount} expiring contracts, Owner ${userTeam.ownerName}'s ${state.seasonYear} blueprint faces its defining test.`
    : `${userBeatTpl.subhead} (#${qbRank} QB · #${olRank} O-Line)`;

  stories.push({
    id: `lw_beat_user_lead_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: userBeatTpl.templateId,
    channel: 'BEAT_PAPER',
    channelLabel: 'Local Beat Newspaper',
    masthead: `The ${userMedia.paperName}`,
    authorOrHost: userMedia.beatWriter,
    authorRole: `Senior ${userTeam.name} Beat Columnist`,
    badgeTag: isReigningChampOffseason
      ? 'VICTORY PARADE'
      : state.phase === 'Offseason'
      ? 'OFFSEASON COLUMN'
      : userBeatTpl.badgeTag,
    headline: userBeat1Headline,
    subhead: userBeat1Subhead,
    summary: isReigningChampOffseason
      ? `Hundreds of thousands of ${userTeam.city} fans are lining the parade route to salute Owner ${userTeam.ownerName}, HC ${userHc?.name || 'the coaching staff'}, and Gridiron Bowl MVP ${champMvpLabel} ahead of the official Ring Ceremony.`
      : state.phase === 'Offseason'
      ? `Walking out of the ${userTeam.city} facility during ${getOffseasonStageDisplayName(state.week)}, the mandate from Owner ${userTeam.ownerName} is unmistakable: turn ${userTeam.ovr} OVR talent into a January contender.`
      : userBeatTpl.summary,
    fullParagraphs: isReigningChampOffseason
      ? [
          `${userTeam.city.toUpperCase()} — Confetti is still settling across downtown as the ${userTeam.city} ${userTeam.name} prepare for their historic Gridiron Bowl Victory Parade and Championship Ring Ceremony following their ${champFinalScore} win over ${champOppName}.`,
          `Owner ${userTeam.ownerName}, General Manager ${userGm?.name || 'the front office'}, and Head Coach ${userHc?.name || 'the coaching staff'} stood shoulder-to-shoulder with Gridiron Bowl MVP ${champMvpLabel} at the championship podium, thanking a sold-out fanbase while already eyeing a back-to-back ${state.seasonYear} title defense.`,
          `"Winning one Gridiron Bowl puts your name in the rafters — defending it builds a dynasty," one veteran team captain told The ${userMedia.paperName} before boarding the parade float.`,
        ]
      : state.phase === 'Offseason'
      ? [
          `${userTeam.city.toUpperCase()} — Inside the hallways of the ${userTeam.city} ${userTeam.name} headquarters during ${stageLabel}, Owner ${userTeam.ownerName} has put full backing behind GM ${userGm?.name || 'the front office'} and HC ${userHc?.name || 'the coaching staff'}.`,
          `Sitting at ${capSpaceM >= 0 ? `+$${capSpaceM}M in available cap space` : `-$${Math.abs(capSpaceM)}M over the threshold`} with ${expiringCount} contracts nearing expiration, every move around ${userStar ? `${userStar.pos} ${userStar.name} (${userStar.ovr} OVR)` : 'the veteran core'} echoes for years.`,
        ]
      : userBeatTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: userTeam.id,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    personId: userQb?.id || userStar?.id,
    personName: userQb?.name || userStar?.name,
    personEntityType: 'PLAYER',
    isUserTeam: true,
    tickerLine: isReigningChampOffseason
      ? `🏆 ${userMedia.paperName.toUpperCase()}: ${userTeam.city} ${userTeam.name} GRIDIRON BOWL VICTORY PARADE & RING CEREMONY LIVE!`
      : userBeatTpl.tickerLine,
  });

  // 4 Diverse Rival Beat Columns selected from LIVE league storylines (zero same-week template duplicates!)
  const beatCandidateEntries: {
    team: FranchiseOwner;
    rival: FranchiseOwner;
    preferredCat?: NewsSituationalCategory;
    star?: Player | null;
    statBlurb?: string;
    scoreSummary?: string;
  }[] = [
    {
      team: storylines.hottestStreak.team,
      rival: storylines.powerTop.team.id !== storylines.hottestStreak.team.id ? storylines.powerTop.team : userTeam,
      preferredCat: storylines.hottestStreak.wins >= storylines.hottestStreak.losses ? 'CONTENDER_HOT_STREAK' : 'LOSING_SKID_HOT_SEAT',
    },
    {
      team: storylines.biggestUpset.winner,
      rival: storylines.biggestUpset.loser,
      preferredCat: storylines.biggestUpset.hasActualGame ? 'UPSET_BREAKOUT' : undefined,
      scoreSummary: storylines.biggestUpset.hasActualGame
        ? `${storylines.biggestUpset.winner.abbr} ${storylines.biggestUpset.winnerScore}–${storylines.biggestUpset.loserScore} ${storylines.biggestUpset.loser.abbr}`
        : undefined,
    },
    {
      team: topStruggler,
      rival: mainDivRival.id !== topStruggler.id ? mainDivRival : userTeam,
      preferredCat: 'LOSING_SKID_HOT_SEAT',
    },
    {
      team: storylines.topStatPerformer.team,
      rival: userTeam.id !== storylines.topStatPerformer.team.id ? userTeam : topContender,
      preferredCat: 'STAR_PERFORMANCE',
      star: storylines.topStatPerformer.player,
      statBlurb: storylines.topStatPerformer.statBlurb,
    },
    {
      team: mainDivRival,
      rival: userTeam,
      preferredCat: 'DIVISION_RIVALRY',
    },
  ];

  const seenBeatIds = new Set<string>([userTeam.id]);
  const beatShowcaseList: typeof beatCandidateEntries = [];
  for (const item of beatCandidateEntries) {
    if (beatShowcaseList.length >= 4) break;
    if (!item.team || seenBeatIds.has(item.team.id)) continue;
    seenBeatIds.add(item.team.id);
    beatShowcaseList.push(item);
  }
  for (const r of rivals) {
    if (beatShowcaseList.length >= 4) break;
    if (seenBeatIds.has(r.id)) continue;
    seenBeatIds.add(r.id);
    beatShowcaseList.push({ team: r, rival: userTeam });
  }

  beatShowcaseList.forEach((entry, idx) => {
    const t = entry.team;
    const tMedia = getCityMediaProfile(t);
    const tStar = entry.star || getTeamStarPlayer(state, t, idx % 2 === 0 ? 'QB' : undefined);
    const tHc = getTeamStaffMember(state, t, 'hc');
    const tArc = classifyTeamNewsArc(t, state);
    // Strict record guard: a losing team can NEVER receive CONTENDER_HOT_STREAK copy!
    let cat: NewsSituationalCategory =
      entry.preferredCat || mapArcToSituationalCategory(tArc.arc, tArc.isLosingRecord);
    if (tArc.isLosingRecord && cat === 'CONTENDER_HOT_STREAK') {
      cat = 'LOSING_SKID_HOT_SEAT';
    }
    const tpl = selectNonRepeatingNewsTemplate({
      bucket: 'BEAT_PAPER',
      category: cat,
      ctx: buildCtx({
        team: t,
        rivalTeam: entry.rival,
        stationOrPaper: tMedia.paperName,
        hostOrWriter: tMedia.beatWriter,
        starOverride: tStar,
        statBlurbOverride: entry.statBlurb,
        scoreSummary: entry.scoreSummary,
      }),
      usedThisWeek: usedTemplatesThisWeek,
      recentCooldownIds: recentCooldownSet,
      rotationSalt: weekNum * 5 + seasonNum * 3 + idx * 7 + hashKey(t.abbr),
    });

    stories.push({
      id: `lw_beat_rival_${t.id}_${state.seasonYear}_${state.week}_${idx}`,
      templateId: tpl.templateId,
      channel: 'BEAT_PAPER',
      channelLabel: 'Local Beat Newspaper',
      masthead: `The ${tMedia.paperName}`,
      authorOrHost: tMedia.beatWriter,
      authorRole: `${t.city} ${t.name} Beat Reporter`,
      badgeTag: tpl.badgeTag,
      headline: tpl.headline,
      subhead: tpl.subhead,
      summary: tpl.summary,
      fullParagraphs: tpl.fullParagraphs,
      stageLabel,
      phaseLock,
      teamId: t.id,
      teamAbbr: t.abbr,
      teamName: `${t.city} ${t.name}`,
      personId: tStar?.id || tHc?.id,
      personName: tStar?.name || tHc?.name,
      personEntityType: tStar ? 'RIVAL_PLAYER' : 'RIVAL_STAFF',
      isUserTeam: false,
      tickerLine: tpl.tickerLine,
    });
  });

  // ==========================================================================
  // CHANNEL 2: DYNAMIC UNPINNED SPORTS-TALK RADIO (6 STORIES · ZERO STATIC SCRIPTS)
  // Every station dynamically covers live league storylines & rotates templates!
  // ==========================================================================

  // Radio 1: Seattle Sports Radio 950 KJR (Vinny "The Hammer" Rizzo) — Unpinned live Upset / Division / Hot-Streak reaction!
  const kjrFocusTeam =
    storylines.biggestUpset.hasActualGame
      ? storylines.biggestUpset.winner
      : storylines.tightestDivision.leader.team;
  const kjrRivalTeam =
    storylines.biggestUpset.hasActualGame
      ? storylines.biggestUpset.loser
      : storylines.tightestDivision.challenger.team;
  const kjrArc = classifyTeamNewsArc(kjrFocusTeam, state);
  const kjrCategory: NewsSituationalCategory = storylines.biggestUpset.hasActualGame
    ? 'UPSET_BREAKOUT'
    : kjrArc.isLosingRecord
    ? 'LOSING_SKID_HOT_SEAT'
    : 'DIVISION_RIVALRY';
  const kjrStar = getTeamStarPlayer(state, kjrFocusTeam);
  const kjrTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: kjrCategory,
    ctx: buildCtx({
      team: kjrFocusTeam,
      rivalTeam: kjrRivalTeam,
      stationOrPaper: 'Seattle Sports Radio 950 KJR',
      hostOrWriter: 'Vinny "The Hammer" Rizzo',
      starOverride: kjrStar,
      scoreSummary: storylines.biggestUpset.hasActualGame
        ? `${storylines.biggestUpset.winner.abbr} ${storylines.biggestUpset.winnerScore}–${storylines.biggestUpset.loserScore} ${storylines.biggestUpset.loser.abbr}`
        : undefined,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 7 + seasonNum * 11 + 1,
  });
  stories.push({
    id: `lw_radio_vinny_hammer_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: kjrTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: 'Seattle Sports Radio 950 KJR',
    authorOrHost: 'Vinny "The Hammer" Rizzo',
    authorRole: 'Morning Drive Shock-Jock Host',
    badgeTag: kjrTpl.badgeTag,
    headline: kjrTpl.headline,
    subhead: kjrTpl.subhead,
    summary: kjrTpl.summary,
    fullParagraphs: kjrTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: kjrFocusTeam.id,
    teamAbbr: kjrFocusTeam.abbr,
    teamName: `${kjrFocusTeam.city} ${kjrFocusTeam.name}`,
    personId: kjrStar?.id,
    personName: kjrStar?.name,
    personEntityType: kjrFocusTeam.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: kjrFocusTeam.id === userTeam.id,
    tickerLine: kjrTpl.tickerLine,
  });

  // Radio 2: Hottest Contender's OWN Local Flagship Station (strictly tone-locked to actual record!)
  const hotClub = storylines.hottestStreak.team;
  const hotMedia = getCityMediaProfile(hotClub);
  const hotStation = hotMedia.radioStation || `${hotClub.city} Sports Talk Radio`;
  const hotHost = hotMedia.radioHost || 'Marcus "Big Play" Vance';
  const hotStar = getTeamStarPlayer(state, hotClub);
  const hotIsWinning = storylines.hottestStreak.wins >= storylines.hottestStreak.losses;
  const hotTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: hotIsWinning ? 'CONTENDER_HOT_STREAK' : 'LOSING_SKID_HOT_SEAT',
    ctx: buildCtx({
      team: hotClub,
      rivalTeam:
        storylines.powerTop.team.id !== hotClub.id ? storylines.powerTop.team : mainDivRival,
      stationOrPaper: hotStation,
      hostOrWriter: hotHost,
      starOverride: hotStar,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 5 + seasonNum * 3 + 2,
  });
  stories.push({
    id: `lw_radio_contender_home_${hotClub.abbr}_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: hotTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: hotStation,
    authorOrHost: hotHost,
    authorRole: `${hotClub.city} Flagship Sports-Talk Host`,
    badgeTag: hotTpl.badgeTag,
    headline: hotTpl.headline,
    subhead: hotTpl.subhead,
    summary: hotTpl.summary,
    fullParagraphs: hotTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: hotClub.id,
    teamAbbr: hotClub.abbr,
    teamName: `${hotClub.city} ${hotClub.name}`,
    personId: hotStar?.id,
    personName: hotStar?.name,
    personEntityType: hotClub.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: hotClub.id === userTeam.id,
    tickerLine: hotTpl.tickerLine,
  });

  // Radio 3: Worst Losing Skid / Hot-Seat Club's OWN Flagship Station (unpinned from Chicago!)
  const skidClub = topStruggler;
  const skidMedia = getCityMediaProfile(skidClub);
  const skidStation = skidMedia.radioStation || 'Chicago Sports Talk 670';
  const skidHost = skidMedia.radioHost || 'Tessa Holloway';
  const skidHc = getTeamStaffMember(state, skidClub, 'hc');
  const skidTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: 'LOSING_SKID_HOT_SEAT',
    ctx: buildCtx({
      team: skidClub,
      rivalTeam: topContender.id !== skidClub.id ? topContender : userTeam,
      stationOrPaper: skidStation,
      hostOrWriter: skidHost,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 7 + seasonNum * 5 + 3,
  });
  stories.push({
    id: `lw_radio_skid_meltdown_${skidClub.abbr}_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: skidTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: skidStation,
    authorOrHost: skidHost,
    authorRole: 'Afternoon Drive Host · League Pulse',
    badgeTag: skidTpl.badgeTag,
    headline: skidTpl.headline,
    subhead: skidTpl.subhead,
    summary: skidTpl.summary,
    fullParagraphs: skidTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: skidClub.id,
    teamAbbr: skidClub.abbr,
    teamName: `${skidClub.city} ${skidClub.name}`,
    personId: skidHc?.id,
    personName: skidHc?.name,
    personEntityType: 'RIVAL_STAFF',
    isUserTeam: false,
    tickerLine: skidTpl.tickerLine,
  });

  // Surface official Geographical Division Realignment dispatch on the League Wire when active
  const latestRealign = state.divisionRealignmentHistory?.[0];
  if (latestRealign) {
    stories.unshift({
      id: `lw_realignment_${latestRealign.id}`,
      channel: 'INSIDER_SCOOP',
      channelLabel: 'National Insider Scoops',
      masthead: 'NFU League Office · Competition & Scheduling Desk',
      authorOrHost: 'Commissioner Arthur Vance',
      authorRole: 'Official League Realignment & Scheduling Bulletin',
      badgeTag: 'DIVISION REALIGNMENT',
      headline: `🗺️ NFU Geographical Division Realignment & 17-Game Schedule Re-Justification Complete`,
      subhead: latestRealign.summaryBanner,
      summary: latestRealign.summaryBanner,
      fullParagraphs: [
        latestRealign.summaryBanner,
        `Following boardroom ratification in ${latestRealign.seasonYear}, the NFU Competition Committee immediately realigned divisional geography and re-justified the full 17-game (18-week + 1 Bye Week) schedule so every club plays its true regional rivals.`,
      ],
      stageLabel,
      phaseLock,
      teamId: latestRealign.movedTeamId,
      teamAbbr: latestRealign.movedTeamAbbr,
      teamName: latestRealign.movedTeamName,
      isUserTeam: latestRealign.movedTeamId === userTeam.id,
      tickerLine: `🗺️ ${latestRealign.summaryBanner}`,
    });
  }

  // Radio 4: National Sports-Talk Sirius 88 (Sander "Mad Dog" Harris) — Dynamic reaction to User Franchise's actual arc!
  const madDogCategory: NewsSituationalCategory = userArcInfo.isLosingRecord
    ? 'LOSING_SKID_HOT_SEAT'
    : userArcInfo.arc === 'UPSET_VICTORY'
    ? 'UPSET_BREAKOUT'
    : userRec.wins > userRec.losses
    ? 'CONTENDER_HOT_STREAK'
    : 'DIVISION_RIVALRY';
  const madDogTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: madDogCategory,
    ctx: buildCtx({
      team: userTeam,
      rivalTeam: mainDivRival,
      stationOrPaper: 'National Sports-Talk Sirius 88 · Mad Dog Unleashed',
      hostOrWriter: 'Sander "Mad Dog" Harris',
      starOverride: userQb || userStar,
      olRankOverride: olRank,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 11 + seasonNum * 3 + 4,
  });
  stories.push({
    id: `lw_radio_maddog_user_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: madDogTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: 'National Sports-Talk Sirius 88 · Mad Dog Unleashed',
    authorOrHost: 'Sander "Mad Dog" Harris',
    authorRole: 'National Syndicated Radio Legend',
    badgeTag: madDogTpl.badgeTag,
    headline: madDogTpl.headline,
    subhead: madDogTpl.subhead,
    summary: madDogTpl.summary,
    fullParagraphs: madDogTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: userTeam.id,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    personId: userHc?.id || userQb?.id,
    personName: userHc?.name || userQb?.name,
    personEntityType: userHc ? 'STAFF' : 'PLAYER',
    isUserTeam: true,
    tickerLine: madDogTpl.tickerLine,
  });

  // Radio 5: Dallas 1310 The Metroplex (Marcus Bellweather) — Unpinned live Top Stat Performer / Tightest Division breakdown!
  const bwUseStar = weekNum % 2 === 1;
  const bwTeam = bwUseStar
    ? storylines.topStatPerformer.team
    : storylines.tightestDivision.leader.team;
  const bwRival = bwUseStar
    ? mainDivRival.id !== bwTeam.id
      ? mainDivRival
      : userTeam
    : storylines.tightestDivision.challenger.team;
  const bwStar = bwUseStar
    ? storylines.topStatPerformer.player || getTeamStarPlayer(state, bwTeam)
    : getTeamStarPlayer(state, bwTeam);
  const bwTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: bwUseStar ? 'STAR_PERFORMANCE' : 'DIVISION_RIVALRY',
    ctx: buildCtx({
      team: bwTeam,
      rivalTeam: bwRival,
      stationOrPaper: 'Dallas 1310 The Metroplex · NFU Coast-to-Coast',
      hostOrWriter: 'Marcus Bellweather',
      starOverride: bwStar,
      statBlurbOverride: bwUseStar ? storylines.topStatPerformer.statBlurb : undefined,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 13 + seasonNum * 7 + 5,
  });
  stories.push({
    id: `lw_radio_bellweather_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: bwTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: 'Dallas 1310 The Metroplex · NFU Coast-to-Coast',
    authorOrHost: 'Marcus Bellweather',
    authorRole: 'Syndicated Radio Analyst & Former Pro Scout',
    badgeTag: bwTpl.badgeTag,
    headline: bwTpl.headline,
    subhead: bwTpl.subhead,
    summary: bwTpl.summary,
    fullParagraphs: bwTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: bwTeam.id,
    teamAbbr: bwTeam.abbr,
    teamName: `${bwTeam.city} ${bwTeam.name}`,
    personId: bwStar?.id,
    personName: bwStar?.name,
    personEntityType: bwTeam.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: bwTeam.id === userTeam.id,
    tickerLine: bwTpl.tickerLine,
  });

  // Radio 6: User City Local Flagship Drive-Time (Cap / Trade / Roster pulse)
  const userLocalTpl = selectNonRepeatingNewsTemplate({
    bucket: 'SPORTS_RADIO',
    category: 'TRADE_CAP_RUMOR',
    ctx: buildCtx({
      team: userTeam,
      rivalTeam: nextOpp,
      stationOrPaper: userMedia.radioStation,
      hostOrWriter: userMedia.radioHost,
      starOverride: userStar || userQb,
      olRankOverride: olRank,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 9 + seasonNum * 5 + 6,
  });
  stories.push({
    id: `lw_radio_user_local_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: userLocalTpl.templateId,
    channel: 'SPORTS_RADIO',
    channelLabel: 'Sports-Talk Radio',
    masthead: userMedia.radioStation,
    authorOrHost: userMedia.radioHost,
    authorRole: `${userTeam.city} Flagship Drive-Time Host`,
    badgeTag: userLocalTpl.badgeTag,
    headline: userLocalTpl.headline,
    subhead: userLocalTpl.subhead,
    summary: userLocalTpl.summary,
    fullParagraphs: userLocalTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: userTeam.id,
    teamAbbr: userTeam.abbr,
    teamName: `${userTeam.city} ${userTeam.name}`,
    personId: userStar?.id,
    personName: userStar?.name,
    personEntityType: 'PLAYER',
    isUserTeam: true,
    tickerLine: userLocalTpl.tickerLine,
  });

  // ==========================================================================
  // CHANNEL 3: 32-TEAM MOVES, WAIVER CLAIMS, SIGNINGS & (OFFSEASON STAGE 1 ONLY) BLACK MONDAY FIRINGS
  // ==========================================================================
  const hasPlayedLeagueGames = owners.some((o) => (o.wins || 0) + (o.losses || 0) > 0);
  const isBlackMondayFiringPhase =
    state.phase === 'Offseason' && (state.week || 1) === 1 && hasPlayedLeagueGames;
  const isOpeningWeekPhase =
    (String(state.phase) === 'Preseason' || state.phase === 'Regular Season') &&
    (state.week || 1) <= 2;

  const txLedger: LedgerTx[] =
    Array.isArray(state.leagueTransactionsLedger) && state.leagueTransactionsLedger.length > 0
      ? state.leagueTransactionsLedger
      : ensureAutonomous32TeamTransactionsLedger(state).leagueTransactionsLedger;

  const isStaleBlackMondayFiring = (t: LedgerTx) =>
    t.type === 'FIRING' &&
    (!isBlackMondayFiringPhase ||
      /0-0\s*Finish/i.test(`${t.details || ''} ${t.headline || ''}`));

  const prioritizedTx = [
    ...(isBlackMondayFiringPhase ? txLedger.filter((t) => t.type === 'FIRING' && !isStaleBlackMondayFiring(t)) : []),
    ...txLedger.filter((t) => t.type === 'FA_SIGNING' || t.type === 'CONTRACT_EXTENSION'),
    ...txLedger.filter((t) => t.type === 'TRADE'),
    ...txLedger.filter((t) => t.type === 'RELEASE'),
    ...txLedger.filter((t) => t.type === 'STAFF_HIRE'),
    ...txLedger.filter((t) => t.type === 'DRAFT_PICK'),
    ...txLedger.filter((t) => t.type === 'RETIREMENT'),
  ].filter(
    (t) =>
      !isStaleBlackMondayFiring(t) &&
      !isRoboticSystemLogLine(t.headline || '') &&
      !isRoboticSystemLogLine(t.details || '') &&
      !/0-0\s*Finish/i.test(`${t.headline || ''} ${t.details || ''}`)
  );

  // Patch v7.0.5: Authentic Preseason / Week 1 Opening-Week 32-Team Football Stories
  if (isOpeningWeekPhase) {
    const week1Game = flatSchedule.find(
      (g) => g.week === 1 && (g.homeId === userTeam.id || g.awayId === userTeam.id)
    );
    const week1OppId = week1Game
      ? week1Game.homeId === userTeam.id
        ? week1Game.awayId
        : week1Game.homeId
      : mainDivRival.id;
    const week1Opp = owners.find((o) => o.id === week1OppId) || mainDivRival;
    const week1OppQb = getTeamStarPlayer(state, week1Opp, 'QB') || getTeamStarPlayer(state, week1Opp);
    const week1OppHc = getTeamStaffMember(state, week1Opp, 'hc');
    const isUserHomeW1 = week1Game ? week1Game.homeId === userTeam.id : true;

    const waiverClubA = topContender.id !== userTeam.id ? topContender : rivals[0] || userTeam;
    const waiverClubB = secondContender.id !== userTeam.id ? secondContender : rivals[1] || mainDivRival;
    const campClub = rivals[2] || topStruggler || mainDivRival;
    const campRookie =
      (state.allTeamsLeagueRosters?.[campClub.id]?.roster || [])
        .filter((p) => p.age <= 23)
        .sort((a, b) => b.ovr - a.ovr)[0] ||
      getTeamStarPlayer(state, campClub);
    const vetFaTarget =
      [...(state.proceduralFreeAgentPool || [])]
        .filter((p) => p.pos === 'OL' || p.pos === 'DL' || p.pos === 'LB')
        .sort((a, b) => b.ovr - a.ovr)[0] ||
      [...(state.proceduralFreeAgentPool || [])].sort((a, b) => b.ovr - a.ovr)[0];
    const cutVetPlayer =
      (state.allTeamsLeagueRosters?.[waiverClubB.id]?.roster || [])
        .filter((p) => p.age >= 29)
        .sort((a, b) => b.ovr - a.ovr)[0] ||
      getTeamStarPlayer(state, waiverClubB);

    // 1. Opening-Day Marquee Matchup & Division Rivalry Preview (dynamically referencing User's Week 1 Opponent!)
    stories.push({
      id: `lw_opening_marquee_w1_${state.seasonYear}_${userTeam.abbr}_${week1Opp.abbr}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: '32-Team Opening Week Wire',
      masthead: 'NFU Kickoff Broadcast & Matchup Desk',
      authorOrHost: 'Brent Halstead',
      authorRole: 'NFU Senior Kickoff Analyst',
      badgeTag: 'WEEK 1 MARQUEE',
      headline: `Opening-Day Spotlight: ${userTeam.city} ${userTeam.name} ${isUserHomeW1 ? 'Host' : 'Visit'} ${week1Opp.city} ${week1Opp.name} in ${state.seasonYear} Season Opener`,
      subhead: `${userTeam.abbr} (${userTeam.ovr} OVR) vs. ${week1Opp.abbr} (${week1Opp.ovr} OVR) headlines Kickoff Weekend as ${userQb?.name || 'the starting QB'} squares off against ${week1OppQb?.name || week1Opp.name}.`,
      summary: `With 53-man rosters officially locked across the 32-team NFU, scouts circle ${userTeam.city} vs. ${week1Opp.city} as one of Week 1's defining trench and quarterback showdowns.`,
      fullParagraphs: [
        `${(isUserHomeW1 ? userTeam.city : week1Opp.city).toUpperCase()} — The ${state.seasonYear} NFU campaign opens with fireworks as the ${userTeam.city} ${userTeam.name} (${userTeam.ovr} OVR) prepare to face HC ${week1OppHc?.name || 'the visiting staff'} and the ${week1Opp.city} ${week1Opp.name} (${week1Opp.ovr} OVR).`,
        `Inside ${userTeam.city}'s facility, HC ${userHc?.name || 'the coaching staff'} finalized Week 1 game-plan scripts targeting ${week1Opp.name}'s front seven while keeping ${userQb ? `${userQb.pos} ${userQb.name} (${userQb.ovr} OVR)` : 'the starting offense'} in rhythm for opening kickoff.`,
      ],
      stageLabel,
      phaseLock,
      teamId: week1Opp.id,
      teamAbbr: week1Opp.abbr,
      teamName: `${week1Opp.city} ${week1Opp.name}`,
      personId: week1OppQb?.id || userQb?.id,
      personName: week1OppQb?.name || userQb?.name,
      personEntityType: 'RIVAL_PLAYER',
      isUserTeam: true,
      tickerLine: `🏈 WEEK 1 MARQUEE: ${userTeam.city} ${userTeam.name} (${userTeam.ovr} OVR) vs. ${week1Opp.city} ${week1Opp.name} (${week1Opp.ovr} OVR) headlines Kickoff Weekend!`,
    });

    // 2. Final 53-Man Roster Cutdowns & Waiver Claims
    stories.push({
      id: `lw_opening_waivers_w1_${state.seasonYear}_${waiverClubA.abbr}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: '32-Team Opening Week Wire',
      masthead: 'NFU Waiver & 53-Man Roster Wire',
      authorOrHost: 'Camille Hargrove',
      authorRole: 'NFU Personnel & Cap Reporter',
      badgeTag: 'WAIVER WIRE',
      headline: `Waiver Wire Alert: ${waiverClubA.city} ${waiverClubA.name} & Rival Clubs Claim Cut Veterans Ahead of Week 1`,
      subhead: `All 32 front offices trimmed training camp rosters to 53 active players, triggering an active final-cutdown waiver scramble.`,
      summary: `Following mandatory 53-man cutdowns, ${waiverClubA.abbr} and multiple ${waiverClubA.conf} contenders fortified depth charts with vested veterans and special-teams contributors${cutVetPlayer ? ` while ${waiverClubB.abbr} adjusted veteran snaps around ${cutVetPlayer.pos} ${cutVetPlayer.name}` : ''}.`,
      fullParagraphs: [
        `LEAGUE HEADQUARTERS — The NFU's final 53-man roster deadline produced dozens of waiver claims and practice-squad signings across all 32 clubs ahead of Opening Weekend.`,
        `Personnel directors confirmed that ${waiverClubA.city} ${waiverClubA.name} and rival ${userTeam.div} front offices prioritized offensive line depth, nickel cornerbacks, and proven veteran swing players to insulate against early-season attrition.`,
      ],
      stageLabel,
      phaseLock,
      teamId: waiverClubA.id,
      teamAbbr: waiverClubA.abbr,
      teamName: `${waiverClubA.city} ${waiverClubA.name}`,
      personId: cutVetPlayer?.id,
      personName: cutVetPlayer?.name,
      personEntityType: 'RIVAL_PLAYER',
      isUserTeam: false,
      tickerLine: `📋 WAIVER WIRE ALERT: ${waiverClubA.city} ${waiverClubA.name} & NFU rivals claim cut veterans after final 53-man cutdowns!`,
    });

    // 3. Late Preseason Free Agent Signings & Trench Depth Additions
    stories.push({
      id: `lw_opening_fa_trenches_w1_${state.seasonYear}_${waiverClubB.abbr}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: '32-Team Opening Week Wire',
      masthead: 'NFU Transaction Wire & Cap Desk',
      authorOrHost: 'Camille Hargrove',
      authorRole: 'NFU Free Agency Reporter',
      badgeTag: 'PRE-KICKOFF FA',
      headline: `Veteran FA Signings Bolster Contenders' Trenches Before ${state.seasonYear} Kickoff`,
      subhead: `${waiverClubB.city} ${waiverClubB.name} and playoff hopefuls add late-camp OL/DL muscle while ${vetFaTarget ? `${vetFaTarget.pos} ${vetFaTarget.name} (${vetFaTarget.ovr} OVR)` : 'veteran free agents'} draw Week 1 interest.`,
      summary: `Cap-flexible contenders closed out preseason by adding rotational pass rushers and interior offensive linemen on team-friendly 1-year prove-it deals.`,
      fullParagraphs: [
        `${waiverClubB.city.toUpperCase()} — With Week 1 snap counts locked in, several contenders dipped into the late preseason free-agent pool to reinforce both lines of scrimmage.`,
        `Agents report that ${vetFaTarget ? `${vetFaTarget.pos} ${vetFaTarget.name} (${vetFaTarget.ovr} OVR)` : 'top unsigned veterans'} remain in active discussions with multiple front offices looking for Week 1 insurance before veteran contracts guarantee on Opening Day.`,
      ],
      stageLabel,
      phaseLock,
      teamId: waiverClubB.id,
      teamAbbr: waiverClubB.abbr,
      teamName: `${waiverClubB.city} ${waiverClubB.name}`,
      personId: vetFaTarget?.id,
      personName: vetFaTarget?.name,
      personEntityType: 'RIVAL_PLAYER',
      isUserTeam: false,
      tickerLine: `✍️ PRE-KICKOFF FA: Veteran free agent signings bolster contenders' trenches ahead of Week 1 kickoff!`,
    });

    // 4. Training Camp Position Battles & Injury Watch
    stories.push({
      id: `lw_opening_camp_battles_w1_${state.seasonYear}_${campClub.abbr}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: '32-Team Opening Week Wire',
      masthead: 'NFU Training Camp & Depth Chart Report',
      authorOrHost: 'Brent Halstead',
      authorRole: 'NFU National Camp Correspondent',
      badgeTag: 'CAMP BATTLES',
      headline: `Week 1 Depth Chart Locks: Rookie Starters Named & Final Injury Watch Across the NFU`,
      subhead: `${campRookie ? `${campClub.abbr} ${campRookie.pos} ${campRookie.name} (${campRookie.ovr} OVR)` : `${campClub.city} young standouts`} win camp jobs as clubs post official Opening-Week injury reports.`,
      summary: `Across all 32 training camps, several rookie and second-year standouts claimed 1st-string jobs while medical staffs monitor soft-tissue tweaks before Sunday's opener.`,
      fullParagraphs: [
        `${campClub.city.toUpperCase()} — Training camp competition officially gave way to Week 1 game planning today as all 32 coaching staffs published their inaugural regular-season depth charts.`,
        `${campRookie ? `${campClub.city} ${campClub.name} named ${campRookie.pos} ${campRookie.name} (${campRookie.ovr} OVR) to a prominent opening-day role` : `${campClub.city} ${campClub.name} promoted several young standouts into starting snaps`}, while league athletic trainers cleared the majority of key starters on the initial Week 1 practice report.`,
      ],
      stageLabel,
      phaseLock,
      teamId: campClub.id,
      teamAbbr: campClub.abbr,
      teamName: `${campClub.city} ${campClub.name}`,
      personId: campRookie?.id,
      personName: campRookie?.name,
      personEntityType: 'RIVAL_PLAYER',
      isUserTeam: false,
      tickerLine: `🏕️ CAMP BATTLES LOCKED: Rookie starters named across the NFU as clubs release official Week 1 depth charts!`,
    });
  }

  const seenTxKeys = new Set<string>();
  const pickedTx: LedgerTx[] = [];
  const txTargetCount = isOpeningWeekPhase ? 2 : 6;
  for (const tx of prioritizedTx) {
    if (pickedTx.length >= txTargetCount) break;
    const dedupeKey = `${tx.type}_${tx.personName}_${tx.teamAbbr}`;
    if (seenTxKeys.has(dedupeKey)) continue;
    seenTxKeys.add(dedupeKey);
    pickedTx.push(tx);
  }

  pickedTx.forEach((tx, idx) => {
    const matchedTeam =
      owners.find((o) => o.id === tx.teamId || o.abbr === tx.teamAbbr) || rivals[idx % Math.max(1, rivals.length)];
    const isFiring = tx.type === 'FIRING';
    const isHire = tx.type === 'STAFF_HIRE';
    const isTrade = tx.type === 'TRADE';
    const isRetire = tx.type === 'RETIREMENT';
    const badgeTag = isFiring
      ? 'BREAKING FIRING'
      : isHire
      ? 'COACHING HIRE'
      : isTrade
      ? 'BLOCKBUSTER TRADE'
      : isRetire
      ? 'RETIREMENT WIRE'
      : tx.type === 'DRAFT_PICK'
      ? 'DRAFT DESK'
      : tx.type === 'CONTRACT_EXTENSION'
      ? 'EXTENSION'
      : tx.type === 'RELEASE'
      ? 'WAIVER / CUTDOWN'
      : 'FREE AGENCY SIGNING';
    const prefix = isFiring ? '🚨 BREAKING — ' : isHire ? '👔 ' : isTrade ? '💥 ' : isRetire ? '🏛️ ' : '✍️ ';
    const headline = `${prefix}${tx.headline}`;
    const isStaff =
      isFiring ||
      isHire ||
      /Coach|Coordinator|GM|CEO|President|Scout|Director|Trainer/i.test(tx.posOrRole || '');
    stories.push({
      id: `lw_move_${tx.id}_${idx}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: isBlackMondayFiringPhase ? '32-Team Firings & Moves' : '32-Team Moves & Roster Wire',
      masthead: 'NFU Transaction Wire & Personnel Desk',
      authorOrHost: isFiring || isHire ? 'Brent Halstead' : 'Camille Hargrove',
      authorRole: isFiring || isHire ? 'NFU Coaching Carousel Insider' : 'NFU Personnel & Cap Reporter',
      badgeTag,
      headline,
      subhead: `${matchedTeam ? `${matchedTeam.city} ${matchedTeam.name}` : tx.teamName} · ${tx.stageLabel || stageLabel}`,
      summary: tx.details || tx.headline,
      fullParagraphs: [
        `LEAGUE HEADQUARTERS — ${tx.headline}. According to league personnel filings logged on the NFU Transaction Wire during ${tx.stageLabel || stageLabel}, ${tx.details || `${tx.teamName} completed the move involving ${tx.personName} (${tx.posOrRole}).`}`,
        isFiring
          ? `Ownership groups across the 32-team NFU have been ruthless about missed expectations this cycle. Sources tell the Carousel Desk that ${tx.teamName} has already compiled an aggressive shortlist of rising coordinators and veteran executives to interview immediately.`
          : isHire
          ? `Rival front offices viewed ${tx.personName} as one of the sharpest tactical minds on the market. Inside ${tx.teamName}'s building, staffers believe the hire immediately upgrades scheme cohesion and player development across the depth chart.`
          : `Front-office executives around the ${matchedTeam?.div || 'NFU'} immediately took notice of the cap and depth-chart implications as ${tx.teamName} reshapes its 53-man roster for the ${state.seasonYear} campaign.`,
      ],
      stageLabel: tx.stageLabel || stageLabel,
      phaseLock,
      teamId: matchedTeam?.id,
      teamAbbr: matchedTeam?.abbr || tx.teamAbbr,
      teamName: matchedTeam ? `${matchedTeam.city} ${matchedTeam.name}` : tx.teamName,
      personId: tx.personId,
      personName: tx.personName,
      personEntityType: isStaff
        ? tx.isUserTeam
          ? 'STAFF'
          : 'RIVAL_STAFF'
        : tx.isUserTeam
        ? 'PLAYER'
        : 'RIVAL_PLAYER',
      isUserTeam: Boolean(tx.isUserTeam),
      tickerLine: `${prefix}${tx.teamName}: ${tx.personName} (${tx.posOrRole}) — ${tx.details || tx.headline}`,
      txCategory: tx.type,
    });
  });

  // Only surface Black Monday firing fallback strictly during Offseason Stage 1 after a completed season!
  if (
    isBlackMondayFiringPhase &&
    !stories.some((s) => s.channel === 'MOVES_FIRINGS' && s.badgeTag === 'BREAKING FIRING')
  ) {
    const fireTeam = secondStruggler;
    const fireCoach = getTeamStaffMember(state, fireTeam, 'hc');
    const fireName = fireCoach?.name || 'the coaching staff';
    stories.push({
      id: `lw_move_carousel_watch_${fireTeam.id}_${state.seasonYear}_${state.week}`,
      channel: 'MOVES_FIRINGS',
      channelLabel: '32-Team Firings & Moves',
      masthead: 'NFU Coaching Carousel Breaking Desk',
      authorOrHost: 'Brent Halstead',
      authorRole: 'NFU Senior Insider',
      badgeTag: 'BREAKING FIRING',
      headline: `🚨 BREAKING — ${fireTeam.city} ${fireTeam.name} Shake Up Coaching Staff on Black Monday After Falling Short of Ownership Mandate`,
      subhead: `Owner ${fireTeam.ownerName} initiates formal leadership review around ${fireName} as rival coordinators draw immediate poaching interest.`,
      summary: `Sources confirm ${fireTeam.city} ownership has opened back-channel coaching inquiries as the 32-team NFU carousel accelerates during ${stageLabel}.`,
      fullParagraphs: [
        `${fireTeam.city.toUpperCase()} — Following mounting pressure inside the ${fireTeam.div}, Owner ${fireTeam.ownerName} has shaken up the ${fireTeam.city} ${fireTeam.name} football operations structure around ${fireName}.`,
        `League agents confirm that top offensive and defensive coordinators from playoff contenders are already being vetted for potential interviews, setting off a domino effect across the 6-tier coaching ladder.`,
      ],
      stageLabel,
      phaseLock,
      teamId: fireTeam.id,
      teamAbbr: fireTeam.abbr,
      teamName: `${fireTeam.city} ${fireTeam.name}`,
      personId: fireCoach?.id,
      personName: fireCoach?.name,
      personEntityType: 'RIVAL_STAFF',
      isUserTeam: false,
      tickerLine: `🚨 COACHING CAROUSEL: ${fireTeam.city} ${fireTeam.name} shake up leadership as rival coordinators field poaching calls!`,
    });
  }

  // ==========================================================================
  // CHANNEL 4: NATIONAL NETWORK INSIDER SCOOPS (5 PHASE-SYNCED STORIES)
  // ==========================================================================
  const topProspect = [...(state.customDraftClass || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];
  const topUfa = [...(state.proceduralFreeAgentPool || [])].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0];
  const recentPlayedUserGame = [...flatSchedule]
    .filter((g) => g.played && (g.homeId === userTeam.id || g.awayId === userTeam.id))
    .sort((a, b) => b.week - a.week)[0];

  // Scoop 1: Phase-Exact Headline Scoop from Brent Halstead
  if (state.phase === 'Offseason') {
    const stageNum = Math.max(1, Math.min(6, state.week || 1));
    const stageScoops: Record<number, { tag: string; hl: string; sub: string; body1: string; body2: string; personId?: string; personName?: string; entityType?: LivingWorldMediaStory['personEntityType'] }> = {
      1: {
        tag: 'CAROUSEL & HOF SCOOP',
        hl: `Brent Halstead: Coordinator Poaching Wars & Gridiron Pantheon Hall of Fame Ballots Dominate Stage 1`,
        sub: `Multiple clubs are blocking lateral interviews while franchises lock in Tier-1 playcallers before Tag Day.`,
        body1: `Across the 32-team NFU, Stage 1 has become a high-stakes chess match for elite coaching talent. Front offices are racing to lock up proven Head Coaches, Offensive Coordinators, and Passing Game Coordinators before rival owners raid their buildings.`,
        body2: `Meanwhile, Hall of Fame voters are finalizing this year's Gridiron Pantheon class — a reminder to owners like ${userTeam.ownerName} that championship legacies echo long after the final whistle.`,
      },
      2: {
        tag: 'TAG & CAP DEADLINE',
        hl: `Franchise Tag Showdowns & Hold-In Rumblings Heat Up Across the NFU Ahead of Free Agency`,
        sub: `${expiringCount} ${userTeam.name} contracts sit on the clock while agents across all 32 teams push for record guaranteed money.`,
        body1: `With the Franchise Tag window open in Stage 2, player agents are flexing maximum leverage. Several star veterans on expiring contracts have signaled they will hold in if long-term guarantees aren't tabled before Free Agency opens.`,
        body2: `In ${userTeam.city}, GM ${userGm?.name || 'the front office'} is weighing tag designations against $${capSpaceM.toFixed(1)}M in cap room while rival GMs monitor surprise veteran cap casualties.`,
      },
      3: {
        tag: 'COMBINE & APEX LAB',
        hl: topProspect
          ? `Combine Buzz: ${topProspect.pos} ${topProspect.name} (${topProspect.college || 'Top Program'}) Blazes Workout & Climbs Into Top-5 Conversation`
          : `NFU Scouting Combine & Apex Performance Lab Produce Eye-Popping Athletic Testing Numbers`,
        sub: `National Scouting Bureau evaluators and Apex Performance Lab trainers flag breakout risers ahead of Free Agency.`,
        body1: topProspect
          ? `Scouts in the stadium suites couldn't stop buzzing about ${topProspect.pos} ${topProspect.name} (${topProspect.college || 'Elite Collegiate Program'}) after a dominant Combine session. Multiple GMs confirmed they have moved ${topProspect.name} up their draft boards.`
          : `Scouts from all 32 teams packed the Combine stands this week as offensive linemen and edge rushers shattered athletic testing benchmarks.`,
        body2: `Back at team facilities, early returns from the Apex Performance Lab show young core players adding burst and technique ahead of the ${state.seasonYear} grind.`,
      },
      4: {
        tag: 'FREE AGENCY FRENZY',
        hl: topUfa
          ? `Free Agency Frenzy: Multi-Team Bidding War Erupts for ${topUfa.pos} ${topUfa.name} (${topUfa.ovr} OVR)`
          : `Private Jets & Midnight Bidding Wars: NFU Free Agency Frenzy Roars Through Day 1`,
        sub: `Clubs sprinting to clear the 89% CBA Cash Floor are driving up guaranteed APY across premium positions.`,
        body1: topUfa
          ? `League sources tell NFU Network that at least four contenders have tabled aggressive multi-year offers for ${topUfa.pos} ${topUfa.name} (${topUfa.ovr} OVR, Age ${topUfa.age}). Agents are pitting division rivals against each other by the hour.`
          : `Guaranteed money is flying off the shelves in Stage 4 as All-In Buyers throw massive signing bonuses at trench starters and cornerbacks.`,
        body2: `Executives note that clubs still hovering near the 89% CBA spending floor are creating unexpected value spikes for mid-tier veterans.`,
      },
      5: {
        tag: 'DRAFT WAR ROOM',
        hl: topProspect
          ? `War-Room Whispers: Contenders Exploring Blockbuster Trade-Up Packages for ${topProspect.pos} ${topProspect.name}`
          : `7-Round Draft War-Room Rumors: Trade-Up Phones Ringing Off the Hook in Round 1`,
        sub: `Multiple franchises armed with extra Day-2 picks are calling the top-10 teams to leapfrog division rivals.`,
        body1: `Phone lines inside every NFU draft room are glowing red. According to front-office sources, at least three aggressive GMs have already pre-negotiated conditional trade-up frameworks if their top-graded quarterback or edge rusher slides past pick No. 6.`,
        body2: topProspect
          ? `${topProspect.pos} ${topProspect.name} remains the crown jewel of the ${state.seasonYear} class, with scouts projecting immediate Year-1 starting impact.`
          : `Draft evaluators call this one of the deepest offensive line and secondary classes of the decade.`,
      },
      6: {
        tag: 'CAMP & 53-MAN CUTS',
        hl: `Training Camp Buzz & Final 53-Man Cutdown Watch: Surprise Veteran Cap Casualties Loom`,
        sub: `Coaches finalize Week 1 depth charts as waiver wire scouts hunt for high-upside cuts across all 32 camps.`,
        body1: `With Training Camp wrapping up and the mandatory 53-man roster cutdown deadline hours away, every bubble player in the NFU is fighting for a jersey. Position battles at WR3, Nickel CB, and backup QB have turned fiery across joint practices.`,
        body2: `Pro personnel directors warn that several $10M+ veterans pushed to 2nd string could hit the trade block or waiver wire before Kickoff Weekend.`,
      },
    };
    const sc = stageScoops[stageNum] || stageScoops[1];
    stories.push({
      id: `lw_insider_stage_${state.seasonYear}_${stageNum}`,
      channel: 'INSIDER_SCOOP',
      channelLabel: 'National Insider Scoops',
      masthead: 'NFU Network · Insider Desk',
      authorOrHost: 'Brent Halstead',
      authorRole: 'NFU Network Senior National Insider',
      badgeTag: sc.tag,
      headline: sc.hl,
      subhead: sc.sub,
      summary: sc.body1,
      fullParagraphs: [sc.body1, sc.body2],
      stageLabel,
      phaseLock,
      teamId: userTeam.id,
      teamAbbr: userTeam.abbr,
      teamName: `${userTeam.city} ${userTeam.name}`,
      isUserTeam: true,
      tickerLine: `📱 BRENT HALSTEAD (NFU INSIDER): ${sc.hl}`,
    });
  } else {
    // In-Season / Playoffs Insider Scoop 1: Dynamic Upset / Weekly Fallout (zero static scripts!)
    const scoop1Team = storylines.biggestUpset.hasActualGame
      ? storylines.biggestUpset.winner
      : userTeam;
    const scoop1Opp = storylines.biggestUpset.hasActualGame
      ? storylines.biggestUpset.loser
      : nextOpp;
    const scoop1Star = getTeamStarPlayer(state, scoop1Team, 'QB') || getTeamStarPlayer(state, scoop1Team);
    const scoop1Tpl = selectNonRepeatingNewsTemplate({
      bucket: 'INSIDER_SCOOP',
      category: storylines.biggestUpset.hasActualGame
        ? 'UPSET_BREAKOUT'
        : userArcInfo.isLosingRecord
        ? 'LOSING_SKID_HOT_SEAT'
        : 'CONTENDER_HOT_STREAK',
      ctx: buildCtx({
        team: scoop1Team,
        rivalTeam: scoop1Opp,
        stationOrPaper: 'NFU Network · Insider Desk',
        hostOrWriter: 'Brent Halstead',
        starOverride: scoop1Star,
        scoreSummary: storylines.biggestUpset.hasActualGame
          ? `${storylines.biggestUpset.winner.abbr} ${storylines.biggestUpset.winnerScore}–${storylines.biggestUpset.loserScore} ${storylines.biggestUpset.loser.abbr}`
          : undefined,
      }),
      usedThisWeek: usedTemplatesThisWeek,
      recentCooldownIds: recentCooldownSet,
      rotationSalt: weekNum * 5 + seasonNum * 11 + 1,
    });
    stories.push({
      id: `lw_insider_inseason_${state.seasonYear}_${state.phase}_${state.week}`,
      templateId: scoop1Tpl.templateId,
      channel: 'INSIDER_SCOOP',
      channelLabel: 'National Insider Scoops',
      masthead: 'NFU Network · Insider Desk',
      authorOrHost: 'Brent Halstead',
      authorRole: 'NFU Network Senior National Insider',
      badgeTag: state.phase === 'Playoffs' ? 'PLAYOFF INSIDER' : scoop1Tpl.badgeTag,
      headline: scoop1Tpl.headline,
      subhead: scoop1Tpl.subhead,
      summary: scoop1Tpl.summary,
      fullParagraphs: scoop1Tpl.fullParagraphs,
      stageLabel,
      phaseLock,
      teamId: scoop1Team.id,
      teamAbbr: scoop1Team.abbr,
      teamName: `${scoop1Team.city} ${scoop1Team.name}`,
      personId: scoop1Star?.id,
      personName: scoop1Star?.name,
      personEntityType: scoop1Team.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
      isUserTeam: scoop1Team.id === userTeam.id,
      tickerLine: scoop1Tpl.tickerLine,
    });
  }

  // Scoop 2: Camille Hargrove — Dynamic 32-Team Cap & Trade Posture Intelligence
  const buyerTeam = storylines.tradeCapPair.buyer.team;
  const sellerTeam = storylines.tradeCapPair.seller.team;
  const sellerStar = storylines.tradeCapPair.targetPlayer || getTeamStarPlayer(state, sellerTeam);
  const camilleTradeTpl = selectNonRepeatingNewsTemplate({
    bucket: 'INSIDER_SCOOP',
    category: 'TRADE_CAP_RUMOR',
    ctx: buildCtx({
      team: buyerTeam,
      rivalTeam: sellerTeam,
      stationOrPaper: 'NFU Front Office Insider',
      hostOrWriter: 'Camille Hargrove',
      starOverride: sellerStar,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 7 + seasonNum * 5 + 2,
  });
  stories.push({
    id: `lw_insider_camille_posture_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: camilleTradeTpl.templateId,
    channel: 'INSIDER_SCOOP',
    channelLabel: 'National Insider Scoops',
    masthead: 'NFU Front Office Insider',
    authorOrHost: 'Camille Hargrove',
    authorRole: 'National Cap & Trade Desk Insider',
    badgeTag: camilleTradeTpl.badgeTag,
    headline: camilleTradeTpl.headline,
    subhead: camilleTradeTpl.subhead,
    summary: camilleTradeTpl.summary,
    fullParagraphs: camilleTradeTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: buyerTeam.id,
    teamAbbr: buyerTeam.abbr,
    teamName: `${buyerTeam.city} ${buyerTeam.name}`,
    personId: sellerStar?.id,
    personName: sellerStar?.name,
    personEntityType: sellerTeam.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: buyerTeam.id === userTeam.id || sellerTeam.id === userTeam.id,
    tickerLine: camilleTradeTpl.tickerLine,
  });

  // Scoop 3: Tightest Division Race Watch (Unpinned live division standings!)
  const tightLeader = storylines.tightestDivision.leader.team;
  const tightChallenger = storylines.tightestDivision.challenger.team;
  const divStar = getTeamStarPlayer(state, tightLeader, 'QB') || getTeamStarPlayer(state, tightLeader);
  const divWatchTpl = selectNonRepeatingNewsTemplate({
    bucket: 'INSIDER_SCOOP',
    category: 'DIVISION_RIVALRY',
    ctx: buildCtx({
      team: tightLeader,
      rivalTeam: tightChallenger,
      stationOrPaper: 'NFU Division Watch · Regional Desk',
      hostOrWriter: 'Camille Hargrove',
      starOverride: divStar,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 11 + seasonNum * 7 + 3,
  });
  stories.push({
    id: `lw_insider_div_rival_${tightLeader.id}_${state.seasonYear}_${state.week}`,
    templateId: divWatchTpl.templateId,
    channel: 'INSIDER_SCOOP',
    channelLabel: 'National Insider Scoops',
    masthead: 'NFU Division Watch · Regional Desk',
    authorOrHost: 'Camille Hargrove',
    authorRole: 'NFU Division Correspondent',
    badgeTag: divWatchTpl.badgeTag,
    headline: divWatchTpl.headline,
    subhead: divWatchTpl.subhead,
    summary: divWatchTpl.summary,
    fullParagraphs: divWatchTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: tightLeader.id,
    teamAbbr: tightLeader.abbr,
    teamName: `${tightLeader.city} ${tightLeader.name}`,
    personId: divStar?.id,
    personName: divStar?.name,
    personEntityType: tightLeader.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: tightLeader.id === userTeam.id || tightChallenger.id === userTeam.id,
    tickerLine: divWatchTpl.tickerLine,
  });

  // Scoop 4: National Scouting Bureau / Live Individual Stat Leader & GVA Spotlight
  const gvaTeam = storylines.topStatPerformer.team;
  const gvaStar = storylines.topStatPerformer.player || getTeamStarPlayer(state, gvaTeam);
  const gvaTpl = selectNonRepeatingNewsTemplate({
    bucket: 'INSIDER_SCOOP',
    category: 'STAR_PERFORMANCE',
    ctx: buildCtx({
      team: gvaTeam,
      rivalTeam: storylines.powerTop.team.id !== gvaTeam.id ? storylines.powerTop.team : mainDivRival,
      stationOrPaper: 'National Scouting Bureau · GVA Analytics Desk',
      hostOrWriter: 'Dr. Julian Vance-Kerr',
      starOverride: gvaStar,
      statBlurbOverride: storylines.topStatPerformer.statBlurb,
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 13 + seasonNum * 5 + 4,
  });
  stories.push({
    id: `lw_insider_gva_analytics_${gvaTeam.id}_${state.seasonYear}_${state.week}`,
    templateId: gvaTpl.templateId,
    channel: 'INSIDER_SCOOP',
    channelLabel: 'National Insider Scoops',
    masthead: 'National Scouting Bureau · GVA Analytics Desk',
    authorOrHost: 'Dr. Julian Vance-Kerr',
    authorRole: 'Chief Gridiron Value Added [GVA] Analyst',
    badgeTag: gvaTpl.badgeTag,
    headline: gvaTpl.headline,
    subhead: gvaTpl.subhead,
    summary: gvaTpl.summary,
    fullParagraphs: gvaTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: gvaTeam.id,
    teamAbbr: gvaTeam.abbr,
    teamName: `${gvaTeam.city} ${gvaTeam.name}`,
    personId: gvaStar?.id,
    personName: gvaStar?.name,
    personEntityType: gvaTeam.id === userTeam.id ? 'PLAYER' : 'RIVAL_PLAYER',
    isUserTeam: gvaTeam.id === userTeam.id,
    tickerLine: gvaTpl.tickerLine,
  });

  // Scoop 5: Record-Aware 32-Team Power Pulse (Weights actual W-L + Pt Diff + Streak + OVR; never ranks a 2-4 team #1!)
  const powerTopEntry = storylines.powerTop;
  const powerIdxTeam = powerTopEntry.team;
  const powerRunnerUp = storylines.powerRankings[1]?.team || userTeam;
  const powerHc = getTeamStaffMember(state, powerIdxTeam, 'hc');
  const powerPulseTpl = selectNonRepeatingNewsTemplate({
    bucket: 'INSIDER_SCOOP',
    category: 'CONTENDER_HOT_STREAK',
    ctx: buildCtx({
      team: powerIdxTeam,
      rivalTeam: powerRunnerUp,
      stationOrPaper: 'NFU National Desk · 32-Team Power Pulse',
      hostOrWriter: 'Brent Halstead',
    }),
    usedThisWeek: usedTemplatesThisWeek,
    recentCooldownIds: recentCooldownSet,
    rotationSalt: weekNum * 3 + seasonNum * 9 + 5,
  });
  stories.push({
    id: `lw_insider_power_index_${state.seasonYear}_${state.phase}_${state.week}`,
    templateId: powerPulseTpl.templateId,
    channel: 'INSIDER_SCOOP',
    channelLabel: 'National Insider Scoops',
    masthead: 'NFU National Desk · 32-Team Power Pulse',
    authorOrHost: 'Brent Halstead',
    authorRole: 'NFU Network Senior National Insider',
    badgeTag: '32-TEAM POWER PULSE',
    headline: powerPulseTpl.headline,
    subhead: powerPulseTpl.subhead,
    summary: powerPulseTpl.summary,
    fullParagraphs: powerPulseTpl.fullParagraphs,
    stageLabel,
    phaseLock,
    teamId: powerIdxTeam.id,
    teamAbbr: powerIdxTeam.abbr,
    teamName: `${powerIdxTeam.city} ${powerIdxTeam.name}`,
    personId: powerHc?.id,
    personName: powerHc?.name,
    personEntityType: powerIdxTeam.id === userTeam.id ? 'STAFF' : 'RIVAL_STAFF',
    isUserTeam: powerIdxTeam.id === userTeam.id,
    tickerLine: powerPulseTpl.tickerLine,
    powerRank: powerTopEntry.rank,
  });

  const unifiedMediaRoster = buildUnifiedLeagueMediaRoster(state);
  const mediaByName = new Map(
    unifiedMediaRoster.map((m) => [m.name.trim().toLowerCase(), m])
  );

  const sanitized = stories.map((story) => {
    const matchedMedia = mediaByName.get((story.authorOrHost || '').trim().toLowerCase());
    return {
      ...story,
      personId:
        story.personEntityType === 'MEDIA_PERSONALITY' && matchedMedia
          ? matchedMedia.id
          : story.personId,
      masthead: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.masthead)),
      authorRole: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.authorRole)),
      badgeTag: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.badgeTag)),
      headline: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.headline)),
      subhead: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.subhead)),
      summary: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.summary)),
      fullParagraphs: story.fullParagraphs.map((p) =>
        dedupeRepeatedPlayerPairings(sanitizeIpCleanText(p))
      ),
      tickerLine: dedupeRepeatedPlayerPairings(sanitizeIpCleanText(story.tickerLine)),
    };
  });
  _livingWorldWireCache.set(state, sanitized);
  return sanitized;
}

/**
 * Returns clean, living-world sports journalism ticker strings synced to the exact week/stage,
 * strictly stripping dry internal UI/executive-delegation receipts.
 */
export function buildLivingWorldTickerStories(state: LeagueState): LivingWorldMediaStory[] {
  const wire = generateLivingWorldMediaWire(state);
  // Interleave channels so the scrolling ticker feels like a real 24/7 sports broadcast crawl
  const beats = wire.filter((s) => s.channel === 'BEAT_PAPER');
  const radios = wire.filter((s) => s.channel === 'SPORTS_RADIO');
  const moves = wire.filter((s) => s.channel === 'MOVES_FIRINGS');
  const insiders = wire.filter((s) => s.channel === 'INSIDER_SCOOP');
  const interleaved: LivingWorldMediaStory[] = [];
  const maxLen = Math.max(beats.length, radios.length, moves.length, insiders.length);
  for (let i = 0; i < maxLen; i++) {
    if (moves[i]) interleaved.push(moves[i]);
    if (radios[i]) interleaved.push(radios[i]);
    if (beats[i]) interleaved.push(beats[i]);
    if (insiders[i]) interleaved.push(insiders[i]);
  }
  return interleaved;
}
