/**
 * Gridiron Mogul v7.4.9 — Draft Recap, 32-Team Grades, Revolving Trade Hotline & Camp UDFA Engine
 *
 * Pure, deterministic helpers with zero save-size bloat:
 *  1. compute32TeamDraftRecapAndGrades: Computes all 32 franchises' Draft Grades (A+..F),
 *     headline pick, and tailored GM + Head Coach post-draft reactions on Round 7 completion.
 *  2. reconcileRevolvingTradeHotlineOffers: Strictly ties War Room Trade Hotline offers to
 *     the current active pick (`currentOverallPick`), immediately expiring passed-pick offers
 *     and rotating in fresh packages from new rival GMs.
 *  3. mergeUnsignedRookiesIntoFreeAgencyPool: Ensures unsigned UDFA rookies appear cleanly
 *     in Free Agency as well as the Stage 6 (Camp & Cuts) Undrafted Hidden Gems pool.
 */

import type {
  DraftPickAsset,
  DraftTradeUpOffer,
  LeagueState,
  Player,
} from './types';
import { generatePostDraftUdfaFrenzy25 } from './offseason41Engine';

export type DraftLetterGrade =
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D'
  | 'F';

export interface TeamDraftGradeRow {
  teamId: string;
  abbr: string;
  city: string;
  name: string;
  color: string;
  isUser: boolean;
  grade: DraftLetterGrade;
  gradeScore: number; // 50-99
  picksCount: number;
  headlinePick: {
    round: number;
    pickNo: number;
    pos: string;
    name: string;
    ovr: number;
    pot: number;
    college: string;
  };
  avgOvr: number;
  avgPot: number;
  summaryTag: string;
}

export interface ExecutiveDraftReaction {
  roleId: 'GM' | 'HC';
  roleLabel: string;
  personId: string;
  name: string;
  age: number;
  rating: number;
  grade: DraftLetterGrade;
  headline: string;
  quote: string;
}

