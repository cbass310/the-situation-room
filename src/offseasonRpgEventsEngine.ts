// ============================================================================
// OFFSEASON RPG & EVENT DEPTH ENGINE (v7.1.4 — PASS 2)
// ----------------------------------------------------------------------------
// Pure, deterministic, zero-save-bloat helpers for:
//   1. Stage 3 Combine Media Buzz (Risers, Fallers, Bust Alerts) & Head Scout "My Guys"
//   2. Stage 5 3-Way War Room Recommendations (Head Scout BPA, GM Need, HC Scheme Fit)
//      + real bounded RPG alignment/chemistry consequences (0-100)
//   3. Stage 6 2-Week Training Camp Schedule simulation + ephemeral Final Camp Report
// ============================================================================

import { DraftProspect, LeagueState, Player } from './types';
import {
  buildDepthChart,
  computeUserTeamRatings,
  getLivingWorldMediaDirectory,
  getPlayerPlaystyleArchetype,
  reconcileMasterFranchiseLedger,
} from './engine';

export type CampWeekFocusId = 'HEAVY_PADS' | 'SCHEME_INSTALL' | 'WALKTHROUGH_RECOVERY';

export interface CombineMediaBuzzItem {
  id: string;
  category: 'RISER' | 'FALLER' | 'BUST_ALERT';
  mediaVoiceName: string;
  outletName: string;
  prospectId: string;
  prospectName: string;
  prospectPos: string;
  projectedRound: number;
  headline: string;
  take: string;
  metricBadge: string;
}

export interface HeadScoutMyGuyItem {
  prospectId: string;
  prospectName: string;
  prospectPos: string;
  projectedRound: number;
  ovr: number;
  pot: number;
  college: string;
  convictionLabel: string;
  scoutQuote: string;
}

export interface CombineIntelligenceBundle {
  headScoutName: string;
  headScoutRole: string;
  mediaBuzz: CombineMediaBuzzItem[];
  myGuys: HeadScoutMyGuyItem[];
  myGuyIds: Set<string>;
}

export type WarRoomVoiceId = 'HEAD_SCOUT' | 'GM' | 'HEAD_COACH';

export interface DraftWarRoomRecommendation {
  voiceId: WarRoomVoiceId;
  voiceRoleLabel: string;
  staffName: string;
  philosophyTag: string;
  prospect: DraftProspect;
  pitch: string;
  alignmentRewardLabel: string;
}

export interface DraftWarRoomRpgOutcome {
  alignedVoiceId: WarRoomVoiceId | 'OWNER_OVERRIDE';
  headline: string;
  summary: string;
  deltas: {
    hcAlignmentDelta: number;
    gmTrustDelta: number;
    scoutTrustDelta: number;
    chemistryDelta: number;
    moraleMediaDelta: number;
  };
}

export interface TrainingCampReportPlayerItem {
  playerId: string;
  name: string;
  pos: string;
  age: number;
  ovrBefore: number;
  ovrAfter: number;
  deltaOvr: number;
  note: string;
}

export interface TrainingCampInjuryItem {
  playerId: string;
  name: string;
  pos: string;
  age: number;
  statusLabel: string;
  injuryNote: string;
}

export interface TrainingCampFinalReport {
  seasonYear: number;
  week1Focus: CampWeekFocusId;
  week2Focus: CampWeekFocusId;
  week1Label: string;
  week2Label: string;
  schemeFitGainPct: number;
  chemistryDelta: number;
  moraleDelta: number;
  standouts: TrainingCampReportPlayerItem[];
  regressingVets: TrainingCampReportPlayerItem[];
  naggingInjuries: TrainingCampInjuryItem[];
  hcName: string;
  hcPreseasonOutlook: string;
}

