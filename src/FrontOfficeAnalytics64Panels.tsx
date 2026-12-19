import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  HeartPulse,
  MessageSquare,
  Shield,
  Sliders,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CSuiteExecutive,
  LeagueState,
  Player,
  RpgNpcTarget,
  StaffMember,
  UdfaHiddenDevCandidate,
} from './types';
import {
  PlayerDevGraphPoint64,
  PlayerExecutiveAnalytics64,
  StaffStrategyProfile64,
  buildLockerRoomChemistryQuadrantReport,
  buildStaffCohesionMatrixReport,
  computeTeam11PositionLeagueRankings,
} from './executiveDossier64Engine';
import {
  DossierPositionalRatingsAndStats,
  getPlayerCareerArcPhase,
  getStaffCareerArcPhase,
  getSuperAgentNegotiationModifier,
} from './engine';
import { PersonCareerDossierBundle } from './narrative42Engine';
import { DraftDayVsNowComparisonCard, NoirPortraitCard } from './NoirSvgStudio';
import { ComicNoirAvatar } from './ComicNoirAvatar';
import {
  buildLeagueAdvancedAnalytics,
  computeStandalonePlayerGvaFallback,
  formatOrdinalRank,
} from './advancedAnalyticsEngine';

// ============================================================================
// SVG MULTI-SEASON TRAJECTORY MINI LINE GRAPH (TAB 4: SCOUTING & DEV GRAPH)
// ============================================================================

interface MultiSeasonSvgGraphProps {
  title: string;
  subtitle: string;
  points: PlayerDevGraphPoint64[];
  primaryKey: 'ovr' | 'physical' | 'technical';
  secondaryKey?: 'pot';
  primaryColor: string;
  secondaryColor?: string;
}

