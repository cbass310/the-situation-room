import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Sparkles,
  Newspaper,
  PartyPopper,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Radio,
  X,
  ArrowUpRight,
  Mic,
  Building2,
  UserCircle2,
  Zap,
  Globe2,
} from 'lucide-react';
import { LeagueState, RpgNpcTarget } from './types';
import {
  buildChampionshipParadeData,
  getOffseasonStageDisplayName,
} from './narrative42Engine';
import {
  generateLivingWorldMediaWire,
  LivingWorldMediaChannel,
  LivingWorldMediaStory,
} from './livingWorldMediaEngine';
import { TeamCrestSVG } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

// ============================================================================
// 1. GRIDIRON BOWL CHAMPIONS: VICTORY PARADE & RING CEREMONY CARD
// ============================================================================

interface ChampionshipVictoryParadeCardProps {
  state: LeagueState;
  onClaimParade?: () => void;
}

export const ChampionshipVictoryParadeCard: React.FC<ChampionshipVictoryParadeCardProps> = ({
  state,
  onClaimParade,
}) => {
  const parade = buildChampionshipParadeData(state);
  if (!parade || parade.alreadyClaimed) return null;

  return (
    <div
      data-testid="championship-victory-parade-card"
      className="bg-gradient-to-br from-amber-950/60 via-[#111827] to-emerald-950/40 border-2 border-amber-400/70 rounded-xl p-5 shadow-xl space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-500/30 pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400 text-[#060911] font-mono text-[10px] font-black uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              REIGNING {parade.seasonYear} GRIDIRON BOWL CHAMPIONS
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono text-[10px] font-bold">
              Final: {parade.finalScore} vs. {parade.opponentName}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-200 font-mono text-[10px] font-bold">
              MVP: {parade.mvpName}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
            <PartyPopper className="w-5 h-5 text-amber-400 shrink-0" />
            <span>
              🏆 GRIDIRON BOWL CHAMPIONS: VICTORY PARADE &amp; RING CEREMONY
            </span>
          </h3>
          <p className="text-xs text-slate-300">
            The <span className="font-bold text-amber-200">{parade.teamFullName}</span> ({parade.record}) hoisted the Gridiron Bowl trophy! Downtown {parade.city} is shut down for the championship parade, championship ring orders are live, and next season&apos;s suite deposits are surging.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            data-testid="claim-championship-parade-btn"
            onClick={() => onClaimParade?.()}
            className="px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#060911] font-mono text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition cursor-pointer flex items-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            🍾 Host Victory Parade (+${parade.merchWindfallM.toFixed(1)}M Cash · +{parade.fanPulseBonusPct}% Fan Pulse)
          </button>
          <button
            type="button"
            data-testid="complete-close-championship-parade-btn"
            onClick={() => onClaimParade?.()}
            className="px-3.5 py-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-[#060911] border border-emerald-400/50 font-mono text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ✓ Complete &amp; Close Ceremony
          </button>
        </div>
      </div>

      {/* 4 Celebratory Quotes: HC, QB1, Mayor, Chief of Staff */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {parade.quotes.map((q) => (
          <div
            key={q.role}
            className="bg-[#0b101b]/90 border border-amber-500/25 rounded-lg p-3 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 truncate">{q.speaker}</span>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">{q.role}</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-relaxed italic">{q.quote}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// HELPER: RESOLVE STORY SUBJECT -> RPG / DOSSIER TARGET
// ============================================================================

function resolveStoryRpgTarget(
  state: LeagueState,
  story: LivingWorldMediaStory
): RpgNpcTarget {
  const matchedOwner = state.owners.find(
    (o) =>
      (story.teamId && o.id === story.teamId) ||
      (story.teamAbbr && o.abbr === story.teamAbbr)
  );
  const isUserTeam = Boolean(matchedOwner?.isUser || story.isUserTeam);

  if (story.personEntityType === 'PLAYER') {
    if (isUserTeam) {
      const userPlayer = state.roster.find(
        (p) =>
          (story.personId && p.id === story.personId) ||
          (story.personName && p.name.toLowerCase() === story.personName.toLowerCase())
      );
      if (userPlayer) {
        return { entityType: 'PLAYER', entityId: userPlayer.id };
      }
    }
    return {
      entityType: 'RIVAL_PLAYER',
      entityId: story.personId || `rival_pl_${story.id}`,
      contextPayload: {
        rivalPlayerName: story.personName || story.headline,
        rivalTeamId: matchedOwner?.id || story.teamId,
        rivalTeamAbbr: matchedOwner?.abbr || story.teamAbbr,
      },
    };
  }

  if (story.personEntityType === 'RIVAL_PLAYER') {
    return {
      entityType: 'RIVAL_PLAYER',
      entityId: story.personId || `rival_pl_${story.id}`,
      contextPayload: {
        rivalPlayerName: story.personName || story.headline,
        rivalTeamId: matchedOwner?.id || story.teamId,
        rivalTeamAbbr: matchedOwner?.abbr || story.teamAbbr,
      },
    };
  }

  if (story.personEntityType === 'STAFF') {
    if (isUserTeam) {
      const st = state.staff.find(
        (s) =>
          (story.personId && s.id === story.personId) ||
          (story.personName && s.name.toLowerCase() === story.personName.toLowerCase())
      );
      if (st) {
        return { entityType: 'STAFF', entityId: st.id };
      }
    }
    return {
      entityType: 'RIVAL_STAFF',
      entityId: story.personId || `rival_st_${story.id}`,
      contextPayload: {
        rivalCoachName: story.personName || story.headline,
        rivalCoachRole: story.badgeTag,
        rivalTeamId: matchedOwner?.id || story.teamId,
        rivalTeamAbbr: matchedOwner?.abbr || story.teamAbbr,
      },
    };
  }

  if (story.personEntityType === 'RIVAL_STAFF') {
    return {
      entityType: 'RIVAL_STAFF',
      entityId: story.personId || `rival_st_${story.id}`,
      contextPayload: {
        rivalCoachName: story.personName || story.headline,
        rivalCoachRole: story.badgeTag,
        rivalTeamId: matchedOwner?.id || story.teamId,
        rivalTeamAbbr: matchedOwner?.abbr || story.teamAbbr,
      },
    };
  }

  return {
    entityType: 'MEDIA_PERSONALITY',
    entityId: story.personId || `media_story_${story.id}`,
    contextPayload: {
      mediaName: story.authorOrHost,
      mediaOutlet: story.masthead,
      mediaRole: story.authorRole,
    },
  };
}

// ============================================================================
// 2. FULL ARTICLE & BROADCAST TRANSCRIPT READER MODAL (PATCH 6.4.8)
// ============================================================================

interface LivingWorldArticleReaderModalProps {
  state: LeagueState;
  story: LivingWorldMediaStory;
  onClose: () => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const LivingWorldArticleReaderModal: React.FC<LivingWorldArticleReaderModalProps> = ({
  state,
  story,
  onClose,
  onOpenTeamDossier,
  onOpenRpgModal,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const matchedOwner = state.owners.find(
    (o) =>
      (story.teamId && o.id === story.teamId) ||
      (story.teamAbbr && o.abbr === story.teamAbbr)
  );

  const isRadio = story.channel === 'SPORTS_RADIO';
  const isMoves = story.channel === 'MOVES_FIRINGS';
  const isBeat = story.channel === 'BEAT_PAPER';

  const bannerStyles = isRadio
    ? 'from-rose-950/85 via-[#0e1422] to-amber-950/40 border-rose-500/45'
    : isMoves
    ? 'from-amber-950/75 via-[#0e1422] to-emerald-950/30 border-amber-500/45'
    : isBeat
    ? 'from-slate-900 via-[#0e1422] to-sky-950/35 border-sky-500/40'
    : 'from-cyan-950/60 via-[#0e1422] to-indigo-950/40 border-cyan-500/45';

  const channelLabel = isRadio
    ? '📻 SPORTS-TALK RADIO BROADCAST TRANSCRIPT'
    : isMoves
    ? '🚨 32-TEAM LEAGUE TRANSACTION & COACHING WIRE'
    : isBeat
    ? '🗞️ LOCAL METRO NEWSPAPER BEAT COLUMN'
    : '📱 NATIONAL NETWORK INSIDER REPORT';

  const rpgTarget = resolveStoryRpgTarget(state, story);

  return (
    <ModalPortal
      data-testid="living-world-article-reader-modal"
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-slate-700/80 shadow-2xl">
        {/* Publication Masthead / Radio Station Banner */}
        <div className={`shrink-0 bg-gradient-to-r ${bannerStyles} border-b px-5 py-4 flex items-start justify-between gap-4`}>
          <div className="flex items-start gap-3.5 min-w-0">
            {matchedOwner ? (
              <div className="shrink-0 mt-0.5 p-1 rounded-xl bg-[#060911]/80 border border-slate-700/70">
                <TeamCrestSVG team={matchedOwner} size={46} />
              </div>
            ) : (
              <div className="shrink-0 mt-0.5 w-12 h-12 rounded-xl bg-[#060911]/80 border border-slate-700/70 flex items-center justify-center">
                {isRadio ? (
                  <Mic className="w-6 h-6 text-rose-400" />
                ) : isMoves ? (
                  <Zap className="w-6 h-6 text-amber-400" />
                ) : (
                  <Newspaper className="w-6 h-6 text-sky-400" />
                )}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15 text-amber-300">
                  {channelLabel}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-cyan-300">
                  {story.stageLabel}
                </span>
                {story.badgeTag && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                    {story.badgeTag}
                  </span>
                )}
              </div>
              <div className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                {story.masthead}
              </div>
              <div className="text-xs font-mono text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-bold text-amber-200">{story.authorOrHost}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-400">{story.authorRole}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-400">{story.stageLabel}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="article-reader-close-btn"
            onClick={onClose}
            aria-label="Close article reader"
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Full Story / Transcript Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5 space-y-4">
          <div className="space-y-2 border-b border-slate-800/90 pb-4">
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight tracking-tight">
              {story.headline}
            </h2>
            {story.subhead && (
              <p className="text-sm font-medium text-emerald-300/95 leading-snug">
                {story.subhead}
              </p>
            )}
          </div>

          <div className="space-y-3.5">
            {story.fullParagraphs.map((para, pIdx) => {
              const isTranscriptLine = isRadio && /^(HOST|CALLER|VINNY|SANDER|TESSA|MARCUS|PRODUCER|STUDIO|ON AIR)/i.test(para);
              return (
                <p
                  key={pIdx}
                  className={
                    isTranscriptLine
                      ? 'text-sm text-slate-100 leading-relaxed bg-[#111827] border-l-2 border-rose-400/80 rounded-r-lg px-4 py-2.5 font-sans'
                      : 'text-sm text-slate-200 leading-relaxed font-sans'
                  }
                >
                  {para}
                </p>
              );
            })}
          </div>
        </div>

        {/* Interactive Action Footer: Open Team Franchise Card & Open Subject Dossier */}
        <div className="shrink-0 bg-[#080d17] border-t border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {matchedOwner && onOpenTeamDossier && (
              <button
                type="button"
                data-testid="article-reader-open-team-btn"
                onClick={() => {
                  onClose();
                  onOpenTeamDossier(matchedOwner.id);
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-[#060911] border border-emerald-400/50 font-mono text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>🏛️ Open {matchedOwner.city} {matchedOwner.name} Franchise Card</span>
              </button>
            )}
            {onOpenRpgModal && (story.personName || story.authorOrHost) && (
              <button
                type="button"
                data-testid="article-reader-open-person-btn"
                onClick={() => {
                  onClose();
                  onOpenRpgModal(rpgTarget);
                }}
                className="px-3.5 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-200 hover:text-[#060911] border border-sky-400/50 font-mono text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5" />
                <span>
                  👤 Open {story.personName || story.authorOrHost} Dossier
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs font-bold transition cursor-pointer"
          >
            Close Reader
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. 32-TEAM LIVING WORLD MEDIA, BEAT NEWSPAPER & SPORTS-TALK RADIO WIRE PANEL
// ============================================================================

type LivingWorldFilterId = 'ALL' | LivingWorldMediaChannel;

interface PhaseAwareMediaWirePanelProps {
  state: LeagueState;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
  onOpenTeamDossier?: (teamIdOrName: string) => void;
  onSelectStory?: (story: LivingWorldMediaStory) => void;
}

export const PhaseAwareMediaWirePanel: React.FC<PhaseAwareMediaWirePanelProps> = ({
  state,
  onOpenRpgModal,
  onOpenTeamDossier,
  onSelectStory,
}) => {
  const [aiStories, setAiStories] = useState<LivingWorldMediaStory[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [wireFilter, setWireFilter] = useState<LivingWorldFilterId>('ALL');
  const [internalSelectedStory, setInternalSelectedStory] =
    useState<LivingWorldMediaStory | null>(null);

  const openStory = (story: LivingWorldMediaStory) => {
    if (onSelectStory) {
      onSelectStory(story);
    } else {
      setInternalSelectedStory(story);
    }
  };

  const livingWorldStories = React.useMemo(
    () => generateLivingWorldMediaWire(state),
    [state]
  );

  const allStories = React.useMemo(() => {
    if (!aiStories || aiStories.length === 0) return livingWorldStories;
    return [...aiStories, ...livingWorldStories];
  }, [aiStories, livingWorldStories]);

  const beatStories = React.useMemo(
    () => allStories.filter((s) => s.channel === 'BEAT_PAPER'),
    [allStories]
  );
  const radioStories = React.useMemo(
    () => allStories.filter((s) => s.channel === 'SPORTS_RADIO'),
    [allStories]
  );
  const moveStories = React.useMemo(
    () => allStories.filter((s) => s.channel === 'MOVES_FIRINGS'),
    [allStories]
  );
  const insiderStories = React.useMemo(
    () => allStories.filter((s) => s.channel === 'INSIDER_SCOOP'),
    [allStories]
  );

  const liveAiEnabled = Boolean(state.leagueSettings?.enableLiveGeminiNarrative);
  const phaseLock = allStories[0]?.phaseLock || state.phase.toUpperCase();
  const stageBadge =
    state.phase === 'Offseason'
      ? `Offseason ${getOffseasonStageDisplayName(state.week)}`
      : `${state.phase} · Week ${state.week}`;

  React.useEffect(() => {
    setAiStories(null);
    setAiError(null);
  }, [state.seasonYear, state.phase, state.week, state.isReigningChampion]);

  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const hc = state.staff.find((s) => s.id === 'hc');
  const gm = state.staff.find((s) => s.id === 'gm');
  const qb1 = state.roster.find((p) => p.pos === 'QB') || state.roster[0];

  const handleGenerateLiveAiHeadlines = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/narrative/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seasonYear: state.seasonYear,
          phase: state.phase,
          week: state.week,
          stageName: stageBadge,
          teamName: `${userTeam.city} ${userTeam.name}`,
          record: `${userTeam.wins}-${userTeam.losses}`,
          isReigningChampion: Boolean(state.isReigningChampion),
          lastSeasonSummary: state.lastSeasonSummary || null,
          coachName: hc?.name || 'Head Coach',
          gmName: gm?.name || 'General Manager',
          starPlayer: qb1 ? `${qb1.pos} ${qb1.name} (${qb1.ovr} OVR)` : 'Franchise Star',
          topTopics: livingWorldStories.slice(0, 6).map((s) => s.headline),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !Array.isArray(data.stories) || data.stories.length === 0) {
        throw new Error(
          data.error || `Live AI narrative request failed (HTTP ${resp.status}).`
        );
      }
      const mapped: LivingWorldMediaStory[] = data.stories.map(
        (
          s: {
            category?: string;
            outlet?: string;
            headline?: string;
            subhead?: string;
            body?: string;
            tag?: string;
          },
          idx: number
        ) => {
          const fallback = livingWorldStories[idx] || livingWorldStories[0];
          const bodyText = s.body || fallback?.summary || '';
          const hl = s.headline || fallback?.headline || 'NFU Breaking Update';
          return {
            id: `live_ai_wire_${state.seasonYear}_${state.phase}_${state.week}_${idx}`,
            channel: 'INSIDER_SCOOP',
            channelLabel: 'National Insider Scoops',
            badgeTag: s.tag || 'LIVE AI SCOOP',
            masthead: s.outlet || 'NFU National Desk · Live Edition',
            authorOrHost: 'Brent Halstead',
            authorRole: 'National NFU Insider',
            stageLabel: stageBadge,
            phaseLock,
            headline: hl,
            subhead: s.subhead || fallback?.subhead || '',
            summary: bodyText,
            fullParagraphs: [
              bodyText,
              `League executives around the 32-team NFU confirmed the ripple effects are already shaping boardroom discussions in ${userTeam.city} and across both conferences.`,
            ],
            teamId: userTeam.id,
            teamAbbr: userTeam.abbr,
            teamName: `${userTeam.city} ${userTeam.name}`,
            isUserTeam: true,
            personName: hc?.name || qb1?.name,
            personId: hc?.id || qb1?.id,
            personEntityType: hc ? 'STAFF' : 'PLAYER',
            tickerLine: `✨ LIVE AI DESK: ${hl}`,
          };
        }
      );
      setAiStories(mapped);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Live Gemini AI Media service. Deterministic Living World wire remains active.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const hexToRgba = (hex: string, alpha: number): string => {
    const clean = (hex || '#14b8a6').replace('#', '').trim();
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : clean.length === 6
        ? clean
        : '14b8a6';
    const r = parseInt(full.slice(0, 2), 16) || 20;
    const g = parseInt(full.slice(2, 4), 16) || 184;
    const b = parseInt(full.slice(4, 6), 16) || 166;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const renderStoryCard = (
    story: LivingWorldMediaStory,
    testId: string,
    compact = false
  ) => {
    const matchedOwner = state.owners.find(
      (o) =>
        (story.teamId && o.id === story.teamId) ||
        (story.teamAbbr && o.abbr === story.teamAbbr)
    );
    const isRadio = story.channel === 'SPORTS_RADIO';
    const isMoves = story.channel === 'MOVES_FIRINGS';
    const isBeat = story.channel === 'BEAT_PAPER';
    const isInsider = story.channel === 'INSIDER_SCOOP';

    // v7.6.7: Team-color 3px top strip + 14% icon radial glow on local Beat & Local Radio cards;
    // keep NFU Network / National Insiders cleanly separated in neutral league teal/gold.
    const isNationalDeskOutlet =
      isInsider || /^(NFU\s+(Network|National|Front Office|Insider)|National\s+Sports-Talk)/i.test(story.masthead || '');
    const useTeamColorAccent = Boolean(matchedOwner && (isBeat || isRadio) && !isNationalDeskOutlet);
    const isGoldLeagueAccent =
      story.badgeTag === 'VICTORY PARADE' ||
      story.badgeTag === '32-TEAM POWER PULSE' ||
      /POWER PULSE/i.test(story.masthead || '');
    const teamPrimaryHex = matchedOwner?.color || '#38bdf8';
    const nationalAccentHex = isGoldLeagueAccent ? '#f59e0b' : '#14b8a6';
    const topAccentHex = useTeamColorAccent
      ? teamPrimaryHex
      : isNationalDeskOutlet
      ? nationalAccentHex
      : undefined;

    const cardBorder =
      story.badgeTag === 'VICTORY PARADE'
        ? 'bg-amber-950/25 border-amber-400/50 hover:border-amber-300 border-t-[3px]'
        : useTeamColorAccent
        ? 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500/70 border-t-[3px]'
        : isNationalDeskOutlet
        ? isGoldLeagueAccent
          ? 'bg-[#0b101b] border-[#1f2b3e] hover:border-amber-400/55 border-t-[3px]'
          : 'bg-[#0b101b] border-[#1f2b3e] hover:border-teal-400/55 border-t-[3px]'
        : isMoves && story.isUserTeam
        ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
        : isMoves
        ? 'bg-[#0b101b] border-amber-500/30 hover:border-amber-400/65'
        : 'bg-[#0b101b] border-[#1f2b3e] hover:border-cyan-400/65';

    const badgeColor = isRadio
      ? 'text-rose-300 bg-rose-500/15 border-rose-400/35'
      : isMoves
      ? 'text-amber-300 bg-amber-500/15 border-amber-400/35'
      : isBeat
      ? 'text-sky-300 bg-sky-500/15 border-sky-400/35'
      : isGoldLeagueAccent
      ? 'text-amber-300 bg-amber-500/15 border-amber-400/35'
      : 'text-teal-300 bg-teal-500/15 border-teal-400/35';

    const iconGlowStyle: React.CSSProperties | undefined = useTeamColorAccent
      ? {
          background: `radial-gradient(circle at center, ${hexToRgba(teamPrimaryHex, 0.15)} 0%, ${hexToRgba(teamPrimaryHex, 0.05)} 65%, transparent 100%)`,
          boxShadow: `0 0 12px ${hexToRgba(teamPrimaryHex, 0.14)}`,
        }
      : isNationalDeskOutlet
      ? {
          background: `radial-gradient(circle at center, ${hexToRgba(nationalAccentHex, 0.14)} 0%, ${hexToRgba(nationalAccentHex, 0.04)} 65%, transparent 100%)`,
          boxShadow: `0 0 10px ${hexToRgba(nationalAccentHex, 0.12)}`,
        }
      : undefined;

    const articleStyle: React.CSSProperties | undefined = topAccentHex
      ? ({
          borderTopColor: topAccentHex,
          '--news-accent-color': topAccentHex,
        } as React.CSSProperties)
      : undefined;

    return (
      <article
        key={story.id}
        data-testid={testId}
        data-phase-lock={story.phaseLock}
        data-channel={story.channel}
        data-accent-mode={useTeamColorAccent ? 'team-local' : isNationalDeskOutlet ? 'league-national' : 'moves'}
        data-accent-color={topAccentHex || ''}
        style={articleStyle}
        className={`rounded-xl border ${topAccentHex ? 'news-card-accent-top' : ''} ${compact ? 'p-3.5' : 'p-4'} flex flex-col justify-between space-y-2.5 transition group ${cardBorder}`}
      >
        <div className="space-y-2">
          {/* Masthead / Channel Strip */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {matchedOwner && (
                <button
                  type="button"
                  title={`Open ${matchedOwner.city} ${matchedOwner.name} Franchise Card`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenTeamDossier?.(matchedOwner.id);
                  }}
                  style={iconGlowStyle}
                  className="shrink-0 p-1 rounded-lg hover:scale-105 transition cursor-pointer"
                >
                  <TeamCrestSVG team={matchedOwner} size={24} />
                </button>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-200 leading-snug">
                  {story.masthead}
                </div>
                <div className="text-[10px] font-mono text-slate-400 leading-snug">
                  {story.authorOrHost} · {story.stageLabel}
                </div>
              </div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-black uppercase tracking-wider shrink-0 ${badgeColor}`}
            >
              {story.badgeTag}
            </span>
          </div>

          {/* Clickable Headline + Subhead + Preview */}
          <button
            type="button"
            data-testid={`open-article-btn-${story.id}`}
            onClick={() => openStory(story)}
            className="w-full text-left space-y-1.5 cursor-pointer"
          >
            <h4 className="text-sm font-black text-white group-hover:text-emerald-300 leading-snug transition">
              {story.headline}
            </h4>
            {story.subhead && (
              <p className="text-xs font-medium text-emerald-300/90 leading-snug">
                {story.subhead}
              </p>
            )}
            <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
              {story.summary}
            </p>
          </button>
        </div>

        {/* Footer: Subject Dossier Link + Read Full Article / Transcript CTA */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[10px] font-mono">
          <button
            type="button"
            data-testid="clickable-person-name"
            onClick={(e) => {
              e.stopPropagation();
              if (!onOpenRpgModal) return;
              onOpenRpgModal(resolveStoryRpgTarget(state, story));
            }}
            className="text-cyan-300 hover:text-amber-300 underline decoration-cyan-500/40 underline-offset-2 font-bold cursor-pointer truncate max-w-[55%]"
          >
            {story.personName || story.authorOrHost}
          </button>
          <button
            type="button"
            onClick={() => openStory(story)}
            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-200 font-bold cursor-pointer shrink-0"
          >
            <span>{isRadio ? 'Transcript' : 'Read Full'}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </article>
    );
  };

  // Stories for the top editorial grid when viewing ALL / BEAT_PAPER / SPORTS_RADIO / INSIDER_SCOOP
  const editorialStories: LivingWorldMediaStory[] = React.useMemo(() => {
    if (wireFilter === 'BEAT_PAPER') return beatStories;
    if (wireFilter === 'SPORTS_RADIO') return radioStories;
    if (wireFilter === 'INSIDER_SCOOP') return insiderStories;
    if (wireFilter === 'MOVES_FIRINGS') return [];
    // ALL: Interleave top Beat, Radio, and National Insider scoops for an authentic front-page sports desk
    const interleaved: LivingWorldMediaStory[] = [];
    const maxLen = Math.max(beatStories.length, radioStories.length, insiderStories.length);
    for (let i = 0; i < maxLen; i++) {
      if (beatStories[i]) interleaved.push(beatStories[i]);
      if (radioStories[i]) interleaved.push(radioStories[i]);
      if (insiderStories[i]) interleaved.push(insiderStories[i]);
    }
    return interleaved;
  }, [wireFilter, beatStories, radioStories, insiderStories]);

  return (
    <div
      data-testid="phase-aware-media-wire"
      data-phase-lock={phaseLock}
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 space-y-4"
    >
      {aiError && (
        <div
          data-testid="media-wire-ai-error"
          className="px-3 py-2 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {/* SINGLE-ROW FILTER PILLS */}
      <div
        className="flex flex-wrap items-center justify-between gap-2"
        role="tablist"
        aria-label="Living World Media Channel Filter"
      >
        <div className="flex flex-nowrap items-center gap-1.5 bg-[#060911] p-1 rounded-xl border border-[#1f2b3e] text-xs font-mono overflow-x-auto">
          <button
            type="button"
            role="tab"
            aria-selected={wireFilter === 'ALL'}
            data-testid="wire-filter-all"
            onClick={() => setWireFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              wireFilter === 'ALL'
                ? 'bg-emerald-500 text-[#060911]'
                : 'text-slate-300 hover:text-white hover:bg-[#111827]'
            }`}
          >
            All ({allStories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wireFilter === 'BEAT_PAPER'}
            data-testid="wire-filter-beat"
            onClick={() => setWireFilter('BEAT_PAPER')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              wireFilter === 'BEAT_PAPER'
                ? 'bg-sky-400 text-[#060911]'
                : 'text-slate-300 hover:text-white hover:bg-[#111827]'
            }`}
          >
            Newspapers ({beatStories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wireFilter === 'SPORTS_RADIO'}
            data-testid="wire-filter-radio"
            onClick={() => setWireFilter('SPORTS_RADIO')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              wireFilter === 'SPORTS_RADIO'
                ? 'bg-rose-400 text-[#060911]'
                : 'text-slate-300 hover:text-white hover:bg-[#111827]'
            }`}
          >
            Radio ({radioStories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wireFilter === 'MOVES_FIRINGS'}
            data-testid="wire-filter-transactions"
            onClick={() => setWireFilter('MOVES_FIRINGS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              wireFilter === 'MOVES_FIRINGS'
                ? 'bg-amber-400 text-[#060911]'
                : 'text-slate-300 hover:text-white hover:bg-[#111827]'
            }`}
          >
            Transactions ({moveStories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wireFilter === 'INSIDER_SCOOP'}
            data-testid="wire-filter-media"
            onClick={() => setWireFilter('INSIDER_SCOOP')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              wireFilter === 'INSIDER_SCOOP'
                ? 'bg-cyan-400 text-[#060911]'
                : 'text-slate-300 hover:text-white hover:bg-[#111827]'
            }`}
          >
            Insiders ({insiderStories.length})
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] font-bold text-cyan-300">
            {stageBadge}
          </span>
          {liveAiEnabled && (
            <>
              {aiStories && (
                <button
                  type="button"
                  onClick={() => setAiStories(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-mono text-[11px] font-bold cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                data-testid="media-wire-generate-ai-btn"
                disabled={aiLoading}
                onClick={handleGenerateLiveAiHeadlines}
                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{aiLoading ? 'Generating...' : '✨ AI Edition'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* CHANNEL 1, 2 & 4: BEAT NEWSPAPERS, SPORTS-TALK RADIO & NATIONAL INSIDER SCOOPS */}
      {editorialStories.length > 0 && (
        <div
          data-testid="living-world-editorial-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5"
        >
          {editorialStories.map((story, idx) =>
            renderStoryCard(story, `phase-media-story-${idx}`)
          )}
        </div>
      )}

      {/* CHANNEL 3: 32-TEAM COACHING FIRINGS, HIRINGS, POACHINGS & ROSTER MOVES */}
      {(wireFilter === 'ALL' || wireFilter === 'MOVES_FIRINGS') && moveStories.length > 0 && (
        <div
          data-testid="league-wire-live-transactions-section"
          className="pt-3 border-t border-[#1f2b3e] space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-400">
              Transactions
            </div>
            <span className="text-[10px] font-mono text-slate-400 tabular-nums">
              {moveStories.length} Dispatches
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {moveStories
              .slice(0, wireFilter === 'MOVES_FIRINGS' ? 18 : 6)
              .map((txStory, idx) => renderStoryCard(txStory, `wire-tx-story-${idx}`, true))}
          </div>
        </div>
      )}

      {/* PATCH 6.5.6: Official Division Realignment & Schedule Re-Justification Banner in News (Broadcast Booths consolidated into Media tab) */}
      {(state.divisionRealignmentHistory || []).length > 0 && (
        <div
          data-testid="news-division-realignment-banner"
          className="rounded-xl bg-emerald-950/35 border border-emerald-500/45 p-3.5 space-y-1"
        >
          <div className="text-xs font-mono font-extrabold text-emerald-300 uppercase tracking-wider">
            🗺️ NFU Geographical Division Realignment &amp; Schedule Re-Justification Complete
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {state.divisionRealignmentHistory![0].summaryBanner}
          </p>
        </div>
      )}

      {/* Fallback local modal if parent does not manage activeArticleStory */}
      {internalSelectedStory && (
        <LivingWorldArticleReaderModal
          state={state}
          story={internalSelectedStory}
          onClose={() => setInternalSelectedStory(null)}
          onOpenTeamDossier={onOpenTeamDossier}
          onOpenRpgModal={onOpenRpgModal}
        />
      )}
    </div>
  );
};
