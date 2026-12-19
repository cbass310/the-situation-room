import type { FranchiseOwner, LeagueState, Player, ScheduledGame } from './types';
import { ensureExtendedGameBoxScore } from './matchdayBroadcastEngine';

// ============================================================================
// BROADCAST FILM ROOM ENGINE (v7.1.0) — ZERO SAVE-FILE BLOAT
// Stores live Gamecast per-snap film in an in-memory session cache keyed by
// game.id, and deterministically synthesizes full Xs-and-Os film + WP curves
// for simmed/historical games directly from Book V Box Scores.
// ============================================================================

export type FilmPlayType =
  | 'RUN_INSIDE'
  | 'RUN_OUTSIDE'
  | 'QB_SNEAK'
  | 'PASS_SHORT'
  | 'PASS_DEEP'
  | 'SCREEN'
  | 'PA_PASS'
  | 'SACK'
  | 'PUNT'
  | 'FG'
  | 'KICKOFF';

export type OffPlayConceptId =
  | 'QB_SNEAK_GOAL_LINE'
  | 'WEST_COAST_SLANT'
  | 'PLAY_ACTION_POST'
  | 'SHOTGUN_FOUR_VERTS'
  | 'INSIDE_ZONE_RUN'
  | 'OUTSIDE_SWEEP_RUN'
  | 'SCREEN_PASS'
  | 'KICKOFF_RETURN'
  | 'FIELD_GOAL'
  | 'PUNT';

export type DefShellConceptId =
  | 'GOAL_LINE_5_3'
  | 'COVER_2_SHELL'
  | 'COVER_3_SKY'
  | 'COVER_1_ROBBER'
  | 'COVER_0_BLITZ'
  | 'NICKEL_PRESS'
  | 'FG_BLOCK_SAFE'
  | 'PUNT_SAFE_RETURN'
  | 'KICKOFF_RETURN_UNIT';

export type FilmPlayCategory =
  | 'PASS_COMPLETE'
  | 'PASS_INCOMPLETE'
  | 'RUN'
  | 'SACK'
  | 'INTERCEPTION'
  | 'TOUCHDOWN'
  | 'FIELD_GOAL'
  | 'KICKOFF'
  | 'PUNT';

export interface FilmKeyMatchupPlayer {
  playerId: string;
  name: string;
  pos: string;
  age: number;
  teamAbbr: string;
  teamColor: string;
  side: 'OFF' | 'DEF';
  roleTag: string;
  statLine: string;
  impactTag: string;
}

export interface FilmDriveArrowPoint {
  playId: string;
  playSeq: number;
  startYard: number; // 0..100 from own goal line
  endYard: number;
  yardsGained: number;
  category: FilmPlayCategory;
  shortLabel: string;
}

export interface BroadcastPlayFilmRecord {
  id: string;
  gameId: string;
  playSeq: number;
  driveNo: number;
  quarterLabel: string;
  clockLabel: string;
  downDistance: string;
  startYard: number;
  endYard: number;
  yardsGained: number;
  possTeamAbbr: string;
  possTeamColor: string;
  defTeamAbbr: string;
  defTeamColor: string;
  offenseTeamId?: string;
  defenseTeamId?: string;
  playType?: FilmPlayType;
  passer?: string;
  rusher?: string;
  receiver?: string;
  defender?: string;
  awayAbbr: string;
  awayColor: string;
  homeAbbr: string;
  homeColor: string;
  awayScoreAfter: number;
  homeScoreAfter: number;
  offPlayName: string;
  offFormation: string;
  offConcept: OffPlayConceptId;
  defCallName: string;
  defShell: DefShellConceptId;
  preSnapShell: string;
  isDisguisedShell: boolean;
  playCategory: FilmPlayCategory;
  wpHomeBefore: number;
  wpHomeAfter: number;
  possWpDeltaPct: number;
  outcomeTags: string[];
  keyMatchupPlayers: FilmKeyMatchupPlayer[];
  pbpText: string;
  analystNote: string;
  drivePlays: FilmDriveArrowPoint[];
}

export interface PreGameKeyMismatchBullet {
  id: string;
  headline: string;
  favoredTeamAbbr: string;
  favoredColor: string;
  edgeDelta: number;
  detail: string;
}

export interface PreGameUnitMatchupBar {
  label: string;
  offLabel: string;
  defLabel: string;
  offRating: number;
  defRating: number;
  edgeDelta: number; // positive favors offense
}

export interface PreGameKeysToTheGameReport {
  awayAbbr: string;
  awayName: string;
  awayColor: string;
  homeAbbr: string;
  homeName: string;
  homeColor: string;
  bullets: PreGameKeyMismatchBullet[];
  whenAwayHasBall: PreGameUnitMatchupBar[];
  whenHomeHasBall: PreGameUnitMatchupBar[];
}

// Module-level transient session cache (never serialized into LeagueState JSON)
const LIVE_GAME_FILM_CACHE = new Map<string, BroadcastPlayFilmRecord[]>();

export function recordLivePlayFilm(gameId: string, record: BroadcastPlayFilmRecord): void {
  const existing = LIVE_GAME_FILM_CACHE.get(gameId) || [];
  const filtered = existing.filter((r) => r.id !== record.id);
  const next = [...filtered, record].slice(-120);
  LIVE_GAME_FILM_CACHE.set(gameId, next);
}

export function getLiveGameFilm(gameId: string): BroadcastPlayFilmRecord[] {
  return LIVE_GAME_FILM_CACHE.get(gameId) || [];
}

export function clearLiveGameFilm(gameId: string): void {
  LIVE_GAME_FILM_CACHE.delete(gameId);
}

/**
 * Generates a Coach Troy Sterling analyst comment strictly matched to the snap's
 * actual offense team, playType, yardage, and defensive shell (never mismatched copy).
 */
