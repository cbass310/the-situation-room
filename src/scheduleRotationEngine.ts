/**
 * Gridiron Mogul v7.5.0 — True NFL 17-Game Annual Rotating Schedule Generator
 *
 * Implements the authentic 32-team pro-football annual scheduling formula:
 *  - 6 Divisional games (home & away vs. 3 division rivals; Week 18 always divisional)
 *  - 4 Intra-Conference rotation games (3-year division cycle: 2 home, 2 away)
 *  - 4 Inter-Conference rotation games (4-year division cycle: 2 home, 2 away)
 *  - 2 Intra-Conference placement games (same prior-year division rank from remaining 2 conference divisions: 1 home, 1 away)
 *  - 1 Inter-Conference 17th game (same prior-year rank from opposite-conference division played 2 yrs prior;
 *    conferences alternate 9 home / 8 away each season)
 *  - 1 Bye Week per team strictly inside Weeks 5-14, with year-seeded randomized weekly ordering
 *    and primetime broadcast slot assignment so no two seasons ever repeat the same schedule.
 */

import type { BroadcastSlotId, FranchiseOwner, ScheduledGame } from './types';

export interface SchedulePairing {
  homeId: string;
  awayId: string;
  isDivisional: boolean;
  category: 'DIV' | 'INTRA_ROT' | 'INTER_ROT' | 'INTRA_PLACE' | 'GAME_17';
}

export interface ScheduleGeneratorOptions {
  eighteenGameSeason?: boolean;
  seasonYear?: number;
  seedOffset?: number;
}

