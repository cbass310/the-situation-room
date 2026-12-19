/**
 * Gridiron Mogul v7.6.5 — Dynamic League News, Radio & Insider Story Engine
 *
 * - 108 Situational Templates (36 Newspapers + 36 Radio + 36 Insiders across 6 categories)
 * - Unpinned live league storyline extractor (upset, hot streak, losing skid, stat leader, tightest division, trade/cap)
 * - Record-aware 32-Team Power Pulse rankings (win-loss record + point differential + streak + OVR)
 * - Zero same-week template duplicates & 6-week rolling template cooldown (`recentNewsTemplateIds`)
 * - Strict headline-to-body sentiment parity (losing teams NEVER receive "dominating" or "juggernaut" copy)
 */

import { FranchiseOwner, LeagueState, Player } from './types';
import { resolveTeamRecordWithTies } from './engine';

export type NewsTemplateBucket = 'BEAT_PAPER' | 'SPORTS_RADIO' | 'INSIDER_SCOOP';

export type NewsSituationalCategory =
  | 'CONTENDER_HOT_STREAK'
  | 'UPSET_BREAKOUT'
  | 'LOSING_SKID_HOT_SEAT'
  | 'STAR_PERFORMANCE'
  | 'TRADE_CAP_RUMOR'
  | 'DIVISION_RIVALRY';

export interface PowerPulseEntry {
  team: FranchiseOwner;
  rank: number;
  score: number;
  wins: number;
  losses: number;
  ties: number;
  gamesPlayed: number;
  winPct: number;
  ptDiff: number;
  recordLabel: string;
}

/**
 * v7.6.5 Record-Aware 32-Team Power Pulse Rankings:
 * Weights actual Win-Loss Record + Point Differential + Streak alongside Roster OVR
 * so a 2-4 high-OVR underachiever can NEVER sit at #1 ahead of 5-1 contenders.
 */
export function compute32TeamPowerPulseRankings(state: LeagueState): PowerPulseEntry[] {
  const owners = state.owners || [];
  const entries: PowerPulseEntry[] = owners.map((team) => {
    const rec = resolveTeamRecordWithTies(team, state);
    const gamesPlayed = rec.wins + rec.losses + rec.ties;
    const winPct = gamesPlayed > 0 ? (rec.wins + rec.ties * 0.5) / gamesPlayed : 0.5;
    const ptDiff = (team.pf || 0) - (team.pa || 0);
    const ptDiffPerGame =
      gamesPlayed > 0 ? Math.max(-22, Math.min(22, ptDiff / gamesPlayed)) : 0;
    const streak = Math.max(-4, Math.min(4, team.streak || 0));
    const ovr = team.ovr || 78;

    let score: number;
    if (gamesPlayed === 0) {
      score = ovr + (team.off || ovr) * 0.08 + (team.def || ovr) * 0.08;
    } else {
      const recordRamp = Math.min(1, gamesPlayed / 3);
      const sub500Penalty = gamesPlayed >= 2 && rec.wins < rec.losses ? -22 : 0;
      const winningBonus = gamesPlayed >= 3 && rec.wins >= rec.losses + 2 ? 6 : 0;
      score =
        winPct * 72 * recordRamp +
        ovr * (1 - 0.62 * recordRamp) +
        ptDiffPerGame * 0.8 +
        streak * 1.2 +
        sub500Penalty +
        winningBonus;
    }

    return {
      team,
      rank: 1,
      score: Number(score.toFixed(2)),
      wins: rec.wins,
      losses: rec.losses,
      ties: rec.ties,
      gamesPlayed,
      winPct,
      ptDiff,
      recordLabel: rec.recordLabel,
    };
  });

  entries.sort(
    (a, b) =>
      b.score - a.score ||
      b.winPct - a.winPct ||
      b.ptDiff - a.ptDiff ||
      (b.team.ovr || 0) - (a.team.ovr || 0)
  );

  return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
}

export interface LiveLeagueStorylines {
  powerRankings: PowerPulseEntry[];
  powerTop: PowerPulseEntry;
  hottestStreak: PowerPulseEntry;
  worstSkid: PowerPulseEntry;
  biggestUpset: {
    winner: FranchiseOwner;
    loser: FranchiseOwner;
    winnerScore: number;
    loserScore: number;
    ovrUpsetGap: number;
    week: number;
    hasActualGame: boolean;
  };
  topStatPerformer: {
    team: FranchiseOwner;
    player: Player | null;
    statBlurb: string;
  };
  tightestDivision: {
    divName: string;
    leader: PowerPulseEntry;
    challenger: PowerPulseEntry;
    gamesBack: number;
  };
  tradeCapPair: {
    buyer: PowerPulseEntry;
    seller: PowerPulseEntry;
    targetPlayer: Player | null;
  };
}

function getRosterForTeam(state: LeagueState, team: FranchiseOwner): Player[] {
  if (team.id === state.userTeamId) return state.roster || [];
  return state.allTeamsLeagueRosters?.[team.id]?.roster || team.rivalRoster || [];
}

/**
 * Dynamically extracts live league-wide storylines from actual standings, latest played games,
 * individual stat leaders, division races, and trade-block/cap postures. Zero hardcoded cities!
 */
export function extractLiveLeagueStorylines(state: LeagueState): LiveLeagueStorylines {
  const powerRankings = compute32TeamPowerPulseRankings(state);
  const ownerMap = new Map(powerRankings.map((p) => [p.team.id, p]));
  const powerTop = powerRankings[0];

  const weekSalt = (state.seasonYear || 2026) * 17 + (state.week || 1) * 13;

  // 1. Hottest Win Streak (prefer teams strictly >= .500 with longest win streak)
  const winningEntries = powerRankings.filter((e) => e.wins >= e.losses);
  const hottestPool = winningEntries.length > 0 ? winningEntries : powerRankings;
  const hottestSorted = [...hottestPool].sort(
    (a, b) =>
      (b.team.streak || 0) - (a.team.streak || 0) ||
      b.winPct - a.winPct ||
      b.ptDiff - a.ptDiff ||
      b.score - a.score
  );
  const hottestStreak =
    hottestSorted.find((e) => e.team.id !== powerTop.team.id) || hottestSorted[0];

  // 2. Worst Losing Skid (strictly dynamic based on actual losses/streak/ptDiff — NEVER pinned to Chicago!)
  const losingEntries = powerRankings.filter((e) => e.losses > e.wins);
  const skidPool = losingEntries.length > 0 ? losingEntries : [...powerRankings].reverse();
  const skidSorted = [...skidPool].sort(
    (a, b) =>
      (a.team.streak || 0) - (b.team.streak || 0) ||
      a.winPct - b.winPct ||
      a.ptDiff - b.ptDiff ||
      a.score - b.score
  );
  const worstSkid =
    skidSorted[weekSalt % Math.min(3, Math.max(1, skidSorted.length))] || skidSorted[0];

  // 3. Biggest Week-over-Week Upset from the most recent played week
  const sched = state.schedule || [];
  let latestPlayedWeek = -1;
  for (let w = sched.length - 1; w >= 0; w--) {
    if ((sched[w] || []).some((g) => g.played)) {
      latestPlayedWeek = w;
      break;
    }
  }
  let biggestUpset: LiveLeagueStorylines['biggestUpset'] = {
    winner: hottestStreak.team,
    loser: worstSkid.team,
    winnerScore: 27,
    loserScore: 20,
    ovrUpsetGap: 0,
    week: Math.max(1, (state.week || 1) - 1),
    hasActualGame: false,
  };
  if (latestPlayedWeek >= 0) {
    let bestUpsetScore = -999;
    for (const g of sched[latestPlayedWeek] || []) {
      if (!g.played || g.homeScore === g.awayScore) continue;
      const homeE = ownerMap.get(g.homeId);
      const awayE = ownerMap.get(g.awayId);
      if (!homeE || !awayE) continue;
      const homeWon = g.homeScore > g.awayScore;
      const winner = homeWon ? homeE.team : awayE.team;
      const loser = homeWon ? awayE.team : homeE.team;
      const wScore = homeWon ? g.homeScore : g.awayScore;
      const lScore = homeWon ? g.awayScore : g.homeScore;
      const ovrGap = (loser.ovr || 78) - (winner.ovr || 78);
      const rankGap = (ownerMap.get(winner.id)?.rank || 16) - (ownerMap.get(loser.id)?.rank || 16);
      const upsetScore = ovrGap * 2.2 + rankGap * 0.7 + (wScore - lScore) * 0.25;
      if (upsetScore > bestUpsetScore) {
        bestUpsetScore = upsetScore;
        biggestUpset = {
          winner,
          loser,
          winnerScore: wScore,
          loserScore: lScore,
          ovrUpsetGap: ovrGap,
          week: g.week || latestPlayedWeek + 1,
          hasActualGame: true,
        };
      }
    }
  }

  // 4. Top Individual Stat Performer across all 32 teams (from live latest-week box scores, with OVR fallback)
  let topPerfTeam = powerTop.team;
  let topPerfPlayer: Player | null = null;
  let topPerfScore = -1;
  let topPerfBlurb = 'elite all-around efficiency';

  if (latestPlayedWeek >= 0) {
    for (const g of sched[latestPlayedWeek] || []) {
      if (!g.played || !g.boxScore) continue;
      const sides: Array<{
        teamId: string;
        score: number;
        passYds: number;
        rushYds: number;
        leaders: Array<{ unit: string; name: string; line: string }>;
      }> = [
        {
          teamId: g.homeId,
          score: g.homeScore,
          passYds: g.boxScore.teamStats?.homePassYds || 0,
          rushYds: g.boxScore.teamStats?.homeRushYds || 0,
          leaders: g.boxScore.homeLeaders || [],
        },
        {
          teamId: g.awayId,
          score: g.awayScore,
          passYds: g.boxScore.teamStats?.awayPassYds || 0,
          rushYds: g.boxScore.teamStats?.awayRushYds || 0,
          leaders: g.boxScore.awayLeaders || [],
        },
      ];
      for (const side of sides) {
        const teamEntry = ownerMap.get(side.teamId);
        if (!teamEntry) continue;
        const roster = getRosterForTeam(state, teamEntry.team);
        const sideBoost = side.score * 1.4 + side.passYds * 0.25 + side.rushYds * 0.3;
        for (const ldr of side.leaders) {
          const matchedPlayer =
            roster.find((p) => p.name === ldr.name) ||
            roster.find((p) =>
              ldr.unit === 'PASS'
                ? p.pos === 'QB'
                : ldr.unit === 'RUSH'
                  ? p.pos === 'RB'
                  : ldr.unit === 'REC'
                    ? p.pos === 'WR' || p.pos === 'TE'
                    : p.unit === 'DEF'
            ) ||
            roster[0] ||
            null;
          const ydsMatch = ldr.line.match(/(\d+)\s*yds/i);
          const tdMatch = ldr.line.match(/(\d+)\s*TD/i);
          const ydsVal = ydsMatch ? parseInt(ydsMatch[1], 10) : 0;
          const tdVal = tdMatch ? parseInt(tdMatch[1], 10) : 0;
          const perfScore =
            sideBoost * 0.35 +
            ydsVal * (ldr.unit === 'PASS' ? 0.35 : 0.72) +
            tdVal * 32 +
            (matchedPlayer?.ovr || 80) * 0.6;
          if (perfScore > topPerfScore && matchedPlayer) {
            topPerfScore = perfScore;
            topPerfTeam = teamEntry.team;
            topPerfPlayer = matchedPlayer;
            topPerfBlurb = ldr.line || `${matchedPlayer.ovr} OVR impact`;
          }
        }
      }
    }
  }

  if (!topPerfPlayer) {
    // Pre-Week 1 or no box scores yet: pick highest-OVR star across top-tier teams rotated cleanly by week
    for (const entry of powerRankings) {
      const roster = getRosterForTeam(state, entry.team);
      for (const p of roster) {
        const posBonus = p.pos === 'QB' ? 6 : p.pos === 'WR' || p.pos === 'RB' || p.pos === 'DL' ? 3 : 0;
        const perfScore = (p.ovr || 75) + posBonus + entry.ptDiff * 0.15;
        if (perfScore > topPerfScore) {
          topPerfScore = perfScore;
          topPerfTeam = entry.team;
          topPerfPlayer = p;
          topPerfBlurb = `${p.ovr} OVR impact`;
        }
      }
    }
  }

  // 5. Tightest Division Race across all 8 divisions (NEVER pinned to Seattle/SF!)
  const byDiv = new Map<string, PowerPulseEntry[]>();
  for (const e of powerRankings) {
    const divKey = e.team.div || 'NFU';
    if (!byDiv.has(divKey)) byDiv.set(divKey, []);
    byDiv.get(divKey)!.push(e);
  }
  const divRaces: LiveLeagueStorylines['tightestDivision'][] = [];
  for (const [divName, clubs] of byDiv.entries()) {
    if (clubs.length < 2) continue;
    const sorted = [...clubs].sort(
      (a, b) => b.wins - a.wins || a.losses - b.losses || b.ptDiff - a.ptDiff || b.score - a.score
    );
    const leader = sorted[0];
    const challenger = sorted[1];
    const gb = Math.max(0, (leader.wins - challenger.wins + (challenger.losses - leader.losses)) / 2);
    divRaces.push({ divName, leader, challenger, gamesBack: gb });
  }
  divRaces.sort(
    (a, b) =>
      a.gamesBack - b.gamesBack ||
      (b.leader.score + b.challenger.score) - (a.leader.score + a.challenger.score)
  );
  // Rotate smoothly among top 3 tightest divisions by week so every week feels fresh
  const tightestDivision =
    divRaces[weekSalt % Math.min(3, Math.max(1, divRaces.length))] || divRaces[0];

  // 6. Active Trade & Cap Storyline (Buyer vs Seller)
  const buyerCandidates = powerRankings.filter(
    (e) =>
      e.wins >= e.losses &&
      (e.team.franchiseStatusPosture === 'ALL_IN_BUYER' || e.rank <= 10)
  );
  const sellerCandidates = [...powerRankings]
    .reverse()
    .filter(
      (e) =>
        e.losses > e.wins ||
        e.team.franchiseStatusPosture === 'YOUTH_EVALUATION' ||
        e.team.franchiseStatusPosture === 'PANIC_HOT_SEAT'
    );
  const buyer =
    buyerCandidates[weekSalt % Math.min(4, Math.max(1, buyerCandidates.length))] || powerTop;
  const seller =
    sellerCandidates.find((s) => s.team.id !== buyer.team.id) || worstSkid;
  const sellerRoster = getRosterForTeam(state, seller.team);
  const tradeTargetPlayer =
    sellerRoster.find((p) => p.onTradeBlock) ||
    [...sellerRoster]
      .filter((p) => (p.yearsLeft || 1) <= 2 && p.pos !== 'K' && p.pos !== 'P')
      .sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0] ||
    [...sellerRoster].sort((a, b) => (b.ovr || 0) - (a.ovr || 0))[0] ||
    null;

  return {
    powerRankings,
    powerTop,
    hottestStreak,
    worstSkid,
    biggestUpset,
    topStatPerformer: {
      team: topPerfTeam,
      player: topPerfPlayer,
      statBlurb: topPerfBlurb,
    },
    tightestDivision,
    tradeCapPair: {
      buyer,
      seller,
      targetPlayer: tradeTargetPlayer,
    },
  };
}

export interface NewsTemplateContext {
  team: FranchiseOwner;
  recLabel: string;
  rivalTeam: FranchiseOwner;
  rivalRecLabel: string;
  starName: string;
  starPos: string;
  starOvr: number;
  statBlurb: string;
  hcName: string;
  gmName: string;
  stationOrPaper: string;
  hostOrWriter: string;
  stageLabel: string;
  week: number;
  seasonYear: number;
  olRank: number;
  powerRank: number;
  ptDiff: number;
  marginAbs: number;
  capSpaceM: number;
  fanPulse: number;
  scoreSummary?: string;
}