export function buildMatchedAnalystComment(params: {
  offAbbr: string;
  defAbbr: string;
  playType: FilmPlayType;
  yardsGained: number;
  defCallName: string;
  isTd?: boolean;
  isTurnover?: boolean;
  leadActor?: string;
}): string {
  const { offAbbr, defAbbr, playType, yardsGained, defCallName, isTd, isTurnover, leadActor } =
    params;
  const actor = leadActor || `${offAbbr} offense`;
  if (playType === 'QB_SNEAK') {
    return isTd
      ? `Coach Troy Sterling (Analyst): "Pure pad-level dominance by ${offAbbr}—${actor} surged behind the interior wedge against ${defCallName} for the ${Math.max(1, yardsGained)}-yard score."`
      : `Coach Troy Sterling (Analyst): "Smart short-yardage execution by ${offAbbr}; ${actor} gets low behind center for +${yardsGained} yds."`;
  }
  if (playType === 'RUN_INSIDE') {
    return isTd
      ? `Coach Troy Sterling (Analyst): "Downhill physicality from ${offAbbr}—${actor} punches it across the goal line (+${Math.max(1, yardsGained)} yds) right through ${defAbbr}'s front."`
      : `Coach Troy Sterling (Analyst): "${offAbbr} won the A-gap double team against ${defCallName}, opening a clean crease for ${actor} (+${yardsGained} yds)."`;
  }
  if (playType === 'RUN_OUTSIDE') {
    return `Coach Troy Sterling (Analyst): "${offAbbr} stretched ${defAbbr}'s edge contain to the perimeter—${actor} turned the corner for ${yardsGained >= 0 ? '+' : ''}${yardsGained} yds."`;
  }
  if (playType === 'SCREEN') {
    return `Coach Troy Sterling (Analyst): "Textbook screen timing by ${offAbbr}—letting ${defAbbr}'s pass rush fly upfield before slipping it to ${actor} behind the convoy for +${yardsGained} yds."`;
  }
  if (playType === 'PA_PASS' || playType === 'PASS_DEEP') {
    if (isTurnover) {
      return `Coach Troy Sterling (Analyst): "${defAbbr}'s ${defCallName} baited the deep throw and jumped the vertical lane for a huge takeaway!"`;
    }
    return `Coach Troy Sterling (Analyst): "${offAbbr} stressed the back end of ${defCallName} vertically—${actor} attacked the intermediate-to-deep window for +${yardsGained} yds${isTd ? ' and six points!' : '.'}"`;
  }
  if (playType === 'PASS_SHORT') {
    if (isTurnover) {
      return `Coach Troy Sterling (Analyst): "${defAbbr} jumped the underneath timing route in ${defCallName} to steal possession!"`;
    }
    return yardsGained > 0
      ? `Coach Troy Sterling (Analyst): "Rhythm and timing from ${offAbbr}—ball out on the third step against ${defCallName} to ${actor} for +${yardsGained} yds."`
      : `Coach Troy Sterling (Analyst): "Tight coverage by ${defAbbr} in ${defCallName} closed the underneath window immediately."`;
  }
  if (playType === 'SACK') {
    return `Coach Troy Sterling (Analyst): "${defAbbr}'s pass rush collapsed the pocket in ${defCallName}—nowhere for ${offAbbr}'s QB to step up (${yardsGained} yds)."`;
  }
  if (playType === 'FG') {
    return `Coach Troy Sterling (Analyst): "Clean snap, crisp hold, and true trajectory through the uprights for ${offAbbr}'s field goal unit."`;
  }
  if (playType === 'PUNT') {
    return `Coach Troy Sterling (Analyst): "Disciplined hang time and gunner coverage flips field position cleanly."`;
  }
  return `Coach Troy Sterling (Analyst): "Special teams lane discipline sets the field position for the upcoming drive."`;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function pickTeamStarter(
  state: LeagueState,
  team: FranchiseOwner,
  positions: string[],
  fallbackName: string,
  fallbackPos: string
): { id: string; name: string; pos: string; age: number; ovr: number } {
  const sourceRoster =
    team.id === state.userTeamId
      ? state.roster || []
      : state.allTeamsLeagueRosters?.[team.id]?.roster || [];
  if (sourceRoster.length > 0) {
    const match = [...sourceRoster]
      .filter((p) => positions.includes(p.pos))
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (match) {
      return { id: match.id, name: match.name, pos: match.pos, age: match.age, ovr: match.ovr };
    }
  }
  const h = stableHash(`${team.id}::${fallbackPos}`);
  return {
    id: `rival_${team.abbr.toLowerCase()}_${fallbackPos.toLowerCase()}`,
    name: fallbackName,
    pos: fallbackPos,
    age: 24 + (h % 8),
    ovr: clamp(team.ovr + ((h % 7) - 2), 70, 96),
  };
}

function deriveRivalPlayerName(team: FranchiseOwner, pos: string, seedOffset = 0): string {
  const firsts = [
    'Jalen',
    'Marcus',
    'DeVonte',
    'Trey',
    'Caleb',
    'Darius',
    'Micah',
    'Xavier',
    'Bryce',
    'Cam',
    'Lamar',
    'Trevor',
    'Aidan',
    'Jordan',
    'Kyler',
    'Garrett',
  ];
  const lasts = [
    'Brooks',
    'Vance',
    'Holloway',
    'Mercer',
    'Redmond',
    'Tate',
    'Calloway',
    'Sutton',
    'Keller',
    'Pryor',
    'Grayson',
    'Kincaid',
    'Ramsey',
    'Whitaker',
    'Benson',
    'Davenport',
  ];
  const h = stableHash(`${team.id}::${pos}::${seedOffset}`);
  return `${firsts[h % firsts.length]} ${lasts[(h >> 4) % lasts.length]}`;
}

export function buildKeyMatchupsForPlay(params: {
  state: LeagueState;
  offTeam: FranchiseOwner;
  defTeam: FranchiseOwner;
  playCategory: FilmPlayCategory;
  yardsGained: number;
  isBlitzed: boolean;
  isPressured: boolean;
  explicitPasser?: Player | null;
  explicitTarget?: Player | null;
  explicitRusher?: Player | null;
  explicitDefender?: Player | null;
  pbpText?: string;
}): FilmKeyMatchupPlayer[] {
  const {
    state,
    offTeam,
    defTeam,
    playCategory,
    yardsGained,
    isBlitzed,
    isPressured,
    explicitPasser,
    explicitTarget,
    explicitRusher,
    explicitDefender,
  } = params;

  const qb = explicitPasser
    ? { id: explicitPasser.id, name: explicitPasser.name, pos: explicitPasser.pos, age: explicitPasser.age, ovr: explicitPasser.ovr }
    : pickTeamStarter(state, offTeam, ['QB'], deriveRivalPlayerName(offTeam, 'QB'), 'QB');
  const wr = explicitTarget
    ? { id: explicitTarget.id, name: explicitTarget.name, pos: explicitTarget.pos, age: explicitTarget.age, ovr: explicitTarget.ovr }
    : pickTeamStarter(state, offTeam, ['WR', 'TE'], deriveRivalPlayerName(offTeam, 'WR'), 'WR');
  const rb = explicitRusher
    ? { id: explicitRusher.id, name: explicitRusher.name, pos: explicitRusher.pos, age: explicitRusher.age, ovr: explicitRusher.ovr }
    : pickTeamStarter(state, offTeam, ['RB'], deriveRivalPlayerName(offTeam, 'RB'), 'RB');
  const edge = explicitDefender
    ? { id: explicitDefender.id, name: explicitDefender.name, pos: explicitDefender.pos, age: explicitDefender.age, ovr: explicitDefender.ovr }
    : pickTeamStarter(state, defTeam, ['EDGE', 'DE', 'DL', 'DT'], deriveRivalPlayerName(defTeam, 'EDGE'), 'EDGE');
  const cb = pickTeamStarter(state, defTeam, ['CB', 'S'], deriveRivalPlayerName(defTeam, 'CB', 2), 'CB');
  const lb = pickTeamStarter(state, defTeam, ['LB'], deriveRivalPlayerName(defTeam, 'LB', 3), 'LB');

  const isRun = playCategory === 'RUN';
  const isSack = playCategory === 'SACK';
  const isInt = playCategory === 'INTERCEPTION';
  const isTd = playCategory === 'TOUCHDOWN';
  const isFg = playCategory === 'FIELD_GOAL';
  const isPunt = playCategory === 'PUNT';
  const isKickoff = playCategory === 'KICKOFF';

  if (isFg || isPunt || isKickoff) {
    const kicker = pickTeamStarter(state, offTeam, ['K'], deriveRivalPlayerName(offTeam, 'K', 7), 'K');
    const punter = pickTeamStarter(state, offTeam, ['P'], deriveRivalPlayerName(offTeam, 'P', 8), 'P');
    const returner = pickTeamStarter(state, defTeam, ['WR', 'RB', 'CB'], deriveRivalPlayerName(defTeam, 'RET', 9), 'WR');
    const specialist = isPunt ? punter : kicker;
    const holderOrProtector = isPunt ? rb : punter;
    return [
      {
        playerId: specialist.id,
        name: specialist.name,
        pos: specialist.pos,
        age: specialist.age,
        teamAbbr: offTeam.abbr,
        teamColor: offTeam.color,
        side: 'OFF',
        roleTag: isFg ? 'Placekicker' : isPunt ? 'Punter' : 'Kickoff Specialist',
        statLine: isFg
          ? `${Math.max(20, yardsGained)}-yd FG · ${specialist.ovr} OVR`
          : isPunt
          ? `${Math.max(36, yardsGained)}-yd Punt · ${specialist.ovr} OVR`
          : `Kickoff Boot · ${specialist.ovr} OVR`,
        impactTag: isFg ? 'Clean Strike' : isPunt ? 'Field Flip' : 'Hang Time',
      },
      {
        playerId: holderOrProtector.id,
        name: holderOrProtector.name,
        pos: holderOrProtector.pos,
        age: holderOrProtector.age,
        teamAbbr: offTeam.abbr,
        teamColor: offTeam.color,
        side: 'OFF',
        roleTag: isFg ? 'Holder / Operation' : 'Personal Protector',
        statLine: isFg ? 'Snap-Hold-Kick Clean' : 'Shield Block Sealed',
        impactTag: isFg ? 'Laces Out' : 'Pocket Clean',
      },
      {
        playerId: edge.id,
        name: edge.name,
        pos: edge.pos,
        age: edge.age,
        teamAbbr: defTeam.abbr,
        teamColor: defTeam.color,
        side: 'DEF',
        roleTag: isFg ? 'Edge Block Rusher' : 'Rush / Jammer',
        statLine: isFg ? 'Wing Rush Contained' : 'Coverage Lane Tested',
        impactTag: isFg ? 'Blocked Out' : 'Containment',
      },
      {
        playerId: returner.id,
        name: returner.name,
        pos: returner.pos,
        age: returner.age,
        teamAbbr: defTeam.abbr,
        teamColor: defTeam.color,
        side: 'DEF',
        roleTag: 'Deep Returner',
        statLine: isFg ? 'Safe Return Watch' : `Return Track · ${returner.ovr} OVR`,
        impactTag: isFg ? 'Safe Back' : 'Return Unit',
      },
    ];
  }

  if (isRun) {
    return [
      {
        playerId: rb.id,
        name: rb.name,
        pos: rb.pos,
        age: rb.age,
        teamAbbr: offTeam.abbr,
        teamColor: offTeam.color,
        side: 'OFF',
        roleTag: 'Ball Carrier',
        statLine: `${yardsGained >= 0 ? '+' : ''}${yardsGained} rush yds · ${rb.ovr} OVR`,
        impactTag: yardsGained >= 10 ? 'Explosive Burst' : yardsGained >= 4 ? 'Positive Gain' : 'Stuffed',
      },
      {
        playerId: lb.id,
        name: lb.name,
        pos: lb.pos,
        age: lb.age,
        teamAbbr: defTeam.abbr,
        teamColor: defTeam.color,
        side: 'DEF',
        roleTag: 'Run Fit MIKE',
        statLine: `${yardsGained <= 2 ? 'TFL / Stop' : 'Pursuit Tackle'} · ${lb.ovr} OVR`,
        impactTag: yardsGained <= 2 ? 'Gap Filled' : 'Late Fill',
      },
      {
        playerId: edge.id,
        name: edge.name,
        pos: edge.pos,
        age: edge.age,
        teamAbbr: defTeam.abbr,
        teamColor: defTeam.color,
        side: 'DEF',
        roleTag: 'Edge Setter',
        statLine: isBlitzed ? 'Box Blitz Fit' : 'Contain Force',
        impactTag: yardsGained <= 3 ? 'Edge Held' : 'Sealed Inside',
      },
    ];
  }

  return [
    {
      playerId: qb.id,
      name: qb.name,
      pos: qb.pos,
      age: qb.age,
      teamAbbr: offTeam.abbr,
      teamColor: offTeam.color,
      side: 'OFF',
      roleTag: 'Quarterback',
      statLine: isSack
        ? `Sacked ${yardsGained} yds`
        : isInt
        ? 'Intercepted pass'
        : playCategory === 'PASS_INCOMPLETE'
        ? 'Incomplete pass'
        : `${yardsGained} pass yds${isTd ? ' · TD' : ''}`,
      impactTag: isTd ? 'Dime Throw' : isSack ? 'Under Siege' : isInt ? 'Forced Read' : isPressured ? 'Poised vs Heat' : 'Clean Pocket',
    },
    {
      playerId: wr.id,
      name: wr.name,
      pos: wr.pos,
      age: wr.age,
      teamAbbr: offTeam.abbr,
      teamColor: offTeam.color,
      side: 'OFF',
      roleTag: 'Primary Target',
      statLine: isTd
        ? `${yardsGained}-yd TD catch`
        : playCategory === 'PASS_COMPLETE'
        ? `+${yardsGained} yds rec`
        : 'Targeted route',
      impactTag: isTd ? 'Separation Win' : playCategory === 'PASS_COMPLETE' ? 'Open Window' : 'Blanketed',
    },
    {
      playerId: cb.id,
      name: cb.name,
      pos: cb.pos,
      age: cb.age,
      teamAbbr: defTeam.abbr,
      teamColor: defTeam.color,
      side: 'DEF',
      roleTag: 'Coverage Defender',
      statLine: isInt ? 'INT Takeaway' : playCategory === 'PASS_INCOMPLETE' ? 'Pass Defended' : `${cb.ovr} OVR Coverage`,
      impactTag: isInt ? 'Ball Hawk INT' : playCategory === 'PASS_INCOMPLETE' ? 'Tight Mirror' : 'Beat Off-Break',
    },
    {
      playerId: edge.id,
      name: edge.name,
      pos: edge.pos,
      age: edge.age,
      teamAbbr: defTeam.abbr,
      teamColor: defTeam.color,
      side: 'DEF',
      roleTag: isBlitzed ? 'Blitz Rusher' : 'Pass Rusher',
      statLine: isSack ? '1.0 Sack · QB Hit' : isPressured ? 'QB Hurry / Pressure' : 'Pocket Push',
      impactTag: isSack ? 'Sack Finish' : isPressured ? 'Quick Pressure' : 'Picked Up',
    },
  ];
}

// ============================================================================
// DETERMINISTIC FILM SYNTHESIZER FOR SIMMED / HISTORICAL GAMES (0-KB SAVE BLOAT)
// ============================================================================

export function resolveGameFilmRecords(
  state: LeagueState,
  game: ScheduledGame
): BroadcastPlayFilmRecord[] {
  const cached = LIVE_GAME_FILM_CACHE.get(game.id);
  if (cached && cached.length >= 2) {
    return cached;
  }

  const away = state.owners.find((o) => o.id === game.awayId) || state.owners[0];
  const home = state.owners.find((o) => o.id === game.homeId) || state.owners[1] || state.owners[0];
  const ext = ensureExtendedGameBoxScore(state, game);
  const scoringPlays = ext.scoringPlays || [];
  const rawPlays = game.boxScore?.plays || [];

  const records: BroadcastPlayFilmRecord[] = [];
  let runningWpHome = 50.0;
  let runningAway = 0;
  let runningHome = 0;

  // Build chronological key plays combining scoring plays + non-scoring turning points
  interface SeedPlay {
    quarter: string;
    clock: string;
    teamAbbr: string;
    desc: string;
    awayAfter: number;
    homeAfter: number;
    isScoring: boolean;
  }

  const seedPlays: SeedPlay[] = [];
  if (scoringPlays.length > 0) {
    scoringPlays.forEach((sp, idx) => {
      // Insert a deterministic setup / turning-point play before every 2nd scoring play so WP curve has realistic texture
      if (idx % 2 === 0 && idx < rawPlays.length) {
        const oppTeam = sp.teamAbbr === home.abbr ? away : home;
        seedPlays.push({
          quarter: sp.quarter,
          clock: sp.clock,
          teamAbbr: idx === 0 ? sp.teamAbbr : oppTeam.abbr,
          desc: rawPlays[idx] || `${sp.teamAbbr} converts a key 3rd-and-6 crossing route for 16 yards.`,
          awayAfter: runningAway,
          homeAfter: runningHome,
          isScoring: false,
        });
      }
      runningAway = sp.awayScoreAfter;
      runningHome = sp.homeScoreAfter;
      seedPlays.push({
        quarter: sp.quarter,
        clock: sp.clock,
        teamAbbr: sp.teamAbbr,
        desc: sp.description,
        awayAfter: sp.awayScoreAfter,
        homeAfter: sp.homeScoreAfter,
        isScoring: true,
      });
    });
  } else {
    // Fallback if scoringPlays is empty (e.g. 0-0 / minimal box)
    const fallbackDescs =
      rawPlays.length > 0
        ? rawPlays.slice(0, 8)
        : [
            `${home.abbr} opens with a 14-yard West Coast slant to move the chains.`,
            `${away.abbr} counters with a disguised Cover 1 blitz for a 7-yard sack.`,
            `${home.abbr} hits a 26-yard play-action post into scoring territory.`,
            `${away.abbr} forces a critical late-game stop to swing win probability.`,
          ];
    fallbackDescs.forEach((d, idx) => {
      const isHomePlay = idx % 2 === 0;
      const frac = (idx + 1) / fallbackDescs.length;
      seedPlays.push({
        quarter: `Q${Math.min(4, Math.floor(frac * 4) + 1)}`,
        clock: `${Math.max(1, 14 - idx * 2)}:${(17 + idx * 13) % 60 < 10 ? '0' : ''}${(17 + idx * 13) % 60}`,
        teamAbbr: isHomePlay ? home.abbr : away.abbr,
        desc: d,
        awayAfter: Math.round(game.awayScore * frac),
        homeAfter: Math.round(game.homeScore * frac),
        isScoring: idx === fallbackDescs.length - 1,
      });
    });
  }

  const offConcepts: { concept: OffPlayConceptId; name: string; formation: string }[] = [
    { concept: 'PLAY_ACTION_POST', name: 'PA Deep Post Cross', formation: '12 Personnel Heavy' },
    { concept: 'WEST_COAST_SLANT', name: 'West Coast Mesh / Slant', formation: 'Gun Trips Right' },
    { concept: 'SHOTGUN_FOUR_VERTS', name: 'Shotgun 4-Verticals Seam', formation: '11 Personnel Spread' },
    { concept: 'INSIDE_ZONE_RUN', name: 'Inside Zone Duo', formation: 'Singleback Ace' },
    { concept: 'OUTSIDE_SWEEP_RUN', name: 'Outside Zone Jet Sweep', formation: 'Pistol Wing' },
    { concept: 'SCREEN_PASS', name: 'Tunnel WR / RB Screen', formation: 'Empty 5-Wide' },
  ];

  const defShells: { shell: DefShellConceptId; name: string; preSnap: string; disguised: boolean }[] = [
    { shell: 'COVER_2_SHELL', name: 'Tampa 2 Zone Shell', preSnap: 'Two-High Safety', disguised: false },
    { shell: 'COVER_1_ROBBER', name: 'Cover 1 Robber Press', preSnap: 'Two-High → Single-High', disguised: true },
    { shell: 'COVER_3_SKY', name: 'Cover 3 Sky Buzz', preSnap: 'Single-High → Buzz', disguised: true },
    { shell: 'COVER_0_BLITZ', name: 'Cover 0 All-Out Blitz', preSnap: '6-Man Mugged Front', disguised: false },
    { shell: 'NICKEL_PRESS', name: 'Nickel 4-2-5 Press', preSnap: 'Nickel Press Man', disguised: false },
  ];

  const totalSeeds = Math.max(1, seedPlays.length);
  seedPlays.forEach((sp, idx) => {
    const h = stableHash(`${game.id}::play_${idx}::${sp.desc}`);
    const isHomePoss = sp.teamAbbr === home.abbr;
    const possTeam = isHomePoss ? home : away;
    const defTeam = isHomePoss ? away : home;
    const low = sp.desc.toLowerCase();

    const isXpPlay =
      /\b(extra point|pat|xp)\b/i.test(low) &&
      !/\btd\s+pass\b|\brushing\s+td\b|\btd\s+run\b|\bpick-6\b/i.test(low);
    const isFg = (/field goal|\bfg\b/i.test(low) && !/td|touchdown/i.test(low)) || isXpPlay;
    const isPunt = /\bpunt\b/i.test(low);
    const isKickoff = /kickoff|kick return/i.test(low);
    const isSpecialTeams = isFg || isPunt || isKickoff;
    const isTd = !isFg && /td|touchdown/i.test(low);
    const isInt = !isSpecialTeams && /intercept|pick-6|\bint\b/i.test(low);
    const isSack = !isSpecialTeams && /sack|dropped for a loss/i.test(low);
    const isRun = !isSpecialTeams && /rush|run|carry|sweep|zone|plunge|scramble/i.test(low);
    const isInc = !isSpecialTeams && /incomplete|broken up|deflected/i.test(low);

    const playCategory: FilmPlayCategory = isFg
      ? 'FIELD_GOAL'
      : isPunt
      ? 'PUNT'
      : isKickoff
      ? 'KICKOFF'
      : isTd
      ? 'TOUCHDOWN'
      : isInt
      ? 'INTERCEPTION'
      : isSack
      ? 'SACK'
      : isRun
      ? 'RUN'
      : isInc
      ? 'PASS_INCOMPLETE'
      : 'PASS_COMPLETE';

    const ydMatch = sp.desc.match(/(\d+)\s*-?\s*(yd|yard)/i);
    const yardsGained = isSack
      ? -(5 + (h % 5))
      : isInc || isInt
      ? 0
      : ydMatch
      ? clamp(parseInt(ydMatch[1], 10), 1, 78)
      : isFg
      ? 36 + (h % 16)
      : isPunt
      ? 44 + (h % 10)
      : isTd
      ? 14 + (h % 28)
      : isRun
      ? 4 + (h % 14)
      : 9 + (h % 22);

    const endYard = isTd
      ? 100
      : isFg
      ? 100
      : isPunt
      ? clamp(72 + (h % 20), 65, 95)
      : clamp(32 + ((h >> 3) % 54), 18, 94);
    const startYard = isFg
      ? clamp(117 - yardsGained, 58, 92)
      : clamp(endYard - yardsGained, 1, 99);

    const isQbSneak =
      !isSpecialTeams &&
      (/sneak|qb plunge|tush push|quarterback keeper/i.test(low) ||
        (isRun && isTd && yardsGained <= 2));
    const isScreen = !isSpecialTeams && /screen|dump-off|checkdown/i.test(low);
    const isOutsideRun = !isSpecialTeams && isRun && /sweep|toss|outside|perimeter|jet/i.test(low);
    const isPaPass = !isSpecialTeams && !isRun && /play-action|pa\b|post/i.test(low);
    const isDeepPass = !isSpecialTeams && !isRun && (yardsGained >= 18 || /deep|bomb|vertical|seam/i.test(low));

    const playType: FilmPlayType = isFg
      ? 'FG'
      : isPunt
      ? 'PUNT'
      : isKickoff
      ? 'KICKOFF'
      : isSack
      ? 'SACK'
      : isQbSneak
      ? 'QB_SNEAK'
      : isOutsideRun
      ? 'RUN_OUTSIDE'
      : isRun
      ? 'RUN_INSIDE'
      : isScreen
      ? 'SCREEN'
      : isPaPass
      ? 'PA_PASS'
      : isDeepPass
      ? 'PASS_DEEP'
      : 'PASS_SHORT';

    const offPick = isFg
      ? { concept: 'FIELD_GOAL' as OffPlayConceptId, name: 'FG Heavy Protection', formation: 'FG Heavy Unit' }
      : isPunt
      ? { concept: 'PUNT' as OffPlayConceptId, name: 'Spread Punt Shield', formation: 'Punt Protection' }
      : isKickoff
      ? { concept: 'KICKOFF_RETURN' as OffPlayConceptId, name: 'Kickoff Coverage Unit', formation: 'Kickoff Team' }
      : isQbSneak
      ? { concept: 'QB_SNEAK_GOAL_LINE' as OffPlayConceptId, name: 'Goal-Line QB Wedge Sneak', formation: 'Goal-Line Heavy I' }
      : isOutsideRun
      ? offConcepts[4]
      : isRun
      ? offConcepts[3]
      : isScreen
      ? offConcepts[5]
      : isPaPass
      ? offConcepts[0]
      : isDeepPass
      ? offConcepts[2]
      : offConcepts[1];
    const defPick = isFg
      ? {
          shell: 'FG_BLOCK_SAFE' as DefShellConceptId,
          name: 'FG Block / Safe Return',
          preSnap: '10-Man Edge Rush · 1 Deep',
          disguised: false,
        }
      : isPunt
      ? {
          shell: 'PUNT_SAFE_RETURN' as DefShellConceptId,
          name: 'Punt Safe / Return Wall',
          preSnap: 'Dual-Gunner Jam · Returner',
          disguised: false,
        }
      : isKickoff
      ? {
          shell: 'KICKOFF_RETURN_UNIT' as DefShellConceptId,
          name: 'Kickoff Return Wedge',
          preSnap: 'Deep Return Set',
          disguised: false,
        }
      : isQbSneak || (isRun && startYard >= 94)
      ? {
          shell: 'GOAL_LINE_5_3' as DefShellConceptId,
          name: 'Goal-Line 5-3 Heavy Box',
          preSnap: '8-Man Stacked Goal-Line Box',
          disguised: false,
        }
      : defShells[(h >> 5) % defShells.length];
    const isBlitzed = isSpecialTeams ? false : defPick.shell === 'COVER_0_BLITZ' || h % 4 === 0;
    const isPressured = isSpecialTeams ? false : isSack || isBlitzed || h % 3 === 0;

    // Sanitize any legacy generic kicker placeholder like "MIA K #1" with the club's real rostered Kicker name
    const realTeamKicker = pickTeamStarter(state, possTeam, ['K'], deriveRivalPlayerName(possTeam, 'K', 7), 'K');
    const cleanPbpText = sp.desc.replace(/\b[A-Z]{2,4}\s+K\s+#\d+\b/g, realTeamKicker.name);

    // Smooth Win Probability curve converging to actual final outcome
    const progress = (idx + 1) / totalSeeds;
    const scoreDiffHome = sp.homeAfter - sp.awayAfter;
    const rawTargetWp = clamp(
      50 + scoreDiffHome * (2.6 + progress * 3.1) + ((h % 9) - 4) * 0.9,
      3,
      97
    );
    const wpHomeBefore = Number(runningWpHome.toFixed(1));
    const wpHomeAfter =
      idx === totalSeeds - 1
        ? game.homeScore > game.awayScore
          ? 99.5
          : game.awayScore > game.homeScore
          ? 0.5
          : 50.0
        : Number(rawTargetWp.toFixed(1));
    runningWpHome = wpHomeAfter;

    const rawDeltaHome = Number((wpHomeAfter - wpHomeBefore).toFixed(1));
    const possWpDeltaPct = isHomePoss ? rawDeltaHome : Number((-rawDeltaHome).toFixed(1));

    const outcomeTags: string[] = [];
    if (isSpecialTeams) {
      if (isFg) {
        outcomeTags.push('FIELD GOAL', `${yardsGained}-YD KICK`, 'SPECIAL TEAMS');
      } else if (isPunt) {
        outcomeTags.push('PUNT', `${yardsGained}-YD SPIRAL`, 'SPECIAL TEAMS');
      } else {
        outcomeTags.push('KICKOFF', 'SPECIAL TEAMS');
      }
    } else {
      if (isTd) outcomeTags.push('TOUCHDOWN');
      if (isInt) outcomeTags.push('TURNOVER');
      if (isSack) outcomeTags.push('SACK');
      if (isBlitzed) outcomeTags.push('BLITZED');
      if (isPressured && !isRun) outcomeTags.push('PRESSURED');
      if (defPick.disguised) outcomeTags.push('DISGUISE');
      if (yardsGained >= 20) outcomeTags.push(`EXPLOSIVE +${yardsGained}`);
      if (endYard >= 80 && !isTd) outcomeTags.push('RED ZONE');
      if (outcomeTags.length === 0) outcomeTags.push(yardsGained >= 8 ? 'FIRST DOWN' : 'KEY SNAP');
    }

    // Synthetic 3-4 play drive strip leading up to this snap
    const dStart = clamp(startYard - 22 - (h % 14), 15, Math.max(15, startYard - 8));
    const mid1 = Math.round(dStart + (startYard - dStart) * 0.48);
    const drivePlays: FilmDriveArrowPoint[] = [
      {
        playId: `${game.id}_d_${idx}_1`,
        playSeq: idx * 3 + 1,
        startYard: dStart,
        endYard: mid1,
        yardsGained: mid1 - dStart,
        category: 'RUN',
        shortLabel: `+${mid1 - dStart} Run`,
      },
      {
        playId: `${game.id}_d_${idx}_2`,
        playSeq: idx * 3 + 2,
        startYard: mid1,
        endYard: startYard,
        yardsGained: startYard - mid1,
        category: 'PASS_COMPLETE',
        shortLabel: `+${startYard - mid1} Pass`,
      },
      {
        playId: `${game.id}_film_${idx}`,
        playSeq: idx * 3 + 3,
        startYard,
        endYard,
        yardsGained,
        category: playCategory,
        shortLabel: isTd
          ? `TD +${yardsGained}`
          : isFg
          ? 'FG Good'
          : `${yardsGained >= 0 ? '+' : ''}${yardsGained} yds`,
      },
    ];

    records.push({
      id: `${game.id}_film_${idx}`,
      gameId: game.id,
      playSeq: idx + 1,
      driveNo: Math.floor(idx / 2) + 1,
      quarterLabel: sp.quarter,
      clockLabel: sp.clock,
      downDistance: isFg ? '4th & Goal' : `${(idx % 3) + 1}${idx % 3 === 0 ? 'st' : idx % 3 === 1 ? 'nd' : 'rd'} & ${clamp(4 + (h % 7), 1, 10)}`,
      startYard,
      endYard,
      yardsGained,
      possTeamAbbr: possTeam.abbr,
      possTeamColor: possTeam.color,
      defTeamAbbr: defTeam.abbr,
      defTeamColor: defTeam.color,
      offenseTeamId: possTeam.id,
      defenseTeamId: defTeam.id,
      playType,
      awayAbbr: away.abbr,
      awayColor: away.color,
      homeAbbr: home.abbr,
      homeColor: home.color,
      awayScoreAfter: sp.awayAfter,
      homeScoreAfter: sp.homeAfter,
      offPlayName: offPick.name,
      offFormation: offPick.formation,
      offConcept: offPick.concept,
      defCallName: defPick.name,
      defShell: defPick.shell,
      preSnapShell: defPick.preSnap,
      isDisguisedShell: defPick.disguised,
      playCategory,
      wpHomeBefore,
      wpHomeAfter,
      possWpDeltaPct,
      outcomeTags: outcomeTags.slice(0, 4),
      keyMatchupPlayers: buildKeyMatchupsForPlay({
        state,
        offTeam: possTeam,
        defTeam,
        playCategory,
        yardsGained,
        isBlitzed,
        isPressured,
        pbpText: cleanPbpText,
      }),
      pbpText: cleanPbpText,
      analystNote: isFg
        ? `Coach Troy Sterling (Analyst): "Clean snap, crisp hold, and ${realTeamKicker.name} splits the uprights behind ${offPick.name} against ${defPick.name}."`
        : buildMatchedAnalystComment({
            offAbbr: possTeam.abbr,
            defAbbr: defTeam.abbr,
            playType,
            yardsGained,
            defCallName: defPick.name,
            isTd,
            isTurnover: isInt,
          }),
      drivePlays,
    });
  });

  return records;
}

// ============================================================================
// PRE-GAME "KEYS TO THE GAME" MISMATCH ENGINE
// ============================================================================

function computeTeamUnitRatings(state: LeagueState, team: FranchiseOwner) {
  if (team.id === state.userTeamId && state.roster.length > 0) {
    const avgTop = (positions: string[], count: number, fallback: number) => {
      const list = state.roster
        .filter((p) => positions.includes(p.pos))
        .sort((a, b) => b.ovr - a.ovr)
        .slice(0, count);
      if (list.length === 0) return fallback;
      return Math.round(list.reduce((s, p) => s + p.ovr, 0) / list.length);
    };
    return {
      passOff: Math.round(avgTop(['QB'], 1, team.off) * 0.55 + avgTop(['WR', 'TE'], 3, team.off) * 0.45),
      rushOff: Math.round(avgTop(['RB'], 1, team.off) * 0.55 + avgTop(['OT', 'OG', 'C', 'OL'], 5, team.off) * 0.45),
      olPro: avgTop(['OT', 'OG', 'C', 'OL'], 5, team.off),
      passDef: avgTop(['CB', 'S'], 4, team.def),
      rushDef: Math.round(avgTop(['DL', 'DT', 'EDGE', 'DE'], 3, team.def) * 0.55 + avgTop(['LB'], 2, team.def) * 0.45),
      passRush: avgTop(['EDGE', 'DE', 'DL', 'DT'], 3, team.def),
    };
  }
  const h = stableHash(team.id);
  const jitter = (shift: number) => ((h >> shift) % 7) - 3;
  return {
    passOff: clamp(team.off + jitter(1), 65, 98),
    rushOff: clamp(team.off + jitter(3), 65, 98),
    olPro: clamp(team.off + jitter(5), 65, 98),
    passDef: clamp(team.def + jitter(2), 65, 98),
    rushDef: clamp(team.def + jitter(4), 65, 98),
    passRush: clamp(team.def + jitter(6), 65, 98),
  };
}

export function buildPreGameKeysToTheGame(
  state: LeagueState,
  game: ScheduledGame
): PreGameKeysToTheGameReport {
  const away = state.owners.find((o) => o.id === game.awayId) || state.owners[0];
  const home = state.owners.find((o) => o.id === game.homeId) || state.owners[1] || state.owners[0];

  const aUnits = computeTeamUnitRatings(state, away);
  const hUnits = computeTeamUnitRatings(state, home);

  const whenAwayHasBall: PreGameUnitMatchupBar[] = [
    {
      label: 'Air Attack vs. Secondary',
      offLabel: `${away.abbr} Pass Off`,
      defLabel: `${home.abbr} Pass Def`,
      offRating: aUnits.passOff,
      defRating: hUnits.passDef,
      edgeDelta: aUnits.passOff - hUnits.passDef,
    },
    {
      label: 'Ground Game vs. Front 7',
      offLabel: `${away.abbr} Rush Off`,
      defLabel: `${home.abbr} Rush Def`,
      offRating: aUnits.rushOff,
      defRating: hUnits.rushDef,
      edgeDelta: aUnits.rushOff - hUnits.rushDef,
    },
    {
      label: 'Trench Protection vs. Rush',
      offLabel: `${away.abbr} O-Line`,
      defLabel: `${home.abbr} Pass Rush`,
      offRating: aUnits.olPro,
      defRating: hUnits.passRush,
      edgeDelta: aUnits.olPro - hUnits.passRush,
    },
  ];

  const whenHomeHasBall: PreGameUnitMatchupBar[] = [
    {
      label: 'Air Attack vs. Secondary',
      offLabel: `${home.abbr} Pass Off`,
      defLabel: `${away.abbr} Pass Def`,
      offRating: hUnits.passOff,
      defRating: aUnits.passDef,
      edgeDelta: hUnits.passOff - aUnits.passDef,
    },
    {
      label: 'Ground Game vs. Front 7',
      offLabel: `${home.abbr} Rush Off`,
      defLabel: `${away.abbr} Rush Def`,
      offRating: hUnits.rushOff,
      defRating: aUnits.rushDef,
      edgeDelta: hUnits.rushOff - aUnits.rushDef,
    },
    {
      label: 'Trench Protection vs. Rush',
      offLabel: `${home.abbr} O-Line`,
      defLabel: `${away.abbr} Pass Rush`,
      offRating: hUnits.olPro,
      defRating: aUnits.passRush,
      edgeDelta: hUnits.olPro - aUnits.passRush,
    },
  ];

  const allCandidates: { absEdge: number; bullet: PreGameKeyMismatchBullet }[] = [
    ...whenHomeHasBall.map((m, i) => {
      const offWins = m.edgeDelta >= 0;
      const fav = offWins ? home : away;
      return {
        absEdge: Math.abs(m.edgeDelta),
        bullet: {
          id: `home_ball_${i}`,
          headline: offWins
            ? `${home.abbr} ${m.offLabel.replace(`${home.abbr} `, '')} Edge (+${Math.abs(m.edgeDelta)} OVR)`
            : `${away.abbr} ${m.defLabel.replace(`${away.abbr} `, '')} Lock-Down (+${Math.abs(m.edgeDelta)} OVR)`,
          favoredTeamAbbr: fav.abbr,
          favoredColor: fav.color,
          edgeDelta: Math.abs(m.edgeDelta),
          detail: offWins
            ? `${m.offLabel} (${m.offRating}) outmatches ${m.defLabel} (${m.defRating}) — lean on this matchup in high-leverage downs.`
            : `${m.defLabel} (${m.defRating}) holds the trench/coverage edge over ${m.offLabel} (${m.offRating}) — expect disguised shells and pressure.`,
        },
      };
    }),
    ...whenAwayHasBall.map((m, i) => {
      const offWins = m.edgeDelta >= 0;
      const fav = offWins ? away : home;
      return {
        absEdge: Math.abs(m.edgeDelta),
        bullet: {
          id: `away_ball_${i}`,
          headline: offWins
            ? `${away.abbr} ${m.offLabel.replace(`${away.abbr} `, '')} Threat (+${Math.abs(m.edgeDelta)} OVR)`
            : `${home.abbr} ${m.defLabel.replace(`${home.abbr} `, '')} Advantage (+${Math.abs(m.edgeDelta)} OVR)`,
          favoredTeamAbbr: fav.abbr,
          favoredColor: fav.color,
          edgeDelta: Math.abs(m.edgeDelta),
          detail: offWins
            ? `${m.offLabel} (${m.offRating}) challenges ${m.defLabel} (${m.defRating}) — protect against explosive chunk plays.`
            : `${m.defLabel} (${m.defRating}) dominates ${m.offLabel} (${m.offRating}) — force obvious passing situations to spark turnovers.`,
        },
      };
    }),
  ];

  const bullets = allCandidates
    .sort((a, b) => b.absEdge - a.absEdge)
    .slice(0, 3)
    .map((c) => c.bullet);

  return {
    awayAbbr: away.abbr,
    awayName: `${away.city} ${away.name}`,
    awayColor: away.color,
    homeAbbr: home.abbr,
    homeName: `${home.city} ${home.name}`,
    homeColor: home.color,
    bullets,
    whenAwayHasBall,
    whenHomeHasBall,
  };
}
