// ============================================================================
// SYSTEM UPDATE 4.1 ENGINE:
// 1. End-of-Season Awards Gala & 25-Position 1st/2nd-Team All-Union (All-Pro)
// 2. Black Monday League Turnover Wire (Retirements, Firings, Cap Casualties)
// 3. 350+ Free Agent Staff Database & 32-Team Staff Poaching Engine
// 4. OOTP Offseason Development Lab (6-10 Slots) & Team/Player Contract Options
// 5. Free Agent Frenzy (Dealbreakers, Interest, 3-Strike Patience, Waves)
// 6. Dynamic Draft Trade-Up Offers & Post-Draft Top-25 Hidden-Dev UDFA Frenzy
// ============================================================================

import {
  AllUnion25PositionSelection,
  AwardVoteFinalist,
  BlackMondayCapCasualtyRecord,
  BlackMondayFiringRecord,
  BlackMondayRetirementRecord,
  BlackMondayTurnoverWireState,
  DevLabAssignmentRecord,
  DevLabOutcomeTier,
  DevLabProgramId,
  DraftPickAsset,
  DraftTradeUpOffer,
  EndOfSeasonAwardsCeremonyState,
  FranchiseOwner,
  FreeAgentDealbreakerId,
  FreeAgentFrenzyPlayerMeta,
  FreeAgentFrenzyState,
  FreeAgentStaffCandidate,
  LeagueState,
  MajorAwardTrophyRecord,
  OffseasonDevLabState,
  Player,
  PlayerDevTraitTier,
  StaffMarketplaceCategoryId,
  StaffMarketplaceState,
  StaffMember,
  StaffRoleId,
  UdfaHiddenDevCandidate,
} from './types';
import {
  buildLivingWorldRetiringPipelines,
  COLLEGE_NAMES_134,
  createLivingWorldRng,
  LIVING_WORLD_MALE_FIRST_NAMES,
  LIVING_WORLD_SURNAMES,
  pickHometownForCollege,
  pickPositionWeightedCollege,
  sanitizePersonName,
} from './LivingWorldEntityDatabase';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function clampVal(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

const FIRST_NAMES_41 = LIVING_WORLD_MALE_FIRST_NAMES;
const LAST_NAMES_41 = LIVING_WORLD_SURNAMES;
const COLLEGES_41 = COLLEGE_NAMES_134;

const SCHEMES_41 = [
  'Wide-Zone Play Action', 'Air Raid Spread', 'West Coast Timing', 'Power Gap Trench',
  'Fangio Two-High Shell', 'Aggressive 4-3 Pressure', '3-4 Disguised Sim-Blitz', 'Nickel Match Quarters',
  'Analytics Cap & Draft Ops', 'Corporate Revenue & Venue Ops', 'Sports Science & Load Ops',
];

const SPECIALTY_TRAITS_41 = [
  'QB Whisperer', 'Development Wizard', 'Cap Guru', 'Stadium Rainmaker',
  'Red-Zone Architect', '3rd-Down Blitz Scientist', 'Trench Technician', 'Rookie Accelerant',
  'Draft Board Visionary', 'Locker Room Stabilizer', 'Soft-Tissue Prevention Ace', 'Two-Minute Strategist',
];

export function upgradeDevTraitTier(current?: PlayerDevTraitTier): PlayerDevTraitTier {
  if (current === 'X-Factor') return 'X-Factor';
  if (current === 'Superstar') return 'X-Factor';
  if (current === 'Star') return 'Superstar';
  return 'Star';
}

export function inferPlayerDevTrait(player: Player): PlayerDevTraitTier {
  if (player.devTrait) return player.devTrait;
  if (player.ovr >= 91) return 'X-Factor';
  if (player.ovr >= 85) return 'Superstar';
  if (player.ovr >= 79 || (player.age <= 24 && player.ovr >= 75)) return 'Star';
  return 'Normal';
}

// ============================================================================
// 1. END-OF-SEASON AWARDS GALA & 25-POSITION 1ST/2ND-TEAM ALL-UNION (ALL-PRO)
// ============================================================================

const ALL_UNION_25_SLOTS: {
  slotKey: string;
  side: 'OFFENSE' | 'DEFENSE' | 'SPECIAL_TEAMS';
  matchPos: string[];
}[] = [
  { slotKey: 'QB', side: 'OFFENSE', matchPos: ['QB'] },
  { slotKey: 'RB', side: 'OFFENSE', matchPos: ['RB'] },
  { slotKey: 'WR1', side: 'OFFENSE', matchPos: ['WR'] },
  { slotKey: 'WR2', side: 'OFFENSE', matchPos: ['WR'] },
  { slotKey: 'SLOT', side: 'OFFENSE', matchPos: ['WR', 'TE'] },
  { slotKey: 'TE', side: 'OFFENSE', matchPos: ['TE'] },
  { slotKey: 'LT', side: 'OFFENSE', matchPos: ['OL'] },
  { slotKey: 'LG', side: 'OFFENSE', matchPos: ['OL'] },
  { slotKey: 'C', side: 'OFFENSE', matchPos: ['OL'] },
  { slotKey: 'RG', side: 'OFFENSE', matchPos: ['OL'] },
  { slotKey: 'RT', side: 'OFFENSE', matchPos: ['OL'] },
  { slotKey: 'EDGE1', side: 'DEFENSE', matchPos: ['DL', 'LB'] },
  { slotKey: 'EDGE2', side: 'DEFENSE', matchPos: ['DL', 'LB'] },
  { slotKey: 'DT1', side: 'DEFENSE', matchPos: ['DL'] },
  { slotKey: 'DT2', side: 'DEFENSE', matchPos: ['DL'] },
  { slotKey: 'MLB', side: 'DEFENSE', matchPos: ['LB'] },
  { slotKey: 'OLB1', side: 'DEFENSE', matchPos: ['LB', 'DL'] },
  { slotKey: 'OLB2', side: 'DEFENSE', matchPos: ['LB', 'DL'] },
  { slotKey: 'CB1', side: 'DEFENSE', matchPos: ['CB', 'S'] },
  { slotKey: 'CB2', side: 'DEFENSE', matchPos: ['CB', 'S'] },
  { slotKey: 'NICKEL', side: 'DEFENSE', matchPos: ['CB', 'S'] },
  { slotKey: 'FS', side: 'DEFENSE', matchPos: ['S', 'CB'] },
  { slotKey: 'SS', side: 'DEFENSE', matchPos: ['S', 'CB'] },
  { slotKey: 'K', side: 'SPECIAL_TEAMS', matchPos: ['K', 'P'] },
  { slotKey: 'P/RET', side: 'SPECIAL_TEAMS', matchPos: ['P', 'WR', 'RB', 'CB'] },
];

interface LeaguePlayerPoolEntry {
  player: Player;
  owner: FranchiseOwner;
  isUserTeam: boolean;
  seasonScore: number;
  statLine: string;
}

function buildPlayerSeasonStatLine(p: Player, owner: FranchiseOwner, seedOffset: number): string {
  const h = hashStr(`${p.id}_${owner.id}_${seedOffset}`);
  const winFactor = clampVal((owner.wins || 8) / 17, 0.35, 1.0);
  const ovrFactor = clampVal((p.ovr - 65) / 30, 0.25, 1.15);

  if (p.pos === 'QB') {
    const yds = Math.round(3250 + ovrFactor * 1650 + (h % 420) + winFactor * 260);
    const tds = Math.round(21 + ovrFactor * 18 + (h % 7));
    const ints = Math.max(4, Math.round(13 - ovrFactor * 6 + (h % 4)));
    const rtg = (90 + ovrFactor * 20 + (h % 9) * 0.6).toFixed(1);
    return `${yds.toLocaleString()} Pass Yds · ${tds} TD / ${ints} INT · ${rtg} RTG`;
  }
  if (p.pos === 'RB') {
    const yds = Math.round(920 + ovrFactor * 780 + (h % 210));
    const tds = Math.round(7 + ovrFactor * 9 + (h % 4));
    const ypc = (4.1 + ovrFactor * 1.1 + (h % 4) * 0.1).toFixed(1);
    return `${yds.toLocaleString()} Rush Yds · ${tds} Total TDs · ${ypc} YPC`;
  }
  if (p.pos === 'WR' || p.pos === 'TE') {
    const rec = Math.round(62 + ovrFactor * 48 + (h % 18));
    const yds = Math.round(820 + ovrFactor * 740 + (h % 220));
    const tds = Math.round(6 + ovrFactor * 8 + (h % 4));
    return `${rec} Rec · ${yds.toLocaleString()} Yds · ${tds} TDs`;
  }
  if (p.pos === 'OL') {
    const sacksAllowed = Math.max(0, Math.round(5 - ovrFactor * 4 + (h % 2)));
    const pbWin = Math.min(98, Math.round(84 + ovrFactor * 11 + (h % 3)));
    return `${sacksAllowed} Sacks Allowed · ${pbWin}% Pass-Block Win Rate`;
  }
  if (p.pos === 'DL') {
    const sacks = (8.5 + ovrFactor * 9.5 + (h % 5) * 0.5).toFixed(1);
    const tfl = Math.round(11 + ovrFactor * 11 + (h % 5));
    const pressures = Math.round(48 + ovrFactor * 36 + (h % 14));
    return `${sacks} Sacks · ${tfl} TFL · ${pressures} QB Pressures`;
  }
  if (p.pos === 'LB') {
    const tkl = Math.round(98 + ovrFactor * 52 + (h % 22));
    const sacks = (3.5 + ovrFactor * 6.5 + (h % 4) * 0.5).toFixed(1);
    const ints = 1 + (h % 4);
    return `${tkl} Tackles · ${sacks} Sacks · ${ints} INT`;
  }
  if (p.pos === 'CB' || p.pos === 'S') {
    const ints = Math.round(3 + ovrFactor * 5 + (h % 3));
    const pds = Math.round(10 + ovrFactor * 9 + (h % 5));
    const passerAllowed = (68 - ovrFactor * 16 + (h % 8)).toFixed(1);
    return `${ints} INT · ${pds} PD · ${passerAllowed} Passer RTG Allowed`;
  }
  const fgPct = Math.min(97, Math.round(84 + ovrFactor * 11 + (h % 3)));
  return `${fgPct}% FG/Spec Grade · ${3 + (h % 4)} Game-Winning Kicks/Returns`;
}

function collect32TeamPlayerPool(state: LeagueState): LeaguePlayerPoolEntry[] {
  const entries: LeaguePlayerPoolEntry[] = [];
  const orgMap = state.allTeamsLeagueRosters || {};

  state.owners.forEach((owner) => {
    const isUser = owner.id === state.userTeamId;
    const rosterList = isUser
      ? state.roster || []
      : orgMap[owner.id]?.roster || [];
    rosterList.forEach((p) => {
      if (!p || !p.id) return;
      const h = hashStr(`${p.id}_${state.seasonYear}`);
      const winBoost = (owner.wins || 8) * 1.15;
      const posPremium =
        p.pos === 'QB' ? 6.5 : p.pos === 'WR' || p.pos === 'DL' ? 3.0 : 1.5;
      const seasonScore =
        p.ovr * 1.35 + winBoost + posPremium + ((h % 100) / 100) * 6.5;
      entries.push({
        player: p,
        owner,
        isUserTeam: isUser,
        seasonScore,
        statLine: buildPlayerSeasonStatLine(p, owner, state.seasonYear),
      });
    });
  });

  return entries.sort((a, b) => b.seasonScore - a.seasonScore);
}

function buildTop3Finalists(
  pool: LeaguePlayerPoolEntry[],
  baseVotes = 36
): { winner: AwardVoteFinalist; runnersUp: AwardVoteFinalist[] } {
  const top3 = pool.slice(0, 3);
  const toFinalist = (entry: LeaguePlayerPoolEntry, idx: number): AwardVoteFinalist => {
    const firstPlace =
      idx === 0
        ? Math.max(24, baseVotes - (hashStr(entry.player.id) % 8))
        : idx === 1
        ? Math.max(6, Math.round((50 - baseVotes) * 0.65))
        : Math.max(2, 50 - baseVotes - 8);
    const totalPts = Math.round(firstPlace * 10 + (3 - idx) * 68 + entry.player.ovr);
    return {
      rank: (idx + 1) as 1 | 2 | 3,
      entityId: entry.player.id,
      name: entry.player.name,
      posOrRole: entry.player.pos,
      teamAbbr: entry.owner.abbr,
      teamName: `${entry.owner.city} ${entry.owner.name}`,
      teamColor: entry.owner.color,
      isUserTeam: entry.isUserTeam,
      firstPlaceVotes: firstPlace,
      totalVotePoints: totalPts,
      statLine: entry.statLine,
      ovr: entry.player.ovr,
    };
  };

  const fallback: AwardVoteFinalist = {
    rank: 1,
    entityId: 'fallback_1',
    name: 'League Standout',
    posOrRole: 'QB',
    teamAbbr: 'NFU',
    teamName: 'Union All-Stars',
    teamColor: '#10b981',
    isUserTeam: false,
    firstPlaceVotes: 34,
    totalVotePoints: 482,
    statLine: '4,410 Pass Yds · 36 TD / 8 INT · 108.2 RTG',
    ovr: 92,
  };

  const mapped = top3.map((e, i) => toFinalist(e, i));
  return {
    winner: mapped[0] || fallback,
    runnersUp: mapped.slice(1),
  };
}

function pick25PositionTeam(
  pool: LeaguePlayerPoolEntry[],
  excludeIds: Set<string>,
  baseVotes: number,
  fallbackPool: LeaguePlayerPoolEntry[] = pool
): AllUnion25PositionSelection[] {
  const used = new Set<string>(excludeIds);
  const picks: AllUnion25PositionSelection[] = [];
  const activePool = pool.length > 0 ? pool : fallbackPool;

  for (let idx = 0; idx < ALL_UNION_25_SLOTS.length; idx++) {
    const slot = ALL_UNION_25_SLOTS[idx];
    let match = activePool.find(
      (e) => slot.matchPos.includes(e.player.pos) && !used.has(e.player.id)
    );
    if (!match) {
      match = activePool.find((e) => !used.has(e.player.id));
    }
    if (!match && fallbackPool !== activePool) {
      match =
        fallbackPool.find(
          (e) => slot.matchPos.includes(e.player.pos) && !used.has(e.player.id)
        ) || fallbackPool.find((e) => !used.has(e.player.id));
    }
    if (!match) {
      match = activePool[idx % Math.max(1, activePool.length)] || fallbackPool[0];
    }
    if (!match) {
      picks.push({
        slotKey: slot.slotKey,
        side: slot.side,
        playerId: `all_union_fallback_${slot.slotKey}_${idx}`,
        playerName: `All-Union ${slot.slotKey} Select`,
        pos: slot.matchPos[0] || 'WR',
        teamAbbr: 'NFU',
        teamColor: '#10b981',
        isUserTeam: false,
        ovr: 86,
        statLine: 'Elite All-Union Positional Grade (90.4)',
        votes: clampVal(baseVotes - (idx % 7), 14, 50),
      });
      continue;
    }
    used.add(match.player.id);
    const voteJitter = hashStr(`${slot.slotKey}_${match.player.id}`) % 9;
    picks.push({
      slotKey: slot.slotKey,
      side: slot.side,
      playerId: match.player.id,
      playerName: match.player.name,
      pos: match.player.pos,
      teamAbbr: match.owner.abbr,
      teamColor: match.owner.color,
      isUserTeam: match.isUserTeam,
      ovr: match.player.ovr,
      statLine: match.statLine,
      votes: clampVal(baseVotes - voteJitter, 14, 50),
    });
  }

  return picks;
}

export function buildEndOfSeasonAwardsCeremony(
  state: LeagueState,
  openModal = false
): EndOfSeasonAwardsCeremonyState {
  const pool = collect32TeamPlayerPool(state);
  const offPool = pool.filter((e) =>
    ['QB', 'RB', 'WR', 'TE', 'OL'].includes(e.player.pos)
  );
  const defPool = pool.filter((e) => ['DL', 'LB', 'CB', 'S'].includes(e.player.pos));
  const agcOff = offPool.filter((e) => e.owner.conf === 'AGC');
  const ngcOff = offPool.filter((e) => e.owner.conf === 'NGC');
  const agcDef = defPool.filter((e) => e.owner.conf === 'AGC');
  const ngcDef = defPool.filter((e) => e.owner.conf === 'NGC');
  const rookieOff = offPool.filter((e) => e.player.age <= 23);
  const rookieDef = defPool.filter((e) => e.player.age <= 23);

  // Gridiron Bowl Champion team (or #1 ranked overall team)
  const champTeamId =
    state.playoffs?.championId ||
    [...state.owners].sort((a, b) => b.wins - a.wins || b.ovr - a.ovr)[0]?.id;
  const champPool = pool.filter((e) => e.owner.id === champTeamId);

  const mvpPack = buildTop3Finalists(
    pool.filter((e) => ['QB', 'WR', 'RB', 'DL'].includes(e.player.pos)),
    39
  );
  const gbMvpPack = buildTop3Finalists(champPool.length > 0 ? champPool : pool, 44);
  const opoyPack = buildTop3Finalists(offPool, 37);
  const dpoyPack = buildTop3Finalists(defPool, 38);
  const agcOpoyPack = buildTop3Finalists(agcOff.length > 0 ? agcOff : offPool, 35);
  const ngcOpoyPack = buildTop3Finalists(ngcOff.length > 0 ? ngcOff : offPool, 36);
  const agcDpoyPack = buildTop3Finalists(agcDef.length > 0 ? agcDef : defPool, 36);
  const ngcDpoyPack = buildTop3Finalists(ngcDef.length > 0 ? ngcDef : defPool, 34);
  const oroyPack = buildTop3Finalists(rookieOff.length > 0 ? rookieOff : offPool, 41);
  const droyPack = buildTop3Finalists(rookieDef.length > 0 ? rookieDef : defPool, 39);

  // Coach of the Year & Executive/GM of the Year across all 32 teams
  const rankedOwners = [...state.owners].sort(
    (a, b) =>
      b.wins * 3 + (b.pf - b.pa) * 0.04 + b.coachRating * 0.25 -
      (a.wins * 3 + (a.pf - a.pa) * 0.04 + a.coachRating * 0.25)
  );
  const orgMap = state.allTeamsLeagueRosters || {};

  const coachFinalists: AwardVoteFinalist[] = rankedOwners.slice(0, 3).map((ow, idx) => {
    const isUser = ow.id === state.userTeamId;
    const stList = isUser ? state.staff : orgMap[ow.id]?.staff || [];
    const hc = stList.find((s) => s.id === 'hc');
    const decided = (ow.wins || 0) + (ow.losses || 0);
    const displayWins =
      decided >= 10 ? ow.wins : clampVal(Math.round(13 + (ow.ovr - 84) * 0.35 - idx), 11, 15);
    const displayLosses = decided >= 10 ? ow.losses : 17 - displayWins;
    const displayPtDiff =
      decided >= 10
        ? Math.max(0, ow.pf - ow.pa)
        : clampVal(84 + (displayWins - 11) * 26 - idx * 14, 48, 192);
    return {
      rank: (idx + 1) as 1 | 2 | 3,
      entityId: `${ow.id}_hc`,
      name: hc?.name || `${ow.city} Head Coach`,
      posOrRole: 'HC',
      teamAbbr: ow.abbr,
      teamName: `${ow.city} ${ow.name}`,
      teamColor: ow.color,
      isUserTeam: isUser,
      firstPlaceVotes: idx === 0 ? 34 : idx === 1 ? 11 : 5,
      totalVotePoints: 410 - idx * 78,
      statLine: `${displayWins}-${displayLosses} Record · +${displayPtDiff} Pt Diff · ${ow.ovr} Team OVR`,
      ovr: hc?.rating || ow.coachRating || 84,
    };
  });

  const execFinalists: AwardVoteFinalist[] = rankedOwners.slice(0, 3).map((ow, idx) => {
    const isUser = ow.id === state.userTeamId;
    const stList = isUser ? state.staff : orgMap[ow.id]?.staff || [];
    const gm = stList.find((s) => s.id === 'gm');
    const decided = (ow.wins || 0) + (ow.losses || 0);
    const displayWins =
      decided >= 10 ? ow.wins : clampVal(Math.round(13 + (ow.ovr - 84) * 0.35 - idx), 11, 15);
    const displayLosses = decided >= 10 ? ow.losses : 17 - displayWins;
    return {
      rank: (idx + 1) as 1 | 2 | 3,
      entityId: `${ow.id}_gm`,
      name: gm?.name || `${ow.city} General Manager`,
      posOrRole: 'GM',
      teamAbbr: ow.abbr,
      teamName: `${ow.city} ${ow.name}`,
      teamColor: ow.color,
      isUserTeam: isUser,
      firstPlaceVotes: idx === 0 ? 31 : idx === 1 ? 13 : 6,
      totalVotePoints: 392 - idx * 65,
      statLine: `${displayWins}-${displayLosses} Finish · $${Math.max(5, Math.round(ow.capSpaceM))}M Cap Health · Top Draft Haul`,
      ovr: gm?.rating || 85,
    };
  });

  // Trench Unit Awards (Best OL Unit & Relentless Pass-Rush Unit)
  const olRanked = [...state.owners].sort((a, b) => b.off + b.wins * 1.4 - (a.off + a.wins * 1.4));
  const dlRanked = [...state.owners].sort((a, b) => b.def + b.wins * 1.4 - (a.def + a.wins * 1.4));

  const olUnitFinalists: AwardVoteFinalist[] = olRanked.slice(0, 3).map((ow, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    entityId: `${ow.id}_ol_unit`,
    name: `${ow.city} ${ow.name} Offensive Line`,
    posOrRole: 'OL UNIT',
    teamAbbr: ow.abbr,
    teamName: `${ow.city} ${ow.name}`,
    teamColor: ow.color,
    isUserTeam: ow.id === state.userTeamId,
    firstPlaceVotes: idx === 0 ? 37 : idx === 1 ? 9 : 4,
    totalVotePoints: 428 - idx * 82,
    statLine: `${18 + idx * 4} Team Sacks Allowed · ${(4.8 - idx * 0.2).toFixed(1)} Rush YPC · ${ow.off} OFF Grade`,
    ovr: ow.off,
  }));

  const passRushFinalists: AwardVoteFinalist[] = dlRanked.slice(0, 3).map((ow, idx) => ({
    rank: (idx + 1) as 1 | 2 | 3,
    entityId: `${ow.id}_dl_unit`,
    name: `${ow.city} ${ow.name} Pass-Rush Front`,
    posOrRole: 'PASS RUSH',
    teamAbbr: ow.abbr,
    teamName: `${ow.city} ${ow.name}`,
    teamColor: ow.color,
    isUserTeam: ow.id === state.userTeamId,
    firstPlaceVotes: idx === 0 ? 35 : idx === 1 ? 10 : 5,
    totalVotePoints: 416 - idx * 74,
    statLine: `${56 - idx * 4} Team Sacks · ${39 - idx * 2}% Pressure Rate · ${ow.def} DEF Grade`,
    ovr: ow.def,
  }));

  const majorTrophies: MajorAwardTrophyRecord[] = [
    {
      id: 'MVP',
      title: 'NFU Most Valuable Player (MVP)',
      subtitle: 'League-Wide Most Valuable Player · 50-Media Panel Ballot',
      category: 'INDIVIDUAL',
      ...mvpPack,
    },
    {
      id: 'GRIDIRON_BOWL_MVP',
      title: 'Gridiron Bowl MVP',
      subtitle: 'Championship Game Most Outstanding Performer',
      category: 'INDIVIDUAL',
      ...gbMvpPack,
    },
    {
      id: 'OPOY',
      title: 'Offensive Player of the Year (OPOY)',
      subtitle: 'Top Offensive Playmaker Across All 32 NFU Clubs',
      category: 'INDIVIDUAL',
      ...opoyPack,
    },
    {
      id: 'DPOY',
      title: 'Defensive Player of the Year (DPOY)',
      subtitle: 'Top Defensive Game-Wrecker Across All 32 NFU Clubs',
      category: 'INDIVIDUAL',
      ...dpoyPack,
    },
    {
      id: 'AGC_OPOY',
      title: 'AGC Offensive Player of the Year',
      subtitle: 'American Gridiron Conference Top Offensive Star',
      category: 'CONFERENCE',
      ...agcOpoyPack,
    },
    {
      id: 'NGC_OPOY',
      title: 'NGC Offensive Player of the Year',
      subtitle: 'National Gridiron Conference Top Offensive Star',
      category: 'CONFERENCE',
      ...ngcOpoyPack,
    },
    {
      id: 'AGC_DPOY',
      title: 'AGC Defensive Player of the Year',
      subtitle: 'American Gridiron Conference Defensive Leader',
      category: 'CONFERENCE',
      ...agcDpoyPack,
    },
    {
      id: 'NGC_DPOY',
      title: 'NGC Defensive Player of the Year',
      subtitle: 'National Gridiron Conference Defensive Leader',
      category: 'CONFERENCE',
      ...ngcDpoyPack,
    },
    {
      id: 'OROY',
      title: 'Offensive Rookie of the Year (OROY)',
      subtitle: 'Top First-Year Offensive Impact Player',
      category: 'ROOKIE',
      ...oroyPack,
    },
    {
      id: 'DROY',
      title: 'Defensive Rookie of the Year (DROY)',
      subtitle: 'Top First-Year Defensive Impact Player',
      category: 'ROOKIE',
      ...droyPack,
    },
    {
      id: 'COACH_OF_YEAR',
      title: 'Head Coach of the Year',
      subtitle: 'Premier Sideline Leader & Game-Plan Architect',
      category: 'LEADERSHIP',
      winner: coachFinalists[0],
      runnersUp: coachFinalists.slice(1),
    },
    {
      id: 'EXECUTIVE_OF_YEAR',
      title: 'Executive / GM of the Year',
      subtitle: 'Best Roster Construction, Cap Navigation & Draft Value',
      category: 'LEADERSHIP',
      winner: execFinalists[0],
      runnersUp: execFinalists.slice(1),
    },
    {
      id: 'BEST_OL_PROTECTOR',
      title: 'Best Offensive Line Unit (Protector Award)',
      subtitle: 'Highest-Graded 5-Man Protection & Run-Blocking Front',
      category: 'TRENCH_UNIT',
      winner: olUnitFinalists[0],
      runnersUp: olUnitFinalists.slice(1),
    },
    {
      id: 'RELENTLESS_PASS_RUSH',
      title: 'Relentless Trench Pass-Rush Award',
      subtitle: 'Most Disruptive Defensive Front Seven & Pressure Unit',
      category: 'TRENCH_UNIT',
      winner: passRushFinalists[0],
      runnersUp: passRushFinalists.slice(1),
    },
  ];

  const firstTeamAllUnion = pick25PositionTeam(pool, new Set<string>(), 48, pool);
  const firstIds = new Set(firstTeamAllUnion.map((s) => s.playerId));
  const secondTeamAllUnion = pick25PositionTeam(pool, firstIds, 31, pool);
  const allAgcTeam = pick25PositionTeam(
    pool.filter((e) => e.owner.conf === 'AGC'),
    new Set<string>(),
    45,
    pool
  );
  const allNgcTeam = pick25PositionTeam(
    pool.filter((e) => e.owner.conf === 'NGC'),
    new Set<string>(),
    45,
    pool
  );

  return {
    seasonYear: state.seasonYear,
    conferred: false,
    ceremonyModalOpen: openModal,
    majorTrophies,
    firstTeamAllUnion,
    secondTeamAllUnion,
    allAgcTeam,
    allNgcTeam,
    userAwardBreakthroughLog: [],
  };
}

