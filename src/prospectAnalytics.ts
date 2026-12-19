import type { DraftProspect, LeagueState } from './types';

// ============================================================================
// DETERMINISTIC PROSPECT COMBINE, ATTRIBUTE & SCOUTING ANALYTICS ENGINE
// Zero save-JSON bloat: all physicals, 8 position-locked key attributes,
// 16 full attributes, Combine/Pro Day positional class ranks, intangibles,
// Staff vs. Consensus board rank, and chronological scouting logs are derived
// deterministically from prospect DNA + live scouting state.
// ============================================================================

export interface ProspectAttributeBar {
  key: string;
  label: string;
  value: number;
  grade: string;
  isKey: boolean;
}

export interface ProspectCombineMetric {
  id: 'forty' | 'bench' | 'threeCone' | 'vertical';
  label: string;
  displayValue: string;
  rawValue: number;
  posRank: number;
  posTotal: number;
  posRankLabel: string; // e.g. "2nd of 14 QB"
  percentile: number;
}

export interface ProspectIntangibleMetric {
  label: 'Determination' | 'Confidence' | 'Discipline' | 'Conditioning';
  value: number;
  tier: 'Elite' | 'High' | 'Solid' | 'Developing';
}

export interface ProspectScoutingLogEntry {
  stage: string;
  dateLabel: string;
  unlocked: boolean;
  summary: string;
}

