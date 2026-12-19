import React from 'react';
import { ModalPortal } from './ModalPortal';
import {
  Award,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  Globe,
  Music,
  Plane,
  ShoppingBag,
  Sparkles,
  Tv,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BroadcastSlotId,
  ChristmasTravelOptionId,
  HolidayHalftimeShowOptionId,
  LeagueState,
} from './types';
import {
  BROADCAST_SLOT_META,
  HALFTIME_SHOW_CATALOG,
  buildInitialHolidayGauntletState,
  calculateBlackFridayFlashSaleDropM,
  isHolidayHostBroadcastSlot,
} from './engine';
import {
  BroadcastNetworkLogoSvg,
  resolveBroadcastNetworkBrand,
} from './broadcastNetworkBranding';

// ============================================================================
// 1. 2026 5-GAME THANKSGIVING & CHRISTMAS STREAMING GAUNTLET + BOARDROOM LOBBY
// ============================================================================

interface HolidayBroadcastGauntletOverviewPanelProps {
  state: LeagueState;
  context: 'SCHEDULE' | 'BOARDROOM';
  showBroadcastCommittee?: boolean;
  onLobbyHolidayShowcase: (targetSlot: BroadcastSlotId, weekNum: number) => void;
  onOpenHalftimeSpectacleModal: (weekNum: number, slot: BroadcastSlotId) => void;
  onJumpToWeek?: (weekNum: number) => void;
}

export interface BroadcastCommitteeLobbyCardProps {
  state: LeagueState;
  onLobbyHolidayShowcase: (targetSlot: BroadcastSlotId, weekNum: number) => void;
  onOpenHalftimeSpectacleModal: (weekNum: number, slot: BroadcastSlotId) => void;
}

