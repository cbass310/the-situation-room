import { FranchiseOwner, LeagueState, Player } from './types';

export interface SynthesizedPlayerSeasonStats {
  player: Player;
  team: FranchiseOwner;
  isUserTeam: boolean;
  isStarter: boolean;
  gp: number;
  gs: number;
  hasArticle13IncentiveWatch: boolean;
  article13Label: string;
  // 1. Passing
  qbr: number;
  comp: number;
  att: number;
  compPct: number;
  passYds: number;
  passYpg: number;
  ypa: number;
  passTd: number;
  passInt: number;
  passLong: number;
  sacked: number;
  // 2. Rushing
  rushAtt: number;
  rushYds: number;
  ypc: number;
  rushYpg: number;
  rushTd: number;
  rushLong: number;
  fum: number;
  btk: number;
  rush20Plus: number;
  // 3. Receiving
  rec: number;
  tgts: number;
  recYds: number;
  ypr: number;
  recYpg: number;
  recTd: number;
  recLong: number;
  yac: number;
  drops: number;
  recFirstDowns: number;
  // 4. Blocking (OL — Madden 08 Classic!)
  pancakes: number;
  sacksAllowed: number;
  pressuresAllowed: number;
  passBlockPct: number;
  runBlockGrade: number;
  passBlockGrade: number;
  // 5. Defense
  totalTak: number;
  soloTak: number;
  astTak: number;
  tfl: number;
  sacks: number;
  qbHits: number;
  defInt: number;
  pd: number;
  ff: number;
  fr: number;
  defTd: number;
  intYds: number;
  intTd: number;
  // 6. Kicking
  kickPts: number;
  fgm: number;
  fga: number;
  fgPct: number;
  fgLong: number;
  fg1_39: string;
  fg40_49: string;
  fg50Plus: string;
  xpm: number;
  xpa: number;
  xpPct: number;
  // 7. Punting
  punts: number;
  puntYds: number;
  grossAvg: number;
  netAvg: number;
  in20: number;
  puntLong: number;
  touchbacks: number;
  // 8. Returns (KR/PR)
  kr: number;
  krYds: number;
  krAvg: number;
  krTd: number;
  pr: number;
  prYds: number;
  prAvg: number;
  prTd: number;
  totalReturnTd: number;
}

export interface SynthesizedTeamSeasonStats {
  team: FranchiseOwner;
  isUserTeam: boolean;
  gp: number;
  // Offense
  ptsPerGame: number;
  totalOffYds: number;
  offYpg: number;
  passYpg: number;
  rushYpg: number;
  ydsPerPlay: number;
  firstDownsPerGame: number;
  sacksAllowed: number;
  // Defense
  ptsAllowedPerGame: number;
  defYpgAllowed: number;
  passYpgAllowed: number;
  rushYpgAllowed: number;
  defSacks: number;
  defInts: number;
  forcedFumbles: number;
  defTds: number;
  // Turnovers & Discipline
  turnoverMargin: number;
  takeaways: number;
  giveaways: number;
  penalties: number;
  penaltyYpg: number;
  // Situational
  thirdDownPct: number;
  fourthDownPct: number;
  redZoneTdPct: number;
  goalToGoPct: number;
  topFormatted: string;
  topSeconds: number;
  // Ranks (#1 - #32)
  offRank: number;
  defRank: number;
  scoringRank: number;
  ptsAllowedRank: number;
  passOffRank: number;
  rushOffRank: number;
  sacksRank: number;
  turnoverRank: number;
  thirdDownRank: number;
  redZoneRank: number;
}

