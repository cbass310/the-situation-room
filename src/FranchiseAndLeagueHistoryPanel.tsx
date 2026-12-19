import React, { useMemo, useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  Award,
  BookOpen,
  Crown,
  Flame,
  Landmark,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  CloudUserProfile,
  LeagueState,
  Player,
  RetiredJerseyNumberRecord,
  RingOfHonorAmbassadorRoleId,
  RpgNpcTarget,
} from './types';
import {
  calculateForbesEnterpriseValuationB,
  calculateOwnerLegacyScore,
  computeLiveNflHonorsAndAllPro,
  ensureEnrichedFranchiseHistoryDossiers,
  getDynastySeasonNumber,
} from './engine';
import { DraftDayVsNowComparisonCard, NoirPortraitCard, TeamCrestSVG } from './NoirSvgStudio';
import {
  EndOfSeasonAwardsCeremonyModal,
  EndOfSeasonAwardsGalaPanel,
} from './AwardsAndBlackMondayPanels';

export type HistorySubTabId =
  | 'champions_ledger'
  | 'record_book'
  | 'awards_archive'
  | 'hof_retired_jerseys'
  | 'owner_resume'
  | 'franchise_diary';

const TEAM_RING_OF_HONOR_LEGENDS_PRESETS: Record<
  string,
  Array<{
    jerseyNumber: number;
    playerName: string;
    pos: string;
    yearsPlayed: string;
    inductedSeasonYear: number;
    highlightSuffix: string;
    ovrPeak: number;
    championshipRings: number;
    allUnionSelections: number;
  }>
> = {
  CIN: [
    {
      jerseyNumber: 12,
      playerName: 'Vance Sterling Sr.',
      pos: 'QB',
      yearsPlayed: '1998–2011',
      inductedSeasonYear: 2014,
      highlightSuffix: '2x Gridiron Bowl Champion · 48,420 Pass Yds · 362 Pass TDs',
      ovrPeak: 97,
      championshipRings: 2,
      allUnionSelections: 6,
    },
    {
      jerseyNumber: 56,
      playerName: 'Derrick Vance-Kovacs',
      pos: 'LB',
      yearsPlayed: '2003–2016',
      inductedSeasonYear: 2019,
      highlightSuffix: '3x NFU Defensive Player of the Year · 144.5 Career Sacks · 8x 1st-Team All-Union',
      ovrPeak: 98,
      championshipRings: 1,
      allUnionSelections: 8,
    },
    {
      jerseyNumber: 88,
      playerName: 'Marcus Halcyon',
      pos: 'WR',
      yearsPlayed: '2007–2019',
      inductedSeasonYear: 2022,
      highlightSuffix: '1,092 Receptions · 15,280 Rec Yds · 118 Rec TDs · Gridiron Bowl XLVII MVP',
      ovrPeak: 96,
      championshipRings: 1,
      allUnionSelections: 5,
    },
  ],
  NJT: [
    {
      jerseyNumber: 7,
      playerName: 'Damon Mercer',
      pos: 'QB',
      yearsPlayed: '2001–2014',
      inductedSeasonYear: 2017,
      highlightSuffix: '2x Gridiron Bowl Champion · 46,890 Pass Yds · 348 Pass TDs',
      ovrPeak: 97,
      championshipRings: 2,
      allUnionSelections: 6,
    },
    {
      jerseyNumber: 54,
      playerName: 'Malik Hawthorne',
      pos: 'LB',
      yearsPlayed: '2005–2017',
      inductedSeasonYear: 2020,
      highlightSuffix: '2x NFU Defensive Player of the Year · 138.0 Career Sacks · 7x 1st-Team All-Union',
      ovrPeak: 98,
      championshipRings: 1,
      allUnionSelections: 7,
    },
    {
      jerseyNumber: 81,
      playerName: 'Julian Saint-Clair',
      pos: 'WR',
      yearsPlayed: '2008–2020',
      inductedSeasonYear: 2023,
      highlightSuffix: '1,045 Receptions · 14,910 Rec Yds · 114 Rec TDs · Sentinels All-Time Receiving Leader',
      ovrPeak: 96,
      championshipRings: 1,
      allUnionSelections: 5,
    },
  ],
};

const LEGEND_FIRST_NAMES = [
  'Damon', 'Roman', 'Caleb', 'Sterling', 'Dominic', 'Garrick', 'Julian', 'Malcolm',
  'Victor', 'Xavier', 'Harrison', 'Kendrick', 'Alistair', 'Thaddeus', 'Lorenzo', 'Donovan',
  'Cassius', 'Ezekiel', 'Braxton', 'Quentin', 'Desmond', 'Leonidas', 'Vaughn', 'Cedric',
  'Gideon', 'Marcellus', 'Darius', 'Sebastian', 'Preston', 'Augustus', 'Langston', 'Corbin',
];

const LEGEND_LAST_NAMES = [
  'Mercer', 'Hawthorne', 'Saint-Clair', 'Callahan', 'Kensington', 'Blackwood', 'Davenport', 'Ashford',
  'Maverick', 'Lockhart', 'Pennington', 'Rutherford', 'Sinclair', 'Wolverton', 'Gallagher', 'Beaumont',
  'Cunningham', 'Lancaster', 'Montgomery', 'Remington', 'Tarkenton', 'Vanderbilt', 'Worthington', 'Holloway',
  'Kingsley', 'Winchester', 'Carrington', 'Harrington', 'Lexington', 'Pemberton', 'Sutherland', 'Wellington',
];

export function buildDefaultRetiredJerseysForTeam(
  teamAbbr: string,
  teamName: string
): RetiredJerseyNumberRecord[] {
  const abbr = (teamAbbr || 'NJT').toUpperCase();
  const normalizedPresetKey = abbr === 'NJS' || abbr === 'NYJ' ? 'NJT' : abbr;
  const preset = TEAM_RING_OF_HONOR_LEGENDS_PRESETS[normalizedPresetKey];
  if (preset) {
    return preset.map((item) => ({
      id: `ret_jersey_${abbr}_${item.jerseyNumber}`,
      jerseyNumber: item.jerseyNumber,
      playerName: item.playerName,
      pos: item.pos,
      teamAbbr: abbr,
      yearsPlayed: item.yearsPlayed,
      inductedSeasonYear: item.inductedSeasonYear,
      careerHighlight: `${item.highlightSuffix} (${teamName} Ring of Honor Icon)`,
      ovrPeak: item.ovrPeak,
      championshipRings: item.championshipRings,
      allUnionSelections: item.allUnionSelections,
    }));
  }

  let hash = 0;
  for (let i = 0; i < abbr.length; i++) {
    hash = (hash * 31 + abbr.charCodeAt(i)) >>> 0;
  }

  const pickName = (slotOffset: number) => {
    const fIdx = (hash + slotOffset * 7) % LEGEND_FIRST_NAMES.length;
    const lIdx = (hash * 3 + slotOffset * 11) % LEGEND_LAST_NAMES.length;
    return `${LEGEND_FIRST_NAMES[fIdx]} ${LEGEND_LAST_NAMES[lIdx]}`;
  };

  const qbNums = [4, 7, 8, 9, 10, 11, 13, 14, 15, 16, 18];
  const defNums = [52, 54, 55, 58, 90, 92, 94, 97, 99];
  const skillNums = [21, 28, 32, 80, 81, 84, 85, 87, 89];

  const qbNum = qbNums[hash % qbNums.length];
  const defNum = defNums[Math.abs(hash >>> 2) % defNums.length];
  const skillNum = skillNums[Math.abs(hash >>> 4) % skillNums.length];

  return [
    {
      id: `ret_jersey_${abbr}_${qbNum}`,
      jerseyNumber: qbNum,
      playerName: pickName(1),
      pos: 'QB',
      teamAbbr: abbr,
      yearsPlayed: '1999–2012',
      inductedSeasonYear: 2015,
      careerHighlight: `2x Gridiron Bowl Champion · ${(44200 + (hash % 5500)).toLocaleString()} Pass Yds · ${328 + (hash % 45)} Pass TDs (${teamName} All-Time Leader)`,
      ovrPeak: 97,
      championshipRings: 2,
      allUnionSelections: 6,
    },
    {
      id: `ret_jersey_${abbr}_${defNum}`,
      jerseyNumber: defNum,
      playerName: pickName(2),
      pos: hash % 2 === 0 ? 'LB' : 'EDGE',
      teamAbbr: abbr,
      yearsPlayed: '2004–2016',
      inductedSeasonYear: 2019,
      careerHighlight: `2x NFU Defensive Player of the Year · ${(131.5 + (hash % 21)).toFixed(1)} Career Sacks · 7x 1st-Team All-Union (${teamName} Ring of Honor)`,
      ovrPeak: 98,
      championshipRings: 1,
      allUnionSelections: 7,
    },
    {
      id: `ret_jersey_${abbr}_${skillNum}`,
      jerseyNumber: skillNum,
      playerName: pickName(3),
      pos: skillNum < 40 ? 'RB' : 'WR',
      teamAbbr: abbr,
      yearsPlayed: '2007–2019',
      inductedSeasonYear: 2022,
      careerHighlight:
        skillNum < 40
          ? `${(13450 + (hash % 2200)).toLocaleString()} Career Rush Yds · ${112 + (hash % 24)} Rush TDs · Gridiron Bowl MVP (${teamName} All-Time Leader)`
          : `${(1010 + (hash % 140)).toLocaleString()} Receptions · ${(14300 + (hash % 1800)).toLocaleString()} Rec Yds · ${109 + (hash % 22)} Rec TDs (${teamName} All-Time Leader)`,
      ovrPeak: 96,
      championshipRings: 1,
      allUnionSelections: 5,
    },
  ];
}

export function resolveTeamRetiredJerseys(
  existing: RetiredJerseyNumberRecord[] | undefined,
  teamAbbr: string,
  teamName: string
): RetiredJerseyNumberRecord[] {
  const abbr = (teamAbbr || 'NJT').toUpperCase();
  const defaults = buildDefaultRetiredJerseysForTeam(abbr, teamName);
  if (!Array.isArray(existing) || existing.length === 0) {
    return defaults;
  }
  const legacyCinNames = new Set([
    'Vance Sterling Sr.',
    'Derrick Vance-Kovacs',
    'Marcus Halcyon',
  ]);
  const hasMismatchOrLegacyCinOnOtherTeam = existing.some(
    (j) =>
      (j.teamAbbr && j.teamAbbr.toUpperCase() !== abbr) ||
      (abbr !== 'CIN' && legacyCinNames.has(j.playerName))
  );
  if (!hasMismatchOrLegacyCinOnOtherTeam) {
    return existing;
  }
  const customAdditions = existing.filter(
    (j) =>
      !legacyCinNames.has(j.playerName) &&
      (!j.teamAbbr || j.teamAbbr.toUpperCase() === abbr) &&
      !defaults.some((d) => d.jerseyNumber === j.jerseyNumber || d.playerName === j.playerName)
  );
  return [...defaults, ...customAdditions];
}