export const generateSeasonAwardsAndAllUnion = buildEndOfSeasonAwardsCeremony;

// ============================================================================
// 2. BLACK MONDAY LEAGUE TURNOVER WIRE (RETIREMENTS, FIRINGS & CAP CASUALTIES)
// ============================================================================

const FIRING_REASONS_41 = [
  '4-13 Finish & Missed Playoffs',
  '32nd-Ranked Pass Defense Collapse',
  'Salary Cap Insolvency & Roster Regression',
  'Owner Locker Room Confrontation After Blown Lead',
  'Bottom-5 Red-Zone Scoring Efficiency',
  'Failed Playoff Mandate & Sideline Rift',
  'Draft Class Underperformance Over 3 Seasons',
  'Blew 21-Point 3rd-Quarter Divisional Lead',
];

const RELEASE_REASONS_41 = [
  'Cap-Space Compliance Dump ($12M+ Savings)',
  'Post-June-1 Veteran Youth Movement Cut',
  'Failed Physical / High Base Salary Escalator',
  'Scheme Change Under Newly Hired Coordinator',
];

export function mapStaffRoleIdToMarketplaceCategory(
  roleId: StaffRoleId | 'ceo' | 'team_president'
): Exclude<StaffMarketplaceCategoryId, 'ALL'> {
  if (roleId === 'ceo' || roleId === 'team_president') return 'C_SUITE';
  if (roleId === 'gm' || roleId === 'scout' || roleId === 'cmo' || roleId === 'rehab' || roleId === 'dir_research_ops') {
    return 'FRONT_OFFICE';
  }
  if (roleId === 'hc' || roleId === 'asst_hc') return 'HEAD_COACH';
  if (roleId === 'oc' || roleId === 'dc' || roleId === 'stc' || roleId === 'off_pgc' || roleId === 'sr_def_asst') {
    return 'COORDINATORS';
  }
  if (
    roleId === 'qb_coach' ||
    roleId === 'rb_coach' ||
    roleId === 'wr_coach' ||
    roleId === 'te_coach' ||
    roleId === 'ol_coach' ||
    roleId === 'dl_coach' ||
    roleId === 'lb_coach' ||
    roleId === 'db_coach'
  ) {
    return 'POSITION_COACHES';
  }
  if (
    roleId === 'head_sc' ||
    roleId === 'asst_sc_1' ||
    roleId === 'asst_sc_2' ||
    roleId === 'asst_sc_3' ||
    roleId === 'asst_sc_4'
  ) {
    return 'STRENGTH_COND';
  }
  return 'ASSISTANTS_QC';
}