function fmtMillions2(val: number): string {
  const n = Number.isFinite(val) ? val : 0;
  return `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(2)}M`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function seededFloat(seed: string, min: number, max: number): number {
  const h = hashSeed(seed);
  const norm = (h % 10000) / 10000;
  return min + norm * (max - min);
}

export function buildMadden08LeagueStatsSuite(state: LeagueState): {
  allPlayers: SynthesizedPlayerSeasonStats[];
  teamStats: SynthesizedTeamSeasonStats[];
} {
  const allPlayers: SynthesizedPlayerSeasonStats[] = [];

  for (const team of state.owners) {
    const isUserTeam = team.id === state.userTeamId;
    const rawRoster: Player[] = isUserTeam
      ? state.roster
      : state.allTeamsLeagueRosters?.[team.id]?.roster || [];

    const actualTeamGames = (team.wins || 0) + (team.losses || 0) + (team.ties || 0);
    const isZeroGamesPlayed = actualTeamGames === 0;
    const playedGames = actualTeamGames;
    const teamWinPct = playedGames > 0 ? team.wins / playedGames : 0.5;
    const teamOffFactor = 0.88 + Math.max(0, team.off - 70) * 0.011;
    const teamDefFactor = 0.88 + Math.max(0, team.def - 70) * 0.011;

    const byPosMap = new Map<string, Player[]>();
    for (const p of rawRoster) {
      const list = byPosMap.get(p.pos) || [];
      list.push(p);
      byPosMap.set(p.pos, list);
    }
    byPosMap.forEach((list) => list.sort((a, b) => b.ovr - a.ovr));

    for (const p of rawRoster) {
      const posGroup = byPosMap.get(p.pos) || [p];
      const depthIdx = Math.max(0, posGroup.findIndex((x) => x.id === p.id));
      const seedBase = `${state.seasonYear}_${team.id}_${p.id}`;
      const ovrDelta = Math.max(-12, p.ovr - 75);

      const isDb = p.pos === 'CB' || p.pos === 'S';
      const qb1 = p.pos === 'QB' ? posGroup[0] : null;
      const isQbActive =
        p.pos === 'QB' &&
        (depthIdx === 0 || (depthIdx === 1 && (qb1?.injuryWeeks || 0) > 0));
      const isRotationalActive =
        (p.pos === 'QB' && isQbActive) ||
        (p.pos === 'RB' && depthIdx <= 1) ||
        (p.pos === 'WR' && depthIdx <= 3) ||
        (p.pos === 'TE' && depthIdx <= 1) ||
        (p.pos === 'OL' && depthIdx <= 4) ||
        (p.pos === 'DL' && depthIdx <= 4) ||
        (p.pos === 'LB' && depthIdx <= 3) ||
        (isDb && depthIdx <= 2) ||
        (p.pos === 'K' && depthIdx === 0) ||
        (p.pos === 'P' && depthIdx === 0);

      const isStarter =
        (p.pos === 'QB' && depthIdx === 0) ||
        (p.pos === 'RB' && depthIdx <= 1) ||
        (p.pos === 'WR' && depthIdx <= 2) ||
        (p.pos === 'TE' && depthIdx === 0) ||
        (p.pos === 'OL' && depthIdx <= 4) ||
        (p.pos === 'DL' && depthIdx <= 3) ||
        (p.pos === 'LB' && depthIdx <= 2) ||
        (isDb && depthIdx <= 1) ||
        (p.pos === 'K' && depthIdx === 0) ||
        (p.pos === 'P' && depthIdx === 0);

      const gp =
        isZeroGamesPlayed || !isRotationalActive
          ? 0
          : Math.max(1, playedGames - (p.injuryWeeks > 0 ? Math.min(playedGames - 1, 1) : 0));
      const gs =
        isZeroGamesPlayed || !isRotationalActive
          ? 0
          : isStarter
          ? gp
          : Math.max(0, Math.floor(gp * (depthIdx === 1 ? 0.35 : 0.1)));

      // Passing
      let att = 0;
      let comp = 0;
      let passYds = 0;
      let passTd = 0;
      let passInt = 0;
      let sacked = 0;
      let passLong = 0;
      let qbr = 0;

      if (p.pos === 'QB' && isQbActive && gp > 0) {
        const share = depthIdx === 0 ? 1.0 : 0.55;
        const perGameAtt = seededFloat(`${seedBase}_patt`, 29, 37) * share;
        att = Math.max(depthIdx === 0 ? gp * 24 : gp * 14, Math.round(gp * perGameAtt));
        const compRate = Math.min(
          0.745,
          Math.max(0.565, 0.625 + ovrDelta * 0.0045 + seededFloat(`${seedBase}_cmp`, -0.02, 0.025))
        );
        comp = Math.min(att, Math.round(att * compRate));
        const ypaRaw = Math.min(
          9.1,
          Math.max(6.1, 7.15 + ovrDelta * 0.065 + seededFloat(`${seedBase}_ypa`, -0.35, 0.45))
        );
        passYds = Math.round(att * ypaRaw * teamOffFactor);
        passTd = Math.max(
          depthIdx === 0 ? Math.round(gp * 1.1) : 0,
          Math.round(gp * share * (1.45 + ovrDelta * 0.055 + teamWinPct * 0.45))
        );
        passInt = Math.max(
          0,
          Math.round(gp * share * Math.max(0.25, 0.82 - ovrDelta * 0.022 + seededFloat(`${seedBase}_int`, -0.15, 0.25)))
        );
        sacked = Math.max(
          depthIdx === 0 ? gp : 0,
          Math.round(gp * share * seededFloat(`${seedBase}_sck`, 1.4, 2.9))
        );
        passLong = Math.min(94, Math.round(48 + ovrDelta * 1.3 + seededFloat(`${seedBase}_plng`, 4, 24)));
        const compPctTerm = Math.max(0, Math.min(2.375, (comp / Math.max(1, att) - 0.3) * 5));
        const ypaTerm = Math.max(0, Math.min(2.375, (passYds / Math.max(1, att) - 3) * 0.25));
        const tdTerm = Math.max(0, Math.min(2.375, (passTd / Math.max(1, att)) * 20));
        const intTerm = Math.max(0, Math.min(2.375, 2.375 - (passInt / Math.max(1, att)) * 25));
        qbr = Number((((compPctTerm + ypaTerm + tdTerm + intTerm) / 6) * 100).toFixed(1));
      }

      const compPct = att > 0 ? Number(((comp / att) * 100).toFixed(1)) : 0;
      const passYpg = gp > 0 ? Number((passYds / gp).toFixed(1)) : 0;
      const ypa = att > 0 ? Number((passYds / att).toFixed(1)) : 0;

      // Rushing
      let rushAtt = 0;
      let rushYds = 0;
      let rushTd = 0;
      let rushLong = 0;
      let fum = 0;
      let btk = 0;
      let rush20Plus = 0;

      if (
        isRotationalActive &&
        gp > 0 &&
        (p.pos === 'RB' || (p.pos === 'QB' && isQbActive) || (p.pos === 'WR' && depthIdx === 0))
      ) {
        const share =
          p.pos === 'RB'
            ? depthIdx === 0
              ? 0.72
              : depthIdx === 1
              ? 0.26
              : 0.08
            : p.pos === 'QB'
            ? depthIdx === 0
              ? 0.2
              : 0.04
            : 0.05;
        const baseCarriesPerG = p.pos === 'RB' ? seededFloat(`${seedBase}_ratt`, 19, 24) : seededFloat(`${seedBase}_ratt`, 4, 8);
        rushAtt = Math.max(1, Math.round(gp * baseCarriesPerG * share));
        const rawYpc = Math.min(
          6.1,
          Math.max(
            3.5,
            (p.pos === 'QB' ? 4.8 : 4.35) +
              ovrDelta * 0.045 +
              seededFloat(`${seedBase}_ypc`, -0.35, 0.45)
          )
        );
        rushYds = Math.round(rushAtt * rawYpc * (0.94 + (teamOffFactor - 0.88) * 0.5));
        rushTd = Math.max(
          0,
          Math.round(
            gp *
              share *
              (p.pos === 'RB' ? 0.78 + ovrDelta * 0.032 : 0.26 + ovrDelta * 0.015)
          )
        );
        rushLong = Math.min(89, Math.round(24 + ovrDelta * 1.4 + seededFloat(`${seedBase}_rlng`, 5, 32)));
        fum = Math.max(0, Math.round(rushAtt / seededFloat(`${seedBase}_fum`, 72, 130)));
        btk = Math.max(1, Math.round(rushAtt * (0.17 + Math.max(0, ovrDelta) * 0.006)));
        rush20Plus = Math.max(0, Math.round(rushYds / seededFloat(`${seedBase}_r20`, 145, 220)));
      }

      const ypc = rushAtt > 0 ? Number((rushYds / rushAtt).toFixed(1)) : 0;
      const rushYpg = gp > 0 ? Number((rushYds / gp).toFixed(1)) : 0;

      // Receiving
      let rec = 0;
      let tgts = 0;
      let recYds = 0;
      let recTd = 0;
      let recLong = 0;
      let yac = 0;
      let drops = 0;
      let recFirstDowns = 0;

      if (isRotationalActive && gp > 0 && (p.pos === 'WR' || p.pos === 'TE' || p.pos === 'RB')) {
        const share =
          p.pos === 'WR'
            ? depthIdx === 0
              ? 0.96
              : depthIdx === 1
              ? 0.72
              : depthIdx === 2
              ? 0.48
              : 0.2
            : p.pos === 'TE'
            ? depthIdx === 0
              ? 0.74
              : 0.28
            : depthIdx === 0
            ? 0.46
            : 0.22;
        const baseRecPerG =
          p.pos === 'WR'
            ? seededFloat(`${seedBase}_rec`, 5.4, 7.2)
            : p.pos === 'TE'
            ? seededFloat(`${seedBase}_rec`, 4.2, 5.8)
            : seededFloat(`${seedBase}_rec`, 2.8, 4.4);
        rec = Math.max(1, Math.round(gp * baseRecPerG * share));
        const catchRate = Math.min(0.82, Math.max(0.61, 0.69 + ovrDelta * 0.004));
        tgts = Math.max(rec, Math.round(rec / catchRate));
        const rawYpr =
          p.pos === 'WR'
            ? 13.1 + ovrDelta * 0.14 + seededFloat(`${seedBase}_ypr`, -1.1, 1.5)
            : p.pos === 'TE'
            ? 11.2 + ovrDelta * 0.1 + seededFloat(`${seedBase}_ypr`, -0.8, 1.1)
            : 8.3 + ovrDelta * 0.08 + seededFloat(`${seedBase}_ypr`, -0.6, 0.9);
        recYds = Math.round(rec * rawYpr);
        recTd = Math.max(
          0,
          Math.round(gp * share * (0.55 + ovrDelta * 0.028 + teamWinPct * 0.2))
        );
        recLong = Math.min(92, Math.round(32 + ovrDelta * 1.3 + seededFloat(`${seedBase}_reclng`, 6, 28)));
        yac = Math.round(recYds * seededFloat(`${seedBase}_yac`, 0.34, 0.48));
        drops = Math.max(0, Math.round(tgts * Math.max(0.015, 0.058 - ovrDelta * 0.0018)));
        recFirstDowns = Math.max(1, Math.round(rec * seededFloat(`${seedBase}_1d`, 0.56, 0.72)));
      }

      const ypr = rec > 0 ? Number((recYds / rec).toFixed(1)) : 0;
      const recYpg = gp > 0 ? Number((recYds / gp).toFixed(1)) : 0;

      // 4. Blocking
      let pancakes = 0;
      let sacksAllowed = 0;
      let pressuresAllowed = 0;
      let passBlockPct = 0;
      let runBlockGrade = 0;
      let passBlockGrade = 0;

      if (isRotationalActive && gp > 0 && (p.pos === 'OL' || p.pos === 'TE')) {
        const snapMult = p.pos === 'OL' ? (depthIdx <= 4 ? 1.0 : 0.28) : depthIdx === 0 ? 0.45 : 0.2;
        pancakes = Math.max(
          1,
          Math.round(
            gp *
              snapMult *
              (1.9 + Math.max(-4, ovrDelta) * 0.16 + seededFloat(`${seedBase}_pnc`, 0.3, 1.4))
          )
        );
        sacksAllowed = Math.max(
          0,
          Math.round(
            gp *
              snapMult *
              Math.max(0.04, 0.44 - ovrDelta * 0.018 + seededFloat(`${seedBase}_olsa`, -0.08, 0.16))
          )
        );
        pressuresAllowed = Math.max(
          sacksAllowed,
          sacksAllowed * 3 + Math.round(gp * snapMult * seededFloat(`${seedBase}_prsa`, 0.7, 1.8))
        );
        runBlockGrade = Math.min(99, Math.max(62, Math.round(p.ovr + seededFloat(`${seedBase}_rbg`, -3, 4))));
        passBlockGrade = Math.min(99, Math.max(62, Math.round(p.ovr + seededFloat(`${seedBase}_pbg`, -3, 4))));
        passBlockPct = Number(
          Math.min(99.4, Math.max(91.2, 95.4 + ovrDelta * 0.18 - sacksAllowed * 0.22)).toFixed(1)
        );
      }

      // 5. Defense
      let totalTak = 0;
      let soloTak = 0;
      let astTak = 0;
      let tfl = 0;
      let sacks = 0;
      let qbHits = 0;
      let defInt = 0;
      let pd = 0;
      let ff = 0;
      let fr = 0;
      let defTd = 0;
      let intYds = 0;
      let intTd = 0;

      if (isRotationalActive && gp > 0 && (p.pos === 'DL' || p.pos === 'LB' || isDb)) {
        const snapMult =
          (p.pos === 'DL' && depthIdx <= 3) ||
          (p.pos === 'LB' && depthIdx <= 2) ||
          (isDb && depthIdx <= 1)
            ? 1.0
            : 0.35;

        const baseTakPerG =
          p.pos === 'LB'
            ? seededFloat(`${seedBase}_tak`, 6.2, 9.4)
            : isDb
            ? seededFloat(`${seedBase}_tak`, 4.1, 6.4)
            : seededFloat(`${seedBase}_tak`, 2.8, 4.9);

        totalTak = Math.max(
          1,
          Math.round(gp * snapMult * (baseTakPerG + ovrDelta * 0.14) * teamDefFactor)
        );
        soloTak = Math.max(1, Math.round(totalTak * seededFloat(`${seedBase}_solo`, 0.62, 0.74)));
        astTak = Math.max(0, totalTak - soloTak);

        const sackRatePerG =
          p.pos === 'DL'
            ? 0.48 + ovrDelta * 0.028 + seededFloat(`${seedBase}_sckr`, -0.08, 0.22)
            : p.pos === 'LB'
            ? 0.28 + ovrDelta * 0.018 + seededFloat(`${seedBase}_sckr`, -0.05, 0.18)
            : 0.05 + seededFloat(`${seedBase}_sckr`, 0, 0.06);

        sacks = Math.round(Math.max(0, gp * snapMult * sackRatePerG) * 2) / 2;
        tfl = Math.max(
          Math.floor(sacks),
          Math.round(sacks * 1.15 + gp * snapMult * (isDb ? 0.18 : 0.45))
        );
        qbHits = Math.max(
          Math.ceil(sacks),
          Math.round(sacks * 2.15 + gp * snapMult * (isDb ? 0.1 : 0.55))
        );

        const intRatePerG =
          isDb
            ? 0.22 + ovrDelta * 0.012 + seededFloat(`${seedBase}_intr`, -0.04, 0.11)
            : p.pos === 'LB'
            ? 0.08 + ovrDelta * 0.005 + seededFloat(`${seedBase}_intr`, -0.02, 0.05)
            : 0.015;
        defInt = Math.max(0, Math.round(gp * snapMult * intRatePerG));
        pd = Math.max(
          defInt,
          defInt * 2 +
            Math.round(
              gp *
                snapMult *
                (isDb
                  ? seededFloat(`${seedBase}_pd`, 0.45, 0.95)
                  : p.pos === 'LB'
                  ? seededFloat(`${seedBase}_pd`, 0.18, 0.42)
                  : seededFloat(`${seedBase}_pd`, 0.05, 0.2))
            )
        );
        ff = Math.max(0, Math.round(gp * snapMult * seededFloat(`${seedBase}_ff`, 0.05, 0.22)));
        fr = Math.max(0, Math.round(gp * snapMult * seededFloat(`${seedBase}_fr`, 0.03, 0.15)));
        intYds = defInt > 0 ? Math.round(defInt * seededFloat(`${seedBase}_intyds`, 11, 28)) : 0;
        intTd = defInt >= 3 && seededFloat(`${seedBase}_inttd`, 0, 1) > 0.62 ? 1 : 0;
        defTd = intTd + (fr >= 2 && seededFloat(`${seedBase}_frtd`, 0, 1) > 0.72 ? 1 : 0);
      }

      // 6. Kicking
      let kickPts = 0;
      let fgm = 0;
      let fga = 0;
      let fgPct = 0;
      let fgLong = 0;
      let fg1_39 = '0/0';
      let fg40_49 = '0/0';
      let fg50Plus = '0/0';
      let xpm = 0;
      let xpa = 0;
      let xpPct = 0;

      if (p.pos === 'K' && depthIdx === 0 && gp > 0) {
        fga = Math.max(gp, Math.round(gp * seededFloat(`${seedBase}_fga`, 1.75, 2.35)));
        const acc = Math.min(0.955, Math.max(0.78, 0.855 + ovrDelta * 0.0045));
        fgm = Math.min(fga, Math.round(fga * acc));
        fgPct = fga > 0 ? Number(((fgm / fga) * 100).toFixed(1)) : 0;
        fgLong = Math.min(64, Math.round(50 + ovrDelta * 0.55 + seededFloat(`${seedBase}_fglng`, 1, 7)));

        const a1 = Math.max(1, Math.round(fga * 0.48));
        const m1 = a1;
        const a2 = Math.max(1, Math.round(fga * 0.34));
        const m2 = Math.min(a2, Math.max(0, fgm - m1));
        const a3 = Math.max(0, fga - a1 - a2);
        const m3 = Math.min(a3, Math.max(0, fgm - m1 - m2));
        fg1_39 = `${m1}/${a1}`;
        fg40_49 = `${m2}/${a2}`;
        fg50Plus = `${m3}/${a3}`;

        xpa = Math.max(gp, Math.round(gp * seededFloat(`${seedBase}_xpa`, 2.2, 3.4) * teamOffFactor));
        xpm = Math.min(xpa, Math.max(xpa - 2, Math.round(xpa * 0.965)));
        xpPct = xpa > 0 ? Number(((xpm / xpa) * 100).toFixed(1)) : 0;
        kickPts = fgm * 3 + xpm;
      }

      // 7. Punting
      let punts = 0;
      let puntYds = 0;
      let grossAvg = 0;
      let netAvg = 0;
      let in20 = 0;
      let puntLong = 0;
      let touchbacks = 0;

      if (p.pos === 'P' && depthIdx === 0 && gp > 0) {
        punts = Math.max(gp * 2, Math.round(gp * seededFloat(`${seedBase}_pnts`, 3.4, 4.9)));
        grossAvg = Number(
          Math.min(52.4, Math.max(43.2, 46.8 + ovrDelta * 0.22 + seededFloat(`${seedBase}_gavg`, -1.1, 1.4))).toFixed(1)
        );
        puntYds = Math.round(punts * grossAvg);
        netAvg = Number(Math.max(38.5, grossAvg - seededFloat(`${seedBase}_navg`, 3.6, 5.4)).toFixed(1));
        in20 = Math.max(1, Math.round(punts * seededFloat(`${seedBase}_in20`, 0.34, 0.48)));
        puntLong = Math.min(74, Math.round(57 + ovrDelta * 0.5 + seededFloat(`${seedBase}_plong`, 2, 9)));
        touchbacks = Math.max(0, Math.round(punts * seededFloat(`${seedBase}_ptb`, 0.04, 0.11)));
      }

      // 8. Returns
      let kr = 0;
      let krYds = 0;
      let krAvg = 0;
      let krTd = 0;
      let pr = 0;
      let prYds = 0;
      let prAvg = 0;
      let prTd = 0;

      if (isRotationalActive && gp > 0 && (p.pos === 'WR' || isDb || p.pos === 'RB') && (depthIdx === 1 || depthIdx === 2)) {
        kr = Math.max(2, Math.round(gp * seededFloat(`${seedBase}_kr`, 0.9, 1.9)));
        krAvg = Number(seededFloat(`${seedBase}_kravg`, 22.4, 29.8).toFixed(1));
        krYds = Math.round(kr * krAvg);
        krTd = krAvg >= 27.6 && seededFloat(`${seedBase}_krtd`, 0, 1) > 0.55 ? 1 : 0;

        pr = Math.max(2, Math.round(gp * seededFloat(`${seedBase}_pr`, 1.0, 2.1)));
        prAvg = Number(seededFloat(`${seedBase}_pravg`, 8.4, 14.6).toFixed(1));
        prYds = Math.round(pr * prAvg);
        prTd = prAvg >= 12.8 && seededFloat(`${seedBase}_prtd`, 0, 1) > 0.58 ? 1 : 0;
      }

      const bonusAmt = (p.nltbeIncentiveM || 0) + (p.ltbeIncentiveM || 0);
      const hasArticle13IncentiveWatch =
        isUserTeam &&
        (bonusAmt > 0 || Boolean(p.incentiveMetric) || (isStarter && p.ovr >= 82));

      const article13Label =
        p.incentiveMetric && bonusAmt > 0
          ? `🎯 Article 13 Bonus Watch (${p.incentiveMetric} · ${fmtMillions2(bonusAmt)})`
          : '🎯 Article 13 Bonus Watch';

      allPlayers.push({
        player: p,
        team,
        isUserTeam,
        isStarter,
        gp,
        gs,
        hasArticle13IncentiveWatch,
        article13Label,
        qbr,
        comp,
        att,
        compPct,
        passYds,
        passYpg,
        ypa,
        passTd,
        passInt,
        passLong,
        sacked,
        rushAtt,
        rushYds,
        ypc,
        rushYpg,
        rushTd,
        rushLong,
        fum,
        btk,
        rush20Plus,
        rec,
        tgts,
        recYds,
        ypr,
        recYpg,
        recTd,
        recLong,
        yac,
        drops,
        recFirstDowns,
        pancakes,
        sacksAllowed,
        pressuresAllowed,
        passBlockPct,
        runBlockGrade,
        passBlockGrade,
        totalTak,
        soloTak,
        astTak,
        tfl,
        sacks,
        qbHits,
        defInt,
        pd,
        ff,
        fr,
        defTd,
        intYds,
        intTd,
        kickPts,
        fgm,
        fga,
        fgPct,
        fgLong,
        fg1_39,
        fg40_49,
        fg50Plus,
        xpm,
        xpa,
        xpPct,
        punts,
        puntYds,
        grossAvg,
        netAvg,
        in20,
        puntLong,
        touchbacks,
        kr,
        krYds,
        krAvg,
        krTd,
        pr,
        prYds,
        prAvg,
        prTd,
        totalReturnTd: krTd + prTd,
      });
    }
  }

  // Synthesize 32-Team Stats coherently from team W-L, PF, PA, and aggregated player stats
  const rawTeamStats: SynthesizedTeamSeasonStats[] = state.owners.map((team) => {
    const isUserTeam = team.id === state.userTeamId;
    const actualTeamGames = (team.wins || 0) + (team.losses || 0) + (team.ties || 0);
    const isZeroGames = actualTeamGames === 0;
    const gp = actualTeamGames;
    const tPlayers = allPlayers.filter((x) => x.team.id === team.id);
    const seed = `${state.seasonYear}_team_${team.id}`;

    const totalPassYds = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.passYds, 0);
    const totalRushYds = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.rushYds, 0);
    const passYpg = isZeroGames ? 0 : Number((totalPassYds / gp).toFixed(1));
    const rushYpg = isZeroGames ? 0 : Number((totalRushYds / gp).toFixed(1));
    const totalOffYds = totalPassYds + totalRushYds;
    const offYpg = isZeroGames ? 0 : Number((totalOffYds / gp).toFixed(1));

    const ptsPerGame = isZeroGames
      ? 0
      : team.pf > 0
      ? Number((team.pf / gp).toFixed(1))
      : Number((20.5 + (team.off - 75) * 0.45).toFixed(1));
    const ptsAllowedPerGame = isZeroGames
      ? 0
      : team.pa > 0
      ? Number((team.pa / gp).toFixed(1))
      : Number((22.5 - (team.def - 75) * 0.42).toFixed(1));

    const ydsPerPlay = isZeroGames
      ? 0
      : Number(
          Math.min(6.7, Math.max(4.6, 5.3 + (team.off - 76) * 0.045 + seededFloat(`${seed}_ypp`, -0.2, 0.25))).toFixed(1)
        );
    const firstDownsPerGame = isZeroGames
      ? 0
      : Number(
          Math.min(25.2, Math.max(16.4, 19.8 + (team.off - 76) * 0.18 + seededFloat(`${seed}_1d`, -0.8, 0.9))).toFixed(1)
        );
    const sacksAllowed = isZeroGames
      ? 0
      : Math.max(
          gp,
          tPlayers.filter((x) => x.player.pos === 'OL').reduce((s, x) => s + x.sacksAllowed, 0)
        );

    const passYpgAllowed = isZeroGames
      ? 0
      : Number(
          Math.min(268, Math.max(176, 224 - (team.def - 76) * 1.9 + seededFloat(`${seed}_pya`, -11, 11))).toFixed(1)
        );
    const rushYpgAllowed = isZeroGames
      ? 0
      : Number(
          Math.min(152, Math.max(84, 116 - (team.def - 76) * 1.25 + seededFloat(`${seed}_rya`, -8, 8))).toFixed(1)
        );
    const defYpgAllowed = isZeroGames ? 0 : Number((passYpgAllowed + rushYpgAllowed).toFixed(1));

    const defSacks = isZeroGames
      ? 0
      : Math.round(tPlayers.reduce((s, x) => s + x.sacks, 0) * 2) / 2;
    const defInts = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.defInt, 0);
    const forcedFumbles = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.ff, 0);
    const defFumbleRec = isZeroGames ? 0 : Math.max(2, Math.round(forcedFumbles * 0.58));
    const defTds = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.defTd, 0);

    const giveawaysInt = isZeroGames ? 0 : tPlayers.reduce((s, x) => s + x.passInt, 0);
    const giveawaysFum = isZeroGames
      ? 0
      : Math.max(1, Math.round(tPlayers.reduce((s, x) => s + x.fum, 0) * 0.6));
    const takeaways = defInts + defFumbleRec;
    const giveaways = giveawaysInt + giveawaysFum;
    const turnoverMargin = takeaways - giveaways;

    const penalties = isZeroGames ? 0 : Math.round(gp * seededFloat(`${seed}_pen`, 5.1, 7.6));
    const penaltyYpg = isZeroGames
      ? 0
      : Number(((penalties * seededFloat(`${seed}_penyd`, 7.8, 9.2)) / gp).toFixed(1));

    const thirdDownPct = isZeroGames
      ? 0
      : Number(
          Math.min(51.8, Math.max(33.4, 40.2 + (team.off - 76) * 0.38 + seededFloat(`${seed}_3d`, -2.1, 2.4))).toFixed(1)
        );
    const fourthDownPct = isZeroGames
      ? 0
      : Number(
          Math.min(72.5, Math.max(41.0, 53.5 + (team.off - 76) * 0.45 + seededFloat(`${seed}_4d`, -4.5, 4.5))).toFixed(1)
        );
    const redZoneTdPct = isZeroGames
      ? 0
      : Number(
          Math.min(71.4, Math.max(46.5, 57.5 + (team.off - 76) * 0.42 + seededFloat(`${seed}_rz`, -2.8, 3.1))).toFixed(1)
        );
    const goalToGoPct = isZeroGames
      ? 0
      : Number(
          Math.min(86.5, Math.max(61.0, 72.8 + (team.off - 76) * 0.36 + seededFloat(`${seed}_gtg`, -3.0, 3.0))).toFixed(1)
        );

    const topSeconds = isZeroGames
      ? 0
      : Math.round(1800 + (team.ovr - 76) * 7.5 + seededFloat(`${seed}_top`, -75, 75));
    const topMins = Math.floor(topSeconds / 60);
    const topRem = Math.abs(topSeconds % 60);
    const topFormatted = isZeroGames ? '0:00' : `${topMins}:${topRem < 10 ? `0${topRem}` : topRem}`;

    return {
      team,
      isUserTeam,
      gp,
      ptsPerGame,
      totalOffYds,
      offYpg,
      passYpg,
      rushYpg,
      ydsPerPlay,
      firstDownsPerGame,
      sacksAllowed,
      ptsAllowedPerGame,
      defYpgAllowed,
      passYpgAllowed,
      rushYpgAllowed,
      defSacks,
      defInts,
      forcedFumbles,
      defTds,
      turnoverMargin,
      takeaways,
      giveaways,
      penalties,
      penaltyYpg,
      thirdDownPct,
      fourthDownPct,
      redZoneTdPct,
      goalToGoPct,
      topFormatted,
      topSeconds,
      offRank: 1,
      defRank: 1,
      scoringRank: 1,
      ptsAllowedRank: 1,
      passOffRank: 1,
      rushOffRank: 1,
      sacksRank: 1,
      turnoverRank: 1,
      thirdDownRank: 1,
      redZoneRank: 1,
    };
  });

  const assignRank = (
    sorted: SynthesizedTeamSeasonStats[],
    setter: (item: SynthesizedTeamSeasonStats, rank: number) => void
  ) => {
    sorted.forEach((item, idx) => setter(item, idx + 1));
  };

  assignRank([...rawTeamStats].sort((a, b) => b.offYpg - a.offYpg), (x, r) => (x.offRank = r));
  assignRank([...rawTeamStats].sort((a, b) => a.defYpgAllowed - b.defYpgAllowed), (x, r) => (x.defRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.ptsPerGame - a.ptsPerGame), (x, r) => (x.scoringRank = r));
  assignRank([...rawTeamStats].sort((a, b) => a.ptsAllowedPerGame - b.ptsAllowedPerGame), (x, r) => (x.ptsAllowedRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.passYpg - a.passYpg), (x, r) => (x.passOffRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.rushYpg - a.rushYpg), (x, r) => (x.rushOffRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.defSacks - a.defSacks), (x, r) => (x.sacksRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.turnoverMargin - a.turnoverMargin), (x, r) => (x.turnoverRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.thirdDownPct - a.thirdDownPct), (x, r) => (x.thirdDownRank = r));
  assignRank([...rawTeamStats].sort((a, b) => b.redZoneTdPct - a.redZoneTdPct), (x, r) => (x.redZoneRank = r));

  return {
    allPlayers,
    teamStats: rawTeamStats,
  };
}