export interface ProspectDossierAnalytics {
  heightDisplay: string;
  weightLbs: number;
  handSizeIn: string;
  armLengthIn: string;
  scoutingPct: number;
  isTapeScouted: boolean;
  isMriVerified: boolean;
  isClassicUnlocked: boolean;
  consensusRank: number;
  staffRank: number;
  staffRankDelta: number; // positive => your staff is HIGHER on him than consensus
  staffOvrDisplay: string;
  staffPotDisplay: string;
  keyAttributes: ProspectAttributeBar[]; // strictly 8 position-locked attributes
  allAttributes: ProspectAttributeBar[]; // 16 attributes total
  combineMetrics: ProspectCombineMetric[];
  rasScore: number;
  intangibles: ProspectIntangibleMetric[];
  checklist: {
    interviewDone: boolean;
    workoutDone: boolean;
    top30VisitDone: boolean;
  };
  scoutingLog: ProspectScoutingLogEntry[];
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

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function letterGrade(val: number): string {
  if (val >= 92) return 'A+';
  if (val >= 86) return 'A';
  if (val >= 80) return 'B+';
  if (val >= 74) return 'B';
  if (val >= 68) return 'C+';
  return 'C';
}

function normalizePosGroup(pos: string): string {
  if (['OT', 'OG', 'C', 'OL'].includes(pos)) return 'OL';
  if (['DL', 'DT'].includes(pos)) return 'DL';
  if (['DE', 'EDGE'].includes(pos)) return 'EDGE';
  if (['K', 'P'].includes(pos)) return 'ST';
  return pos;
}

const POSITION_KEY_8_LABELS: Record<string, [string, string][]> = {
  QB: [
    ['armStrength', 'Arm Strength'],
    ['shortAcc', 'Short Accuracy'],
    ['midAcc', 'Mid Accuracy'],
    ['deepAcc', 'Deep Accuracy'],
    ['pocketPres', 'Pocket Presence'],
    ['fieldVision', 'Field Vision'],
    ['mobility', 'Scramble Speed'],
    ['release', 'Release Quickness'],
  ],
  RB: [
    ['speed', 'Breakaway Speed'],
    ['accel', 'Burst / Accel'],
    ['vision', 'Ball Carrier Vision'],
    ['elusiveness', 'Elusiveness'],
    ['breakTackle', 'Break Tackle'],
    ['passCatch', 'Receiving Hands'],
    ['passPro', 'Pass Protection'],
    ['ballSecurity', 'Ball Security'],
  ],
  WR: [
    ['speed', 'Top-End Speed'],
    ['release', 'Press Release'],
    ['routeShort', 'Short Routes'],
    ['routeDeep', 'Deep Tracking'],
    ['catching', 'Catching'],
    ['cit', 'Catch in Traffic'],
    ['yac', 'YAC Elusiveness'],
    ['separation', 'Separation Burst'],
  ],
  TE: [
    ['catching', 'Receiving Hands'],
    ['cit', 'Contested Catch'],
    ['routeRun', 'Seam Route Running'],
    ['runBlock', 'In-Line Run Block'],
    ['passBlock', 'Pass Protection'],
    ['speed', 'Seam Speed'],
    ['strength', 'Point-of-Attack Str'],
    ['yac', 'After-Catch Power'],
  ],
  OL: [
    ['passBlock', 'Pass Block'],
    ['passFootwork', 'Kick-Slide Footwork'],
    ['runBlock', 'Run Block'],
    ['impactBlock', 'Impact / Pull Block'],
    ['anchor', 'Bull-Rush Anchor'],
    ['strength', 'Core Strength'],
    ['awareness', 'Stunt Recognition'],
    ['balance', 'Hand Placement'],
  ],
  DL: [
    ['powerMoves', 'Power / Bull Rush'],
    ['blockShed', 'Block Shedding'],
    ['strength', 'Point-of-Attack Str'],
    ['firstStep', 'First-Step Burst'],
    ['tackling', 'Run Tackling'],
    ['leverage', 'Pad Leverage'],
    ['pursuit', 'Interior Pursuit'],
    ['motor', 'Snap-to-Whistle Motor'],
  ],
  EDGE: [
    ['firstStep', 'Get-Off Burst'],
    ['finesse', 'Speed Rush / Bend'],
    ['powerMoves', 'Power / Bull Rush'],
    ['blockShed', 'Edge Setting'],
    ['tackling', 'Finish Tackling'],
    ['pursuit', 'Closing Speed'],
    ['handUsage', 'Hand Counters'],
    ['motor', 'Relentless Motor'],
  ],
  LB: [
    ['tackling', 'Open-Field Tackling'],
    ['playRec', 'Play Recognition'],
    ['blockShed', 'Block Shedding'],
    ['pursuit', 'Sideline Pursuit'],
    ['zoneCov', 'Zone Coverage'],
    ['hitPower', 'Hit Power'],
    ['blitz', 'Blitz Timing'],
    ['speed', 'Range / Speed'],
  ],
  CB: [
    ['manCov', 'Man Coverage'],
    ['zoneCov', 'Zone Coverage'],
    ['press', 'Press Jam'],
    ['speed', 'Recovery Speed'],
    ['ballSkills', 'Ball Skills'],
    ['hipFluidity', 'Hip Fluidity'],
    ['playRec', 'Route Recognition'],
    ['tackling', 'Run Support Tackle'],
  ],
  S: [
    ['zoneCov', 'Deep Zone Range'],
    ['manCov', 'Slot Coverage'],
    ['playRec', 'Field Diagnosis'],
    ['hitPower', 'Enforcer Hit Power'],
    ['tackling', 'Last-Line Tackling'],
    ['speed', 'Closing Speed'],
    ['ballSkills', 'Ball Hawking'],
    ['pursuit', 'Pursuit Angles'],
  ],
  ST: [
    ['kickPower', 'Leg Power'],
    ['kickAcc', 'Directional Accuracy'],
    ['hangTime', 'Hang Time / Loft'],
    ['clutch', 'Clutch Composure'],
    ['kickoff', 'Touchback Depth'],
    ['operation', 'Operation Speed'],
    ['weather', 'Wind/Weather Control'],
    ['consistency', 'Ball-Strike Consistency'],
  ],
};

const SECONDARY_8_LABELS: [string, string][] = [
  ['footballIq', 'Football IQ'],
  ['agility', 'Change of Direction'],
  ['jumping', 'Vertical Explosiveness'],
  ['stamina', '4th-Quarter Stamina'],
  ['durability', 'Frame Durability'],
  ['playmaking', 'Big-Game Playmaking'],
  ['coachability', 'Scheme Absorption'],
  ['clutch', '2-Minute Composure'],
];

export function computeRawCombineValues(pr: DraftProspect): {
  forty: number;
  bench: number;
  threeCone: number;
  vertical: number;
  rasScore: number;
} {
  const h = stableHash(`${pr.id}::${pr.name}`);
  const grp = normalizePosGroup(pr.pos);
  const benchBase =
    grp === 'OL' || grp === 'DL'
      ? 26
      : grp === 'EDGE' || grp === 'LB'
      ? 22
      : grp === 'TE' || grp === 'RB'
      ? 19
      : 14;
  const bench = benchBase + (h % 13);

  const vertBase = ['WR', 'CB', 'S', 'RB', 'TE'].includes(grp) ? 35 : grp === 'EDGE' || grp === 'LB' ? 33 : 28.5;
  const vertical = Number((vertBase + ((h >> 3) % 85) / 10).toFixed(1));

  const coneBase =
    grp === 'WR' || grp === 'CB' || grp === 'RB'
      ? 6.72
      : grp === 'S' || grp === 'QB' || grp === 'LB' || grp === 'EDGE'
      ? 6.94
      : grp === 'TE'
      ? 7.05
      : 7.42;
  const threeCone = Number(
    clamp(coneBase + ((h >> 6) % 48) * 0.01 - (pr.ovr - 74) * 0.008, 6.48, 8.15).toFixed(2)
  );

  const forty = Number((pr.fortyYardDash || 4.55).toFixed(2));
  const rasScore = Number(
    clamp(
      6.4 + (pr.ovr - 65) * 0.09 + (4.75 - forty) * 1.9 + ((h % 7) - 3) * 0.12,
      5.8,
      9.99
    ).toFixed(2)
  );
  return { forty, bench, threeCone, vertical, rasScore };
}

export function computeStaffBoardRank(
  pr: DraftProspect,
  allProspects: DraftProspect[],
  state: LeagueState
): number {
  const visitedIds = state.top30VisitedProspectIds || {};
  const scoreProspect = (p: DraftProspect): number => {
    const h = stableHash(`${p.id}::staff_eval`);
    const fitBoost = (p.schemeFitBonusPct || 0) * 0.6;
    const bloodlineBoost = p.isBloodRelativeLegacy ? 1.8 : 0;
    const targetBoost = p.ownerTargetedProspect ? 2.5 : 0;
    const visitBoost = visitedIds[p.id] ? 1.2 : 0;
    const scoutBias = ((h % 9) - 4) * 0.55;
    return p.ovr * 1.15 + p.pot * 0.45 + fitBoost + bloodlineBoost + targetBoost + visitBoost + scoutBias - p.rank * 0.12;
  };
  const ranked = [...allProspects].sort((a, b) => scoreProspect(b) - scoreProspect(a));
  const idx = ranked.findIndex((x) => x.id === pr.id);
  return idx >= 0 ? idx + 1 : pr.rank;
}

export function buildProspectDossierAnalytics(
  pr: DraftProspect,
  allProspects: DraftProspect[],
  state: LeagueState
): ProspectDossierAnalytics {
  const h = stableHash(`${pr.id}::${pr.name}`);
  const grp = normalizePosGroup(pr.pos);

  // Height & Weight by position group
  const physMap: Record<string, { hMin: number; hSpan: number; wMin: number; wSpan: number }> = {
    QB: { hMin: 73, hSpan: 5, wMin: 205, wSpan: 32 },
    RB: { hMin: 69, hSpan: 5, wMin: 196, wSpan: 34 },
    WR: { hMin: 70, hSpan: 7, wMin: 182, wSpan: 38 },
    TE: { hMin: 75, hSpan: 4, wMin: 242, wSpan: 24 },
    OL: { hMin: 76, hSpan: 5, wMin: 302, wSpan: 34 },
    DL: { hMin: 74, hSpan: 5, wMin: 292, wSpan: 42 },
    EDGE: { hMin: 74, hSpan: 5, wMin: 246, wSpan: 28 },
    LB: { hMin: 72, hSpan: 4, wMin: 228, wSpan: 24 },
    CB: { hMin: 70, hSpan: 5, wMin: 184, wSpan: 24 },
    S: { hMin: 71, hSpan: 4, wMin: 198, wSpan: 22 },
    ST: { hMin: 71, hSpan: 5, wMin: 190, wSpan: 28 },
  };
  const phys = physMap[grp] || physMap.WR;
  const inches = phys.hMin + (h % phys.hSpan);
  const feet = Math.floor(inches / 12);
  const remIn = inches % 12;
  const heightDisplay = `${feet}'${remIn}"`;
  const weightLbs = phys.wMin + ((h >> 4) % phys.wSpan);
  const handSizeIn = `${(9.0 + ((h >> 7) % 16) * 0.125).toFixed(2)}"`;
  const armLengthIn = `${(30.5 + ((h >> 10) % 28) * 0.125).toFixed(2)}"`;

  const visitedIds = state.top30VisitedProspectIds || {};
  const tapeScoutedIds = state.offseasonTapeScoutedIds || {};
  const isMriVerified = Boolean(visitedIds[pr.id] || pr.isFullyScouted);
  const isTapeScouted = Boolean(tapeScoutedIds[pr.id]);
  const isClassicUnlocked =
    ((state.practiceFacility?.shrineBowlRevealedCount || 0) > 0 || (state.practiceFacility?.tier || 1) >= 3) &&
    pr.age >= 22;

  const scoutingPct = isMriVerified
    ? 100
    : isTapeScouted
    ? 75
    : isClassicUnlocked
    ? 60
    : 35;

  // 8 Position-locked Key Attributes + 8 Secondary Attributes
  const keyDefs = POSITION_KEY_8_LABELS[grp] || POSITION_KEY_8_LABELS.WR;
  const base = clamp(pr.ovr, 58, 95);
  const keyAttributes: ProspectAttributeBar[] = keyDefs.map(([key, label], idx) => {
    const jitter = (((h >> (idx % 12)) + idx * 19) % 13) - 6;
    const speedBonus = key === 'speed' || key === 'firstStep' ? Math.round((4.62 - pr.fortyYardDash) * 14) : 0;
    const iqBonus = key === 'fieldVision' || key === 'playRec' || key === 'awareness' ? Math.round((pr.footballIq - 80) * 0.35) : 0;
    const val = clamp(Math.round(base + 2 + jitter + speedBonus + iqBonus), 55, 99);
    return { key, label, value: val, grade: letterGrade(val), isKey: true };
  });

  const secondaryAttributes: ProspectAttributeBar[] = SECONDARY_8_LABELS.map(([key, label], idx) => {
    const jitter = (((h >> ((idx + 5) % 12)) + idx * 23) % 13) - 6;
    const val =
      key === 'footballIq'
        ? clamp(pr.footballIq, 55, 99)
        : clamp(Math.round(base - 1 + jitter), 55, 99);
    return { key, label, value: val, grade: letterGrade(val), isKey: false };
  });

  // Combine & Pro Day Measurables with LIVE Positional Class Ranks
  const myCombine = computeRawCombineValues(pr);
  const posPeers = allProspects.filter((p) => normalizePosGroup(p.pos) === grp);
  const peerList = posPeers.length > 0 ? posPeers : [pr];
  const peerCombines = peerList.map((p) => ({ id: p.id, ...computeRawCombineValues(p) }));
  const posTotal = peerCombines.length;

  const rankLowerBetter = (id: string, field: 'forty' | 'threeCone') => {
    const sorted = [...peerCombines].sort((a, b) => a[field] - b[field] || a.id.localeCompare(b.id));
    return Math.max(1, sorted.findIndex((x) => x.id === id) + 1);
  };
  const rankHigherBetter = (id: string, field: 'bench' | 'vertical') => {
    const sorted = [...peerCombines].sort((a, b) => b[field] - a[field] || a.id.localeCompare(b.id));
    return Math.max(1, sorted.findIndex((x) => x.id === id) + 1);
  };

  const fortyRank = rankLowerBetter(pr.id, 'forty');
  const benchRank = rankHigherBetter(pr.id, 'bench');
  const coneRank = rankLowerBetter(pr.id, 'threeCone');
  const vertRank = rankHigherBetter(pr.id, 'vertical');

  const posTag = pr.pos;
  const pctFromRank = (r: number) =>
    posTotal <= 1 ? 99 : clamp(Math.round(((posTotal - r) / (posTotal - 1)) * 99), 1, 99);

  const combineMetrics: ProspectCombineMetric[] = [
    {
      id: 'forty',
      label: '40-Yd Dash',
      displayValue: `${myCombine.forty.toFixed(2)}s`,
      rawValue: myCombine.forty,
      posRank: fortyRank,
      posTotal,
      posRankLabel: `${ordinal(fortyRank)} of ${posTotal} ${posTag}`,
      percentile: pctFromRank(fortyRank),
    },
    {
      id: 'bench',
      label: 'Bench (225 lb)',
      displayValue: `${myCombine.bench} reps`,
      rawValue: myCombine.bench,
      posRank: benchRank,
      posTotal,
      posRankLabel: `${ordinal(benchRank)} of ${posTotal} ${posTag}`,
      percentile: pctFromRank(benchRank),
    },
    {
      id: 'threeCone',
      label: '3-Cone Drill',
      displayValue: `${myCombine.threeCone.toFixed(2)}s`,
      rawValue: myCombine.threeCone,
      posRank: coneRank,
      posTotal,
      posRankLabel: `${ordinal(coneRank)} of ${posTotal} ${posTag}`,
      percentile: pctFromRank(coneRank),
    },
    {
      id: 'vertical',
      label: 'Vertical Jump',
      displayValue: `${myCombine.vertical.toFixed(1)}"`,
      rawValue: myCombine.vertical,
      posRank: vertRank,
      posTotal,
      posRankLabel: `${ordinal(vertRank)} of ${posTotal} ${posTag}`,
      percentile: pctFromRank(vertRank),
    },
  ];

  // Intangibles
  const makeIntangible = (
    label: ProspectIntangibleMetric['label'],
    shift: number,
    bonus = 0
  ): ProspectIntangibleMetric => {
    const val = clamp(68 + (((h >> shift) + bonus) % 30), 60, 99);
    const tier: ProspectIntangibleMetric['tier'] =
      val >= 90 ? 'Elite' : val >= 82 ? 'High' : val >= 74 ? 'Solid' : 'Developing';
    return { label, value: val, tier };
  };
  const intangibles: ProspectIntangibleMetric[] = [
    makeIntangible('Determination', 2, pr.isBloodRelativeLegacy ? 7 : 0),
    makeIntangible('Confidence', 5, pr.ovr >= 78 ? 5 : 0),
    makeIntangible('Discipline', 8, Math.round((pr.footballIq - 75) * 0.25)),
    makeIntangible('Conditioning', 11, pr.medicalGrade.includes('A') ? 6 : 0),
  ];

  // Staff Rank vs League Consensus Rank
  const consensusRank = pr.rank;
  const staffRank = computeStaffBoardRank(pr, allProspects, state);
  const staffRankDelta = consensusRank - staffRank; // +5 means Staff ranks him 5 spots HIGHER than consensus

  const staffOvrDisplay =
    scoutingPct >= 75
      ? `${pr.ovr}`
      : `${Math.max(58, pr.ovr - 3)}–${Math.min(95, pr.ovr + 3)}`;
  const staffPotDisplay =
    scoutingPct >= 100
      ? `${pr.pot}`
      : scoutingPct >= 60
      ? `${Math.max(pr.ovr, pr.pot - 3)}–${Math.min(99, pr.pot + 3)}`
      : `${Math.max(pr.ovr, pr.pot - 6)}–${Math.min(99, pr.pot + 6)}`;

  const topMetric = [...combineMetrics].sort((a, b) => a.posRank - b.posRank)[0];
  const topAttr = [...keyAttributes].sort((a, b) => b.value - a.value)[0];

  const scoutingLog: ProspectScoutingLogEntry[] = [
    {
      stage: 'Fall College Tape',
      dateLabel: 'Nov · Area Scout',
      unlocked: true,
      summary: `Initial ${pr.college} film shows ${pr.archetype} traits led by ${topAttr.label} (${topAttr.grade}). Projected Round ${pr.projectedRound}.`,
    },
    {
      stage: 'Senior Gridiron Classic',
      dateLabel: 'Jan · Mobile, AL',
      unlocked: isClassicUnlocked || isTapeScouted || isMriVerified,
      summary:
        isClassicUnlocked || isTapeScouted || isMriVerified
          ? `Stood out in 1-on-1 drills; coaching staff noted ${pr.footballIq} Football IQ and clean scheme processing.`
          : `Unlock full All-Star practice notes via Tape Scouting or Tier 3 Practice HQ.`,
    },
    {
      stage: 'Indianapolis Scouting Combine',
      dateLabel: 'Feb · Lucas Oil',
      unlocked: true,
      summary: `Measured ${heightDisplay}, ${weightLbs} lbs (RAS ${myCombine.rasScore}). Headlined by ${topMetric.label} (${topMetric.displayValue} — ${topMetric.posRankLabel}).`,
    },
    {
      stage: 'Campus Pro Day & Film Room',
      dateLabel: 'Mar · Pro Day',
      unlocked: isTapeScouted || isMriVerified,
      summary:
        isTapeScouted || isMriVerified
          ? `Deep tape breakdown confirmed ${pr.ovr} true OVR floor and ${staffRankDelta >= 2 ? `undervalued by league consensus (+${staffRankDelta} on our board)` : staffRankDelta <= -2 ? `slight consensus hype (${staffRankDelta} on our board)` : 'right in line with consensus'}.`
          : `Assign 10 Scouting Hours (Scout Tape) to verify true OVR & positional technique notes.`,
    },
    {
      stage: 'Top-30 Private Visit & MRI',
      dateLabel: 'Apr · Team HQ',
      unlocked: isMriVerified,
      summary: isMriVerified
        ? `Private boardroom interview & MRI cleared: Medical Grade ${pr.medicalGrade}. True ceiling locked at ${pr.pot} POT.`
        : `Invite for a Top-30 Visit to unmask true POT ceiling & full orthopedic MRI medical grade.`,
    },
  ];

  return {
    heightDisplay,
    weightLbs,
    handSizeIn,
    armLengthIn,
    scoutingPct,
    isTapeScouted,
    isMriVerified,
    isClassicUnlocked,
    consensusRank,
    staffRank,
    staffRankDelta,
    staffOvrDisplay,
    staffPotDisplay,
    keyAttributes,
    allAttributes: [...keyAttributes, ...secondaryAttributes],
    combineMetrics,
    rasScore: myCombine.rasScore,
    intangibles,
    checklist: {
      interviewDone: isTapeScouted || isMriVerified,
      workoutDone: isClassicUnlocked || isTapeScouted || isMriVerified,
      top30VisitDone: isMriVerified,
    },
    scoutingLog,
  };
}