export interface RenderedNewsTemplate {
  templateId: string;
  badgeTag: string;
  headline: string;
  subhead: string;
  summary: string;
  fullParagraphs: string[];
  tickerLine: string;
}

type TemplateBuilder = (ctx: NewsTemplateContext) => Omit<RenderedNewsTemplate, 'templateId'>;

interface RegisteredTemplate {
  id: string;
  build: TemplateBuilder;
}

const ptDiffFmt = (d: number) => `${d >= 0 ? '+' : ''}${d}`;

// ============================================================================
// 1. NEWSPAPERS (BEAT_PAPER) — 6 CATEGORIES × 6 TEMPLATES = 36 TEMPLATES
// ============================================================================
const NEWSPAPER_TEMPLATES: Record<NewsSituationalCategory, RegisteredTemplate[]> = {
  CONTENDER_HOT_STREAK: [
    {
      id: 'np_contender_0',
      build: (c) => ({
        badgeTag: 'HOT STREAK',
        headline: `${c.team.city} ${c.team.name} (${c.recLabel}) Rolling Behind ${c.starName} — True ${c.team.div} Force`,
        subhead: `Ranked #${c.powerRank} in Power Pulse (${ptDiffFmt(c.ptDiff)} pt diff), ${c.team.city} brings real momentum into ${c.rivalTeam.city}.`,
        summary: `Riding a ${c.recLabel} mark, ${c.team.city}'s locker room is locked in as ${c.starName} and HC ${c.hcName} stack quality wins.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Inside ${c.team.name} headquarters during ${c.stageLabel}, confidence is backed by results. At ${c.recLabel} with a ${ptDiffFmt(c.ptDiff)} scoring margin, ${c.team.city} is playing winning football in all three phases.`,
          `HC ${c.hcName} and GM ${c.gmName} have built a cohesive identity around ${c.starPos} ${c.starName} (${c.starOvr} OVR) and a #${c.olRank}-graded offensive line.`,
          `Next up is a measuring-stick test against ${c.rivalTeam.city} ${c.rivalTeam.name} (${c.rivalRecLabel}) with ${c.team.div} positioning on the line.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} ${c.team.name} (${c.recLabel}) surge behind ${c.starName} & HC ${c.hcName}!`,
      }),
    },
    {
      id: 'np_contender_1',
      build: (c) => ({
        badgeTag: 'CONTENDER WATCH',
        headline: `Momentum Builds in ${c.team.city} (${c.recLabel}): HC ${c.hcName}'s Squad Firing on All Cylinders`,
        subhead: `${c.starPos} ${c.starName} (${c.statBlurb}) sets the weekly standard for #${c.powerRank} ${c.team.city}.`,
        summary: `Execution in the red zone and clean situational defense have propelled ${c.team.city} (${c.recLabel}) near the top of the ${c.team.conf}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Weekly film study confirms what the standings already shout: the ${c.team.city} ${c.team.name} (${c.recLabel}) are separating from the middle of the pack.`,
          `Behind ${c.starPos} ${c.starName}'s poised production (${c.statBlurb}) and sharp mid-game adjustments from HC ${c.hcName}, ${c.team.city} owns a ${ptDiffFmt(c.ptDiff)} point differential through ${c.stageLabel}.`,
          `Rival scouts preparing for ${c.team.city} say neutralizing their trench physicality is now the toughest assignment in the ${c.team.div}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) firing on all cylinders behind HC ${c.hcName}!`,
      }),
    },
    {
      id: 'np_contender_2',
      build: (c) => ({
        badgeTag: 'TRENCH REPORT',
        headline: `Inside ${c.team.city}'s Surge (${c.recLabel}): How ${c.starName} & #${c.olRank} Trenches Set the Tone`,
        subhead: `Physical line play and balanced play-calling fuel ${c.team.name}'s ${c.recLabel} campaign.`,
        summary: `Opposing fronts have struggled to slow ${c.team.city}'s tempo as ${c.starName} thrives behind clean pockets and crisp run lanes.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Championships are forged up front, and the ${c.team.city} ${c.team.name} (${c.recLabel}) are living that mantra during ${c.stageLabel}.`,
          `GM ${c.gmName}'s investment in both lines of scrimmage has unlocked ${c.starPos} ${c.starName} (${c.starOvr} OVR), helping ${c.team.city} climb to #${c.powerRank} in the 32-team Power Pulse.`,
          `With ${c.rivalTeam.city} (${c.rivalRecLabel}) next on the slate, ${c.team.city} has a chance to tighten its grip on the ${c.team.div}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: #${c.olRank} trenches & ${c.starName} power ${c.team.city} (${c.recLabel}) surge!`,
      }),
    },
    {
      id: 'np_contender_3',
      build: (c) => ({
        badgeTag: 'PLAYOFF PACE',
        headline: `${c.team.city} (${c.recLabel}) Keeps Stacking Wins as ${c.team.name} Climb Power Rankings`,
        subhead: `Owner ${c.team.ownerName}'s roster blueprint is paying off with a ${ptDiffFmt(c.ptDiff)} differential.`,
        summary: `From opening script to two-minute drill, ${c.team.city} (${c.recLabel}) looks composed, disciplined, and built for January.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Winning consistently in the 32-team NFU requires weekly discipline, and ${c.team.city} (${c.recLabel}) is passing every test.`,
          `Veterans credit HC ${c.hcName}'s preparation and ${c.starPos} ${c.starName}'s clutch late-down execution for keeping the locker room steady during ${c.stageLabel}.`,
          `As the schedule turns toward ${c.rivalTeam.city}, ${c.team.city} fans can legitimately talk home-field advantage.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) climbs to #${c.powerRank} in NFU Power Pulse!`,
      }),
    },
    {
      id: 'np_contender_4',
      build: (c) => ({
        badgeTag: 'LOCKER ROOM PULSE',
        headline: `Championship Standard Taking Root in ${c.team.city} (${c.recLabel}) Behind HC ${c.hcName}`,
        subhead: `Clean turnovers, sharp coaching, and ${c.starName}'s leadership fuel a high-floor run.`,
        summary: `${c.team.city} (${c.recLabel}) has turned close quarters into decisive wins, cementing its spot among the ${c.team.conf}'s elite.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Walk through the ${c.team.name} locker room after practice and there is zero complacency despite a strong ${c.recLabel} start.`,
          `Captains point to ${c.starPos} ${c.starName} and GM ${c.gmName}'s depth acquisitions as the difference in fourth-quarter closing speed.`,
          `Every club in the ${c.team.div} is now measuring its ceiling against ${c.team.city}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Championship standard drives ${c.team.city} (${c.recLabel}) in ${c.team.div}!`,
      }),
    },
    {
      id: 'np_contender_5',
      build: (c) => ({
        badgeTag: 'CONFERENCE ELITE',
        headline: `No Fluke: ${c.team.city} ${c.team.name} (${c.recLabel}) Prove Staying Power Ahead of ${c.rivalTeam.city}`,
        subhead: `${c.team.city} ranks #${c.powerRank} overall with ${c.team.off} OFF and ${c.team.def} DEF balance.`,
        summary: `Skeptics are running out of arguments as ${c.team.city} (${c.recLabel}) pairs explosive offense with stingy late-game defense.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Early doubters questioned whether the ${c.team.city} ${c.team.name} could sustain their pace, yet at ${c.recLabel} they sit #${c.powerRank} in the NFU Power Pulse.`,
          `HC ${c.hcName} has maximized ${c.starPos} ${c.starName} (${c.statBlurb}) while keeping penalty and turnover mistakes to a minimum.`,
          `A strong showing against ${c.rivalTeam.city} (${c.rivalRecLabel}) would announce ${c.team.city} as a legitimate conference favorite.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) prove staying power as #${c.powerRank} club!`,
      }),
    },
  ],

  UPSET_BREAKOUT: [
    {
      id: 'np_upset_0',
      build: (c) => ({
        badgeTag: 'UPSET VICTORY',
        headline: `Statement Upset! ${c.team.city} ${c.team.name} (${c.recLabel}) Stun ${c.rivalTeam.city} Behind ${c.starName}`,
        subhead: `${c.scoreSummary || `${c.team.city} topples ${c.rivalTeam.city}`} — a signature victory that shakes up the ${c.team.conf}.`,
        summary: `Fresh off knocking off ${c.rivalTeam.city}, ${c.team.city} (${c.recLabel}) turned heads across the league with fearless trench play and poise from ${c.starName}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Nobody outside ${c.team.city}'s facility gave the ${c.team.name} much of a shot, yet HC ${c.hcName}'s crew walked off with one of ${c.stageLabel}'s loudest upsets.`,
          `${c.starPos} ${c.starName} delivered in every high-leverage third-down window while the defensive front frustrated ${c.rivalTeam.city} from kickoff to the final whistle.`,
          `At ${c.recLabel}, the rest of the ${c.team.div} can no longer pencil ${c.team.city} in as an easy afternoon.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Statement upset! ${c.team.city} (${c.recLabel}) stun ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'np_upset_1',
      build: (c) => ({
        badgeTag: 'BREAKOUT ALERT',
        headline: `Belief Soars in ${c.team.city}: HC ${c.hcName}'s Gameplan Powers Signature Win Over ${c.rivalTeam.city}`,
        subhead: `Underdog ${c.team.name} (${c.recLabel}) out-executed favored ${c.rivalTeam.city} (${c.rivalRecLabel}) in key moments.`,
        summary: `Bold fourth-down aggression and disguised coverages gave ${c.team.city} (${c.recLabel}) a defining victory that energizes the entire city.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Sometimes one afternoon resets a season's trajectory. By out-executing ${c.rivalTeam.city} ${c.rivalTeam.name}, ${c.team.city} (${c.recLabel}) proved its scheme travels against heavyweight talent.`,
          `GM ${c.gmName}'s young depth stepped up beside ${c.starPos} ${c.starName}, turning pressure snaps into chain-moving explosives.`,
          `The challenge now is stacking that intensity week over week.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: HC ${c.hcName}'s gameplan fuels ${c.team.city} (${c.recLabel}) upset!`,
      }),
    },
    {
      id: 'np_upset_2',
      build: (c) => ({
        badgeTag: 'SHOCKER',
        headline: `Nobody Saw It Coming: ${c.starName} Leads ${c.team.city} (${c.recLabel}) Past Favored ${c.rivalTeam.city}`,
        subhead: `${c.team.city} flips the script in ${c.stageLabel} with relentless physicality.`,
        summary: `Backed into an underdog corner, ${c.team.city} (${c.recLabel}) leaned on ${c.starName} and timely takeaways to steal a marquee win.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Oddsmakers favored ${c.rivalTeam.city}, but ${c.starPos} ${c.starName} and the ${c.team.city} ${c.team.name} shredded the pregame projections.`,
          `Every time ${c.rivalTeam.city} threatened to rally, HC ${c.hcName}'s defense answered with a drive-killing stop.`,
          `Suddenly ${c.team.city} (${c.recLabel}) is one of the league's most intriguing storylines.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.starName} sparks ${c.team.city} (${c.recLabel}) past ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'np_upset_3',
      build: (c) => ({
        badgeTag: 'SURGING CLUB',
        headline: `Locker Room Roars in ${c.team.city} After Grit-Filled Victory Over ${c.rivalTeam.city} (${c.recLabel})`,
        subhead: `Players credit HC ${c.hcName}'s week of preparation for springing the surprise.`,
        summary: `${c.team.city} (${c.recLabel}) refused to blink in the fourth quarter, riding ${c.starName} to an upset that shifts ${c.team.div} momentum.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — The post-game roar inside ${c.team.city}'s locker room said everything about how much defeating ${c.rivalTeam.city} meant to this roster.`,
          `With ${c.starPos} ${c.starName} setting the emotional tone and GM ${c.gmName}'s acquisitions flashing, ${c.team.city} now stands at ${c.recLabel}.`,
          `Opponents will bring their best punch next Sunday—nobody is overlooking ${c.team.city} anymore.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) celebrates statement win over ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'np_upset_4',
      build: (c) => ({
        badgeTag: 'DARK HORSE',
        headline: `Dark-Horse Alert: ${c.team.city} ${c.team.name} (${c.recLabel}) Crash the ${c.team.conf} Conversation`,
        subhead: `After clipping ${c.rivalTeam.city}, scouts re-evaluate ${c.team.city}'s upside.`,
        summary: `Fast, fearless, and well-coached, ${c.team.city} (${c.recLabel}) just delivered notice to every contender on its remaining schedule.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — What started as quiet optimism in camp now looks like a genuine breakout. At ${c.recLabel}, ${c.team.city} just proved it can trade punches with ${c.rivalTeam.city}.`,
          `${c.starPos} ${c.starName} (${c.statBlurb}) continues to elevate the entire depth chart under HC ${c.hcName}.`,
          `Keep a close eye on ${c.team.city} as the ${c.team.div} standings tighten.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Dark-horse ${c.team.city} (${c.recLabel}) crashes ${c.team.conf} race!`,
      }),
    },
    {
      id: 'np_upset_5',
      build: (c) => ({
        badgeTag: 'STATEMENT WIN',
        headline: `Trench Ambush: How ${c.team.city} (${c.recLabel}) Flipped the Script Against ${c.rivalTeam.city}`,
        subhead: `Physical defense and timely strikes by ${c.starName} delivered a signature upset.`,
        summary: `${c.team.city} (${c.recLabel}) won the line of scrimmage and stole momentum from ${c.rivalTeam.city}, giving fans in ${c.team.city} a Sunday to remember.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Film from ${c.stageLabel} shows why ${c.team.city} (${c.recLabel}) stunned ${c.rivalTeam.city}: relentless trench leverage and zero fear on money downs.`,
          `HC ${c.hcName} dialed up timely blitzes while ${c.starPos} ${c.starName} capitalized on short fields.`,
          `Owner ${c.team.ownerName}'s patience is beginning to pay visible dividends.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Trench ambush powers ${c.team.city} (${c.recLabel}) past ${c.rivalTeam.city}!`,
      }),
    },
  ],

  LOSING_SKID_HOT_SEAT: [
    {
      id: 'np_skid_0',
      build: (c) => ({
        badgeTag: 'HOT SEAT WATCH',
        headline: `Hot-Seat Heat in ${c.team.city}: ${c.team.name} (${c.recLabel}) Searching for Answers Under HC ${c.hcName}`,
        subhead: `Sitting #${c.powerRank} in Power Pulse (${ptDiffFmt(c.ptDiff)} diff), urgency is rising inside the building.`,
        summary: `At ${c.recLabel} in the ${c.team.div}, beat writers in ${c.team.city} are pressing HC ${c.hcName} and GM ${c.gmName} on execution and whether changes are coming.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — There is no sugarcoating a ${c.recLabel} start in the ${c.team.div}. Following another frustrating outing, tough questions are aimed squarely at HC ${c.hcName} and GM ${c.gmName}.`,
          `Despite talent like ${c.starPos} ${c.starName} (${c.starOvr} OVR), ${c.team.city} sits at a ${ptDiffFmt(c.ptDiff)} scoring differential and cannot afford another sluggish week against ${c.rivalTeam.city}.`,
          `Owner ${c.team.ownerName} expects visible accountability fast.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Hot-seat heat builds in ${c.team.city} (${c.recLabel}) under HC ${c.hcName}!`,
      }),
    },
    {
      id: 'np_skid_1',
      build: (c) => ({
        badgeTag: 'ACCOUNTABILITY',
        headline: `Slide Deepens for ${c.team.city} (${c.recLabel}): Accountability Demands Hit GM ${c.gmName} & Locker Room`,
        subhead: `Stalled drives and defensive breakdowns leave ${c.team.name} searching for a spark.`,
        summary: `With ${c.team.city} stuck at ${c.recLabel}, veterans admit practice intensity and fourth-quarter discipline must spike immediately.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Frustration is boiling over around ${c.team.city}'s practice complex as the ${c.team.name} try to dig out of a ${c.recLabel} hole during ${c.stageLabel}.`,
          `Turnovers and missed third-down assignments have sabotaged ${c.starPos} ${c.starName}'s efforts, leaving ${c.team.city} ranked #${c.powerRank} in the 32-team Power Pulse.`,
          `GM ${c.gmName} and HC ${c.hcName} know a clean performance against ${c.rivalTeam.city} is mandatory to quiet outside noise.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Accountability demands mount in ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_skid_2',
      build: (c) => ({
        badgeTag: 'CRISIS WATCH',
        headline: `Crisis Watch in ${c.team.city}: Can ${c.starName} & HC ${c.hcName} Halt ${c.team.name}'s ${c.recLabel} Skid?`,
        subhead: `Sub-.500 reality forces honest self-scouting across ${c.team.city}'s roster.`,
        summary: `At ${c.recLabel} (${ptDiffFmt(c.ptDiff)} pt diff), ${c.team.city} faces a pivotal fork in its ${c.seasonYear} season.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — The margin for error has evaporated for the ${c.team.city} ${c.team.name} (${c.recLabel}).`,
          `HC ${c.hcName} spent Monday reviewing situational busts, while ${c.starPos} ${c.starName} called for tighter locker-room focus ahead of ${c.rivalTeam.city}.`,
          `If the slide continues, Owner ${c.team.ownerName} and GM ${c.gmName} may have to re-evaluate the entire seasonal plan.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Crisis watch in ${c.team.city} as ${c.team.name} (${c.recLabel}) try to halt skid!`,
      }),
    },
    {
      id: 'np_skid_3',
      build: (c) => ({
        badgeTag: 'PRESSURE MOUNTING',
        headline: `Patience Wears Thin in ${c.team.city} (${c.recLabel}) as Tough Stretch Tests ${c.team.name} Leadership`,
        subhead: `Fan Pulse slips while ${c.team.city} falls further behind the ${c.team.div} pace.`,
        summary: `Supporters in ${c.team.city} are demanding answers after a sluggish ${c.recLabel} stretch exposed depth and play-calling cracks.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Empty seats late in games tell their own story: ${c.team.city} fans are growing restless with a ${c.recLabel} record.`,
          `Coach ${c.hcName} insisted the scheme is sound, yet ${c.team.city}'s ${ptDiffFmt(c.ptDiff)} scoring margin tells a starker truth.`,
          `All eyes turn to ${c.starPos} ${c.starName} and the coaching staff to show real fight against ${c.rivalTeam.city}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Patience wears thin in ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_skid_4',
      build: (c) => ({
        badgeTag: 'POST-LOSS PULSE',
        headline: `Hard Truths in ${c.team.city}: ${c.team.name} (${c.recLabel}) Dissect Costly Mistakes Before ${c.rivalTeam.city}`,
        subhead: `Red-zone stalls and penalty flags haunt ${c.team.city} through ${c.stageLabel}.`,
        summary: `After slipping to ${c.recLabel}, ${c.team.city} is simplifying its weekly script and leaning on captains to steady the locker room.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Honest film sessions are the only way out of a ${c.recLabel} rut, and HC ${c.hcName} didn't pull punches Monday morning.`,
          `With ${c.team.city} sitting #${c.powerRank} in Power Pulse, GM ${c.gmName} is evaluating depth-chart tweaks to spark energy around ${c.starPos} ${c.starName}.`,
          `Beating ${c.rivalTeam.city} won't fix everything overnight, but it would stop the bleeding.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) confronts hard truths ahead of ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'np_skid_5',
      build: (c) => ({
        badgeTag: 'CROSSROADS',
        headline: `Season on the Brink? ${c.team.city} ${c.team.name} (${c.recLabel}) Face Must-Win Week vs. ${c.rivalTeam.city}`,
        subhead: `Owner ${c.team.ownerName} monitors closely as ${c.team.city} struggles to find consistency.`,
        summary: `Another loss would bury ${c.team.city} (${c.recLabel}) in the ${c.team.div}, putting intense focus on HC ${c.hcName}'s adjustments.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Nobody inside ${c.team.city} wants to say "must-win" out loud, yet at ${c.recLabel} the standings math leaves little room to maneuver.`,
          `${c.starPos} ${c.starName} and the veteran core know a sharp turnaround is needed immediately to salvage ${c.seasonYear} hopes.`,
          `Sunday's clash with ${c.rivalTeam.city} could decide whether ${c.team.city} fights back or pivots toward the future.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) faces pivotal must-win test vs. ${c.rivalTeam.city}!`,
      }),
    },
  ],

  STAR_PERFORMANCE: [
    {
      id: 'np_star_0',
      build: (c) => ({
        badgeTag: 'STAR SPOTLIGHT',
        headline: `Unstoppable: ${c.starPos} ${c.starName} (${c.statBlurb}) Carrying ${c.team.city} ${c.team.name} (${c.recLabel})`,
        subhead: `Opposing coordinators are double-teaming ${c.starName}—and still can't slow him down.`,
        summary: `With ${c.statBlurb}, ${c.starPos} ${c.starName} is putting together an All-Pro caliber stretch for ${c.team.city} (${c.recLabel}).`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Every week brings a fresh highlight reel from ${c.starPos} ${c.starName} (${c.starOvr} OVR), whose ${c.statBlurb} has energized ${c.team.city} (${c.recLabel}).`,
          `HC ${c.hcName} continues to scheme creative alignments to keep ${c.starName} in favorable matchups during ${c.stageLabel}.`,
          `If this pace holds, ${c.starName} will be squarely on the postseason awards ballot.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.starPos} ${c.starName} (${c.statBlurb}) lights up ${c.team.city}!`,
      }),
    },
    {
      id: 'np_star_1',
      build: (c) => ({
        badgeTag: 'MVP BUZZ',
        headline: `Awards Buzz Grows Around ${c.team.city} ${c.starPos} ${c.starName} After Torrid Stretch (${c.recLabel})`,
        subhead: `${c.starName} (${c.statBlurb}) gives ${c.team.name} a true game-breaker every Sunday.`,
        summary: `League scouts say ${c.starPos} ${c.starName}'s weekly production (${c.statBlurb}) is forcing defensive gameplans to tilt his way.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — You don't need advanced telemetry to see who drives ${c.team.city} (${c.recLabel}): ${c.starPos} ${c.starName} is playing at a dominant level (${c.statBlurb}).`,
          `GM ${c.gmName}'s decision to build around ${c.starName} looks smarter every Sunday.`,
          `${c.rivalTeam.city}'s staff will spend all week trying to draw up a containment answer.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Awards buzz builds for ${c.team.city} ${c.starPos} ${c.starName}!`,
      }),
    },
    {
      id: 'np_star_2',
      build: (c) => ({
        badgeTag: 'FILM STUDY',
        headline: `Tape Breakdown: How ${c.starName} (${c.statBlurb}) Keeps Shredding ${c.team.div} Gameplans`,
        subhead: `Sharp leverage, speed, and poise define ${c.team.city}'s franchise centerpiece.`,
        summary: `All-22 tape from ${c.stageLabel} shows ${c.starPos} ${c.starName} winning one-on-one snaps at an elite clip for ${c.team.city} (${c.recLabel}).`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Put on the coach's tape of ${c.team.city} (${c.recLabel}) and ${c.starPos} ${c.starName} jumps off the screen immediately (${c.statBlurb}).`,
          `Teammates rave about his preparation habits and calm command when the game tightens late.`,
          `Keeping ${c.starName} fresh and supported remains HC ${c.hcName}'s top priority.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Film study spotlights ${c.team.city} star ${c.starName}!`,
      }),
    },
    {
      id: 'np_star_3',
      build: (c) => ({
        badgeTag: 'FRANCHISE ICON',
        headline: `${c.starName} Sets the Bar in ${c.team.city} (${c.recLabel}) With Statement Numbers`,
        subhead: `${c.starPos} ${c.starName} (${c.statBlurb}) headlines ${c.team.name}'s push through ${c.stageLabel}.`,
        summary: `Few players in the NFU tilt a field like ${c.starName}, whose ${c.statBlurb} has ${c.team.city} buzzing.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Fans pack ${c.team.city} on Sundays to watch game-wreckers, and ${c.starPos} ${c.starName} (${c.statBlurb}) is delivering.`,
          `Coaches credit ${c.starName} for elevating every teammate sharing the huddle with him.`,
          `${c.rivalTeam.city} knows slowing ${c.starName} is Job #1 this week.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.starName} (${c.statBlurb}) headlines ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_star_4',
      build: (c) => ({
        badgeTag: 'ALL-PRO TRACK',
        headline: `All-Pro Trajectory: ${c.team.city}'s ${c.starName} Dominating Weekly Matchups (${c.recLabel})`,
        subhead: `Posting ${c.statBlurb}, ${c.starName} ranks among the league's most productive playmakers.`,
        summary: `${c.team.city} (${c.recLabel}) is getting premier star value from ${c.starPos} ${c.starName} as the season hits stride.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Every contender needs a closer, and ${c.starPos} ${c.starName} (${c.statBlurb}) has embraced that spotlight for ${c.team.city}.`,
          `Opposing scouts note his consistency across all four quarters during ${c.stageLabel}.`,
          `Owner ${c.team.ownerName} and GM ${c.gmName} have a true cornerstone to market.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.starName} on All-Pro track for ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_star_5',
      build: (c) => ({
        badgeTag: 'PLAYER TO WATCH',
        headline: `Matchup Nightmare: ${c.rivalTeam.city} Braces for Red-Hot ${c.team.city} ${c.starPos} ${c.starName}`,
        subhead: `${c.starName} enters ${c.stageLabel} rolling with ${c.statBlurb}.`,
        summary: `Fresh off another standout effort, ${c.starPos} ${c.starName} is the focal point of ${c.team.city}'s (${c.recLabel}) weekly gameplan.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Ask around the ${c.team.div} who keeps coordinators awake on Thursday night, and ${c.starPos} ${c.starName}'s name comes up first.`,
          `With ${c.statBlurb} already logged, ${c.team.city} (${c.recLabel}) is feeding its top playmaker at every opportunity.`,
          `Expect heavy crowd noise whenever ${c.starName} touches the spotlight against ${c.rivalTeam.city}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.rivalTeam.city} braces for red-hot ${c.starName} (${c.team.abbr})!`,
      }),
    },
  ],

  TRADE_CAP_RUMOR: [
    {
      id: 'np_trade_0',
      build: (c) => ({
        badgeTag: 'FRONT OFFICE',
        headline: `Cap & Roster Chess in ${c.team.city} (${c.recLabel}): GM ${c.gmName} Weighing Bold Moves`,
        subhead: `With $${c.capSpaceM.toFixed(1)}M in cap flexibility, ${c.team.city} is fielding league-wide calls.`,
        summary: `Sources around ${c.team.city} say GM ${c.gmName} is quietly scouting trade-block reinforcements while balancing long-term cap health.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Front-office phone lines are heating up during ${c.stageLabel}, and ${c.team.city} (${c.recLabel}) has options on the table.`,
          `With $${c.capSpaceM.toFixed(1)}M in cap flexibility and ${c.starPos} ${c.starName} anchoring the core, GM ${c.gmName} must decide whether to buy depth or stockpile future picks.`,
          `Rival executives say ${c.team.city} will be one of the clubs to watch before the deadline.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: GM ${c.gmName} weighs cap & trade options in ${c.team.city}!`,
      }),
    },
    {
      id: 'np_trade_1',
      build: (c) => ({
        badgeTag: 'TRADE WIRE',
        headline: `Trade-Block Rumblings Surround ${c.team.city} (${c.recLabel}) as Rival GMs Circle`,
        subhead: `Front offices are checking availability across ${c.team.name}'s depth chart.`,
        summary: `League personnel directors confirm exploratory calls involving ${c.team.city} (${c.recLabel}) as teams calibrate buyer-vs-seller posture.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Parity across the NFU means almost every GM is active on the trade wire during ${c.stageLabel}.`,
          `In ${c.team.city} (${c.recLabel}), GM ${c.gmName} and Owner ${c.team.ownerName} are weighing roster value against future draft capital.`,
          `Any move involving veteran starters would immediately ripple across the ${c.team.div}.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Trade-block buzz swirls around ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_trade_2',
      build: (c) => ({
        badgeTag: 'CAP LEDGER',
        headline: `Salary-Cap Strategy Under Microscope in ${c.team.city} (${c.recLabel}) Ahead of Stretch Run`,
        subhead: `Managing $${c.capSpaceM.toFixed(1)}M in space while keeping ${c.starName}'s window open.`,
        summary: `Cap strategists praise ${c.team.city}'s discipline, though tough extension choices loom on the horizon for GM ${c.gmName}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Winning on Sunday starts with winning the salary-cap spreadsheet, and ${c.team.city} (${c.recLabel}) is navigating a delicate balance.`,
          `With $${c.capSpaceM.toFixed(1)}M on the books, GM ${c.gmName} is weighing short-term veteran help against preserving rollover flexibility.`,
          `How Owner ${c.team.ownerName} authorizes cash spending this month will shape the next two seasons.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Cap strategy takes center stage in ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'np_trade_3',
      build: (c) => ({
        badgeTag: 'DEADLINE WATCH',
        headline: `Buy, Hold, or Pivot? ${c.team.city} (${c.recLabel}) Faces Defining Front-Office Call`,
        subhead: `Rival GMs including ${c.rivalTeam.city} are tracking ${c.team.name}'s next step.`,
        summary: `Sitting at ${c.recLabel}, ${c.team.city}'s front office is evaluating whether one targeted addition can swing the ${c.team.div}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Every front office reaches a moment of truth during ${c.stageLabel}, and ${c.team.city} (${c.recLabel}) is right on schedule.`,
          `HC ${c.hcName} wants reinforcements along the trenches, while GM ${c.gmName} guards premium draft picks carefully.`,
          `Expect active back-channel talks across the conference all week.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) faces key buy-or-hold decision!`,
      }),
    },
    {
      id: 'np_trade_4',
      build: (c) => ({
        badgeTag: 'ROSTER WATCH',
        headline: `Quiet Phones? Not in ${c.team.city} as GM ${c.gmName} Audits Depth Chart (${c.recLabel})`,
        subhead: `Scouts are tracking potential depth upgrades around ${c.starPos} ${c.starName}.`,
        summary: `${c.team.city} (${c.recLabel}) has been active on the waiver and trade wires looking for high-motor rotational talent.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Even between Sundays, GM ${c.gmName}'s personnel department rarely sleeps in ${c.team.city}.`,
          `With ${c.team.name} at ${c.recLabel}, pro scouts are targeting affordable veterans who can stabilize special teams and third-down sub-packages.`,
          `Smart mid-season churn often separates January contenders from early exits.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: GM ${c.gmName} scouts mid-season upgrades in ${c.team.city}!`,
      }),
    },
    {
      id: 'np_trade_5',
      build: (c) => ({
        badgeTag: 'CONTRACT PULSE',
        headline: `Extension Talks & Cap Flexibility Loom Large Over ${c.team.city} (${c.recLabel})`,
        subhead: `Keeping core stars happy while staying cap-compliant tests ${c.team.name} leadership.`,
        summary: `Agents across the league are closely watching how ${c.team.city} (${c.recLabel}) handles upcoming veteran renewals and cap space ($${c.capSpaceM.toFixed(1)}M).`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Contract leverage never waits for the offseason in the NFU. Around ${c.team.city} (${c.recLabel}), representation for key veterans is already testing the waters.`,
          `GM ${c.gmName} and Owner ${c.team.ownerName} must keep locker-room morale strong without mortgaging future cap health.`,
          `Clear communication with ${c.starPos} ${c.starName} and the captains remains essential.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Cap & extension talks loom for ${c.team.city} (${c.recLabel})!`,
      }),
    },
  ],

  DIVISION_RIVALRY: [
    {
      id: 'np_div_0',
      build: (c) => ({
        badgeTag: 'PLAYOFF PUSH',
        headline: `${c.team.div} Race Heats Up as ${c.team.city} (${c.recLabel}) Prepares for Crucial Clash with ${c.rivalTeam.city}`,
        subhead: `Head-to-head tiebreakers loom large between ${c.team.abbr} (${c.recLabel}) and ${c.rivalTeam.abbr} (${c.rivalRecLabel}).`,
        summary: `With ${c.team.city} (${c.recLabel}) locked in a tight ${c.team.div} chase, GM ${c.gmName} and HC ${c.hcName} are leaning on ${c.starName} to separate from ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Nothing sharpens focus inside a locker room quite like a ${c.team.div} showdown with ${c.rivalTeam.city} ${c.rivalTeam.name} (${c.rivalRecLabel}).`,
          `At ${c.recLabel}, ${c.team.city} knows division wins count double in January seeding. HC ${c.hcName} has tailored protection schemes around #${c.olRank} O-Line play and ${c.starPos} ${c.starName}.`,
          `Expect playoff-level physicality from the opening kickoff.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.div} clash! ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel})!`,
      }),
    },
    {
      id: 'np_div_1',
      build: (c) => ({
        badgeTag: 'RIVALRY WEEK',
        headline: `Every Snap Counts: ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} (${c.rivalRecLabel}) Battle for ${c.team.div} Edge`,
        subhead: `Familiar foes trade schemes as ${c.starName} eyes a statement division performance.`,
        summary: `Both clubs know each other's tendencies inside out, putting a premium on red-zone discipline and trench toughness.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Familiarity breeds intensity in the ${c.team.div}, and ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel}) is circled on every fan's calendar.`,
          `Coaches spent the week hiding blitz keys and sharpening third-down packages for ${c.starPos} ${c.starName}.`,
          `Whoever wins the turnover battle leaves with firm control of the division narrative.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} & ${c.rivalTeam.city} battle for ${c.team.div} edge!`,
      }),
    },
    {
      id: 'np_div_2',
      build: (c) => ({
        badgeTag: 'TIEBREAKER WATCH',
        headline: `Postseason Positioning: HC ${c.hcName} Tightens ${c.team.city}'s Rotation for Stretch Run (${c.recLabel})`,
        subhead: `Chasing separation from ${c.rivalTeam.city} (${c.rivalRecLabel}) in a crowded ${c.team.div}.`,
        summary: `${c.team.city} (${c.recLabel}) is trimming mental errors and leaning on trusted veterans as every division snap grows heavier.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — The ${c.team.div} standings leave zero room to coast, and HC ${c.hcName} is dialing up playoff intensity early.`,
          `${c.starPos} ${c.starName} (${c.statBlurb}) leads a focused unit determined to outlast ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
          `Special teams and fourth-quarter clock management could decide the division crown.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: HC ${c.hcName} tightens ${c.team.city} (${c.recLabel}) rotation for ${c.team.div} push!`,
      }),
    },
    {
      id: 'np_div_3',
      build: (c) => ({
        badgeTag: 'DIVISION CLASH',
        headline: `No Love Lost: ${c.team.city} ${c.team.name} (${c.recLabel}) Ready for Trench War With ${c.rivalTeam.city}`,
        subhead: `Division bragging rights and ${c.team.conf} seeding hang in the balance during ${c.stageLabel}.`,
        summary: `Veterans on both sidelines promise a bruising four-quarter battle as ${c.team.city} (${c.recLabel}) squares off with ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Throw out preseason projections whenever ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) meet.`,
          `HC ${c.hcName}'s staff has preached gap integrity and poise for ${c.starPos} ${c.starName} against a rival defense that thrives on chaos.`,
          `Victory hands ${c.team.city} massive leverage heading down the stretch.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: Trench war looms between ${c.team.city} & ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'np_div_4',
      build: (c) => ({
        badgeTag: 'STRETCH RUN',
        headline: `Separating From the Pack: ${c.team.city} (${c.recLabel}) Eyes ${c.team.div} Crown Ahead of ${c.rivalTeam.city}`,
        subhead: `Behind #${c.olRank} line play, ${c.team.name} looks to take charge of the division.`,
        summary: `With ${c.rivalTeam.city} (${c.rivalRecLabel}) right on their heels, ${c.team.city} (${c.recLabel}) is treating this week like a playoff opener.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Tight division races reveal what a roster is really made of, and ${c.team.city} (${c.recLabel}) welcomes the spotlight.`,
          `GM ${c.gmName} built this depth chart specifically to withstand physical ${c.team.div} battles behind ${c.starPos} ${c.starName}.`,
          `Home fans are bracing for an electric atmosphere.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) chases ${c.team.div} separation!`,
      }),
    },
    {
      id: 'np_div_5',
      build: (c) => ({
        badgeTag: 'MATCHUP FOCUS',
        headline: `Keys to the ${c.team.div}: Can ${c.team.city} (${c.recLabel}) Outlast ${c.rivalTeam.city} (${c.rivalRecLabel})?`,
        subhead: `Third-down efficiency and ${c.starName}'s impact headline a pivotal division week.`,
        summary: `Analysts split on who owns the edge in the ${c.team.div} as ${c.team.city} (${c.recLabel}) prepares for ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `${c.team.city.toUpperCase()} — Few races in football are tighter than the ${c.team.div} right now, with ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) trading blows.`,
          `HC ${c.hcName} emphasized fast starts so ${c.starPos} ${c.starName} can play from ahead.`,
          `Sunday's scoreboard will echo all the way to Week 18.`,
        ],
        tickerLine: `🗞️ ${c.stationOrPaper.toUpperCase()}: ${c.team.div} spotlight on ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city}!`,
      }),
    },
  ],
};