export const CAMP_WEEK_FOCUS_OPTIONS: readonly {
  id: CampWeekFocusId;
  title: string;
  shortLabel: string;
  badge: string;
  description: string;
  injuryRiskLabel: string;
  tone: 'amber' | 'cyan' | 'emerald';
}[] = [
  {
    id: 'HEAVY_PADS',
    title: 'Heavy Pads & Trench Intensity',
    shortLabel: 'Heavy Pads',
    badge: '+1 to +3 Young OVR · High Risk',
    description:
      'Full-contact Oklahoma drills & live red-zone reps. Accelerates OVR/XP growth for players age ≤ 25, but elevates nagging injury risk.',
    injuryRiskLabel: 'Elevated Injury Risk',
    tone: 'amber',
  },
  {
    id: 'SCHEME_INSTALL',
    title: 'Scheme Install & Timing',
    shortLabel: 'Scheme Install',
    badge: '+4–8% Scheme Fit · Low Risk',
    description:
      '7-on-7 installs, blitz pickups & cadence mastery. Sharpens Team Scheme Fit and Locker Room Chemistry with low injury exposure.',
    injuryRiskLabel: 'Low Injury Risk',
    tone: 'cyan',
  },
  {
    id: 'WALKTHROUGH_RECOVERY',
    title: 'Walkthrough & Recovery',
    shortLabel: 'Walkthrough',
    badge: '0 Injuries · +4–6 Morale',
    description:
      'Shell walkthroughs, cryo recovery & veteran maintenance days. Guarantees zero camp tweaks and lifts Team Morale with light XP polish.',
    injuryRiskLabel: 'Zero Injury Risk',
    tone: 'emerald',
  },
] as const;

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clampVal(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

// ============================================================================
// 1. STAGE 3 COMBINE INTELLIGENCE: MEDIA BUZZ & HEAD SCOUT "MY GUYS"
// ============================================================================
export function buildCombineIntelligenceBundle(
  state: LeagueState,
  prospects: DraftProspect[]
): CombineIntelligenceBundle {
  const scoutStaff =
    state.staff.find((s) => /scout|personnel/i.test(s.role) || /scout|personnel/i.test(String(s.id))) ||
    state.staff.find((s) => s.id === 'gm') ||
    state.staff[0];
  const headScoutName = scoutStaff?.name || 'Director of College Scouting';
  const headScoutRole = scoutStaff?.role || 'Head Scout';

  if (!prospects || prospects.length === 0) {
    return {
      headScoutName,
      headScoutRole,
      mediaBuzz: [],
      myGuys: [],
      myGuyIds: new Set<string>(),
    };
  }

  // Pull live league media voices from the active Press Corps directory
  const liveMediaDir = getLivingWorldMediaDirectory(state);
  const pressVoices =
    liveMediaDir.length > 0
      ? liveMediaDir.map((j) => ({
          name: j.name,
          outlet: j.outletName || 'NFU Network',
        }))
      : [
          { name: 'Brent Halstead', outlet: 'Titan Falcon Sunday Night' },
          { name: 'Marcus Vance', outlet: 'Gridiron Insider' },
          { name: 'Elena Brooks', outlet: 'NFU Draft Wire' },
          { name: 'Dante Morales', outlet: 'Pro Football Pulse' },
          { name: 'Tessa Holloway', outlet: 'Sunday Chalkboard' },
          { name: 'Rachel Kim', outlet: 'Cap & Draft Weekly' },
        ];

  const seedBase = `${state.universeSeed || 2026}-${state.seasonYear || 2026}`;
  const usedBuzzIds = new Set<string>();
  const mediaBuzz: CombineMediaBuzzItem[] = [];

  // A) 2 Combine Risers: fastest 40-yard dash / high-RAS risers
  const risers = [...prospects]
    .sort((a, b) => a.fortyYardDash - b.fortyYardDash || b.pot - a.pot)
    .filter((p) => p.projectedRound <= 4);
  for (let i = 0; i < Math.min(2, risers.length); i++) {
    const pr = risers[i];
    if (usedBuzzIds.has(pr.id)) continue;
    usedBuzzIds.add(pr.id);
    const voice = pressVoices[i % pressVoices.length];
    const ras = Math.min(9.99, Math.max(8.6, Number((9.9 - Math.max(0, pr.fortyYardDash - 4.35) * 1.6).toFixed(2))));
    mediaBuzz.push({
      id: `buzz_riser_${pr.id}`,
      category: 'RISER',
      mediaVoiceName: voice.name,
      outletName: voice.outlet,
      prospectId: pr.id,
      prospectName: pr.name,
      prospectPos: pr.pos,
      projectedRound: pr.projectedRound,
      headline: `${pr.pos} ${pr.name} torches Indy turf with ${pr.fortyYardDash.toFixed(2)}s 40-yard blaze`,
      take: `Scouts dropped their stopwatches after ${pr.name} (${pr.college}) posted a ${ras.toFixed(2)} RAS workout — multiple top-20 rooms moved him up half a round.`,
      metricBadge: `${pr.fortyYardDash.toFixed(2)}s 40 · RAS ${ras.toFixed(1)}`,
    });
  }

  // B) 2 Fallers: prospects slipping in interviews / agility drills
  const fallerCandidates = [...prospects]
    .filter((p) => !usedBuzzIds.has(p.id) && p.projectedRound <= 3)
    .sort((a, b) => b.fortyYardDash - a.fortyYardDash || a.ovr - b.ovr);
  for (let i = 0; i < Math.min(2, fallerCandidates.length); i++) {
    const pr = fallerCandidates[i];
    usedBuzzIds.add(pr.id);
    const voice = pressVoices[(i + 2) % pressVoices.length];
    mediaBuzz.push({
      id: `buzz_faller_${pr.id}`,
      category: 'FALLER',
      mediaVoiceName: voice.name,
      outletName: voice.outlet,
      prospectId: pr.id,
      prospectName: pr.name,
      prospectPos: pr.pos,
      projectedRound: pr.projectedRound,
      headline: `Whiteboard interviews cool Round ${pr.projectedRound} buzz on ${pr.pos} ${pr.name}`,
      take: `Several coordinators came away lukewarm on ${pr.name}'s (${pr.college}) blitz-recognition session and ${pr.fortyYardDash.toFixed(2)}s timing — could slide into Day 2 value.`,
      metricBadge: `Stock Slip · Proj Rd ${pr.projectedRound}`,
    });
  }

  // C) 2 High-Risk Bust Alerts: high-profile names with medical flags or raw gap (pot - ovr)
  const bustCandidates = [...prospects]
    .filter((p) => !usedBuzzIds.has(p.id) && p.projectedRound <= 3)
    .sort((a, b) => {
      const aMedRisk = a.medicalGrade.includes('C') || a.medicalGrade.includes('D') ? 20 : 0;
      const bMedRisk = b.medicalGrade.includes('C') || b.medicalGrade.includes('D') ? 20 : 0;
      const aGap = Math.max(0, a.pot - a.ovr) + aMedRisk;
      const bGap = Math.max(0, b.pot - b.ovr) + bMedRisk;
      return bGap - aGap || a.rank - b.rank;
    });
  for (let i = 0; i < Math.min(2, bustCandidates.length); i++) {
    const pr = bustCandidates[i];
    usedBuzzIds.add(pr.id);
    const voice = pressVoices[(i + 4) % pressVoices.length];
    const hasMedFlag = pr.medicalGrade.includes('C') || pr.medicalGrade.includes('D');
    mediaBuzz.push({
      id: `buzz_bust_${pr.id}`,
      category: 'BUST_ALERT',
      mediaVoiceName: voice.name,
      outletName: voice.outlet,
      prospectId: pr.id,
      prospectName: pr.name,
      prospectPos: pr.pos,
      projectedRound: pr.projectedRound,
      headline: `High-Risk Bust Alert: Boom-or-bust tape on ${pr.pos} ${pr.name}`,
      take: hasMedFlag
        ? `Medical re-checks (${pr.medicalGrade}) and uneven college consistency have two GMs taking ${pr.name} off their Round ${pr.projectedRound} board unless the MRI clears.`
        : `Huge traits ceiling (${pr.pot} POT) masks raw footwork right now — without patient coaching, ${pr.name} carries classic top-50 bust volatility.`,
      metricBadge: hasMedFlag ? `Medical ${pr.medicalGrade}` : `Raw Floor Risk`,
    });
  }

  // D) Head Scout's "My Guys" Shortlist (4 high-conviction targets across Rds 1-4)
  const myGuysPool = [...prospects]
    .filter((p) => p.projectedRound <= 4 && !p.medicalGrade.includes('D'))
    .sort((a, b) => {
      const scoreA = a.pot * 1.15 + a.ovr * 0.65 + (hashStr(`${seedBase}::myguy::${a.id}`) % 9);
      const scoreB = b.pot * 1.15 + b.ovr * 0.65 + (hashStr(`${seedBase}::myguy::${b.id}`) % 9);
      return scoreB - scoreA;
    });

  const myGuys: HeadScoutMyGuyItem[] = [];
  const usedPos = new Set<string>();
  const myGuyIds = new Set<string>();
  const quoteTemplates = [
    (pr: DraftProspect) =>
      `"Pound the table for ${pr.name} — best ${pr.pos} tape out of ${pr.college} in three cycles and an instant culture setter."`,
    (pr: DraftProspect) =>
      `"Consensus is sleeping on ${pr.name}'s ${pr.pot} POT ceiling. If he's sitting there in Round ${pr.projectedRound}, turn the card in immediately."`,
    (pr: DraftProspect) =>
      `"Film room grinder with pro-ready traits (${pr.fortyYardDash.toFixed(2)}s 40). ${pr.name} outplays his draft slot by Year 2."`,
    (pr: DraftProspect) =>
      `"My #1 conviction sleeper at ${pr.pos}. ${pr.name} checked every single box in Indy workouts and private chalk-talk."`,
  ];

  for (const pr of myGuysPool) {
    if (myGuys.length >= 4) break;
    if (usedPos.has(pr.pos) && myGuys.length < 3) continue;
    usedPos.add(pr.pos);
    myGuyIds.add(pr.id);
    const idx = myGuys.length;
    myGuys.push({
      prospectId: pr.id,
      prospectName: pr.name,
      prospectPos: pr.pos,
      projectedRound: pr.projectedRound,
      ovr: pr.ovr,
      pot: pr.pot,
      college: pr.almaMaterCollege || pr.college,
      convictionLabel: idx === 0 ? 'TABLE-POUNDER #1' : idx === 1 ? 'HIGH CONVICTION' : 'SCOUT SLEEPER',
      scoutQuote: quoteTemplates[idx % quoteTemplates.length](pr),
    });
  }

  return {
    headScoutName,
    headScoutRole,
    mediaBuzz,
    myGuys,
    myGuyIds,
  };
}

// ============================================================================
// 2. STAGE 5: 3-WAY WAR ROOM RECOMMENDATIONS & RPG CHEMISTRY CONSEQUENCES
// ============================================================================
function matchesNeedBucket(prospectPos: string, needLabel: string): boolean {
  const p = prospectPos.toUpperCase();
  const n = needLabel.toUpperCase();
  if (p === n) return true;
  if (n === 'OL' && ['OL', 'OT', 'OG', 'C', 'LT', 'RT', 'LG', 'RG'].includes(p)) return true;
  if (n === 'DL' && ['DL', 'DT', 'DE', 'EDGE', 'NT'].includes(p)) return true;
  if (n === 'DB' && ['DB', 'CB', 'S', 'FS', 'SS'].includes(p)) return true;
  if (n === 'ST' && ['K', 'P'].includes(p)) return true;
  return false;
}

export function buildDraftWarRoomRecommendations(
  state: LeagueState,
  availableProspects: DraftProspect[],
  positionalNeeds: { label: string; status: 'NEED' | 'THIN' | 'SET'; count: number; ideal: number }[],
  myGuyIds?: Set<string>
): DraftWarRoomRecommendation[] {
  if (!availableProspects || availableProspects.length === 0) return [];

  const scoutStaff =
    state.staff.find((s) => /scout|personnel/i.test(s.role) || /scout|personnel/i.test(String(s.id))) ||
    state.staff.find((s) => s.id === 'gm') ||
    state.staff[0];
  const gmStaff = state.staff.find((s) => s.id === 'gm') || state.staff[0];
  const hcStaff = state.staff.find((s) => s.id === 'hc') || state.staff[0];

  const topBoard = [...availableProspects].slice(0, 60);
  const pickedIds = new Set<string>();

  // Voice 1 — Head Scout: Highest-Upside BPA (prefers Scout "My Guys" if within top tier)
  const bpaRanked = [...topBoard].sort((a, b) => {
    const aBonus = myGuyIds?.has(a.id) ? 3.5 : 0;
    const bBonus = myGuyIds?.has(b.id) ? 3.5 : 0;
    const scoreA = a.pot * 0.62 + a.ovr * 0.38 + aBonus;
    const scoreB = b.pot * 0.62 + b.ovr * 0.38 + bBonus;
    return scoreB - scoreA || a.rank - b.rank;
  });
  const scoutPick = bpaRanked[0];
  pickedIds.add(scoutPick.id);

  // Voice 2 — GM: Best Positional Need / Value Fit
  const urgentNeeds = positionalNeeds
    .filter((n) => n.status === 'NEED' || n.status === 'THIN')
    .sort((a, b) => (a.status === 'NEED' ? -1 : 1) - (b.status === 'NEED' ? -1 : 1));
  const gmCandidates = [...topBoard]
    .filter((p) => !pickedIds.has(p.id))
    .sort((a, b) => {
      const aNeed = urgentNeeds.some((n) => n.status === 'NEED' && matchesNeedBucket(a.pos, n.label))
        ? 14
        : urgentNeeds.some((n) => matchesNeedBucket(a.pos, n.label))
        ? 7
        : 0;
      const bNeed = urgentNeeds.some((n) => n.status === 'NEED' && matchesNeedBucket(b.pos, n.label))
        ? 14
        : urgentNeeds.some((n) => matchesNeedBucket(b.pos, n.label))
        ? 7
        : 0;
      const scoreA = a.ovr * 0.55 + a.pot * 0.45 + aNeed;
      const scoreB = b.ovr * 0.55 + b.pot * 0.45 + bNeed;
      return scoreB - scoreA || a.rank - b.rank;
    });
  const gmPick = gmCandidates[0] || bpaRanked[1] || scoutPick;
  pickedIds.add(gmPick.id);
  const gmMatchedNeed =
    urgentNeeds.find((n) => matchesNeedBucket(gmPick.pos, n.label))?.label || gmPick.pos;

  // Voice 3 — Head Coach: Win-Now Pro-Ready Scheme Fit
  const offScheme = state.gamePlan?.offensivePlan || 'Balanced Pro-Style';
  const defScheme = state.gamePlan?.defensivePlan || '4-3 Multiple';
  const hcCandidates = [...topBoard]
    .filter((p) => !pickedIds.has(p.id))
    .sort((a, b) => {
      const scoreA = a.ovr * 0.8 + a.pot * 0.2 - Math.abs(a.age - 22) * 0.4;
      const scoreB = b.ovr * 0.8 + b.pot * 0.2 - Math.abs(b.age - 22) * 0.4;
      return scoreB - scoreA || a.rank - b.rank;
    });
  const hcPick = hcCandidates[0] || gmPick;
  const hcIsOffense = ['QB', 'RB', 'WR', 'TE', 'OL', 'OT', 'OG', 'C'].includes(hcPick.pos);
  const hcSchemeLabel = hcIsOffense ? offScheme : defScheme;
  const hcArch = hcPick.archetype || getPlayerPlaystyleArchetype(hcPick);

  return [
    {
      voiceId: 'HEAD_SCOUT',
      voiceRoleLabel: 'Head Scout · BPA',
      staffName: scoutStaff?.name || 'Head Scout',
      philosophyTag: myGuyIds?.has(scoutPick.id) ? 'SCOUT TARGET · BPA' : 'BEST PLAYER AVAILABLE',
      prospect: scoutPick,
      pitch: `Don't overthink the board — ${scoutPick.name} (${scoutPick.pot} POT) has the highest ceiling left and grades out as a cornerstone ${scoutPick.pos}.`,
      alignmentRewardLabel: '+5 Scout Trust · +3 Chemistry',
    },
    {
      voiceId: 'GM',
      voiceRoleLabel: 'General Manager · Need',
      staffName: gmStaff?.name || 'General Manager',
      philosophyTag: `NEED FIT · ${gmMatchedNeed}`,
      prospect: gmPick,
      pitch: `Our ${gmMatchedNeed} room is thin heading into camp — ${gmPick.name} solves a real roster hole on a cost-controlled 4-year rookie deal.`,
      alignmentRewardLabel: '+5 GM Trust · -2 HC Friction',
    },
    {
      voiceId: 'HEAD_COACH',
      voiceRoleLabel: 'Head Coach · Win-Now',
      staffName: hcStaff?.name || 'Head Coach',
      philosophyTag: `SCHEME FIT · ${hcSchemeLabel}`,
      prospect: hcPick,
      pitch: `Give me ${hcPick.name} (${hcPick.ovr} OVR ${hcArch}) right now — he starts Week 1 in our ${hcSchemeLabel} system with zero redshirt year.`,
      alignmentRewardLabel: '+5 HC Alignment · +2 Chem · -2 GM Friction',
    },
  ];
}

export function applyDraftWarRoomRpgConsequence(
  state: LeagueState,
  draftedProspect: DraftProspect,
  recommendations: DraftWarRoomRecommendation[]
): { nextState: LeagueState; outcome: DraftWarRoomRpgOutcome } {
  if (!recommendations || recommendations.length === 0) {
    return {
      nextState: state,
      outcome: {
        alignedVoiceId: 'OWNER_OVERRIDE',
        headline: `Drafted ${draftedProspect.pos} ${draftedProspect.name}`,
        summary: 'Selection committed to roster & 6-Book Master Ledger.',
        deltas: {
          hcAlignmentDelta: 0,
          gmTrustDelta: 0,
          scoutTrustDelta: 0,
          chemistryDelta: 0,
          moraleMediaDelta: 0,
        },
      },
    };
  }

  const matchedRec = recommendations.find((r) => r.prospect.id === draftedProspect.id) || null;
  let hcDelta = 0;
  let gmDelta = 0;
  let scoutDelta = 0;
  let chemDelta = 0;
  let moraleMediaDelta = 0;
  let alignedVoiceId: WarRoomVoiceId | 'OWNER_OVERRIDE' = 'OWNER_OVERRIDE';
  let headline = '';
  let summary = '';

  if (matchedRec?.voiceId === 'HEAD_SCOUT') {
    alignedVoiceId = 'HEAD_SCOUT';
    scoutDelta = 5;
    chemDelta = 3;
    gmDelta = -2;
    hcDelta = -1;
    headline = `War Room Backed Head Scout (${matchedRec.staffName})`;
    summary = `Drafted BPA target ${draftedProspect.pos} ${draftedProspect.name}: +5 Scout Trust, +3 Chemistry (-2 GM / -1 HC minor friction).`;
  } else if (matchedRec?.voiceId === 'GM') {
    alignedVoiceId = 'GM';
    gmDelta = 5;
    chemDelta = 2;
    hcDelta = -2;
    headline = `War Room Backed GM (${matchedRec.staffName})`;
    summary = `Addressed roster need with ${draftedProspect.pos} ${draftedProspect.name}: +5 GM Trust, +2 Chemistry (-2 HC alignment friction).`;
  } else if (matchedRec?.voiceId === 'HEAD_COACH') {
    alignedVoiceId = 'HEAD_COACH';
    hcDelta = 5;
    chemDelta = 2;
    gmDelta = -2;
    headline = `War Room Backed Head Coach (${matchedRec.staffName})`;
    summary = `Delivered win-now scheme fit ${draftedProspect.pos} ${draftedProspect.name}: +5 HC Alignment, +2 Chemistry (-2 GM trust friction).`;
  } else {
    alignedVoiceId = 'OWNER_OVERRIDE';
    hcDelta = -3;
    gmDelta = -3;
    scoutDelta = -3;
    const isStealSleeper = draftedProspect.pot >= 86 || draftedProspect.ovr >= 78;
    moraleMediaDelta = isStealSleeper ? 5 : 2;
    chemDelta = isStealSleeper ? 1 : -1;
    headline = `Owner's Executive Override — Picked ${draftedProspect.pos} ${draftedProspect.name}`;
    summary = isStealSleeper
      ? `Overruled the War Room for high-upside sleeper ${draftedProspect.name} (${draftedProspect.ovr}/${draftedProspect.pot}): -3 temp Staff Alignment, +5 Media/Fan Buzz payoff!`
      : `Overruled the War Room to hand-pick ${draftedProspect.name}: -3 temporary Staff Alignment across HC/GM/Scouting (+2 Media intrigue).`;
  }

  const nextStaff = state.staff.map((st) => {
    const isHc = st.id === 'hc';
    const isGm = st.id === 'gm';
    const isScout = /scout|personnel/i.test(st.role) || /scout|personnel/i.test(String(st.id));
    const delta = isHc ? hcDelta : isGm ? gmDelta : isScout ? scoutDelta : 0;
    if (delta === 0) return st;
    return {
      ...st,
      ownerRelationship: clampVal((st.ownerRelationship ?? 65) + delta, 0, 100),
      trustScore: clampVal((st.trustScore ?? 75) + delta, 0, 100),
    };
  });

  const nextState = reconcileMasterFranchiseLedger({
    ...state,
    staff: nextStaff,
    lockerRoomChemistry: clampVal((state.lockerRoomChemistry ?? 75) + chemDelta, 0, 100),
    fanMorale: clampVal((state.fanMorale ?? 72) + moraleMediaDelta, 0, 100),
    ticker: [`🎙️ WAR ROOM: ${headline} — ${summary}`, ...(state.ticker || []).slice(0, 5)],
  });

  return {
    nextState,
    outcome: {
      alignedVoiceId,
      headline,
      summary,
      deltas: {
        hcAlignmentDelta: hcDelta,
        gmTrustDelta: gmDelta,
        scoutTrustDelta: scoutDelta,
        chemistryDelta: chemDelta,
        moraleMediaDelta,
      },
    },
  };
}

// ============================================================================
// 3. STAGE 6: 2-WEEK TRAINING CAMP SCHEDULE & FINAL CAMP REPORT GENERATOR
// ============================================================================
export function simulateTwoWeekTrainingCamp(
  state: LeagueState,
  week1Focus: CampWeekFocusId,
  week2Focus: CampWeekFocusId
): { nextState: LeagueState; report: TrainingCampFinalReport } {
  const focuses: CampWeekFocusId[] = [week1Focus, week2Focus];
  const heavyCount = focuses.filter((f) => f === 'HEAVY_PADS').length;
  const schemeCount = focuses.filter((f) => f === 'SCHEME_INSTALL').length;
  const recoveryCount = focuses.filter((f) => f === 'WALKTHROUGH_RECOVERY').length;

  const seedBase = `${state.universeSeed || 2026}-${state.seasonYear || 2026}-${week1Focus}-${week2Focus}`;
  const roster = [...(state.roster || [])];

  // Scheme fit, chemistry, and morale deltas across the 2 weeks
  const schemeFitGainPct = schemeCount * 4 + (heavyCount > 0 ? 1 : 0);
  const chemistryDelta = clampVal(schemeCount * 3 + recoveryCount * 2 + (heavyCount === 2 ? -1 : 1), -5, 10);
  const moraleDelta = clampVal(recoveryCount * 4 + schemeCount * 2 - (heavyCount === 2 ? 2 : 0), -4, 10);

  // Pick 2-4 young standouts (age <= 25)
  const youngCandidates = roster
    .filter((p) => p.age <= 25)
    .sort(
      (a, b) =>
        b.pot - a.pot ||
        (hashStr(`${seedBase}::standout::${b.id}`) % 17) -
          (hashStr(`${seedBase}::standout::${a.id}`) % 17)
    );
  const standoutTargetCount = heavyCount === 2 ? 4 : heavyCount === 1 ? 3 : 2;
  const standoutIds = new Set(youngCandidates.slice(0, standoutTargetCount).map((p) => p.id));

  // Pick 1-2 older vets (age >= 30) who looked sluggish / lost a step
  const vetCandidates = roster
    .filter((p) => p.age >= 30 && !standoutIds.has(p.id))
    .sort(
      (a, b) =>
        b.age - a.age ||
        (hashStr(`${seedBase}::vet::${b.id}`) % 13) - (hashStr(`${seedBase}::vet::${a.id}`) % 13)
    );
  const regressCount = heavyCount >= 1 ? Math.min(2, vetCandidates.length) : Math.min(1, vetCandidates.length);
  const regressIds = new Set(vetCandidates.slice(0, regressCount).map((p) => p.id));

  // Pick nagging injuries strictly based on focus risk (Walkthrough guarantees 0 injuries!)
  const injuryTargetCount =
    recoveryCount === 2
      ? 0
      : heavyCount === 2
      ? 2
      : heavyCount === 1
      ? 1
      : schemeCount === 2 && hashStr(`${seedBase}::inj_roll`) % 3 === 0
      ? 1
      : 0;
  const injuryPool = roster
    .filter((p) => !standoutIds.has(p.id))
    .sort(
      (a, b) =>
        a.durability - b.durability ||
        (hashStr(`${seedBase}::inj::${a.id}`) % 19) - (hashStr(`${seedBase}::inj::${b.id}`) % 19)
    );
  const injuredIds = new Set(injuryPool.slice(0, injuryTargetCount).map((p) => p.id));

  const standouts: TrainingCampReportPlayerItem[] = [];
  const regressingVets: TrainingCampReportPlayerItem[] = [];
  const naggingInjuries: TrainingCampInjuryItem[] = [];

  const injuryDescriptions = [
    { status: 'Day-to-Day', note: 'Mild hamstring tightness during live 11-on-11 reps (Week 1 Probable).' },
    { status: 'Questionable (Wk 1)', note: 'Low ankle sprain in padded goal-line drill (limited practice reps).' },
  ];

  const nextRoster: Player[] = roster.map((p) => {
    let nextOvr = p.ovr;
    let nextXp = clampVal((p.xp || 20) + heavyCount * 10 + schemeCount * 6 + recoveryCount * 3, 0, 99);
    const nextSchemeFit = clampVal((p.schemeFit || 75) + schemeFitGainPct, 55, 100);
    let nextMorale = clampVal((p.morale || 78) + moraleDelta, 0, 100);
    let nextInjuryWeeks = p.injuryWeeks || 0;
    let nextInjuryType = p.injuryType || null;

    if (standoutIds.has(p.id)) {
      const ovrGain =
        heavyCount === 2
          ? p.pot > p.ovr + 3
            ? 3
            : 2
          : heavyCount === 1
          ? 2
          : 1;
      nextOvr = clampVal(Math.min(p.pot, p.ovr + ovrGain), 55, 99);
      nextMorale = clampVal(nextMorale + 6, 0, 100);
      nextXp = clampVal(nextXp + 12, 0, 99);
      standouts.push({
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        age: p.age,
        ovrBefore: p.ovr,
        ovrAfter: nextOvr,
        deltaOvr: nextOvr - p.ovr,
        note:
          heavyCount > 0
            ? 'Dominated padded 1-on-1s and turned heads in red-zone installation.'
            : 'Crisp route/assignment mastery all fortnight — locked into prime Week 1 snaps.',
      });
    } else if (regressIds.has(p.id)) {
      const drop = heavyCount === 2 && p.age >= 32 ? 2 : 1;
      nextOvr = clampVal(p.ovr - drop, 58, 99);
      regressingVets.push({
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        age: p.age,
        ovrBefore: p.ovr,
        ovrAfter: nextOvr,
        deltaOvr: nextOvr - p.ovr,
        note:
          heavyCount > 0
            ? 'Heavy-pad mileage showed in Week 2 conditioning drills; monitor snap count.'
            : 'Half a step slower in change-of-direction periods; leaning on veteran savvy.',
      });
    }

    if (injuredIds.has(p.id)) {
      const injIdx = naggingInjuries.length % injuryDescriptions.length;
      const inj = injuryDescriptions[injIdx];
      nextInjuryWeeks = Math.max(nextInjuryWeeks, 1);
      nextInjuryType = inj.status;
      naggingInjuries.push({
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        age: p.age,
        statusLabel: inj.status,
        injuryNote: inj.note,
      });
    }

    return {
      ...p,
      ovr: nextOvr,
      xp: nextXp,
      schemeFit: nextSchemeFit,
      morale: nextMorale,
      injuryWeeks: nextInjuryWeeks,
      injuryType: nextInjuryType,
      fatigue: clampVal(heavyCount * 8 - recoveryCount * 4, 0, 35),
    };
  });

  const nextDepth = buildDepthChart(nextRoster);
  const ratings = computeUserTeamRatings(nextRoster, state.staff, nextDepth, state.practiceReps);
  const hcStaff = state.staff.find((s) => s.id === 'hc');
  const hcName = hcStaff?.name || 'Head Coach';
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  const week1Label =
    CAMP_WEEK_FOCUS_OPTIONS.find((o) => o.id === week1Focus)?.title || week1Focus;
  const week2Label =
    CAMP_WEEK_FOCUS_OPTIONS.find((o) => o.id === week2Focus)?.title || week2Focus;

  const topStandoutText = standouts[0]
    ? `${standouts[0].pos} ${standouts[0].name} (+${standouts[0].deltaOvr} OVR)`
    : 'our young core';
  const healthPhrase =
    naggingInjuries.length === 0
      ? 'We exited August with a clean bill of health and fresh legs.'
      : `We're managing ${naggingInjuries.length} minor camp tweak${naggingInjuries.length > 1 ? 's' : ''}, so our depth will matter early.`;
  const hcPreseasonOutlook = `"${topStandoutText} set the tone across two sharp weeks of camp, pushing ${userTeam?.city || 'our club'} to a ${ratings.ovr} OVR heading into Week 1. ${healthPhrase}"`;

  const nextState = reconcileMasterFranchiseLedger({
    ...state,
    roster: nextRoster,
    depthChart: nextDepth,
    lockerRoomChemistry: clampVal((state.lockerRoomChemistry ?? 75) + chemistryDelta, 0, 100),
    fanMorale: clampVal((state.fanMorale ?? 72) + Math.round(moraleDelta / 2), 0, 100),
    owners: state.owners.map((o) => (o.id === state.userTeamId ? { ...o, ...ratings } : o)),
    ticker: [
      `🏕️ TRAINING CAMP WRAP: ${standouts.length} standouts surged (${topStandoutText}) · +${schemeFitGainPct}% Scheme Fit · ${naggingInjuries.length} camp injury flag(s).`,
      ...(state.ticker || []).slice(0, 5),
    ],
  });

  return {
    nextState,
    report: {
      seasonYear: state.seasonYear,
      week1Focus,
      week2Focus,
      week1Label,
      week2Label,
      schemeFitGainPct,
      chemistryDelta,
      moraleDelta,
      standouts,
      regressingVets,
      naggingInjuries,
      hcName,
      hcPreseasonOutlook,
    },
  };
}