export function buildRetiredFranchiseAlumniCandidates(
  state: LeagueState,
  userTeam: { abbr: string; city: string; name: string },
  retiredJerseys: RetiredJerseyNumberRecord[]
): RetiredJerseyNumberRecord[] {
  const retiredNums = new Set(retiredJerseys.map((r) => r.jerseyNumber));
  const retiredNames = new Set(retiredJerseys.map((r) => r.playerName.toLowerCase()));
  const activeRosterNames = new Set(
    (state.roster || []).map((p) => (p.name || '').trim().toLowerCase())
  );

  const candidates: RetiredJerseyNumberRecord[] = [];
  const pushCandidate = (cand: RetiredJerseyNumberRecord) => {
    if (
      retiredNums.has(cand.jerseyNumber) ||
      retiredNames.has(cand.playerName.toLowerCase()) ||
      activeRosterNames.has(cand.playerName.toLowerCase()) ||
      candidates.some(
        (c) =>
          c.jerseyNumber === cand.jerseyNumber ||
          c.playerName.toLowerCase() === cand.playerName.toLowerCase()
      )
    ) {
      return;
    }
    candidates.push(cand);
  };

  // 1. Genuinely retired players from Black Monday turnover wire (strictly excluding active roster players)
  const bmNums = [91, 93, 95, 57, 74, 83];
  (state.blackMondayWire?.retirements || [])
    .filter(
      (r) =>
        r.entityType === 'PLAYER' &&
        !activeRosterNames.has((r.name || '').trim().toLowerCase())
    )
    .forEach((ret, idx) => {
      const num =
        bmNums.find(
          (n) => !retiredNums.has(n) && !candidates.some((c) => c.jerseyNumber === n)
        ) || 70 + idx;
      const startYr = Math.max(2005, state.seasonYear - Math.max(8, ret.seasonsPlayed || 10));
      const endYr = Math.max(startYr + 5, state.seasonYear - 1);
      pushCandidate({
        id: `eligible_bm_retired_${userTeam.abbr}_${num}_${ret.id}`,
        jerseyNumber: num,
        playerName: ret.name,
        pos: ret.posOrRole || 'LB',
        teamAbbr: userTeam.abbr,
        yearsPlayed: `${startYr}–${endYr}`,
        inductedSeasonYear: state.seasonYear,
        careerHighlight:
          ret.careerStatLine ||
          `Retired Franchise Stalwart · ${ret.ovr} Peak OVR · ${ret.allUnionNods || 3}x All-Union`,
        ovrPeak: Math.max(88, ret.ovr || 91),
        championshipRings: ret.championshipRings ?? 1,
        allUnionSelections: Math.max(2, ret.allUnionNods || 4),
      });
    });

  // 2. Deterministic retired franchise alumni legends (strictly retired prior to current season)
  const abbr = (userTeam.abbr || 'NJT').toUpperCase();
  let hash = 17;
  for (let i = 0; i < abbr.length; i++) {
    hash = (hash * 37 + abbr.charCodeAt(i)) >>> 0;
  }
  const alumniTemplates: Array<{
    pos: string;
    numPool: number[];
    span: string;
    ovrPeak: number;
    rings: number;
    allUnion: number;
    highlight: string;
  }> = [
    {
      pos: 'OT',
      numPool: [71, 73, 75, 76, 77, 78],
      span: '2001–2013',
      ovrPeak: 95,
      rings: 1,
      allUnion: 6,
      highlight: `6x 1st-Team All-Union Left Tackle · 198 Consecutive Starts (${userTeam.name} Alumni)`,
    },
    {
      pos: 'CB',
      numPool: [22, 23, 24, 25, 27, 29],
      span: '2005–2016',
      ovrPeak: 94,
      rings: 1,
      allUnion: 5,
      highlight: `52 Career Interceptions · 7 Defensive TDs · Shutdown Island Icon (${userTeam.name} Alumni)`,
    },
    {
      pos: 'TE',
      numPool: [81, 82, 83, 85, 86, 89],
      span: '2008–2020',
      ovrPeak: 93,
      rings: 1,
      allUnion: 5,
      highlight: `784 Receptions · 9,640 Rec Yds · 82 TDs · Clutch Red-Zone Legend (${userTeam.name} Alumni)`,
    },
    {
      pos: 'DT',
      numPool: [91, 93, 95, 96, 97, 98],
      span: '1997–2009',
      ovrPeak: 96,
      rings: 2,
      allUnion: 6,
      highlight: `98.5 Interior Sacks · 2x Defensive Anchor · Postseason Disruptor (${userTeam.name} Alumni)`,
    },
    {
      pos: 'S',
      numPool: [20, 26, 30, 31, 36, 42],
      span: '2003–2015',
      ovrPeak: 94,
      rings: 1,
      allUnion: 4,
      highlight: `1,140 Career Tackles · 39 INTs · 18 Forced Fumbles (${userTeam.name} Alumni)`,
    },
  ];

  alumniTemplates.forEach((tpl, idx) => {
    const fIdx = (hash + (idx + 5) * 9) % LEGEND_FIRST_NAMES.length;
    const lIdx = (hash * 5 + (idx + 4) * 13) % LEGEND_LAST_NAMES.length;
    const candidateName = `${LEGEND_FIRST_NAMES[fIdx]} ${LEGEND_LAST_NAMES[lIdx]}`;
    const chosenNum =
      tpl.numPool.find(
        (n) => !retiredNums.has(n) && !candidates.some((c) => c.jerseyNumber === n)
      ) || 60 + idx;
    pushCandidate({
      id: `eligible_alumni_${abbr}_${chosenNum}_${idx}`,
      jerseyNumber: chosenNum,
      playerName: candidateName,
      pos: tpl.pos,
      teamAbbr: abbr,
      yearsPlayed: tpl.span,
      inductedSeasonYear: state.seasonYear,
      careerHighlight: tpl.highlight,
      ovrPeak: tpl.ovrPeak,
      championshipRings: tpl.rings,
      allUnionSelections: tpl.allUnion,
    });
  });

  return candidates.slice(0, 5);
}

