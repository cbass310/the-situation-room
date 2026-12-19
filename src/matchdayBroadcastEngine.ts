import {
  ExtendedGameBoxScorePayload,
  ExtendedGameBoxScoreScoringPlay,
  ExtendedGameBoxScoreTeamMetrics,
  ExtendedPlayerDefenseLine,
  ExtendedPlayerKickingLine,
  ExtendedPlayerOlLine,
  ExtendedPlayerPassingLine,
  ExtendedPlayerReceivingLine,
  ExtendedPlayerRushingLine,
  ExtendedTeamPlayerBoxScore,
  FranchiseOwner,
  GameBoxScore,
  LeagueState,
  MatchupPreviewComparison,
  MatchupTeamPreviewSide,
  Player,
  PreGameMatchdayDossier,
  PreGameMediaPrediction,
  PreGameOwnerDirectiveId,
  PreGamePracticeUnitGrade,
  ScheduledGame,
  StaffMember,
} from './types';
import { getLivingWorldMediaDirectory } from './narrative42Engine';

// Deterministic PRNG seeded by game ID so any completed game from Weeks 1-18 produces identical box scores on revisit
function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr: string): () => number {
  let s = hashSeed(seedStr) || 1337;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function clampN(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function ratingToLetterGrade(val: number): string {
  if (val >= 91) return 'A+';
  if (val >= 87) return 'A';
  if (val >= 83) return 'A-';
  if (val >= 79) return 'B+';
  if (val >= 75) return 'B';
  if (val >= 71) return 'B-';
  if (val >= 67) return 'C+';
  if (val >= 62) return 'C';
  return 'C-';
}

function postureIdToLabel(posture?: string): string {
  switch (posture) {
    case 'ALL_IN_BUYER':
      return 'ALL-IN BUYER';
    case 'CONTENDER':
      return 'CONTENDER';
    case 'PLAYOFF_BUBBLE':
      return 'PLAYOFF BUBBLE';
    case 'PANIC_HOT_SEAT':
      return 'HOT SEAT PANIC';
    case 'FIRE_SALE_SELLER':
      return 'FIRE-SALE SELLER';
    case 'TANKING_REBUILD':
      return 'REBUILDING';
    default:
      return 'COMPETITIVE';
  }
}

function getTeamRoster(state: LeagueState, teamId: string): Player[] {
  if (teamId === state.userTeamId) return state.roster || [];
  const org = state.allTeamsLeagueRosters?.[teamId];
  return org?.roster || [];
}

function getTeamStaff(state: LeagueState, teamId: string): StaffMember[] {
  if (teamId === state.userTeamId) return state.staff || [];
  const org = state.allTeamsLeagueRosters?.[teamId];
  return org?.staff || [];
}

function topPlayerByPos(
  roster: Player[],
  positions: Player['pos'][],
  fallbackName: string,
  fallbackPos: string,
  teamId: string
): { id: string; name: string; pos: string; ovr: number } {
  const candidates = roster
    .filter((p) => positions.includes(p.pos) && p.injuryWeeks === 0)
    .sort((a, b) => b.ovr - a.ovr);
  const chosen = candidates[0] || roster.filter((p) => positions.includes(p.pos)).sort((a, b) => b.ovr - a.ovr)[0];
  if (chosen) {
    return { id: chosen.id, name: chosen.name, pos: chosen.pos, ovr: chosen.ovr };
  }
  return { id: `${teamId}-fallback-${fallbackPos}`, name: fallbackName, pos: fallbackPos, ovr: 76 };
}

function findCoachRole(
  staff: StaffMember[],
  roleKey: 'hc' | 'oc' | 'dc',
  fallbackRoleLabel: string,
  teamAbbr: string
): { id: string; name: string; role: string; rating: number } {
  const exact = staff.find(
    (s) =>
      s.id === roleKey ||
      s.role.toLowerCase().includes(
        roleKey === 'hc'
          ? 'head coach'
          : roleKey === 'oc'
          ? 'offensive coordinator'
          : 'defensive coordinator'
      )
  );
  if (exact) {
    return { id: exact.id, name: exact.name, role: exact.role, rating: exact.rating };
  }
  return {
    id: `${teamAbbr}-${roleKey}`,
    name: `${teamAbbr} ${fallbackRoleLabel}`,
    role: fallbackRoleLabel,
    rating: 76,
  };
}

function computeAvgPosOvr(roster: Player[], positions: Player['pos'][], fallback: number): number {
  const list = roster
    .filter((p) => positions.includes(p.pos))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 5);
  if (list.length === 0) return fallback;
  return Math.round(list.reduce((s, p) => s + p.ovr, 0) / list.length);
}

// ============================================================================
// 1. SIDE-BY-SIDE MATCHUP PREVIEW ("TALE OF THE TAPE") BUILDER
// ============================================================================

export function buildMatchupPreviewDossier(
  state: LeagueState,
  game: ScheduledGame
): MatchupPreviewComparison {
  const owners = state.owners || [];
  const awayOwner = owners.find((o) => o.id === game.awayId) || owners[0];
  const homeOwner = owners.find((o) => o.id === game.homeId) || owners[1] || owners[0];

  // Compute real Book V PPG & PA rankings across all 32 teams
  const gamesPlayedFor = (o: FranchiseOwner) => Math.max(1, o.wins + o.losses + (o.ties || 0));
  const ppgFor = (o: FranchiseOwner) =>
    o.wins + o.losses + (o.ties || 0) > 0
      ? round1(o.pf / gamesPlayedFor(o))
      : round1(18.5 + (o.off - 70) * 0.42);
  const paFor = (o: FranchiseOwner) =>
    o.wins + o.losses + (o.ties || 0) > 0
      ? round1(o.pa / gamesPlayedFor(o))
      : round1(25.5 - (o.def - 70) * 0.36);

  const byPpg = [...owners].sort((a, b) => ppgFor(b) - ppgFor(a));
  const byPa = [...owners].sort((a, b) => paFor(a) - paFor(b));

  const buildSide = (o: FranchiseOwner): MatchupTeamPreviewSide => {
    const roster = getTeamRoster(state, o.id);
    const staff = getTeamStaff(state, o.id);
    const olOvr = computeAvgPosOvr(roster, ['OL'], o.off);
    const rbOvr = computeAvgPosOvr(roster, ['RB', 'OL'], o.off);
    const dlOvr = computeAvgPosOvr(roster, ['DL'], o.def);
    const front7Ovr = computeAvgPosOvr(roster, ['DL', 'LB'], o.def);

    const ppg = ppgFor(o);
    const pa = paFor(o);
    const ppgRank = Math.max(1, byPpg.findIndex((t) => t.id === o.id) + 1);
    const paRank = Math.max(1, byPa.findIndex((t) => t.id === o.id) + 1);
    const totalYpg = Math.round(285 + (o.off - 72) * 5.2 + (ppg - 21) * 4.1);

    const qbStarter = topPlayerByPos(roster, ['QB'], `${o.abbr} Starter QB`, 'QB', o.id);
    const skillStar = topPlayerByPos(roster, ['WR', 'RB', 'TE'], `${o.abbr} Top Weapon`, 'WR', o.id);
    const defStar = topPlayerByPos(roster, ['DL', 'CB', 'LB', 'S'], `${o.abbr} Defensive Anchor`, 'DL', o.id);

    const hc = findCoachRole(staff, 'hc', 'Head Coach', o.abbr);
    const oc = findCoachRole(staff, 'oc', 'Offensive Coordinator', o.abbr);
    const dc = findCoachRole(staff, 'dc', 'Defensive Coordinator', o.abbr);

    const postureRaw =
      o.id === state.userTeamId
        ? state.franchiseStatusPosture || o.franchiseStatusPosture
        : o.franchiseStatusPosture;

    return {
      teamId: o.id,
      abbr: o.abbr,
      city: o.city,
      name: o.name,
      color: o.color,
      wins: o.wins,
      losses: o.losses,
      ties: o.ties || 0,
      ovr: o.ovr,
      off: o.off,
      def: o.def,
      passProGrade: ratingToLetterGrade(olOvr),
      passRushGrade: ratingToLetterGrade(dlOvr),
      runGameGrade: ratingToLetterGrade(Math.round((rbOvr + olOvr) / 2)),
      frontSevenGrade: ratingToLetterGrade(front7Ovr),
      ppg,
      ppgRank,
      pa,
      paRank,
      totalYpg,
      postureLabel: postureIdToLabel(postureRaw),
      qbStarter,
      skillStar,
      defStar,
      hc,
      oc,
      dc,
    };
  };

  const away = buildSide(awayOwner);
  const home = buildSide(homeOwner);

  const homeOrg = state.allTeamsLeagueRosters?.[homeOwner.id];
  const stadiumName =
    homeOwner.id === state.userTeamId
      ? state.stadium.name
      : homeOrg?.stadiumName || homeOwner.stadiumName || `${homeOwner.city} Field`;
  const roofType =
    homeOwner.id === state.userTeamId
      ? state.stadium.roofType
      : homeOrg?.roofType || 'Open-Air';

  const rng = makeRng(`${game.id}-weather-odds`);
  const weatherOptions =
    roofType === 'Fixed Dome' || roofType === 'Retractable Roof' || roofType === 'Translucent Canopy'
      ? [`Climate-Controlled ${roofType} · 72°F · Calm`, `Indoor ${roofType} · Fast Turf · 71°F`]
      : [
          'Clear Skies · 64°F · Wind 6 mph NW',
          'Crisp Autumn Breeze · 52°F · Wind 11 mph',
          'Overcast & Brisk · 46°F · 25% Light Shower',
          'Sunny Turf · 71°F · Wind 5 mph',
        ];
  const weatherLabel = weatherOptions[rInt(rng, 0, weatherOptions.length - 1)];

  const rawSpread = (home.ovr + 2.2 - away.ovr) * 0.6;
  const spreadAbs = Math.max(1.0, Math.round(Math.abs(rawSpread) * 2) / 2);
  const spreadLabel =
    rawSpread >= 0
      ? `${home.abbr} -${spreadAbs.toFixed(1)}`
      : `${away.abbr} -${spreadAbs.toFixed(1)}`;
  const overUnder =
    Math.round(clampN((home.ppg + away.ppg) * 0.96 + (roofType !== 'Open-Air' ? 1.5 : 0), 37.5, 55.5) * 2) /
    2;

  return {
    gameId: game.id,
    week: game.week,
    isUserGame: game.homeId === state.userTeamId || game.awayId === state.userTeamId,
    played: game.played,
    broadcastLabel: game.broadcastSlot ? game.broadcastSlot.replace(/_/g, ' ') : 'Sunday 1:00 PM ET',
    networkName: game.broadcastNetworkName || 'NFU Regional Broadcast',
    stadiumName,
    weatherLabel,
    spreadLabel,
    overUnder,
    away,
    home,
  };
}

// ============================================================================
// 2. PRE-KICKOFF PRACTICE REPORT, COACH OUTLOOK & 3 MEDIA PREDICTIONS BUILDER
// ============================================================================

export function buildMediaPredictionsForGame(
  state: LeagueState,
  preview: MatchupPreviewComparison
): PreGameMediaPrediction[] {
  const dir = getLivingWorldMediaDirectory(state);
  const tvBroadcaster =
    dir.find((m) => m.mediaRole === 'National TV Broadcaster') || dir[0];
  const beatColumnist =
    dir.find((m) => m.mediaRole === 'Newspaper Beat Columnist') || dir[1] || dir[0];
  const radioHost =
    dir.find(
      (m) =>
        m.mediaRole === 'Shock-Jock Radio Host' ||
        m.mediaRole === 'Former NFU Player Analyst'
    ) ||
    dir[2] ||
    dir[0];

  const trio = [tvBroadcaster, beatColumnist, radioHost].filter(Boolean);
  const rng = makeRng(`${preview.gameId}-media-picks-${state.seasonYear}`);

  const userIsHome = preview.home.teamId === state.userTeamId;
  const userSide = userIsHome ? preview.home : preview.away;
  const oppSide = userIsHome ? preview.away : preview.home;

  const baseDiff = preview.home.ovr + 2.0 - preview.away.ovr;

  return trio.map((analyst, idx) => {
    // TV Broadcaster leans chalk/ratings; Beat Columnist leans slightly skeptical if hostile; Shock-Jock makes a bold take
    const stanceBias =
      analyst.editorialStance === 'Hostile Critic'
        ? userIsHome
          ? -3.5
          : 3.5
        : analyst.editorialStance === 'Insider Ally'
        ? userIsHome
          ? 2.8
          : -2.8
        : 0;
    const hotTakeJitter = (idx === 2 ? (rng() - 0.5) * 9 : (rng() - 0.5) * 4.5);
    const effectiveHomeMargin = baseDiff * 0.55 + stanceBias + hotTakeJitter;

    const totalPts = Math.round(clampN(preview.overUnder + (rng() - 0.5) * 8, 34, 58));
    let homePts = Math.max(10, Math.round((totalPts + effectiveHomeMargin) / 2));
    let awayPts = Math.max(10, Math.round((totalPts - effectiveHomeMargin) / 2));
    if (homePts === awayPts) {
      if (effectiveHomeMargin >= 0) homePts += 3;
      else awayPts += 3;
    }

    const predictedWinnerId = homePts > awayPts ? preview.home.teamId : preview.away.teamId;
    const predictedWinnerAbbr = homePts > awayPts ? preview.home.abbr : preview.away.abbr;
    const pickedUser = predictedWinnerId === state.userTeamId;

    let rationale = '';
    if (idx === 0) {
      rationale = pickedUser
        ? `${userSide.qbStarter.name} (${userSide.qbStarter.ovr} OVR) and ${userSide.city}'s ${userSide.off} OFF should dictate tempo against ${oppSide.abbr}'s ${oppSide.def} DEF.`
        : `${oppSide.city}'s trench edge (${oppSide.passRushGrade} pass rush) gives ${oppSide.abbr} a slight fourth-quarter advantage over ${userSide.abbr}.`;
    } else if (idx === 1) {
      rationale = pickedUser
        ? `Watch ${userSide.skillStar.name} attack the seams—${userSide.city} (${userSide.wins}-${userSide.losses}) has looked sharper in practice all week.`
        : `Until ${userSide.city} proves they can clean up situational execution under ${userSide.hc.name}, I'm taking ${oppSide.abbr} to steal this one.`;
    } else {
      rationale = pickedUser
        ? `Mark it down! ${userSide.defStar.name} takes over late and ${userSide.abbr} silences every critic on the drive-time phone lines.`
        : `Call me crazy, folks, but ${oppSide.qbStarter.name} carves up the secondary and leaves ${userSide.city} answering tough questions Monday morning!`;
    }

    return {
      analystId: analyst.id,
      analystName: analyst.name,
      outlet: analyst.outletName,
      roleLabel: analyst.mediaRole,
      stanceLabel: analyst.editorialStance,
      predictedWinnerId,
      predictedWinnerAbbr,
      predictedAwayScore: awayPts,
      predictedHomeScore: homePts,
      rationale,
    };
  });
}

export function buildPreGamePracticeAndMediaDossier(
  state: LeagueState,
  game: ScheduledGame
): PreGameMatchdayDossier {
  const preview = buildMatchupPreviewDossier(state, game);
  const userIsHome = preview.home.teamId === state.userTeamId;
  const userSide = userIsHome ? preview.home : preview.away;
  const oppSide = userIsHome ? preview.away : preview.home;

  const staff = state.staff || [];
  const roster = state.roster || [];
  const pfTier = state.practiceFacility?.tier || 1;
  const repIntensity = state.gamePlan?.practiceIntensity || 'Balanced Pro-Style';
  const practiceIntensityLabel =
    repIntensity === 'Full-Pads Grind'
      ? '90/10 Full Pads (Starter Polish)'
      : repIntensity === 'Light Walkthrough'
      ? '50/50 Light / Vet Rest & Youth Reps'
      : '70/30 Balanced Pro Install';

  const rng = makeRng(`${game.id}-practice-${state.seasonYear}`);
  const posCoaches = staff.filter(
    (s) =>
      s.id !== 'hc' &&
      s.id !== 'oc' &&
      s.id !== 'dc' &&
      s.id !== 'gm' &&
      s.id !== 'cmo' &&
      s.id !== 'rehab'
  );

  const pickCoach = (keywords: string[], fallbackTitle: string) =>
    posCoaches.find((c) =>
      keywords.some((k) => c.role.toLowerCase().includes(k) || c.id.toLowerCase().includes(k))
    ) ||
    posCoaches[0] || {
      id: `pos-${fallbackTitle}`,
      name: `${userSide.abbr} ${fallbackTitle}`,
      role: fallbackTitle,
      rating: 78,
    };

  const qbOrWrCoach = pickCoach(['qb', 'quarterback', 'wr', 'receiver'], 'QB / Passing Game Coach');
  const rbOrOlCoach = pickCoach(['rb', 'running', 'ol', 'offensive line'], 'RB / Run Game Coach');
  const defPosCoach = pickCoach(['dl', 'lb', 'db', 'secondary', 'defensive'], 'Defensive Position Coach');

  const topQbsWrs = roster
    .filter((p) => (p.pos === 'QB' || p.pos === 'WR') && p.injuryWeeks === 0)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 2)
    .map((p) => p.name);
  const topRbsOls = roster
    .filter((p) => (p.pos === 'RB' || p.pos === 'OL') && p.injuryWeeks === 0)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 2)
    .map((p) => p.name);
  const topDefs = roster
    .filter((p) => (p.pos === 'DL' || p.pos === 'LB' || p.pos === 'CB') && p.injuryWeeks === 0)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 2)
    .map((p) => p.name);

  const gradePool: PreGamePracticeUnitGrade['grade'][] = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+'];
  const gradeFor = (rating: number, tierBonus: number): PreGamePracticeUnitGrade['grade'] => {
    const score = rating + tierBonus * 2 + rInt(rng, -4, 6);
    if (score >= 92) return 'A+';
    if (score >= 86) return 'A';
    if (score >= 81) return 'A-';
    if (score >= 76) return 'B+';
    if (score >= 71) return 'B';
    if (score >= 66) return 'B-';
    return gradePool[Math.min(gradePool.length - 1, 6)];
  };

  const unitGrades: PreGamePracticeUnitGrade[] = [
    {
      coachId: qbOrWrCoach.id,
      coachName: qbOrWrCoach.name,
      roleTitle: qbOrWrCoach.role,
      drillName: '2-Minute Red-Zone Timing & Sight-Adjust Drill',
      grade: gradeFor(qbOrWrCoach.rating, pfTier),
      xpBonus: 25 + pfTier * 5,
      highlightPlayers: topQbsWrs.length > 0 ? topQbsWrs : [userSide.qbStarter.name],
    },
    {
      coachId: rbOrOlCoach.id,
      coachName: rbOrOlCoach.name,
      roleTitle: rbOrOlCoach.role,
      drillName: 'Backfield Blitz-Pickup & Inside Zone Vision Drill',
      grade: gradeFor(rbOrOlCoach.rating, pfTier),
      xpBonus: 25 + pfTier * 5,
      highlightPlayers: topRbsOls.length > 0 ? topRbsOls : [userSide.skillStar.name],
    },
    {
      coachId: defPosCoach.id,
      coachName: defPosCoach.name,
      roleTitle: defPosCoach.role,
      drillName: '3rd-Down Disguised Coverage & Pass-Rush Stunt Lab',
      grade: gradeFor(defPosCoach.rating, pfTier),
      xpBonus: 25 + pfTier * 5,
      highlightPlayers: topDefs.length > 0 ? topDefs : [userSide.defStar.name],
    },
  ];

  const injuredList = roster.filter((p) => p.injuryWeeks > 0);
  const cmo = staff.find((s) => s.id === 'cmo');
  const medicalDirectorName = cmo?.name || 'Dr. Priya Nair';
  const medicalNotes =
    injuredList.length === 0
      ? `Full 53-man active roster cleared for kickoff. Zero soft-tissue setbacks reported across Tier ${pfTier} sports science recovery.`
      : `${injuredList.length} player${injuredList.length > 1 ? 's' : ''} on weekly injury report (${injuredList
          .slice(0, 2)
          .map((p) => `${p.pos} ${p.name} — ${p.injuryWeeks}w`)
          .join(', ')}). All active starters passed Friday medical clearance.`;

  const starterStaminaPct = clampN(
    Math.round(
      92 +
        (state.practiceRepStaminaSummary?.weeklyStaminaDelta ?? 0) +
        (pfTier >= 3 ? 3 : 0) -
        (repIntensity === 'Full-Pads Grind' ? 4 : 0)
    ),
    72,
    100
  );

  const spyBonus =
    state.ownershipSuite?.lastSpyCounterIntelChoice === 'FEED_FAKE_PLAY_SIGNALS'
      ? 4.0
      : state.ownershipSuite?.lastSpyCounterIntelChoice === 'KEEP_TOUR_CASH'
      ? -3.5
      : 0;
  const simEdgePct = round1(
    (state.practiceRepStaminaSummary?.sundaySimEdgePct ?? 1.5) +
      (pfTier - 1) * 0.8 +
      spyBonus +
      (state.preGameDirectiveActive === 'WIN_BONUS_POOL_250K' ? 4.5 : 0)
  );

  const offVsOppDef = userSide.off - oppSide.def;
  const defVsOppOff = userSide.def - oppSide.off;

  const hcOutlook =
    userSide.ovr >= oppSide.ovr
      ? `We hold a ${userSide.ovr} vs. ${oppSide.ovr} OVR talent advantage over ${oppSide.city}. Protect the football, lean on ${userSide.qbStarter.name}, and close out drives in the red zone.`
      : `${oppSide.city} (${oppSide.ovr} OVR — ${oppSide.off} OFF / ${oppSide.def} DEF) brings real firepower. We need disciplined 3rd-down execution and a turnover edge to steal this matchup.`;

  const ocOutlook =
    offVsOppDef >= 0
      ? `Major mismatch in our favor (+${offVsOppDef} OFF vs. DEF): Attack ${oppSide.abbr}'s secondary with ${userSide.skillStar.name} and tempo play-action off our ${userSide.passProGrade} pass protection.`
      : `Tough matchup against ${oppSide.abbr}'s ${oppSide.def} DEF (${oppSide.passRushGrade} pass rush). Quick-game rhythm throws and max-protect boots will neutralize their front seven.`;

  const dcOutlook =
    defVsOppOff >= 0
      ? `Our ${userSide.def} DEF matches up well against ${oppSide.qbStarter.name}. Expect ${userSide.defStar.name} to collapse the pocket and force ${oppSide.abbr} into long 3rd downs.`
      : `${oppSide.city} scores ${oppSide.ppg} PPG (#${oppSide.ppgRank} NFU). We must bracket ${oppSide.skillStar.name} and keep two-high safety shells over the top.`;

  const cachedPicks = state.preGamePredictionsCache?.[game.id];
  const mediaPredictions =
    cachedPicks && cachedPicks.length === 3
      ? cachedPicks
      : buildMediaPredictionsForGame(state, preview);

  return {
    gameId: game.id,
    week: game.week,
    phase: state.phase,
    practiceIntensityLabel,
    practiceFacilityTier: pfTier,
    unitGrades,
    starterStaminaPct,
    medicalDirectorName,
    medicalNotes,
    simEdgePct,
    hcName: userSide.hc.name,
    ocName: userSide.oc.name,
    dcName: userSide.dc.name,
    hcOutlook,
    ocOutlook,
    dcOutlook,
    mediaPredictions,
    preview,
  };
}

