import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  EyeOff,
  Film,
  Flame,
  Lock,
  Mic2,
  Radio,
  Shield,
  Sparkles,
  Tv,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import {
  BroadcastSlotId,
  DocuseriesEditorialChoiceId,
  FlagshipRadioOptionId,
  HardKnocksEditorialMode,
  InternationalSeriesCharterChoiceId,
  LeagueState,
  PreseasonTvOptionId,
  WeeklyShowHostId,
} from './types';
import {
  BROADCAST_SLOT_META,
  calculateLocalMediaAnnualRevenue,
  generateMadeUpTvAndRadioNames,
  isPrimeTimeBroadcastSlot,
} from './engine';

// ============================================================================
// 1. AUTHENTIC PRIME-TIME SCHEDULE FLEXING & SHORT-WEEK FATIGUE ENGINE
// ============================================================================

interface PrimeTimeScheduleFlexingPanelProps {
  state: LeagueState;
  onFlexUserGameIntoPrimeTime: (week: number, targetSlot: BroadcastSlotId) => void;
  onFlexUserGameOutOfPrimeTime: (week: number) => void;
  onAssignWeek18Game272Finale: () => void;
  onLobbyBlockTnfShortWeekFlex: () => void;
}

export const PrimeTimeScheduleFlexingPanel: React.FC<PrimeTimeScheduleFlexingPanelProps> = ({
  state,
  onFlexUserGameIntoPrimeTime,
  onFlexUserGameOutOfPrimeTime,
  onAssignWeek18Game272Finale,
  onLobbyBlockTnfShortWeekFlex,
}) => {
  const [selectedFlexWeek, setSelectedFlexWeek] = useState<number>(
    Math.min(18, Math.max(5, state.week))
  );

  const userTeam = state.owners.find((o) => o.id === state.userTeamId)!;
  const teamMap: Record<string, typeof userTeam> = {};
  state.owners.forEach((o) => {
    teamMap[o.id] = o;
  });

  // Extract all 18 user games across the schedule
  const userSchedule = state.schedule.map((wkGames, idx) => {
    const wk = idx + 1;
    const game = wkGames.find(
      (g) => g.homeId === state.userTeamId || g.awayId === state.userTeamId
    );
    return { wk, game };
  });

  const activeEntry =
    userSchedule.find((e) => e.wk === selectedFlexWeek) || userSchedule[0];
  const activeGame = activeEntry?.game;
  const activeSlotId: BroadcastSlotId = activeGame?.broadcastSlot || 'REGIONAL_1PM';
  const activeSlotMeta = BROADCAST_SLOT_META[activeSlotId];
  const oppId = activeGame
    ? activeGame.homeId === state.userTeamId
      ? activeGame.awayId
      : activeGame.homeId
    : 'DAL';
  const oppTeam = teamMap[oppId] || state.owners[1];
  const isHome = activeGame ? activeGame.homeId === state.userTeamId : true;

  // Check Spotlight Diva count on roster for +8% Prime-Time OVR boost
  const spotlightDivas = state.roster.filter(
    (p) => p.personalityArchetype === 'Spotlight Diva' && p.injuryWeeks === 0
  );

  // Check A+ Sports Science Lab mitigation for TNF / Christmas Short-Week Gauntlet
  const hasAPlusSportsScienceLab =
    state.stadium.medicalGrade === 'A+' || state.stadium.trainingGrade === 'A+';

  // Authentic 2026 NFU Flex Window Eligibility checks for selectedFlexWeek
  const canFlexSnf =
    (selectedFlexWeek >= 5 &&
      selectedFlexWeek <= 10 &&
      state.flexTracker.snfFlexesUsedWeeks5To10 < 2) ||
    (selectedFlexWeek >= 11 && selectedFlexWeek <= 17);
  const snfAdvanceNoticeLabel =
    selectedFlexWeek >= 5 && selectedFlexWeek <= 13
      ? '12 Days Advance Notice (Wks 5–13 Rule)'
      : selectedFlexWeek >= 14 && selectedFlexWeek <= 17
      ? '6 Days Advance Notice (Wks 14–17 Rule)'
      : 'Locked Wks 1–4';

  const canFlexMnf = selectedFlexWeek >= 12 && selectedFlexWeek <= 17;
  const canFlexTnf =
    selectedFlexWeek >= 13 &&
    selectedFlexWeek <= 17 &&
    state.flexTracker.tnfFlexesUsedWeeks13To17 < 2 &&
    !state.flexTracker.tnfShortWeekBlockedByLobby;

  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Tv className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              2026 Prime-Time Schedule Flexing (SNF / MNF / TNF / Christmas CineStream) &amp; Short-Week Fatigue Engine
            </h3>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold">
              HC HOT-SEAT TEMP: {state.flexTracker.hcHotSeatTemp}&deg; / 100&deg;
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Every game is tagged with an authentic Broadcast Slot &amp; network partner. Flexing INTO Prime Time grants +25% Luxury Suite &amp; Hospitality revenue, +15% Merch sales, +6% Fan Morale, and +8% Prime-Time OVR for &ldquo;Spotlight Diva&rdquo; stars; Flexing OUT inflicts -8% Fan Morale, a -$1.50M Suite Sponsor Rebate, and +15&deg; Coach Hot-Seat heat.
          </p>
        </div>
      </div>

      {/* Top 4 Flex Window Rule & Short-Week Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">
            SNF FLEX WINDOW (TITAN FALCON)
          </span>
          <span className="text-sm font-bold font-mono text-amber-300 mt-0.5 block">
            Wks 5–10: {state.flexTracker.snfFlexesUsedWeeks5To10}/2 Used • Wks 11–17: Unlimited
          </span>
          <span className="text-[11px] text-slate-400">
            12d notice in Wks 5–13; 6d notice in Wks 14–17
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">
            MNF &amp; TNF FLEX WINDOWS
          </span>
          <span className="text-sm font-bold font-mono text-emerald-300 mt-0.5 block">
            MNF Wks 12–17 (Any) • TNF Wks 13–17 ({state.flexTracker.tnfFlexesUsedWeeks13To17}/2)
          </span>
          <span className="text-[11px] text-slate-400">
            MNF: 12d notice • TNF: 21d notice (3-day rest gauntlet)
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">
            SPOTLIGHT DIVA PRIME-TIME BOOST
          </span>
          <span className="text-sm font-bold font-mono text-sky-300 mt-0.5 block">
            +8% Prime-Time OVR ({spotlightDivas.length} Active Diva{spotlightDivas.length === 1 ? '' : 's'})
          </span>
          <span className="text-[11px] text-slate-400 truncate block">
            {spotlightDivas.length > 0
              ? spotlightDivas.map((d) => `${d.pos} ${d.name}`).join(', ')
              : 'Sign or draft a Spotlight Diva for prime-time boost'}
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
          <span className="text-[10px] font-mono uppercase text-slate-400 block">
            TNF / CHRISTMAS SHORT-WEEK SHIELD
          </span>
          <span
            className={`text-sm font-bold font-mono mt-0.5 block ${
              hasAPlusSportsScienceLab || state.flexTracker.tnfShortWeekBlockedByLobby
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          >
            {hasAPlusSportsScienceLab
              ? 'A+ Sports Science Lab Active (0% Penalty)'
              : state.flexTracker.tnfShortWeekBlockedByLobby
              ? 'Commish TNF Flex Veto Active'
              : '-14% Fatigue & Soft-Tissue Risk'}
          </span>
          <span className="text-[11px] text-slate-400">
            3–4 Days Rest on TNF &amp; Christmas CineStream games
          </span>
        </div>
      </div>

      {/* 18-Week Broadcast Slot Ribbon */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-bold text-slate-300 uppercase tracking-wider">
            18-Week Franchise Broadcast Slot Ribbon (Click Any Week to Inspect or Flex)
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Prime-Time Home Games: +25% Suite Rev &amp; +15% Merch
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-1.5">
          {userSchedule.map(({ wk, game }) => {
            if (!game) return null;
            const slot: BroadcastSlotId = game.broadcastSlot || 'REGIONAL_1PM';
            const meta = BROADCAST_SLOT_META[slot];
            const isSel = selectedFlexWeek === wk;
            const isHomeGame = game.homeId === state.userTeamId;
            const opp = teamMap[isHomeGame ? game.awayId : game.homeId];
            return (
              <button
                key={wk}
                onClick={() => setSelectedFlexWeek(wk)}
                className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-400 text-white shadow'
                    : 'bg-slate-950/85 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="font-bold text-white">WK {wk}</span>
                  <span className={isHomeGame ? 'text-emerald-400' : 'text-slate-400'}>
                    {isHomeGame ? 'vs' : '@'}
                    {opp?.abbr}
                  </span>
                </div>
                <div
                  className={`mt-1 px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold truncate ${meta.badgeClass}`}
                >
                  {meta.shortLabel}
                </div>
                {game.flexStatus && game.flexStatus !== 'ORIGINAL' && (
                  <div
                    className={`mt-0.5 text-[9px] font-mono font-bold truncate ${
                      game.flexStatus === 'FLEXED_OUT' ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  >
                    {game.flexStatus === 'FLEXED_IN'
                      ? '▲ FLEXED IN'
                      : game.flexStatus === 'FLEXED_OUT'
                      ? '▼ FLEXED OUT'
                      : '★ GAME 272'}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Week Flex Console & Short-Week Gauntlet Mitigation */}
      {activeGame && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Week {selectedFlexWeek} Broadcast Assignment: {userTeam.abbr}{' '}
                    {isHome ? 'vs.' : '@'} {oppTeam.city} {oppTeam.name} ({oppTeam.wins}-
                    {oppTeam.losses}, {oppTeam.ovr} OVR)
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-0.5 font-mono">
                  Slot: <strong className="text-white">{activeSlotMeta.label}</strong> • Network:{' '}
                  <strong className="text-amber-300">
                    {activeGame.broadcastNetworkName || activeSlotMeta.madeUpNetwork}
                  </strong>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded border text-xs font-mono font-bold ${activeSlotMeta.badgeClass}`}
              >
                {activeSlotMeta.isPrimeTime ? 'PRIME-TIME NATIONAL' : 'STANDARD WINDOW'}
              </span>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-200">2026 League Flex Rule:</strong>{' '}
              {activeSlotMeta.flexWindowRule}
              {activeGame.flexReason && (
                <div className="mt-1 text-emerald-300 font-mono">
                  Latest Flex Action: {activeGame.flexReason}
                </div>
              )}
            </div>

            {/* Flex Action Buttons */}
            {selectedFlexWeek === 18 ? (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-3 bg-amber-950/20 border border-amber-500/30 rounded-lg p-3">
                <div className="text-xs text-slate-300">
                  <strong className="text-amber-300">Week 18 Finale (Game 272 Assignment):</strong>{' '}
                  All Week 18 times start as TBD and are assigned after Week 17 based on playoff stakes. Claim the standalone Sunday Night Game 272 Finale slot (+25% Suite Rev, +15% Merch, +6% Fan Morale, +8% Spotlight Diva OVR):
                </div>
                <button
                  onClick={onAssignWeek18Game272Finale}
                  disabled={activeGame.broadcastSlot === 'WEEK18_GAME272'}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                    activeGame.broadcastSlot === 'WEEK18_GAME272'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {activeGame.broadcastSlot === 'WEEK18_GAME272'
                    ? 'Locked as Sunday Night Game 272 Finale'
                    : 'Flex Into Week 18 Sunday Night Game 272 Finale'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() => onFlexUserGameIntoPrimeTime(selectedFlexWeek, 'SNF')}
                  disabled={!canFlexSnf || activeGame.broadcastSlot === 'SNF'}
                  className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                    !canFlexSnf || activeGame.broadcastSlot === 'SNF'
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-amber-300">Flex INTO Sunday Night Football (SNF)</span>
                    <span className="font-mono text-[10px] text-emerald-300">
                      +25% Suites / +15% Merch
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {snfAdvanceNoticeLabel} • +6% Fan Morale &amp; +8% Spotlight Diva OVR
                  </div>
                </button>

                <button
                  onClick={() => onFlexUserGameIntoPrimeTime(selectedFlexWeek, 'MNF')}
                  disabled={!canFlexMnf || activeGame.broadcastSlot === 'MNF'}
                  className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                    !canFlexMnf || activeGame.broadcastSlot === 'MNF'
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-300">Flex INTO Monday Night Football (MNF)</span>
                    <span className="font-mono text-[10px] text-emerald-300">Wks 12–17 (12d)</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Vanguard Sports Network • +25% Suite Rev, +15% Merch &amp; +6% Fan Morale
                  </div>
                </button>

                <button
                  onClick={() => onFlexUserGameIntoPrimeTime(selectedFlexWeek, 'TNF')}
                  disabled={!canFlexTnf || activeGame.broadcastSlot === 'TNF'}
                  className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                    !canFlexTnf || activeGame.broadcastSlot === 'TNF'
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-500/40 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-purple-300">
                      Flex INTO Thursday Night Football (TNF)
                    </span>
                    <span className="font-mono text-[10px] text-amber-300">
                      Wks 13–17 (21d Notice)
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Aether Prime Stream • Prime-Time Revenue Boost (Warning: 3-Day Short-Week Rest)
                  </div>
                </button>

                <button
                  onClick={() => onFlexUserGameOutOfPrimeTime(selectedFlexWeek)}
                  disabled={! isPrimeTimeBroadcastSlot(activeGame.broadcastSlot)}
                  className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                    !isPrimeTimeBroadcastSlot(activeGame.broadcastSlot)
                      ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-rose-300">
                      Flex OUT of Prime Time (&rarr; 1:00 PM Regional)
                    </span>
                    <span className="font-mono text-[10px] text-rose-400">-$1.50M Rebate</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Low Win % Penalty: -8% Fan Morale, -$1.5M Suite Sponsor Rebate &amp; +15&deg; HC Hot-Seat
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Short-Week Gauntlet & Flex Audit Log */}
          <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  TNF / Christmas Short-Week Gauntlet
                </span>
                <span className="text-[10px] font-mono text-slate-400">3–4 Days Rest</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Playing a Thursday Night (Aether Prime) or Wednesday Christmas (StreamVault CineStream) game on 3–4 days rest inflicts a{' '}
                <strong className="text-rose-300">
                  -14% Roster Fatigue &amp; Soft-Tissue Injury Risk penalty
                </strong>{' '}
                unless mitigated by an <strong className="text-emerald-300">A+ Sports Science Lab</strong> or lobbying the Commissioner to block late-season TNF flexing.
              </p>

              <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Medical / Training Lab:</span>
                  <span
                    className={
                      hasAPlusSportsScienceLab
                        ? 'text-emerald-400 font-bold'
                        : 'text-amber-300 font-bold'
                    }
                  >
                    {state.stadium.medicalGrade} / {state.stadium.trainingGrade}{' '}
                    {hasAPlusSportsScienceLab ? '(MITIGATED)' : '(Needs A+)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Late-Season TNF Veto:</span>
                  <span
                    className={
                      state.flexTracker.tnfShortWeekBlockedByLobby
                        ? 'text-emerald-400 font-bold'
                        : 'text-slate-400'
                    }
                  >
                    {state.flexTracker.tnfShortWeekBlockedByLobby ? 'ACTIVE' : 'Not Lobbied'}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onLobbyBlockTnfShortWeekFlex}
              disabled={state.flexTracker.tnfShortWeekBlockedByLobby}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                state.flexTracker.tnfShortWeekBlockedByLobby
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                  : 'bg-purple-500 hover:bg-purple-400 text-slate-950'
              }`}
            >
              {state.flexTracker.tnfShortWeekBlockedByLobby
                ? 'Late-Season TNF Short-Week Shield Active'
                : 'Lobby Commish to Block TNF Short-Week Flex (-8% Approval)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. 3-EDITION "INSIDE THE BUNKER" DOCUMENTARY CAMERA ENGINE
// ============================================================================

interface HardKnocksDocumentaryCameraPanelProps {
  state: LeagueState;
  onVolunteerTrainingCampHardKnocks: () => void;
  onTriggerMandatoryTrainingCampHardKnocks: () => void;
  onSelectInSeasonDivisionHardKnocks: (divisionName: string) => void;
  onVolunteerOffseasonHardKnocks: () => void;
  onTriggerOffseasonStarDepartureOnCamera: () => void;
  onSetHardKnocksEditorialMode: (mode: HardKnocksEditorialMode) => void;
  onClaimCultHeroJerseySalesBonus: () => void;
  onDocuseriesEditorialRuling?: (choiceId: DocuseriesEditorialChoiceId) => void;
  onInternationalSeriesCharter?: (choiceId: InternationalSeriesCharterChoiceId) => void;
}

export const HardKnocksDocumentaryCameraPanel: React.FC<
  HardKnocksDocumentaryCameraPanelProps
> = ({
  state,
  onVolunteerTrainingCampHardKnocks,
  onTriggerMandatoryTrainingCampHardKnocks,
  onSelectInSeasonDivisionHardKnocks,
  onVolunteerOffseasonHardKnocks,
  onTriggerOffseasonStarDepartureOnCamera,
  onSetHardKnocksEditorialMode,
  onClaimCultHeroJerseySalesBonus,
  onDocuseriesEditorialRuling,
  onInternationalSeriesCharter,
}) => {
  const hk = state.hardKnocks;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId)!;
  const allDivisions = Array.from(new Set(state.owners.map((o) => o.div)));

  const isExemptFromMandate =
    hk.firstYearHeadCoach || hk.tenYearExemptionShieldActive || hk.inSeasonDivisionLastYear;

  const anyCamerasRolling =
    hk.trainingCampEditionActive ||
    hk.inSeasonCamerasActiveForUser ||
    hk.offseasonEditionVolunteered;

  return (
    <div
      data-testid="inside-bunker-doc-panel"
      className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Film className="w-5 h-5 text-rose-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              3-Edition &ldquo;Inside the Bunker&rdquo; Documentary Camera Engine (Gridiron Films &amp; StreamMax)
            </h3>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                anyCamerasRolling
                  ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {anyCamerasRolling ? '● REC — DOCUMENTARY CAMERAS ACTIVE' : 'CAMERAS OFF'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Under revised NFU rules (old playoff-team exemption removed!), manage Training Camp Inside the Bunker eligibility &amp; 10-Year Exemption Shield, In-Season 4-Team Division Inside the Bunker (Weeks 11–18 + Playoffs), Offseason Front-Office War Room cameras, and Weekly Editorial Control.
          </p>
        </div>
      </div>

      {/* 3-Column Editions Grid: Edition A (Training Camp) | Edition B (In-Season Division) | Edition C (Offseason War Room) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Edition A: Training Camp Inside the Bunker (August) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Edition A: Training Camp Inside the Bunker
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                August Camp
              </span>
            </div>
            <p className="text-xs text-slate-400">
              The Commissioner can MANDATE your club unless you hold one of the 3 revised exemptions (playoff appearances no longer exempt you!):
            </p>

            <div className="space-y-1 text-[11px] font-mono pt-1">
              <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-300">1. First-Year Head Coach:</span>
                <span className={hk.firstYearHeadCoach ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                  {hk.firstYearHeadCoach ? 'EXEMPT' : 'NO (Veteran HC)'}
                </span>
              </div>
              <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-300">2. Appeared in Last 10 Years:</span>
                <span
                  className={
                    hk.tenYearExemptionShieldActive
                      ? 'text-emerald-400 font-bold'
                      : 'text-rose-400'
                  }
                >
                  {hk.tenYearExemptionShieldActive
                    ? `SHIELD ACTIVE (${hk.exemptionYearsRemaining} Yrs)`
                    : 'NO SHIELD'}
                </span>
              </div>
              <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-300">3. In-Season Div Within 1 Yr:</span>
                <span
                  className={
                    hk.inSeasonDivisionLastYear ? 'text-emerald-400 font-bold' : 'text-rose-400'
                  }
                >
                  {hk.inSeasonDivisionLastYear ? 'EXEMPT' : 'ELIGIBLE'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              data-testid="bunker-volunteer-camp-btn"
              onClick={onVolunteerTrainingCampHardKnocks}
              disabled={hk.trainingCampEditionActive}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                hk.trainingCampEditionActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {hk.trainingCampEditionActive
                ? `Training Camp Inside the Bunker Active (10-Yr Shield Unlocked)`
                : `Volunteer for Training Camp Inside the Bunker (+$6.0M Cash + 10-Yr Shield)`}
            </button>

            {!isExemptFromMandate && !hk.trainingCampEditionActive && (
              <button
                onClick={onTriggerMandatoryTrainingCampHardKnocks}
                className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-[11px] font-semibold cursor-pointer"
              >
                Simulate Commissioner Mandatory Selection (+$3.0M Cash, -4% Chemistry)
              </button>
            )}
          </div>
        </div>

        {/* Edition B: In-Season Division Inside the Bunker (Weeks 11-18 + Playoffs) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Edition B: In-Season Division Inside the Bunker
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300">
                Wks 11–18 + Playoffs
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Every season, 1 of the 8 divisions is selected on a rotating basis to feature all 4 division rivals simultaneously during the Weeks 11–18 &amp; Postseason push:
            </p>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {allDivisions.map((divName) => {
                const isSelected = hk.inSeasonFeaturedDivision === divName;
                const isUserDiv = userTeam.div === divName;
                return (
                  <button
                    key={divName}
                    onClick={() => onSelectInSeasonDivisionHardKnocks(divName)}
                    className={`p-2 rounded border text-left text-[11px] font-mono transition cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500/20 border-sky-400 text-white font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{divName}</span>
                      {isUserDiv && (
                        <span className="text-[9px] text-emerald-400 font-bold">YOUR DIV</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-400">Featured 4-Team Division:</span>
              <span className="text-sky-300 font-bold">{hk.inSeasonFeaturedDivision}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {hk.inSeasonCamerasActiveForUser
                ? `Your ${userTeam.div} division is featured! All 4 rivals have locker room crews during Weeks 11–18 + Playoffs (unlocks 1-Year Training Camp Exemption).`
                : `Cameras are currently following ${hk.inSeasonFeaturedDivision}. Click "${userTeam.div}" above to rotate cameras to your division.`}
            </div>
          </div>
        </div>

        {/* Edition C: Offseason Front-Office Inside the Bunker (Voluntary — Free Agency & Draft War Room) */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Edition C: Offseason Front-Office War Room
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-300">
                Voluntary FA &amp; Draft
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Allow documentary cameras inside your Free Agency &amp; Draft War Room for{' '}
              <strong className="text-emerald-300">+$8.0M Liquid Cash &amp; +$120M Brand Equity</strong>, at the risk of leaking Top-30 Draft Visit targets (+15% AI draft snipe risk) and suffering{' '}
              <strong className="text-rose-300">-18% Fan Morale</strong> if a franchise star walks in Free Agency on camera.
            </p>

            <div className="space-y-1.5 text-[11px] font-mono pt-1">
              <div className="flex justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Top-30 Draft Visit Leak Risk:</span>
                <span
                  className={
                    hk.offseasonEditionVolunteered
                      ? 'text-amber-300 font-bold'
                      : 'text-slate-400'
                  }
                >
                  {hk.offseasonEditionVolunteered ? '+15% AI Draft Snipe Risk' : '0% (Private War Room)'}
                </span>
              </div>
              <div className="flex justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">FA Star Departure Clip Risk:</span>
                <span className="text-rose-300 font-bold">-18% Fan Morale if Star Walks</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              data-testid="bunker-volunteer-offseason-btn"
              onClick={onVolunteerOffseasonHardKnocks}
              disabled={hk.offseasonEditionVolunteered}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                hk.offseasonEditionVolunteered
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {hk.offseasonEditionVolunteered
                ? 'Offseason War Room Inside the Bunker Active (+$8.0M Claimed)'
                : 'Volunteer for Offseason Front-Office Inside the Bunker (+$8.0M Cash)'}
            </button>

            {hk.offseasonEditionVolunteered && (
              <button
                onClick={onTriggerOffseasonStarDepartureOnCamera}
                disabled={hk.offseasonStarWalkedTriggered}
                className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  hk.offseasonStarWalkedTriggered
                    ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
                    : 'bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300'
                }`}
              >
                {hk.offseasonStarWalkedTriggered
                  ? 'Viral Free Agency Departure Clip Aired (-18% Fan Morale)'
                  : 'Simulate Beloved Star Walking in Free Agency on Camera (-18% Morale)'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* UNIFIED WEEKLY CUT-ROOM SCREENING DESK (SINGLE EDITORIAL CONTROL SURFACE) */}
      <div
        data-testid="docuseries-cutroom-screening-desk"
        className="rounded-xl border border-rose-500/40 bg-slate-950/95 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono font-extrabold text-rose-400 uppercase tracking-wider">
              🎬 Weekly Cut-Room Screening Desk
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose the final weekly broadcast cut before air — balance StreamMax bonus cash and jersey surges against practice focus and scheme secrecy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {state.ownershipSuite?.docuseriesLastRuling && (
              <span className="px-2.5 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-200 font-mono text-[10px] font-bold">
                Wk {state.ownershipSuite.docuseriesLastRuling.week}:{' '}
                {state.ownershipSuite.docuseriesLastRuling.choiceId.replace(/_/g, ' ')}
              </span>
            )}
            {hk.cultHeroPlayerName && (
              <button
                type="button"
                data-testid="bunker-cult-hero-btn"
                onClick={onClaimCultHeroJerseySalesBonus}
                disabled={
                  hk.cultHeroJerseySalesBonusClaimed ||
                  hk.editorialMode !== 'PRODUCER_UNFILTERED_CUT'
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  hk.cultHeroJerseySalesBonusClaimed
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                    : hk.editorialMode === 'PRODUCER_UNFILTERED_CUT'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {hk.cultHeroJerseySalesBonusClaimed
                  ? `✓ Cult Hero ${hk.cultHeroPlayerName} (+$1.50M)`
                  : `Crown Cult Hero ${hk.cultHeroPlayerName} (+$1.50M)`}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            data-testid="docuseries-ruling-uncensored-btn"
            onClick={() => {
              onSetHardKnocksEditorialMode('PRODUCER_UNFILTERED_CUT');
              onDocuseriesEditorialRuling?.('AIR_UNCENSORED_DRAMA');
            }}
            className={`p-3.5 rounded-lg border text-left transition cursor-pointer ${
              hk.editorialMode === 'PRODUCER_UNFILTERED_CUT'
                ? 'border-rose-400 bg-rose-950/40 text-white shadow'
                : 'border-rose-500/35 bg-rose-950/20 hover:bg-rose-950/35 text-slate-200'
            }`}
          >
            <div className="text-xs font-bold text-rose-300">
              🔥 Unfiltered Cut / Cult Hero
            </div>
            <div className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              +$4.5M StreamMax Bonus, +12% Merch &amp; unlocks Rookie Cult Hero (+$1.50M) · -6% Practice XP, -8 HC Trust &amp; 15% Leak Risk
            </div>
          </button>

          <button
            type="button"
            data-testid="docuseries-ruling-spotlight-btn"
            onClick={() => onDocuseriesEditorialRuling?.('SPOTLIGHT_STAR_BREAKOUT')}
            className="p-3.5 rounded-lg border border-amber-500/40 bg-amber-950/20 hover:bg-amber-950/40 text-left transition cursor-pointer"
          >
            <div className="text-xs font-bold text-amber-300">
              🎯 Spotlight Star
            </div>
            <div className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Feature a franchise star or breakout rookie narrative: +6% Merch Jersey Sales, +$1.2M Drop &amp; +12 Player Morale
            </div>
          </button>

          <button
            type="button"
            data-testid="docuseries-ruling-veto-btn"
            onClick={() => {
              onSetHardKnocksEditorialMode('OWNER_EDITORIAL_VETO');
              onDocuseriesEditorialRuling?.('OWNER_EDITORIAL_VETO');
            }}
            className={`p-3.5 rounded-lg border text-left transition cursor-pointer ${
              hk.editorialMode === 'OWNER_EDITORIAL_VETO'
                ? 'border-emerald-400 bg-emerald-950/40 text-white shadow'
                : 'border-emerald-500/35 bg-emerald-950/20 hover:bg-emerald-950/35 text-slate-200'
            }`}
          >
            <div className="text-xs font-bold text-emerald-300">
              ✂️ Owner Editorial Veto
            </div>
            <div className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Scrub sensitive footage (-$2.0M Network Fee) · Protects 100% Practice XP, Draft Board &amp; Scheme Secrecy · +10 HC Trust
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. LOCAL PRESEASON STREAMING, FLAGSHIP RADIO & IN-HOUSE STUDIO CONTRACTS
// ============================================================================

interface LocalMediaAndPreseasonRightsPanelProps {
  state: LeagueState;
  sectionMode?: 'ALL' | 'TV_STREAMING' | 'RADIO_STUDIO';
  onSelectPreseasonTvContract: (option: PreseasonTvOptionId) => void;
  onSelectFlagshipRadioContract: (option: FlagshipRadioOptionId) => void;
  onBuildInHouseMediaStudio: () => void;
  onOpenBoardroomDeregulationVote: () => void;
  onSelectWeeklyShowHost?: (host: WeeklyShowHostId) => void;
}

export const LocalMediaAndPreseasonRightsPanel: React.FC<
  LocalMediaAndPreseasonRightsPanelProps
> = ({
  state,
  sectionMode = 'ALL',
  onSelectPreseasonTvContract,
  onSelectFlagshipRadioContract,
  onBuildInHouseMediaStudio,
  onOpenBoardroomDeregulationVote,
  onSelectWeeklyShowHost,
}) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId)!;
  const madeUpNames = generateMadeUpTvAndRadioNames(userTeam.city, userTeam.abbr);
  const mediaRev = calculateLocalMediaAnnualRevenue(state);
  const hasIhmaLicensed = (state.ihmaMarkets || []).some((m) => m.licensedByUser);
  const deregProp = state.proposals.find((p) => p.type === 'preseason_dereg');
  const deregPassed = Boolean(
    state.localMedia.outOfMarketDeregulationPassed ||
      deregProp?.status === 'PASSED' ||
      state.rules?.gridironVaultDtcUnlocked
  );
  const activeShowHost: WeeklyShowHostId = state.localMedia.weeklyShowHost || 'HEAD_COACH';

  const hc = state.staff.find((s) => s.id === 'hc');
  const gm = state.staff.find((s) => s.id === 'gm');
  const franchiseQb =
    state.roster.find((p) => p.pos === 'QB') ||
    state.roster.find((p) => p.personalityArchetype === 'Spotlight Diva') ||
    state.roster[0];

  const showTvColumn = sectionMode === 'ALL' || sectionMode === 'TV_STREAMING';
  const showRadioAndStudioColumns = sectionMode === 'ALL' || sectionMode === 'RADIO_STUDIO';

  const headerTitle =
    sectionMode === 'TV_STREAMING'
      ? 'Preseason Television & Streaming Rights (100% Unshared Bucket 3 Cash)'
      : sectionMode === 'RADIO_STUDIO'
      ? 'Flagship Local Radio Network, In-House Media Studio & Weekly Access Show'
      : 'Local Preseason Television/Streaming, Flagship Radio & In-House Media Studio (100% Unshared Bucket 3 Cash)';

  return (
    <div
      data-testid={`local-media-panel-${sectionMode.toLowerCase()}`}
      className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            {sectionMode === 'TV_STREAMING' ? (
              <Tv className="w-5 h-5 text-emerald-400" />
            ) : (
              <Radio className="w-5 h-5 text-emerald-400" />
            )}
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              {headerTitle}
            </h3>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
              +${mediaRev.totalLocalMediaAnnualM.toFixed(2)}M/YR (+${mediaRev.weeklyLocalMediaCashM.toFixed(2)}M/WK) UNSHARED
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Local preseason TV/streaming rights, 50,000-watt flagship radio syndication, and your in-house digital studio are 100% exempt from the 1/32nd national revenue sharing pool and flow directly into Owner Liquid Cash.
          </p>
        </div>
      </div>

      {/* Adaptive Grid: 1-Col for TV_STREAMING, 2-Col for RADIO_STUDIO, 3-Col for ALL */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          sectionMode === 'ALL'
            ? 'lg:grid-cols-3'
            : sectionMode === 'RADIO_STUDIO'
            ? 'lg:grid-cols-2'
            : ''
        }`}
      >
        {/* Column 1: Preseason Television & Streaming Rights (3-Year Contracts) */}
        {showTvColumn && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Preseason TV &amp; Streaming Rights (3-Yr)
                </span>
                <span className="text-[10px] font-mono text-emerald-400">
                  +${mediaRev.preseasonTvAnnualM.toFixed(1)}M/yr
                </span>
              </div>

              <div
                className={`grid grid-cols-1 gap-2 pt-1 ${
                  sectionMode === 'TV_STREAMING' ? 'lg:grid-cols-3' : ''
                }`}
              >
                {/* Option 1: Local Over-The-Air Broadcast Affiliate */}
                <button
                  type="button"
                  data-testid="tv-option-ota"
                  onClick={() => onSelectPreseasonTvContract('LOCAL_OTA_AFFILIATE')}
                  className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                    state.localMedia.preseasonTvOption === 'LOCAL_OTA_AFFILIATE'
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-emerald-300">
                        Local Over-The-Air Affiliate
                      </span>
                      <span className="font-mono text-white shrink-0">+$6.0M/yr</span>
                    </div>
                    <div className="text-[11px] text-amber-300 font-mono mt-0.5">
                      Station: {madeUpNames.otaAffiliateName}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Free over-the-air local access boosts domestic Fan Morale by +4%.
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300 mt-2">
                    +4% Fan Morale · Broad Local Reach
                  </div>
                </button>

                {/* Option 2: Regional Cable Sports Network (RSN) */}
                <button
                  type="button"
                  data-testid="tv-option-rsn"
                  onClick={() => onSelectPreseasonTvContract('REGIONAL_CABLE_RSN')}
                  className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                    state.localMedia.preseasonTvOption === 'REGIONAL_CABLE_RSN'
                      ? 'bg-sky-500/15 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-sky-300">
                        Regional Cable Sports Network (RSN)
                      </span>
                      <span className="font-mono text-white shrink-0">+$9.0M/yr</span>
                    </div>
                    <div className="text-[11px] text-amber-300 font-mono mt-0.5">
                      Network: {madeUpNames.cableRsnName}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Balanced regional cable subscriber carriage fee with neutral fan morale.
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-sky-300 mt-2">
                    0% Morale Impact · Stable Carriage Cash
                  </div>
                </button>

                {/* Option 3: Direct-to-Consumer Streaming Platform & Out-of-Market Feed */}
                <button
                  type="button"
                  data-testid="tv-option-dtc"
                  onClick={() => onSelectPreseasonTvContract('DTC_STREAMING_OUT_OF_MARKET')}
                  className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between ${
                    state.localMedia.preseasonTvOption === 'DTC_STREAMING_OUT_OF_MARKET'
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-amber-300">
                        {state.rules?.gridironVaultDtcUnlocked
                          ? 'GridironVault+ DTC Stream & 10-Game Global Tier'
                          : 'Direct-to-Consumer Stream & Out-of-Market'}
                      </span>
                      <span className="font-mono text-emerald-300 shrink-0">
                        +${mediaRev.hasDtcGlobalBoost || state.rules?.gridironVaultDtcUnlocked ? '18.5M' : '13.5M'}/yr
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-300 font-mono mt-0.5">
                      Platform: {state.rules?.gridironVaultDtcUnlocked ? 'GridironVault+ Direct-to-Consumer' : madeUpNames.dtcStreamingName}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1">
                      {state.rules?.gridironVaultDtcUnlocked ? (
                        <>
                          <strong className="text-emerald-300">✓ RATIFIED AT OWNERS MEETINGS:</strong> GridironVault+ DTC tier (+$18.5M/yr) &amp; 10-Game Global Series distribution (+$9.5M/yr) are actively unlocked!
                        </>
                      ) : (
                        <>
                          Base +$13.5M/yr (-5% traditional Fan Morale). Escalates to{' '}
                          <strong className="text-emerald-300">+$18.5M/yr</strong> when Boardroom{' '}
                          <em>Out-of-Market Preseason Streaming Deregulation</em> passes ({deregPassed ? 'PASSED' : 'PENDING'}) AND you hold IHMA Global Markets ({hasIhmaLicensed ? 'ACTIVE' : 'NONE'})!
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-amber-300 mt-2">
                    -5% Traditional Fan Morale · Max Cash Upside
                  </div>
                </button>
              </div>
            </div>

            {!deregPassed && (
              <button
                type="button"
                data-testid="tv-deregulation-btn"
                onClick={onOpenBoardroomDeregulationVote}
                className="w-full py-2 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
              >
                Ratify Out-of-Market Preseason Deregulation in 24-Vote Boardroom (&rarr; +$18.5M/yr)
              </button>
            )}
          </div>
        )}

        {/* Column 2: Flagship Local Radio Network Deal */}
        {showRadioAndStudioColumns && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Flagship Local Radio Network Deal
                </span>
                <span className="text-[10px] font-mono text-emerald-400">
                  +${mediaRev.flagshipRadioAnnualM.toFixed(1)}M/yr
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Select your play-by-play and weekday drive-time flagship radio partner:
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  data-testid="radio-option-heritage"
                  onClick={() => onSelectFlagshipRadioContract('HERITAGE_50KW_FAMILY')}
                  className={`w-full p-3 rounded-lg border text-left transition cursor-pointer ${
                    state.localMedia.flagshipRadioOption === 'HERITAGE_50KW_FAMILY'
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-300">
                      Heritage 50,000-Watt Family Station
                    </span>
                    <span className="font-mono text-white">+$5.5M/yr</span>
                  </div>
                  <div className="text-[11px] text-amber-300 font-mono mt-0.5">
                    Call Letters: {madeUpNames.heritageRadioName}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Protects Head Coach &amp; Coordinators from media heat after losses (1.0x Hot-Seat multiplier; +4 Coach Relationship).
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="radio-option-shockjock"
                  onClick={() => onSelectFlagshipRadioContract('SYNDICATED_SHOCK_JOCK')}
                  className={`w-full p-3 rounded-lg border text-left transition cursor-pointer ${
                    state.localMedia.flagshipRadioOption === 'SYNDICATED_SHOCK_JOCK'
                      ? 'bg-rose-500/15 border-rose-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-rose-300">
                      Syndicated Shock-Jock Sports Talk Radio
                    </span>
                    <span className="font-mono text-emerald-300">+$8.5M/yr</span>
                  </div>
                  <div className="text-[11px] text-amber-300 font-mono mt-0.5">
                    Call Letters: {madeUpNames.shockJockRadioName}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Generates +$3.0M/yr extra cash, but <strong className="text-rose-300">multiplies Coach Hot-Seat Temperature gains by 1.35x after every loss</strong>!
                  </div>
                </button>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono flex items-center justify-between">
              <span className="text-slate-400">Active Hot-Seat Loss Mult:</span>
              <span
                className={
                  mediaRev.hotSeatLossMultiplier > 1
                    ? 'text-rose-400 font-bold'
                    : 'text-emerald-400 font-bold'
                }
              >
                {mediaRev.hotSeatLossMultiplier.toFixed(2)}x ({state.flexTracker.hcHotSeatTemp}&deg; Current)
              </span>
            </div>
          </div>
        )}

        {/* Column 3: In-House "Team Media Studio" CapEx Upgrade ($2.5M Cost) */}
        {showRadioAndStudioColumns && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  In-House &ldquo;Team Media Studio&rdquo; CapEx
                </span>
                <span className="text-[10px] font-mono text-amber-300">$2.50M CapEx</span>
              </div>
              <div className="text-xs font-mono text-white font-bold">
                {madeUpNames.studioName}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Constructing an in-house 4K broadcast and podcast production complex inside your headquarters delivers two permanent franchise advantages:
              </p>

              <div className="space-y-1.5 text-xs font-mono pt-1">
                <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">Direct Digital Sponsorships:</span>
                  <span className="text-emerald-400 font-bold">+$4.50M / Yr Unshared</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">Media Scandal Shield:</span>
                  <span className="text-sky-300 font-bold">-30% Fan Morale Damage</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">Status:</span>
                  <span
                    className={
                      state.localMedia.inHouseMediaStudioBuilt
                        ? 'text-emerald-400 font-bold'
                        : 'text-amber-300 font-bold'
                    }
                  >
                    {state.localMedia.inHouseMediaStudioBuilt
                      ? 'OPERATIONAL (+$4.5M/yr)'
                      : 'Not Yet Constructed'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="build-media-studio-btn"
              onClick={onBuildInHouseMediaStudio}
              disabled={state.localMedia.inHouseMediaStudioBuilt}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                state.localMedia.inHouseMediaStudioBuilt
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {state.localMedia.inHouseMediaStudioBuilt
                ? 'In-House Team Media Studio Active (+$4.5M/yr & -30% Scandal Shield)'
                : 'Build In-House Team Media Studio (-$2.50M Cash -> +$4.5M/yr)'}
            </button>
          </div>
        )}
      </div>

      {/* Weekly Broadcast Access Show Host Selector (Shown in TV_STREAMING, RADIO_STUDIO and ALL modes) */}
      {(showTvColumn || showRadioAndStudioColumns) && (
        <div
          data-testid="weekly-broadcast-show-host-card"
          className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                <Mic2 className="w-3.5 h-3.5 text-emerald-400" />
                🎙️ Weekly Broadcast Access Show Host
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Assign your Head Coach, Franchise QB1, or Maverick GM to host the weekly primetime access show to shape fan pulse, locker room chemistry, and beat-desk tone:
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-emerald-300">
              Active Host: {activeShowHost.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'HEAD_COACH' as WeeklyShowHostId,
                  label: `Head Coach (${hc?.name || 'HC'})`,
                  badge: '+5% Coaching Credibility · Balanced Tape Talk',
                  desc: 'Steady X’s-and-O’s breakdown keeps beat writers focused on game plans and insulates the locker room.',
                },
                {
                  id: 'FRANCHISE_QB' as WeeklyShowHostId,
                  label: `Franchise QB / Diva (${franchiseQb?.name || 'Star'})`,
                  badge: '+8% Fan Engagement · Viral Clip Risk',
                  desc: 'Electric ratings and jersey buzz on drive-time radio, with occasional unfiltered locker room headlines.',
                },
                {
                  id: 'OWNER_AND_GM' as WeeklyShowHostId,
                  label: `Owner & GM (${gm?.name || 'GM'})`,
                  badge: '+6% Sponsor & Cap Transparency',
                  desc: 'Direct front-office state-of-the-union format reassures corporate partners and explains roster/cap strategy.',
                },
              ]
            ).map((opt) => {
              const selected = activeShowHost === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`weekly-show-host-${opt.id}`}
                  onClick={() => onSelectWeeklyShowHost?.(opt.id)}
                  className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                    selected
                      ? 'bg-emerald-500/15 border-emerald-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-white">{opt.label}</div>
                  <div className="text-[10px] font-mono text-emerald-300 mt-0.5">{opt.badge}</div>
                  <div className="text-[11px] text-slate-400 mt-1 leading-snug">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