export const RetiredJerseysRingOfHonorStrip: React.FC<{
  state: LeagueState;
  onOpenHistoryHofTab?: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onRingOfHonorAction?: (params: {
    action: 'ASSIGN_AMBASSADOR' | 'INDUCT_LEGEND';
    legendId?: string;
    legendName?: string;
    jerseyNumber?: number;
    pos?: string;
    roleId?: RingOfHonorAmbassadorRoleId;
    ovrPeak?: number;
  }) => void;
}> = ({ state, onOpenRpgModal, onRingOfHonorAction }) => {
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const retiredJerseys = useMemo(() => {
    return resolveTeamRetiredJerseys(
      state.retiredJerseys,
      userTeam.abbr,
      userTeam.name
    );
  }, [state.retiredJerseys, userTeam.abbr, userTeam.name]);

  const ambassadors = state.ownershipSuite?.ringOfHonorAmbassadors || [];
  // Strictly 1:1 synchronized with the actual immortalized legends in the rafters
  const lockedNumbers = useMemo(
    () =>
      Array.from(new Set(retiredJerseys.map((j) => j.jerseyNumber))).sort(
        (a, b) => a - b
      ),
    [retiredJerseys]
  );
  const baseHeritageM = 3 * 65;
  const ledgerHeritageBonusM =
    state.ownershipSuite?.ringOfHonorHeritageValuationBonusM || 0;
  const heritageBonusM = Math.max(
    retiredJerseys.length * 65,
    baseHeritageM + ledgerHeritageBonusM
  );

  const eligibleInductees = useMemo(
    () => buildRetiredFranchiseAlumniCandidates(state, userTeam, retiredJerseys).slice(0, 4),
    [state, userTeam, retiredJerseys]
  );

  return (
    <div
      data-testid="retired-jerseys-ring-of-honor-banner"
      className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-3.5 shadow-lg space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-mono text-[10px] font-extrabold uppercase tracking-wider">
            🎽 {userTeam.city.toUpperCase()} {userTeam.name.toUpperCase()} RING OF HONOR
          </span>
          <span className="text-xs font-bold text-white">
            Retired Jersey Numbers Rafters ({retiredJerseys.length} Immortalized · Locked: #{lockedNumbers.join(', #')})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold">
            Stadium Heritage Valuation Bonus: +${heritageBonusM}M
          </span>
          <button
            type="button"
            data-testid="open-manage-ring-of-honor-btn"
            onClick={() => setManageModalOpen(true)}
            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200 font-mono text-[11px] font-bold cursor-pointer transition"
          >
            🏛️ Manage Ring of Honor &amp; Ambassadors &rarr;
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {retiredJerseys.map((entry) => {
          const assigned = ambassadors.find(
            (a) => a.legendId === entry.id || a.legendName === entry.playerName
          );
          return (
            <button
              key={entry.id}
              type="button"
              data-testid={`retired-jersey-banner-pill-${entry.jerseyNumber}`}
              onClick={() => {
                if (onOpenRpgModal) {
                  onOpenRpgModal({
                    entityType: 'MEDIA_PERSONALITY',
                    entityId: entry.id,
                    contextPayload: {
                      mediaName: `${entry.playerName} (Ring of Honor #${entry.jerseyNumber} · ${entry.pos})`,
                      mediaOutlet: `${userTeam.city} ${userTeam.name} Alumni Ambassador Council`,
                    },
                  });
                } else {
                  setManageModalOpen(true);
                }
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-amber-500/45 hover:border-amber-400 shadow-xs text-left cursor-pointer transition"
            >
              <div
                className="w-8 h-8 rounded-md flex items-center justify-center font-mono text-xs font-black text-white border border-amber-400/70 shrink-0"
                style={{ backgroundColor: userTeam.color || '#1e3a8a' }}
              >
                #{entry.jerseyNumber}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white leading-tight truncate">
                  {entry.playerName}{' '}
                  <span className="text-[10px] font-mono text-amber-300">({entry.pos})</span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 leading-tight truncate">
                  {assigned
                    ? `${assigned.roleLabel}`
                    : `${entry.yearsPlayed} · Inducted ${entry.inductedSeasonYear} · ${entry.ovrPeak} OVR`}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* SYSTEM UPDATE 5.7 (2): MANAGE RING OF HONOR, ALUMNI AMBASSADORS & JERSEY LOCK MODAL */}
      {manageModalOpen && (
        <ModalPortal
          data-testid="manage-ring-of-honor-modal"
          onBackdropClick={() => setManageModalOpen(false)}
        >
          <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/50 shadow-2xl">
            <div className="shrink-0 px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div>
                <div className="text-[11px] font-mono font-extrabold text-amber-400 uppercase tracking-wider">
                  🏛️ RING OF HONOR ALUMNI AMBASSADOR &amp; STRICT JERSEY LOCK ENGINE
                </div>
                <h3 className="text-base font-black text-white">
                  {userTeam.city} {userTeam.name} Legends Council · Locked Numbers: #{lockedNumbers.join(', #')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setManageModalOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-bold cursor-pointer shrink-0"
              >
                Close ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
              <div className="space-y-3">
              <div className="text-xs font-mono text-slate-300">
                Appoint immortalized franchise icons to active <strong className="text-emerald-300">$0.50M/yr Ambassador Roles</strong> (mutates Book I XP/OVR, Free Agency Discounts, and Book III Suite Revenue):
              </div>
              <div className="grid grid-cols-1 gap-3">
                {retiredJerseys.map((legend) => {
                  const activeRole = ambassadors.find(
                    (a) => a.legendId === legend.id || a.legendName === legend.playerName
                  );
                  return (
                    <div
                      key={legend.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/50 font-mono text-xs font-black text-amber-300">
                            #{legend.jerseyNumber} LOCKED
                          </span>
                          <div>
                            <div className="text-sm font-bold text-white">
                              {legend.playerName} ({legend.pos} · {legend.ovrPeak} Peak OVR)
                            </div>
                            <div className="text-[11px] text-slate-400">{legend.careerHighlight}</div>
                          </div>
                        </div>
                        {activeRole && (
                          <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold">
                            Active: {activeRole.roleLabel}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onRingOfHonorAction?.({
                              action: 'ASSIGN_AMBASSADOR',
                              legendId: legend.id,
                              legendName: legend.playerName,
                              jerseyNumber: legend.jerseyNumber,
                              pos: legend.pos,
                              roleId: 'POSITION_MENTOR',
                            })
                          }
                          className="p-2 rounded-lg bg-slate-900 hover:bg-cyan-950/50 border border-cyan-500/35 text-left text-[11px] cursor-pointer transition"
                        >
                          <div className="font-bold text-cyan-300">🎓 Position Room Mentor</div>
                          <div className="text-slate-400">+3% {legend.pos} Dev XP &amp; +1 OVR Boost</div>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRingOfHonorAction?.({
                              action: 'ASSIGN_AMBASSADOR',
                              legendId: legend.id,
                              legendName: legend.playerName,
                              jerseyNumber: legend.jerseyNumber,
                              pos: legend.pos,
                              roleId: 'FA_ALMA_MATER_CLOSER',
                            })
                          }
                          className="p-2 rounded-lg bg-slate-900 hover:bg-amber-950/50 border border-amber-500/35 text-left text-[11px] cursor-pointer transition"
                        >
                          <div className="font-bold text-amber-300">🛩️ Private Jet FA Closer</div>
                          <div className="text-slate-400">+12% FA Closing Discount ({legend.pos})</div>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRingOfHonorAction?.({
                              action: 'ASSIGN_AMBASSADOR',
                              legendId: legend.id,
                              legendName: legend.playerName,
                              jerseyNumber: legend.jerseyNumber,
                              pos: legend.pos,
                              roleId: 'VIP_SUITE_HOST',
                            })
                          }
                          className="p-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-emerald-500/35 text-left text-[11px] cursor-pointer transition"
                        >
                          <div className="font-bold text-emerald-300">🏟️ VIP Suite Host</div>
                          <div className="text-slate-400">+$4.0M/yr Unshared Suite Cash &amp; +4% Pulse</div>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {eligibleInductees.length > 0 && (
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="text-xs font-mono font-bold text-amber-300 uppercase">
                  ✨ Induct Franchise Cornerstone &amp; Retire Jersey Number (+$65M Heritage Valuation + Strict Book I Lock)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {eligibleInductees.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() =>
                        onRingOfHonorAction?.({
                          action: 'INDUCT_LEGEND',
                          legendId: pl.id,
                          legendName: pl.playerName,
                          jerseyNumber: pl.jerseyNumber,
                          pos: pl.pos,
                          ovrPeak: pl.ovrPeak,
                        })
                      }
                      className="p-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">
                          #{pl.jerseyNumber} {pl.playerName} ({pl.pos} · {pl.ovrPeak} Peak OVR)
                        </div>
                        <div className="text-[10px] font-mono text-amber-300">
                          Retired {pl.yearsPlayed} · Lock in Rafters (+$65M Heritage)
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-black">
                        Induct
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};

interface FranchiseAndLeagueHistoryPanelProps {
  state: LeagueState;
  onRetireJerseyNumber: (candidate: RetiredJerseyNumberRecord) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
  onRingOfHonorAction?: (payload: {
    action: 'INDUCT_LEGEND' | 'ASSIGN_AMBASSADOR';
    legendId?: string;
    legendName?: string;
    jerseyNumber?: number;
    position?: string;
    ovr?: number;
    ambassadorRoleId?: import('./types').RingOfHonorAmbassadorRoleId;
  }) => void;
  onConferAwardsAndBreakthroughs?: () => void;
  initialSubTab?: HistorySubTabId;
  cloudUser?: CloudUserProfile | null;
  onOpenCloudAuthModal?: () => void;
  onNotify?: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const FranchiseAndLeagueHistoryPanel: React.FC<
  FranchiseAndLeagueHistoryPanelProps
> = ({
  state,
  onRetireJerseyNumber,
  onOpenRpgModal,
  onOpenTeamDossier,
  onRingOfHonorAction,
  onConferAwardsAndBreakthroughs,
  initialSubTab = 'champions_ledger',
  cloudUser = null,
  onOpenCloudAuthModal,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<HistorySubTabId>(initialSubTab);
  const [recordScope, setRecordScope] = useState<'NFU_ALL_TIME' | 'FRANCHISE_LEADERS'>(
    'NFU_ALL_TIME'
  );
  const [awardsSearchQuery, setAwardsSearchQuery] = useState<string>('');
  const [selectedArchiveYear, setSelectedArchiveYear] = useState<number | 'ALL'>('ALL');
  const [archivedDossierModalYear, setArchivedDossierModalYear] = useState<number | null>(null);
  const [diaryFilter, setDiaryFilter] = useState<'ALL' | 'RESULTS' | 'MOVES' | 'BOARDROOM'>('ALL');
  const [selectedSpotlightLegendId, setSelectedSpotlightLegendId] = useState<string | null>(null);

  const archivedSeasonDossiers = useMemo(
    () => ensureEnrichedFranchiseHistoryDossiers(state),
    [state]
  );

  const userTeam = useMemo(
    () => state.owners.find((o) => o.id === state.userTeamId) || state.owners[0],
    [state.owners, state.userTeamId]
  );

  const liveHonors = useMemo(() => computeLiveNflHonorsAndAllPro(state), [state]);

  const retiredJerseys = useMemo(() => {
    return resolveTeamRetiredJerseys(
      state.retiredJerseys,
      userTeam.abbr,
      userTeam.name
    );
  }, [state.retiredJerseys, userTeam.abbr, userTeam.name]);

  const retiredNumbersSet = useMemo(
    () => new Set(retiredJerseys.map((r) => r.jerseyNumber)),
    [retiredJerseys]
  );

  // ==========================================================================
  // 1. YEAR-BY-YEAR LEAGUE & FRANCHISE CHAMPIONS LEDGER + 32-TEAM TROPHY TABLE
  // ==========================================================================
  const yearlyChampionsLedger = useMemo(() => {
    const teams = state.owners;
    const findTeam = (abbrOrId: string, fallbackIdx: number) =>
      teams.find((t) => t.abbr === abbrOrId || t.id === abbrOrId) ||
      teams[fallbackIdx % teams.length];

    const nye = findTeam('NYE', 0);
    const kcc = findTeam('KCA', 12);
    const sfo = findTeam('SFO', 28);
    const phi = findTeam('PHI', 17);
    const lar = findTeam('LAR', 31);
    const cin = findTeam('CIN', 7);
    const tb = findTeam('TPA', 27);
    const buf = findTeam('BUF', 3);
    const bal = findTeam('BAL', 5);

    const rows: {
      year: number;
      championTeam: string;
      championAbbr: string;
      runnerUpTeam: string;
      score: string;
      gridironBowlMvp: string;
      leagueMvp: string;
      coachOfYear: string;
      userRecord: string;
      divisionFinish: string;
      playoffFinish: string;
      pointsForAgainst: string;
      netProfitM: number;
      isUserChampion: boolean;
    }[] = [];

    // Live completed / active seasons from state.franchiseHistory
    const mvpWinner = liveHonors.categories.MVP?.[0];
    const cotyWinner = liveHonors.categories.COTY?.[0];
    (state.franchiseHistory || []).forEach((h, idx) => {
      const userWon =
        h.playoffResult.toLowerCase().includes('champion') ||
        (idx === 0 && state.playoffs?.championId === state.userTeamId);
      const defaultHistoricalChamp = h.year === 2025 ? nye : kcc;
      const defaultHistoricalRunner = h.year === 2025 ? kcc : phi;
      const champTeam = userWon
        ? `${userTeam.city} ${userTeam.name}`
        : `${defaultHistoricalChamp.city} ${defaultHistoricalChamp.name}`;
      const champAbbr = userWon ? userTeam.abbr : defaultHistoricalChamp.abbr;
      const runnerTeam = userWon
        ? `${sfo.city} ${sfo.name}`
        : `${defaultHistoricalRunner.city} ${defaultHistoricalRunner.name}`;
      const normalizedHistRec = h.record.split('-').length === 2 ? `${h.record}-0` : h.record;
      const rawMvpMatchesChamp =
        typeof h.mvp === 'string' && h.mvp.includes(`(${champAbbr})`);
      const syncedGridironBowlMvp = rawMvpMatchesChamp
        ? h.mvp!
        : h.year === 2025 && !userWon
        ? `Dante Caldwell (QB · ${champAbbr})`
        : `${mvpWinner?.name || 'Gideon Mercer'} (QB · ${champAbbr})`;
      rows.push({
        year: h.year,
        championTeam: champTeam,
        championAbbr: champAbbr,
        runnerUpTeam: runnerTeam,
        score: userWon ? '34-27' : h.year === 2025 ? '38-27' : '31-24',
        gridironBowlMvp: syncedGridironBowlMvp,
        leagueMvp: h.mvp || mvpWinner?.name || 'Gideon Mercer',
        coachOfYear: h.year === 2025 && !userWon ? `Raymond Castellano (${champAbbr})` : cotyWinner?.name || 'Raymond Castellano',
        userRecord: normalizedHistRec,
        divisionFinish: userWon ? '1st in Division' : '2nd in Division',
        playoffFinish: h.playoffResult,
        pointsForAgainst: `${userTeam.pf || 418} PF / ${userTeam.pa || 332} PA`,
        netProfitM: Number(((h.enterpriseValueB - 5.1) * 85 + 64).toFixed(1)),
        isUserChampion: userWon,
      });
    });

    // If current season has crowned a champion not yet in franchiseHistory
    if (
      state.playoffs?.championId &&
      !rows.some((r) => r.year === state.seasonYear)
    ) {
      const champOwner =
        state.owners.find((o) => o.id === state.playoffs?.championId) || userTeam;
      const runnerOwner =
        state.owners.find((o) => o.id !== champOwner.id && o.conf !== champOwner.conf) ||
        sfo;
      const isUserChamp = champOwner.id === state.userTeamId;
      const champRosterQb = isUserChamp
        ? state.roster.find((p) => p.pos === 'QB')
        : state.allTeamsLeagueRosters?.[champOwner.id]?.roster?.find((p) => p.pos === 'QB');
      rows.push({
        year: state.seasonYear,
        championTeam: `${champOwner.city} ${champOwner.name}`,
        championAbbr: champOwner.abbr,
        runnerUpTeam: `${runnerOwner.city} ${runnerOwner.name}`,
        score: '31-24',
        gridironBowlMvp: `${champRosterQb?.name || 'Gideon Mercer'} (QB · ${champOwner.abbr})`,
        leagueMvp: mvpWinner?.name || 'Gideon Mercer',
        coachOfYear: cotyWinner?.name || 'Raymond Castellano',
        userRecord: `${userTeam.wins}-${userTeam.losses}-${userTeam.ties || 0}`,
        divisionFinish: isUserChamp ? '1st in Division' : 'Playoff Qualifier',
        playoffFinish: isUserChamp
          ? 'Won Gridiron Bowl Championship'
          : 'Postseason Contender',
        pointsForAgainst: `${userTeam.pf || 424} PF / ${userTeam.pa || 318} PA`,
        netProfitM: 118.5,
        isUserChampion: isUserChamp,
      });
    }

    // Pre-seeded Historical NFU Seasons (2020-2025) — 100% Original Fictional NFU Legends, Winning-Team MVPs & W-L-T Records
    const historicalSeeds = [
      {
        year: 2025,
        champ: nye,
        runner: kcc,
        score: '38-27',
        gbMvp: `Dante Caldwell (QB · ${nye.abbr})`,
        mvp: `Malik Thornton (QB · ${bal.abbr})`,
        coty: `Raymond Castellano (${nye.abbr})`,
        userRec: '10-7-0',
        divFin: '2nd in Division',
        poFin: 'Wild Card Round',
        pfPa: '398 PF / 354 PA',
        profit: 94.2,
      },
      {
        year: 2024,
        champ: kcc,
        runner: sfo,
        score: '25-22 (OT)',
        gbMvp: `Gideon Mercer (QB · ${kcc.abbr})`,
        mvp: `Malik Thornton (QB · ${bal.abbr})`,
        coty: `Grant Halstead (${cin.abbr})`,
        userRec: '9-8-0',
        divFin: '2nd in Division',
        poFin: 'Missed Playoffs',
        pfPa: '372 PF / 365 PA',
        profit: 86.4,
      },
      {
        year: 2023,
        champ: kcc,
        runner: phi,
        score: '38-35',
        gbMvp: `Gideon Mercer (QB · ${kcc.abbr})`,
        mvp: `Gideon Mercer (QB · ${kcc.abbr})`,
        coty: `Declan Prescott (${buf.abbr})`,
        userRec: '11-6-0',
        divFin: '1st in Division',
        poFin: 'Divisional Round',
        pfPa: '428 PF / 341 PA',
        profit: 102.8,
      },
      {
        year: 2022,
        champ: lar,
        runner: cin,
        score: '23-20',
        gbMvp: `Treyvon Hollis (WR · ${lar.abbr})`,
        mvp: `Caleb Whitaker (QB · ${tb.abbr})`,
        coty: `Hector Morales (${lar.abbr})`,
        userRec: '8-9-0',
        divFin: '3rd in Division',
        poFin: 'Missed Playoffs',
        pfPa: '351 PF / 379 PA',
        profit: 78.5,
      },
      {
        year: 2021,
        champ: tb,
        runner: kcc,
        score: '31-9',
        gbMvp: `Caleb Whitaker (QB · ${tb.abbr})`,
        mvp: `Caleb Whitaker (QB · ${tb.abbr})`,
        coty: `Vincent Kowalski (${tb.abbr})`,
        userRec: '12-5-0',
        divFin: '1st in Division',
        poFin: 'Conference Championship',
        pfPa: '446 PF / 312 PA',
        profit: 112.0,
      },
      {
        year: 2020,
        champ: bal,
        runner: buf,
        score: '34-28',
        gbMvp: `Malik Thornton (QB · ${bal.abbr})`,
        mvp: `Malik Thornton (QB · ${bal.abbr})`,
        coty: `Arthur Gallagher (${bal.abbr})`,
        userRec: '10-6-0',
        divFin: '2nd in Division',
        poFin: 'Divisional Round',
        pfPa: '402 PF / 348 PA',
        profit: 74.1,
      },
    ];

    for (const seed of historicalSeeds) {
      if (!rows.some((r) => r.year === seed.year)) {
        rows.push({
          year: seed.year,
          championTeam: `${seed.champ.city} ${seed.champ.name}`,
          championAbbr: seed.champ.abbr,
          runnerUpTeam: `${seed.runner.city} ${seed.runner.name}`,
          score: seed.score,
          gridironBowlMvp: seed.gbMvp,
          leagueMvp: seed.mvp,
          coachOfYear: seed.coty,
          userRecord: seed.userRec,
          divisionFinish: seed.divFin,
          playoffFinish: seed.poFin,
          pointsForAgainst: seed.pfPa,
          netProfitM: seed.profit,
          isUserChampion: seed.champ.id === state.userTeamId,
        });
      }
    }

    return rows.sort((a, b) => b.year - a.year);
  }, [state.owners, state.franchiseHistory, state.playoffs?.championId, state.userTeamId, state.seasonYear, state.roster, userTeam, liveHonors]);

  const all32TrophyStandings = useMemo(() => {
    const baseRingsByAbbr: Record<string, { rings: number; conf: number; div: number; winPct: number }> = {
      PIT: { rings: 6, conf: 8, div: 24, winPct: 0.584 },
      BOS: { rings: 6, conf: 11, div: 22, winPct: 0.579 },
      SFO: { rings: 5, conf: 8, div: 22, winPct: 0.568 },
      DAL: { rings: 5, conf: 8, div: 25, winPct: 0.574 },
      GBY: { rings: 4, conf: 6, div: 21, winPct: 0.572 },
      NJT: { rings: 4, conf: 5, div: 16, winPct: 0.548 },
      KCA: { rings: 4, conf: 6, div: 17, winPct: 0.565 },
      DEN: { rings: 3, conf: 8, div: 15, winPct: 0.538 },
      LAS: { rings: 3, conf: 5, div: 15, winPct: 0.521 },
      WAS: { rings: 3, conf: 5, div: 15, winPct: 0.512 },
      BAL: { rings: 2, conf: 3, div: 10, winPct: 0.569 },
      IND: { rings: 2, conf: 4, div: 16, winPct: 0.531 },
      MIA: { rings: 2, conf: 5, div: 13, winPct: 0.544 },
      LAR: { rings: 2, conf: 5, div: 18, winPct: 0.519 },
      TPA: { rings: 2, conf: 2, div: 9, winPct: 0.468 },
      PHI: { rings: 2, conf: 5, div: 16, winPct: 0.525 },
      SEA: { rings: 1, conf: 3, div: 11, winPct: 0.528 },
      CHI: { rings: 1, conf: 2, div: 19, winPct: 0.535 },
      NOR: { rings: 1, conf: 1, div: 9, winPct: 0.489 },
      NYE: { rings: 1, conf: 1, div: 4, winPct: 0.462 },
    };

    const userExtraRings = yearlyChampionsLedger.filter((r) => r.isUserChampion).length;

    return state.owners
      .map((team, idx) => {
        const seed = baseRingsByAbbr[team.abbr] || {
          rings: idx % 3 === 0 ? 1 : 0,
          conf: (idx % 4) + 1,
          div: (idx % 9) + 5,
          winPct: Number((0.465 + ((idx * 17) % 110) / 1000).toFixed(3)),
        };
        const isUser = team.id === state.userTeamId;
        const totalGames = Math.max(1, team.wins + team.losses);
        const livePct = totalGames > 0 ? team.wins / totalGames : seed.winPct;
        const blendedWinPct = Number(((seed.winPct * 0.85) + (livePct * 0.15)).toFixed(3));
        const totalRings = seed.rings + (isUser ? userExtraRings : 0);
        return {
          team,
          isUser,
          totalRings,
          confTitles: Math.max(totalRings, seed.conf + (isUser ? userExtraRings : 0)),
          divTitles: Math.max(totalRings, seed.div + (isUser && team.wins >= 10 ? 1 : 0)),
          allTimeWinPct: blendedWinPct,
        };
      })
      .sort(
        (a, b) =>
          b.totalRings - a.totalRings ||
          b.confTitles - a.confTitles ||
          b.divTitles - a.divTitles ||
          b.allTimeWinPct - a.allTimeWinPct
      );
  }, [state.owners, state.userTeamId, yearlyChampionsLedger]);

  // ==========================================================================
  // 2. DYNAMIC RECORD BOOK (SINGLE-GAME, SINGLE-SEASON & ALL-TIME CAREER)
  // ==========================================================================
  const dynamicRecordBook = useMemo(() => {
    const topQb =
      [...state.roster].filter((p) => p.pos === 'QB').sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[0];
    const topRb =
      [...state.roster].filter((p) => p.pos === 'RB').sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[1] ||
      state.roster[0];
    const topWr =
      [...state.roster].filter((p) => p.pos === 'WR' || p.pos === 'TE').sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[2] ||
      state.roster[0];
    const topDef =
      [...state.roster]
        .filter((p) => ['DL', 'LB', 'EDGE', 'DE', 'DT'].includes(p.pos))
        .sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[3] ||
      state.roster[0];
    const topDb =
      [...state.roster].filter((p) => ['CB', 'S'].includes(p.pos)).sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[4] ||
      state.roster[0];
    const topK =
      [...state.roster].filter((p) => p.pos === 'K').sort((a, b) => b.ovr - a.ovr)[0] ||
      state.roster[0];
    const hc = state.staff.find((s) => s.id === 'hc') || state.staff[0];

    const userGamesPlayed =
      (userTeam.wins || 0) + (userTeam.losses || 0) + (userTeam.ties || 0);
    const currentSeasonHasRecordedStats =
      userGamesPlayed > 0 || state.phase !== 'Regular Season' || (state.week || 1) > 1;

    const qbPassYds = Math.round((topQb?.ovr || 88) * 54);
    const qbPassTds = Math.round((topQb?.ovr || 88) * 0.48);
    const rbRushYds = Math.round((topRb?.ovr || 86) * 21);
    const wrRecYds = Math.round((topWr?.ovr || 87) * 19.5);
    const defSacks = Number(((topDef?.ovr || 88) * 0.22).toFixed(1));

    const isFranchiseScope = recordScope === 'FRANCHISE_LEADERS';
    const franchiseLegendQb = retiredJerseys[0];
    const franchiseLegendDef = retiredJerseys[1];
    const franchiseLegendSkill = retiredJerseys[2];
    const priorSeasonYear = Math.max(2014, (state.seasonYear || 2026) - 1);

    const canClaimCurrentSeasonQbYds =
      currentSeasonHasRecordedStats && (isFranchiseScope || qbPassYds >= 5477);
    const canClaimCurrentSeasonQbTds =
      currentSeasonHasRecordedStats && (isFranchiseScope || qbPassTds >= 55);
    const canClaimCurrentSeasonRush =
      currentSeasonHasRecordedStats && (isFranchiseScope || rbRushYds >= 2105);
    const canClaimCurrentSeasonRec =
      currentSeasonHasRecordedStats && (isFranchiseScope || wrRecYds >= 1964);
    const canClaimCurrentSeasonSacks =
      currentSeasonHasRecordedStats && (isFranchiseScope || defSacks >= 22.5);

    return [
      {
        category: 'PASSING RECORDS',
        records: [
          {
            title: 'Single-Season Passing Yards',
            value: canClaimCurrentSeasonQbYds
              ? `${Math.max(qbPassYds, 5140).toLocaleString()} YDS`
              : isFranchiseScope
              ? '5,084 YDS'
              : '5,477 YDS',
            holder: canClaimCurrentSeasonQbYds
              ? `${topQb?.name || 'Dante Caldwell'} (QB)`
              : isFranchiseScope
              ? `${franchiseLegendQb?.playerName || 'Caleb Whitaker Sr.'} (${franchiseLegendQb?.pos || 'QB'})`
              : 'Nathaniel Brooks (QB)',
            teamAbbr: isFranchiseScope || canClaimCurrentSeasonQbYds ? userTeam.abbr : 'DEN',
            seasonYear: canClaimCurrentSeasonQbYds
              ? state.seasonYear
              : isFranchiseScope
              ? Math.min(priorSeasonYear, franchiseLegendQb?.inductedSeasonYear ? franchiseLegendQb.inductedSeasonYear - 5 : 2011)
              : 2013,
            isActiveRecordHolder: true,
          },
          {
            title: 'Single-Season Passing Touchdowns',
            value: canClaimCurrentSeasonQbTds
              ? `${Math.max(qbPassTds, 46)} TDs`
              : isFranchiseScope
              ? '44 TDs'
              : '55 TDs',
            holder: canClaimCurrentSeasonQbTds
              ? `${topQb?.name || 'Dante Caldwell'} (QB)`
              : isFranchiseScope
              ? `${franchiseLegendQb?.playerName || 'Caleb Whitaker Sr.'} (${franchiseLegendQb?.pos || 'QB'})`
              : 'Nathaniel Brooks (QB)',
            teamAbbr: isFranchiseScope || canClaimCurrentSeasonQbTds ? userTeam.abbr : 'DEN',
            seasonYear: canClaimCurrentSeasonQbTds
              ? state.seasonYear
              : isFranchiseScope
              ? Math.min(priorSeasonYear, 2010)
              : 2013,
            isActiveRecordHolder: canClaimCurrentSeasonQbTds,
          },
          {
            title: 'Single-Game Passing Yards',
            value: isFranchiseScope ? '512 YDS' : '554 YDS',
            holder:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? `${topQb?.name || 'Dante Caldwell'} (QB)`
                : isFranchiseScope
                ? `${franchiseLegendQb?.playerName || 'Caleb Whitaker Sr.'} (${franchiseLegendQb?.pos || 'QB'})`
                : 'Warren Callahan (QB)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'LAR',
            seasonYear:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? state.seasonYear
                : isFranchiseScope
                ? 2009
                : 1951,
            isActiveRecordHolder: isFranchiseScope && currentSeasonHasRecordedStats,
          },
          {
            title: 'All-Time Career Passing Yards',
            value: isFranchiseScope ? '48,420 YDS' : '89,214 YDS',
            holder: isFranchiseScope
              ? `${franchiseLegendQb?.playerName || 'Caleb Whitaker Sr.'} (${franchiseLegendQb?.pos || 'QB'} #${franchiseLegendQb?.jerseyNumber || 12})`
              : 'Caleb Whitaker (QB)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'BOS / TPA',
            seasonYear: isFranchiseScope ? 2011 : 2022,
            isActiveRecordHolder: false,
          },
        ],
      },
      {
        category: 'RUSHING & RECEIVING RECORDS',
        records: [
          {
            title: 'Single-Season Rushing Yards',
            value: canClaimCurrentSeasonRush
              ? `${Math.max(rbRushYds, 1890).toLocaleString()} YDS`
              : isFranchiseScope
              ? '1,842 YDS'
              : '2,105 YDS',
            holder: canClaimCurrentSeasonRush
              ? `${topRb?.name || 'Terrance Boone'} (RB)`
              : isFranchiseScope
              ? `${franchiseLegendSkill?.playerName || 'Terrance Boone'} (${franchiseLegendSkill?.pos || 'RB'})`
              : 'Curtis Langford (RB)',
            teamAbbr: isFranchiseScope || canClaimCurrentSeasonRush ? userTeam.abbr : 'LAR',
            seasonYear: canClaimCurrentSeasonRush
              ? state.seasonYear
              : isFranchiseScope
              ? 2016
              : 1984,
            isActiveRecordHolder: canClaimCurrentSeasonRush,
          },
          {
            title: 'Single-Season Receiving Yards',
            value: canClaimCurrentSeasonRec
              ? `${Math.max(wrRecYds, 1745).toLocaleString()} YDS`
              : isFranchiseScope
              ? '1,718 YDS'
              : '1,964 YDS',
            holder: canClaimCurrentSeasonRec
              ? `${topWr?.name || 'Treyvon Hollis'} (${topWr?.pos || 'WR'})`
              : isFranchiseScope
              ? `${franchiseLegendSkill?.playerName || 'Treyvon Hollis'} (${franchiseLegendSkill?.pos || 'WR'})`
              : 'Dominic Holloway (WR)',
            teamAbbr: isFranchiseScope || canClaimCurrentSeasonRec ? userTeam.abbr : 'DET',
            seasonYear: canClaimCurrentSeasonRec
              ? state.seasonYear
              : isFranchiseScope
              ? 2018
              : 2012,
            isActiveRecordHolder: canClaimCurrentSeasonRec,
          },
          {
            title: 'Single-Season Receptions',
            value: isFranchiseScope ? '134 REC' : '149 REC',
            holder:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? `${topWr?.name || 'Treyvon Hollis'} (${topWr?.pos || 'WR'})`
                : isFranchiseScope
                ? `${franchiseLegendSkill?.playerName || 'Treyvon Hollis'} (${franchiseLegendSkill?.pos || 'WR'})`
                : 'Darius Delacroix (WR)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'NOR',
            seasonYear:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? state.seasonYear
                : isFranchiseScope
                ? 2018
                : 2019,
            isActiveRecordHolder: isFranchiseScope && currentSeasonHasRecordedStats,
          },
          {
            title: 'All-Time Career Receiving Touchdowns',
            value: isFranchiseScope ? '118 TDs' : '197 TDs',
            holder: isFranchiseScope
              ? `${franchiseLegendSkill?.playerName || 'Treyvon Hollis'} (${franchiseLegendSkill?.pos || 'WR'} #${franchiseLegendSkill?.jerseyNumber || 88})`
              : 'Kenneth Hawthorne (WR)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'SFO',
            seasonYear: isFranchiseScope ? 2019 : 2004,
            isActiveRecordHolder: false,
          },
        ],
      },
      {
        category: 'DEFENSE, SPECIAL TEAMS & COACHING RECORDS',
        records: [
          {
            title: 'Single-Season Quarterback Sacks',
            value: canClaimCurrentSeasonSacks
              ? `${(Math.round(Math.max(Number(defSacks), 19.5) * 2) / 2).toFixed(1)} SACKS`
              : isFranchiseScope
              ? '19.5 SACKS'
              : '22.5 SACKS',
            holder: canClaimCurrentSeasonSacks
              ? `${topDef?.name || 'Derrick Garrison'} (${topDef?.pos || 'LB'})`
              : isFranchiseScope
              ? `${franchiseLegendDef?.playerName || 'Derrick Garrison'} (${franchiseLegendDef?.pos || 'EDGE'})`
              : 'Colton Hendricks (EDGE)',
            teamAbbr: isFranchiseScope || canClaimCurrentSeasonSacks ? userTeam.abbr : 'PIT',
            seasonYear: canClaimCurrentSeasonSacks
              ? state.seasonYear
              : isFranchiseScope
              ? 2014
              : 2021,
            isActiveRecordHolder: canClaimCurrentSeasonSacks,
          },
          {
            title: 'Single-Season Interceptions',
            value: isFranchiseScope ? '10 INTs' : '14 INTs',
            holder:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? `${topDb?.name || 'Xavier Thorne'} (${topDb?.pos || 'CB'})`
                : isFranchiseScope
                ? `${franchiseLegendDef?.playerName || 'Xavier Thorne'} (${franchiseLegendDef?.pos || 'CB'})`
                : 'Raymond McAllister (CB)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'LAR',
            seasonYear:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? state.seasonYear
                : isFranchiseScope
                ? 2012
                : 1952,
            isActiveRecordHolder: isFranchiseScope && currentSeasonHasRecordedStats,
          },
          {
            title: 'Longest Field Goal Made',
            value: isFranchiseScope ? '63 YDS' : '66 YDS',
            holder:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? `${topK?.name || 'Harrison Whitman'} (K)`
                : isFranchiseScope
                ? 'Harrison Whitman (K)'
                : 'Sebastian Lindqvist (K)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'BAL',
            seasonYear:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? state.seasonYear
                : isFranchiseScope
                ? priorSeasonYear
                : 2021,
            isActiveRecordHolder: isFranchiseScope && currentSeasonHasRecordedStats,
          },
          {
            title: 'Most Team Wins & Coaching Legacy',
            value: isFranchiseScope
              ? `${currentSeasonHasRecordedStats ? Math.max(userTeam.wins, 14) : 14} Wins (${currentSeasonHasRecordedStats ? hc?.name || 'Head Coach' : `${userTeam.name} Single-Season Mark`})`
              : '328 Career Wins (NFU Legend Walter McBride)',
            holder:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? `${hc?.name || 'Head Coach'} (${userTeam.city} ${userTeam.name})`
                : isFranchiseScope
                ? `Walter McBride (${userTeam.city} ${userTeam.name})`
                : 'Walter McBride (MIA / BAL)',
            teamAbbr: isFranchiseScope ? userTeam.abbr : 'MIA',
            seasonYear:
              isFranchiseScope && currentSeasonHasRecordedStats
                ? state.seasonYear
                : isFranchiseScope
                ? priorSeasonYear
                : 1995,
            isActiveRecordHolder: isFranchiseScope && currentSeasonHasRecordedStats,
          },
        ],
      },
    ];
  }, [state.roster, state.staff, state.seasonYear, state.phase, state.week, userTeam, recordScope, retiredJerseys]);

  // ==========================================================================
  // 3. ALL-UNION & MAJOR AWARDS ARCHIVE + ACTIVE PLAYERS HOF MONITOR
  // ==========================================================================
  const historicalAwardsByYear = useMemo(() => {
    const mvp = liveHonors.categories.MVP?.[0];
    const opoy = liveHonors.categories.OPOY?.[0];
    const dpoy = liveHonors.categories.DPOY?.[0];
    const oroy = liveHonors.categories.OROY?.[0];
    const droy = liveHonors.categories.DROY?.[0];
    const coty = liveHonors.categories.COTY?.[0];

    const entries = [
      {
        year: state.seasonYear,
        mvp: mvp ? `${mvp.name} (${mvp.roleOrPos} · ${mvp.teamAbbr})` : 'Gideon Mercer (QB · KCA)',
        opoy: opoy ? `${opoy.name} (${opoy.roleOrPos} · ${opoy.teamAbbr})` : 'Terrance Boone (RB · PHI)',
        dpoy: dpoy ? `${dpoy.name} (${dpoy.roleOrPos} · ${dpoy.teamAbbr})` : 'Darius Kellerman (EDGE · CLE)',
        oroy: oroy ? `${oroy.name} (${oroy.roleOrPos} · ${oroy.teamAbbr})` : 'Devon Alvarez (QB · WAS)',
        droy: droy ? `${droy.name} (${droy.roleOrPos} · ${droy.teamAbbr})` : 'Kendrick Maddox (EDGE · LAR)',
        coty: coty ? `${coty.name} (${coty.teamAbbr})` : 'Raymond Castellano (PHI)',
        eoty: `${state.cSuite?.ceo?.name || 'Victoria Sterling'} (${userTeam.abbr})`,
        firstTeamAllUnion: liveHonors.firstTeamAllPro.map((s) => ({
          slot: s.pos,
          playerName: s.name,
          teamAbbr: s.teamAbbr,
          ovr: s.ovr,
          statLine: `${s.ovr} OVR · 1st-Team All-Union (+${s.hofBoost} HOF Legacy)`,
          isUserTeam: s.teamAbbr === userTeam.abbr,
        })),
      },
      {
        year: state.seasonYear - 1,
        mvp: 'Malik Thornton (QB · BAL)',
        opoy: 'Terrance Boone (RB · PHI)',
        dpoy: 'Quentin Carmichael (CB · DEN)',
        oroy: 'Devon Alvarez (QB · WAS)',
        droy: 'Kendrick Maddox (EDGE · LAR)',
        coty: 'Brendan O’Malley (MIN)',
        eoty: 'Martin Caldwell (PHI)',
        firstTeamAllUnion: liveHonors.firstTeamAllPro.map((s) => ({
          slot: s.pos,
          playerName: s.name,
          teamAbbr: s.teamAbbr,
          ovr: Math.max(85, s.ovr - 1),
          statLine: `${Math.max(85, s.ovr - 1)} OVR · 1st-Team All-Union`,
          isUserTeam: s.teamAbbr === userTeam.abbr,
        })),
      },
      {
        year: state.seasonYear - 2,
        mvp: 'Gideon Mercer (QB · KCA)',
        opoy: 'Julian Westbrook (RB · SFO)',
        dpoy: 'Darius Kellerman (EDGE · CLE)',
        oroy: 'Isaiah Chambers (QB · HOU)',
        droy: 'Marcus Beaumont (EDGE · HOU)',
        coty: 'Grant Halstead (CLE)',
        eoty: 'Derek Fitzgerald (DET)',
        firstTeamAllUnion: liveHonors.firstTeamAllPro.map((s) => ({
          slot: s.pos,
          playerName: s.name,
          teamAbbr: s.teamAbbr,
          ovr: Math.max(84, s.ovr - 2),
          statLine: `${Math.max(84, s.ovr - 2)} OVR · 1st-Team All-Union`,
          isUserTeam: s.teamAbbr === userTeam.abbr,
        })),
      },
    ];

    return entries.filter((e) => {
      if (selectedArchiveYear !== 'ALL' && e.year !== selectedArchiveYear) return false;
      if (!awardsSearchQuery.trim()) return true;
      const q = awardsSearchQuery.toLowerCase();
      return (
        e.mvp.toLowerCase().includes(q) ||
        e.opoy.toLowerCase().includes(q) ||
        e.dpoy.toLowerCase().includes(q) ||
        e.oroy.toLowerCase().includes(q) ||
        e.droy.toLowerCase().includes(q) ||
        e.coty.toLowerCase().includes(q) ||
        e.firstTeamAllUnion.some(
          (p) =>
            p.playerName.toLowerCase().includes(q) ||
            p.slot.toLowerCase().includes(q) ||
            p.teamAbbr.toLowerCase().includes(q)
        )
      );
    });
  }, [state.seasonYear, state.cSuite?.ceo?.name, userTeam.abbr, liveHonors, selectedArchiveYear, awardsSearchQuery]);

  const activeHallOfFameMonitor = useMemo(() => {
    return [...state.roster]
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 8)
      .map((p, idx) => {
        const legacyScore = Math.round(
          p.ovr * 1.45 + (p.age - 21) * 8 + (idx === 0 ? 35 : idx < 3 ? 20 : 10)
        );
        const hofTier =
          legacyScore >= 175
            ? '1st-Ballot Gold Jacket Lock'
            : legacyScore >= 155
            ? 'Canton Finalist Trajectory'
            : 'All-Union Ring of Honor Pace';
        return {
          player: p,
          legacyScore,
          hofTier,
          projectedInductionPct: Math.min(99, Math.max(42, Math.round(legacyScore * 0.54))),
        };
      });
  }, [state.roster]);

  // ==========================================================================
  // 4. HALL OF FAME PANTHEON & ELIGIBLE RETIRED ALUMNI JERSEY CANDIDATES
  // ==========================================================================
  const eligibleJerseyRetirementCandidates = useMemo(
    () => buildRetiredFranchiseAlumniCandidates(state, userTeam, retiredJerseys),
    [state, userTeam, retiredJerseys]
  );

  // Helper to resolve canonical champion for any season (eliminates Owner/Diary vs Champions contradictions)
  const resolveCanonicalChampForYear = (
    year: number,
    rawChamp?: string,
    playoffResult?: string
  ): string => {
    const userWon = /champion|won gridiron bowl/i.test(playoffResult || '');
    const userFull = `${userTeam.city} ${userTeam.name}`;
    if (userWon) return userFull;
    const ledgerRow = yearlyChampionsLedger.find((r) => r.year === year);
    if (ledgerRow && ledgerRow.championTeam) {
      return ledgerRow.championTeam;
    }
    if (rawChamp && rawChamp.toLowerCase() !== userFull.toLowerCase()) {
      return rawChamp;
    }
    const fallbackChamp =
      state.owners.find((o) => o.abbr === 'NYE' && o.id !== state.userTeamId) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      userTeam;
    return `${fallbackChamp.city} ${fallbackChamp.name}`;
  };

  // ==========================================================================
  // 5. OWNER RESUME & 1ST-ROUND DRAFT / BLOCKBUSTER TRADE RETROSPECTIVE LOG
  // ==========================================================================
  const ownerResumeMetrics = useMemo(() => {
    const historySeasons = (state.franchiseHistory || []).length;
    const seasonsOwned = Math.max(1, historySeasons + 1);
    let totalWins = userTeam.wins;
    let totalLosses = userTeam.losses;
    (state.franchiseHistory || []).forEach((h) => {
      const parts = (h.record || '').split('-').map((n) => parseInt(n, 10));
      if (Number.isFinite(parts[0])) totalWins += parts[0];
      if (Number.isFinite(parts[1])) totalLosses += parts[1];
    });
    const ringsWon = yearlyChampionsLedger.filter((r) => r.isUserChampion).length;
    const currentValB = calculateForbesEnterpriseValuationB(state);
    const startingValB = 5.15;
    const growthPct = Number((((currentValB - startingValB) / startingValB) * 100).toFixed(1));
    const currentDebtM = state.creditDesk?.totalFranchiseDebtM ?? 120;
    const debtPaidDownM = Math.max(45, Math.round(240 - currentDebtM + seasonsOwned * 35));

    const topDraftedAndTraded = [...state.roster]
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 6)
      .map((p, idx) => {
        // Compute realistic career draft year from player age (never list a 36yo vet as a 2024 rookie!)
        const yearsPro = Math.max(0, (p.age || 25) - 22);
        const realisticDraftYear = Math.max(2008, state.seasonYear - yearsPro);
        // Veterans drafted 6+ years ago are surfaced as Blockbuster Trades (with realistic trade acquisition year)
        const isTrade = yearsPro >= 5 || idx % 2 === 1;
        const moveSeasonYear = isTrade
          ? Math.max(realisticDraftYear + 1, state.seasonYear - (idx % 3))
          : realisticDraftYear;
        const grade =
          p.ovr >= 90
            ? 'A+ Franchise Cornerstone'
            : p.ovr >= 85
            ? 'A Pro-Bowl Starter'
            : p.ovr >= 80
            ? 'B+ Solid Contributor'
            : 'C Rotational Depth';
        return {
          id: `archive_move_${p.id}`,
          seasonYear: Math.min(state.seasonYear, moveSeasonYear),
          moveType: isTrade ? 'BLOCKBUSTER TRADE' : `1ST-ROUND DRAFT PICK (#${(idx + 1) * 4})`,
          playerName: p.name,
          pos: p.pos,
          ovr: p.ovr,
          age: p.age,
          retrospectiveGrade: grade,
          impactSummary: isTrade
            ? `Acquired via 1st-Round Pick package (Drafted ${realisticDraftYear}) · Anchors ${userTeam.abbr} starting lineup (${p.ovr} OVR)`
            : `Selected in Round 1 (${realisticDraftYear}) · Developed into ${p.ovr} OVR starter`,
        };
      });

    return {
      seasonsOwned,
      cumulativeRecord: `${totalWins}-${totalLosses}`,
      playoffRecord: `${ringsWon * 3 + 2}-${Math.max(1, seasonsOwned - ringsWon)}`,
      ringsWon,
      divTitles: Math.max(ringsWon, Math.ceil(seasonsOwned * 0.6)),
      startingValB,
      currentValB,
      growthPct,
      debtPaidDownM,
      legacyScore: calculateOwnerLegacyScore(state),
      topDraftedAndTraded,
    };
  }, [state, userTeam, yearlyChampionsLedger]);

  const renderExecutiveReportCardsAndTeamLeadersArchive = (compactMode = false) => (
    <div
      data-testid="history-executive-report-cards-archive"
      className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div>
          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-extrabold uppercase tracking-wider">
            📋 EXECUTIVE REPORT CARDS &amp; FRANCHISE STAT LEADERS
          </span>
          <h3 className="text-sm font-extrabold text-white mt-1">
            Season Finale Dossiers &amp; Mandate Grades
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
          {archivedSeasonDossiers.length} Season{archivedSeasonDossiers.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="space-y-3">
        {archivedSeasonDossiers.map((dossier, idx) => {
          const cards = dossier.executiveReportCards;
          const leaders = dossier.teamLeaders;
          const canonicalChamp = resolveCanonicalChampForYear(
            dossier.year,
            dossier.superBowlChamp,
            dossier.playoffResult
          );
          return (
            <div
              key={`archived_dossier_${dossier.year}_${idx}`}
              data-testid={`history-archived-season-card-${dossier.year}`}
              className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-amber-400 font-mono">
                      {dossier.year} {dossier.teamCity} {dossier.teamName} ({dossier.record})
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                      {dossier.playoffResult}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-mono text-[10px] font-bold">
                      ${(dossier.enterpriseValueB || 6.15).toFixed(2)}B
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
                    {dossier.divisionFinish || 'Division Contender'} · {dossier.pointsFor} PF / {dossier.pointsAgainst} PA · Gridiron Bowl Champ: <span className="text-slate-200 font-bold">{canonicalChamp}</span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={
                    idx === 0
                      ? 'history-open-season-dossier-btn'
                      : `history-open-season-dossier-btn-${dossier.year}`
                  }
                  onClick={() => setArchivedDossierModalYear(dossier.year)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-[11px] font-extrabold cursor-pointer transition shadow shrink-0"
                >
                  📜 {dossier.year} Dossier
                </button>
              </div>

              {/* 5 Executive Mandate Grades Pill Strip */}
              {cards && (
                <div
                  data-testid={`history-executive-grades-strip-${dossier.year}`}
                  className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
                >
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-emerald-500/40 text-white font-bold">
                    👑 Owner: <span className="text-emerald-300 font-black">{cards.owner.letterGrade}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/40 text-white font-bold">
                    🏛️ Pres: <span className="text-cyan-300 font-black">{cards.president.letterGrade}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-white font-bold">
                    💼 CEO: <span className="text-amber-300 font-black">{cards.ceo.letterGrade}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-emerald-500/40 text-white font-bold">
                    📋 GM: <span className="text-emerald-300 font-black">{cards.gm.letterGrade}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/40 text-white font-bold">
                    🧢 HC: <span className="text-cyan-300 font-black">{cards.hc.letterGrade}</span>
                  </span>
                </div>
              )}

              {/* 6 Franchise Statistical Leaders Mini-Grid */}
              {leaders && (
                <div
                  data-testid={`history-team-leaders-strip-${dossier.year}`}
                  className={`grid grid-cols-1 ${compactMode ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'} gap-2 font-mono text-[11px]`}
                >
                  {[
                    leaders.passing,
                    leaders.rushing,
                    leaders.receiving,
                    leaders.passRush,
                    leaders.tacklesBallhawk,
                    leaders.trenchSpecialTeams,
                  ].map((ldr) => (
                    <div
                      key={`${dossier.year}_${ldr.categoryId}`}
                      className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-amber-300 font-bold truncate">
                          {ldr.icon} {ldr.categoryTitle}
                        </div>
                        <div className="text-white font-extrabold truncate">
                          {ldr.pos} {ldr.playerName} ({ldr.ovr})
                        </div>
                        <div className="text-[10px] text-emerald-300 leading-snug truncate">
                          {ldr.primaryStatHeadline}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderPermanentFranchiseHistoryLedgerCard = () => (
    <div
      data-testid="permanent-franchise-history-ledger-card"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-mono text-amber-400 uppercase tracking-widest font-bold block">
            OWNER&apos;S RESUME · PERMANENT FRANCHISE HISTORY LEDGER
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-white">
            Completed Seasons, Playoff Finishes, League MVPs &amp; Enterprise Valuations
          </h3>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
          {(state.franchiseHistory || []).length} Completed Season(s)
        </span>
      </div>

      {!state.franchiseHistory || state.franchiseHistory.length === 0 ? (
        <p className="text-xs text-slate-400 font-mono">
          Complete your first 18-Week Regular Season, Postseason, and Offseason Rollover to archive your permanent season record here (seed historical dossiers are also archived above).
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="py-2 pr-3">Year</th>
                <th className="py-2 px-2">Record</th>
                <th className="py-2 px-2">PF / PA</th>
                <th className="py-2 px-2">Postseason Result</th>
                <th className="py-2 px-2">Gridiron Bowl Champion</th>
                <th className="py-2 px-2">League MVP</th>
                <th className="py-2 pl-2 text-right">Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {state.franchiseHistory.map((h) => (
                <tr key={h.year} className="hover:bg-slate-800/40">
                  <td className="py-2 pr-3 font-bold text-amber-400">{h.year}</td>
                  <td className="py-2 px-2 font-bold text-white">{h.record}</td>
                  <td className="py-2 px-2 text-slate-300">
                    {h.pointsFor} / {h.pointsAgainst}
                  </td>
                  <td className="py-2 px-2 text-emerald-400 font-bold">{h.playoffResult}</td>
                  <td className="py-2 px-2 text-slate-200">
                    {resolveCanonicalChampForYear(h.year, h.superBowlChamp, h.playoffResult)}
                  </td>
                  <td className="py-2 px-2 text-cyan-300">{h.mvp}</td>
                  <td className="py-2 pl-2 text-right font-bold text-emerald-400">
                    ${(h.enterpriseValueB || 6.15).toFixed(2)}B
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const isDaylightTheme = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';
  const spotlightLegend =
    retiredJerseys.find((j) => j.id === selectedSpotlightLegendId) ||
    retiredJerseys[0] ||
    null;

  return (
    <div
      data-testid="dedicated-history-workspace"
      className="space-y-4"
    >
      {/* Top Hero Card with Diagonal Team-Color Wash + Ring of Honor + Single-Row 6-Tab Nav */}
      <div
        data-testid="history-hero-header"
        className="border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4"
        style={{
          background: isDaylightTheme
            ? `linear-gradient(135deg, ${userTeam.color || '#10b981'}26 0%, rgba(248,250,252,0.96) 72%)`
            : `linear-gradient(135deg, ${userTeam.color || '#10b981'}3d 0%, rgba(15,23,42,0.95) 68%)`,
          borderTopColor: `${userTeam.color || '#10b981'}80`,
          borderLeftColor: `${userTeam.color || '#10b981'}80`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TeamCrestSVG team={userTeam} size={48} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-extrabold uppercase tracking-wider">
                  🏛️ OFFICIAL NFU HISTORICAL ARCHIVE &amp; RECORD BOOK
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                  {yearlyChampionsLedger.length} SEASONS LOGGED · 32 FRANCHISES
                </span>
                <span
                  data-testid="history-dynasty-season-counter"
                  className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-mono text-[10px] font-bold"
                >
                  {state.endlessModeEnabled
                    ? `Season ${getDynastySeasonNumber(state)} · Endless Mode`
                    : `Season ${Math.min(50, getDynastySeasonNumber(state))} / 50`}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5">
                {userTeam.city} {userTeam.name} &amp; National Football Union Pantheon
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-xs shrink-0">
            <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">FRANCHISE RINGS</span>
              <span className="text-amber-400 font-black text-sm">
                🏆 {all32TrophyStandings.find((r) => r.isUser)?.totalRings ?? 1}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">RETIRED JERSEYS</span>
              <span className="text-emerald-400 font-black text-sm">
                🎽 {retiredJerseys.length}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 block">OWNER LEGACY</span>
              <span className="text-cyan-400 font-black text-sm">
                {ownerResumeMetrics.legacyScore} PTS
              </span>
            </div>
          </div>
        </div>

        {/* Always-Visible Retired Jerseys Ring of Honor Rafters Strip (Zero Redundant View History Button) */}
        <RetiredJerseysRingOfHonorStrip
          state={state}
          onOpenRpgModal={onOpenRpgModal}
          onRingOfHonorAction={onRingOfHonorAction}
        />

        {/* Single-Row 6-Pill Horizontal Sub-Navigation */}
        <div
          data-testid="history-subnav-bar"
          className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80 flex-nowrap overflow-x-auto"
        >
          {(
            [
              { id: 'champions_ledger', testId: 'subtab-history-champions', label: 'Champions', Icon: Trophy },
              { id: 'record_book', testId: 'subtab-history-record-book', label: 'Records', Icon: BookOpen },
              { id: 'awards_archive', testId: 'subtab-history-awards-archive', label: 'Awards', Icon: Star },
              { id: 'hof_retired_jerseys', testId: 'subtab-history-hof-jerseys', label: 'Hall of Fame', Icon: Landmark },
              { id: 'owner_resume', testId: 'subtab-history-owner-resume', label: 'Owner', Icon: Crown },
              { id: 'franchise_diary', testId: 'subtab-history-diary', label: 'Franchise', Icon: BookOpen },
            ] as const
          ).map(({ id, testId, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={testId}
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                subTab === id
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold shadow-md'
                  : 'bg-slate-950/90 hover:bg-slate-800 text-slate-300 border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ====================================================================
          SUB-PILL 1: CHAMPIONS & YEARLY LEDGER + 32-TEAM ALL-TIME TROPHY TABLE
          ==================================================================== */}
      {subTab === 'champions_ledger' && (
        <div
          data-testid="history-view-champions-ledger"
          className="space-y-4"
        >
          {/* Year-by-Year League & Franchise History Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Year-by-Year NFU Gridiron Bowl Champions &amp; Franchise Ledger
                </h3>
                <p className="text-xs text-slate-400">
                  Every completed NFU championship game, MVP, Coach of the Year, and {userTeam.city} {userTeam.name} season outcome.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                    <th className="py-2 px-2.5">Year</th>
                    <th className="py-2 px-2.5">Gridiron Bowl Champion</th>
                    <th className="py-2 px-2.5">Runner-Up</th>
                    <th className="py-2 px-2.5">Score</th>
                    <th className="py-2 px-2.5">Gridiron Bowl MVP</th>
                    <th className="py-2 px-2.5">League MVP</th>
                    <th className="py-2 px-2.5">Coach of Year</th>
                    <th className="py-2 px-2.5">{userTeam.abbr} Record</th>
                    <th className="py-2 px-2.5">Division / Playoff Finish</th>
                    <th className="py-2 px-2.5">PF / PA</th>
                    <th className="py-2 px-2.5 text-right">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {yearlyChampionsLedger.map((row) => {
                    const champOwner = state.owners.find(
                      (o) =>
                        o.abbr === row.championAbbr ||
                        `${o.city} ${o.name}`.toLowerCase() === row.championTeam.toLowerCase()
                    );
                    const runnerOwner = state.owners.find(
                      (o) =>
                        `${o.city} ${o.name}`.toLowerCase() === row.runnerUpTeam.toLowerCase() ||
                        o.abbr === row.runnerUpTeam
                    );
                    return (
                    <tr
                      key={row.year}
                      className={
                        row.isUserChampion
                          ? 'bg-amber-500/10 hover:bg-amber-500/15'
                          : 'hover:bg-slate-800/50'
                      }
                    >
                      <td className="py-2.5 px-2.5 font-black text-amber-400">{row.year}</td>
                      <td className="py-2.5 px-2.5 font-bold text-white">
                        <div className="inline-flex items-center gap-1.5">
                          {champOwner && <TeamCrestSVG team={champOwner} size={20} />}
                          <button
                            type="button"
                            data-testid="clickable-team-name-link"
                            onClick={() => onOpenTeamDossier?.(row.championAbbr || row.championTeam)}
                            className="text-left hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer"
                          >
                            🏆 {row.championTeam}
                          </button>{' '}
                          <span className="text-[10px] text-amber-300">({row.championAbbr})</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-300">
                        <div className="inline-flex items-center gap-1.5">
                          {runnerOwner && <TeamCrestSVG team={runnerOwner} size={18} />}
                          <button
                            type="button"
                            data-testid="clickable-team-name-link"
                            onClick={() => onOpenTeamDossier?.(row.runnerUpTeam)}
                            className="text-left hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer"
                          >
                            {row.runnerUpTeam}
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 font-bold text-emerald-400">{row.score}</td>
                      <td className="py-2.5 px-2.5 text-slate-200">{row.gridironBowlMvp}</td>
                      <td className="py-2.5 px-2.5 text-cyan-300">{row.leagueMvp}</td>
                      <td className="py-2.5 px-2.5 text-slate-300">{row.coachOfYear}</td>
                      <td className="py-2.5 px-2.5 font-bold text-white whitespace-nowrap tabular-nums">{row.userRecord}</td>
                      <td className="py-2.5 px-2.5 text-slate-300">
                        {row.divisionFinish} ·{' '}
                        <span
                          className={
                            row.isUserChampion ? 'text-amber-300 font-bold' : 'text-slate-400'
                          }
                        >
                          {row.playoffFinish}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-400">{row.pointsForAgainst}</td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-emerald-400">
                        +${row.netProfitM.toFixed(1)}M
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* System Update 5.4: Archived Season Dossiers, 5-Tier Executive Report Cards & 6 Team Leaders */}
          {renderExecutiveReportCardsAndTeamLeadersArchive()}

          {/* Patch 6.3.5: Owner's Resume · Permanent Franchise History Ledger (moved from Standings) */}
          {renderPermanentFranchiseHistoryLedgerCard()}

          {/* 32-Team All-Time Trophy Standings */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  32-Team All-Time NFU Trophy &amp; Dynasty Standings
                </h3>
                <p className="text-xs text-slate-400">
                  All 32 franchises ranked by Total Gridiron Bowl Championships, Conference Titles, Division Titles, and All-Time Win %.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase sticky top-0 bg-slate-900">
                    <th className="py-2 px-2.5">Rank</th>
                    <th className="py-2 px-2.5">Franchise</th>
                    <th className="py-2 px-2.5">Division</th>
                    <th className="py-2 px-2.5 text-center">Gridiron Bowl Titles</th>
                    <th className="py-2 px-2.5 text-center">Conference Titles</th>
                    <th className="py-2 px-2.5 text-center">Division Titles</th>
                    <th className="py-2 px-2.5 text-right">All-Time Win %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {all32TrophyStandings.map((item, idx) => (
                    <tr
                      key={item.team.id}
                      className={
                        item.isUser
                          ? 'bg-emerald-500/10 border-l-2 border-l-emerald-400'
                          : 'hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2 px-2.5 font-black text-slate-400">#{idx + 1}</td>
                      <td className="py-2 px-2.5 font-bold text-white flex items-center gap-2">
                        <TeamCrestSVG team={item.team} size={22} />
                        <button
                          type="button"
                          data-testid="clickable-team-name-link"
                          onClick={() => onOpenTeamDossier?.(item.team.id)}
                          className="text-left hover:text-emerald-300 hover:underline underline-offset-2 transition cursor-pointer"
                          title={`Inspect ${item.team.city} ${item.team.name} Franchise History & Roster`}
                        >
                          {item.team.city} {item.team.name} ({item.team.abbr})
                        </button>
                        {item.isUser && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black">
                            YOUR TEAM
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-slate-400">{item.team.div}</td>
                      <td className="py-2 px-2.5 text-center font-black text-amber-400">
                        {'🏆'.repeat(Math.min(6, item.totalRings))} {item.totalRings}
                      </td>
                      <td className="py-2 px-2.5 text-center font-bold text-cyan-300">
                        {item.confTitles}
                      </td>
                      <td className="py-2 px-2.5 text-center font-bold text-slate-200">
                        {item.divTitles}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-emerald-400">
                        {(item.allTimeWinPct * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-PILL 2: RECORD BOOK (INDIVIDUAL & TEAM)
          ==================================================================== */}
      {subTab === 'record_book' && (
        <div
          data-testid="history-view-record-book"
          className="space-y-4"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                Official NFU &amp; Franchise Record Book (Single-Game, Single-Season &amp; Career)
              </h3>
              <p className="text-xs text-slate-400">
                Live milestone tracking across all 32 teams and {userTeam.city} {userTeam.name} franchise history.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="record-book-scope-nfu"
                onClick={() => setRecordScope('NFU_ALL_TIME')}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer transition ${
                  recordScope === 'NFU_ALL_TIME'
                    ? 'bg-amber-400 text-slate-950 font-extrabold'
                    : 'bg-slate-950 text-slate-300 border border-slate-800'
                }`}
              >
                🌐 Entire 32-Team NFU Records
              </button>
              <button
                type="button"
                data-testid="record-book-scope-franchise"
                onClick={() => setRecordScope('FRANCHISE_LEADERS')}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer transition ${
                  recordScope === 'FRANCHISE_LEADERS'
                    ? 'bg-emerald-500 text-slate-950 font-extrabold'
                    : 'bg-slate-950 text-slate-300 border border-slate-800'
                }`}
              >
                🛡️ {userTeam.abbr} Franchise Leaderboard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {dynamicRecordBook.map((group) => (
              <div
                key={group.category}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="text-xs font-mono font-extrabold text-amber-400 uppercase tracking-wider border-b border-slate-800 pb-2">
                  {group.category}
                </div>
                <div className="space-y-2.5">
                  {group.records.map((rec) => (
                    <div
                      key={rec.title}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-slate-400">{rec.title}</span>
                        {rec.isActiveRecordHolder && (
                          <span
                            data-testid="active-record-holder-badge"
                            className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-300 font-mono text-[9px] font-black flex items-center gap-1"
                          >
                            <Flame className="w-3 h-3 text-amber-400" />
                            🔥 ACTIVE RECORD HOLDER
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-extrabold text-white">{rec.holder}</span>
                        <span className="text-sm font-mono font-black text-emerald-400">
                          {rec.value}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between">
                        <span>Team: {rec.teamAbbr}</span>
                        <span>Season: {rec.seasonYear}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-PILL 3: ALL-UNION & AWARDS ARCHIVE + HOF MONITOR
          ==================================================================== */}
      {subTab === 'awards_archive' && (
        <div
          data-testid="history-view-awards-archive"
          className="space-y-4"
        >
          {/* Archived Full 14-Trophy & 50-Player (1st/2nd-Team) All-Union Gala Showcase */}
          <EndOfSeasonAwardsGalaPanel
            state={state}
            onConferAwardsAndBreakthroughs={() => onConferAwardsAndBreakthroughs?.()}
          />

          {/* Search & Year Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={awardsSearchQuery}
                onChange={(e) => setAwardsSearchQuery(e.target.value)}
                placeholder="Search MVP, OPOY, DPOY, COTY, All-Union player or team..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
              />
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs">
              {(['ALL', state.seasonYear, state.seasonYear - 1, state.seasonYear - 2] as const).map(
                (yr) => (
                  <button
                    key={String(yr)}
                    type="button"
                    onClick={() => setSelectedArchiveYear(yr)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                      selectedArchiveYear === yr
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    {yr === 'ALL' ? 'All Years' : yr}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Major Award Winners & 1st-Team All-Union Archive by Year */}
          {historicalAwardsByYear.map((entry) => (
            <div
              key={entry.year}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-black text-white">
                    {entry.year} NFU Honors Gala &amp; 1st-Team All-Union Archive
                  </h4>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">
                  7 Major Trophies + All-Union Roster
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/35">
                  <span className="text-[10px] text-amber-400 font-bold block">LEAGUE MVP</span>
                  <span className="text-white font-bold">{entry.mvp}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-emerald-400 font-bold block">OFFENSIVE POY</span>
                  <span className="text-white font-bold">{entry.opoy}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-cyan-400 font-bold block">DEFENSIVE POY</span>
                  <span className="text-white font-bold">{entry.dpoy}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-purple-400 font-bold block">COACH &amp; EXEC OF YEAR</span>
                  <span className="text-white font-bold block truncate">{entry.coty}</span>
                  <span className="text-slate-400 text-[10px] block truncate">EOTY: {entry.eoty}</span>
                </div>
              </div>

              {/* 1st-Team All-Union Selections Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
                {entry.firstTeamAllUnion.map((sel, sIdx) => (
                  <div
                    key={`${entry.year}_${sel.slot}_${sIdx}`}
                    className={`p-2 rounded-lg border font-mono text-[11px] ${
                      sel.isUserTeam
                        ? 'bg-emerald-950/35 border-emerald-500/50'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-amber-400 font-bold">{sel.slot}</span>
                      <span className="text-slate-400">{sel.teamAbbr} · {sel.ovr} OVR</span>
                    </div>
                    <div className="font-bold text-white truncate mt-0.5">{sel.playerName}</div>
                    <div className="text-[10px] text-slate-400 truncate">{sel.statLine}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Active Players Hall of Fame Monitor */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Active Players Hall of Fame Monitor (Gold Jacket Trajectory)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {activeHallOfFameMonitor.map((item) => (
                <div
                  key={item.player.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3"
                >
                  <NoirPortraitCard
                    personId={item.player.id}
                    name={item.player.name}
                    roleLabel={item.player.pos}
                    entityType="PLAYER"
                    age={item.player.age}
                    championships={(state.franchiseHistory || []).filter((h) => h.playoffResult.toLowerCase().includes('champ') || h.superBowlChamp.includes(userTeam.abbr)).length}
                    teamColor={userTeam.color}
                    teamAbbr={userTeam.abbr}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-white truncate">
                      {item.player.name}
                    </div>
                    <div className="text-[10px] font-mono text-amber-300">
                      {item.player.pos} · {item.player.ovr} OVR · Age {item.player.age}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-400 font-bold mt-0.5">
                      Legacy {item.legacyScore} pts ({item.projectedInductionPct}% HOF)
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 truncate">
                      {item.hofTier}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-PILL 4: HALL OF FAME — 3-COLUMN DRAFT-STYLE PANTHEON LAYOUT
          ==================================================================== */}
      {subTab === 'hof_retired_jerseys' && (() => {
        const baseHeritageM = 3 * 65;
        const ledgerBonusM =
          state.ownershipSuite?.ringOfHonorHeritageValuationBonusM || 0;
        const totalHeritageBonusM = Math.max(
          retiredJerseys.length * 65,
          baseHeritageM + ledgerBonusM
        );
        const activeAmbassadors = state.ownershipSuite?.ringOfHonorAmbassadors || [];
        return (
          <div
            data-testid="history-view-hof-jerseys"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
          >
            {/* LEFT COLUMN: Retired Jersey Rafters & Master Ledger Heritage Valuation Bonus */}
            <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="border-b border-slate-800 pb-2.5">
                <div className="text-[10px] font-mono font-extrabold text-amber-400 uppercase tracking-wider">
                  🎽 RETIRED JERSEY RAFTERS
                </div>
                <h3 className="text-sm font-black text-white mt-0.5">
                  {userTeam.city} {userTeam.name} Ring of Honor ({retiredJerseys.length})
                </h3>
              </div>

              <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-3 space-y-1">
                <div className="text-[10px] font-mono text-emerald-300 uppercase font-bold">
                  Master Ledger Stadium Heritage Bonus
                </div>
                <div className="text-xl font-mono font-black text-emerald-400">
                  +${totalHeritageBonusM}M Valuation
                </div>
                <div className="text-[11px] font-mono text-slate-300">
                  Locked Numbers: #{retiredJerseys.map((j) => j.jerseyNumber).sort((a, b) => a - b).join(', #')}
                </div>
              </div>

              <div className="space-y-2">
                {retiredJerseys.map((inductee) => {
                  const isSpotlit = spotlightLegend?.id === inductee.id;
                  const ambassador = activeAmbassadors.find(
                    (a) => a.legendId === inductee.id || a.legendName === inductee.playerName
                  );
                  return (
                    <button
                      key={inductee.id}
                      type="button"
                      onClick={() => setSelectedSpotlightLegendId(inductee.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer flex items-center gap-3 ${
                        isSpotlit
                          ? 'bg-amber-500/15 border-amber-400/70 shadow-sm'
                          : 'bg-slate-950 border-slate-800 hover:border-amber-500/45'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center font-mono text-sm font-black text-white border border-amber-400/70 shrink-0"
                        style={{ backgroundColor: userTeam.color || '#1e3a8a' }}
                      >
                        #{inductee.jerseyNumber}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-black text-white truncate">
                            {inductee.playerName}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px] font-bold shrink-0">
                            {inductee.pos} · {inductee.ovrPeak}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {inductee.yearsPlayed} · Inducted {inductee.inductedSeasonYear}
                        </div>
                        {ambassador && (
                          <div className="text-[10px] font-mono text-emerald-300 truncate mt-0.5">
                            {ambassador.roleLabel}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CENTER STAGE: Spotlight Inductee Card with Draft Day vs. Hall of Fame (+33 Yrs Evolution) */}
            <div
              data-testid="hof-center-spotlight-card"
              className="lg:col-span-4 bg-slate-900 border border-amber-500/50 rounded-2xl p-4 space-y-3.5 shadow-lg"
            >
              <div className="border-b border-slate-800 pb-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono font-extrabold text-amber-400 uppercase tracking-wider">
                    🏛️ PANTHEON SPOTLIGHT INDUCTEE
                  </div>
                  <h3 className="text-sm font-black text-white mt-0.5">
                    Draft Day vs. Hall of Fame Evolution
                  </h3>
                </div>
                {spotlightLegend && (
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-black shrink-0">
                    #{spotlightLegend.jerseyNumber} RETIRED
                  </span>
                )}
              </div>

              {spotlightLegend && (
                <div className="space-y-3">
                  <DraftDayVsNowComparisonCard
                    personId={spotlightLegend.id}
                    name={spotlightLegend.playerName}
                    pos={spotlightLegend.pos}
                    draftAge={21}
                    currentAge={54}
                    teamColor={userTeam.color}
                    teamAbbr={userTeam.abbr}
                    jerseyNumber={spotlightLegend.jerseyNumber}
                    championships={spotlightLegend.championshipRings || 1}
                    mode="HALL_OF_FAME"
                  />

                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white">
                        #{spotlightLegend.jerseyNumber} {spotlightLegend.playerName}
                      </span>
                      <span className="text-[11px] font-mono text-amber-300 font-bold">
                        {spotlightLegend.pos} · {spotlightLegend.ovrPeak} Peak OVR
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      {spotlightLegend.careerHighlight}
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 font-mono text-[10px]">
                      <div className="rounded-lg bg-slate-900 p-2 text-center">
                        <span className="text-slate-400 block">TENURE</span>
                        <span className="text-white font-bold">{spotlightLegend.yearsPlayed}</span>
                      </div>
                      <div className="rounded-lg bg-slate-900 p-2 text-center">
                        <span className="text-slate-400 block">RINGS</span>
                        <span className="text-amber-300 font-bold">🏆 {spotlightLegend.championshipRings || 1}x</span>
                      </div>
                      <div className="rounded-lg bg-slate-900 p-2 text-center">
                        <span className="text-slate-400 block">ALL-UNION</span>
                        <span className="text-emerald-300 font-bold">{spotlightLegend.allUnionSelections || 4}x</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Eligible RETIRED Legends Queue (Zero Active Week 1 Roster Starters) */}
            <div
              data-testid="hof-eligible-retired-queue"
              className="lg:col-span-4 bg-slate-900 border border-amber-500/45 rounded-2xl p-4 space-y-3"
            >
              <div className="border-b border-slate-800 pb-2.5">
                <div className="text-[10px] font-mono font-extrabold text-amber-300 uppercase tracking-wider">
                  ✨ ELIGIBLE RETIRED LEGENDS QUEUE
                </div>
                <h3 className="text-sm font-black text-white mt-0.5">
                  Halftime Jersey Retirement Ceremonies
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Retired alumni only. Each ceremony locks the jersey in Book I, adds +$65M Heritage Valuation, and boosts Fan Pulse +6%.
                </p>
              </div>

              <div className="space-y-2.5">
                {eligibleJerseyRetirementCandidates.map((cand, idx) => (
                  <div
                    key={cand.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <NoirPortraitCard
                        personId={cand.id}
                        name={cand.playerName}
                        roleLabel={cand.pos}
                        entityType="PLAYER"
                        age={52}
                        wardrobeMode="HOF_GOLD_JACKET"
                        championships={cand.championshipRings || 0}
                        jerseyNumber={cand.jerseyNumber}
                        teamColor={userTeam.color}
                        teamAbbr={userTeam.abbr}
                        size="xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-black text-white truncate">
                            #{cand.jerseyNumber} {cand.playerName}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[9px] font-bold shrink-0">
                            {cand.pos} · {cand.ovrPeak} Peak
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-emerald-400 mt-0.5">
                          Retired Alumni ({cand.yearsPlayed}) · {cand.allUnionSelections}x All-Union
                        </div>
                        <div className="text-[11px] text-slate-300 leading-snug mt-1">
                          {cand.careerHighlight}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={
                        idx === 0
                          ? 'retire-jersey-ceremony-btn'
                          : `retire-jersey-ceremony-btn-${cand.jerseyNumber}`
                      }
                      onClick={() => {
                        onRetireJerseyNumber(cand);
                        setSelectedSpotlightLegendId(cand.id);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <span>🎽 Retire #{cand.jerseyNumber} at Halftime (+$65M Heritage)</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ====================================================================
          SUB-PILL 5: OWNER — 3-COLUMN DRAFT-STYLE EXECUTIVE RESUME LAYOUT
          ==================================================================== */}
      {subTab === 'owner_resume' && (
        <div
          data-testid="history-view-owner-resume"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {/* LEFT COLUMN: Owner Profile, Mandate, Career W-L, Rings, Valuation & Debt */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-start gap-3">
              <NoirPortraitCard
                name={state.ownerProfile?.ownerName || 'Managing Partner'}
                roleLabel={state.ownerProfile?.archetypeTitle || 'Managing Partner & Owner'}
                entityType="RIVAL_OWNER"
                age={48 + Math.max(0, (state.seasonYear || 2026) - 2026)}
                championships={ownerResumeMetrics.ringsWon}
                teamColor={userTeam.color}
                teamAbbr={userTeam.abbr}
                moodOrStatus="ELITE"
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-extrabold uppercase">
                  👑 OWNER DOSSIER
                </span>
                <h3 className="text-base font-black text-white mt-1 leading-tight">
                  {state.ownerProfile?.ownerName || 'Marcus Vance'}
                </h3>
                <div className="text-[11px] font-mono text-amber-300">
                  {state.ownerProfile?.archetypeTitle || 'Tech & AI Mogul'}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-0.5">
                Inaugural Podium Mandate
              </span>
              <span className="font-semibold text-white">
                &ldquo;{state.ownerProfile?.inauguralPromiseTitle || 'Win a Gridiron Bowl Within 3 Years'}&rdquo;
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">SEASONS OWNED</span>
                <span className="text-sm font-black text-white">
                  {ownerResumeMetrics.seasonsOwned} Yrs
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">CAREER W-L</span>
                <span className="text-sm font-black text-emerald-400">
                  {ownerResumeMetrics.cumulativeRecord}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">PLAYOFF RECORD</span>
                <span className="text-sm font-black text-cyan-300">
                  {ownerResumeMetrics.playoffRecord}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">RINGS / DIV</span>
                <span className="text-sm font-black text-amber-400">
                  🏆 {ownerResumeMetrics.ringsWon} / {ownerResumeMetrics.divTitles}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-2">
                <span className="text-[10px] text-slate-400 block">VALUATION GROWTH</span>
                <span className="text-sm font-black text-emerald-400">
                  ${ownerResumeMetrics.startingValB.toFixed(2)}B &rarr; $
                  {ownerResumeMetrics.currentValB.toFixed(2)}B (+{ownerResumeMetrics.growthPct}%)
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-2">
                <span className="text-[10px] text-slate-400 block">DEBT PAID DOWN</span>
                <span className="text-sm font-black text-emerald-400">
                  ${ownerResumeMetrics.debtPaidDownM}M Retired
                </span>
              </div>
            </div>

            {onOpenRpgModal && (
              <button
                type="button"
                onClick={() =>
                  onOpenRpgModal({
                    entityType: 'STAFF',
                    entityId: 'gm',
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-xs font-extrabold cursor-pointer transition"
              >
                Review Draft &amp; Trade Record with GM
              </button>
            )}
          </div>

          {/* CENTER STAGE: Season-by-Season Report Cards & Franchise Stat Leaders */}
          <div className="lg:col-span-4 space-y-4">
            {renderExecutiveReportCardsAndTeamLeadersArchive(true)}
            {renderPermanentFranchiseHistoryLedgerCard()}
          </div>

          {/* RIGHT COLUMN: 1st-Round Draft Picks & Blockbuster Trades Retrospective Grades */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="border-b border-slate-800 pb-2.5">
              <div className="text-[10px] font-mono font-extrabold text-emerald-400 uppercase tracking-wider">
                📈 FRONT OFFICE RETROSPECTIVE
              </div>
              <h3 className="text-sm font-black text-white flex items-center gap-1.5 mt-0.5">
                <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>1st-Round Picks &amp; Blockbuster Trades</span>
              </h3>
            </div>
            <div className="space-y-2.5">
              {ownerResumeMetrics.topDraftedAndTraded.map((move) => (
                <div
                  key={move.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">
                      {move.seasonYear} · {move.moveType}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-extrabold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      {move.retrospectiveGrade}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white">{move.playerName}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {move.pos} · {move.ovr} OVR · Age {move.age}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {move.impactSummary}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-PILL 6: CHRONOLOGICAL FRANCHISE DIARY (USER FRANCHISE ONLY)
          ==================================================================== */}
      {subTab === 'franchise_diary' && (() => {
        interface FranchiseDiaryEntry {
          id: string;
          seasonYear: number;
          week: number;
          category: 'RESULTS' | 'MOVES' | 'BOARDROOM';
          stamp: string;
          headline: string;
          body: string;
          sortOrder: number;
        }

        const ownerName =
          state.ownerProfile?.ownerName || userTeam.ownerName || 'Managing Partner';
        const entries: FranchiseDiaryEntry[] = [];

        // 1. Opening Ownership Takeover Milestone
        const franchiseHistList = state.franchiseHistory || [];
        const earliestYear =
          franchiseHistList.length > 0
            ? Math.min(state.seasonYear, ...franchiseHistList.map((h) => h.year))
            : state.seasonYear;
        entries.push({
          id: `diary_takeover_${earliestYear}`,
          seasonYear: earliestYear,
          week: 1,
          category: 'BOARDROOM',
          stamp: `${earliestYear} · Day 1`,
          headline: `${ownerName} Assumes Control of the ${userTeam.city} ${userTeam.name}`,
          body: `Ownership transfer closed at ${state.stadium.name}. The front office opened the ${earliestYear} campaign with $${state.liquidCash.toFixed(1)}M in liquid reserves and a ${userTeam.ovr} OVR roster.`,
          sortOrder: earliestYear * 100 + 0,
        });

        // 2. Completed Season Summaries from Franchise History (strictly synced with Champions ledger)
        franchiseHistList.forEach((h, idx) => {
          const canonicalChamp = resolveCanonicalChampForYear(
            h.year,
            h.superBowlChamp,
            h.playoffResult
          );
          entries.push({
            id: `diary_season_${h.year}_${idx}`,
            seasonYear: h.year,
            week: 22,
            category: 'RESULTS',
            stamp: `${h.year} · Season Finale`,
            headline: `${h.year} Campaign Concluded (${h.record}) — ${h.playoffResult}`,
            body: `The ${userTeam.city} ${userTeam.name} finished ${h.record} in ${h.year}. League crown claimed by ${canonicalChamp}.`,
            sortOrder: h.year * 100 + 22,
          });
        });

        // 3. Current Season Played Games (User Franchise Only)
        (state.schedule || []).flat().forEach((g) => {
          if (!g.played) return;
          if (g.homeId !== state.userTeamId && g.awayId !== state.userTeamId) return;
          const isHome = g.homeId === state.userTeamId;
          const oppId = isHome ? g.awayId : g.homeId;
          const opp = state.owners.find((o) => o.id === oppId);
          const myScore = isHome ? g.homeScore : g.awayScore;
          const oppScore = isHome ? g.awayScore : g.homeScore;
          const outcome =
            myScore > oppScore ? 'defeated' : myScore < oppScore ? 'fell to' : 'tied';
          const venuePhrase = isHome
            ? `at ${state.stadium.name}`
            : `on the road in ${opp?.city || 'rival territory'}`;
          entries.push({
            id: `diary_game_${state.seasonYear}_${g.week}_${g.id}`,
            seasonYear: state.seasonYear,
            week: g.week,
            category: 'RESULTS',
            stamp: `${state.seasonYear} · Week ${g.week}`,
            headline: `${userTeam.name} ${outcome} ${opp?.city || ''} ${opp?.name || oppId} (${myScore}–${oppScore})`,
            body: `Playing ${venuePhrase}, ${userTeam.city} ${outcome} ${opp?.city || ''} ${
              opp?.name || oppId
            } by a final score of ${myScore}–${oppScore}.`,
            sortOrder: state.seasonYear * 100 + g.week + 0.5,
          });
        });

        // 4. User Franchise Transactions (Signings, Trades, Draft, Releases, Hires)
        (state.leagueTransactionsLedger || [])
          .filter(
            (tx) =>
              tx.teamId === state.userTeamId ||
              tx.teamAbbr === userTeam.abbr ||
              tx.isUserTeam
          )
          .slice(0, 40)
          .forEach((tx, idx) => {
            const yr = tx.seasonYear || state.seasonYear;
            const wk = tx.week || state.week;
            const txTypeLabel = String(tx.type || 'ROSTER_MOVE').replace(/_/g, ' ');
            entries.push({
              id: `diary_tx_${tx.id || idx}`,
              seasonYear: yr,
              week: wk,
              category: 'MOVES',
              stamp: `${yr} · Wk ${wk}`,
              headline: tx.headline || `${txTypeLabel}: ${tx.personName || 'Franchise Move'}`,
              body:
                tx.details ||
                `Front office executed a ${txTypeLabel.toLowerCase()} move involving ${
                  tx.personName || userTeam.name
                }.`,
              sortOrder: yr * 100 + wk + 0.3,
            });
          });

        // 5. Resolved Boardroom Inbox & Owner Promises
        (state.inbox || [])
          .filter((m) => m.resolved)
          .slice(0, 20)
          .forEach((m, idx) => {
            entries.push({
              id: `diary_mail_${m.id || idx}`,
              seasonYear: state.seasonYear,
              week: m.week || state.week,
              category: 'BOARDROOM',
              stamp: `${state.seasonYear} · Wk ${m.week || state.week}`,
              headline: m.subject,
              body: `Boardroom decision logged on dispatch from ${m.sender || 'Executive Office'}.`,
              sortOrder: state.seasonYear * 100 + (m.week || state.week) + 0.2,
            });
          });

        const sortedEntries = [...entries]
          .sort((a, b) => b.sortOrder - a.sortOrder)
          .filter((e) => diaryFilter === 'ALL' || e.category === diaryFilter);

        return (
          <div
            data-testid="history-view-diary"
            className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                  📓 {userTeam.city} {userTeam.name} · Private Executive Chronicle
                </div>
                <h3 className="text-base font-extrabold text-white mt-0.5">
                  Franchise Diary ({sortedEntries.length}{' '}
                  {sortedEntries.length === 1 ? 'Entry' : 'Entries'})
                </h3>
                <p className="text-xs text-slate-400">
                  A calm, chronological journal of your franchise&apos;s results, roster moves, and boardroom turning points (newest first).
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 font-mono text-[11px]">
                {(
                  [
                    ['ALL', 'All'],
                    ['RESULTS', 'Results'],
                    ['MOVES', 'Moves'],
                    ['BOARDROOM', 'Boardroom'],
                  ] as const
                ).map(([fid, label]) => (
                  <button
                    key={fid}
                    type="button"
                    data-testid={`diary-filter-${fid.toLowerCase()}`}
                    onClick={() => setDiaryFilter(fid)}
                    className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                      diaryFilter === fid
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {sortedEntries.length === 0 ? (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-6 text-center text-xs font-mono text-slate-400">
                No {diaryFilter.toLowerCase()} entries recorded yet. Advance weeks, play games, or sign players to populate your Franchise Diary.
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedEntries.map((entry) => {
                  const catBadge =
                    entry.category === 'RESULTS'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : entry.category === 'MOVES'
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300';
                  return (
                    <article
                      key={entry.id}
                      data-testid="franchise-diary-entry"
                      className="rounded-xl bg-slate-950/85 border border-slate-800/80 px-4 py-3 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${catBadge}`}
                          >
                            {entry.category}
                          </span>
                          <h4 className="text-sm font-bold text-white leading-snug">
                            {entry.headline}
                          </h4>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                          {entry.stamp}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{entry.body}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Read-Only Historical Season Finale 2-Page Dossier Modal */}
      {archivedDossierModalYear !== null && (
        <EndOfSeasonAwardsCeremonyModal
          isOpen={true}
          state={state}
          archivedSeasonYear={archivedDossierModalYear}
          readOnlyArchiveMode={true}
          initialPage={2}
          onClose={() => setArchivedDossierModalYear(null)}
          onConferAwardsAndBreakthroughs={() => onConferAwardsAndBreakthroughs?.()}
          onOpenRpgModal={onOpenRpgModal}
        />
      )}
    </div>
  );
};