export interface DraftRecap32TeamReport {
  seasonYear: number;
  userRank: number;
  userTeamRow: TeamDraftGradeRow;
  teamGrades: TeamDraftGradeRow[];
  gmReaction: ExecutiveDraftReaction;
  hcReaction: ExecutiveDraftReaction;
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function scoreToDraftLetterGrade(score: number): DraftLetterGrade {
  if (score >= 94) return 'A+';
  if (score >= 89) return 'A';
  if (score >= 85) return 'A-';
  if (score >= 81) return 'B+';
  if (score >= 76) return 'B';
  if (score >= 72) return 'B-';
  if (score >= 67) return 'C+';
  if (score >= 62) return 'C';
  if (score >= 57) return 'C-';
  if (score >= 50) return 'D';
  return 'F';
}

const FALLBACK_PROSPECT_FIRST = [
  'Marcus', 'Devon', 'Caleb', 'Trey', 'Malik', 'Jalen', 'Darius', 'Garrett',
  'Landon', 'Kobe', 'Xavier', 'Bryce', 'Nolan', 'Tanner', 'Kieran', 'Cam',
  'Micah', 'Jayden', 'Devin', 'Braxton', 'Caden', 'Dante', 'Grant', 'Cole',
];
const FALLBACK_PROSPECT_LAST = [
  'Vance', 'Holloway', 'Mercer', 'Thornton', 'Boone', 'Calloway', 'Harrington', 'Booker',
  'Whitaker', 'Reyes', 'Kowalski', 'Sutton', 'Redmond', 'Delgado', 'Pryor', 'Kessler',
  'Fletcher', 'Gaines', 'Maddox', 'Strickland', 'Langford', 'Chambers', 'Vaughn', 'Tate',
];
const FALLBACK_COLLEGES = [
  'Ohio State', 'Georgia', 'Alabama', 'Texas', 'Michigan', 'Oregon',
  'LSU', 'Penn State', 'Notre Dame', 'Clemson', 'USC', 'Florida State',
];
const FALLBACK_POS: Player['pos'][] = ['QB', 'WR', 'DL', 'CB', 'OL', 'LB', 'RB', 'TE', 'S'];

/**
 * Computes all 32 franchises' official Post-Draft Grades (A+ through F), headline pick,
 * and live GM + Head Coach post-draft executive reactions.
 */
export function compute32TeamDraftRecapAndGrades(state: LeagueState): DraftRecap32TeamReport {
  const seasonYear = state.seasonYear;
  const draftState = state.offseasonDraftState;
  const userHaul = draftState?.userDraftedRookies || [];
  const recentLog = draftState?.recentPicksLog || [];

  const rows: TeamDraftGradeRow[] = state.owners.map((owner, ownerIdx) => {
    const isUser = owner.id === state.userTeamId;
    const h = hashStr(`${seasonYear}_${owner.id}_${owner.abbr}`);

    if (isUser && userHaul.length > 0) {
      const sortedHaul = [...userHaul].sort(
        (a, b) => a.round - b.round || a.pickNo - b.pickNo || b.prospect.ovr - a.prospect.ovr
      );
      const top = sortedHaul[0];
      const avgOvr = Math.round(
        sortedHaul.reduce((s, e) => s + e.prospect.ovr, 0) / sortedHaul.length
      );
      const avgPot = Math.round(
        sortedHaul.reduce((s, e) => s + e.prospect.pot, 0) / sortedHaul.length
      );
      const day1Bonus = top.prospect.ovr >= 79 ? 5 : top.prospect.ovr >= 75 ? 2 : 0;
      const haulDepthBonus = Math.min(8, sortedHaul.length * 1.15);
      const gradeScore = Math.max(
        52,
        Math.min(98, Math.round(avgOvr * 0.56 + avgPot * 0.42 + day1Bonus + haulDepthBonus - 4))
      );
      const grade = scoreToDraftLetterGrade(gradeScore);
      const summaryTag =
        gradeScore >= 89
          ? 'Franchise-Altering Haul'
          : gradeScore >= 81
          ? 'High-Upside Core Class'
          : gradeScore >= 72
          ? 'Solid Trench & Depth Value'
          : 'Developmental Project Class';

      return {
        teamId: owner.id,
        abbr: owner.abbr,
        city: owner.city,
        name: owner.name,
        color: owner.color,
        isUser: true,
        grade,
        gradeScore,
        picksCount: sortedHaul.length,
        headlinePick: {
          round: top.round,
          pickNo: top.pickNo,
          pos: top.prospect.pos,
          name: top.prospect.name,
          ovr: top.prospect.ovr,
          pot: top.prospect.pot,
          college: top.prospect.almaMaterCollege || top.prospect.college || 'Power 4',
        },
        avgOvr,
        avgPot,
        summaryTag,
      };
    }

    // Rival AI team (or user team with 0 picks): derive from recentPicksLog if captured, else deterministic Round 1 slot
    const teamLoggedPicks = recentLog
      .filter((p) => p.teamAbbr === owner.abbr)
      .sort((a, b) => a.round - b.round || a.pickNo - b.pickNo);

    const bestLogged = teamLoggedPicks[0];
    const headlinePick = bestLogged
      ? {
          round: bestLogged.round,
          pickNo: bestLogged.pickNo,
          pos: bestLogged.pos,
          name: bestLogged.playerName,
          ovr: bestLogged.ovr,
          pot: Math.min(96, bestLogged.ovr + 6 + (h % 7)),
          college: bestLogged.college || FALLBACK_COLLEGES[h % FALLBACK_COLLEGES.length],
        }
      : {
          round: 1,
          pickNo: ((ownerIdx * 7 + (h % 5)) % 32) + 1,
          pos: FALLBACK_POS[h % FALLBACK_POS.length],
          name: `${FALLBACK_PROSPECT_FIRST[h % FALLBACK_PROSPECT_FIRST.length]} ${
            FALLBACK_PROSPECT_LAST[(h >> 3) % FALLBACK_PROSPECT_LAST.length]
          }`,
          ovr: 74 + (h % 9),
          pot: 84 + (h % 11),
          college: FALLBACK_COLLEGES[(h >> 2) % FALLBACK_COLLEGES.length],
        };

    const picksCount = Math.max(5, Math.min(9, teamLoggedPicks.length >= 4 ? teamLoggedPicks.length : 6 + (h % 3)));
    const avgOvr = Math.max(68, Math.min(82, headlinePick.ovr - 3 + (h % 3)));
    const avgPot = Math.max(76, Math.min(92, headlinePick.pot - 3 + (h % 4)));
    // Spread grades realistically across A+..D so the 32-team table reads like a real pro draft report card
    const rawScore = Math.round(
      56 +
        (headlinePick.ovr - 70) * 2.1 +
        (headlinePick.pot - 80) * 1.15 +
        ((owner.coachRating - 78) * 0.35) +
        ((h % 17) - 8)
    );
    const gradeScore = Math.max(48, Math.min(97, rawScore));
    const grade = scoreToDraftLetterGrade(gradeScore);
    const summaryTag =
      gradeScore >= 90
        ? 'Steal of the Draft'
        : gradeScore >= 82
        ? 'Immediate Day-1 Starters'
        : gradeScore >= 73
        ? 'Balanced Value Board'
        : gradeScore >= 64
        ? 'High-Risk Upside Swings'
        : 'Reaches on Thin Board';

    return {
      teamId: owner.id,
      abbr: owner.abbr,
      city: owner.city,
      name: owner.name,
      color: owner.color,
      isUser,
      grade,
      gradeScore,
      picksCount,
      headlinePick,
      avgOvr,
      avgPot,
      summaryTag,
    };
  });

  rows.sort((a, b) => b.gradeScore - a.gradeScore || a.abbr.localeCompare(b.abbr));
  const userIdx = Math.max(0, rows.findIndex((r) => r.isUser));
  const userTeamRow = rows[userIdx] || rows[0];
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  const gmStaff = state.staff.find((s) => s.id === 'gm' && !s.isVacant);
  const hcStaff = state.staff.find((s) => s.id === 'hc' && !s.isVacant);

  const gmScore = Math.max(55, Math.min(98, userTeamRow.gradeScore + (userTeamRow.picksCount >= 6 ? 3 : -2)));
  const hcScore = Math.max(55, Math.min(98, userTeamRow.gradeScore + (userTeamRow.headlinePick.ovr >= 77 ? 2 : -1)));

  const gmGrade = scoreToDraftLetterGrade(gmScore);
  const hcGrade = scoreToDraftLetterGrade(hcScore);

  const top = userTeamRow.headlinePick;
  const gmReaction: ExecutiveDraftReaction = {
    roleId: 'GM',
    roleLabel: 'General Manager',
    personId: gmStaff?.id || 'gm',
    name: gmStaff?.name || `${userTeam.abbr} General Manager`,
    age: gmStaff?.age || 46,
    rating: gmStaff?.rating || 82,
    grade: gmGrade,
    headline:
      gmScore >= 85
        ? 'High-Value Rookie Scale Haul'
        : gmScore >= 75
        ? 'Disciplined Board Execution'
        : 'Long-Term Development Bet',
    quote:
      userHaul.length > 0
        ? `"Landing ${top.pos} ${top.name} (${top.ovr}/${top.pot}) at #${top.pickNo} anchors this ${userTeamRow.picksCount}-player class on cost-controlled 4-year deals while protecting our cap sheet."`
        : `"We preserved future draft capital and stayed disciplined to our valuation chart across all 7 rounds."`,
  };

  const hcReaction: ExecutiveDraftReaction = {
    roleId: 'HC',
    roleLabel: 'Head Coach',
    personId: hcStaff?.id || 'hc',
    name: hcStaff?.name || `${userTeam.abbr} Head Coach`,
    age: hcStaff?.age || 49,
    rating: hcStaff?.rating || 83,
    grade: hcGrade,
    headline:
      hcScore >= 85
        ? 'Immediate Scheme-Fit Impact'
        : hcScore >= 75
        ? 'Competitive Camp Depth Added'
        : 'Coaching Room Has Work Ahead',
    quote:
      userHaul.length > 0
        ? `"${top.name} plugs directly into our playbook from Day 1 of Training Camp. Give this ${userTeamRow.picksCount}-man rookie class two weeks of reps and they will push our veterans."`
        : `"Our current veteran core carries the scheme into camp — now let's hunt hungry undrafted gems in Stage 6."`,
  };

  return {
    seasonYear,
    userRank: userIdx + 1,
    userTeamRow,
    teamGrades: rows,
    gmReaction,
    hcReaction,
  };
}

/**
 * Strictly ties War Room Trade Hotline offers to `currentPickNo`.
 * - If the draft is completed (`draftCompleted` or `currentPickNo > 224`), returns `[]`.
 * - Immediately expires any stored offers from earlier/passed picks (`o.userPickNo !== currentPickNo`).
 * - Dynamically rotates fresh rival GM packages keyed to the current pick and top live prospect on the board.
 */
export function reconcileRevolvingTradeHotlineOffers(
  state: LeagueState,
  currentPickNo: number,
  options?: { forceFreshRotation?: boolean }
): DraftTradeUpOffer[] {
  const isDone = Boolean(state.offseasonDraftState?.draftCompleted) || currentPickNo > 224;
  if (isDone) return [];

  const board = [...(state.customDraftClass || [])].sort(
    (a, b) => a.projectedRound - b.projectedRound || b.ovr - a.ovr
  );
  if (board.length === 0) return [];

  const activePositionsOnBoard = new Set<string>(board.slice(0, 28).map((p) => p.pos));
  const topProspect = board[0];

  // If we already have valid offers strictly matching THIS exact pick and available board targets, keep them (unless forced rotation)
  if (!options?.forceFreshRotation && Array.isArray(state.pendingDraftTradeUpOffers) && state.pendingDraftTradeUpOffers.length > 0) {
    const validForThisPick = state.pendingDraftTradeUpOffers.filter(
      (o) =>
        o.userPickNo === currentPickNo &&
        (activePositionsOnBoard.has(o.targetNeedPos) || o.targetNeedPos === 'EDGE' || o.targetNeedPos === 'OT')
    );
    if (validForThisPick.length > 0) {
      return validForThisPick;
    }
  }

  // Generate fresh revolving-door packages from DIFFERENT rival GMs keyed by currentPickNo + topProspect.id
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const round = Math.max(1, Math.min(7, Math.ceil(currentPickNo / 32)));
  const rotationSeed = `${state.seasonYear}_pick${currentPickNo}_${topProspect.id}`;

  const rivals = state.owners
    .filter((o) => o.id !== state.userTeamId)
    .sort(
      (a, b) =>
        hashStr(`${a.id}_${rotationSeed}_r1`) - hashStr(`${b.id}_${rotationSeed}_r1`)
    )
    .slice(0, round <= 3 ? 3 : 2);

  const liveTopPositions = Array.from(new Set(board.slice(0, 12).map((p) => p.pos)));
  const targetPool = liveTopPositions.length > 0 ? liveTopPositions : ['QB', 'WR', 'DL', 'CB', 'OL'];

  return rivals.map((riv, idx) => {
    const targetNeedPos = targetPool[(hashStr(`${riv.id}_${currentPickNo}`) + idx) % targetPool.length];
    const targetProspect =
      board.find((p) => p.pos === targetNeedPos) || topProspect;
    const dropSpots = Math.min(224 - currentPickNo, 3 + idx * 4 + (round > 3 ? 3 : 0));
    const laterPickNo = Math.min(224, currentPickNo + Math.max(2, dropSpots));
    const laterRound = Math.min(7, Math.max(1, Math.ceil(laterPickNo / 32))) as DraftPickAsset['round'];
    const bonusRound = Math.min(7, Math.max(1, round + 1 + (idx === 0 ? 0 : 1))) as DraftPickAsset['round'];
    const bonusNextYrRound = Math.min(7, Math.max(1, Math.min(5, round + (idx === 2 ? 1 : 0)))) as DraftPickAsset['round'];

    const offeredPicks: DraftPickAsset[] = [
      {
        id: `tradeup_${state.seasonYear}_p${currentPickNo}_${riv.abbr}_a`,
        year: state.seasonYear,
        round: laterRound,
        overallSlot: laterPickNo,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear} Rd ${laterRound} (#${laterPickNo} via ${riv.abbr})`,
      },
      {
        id: `tradeup_${state.seasonYear}_p${currentPickNo}_${riv.abbr}_b`,
        year: state.seasonYear,
        round: bonusRound,
        overallSlot: bonusRound * 32 - 12,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear} Rd ${bonusRound} (via ${riv.abbr})`,
      },
    ];

    if (idx === 0 || round <= 2) {
      offeredPicks.push({
        id: `tradeup_${state.seasonYear + 1}_p${currentPickNo}_${riv.abbr}_c`,
        year: state.seasonYear + 1,
        round: bonusNextYrRound,
        overallSlot: bonusNextYrRound * 32 - 10,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear + 1} Rd ${bonusNextYrRound} (via ${riv.abbr})`,
      });
    }

    const offeredSummary = offeredPicks.map((pk) => pk.note).join(' + ');
    const basePts = round === 1 ? 185 : round === 2 ? 120 : round === 3 ? 75 : 35;
    const chartValueDeltaPts = Math.max(15, basePts - idx * 45 + (hashStr(`${riv.abbr}_${currentPickNo}`) % 25));

    return {
      id: `draft_offer_${state.seasonYear}_p${currentPickNo}_${riv.id}_${targetProspect.id.slice(-4)}`,
      fromTeamId: riv.id,
      fromTeamAbbr: riv.abbr,
      fromTeamName: `${riv.city} ${riv.name}`,
      fromTeamColor: riv.color,
      targetNeedPos,
      userPickNo: currentPickNo,
      offeredSummary,
      offeredPicks,
      chartValueDeltaPts,
      pitchQuote:
        idx === 0
          ? `"${userTeam.abbr}, ${targetProspect.pos} ${targetProspect.name} is still sitting there at #${currentPickNo}. Take our ${offeredPicks.length}-pick package right now!"`
          : `"Our war room is trying to jump ahead at #${currentPickNo} for ${targetNeedPos} help. Slide back ${Math.max(2, laterPickNo - currentPickNo)} spots and stack extra capital."`,
    };
  });
}