export function buildBlackMondayTurnoverWire(state: LeagueState): BlackMondayTurnoverWireState {
  const orgMap = state.allTeamsLeagueRosters || {};
  const retirements: BlackMondayRetirementRecord[] = [];
  const firings: BlackMondayFiringRecord[] = [];
  const capCasualties: BlackMondayCapCasualtyRecord[] = [];

  // A. Retirements across User + 31 Rival Teams (Players, Coaches & Executives)
  state.owners.forEach((ow) => {
    const isUser = ow.id === state.userTeamId;
    const roster = isUser ? state.roster || [] : orgMap[ow.id]?.roster || [];
    const staffList = isUser ? state.staff || [] : orgMap[ow.id]?.staff || [];

    // Veteran players age 32+ (up to 2 per team, prioritized for user legends & league stars)
    const retiringPlayers = [...roster]
      .filter((p) => p.age >= (isUser ? 31 : 33))
      .sort((a, b) => b.age * 2 + b.ovr - (a.age * 2 + a.ovr))
      .slice(0, isUser ? 3 : 1);

    retiringPlayers.forEach((pl) => {
      const seasons = clampVal(pl.age - 21, 6, 18);
      const games = seasons * 15 - (hashStr(pl.id) % 14);
      const starts = Math.max(20, games - (hashStr(pl.name) % 24));
      const allUnionNods = pl.ovr >= 88 ? 4 + (hashStr(pl.id) % 4) : pl.ovr >= 82 ? 1 + (hashStr(pl.id) % 3) : 0;
      const rings = hashStr(`${ow.id}_${pl.id}`) % 5 === 0 ? 1 + (hashStr(pl.id) % 2) : 0;
      const careerStat =
        pl.pos === 'QB'
          ? `${(seasons * 3680).toLocaleString()} Pass Yds · ${seasons * 24} TDs · ${(93 + (pl.ovr - 75) * 0.6).toFixed(1)} RTG`
          : pl.pos === 'WR' || pl.pos === 'TE'
          ? `${seasons * 64} Rec · ${(seasons * 890).toLocaleString()} Yds · ${seasons * 6} TDs`
          : pl.pos === 'RB'
          ? `${(seasons * 910).toLocaleString()} Rush Yds · ${seasons * 7} TDs`
          : pl.pos === 'DL' || pl.pos === 'LB'
          ? `${(seasons * 8.5).toFixed(1)} Sacks · ${seasons * 68} Tackles`
          : pl.pos === 'CB' || pl.pos === 'S'
          ? `${seasons * 3} INT · ${seasons * 11} PD`
          : `${starts} Career Starts · Anchor Starter`;

      const capFreedM = r2(Math.max(1.2, pl.baseSalary || 4.5));
      const deadCapM = r2(Math.max(0, (pl.signingBonusProrated || 1.2) * 0.35));

      retirements.push({
        id: `ret_p_${state.seasonYear}_${ow.id}_${pl.id}`,
        entityId: pl.id,
        entityType: 'PLAYER',
        name: pl.name,
        posOrRole: pl.pos,
        age: pl.age,
        ovr: pl.ovr,
        teamId: ow.id,
        teamAbbr: ow.abbr,
        teamName: `${ow.city} ${ow.name}`,
        isUserTeam: isUser,
        seasonsPlayed: seasons,
        careerGames: games,
        careerStarts: starts,
        careerStatLine: careerStat,
        allUnionNods,
        championshipRings: rings,
        capFreedM,
        deadCapM,
        almaMaterCollege: pl.almaMaterCollege || pl.college,
        hometownCity: pl.hometownCity,
        hometownState: pl.hometownState,
      });
    });

    // Senior Retiring Coaches / Executives (age 64+)
    const oldCoach = staffList.find((s) => (s.age || 45) >= 64);
    if (oldCoach && (isUser || hashStr(`${ow.id}_${state.seasonYear}`) % 4 === 0)) {
      const yrs = clampVal((oldCoach.age || 65) - 34, 14, 34);
      const w = Math.round(yrs * 8.8);
      const l = Math.round(yrs * 7.6);
      retirements.push({
        id: `ret_s_${state.seasonYear}_${ow.id}_${oldCoach.id}`,
        entityId: `${ow.id}_${oldCoach.id}`,
        entityType: oldCoach.dept === 'Front Office' ? 'EXECUTIVE' : 'COACH',
        name: oldCoach.name,
        posOrRole: oldCoach.role,
        age: oldCoach.age || 66,
        ovr: oldCoach.rating,
        teamId: ow.id,
        teamAbbr: ow.abbr,
        teamName: `${ow.city} ${ow.name}`,
        isUserTeam: isUser,
        seasonsPlayed: yrs,
        careerGames: w + l,
        careerStarts: w + l,
        careerStatLine: `Career ${w}-${l} Coaching/Exec Record · ${Math.round(yrs / 4)} Postseason Trips`,
        allUnionNods: oldCoach.rating >= 86 ? 2 : 0,
        championshipRings: oldCoach.rating >= 88 ? 1 : 0,
        capFreedM: r2(oldCoach.salary || 3.5),
        deadCapM: 0,
      });
    }
  });

  // B. Black Monday Firings — strictly gated to Offseason Stage 1 after a completed season (never Preseason/Regular Season/Playoffs or 0-0 teams!)
  const hasCompletedSeasonRecords = state.owners.some(
    (o) => (o.wins || 0) + (o.losses || 0) > 0
  );
  const isOffseasonStage1 =
    state.phase === 'Offseason' && (state.week || 1) === 1 && hasCompletedSeasonRecords;

  const aiUnderperformers = isOffseasonStage1
    ? [...state.owners]
        .filter(
          (o) =>
            o.id !== state.userTeamId &&
            (o.wins || 0) + (o.losses || 0) > 0 &&
            (o.losses > o.wins || o.wins <= 9)
        )
        .sort((a, b) => a.wins - b.wins || a.pf - a.pa - (b.pf - b.pa))
        .slice(0, 10)
    : [];

  aiUnderperformers.forEach((ow, idx) => {
    const org = orgMap[ow.id];
    const staffList = org?.staff || [];
    const rolesToFire: (StaffRoleId | 'team_president')[] =
      idx < 5
        ? ['hc', 'oc', 'dc', 'gm']
        : idx < 8
        ? ['oc', 'dc', 'qb_coach']
        : ['dc', 'ol_coach', 'team_president'];

    rolesToFire.forEach((roleId, rIdx) => {
      const found = staffList.find((s) => s.id === roleId);
      const h = hashStr(`fire_${state.seasonYear}_${ow.id}_${roleId}`);
      const staffName =
        found?.name ||
        (roleId === 'team_president'
          ? org?.cSuite?.president?.name ||
            `${FIRST_NAMES_41[h % FIRST_NAMES_41.length]} ${LAST_NAMES_41[(h + 7) % LAST_NAMES_41.length]}`
          : `${FIRST_NAMES_41[h % FIRST_NAMES_41.length]} ${LAST_NAMES_41[(h + 13) % LAST_NAMES_41.length]}`);
      const roleLabel =
        found?.role ||
        (roleId === 'team_president'
          ? 'Team President'
          : roleId === 'hc'
          ? 'Head Coach'
          : roleId === 'oc'
          ? 'Offensive Coordinator'
          : roleId === 'dc'
          ? 'Defensive Coordinator'
          : roleId === 'gm'
          ? 'General Manager'
          : roleId === 'qb_coach'
          ? 'Quarterbacks Coach'
          : 'Offensive Line Coach');
      const rating = clampVal(found?.rating || 74 + (h % 13), 70, 91);
      const age = found?.age || 41 + (h % 20);
      const recordTag =
        (ow.ties || 0) > 0 ? `${ow.wins}-${ow.losses}-${ow.ties}` : `${ow.wins}-${ow.losses}`;
      const reason =
        idx < 3 && roleId === 'hc' && (ow.wins || 0) + (ow.losses || 0) > 0
          ? `${recordTag} Finish & Missed Playoffs`
          : FIRING_REASONS_41[(h + rIdx) % FIRING_REASONS_41.length];

      firings.push({
        id: `bm_fire_${state.seasonYear}_${ow.id}_${roleId}`,
        staffCandidateId: `fa_fired_${state.seasonYear}_${ow.id}_${roleId}`,
        name: staffName,
        age,
        roleId,
        roleLabel,
        category: mapStaffRoleIdToMarketplaceCategory(roleId),
        rating,
        schemeFit: SCHEMES_41[h % SCHEMES_41.length],
        formerTeamId: ow.id,
        formerTeamAbbr: ow.abbr,
        formerTeamName: `${ow.city} ${ow.name}`,
        firingReason: reason,
        seekingRedemption: true,
      });
    });
  });

  // Build strict mutual-exclusion sets so NO retired player or fired staffer can EVER appear in Cap-Casualty Releases
  const normalizePersonKey = (s?: string) => (s || '').trim().toLowerCase();
  const retiredPersonKeys = new Set<string>();
  retirements.forEach((r) => {
    if (r.id) retiredPersonKeys.add(normalizePersonKey(r.id));
    if (r.entityId) retiredPersonKeys.add(normalizePersonKey(r.entityId));
    if (r.name) retiredPersonKeys.add(normalizePersonKey(r.name));
  });
  const firedPersonKeys = new Set<string>();
  firings.forEach((f) => {
    if (f.id) firedPersonKeys.add(normalizePersonKey(f.id));
    if (f.staffCandidateId) firedPersonKeys.add(normalizePersonKey(f.staffCandidateId));
    if (f.name) firedPersonKeys.add(normalizePersonKey(f.name));
  });

  // C. Cap-Casualty Veteran Releases across cap-strapped AI teams (strictly excluding anyone in Retirements or Firings)
  const capStrappedAi = [...state.owners]
    .filter((o) => o.id !== state.userTeamId)
    .sort((a, b) => a.capSpaceM - b.capSpaceM)
    .slice(0, 12);

  const seenCapCutKeys = new Set<string>();

  capStrappedAi.forEach((ow) => {
    const roster = orgMap[ow.id]?.roster || [];
    const cutCandidates = [...roster]
      .filter((p) => {
        if (p.age < 27 || (p.baseSalary || 0) < 5.0) return false;
        const idKey = normalizePersonKey(p.id);
        const nameKey = normalizePersonKey(p.name);
        if (
          retiredPersonKeys.has(idKey) ||
          retiredPersonKeys.has(nameKey) ||
          firedPersonKeys.has(idKey) ||
          firedPersonKeys.has(nameKey) ||
          seenCapCutKeys.has(idKey) ||
          seenCapCutKeys.has(nameKey)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.baseSalary || 0) - (a.baseSalary || 0))
      .slice(0, 2);

    cutCandidates.forEach((pl, idx) => {
      seenCapCutKeys.add(normalizePersonKey(pl.id));
      seenCapCutKeys.add(normalizePersonKey(pl.name));
      const h = hashStr(`cut_${state.seasonYear}_${ow.id}_${pl.id}`);
      const priorSal = r2(Math.max(7.2, (pl.baseSalary || 9.5) + (pl.signingBonusProrated || 2.1)));
      const deadHit = r2(Math.max(1.5, (pl.signingBonusProrated || 2.4) * 1.15));
      capCasualties.push({
        id: `cap_cut_${state.seasonYear}_${ow.id}_${pl.id}`,
        player: {
          ...pl,
          id: `cc_${state.seasonYear}_${pl.id}`,
          yearsLeft: 1,
          morale: 76,
        },
        formerTeamId: ow.id,
        formerTeamAbbr: ow.abbr,
        formerTeamName: `${ow.city} ${ow.name}`,
        priorSalaryM: priorSal,
        deadCapHitM: deadHit,
        releaseReason: RELEASE_REASONS_41[(h + idx) % RELEASE_REASONS_41.length],
        signedByUser: false,
      });
    });
  });

  return deduplicateBlackMondayWire({
    seasonYear: state.seasonYear,
    retirements,
    firings,
    capCasualties,
  });
}

/**
 * SYSTEM UPDATE 6.2: Enforces strict 100% mutual exclusion across Retirements,
 * Black Monday Firings, and Cap-Casualty Releases — healing even legacy saves!
 */
export function deduplicateBlackMondayWire(
  wire: BlackMondayTurnoverWireState
): BlackMondayTurnoverWireState {
  const norm = (s?: string) => (s || '').trim().toLowerCase();
  const seenRetKeys = new Set<string>();
  const cleanRetirements: BlackMondayRetirementRecord[] = [];
  (wire.retirements || []).forEach((r) => {
    const idKey = norm(r.entityId || r.id);
    const nameKey = norm(r.name);
    if ((idKey && seenRetKeys.has(idKey)) || (nameKey && seenRetKeys.has(nameKey))) return;
    if (idKey) seenRetKeys.add(idKey);
    if (r.id) seenRetKeys.add(norm(r.id));
    if (nameKey) seenRetKeys.add(nameKey);
    cleanRetirements.push(r);
  });

  const seenFireKeys = new Set<string>();
  const cleanFirings: BlackMondayFiringRecord[] = [];
  (wire.firings || []).forEach((f) => {
    const idKey = norm(f.staffCandidateId || f.id);
    const nameKey = norm(f.name);
    if (
      (idKey && (seenRetKeys.has(idKey) || seenFireKeys.has(idKey))) ||
      (nameKey && (seenRetKeys.has(nameKey) || seenFireKeys.has(nameKey)))
    ) {
      return;
    }
    if (idKey) seenFireKeys.add(idKey);
    if (f.id) seenFireKeys.add(norm(f.id));
    if (nameKey) seenFireKeys.add(nameKey);
    cleanFirings.push(f);
  });

  const seenCutKeys = new Set<string>();
  const cleanCapCasualties: BlackMondayCapCasualtyRecord[] = [];
  (wire.capCasualties || []).forEach((c) => {
    const rawPid = (c.player?.id || '').replace(/^cc_\d{4}_/, '');
    const pidKey = norm(c.player?.id);
    const rawKey = norm(rawPid);
    const nameKey = norm(c.player?.name);
    if (
      (pidKey && (seenRetKeys.has(pidKey) || seenFireKeys.has(pidKey) || seenCutKeys.has(pidKey))) ||
      (rawKey && (seenRetKeys.has(rawKey) || seenFireKeys.has(rawKey) || seenCutKeys.has(rawKey))) ||
      (nameKey && (seenRetKeys.has(nameKey) || seenFireKeys.has(nameKey) || seenCutKeys.has(nameKey)))
    ) {
      return;
    }
    if (pidKey) seenCutKeys.add(pidKey);
    if (rawKey) seenCutKeys.add(rawKey);
    if (nameKey) seenCutKeys.add(nameKey);
    cleanCapCasualties.push(c);
  });

  return {
    seasonYear: wire.seasonYear,
    retirements: cleanRetirements,
    firings: cleanFirings,
    capCasualties: cleanCapCasualties,
  };
}

// ============================================================================
// 3. 350+ FREE AGENT STAFF DATABASE & 32-TEAM POACHING ENGINE
// ============================================================================

const ROLE_BLUEPRINTS_35: {
  roleId: StaffRoleId | 'ceo' | 'team_president';
  roleLabel: string;
  category: Exclude<StaffMarketplaceCategoryId, 'ALL'>;
  baseSalaryM: number;
  countInPool: number;
}[] = [
  { roleId: 'ceo', roleLabel: 'Chief Executive Officer (CEO)', category: 'C_SUITE', baseSalaryM: 8.5, countInPool: 12 },
  { roleId: 'team_president', roleLabel: 'Team President', category: 'C_SUITE', baseSalaryM: 6.5, countInPool: 14 },
  { roleId: 'gm', roleLabel: 'General Manager', category: 'FRONT_OFFICE', baseSalaryM: 5.8, countInPool: 18 },
  { roleId: 'scout', roleLabel: 'VP / Head of College Scouting', category: 'FRONT_OFFICE', baseSalaryM: 2.4, countInPool: 16 },
  { roleId: 'cmo', roleLabel: 'Chief Medical Officer', category: 'FRONT_OFFICE', baseSalaryM: 1.9, countInPool: 12 },
  { roleId: 'rehab', roleLabel: 'Director of Rehab & Recovery', category: 'FRONT_OFFICE', baseSalaryM: 1.3, countInPool: 10 },
  { roleId: 'dir_research_ops', roleLabel: 'Director of Analytics & Research', category: 'FRONT_OFFICE', baseSalaryM: 1.8, countInPool: 12 },
  { roleId: 'hc', roleLabel: 'Head Coach', category: 'HEAD_COACH', baseSalaryM: 9.5, countInPool: 22 },
  { roleId: 'asst_hc', roleLabel: 'Assistant Head Coach', category: 'HEAD_COACH', baseSalaryM: 3.4, countInPool: 14 },
  { roleId: 'oc', roleLabel: 'Offensive Coordinator', category: 'COORDINATORS', baseSalaryM: 4.2, countInPool: 20 },
  { roleId: 'dc', roleLabel: 'Defensive Coordinator', category: 'COORDINATORS', baseSalaryM: 4.1, countInPool: 20 },
  { roleId: 'stc', roleLabel: 'Special Teams Coordinator', category: 'COORDINATORS', baseSalaryM: 2.1, countInPool: 14 },
  { roleId: 'off_pgc', roleLabel: 'Offensive Pass Game Coordinator', category: 'COORDINATORS', baseSalaryM: 2.3, countInPool: 12 },
  { roleId: 'sr_def_asst', roleLabel: 'Senior Defensive Assistant', category: 'COORDINATORS', baseSalaryM: 2.2, countInPool: 12 },
  { roleId: 'qb_coach', roleLabel: 'Quarterbacks Coach', category: 'POSITION_COACHES', baseSalaryM: 1.8, countInPool: 14 },
  { roleId: 'rb_coach', roleLabel: 'Running Backs Coach', category: 'POSITION_COACHES', baseSalaryM: 1.2, countInPool: 12 },
  { roleId: 'wr_coach', roleLabel: 'Wide Receivers Coach', category: 'POSITION_COACHES', baseSalaryM: 1.5, countInPool: 12 },
  { roleId: 'te_coach', roleLabel: 'Tight Ends Coach', category: 'POSITION_COACHES', baseSalaryM: 1.1, countInPool: 10 },
  { roleId: 'ol_coach', roleLabel: 'Offensive Line Coach', category: 'POSITION_COACHES', baseSalaryM: 1.9, countInPool: 14 },
  { roleId: 'dl_coach', roleLabel: 'Defensive Line Coach', category: 'POSITION_COACHES', baseSalaryM: 1.8, countInPool: 14 },
  { roleId: 'lb_coach', roleLabel: 'Linebackers Coach', category: 'POSITION_COACHES', baseSalaryM: 1.5, countInPool: 12 },
  { roleId: 'db_coach', roleLabel: 'Secondary / Defensive Backs Coach', category: 'POSITION_COACHES', baseSalaryM: 1.7, countInPool: 14 },
  { roleId: 'asst_ol', roleLabel: 'Assistant Offensive Line Coach', category: 'ASSISTANTS_QC', baseSalaryM: 0.85, countInPool: 10 },
  { roleId: 'asst_qb_wr', roleLabel: 'Assistant QB / WR Coach', category: 'ASSISTANTS_QC', baseSalaryM: 0.85, countInPool: 10 },
  { roleId: 'asst_lb', roleLabel: 'Assistant Linebackers Coach', category: 'ASSISTANTS_QC', baseSalaryM: 0.8, countInPool: 10 },
  { roleId: 'asst_db_saf', roleLabel: 'Safeties / Assistant DB Coach', category: 'ASSISTANTS_QC', baseSalaryM: 0.85, countInPool: 10 },
  { roleId: 'off_qc_1', roleLabel: 'Offensive Quality Control', category: 'ASSISTANTS_QC', baseSalaryM: 0.65, countInPool: 12 },
  { roleId: 'def_qc_1', roleLabel: 'Defensive Quality Control', category: 'ASSISTANTS_QC', baseSalaryM: 0.65, countInPool: 12 },
  { roleId: 'head_sc', roleLabel: 'Head Strength & Conditioning', category: 'STRENGTH_COND', baseSalaryM: 1.25, countInPool: 14 },
  { roleId: 'asst_sc_1', roleLabel: 'Assistant Strength & Speed Coach', category: 'STRENGTH_COND', baseSalaryM: 0.75, countInPool: 14 },
];

export function buildStaffMarketplaceState(
  state: LeagueState,
  wire?: BlackMondayTurnoverWireState | null
): StaffMarketplaceState {
  const usedNames = new Set<string>(
    (state.worldEntityRegistry?.usedFullNames || []).map((n) => n.toLowerCase())
  );
  (state.staff || []).forEach((s) => usedNames.add(s.name.toLowerCase()));
  (state.roster || []).forEach((p) => usedNames.add(p.name.toLowerCase()));
  Object.values(state.allTeamsLeagueRosters || {}).forEach((org) => {
    (org.staff || []).forEach((s) => usedNames.add(s.name.toLowerCase()));
    (org.roster || []).forEach((p) => usedNames.add(p.name.toLowerCase()));
  });

  const marketRng = createLivingWorldRng(
    `${state.universeSeed || 'NFU'}_staff_market_${state.seasonYear}`
  );
  const pool: FreeAgentStaffCandidate[] = [];
  const rivalTeamVacancies: Record<string, string[]> = {};

  // 0. SYSTEM UPDATE 4.8: Retiring Player-to-Coach Living World Pipeline (4-6 top high-IQ veterans)
  const retiringPipe = buildLivingWorldRetiringPipelines(state, wire);
  retiringPipe.formerPlayerCoachCandidates.forEach((fp) => {
    const cleanName = sanitizePersonName(fp.name, fp.id);
    usedNames.add(cleanName.toLowerCase());
    pool.push({ ...fp, name: cleanName });
  });

  // 1. Inject all Black Monday fired staffers with "Seeking Redemption" tag
  (wire?.firings || []).forEach((f) => {
    const cleanName = sanitizePersonName(f.name, f.id);
    usedNames.add(cleanName.toLowerCase());
    if (!rivalTeamVacancies[f.formerTeamId]) rivalTeamVacancies[f.formerTeamId] = [];
    if (!rivalTeamVacancies[f.formerTeamId].includes(f.roleLabel)) {
      rivalTeamVacancies[f.formerTeamId].push(f.roleLabel);
    }
    const baseRole = ROLE_BLUEPRINTS_35.find((r) => r.roleId === f.roleId);
    const college = pickPositionWeightedCollege(undefined, marketRng);
    const ht = pickHometownForCollege(college, marketRng);
    pool.push({
      id: f.staffCandidateId,
      name: cleanName,
      age: f.age,
      roleId: f.roleId,
      roleLabel: f.roleLabel,
      category: f.category === 'ALL' ? 'COORDINATORS' : f.category,
      rating: f.rating,
      teachingRating: clampVal(f.rating + 2, 68, 96),
      schemeAdaptation: clampVal(f.rating + 1, 68, 96),
      schemeFit: f.schemeFit,
      specialtyTrait: SPECIALTY_TRAITS_41[hashStr(f.id) % SPECIALTY_TRAITS_41.length],
      desiredSalaryM: r2((baseRole?.baseSalaryM || 2.5) * (0.85 + (f.rating - 75) * 0.02)),
      formerTeamAbbr: f.formerTeamAbbr,
      formerTeamName: f.formerTeamName,
      seekingRedemption: true,
      hiredByTeamId: null,
      almaMaterCollege: college,
      hometownCity: ht.hometownCity,
      hometownState: ht.hometownState,
    });
  });

  // 2. Generate 360+ unique unemployed free agent staff across all 35 organizational roles
  let serial = 1;
  const ownersCount = Math.max(1, state.owners.length);
  for (const bp of ROLE_BLUEPRINTS_35) {
    for (let i = 0; i < bp.countInPool; i++) {
      const seed = hashStr(
        `fa_staff_${state.universeSeed || 'NFU'}_${state.seasonYear}_${bp.roleId}_${i}_${serial}`
      );
      let fIdx = Math.abs(seed) % FIRST_NAMES_41.length;
      let lIdx = Math.abs(seed >>> 4) % LAST_NAMES_41.length;
      if (FIRST_NAMES_41[fIdx].toLowerCase() === LAST_NAMES_41[lIdx].toLowerCase()) {
        lIdx = (lIdx + 7) % LAST_NAMES_41.length;
      }
      let candidateName = sanitizePersonName(
        `${FIRST_NAMES_41[fIdx]} ${LAST_NAMES_41[lIdx]}`,
        `fa_staff_${bp.roleId}_${serial}`
      );
      let guard = 0;
      while (usedNames.has(candidateName.toLowerCase()) && guard < 120) {
        guard++;
        fIdx = (fIdx + 7) % FIRST_NAMES_41.length;
        lIdx = (lIdx + 11) % LAST_NAMES_41.length;
        const mi = String.fromCharCode(65 + (Math.abs(seed + guard) % 26));
        candidateName = sanitizePersonName(
          guard > 20
            ? `${FIRST_NAMES_41[fIdx]} ${mi}. ${LAST_NAMES_41[lIdx]}`
            : `${FIRST_NAMES_41[fIdx]} ${LAST_NAMES_41[lIdx]}`,
          `fa_staff_${bp.roleId}_${serial}_${guard}`
        );
      }
      usedNames.add(candidateName.toLowerCase());

      const rating = clampVal(69 + ((seed + i * 7) % 24), 68, 93);
      const age = clampVal(30 + (seed % 34), 29, 64);
      const formerOwner = state.owners[(seed + i) % ownersCount];
      const college = pickPositionWeightedCollege(undefined, marketRng);
      const ht = pickHometownForCollege(college, marketRng);
      pool.push({
        id: `fa_staff_${state.seasonYear}_${bp.roleId}_${serial}`,
        name: candidateName,
        age,
        roleId: bp.roleId,
        roleLabel: bp.roleLabel,
        category: bp.category,
        rating,
        teachingRating: clampVal(rating + ((seed % 7) - 3), 66, 97),
        schemeAdaptation: clampVal(rating + (((seed >>> 3) % 7) - 3), 66, 97),
        schemeFit: SCHEMES_41[(seed + i) % SCHEMES_41.length],
        specialtyTrait: SPECIALTY_TRAITS_41[(seed + serial) % SPECIALTY_TRAITS_41.length],
        desiredSalaryM: r2(
          Math.max(0.55, bp.baseSalaryM * (0.78 + Math.max(0, rating - 72) * 0.022))
        ),
        formerTeamAbbr: i % 3 === 0 ? 'COLL' : formerOwner?.abbr || 'NFU',
        formerTeamName:
          i % 3 === 0
            ? `${COLLEGES_41[seed % COLLEGES_41.length]} Staff`
            : `${formerOwner?.city || 'Union'} ${formerOwner?.name || 'Club'}`,
        seekingRedemption: false,
        hiredByTeamId: null,
        almaMaterCollege: college,
        hometownCity: ht.hometownCity,
        hometownState: ht.hometownState,
      });
      serial++;
    }
  }

  return {
    seasonYear: state.seasonYear,
    freeAgentPool: pool.sort((a, b) => {
      // Keep newly retired Former NFU Players prominently surfaced near the top alongside top-rated candidates
      if (Boolean(a.isFormerNfuPlayer) !== Boolean(b.isFormerNfuPlayer)) {
        return a.isFormerNfuPlayer ? -1 : 1;
      }
      return b.rating - a.rating;
    }),
    rivalTeamVacancies,
    recentLeagueHiresLog: [],
  };
}

export function getStaffPromotionTierRank(roleId: StaffRoleId | 'ceo' | 'team_president'): number {
  if (roleId === 'ceo' || roleId === 'team_president') return 6;
  if (roleId === 'gm' || roleId === 'hc') return 5;
  if (roleId === 'oc' || roleId === 'dc' || roleId === 'stc' || roleId === 'asst_hc' || roleId === 'scout') return 4;
  if (roleId === 'off_pgc' || roleId === 'sr_def_asst' || roleId === 'cmo' || roleId === 'dir_research_ops') return 3;
  if (
    roleId === 'qb_coach' ||
    roleId === 'rb_coach' ||
    roleId === 'wr_coach' ||
    roleId === 'te_coach' ||
    roleId === 'ol_coach' ||
    roleId === 'dl_coach' ||
    roleId === 'lb_coach' ||
    roleId === 'db_coach' ||
    roleId === 'head_sc' ||
    roleId === 'rehab'
  ) {
    return 2;
  }
  return 1;
}

export function getEligiblePoachPromotionTargets(
  rivalStaff: StaffMember
): { targetRoleId: StaffRoleId | 'ceo' | 'team_president'; label: string }[] {
  const rank = getStaffPromotionTierRank(rivalStaff.id);
  const targets: { targetRoleId: StaffRoleId | 'ceo' | 'team_president'; label: string }[] = [];
  const tier = rivalStaff.bearsTier ?? 0;

  // Front Office / Scouting / Research rising stars -> General Manager or Team President
  if (rivalStaff.id === 'scout' || rivalStaff.id === 'dir_research_ops' || rivalStaff.dept === 'Front Office') {
    if (rank < 5) targets.push({ targetRoleId: 'gm', label: 'General Manager (Promotion)' });
    if (rank < 6) targets.push({ targetRoleId: 'team_president', label: 'Team President (Promotion)' });
    return targets;
  }

  // Tier 6 Quality Control -> Tier 4 Position Coach or Tier 5 Assistant Position Coach (1-Tier Promotion)
  if (tier === 6 || rivalStaff.id.includes('_qc_')) {
    if (rivalStaff.side === 'DEF') {
      targets.push({ targetRoleId: 'db_coach', label: 'Secondary / DB Coach (Promotion)' });
      targets.push({ targetRoleId: 'lb_coach', label: 'Linebackers Coach (Promotion)' });
      targets.push({ targetRoleId: 'asst_db_saf', label: 'Asst. DB / Nickel Coach (Promotion)' });
    } else if (rivalStaff.dept === 'Strength & Analytics') {
      targets.push({ targetRoleId: 'head_sc', label: 'Head S&C Director (Promotion)' });
    } else {
      targets.push({ targetRoleId: 'qb_coach', label: 'Quarterbacks Coach (Promotion)' });
      targets.push({ targetRoleId: 'wr_coach', label: 'Wide Receivers Coach (Promotion)' });
      targets.push({ targetRoleId: 'asst_qb_wr', label: 'Asst. QB / Pass-Game Coach (Promotion)' });
    }
    return targets;
  }

  // Tier 5 Assistant Position Coach -> Tier 4 Primary Position Coach (1-Tier Promotion)
  if (tier === 5 || rivalStaff.id.startsWith('asst_') || rivalStaff.id === 'def_asst_nickel') {
    if (rivalStaff.id === 'asst_ol') {
      targets.push({ targetRoleId: 'ol_coach', label: 'Offensive Line Coach (Promotion)' });
      targets.push({ targetRoleId: 'off_pgc', label: 'Passing Game Coordinator (Promotion)' });
    } else if (rivalStaff.id === 'asst_qb_wr') {
      targets.push({ targetRoleId: 'qb_coach', label: 'Quarterbacks Coach (Promotion)' });
      targets.push({ targetRoleId: 'wr_coach', label: 'Wide Receivers Coach (Promotion)' });
      targets.push({ targetRoleId: 'off_pgc', label: 'Passing Game Coordinator (Promotion)' });
    } else if (rivalStaff.id === 'asst_lb') {
      targets.push({ targetRoleId: 'lb_coach', label: 'Linebackers Coach (Promotion)' });
      targets.push({ targetRoleId: 'dl_coach', label: 'Defensive Line Coach (Promotion)' });
    } else if (rivalStaff.id === 'asst_db_saf' || rivalStaff.id === 'def_asst_nickel') {
      targets.push({ targetRoleId: 'db_coach', label: 'Secondary / DB Coach (Promotion)' });
      targets.push({ targetRoleId: 'sr_def_asst', label: 'Defensive Pass-Game Coord (Promotion)' });
    } else if (rivalStaff.id === 'asst_st') {
      targets.push({ targetRoleId: 'stc', label: 'Special Teams Coordinator (Promotion)' });
    } else if (rivalStaff.side === 'DEF') {
      targets.push({ targetRoleId: 'lb_coach', label: 'Linebackers Coach (Promotion)' });
    } else {
      targets.push({ targetRoleId: 'qb_coach', label: 'Quarterbacks Coach (Promotion)' });
    }
    return targets;
  }

  // Tier 4 Primary Position Coach -> Tier 3 Passing/Run Game Coordinator or Tier 2 OC/DC
  if (tier === 4 || rank === 2) {
    if (rivalStaff.side === 'DEF') {
      targets.push({ targetRoleId: 'sr_def_asst', label: 'Defensive Pass-Game Coord (Promotion)' });
      targets.push({ targetRoleId: 'dc', label: 'Defensive Coordinator (Promotion)' });
    } else {
      targets.push({ targetRoleId: 'off_pgc', label: 'Passing Game Coordinator (Promotion)' });
      targets.push({ targetRoleId: 'oc', label: 'Offensive Coordinator (Promotion)' });
    }
    return targets;
  }

  // Tier 3 Passing/Run Game Coordinator & Senior Def Asst -> Tier 2 Play-Calling OC/DC or Tier 1 HC
  if (tier === 3 || rank === 3) {
    if (rivalStaff.side === 'DEF' || rivalStaff.id === 'db_coach' || rivalStaff.id === 'sr_def_asst') {
      targets.push({ targetRoleId: 'dc', label: 'Defensive Coordinator (Promotion)' });
      targets.push({ targetRoleId: 'hc', label: 'Head Coach (Promotion)' });
    } else {
      targets.push({ targetRoleId: 'oc', label: 'Offensive Coordinator (Promotion)' });
      targets.push({ targetRoleId: 'hc', label: 'Head Coach (Promotion)' });
    }
    return targets;
  }

  if (rank <= 4 && rivalStaff.dept !== 'Medical') {
    targets.push({ targetRoleId: 'hc', label: 'Head Coach (Promotion)' });
  }
  if (rank <= 3 && (rivalStaff.side === 'OFF' || rivalStaff.dept === 'Position Coach')) {
    targets.push({ targetRoleId: 'oc', label: 'Offensive Coordinator (Promotion)' });
  }
  if (rank <= 3 && (rivalStaff.side === 'DEF' || rivalStaff.dept === 'Position Coach')) {
    targets.push({ targetRoleId: 'dc', label: 'Defensive Coordinator (Promotion)' });
  }
  if (rank <= 2) {
    targets.push({ targetRoleId: 'stc', label: 'Special Teams Coordinator (Promotion)' });
    targets.push({ targetRoleId: 'off_pgc', label: 'Pass Game Coordinator (Promotion)' });
  }
  if (rivalStaff.dept === 'Strength & Analytics' && rank < 2) {
    targets.push({ targetRoleId: 'head_sc', label: 'Head S&C Director (Promotion)' });
  }
  return targets;
}

export function simulateRivalStaffVacancyFills(
  state: LeagueState
): {
  nextMarketplace: StaffMarketplaceState;
  hiresLog: string[];
} {
  const market = state.staffMarketplace || buildStaffMarketplaceState(state, state.blackMondayWire);
  const pool = [...market.freeAgentPool];
  const nextVacancies: Record<string, string[]> = {};
  const hiresLog: string[] = [];

  Object.entries(market.rivalTeamVacancies || {}).forEach(([teamId, roles]) => {
    const owner = state.owners.find((o) => o.id === teamId);
    const remaining: string[] = [];
    roles.forEach((roleLabel, idx) => {
      // Fill ~60% of vacancies per offseason stage advance
      if (idx === 0 || hashStr(`${teamId}_${roleLabel}_${state.week}`) % 2 === 0) {
        const candIdx = pool.findIndex(
          (c) =>
            !c.hiredByTeamId &&
            (c.roleLabel.toLowerCase().includes(roleLabel.toLowerCase().split(' ')[0]) ||
              (roleLabel.includes('Head Coach') && c.roleId === 'hc') ||
              (roleLabel.includes('Offensive') && c.roleId === 'oc') ||
              (roleLabel.includes('Defensive') && c.roleId === 'dc'))
        );
        if (candIdx >= 0) {
          pool[candIdx] = { ...pool[candIdx], hiredByTeamId: teamId };
          hiresLog.push(
            `${owner?.abbr || teamId} hired ${pool[candIdx].name} as ${roleLabel} (from Free Agent Staff Pool)`
          );
          return;
        }
      }
      remaining.push(roleLabel);
    });
    if (remaining.length > 0) nextVacancies[teamId] = remaining;
  });

  return {
    nextMarketplace: {
      ...market,
      freeAgentPool: pool,
      rivalTeamVacancies: nextVacancies,
      recentLeagueHiresLog: [...hiresLog, ...(market.recentLeagueHiresLog || [])].slice(0, 18),
    },
    hiresLog,
  };
}

// ============================================================================
// 4. OOTP 27 OFFSEASON DEVELOPMENT LAB (6-10 SLOTS)
// ============================================================================

export const DEV_LAB_PROGRAMS: {
  id: DevLabProgramId;
  title: string;
  targetPositions: string[];
  description: string;
  breakthroughBoost: string;
}[] = [
  {
    id: 'QB_POCKET_PROCESSING',
    title: 'QB Pocket Read & Processing',
    targetPositions: ['QB'],
    description: 'VR blitz-recognition reps, footwork timing, and full-field coverage diagnosis.',
    breakthroughBoost: '+3 to +4 OVR, +Awareness & Dev Trait Tier Jump',
  },
  {
    id: 'EXPLOSIVE_ROUTE_SEPARATION',
    title: 'Explosive Route Separation',
    targetPositions: ['WR', 'TE', 'RB'],
    description: 'Release packages vs press-man, stem deceleration, and contested catch tracking.',
    breakthroughBoost: '+3 to +4 OVR, +Speed/Separation & Dev Trait Jump',
  },
  {
    id: 'TRENCH_PASS_BLOCK_ANCHOR',
    title: 'Trench Pass-Block Anchor',
    targetPositions: ['OL', 'TE'],
    description: 'Independent hand strikes, stunt pass-offs, and core leverage anchor drills.',
    breakthroughBoost: '+3 to +4 OVR, +Strength & Zero-Pressure Anchor',
  },
  {
    id: 'PASS_RUSH_COUNTER_MOVES',
    title: 'Pass-Rush Counter Moves',
    targetPositions: ['DL', 'LB'],
    description: 'Ghost-rip bend, long-arm stab counters, and interior gap swim mechanics.',
    breakthroughBoost: '+3 to +4 OVR, +Pass Rush & Dev Trait Tier Jump',
  },
  {
    id: 'BALL_HAWK_COVERAGE_INSTINCTS',
    title: 'Ball-Hawk Coverage Instincts',
    targetPositions: ['DB', 'LB'],
    description: 'Hip-turn fluidity, route-concept film study, and red-zone ball-tracking drills.',
    breakthroughBoost: '+3 to +4 OVR, +Awareness & Turnover Instincts',
  },
  {
    id: 'VETERAN_DURABILITY_STAMINA',
    title: 'Veteran Age-30+ Durability & Stamina Preservation',
    targetPositions: ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P'],
    description: 'Cryo-recovery biomechanics, soft-tissue load management, and anti-regression conditioning.',
    breakthroughBoost: 'Halts Age-30+ Decline, +1 to +3 OVR & -Injury Risk',
  },
];

export function getDevLabMaxSlots(state: LeagueState): {
  maxSlots: number;
  facilityBonus: number;
  scStaffBonus: number;
} {
  const tier = clampVal(state.practiceFacility?.tier || 1, 1, 4);
  const facilityBonus = tier - 1; // 0 to +3
  const scStaff = (state.staff || []).filter((s) =>
    ['head_sc', 'asst_sc_1', 'asst_sc_2', 'asst_sc_3', 'asst_sc_4'].includes(s.id)
  );
  const avgSc =
    scStaff.length > 0
      ? scStaff.reduce((acc, s) => acc + (s.rating || 76), 0) / scStaff.length
      : 76;
  const scStaffBonus = avgSc >= 84 ? 1 : 0;
  return {
    maxSlots: clampVal(6 + facilityBonus + scStaffBonus, 6, 10),
    facilityBonus,
    scStaffBonus,
  };
}

export function buildInitialOffseasonDevLabState(seasonYear: number): OffseasonDevLabState {
  return {
    seasonYear,
    assignments: [],
    completedSessionsCount: 0,
  };
}

export function resolveSingleDevLabAssignment(
  assignment: DevLabAssignmentRecord,
  state: LeagueState
): DevLabAssignmentRecord {
  const tier = clampVal(state.practiceFacility?.tier || 1, 1, 4);
  const rollSeed = hashStr(
    `devlab_${state.seasonYear}_${assignment.playerId}_${assignment.programId}_${Date.now() % 1000}`
  );
  const pct = (rollSeed % 100) + tier * 5 + (assignment.playerAge <= 25 ? 8 : 0);

  let outcomeTier: DevLabOutcomeTier;
  let ovrDelta: number;
  let afterDevTrait: PlayerDevTraitTier = assignment.beforeDevTrait;
  let summary: string;

  if (pct >= 72) {
    outcomeTier = 'OUTSTANDING_BREAKTHROUGH';
    ovrDelta = pct >= 90 ? 4 : 3;
    afterDevTrait = upgradeDevTraitTier(assignment.beforeDevTrait);
    summary = `Outstanding Breakthrough (+${ovrDelta} OVR${
      afterDevTrait !== assignment.beforeDevTrait
        ? ` & Dev Trait Jump: ${assignment.beforeDevTrait} -> ${afterDevTrait}`
        : ''
    })!`;
  } else if (pct >= 32) {
    outcomeTier = 'SOLID_PROGRESS';
    ovrDelta = pct >= 52 ? 2 : 1;
    summary = `Solid Progress (+${ovrDelta} OVR) in ${assignment.programTitle}.`;
  } else if (pct >= 12) {
    outcomeTier = 'NO_CHANGE';
    ovrDelta = 0;
    summary = `No Change (0 OVR) — maintained baseline conditioning.`;
  } else {
    outcomeTier = 'MINOR_CAMP_SETBACK';
    ovrDelta = -1;
    summary = `Minor Camp Setback (-1 OVR tweak) — cleared for Training Camp.`;
  }

  return {
    ...assignment,
    status: 'RESOLVED',
    outcomeTier,
    ovrDelta,
    afterDevTrait,
    summary,
  };
}

// ============================================================================
// 5. MADDEN 27 FREE AGENT FRENZY (DEALBREAKERS, INTEREST & 3-STRIKE PATIENCE)
// ============================================================================

const DEALBREAKERS_41: {
  id: FreeAgentDealbreakerId;
  label: string;
  personaDna: string;
}[] = [
  { id: 'MAX_SIGNING_BONUS', label: '💰 Maximum Signing Bonus', personaDna: 'Cash-Upfront Negotiator' },
  { id: 'LONG_TERM_SECURITY', label: '📅 Long-Term Security (3+ Yrs)', personaDna: 'Stability-First Veteran' },
  { id: 'CONTENDER_WIN_NOW', label: '🏆 Contender / Win-Now', personaDna: 'Ring-Chasing Competitor' },
  { id: 'IMMEDIATE_STARTER_ROLE', label: '⚡ Immediate 1st-String Starter Role', personaDna: 'Snap-Count Alpha' },
  { id: 'WARM_WEATHER_TAX_FREE', label: '🏖️ Warm Weather / Tax-Free Market', personaDna: 'Lifestyle & Tax Optimizer' },
];

export function evaluateFreeAgentFrenzyProfile(
  player: Player,
  state: LeagueState,
  existing?: FreeAgentFrenzyPlayerMeta
): FreeAgentFrenzyPlayerMeta {
  if (existing) return existing;
  const h = hashStr(`frenzy_${state.seasonYear}_${player.id}`);
  const db = DEALBREAKERS_41[h % DEALBREAKERS_41.length];
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  let baseInterest = 52 + (h % 20);
  if (db.id === 'CONTENDER_WIN_NOW') {
    baseInterest += (userTeam?.wins || 8) >= 10 || (userTeam?.ovr || 80) >= 84 ? 18 : -10;
  } else if (db.id === 'IMMEDIATE_STARTER_ROLE') {
    const posBest = Math.max(
      0,
      ...(state.roster || []).filter((p) => p.pos === player.pos).map((p) => p.ovr)
    );
    baseInterest += player.ovr >= posBest ? 16 : -12;
  } else if (db.id === 'WARM_WEATHER_TAX_FREE') {
    const warmAbbrs = new Set(['MIA', 'TB', 'JAX', 'DAL', 'HOU', 'LV', 'ARI', 'LAC', 'LAR', 'TEN', 'NO', 'ATL']);
    baseInterest += warmAbbrs.has(userTeam?.abbr || '') ? 18 : -6;
  }

  return {
    playerId: player.id,
    dealbreakerId: db.id,
    dealbreakerLabel: db.label,
    personaDna: db.personaDna,
    interestPct: clampVal(baseInterest, 22, 92),
    strikesUsed: 0,
    maxStrikes: 3,
    withdrawn: false,
    activeOffer: null,
  };
}

export function buildInitialFreeAgentFrenzyState(seasonYear: number): FreeAgentFrenzyState {
  return {
    seasonYear,
    currentWave: 1,
    playerMeta: {},
    lastHaulRecap: null,
  };
}

// ============================================================================
// 6. DYNAMIC DRAFT TRADE-UP OFFERS & POST-DRAFT TOP-25 HIDDEN-DEV UDFA FRENZY
// ============================================================================

export function generateIncomingDraftTradeUpOffers(
  state: LeagueState,
  userPickNo: number
): DraftTradeUpOffer[] {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const round = Math.ceil(userPickNo / 32);
  const rivals = state.owners
    .filter((o) => o.id !== state.userTeamId)
    .sort((a, b) => hashStr(`${a.id}_${userPickNo}_${state.seasonYear}`) - hashStr(`${b.id}_${userPickNo}_${state.seasonYear}`))
    .slice(0, 3);

  const needs = ['QB', 'EDGE', 'OT', 'CB', 'WR'];

  return rivals.map((riv, idx) => {
    const targetNeedPos = needs[(hashStr(riv.id) + idx) % needs.length];
    const laterPickNo = Math.min(224, userPickNo + 4 + idx * 5);
    const laterRound = Math.min(7, Math.max(1, Math.ceil(laterPickNo / 32))) as DraftPickAsset['round'];
    const bonusRound = Math.min(7, Math.max(1, round + 1 + (idx === 0 ? 0 : 1))) as DraftPickAsset['round'];
    const bonusNextYrRound = Math.min(7, Math.max(1, Math.min(4, round + (idx === 2 ? 1 : 0)))) as DraftPickAsset['round'];

    const offeredPicks: DraftPickAsset[] = [
      {
        id: `tradeup_${state.seasonYear}_${riv.abbr}_${laterPickNo}_a`,
        year: state.seasonYear,
        round: laterRound,
        overallSlot: laterPickNo,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear} Rd ${laterRound} (#${laterPickNo} via ${riv.abbr})`,
      },
      {
        id: `tradeup_${state.seasonYear}_${riv.abbr}_${bonusRound}_b`,
        year: state.seasonYear,
        round: bonusRound,
        overallSlot: bonusRound * 32 - 12,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear} Rd ${bonusRound} (via ${riv.abbr})`,
      },
    ];

    if (idx === 0 || round === 1) {
      offeredPicks.push({
        id: `tradeup_${state.seasonYear + 1}_${riv.abbr}_r${bonusNextYrRound}_c`,
        year: state.seasonYear + 1,
        round: bonusNextYrRound,
        overallSlot: bonusNextYrRound * 32 - 10,
        fromTeamAbbr: riv.abbr,
        note: `${state.seasonYear + 1} Rd ${bonusNextYrRound} (via ${riv.abbr})`,
      });
    }

    const offeredSummary = offeredPicks.map((pk) => pk.note).join(' + ');
    const chartValueDeltaPts = idx === 0 ? 185 : idx === 1 ? 95 : 40;

    return {
      id: `draft_offer_${state.seasonYear}_p${userPickNo}_${riv.id}`,
      fromTeamId: riv.id,
      fromTeamAbbr: riv.abbr,
      fromTeamName: `${riv.city} ${riv.name}`,
      fromTeamColor: riv.color,
      targetNeedPos,
      userPickNo,
      offeredSummary,
      offeredPicks,
      chartValueDeltaPts,
      pitchQuote:
        idx === 0
          ? `"${userTeam.abbr}, our board is screaming for a franchise ${targetNeedPos} at #${userPickNo}. Take our ${offeredPicks.length}-pick package right now!"`
          : `"We're trying to jump two division rivals for a ${targetNeedPos}. Move back ${laterPickNo - userPickNo} spots and pocket extra Day 2 capital."`,
    };
  });
}

export function generatePostDraftUdfaFrenzy25(state: LeagueState): UdfaHiddenDevCandidate[] {
  const validPos: Player['pos'][] = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K'];
  const scoutTags = [
    '4.31 40-Yd Dash Sleeper', 'Small-School Tackle Machine', 'Unstoppable Camp Route Runner',
    'High-Motor Edge Bend', 'Pro-Ready Slot Nickel', 'Raw Cannon Arm Project',
    'Special Teams Gunner & Returner', 'Zero-Sack FCS Anchor',
  ];

  const pool: UdfaHiddenDevCandidate[] = [];
  const used = new Set<string>();
  const draftedOrRosteredIds = new Set<string>();
  (state.roster || []).forEach((p) => {
    used.add(p.name.toLowerCase());
    draftedOrRosteredIds.add(p.id);
  });
  (state.practiceSquad || []).forEach((p) => {
    used.add(p.name.toLowerCase());
    draftedOrRosteredIds.add(p.id);
  });
  (state.offseasonDraftState?.userDraftedRookies || []).forEach((r) => {
    draftedOrRosteredIds.add(r.prospect.id);
    used.add((r.prospect.name || '').toLowerCase());
  });
  (state.offseasonDraftState?.recentPicksLog || []).forEach((pk) => {
    if (pk.playerName) used.add(pk.playerName.toLowerCase());
  });
  (state.owners || []).forEach((o) => {
    (o.rivalRoster || []).forEach((p) => used.add(p.name.toLowerCase()));
  });

  // v7.5.2: Automatically harvest remaining undrafted leftovers from the 320-prospect draft class first!
  const remainingProspects = (state.customDraftClass || [])
    .filter((pr) => !draftedOrRosteredIds.has(pr.id) && !used.has((pr.name || '').toLowerCase()))
    .sort((a, b) => b.ovr - a.ovr || b.pot - a.pot);

  // If the full 320-prospect class hasn't been drafted yet (pre-draft seed), pull from the bottom 70 sleepers;
  // after a 7-round draft (~224-260 picks), all remaining ~60-96 undrafted prospects flow directly into Stage 6 Camp UDFAs!
  const udfaSourceSlice =
    remainingProspects.length > 100
      ? remainingProspects.slice(-70).sort((a, b) => b.ovr - a.ovr || b.pot - a.pot)
      : remainingProspects.slice(0, 75);

  // v7.7.14 Realistic UDFA Camp Standouts: 52-60 OVR, 60-76 POT (small % hidden gems reaching 78-82 POT)
  const hiddenGemQuota = Math.max(2, Math.min(8, Math.round(Math.max(25, udfaSourceSlice.length) * 0.12)));
  let hiddenGemCount = 0;

  udfaSourceSlice.forEach((pr, idx) => {
    const seed = hashStr(`udfa_leftover_${state.seasonYear}_${pr.id}`);
    used.add(pr.name.toLowerCase());
    const ovr = clampVal(Math.round(pr.ovr - 3 + ((seed % 5) - 1)), 52, 60);
    const upsideGap = (pr.pot || pr.ovr + 8) - pr.ovr;
    const isHiddenGem =
      hiddenGemCount < hiddenGemQuota && (idx < 3 || (upsideGap >= 14 && seed % 3 === 0));
    let hiddenDevTrait: PlayerDevTraitTier;
    let pot: number;
    if (isHiddenGem) {
      hiddenGemCount++;
      hiddenDevTrait = 'Superstar';
      pot = clampVal(78 + (seed % 5), 78, 82);
    } else if (idx < Math.max(10, Math.round(udfaSourceSlice.length * 0.28)) || upsideGap >= 11) {
      hiddenDevTrait = 'Star';
      pot = clampVal(Math.max(ovr + 10, 68 + (seed % 9)), 66, 76);
    } else {
      hiddenDevTrait = 'Normal';
      pot = clampVal(Math.max(ovr + 6, 61 + (seed % 12)), 60, 74);
    }
    pool.push({
      id: `udfa_from_draft_${pr.id}`,
      name: pr.name,
      pos: pr.pos,
      age: clampVal(pr.age || 22, 21, 23),
      college: pr.college || pr.almaMaterCollege || COLLEGES_41[seed % COLLEGES_41.length],
      ovr,
      pot,
      hiddenDevTrait,
      scoutedTag: pr.archetype
        ? `${pr.archetype} · ${scoutTags[seed % scoutTags.length]}`
        : scoutTags[(seed + idx) % scoutTags.length],
      signedByUser: false,
      signedByTeamAbbr: null,
    });
  });

  // Ensure at least 25 Camp UDFA Hidden Gems even on legacy/small custom draft classes
  for (let i = pool.length; i < 25; i++) {
    const seed = hashStr(`udfa25_${state.seasonYear}_${i}`);
    let name = `${FIRST_NAMES_41[seed % FIRST_NAMES_41.length]} ${LAST_NAMES_41[(seed + i * 5) % LAST_NAMES_41.length]}`;
    if (used.has(name.toLowerCase())) {
      name = `${FIRST_NAMES_41[(seed + 9) % FIRST_NAMES_41.length]} J. ${LAST_NAMES_41[(seed + i * 7) % LAST_NAMES_41.length]}`;
    }
    used.add(name.toLowerCase());

    const pos = validPos[(seed + i) % validPos.length];
    const ovr = clampVal(53 + (i < 6 ? 4 : 0) + (seed % 4), 52, 60);
    const isHiddenGem = hiddenGemCount < hiddenGemQuota && (i < 2 || seed % 9 === 0);
    let hiddenDevTrait: PlayerDevTraitTier;
    let pot: number;
    if (isHiddenGem) {
      hiddenGemCount++;
      hiddenDevTrait = 'Superstar';
      pot = clampVal(78 + (seed % 5), 78, 82);
    } else if (i < 8) {
      hiddenDevTrait = 'Star';
      pot = clampVal(Math.max(ovr + 10, 68 + (seed % 9)), 66, 76);
    } else {
      hiddenDevTrait = 'Normal';
      pot = clampVal(Math.max(ovr + 6, 61 + (seed % 12)), 60, 74);
    }

    pool.push({
      id: `udfa_frenzy_${state.seasonYear}_${i + 1}`,
      name,
      pos,
      age: 21 + (seed % 3),
      college: COLLEGES_41[(seed + i) % COLLEGES_41.length],
      ovr,
      pot,
      hiddenDevTrait,
      scoutedTag: scoutTags[(seed + i) % scoutTags.length],
      signedByUser: false,
      signedByTeamAbbr: null,
    });
  }

  return pool.sort((a, b) => b.ovr - a.ovr || (b.pot || 0) - (a.pot || 0));
}

// ============================================================================
// PATCH 6.3.7: FRANCHISE LEADERSHIP & 6-TIER STAFF VACANCY DETECTION ENGINE
// ============================================================================

export interface FranchiseLeadershipSeatStatus {
  slotId: StaffRoleId | 'ceo' | 'team_president';
  roleTitle: string;
  shortBadge: string;
  pillarGroup:
    | 'PRESIDENT'
    | 'CEO'
    | 'GM'
    | 'HC'
    | 'COORDINATORS'
    | 'POSITION_AND_OPS';
  domainSubtitle: string;
  incumbentName: string;
  rating: number;
  salaryM: number;
  schemeOrTrait: string;
  isVacant: boolean;
  isCriticalLeadership: boolean;
  internalPromoSourceId?: StaffRoleId;
  internalPromoCandidateName?: string;
  internalPromoCandidateRole?: string;
  internalPromoCandidateRating?: number;
}

export function isStaffSeatNameVacant(
  name?: string | null,
  years?: number,
  isVacantFlag?: boolean
): boolean {
  if (isVacantFlag === true) return true;
  if (!name || !name.trim()) return true;
  const upper = name.trim().toUpperCase();
  if (
    upper.includes('VACANT') ||
    upper.includes('[VACANT]') ||
    upper.includes('OPEN SEAT') ||
    upper.includes('UNFILLED') ||
    upper.includes('(INTERIM PRES)') ||
    upper.includes('(INTERIM CEO)') ||
    upper.includes('(ACTING GM)') ||
    upper.startsWith('INTERIM HC ')
  ) {
    return true;
  }
  if (years === 0) return true;
  return false;
}

export function detectFranchiseStaffVacancies(state: LeagueState): {
  totalSeats: number;
  filledSeatsCount: number;
  allSeats: FranchiseLeadershipSeatStatus[];
  pillarSeats: FranchiseLeadershipSeatStatus[];
  vacantSeats: FranchiseLeadershipSeatStatus[];
  criticalVacantSeats: FranchiseLeadershipSeatStatus[];
} {
  const staffList = state.staff || [];
  const pres = state.cSuite?.president;
  const ceo = state.cSuite?.ceo;

  const findStaff = (id: StaffRoleId) => staffList.find((s) => s.id === id);

  const oc = findStaff('oc');
  const dc = findStaff('dc');
  const asstHc = findStaff('asst_hc');
  const scout = findStaff('scout');
  const qbCoach = findStaff('qb_coach');
  const lbCoach = findStaff('lb_coach');

  // Best internal promotion candidates for HC, GM, OC, DC
  const hcPromoSource =
    [oc, dc, asstHc]
      .filter((s): s is StaffMember => Boolean(s && !isStaffSeatNameVacant(s.name, s.years)))
      .sort((a, b) => b.rating - a.rating)[0] || undefined;

  const gmPromoSource =
    [scout, findStaff('dir_research_ops')]
      .filter((s): s is StaffMember => Boolean(s && !isStaffSeatNameVacant(s.name, s.years)))
      .sort((a, b) => b.rating - a.rating)[0] || undefined;

  const ocPromoSource =
    [findStaff('off_pgc'), qbCoach, findStaff('wr_coach'), findStaff('ol_coach')]
      .filter((s): s is StaffMember => Boolean(s && !isStaffSeatNameVacant(s.name, s.years)))
      .sort((a, b) => b.rating - a.rating)[0] || undefined;

  const dcPromoSource =
    [findStaff('sr_def_asst'), lbCoach, findStaff('db_coach'), findStaff('dl_coach')]
      .filter((s): s is StaffMember => Boolean(s && !isStaffSeatNameVacant(s.name, s.years)))
      .sort((a, b) => b.rating - a.rating)[0] || undefined;

  const presRating = pres
    ? Math.round(
        ((pres.venueOperations || 82) +
          (pres.civicLobbying || 80) +
          (pres.corporatePartnerships || 82)) /
          3
      )
    : 80;
  const ceoRating = ceo
    ? Math.round(
        ((ceo.capitalMarketsRating || 84) +
          (ceo.boardroomInfluence || 82) +
          (ceo.escrowDiscipline || 82)) /
          3
      )
    : 82;

  const presVacant = !pres || isStaffSeatNameVacant(pres.name, pres.yearsRemaining, pres.isVacant);
  const ceoVacant = !ceo || isStaffSeatNameVacant(ceo.name, ceo.yearsRemaining, ceo.isVacant);

  const allSeats: FranchiseLeadershipSeatStatus[] = [
    {
      slotId: 'team_president',
      roleTitle: 'Team President',
      shortBadge: '🏛️ Team President',
      pillarGroup: 'PRESIDENT',
      domainSubtitle: 'Venue, Gate & Civic Ops',
      incumbentName: presVacant ? 'VACANT — Team President' : pres!.name,
      rating: presRating,
      salaryM: pres?.salaryM || 6.5,
      schemeOrTrait: 'Venue & Municipal Strategy',
      isVacant: presVacant,
      isCriticalLeadership: true,
    },
    {
      slotId: 'ceo',
      roleTitle: 'Chief Executive Officer (CEO)',
      shortBadge: '💼 Chief Executive Officer (CEO)',
      pillarGroup: 'CEO',
      domainSubtitle: 'Corporate Finance, Debt & Sponsors',
      incumbentName: ceoVacant ? 'VACANT — CEO' : ceo!.name,
      rating: ceoRating,
      salaryM: ceo?.salaryM || 8.5,
      schemeOrTrait: 'Capital Markets & Escrow',
      isVacant: ceoVacant,
      isCriticalLeadership: true,
    },
  ];

  const criticalStaffIds = new Set<StaffRoleId>(['gm', 'hc', 'oc', 'dc', 'stc']);

  staffList.forEach((st) => {
    const vacant = isStaffSeatNameVacant(st.name, st.years, st.isVacant);
    const isCritical = criticalStaffIds.has(st.id);
    const pillarGroup: FranchiseLeadershipSeatStatus['pillarGroup'] =
      st.id === 'gm'
        ? 'GM'
        : st.id === 'hc'
        ? 'HC'
        : st.id === 'oc' || st.id === 'dc' || st.id === 'stc'
        ? 'COORDINATORS'
        : 'POSITION_AND_OPS';

    const domainSubtitle =
      st.id === 'gm'
        ? 'Roster, Cap & Draft War Room'
        : st.id === 'hc'
        ? 'Gameplan, Scheme & Locker Room'
        : st.id === 'oc'
        ? 'Offensive Playcaller & QB System'
        : st.id === 'dc'
        ? 'Defensive Playcaller & Front-7/Coverage'
        : st.id === 'stc'
        ? 'Special Teams & Field Position'
        : st.dept || 'Position & Football Operations';

    const promoSrc =
      st.id === 'hc'
        ? hcPromoSource
        : st.id === 'gm'
        ? gmPromoSource
        : st.id === 'oc'
        ? ocPromoSource
        : st.id === 'dc'
        ? dcPromoSource
        : undefined;

    allSeats.push({
      slotId: st.id,
      roleTitle: st.role,
      shortBadge:
        st.id === 'gm'
          ? '📋 General Manager (GM)'
          : st.id === 'hc'
          ? '🧢 Head Coach (HC)'
          : st.id === 'oc'
          ? '⚡ Offensive Coordinator (OC)'
          : st.id === 'dc'
          ? '🛡️ Defensive Coordinator (DC)'
          : st.id === 'stc'
          ? '👟 Special Teams Coordinator (STC)'
          : st.id === 'cmo'
          ? '🏥 Chief Medical Director'
          : st.id === 'scout'
          ? '🔭 Director of College Scouting'
          : `🎯 ${st.role}`,
      pillarGroup,
      domainSubtitle,
      incumbentName: vacant ? `VACANT — ${st.role}` : st.name,
      rating: st.rating || 78,
      salaryM: st.salary || 1.5,
      schemeOrTrait: st.specialtyTag || st.dept || 'Pro-Style System',
      isVacant: vacant,
      isCriticalLeadership: isCritical,
      internalPromoSourceId: promoSrc?.id,
      internalPromoCandidateName: promoSrc?.name,
      internalPromoCandidateRole: promoSrc?.role,
      internalPromoCandidateRating: promoSrc?.rating,
    });
  });

  const vacantSeats = allSeats.filter((s) => s.isVacant);
  const criticalVacantSeats = vacantSeats.filter((s) => s.isCriticalLeadership);
  const totalSeats = Math.max(33, allSeats.length);
  const filledSeatsCount = totalSeats - vacantSeats.length;

  // Build the primary cards for the Vacancy Tracker grid (always show C-Suite, GM, HC, OC, DC, STC, Medical, Scouting + any other vacant position coach)
  const keySlotIds = new Set<string>([
    'team_president',
    'ceo',
    'gm',
    'hc',
    'oc',
    'dc',
    'stc',
    'cmo',
    'scout',
  ]);
  const pillarSeats = allSeats.filter((s) => keySlotIds.has(s.slotId) || s.isVacant);

  return {
    totalSeats,
    filledSeatsCount,
    allSeats,
    pillarSeats,
    vacantSeats,
    criticalVacantSeats,
  };
}