// ============================================================================
// 2. SPORTS-TALK RADIO (SPORTS_RADIO) — 6 CATEGORIES × 6 TEMPLATES = 36 TEMPLATES
// Strict headline-to-transcript tone alignment; zero pinned Seattle/Chicago/Dallas scripts!
// ============================================================================
const RADIO_TEMPLATES: Record<NewsSituationalCategory, RegisteredTemplate[]> = {
  CONTENDER_HOT_STREAK: [
    {
      id: 'rad_contender_0',
      build: (c) => ({
        badgeTag: 'RADIO HOT TAKE',
        headline: `${c.hostOrWriter}: "${c.team.city} ${c.team.name} (${c.recLabel}) Are the Most Dangerous Team in the ${c.team.conf}!"`,
        subhead: `Live on ${c.stationOrPaper}, callers debate whether anyone can slow down #${c.powerRank} ${c.team.city} (${ptDiffFmt(c.ptDiff)} diff).`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} praised HC ${c.hcName} and ${c.starPos} ${c.starName} as ${c.team.city} (${c.recLabel}) surges near the top of the league.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Stop overthinking it, folks! Look at the scoreboard and the ${c.recLabel} record — ${c.team.city} ${c.team.name} sit #${c.powerRank} in Power Pulse with a ${ptDiffFmt(c.ptDiff)} margin!"`,
          `${c.hostOrWriter.toUpperCase()}: "When ${c.starPos} ${c.starName} (${c.statBlurb}) is rolling behind HC ${c.hcName}'s script, nobody in the ${c.team.conf} wants to see ${c.team.city} in January!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()} — ${c.hostOrWriter}: "${c.team.city} (${c.recLabel}) are the team to beat in the ${c.team.conf}!"`,
      }),
    },
    {
      id: 'rad_contender_1',
      build: (c) => ({
        badgeTag: 'CONTENDER BUZZ',
        headline: `${c.hostOrWriter} Buys All the Stock in ${c.team.city} (${c.recLabel}): "This Is Championship Football!"`,
        subhead: `Phone lines light up on ${c.stationOrPaper} as ${c.team.name} stack impressive wins.`,
        summary: `${c.hostOrWriter} broke down ${c.team.city}'s ${c.recLabel} tear on ${c.stationOrPaper}, spotlighting GM ${c.gmName}'s roster balance.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Callers kept waiting for ${c.team.city} to cool off—instead they're ${c.recLabel} and climbing! GM ${c.gmName} nailed this roster around ${c.starPos} ${c.starName}."`,
          `${c.hostOrWriter.toUpperCase()}: "Clean football, ${ptDiffFmt(c.ptDiff)} point differential, zero panic in the fourth quarter. That travels anywhere in the ${c.team.conf}!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} buys championship stock in ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'rad_contender_2',
      build: (c) => ({
        badgeTag: 'DRIVE-TIME HYPE',
        headline: `Are ${c.team.city} ${c.team.name} (${c.recLabel}) Built to Run the Table? ${c.hostOrWriter} Weighs In`,
        subhead: `${c.stationOrPaper} listeners sound off on #${c.powerRank} ${c.team.city}'s red-hot form.`,
        summary: `${c.hostOrWriter} challenged callers to name a weakness on ${c.team.city} (${c.recLabel}) after another clinical performance.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Line 3, tell me straight: who in the ${c.team.div} matches up with ${c.team.city} (${c.recLabel}) right now? ${c.starPos} ${c.starName} is slicing defenses apart!"`,
          `${c.hostOrWriter.toUpperCase()}: "HC ${c.hcName} has this locker room playing fast and disciplined during ${c.stageLabel}. Ignore them at your own risk!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Callers debate if ${c.team.city} (${c.recLabel}) can stay unstoppable!`,
      }),
    },
    {
      id: 'rad_contender_3',
      build: (c) => ({
        badgeTag: 'POWER TALK',
        headline: `${c.hostOrWriter}: "Put Respect on ${c.team.city}'s Name — ${c.recLabel} Speaks Louder Than Hype!"`,
        subhead: `${c.team.name} sit #${c.powerRank} in Power Pulse behind ${c.starName} and HC ${c.hcName}.`,
        summary: `Broadcasting on ${c.stationOrPaper}, ${c.hostOrWriter} spotlighted ${c.team.city}'s physical wins and surging ${c.team.div} lead.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Preseason rankings don't win banners—${c.recLabel} records do! ${c.team.city} ${c.team.name} are outscoring opponents by ${ptDiffFmt(c.ptDiff)} points."`,
          `${c.hostOrWriter.toUpperCase()}: "Give flowers to ${c.starPos} ${c.starName} (${c.statBlurb}) and HC ${c.hcName} for setting the standard!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} demands respect for #${c.powerRank} ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'rad_contender_4',
      build: (c) => ({
        badgeTag: 'COAST-TO-COAST',
        headline: `Why ${c.team.city} (${c.recLabel}) Is Every Coordinator's Nightmare Right Now — ${c.hostOrWriter} Live`,
        subhead: `Balanced offense (${c.team.off} OFF) and stingy defense (${c.team.def} DEF) power ${c.team.city}.`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} explained how ${c.team.city} (${c.recLabel}) punishes mistakes and closes tight games.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Watch the tape of ${c.team.city} (${c.recLabel}): they beat you with speed if you blitz, and they pound you in the trenches if you play two-high."`,
          `${c.hostOrWriter.toUpperCase()}: "With ${c.starPos} ${c.starName} in rhythm, ${c.team.city} looks built for cold-weather football."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} breaks down why ${c.team.city} (${c.recLabel}) scares the ${c.team.conf}!`,
      }),
    },
    {
      id: 'rad_contender_5',
      build: (c) => ({
        badgeTag: 'FLAGSHIP BUZZ',
        headline: `${c.stationOrPaper}: Fans Celebrate ${c.team.city} ${c.team.name}'s (${c.recLabel}) Surge Toward the Top Seed`,
        subhead: `Caller optimism hits a season high as ${c.team.city} takes aim at ${c.rivalTeam.city}.`,
        summary: `${c.hostOrWriter} fielded ecstatic calls on ${c.stationOrPaper} praising ${c.starName} and HC ${c.hcName}'s crisp ${c.recLabel} start.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Every caller waiting on hold wants to talk ${c.team.city} football! At ${c.recLabel} with a ${ptDiffFmt(c.ptDiff)} margin, this team has the city electric."`,
          `${c.hostOrWriter.toUpperCase()}: "Now keep the foot on the gas against ${c.rivalTeam.city} (${c.rivalRecLabel})!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) fans buzzing over #1 seed pace!`,
      }),
    },
  ],

  UPSET_BREAKOUT: [
    {
      id: 'rad_upset_0',
      build: (c) => ({
        badgeTag: 'UPSET REACTION',
        headline: `${c.hostOrWriter} Goes Wild Over ${c.team.city}'s Shocker vs. ${c.rivalTeam.city}: "Throw Out the Power Rankings!"`,
        subhead: `${c.scoreSummary || `${c.team.city} stuns ${c.rivalTeam.city}`} — ${c.stationOrPaper} phone lines explode!`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} celebrated ${c.team.city}'s (${c.recLabel}) jaw-dropping upset of favored ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Did you just see what ${c.team.city} ${c.team.name} did to ${c.rivalTeam.city}?! ${c.scoreSummary || 'What an upset!'} Every expert on television got it dead wrong!"`,
          `${c.hostOrWriter.toUpperCase()}: "HC ${c.hcName} out-coached them from Q1 to Q4 and ${c.starPos} ${c.starName} owned the fourth quarter!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} erupts after ${c.team.city} stuns ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'rad_upset_1',
      build: (c) => ({
        badgeTag: 'SHOCKWAVE',
        headline: `Monday Morning Shockwave on ${c.stationOrPaper}: How ${c.team.city} (${c.recLabel}) Pulled Off the Upset`,
        subhead: `Callers dissect ${c.team.name}'s fearless takedown of ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        summary: `${c.hostOrWriter} broke down the pivotal drives that powered ${c.team.city} (${c.recLabel}) past favored ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "That wasn't a lucky bounce—${c.team.city} marched into the spotlight and beat ${c.rivalTeam.city} at the line of scrimmage!"`,
          `${c.hostOrWriter.toUpperCase()}: "When ${c.starPos} ${c.starName} plays with that swagger, ${c.team.city} (${c.recLabel}) can spoil anyone's Sunday."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} breaks down ${c.team.city}'s upset of ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'rad_upset_2',
      build: (c) => ({
        badgeTag: 'DARK HORSE TALK',
        headline: `${c.hostOrWriter}: "Apologize to ${c.team.city} (${c.recLabel}) Right Now After Beating ${c.rivalTeam.city}!"`,
        subhead: `Underdog ${c.team.name} sends ripples across the ${c.team.conf} airwaves.`,
        summary: `Live on ${c.stationOrPaper}, ${c.hostOrWriter} called out doubters who wrote off ${c.team.city} (${c.recLabel}) before ${c.stageLabel}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Form an orderly line on the caller board and apologize to HC ${c.hcName} and ${c.team.city}! They just knocked off ${c.rivalTeam.city}!"`,
          `${c.hostOrWriter.toUpperCase()}: "Grit, discipline, and big-time plays from ${c.starPos} ${c.starName}—that's why we play the games!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} demands apologies for underdog ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'rad_upset_3',
      build: (c) => ({
        badgeTag: 'BREAKOUT WATCH',
        headline: `For Real or One-Week Wonder? ${c.stationOrPaper} Debates ${c.team.city}'s (${c.recLabel}) Big Win`,
        subhead: `Beating ${c.rivalTeam.city} puts ${c.team.name} squarely on the national radar.`,
        summary: `${c.hostOrWriter} polled listeners on whether ${c.team.city}'s upset of ${c.rivalTeam.city} signals a lasting turnaround.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Poll question on ${c.stationOrPaper}: after ${c.team.city} (${c.recLabel}) stunned ${c.rivalTeam.city}, are you buying them as a real ${c.team.div} threat?"`,
          `${c.hostOrWriter.toUpperCase()}: "If ${c.starPos} ${c.starName} and the defense repeat that energy next week, watch out!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Listeners debate ${c.team.city}'s (${c.recLabel}) breakout win!`,
      }),
    },
    {
      id: 'rad_upset_4',
      build: (c) => ({
        badgeTag: 'UPSET SPECIAL',
        headline: `${c.hostOrWriter}: "${c.team.city} Just Handed ${c.rivalTeam.city} a Wake-Up Call — And Put the League on Notice"`,
        subhead: `${c.team.name} (${c.recLabel}) steals the weekly spotlight with clutch execution.`,
        summary: `Listeners across ${c.stationOrPaper} react to ${c.team.city}'s stunning upset and what it means for the ${c.team.conf} bracket.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Nobody expected ${c.team.city} (${c.recLabel}) to walk into that matchup and out-physical ${c.rivalTeam.city}, yet here we are!"`,
          `${c.hostOrWriter.toUpperCase()}: "Credit GM ${c.gmName} and HC ${c.hcName}—that roster plays with serious bite."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.team.city} puts the ${c.team.conf} on notice after shocking ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'rad_upset_5',
      build: (c) => ({
        badgeTag: 'CALLER FRENZY',
        headline: `Switchboards Melt on ${c.stationOrPaper} After ${c.team.city} (${c.recLabel}) Topples ${c.rivalTeam.city}!`,
        subhead: `Fans celebrate ${c.starName}'s heroics and HC ${c.hcName}'s fearless play-calling.`,
        summary: `${c.hostOrWriter} took non-stop celebration calls after ${c.team.city} (${c.recLabel}) delivered the week's signature upset.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "All eight lines are glowing green! ${c.team.city} (${c.recLabel}) just shocked ${c.rivalTeam.city} and gave fans the best win of ${c.seasonYear}!"`,
          `${c.hostOrWriter.toUpperCase()}: "Play ${c.starPos} ${c.starName}'s fourth-quarter highlight on loop all week!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Celebration calls flood in after ${c.team.city} stuns ${c.rivalTeam.city}!`,
      }),
    },
  ],

  LOSING_SKID_HOT_SEAT: [
    {
      id: 'rad_skid_0',
      build: (c) => ({
        badgeTag: 'CALLER MELTDOWN',
        headline: `Caller Lines Flooded on ${c.stationOrPaper} Over ${c.team.city} ${c.team.name}'s (${c.recLabel}) Tailspin`,
        subhead: `Angry listeners grill ${c.hostOrWriter} as ${c.team.city} sits #${c.powerRank} (${ptDiffFmt(c.ptDiff)} diff).`,
        summary: `Switchboards lit up across ${c.stationOrPaper} as frustrated fans demanded accountability from HC ${c.hcName} and GM ${c.gmName} over ${c.team.city}'s ${c.recLabel} skid.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Line 2, you've been on hold 35 minutes—give me your honest take on ${c.team.city} sitting at ${c.recLabel}."`,
          `CALLER: "Look at the ${ptDiffFmt(c.ptDiff)} point differential! HC ${c.hcName} keeps preaching patience while the ${c.team.div} leaves us in the dust. Owner ${c.team.ownerName} has to demand answers!"`,
          `${c.hostOrWriter.toUpperCase()}: "Every single phone line agrees—the heat index inside ${c.team.city}'s building during ${c.stageLabel} just hit boiling point."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()} — CALLER MELTDOWN: Fans blast ${c.team.city} (${c.recLabel}) skid & demand answers!`,
      }),
    },
    {
      id: 'rad_skid_1',
      build: (c) => ({
        badgeTag: 'RADIO HOT SEAT',
        headline: `${c.hostOrWriter} Demands Answers as ${c.team.city} ${c.team.name} (${c.recLabel}) Sink Below .500!`,
        subhead: `"${c.team.city} is sitting at ${c.recLabel} (${ptDiffFmt(c.ptDiff)} diff) — excuses won't fix this locker room!"`,
        summary: `Live on ${c.stationOrPaper}, ${c.hostOrWriter} tore into ${c.team.city}'s sluggish execution and questioned whether HC ${c.hcName} can right the ship.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Don't feed me preseason OVR ratings when the standings say ${c.recLabel}! ${c.team.city} ${c.team.name} are underachieving badly right now."`,
          `${c.hostOrWriter.toUpperCase()}: "GM ${c.gmName} and HC ${c.hcName} are wasting prime snaps from ${c.starPos} ${c.starName}. Something has to change before ${c.rivalTeam.city}!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()} — ${c.hostOrWriter}: "${c.team.city} (${c.recLabel}) must fix this slide immediately!"`,
      }),
    },
    {
      id: 'rad_skid_2',
      build: (c) => ({
        badgeTag: 'HOT SEAT RANT',
        headline: `Is HC ${c.hcName}'s Seat Officially Boiling in ${c.team.city} (${c.recLabel})? ${c.hostOrWriter} Unloads`,
        subhead: `Another tough week drops ${c.team.name} to #${c.powerRank} in the 32-team Power Pulse.`,
        summary: `${c.hostOrWriter} opened ${c.stationOrPaper} questioning ${c.team.city}'s play-calling, discipline, and direction at ${c.recLabel}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Let's be brutally honest about ${c.team.city} (${c.recLabel}): penalties, stalled drives, and soft third-down coverage are costing this club every Sunday."`,
          `${c.hostOrWriter.toUpperCase()}: "Owner ${c.team.ownerName} isn't paying top dollar to sit #${c.powerRank} in Power Pulse. Show me real urgency this week!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} puts HC ${c.hcName} & ${c.team.city} (${c.recLabel}) on hot seat!`,
      }),
    },
    {
      id: 'rad_skid_3',
      build: (c) => ({
        badgeTag: 'WAKE-UP CALL',
        headline: `Brutal Reality Check on ${c.stationOrPaper}: ${c.team.city} (${c.recLabel}) Running Out of Time`,
        subhead: `Callers split on whether GM ${c.gmName} should retool or shake up the staff.`,
        summary: `Fans called into ${c.stationOrPaper} voicing alarm over ${c.team.city}'s ${c.recLabel} start and ${ptDiffFmt(c.ptDiff)} scoring margin.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Look at the ${c.team.div} standings—${c.team.city} at ${c.recLabel} can't keep giving games away in the second half!"`,
          `${c.hostOrWriter.toUpperCase()}: "If they don't clean up turnovers against ${c.rivalTeam.city}, this season is slipping away before Thanksgiving."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Reality check hits ${c.team.city} (${c.recLabel}) on drive-time airwaves!`,
      }),
    },
    {
      id: 'rad_skid_4',
      build: (c) => ({
        badgeTag: 'FAN REVOLT',
        headline: `Frustration Boils Over on ${c.stationOrPaper} as ${c.team.city} (${c.recLabel}) Drops Another One`,
        subhead: `Listeners demand tougher coaching and cleaner execution from ${c.team.name}.`,
        summary: `${c.hostOrWriter} relayed waves of angry fan texts blasting ${c.team.city}'s flat energy during its ${c.recLabel} slump.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Our text line is melting down! Supporters in ${c.team.city} pack the stadium every week—they deserve far better than a ${c.recLabel} skid."`,
          `${c.hostOrWriter.toUpperCase()}: "HC ${c.hcName}, GM ${c.gmName}, and the veteran leaders owe this city a real response."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) fans voice loud frustration over slump!`,
      }),
    },
    {
      id: 'rad_skid_5',
      build: (c) => ({
        badgeTag: 'TURNING POINT?',
        headline: `${c.hostOrWriter}: "If ${c.team.city} (${c.recLabel}) Loses to ${c.rivalTeam.city}, It's Time for Tough Conversations"`,
        subhead: `Underachieving ${c.team.name} faces mounting pressure during ${c.stageLabel}.`,
        summary: `Broadcasting on ${c.stationOrPaper}, ${c.hostOrWriter} warned that ${c.team.city}'s ${c.recLabel} slide has put every job under review.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "You are what your record says you are, and right now ${c.team.city} is ${c.recLabel} with a ${ptDiffFmt(c.ptDiff)} margin."`,
          `${c.hostOrWriter.toUpperCase()}: "Beat ${c.rivalTeam.city} and steady the ship, or Owner ${c.team.ownerName} will have no choice but to intervene."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} warns ${c.team.city} (${c.recLabel}) faces must-win crossroads!`,
      }),
    },
  ],

  STAR_PERFORMANCE: [
    {
      id: 'rad_star_0',
      build: (c) => ({
        badgeTag: 'STAR TALK',
        headline: `${c.hostOrWriter}: "Is ${c.starPos} ${c.starName} (${c.team.abbr}) Playing Like the Best Player in Football?"`,
        subhead: `${c.starName} (${c.statBlurb}) dominates the national sports-talk conversation on ${c.stationOrPaper}.`,
        summary: `${c.hostOrWriter} led ${c.stationOrPaper} with a passionate breakdown of ${c.starPos} ${c.starName}'s sizzling ${c.statBlurb} campaign.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Forget the noise—just look at ${c.starPos} ${c.starName}'s stat sheet for ${c.team.city} (${c.recLabel}): ${c.statBlurb}!"`,
          `${c.hostOrWriter.toUpperCase()}: "Every defensive coordinator in the ${c.team.conf} is losing sleep trying to bracket this guy!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} makes MVP case for ${c.starName} (${c.team.abbr})!`,
      }),
    },
    {
      id: 'rad_star_1',
      build: (c) => ({
        badgeTag: 'HIGHLIGHT REEL',
        headline: `Airwaves Buzz Over ${c.team.city} ${c.starPos} ${c.starName} (${c.statBlurb}) on ${c.stationOrPaper}`,
        subhead: `Callers debate where ${c.starName}'s current run ranks among ${c.seasonYear} standouts.`,
        summary: `Listeners flooded ${c.stationOrPaper} praising ${c.starName}'s electric production (${c.statBlurb}) for ${c.team.city} (${c.recLabel}).`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "If you didn't watch ${c.team.city} (${c.recLabel}), go pull up ${c.starPos} ${c.starName}'s tape right now—${c.statBlurb} and counting!"`,
          `${c.hostOrWriter.toUpperCase()}: "That's franchise-altering impact right in front of our eyes."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Callers rave about ${c.team.city} star ${c.starName} (${c.statBlurb})!`,
      }),
    },
    {
      id: 'rad_star_2',
      build: (c) => ({
        badgeTag: 'SCOUT TAKE',
        headline: `${c.hostOrWriter} Film Room: Why Nobody Has an Answer for ${c.team.city}'s ${c.starName}`,
        subhead: `${c.starPos} ${c.starName} (${c.starOvr} OVR · ${c.statBlurb}) leads ${c.stageLabel} buzz.`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} explained the traits making ${c.starName} the NFU's toughest weekly cover.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "I broke down every snap of ${c.starPos} ${c.starName} (${c.team.abbr})—the burst, the vision, ${c.statBlurb}. He's playing chess while defenders play checkers!"`,
          `${c.hostOrWriter.toUpperCase()}: "HC ${c.hcName} deserves credit for putting him in motion and hunting mismatches."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} breaks down ${c.starName}'s dominance (${c.statBlurb})!`,
      }),
    },
    {
      id: 'rad_star_3',
      build: (c) => ({
        badgeTag: 'MVP POLL',
        headline: `Mid-Week Awards Debate on ${c.stationOrPaper}: ${c.starName} (${c.team.abbr}) Surges to the Front`,
        subhead: `${c.team.city} (${c.recLabel}) star posts ${c.statBlurb} to steal headlines.`,
        summary: `${c.hostOrWriter} put ${c.starPos} ${c.starName} atop this week's listener awards poll after another monster performance.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Our live poll is a landslide—${c.starPos} ${c.starName} (${c.statBlurb}) has listeners across the country talking hardware!"`,
          `${c.hostOrWriter.toUpperCase()}: "Keep stacking games like this for ${c.team.city} (${c.recLabel}) and voters won't have a debate left."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.starName} (${c.team.abbr}) leads live awards poll!`,
      }),
    },
    {
      id: 'rad_star_4',
      build: (c) => ({
        badgeTag: 'STAR POWER',
        headline: `${c.hostOrWriter}: "Pay Attention to ${c.starName} — He's Single-Handedly Tilting ${c.team.div} Games"`,
        subhead: `${c.team.city} (${c.recLabel}) leans on its ${c.starOvr}-OVR playmaker during ${c.stageLabel}.`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} highlighted how ${c.starPos} ${c.starName} (${c.statBlurb}) changes every opposing gameplan.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Look at how defenses shade two players toward ${c.starPos} ${c.starName}—and he STILL puts up ${c.statBlurb} for ${c.team.city}!"`,
          `${c.hostOrWriter.toUpperCase()}: "That kind of gravity opens up the entire playbook for HC ${c.hcName}."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.starName} (${c.team.abbr}) tilting games across the ${c.team.div}!`,
      }),
    },
    {
      id: 'rad_star_5',
      build: (c) => ({
        badgeTag: 'GAME BREAKER',
        headline: `Can ${c.rivalTeam.city} Slow Down ${c.starName} (${c.statBlurb})? ${c.stationOrPaper} Previews the Battle`,
        subhead: `All eyes lock onto ${c.team.city}'s ${c.starPos} star ahead of ${c.stageLabel}.`,
        summary: `${c.hostOrWriter} and callers debated blitz vs. coverage schemes to contain ${c.team.city}'s ${c.starName} (${c.statBlurb}).`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "If you're ${c.rivalTeam.city}'s defensive coordinator this week, how do you stop ${c.starPos} ${c.starName} (${c.statBlurb})?!"`,
          `${c.hostOrWriter.toUpperCase()}: "Blitz him and you get burned; drop eight and ${c.team.city} (${c.recLabel}) picks you apart underneath!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Can anyone slow ${c.team.city} ${c.starPos} ${c.starName}?`,
      }),
    },
  ],

  TRADE_CAP_RUMOR: [
    {
      id: 'rad_trade_0',
      build: (c) => ({
        badgeTag: 'TRADE RADIO',
        headline: `${c.hostOrWriter}: "GM ${c.gmName} Needs to Swing a Trade for ${c.team.city} (${c.recLabel}) Right Now!"`,
        subhead: `${c.stationOrPaper} callers debate spending $${c.capSpaceM.toFixed(1)}M cap space to upgrade the roster.`,
        summary: `Listeners across ${c.stationOrPaper} debated whether ${c.team.city} (${c.recLabel}) should push chips in or preserve draft picks.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "We've got $${c.capSpaceM.toFixed(1)}M on the ledger and Fan Pulse at ${c.fanPulse}%! Call in and tell me: should GM ${c.gmName} go hunt a blockbuster trade?"`,
          `${c.hostOrWriter.toUpperCase()}: "Contending windows close fast in the NFU—Owner ${c.team.ownerName} and the front office have a real chance to strike!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Callers urge GM ${c.gmName} to explore bold trade moves in ${c.team.city}!`,
      }),
    },
    {
      id: 'rad_trade_1',
      build: (c) => ({
        badgeTag: 'CAP DEBATE',
        headline: `Buyers vs. Sellers: ${c.stationOrPaper} Breaks Down ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} Trade Chatter`,
        subhead: `Could ${c.starPos} ${c.starName} or a Day-2 pick package shake up the ${c.team.conf}?`,
        summary: `${c.hostOrWriter} connected the cap dots between ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) on live radio.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Follow the salary cap and the standings, people! ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) are natural trade partners during ${c.stageLabel}."`,
          `${c.hostOrWriter.toUpperCase()}: "One bold phone call between GMs could swing the entire conference race!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} eyes potential ${c.team.abbr}–${c.rivalTeam.abbr} trade buzz!`,
      }),
    },
    {
      id: 'rad_trade_2',
      build: (c) => ({
        badgeTag: 'LOCAL DRIVE-TIME',
        headline: `${c.stationOrPaper} Poll: Should ${c.team.city} (${c.recLabel}) Go All-In or Guard Future Draft Picks?`,
        subhead: `Fan Pulse sits at ${c.fanPulse}/100 as ${c.hostOrWriter} opens the phone lines.`,
        summary: `Callers split over whether GM ${c.gmName} should trade picks for immediate help around ${c.starName} or build patiently.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Welcome to ${c.stationOrPaper}! Sitting at ${c.recLabel} with $${c.capSpaceM.toFixed(1)}M in cap room, what's the #1 move Owner ${c.team.ownerName} needs to make?"`,
          `${c.hostOrWriter.toUpperCase()}: "Half the callers want an aggressive swing around ${c.starPos} ${c.starName}; the other half say protect Round 1 picks at all costs!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.team.city} callers debate all-in trade vs. draft picks!`,
      }),
    },
    {
      id: 'rad_trade_3',
      build: (c) => ({
        badgeTag: 'RUMOR MILL',
        headline: `${c.hostOrWriter}: "Keep Your Phones Charged — Trade Smoke Around ${c.team.city} (${c.recLabel}) Is Real"`,
        subhead: `Front offices are working overtime ahead of the stretch run in ${c.stageLabel}.`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} reported rival executives are aggressively gauging ${c.team.city}'s roster appetite.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "When three different league scouts mention ${c.team.city} (${c.recLabel}) in the same 24 hours, there's fire behind that trade smoke!"`,
          `${c.hostOrWriter.toUpperCase()}: "GM ${c.gmName} has $${c.capSpaceM.toFixed(1)}M in cap flexibility to get creative."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Trade smoke builds around ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'rad_trade_4',
      build: (c) => ({
        badgeTag: 'ROSTER TALK',
        headline: `Depth Chart Check on ${c.stationOrPaper}: Where Does ${c.team.city} (${c.recLabel}) Need Reinforcements?`,
        subhead: `${c.hostOrWriter} audits ${c.team.name}'s trenches, secondary, and $${c.capSpaceM.toFixed(1)}M cap sheet.`,
        summary: `Callers pinpointed pass-rush and offensive-line depth as top targets for GM ${c.gmName} during ${c.stageLabel}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Every roster has one thin spot by ${c.stageLabel}. For ${c.team.city} (${c.recLabel}), fortifying depth around ${c.starPos} ${c.starName} could be worth two extra wins!"`,
          `${c.hostOrWriter.toUpperCase()}: "Let's hear from the fans—would you move a Day-2 pick to seal the gap?"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.team.city} (${c.recLabel}) fans debate trade targets!`,
      }),
    },
    {
      id: 'rad_trade_5',
      build: (c) => ({
        badgeTag: 'FRONT OFFICE BUZZ',
        headline: `${c.hostOrWriter} Grades GM ${c.gmName}'s Season Moves in ${c.team.city} (${c.recLabel})`,
        subhead: `Evaluating cap management ($${c.capSpaceM.toFixed(1)}M), star hits, and what comes next.`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} broke down ${c.team.city}'s front-office posture as ${c.seasonYear} hits crunch time.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Time for a mid-season front-office report card in ${c.team.city} (${c.recLabel})! GM ${c.gmName} has built around ${c.starPos} ${c.starName} while keeping $${c.capSpaceM.toFixed(1)}M in flexibility."`,
          `${c.hostOrWriter.toUpperCase()}: "Now let's see if Owner ${c.team.ownerName} greenlights one more impact addition!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} grades GM ${c.gmName}'s moves in ${c.team.city}!`,
      }),
    },
  ],

  DIVISION_RIVALRY: [
    {
      id: 'rad_div_0',
      build: (c) => ({
        badgeTag: 'RIVALRY RADIO',
        headline: `${c.hostOrWriter}: "${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel}) Will Decide the ${c.team.div}!"`,
        subhead: `Live on ${c.stationOrPaper}, tensions rise ahead of the league's tightest division battle.`,
        summary: `${c.hostOrWriter} spotlighted the razor-thin ${c.team.div} race between ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Forget every other game on the board—the ${c.team.div} runs right through ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel})!"`,
          `${c.hostOrWriter.toUpperCase()}: "With ${c.starPos} ${c.starName} leading the charge under HC ${c.hcName}, whoever takes this head-to-head owns the tiebreaker!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} hypes ${c.team.city} vs. ${c.rivalTeam.city} ${c.team.div} showdown!`,
      }),
    },
    {
      id: 'rad_div_1',
      build: (c) => ({
        badgeTag: 'DIVISION DEBATE',
        headline: `Who Owns the ${c.team.div}? ${c.stationOrPaper} Debates ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city}`,
        subhead: `Callers from both fanbases clash over trenches, coaching, and quarterback poise.`,
        summary: `Phone lines caught fire on ${c.stationOrPaper} as ${c.hostOrWriter} broke down ${c.team.city} vs. ${c.rivalTeam.city} in the ${c.team.div}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Look at the ${c.team.div} standings—${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) are neck and neck during ${c.stageLabel}!"`,
          `${c.hostOrWriter.toUpperCase()}: "Give me ${c.starPos} ${c.starName} in a two-minute drill when the division trophy is on the line."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Who owns the ${c.team.div}—${c.team.abbr} or ${c.rivalTeam.abbr}?`,
      }),
    },
    {
      id: 'rad_div_2',
      build: (c) => ({
        badgeTag: 'NATIONAL MICROSCOPE',
        headline: `${c.hostOrWriter} Puts ${c.team.city} (${c.recLabel}) on Notice Ahead of ${c.team.div} Grind`,
        subhead: `"${c.rivalTeam.city} (${c.rivalRecLabel}) is breathing down your neck—time to deliver!"`,
        summary: `On ${c.stationOrPaper}, ${c.hostOrWriter} warned ${c.team.city} (${c.recLabel}) that there is zero room to blink in the ${c.team.div}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Listen up, ${c.team.city}! With ${c.rivalTeam.city} (${c.rivalRecLabel}) right on your heels in the ${c.team.div}, every third down counts double!"`,
          `${c.hostOrWriter.toUpperCase()}: "HC ${c.hcName} and ${c.starPos} ${c.starName} need to play bold, fearless football during ${c.stageLabel}."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} puts ${c.team.city} (${c.recLabel}) under ${c.team.div} spotlight!`,
      }),
    },
    {
      id: 'rad_div_3',
      build: (c) => ({
        badgeTag: 'TRASH TALK',
        headline: `${c.stationOrPaper}: Rivalry Heat Spikes Between ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} (${c.rivalRecLabel})`,
        subhead: `Fans trade barbs on the airwaves before a pivotal ${c.team.div} week.`,
        summary: `${c.hostOrWriter} moderated fiery caller takes on ${c.stationOrPaper} previewing ${c.team.city} vs. ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "You can feel the rivalry electricity on every phone line today—${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel}) never disappoints!"`,
          `${c.hostOrWriter.toUpperCase()}: "Watch the trenches and keep your eyes on ${c.starPos} ${c.starName} when the fourth quarter hits."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Rivalry heat spikes between ${c.team.abbr} and ${c.rivalTeam.abbr}!`,
      }),
    },
    {
      id: 'rad_div_4',
      build: (c) => ({
        badgeTag: 'CROWN WATCH',
        headline: `${c.hostOrWriter} Breaks Down the Tiebreaker Math for ${c.team.city} (${c.recLabel}) in the ${c.team.div}`,
        subhead: `Why every possession against ${c.rivalTeam.city} (${c.rivalRecLabel}) carries playoff weight.`,
        summary: `Broadcasting live on ${c.stationOrPaper}, ${c.hostOrWriter} mapped out ${c.team.city}'s path to the ${c.team.div} title.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Pull up the ${c.team.div} tiebreaker chart! ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) are separated by razor-thin margins."`,
          `${c.hostOrWriter.toUpperCase()}: "Win the division battles, lean on ${c.starPos} ${c.starName}, and earn a home playoff game!"`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: ${c.hostOrWriter} breaks down ${c.team.div} tiebreaker math!`,
      }),
    },
    {
      id: 'rad_div_5',
      build: (c) => ({
        badgeTag: 'HEAD-TO-HEAD',
        headline: `Tale of the Tape on ${c.stationOrPaper}: ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel})`,
        subhead: `${c.hostOrWriter} picks the decisive matchup in the NFU's tightest division.`,
        summary: `Listeners weighed in on ${c.stationOrPaper} as ${c.hostOrWriter} compared coaching, defense, and star power in the ${c.team.div}.`,
        fullParagraphs: [
          `[LIVE TRANSCRIPT — ${c.stationOrPaper.toUpperCase()} WITH ${c.hostOrWriter.toUpperCase()}]`,
          `${c.hostOrWriter.toUpperCase()}: "Stack ${c.team.city} (${c.recLabel}) next to ${c.rivalTeam.city} (${c.rivalRecLabel})—this is peak ${c.team.div} drama!"`,
          `${c.hostOrWriter.toUpperCase()}: "Whichever front protects its quarterback better takes command of the standings."`,
        ],
        tickerLine: `📻 ${c.stationOrPaper.toUpperCase()}: Tale of the tape for ${c.team.abbr} vs. ${c.rivalTeam.abbr}!`,
      }),
    },
  ],
};