const MultiSeasonSvgGraph: React.FC<MultiSeasonSvgGraphProps> = ({
  title,
  subtitle,
  points,
  primaryKey,
  secondaryKey,
  primaryColor,
  secondaryColor,
}) => {
  const width = 220;
  const height = 88;
  const padX = 22;
  const padY = 14;
  const minVal = 50;
  const maxVal = 100;

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2);
  const toY = (val: number) =>
    height - padY - ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / (maxVal - minVal)) * (height - padY * 2);

  const primaryPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt[primaryKey]).toFixed(1)}`)
    .join(' ');
  const secondaryPath = secondaryKey
    ? points
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt[secondaryKey]).toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <div
      data-testid={`dev-trajectory-svg-${primaryKey}`}
      className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 space-y-1"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className="font-bold text-slate-200">{title}</span>
        <span className="text-slate-400">{subtitle}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-22 overflow-visible">
        {[60, 75, 90].map((gridV) => (
          <g key={gridV}>
            <line
              x1={padX}
              y1={toY(gridV)}
              x2={width - padX}
              y2={toY(gridV)}
              stroke="#1e293b"
              strokeDasharray="2 2"
              strokeWidth="1"
            />
            <text
              x={2}
              y={toY(gridV) + 3}
              fill="#64748b"
              fontSize="8"
              fontFamily="monospace"
            >
              {gridV}
            </text>
          </g>
        ))}
        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor || '#38bdf8'}
            strokeWidth="1.75"
            strokeDasharray="4 2"
          />
        )}
        <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2.2" />
        {points.map((pt, i) => (
          <g key={pt.seasonYear}>
            <circle cx={toX(i)} cy={toY(pt[primaryKey])} r="3" fill={primaryColor} />
            <text
              x={toX(i)}
              y={toY(pt[primaryKey]) - 6}
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="8.5"
              fontWeight="bold"
              fontFamily="monospace"
            >
              {pt[primaryKey]}
            </text>
            <text
              x={toX(i)}
              y={height - 2}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="8"
              fontFamily="monospace"
            >
              {pt.seasonYear}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

// ============================================================================
// 1A. PERSISTENT LEFT BIO & MEDICAL SIDEBAR FOR 2-PANE PLAYER DOSSIER
// ============================================================================

export interface PlayerDossierLeftSidebar64Props {
  player: Player;
  state: LeagueState;
  analytics: PlayerExecutiveAnalytics64;
  playerDossier: DossierPositionalRatingsAndStats;
  teamColor: string;
  teamAbbr: string;
  moodColor: 'emerald' | 'amber' | 'crimson' | 'sky';
  relationship: number;
  trust: number;
  udfaCandidate?: UdfaHiddenDevCandidate | null;
  onSwitchRpgTarget?: (target: RpgNpcTarget) => void;
}

export const PlayerDossierLeftSidebar64: React.FC<PlayerDossierLeftSidebar64Props> = ({
  player,
  state,
  analytics,
  playerDossier,
  teamColor,
  teamAbbr,
  moodColor,
  relationship,
  trust,
  udfaCandidate,
  onSwitchRpgTarget,
}) => {
  const isUnsignedUdfa =
    Boolean(udfaCandidate) && !playerDossier.isOnActive53 && !playerDossier.isOnPracticeSquad;
  const agentMod = useMemo(() => getSuperAgentNegotiationModifier(player, state), [player, state]);
  const gvaAnalytics = useMemo(() => {
    const report = buildLeagueAdvancedAnalytics(state);
    const found = report.playerById[player.id];
    if (found) return found;
    const fb = computeStandalonePlayerGvaFallback(player);
    return {
      gvaGrade: fb.gvaGrade,
      tier: fb.tier,
      posRank: 0,
      posTotal: 0,
      gp: 0,
    };
  }, [player, state]);

  return (
    <aside
      data-testid="dossier-left-bio-medical-sidebar"
      className="bg-slate-950/95 border border-slate-800 rounded-xl p-3.5 space-y-3 text-xs flex flex-col"
    >
      {/* Header Identity & Procedural Portrait */}
      <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
        <div data-testid="rpg-noir-portrait-container" className="shrink-0">
          <NoirPortraitCard
            personId={player.id}
            name={player.name}
            roleLabel={isUnsignedUdfa ? `${player.pos} · UDFA` : `${player.pos} #${analytics.jerseyNum}`}
            entityType="PLAYER"
            age={player.age}
            championships={
              isUnsignedUdfa
                ? 0
                : (state.franchiseHistory || []).filter(
                    (h) =>
                      h.playoffResult.toLowerCase().includes('champ') ||
                      h.superBowlChamp.includes(teamAbbr)
                  ).length
            }
            wardrobeMode={isUnsignedUdfa ? 'DRAFT_CAP' : 'AUTO'}
            teamColor={teamColor}
            accentColor="#38bdf8"
            jerseyNumber={analytics.jerseyNum}
            isCaptain={isUnsignedUdfa ? false : (player.captainStars || 0) > 0}
            captainStars={isUnsignedUdfa ? 0 : player.captainStars || 1}
            archetypeLabel={
              isUnsignedUdfa && udfaCandidate
                ? udfaCandidate.scoutedTag
                : playerDossier.playstyleArchetype
            }
            moodOrStatus={
              moodColor === 'emerald'
                ? 'ELITE'
                : moodColor === 'crimson'
                ? 'FURIOUS'
                : moodColor === 'amber'
                ? 'TENSE'
                : 'HAPPY'
            }
            size="lg"
            className="!w-24 !h-28"
            teamAbbr={teamAbbr}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
            <span className="font-bold text-cyan-300">#{analytics.jerseyNum}</span>
            <span>·</span>
            <span className="font-bold text-white">{player.pos}</span>
            <span>·</span>
            <span className="text-emerald-400 font-bold tabular-nums">{player.ovr} OVR</span>
            <span className="text-slate-500">/</span>
            <span className="text-sky-300 font-bold tabular-nums">{player.pot} POT</span>
          </div>
          <div className="text-sm font-bold text-white truncate">{player.name}</div>
          <div
            data-testid="dossier-playstyle-badge"
            className="text-[11px] font-mono text-cyan-300 truncate"
          >
            {playerDossier.playstyleArchetype}
          </div>
          <div
            data-testid="dossier-scheme-fit-badge"
            title={playerDossier.schemeFitBadgeLabel}
            className={`text-[10px] font-mono font-bold ${
              playerDossier.schemeFitTier === 'IDEAL'
                ? 'text-emerald-300'
                : playerDossier.schemeFitTier === 'SOLID'
                ? 'text-sky-300'
                : 'text-amber-300'
            }`}
          >
            {playerDossier.schemeFitShortBadge} · {playerDossier.coordinatorSchemeName}
          </div>
          <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
            <span
              data-testid="dossier-gva-grade-badge"
              title={`GVA Positional Grade: ${gvaAnalytics.gvaGrade.toFixed(1)} (${gvaAnalytics.tier.label})${gvaAnalytics.posRank > 0 ? ` · ${formatOrdinalRank(gvaAnalytics.posRank)} of ${gvaAnalytics.posTotal} ${player.pos}s` : ''}`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono text-[10px] font-black tabular-nums ${gvaAnalytics.tier.badgeClasses}`}
            >
              <span>GVA {gvaAnalytics.gvaGrade.toFixed(1)}</span>
              <span className="opacity-85">· {gvaAnalytics.tier.label}</span>
            </span>
            {gvaAnalytics.posRank > 0 && gvaAnalytics.gp > 0 && (
              <span className="text-[10px] font-mono text-slate-400">
                {formatOrdinalRank(gvaAnalytics.posRank)} {player.pos}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Draft Day vs. Now Dynamic-Aging Portrait Comparison */}
      <DraftDayVsNowComparisonCard
        personId={player.id}
        name={player.name}
        pos={player.pos}
        draftAge={
          isUnsignedUdfa
            ? player.age
            : Math.max(20, Math.min(22, player.age - (player.accruedSeasons || 0)))
        }
        currentAge={player.age}
        teamColor={teamColor}
        teamAbbr={teamAbbr}
        jerseyNumber={analytics.jerseyNum}
        championships={
          isUnsignedUdfa
            ? 0
            : (state.franchiseHistory || []).filter(
                (h) =>
                  h.playoffResult.toLowerCase().includes('champ') ||
                  h.superBowlChamp.includes(teamAbbr)
              ).length
        }
        mode="ACTIVE"
      />

      {/* Personal Details Table */}
      <div data-testid="rpg-dossier-bio-contract-strip" className="space-y-1.5">
        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
          Personal Details &amp; Physicals
        </div>
        <div className="divide-y divide-slate-800/70 text-[11px] font-mono">
          {[
            { k: 'Age', v: `${analytics.age} yrs, ${analytics.daysOld} days` },
            { k: 'Date of Birth', v: analytics.dateOfBirth },
            { k: 'Hometown', v: analytics.hometown },
            { k: 'Height / Weight', v: `${analytics.height} · ${analytics.weight}` },
            { k: 'Alma Mater', v: udfaCandidate?.college || analytics.almaMater },
            { k: 'How Acquired', v: isUnsignedUdfa ? `Undrafted Free Agent (${state.seasonYear})` : analytics.acquiredVia },
            {
              k: 'Pro Service',
              v: isUnsignedUdfa
                ? '0 Seasons (Undrafted Rookie)'
                : `${analytics.expYears} Season${analytics.expYears === 1 ? '' : 's'}`,
            },
            ...(isUnsignedUdfa && udfaCandidate
              ? [{ k: 'Scouting Trait', v: udfaCandidate.scoutedTag }]
              : []),
            { k: 'Personality', v: analytics.personalityClass },
            { k: 'Morale', v: `${analytics.moraleEmoji} ${analytics.moraleLabel} (${analytics.moraleScore})` },
          ].map((row) => (
            <div key={row.k} className="py-1 flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">{row.k}</span>
              <span className="text-slate-100 font-semibold text-right truncate">{row.v}</span>
            </div>
          ))}
          <div className="py-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Role Expect.</span>
              <span
                className={`font-semibold text-right ${
                  analytics.isRoleMismatch ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {analytics.roleExpectation}
              </span>
            </div>
            {analytics.isRoleMismatch && (
              <div className="text-[10px] text-rose-300">
                ⚠ Benched below expectation ({analytics.actualDepthRole})
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Medical & Rest Status Table */}
      <div
        data-testid="dossier-medical-vitals-table"
        className="pt-2 border-t border-slate-800 space-y-1.5"
      >
        <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
          <span>Medical &amp; Rest Vitals</span>
          <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="divide-y divide-slate-800/70 text-[11px] font-mono">
          {[
            {
              k: 'Health Status',
              v: analytics.healthStatus,
              cls:
                analytics.healthTone === 'emerald'
                  ? 'text-emerald-400 font-bold'
                  : analytics.healthTone === 'amber'
                  ? 'text-amber-300 font-bold'
                  : 'text-rose-400 font-bold',
            },
            { k: 'Diagnosis', v: analytics.activeDiagnosis, cls: 'text-slate-200' },
            { k: 'Recovery', v: analytics.recoveryTime, cls: 'text-slate-200' },
            { k: 'Play Impact', v: analytics.impactOnPlay, cls: 'text-slate-200' },
            {
              k: 'Proneness',
              v: analytics.injuryProneness,
              cls:
                analytics.injuryProneness === 'Durable'
                  ? 'text-emerald-300'
                  : analytics.injuryProneness === 'Normal'
                  ? 'text-sky-300'
                  : 'text-rose-400',
            },
            { k: 'Rest / Stamina', v: `${analytics.restStaminaPct}% Rested`, cls: 'text-emerald-300 tabular-nums' },
            { k: 'Snaps Last Gm', v: `${analytics.lastGameSnaps} Snaps`, cls: 'text-cyan-300 tabular-nums' },
          ].map((row) => (
            <div key={row.k} className="py-1 flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">{row.k}</span>
              <span className={`${row.cls} text-right truncate`}>{row.v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Super-Agent & Relationship Compact Footer */}
      <div className="pt-2 border-t border-slate-800 space-y-2 text-[11px] font-mono">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Owner Rel / Trust</span>
          <span className="text-slate-200 tabular-nums">
            <strong className={relationship >= 15 ? 'text-emerald-400' : relationship <= -15 ? 'text-rose-400' : 'text-amber-300'}>
              {relationship >= 0 ? `+${relationship}` : relationship}
            </strong>{' '}
            / <strong className="text-sky-400">{trust}</strong>
          </span>
        </div>
        {agentMod.isSelfRepresented ? (
          <div
            data-testid="dossier-super-agent-badge"
            data-self-represented="true"
            className="w-full text-left px-2.5 py-2 rounded bg-emerald-950/45 border border-emerald-500/40 text-emerald-200"
          >
            <div className="font-bold leading-snug">
              🤝 Self-Represented (No Agent)
            </div>
            <div className="text-[10px] text-emerald-300/90 mt-0.5 leading-snug">
              +2 Negotiation Edge · Direct Owner Talks
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="dossier-super-agent-badge"
            data-self-represented="false"
            onClick={() =>
              onSwitchRpgTarget?.({
                entityType: 'SUPER_AGENT',
                entityId: agentMod.entry.agentId,
                contextPayload: {
                  agentName: agentMod.entry.agentName,
                  agencyName: agentMod.entry.agencyName,
                },
              })
            }
            className="w-full text-left px-2.5 py-2 rounded bg-slate-900 hover:bg-cyan-950/60 border border-cyan-500/35 text-cyan-300 transition cursor-pointer"
          >
            <div data-testid="clickable-person-name" className="font-bold leading-snug break-words">
              Agent: {agentMod.entry.agentName}
            </div>
            <div className="text-[10px] text-cyan-200/80 leading-snug break-words">
              {agentMod.entry.agencyName}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Rel {agentMod.entry.relationshipScore >= 0 ? `+${agentMod.entry.relationshipScore}` : agentMod.entry.relationshipScore} · {agentMod.discountLabel}
            </div>
          </button>
        )}
      </div>
    </aside>
  );
};

// ============================================================================
// 1B. RIGHT 6-TAB PLAYER ANALYTICS WORKSPACE
// ============================================================================

export type PlayerDossierTab64 = 'PROFILE' | 'SPLITS' | 'CONTRACT' | 'SCOUTING' | 'HISTORY' | 'RPG';

export interface PlayerDossier6TabRightPaneProps {
  player: Player;
  state: LeagueState;
  analytics: PlayerExecutiveAnalytics64;
  playerDossier: DossierPositionalRatingsAndStats;
  careerDossier: PersonCareerDossierBundle;
  activeTab: PlayerDossierTab64;
  onSelectTab: (tab: PlayerDossierTab64) => void;
  onQuickPromotePlayerToStarter?: (playerId: string) => void;
  onQuickOpenContractModal?: (playerId: string, mode: 'restructure' | 'extend' | 'cut') => void;
  onQuickShopOrTradePlayer?: (playerId: string) => void;
  onQuickTogglePracticeSquad?: (playerId: string) => void;
  rivalOwner?: { id: string; city: string; name: string; abbr: string; wins: number; losses: number } | null;
  udfaCandidate?: UdfaHiddenDevCandidate | null;
  onSignHiddenDevUdfa?: (
    udfa: UdfaHiddenDevCandidate,
    destination?: 'ROSTER' | 'PRACTICE_SQUAD'
  ) => void;
  onOpenTradeDeskForTeam?: (teamId: string) => void;
  onCloseModal: () => void;
  rpgDialogueNode: React.ReactNode;
}

export const PlayerDossier6TabRightPane: React.FC<PlayerDossier6TabRightPaneProps> = ({
  player,
  state,
  analytics,
  playerDossier,
  careerDossier,
  activeTab,
  onSelectTab,
  onQuickPromotePlayerToStarter,
  onQuickOpenContractModal,
  onQuickShopOrTradePlayer,
  onQuickTogglePracticeSquad,
  rivalOwner,
  udfaCandidate,
  onSignHiddenDevUdfa,
  onOpenTradeDeskForTeam,
  onCloseModal,
  rpgDialogueNode,
}) => {
  const isUnsignedUdfa =
    Boolean(udfaCandidate) && !playerDossier.isOnActive53 && !playerDossier.isOnPracticeSquad;
  const [scoutSource, setScoutSource] = useState<'HEAD_SCOUT' | 'NGSB'>('HEAD_SCOUT');
  const careerArc = useMemo(() => getPlayerCareerArcPhase(player, state), [player, state]);
  const careerArcPillCls =
    careerArc.tone === 'emerald'
      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
      : careerArc.tone === 'cyan'
      ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
      : careerArc.tone === 'amber'
      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
      : 'bg-rose-500/15 border-rose-400/40 text-rose-200';

  const tabs: { id: PlayerDossierTab64; testId: string; label: string }[] = [
    { id: 'PROFILE', testId: 'dossier-tab-profile', label: '📊 Profile & Game Log' },
    { id: 'SPLITS', testId: 'dossier-tab-splits', label: '📈 Ratings & Splits' },
    { id: 'CONTRACT', testId: 'dossier-tab-contract', label: '💰 Contract & Status' },
    { id: 'SCOUTING', testId: 'dossier-tab-scouting', label: '🔭 Scouting & Dev Graph' },
    { id: 'HISTORY', testId: 'dossier-tab-history', label: '🏥 Injury & Career History' },
    { id: 'RPG', testId: 'dossier-tab-rpg', label: '🗣️ Talk / Negotiate (RPG)' },
  ];

  const renderDualBarRow = (attr: PlayerExecutiveAnalytics64['dualAttributes'][number]) => {
    const fillCls =
      attr.tone === 'cyan'
        ? 'bg-cyan-400'
        : attr.tone === 'emerald'
        ? 'bg-emerald-400'
        : attr.tone === 'amber'
        ? 'bg-amber-400'
        : 'bg-rose-400';
    const potCls =
      attr.tone === 'cyan'
        ? 'bg-cyan-400/30'
        : attr.tone === 'emerald'
        ? 'bg-emerald-400/30'
        : attr.tone === 'amber'
        ? 'bg-amber-400/30'
        : 'bg-rose-400/30';
    const txtCls =
      attr.tone === 'cyan'
        ? 'text-cyan-300'
        : attr.tone === 'emerald'
        ? 'text-emerald-300'
        : attr.tone === 'amber'
        ? 'text-amber-300'
        : 'text-rose-300';

    return (
      <div
        key={attr.code}
        data-testid={`dual-attr-bar-${attr.code}`}
        className="space-y-0.5 font-mono text-[11px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-300 truncate">
            <strong className="text-slate-400 mr-1">{attr.code}</strong>
            {attr.label}
          </span>
          <span className={`font-bold tabular-nums shrink-0 ${txtCls}`}>
            {attr.current} <span className="text-slate-500">/</span>{' '}
            <span className="text-slate-300">{attr.potential}</span>
          </span>
        </div>
        <div className="relative h-2 w-full rounded bg-slate-900 border border-slate-800 overflow-hidden">
          <div
            className={`absolute inset-y-0 left-0 ${potCls}`}
            style={{ width: `${Math.min(100, attr.potential)}%` }}
          />
          <div
            className={`absolute inset-y-0 left-0 ${fillCls}`}
            style={{ width: `${Math.min(100, attr.current)}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 min-w-0">
      {/* Career Snapshot Strip with Backwards-Compatible Interactive Tab Jumpers */}
      <div
        data-testid="dossier-career-snapshot-strip"
        className="rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <button
            type="button"
            data-testid="dossier-tab-overview"
            onClick={() => onSelectTab('PROFILE')}
            className="text-emerald-300 hover:underline font-bold cursor-pointer"
          >
            Seasons: {careerDossier.careerSnapshotStrip.seasonsCount}
          </button>
          <span className="text-slate-600">·</span>
          <button
            type="button"
            data-testid="dossier-tab-career-stats"
            onClick={() => onSelectTab('PROFILE')}
            className="text-white hover:text-cyan-300 font-bold cursor-pointer"
          >
            {careerDossier.careerSnapshotStrip.primaryRecordLabel}
          </button>
          <span className="text-slate-600">·</span>
          <span className="text-cyan-300 font-bold tabular-nums">
            Career GVA: {analytics.careerGva.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="dossier-tab-accomplishments"
            onClick={() => onSelectTab('HISTORY')}
            className="text-amber-300 hover:underline font-bold cursor-pointer"
          >
            {careerDossier.careerSnapshotStrip.ringsLabel} · {careerDossier.careerSnapshotStrip.majorAwardsLabel}
          </button>
          {activeTab !== 'RPG' && (
            <button
              type="button"
              onClick={() => onSelectTab('RPG')}
              className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/40 text-[10px] font-bold transition cursor-pointer whitespace-nowrap"
            >
              🗣️ Talk / Negotiate
            </button>
          )}
        </div>
      </div>

      {/* 6-Tab Executive Dossier Bar */}
      <div
        data-testid="dossier-6tab-bar"
        className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800"
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={tab.testId}
              onClick={() => onSelectTab(tab.id)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE & GAME LOG */}
      {activeTab === 'PROFILE' && (
        <div data-testid="dossier-panel-profile" className="space-y-3">
          {/* Patch 6.5.2: Career Arc & Prime Protection Status Pill */}
          <div
            data-testid="dossier-career-arc-pill"
            data-career-arc-phase={careerArc.phaseId}
            className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${careerArcPillCls}`}
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-extrabold">{careerArc.badgeText}</span>
              <span className="text-slate-400">·</span>
              <span className="text-[10px] text-slate-200">{careerArc.activeShieldsSummary}</span>
            </div>
            <span className="text-[10px] text-slate-300 font-sans">
              {player.lastAgingDeltaNote || careerArc.trajectoryNote}
            </span>
          </div>

          {/* Top Split: Dual Current/Potential Bars + Summary Profile Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div
              data-testid="rpg-dossier-attributes-grid"
              className="lg:col-span-7 rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="font-bold uppercase tracking-wider text-emerald-400">
                  Core Positional Ratings (Current / Potential)
                </span>
                <span className="text-slate-400">
                  Solid = Current · Shaded = Ceiling
                </span>
              </div>
              <div data-testid="dossier-positional-ratings" className="space-y-2">
                {analytics.dualAttributes.map(renderDualBarRow)}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2 text-[11px] font-mono">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Scouting Snapshot &amp; Role Profile
              </div>
              <div className="divide-y divide-slate-800/70">
                {[
                  { k: 'Overall / Potential', v: `${player.ovr} OVR / ${player.pot} POT`, cls: 'text-emerald-300 font-bold tabular-nums' },
                  { k: 'Scouting Accuracy', v: analytics.scoutingAccuracyLabel, cls: 'text-cyan-300' },
                  { k: 'Playstyle', v: analytics.playstyleTendency, cls: 'text-slate-100' },
                  { k: '40-Yd / Metric', v: `${analytics.fortyYardDash} · ${analytics.velocityOrStrengthMetric}`, cls: 'text-amber-300 tabular-nums' },
                  { k: 'Current Role', v: analytics.actualDepthRole, cls: 'text-slate-100' },
                  { k: 'Projected Role', v: analytics.projectedRole, cls: 'text-sky-300' },
                  { k: 'Stamina / Clutch', v: `${analytics.restStaminaPct}% · ${analytics.clutchRating} Clutch`, cls: 'text-emerald-300 tabular-nums' },
                  { k: 'Season / Career GVA', v: `+${analytics.seasonGva.toFixed(1)} / +${analytics.careerGva.toFixed(1)}`, cls: 'text-cyan-300 font-bold tabular-nums' },
                ].map((r) => (
                  <div key={r.k} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-400 shrink-0">{r.k}</span>
                    <span className={`${r.cls} text-right truncate`}>{r.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Full Financial & Cap Summary + Quick Front-Office Actions (or UDFA Direct Signing Bar) */}
          <div
            data-testid="dossier-contract-cap-strip"
            className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2.5 space-y-2 text-[11px] font-mono"
          >
            {isUnsignedUdfa && udfaCandidate ? (
              <div data-testid="udfa-dossier-signing-strip" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-emerald-300 font-bold">
                      UNDRAFTED ROOKIE TERMS
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300">
                      3-Yr Rookie Min <strong className="text-white">$0.88M/yr</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300">
                      Signing Bonus <strong className="text-amber-300">$0.12M</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-cyan-300 font-semibold">
                      {udfaCandidate.scoutedTag}
                    </span>
                  </div>
                  <span data-testid="rpg-dossier-season-stat-line" className="text-emerald-300 font-bold">
                    0 GP · 0 Pro Seasons (Rookie)
                  </span>
                </div>
                {onSignHiddenDevUdfa && (
                  <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800/80">
                    {udfaCandidate.signedByUser ? (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                        ✓ Signed to Franchise
                      </span>
                    ) : udfaCandidate.signedByTeamAbbr ? (
                      <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 text-xs font-bold">
                        Signed by {udfaCandidate.signedByTeamAbbr}
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          data-testid="udfa-dossier-sign-roster-btn"
                          onClick={() => onSignHiddenDevUdfa(udfaCandidate, 'ROSTER')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-xs font-extrabold transition cursor-pointer shadow"
                        >
                          Sign to Active Roster
                        </button>
                        <button
                          type="button"
                          data-testid="udfa-dossier-sign-ps-btn"
                          onClick={() => onSignHiddenDevUdfa(udfaCandidate, 'PRACTICE_SQUAD')}
                          className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-200 hover:text-slate-950 border border-sky-500/45 font-mono text-xs font-bold transition cursor-pointer"
                        >
                          Sign to Practice Squad
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-slate-400">
                      Base <strong className="text-slate-100">${(player.baseSalary || 0).toFixed(2)}M</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      Prorated <strong className="text-slate-100">${(player.signingBonusProrated || 0).toFixed(2)}M</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      Cap Hit <strong className="text-white">${playerDossier.capHitM.toFixed(2)}M</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      Gtd Rem <strong className="text-amber-300">${(player.guaranteedRemaining || 0).toFixed(2)}M</strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      Dead Cap <strong className="text-rose-400">${playerDossier.deadCapM.toFixed(2)}M</strong>
                    </span>
                  </div>
                  <span data-testid="rpg-dossier-season-stat-line" className="text-amber-300 font-bold">
                    {state.seasonYear} Line: {analytics.currentSeasonLine}
                  </span>
                </div>
                {(playerDossier.isOnActive53 || playerDossier.isOnPracticeSquad) && (
                  <div data-testid="rpg-dossier-quick-actions" className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                    <button
                      type="button"
                      data-testid="rpg-dossier-talk-btn"
                      onClick={() => onSelectTab('RPG')}
                      className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-500/40 text-[10px] font-bold transition cursor-pointer"
                    >
                      💬 Talk
                    </button>
                    {onQuickPromotePlayerToStarter && (
                      <button
                        type="button"
                        data-testid="rpg-dossier-promote-starter-btn"
                        onClick={() => onQuickPromotePlayerToStarter(player.id)}
                        className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/40 text-[10px] font-bold transition cursor-pointer"
                      >
                        {playerDossier.isFirstStringStarter ? 'Swap 1st/2nd' : 'Promote Starter'}
                      </button>
                    )}
                    {onQuickOpenContractModal && playerDossier.isOnActive53 && (
                      <>
                        <button
                          type="button"
                          data-testid="rpg-dossier-restructure-extend-btn"
                          onClick={() => onQuickOpenContractModal(player.id, 'restructure')}
                          className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/40 text-[10px] font-bold transition cursor-pointer"
                        >
                          Restructure
                        </button>
                        <button
                          type="button"
                          data-testid="rpg-dossier-extend-btn"
                          onClick={() => onQuickOpenContractModal(player.id, 'extend')}
                          className="px-2 py-1 rounded bg-indigo-500/20 hover:bg-indigo-500 text-indigo-300 hover:text-white border border-indigo-500/40 text-[10px] font-bold transition cursor-pointer"
                        >
                          Extend
                        </button>
                      </>
                    )}
                    {onQuickShopOrTradePlayer && playerDossier.isOnActive53 && (
                      <button
                        type="button"
                        data-testid="rpg-dossier-shop-trade-btn"
                        onClick={() => onQuickShopOrTradePlayer(player.id)}
                        className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-[10px] font-bold transition cursor-pointer"
                      >
                        Shop / Trade
                      </button>
                    )}
                    {onQuickTogglePracticeSquad && (
                      <button
                        type="button"
                        data-testid="rpg-dossier-toggle-ps-btn"
                        onClick={() => onQuickTogglePracticeSquad(player.id)}
                        className="px-2 py-1 rounded bg-violet-500/20 hover:bg-violet-500 text-violet-300 hover:text-white border border-violet-500/40 text-[10px] font-bold transition cursor-pointer"
                      >
                        {playerDossier.isOnPracticeSquad ? 'Call Up 53' : 'Active/PS'}
                      </button>
                    )}
                  </div>
                )}
                {rivalOwner && onOpenTradeDeskForTeam && (
                  <button
                    type="button"
                    data-testid="rpg-dossier-open-rival-trade-btn"
                    onClick={() => {
                      onCloseModal();
                      onOpenTradeDeskForTeam(rivalOwner.id);
                    }}
                    className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-[10px] font-bold transition cursor-pointer"
                  >
                    Open Trade Desk ({rivalOwner.abbr})
                  </button>
                )}
              </>
            )}
          </div>

          {/* Last 5 Games Log */}
          <div
            data-testid="dossier-5game-log-table"
            className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2"
          >
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="font-bold uppercase tracking-wider text-slate-300">
                Recent 5-Week Game Log
              </span>
              <span className="text-slate-400">Snap Counts &amp; Live Film Grades</span>
            </div>
            {analytics.recent5Games.length === 0 ? (
              <div className="py-3 px-2 text-center text-xs font-mono text-slate-400">
                0 Pro Games Played — Undrafted Rookie / Incoming Prospect (Camp Tape Evaluation Only)
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] font-mono tabular-nums">
                  <thead className="text-[10px] text-slate-400 border-b border-slate-800 uppercase">
                    <tr>
                      <th className="py-1 pr-2">Wk</th>
                      <th className="py-1 pr-2">Opponent</th>
                      <th className="py-1 pr-2">Result</th>
                      <th className="py-1 pr-2 text-right">Snaps</th>
                      <th className="py-1 pr-2">Key Game Stats</th>
                      <th className="py-1 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {analytics.recent5Games.map((g, idx) => (
                      <tr key={`${g.week}_${idx}`} className="hover:bg-slate-900/60">
                        <td className="py-1.5 pr-2 text-slate-400">W{g.week}</td>
                        <td className="py-1.5 pr-2 font-bold text-white">{g.opponentAbbr}</td>
                        <td className={`py-1.5 pr-2 font-bold ${g.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {g.resultLabel}
                        </td>
                        <td className="py-1.5 pr-2 text-right text-slate-300">{g.snaps}</td>
                        <td className="py-1.5 pr-2 text-slate-200">{g.keyStats}</td>
                        <td
                          className={`py-1.5 text-right font-bold ${
                            g.gradeTone === 'emerald'
                              ? 'text-emerald-400'
                              : g.gradeTone === 'cyan'
                              ? 'text-cyan-300'
                              : g.gradeTone === 'amber'
                              ? 'text-amber-300'
                              : 'text-rose-400'
                          }`}
                        >
                          {g.gameGrade}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Season, 17-Game Projected Pace, Past Seasons & Career Totals (with GVA) */}
          <div
            data-testid="dossier-career-stats-panel"
            className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
              <span className="font-bold uppercase tracking-wider text-emerald-400">
                Season, 17-Game Projected Pace &amp; Career Ledger (with GVA)
              </span>
              <span data-testid="dossier-17game-pace-row" className="text-cyan-300 font-bold">
                17-Game Pace: {analytics.projected17GameLine}
              </span>
            </div>
            <div className="overflow-x-auto max-h-44 overflow-y-auto rounded border border-slate-800">
              <table className="w-full text-left text-[11px] font-mono tabular-nums">
                <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    {careerDossier.careerStatsTable.columns.map((col, idx) => (
                      <th key={`${col}_${idx}`} className="px-2 py-1.5 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  <tr className="bg-cyan-950/30 text-cyan-200">
                    <td className="px-2 py-1.5 font-bold whitespace-nowrap">17G Pace</td>
                    <td
                      colSpan={Math.max(1, careerDossier.careerStatsTable.columns.length - 1)}
                      className="px-2 py-1.5 font-semibold"
                    >
                      {analytics.projected17GameLine} · Proj GVA +{analytics.seasonGva.toFixed(1)}
                    </td>
                  </tr>
                  {careerDossier.careerStatsTable.rows.length === 0 ? (
                    <tr className="text-slate-400">
                      <td
                        colSpan={Math.max(1, careerDossier.careerStatsTable.columns.length)}
                        className="px-2 py-2 text-center"
                      >
                        0 Pro Seasons Logged — Rookie Scouting Evaluation
                      </td>
                    </tr>
                  ) : (
                    careerDossier.careerStatsTable.rows.map((row) => (
                      <tr
                        key={`cr_${row.year}_${row.teamAbbr}`}
                        className={
                          row.isCurrentSeason
                            ? 'bg-emerald-950/30 text-emerald-100'
                            : 'text-slate-200 hover:bg-slate-900/60'
                        }
                      >
                        {row.cells.map((cell, cIdx) => (
                          <td
                            key={`c_${row.year}_${cIdx}`}
                            className={`px-2 py-1.5 whitespace-nowrap ${
                              cIdx === 0 ? 'font-bold text-emerald-300' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-slate-950 border-t border-emerald-500/40 text-emerald-300 font-bold">
                  <tr data-testid="dossier-career-totals-row">
                    {careerDossier.careerStatsTable.totalsCells.map((tc, tIdx) => (
                      <td key={`tot_${tIdx}`} className="px-2 py-1.5 whitespace-nowrap">
                        {tc}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RATINGS & SITUATIONAL SPLITS */}
      {activeTab === 'SPLITS' && (
        <div data-testid="dossier-panel-splits" className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
              Full 8-Attribute Positional Breakdown (Current / Potential)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-2.5">
              {analytics.dualAttributes.map(renderDualBarRow)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              Situational Football Splits
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono tabular-nums">
                <thead className="text-[10px] text-slate-400 border-b border-slate-800 uppercase">
                  <tr>
                    <th className="py-1.5 pr-2">Situation</th>
                    <th className="py-1.5 pr-2">Key Split Metric</th>
                    <th className="py-1.5 pr-2 text-right">Rating</th>
                    <th className="py-1.5 pr-2 text-center">Grade</th>
                    <th className="py-1.5">Film Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {analytics.situationalSplits.map((sp) => (
                    <tr key={sp.situation} className="hover:bg-slate-900/60">
                      <td className="py-1.5 pr-2 font-bold text-white">{sp.situation}</td>
                      <td className="py-1.5 pr-2 text-cyan-300">{sp.metricLabel}</td>
                      <td className="py-1.5 pr-2 text-right font-bold text-emerald-300">{sp.rating}</td>
                      <td className="py-1.5 pr-2 text-center font-bold text-amber-300">{sp.grade}</td>
                      <td className="py-1.5 text-slate-300 font-sans text-xs">{sp.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              Secondary Position Versatility Ratings
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {analytics.secondaryVersatility.map((v) => (
                <div
                  key={v.positionLabel}
                  className="rounded border border-slate-800 bg-slate-900/80 px-3 py-2 flex items-center justify-between font-mono text-xs"
                >
                  <span className={v.isPrimary ? 'text-white font-bold' : 'text-slate-300'}>
                    {v.positionLabel}
                  </span>
                  <span
                    className={`font-black tabular-nums ${
                      v.rating >= 86
                        ? 'text-emerald-400'
                        : v.rating >= 78
                        ? 'text-cyan-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {v.rating} OVR
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONTRACT & ROSTER STATUS */}
      {activeTab === 'CONTRACT' && (
        <div data-testid="dossier-panel-contract" className="space-y-3 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Contract Information
              </div>
              <div className="divide-y divide-slate-800/70 text-[11px]">
                {[
                  { k: 'Contract Type', v: analytics.contractType },
                  { k: 'Expires After', v: `${analytics.expiresAfterSeason} Season` },
                  { k: 'Signed Prior To', v: `${analytics.signedPriorToSeason} Season` },
                  { k: 'Total Signed Value', v: analytics.totalSignedValueLabel },
                  { k: 'Article-18 Incentives', v: analytics.article18Incentives },
                ].map((r) => (
                  <div key={r.k} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-400">{r.k}</span>
                    <span className="text-slate-100 font-semibold text-right">{r.v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Roster Status &amp; CBA Rules
              </div>
              <div className="divide-y divide-slate-800/70 text-[11px]">
                {[
                  {
                    k: 'Role Expectation',
                    v: analytics.isRoleMismatch
                      ? `${analytics.roleExpectation} (⚠ Benched)`
                      : analytics.roleExpectation,
                  },
                  { k: 'Trade Availability', v: analytics.tradeAvailability },
                  { k: 'Pro Service Time', v: analytics.proServiceTimeLabel },
                  { k: 'Practice Squad Elig.', v: analytics.practiceSquadEligible ? 'Eligible' : 'Vested Vet (Ineligible)' },
                  { k: 'Franchise Tag Cost', v: `$${analytics.franchiseTagCostM.toFixed(1)}M (1-Yr Guaranteed)` },
                  { k: 'Appendix-V Comp Pick', v: analytics.appendixVCompPickProjection },
                ].map((r) => (
                  <div key={r.k} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-400">{r.k}</span>
                    <span className="text-slate-100 font-semibold text-right">{r.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Year-by-Year Salary & Dead Cap Schedule */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Year-by-Year Remaining Salary &amp; Dead Cap Schedule
              </span>
              {onQuickOpenContractModal && playerDossier.isOnActive53 && (
                <button
                  type="button"
                  data-testid="dossier-contract-negotiate-btn"
                  onClick={() =>
                    onQuickOpenContractModal(
                      player.id,
                      player.yearsLeft >= 2 ? 'restructure' : 'extend'
                    )
                  }
                  className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition cursor-pointer"
                >
                  ✍️ Negotiate Extension / Restructure
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] tabular-nums">
                <thead className="text-[10px] text-slate-400 border-b border-slate-800 uppercase">
                  <tr>
                    <th className="py-1.5 pr-3">Season</th>
                    <th className="py-1.5 pr-3 text-right">Base Salary</th>
                    <th className="py-1.5 pr-3 text-right">Prorated Bonus</th>
                    <th className="py-1.5 pr-3 text-right">Total Cap Hit</th>
                    <th className="py-1.5 pr-3 text-right">Dead Cap</th>
                    <th className="py-1.5 text-right">Cut/Trade Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {analytics.yearByYearSchedule.map((yr) => (
                    <tr key={yr.seasonYear} className="hover:bg-slate-900/60">
                      <td className="py-1.5 pr-3 font-bold text-white">{yr.seasonYear}</td>
                      <td className="py-1.5 pr-3 text-right text-slate-300">${yr.baseSalaryM.toFixed(2)}M</td>
                      <td className="py-1.5 pr-3 text-right text-slate-300">${yr.proratedBonusM.toFixed(2)}M</td>
                      <td className="py-1.5 pr-3 text-right font-bold text-amber-300">${yr.capHitM.toFixed(2)}M</td>
                      <td className="py-1.5 pr-3 text-right text-rose-400">${yr.deadCapM.toFixed(2)}M</td>
                      <td
                        className={`py-1.5 text-right font-bold ${
                          yr.savingsIfCutM >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {yr.savingsIfCutM >= 0 ? '+' : ''}${yr.savingsIfCutM.toFixed(2)}M
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SCOUTING & DEV GRAPH */}
      {activeTab === 'SCOUTING' && (
        <div data-testid="dossier-panel-scouting" className="space-y-3">
          <div
            data-testid="dossier-scouting-career-arc-pill"
            className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${careerArcPillCls}`}
          >
            <div className="space-y-0.5">
              <div className="font-extrabold">
                Career Arc &amp; Prime Protection: {careerArc.badgeText}
              </div>
              <div className="text-[10px] text-slate-200 font-sans">
                {careerArc.trajectoryNote}
              </div>
            </div>
            <div className="text-[10px] font-mono text-slate-200 text-right">
              {careerArc.activeShieldsSummary}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                Scouting Authority Consensus &amp; Apex Performance Lab Report
              </div>
              <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 font-mono text-[10px]">
                <button
                  type="button"
                  data-testid="scouting-toggle-head-scout"
                  onClick={() => setScoutSource('HEAD_SCOUT')}
                  className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                    scoutSource === 'HEAD_SCOUT'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Head Scout ({analytics.headScoutName})
                </button>
                <button
                  type="button"
                  data-testid="scouting-toggle-ngsb"
                  onClick={() => setScoutSource('NGSB')}
                  className={`px-2.5 py-1 rounded font-bold transition cursor-pointer ${
                    scoutSource === 'NGSB'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  National Gridiron Scouting Bureau (NGSB)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums">
              <div className="rounded border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">Evaluated OVR</div>
                <div className="text-lg font-black text-emerald-400">
                  {scoutSource === 'HEAD_SCOUT' ? analytics.headScoutOvr : analytics.ngsbOvr}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">Evaluated Ceiling</div>
                <div className="text-lg font-black text-cyan-300">
                  {scoutSource === 'HEAD_SCOUT' ? analytics.headScoutPot : analytics.ngsbPot}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">Dev Trait</div>
                <div className="text-sm font-bold text-amber-300 mt-1">
                  {player.devTrait || (player.pot >= 86 ? 'Superstar' : 'Star')}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/80 px-3 py-2">
                <div className="text-[10px] text-slate-400">Report Source</div>
                <div className="text-xs font-bold text-slate-200 mt-1 truncate">
                  {scoutSource === 'HEAD_SCOUT' ? analytics.headScoutName : 'NGSB National Desk'}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-200 leading-relaxed">
              <p className="rounded bg-slate-900/80 border border-slate-800 p-2.5">
                {analytics.headScoutWrittenReport}
              </p>
              <p className="rounded bg-slate-900/80 border border-cyan-500/25 p-2.5 text-cyan-100">
                {analytics.apexLabDevReport}
              </p>
            </div>
          </div>

          {/* 3 Visual SVG Multi-Season Trajectory Line Graphs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <MultiSeasonSvgGraph
              title="Overall & Potential"
              subtitle="4-Yr Curve"
              points={analytics.devGraphPoints}
              primaryKey="ovr"
              secondaryKey="pot"
              primaryColor="#34d399"
              secondaryColor="#38bdf8"
            />
            <MultiSeasonSvgGraph
              title="Physical Speed/Power"
              subtitle="Athletic Peak"
              points={analytics.devGraphPoints}
              primaryKey="physical"
              primaryColor="#f59e0b"
            />
            <MultiSeasonSvgGraph
              title="Technical & Awareness"
              subtitle="Craft Curve"
              points={analytics.devGraphPoints}
              primaryKey="technical"
              primaryColor="#22d3ee"
            />
          </div>
        </div>
      )}

      {/* TAB 5: INJURY & CAREER HISTORY */}
      {activeTab === 'HISTORY' && (
        <div data-testid="dossier-accomplishments-panel" className="space-y-3 font-mono text-[11px]">
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
              Complete Past Injuries Medical Table
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] tabular-nums">
                <thead className="text-[10px] text-slate-400 border-b border-slate-800 uppercase">
                  <tr>
                    <th className="py-1.5 pr-2">Date / Wk</th>
                    <th className="py-1.5 pr-2">Diagnosis</th>
                    <th className="py-1.5 pr-2">Duration</th>
                    <th className="py-1.5 pr-2">Setbacks</th>
                    <th className="py-1.5 pr-2">Day-to-Day</th>
                    <th className="py-1.5 pr-2">Long-Term Effect</th>
                    <th className="py-1.5">Body Part</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {analytics.pastInjuries.map((inj, i) => (
                    <tr key={`${inj.dateWeek}_${i}`} className="hover:bg-slate-900/60">
                      <td className="py-1.5 pr-2 text-slate-300 whitespace-nowrap">{inj.dateWeek}</td>
                      <td className="py-1.5 pr-2 font-bold text-white">{inj.diagnosis}</td>
                      <td className="py-1.5 pr-2 text-amber-300">{inj.duration}</td>
                      <td className="py-1.5 pr-2 text-slate-400">{inj.setbacks}</td>
                      <td className="py-1.5 pr-2 text-slate-300">{inj.dayToDay}</td>
                      <td className="py-1.5 pr-2 text-emerald-300">{inj.longTermEffect}</td>
                      <td className="py-1.5 text-cyan-300">{inj.bodyPart}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Gridiron Bowl Rings &amp; Major NFU Honors
              </div>
              {careerDossier.accomplishmentsBundle.championshipRings.length > 0 ? (
                careerDossier.accomplishmentsBundle.championshipRings.map((ring, idx) => (
                  <div
                    key={`r_${ring.year}_${idx}`}
                    className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/35 text-amber-200 flex justify-between"
                  >
                    <span className="font-bold">{ring.titleLabel} ({ring.teamAbbr})</span>
                    <span>{ring.scoreNote}</span>
                  </div>
                ))
              ) : (
                <div className="text-slate-400">0 Gridiron Bowl Rings won to date.</div>
              )}
              {careerDossier.accomplishmentsBundle.majorAwards.map((aw, idx) => (
                <div
                  key={`aw_${aw.year}_${idx}`}
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-800"
                >
                  <div className="font-bold text-emerald-300">
                    {aw.year} · {aw.awardTitle} ({aw.teamAbbr})
                  </div>
                  <div className="text-[10px] text-slate-400">{aw.detailNote}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Career Transaction Log
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {careerDossier.accomplishmentsBundle.transactionHistory.map((tx, idx) => (
                  <div
                    key={`tx_${tx.year}_${idx}`}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-800 flex items-start justify-between gap-2 text-[10px]"
                  >
                    <span className="text-slate-200">
                      <strong className="text-emerald-300 mr-1">{tx.typeBadge}</strong>
                      {tx.summaryText}
                    </span>
                    <span className="text-slate-400 shrink-0">{tx.dateOrPhaseLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: TALK / NEGOTIATE (RPG) — EXCLUSIVE HOME FOR INTERACTIVE 3-STAGE RPG DIALOGUE */}
      {activeTab === 'RPG' && (
        <div
          data-testid="dossier-panel-rpg"
          className="rounded-lg border border-emerald-400 bg-slate-950/95 ring-1 ring-emerald-500/40 overflow-hidden"
        >
          <div className="px-3 py-2 flex items-center justify-between text-xs font-mono font-bold text-emerald-300 border-b border-slate-800 bg-slate-900/70">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Active Executive Dialogue &amp; Multi-Turn Negotiation Table</span>
            </span>
            <span className="text-[10px] text-slate-400 font-normal">
              Tab 6 · Interactive RPG Desk
            </span>
          </div>
          <div className="p-3">{rpgDialogueNode}</div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. COACH & EXECUTIVE STRATEGY SLIDERS & COMPATIBILITY PANEL (IN DOSSIER)
// ============================================================================

export const StaffStrategySlidersPanel: React.FC<{
  strategy: StaffStrategyProfile64;
  staff: StaffMember;
}> = ({ strategy, staff }) => {
  const staffArc = useMemo(() => getStaffCareerArcPhase(staff), [staff]);
  const staffArcCls =
    staffArc.tone === 'emerald'
      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
      : staffArc.tone === 'cyan'
      ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
      : 'bg-amber-500/15 border-amber-400/40 text-amber-200';
  const renderBiSlider = (s: StaffStrategyProfile64['rosterStrategySliders'][number]) => (
    <div key={s.id} className="space-y-1 font-mono text-[10px]">
      <div className="flex items-center justify-between gap-2">
        <span className={s.valuePct < 45 ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
          {s.leftLabel}
        </span>
        <span className="text-slate-500 tabular-nums">{s.valuePct}%</span>
        <span className={s.valuePct > 55 ? 'text-cyan-300 font-bold' : 'text-slate-400'}>
          {s.rightLabel}
        </span>
      </div>
      <div className="relative h-2 rounded bg-slate-900 border border-slate-800">
        <div className="absolute inset-y-0 left-1/2 w-px bg-slate-700" />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950 shadow"
          style={{ left: `${s.valuePct}%` }}
        />
      </div>
    </div>
  );

  return (
    <div
      data-testid="staff-strategy-sliders-panel"
      className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2"
    >
      {/* Persistent Left Personal Details & Compatibility Sidebar */}
      <div
        data-testid="staff-dossier-left-personal-sidebar"
        className="lg:col-span-4 rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-2 text-[11px] font-mono"
      >
        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
          Executive &amp; Coach Profile
        </div>
        <div
          data-testid="staff-dossier-career-arc-pill"
          className={`rounded border px-2 py-1.5 text-[10px] font-mono leading-snug ${staffArcCls}`}
        >
          <div className="font-extrabold">{staffArc.badgeText}</div>
          <div className="text-[9px] text-slate-200 font-sans mt-0.5">
            {staff.lastAgingDeltaNote || staffArc.trajectoryNote}
          </div>
        </div>
        <div className="divide-y divide-slate-800/70">
          {[
            { k: 'Age / DOB', v: `${strategy.age} · ${strategy.dateOfBirth}` },
            { k: 'Hometown', v: strategy.hometown },
            { k: 'Alma Mater', v: strategy.almaMater },
            { k: 'Reputation', v: strategy.reputation },
            { k: 'Personality', v: strategy.personality },
            { k: 'Experience', v: `${strategy.careerExperienceYrs} Pro Yrs` },
            { k: 'Salary / Buyout', v: `$${strategy.salaryM.toFixed(1)}M/yr · $${strategy.buyoutM.toFixed(1)}M` },
          ].map((r) => (
            <div key={r.k} className="py-1 flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">{r.k}</span>
              <span className="text-slate-100 font-semibold text-right truncate">{r.v}</span>
            </div>
          ))}
        </div>
        <div className="pt-1.5 border-t border-slate-800 space-y-1 text-[10px]">
          <div data-testid="staff-works-well-with-tags">
            <span className="text-emerald-400 font-bold">Works Well With:</span>{' '}
            <span className="text-slate-200">{strategy.worksWellWith.join(', ')}</span>
          </div>
          <div data-testid="staff-struggles-with-tags">
            <span className="text-rose-400 font-bold">Struggles With:</span>{' '}
            <span className="text-slate-200">{strategy.strugglesWith.join(', ')}</span>
          </div>
        </div>
        <div className="rounded bg-amber-500/10 border border-amber-500/30 p-2 text-[10px] text-amber-200 font-sans leading-snug">
          <strong className="font-mono uppercase text-amber-300 block mb-0.5">
            Ambition &amp; Role Note
          </strong>
          {strategy.ambitionNote}
        </div>
      </div>

      {/* Right Strategy Sliders, Valuation Weights & Trading/Cap Bars */}
      <div className="lg:col-span-8 space-y-2.5">
        <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
            <Sliders className="w-3.5 h-3.5" />
            <span>Overall Roster Strategy &amp; Philosophy Sliders</span>
          </div>
          <div className="space-y-2.5">
            {strategy.rosterStrategySliders.map(renderBiSlider)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-2">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
              Player Valuation Weights
            </div>
            <div className="space-y-2 font-mono text-[10px]">
              {strategy.valuationWeights.map((w) => (
                <div key={w.id} className="space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-300 truncate">{w.label}</span>
                    <span className="text-cyan-300 font-bold tabular-nums shrink-0">
                      {w.tierLabel} ({w.valuePct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-cyan-400"
                      style={{ width: `${w.valuePct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-3 space-y-2.5">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              Trading &amp; Cap Strategy
            </div>
            <div className="space-y-2.5">
              {strategy.tradingCapBars.map(renderBiSlider)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. 11-POSITION 1ST-32ND NFU LEAGUE RANKING MATRIX (DASHBOARD & ROSTER)
// ============================================================================

export const TeamPositionRankingsMatrixCard: React.FC<{
  state: LeagueState;
  onOpenPersonDossier?: (target: RpgNpcTarget) => void;
  compact?: boolean;
  railMode?: boolean;
}> = ({ state, onOpenPersonDossier, compact = false, railMode = false }) => {
  const rows = useMemo(() => computeTeam11PositionLeagueRankings(state), [state]);

  if (railMode) {
    return (
      <section
        data-testid="team-11-position-rankings-matrix"
        className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2.5"
      >
        <div className="pb-2 border-b border-[#1f2b3e]">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <h3 className="text-xs font-bold text-white leading-tight">
              Positional Unit Rankings
            </h3>
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            vs. 32 NFU Clubs · 1st–32nd Rank
          </div>
        </div>

        <div className="divide-y divide-slate-800/70">
          {rows.map((row) => {
            const rankColor =
              row.tierTone === 'emerald'
                ? 'text-emerald-400'
                : row.tierTone === 'cyan'
                ? 'text-cyan-300'
                : row.tierTone === 'amber'
                ? 'text-amber-300'
                : 'text-rose-400';
            return (
              <div
                key={row.posKey}
                data-testid={`pos-rank-cell-${row.posKey}`}
                className="py-1.5 flex items-center justify-between gap-2 min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-mono font-bold text-slate-300 w-7 shrink-0">
                      {row.displayLabel}
                    </span>
                    {row.starterId && onOpenPersonDossier ? (
                      <button
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          onOpenPersonDossier({ entityType: 'PLAYER', entityId: row.starterId! })
                        }
                        className="min-w-0 max-w-full flex-1 block overflow-hidden text-ellipsis whitespace-nowrap text-left text-[11px] font-semibold text-white hover:text-emerald-300 cursor-pointer"
                        title={`${row.starterName} (${row.starterOvr} OVR) — Unit Avg ${row.unitScore}`}
                      >
                        {row.starterName}
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400 truncate">
                        {row.starterName}
                      </span>
                    )}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 pl-8 tabular-nums">
                    {row.starterOvr} OVR · Unit {row.unitScore}
                  </div>
                </div>
                <span className={`font-mono text-[11px] font-black tabular-nums shrink-0 ${rankColor}`}>
                  {row.rankOrdinal}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="team-11-position-rankings-matrix"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1f2b3e]">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-sm font-bold text-white">
            Team Positional Unit Rankings vs. 32 NFU Clubs
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Courtesy of National Scouting Bureau · 1st–32nd Rank
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {rows.map((row) => {
          const rankColor =
            row.tierTone === 'emerald'
              ? 'text-emerald-400'
              : row.tierTone === 'cyan'
              ? 'text-cyan-300'
              : row.tierTone === 'amber'
              ? 'text-amber-300'
              : 'text-rose-400';
          const userClub =
            state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
          const matchedStarter = row.starterId
            ? state.roster.find((p) => p.id === row.starterId)
            : undefined;
          const canOpenDossier = Boolean(row.starterId && onOpenPersonDossier);
          const tileContent = (
            <>
              <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] w-full">
                <span className="font-bold text-slate-300 whitespace-nowrap">
                  {row.displayLabel}
                </span>
                <span className={`font-black tabular-nums whitespace-nowrap ${rankColor}`}>
                  {row.rankOrdinal}
                </span>
              </div>
              <div className="flex items-end justify-between gap-1.5 w-full min-w-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div
                    data-testid="clickable-person-name"
                    className={`text-xs font-semibold truncate transition ${
                      canOpenDossier
                        ? 'text-white group-hover:text-emerald-300 group-hover:underline underline-offset-2'
                        : 'text-slate-400'
                    }`}
                  >
                    {row.starterName}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate">
                    {row.starterOvr} OVR · Unit {row.unitScore}
                  </div>
                </div>
                {row.starterId && (
                  <div
                    data-testid={`pos-rank-avatar-${row.posKey}`}
                    className="shrink-0"
                  >
                    <ComicNoirAvatar
                      personId={row.starterId}
                      name={row.starterName}
                      roleLabel={matchedStarter?.pos || row.posKey}
                      entityType="PLAYER"
                      avatarCategory="PLAYER"
                      age={matchedStarter?.age ?? 26}
                      teamId={userClub?.id}
                      teamColor={userClub?.color || '#10b981'}
                      teamAbbr={userClub?.abbr}
                      jerseyNumber={matchedStarter?.jerseyNumber}
                      size="xs"
                      hideBottomStamp
                      className="!w-[30px] !h-[30px] !rounded-full"
                    />
                  </div>
                )}
              </div>
            </>
          );

          return canOpenDossier ? (
            <button
              key={row.posKey}
              type="button"
              data-testid={`pos-rank-cell-${row.posKey}`}
              onClick={() =>
                onOpenPersonDossier!({ entityType: 'PLAYER', entityId: row.starterId! })
              }
              title={`Inspect ${row.starterName} (${row.starterOvr} OVR) Player Dossier · Unit Avg ${row.unitScore}`}
              className="rounded-lg border border-[#1f2b3e] hover:border-emerald-400/60 bg-[#0b101b] hover:bg-[#101829] px-2.5 py-2 flex flex-col justify-between gap-1.5 min-w-0 text-left transition cursor-pointer group"
            >
              {tileContent}
            </button>
          ) : (
            <div
              key={row.posKey}
              data-testid={`pos-rank-cell-${row.posKey}`}
              className="rounded-lg border border-[#1f2b3e] bg-[#0b101b] px-2.5 py-2 flex flex-col justify-between gap-1.5 min-w-0"
            >
              {tileContent}
            </div>
          );
        })}
      </div>
    </section>
  );
};

// ============================================================================
// 4. 4-QUADRANT LOCKER ROOM CHEMISTRY, PERSONALITY CLASSES & HC RELATIONSHIPS
// ============================================================================

export const LockerRoomChemistryQuadrantPanel: React.FC<{
  state: LeagueState;
  onOpenPersonDossier: (target: RpgNpcTarget) => void;
}> = ({ state, onOpenPersonDossier }) => {
  const report = useMemo(() => buildLockerRoomChemistryQuadrantReport(state), [state]);

  const chemBarTone =
    report.overallChemistryLabel === 'Ecstatic'
      ? 'bg-emerald-400'
      : report.overallChemistryLabel === 'Happy'
      ? 'bg-cyan-400'
      : report.overallChemistryLabel === 'Tense'
      ? 'bg-amber-400'
      : 'bg-rose-400';

  const renderPlayerLink = (id: string, name: string, pos: string, extra?: string) => (
    <button
      key={id}
      type="button"
      data-testid="clickable-person-name"
      onClick={() => onOpenPersonDossier({ entityType: 'PLAYER', entityId: id })}
      className="text-left text-xs font-medium text-slate-100 hover:text-emerald-300 transition cursor-pointer truncate"
    >
      <span className="font-mono text-slate-400 mr-1">{pos}</span>
      {name}
      {extra ? <span className="font-mono text-[10px] text-slate-400 ml-1">{extra}</span> : null}
    </button>
  );

  return (
    <div
      data-testid="locker-room-chemistry-4quadrant-panel"
      className="space-y-4"
    >
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* QUADRANT 1: HEAD COACH PLAYER RELATIONSHIPS */}
        <section
          data-testid="chemistry-quadrant-hc-relationships"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2b3e]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h4 className="text-sm font-bold text-white">
                Head Coach ({report.hcName}) Player Relationships
              </h4>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {report.goodWithHc.length} Aligned · {report.frictionWithHc.length} Friction
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold text-emerald-400">
                Good Relationship With HC
              </div>
              <div className="divide-y divide-slate-800/70">
                {report.goodWithHc.map((r) => (
                  <div key={r.playerId} className="py-1.5 flex items-center justify-between gap-2">
                    {renderPlayerLink(r.playerId, r.name, r.pos)}
                    <span className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums shrink-0">
                      {r.hcRelScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold text-rose-400">
                Friction / Bad Relationship With HC
              </div>
              <div className="divide-y divide-slate-800/70">
                {report.frictionWithHc.length === 0 ? (
                  <div className="py-2 text-xs text-slate-400">
                    Zero active locker-room clashes with {report.hcName}.
                  </div>
                ) : (
                  report.frictionWithHc.map((r) => (
                    <div key={r.playerId} className="py-1.5 flex items-center justify-between gap-2">
                      {renderPlayerLink(r.playerId, r.name, r.pos)}
                      <span className="font-mono text-[11px] font-bold text-rose-400 tabular-nums shrink-0">
                        {r.hcRelScore}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* QUADRANT 2: CHEMISTRY & COHESION ROSTER STATUS */}
        <section
          data-testid="chemistry-quadrant-roster-status"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2b3e]">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h4 className="text-sm font-bold text-white">
                Chemistry &amp; Cohesion Roster Status
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
              {report.overallChemistryLabel} ({report.overallChemistryScore}%)
            </span>
          </div>

          <div className="h-2.5 w-full rounded bg-[#0b101b] border border-[#1f2b3e] overflow-hidden">
            <div
              className={`h-full ${chemBarTone}`}
              style={{ width: `${report.overallChemistryScore}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 max-h-60 overflow-y-auto pr-1">
            {report.top22RosterStatus.map((r) => (
              <div
                key={r.playerId}
                title={`${r.name} (${r.pos}) · Morale ${r.morale}/100 · ${r.personalityClass} · ${r.hcRelNote}`}
                className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/50 text-xs"
              >
                {renderPlayerLink(r.playerId, r.name, r.pos, `(${r.ovr})`)}
                <span
                  className={`font-mono text-[10px] font-bold shrink-0 ${
                    r.dotTone === 'emerald'
                      ? 'text-emerald-400'
                      : r.dotTone === 'amber'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                >
                  {r.dotTone === 'emerald' ? '🟢' : r.dotTone === 'amber' ? '🟡' : '🔴'}{' '}
                  {r.statusLabel}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* QUADRANT 3: PLAYER PERSONALITY CLASSES & LEADERSHIP BALANCE */}
        <section
          data-testid="chemistry-quadrant-personality-classes"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2b3e]">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-bold text-white">
                Player Personality Classes &amp; Leadership Balance
              </h4>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Active 53 Breakdown
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold text-emerald-400">
                Positive Leadership Classes
              </div>
              {[
                { label: 'Captains', list: report.positiveClasses.captains },
                { label: 'Vocal Leaders', list: report.positiveClasses.vocalLeaders },
                { label: 'Sparkplugs', list: report.positiveClasses.sparkplugs },
                { label: 'Locker Room Glue', list: report.positiveClasses.gluePranksters },
              ].map((grp) => (
                <div key={grp.label} className="space-y-0.5">
                  <div className="text-[10px] font-mono text-slate-400">
                    {grp.label} ({grp.list.length})
                  </div>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
                    {grp.list.length === 0 ? (
                      <span className="text-slate-500 text-[11px]">None</span>
                    ) : (
                      grp.list.slice(0, 5).map((p) => renderPlayerLink(p.playerId, p.name, p.pos))
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold text-rose-400">
                High-Maintenance / Volatile Classes
              </div>
              {[
                { label: 'Disruptive', list: report.volatileClasses.disruptive },
                { label: 'Outspoken Diva', list: report.volatileClasses.outspokenDiva },
                { label: 'Selfish Bag-Chaser', list: report.volatileClasses.selfishBagChaser },
                { label: 'Unmotivated', list: report.volatileClasses.unmotivated },
              ].map((grp) => (
                <div key={grp.label} className="space-y-0.5">
                  <div className="text-[10px] font-mono text-slate-400">
                    {grp.label} ({grp.list.length})
                  </div>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
                    {grp.list.length === 0 ? (
                      <span className="text-emerald-400/80 text-[11px]">None</span>
                    ) : (
                      grp.list.slice(0, 5).map((p) => renderPlayerLink(p.playerId, p.name, p.pos))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            data-testid="asst-hc-locker-room-cohesion-report"
            className="rounded-lg border border-slate-800 bg-[#0b101b] p-2.5 text-xs text-slate-200 leading-relaxed"
          >
            {report.asstHcCohesionReport}
          </div>
        </section>

        {/* QUADRANT 4: ACTIVE PLAYER COMPLAINTS & ROLE EXPECTATION MISMATCHES */}
        <section
          data-testid="chemistry-quadrant-role-complaints"
          className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-col gap-3 max-h-[360px]"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#1f2b3e] shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-bold text-white">
                Active Player Complaints &amp; Role Expectation Mismatches
              </h4>
            </div>
            <span className="text-[11px] font-mono text-amber-300 tabular-nums shrink-0">
              {report.activeComplaintsAndMismatches.length} Active
            </span>
          </div>

          {report.activeComplaintsAndMismatches.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-300">
              All 53 active players are aligned with their depth-chart roles and contract expectations.
            </div>
          ) : (
            <div
              data-testid="chemistry-complaints-scroll-container"
              className="divide-y divide-slate-800/70 max-h-56 overflow-y-auto pr-1 flex-1"
            >
              {report.activeComplaintsAndMismatches.map((r) => (
                <div key={r.playerId} className="py-2 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      {renderPlayerLink(r.playerId, r.name, r.pos, `· ${r.ovr} OVR`)}
                      {r.isRoleMismatch && (
                        <span className="font-mono text-[10px] font-bold text-rose-400">
                          Role Mismatch
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">{r.complaintText}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPersonDossier({ entityType: 'PLAYER', entityId: r.playerId })
                    }
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 font-mono text-[10px] font-bold transition shrink-0 cursor-pointer"
                  >
                    Address
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

// ============================================================================
// 5. FRONT-OFFICE & COACHING STAFF COHESION MATRIX (STAFF TAB)
// ============================================================================

export const StaffCohesionMatrixPanel: React.FC<{
  state: LeagueState;
  onOpenPersonDossier: (target: RpgNpcTarget) => void;
  onOpenStaffMarketplace?: () => void;
}> = ({ state, onOpenPersonDossier, onOpenStaffMarketplace }) => {
  const report = useMemo(() => buildStaffCohesionMatrixReport(state), [state]);

  const meterTone =
    report.cohesionLabel === 'Ecstatic' || report.cohesionLabel === 'Harmonious'
      ? 'bg-emerald-400'
      : report.cohesionLabel === 'Steady'
      ? 'bg-amber-400'
      : 'bg-rose-400';

  return (
    <div data-testid="staff-cohesion-matrix-panel" className="space-y-4">
      {/* Master Staff Cohesion Meter */}
      <section className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Master Staff Cohesion Meter — Front Office &amp; Coaching Alignment
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{report.summaryText}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase">Building Status</div>
              <div
                className={`text-sm font-black ${
                  report.cohesionLabel === 'Fractured'
                    ? 'text-rose-400'
                    : report.cohesionLabel === 'Steady'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {report.cohesionLabel} ({report.cohesionScore}/100)
              </div>
            </div>
            <div className="text-right pl-4 border-l border-[#1f2b3e]">
              <div className="text-[10px] text-slate-400 uppercase">Weekly XP Bonus</div>
              <div className="text-sm font-black text-cyan-300">
                +{report.practiceXpBonusPct}% Scheme &amp; XP
              </div>
            </div>
          </div>
        </div>
        <div className="h-2.5 w-full rounded bg-[#0b101b] border border-[#1f2b3e] overflow-hidden">
          <div className={`h-full ${meterTone}`} style={{ width: `${report.cohesionScore}%` }} />
        </div>
      </section>

      {/* Unified Front-Office & Coaching Staff Cohesion Table */}
      <section className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#1f2b3e]">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-cyan-400" />
            <h4 className="text-sm font-bold text-white">
              Front-Office &amp; Coaching Staff Cohesion Matrix ({report.rows.length} Key Leadership Seats)
            </h4>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Click any executive or coach to view Strategy Sliders &amp; Dossier
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-[#1f2b3e]">
              <tr>
                <th className="py-2 pr-3">Position / Tier</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Reputation</th>
                <th className="py-2 pr-3">Personality</th>
                <th className="py-2 pr-3">Works Well With</th>
                <th className="py-2 pr-3">Struggles With</th>
                <th className="py-2 pr-3">Player Rel.</th>
                <th className="py-2 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {report.rows.map((row) => (
                <tr key={row.id} className="hover:bg-[#0b101b]/80">
                  <td className="py-2 pr-3 text-slate-300 whitespace-nowrap">{row.positionTier}</td>
                  <td className="py-2 pr-3 font-sans font-semibold whitespace-nowrap">
                    {row.isVacant ? (
                      <span className="text-rose-400 font-mono font-bold">{row.name}</span>
                    ) : row.entityType === 'STAFF' ? (
                      <button
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          onOpenPersonDossier({ entityType: 'STAFF', entityId: row.entityId })
                        }
                        className="text-white hover:text-emerald-300 cursor-pointer"
                      >
                        {row.name}
                      </button>
                    ) : (
                      <span className="text-amber-300 font-bold">{row.name}</span>
                    )}
                  </td>
                  <td
                    className={`py-2 pr-3 font-bold whitespace-nowrap ${
                      row.reputation === 'Elite'
                        ? 'text-emerald-400'
                        : row.reputation === 'Good'
                        ? 'text-cyan-300'
                        : row.reputation === 'Fair'
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {row.isVacant ? '—' : row.reputation}
                  </td>
                  <td className="py-2 pr-3 text-slate-200 whitespace-nowrap">
                    {row.isVacant ? '—' : row.personality}
                  </td>
                  <td
                    className="py-2 pr-3 text-emerald-300 max-w-[200px] truncate"
                    title={row.worksWellWithNames.join(', ')}
                  >
                    {row.isVacant
                      ? '—'
                      : `${row.worksWellWithCount} (${row.worksWellWithNames.slice(0, 2).join(', ') || 'Neutral'})`}
                  </td>
                  <td
                    className="py-2 pr-3 text-rose-300 max-w-[190px] truncate"
                    title={row.strugglesWithNames.join(', ')}
                  >
                    {row.isVacant
                      ? '—'
                      : row.strugglesWithCount === 0
                      ? '0 Clashes'
                      : `${row.strugglesWithCount} (${row.strugglesWithNames.slice(0, 2).join(', ')})`}
                  </td>
                  <td
                    className={`py-2 pr-3 font-bold whitespace-nowrap ${
                      row.playerRelationships === 'Excellent'
                        ? 'text-emerald-400'
                        : row.playerRelationships === 'Good'
                        ? 'text-cyan-300'
                        : row.playerRelationships === 'Fair'
                        ? 'text-amber-300'
                        : 'text-rose-400'
                    }`}
                  >
                    {row.isVacant ? 'Offline' : row.playerRelationships}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {row.isVacant ? (
                      <button
                        type="button"
                        onClick={() => onOpenStaffMarketplace?.()}
                        className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-slate-950 border border-rose-500/40 text-[10px] font-bold transition cursor-pointer"
                      >
                        Hire Seat
                      </button>
                    ) : row.entityType === 'STAFF' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPersonDossier({ entityType: 'STAFF', entityId: row.entityId })
                        }
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 text-[10px] font-bold transition cursor-pointer"
                      >
                        Dossier / Sliders
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-500">Ownership</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