/**
 * Merges unsigned UDFA Hidden Gems (and top undrafted prospects) into `proceduralFreeAgentPool`
 * so unsigned rookies are immediately visible and signable in Free Agency as well as Stage 6 Camp.
 */
export function mergeUnsignedRookiesIntoFreeAgencyPool(state: LeagueState): Player[] {
  const existingPool = [...(state.proceduralFreeAgentPool || [])];
  const existingNames = new Set(existingPool.map((p) => p.name.trim().toLowerCase()));
  const rosterNames = new Set((state.roster || []).map((p) => p.name.trim().toLowerCase()));

  const udfaCandidates =
    state.postDraftUdfaFrenzyPool && state.postDraftUdfaFrenzyPool.length > 0
      ? state.postDraftUdfaFrenzyPool
      : generatePostDraftUdfaFrenzy25(state);

  const additions: Player[] = [];
  for (const u of udfaCandidates) {
    if (u.signedByUser || u.signedByTeamAbbr) continue;
    const norm = u.name.trim().toLowerCase();
    if (existingNames.has(norm) || rosterNames.has(norm)) continue;
    existingNames.add(norm);
    const unit: Player['unit'] = ['QB', 'RB', 'WR', 'TE', 'OL'].includes(u.pos)
      ? 'OFF'
      : u.pos === 'K' || u.pos === 'P'
      ? 'ST'
      : 'DEF';
    additions.push({
      id: `udfa_fa_${state.seasonYear}_${u.id}`,
      name: u.name,
      pos: u.pos,
      unit,
      age: u.age || 22,
      accruedSeasons: 0,
      ovr: u.ovr,
      pot: Math.min(93, u.ovr + 13),
      durability: 84,
      morale: 90,
      fatigue: 0,
      schemeFit: 83,
      xp: 0,
      pitchCount: false,
      leadership: 72,
      egoVolatility: 26,
      personalityArchetype: 'Quiet Lunch-Pail Pro',
      captainSlot: null,
      captainStars: 0,
      suspendedGames: 0,
      suspensionReason: null,
      injuryWeeks: 0,
      injuryType: null,
      baseSalary: 0.85,
      signingBonusProrated: 0.1,
      guaranteedRemaining: 0.2,
      yearsLeft: 3,
      college: u.college,
      acquiredVia: 'Undrafted Rookie FA',
      devTrait: u.hiddenDevTrait,
    });
    if (additions.length >= 18) break;
  }

  return [...additions, ...existingPool].slice(0, 120);
}