// ============================================================================
// 3. FULL POST-GAME BOX SCORE, PLAYER TABLES & OWNER RECEIPT HYDRATOR (BOOK V)
// ============================================================================

function computePasserRating(comp: number, att: number, yds: number, td: number, int: number): number {
  if (att <= 0) return 0;
  const a = clampN((comp / att - 0.3) * 5, 0, 2.375);
  const b = clampN((yds / att - 3) * 0.25, 0, 2.375);
  const c = clampN((td / att) * 20, 0, 2.375);
  const d = clampN(2.375 - (int / att) * 25, 0, 2.375);
  return round1(((a + b + c + d) / 6) * 100);
}

function buildTeamFullPlayerBox(
  roster: Player[],
  teamId: string,
  teamAbbr: string,
  score: number,
  passYds: number,
  rushYds: number,
  turnovers: number,
  oppSacksTaken: number,
  rng: () => number
): {
  box: ExtendedTeamPlayerBoxScore;
  sacksByDef: number;
  tdsTotal: number;
  fgsMade: number;
} {
  const syntheticFirsts = [
    'Evan', 'Tyler', 'Mason', 'Jake', 'Riley', 'Harrison', 'Brandon', 'Matt',
    'Cameron', 'chase', 'Graham', 'Blake', 'Cade', 'Dustin', 'Jason', 'Younghoe',
  ];
  const syntheticLasts = [
    'Tucker', 'McPherson', 'Bass', 'Elliott', 'Carlson', 'Butker', 'Aubrey', 'Moody',
    'Koo', 'Dicker', 'Boswell', 'Gano', 'Santos', 'Fairbairn', 'Folk', 'Pineiro',
  ];
  const byPos = (positions: Player['pos'][], count: number, fallbackLabel: string): Player[] => {
    const matches = roster
      .filter((p) => positions.includes(p.pos))
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, count);
    while (matches.length < count) {
      const idx = matches.length + 1;
      let h = 2166136261;
      const seedStr = `${teamId}::${fallbackLabel}::${idx}`;
      for (let ci = 0; ci < seedStr.length; ci++) {
        h ^= seedStr.charCodeAt(ci);
        h = Math.imul(h, 16777619);
      }
      const absH = Math.abs(h);
      const fn = syntheticFirsts[absH % syntheticFirsts.length];
      const fnCap = fn.charAt(0).toUpperCase() + fn.slice(1);
      const ln = syntheticLasts[(absH >> 4) % syntheticLasts.length];
      matches.push({
        id: `${teamId}-sim-${fallbackLabel}-${idx}`,
        name: `${fnCap} ${ln}`,
        pos: positions[0],
        age: 26,
        ovr: 76,
        pot: 79,
        baseSalary: 2.0,
        bonusProration: 0.5,
        yearsLeft: 2,
        morale: 78,
        injuryWeeks: 0,
        suspendedGames: 0,
        contractType: 'Veteran',
        schemeFit: 'Good',
      } as unknown as Player);
    }
    return matches;
  };

  const qb = byPos(['QB'], 1, 'QB')[0];
  const rbs = byPos(['RB'], 2, 'RB');
  const wrs = byPos(['WR'], 3, 'WR');
  const te = byPos(['TE'], 1, 'TE')[0];
  const ols = byPos(['OL'], 5, 'OL');
  const defs = byPos(['DL', 'LB', 'CB', 'S'], 6, 'DEF');
  const kicker = byPos(['K'], 1, 'K')[0];
  const punter = byPos(['P'], 1, 'P')[0];

  const totalTds = Math.max(0, Math.floor(score / 7));
  const remPts = Math.max(0, score - totalTds * 7);
  const fgsMade = Math.floor(remPts / 3);
  const fgAtt = fgsMade + (rng() < 0.25 ? 1 : 0);

  const passTds =
    totalTds === 0 ? 0 : clampN(Math.round(totalTds * (0.55 + rng() * 0.3)), 0, totalTds);
  const rushTds = Math.max(0, totalTds - passTds);
  const qbInt = Math.min(turnovers, turnovers > 0 ? rInt(rng, 1, Math.min(2, turnovers)) : 0);

  const att = clampN(Math.round(passYds / (6.8 + rng() * 1.4)), 21, 46);
  const comp = clampN(Math.round(att * (0.59 + rng() * 0.14)), 12, att - 2);
  const qbRating = computePasserRating(comp, att, passYds, passTds, qbInt);

  const passing: ExtendedPlayerPassingLine[] = [
    {
      playerId: qb.id,
      name: qb.name,
      pos: qb.pos,
      comp,
      att,
      yds: passYds,
      td: passTds,
      int: qbInt,
      rating: qbRating,
    },
  ];

  // Rushing split across RB1, RB2, and QB scrambles
  const rb1Yds = Math.round(rushYds * (0.64 + rng() * 0.12));
  const qbRushYds = Math.min(Math.max(4, Math.round(rushYds * 0.12)), 48);
  const rb2Yds = Math.max(0, rushYds - rb1Yds - qbRushYds);
  const rb1Car = clampN(Math.round(rb1Yds / (3.8 + rng() * 1.3)), 10, 26);
  const rb2Car = clampN(Math.round(rb2Yds / (3.6 + rng() * 1.2)), 3, 12);
  const qbCar = rInt(rng, 2, 6);

  const rushing: ExtendedPlayerRushingLine[] = [
    {
      playerId: rbs[0].id,
      name: rbs[0].name,
      pos: 'RB',
      car: rb1Car,
      yds: rb1Yds,
      td: rushTds > 0 ? Math.max(1, rushTds - (rushTds > 1 && rng() < 0.35 ? 1 : 0)) : 0,
      ypc: round1(rb1Yds / Math.max(1, rb1Car)),
      lng: clampN(Math.round(rb1Yds * 0.28) + rInt(rng, 5, 16), 8, 54),
    },
    {
      playerId: rbs[1].id,
      name: rbs[1].name,
      pos: 'RB',
      car: rb2Car,
      yds: rb2Yds,
      td: rushTds > 1 ? 1 : 0,
      ypc: round1(rb2Yds / Math.max(1, rb2Car)),
      lng: clampN(Math.round(rb2Yds * 0.32) + rInt(rng, 4, 12), 5, 31),
    },
    {
      playerId: qb.id,
      name: qb.name,
      pos: 'QB',
      car: qbCar,
      yds: qbRushYds,
      td: 0,
      ypc: round1(qbRushYds / Math.max(1, qbCar)),
      lng: clampN(qbRushYds, 4, 24),
    },
  ];

  // Receiving split across WR1, WR2, TE, WR3, RB1
  const recvTargets = [wrs[0], wrs[1], te, wrs[2], rbs[0]];
  const shares = [0.34, 0.24, 0.19, 0.13, 0.10];
  let remPassYds = passYds;
  let remComp = comp;
  let remPassTds = passTds;
  const receiving: ExtendedPlayerReceivingLine[] = recvTargets.map((pl, i) => {
    const isLast = i === recvTargets.length - 1;
    const rec = isLast ? Math.max(1, remComp) : clampN(Math.round(comp * shares[i]), 1, Math.max(1, remComp - (4 - i)));
    remComp = Math.max(0, remComp - rec);
    const yds = isLast ? Math.max(4, remPassYds) : clampN(Math.round(passYds * shares[i]), 6, Math.max(6, remPassYds - 10));
    remPassYds = Math.max(0, remPassYds - yds);
    const td = remPassTds > 0 && (i <= 2 || isLast) ? (i === 0 ? Math.min(2, remPassTds) : 1) : 0;
    const assignedTd = Math.min(remPassTds, td);
    remPassTds = Math.max(0, remPassTds - assignedTd);
    return {
      playerId: pl.id,
      name: pl.name,
      pos: pl.pos,
      rec,
      yds,
      td: assignedTd,
      tgt: rec + rInt(rng, 1, 3),
      yac: Math.round(yds * (0.28 + rng() * 0.22)),
    };
  });

  // Offensive Line (Pancakes & Sacks Allowed)
  let remSacksAllowed = oppSacksTaken;
  const offensiveLine: ExtendedPlayerOlLine[] = ols.map((ol, i) => {
    const sacksAllowed =
      remSacksAllowed > 0 && (i === 0 || i === 4 || rng() < 0.35) ? 1 : 0;
    remSacksAllowed = Math.max(0, remSacksAllowed - sacksAllowed);
    const pancakes = rInt(rng, ol.ovr >= 84 ? 2 : 0, ol.ovr >= 86 ? 5 : 3);
    const gradeVal = ol.ovr + pancakes * 2 - sacksAllowed * 8;
    return {
      playerId: ol.id,
      name: ol.name,
      pos: 'OL',
      snaps: rInt(rng, 58, 72),
      pancakes,
      sacksAllowed,
      grade: ratingToLetterGrade(gradeVal),
    };
  });

  // Defense (Tackles, Sacks, TFL, INT, PD)
  let sacksByDef = 0;
  const defense: ExtendedPlayerDefenseLine[] = defs.map((d, i) => {
    const tkl = rInt(rng, i < 2 ? 6 : 3, i < 2 ? 12 : 8);
    const sacks =
      d.pos === 'DL' || d.pos === 'LB'
        ? rng() < (i === 0 ? 0.65 : 0.32)
          ? round1(rInt(rng, 1, 2) * (rng() < 0.3 ? 0.5 : 1))
          : 0
        : 0;
    sacksByDef += sacks;
    const tfl = Math.max(Math.floor(sacks), rInt(rng, 0, i < 3 ? 2 : 1));
    const int = (d.pos === 'CB' || d.pos === 'S' || d.pos === 'LB') && i === 2 && rng() < 0.42 ? 1 : 0;
    const pd = d.pos === 'CB' || d.pos === 'S' ? rInt(rng, 0, 3) : rInt(rng, 0, 1);
    return {
      playerId: d.id,
      name: d.name,
      pos: d.pos,
      tkl,
      sacks,
      tfl,
      int,
      pd,
    };
  });

  const kicking: ExtendedPlayerKickingLine[] = [
    {
      playerId: kicker.id,
      name: kicker.name,
      pos: 'K',
      fgMade: fgsMade,
      fgAtt,
      xpMade: totalTds,
      xpAtt: totalTds,
      punts: 0,
      puntAvg: 0,
    },
    {
      playerId: punter.id,
      name: punter.name,
      pos: 'P',
      fgMade: 0,
      fgAtt: 0,
      xpMade: 0,
      xpAtt: 0,
      punts: rInt(rng, 2, 6),
      puntAvg: round1(43.5 + rng() * 6.5),
    },
  ];

  return {
    box: { passing, rushing, receiving, offensiveLine, defense, kicking },
    sacksByDef: Math.max(1, Math.round(sacksByDef)),
    tdsTotal: totalTds,
    fgsMade,
  };
}