export const BroadcastCommitteeLobbyCard: React.FC<BroadcastCommitteeLobbyCardProps> = ({
  state,
  onLobbyHolidayShowcase,
  onOpenHalftimeSpectacleModal,
}) => {
  const hg = state.holidayGauntlet || buildInitialHolidayGauntletState();
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const week12Games = state.schedule?.[11] || [];
  const week16Games = state.schedule?.[15] || [];

  const userWk12Game = week12Games.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const userWk16Game = week16Games.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );

  const topStarOvr = Math.max(
    userTeam.ovr,
    ...(state.roster || []).map((p) => p.ovr || 0)
  );
  const qualifiesAutomaticHost =
    (state.stadium?.condition || 0) >= 85 || topStarOvr >= 84;

  const userHostsWk12Holiday = Boolean(
    userWk12Game &&
      userWk12Game.homeId === state.userTeamId &&
      isHolidayHostBroadcastSlot(userWk12Game.broadcastSlot)
  );
  const userHostsWk16Christmas = Boolean(
    userWk16Game &&
      userWk16Game.homeId === state.userTeamId &&
      userWk16Game.broadcastSlot === 'CHRISTMAS_NETFLIX'
  );

  const showcaseLobbyTargets: {
    slot: BroadcastSlotId;
    week: number;
    title: string;
    partner: string;
    perk: string;
  }[] = [
    {
      slot: 'THANKSGIVING_EVE_NETFLIX',
      week: 12,
      title: 'Thanksgiving Eve Primetime',
      partner: 'CineStream Global',
      perk: 'Halftime Mega-Concert + Global Streaming Merch Surge',
    },
    {
      slot: 'THANKSGIVING_EARLY_CBS',
      week: 12,
      title: 'Thanksgiving Classic Showcase',
      partner: 'Network 1 National',
      perk: 'Turkey Leg MVP + +25% Luxury Suite Uplift',
    },
    {
      slot: 'BLACK_FRIDAY_PRIME',
      week: 12,
      title: 'Black Friday Commerce Bowl',
      partner: 'Apex Prime Global',
      perk: 'Flash-Sale Jersey Drop + National Retail Integration',
    },
    {
      slot: 'CHRISTMAS_NETFLIX',
      week: 16,
      title: 'Christmas Day Global Showcase',
      partner: 'CineStream Global',
      perk: 'Global Halftime Concert + +$8M Holiday Gate Uplift',
    },
  ];

  return (
    <div
      data-testid="media-broadcast-committee-card"
      className="bg-[#111827] border border-emerald-500/35 rounded-xl p-4 space-y-3.5 shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f2b3e] pb-3">
        <div>
          <div className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
            BOARDROOM BROADCAST COMMITTEE · VOLUNTEER OR LOBBY TO HOST HOLIDAY SHOWCASE
          </div>
          <div className="text-xs text-slate-400 mt-1 max-w-3xl">
            Clubs with Stadium Condition &ge; 85% or Star Power &ge; 84 OVR qualify to volunteer immediately ($0 fee); otherwise lobby the Broadcast Committee ($1.0M hospitality). Securing home host rights unlocks the Halftime Mega-Concert &amp; Global Streaming Merch Surge.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs font-mono text-slate-300 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-1.5 tabular-nums">
            Host Qualification:{' '}
            <strong
              className={
                qualifiesAutomaticHost ? 'text-emerald-400' : 'text-amber-300'
              }
            >
              {qualifiesAutomaticHost ? 'ELIGIBLE' : 'LOBBY REQUIRED'}
            </strong>{' '}
            (Stadium {state.stadium.condition}% · Peak Star {topStarOvr} OVR)
          </div>

          {(userHostsWk12Holiday ||
            userWk12Game?.broadcastSlot === 'THANKSGIVING_EVE_NETFLIX') && (
            <button
              type="button"
              data-testid="holiday-open-wk12-halftime-modal"
              onClick={() =>
                onOpenHalftimeSpectacleModal(
                  12,
                  userWk12Game?.broadcastSlot || 'THANKSGIVING_EVE_NETFLIX'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              {hg.week12HalftimeBooking
                ? `Wk 12 Halftime: ${hg.week12HalftimeBooking.actName}`
                : 'Book Wk 12 Halftime Mega-Concert'}
            </button>
          )}

          {userHostsWk16Christmas && (
            <button
              type="button"
              data-testid="holiday-open-wk16-halftime-modal"
              onClick={() =>
                onOpenHalftimeSpectacleModal(16, 'CHRISTMAS_NETFLIX')
              }
              className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              {hg.week16HalftimeBooking
                ? `Xmas Halftime: ${hg.week16HalftimeBooking.actName}`
                : 'Book Xmas Halftime Mega-Concert'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {showcaseLobbyTargets.map((item) => {
          const targetWeekGames = state.schedule?.[item.week - 1] || [];
          const userGameInWeek = targetWeekGames.find(
            (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
          );
          const alreadyHostingSlot = Boolean(
            userGameInWeek &&
              userGameInWeek.homeId === state.userTeamId &&
              userGameInWeek.broadcastSlot === item.slot
          );
          const gameAlreadyPlayed = Boolean(userGameInWeek?.played);
          const brand = resolveBroadcastNetworkBrand(item.slot, item.partner);

          return (
            <div
              key={item.slot}
              data-testid={`holiday-showcase-card-${item.slot}`}
              data-network-brand={brand.id}
              style={{
                borderWidth: '1.5px',
                borderStyle: 'solid',
                borderColor: brand.borderHex,
                boxShadow: `0 0 18px -10px ${brand.glowRgba}`,
              }}
              className="relative overflow-hidden bg-[#0b101b] rounded-lg p-3 pt-3.5 flex flex-col justify-between gap-2.5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px]"
                style={{
                  background: `linear-gradient(90deg, ${brand.accentHex}, ${brand.borderHex} 65%, transparent)`,
                }}
              />
              <div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <BroadcastNetworkLogoSvg networkId={brand.id} size={20} />
                  <div
                    className={`text-[10px] font-mono font-bold truncate ${brand.textClass}`}
                  >
                    WEEK {item.week} · {item.partner}
                  </div>
                </div>
                <div className="text-xs font-bold text-white mt-1">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {item.perk}
                </div>
              </div>

              <button
                type="button"
                data-testid={`lobby-holiday-${item.slot}`}
                disabled={alreadyHostingSlot || gameAlreadyPlayed}
                onClick={() => onLobbyHolidayShowcase(item.slot, item.week)}
                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  alreadyHostingSlot
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : gameAlreadyPlayed
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-[#060911]'
                }`}
              >
                {alreadyHostingSlot
                  ? '✓ Hosting Home Showcase'
                  : gameAlreadyPlayed
                  ? `Week ${item.week} Completed`
                  : qualifiesAutomaticHost
                  ? `Volunteer to Host (Wk ${item.week})`
                  : `Lobby Committee ($1.0M)`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HolidayBroadcastGauntletOverviewPanel: React.FC<
  HolidayBroadcastGauntletOverviewPanelProps
> = ({
  state,
  context,
  showBroadcastCommittee,
  onLobbyHolidayShowcase,
  onOpenHalftimeSpectacleModal,
  onJumpToWeek,
}) => {
  const shouldRenderCommittee =
    showBroadcastCommittee !== undefined ? showBroadcastCommittee : context === 'BOARDROOM';
  const hg = state.holidayGauntlet || buildInitialHolidayGauntletState();
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const teamMap: Record<string, typeof userTeam> = {};
  state.owners.forEach((o) => {
    teamMap[o.id] = o;
  });

  const week12Games = state.schedule?.[11] || [];
  const week16Games = state.schedule?.[15] || [];
  const week18Games = state.schedule?.[17] || [];

  const userWk12Game = week12Games.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const userWk16Game = week16Games.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );
  const userWk18Game = week18Games.find(
    (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
  );

  const topStarOvr = Math.max(
    userTeam.ovr,
    ...(state.roster || []).map((p) => p.ovr || 0)
  );
  const qualifiesAutomaticHost =
    (state.stadium?.condition || 0) >= 85 || topStarOvr >= 84;

  const week12StandaloneGames = week12Games.filter((g) =>
    [
      'THANKSGIVING_EVE_NETFLIX',
      'THANKSGIVING_EARLY_CBS',
      'THANKSGIVING_LATE_FOX',
      'THANKSGIVING_NIGHT_NBC',
      'BLACK_FRIDAY_PRIME',
    ].includes(g.broadcastSlot || '')
  );

  const week16ChristmasGames = week16Games.filter(
    (g) => g.broadcastSlot === 'CHRISTMAS_NETFLIX'
  );

  const week18CineStreamGame = week18Games.find(
    (g) => g.broadcastSlot === 'WEEK18_NETFLIX_SAT'
  );

  const showcaseLobbyTargets: {
    slot: BroadcastSlotId;
    week: number;
    title: string;
    partner: string;
    perk: string;
  }[] = [
    {
      slot: 'THANKSGIVING_EVE_NETFLIX',
      week: 12,
      title: 'WED NIGHT: Thanksgiving Eve on CineStream',
      partner: 'CineStream Global (200+ Countries)',
      perk: '3-Day Turnaround + 10-Day Mini-Bye + +35% Black Friday Merch Boost + Halftime Mega-Concert',
    },
    {
      slot: 'BLACK_FRIDAY_PRIME',
      week: 12,
      title: 'BLACK FRIDAY: Aether Stream Prime Showcase',
      partner: 'Aether Stream Prime Free-to-Stream',
      perk: 'Global E-Commerce Spotlight + +35% Black Friday Blackout Jersey Flash Drop',
    },
    {
      slot: 'CHRISTMAS_NETFLIX',
      week: 16,
      title: 'DEC 25: Christmas Day CineStream Doubleheader',
      partner: 'CineStream Global Doubleheader',
      perk: 'Global Christmas Host + Mega-Arena Rock Icons-Style Halftime Mega-Concert + Family Charter Morale Event',
    },
    {
      slot: 'WEEK18_NETFLIX_SAT',
      week: 18,
      title: 'WEEK 18: CineStream Saturday Playoff Showcase',
      partner: 'CineStream + NFU Honors Broadcast',
      perk: 'Standalone Saturday Playoff-Clinching Spotlight + NFU Honors Red Carpet Exposure',
    },
  ];

  const userHostsWk12Holiday = Boolean(
    userWk12Game &&
      userWk12Game.homeId === state.userTeamId &&
      isHolidayHostBroadcastSlot(userWk12Game.broadcastSlot)
  );
  const userHostsWk16Christmas = Boolean(
    userWk16Game &&
      userWk16Game.homeId === state.userTeamId &&
      userWk16Game.broadcastSlot === 'CHRISTMAS_NETFLIX'
  );

  return (
    <div className="bg-[#111827] border border-rose-500/35 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f2b3e] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-rose-400 font-bold">
              2026 HOLIDAY BROADCAST &amp; STREAMING MEGAPLEX
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-amber-300">
              5-Game Thanksgiving Gauntlet · Christmas CineStream Doubleheader · Week 18 Sat + NFU Honors
            </span>
          </div>
          <h3 className="text-base font-bold text-white mt-1">
            {context === 'BOARDROOM'
              ? 'Broadcast Committee Holiday Host Lobby & Streaming Package Allocation'
              : 'Week 12 Thanksgiving 5-Game Gauntlet & Week 16/18 CineStream Holiday Package'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs font-mono text-slate-300 bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-3 py-1.5 tabular-nums">
            Host Qualification:{' '}
            <strong
              className={
                qualifiesAutomaticHost ? 'text-emerald-400' : 'text-amber-300'
              }
            >
              {qualifiesAutomaticHost ? 'ELIGIBLE' : 'LOBBY REQUIRED'}
            </strong>{' '}
            (Stadium {state.stadium.condition}% · Peak Star {topStarOvr} OVR)
          </div>

          {(userHostsWk12Holiday ||
            userWk12Game?.broadcastSlot === 'THANKSGIVING_EVE_NETFLIX') && (
            <button
              type="button"
              data-testid="holiday-open-wk12-halftime-modal"
              onClick={() =>
                onOpenHalftimeSpectacleModal(
                  12,
                  userWk12Game?.broadcastSlot || 'THANKSGIVING_EVE_NETFLIX'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              {hg.week12HalftimeBooking
                ? `Wk 12 Halftime: ${hg.week12HalftimeBooking.actName}`
                : 'Book Wk 12 Halftime Mega-Concert'}
            </button>
          )}

          {userHostsWk16Christmas && (
            <button
              type="button"
              data-testid="holiday-open-wk16-halftime-modal"
              onClick={() =>
                onOpenHalftimeSpectacleModal(16, 'CHRISTMAS_NETFLIX')
              }
              className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              {hg.week16HalftimeBooking
                ? `Xmas Halftime: ${hg.week16HalftimeBooking.actName}`
                : 'Book Xmas Halftime Mega-Concert'}
            </button>
          )}
        </div>
      </div>

      {/* Week 12 5-Game Standalone Slate + Week 16/18 CineStream Slate */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Week 12 5-Game Thanksgiving Gauntlet */}
        <div className="xl:col-span-7 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5" />
              WEEK 12: 5 STANDALONE NATIONAL HOLIDAY GAMES ACROSS 3 DAYS
            </div>
            {onJumpToWeek && (
              <button
                type="button"
                onClick={() => onJumpToWeek(12)}
                className="text-[11px] font-mono text-emerald-400 hover:underline cursor-pointer"
              >
                Inspect Week 12 Slate →
              </button>
            )}
          </div>

          <div className="divide-y divide-[#1f2b3e]">
            {week12StandaloneGames.map((g) => {
              const away = teamMap[g.awayId];
              const home = teamMap[g.homeId];
              const meta = BROADCAST_SLOT_META[g.broadcastSlot || 'REGIONAL_1PM'];
              const isUserGame =
                g.homeId === state.userTeamId || g.awayId === state.userTeamId;
              return (
                <div
                  key={g.id}
                  className={`py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                    isUserGame ? 'bg-emerald-950/25 px-2 -mx-2 rounded' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                    <span
                      className={`truncate ${
                        isUserGame ? 'text-emerald-300 font-bold' : 'text-slate-200'
                      }`}
                    >
                      {away?.abbr || g.awayId} @ {home?.abbr || g.homeId}
                      {isUserGame ? ' (YOUR CLUB)' : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {g.played
                      ? `FINAL ${g.awayScore}-${g.homeScore}`
                      : meta.label.split(':')[0]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Week 16 Christmas Doubleheader & Week 18 CineStream Saturday */}
        <div className="xl:col-span-5 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-rose-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                WEEK 16: CHRISTMAS DAY CINESTREAM DOUBLEHEADER (2 GAMES)
              </span>
              {onJumpToWeek && (
                <button
                  type="button"
                  onClick={() => onJumpToWeek(16)}
                  className="text-[11px] font-mono text-emerald-400 hover:underline cursor-pointer"
                >
                  Wk 16 →
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {week16ChristmasGames.map((g, idx) => {
                const away = teamMap[g.awayId];
                const home = teamMap[g.homeId];
                const isUser =
                  g.homeId === state.userTeamId || g.awayId === state.userTeamId;
                return (
                  <div
                    key={g.id}
                    className={`flex items-center justify-between text-xs font-mono px-2.5 py-1.5 rounded border ${
                      isUser
                        ? 'bg-rose-950/30 border-rose-500/40 text-white font-bold'
                        : 'bg-[#111827] border-[#1f2b3e] text-slate-300'
                    }`}
                  >
                    <span>
                      DEC 25 G{idx + 1}: {away?.abbr} @ {home?.abbr}
                    </span>
                    <span className="text-[10px] text-rose-300">
                      {g.played ? `${g.awayScore}-${g.homeScore}` : 'CINESTREAM GLOBAL'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1f2b3e] space-y-1.5">
            <div className="text-xs font-mono font-bold text-red-300 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" />
              WEEK 18: CINESTREAM SATURDAY CLINCHER + NFU HONORS ON CINESTREAM
            </div>
            <div className="text-xs font-mono text-slate-300 bg-[#111827] border border-[#1f2b3e] rounded px-2.5 py-2 flex items-center justify-between gap-2">
              <span>
                {week18CineStreamGame
                  ? `${teamMap[week18CineStreamGame.awayId]?.abbr} @ ${
                      teamMap[week18CineStreamGame.homeId]?.abbr
                    }`
                  : userWk18Game
                  ? `${teamMap[userWk18Game.awayId]?.abbr} @ ${
                      teamMap[userWk18Game.homeId]?.abbr
                    }`
                  : 'Playoff-Clinching Matchup TBD'}
              </span>
              <span className="text-[10px] text-amber-300">
                + NFU HONORS LIVE ON CINESTREAM
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Boardroom Broadcast Committee Lobby & Host Volunteer Controls (Relocated to Media tab by default for Schedule context) */}
      {shouldRenderCommittee && (
      <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-mono font-bold text-emerald-400">
              BOARDROOM BROADCAST COMMITTEE · VOLUNTEER OR LOBBY TO HOST HOLIDAY SHOWCASE
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Clubs with Stadium Condition &ge; 85% or Star Power &ge; 84 OVR qualify to volunteer immediately ($0 fee); otherwise lobby the Broadcast Committee ($1.0M hospitality). Securing home host rights unlocks the Halftime Mega-Concert &amp; Global Streaming Merch Surge.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {showcaseLobbyTargets.map((item) => {
            const targetWeekGames = state.schedule?.[item.week - 1] || [];
            const userGameInWeek = targetWeekGames.find(
              (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
            );
            const alreadyHostingSlot = Boolean(
              userGameInWeek &&
                userGameInWeek.homeId === state.userTeamId &&
                userGameInWeek.broadcastSlot === item.slot
            );
            const gameAlreadyPlayed = Boolean(userGameInWeek?.played);
            const brand = resolveBroadcastNetworkBrand(item.slot, item.partner);

            return (
              <div
                key={item.slot}
                data-testid={`holiday-showcase-card-${item.slot}`}
                data-network-brand={brand.id}
                style={{
                  borderWidth: '1.5px',
                  borderStyle: 'solid',
                  borderColor: brand.borderHex,
                  boxShadow: `0 0 18px -10px ${brand.glowRgba}`,
                }}
                className="relative overflow-hidden bg-[#111827] rounded-lg p-3 pt-3.5 flex flex-col justify-between gap-2.5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px]"
                  style={{
                    background: `linear-gradient(90deg, ${brand.accentHex}, ${brand.borderHex} 65%, transparent)`,
                  }}
                />
                <div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <BroadcastNetworkLogoSvg networkId={brand.id} size={20} />
                    <div
                      className={`text-[10px] font-mono font-bold truncate ${brand.textClass}`}
                    >
                      WEEK {item.week} · {item.partner}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-white mt-1">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {item.perk}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`lobby-holiday-${item.slot}`}
                  disabled={alreadyHostingSlot || gameAlreadyPlayed}
                  onClick={() => onLobbyHolidayShowcase(item.slot, item.week)}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    alreadyHostingSlot
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : gameAlreadyPlayed
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-[#060911]'
                  }`}
                >
                  {alreadyHostingSlot
                    ? '✓ Hosting Home Showcase'
                    : gameAlreadyPlayed
                    ? `Week ${item.week} Completed`
                    : qualifiesAutomaticHost
                    ? `Volunteer to Host (Wk ${item.week})`
                    : `Lobby Committee ($1.0M)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Turkey Leg / Turducken MVP Trophy Strip */}
      {hg.turkeyLegMvpAwards.length > 0 && (
        <div className="bg-amber-950/25 border border-amber-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-mono font-bold text-amber-300">
                🦃 THANKSGIVING TURKEY LEG / TURDUCKEN MVP ROLL OF HONOR
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                {hg.turkeyLegMvpAwards
                  .map(
                    (a) =>
                      `${a.seasonYear}: ${a.playerPos} ${a.playerName} (${a.statLine} · +$${a.jerseySalesCashM.toFixed(
                        1
                      )}M Merch)`
                  )
                  .join('  |  ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. HOLIDAY HALFTIME SPECTACLE & BROADCAST MERCH MODAL (Global Mega-Arena Style)
// ============================================================================

interface HolidayHalftimeSpectacleModalProps {
  state: LeagueState;
  weekNum: number;
  slot: BroadcastSlotId;
  onBookHalftimeShow: (
    weekNum: number,
    slot: BroadcastSlotId,
    optionId: HolidayHalftimeShowOptionId
  ) => void;
  onClose: () => void;
}

export const HolidayHalftimeSpectacleModal: React.FC<
  HolidayHalftimeSpectacleModalProps
> = ({ state, weekNum, slot, onBookHalftimeShow, onClose }) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const slotMeta = BROADCAST_SLOT_META[slot];
  const hg = state.holidayGauntlet || buildInitialHolidayGauntletState();
  const existingBooking =
    weekNum === 16 ? hg.week16HalftimeBooking : hg.week12HalftimeBooking;
  const presName = state.cSuite?.president?.name || 'Team President';
  const ceoName = state.cSuite?.ceo?.name || 'CEO';
  const ihmaCount = (state.ihmaMarkets || []).filter((m) => m.licensedByUser).length;

  return (
    <ModalPortal
      backdropClassName="bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Holiday Halftime Spectacle and Broadcast Merch Modal"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/50 shadow-2xl">
        <div className="shrink-0 px-6 py-4 flex items-start justify-between gap-4 border-b border-[#1f2b3e]">
          <div>
            <div className="text-xs font-mono text-amber-400 font-bold">
              TEAM PRESIDENT ({presName}) &amp; CEO ({ceoName}) · PRE-GAME SHOWCASE BRIEFING
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              Holiday Halftime Mega-Concert &amp; Broadcast Spectacle Booking
            </h2>
            <p className="text-xs text-slate-300 mt-1 font-mono">
              Week {weekNum} Home Showcase: {slotMeta.label} · {userTeam.city} {userTeam.name} ({state.stadium.name}) · Liquid Cash: ${state.liquidCash.toFixed(1)}M
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#111827] hover:bg-slate-800 text-slate-300 hover:text-white border border-[#1f2b3e] cursor-pointer shrink-0"
            aria-label="Close Halftime Spectacle Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-5">
        {existingBooking && (
          <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-xs font-mono text-emerald-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              ✓ BOOKED FOR WEEK {existingBooking.week}:{' '}
              <strong>{existingBooking.actName}</strong> (Net Cash{' '}
              {existingBooking.netCashDeltaM >= 0 ? '+' : ''}$
              {existingBooking.netCashDeltaM.toFixed(1)}M · +{existingBooking.fanPulseDelta}% Fan Pulse
              {existingBooking.globalBrandEquityPct > 0
                ? ` · +${existingBooking.globalBrandEquityPct}% IHMA Global Equity`
                : ''}
              )
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HALFTIME_SHOW_CATALOG.map((opt) => {
            const isSelected = existingBooking?.optionId === opt.id;
            const canAfford = state.liquidCash >= opt.costM || opt.costM === 0;
            const netCash = opt.vipRevenueM - opt.costM;

            return (
              <div
                key={opt.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                  opt.id === 'ROCK_HALL_OF_FAME_ICON'
                    ? 'bg-[#111827] border-amber-500/50'
                    : 'bg-[#111827] border-[#1f2b3e]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span
                      className={
                        opt.id === 'ROCK_HALL_OF_FAME_ICON'
                          ? 'text-amber-300 font-bold'
                          : opt.id === 'POP_HIPHOP_HEADLINER'
                          ? 'text-sky-300 font-bold'
                          : 'text-slate-400 font-bold'
                      }
                    >
                      {opt.costM === 0
                        ? '$0 COST'
                        : `$${opt.costM.toFixed(1)}M LIQUID CASH`}
                    </span>
                    <span className="text-emerald-400 font-bold tabular-nums">
                      {netCash > 0 ? `+$${netCash.toFixed(1)}M NET` : 'NEUTRAL'}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white">{opt.title}</h4>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {opt.subtitle}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {opt.summary}
                  </p>

                  <div className="pt-2 border-t border-[#1f2b3e] space-y-1 text-[11px] font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Unshared VIP Suite Cash:</span>
                      <span className="text-emerald-400 font-bold">
                        +${opt.vipRevenueM.toFixed(1)}M
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fan Pulse Boost:</span>
                      <span className="text-sky-300 font-bold">
                        +{opt.fanPulseDelta}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">IHMA Brand Equity ({ihmaCount} mkts):</span>
                      <span className="text-amber-300 font-bold">
                        +{opt.globalBrandEquityPct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Natural Grass Turf Wear:</span>
                      <span
                        className={
                          opt.turfWearPct > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400'
                        }
                      >
                        -{opt.turfWearPct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Extended Halftime HC Focus:</span>
                      <span
                        className={
                          opt.hcFocusPenalty > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400'
                        }
                      >
                        -{opt.hcFocusPenalty} Focus
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`halftime-book-${opt.id}`}
                  disabled={Boolean(existingBooking) || !canAfford}
                  onClick={() => onBookHalftimeShow(weekNum, slot, opt.id)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : existingBooking
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : !canAfford
                      ? 'bg-rose-950/40 text-rose-400 border border-rose-500/40 cursor-not-allowed'
                      : opt.id === 'ROCK_HALL_OF_FAME_ICON'
                      ? 'bg-amber-500 hover:bg-amber-400 text-[#060911]'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-[#060911]'
                  }`}
                >
                  {isSelected
                    ? '✓ Booked for Halftime'
                    : existingBooking
                    ? 'Show Already Locked'
                    : !canAfford
                    ? `Need $${opt.costM.toFixed(1)}M Cash`
                    : `Sign Contract (${opt.costM === 0 ? '$0' : `-$${opt.costM.toFixed(1)}M`})`}
                </button>
              </div>
            );
          })}
        </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. BLACK FRIDAY "ALTERNATE BLACKOUT JERSEY" E-COMMERCE FLASH SALE PANEL
// ============================================================================

interface BlackFridayAlternateFlashSalePanelProps {
  state: LeagueState;
  onToggleBlackoutUniform: () => void;
  onLaunchBlackFridayFlashSale: () => void;
}

export const BlackFridayAlternateFlashSalePanel: React.FC<
  BlackFridayAlternateFlashSalePanelProps
> = ({ state, onToggleBlackoutUniform, onLaunchBlackFridayFlashSale }) => {
  const hg = state.holidayGauntlet || buildInitialHolidayGauntletState();
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const dropCalc = calculateBlackFridayFlashSaleDropM(state);
  const alreadyClaimedThisSeason =
    hg.blackFridayFlashSaleSeasonYear === state.seasonYear;
  const isWeek12Window =
    state.phase === 'Regular Season' && state.week === 12;

  return (
    <div className="bg-[#111827] border border-cyan-500/35 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f2b3e] pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-cyan-300 font-bold">
              OWNER, CEO &amp; TEAM PRESIDENT · BLACK FRIDAY E-COMMERCE DROP
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-amber-300">
              {dropCalc.hasShowcaseBoost
                ? `+35% HOLIDAY STREAMING BOOST ACTIVE (${BROADCAST_SLOT_META[dropCalc.week12Slot].shortLabel})`
                : 'Week 12 Thanksgiving Eve through Black Friday Window'}
            </span>
          </div>
          <h3 className="text-base font-bold text-white mt-1">
            Black Friday &ldquo;Blackout / Comic-Noir&rdquo; Alternate Uniform &amp; Flash Sale
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="toggle-blackout-uniform-btn"
            onClick={onToggleBlackoutUniform}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer border ${
              hg.blackoutUniformActive
                ? 'bg-[#05070d] text-cyan-300 border-cyan-400 shadow-lg'
                : 'bg-[#0b101b] text-slate-200 border-[#1f2b3e] hover:border-cyan-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {hg.blackoutUniformActive
              ? 'Blackout / Comic-Noir Alt: ON (Studio & Gamecast)'
              : 'Equip Blackout / Comic-Noir Alternate Uniform'}
          </button>

          <button
            type="button"
            data-testid="launch-black-friday-flash-sale-btn"
            disabled={alreadyClaimedThisSeason}
            onClick={onLaunchBlackFridayFlashSale}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
              alreadyClaimedThisSeason
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                : 'bg-cyan-400 hover:bg-cyan-300 text-[#060911]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {alreadyClaimedThisSeason
              ? `✓ Flash Sale Claimed (+$${hg.blackFridayFlashSaleCashDropM.toFixed(2)}M)`
              : isWeek12Window
              ? `Launch Black Friday Flash Sale (+$${dropCalc.totalCashDropM.toFixed(2)}M Cash)`
              : `Launch Black Friday Pre-Order Flash Drop (+$${dropCalc.totalCashDropM.toFixed(2)}M)`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
          <div className="text-[10px] text-slate-400">PROJECTED UNSHARED CASH DROP</div>
          <div className="text-lg font-bold text-emerald-400 mt-0.5">
            +${dropCalc.totalCashDropM.toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Direct to Owner Liquid Cash ($6.5M–$12.5M range)
          </div>
        </div>

        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
          <div className="text-[10px] text-slate-400">STREAMING SHOWCASE MULTIPLIER</div>
          <div
            className={`text-lg font-bold mt-0.5 ${
              dropCalc.hasShowcaseBoost ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            {dropCalc.hasShowcaseBoost ? '+35% BOOST' : 'STANDARD (+0%)'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Active when playing Wed CineStream or Black Friday Prime
          </div>
        </div>

        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
          <div className="text-[10px] text-slate-400">TEAM PRESIDENT MERCH LIFT</div>
          <div className="text-lg font-bold text-amber-300 mt-0.5">
            +{dropCalc.presidentBoostPct}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {state.cSuite?.president?.name || 'Team President'} Corp Partnerships ({state.cSuite?.president?.corporatePartnerships || 78})
          </div>
        </div>

        <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
          <div className="text-[10px] text-slate-400">VISUAL KIT SYNC STATUS</div>
          <div
            className={`text-sm font-bold mt-1 ${
              hg.blackoutUniformActive ? 'text-cyan-300' : 'text-slate-300'
            }`}
          >
            {hg.blackoutUniformActive
              ? `${userTeam.abbr} Matte-Black + Neon LIVE`
              : `${userTeam.abbr} Classic Primary Active`}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Synced across SVG Jersey Studio &amp; Gamecast 22 Dots
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. CHRISTMAS DAY EXECUTIVE DESK FAMILY CHARTER TRAVEL CARD
// ============================================================================

interface ChristmasFamilyTravelCardProps {
  state: LeagueState;
  onSelectChristmasTravel: (optionId: ChristmasTravelOptionId) => void;
}

export const ChristmasFamilyTravelCard: React.FC<ChristmasFamilyTravelCardProps> = ({
  state,
  onSelectChristmasTravel,
}) => {
  const hg = state.holidayGauntlet || buildInitialHolidayGauntletState();
  const decidedThisSeason =
    hg.christmasTravelDecision &&
    hg.christmasTravelDecision.seasonYear === state.seasonYear
      ? hg.christmasTravelDecision
      : null;

  return (
    <div className="bg-rose-950/20 border border-rose-500/40 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-mono font-bold text-rose-300 flex items-center gap-1.5">
            <Plane className="w-3.5 h-3.5" />
            EXECUTIVE DESK · DEC 25 CHRISTMAS DAY FAMILY LOGISTICS DECISION
          </div>
          <h4 className="text-sm font-bold text-white mt-0.5">
            Players &amp; Coaches Working on Christmas Day — Approve Family Charter Package?
          </h4>
        </div>
        {decidedThisSeason && (
          <span className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Decision Logged (
            {decidedThisSeason.optionId === 'LUXURY_FAMILY_CHARTER'
              ? 'Luxury Family Charter'
              : 'Standard Business Travel'}
            )
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          data-testid="xmas-travel-luxury-btn"
          disabled={Boolean(decidedThisSeason) || state.liquidCash < 1.2}
          onClick={() => onSelectChristmasTravel('LUXURY_FAMILY_CHARTER')}
          className={`text-left p-3 rounded-lg border transition cursor-pointer ${
            decidedThisSeason?.optionId === 'LUXURY_FAMILY_CHARTER'
              ? 'bg-emerald-950/40 border-emerald-500 text-white'
              : decidedThisSeason
              ? 'bg-[#0b101b] border-[#1f2b3e] text-slate-500 opacity-60 cursor-not-allowed'
              : 'bg-[#0b101b] border-emerald-500/40 hover:border-emerald-400 text-white'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-emerald-300">
              Charter Luxury Holiday Flights &amp; 5-Star Suites for Families
            </span>
            <span className="text-amber-300 font-bold">-$1.2M Cash</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Grants <strong>+10 Locker Room Morale</strong> &amp;{' '}
            <strong>+8 NFPG Family Treatment Grade</strong> across the roster.
          </div>
        </button>

        <button
          type="button"
          data-testid="xmas-travel-standard-btn"
          disabled={Boolean(decidedThisSeason)}
          onClick={() => onSelectChristmasTravel('STANDARD_BUSINESS')}
          className={`text-left p-3 rounded-lg border transition cursor-pointer ${
            decidedThisSeason?.optionId === 'STANDARD_BUSINESS'
              ? 'bg-rose-950/40 border-rose-500 text-white'
              : decidedThisSeason
              ? 'bg-[#0b101b] border-[#1f2b3e] text-slate-500 opacity-60 cursor-not-allowed'
              : 'bg-[#0b101b] border-rose-500/35 hover:border-rose-400 text-white'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-rose-300">
              Standard Business Travel Only
            </span>
            <span className="text-emerald-400 font-bold">$0 Cost</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Saves liquid cash but inflicts <strong>-8 Player Morale</strong> for forcing players away from families on Christmas Day.
          </div>
        </button>
      </div>
    </div>
  );
};