function seededRng(seedInput: number): () => number {
  let s = (seedInput >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Generates the exact 18-week (17 games + 1 Bye in Weeks 5-14) or 20-week (18 games + 2 Byes)
 * rotating NFL-formula schedule for all 32 base franchises (plus optional expansion clubs).
 */
export function buildRotatingNflSchedule(
  teams: FranchiseOwner[],
  options?: ScheduleGeneratorOptions
): ScheduledGame[][] {
  const is18Game = Boolean(options?.eighteenGameSeason);
  const seasonYear = options?.seasonYear ?? 2026;
  const finaleWeek = is18Game ? 20 : 18;
  const yearIndex = Math.max(0, seasonYear - 2026);
  const rand = seededRng(seasonYear * 7919 + (options?.seedOffset ?? 0) * 104729 + 31337);

  const base32 = teams.slice(0, 32);

  // Sort each division's 4 teams by prior-year finish (wins desc -> point diff desc -> ovr desc -> abbr)
  // so intra-conference placement (2G) and 17th-game inter-conference placement (1G) match same-place finishers!
  const divMap: Record<string, FranchiseOwner[]> = {};
  for (const t of base32) {
    if (!divMap[t.div]) divMap[t.div] = [];
    divMap[t.div].push(t);
  }
  const rankedDivs: Record<string, string[]> = {};
  Object.keys(divMap).forEach((dk) => {
    const sorted = [...divMap[dk]].sort(
      (a, b) =>
        (b.wins || 0) - (a.wins || 0) ||
        ((b.pf || 0) - (b.pa || 0)) - ((a.pf || 0) - (a.pa || 0)) ||
        b.ovr - a.ovr ||
        a.abbr.localeCompare(b.abbr)
    );
    rankedDivs[dk] = sorted.map((t) => t.id);
  });

  const divKeys = Object.keys(rankedDivs).sort();
  const agcDivs = divKeys.filter((d) => d.startsWith('AGC')).slice(0, 4);
  const ngcDivs = divKeys.filter((d) => d.startsWith('NGC') || d.startsWith('NFU')).slice(0, 4);

  // Helper: build 4 disjoint perfect matchings (each 4 games) between division A (4 teams) and division B (4 teams)
  // with exact 2 Home / 2 Away per team, flipping home/away on alternating cycle parity!
  const buildBipartite4Rounds = (
    divA: string[],
    divB: string[],
    flipHome: boolean,
    category: 'INTRA_ROT' | 'INTER_ROT'
  ): SchedulePairing[][] => {
    const rounds: SchedulePairing[][] = [];
    for (let r = 0; r < 4; r++) {
      const pairs: SchedulePairing[] = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + r) % 4;
        // r in {0, 1} -> A hosts (2 home); r in {2, 3} -> B hosts (2 away), flipped when flipHome is true
        const aIsHome = flipHome ? r >= 2 : r < 2;
        pairs.push({
          homeId: aIsHome ? divA[i] : divB[j],
          awayId: aIsHome ? divB[j] : divA[i],
          isDivisional: false,
          category,
        });
      }
      rounds.push(pairs);
    }
    return rounds;
  };

  // ============================================================================
  // 1. 6 DIVISIONAL ROUNDS (3 Home, 3 Away for every team; Round 6 locked to Finale Week!)
  // ============================================================================
  const divPatterns: Array<[[number, number], [number, number]]> = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
  ];
  const divPatternOrder = shuffleWithRng([0, 1, 2], rand);
  const divisionalRounds: SchedulePairing[][] = [];
  for (let pass = 0; pass < 2; pass++) {
    for (const pIdx of divPatternOrder) {
      const pat = divPatterns[pIdx];
      const roundGames: SchedulePairing[] = [];
      for (const dk of divKeys) {
        const arr = rankedDivs[dk];
        for (const [a, b] of pat) {
          const flip = pass === 1;
          roundGames.push({
            homeId: flip ? arr[b] : arr[a],
            awayId: flip ? arr[a] : arr[b],
            isDivisional: true,
            category: 'DIV',
          });
        }
      }
      divisionalRounds.push(roundGames);
    }
  }
  // Reserve the final divisional round strictly for Week 18 (or Week 20 in 18-game mode)
  const finaleDivisionalRound = divisionalRounds.pop()!; // 16 divisional games

  // ============================================================================
  // 2. 4 INTRA-CONFERENCE ROTATION GAMES (3-Year Cycle: 2 Home, 2 Away)
  // ============================================================================
  const intraCycle = yearIndex % 3;
  const intraFlip = Math.floor(yearIndex / 3) % 2 === 1;
  // Exact 3-year cycle of pairing the 4 divisions within each conference:
  // Cycle 0: (0,1) & (2,3) | Cycle 1: (0,2) & (1,3) | Cycle 2: (0,3) & (1,2)
  const intraPairIndices: Array<[number, number]> =
    intraCycle === 0
      ? [[0, 1], [2, 3]]
      : intraCycle === 1
      ? [[0, 2], [1, 3]]
      : [[0, 3], [1, 2]];

  // 4 disjoint 8-team clusters (2 in AGC, 2 in NGC) for staggered Bye #1 block in Weeks 5-14!
  const intraClusters: Array<{ divA: string; divB: string; rounds: SchedulePairing[][] }> = [
    ...intraPairIndices.map(([a, b]) => ({
      divA: agcDivs[a],
      divB: agcDivs[b],
      rounds: shuffleWithRng(
        buildBipartite4Rounds(rankedDivs[agcDivs[a]], rankedDivs[agcDivs[b]], intraFlip, 'INTRA_ROT'),
        rand
      ),
    })),
    ...intraPairIndices.map(([a, b]) => ({
      divA: ngcDivs[a],
      divB: ngcDivs[b],
      rounds: shuffleWithRng(
        buildBipartite4Rounds(rankedDivs[ngcDivs[a]], rankedDivs[ngcDivs[b]], intraFlip, 'INTRA_ROT'),
        rand
      ),
    })),
  ];

  // Expand the 4 intra-conf rounds across 5 weeks (4 staggered Bye weeks of 12 games + 1 full 16-game week)
  // Every team plays all 4 intra-conf rotation opponents AND gets EXACTLY 1 Bye Week!
  const clusterOrderForBye = shuffleWithRng([0, 1, 2, 3], rand);
  const byeBlock5Weeks: SchedulePairing[][] = [];
  const cursors = [0, 0, 0, 0];
  for (let slot = 0; slot < 5; slot++) {
    const byeClusterIdx = slot < 4 ? clusterOrderForBye[slot] : -1;
    const wkGames: SchedulePairing[] = [];
    for (let c = 0; c < 4; c++) {
      if (c === byeClusterIdx) continue; // These 8 teams take their official Bye Week
      const rIdx = cursors[c]++;
      wkGames.push(...intraClusters[c].rounds[rIdx]);
    }
    byeBlock5Weeks.push(wkGames);
  }
  // Separate the 4 bye weeks (12 games each -> placed strictly in Weeks 5-14) from the 5th full week (16 games)
  const byeWeeksOnly = byeBlock5Weeks.slice(0, 4);
  const intraExtraFullWeek = byeBlock5Weeks[4];

  // ============================================================================
  // 3. 4 INTER-CONFERENCE ROTATION GAMES (4-Year Cycle: 2 Home, 2 Away)
  // ============================================================================
  const interCycle = yearIndex % 4;
  const interFlip = Math.floor(yearIndex / 4) % 2 === 1;
  const interClusters = [0, 1, 2, 3].map((d) => {
    const ngcIdx = (d + interCycle) % 4;
    return {
      rounds: shuffleWithRng(
        buildBipartite4Rounds(
          rankedDivs[agcDivs[d]],
          rankedDivs[ngcDivs[ngcIdx]],
          interFlip,
          'INTER_ROT'
        ),
        rand
      ),
    };
  });

  const interFullWeeks: SchedulePairing[][] = [];
  const interByeWeeksExtra: SchedulePairing[][] = [];
  if (!is18Game) {
    for (let r = 0; r < 4; r++) {
      interFullWeeks.push(interClusters.flatMap((c) => c.rounds[r]));
    }
  } else {
    // 18-Game / 20-Week CBA Mode: expand inter-conf into 5 weeks (giving every team Bye #2 cleanly)
    const interByeOrder = shuffleWithRng([0, 1, 2, 3], rand);
    const iCursors = [0, 0, 0, 0];
    for (let slot = 0; slot < 5; slot++) {
      const byeC = slot < 4 ? interByeOrder[slot] : -1;
      const wkGames: SchedulePairing[] = [];
      for (let c = 0; c < 4; c++) {
        if (c === byeC) continue;
        wkGames.push(...interClusters[c].rounds[iCursors[c]++]);
      }
      if (slot < 4) interByeWeeksExtra.push(wkGames);
      else interFullWeeks.push(wkGames);
    }
  }

  // ============================================================================
  // 4. 2 INTRA-CONFERENCE PLACEMENT GAMES (Same Rank vs. Remaining 2 Divisions: EXACT 1 Home, 1 Away)
  // ============================================================================
  // Directed 4-cycle decomposition guarantees EVERY division hosts exactly 1 and visits exactly 1!
  const directedPlacementPairs: Array<Array<[number, number]>> =
    intraCycle === 0
      ? [
          [[0, 2], [1, 3]], // 0 hosts 2, 1 hosts 3
          [[2, 1], [3, 0]], // 2 hosts 1, 3 hosts 0
        ]
      : intraCycle === 1
      ? [
          [[0, 1], [2, 3]], // 0 hosts 1, 2 hosts 3
          [[1, 2], [3, 0]], // 1 hosts 2, 3 hosts 0
        ]
      : [
          [[0, 1], [3, 2]], // 0 hosts 1, 3 hosts 2
          [[1, 3], [2, 0]], // 1 hosts 3, 2 hosts 0
        ];
  const placementRounds: SchedulePairing[][] = directedPlacementPairs.map((pairs) => {
    const roundGames: SchedulePairing[] = [];
    for (const confDivs of [agcDivs, ngcDivs]) {
      for (const [hostIdx, awayIdx] of pairs) {
        const hostDiv = rankedDivs[confDivs[hostIdx]];
        const awayDiv = rankedDivs[confDivs[awayIdx]];
        for (let rank = 0; rank < 4; rank++) {
          roundGames.push({
            homeId: hostDiv[rank],
            awayId: awayDiv[rank],
            isDivisional: false,
            category: 'INTRA_PLACE',
          });
        }
      }
    }
    return roundGames;
  });

  // ============================================================================
  // 5. 1 INTER-CONFERENCE 17TH GAME (Opposite-Conf Division Played 2 Years Prior)
  //    Conferences alternate 9 Home / 8 Away every single season!
  // ============================================================================
  const game17Shift = (interCycle + 2) % 4;
  const agcHosts17th = yearIndex % 2 === 0; // Even seasons: AGC 9H/8A; Odd seasons: NGC 9H/8A!
  const game17Round: SchedulePairing[] = [];
  for (let d = 0; d < 4; d++) {
    const agcArr = rankedDivs[agcDivs[d]];
    const ngcArr = rankedDivs[ngcDivs[(d + game17Shift) % 4]];
    for (let rank = 0; rank < 4; rank++) {
      game17Round.push({
        homeId: agcHosts17th ? agcArr[rank] : ngcArr[rank],
        awayId: agcHosts17th ? ngcArr[rank] : agcArr[rank],
        isDivisional: false,
        category: 'GAME_17',
      });
    }
  }

  // Optional 18th Game for Expanded 18-Game CBA Mode (rank-matched vs. shift + 1 inter-conf division, opposite host)
  const game18Round: SchedulePairing[] = [];
  if (is18Game) {
    const game18Shift = (interCycle + 1) % 4;
    for (let d = 0; d < 4; d++) {
      const agcArr = rankedDivs[agcDivs[d]];
      const ngcArr = rankedDivs[ngcDivs[(d + game18Shift) % 4]];
      for (let rank = 0; rank < 4; rank++) {
        game18Round.push({
          homeId: agcHosts17th ? ngcArr[rank] : agcArr[rank],
          awayId: agcHosts17th ? agcArr[rank] : ngcArr[rank],
          isDivisional: false,
          category: 'GAME_17',
        });
      }
    }
  }

  // ============================================================================
  // 6. ASSEMBLE ALL WEEKS: RANDOMIZE WEEKLY ORDER + LOCK BYES IN WEEKS 5-14 + FINALE DIVISIONAL
  // ============================================================================
  const fullPool: SchedulePairing[][] = shuffleWithRng(
    [
      ...divisionalRounds, // 5 divisional rounds
      intraExtraFullWeek, // 1 full intra-conf round
      ...interFullWeeks, // 4 inter-conf rounds (or 1 in 18G mode)
      ...placementRounds, // 2 intra-conf placement rounds
      game17Round, // 1 inter-conf 17th game round
      ...(is18Game ? [game18Round] : []),
    ],
    rand
  );

  // Pick 4 distinct bye week numbers strictly inside Weeks 5..14 (avoiding Week 12 Thanksgiving so all 32 teams can play Thanksgiving!)
  const candidateByeWeeks = is18Game
    ? [5, 6, 7, 8, 9, 10, 11, 13, 14, 15]
    : [5, 6, 7, 8, 9, 10, 11, 13, 14];
  const chosenByeWeeks = shuffleWithRng(candidateByeWeeks, rand).slice(
    0,
    is18Game ? 8 : 4
  );
  const byeWeekSlotMap = new Map<number, SchedulePairing[]>();
  const allByeRounds = is18Game
    ? [...byeWeeksOnly, ...interByeWeeksExtra]
    : byeWeeksOnly;
  chosenByeWeeks.forEach((wkNum, i) => {
    byeWeekSlotMap.set(wkNum, allByeRounds[i]);
  });

  const orderedWeeks: SchedulePairing[][] = [];
  let fullIdx = 0;
  for (let w = 1; w <= finaleWeek; w++) {
    if (w === finaleWeek) {
      orderedWeeks.push(shuffleWithRng(finaleDivisionalRound, rand));
    } else if (byeWeekSlotMap.has(w)) {
      orderedWeeks.push(shuffleWithRng(byeWeekSlotMap.get(w)!, rand));
    } else {
      orderedWeeks.push(shuffleWithRng(fullPool[fullIdx++] || [], rand));
    }
  }

  // ============================================================================
  // 7. ASSIGN PRIMETIME & HOLIDAY BROADCAST SLOTS (ROTATING PER SEASON YEAR)
  // ============================================================================
  const userTeam = teams.find((t) => t.isUser);
  // Rotate user's primetime weeks every season so SNF/MNF/TNF/4:25 slots feel fresh each year!
  const userActiveWeeks = orderedWeeks
    .map((games, idx) => ({
      wk: idx + 1,
      hasUser: userTeam
        ? games.some((g) => g.homeId === userTeam.id || g.awayId === userTeam.id)
        : true,
    }))
    .filter((x) => x.hasUser && x.wk !== 12 && x.wk !== 16 && x.wk !== finaleWeek)
    .map((x) => x.wk);
  const shuffledUserWks = shuffleWithRng(userActiveWeeks, rand);
  const userSnfWeeks = new Set(shuffledUserWks.slice(0, 3));
  const userMnfWeeks = new Set(shuffledUserWks.slice(3, 5));
  const userTnfWeeks = new Set(shuffledUserWks.slice(5, 7));
  const user425Weeks = new Set(shuffledUserWks.slice(7, 10));

  const assignSlot = (
    wk: number,
    idx: number,
    homeId: string,
    awayId: string
  ): {
    slot: BroadcastSlotId;
    networkName: string;
    shortWeekRestDays: 3 | 4 | 7;
  } => {
    const involvesUser = userTeam ? homeId === userTeam.id || awayId === userTeam.id : idx === 0;

    if (wk === finaleWeek) {
      if (idx === 0) {
        return {
          slot: 'WEEK18_NETFLIX_SAT',
          networkName: `Week ${finaleWeek} CineStream Global Saturday Playoff-Clinching Showcase + NFU Honors`,
          shortWeekRestDays: 7,
        };
      }
      return {
        slot: 'WEEK18_TBD',
        networkName: `Week ${finaleWeek} Finale TBD (Assigned After Wk ${finaleWeek - 1} Playoff Stakes)`,
        shortWeekRestDays: 7,
      };
    }

    if (wk === 12) {
      if (involvesUser) {
        return {
          slot: 'THANKSGIVING_EVE_NETFLIX',
          networkName: 'WED NIGHT: Thanksgiving Eve on CineStream Global (200+ Countries Worldwide)',
          shortWeekRestDays: 3,
        };
      }
      if (idx === 0 || idx === 1) {
        return {
          slot: 'THANKSGIVING_EARLY_CBS',
          networkName: 'THU DAY: Thanksgiving Classic Early — Detroit Tradition (GBN)',
          shortWeekRestDays: 4,
        };
      }
      if (idx === 2) {
        return {
          slot: 'THANKSGIVING_LATE_FOX',
          networkName: 'THU DAY: Thanksgiving Classic Late — Dallas Tradition (APEX Sports)',
          shortWeekRestDays: 4,
        };
      }
      if (idx === 3) {
        return {
          slot: 'THANKSGIVING_NIGHT_NBC',
          networkName: 'THU NIGHT: Thanksgiving Primetime Showdown (SBC)',
          shortWeekRestDays: 4,
        };
      }
      if (idx === 4) {
        return {
          slot: 'BLACK_FRIDAY_PRIME',
          networkName: 'BLACK FRIDAY: Aether Stream Prime Free-to-Stream Showcase',
          shortWeekRestDays: 4,
        };
      }
      if (idx === 5) {
        return {
          slot: 'SNF',
          networkName: 'SBC Sunday Night Showcase',
          shortWeekRestDays: 7,
        };
      }
      if (idx === 6) {
        return {
          slot: 'MNF',
          networkName: 'ESN Monday Night Primetime',
          shortWeekRestDays: 7,
        };
      }
      if (idx <= 9) {
        return {
          slot: 'NATIONAL_425PM',
          networkName: 'National 4:25 PM Game of the Week (Apex Foxtrot TV)',
          shortWeekRestDays: 7,
        };
      }
      return {
        slot: 'REGIONAL_1PM',
        networkName: 'Regional 1:00 PM (Metro Gridiron Network)',
        shortWeekRestDays: 7,
      };
    }

    if (involvesUser) {
      if (wk === 16) {
        return {
          slot: 'CHRISTMAS_NETFLIX',
          networkName: 'DEC 25: Christmas Day CineStream Global Doubleheader (Game 1)',
          shortWeekRestDays: 4,
        };
      }
      if (userSnfWeeks.has(wk)) {
        return {
          slot: 'SNF',
          networkName: 'Sunday Night Football (Titan Falcon Broadcast)',
          shortWeekRestDays: 7,
        };
      }
      if (userTnfWeeks.has(wk)) {
        return {
          slot: 'TNF',
          networkName: 'Thursday Night Football (Aether Prime Stream)',
          shortWeekRestDays: 3,
        };
      }
      if (userMnfWeeks.has(wk)) {
        return {
          slot: 'MNF',
          networkName: 'Monday Night Football (Vanguard Sports Network)',
          shortWeekRestDays: 7,
        };
      }
      if (user425Weeks.has(wk)) {
        return {
          slot: 'NATIONAL_425PM',
          networkName: 'National 4:25 PM Game of the Week (Apex Foxtrot TV)',
          shortWeekRestDays: 7,
        };
      }
      return {
        slot: 'REGIONAL_1PM',
        networkName: 'Regional 1:00 PM (Metro Gridiron Network)',
        shortWeekRestDays: 7,
      };
    }

    if (wk === 16 && idx === 1) {
      return {
        slot: 'CHRISTMAS_NETFLIX',
        networkName: 'DEC 25: Christmas Day CineStream Global Doubleheader (Game 2)',
        shortWeekRestDays: 4,
      };
    }
    if (idx === 0) {
      return {
        slot: 'SNF',
        networkName: 'Sunday Night Football (Titan Falcon Broadcast)',
        shortWeekRestDays: 7,
      };
    }
    if (idx === 1) {
      return {
        slot: 'MNF',
        networkName: 'Monday Night Football (Vanguard Sports Network)',
        shortWeekRestDays: 7,
      };
    }
    if (idx === 2) {
      return {
        slot: 'TNF',
        networkName: 'Thursday Night Football (Aether Prime Stream)',
        shortWeekRestDays: 3,
      };
    }
    if (idx <= 5) {
      return {
        slot: 'NATIONAL_425PM',
        networkName: 'National 4:25 PM Game of the Week (Apex Foxtrot TV)',
        shortWeekRestDays: 7,
      };
    }
    return {
      slot: 'REGIONAL_1PM',
      networkName: 'Regional 1:00 PM (Metro Gridiron Network)',
      shortWeekRestDays: 7,
    };
  };

  const finalSchedule: ScheduledGame[][] = orderedWeeks.map((pairings, wkIdx) => {
    const wk = wkIdx + 1;
    return pairings.map((pair, gIdx) => {
      const slotInfo = assignSlot(wk, gIdx, pair.homeId, pair.awayId);
      return {
        id: `y${seasonYear}_w${wk}_g${gIdx}_${pair.homeId}_${pair.awayId}`,
        week: wk,
        homeId: pair.homeId,
        awayId: pair.awayId,
        played: false,
        homeScore: 0,
        awayScore: 0,
        boxScore: null,
        broadcastSlot: slotInfo.slot,
        broadcastNetworkName: slotInfo.networkName,
        flexStatus: 'ORIGINAL',
        shortWeekRestDays: slotInfo.shortWeekRestDays,
      };
    });
  });

  // Integrate expansion clubs (#33/#34) with exact 17G/18G parity across all 34 teams
  if (teams.length >= 34) {
    const expTeam33 = teams[32];
    const expTeam34 = teams[33];
    for (let wIdx = 0; wIdx < finalSchedule.length; wIdx++) {
      const w = wIdx + 1;
      if (w === 10 || (is18Game && w === 17)) continue;
      const weekGames = finalSchedule[wIdx];
      const makeExpGame = (homeId: string, awayId: string, idx: number): ScheduledGame => {
        const slotInfo = assignSlot(w, idx, homeId, awayId);
        return {
          id: `y${seasonYear}_w${w}_g${idx}_${homeId}_${awayId}`,
          week: w,
          homeId,
          awayId,
          played: false,
          homeScore: 0,
          awayScore: 0,
          boxScore: null,
          broadcastSlot: slotInfo.slot,
          broadcastNetworkName: slotInfo.networkName,
          flexStatus: 'ORIGINAL',
          shortWeekRestDays: slotInfo.shortWeekRestDays,
        };
      };
      if (w === 1 || w === 9 || w === finaleWeek) {
        const homeId = w === 9 ? expTeam34.id : expTeam33.id;
        const awayId = w === 9 ? expTeam33.id : expTeam34.id;
        weekGames.push(makeExpGame(homeId, awayId, weekGames.length));
      } else if (weekGames.length > 0) {
        const splitIdx = (w * 3) % weekGames.length;
        const target = weekGames[splitIdx];
        const teamA = target.homeId;
        const teamB = target.awayId;
        const flipHome = w % 2 === 0;
        weekGames[splitIdx] = makeExpGame(
          flipHome ? expTeam33.id : teamA,
          flipHome ? teamA : expTeam33.id,
          splitIdx
        );
        weekGames.push(
          makeExpGame(
            flipHome ? teamB : expTeam34.id,
            flipHome ? expTeam34.id : teamB,
            weekGames.length
          )
        );
      }
    }
  }

  return finalSchedule;
}