export function ensureExtendedGameBoxScore(
  state: LeagueState,
  game: ScheduledGame,
  preGamePicksOverride?: PreGameMediaPrediction[]
): ExtendedGameBoxScorePayload {
  if (game.boxScore?.extended58 && !preGamePicksOverride) {
    return game.boxScore.extended58;
  }

  const owners = state.owners || [];
  const away = owners.find((o) => o.id === game.awayId) || owners[0];
  const home = owners.find((o) => o.id === game.homeId) || owners[1] || owners[0];
  const baseBox: GameBoxScore = game.boxScore || {
    homeScore: game.homeScore || 24,
    awayScore: game.awayScore || 20,
    wentOT: false,
    homeQ: [7, 7, 3, 7],
    awayQ: [3, 7, 7, 3],
    teamStats: {
      homePassYds: 258,
      awayPassYds: 232,
      homeRushYds: 118,
      awayRushYds: 96,
      homeTotalYds: 376,
      awayTotalYds: 328,
      homeTO: 1,
      awayTO: 2,
    },
    homeLeaders: [],
    awayLeaders: [],
    plays: [],
  };

  const rng = makeRng(`${game.id}-ext58-${baseBox.homeScore}-${baseBox.awayScore}`);
  const awayRoster = getTeamRoster(state, away.id);
  const homeRoster = getTeamRoster(state, home.id);

  const awaySacksTaken = rInt(rng, 1, 4);
  const homeSacksTaken = rInt(rng, 1, 4);

  const awayFull = buildTeamFullPlayerBox(
    awayRoster,
    away.id,
    away.abbr,
    baseBox.awayScore,
    baseBox.teamStats.awayPassYds,
    baseBox.teamStats.awayRushYds,
    baseBox.teamStats.awayTO,
    awaySacksTaken,
    rng
  );
  const homeFull = buildTeamFullPlayerBox(
    homeRoster,
    home.id,
    home.abbr,
    baseBox.homeScore,
    baseBox.teamStats.homePassYds,
    baseBox.teamStats.homeRushYds,
    baseBox.teamStats.homeTO,
    homeSacksTaken,
    rng
  );

  const buildMetrics = (
    passYds: number,
    rushYds: number,
    to: number,
    sacksMade: number,
    tds: number,
    fgs: number,
    topMins: number,
    topSecs: number
  ): ExtendedGameBoxScoreTeamMetrics => {
    const totalYds = passYds + rushYds;
    const plays = clampN(Math.round(totalYds / (5.4 + rng() * 0.9)), 52, 76);
    const thirdAtt = rInt(rng, 10, 16);
    const thirdMade = clampN(Math.round(thirdAtt * (0.34 + rng() * 0.24)), 2, thirdAtt - 1);
    const fourthAtt = rInt(rng, 0, 3);
    const fourthMade = fourthAtt > 0 ? rInt(rng, 0, fourthAtt) : 0;
    const rzAtt = Math.max(tds, tds + rInt(rng, 0, 2));
    const pens = rInt(rng, 3, 9);
    return {
      totalYds,
      passYds,
      rushYds,
      yardsPerPlay: round1(totalYds / Math.max(1, plays)),
      firstDowns: clampN(Math.round(totalYds / 18.2), 12, 30),
      thirdDownMade: thirdMade,
      thirdDownAtt: thirdAtt,
      fourthDownMade: fourthMade,
      fourthDownAtt: fourthAtt,
      redZoneTd: Math.min(rzAtt, tds),
      redZoneAtt: Math.max(1, rzAtt),
      sacks: sacksMade,
      qbPressures: sacksMade * 3 + rInt(rng, 2, 7),
      turnovers: to,
      penalties: pens,
      penaltyYds: pens * rInt(rng, 7, 11),
      timeOfPossession: `${topMins}:${topSecs < 10 ? '0' : ''}${topSecs}`,
    };
  };

  const homeTopSecTotal = rInt(rng, 1620, 1980);
  const awayTopSecTotal = 3600 - homeTopSecTotal;

  const awayMetrics = buildMetrics(
    baseBox.teamStats.awayPassYds,
    baseBox.teamStats.awayRushYds,
    baseBox.teamStats.awayTO,
    awayFull.sacksByDef,
    awayFull.tdsTotal,
    awayFull.fgsMade,
    Math.floor(awayTopSecTotal / 60),
    awayTopSecTotal % 60
  );
  const homeMetrics = buildMetrics(
    baseBox.teamStats.homePassYds,
    baseBox.teamStats.homeRushYds,
    baseBox.teamStats.homeTO,
    homeFull.sacksByDef,
    homeFull.tdsTotal,
    homeFull.fgsMade,
    Math.floor(homeTopSecTotal / 60),
    homeTopSecTotal % 60
  );

  // Build chronological Quarter-by-Quarter Scoring Plays reconciling with awayQ/homeQ (valid football increments only: 7, 8, 6, 3, 2)
  const popFootballPlayPts = (rem: number): number => {
    if (rem === 8) return 8;
    if (rem === 6) return 6;
    if (rem === 2) return 2;
    if (rem === 5) return 3;
    if (rem === 4) return 2;
    if (rem >= 7) return rem - 7 === 1 ? 8 : 7;
    if (rem >= 3) return 3;
    return rem;
  };
  const scoringPlays: ExtendedGameBoxScoreScoringPlay[] = [];
  let runAway = 0;
  let runHome = 0;
  const qLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
  for (let qi = 0; qi < 4; qi++) {
    let aRem = baseBox.awayQ[qi] || 0;
    let hRem = baseBox.homeQ[qi] || 0;
    let clockMin = 12;
    while (aRem > 0 || hRem > 0) {
      if (aRem > 0) {
        const pts = popFootballPlayPts(aRem);
        const isTd = pts === 7 || pts === 8 || pts === 6;
        aRem -= pts;
        runAway += pts;
        const qb = awayFull.box.passing[0];
        const wr = awayFull.box.receiving[qi % awayFull.box.receiving.length];
        const rb = awayFull.box.rushing[0];
        const k = awayFull.box.kicking[0];
        const xpSuffix =
          pts === 8
            ? '2-pt conversion GOOD'
            : pts === 6
            ? `${k.name} XP missed`
            : `${k.name} XP good`;
        const desc = isTd
          ? rng() < 0.65
            ? `${qb.name} ${rInt(rng, 8, 42)}-yd TD pass to ${wr.name} (${xpSuffix})`
            : `${rb.name} ${rInt(rng, 2, 24)}-yd rushing TD (${xpSuffix})`
          : pts === 3
          ? `${k.name} ${rInt(rng, 24, 53)}-yd field goal is GOOD`
          : `${away.abbr} defensive safety in the end zone`;
        scoringPlays.push({
          quarter: qLabels[qi],
          clock: `${Math.max(0, clockMin)}:${rInt(rng, 10, 54)}`,
          teamAbbr: away.abbr,
          playType: isTd ? 'TD' : pts === 3 ? 'FG' : 'SAFETY',
          description: desc,
          awayScoreAfter: runAway,
          homeScoreAfter: runHome,
        });
        clockMin = Math.max(1, clockMin - rInt(rng, 2, 4));
      }
      if (hRem > 0) {
        const pts = popFootballPlayPts(hRem);
        const isTd = pts === 7 || pts === 8 || pts === 6;
        hRem -= pts;
        runHome += pts;
        const qb = homeFull.box.passing[0];
        const wr = homeFull.box.receiving[qi % homeFull.box.receiving.length];
        const rb = homeFull.box.rushing[0];
        const k = homeFull.box.kicking[0];
        const xpSuffix =
          pts === 8
            ? '2-pt conversion GOOD'
            : pts === 6
            ? `${k.name} XP missed`
            : `${k.name} XP good`;
        const desc = isTd
          ? rng() < 0.65
            ? `${qb.name} ${rInt(rng, 7, 39)}-yd TD pass to ${wr.name} (${xpSuffix})`
            : `${rb.name} ${rInt(rng, 2, 21)}-yd rushing TD (${xpSuffix})`
          : pts === 3
          ? `${k.name} ${rInt(rng, 23, 52)}-yd field goal is GOOD`
          : `${home.abbr} defensive safety in the end zone`;
        scoringPlays.push({
          quarter: qLabels[qi],
          clock: `${Math.max(0, clockMin)}:${rInt(rng, 10, 54)}`,
          teamAbbr: home.abbr,
          playType: isTd ? 'TD' : pts === 3 ? 'FG' : 'SAFETY',
          description: desc,
          awayScoreAfter: runAway,
          homeScoreAfter: runHome,
        });
        clockMin = Math.max(1, clockMin - rInt(rng, 2, 4));
      }
    }
    if (qi === 2 && (baseBox.teamStats.awayTO > 0 || baseBox.teamStats.homeTO > 0)) {
      const defHero =
        baseBox.teamStats.awayTO >= baseBox.teamStats.homeTO
          ? homeFull.box.defense[0]
          : awayFull.box.defense[0];
      const defAbbr =
        baseBox.teamStats.awayTO >= baseBox.teamStats.homeTO ? home.abbr : away.abbr;
      scoringPlays.push({
        quarter: 'Q3',
        clock: '04:18',
        teamAbbr: defAbbr,
        playType: 'TURNOVER',
        description: `KEY TURNOVER: ${defHero.name} forces a momentum-shifting takeaway at midfield!`,
        awayScoreAfter: runAway,
        homeScoreAfter: runHome,
      });
    }
  }
  if (baseBox.wentOT && (runAway !== baseBox.awayScore || runHome !== baseBox.homeScore)) {
    const otWinnerIsHome = baseBox.homeScore > baseBox.awayScore;
    const wBox = otWinnerIsHome ? homeFull.box : awayFull.box;
    const wAbbr = otWinnerIsHome ? home.abbr : away.abbr;
    const otPts = otWinnerIsHome ? baseBox.homeScore - runHome : baseBox.awayScore - runAway;
    scoringPlays.push({
      quarter: 'OT',
      clock: '03:42',
      teamAbbr: wAbbr,
      playType: otPts >= 6 ? 'TD' : 'FG',
      description:
        otPts >= 6
          ? `WALK-OFF OT TOUCHDOWN: ${wBox.passing[0].name} hits ${wBox.receiving[0].name} to seal overtime victory!`
          : `WALK-OFF OT FIELD GOAL: ${wBox.kicking[0].name} drills the 44-yd game-winner in overtime!`,
      awayScoreAfter: baseBox.awayScore,
      homeScoreAfter: baseBox.homeScore,
    });
  }

  // Category Leaders for both teams
  const leaderPack = (b: ExtendedTeamPlayerBoxScore) => {
    const p = b.passing[0];
    const r = b.rushing[0];
    const w = b.receiving[0];
    const d = [...b.defense].sort((x, y) => y.sacks * 4 + y.int * 5 + y.tkl - (x.sacks * 4 + x.int * 5 + x.tkl))[0];
    return {
      passing: {
        playerId: p.playerId,
        name: p.name,
        summary: `${p.comp}/${p.att}, ${p.yds} YDS, ${p.td} TD, ${p.int} INT (${p.rating} RTG)`,
      },
      rushing: {
        playerId: r.playerId,
        name: r.name,
        summary: `${r.car} CAR, ${r.yds} YDS, ${r.td} TD (${r.ypc} YPC, Lng ${r.lng})`,
      },
      receiving: {
        playerId: w.playerId,
        name: w.name,
        summary: `${w.rec} REC, ${w.yds} YDS, ${w.td} TD (${w.tgt} TGT, ${w.yac} YAC)`,
      },
      defense: {
        playerId: d.playerId,
        name: d.name,
        summary: `${d.tkl} TKL, ${d.sacks} SCK, ${d.tfl} TFL${d.int > 0 ? `, ${d.int} INT` : ''}`,
      },
    };
  };

  const awayLeaders = leaderPack(awayFull.box);
  const homeLeaders = leaderPack(homeFull.box);

  // Game MVP from winning team
  const homeWon = baseBox.homeScore >= baseBox.awayScore;
  const winTeam = homeWon ? home : away;
  const winBox = homeWon ? homeFull.box : awayFull.box;
  const mvpQb = winBox.passing[0];
  const mvpRb = winBox.rushing[0];
  const mvpWr = winBox.receiving[0];

  const mvp =
    mvpRb.yds >= 125 || mvpRb.td >= 2
      ? {
          playerId: mvpRb.playerId,
          name: mvpRb.name,
          pos: mvpRb.pos,
          teamId: winTeam.id,
          teamAbbr: winTeam.abbr,
          statLine: `${mvpRb.car} CAR, ${mvpRb.yds} YDS, ${mvpRb.td} TD (${mvpRb.ypc} YPC)`,
        }
      : mvpWr.yds >= 135 || mvpWr.td >= 2
      ? {
          playerId: mvpWr.playerId,
          name: mvpWr.name,
          pos: mvpWr.pos,
          teamId: winTeam.id,
          teamAbbr: winTeam.abbr,
          statLine: `${mvpWr.rec} REC, ${mvpWr.yds} YDS, ${mvpWr.td} TD (${mvpWr.yac} YAC)`,
        }
      : {
          playerId: mvpQb.playerId,
          name: mvpQb.name,
          pos: mvpQb.pos,
          teamId: winTeam.id,
          teamAbbr: winTeam.abbr,
          statLine: `${mvpQb.comp}/${mvpQb.att}, ${mvpQb.yds} YDS, ${mvpQb.td} TD, ${mvpQb.int} INT (${mvpQb.rating} RTG)`,
        };

  // Media Predictions Receipt (for User Games)
  const involvesUser = game.homeId === state.userTeamId || game.awayId === state.userTeamId;
  let mediaPredictionsResult: ExtendedGameBoxScorePayload['mediaPredictionsResult'];
  if (involvesUser) {
    const preview = buildMatchupPreviewDossier(state, game);
    const picks =
      preGamePicksOverride ||
      state.preGamePredictionsCache?.[game.id] ||
      buildMediaPredictionsForGame(state, preview);
    const actualWinnerId = baseBox.homeScore >= baseBox.awayScore ? home.id : away.id;
    const userWon = actualWinnerId === state.userTeamId;
    const doubters = picks.filter((pk) => pk.predictedWinnerId !== state.userTeamId).length;
    const believers = picks.length - doubters;
    const doubtersProvenWrong = userWon ? doubters : 0;
    const fanPulseDelta = userWon ? Math.min(6, 2 + doubtersProvenWrong * 2) : -2;
    const headline = userWon
      ? doubtersProvenWrong > 0
        ? `🎙️ Proven Wrong: Defeated ${doubtersProvenWrong} of ${picks.length} Media Doubters (+${fanPulseDelta}% Fan Pulse!)`
        : `📺 Consensus Statement: Validated All ${believers} Broadcast Predictions (+${fanPulseDelta}% Fan Pulse!)`
      : `📻 Talk Radio Fallout: ${doubters > 0 ? `${doubters} Critic${doubters > 1 ? 's' : ''} Claimed Vindication` : 'Upset Loss Fuels Monday Debate'}`;
    mediaPredictionsResult = {
      headline,
      doubtersProvenWrong,
      totalAnalysts: picks.length,
      fanPulseDelta,
      picks,
    };
  }

  // Book III Gameday Financial Breakdown
  const matchingLedger = (state.ledger || []).find((l) => l.week === game.week);
  const isUserHome = game.homeId === state.userTeamId;
  const totalStadiumCap =
    (state.stadium.lowerCap || 52000) +
    (state.stadium.clubCap || 12000) +
    (state.stadium.suiteCap || 4000);
  const luxurySuitesTotal =
    state.stadium.luxurySuitesCount ||
    Math.max(60, Math.round((state.stadium.suiteCap || 4000) / 24));
  const baseGate = matchingLedger
    ? round2(matchingLedger.gateReceipts)
    : isUserHome
    ? round2((totalStadiumCap * 0.94 * state.pricing.lowerTicket) / 1_000_000)
    : round2(3.4);
  const suitesM = isUserHome
    ? round2((luxurySuitesTotal * 16 * state.pricing.suiteTicket) / 1_000_000)
    : round2(0.8);
  const concessionsM = isUserHome
    ? round2((totalStadiumCap * 0.9 * state.pricing.concessions * 0.65) / 1_000_000)
    : round2(0.4);
  const merchM = matchingLedger
    ? round2(Math.max(0.8, matchingLedger.ancillaryRev * 0.35))
    : round2(1.45);
  const gamedayFinancials = {
    gateM: baseGate,
    suitesM,
    concessionsM,
    merchM,
    netCashM: round2(baseGate + suitesM + concessionsM + merchM),
    attendance: Math.round(totalStadiumCap * (isUserHome ? 0.96 : 0.93)),
  };

  return {
    mvp,
    categoryLeaders: { away: awayLeaders, home: homeLeaders },
    extendedTeamStats: { away: awayMetrics, home: homeMetrics },
    playerBoxScore: { away: awayFull.box, home: homeFull.box },
    scoringPlays,
    mediaPredictionsResult,
    gamedayFinancials,
  };
}