// ============================================================================
// 3. NATIONAL INSIDERS (INSIDER_SCOOP) — 6 CATEGORIES × 6 TEMPLATES = 36 TEMPLATES
// ============================================================================
const INSIDER_TEMPLATES: Record<NewsSituationalCategory, RegisteredTemplate[]> = {
  CONTENDER_HOT_STREAK: [
    {
      id: 'ins_contender_0',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `NFU 32-Team Power Pulse: ${c.team.city} ${c.team.name} (#1 · ${c.recLabel}) Hold Top Spot`,
        subhead: `Record, ${ptDiffFmt(c.ptDiff)} point differential, and ${c.team.ovr} OVR talent keep ${c.team.city} atop the league.`,
        summary: `Our updated record-weighted 32-team Power Pulse puts ${c.team.city} (${c.recLabel}) at #1 behind HC ${c.hcName} and ${c.starPos} ${c.starName}.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — Factoring live win-loss record, scoring differential (${ptDiffFmt(c.ptDiff)}), and roster strength during ${c.stageLabel}, ${c.team.city} ${c.team.name} (${c.recLabel}) claim #1 in our 32-Team Power Pulse.`,
          `HC ${c.hcName} has paired ${c.team.off} OFF and ${c.team.def} DEF balance with timely execution from ${c.starPos} ${c.starName}, while ${c.rivalTeam.city} (${c.rivalRecLabel}) leads the chasing pack.`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: #1 ${c.team.city} ${c.team.name} (${c.recLabel} · ${ptDiffFmt(c.ptDiff)}) top the NFU!`,
      }),
    },
    {
      id: 'ins_contender_1',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `Power Pulse Update: ${c.team.city} (${c.recLabel}) Command #1 Ranking After Dominant Stretch`,
        subhead: `Outscoring foes by ${ptDiffFmt(c.ptDiff)} points, ${c.team.name} set the ${c.seasonYear} benchmark.`,
        summary: `Execs polled by ${c.hostOrWriter} unanimously put ${c.team.city} (${c.recLabel}) at #1 in this week's 32-Team Power Pulse.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — When rival GMs evaluate the 32-team landscape during ${c.stageLabel}, ${c.team.city} ${c.team.name} (${c.recLabel}) sit alone at the summit.`,
          `A ${ptDiffFmt(c.ptDiff)} point differential and clean coaching from HC ${c.hcName} give ${c.team.city} the league's best composite profile ahead of ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: ${c.team.city} (${c.recLabel}) command #1 overall spot!`,
      }),
    },
    {
      id: 'ins_contender_2',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `32-Team Power Pulse: Why ${c.team.city} ${c.team.name} (${c.recLabel}) Sit Alone at #1`,
        subhead: `Actual results (${c.recLabel}) + ${ptDiffFmt(c.ptDiff)} margin separate ${c.team.city} from the field.`,
        summary: `${c.hostOrWriter}'s weekly Power Pulse keeps ${c.team.city} (${c.recLabel}) at #1 as ${c.starName} and HC ${c.hcName} keep rolling.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — Preseason OVR hype fades fast once live games kick off. At ${c.recLabel} with a ${ptDiffFmt(c.ptDiff)} margin, ${c.team.city} ${c.team.name} have earned #1 on the field.`,
          `GM ${c.gmName}'s roster depth and ${c.starPos} ${c.starName}'s steady play keep ${c.team.city} firmly ahead of ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: ${c.team.city} (${c.recLabel}) earn #1 ranking on the field!`,
      }),
    },
    {
      id: 'ins_contender_3',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `Power Pulse Shakeup: ${c.team.city} (${c.recLabel}) Own the League's Top Composite Grade`,
        subhead: `HC ${c.hcName}'s club holds #1 with ${ptDiffFmt(c.ptDiff)} scoring margin during ${c.stageLabel}.`,
        summary: `Record, trench dominance, and closing efficiency keep ${c.team.city} (${c.recLabel}) #1 in the 32-Team Power Pulse.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — In this week's 32-Team Power Pulse, winning records rule. ${c.team.city} ${c.team.name} (${c.recLabel}) claim #1 behind ${c.starPos} ${c.starName} and a ${ptDiffFmt(c.ptDiff)} differential.`,
          `Close behind, ${c.rivalTeam.city} (${c.rivalRecLabel}) is among a tight tier of contenders trying to close the gap.`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: ${c.team.city} (${c.recLabel}) hold #1 composite rank!`,
      }),
    },
    {
      id: 'ins_contender_4',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `NFU Power Pulse: ${c.team.city} ${c.team.name} (${c.recLabel}) Pace Both Conferences at #1`,
        subhead: `${c.team.city}'s ${ptDiffFmt(c.ptDiff)} differential and winning poise top all 32 franchises.`,
        summary: `${c.hostOrWriter} ranks ${c.team.city} (${c.recLabel}) #1 in this week's Power Pulse as parity tightens across the league.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — Across ${c.stageLabel}, no club has blended record (${c.recLabel}), margin (${ptDiffFmt(c.ptDiff)}), and star production better than ${c.team.city} ${c.team.name}.`,
          `With HC ${c.hcName} pushing all the right buttons around ${c.starPos} ${c.starName}, ${c.team.city} owns the #1 target on its back.`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: #1 ${c.team.city} (${c.recLabel}) pace both conferences!`,
      }),
    },
    {
      id: 'ins_contender_5',
      build: (c) => ({
        badgeTag: '32-TEAM POWER PULSE',
        headline: `Top of the Mountain: ${c.team.city} (${c.recLabel}) Claim #1 in Weekly 32-Team Power Pulse`,
        subhead: `GM ${c.gmName} and HC ${c.hcName} have built the NFU's steadiest weekly winner.`,
        summary: `Backed by a ${c.recLabel} mark and ${ptDiffFmt(c.ptDiff)} scoring edge, ${c.team.city} headlines our 32-Team Power Pulse.`,
        fullParagraphs: [
          `LEAGUE HEADQUARTERS — Weekly tape and standings align cleanly at #1: ${c.team.city} ${c.team.name} (${c.recLabel}) sit atop the 32-Team Power Pulse.`,
          `${c.starPos} ${c.starName} and a disciplined supporting cast have kept ${c.team.city} one step ahead of ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        ],
        tickerLine: `📱 32-TEAM POWER PULSE: ${c.team.city} (${c.recLabel}) claim #1 overall!`,
      }),
    },
  ],

  UPSET_BREAKOUT: [
    {
      id: 'ins_upset_0',
      build: (c) => ({
        badgeTag: 'INSIDER NOTEBOOK',
        headline: `${c.hostOrWriter} Notebook: How ${c.team.city} (${c.recLabel}) Stunned ${c.rivalTeam.city} & Shook Up the ${c.team.conf}`,
        subhead: `${c.scoreSummary || `${c.team.city} tops ${c.rivalTeam.city}`} headlines league-wide GM chatter.`,
        summary: `Front-office execs polled by ${c.hostOrWriter} point to ${c.team.city}'s upset of ${c.rivalTeam.city} as the week's biggest eye-opener.`,
        fullParagraphs: [
          `NEW YORK — Checking in with league GMs during ${c.stageLabel}, everybody is talking about how ${c.team.city} ${c.team.name} (${c.recLabel}) toppled ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
          `Scouts credited HC ${c.hcName}'s tailored defensive pressures and clutch plays from ${c.starPos} ${c.starName} for turning the game on its head.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: League execs buzz over ${c.team.city}'s upset of ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'ins_upset_1',
      build: (c) => ({
        badgeTag: 'WEEKLY FALLOUT',
        headline: `Week ${c.week} Fallout: ${c.team.city} (${c.recLabel}) Surges After Signature Win Over ${c.rivalTeam.city}`,
        subhead: `Rival coordinators scramble to study ${c.team.name}'s latest film.`,
        summary: `After knocking off ${c.rivalTeam.city}, ${c.team.city} (${c.recLabel}) has league insiders re-calibrating ${c.team.div} projections.`,
        fullParagraphs: [
          `NEW YORK — One marquee victory can transform how opposing buildings scout you. ${c.team.city} (${c.recLabel}) proved it by outlasting ${c.rivalTeam.city}.`,
          `With ${c.starPos} ${c.starName} executing cleanly, rival coaches admit ${c.team.city} is far tougher than preseason projections assumed.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) surges in Week ${c.week} fallout!`,
      }),
    },
    {
      id: 'ins_upset_2',
      build: (c) => ({
        badgeTag: 'LEAGUE INTEL',
        headline: `Inside the Upset: Rival Scouts Praise ${c.team.city} HC ${c.hcName} After Clipping ${c.rivalTeam.city}`,
        subhead: `${c.team.name} (${c.recLabel}) climbs Power Pulse behind fearless scheme tweaks.`,
        summary: `Pro scouts told ${c.hostOrWriter} that ${c.team.city}'s gameplan against ${c.rivalTeam.city} was a masterclass in situational preparation.`,
        fullParagraphs: [
          `NEW YORK — Multiple opposing scouts praised HC ${c.hcName}'s staff for disguising coverage shells and unleashing ${c.starPos} ${c.starName} in ${c.team.city}'s (${c.recLabel}) win over ${c.rivalTeam.city}.`,
          `GM ${c.gmName}'s roster now carries genuine momentum into the next stretch.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Scouts praise HC ${c.hcName} after ${c.team.city} upset!`,
      }),
    },
    {
      id: 'ins_upset_3',
      build: (c) => ({
        badgeTag: 'RISER ALERT',
        headline: `Stock Up: ${c.team.city} ${c.team.name} (${c.recLabel}) Emerge as ${c.stageLabel}'s Biggest Riser`,
        subhead: `Beating ${c.rivalTeam.city} vaulting ${c.team.city} into the thick of the ${c.team.conf} hunt.`,
        summary: `${c.hostOrWriter} tracks how ${c.team.city} (${c.recLabel}) flipped its narrative with a statement win over ${c.rivalTeam.city}.`,
        fullParagraphs: [
          `NEW YORK — Every season produces a surprise climber, and during ${c.stageLabel} that spotlight belongs to ${c.team.city} (${c.recLabel}).`,
          `Behind ${c.starPos} ${c.starName} and disciplined fourth-quarter football, ${c.team.city} has forced its way into the playoff bracket conversation.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) named week's biggest riser!`,
      }),
    },
    {
      id: 'ins_upset_4',
      build: (c) => ({
        badgeTag: 'SCOUTING WIRE',
        headline: `Executive Pulse: Why ${c.team.city}'s (${c.recLabel}) Win Over ${c.rivalTeam.city} Turned Heads`,
        subhead: `Physicality at the point of attack signals lasting growth for ${c.team.name}.`,
        summary: `GMs polled by ${c.hostOrWriter} saw sustainable trench play—not luck—behind ${c.team.city}'s (${c.recLabel}) upset.`,
        fullParagraphs: [
          `NEW YORK — League personnel directors rarely overreact to one box score, yet ${c.team.city}'s (${c.recLabel}) physical showing against ${c.rivalTeam.city} drew widespread respect.`,
          `${c.starPos} ${c.starName} looked poised against top competition as HC ${c.hcName}'s squad closed cleanly.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Execs impressed by ${c.team.city}'s (${c.recLabel}) trench win!`,
      }),
    },
    {
      id: 'ins_upset_5',
      build: (c) => ({
        badgeTag: 'BREAKING INTEL',
        headline: `Parity Strikes Again: ${c.team.city} (${c.recLabel}) Disrupts ${c.team.conf} Seeding Against ${c.rivalTeam.city}`,
        subhead: `Head-to-head tiebreakers shift across the conference during ${c.stageLabel}.`,
        summary: `${c.team.city}'s (${c.recLabel}) win over ${c.rivalTeam.city} reshaped the wildcard race and boosted ${c.starName}'s national profile.`,
        fullParagraphs: [
          `NEW YORK — In a league built on razor-thin margins, ${c.team.city} (${c.recLabel}) just delivered a result that scrambles ${c.team.conf} tiebreakers.`,
          `Opponents facing ${c.starPos} ${c.starName} and HC ${c.hcName} next will have zero excuse for taking them lightly.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) scrambles ${c.team.conf} seeding!`,
      }),
    },
  ],

  LOSING_SKID_HOT_SEAT: [
    {
      id: 'ins_skid_0',
      build: (c) => ({
        badgeTag: 'COACHING WATCH',
        headline: `League Whispers: Ownership Pressure Rising on ${c.team.city} (${c.recLabel}) After Sluggish Stretch`,
        subhead: `Sitting #${c.powerRank} in Power Pulse (${ptDiffFmt(c.ptDiff)} diff), ${c.team.name} needs a spark fast.`,
        summary: `Sources tell ${c.hostOrWriter} that ${c.team.city} (${c.recLabel}) leadership is closely evaluating scheme and roster adjustments.`,
        fullParagraphs: [
          `NEW YORK — Around the league's front offices, ${c.team.city} ${c.team.name}'s (${c.recLabel}) stumble has sparked quiet coaching and personnel chatter.`,
          `With a ${ptDiffFmt(c.ptDiff)} scoring margin despite talent like ${c.starPos} ${c.starName}, HC ${c.hcName} and GM ${c.gmName} are under mounting pressure to deliver a clean win.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Pressure mounts in ${c.team.city} (${c.recLabel}) after sluggish stretch!`,
      }),
    },
    {
      id: 'ins_skid_1',
      build: (c) => ({
        badgeTag: 'OWNER SUITE INTEL',
        headline: `Inside ${c.team.city}'s (${c.recLabel}) Slide: Rival Execs Monitor Potential Roster Pivot`,
        subhead: `Sub-.500 mark puts ${c.team.name} at a strategic fork during ${c.stageLabel}.`,
        summary: `${c.hostOrWriter} reports rival GMs are watching ${c.team.city} (${c.recLabel}) closely to see if veterans hit the trade market.`,
        fullParagraphs: [
          `NEW YORK — Whenever a proud club sits at ${c.recLabel} with a ${ptDiffFmt(c.ptDiff)} margin, rival front offices begin checking trade availability.`,
          `In ${c.team.city}, Owner ${c.team.ownerName} and GM ${c.gmName} want to see immediate competitive fire against ${c.rivalTeam.city}.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Rival GMs monitor ${c.team.city} (${c.recLabel}) amid slide!`,
      }),
    },
    {
      id: 'ins_skid_2',
      build: (c) => ({
        badgeTag: 'HOT SEAT REPORT',
        headline: `${c.hostOrWriter}: HC ${c.hcName} & ${c.team.city} (${c.recLabel}) Enter Crucial Evaluation Window`,
        subhead: `Next two weeks could shape long-term front-office decisions in ${c.team.city}.`,
        summary: `Sitting #${c.powerRank} in Power Pulse, ${c.team.city} (${c.recLabel}) is searching for discipline and locker-room urgency.`,
        fullParagraphs: [
          `NEW YORK — Sources familiar with ${c.team.city}'s building confirm that Owner ${c.team.ownerName} expects measurable progress from HC ${c.hcName} over the coming fortnight.`,
          `Cleaning up turnovers and maximizing ${c.starPos} ${c.starName} are the top mandates entering ${c.stageLabel}.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Crucial evaluation window opens for ${c.team.city} (${c.recLabel})!`,
      }),
    },
    {
      id: 'ins_skid_3',
      build: (c) => ({
        badgeTag: 'TURNAROUND WATCH',
        headline: `Can ${c.team.city} (${c.recLabel}) Stop the Bleeding? League Insiders Break Down What Went Wrong`,
        subhead: `Third-down struggles and ${ptDiffFmt(c.ptDiff)} differential weigh on ${c.team.name}.`,
        summary: `Scouts point to late-game breakdowns as the primary culprit behind ${c.team.city}'s (${c.recLabel}) frustrating start.`,
        fullParagraphs: [
          `NEW YORK — Pro scouts reviewing ${c.team.city} (${c.recLabel}) tape see flashes from ${c.starPos} ${c.starName}, overshadowed by costly situational mistakes.`,
          `HC ${c.hcName}'s staff is trimming playbook complexity to get players playing faster against ${c.rivalTeam.city}.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: Insiders break down ${c.team.city}'s (${c.recLabel}) slump!`,
      }),
    },
    {
      id: 'ins_skid_4',
      build: (c) => ({
        badgeTag: 'FRONT OFFICE PULSE',
        headline: `Restless Market: ${c.team.city} (${c.recLabel}) Front Office Feels Heat as ${c.team.div} Pulls Away`,
        subhead: `GM ${c.gmName} weighs depth-chart shakeups to jolt a flat locker room.`,
        summary: `With ${c.team.city} lagging at ${c.recLabel}, insiders expect increased snaps for young upside players if the skid lingers.`,
        fullParagraphs: [
          `NEW YORK — Falling to ${c.recLabel} in a ruthless ${c.team.div} forces rapid self-scouting. Inside ${c.team.city}, GM ${c.gmName} and HC ${c.hcName} are searching for sparks.`,
          `All eyes will be on ${c.team.city}'s body language from the opening series against ${c.rivalTeam.city}.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) front office weighs shakeups!`,
      }),
    },
    {
      id: 'ins_skid_5',
      build: (c) => ({
        badgeTag: 'PRESSURE INDEX',
        headline: `Pressure Index: ${c.team.city} ${c.team.name} (${c.recLabel}) Top Week ${c.week}'s Most-Watched Sideline`,
        subhead: `Owner ${c.team.ownerName} looks for answers after a ${ptDiffFmt(c.ptDiff)} scoring stretch.`,
        summary: `National observers are locked in on ${c.team.city} (${c.recLabel}) as HC ${c.hcName} tries to spark a mid-season rebound.`,
        fullParagraphs: [
          `NEW YORK — No sideline carries more Week ${c.week} intrigue than ${c.team.city} (${c.recLabel}), where a talented roster has yet to click consistently.`,
          `A crisp effort led by ${c.starPos} ${c.starName} would quiet the noise; another stumble only intensifies scrutiny.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) tops Week ${c.week} Pressure Index!`,
      }),
    },
  ],

  STAR_PERFORMANCE: [
    {
      id: 'ins_star_0',
      build: (c) => ({
        badgeTag: 'GVA ANALYTICS SCOOP',
        headline: `GVA Analytics Spotlight: ${c.starPos} ${c.starName} (${c.team.abbr}) Tops This Week's Efficiency Index`,
        subhead: `Posting ${c.statBlurb}, ${c.starName} leads all high-leverage snap value models.`,
        summary: `National Scouting Bureau telemetry flags ${c.team.city} ${c.starPos} ${c.starName} (${c.statBlurb}) as the league's premier weekly mismatch.`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — Latest Gridiron Value Added [GVA] tracking during ${c.stageLabel} puts ${c.team.city} ${c.starPos} ${c.starName} (${c.statBlurb}) at the top of the 32-team efficiency board.`,
          `Analysts note that ${c.team.city} (${c.recLabel}) generates explosive EPA whenever HC ${c.hcName} puts ${c.starName} in space.`,
        ],
        tickerLine: `📱 GVA ANALYTICS: ${c.starPos} ${c.starName} (${c.team.abbr} · ${c.statBlurb}) leads efficiency index!`,
      }),
    },
    {
      id: 'ins_star_1',
      build: (c) => ({
        badgeTag: 'STAT LEADER SCOOP',
        headline: `League Leader Watch: ${c.starName} (${c.team.abbr}) Putting Up Historic ${c.seasonYear} Pace`,
        subhead: `${c.starPos} ${c.starName} (${c.statBlurb}) headlines weekly personnel reports across the NFU.`,
        summary: `Pro scouts polled by ${c.hostOrWriter} marvel at ${c.starName}'s consistency (${c.statBlurb}) for ${c.team.city} (${c.recLabel}).`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — Live season stats confirm the eye test: ${c.starPos} ${c.starName} (${c.statBlurb}) is pacing the league at his position for ${c.team.city} (${c.recLabel}).`,
          `Opposing coordinators are committing extra help his way—and still surrendering big gains.`,
        ],
        tickerLine: `📱 STAT WATCH: ${c.starPos} ${c.starName} (${c.team.abbr}) paces league with ${c.statBlurb}!`,
      }),
    },
    {
      id: 'ins_star_2',
      build: (c) => ({
        badgeTag: 'TELEMETRY REPORT',
        headline: `Next-Level Numbers: How ${c.team.city}'s ${c.starName} (${c.statBlurb}) Breaks Defensive Models`,
        subhead: `GVA tracking highlights elite leverage wins for #${c.powerRank} ${c.team.city} (${c.recLabel}).`,
        summary: `Analytics departments across the ${c.team.conf} rank ${c.starPos} ${c.starName} (${c.starOvr} OVR) as their #1 gameplan headache.`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — Break down high-leverage third-down and red-zone telemetry during ${c.stageLabel}, and ${c.starPos} ${c.starName} (${c.statBlurb}) stands in a tier of his own.`,
          `${c.team.city} (${c.recLabel}) continues to reap massive dividends from his weekly reliability.`,
        ],
        tickerLine: `📱 TELEMETRY: ${c.starName} (${c.team.abbr}) tops high-leverage snap value chart!`,
      }),
    },
    {
      id: 'ins_star_3',
      build: (c) => ({
        badgeTag: 'AWARDS TRACKER',
        headline: `Insider Awards Poll: ${c.starPos} ${c.starName} (${c.team.abbr}) Gains Early First-Place Votes`,
        subhead: `With ${c.statBlurb}, ${c.team.city}'s centerpiece leads national awards buzz.`,
        summary: `Front-office voters surveyed by ${c.hostOrWriter} spotlighted ${c.starName} (${c.statBlurb}) as a prime ${c.seasonYear} honors frontrunner.`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — It's never too early for executive awards chatter, and ${c.team.city} ${c.starPos} ${c.starName} (${c.statBlurb}) is collecting glowing reviews.`,
          `If ${c.team.city} (${c.recLabel}) stays in the hunt, ${c.starName} will be tough to pass on the ballot.`,
        ],
        tickerLine: `📱 AWARDS POLL: ${c.starName} (${c.team.abbr}) surges in insider voting (${c.statBlurb})!`,
      }),
    },
    {
      id: 'ins_star_4',
      build: (c) => ({
        badgeTag: 'EFFICIENCY INDEX',
        headline: `GVA Telemetry: ${c.starName} & ${c.team.city} (${c.recLabel}) Lead League in High-Leverage Impact`,
        subhead: `Consistent production (${c.statBlurb}) separates ${c.team.name} in key moments.`,
        summary: `${c.hostOrWriter}'s weekly analytics release spotlights ${c.starPos} ${c.starName} for turning tough snaps into explosive gains.`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — Explosive plays win Sundays, and ${c.starPos} ${c.starName} (${c.statBlurb}) has become an automatic chain-mover for ${c.team.city} (${c.recLabel}).`,
          `Expect heavy double-team brackets as the schedule intensifies.`,
        ],
        tickerLine: `📱 GVA INDEX: ${c.starName} (${c.team.abbr}) leads league in clutch efficiency!`,
      }),
    },
    {
      id: 'ins_star_5',
      build: (c) => ({
        badgeTag: 'SCOUTING DESK',
        headline: `Pro Personnel Spotlight: Why ${c.starName} (${c.team.abbr}) Is Worth Every Cap Dollar`,
        subhead: `${c.statBlurb} validates ${c.team.city}'s investment in its ${c.starOvr}-OVR star.`,
        summary: `League evaluators rank ${c.starPos} ${c.starName} among the top surplus-value superstars in football during ${c.stageLabel}.`,
        fullParagraphs: [
          `NATIONAL SCOUTING BUREAU — Ask rival GMs which veteran contracts are delivering maximum ROI in ${c.seasonYear}, and ${c.team.city}'s ${c.starPos} ${c.starName} (${c.statBlurb}) tops the list.`,
          `His weekly dominance anchors ${c.team.city} (${c.recLabel}) on both tape and the stat sheet.`,
        ],
        tickerLine: `📱 SCOUTING DESK: ${c.starName} (${c.team.abbr}) delivers elite ROI (${c.statBlurb})!`,
      }),
    },
  ],

  TRADE_CAP_RUMOR: [
    {
      id: 'ins_trade_0',
      build: (c) => ({
        badgeTag: 'TRADE & CAP LEAK',
        headline: `${c.hostOrWriter}: Buyer ${c.team.city} (${c.recLabel}) Exploring Trade Talks With ${c.rivalTeam.city} (${c.rivalRecLabel})`,
        subhead: `Rival GMs monitor ${c.starPos} ${c.starName} (${c.starOvr} OVR) as club postures diverge.`,
        summary: `Cap analysts confirm ${c.team.city} (${c.recLabel}) is shopping future draft capital while ${c.rivalTeam.city} (${c.rivalRecLabel}) weighs veteran offers.`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — Back-channel GM texts accelerated during ${c.stageLabel}. Contending ${c.team.city} ${c.team.name} (${c.recLabel}) has explored adding veteran punch for a playoff run.`,
          `Across the table, ${c.rivalTeam.city} (${c.rivalRecLabel}) has fielded exploratory calls on ${c.starPos} ${c.starName} (${c.starOvr} OVR). Any deal would jolt the ${c.team.conf} race.`,
        ],
        tickerLine: `📱 ${c.hostOrWriter.toUpperCase()}: ${c.team.city} (${c.recLabel}) explores trade talks with ${c.rivalTeam.city}!`,
      }),
    },
    {
      id: 'ins_trade_1',
      build: (c) => ({
        badgeTag: 'DEADLINE BUZZ',
        headline: `Trade-Block Intel: ${c.rivalTeam.city} (${c.rivalRecLabel}) Field Calls on ${c.starPos} ${c.starName} From ${c.team.city}`,
        subhead: `Salary retention and Day-2 picks are the sticking points in early discussions.`,
        summary: `League sources tell ${c.hostOrWriter} that ${c.team.city} (${c.recLabel}) checked price tags on ${c.rivalTeam.city}'s veteran talent.`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — Cap-savvy contenders are working the phones early in ${c.stageLabel}. ${c.team.city} (${c.recLabel}) holds $${c.capSpaceM.toFixed(1)}M in flexibility and is probing seller rosters.`,
          `${c.rivalTeam.city} (${c.rivalRecLabel}) is listening closely on ${c.starPos} ${c.starName} if a strong pick package materializes.`,
        ],
        tickerLine: `📱 TRADE INTEL: ${c.rivalTeam.city} fields calls on ${c.starPos} ${c.starName} from ${c.team.city}!`,
      }),
    },
    {
      id: 'ins_trade_2',
      build: (c) => ({
        badgeTag: 'CAP WIRE',
        headline: `Cap Crunch & Opportunity: How ${c.team.city} (${c.recLabel}) Is Positioning for a Mid-Season Splash`,
        subhead: `GM ${c.gmName} balances $${c.capSpaceM.toFixed(1)}M space against ${c.rivalTeam.city}'s asking price.`,
        summary: `${c.hostOrWriter} breaks down how contending ${c.team.city} (${c.recLabel}) can absorb veteran salary without sacrificing next year's cap.`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — Creative salary retention has unlocked trade talks across the NFU. ${c.team.city} (${c.recLabel}) is actively exploring win-now reinforcements.`,
          `Sources say ${c.rivalTeam.city} (${c.rivalRecLabel}) could become a prime seller if their slide continues through ${c.stageLabel}.`,
        ],
        tickerLine: `📱 CAP WIRE: ${c.team.city} (${c.recLabel}) positions for mid-season trade splash!`,
      }),
    },
    {
      id: 'ins_trade_3',
      build: (c) => ({
        badgeTag: 'GM WHISPERS',
        headline: `GM Whispers: ${c.team.city} (${c.recLabel}) Among Aggressive Buyers Eyeing ${c.rivalTeam.city} Veterans`,
        subhead: `Playoff hopefuls hunt pass-rush and secondary depth before the trade window closes.`,
        summary: `Executives tell ${c.hostOrWriter} that ${c.team.city} (${c.recLabel}) has done homework on ${c.starPos} ${c.starName} and other rental stars.`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — With ${c.team.city} (${c.recLabel}) pushing for a high seed, GM ${c.gmName} isn't standing pat.`,
          `Exploratory talks with ${c.rivalTeam.city} (${c.rivalRecLabel}) highlight how aggressively buyers are hunting instant-impact veterans.`,
        ],
        tickerLine: `📱 GM WHISPERS: Contending ${c.team.city} (${c.recLabel}) hunts veteran rentals!`,
      }),
    },
    {
      id: 'ins_trade_4',
      build: (c) => ({
        badgeTag: 'MARKET PULSE',
        headline: `Seller's Market? ${c.rivalTeam.city} (${c.rivalRecLabel}) Sets High Pick Demand in Talks With ${c.team.city}`,
        subhead: `Multiple contenders inquiring on ${c.starPos} ${c.starName} drive up trade value.`,
        summary: `${c.hostOrWriter} reports ${c.rivalTeam.city} is holding out for premium draft capital from buyers like ${c.team.city} (${c.recLabel}).`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — Scarcity at premium positions has handed rebuilding clubs real leverage during ${c.stageLabel}.`,
          `${c.team.city} (${c.recLabel}) and other playoff hopefuls are weighing whether ${c.starPos} ${c.starName} is worth a prime Day-2 selection.`,
        ],
        tickerLine: `📱 MARKET PULSE: ${c.rivalTeam.city} holds firm on trade price for ${c.starName}!`,
      }),
    },
    {
      id: 'ins_trade_5',
      build: (c) => ({
        badgeTag: 'INSIDER SCOOP',
        headline: `Front-Office Chess: ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} Headline Week ${c.week} Trade Watch`,
        subhead: `Divergent standings records fuel active buyer-seller negotiations.`,
        summary: `As ${c.team.city} (${c.recLabel}) chases banners and ${c.rivalTeam.city} (${c.rivalRecLabel}) eyes future picks, insiders expect movement soon.`,
        fullParagraphs: [
          `FRONT OFFICE INSIDER — The gap between buyers and sellers is widening fast in Week ${c.week}. ${c.team.city} (${c.recLabel}) wants extra firepower for December.`,
          `Keep an eye on ${c.rivalTeam.city}'s ${c.starPos} ${c.starName} as GMs exchange formal trade frameworks.`,
        ],
        tickerLine: `📱 WEEK ${c.week} TRADE WATCH: ${c.team.city} & ${c.rivalTeam.city} headline buyer-seller buzz!`,
      }),
    },
  ],

  DIVISION_RIVALRY: [
    {
      id: 'ins_div_0',
      build: (c) => ({
        badgeTag: `${c.team.div.toUpperCase()} WATCH`,
        headline: `${c.team.div} Intelligence: ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} (${c.rivalRecLabel}) Locked in Arms Race`,
        subhead: `The tightest division race in football heats up behind ${c.starPos} ${c.starName}.`,
        summary: `Inside both war rooms, every scheme tweak is calibrated to win head-to-head ${c.team.div} tiebreakers.`,
        fullParagraphs: [
          `REGIONAL DESK — No division race is tighter during ${c.stageLabel} than the ${c.team.div}, where ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) are trading haymakers.`,
          `Led by ${c.starPos} ${c.starName}, ${c.team.city}'s staff has installed tailored packages aimed directly at ${c.rivalTeam.city}'s tendencies.`,
        ],
        tickerLine: `📱 ${c.team.div.toUpperCase()} WATCH: ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city} (${c.rivalRecLabel}) neck and neck!`,
      }),
    },
    {
      id: 'ins_div_1',
      build: (c) => ({
        badgeTag: `${c.team.div.toUpperCase()} INTEL`,
        headline: `Division Tiebreaker Alert: Why ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} Defines the ${c.team.div}`,
        subhead: `Separated by razor-thin margins, both clubs are loading up for the stretch run.`,
        summary: `${c.hostOrWriter} breaks down the coaching and health edges separating ${c.team.city} (${c.recLabel}) from ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
        fullParagraphs: [
          `REGIONAL DESK — Scouts tracking the ${c.team.div} say home-field advantage in January hinges on who wins the battle between ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}).`,
          `With ${c.starPos} ${c.starName} playing crisp football, expect fireworks every time these rivals collide.`,
        ],
        tickerLine: `📱 ${c.team.div.toUpperCase()} INTEL: ${c.team.abbr} vs. ${c.rivalTeam.abbr} tiebreaker looms large!`,
      }),
    },
    {
      id: 'ins_div_2',
      build: (c) => ({
        badgeTag: 'RIVALRY REPORT',
        headline: `War-Room Watch: How ${c.rivalTeam.city} (${c.rivalRecLabel}) Is Game-Planning to Catch ${c.team.city} (${c.recLabel})`,
        subhead: `${c.team.div} rivals study tape relentlessly as every Sunday shifts the standings.`,
        summary: `Insiders report ${c.rivalTeam.city}'s staff is laser-focused on solving ${c.team.city}'s (${c.recLabel}) offensive rhythm.`,
        fullParagraphs: [
          `REGIONAL DESK — Nothing fuels front-office urgency like chasing a division rival. ${c.rivalTeam.city} (${c.rivalRecLabel}) has circled ${c.team.city} (${c.recLabel}) as the benchmark in the ${c.team.div}.`,
          `Neutralizing ${c.starPos} ${c.starName} remains priority one for every coordinator in the division.`,
        ],
        tickerLine: `📱 RIVALRY REPORT: ${c.rivalTeam.city} eyes ${c.team.city} (${c.recLabel}) atop ${c.team.div}!`,
      }),
    },
    {
      id: 'ins_div_3',
      build: (c) => ({
        badgeTag: 'DIVISION PULSE',
        headline: `Tightest Race in the NFU: ${c.team.div} Comes Down to ${c.team.city} (${c.recLabel}) & ${c.rivalTeam.city}`,
        subhead: `Both clubs boast playoff-caliber rosters entering ${c.stageLabel}.`,
        summary: `${c.hostOrWriter} evaluates remaining schedules as ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) duel for the crown.`,
        fullParagraphs: [
          `REGIONAL DESK — If you want drama in ${c.seasonYear}, look straight at the ${c.team.div}. ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) refuse to blink.`,
          `HC ${c.hcName}'s ability to keep ${c.starPos} ${c.starName} and the trenches fresh could prove decisive.`,
        ],
        tickerLine: `📱 DIVISION PULSE: ${c.team.div} turns into two-team sprint (${c.team.abbr} vs. ${c.rivalTeam.abbr})!`,
      }),
    },
    {
      id: 'ins_div_4',
      build: (c) => ({
        badgeTag: 'PLAYOFF RACE',
        headline: `Inside the ${c.team.div} Sprint: ${c.team.city} (${c.recLabel}) Looks to Hold Off Surging ${c.rivalTeam.city}`,
        subhead: `Zero margin for error as division rivals trade weekly blows.`,
        summary: `League scouts view the ${c.team.div} showdown between ${c.team.city} and ${c.rivalTeam.city} as a preview of January football.`,
        fullParagraphs: [
          `REGIONAL DESK — Division crowns are earned in the trenches, and ${c.team.city} (${c.recLabel}) knows ${c.rivalTeam.city} (${c.rivalRecLabel}) won't back down.`,
          `Expect aggressive play-calling around ${c.starPos} ${c.starName} as both front offices chase a top-4 seed.`,
        ],
        tickerLine: `📱 PLAYOFF RACE: ${c.team.city} (${c.recLabel}) fends off ${c.rivalTeam.city} in ${c.team.div}!`,
      }),
    },
    {
      id: 'ins_div_5',
      build: (c) => ({
        badgeTag: 'CONFERENCE WATCH',
        headline: `${c.team.div} Chess Match: ${c.team.city} (${c.recLabel}) vs. ${c.rivalTeam.city} (${c.rivalRecLabel}) Takes Center Stage`,
        subhead: `GM ${c.gmName} and HC ${c.hcName} brace for a high-stakes division stretch.`,
        summary: `Execs across the ${c.team.conf} agree the winner of the ${c.team.div} battle will be battle-tested for the postseason.`,
        fullParagraphs: [
          `REGIONAL DESK — Iron sharpens iron in the ${c.team.div}, where ${c.team.city} (${c.recLabel}) and ${c.rivalTeam.city} (${c.rivalRecLabel}) keep raising the weekly bar.`,
          `With ${c.starPos} ${c.starName} healthy and locked in, ${c.team.city} likes its odds down the stretch.`,
        ],
        tickerLine: `📱 ${c.team.div.toUpperCase()} CHESS: ${c.team.abbr} (${c.recLabel}) vs. ${c.rivalTeam.abbr} (${c.rivalRecLabel})!`,
      }),
    },
  ],
};

export const NEWS_TEMPLATE_POOL: Record<
  NewsTemplateBucket,
  Record<NewsSituationalCategory, RegisteredTemplate[]>
> = {
  BEAT_PAPER: NEWSPAPER_TEMPLATES,
  SPORTS_RADIO: RADIO_TEMPLATES,
  INSIDER_SCOOP: INSIDER_TEMPLATES,
};

/**
 * Selects a non-repeating situational template strictly preventing:
 *  1) Any duplicate template within the same week (`usedThisWeek`), AND
 *  2) Any repeat from the 6-week rolling cooldown (`recentCooldownIds`),
 * while rotating deterministically across weeks so consecutive weeks NEVER print the same angle.
 */
export function selectNonRepeatingNewsTemplate(params: {
  bucket: NewsTemplateBucket;
  category: NewsSituationalCategory;
  ctx: NewsTemplateContext;
  usedThisWeek: Set<string>;
  recentCooldownIds: ReadonlySet<string>;
  rotationSalt: number;
}): RenderedNewsTemplate {
  const pool = NEWS_TEMPLATE_POOL[params.bucket][params.category];
  const n = pool.length;
  const startIdx = Math.abs(params.rotationSalt) % n;

  // Ordered candidate scan starting from deterministic weekly offset
  const ordered: RegisteredTemplate[] = [];
  for (let i = 0; i < n; i++) {
    ordered.push(pool[(startIdx + i) % n]);
  }

  // Tier 1: Neither used this week NOR in 6-week rolling cooldown
  let picked = ordered.find(
    (t) => !params.usedThisWeek.has(t.id) && !params.recentCooldownIds.has(t.id)
  );
  // Tier 2: Not used this week (if all 6 templates were somehow in cooldown)
  if (!picked) {
    picked = ordered.find((t) => !params.usedThisWeek.has(t.id));
  }
  // Tier 3: Fallback
  if (!picked) {
    picked = ordered[0];
  }

  params.usedThisWeek.add(picked.id);
  const rendered = picked.build(params.ctx);
  return {
    templateId: picked.id,
    ...rendered,
  };
}

/**
 * Updates the rolling 6-week news template cooldown array (capped at 48 IDs, <1 KB).
 */
export function appendNewsTemplateCooldown(
  prevCooldown: readonly string[] | undefined,
  emittedTemplateIds: readonly string[]
): string[] {
  const fresh = emittedTemplateIds.filter(Boolean);
  const merged = [...fresh, ...(prevCooldown || []).filter((id) => !fresh.includes(id))];
  return merged.slice(0, 48);
}