// ============================================================================
// 4. MASTER LEDGER TRANSACTIONS: PRE-GAME DIRECTIVE & POST-GAME OWNER GAME BALL
// ============================================================================

export function executePreGameOwnerDirective(
  state: LeagueState,
  directiveId: PreGameOwnerDirectiveId
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const labels: Record<PreGameOwnerDirectiveId, { headline: string; badges: string[] }> = {
    STANDARD_COACHING_PLAN: {
      headline: `📋 PRE-GAME DIRECTIVE: Standard Coaching Staff Gameplan locked for Week ${state.week} ($0).`,
      badges: ['Standard Install ($0)', 'Coaching Staff Full Authority'],
    },
    WIN_BONUS_POOL_250K: {
      headline: `💰 OWNER WIN BONUS PLEDGED: $250K Locker-Room Win Pool activated for Week ${state.week} (+4.5% Team Momentum & +8 Morale on Win)!`,
      badges: ['+$4.5% Sim Momentum', '+8 Locker Room Morale on Win', '-$0.25M if Won'],
    },
    CONSERVATIVE_SNAP_CAP: {
      headline: `🛡️ PRE-GAME DIRECTIVE: Conservative Snap Cap & Injury Protection activated for Week ${state.week} (+6% Starter Stamina Preservation & +2nd-String Reps).`,
      badges: ['Injury Protection Active', '+6% 1st-String Stamina', '+2nd-String Dev Reps'],
    },
  };
  const meta = labels[directiveId];
  return {
    nextState: {
      ...state,
      preGameDirectiveActive: directiveId,
      ticker: [meta.headline, ...(state.ticker || [])].slice(0, 35),
    },
    summaryHeadline: meta.headline,
    consequenceBadges: meta.badges,
  };
}

export function executePostGameOwnerGameBall(
  state: LeagueState,
  gameId: string,
  mvpPlayerId: string,
  mvpName: string
): {
  nextState: LeagueState;
  summaryHeadline: string;
  consequenceBadges: string[];
} {
  const bonusM = 0.1; // $100K Owner Game Ball Bonus
  let targetFound = false;

  const updatedRoster = (state.roster || []).map((p) => {
    if (p.id !== mvpPlayerId && p.name !== mvpName) return p;
    targetFound = true;
    const nextMorale = clampN((p.morale || 75) + 15, 0, 100);
    const bumpOvr = p.ovr < p.pot && p.ovr < 98 ? 1 : 0;
    return {
      ...p,
      morale: nextMorale,
      ovr: p.ovr + bumpOvr,
    };
  });

  const updatedSchedule = (state.schedule || []).map((wkGames) =>
    wkGames.map((g) => {
      if (g.id !== gameId || !g.boxScore) return g;
      const ext = g.boxScore.extended58 || ensureExtendedGameBoxScore(state, g);
      return {
        ...g,
        boxScore: {
          ...g.boxScore,
          extended58: {
            ...ext,
            gameBallAwardedToPlayerId: mvpPlayerId,
          },
        },
      };
    })
  );

  const summaryHeadline = `🏈 OWNER'S GAME BALL AWARDED: ${mvpName} received the Post-Game Ball & $100K Bonus (+15 Player Morale, +40 Dev XP, +4 Locker Room Chemistry)!`;

  return {
    nextState: {
      ...state,
      liquidCash: round2((state.liquidCash || 0) - bonusM),
      lockerRoomChemistry: clampN((state.lockerRoomChemistry || 75) + 4, 15, 100),
      roster: updatedRoster,
      schedule: updatedSchedule,
      ticker: [summaryHeadline, ...(state.ticker || [])].slice(0, 35),
    },
    summaryHeadline,
    consequenceBadges: [
      `Game Ball: ${mvpName}`,
      '-$0.10M ($100K) Bonus',
      targetFound ? '+15 Player Morale & +40 Dev XP' : '+4 Locker Room Chemistry',
    ],
  };
}
