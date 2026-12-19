/**
 * Gridiron Mogul v7.6.6 — Dynamic Fan Pulse Social Feed & News-Synced Beat Desk Engine
 *
 * - 56 short-form social media templates (14 per branch across 4 live state branches & 3 personas)
 * - 3 rotating personas per week: Verified Player, Superfan Account, Local Podcaster
 * - 6-week rolling cooldown (`recentSocialPostTemplateIds`) preventing back-to-back repeats
 * - Slot 2 (Local Radio Quote) synced directly to the v7.6.5 `generateLivingWorldMediaWire()` SPORTS_RADIO output
 * - Slot 3 (`WIRE: PRESS ROOM`) synced directly to the active week's Beat Desk / Press Room dispatch,
 *   recent user transaction, or active star injury report
 */

import { FranchiseOwner, LeagueState, Player, ScheduledGame } from './types';
import { generateLivingWorldMediaWire } from './livingWorldMediaEngine';
import { getCityMediaProfile } from './leagueMediaRoster';

export type SocialPostPersona = 'VERIFIED_PLAYER' | 'SUPERFAN' | 'LOCAL_PODCASTER';

export type SocialPostBranch =
  | 'ACTIVE_INJURY'
  | 'WIN_HOT_STREAK'
  | 'TOUGH_LOSS_SKID'
  | 'TRADE_SIGNING_BIG_MATCHUP';

export interface DashboardSocialPostItem {
  templateId: string;
  persona: SocialPostPersona;
  personaBadge: string;
  handle: string;
  displayName: string;
  verified: boolean;
  text: string;
  branch: SocialPostBranch;
}

export interface DashboardFanPulseResult {
  stageKey: string;
  branch: SocialPostBranch;
  socialPosts: DashboardSocialPostItem[];
  /** Convenience alias for socialPosts[0].text (Verified Player default slot) */
  playerPostText: string;
  radioStationLabel: string;
  radioQuoteText: string;
  wireHeadline: string;
  emittedTemplateIds: string[];
}

interface SocialTemplateContext {
  team: FranchiseOwner;
  citySlug: string;
  week: number;
  seasonYear: number;
  record: string;
  stadiumName: string;
  hcName: string;
  starPlayer: Player;
  topPerformerName: string;
  topPerformerHandle: string;
  topStatLine: string;
  injuredStar: Player | null;
  injuredStarHandle: string;
  injuryLabel: string;
  healthySteppingUp: Player;
  healthySteppingUpHandle: string;
  lastOppName: string;
  lastScoreStr: string;
  winStreak: number;
  lossStreak: number;
  nextOppName: string;
  nextSlotLabel: string;
  isDivisionalNext: boolean;
  recentAcquisitionText: string | null;
  fanMorale: number;
  podName: string;
  superfanHandle: string;
  podHandle: string;
  isOffseason: boolean;
  offseasonStage: number;
  isPlayoffs: boolean;
}

interface SocialPostTemplateDef {
  id: string;
  persona: SocialPostPersona;
  /** For ACTIVE_INJURY Verified Player posts: whether the injured player or healthy teammate is speaking */
  speakerRole?: 'INJURED' | 'HEALTHY' | 'TOP_PERFORMER';
  render: (c: SocialTemplateContext) => string;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makeHandle(name: string, suffix = 'Official'): string {
  const clean = (name || 'Captain').replace(/[^A-Za-z0-9]/g, '');
  return `@${clean || 'ProStar'}${suffix}`;
}

function makeCitySlug(city: string): string {
  return (city || 'Metro').replace(/[^A-Za-z0-9]/g, '');
}

/**
 * 56 Distinct Short-Form Social Post Templates (14 per branch × 4 branches)
 * Each branch has:
 *  - 6 Verified Player templates (zero repeats across 6 straight weeks even in identical state)
 *  - 4 Superfan Account templates
 *  - 4 Local Podcaster templates
 */
export const SOCIAL_POST_TEMPLATE_POOL: Record<
  SocialPostBranch,
  Record<SocialPostPersona, SocialPostTemplateDef[]>
> = {
  ACTIVE_INJURY: {
    VERIFIED_PLAYER: [
      {
        id: 'soc_inj_p1',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'INJURED',
        render: (c) =>
          `"Tough sitting out Week ${c.week} (${c.injuryLabel}), but I trust ${c.healthySteppingUp.name} and the guys to hold it down in ${c.team.city}. Back soon! #${c.team.abbr}"`,
      },
      {
        id: 'soc_inj_p2',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'HEALTHY',
        render: (c) =>
          `"Next man up for ${c.injuredStar?.name || 'our brother'} this week. Extra reps after practice all week—we're bringing it against ${c.nextOppName}! #${c.team.abbr}"`,
      },
      {
        id: 'soc_inj_p3',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'INJURED',
        render: (c) =>
          `"Living in the rehab room right now dealing with this ${c.injuryLabel}. Hate watching from the sideline in Week ${c.week}, but ${c.team.name} locker room is built for adversity."`,
      },
      {
        id: 'soc_inj_p4',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'HEALTHY',
        render: (c) =>
          `"Nobody replaces ${c.injuredStar?.name || 'a captain'} overnight, so all 11 of us have to raise the bar in Week ${c.week}. Doing this one for him at ${c.stadiumName}! #${c.team.abbr}"`,
      },
      {
        id: 'soc_inj_p5',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'INJURED',
        render: (c) =>
          `"Appreciate all the love from ${c.team.city} fans this week. Rehab on the ${c.injuryLabel} is ahead of schedule—cheering loud for ${c.healthySteppingUp.name} & the squad!"`,
      },
      {
        id: 'soc_inj_p6',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'HEALTHY',
        render: (c) =>
          `"Coach ${c.hcName} tweaked the Week ${c.week} package with ${c.injuredStar?.name || 'our star'} sidelined. Zero excuses when we line up against ${c.nextOppName}."`,
      },
    ],
    SUPERFAN: [
      {
        id: 'soc_inj_f1',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Brutal seeing ${c.injuredStar?.name || 'a starter'} on the injury report (${c.injuryLabel}) before ${c.nextOppName}. Time for ${c.healthySteppingUp.name} to become a ${c.team.city} folk hero!"`,
      },
      {
        id: 'soc_inj_f2',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Bubble-wrap the entire roster right now. Losing ${c.injuredStar?.name || 'a key starter'} for Week ${c.week} hurts, but ${c.stadiumName} needs to be deafening to help the defense out! #${c.team.abbr}"`,
      },
      {
        id: 'soc_inj_f3',
        persona: 'SUPERFAN',
        render: (c) =>
          `"If Coach ${c.hcName} steals a win over ${c.nextOppName} without ${c.injuredStar?.name || 'our top guy'}, build the statue outside ${c.stadiumName} on Monday morning."`,
      },
      {
        id: 'soc_inj_f4',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Heal up fast ${c.injuredStar?.name || 'champ'}! Every ${c.team.name} fan is riding with ${c.healthySteppingUp.name} in Week ${c.week}—shock the league!"`,
      },
    ],
    LOCAL_PODCASTER: [
      {
        id: 'soc_inj_pod1',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"New episode live: Breaking down how ${c.team.city} restructures its Week ${c.week} gameplan with ${c.injuredStar?.name || 'a star'} out (${c.injuryLabel}) & what ${c.healthySteppingUp.name} unlocks."`,
      },
      {
        id: 'soc_inj_pod2',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Film note ahead of ${c.nextOppName}: Without ${c.injuredStar?.name || 'their headline starter'}, expect ${c.team.name} to lean on quick-game rhythm and trench physicality in Week ${c.week}."`,
      },
      {
        id: 'soc_inj_pod3',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Injury-bug check-in: ${c.team.city} (${c.record}) has its depth tested by ${c.injuredStar?.name || 'a key starter'}'s ${c.injuryLabel}. Training staff and rotation snaps are the Week ${c.week} X-factor."`,
      },
      {
        id: 'soc_inj_pod4',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Mailbag special: Can ${c.healthySteppingUp.name} keep the ${c.team.name} offense humming while ${c.injuredStar?.name || 'the starter'} rehabs? Our tape review says don't sleep on this matchup."`,
      },
    ],
  },

  WIN_HOT_STREAK: {
    VERIFIED_PLAYER: [
      {
        id: 'soc_win_p1',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Big-time team dub over ${c.lastOppName} (${c.lastScoreStr})! Put up ${c.topStatLine}, but none of it happens without the O-line and defense setting the tone. #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_p2',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.winStreak >= 2
            ? `"${c.winStreak} straight for ${c.team.city} (${c.record})! ${c.stadiumName} was electric—now we flip the page and hunt ${c.nextOppName} in Week ${c.week}. #${c.team.abbr}"`
            : `"Statement victory against ${c.lastOppName} (${c.lastScoreStr})! Love how this locker room finishes in the 4th quarter. Back to work for ${c.nextOppName}! #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_p3',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Victory Monday hits different at ${c.record}! Grateful to contribute (${c.topStatLine})—${c.team.city}, keep bringing that noise every single Sunday! #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_p4',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Coach ${c.hcName} had us dialed in from snap one against ${c.lastOppName}. ${c.lastScoreStr} on the scoreboard, eyes already locked onto ${c.nextOppName} in Week ${c.week}."`,
      },
      {
        id: 'soc_win_p5',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.winStreak >= 3
            ? `"Stacking wins in ${c.team.city}—${c.winStreak} in a row and still haven't played our cleanest football yet. ${c.nextOppName} is next up! #${c.team.abbr}"`
            : `"Physical football for 60 minutes vs ${c.lastOppName} (${c.lastScoreStr}). Shoutout to the fans packing ${c.stadiumName}—we feel every decibel! #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_p6',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Enjoy the ${c.lastScoreStr} win tonight, flush it tomorrow at 6 AM. ${c.topStatLine} is cool, but ${c.team.city} is chasing January football. #${c.team.abbr}"`,
      },
    ],
    SUPERFAN: [
      {
        id: 'soc_win_f1',
        persona: 'SUPERFAN',
        render: (c) =>
          `"${c.topPerformerName} just dropped ${c.topStatLine} on ${c.lastOppName} and the national media STILL wants to sleep on ${c.team.city} (${c.record})?! Keep talking! #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_f2',
        persona: 'SUPERFAN',
        render: (c) =>
          c.winStreak >= 2
            ? `"${c.winStreak} DUBS IN A ROW! ${c.team.name} (${c.record}) are rolling and ${c.stadiumName} is officially the toughest ticket in football right now!"`
            : `"${c.lastScoreStr} over ${c.lastOppName}!! Tailgate lots outside ${c.stadiumName} are going to be rocking all week before ${c.nextOppName} rolls into town!"`,
      },
      {
        id: 'soc_win_f3',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Just ordered my ${c.topPerformerName} jersey before the 4th-quarter clock even hit zero. ${c.team.city} (${c.record}) is for real! #${c.team.abbr}"`,
      },
      {
        id: 'soc_win_f4',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Victory Monday coffee tastes 10x better after beating ${c.lastOppName} (${c.lastScoreStr}). Bring on ${c.nextOppName} in Week ${c.week}!"`,
      },
    ],
    LOCAL_PODCASTER: [
      {
        id: 'soc_win_pod1',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"All-22 Breakdown up now: ${c.topPerformerName} (${c.topStatLine}) shredded ${c.lastOppName} in the ${c.lastScoreStr} win. Why ${c.team.city}'s scheme is peaking at ${c.record}."`,
      },
      {
        id: 'soc_win_pod2',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.winStreak >= 2
            ? `"Stat of the week: During this ${c.winStreak}-game win streak, ${c.team.name} are dominating third downs and red-zone efficiency. Full preview of ${c.nextOppName} drops tonight."`
            : `"Post-game pod live: ${c.team.city} handled ${c.lastOppName} ${c.lastScoreStr} by winning the line of scrimmage. Here's how Coach ${c.hcName} carried that momentum into Week ${c.week}."`,
      },
      {
        id: 'soc_win_pod3',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Stock Up after ${c.lastScoreStr} vs ${c.lastOppName}: ${c.topPerformerName} is playing at an All-Pro clip and ${c.team.city}'s locker room belief is sky-high at ${c.record}."`,
      },
      {
        id: 'soc_win_pod4',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Contender check: ${c.team.name} (${c.record}) passed the ${c.lastOppName} test cleanly. Can they carry this surge into Week ${c.week} against ${c.nextOppName}?"`,
      },
    ],
  },

  TOUGH_LOSS_SKID: {
    VERIFIED_PLAYER: [
      {
        id: 'soc_loss_p1',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Put that ${c.lastScoreStr} loss to ${c.lastOppName} squarely on us. Film room opened early this morning—${c.team.city} deserves a sharper response against ${c.nextOppName}."`,
      },
      {
        id: 'soc_loss_p2',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"No finger-pointing in this locker room after ${c.lastOppName} (${c.lastScoreStr}). We clean up the self-inflicted mistakes and answer the bell in Week ${c.week}. #${c.team.abbr}"`,
      },
      {
        id: 'soc_loss_p3',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.lossStreak >= 2
            ? `"${c.lossStreak} tough losses sting, especially at ${c.record}. Nobody is bailing on this brotherhood—time to stop talking and go take one from ${c.nextOppName}."`
            : `"That ${c.lastScoreStr} finish against ${c.lastOppName} is going to fuel every rep this week. We owe ${c.team.city} four quarters of disciplined football in Week ${c.week}."`,
      },
      {
        id: 'soc_loss_p4',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Tough pill to swallow losing ${c.lastScoreStr} to ${c.lastOppName}. Captains called an extra film session today—watch how ${c.team.name} respond in Week ${c.week}."`,
      },
      {
        id: 'soc_loss_p5',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"I have to be better in the critical moments. ${c.lastOppName} made one more play than we did (${c.lastScoreStr}), and we won't forget it heading into ${c.nextOppName}."`,
      },
      {
        id: 'soc_loss_p6',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          `"Adversity shows who you really are. Sitting at ${c.record}, we're blocking out the noise and grinding for ${c.team.city} before Week ${c.week} kickoff. #${c.team.abbr}"`,
      },
    ],
    SUPERFAN: [
      {
        id: 'soc_loss_f1',
        persona: 'SUPERFAN',
        render: (c) =>
          `"Still sick over that ${c.lastScoreStr} loss to ${c.lastOppName}. ${c.team.city} fans show up every week—time for Coach ${c.hcName} to fix the 4th-quarter playcalling before ${c.nextOppName}!"`,
      },
      {
        id: 'soc_loss_f2',
        persona: 'SUPERFAN',
        render: (c) =>
          c.lossStreak >= 2
            ? `"${c.lossStreak} straight losses and sitting at ${c.record}?! Phone lines are melting down across ${c.team.city}—Week ${c.week} vs ${c.nextOppName} is a must-win!"`
            : `"Dropping ${c.lastScoreStr} to ${c.lastOppName} ruined my entire Monday. Shake it off and go steal one from ${c.nextOppName} in Week ${c.week}, please! #${c.team.abbr}"`,
      },
      {
        id: 'soc_loss_f3',
        persona: 'SUPERFAN',
        render: (c) =>
          `"We paid top dollar to pack ${c.stadiumName} and watched ${c.lastOppName} walk out ${c.lastScoreStr}. Ownership and the staff better have answers by Sunday."`,
      },
      {
        id: 'soc_loss_f4',
        persona: 'SUPERFAN',
        render: (c) =>
          `"I'm frustrated at ${c.record}, not quitting on ${c.team.name}. Clean up the turnovers against ${c.nextOppName} and get this season back on track! #${c.team.abbr}"`,
      },
    ],
    LOCAL_PODCASTER: [
      {
        id: 'soc_loss_pod1',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Emergency therapy pod: Rewatching the ${c.lastScoreStr} loss to ${c.lastOppName}. Where ${c.team.city}'s protection and third-down defense broke down—and how to fix it for ${c.nextOppName}."`,
      },
      {
        id: 'soc_loss_pod2',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.lossStreak >= 2
            ? `"Pressure cooker in ${c.team.city}: ${c.lossStreak} consecutive losses have dropped ${c.team.name} to ${c.record}. We dissect Coach ${c.hcName}'s schematic adjustments for Week ${c.week}."`
            : `"Tape don't lie: ${c.lastOppName} won the situational downs in that ${c.lastScoreStr} setback. Three realistic tweaks ${c.team.name} must make before facing ${c.nextOppName}."`,
      },
      {
        id: 'soc_loss_pod3',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"Listener mailbag is spicy after ${c.lastOppName} (${c.lastScoreStr}). Are ${c.team.city}'s red-zone woes a playcalling issue or an execution slump? Full numbers on today's show."`,
      },
      {
        id: 'soc_loss_pod4',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          `"At ${c.record}, Week ${c.week} against ${c.nextOppName} feels like a season-defining crossroads for ${c.team.name}. Here's what our beat sources are hearing inside the building."`,
      },
    ],
  },

  TRADE_SIGNING_BIG_MATCHUP: {
    VERIFIED_PLAYER: [
      {
        id: 'soc_big_p1',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.recentAcquisitionText
            ? `"Big welcome to the locker room—${c.recentAcquisitionText}! Ownership is showing ${c.team.city} we mean business this year! #${c.team.abbr}"`
            : c.isOffseason
            ? `"Offseason grind inside ${c.team.city}'s facility is unreal right now. Watching the front office reload the roster for ${c.seasonYear}—can't wait to hit the field! #${c.team.abbr}"`
            : c.isPlayoffs
            ? `"Postseason football in ${c.team.city}! ${c.stadiumName} is going to be electric against ${c.nextOppName}—leave everything on the turf! #${c.team.abbr} #Playoffs"`
            : `"${c.nextSlotLabel} spotlight against ${c.nextOppName} in Week ${c.week}! ${c.stadiumName} energy is unmatched—ready to defend turf for ${c.team.city}! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_p2',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.isOffseason
            ? `"Phones are blowing up across the league during Stage ${c.offseasonStage} of the offseason. ${c.team.city} is building something dangerous for ${c.seasonYear}! #${c.team.abbr}"`
            : c.isDivisionalNext
            ? `"Division rivalry week vs ${c.nextOppName}—you can throw the records out the window. Pads were popping all week in ${c.team.city}! #${c.team.abbr}"`
            : `"Bright lights for ${c.nextSlotLabel} against ${c.nextOppName}. This is why you grind all summer in ${c.team.city}—time to put on a show! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_p3',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.recentAcquisitionText
            ? `"Love seeing the front office stay aggressive—${c.recentAcquisitionText}. Locker room vibe in ${c.team.city} just jumped another level! #${c.team.abbr}"`
            : c.isOffseason
            ? `"Putting in dawn workouts at the team complex during the ${c.seasonYear} offseason. Eyes on the Lombardi-level standard in ${c.team.city}! #${c.team.abbr}"`
            : `"Locked in for Week ${c.week} vs ${c.nextOppName}. Film study is done, legs are fresh, and ${c.team.name} are ready to roll! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_p4',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.isOffseason
            ? `"Excited to see the new pieces joining ${c.team.name} this offseason. Grab a playbook and let's go chase a ring for ${c.team.city}! #${c.team.abbr}"`
            : `"Huge measuring-stick clash with ${c.nextOppName} (${c.nextSlotLabel}). ${c.team.city}, bring the volume early and often! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_p5',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.isOffseason
            ? `"Every move this offseason counts. Grateful to suit up for ${c.team.city} and excited to welcome the new faces to our building! #${c.team.abbr}"`
            : `"Coach ${c.hcName} drew up a heavy gameplan for ${c.nextOppName} this week. Time to execute under the ${c.nextSlotLabel} lights! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_p6',
        persona: 'VERIFIED_PLAYER',
        speakerRole: 'TOP_PERFORMER',
        render: (c) =>
          c.isOffseason
            ? `"Weight room energy in ${c.team.city} is on 10 this offseason. Hungry group getting ready to prove a point in ${c.seasonYear}! #${c.team.abbr}"`
            : `"Nothing beats ${c.isDivisionalNext ? 'a divisional grudge match' : c.nextSlotLabel} against ${c.nextOppName}. Let's make ${c.stadiumName} shake! #${c.team.abbr}"`,
      },
    ],
    SUPERFAN: [
      {
        id: 'soc_big_f1',
        persona: 'SUPERFAN',
        render: (c) =>
          c.recentAcquisitionText
            ? `"FRONT OFFICE IS COOKING!! ${c.recentAcquisitionText}—${c.team.city} is going all-in and I'm here for every second of it! #${c.team.abbr}"`
            : c.isOffseason
            ? `"Refreshing the offseason transaction wire every 30 seconds! Keep building around ${c.starPlayer.name}, ${c.team.city}! #${c.team.abbr}"`
            : `"${c.nextSlotLabel} vs ${c.nextOppName} has my heart rate at 140 already. Pack ${c.stadiumName} to the rafters, ${c.team.city}! #${c.team.abbr}"`,
      },
      {
        id: 'soc_big_f2',
        persona: 'SUPERFAN',
        render: (c) =>
          c.isOffseason
            ? `"Offseason roster chess is officially my favorite sport. Trust the ${c.team.city} war room to land difference-makers for ${c.seasonYear}!"`
            : c.isDivisionalNext
            ? `"Division rivalry week vs ${c.nextOppName}!! Zero chill in the tailgate lots—let's protect ${c.team.city}'s turf! #${c.team.abbr}"`
            : `"National cameras are locked on ${c.team.name} vs ${c.nextOppName} (${c.nextSlotLabel}). Time for ${c.starPlayer.name} to steal the spotlight!"`,
      },
      {
        id: 'soc_big_f3',
        persona: 'SUPERFAN',
        render: (c) =>
          c.isOffseason
            ? `"Watching ${c.team.name} navigate Stage ${c.offseasonStage} with real cap discipline—this franchise is finally thinking two steps ahead!"`
            : `"Booked my seats at ${c.stadiumName} for ${c.nextOppName}. ${c.team.city} (${c.record}) is about to make a statement in Week ${c.week}!"`,
      },
      {
        id: 'soc_big_f4',
        persona: 'SUPERFAN',
        render: (c) =>
          c.isOffseason
            ? `"Count me all the way in on the ${c.seasonYear} ${c.team.name} vision. Ring chase starts in the offseason war room! #${c.team.abbr}"`
            : `"Every ${c.team.name} fan circles ${c.nextOppName} on the calendar. Let's own the trenches and walk out with a W! #${c.team.abbr}"`,
      },
    ],
    LOCAL_PODCASTER: [
      {
        id: 'soc_big_pod1',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.recentAcquisitionText
            ? `"Instant Reaction Pod: Breaking down the cap & scheme fit after ${c.recentAcquisitionText}. How it shifts ${c.team.city}'s ceiling immediately."`
            : c.isOffseason
            ? `"Offseason War Room Pod (Stage ${c.offseasonStage}): Analyzing ${c.team.city}'s cap roadmap, roster gaps, and how ownership is positioning for ${c.seasonYear}."`
            : `"Matchup Preview live: ${c.team.name} (${c.record}) vs ${c.nextOppName} (${c.nextSlotLabel}). Three trench battles that will decide Week ${c.week}."`,
      },
      {
        id: 'soc_big_pod2',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.isOffseason
            ? `"League sources tell our show ${c.team.city} has stayed active on the phone lines during Stage ${c.offseasonStage}. Full breakdown & cap math on today's pod."`
            : `"Spotlight check: ${c.starPlayer.name} vs ${c.nextOppName}'s defensive shell is the marquee chess match of ${c.nextSlotLabel}. Our film notes are live."`,
      },
      {
        id: 'soc_big_pod3',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.isOffseason
            ? `"Grading ${c.team.name}'s ${c.seasonYear} offseason moves so far: Smart long-term flexibility while keeping the core competitive."`
            : `"Inside the ${c.team.city} locker room ahead of ${c.nextOppName}: Players say this ${c.isDivisionalNext ? 'division clash' : 'primetime test'} carries playoff intensity."`,
      },
      {
        id: 'soc_big_pod4',
        persona: 'LOCAL_PODCASTER',
        render: (c) =>
          c.isOffseason
            ? `"Mailbag episode: Which roster unit should ${c.team.city} prioritize next in Stage ${c.offseasonStage}? Drop your takes!"`
            : `"Keys to Week ${c.week} vs ${c.nextOppName}: Red-zone discipline, third-down pass rush, and letting ${c.starPlayer.name} attack downfield."`,
      },
    ],
  },
};

function selectSocialTemplate(
  pool: SocialPostTemplateDef[],
  recentCooldownIds: string[],
  usedThisWeek: Set<string>,
  seed: number
): SocialPostTemplateDef {
  const cooldownSet = new Set(recentCooldownIds);
  const fresh = pool.filter((t) => !usedThisWeek.has(t.id) && !cooldownSet.has(t.id));
  const candidates =
    fresh.length > 0
      ? fresh
      : pool.filter((t) => !usedThisWeek.has(t.id)).length > 0
      ? pool.filter((t) => !usedThisWeek.has(t.id))
      : pool;
  const chosen = candidates[Math.abs(seed) % candidates.length];
  usedThisWeek.add(chosen.id);
  return chosen;
}

export function appendSocialPostCooldown(
  prevCooldown: string[] | undefined,
  emittedIds: string[]
): string[] {
  const prev = Array.isArray(prevCooldown) ? prevCooldown : [];
  const merged = [...emittedIds.filter(Boolean), ...prev.filter((id) => !emittedIds.includes(id))];
  // Cap at 18 IDs (3 rotating posts/week × 6-week rolling cooldown)
  return merged.slice(0, 18);
}

function formatBroadcastSlotShort(slot?: string): string {
  switch (slot) {
    case 'MNF':
      return 'Monday Night Primetime';
    case 'SNF':
      return 'Sunday Night Showcase';
    case 'TNF':
      return 'Thursday Night Prime';
    case 'NATIONAL_425PM':
      return '4:25 PM National Window';
    case 'THANKSGIVING_EARLY_CBS':
    case 'THANKSGIVING_LATE_FOX':
    case 'THANKSGIVING_NIGHT_NBC':
    case 'THANKSGIVING_EVE_NETFLIX':
      return 'Thanksgiving Showcase';
    case 'BLACK_FRIDAY_PRIME':
      return 'Black Friday Prime';
    case 'CHRISTMAS_NETFLIX':
      return 'Christmas Global Showcase';
    default:
      return 'Sunday Spotlight';
  }
}

function truncateClean(text: string, maxLen: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, '')}…`;
}

/**
 * Main v7.6.6 Dashboard Fan Pulse, Social Feed & Beat Desk Builder.
 * Produces 3 rotating social posts (Verified Player, Superfan, Local Podcaster),
 * a News-synced Local Radio quote (Slot 2), and a Beat Desk / Press Room wire line (Slot 3).
 */
export function buildDashboardFanPulseFeed(
  state: LeagueState,
  starPlayer: Player,
  lastUserGame: ScheduledGame | null
): DashboardFanPulseResult {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const stg = Math.max(1, Math.min(6, Math.round(state.week || 1)));
  const isShockJock = state.localMedia?.flagshipRadioOption === 'SYNDICATED_SHOCK_JOCK';
  const cityMedia = getCityMediaProfile(userTeam);
  const radioStationLabel =
    state.localMedia?.flagshipRadioStationName ||
    (isShockJock
      ? `${userTeam.abbr} Blitz 98.7 FM`
      : cityMedia?.radioStation || `${userTeam.abbr} Heritage 660 AM`);
  const hcName =
    state.staff.find((s) => s.role === 'HC' || s.id === 'hc')?.name || 'our Head Coach';
  const record = `${userTeam.wins}-${userTeam.losses}${userTeam.ties ? `-${userTeam.ties}` : ''}`;
  const stageKey =
    state.phase === 'Offseason'
      ? `OFFSEASON_STAGE_${stg}`
      : state.phase === 'Playoffs'
      ? `PLAYOFFS_RD_${state.week}`
      : `REG_WK_${state.week}`;

  // v7.1.1 Strict Championship Gate (preserves championshipSocialAndRadioPulseSyncedVerified QA probe)
  const isGridironBowlChamp = state.playoffs
    ? Boolean(state.playoffs.championId && state.playoffs.championId === state.userTeamId)
    : Boolean(
        state.isReigningChampion ||
          state.lastSeasonSummary?.playoffFinish === 'GRIDIRON_BOWL_CHAMPION'
      );

  const citySlug = makeCitySlug(userTeam.city);
  const superfanHandle = `@${userTeam.abbr}DieHardZone`;
  const podHandle = `@${citySlug}FilmPod`;
  const podName = `${userTeam.city} Film Room Pod`;

  if (
    isGridironBowlChamp &&
    (state.phase === 'Playoffs' || (state.phase === 'Offseason' && stg === 1))
  ) {
    const champPosts: DashboardSocialPostItem[] = [
      {
        templateId: 'soc_champ_player',
        persona: 'VERIFIED_PLAYER',
        personaBadge: 'Verified Player',
        handle: makeHandle(starPlayer.name),
        displayName: starPlayer.name,
        verified: true,
        branch: 'WIN_HOT_STREAK',
        text: `"WORLD CHAMPIONS!! 🏆💍 Bringing the Gridiron Bowl trophy home to ${userTeam.city}! Unbelievable season (${record})—see everybody downtown at the Victory Parade! #${userTeam.abbr} #GridironBowlChamps"`,
      },
      {
        templateId: 'soc_champ_fan',
        persona: 'SUPERFAN',
        personaBadge: 'Superfan Account',
        handle: superfanHandle,
        displayName: `${userTeam.city} Tailgate Crew`,
        verified: false,
        branch: 'WIN_HOT_STREAK',
        text: `"WE DID IT!! ${userTeam.city} ${userTeam.name} are GRIDIRON BOWL CHAMPIONS! Already camped out on the Victory Parade route! #${userTeam.abbr} #GridironBowlChamps"`,
      },
      {
        templateId: 'soc_champ_pod',
        persona: 'LOCAL_PODCASTER',
        personaBadge: 'Local Podcaster',
        handle: podHandle,
        displayName: podName,
        verified: true,
        branch: 'WIN_HOT_STREAK',
        text: `"Championship Special LIVE: Breaking down how Coach ${hcName} and this ${record} ${userTeam.name} roster immortalized themselves in ${userTeam.city} history!"`,
      },
    ];
    return {
      stageKey,
      branch: 'WIN_HOT_STREAK',
      socialPosts: champPosts,
      playerPostText: champPosts[0].text,
      radioStationLabel,
      radioQuoteText: `Confetti is still falling across ${userTeam.city}! Ownership, Coach ${hcName}, and this ${record} championship roster have summited the mountain as Gridiron Bowl Champions!`,
      wireHeadline: `🏆 VICTORY PARADE & RING CEREMONY: ${userTeam.name} (${record}) celebrate Gridiron Bowl title as championship merch sales shatter records!`,
      emittedTemplateIds: champPosts.map((p) => p.templateId),
    };
  }

  // --- Extract Live Team Context ---
  const injuredStars = state.roster
    .filter((p) => (p.injuryWeeks || 0) > 0 && (p.pos === 'QB' || p.ovr >= 78))
    .sort((a, b) => (a.pos === 'QB' ? -1 : b.pos === 'QB' ? 1 : b.ovr - a.ovr));
  const injuredStar = injuredStars[0] || null;
  const healthySteppingUp =
    state.roster
      .filter((p) => (p.injuryWeeks || 0) === 0 && p.id !== injuredStar?.id)
      .sort((a, b) => {
        if (injuredStar && a.pos === injuredStar.pos && b.pos !== injuredStar.pos) return -1;
        if (injuredStar && b.pos === injuredStar.pos && a.pos !== injuredStar.pos) return 1;
        return b.ovr - a.ovr;
      })[0] || starPlayer;

  const wonLast = lastUserGame
    ? lastUserGame.homeId === state.userTeamId
      ? lastUserGame.homeScore > lastUserGame.awayScore
      : lastUserGame.awayScore > lastUserGame.homeScore
    : null;
  const lastOppId = lastUserGame
    ? lastUserGame.homeId === state.userTeamId
      ? lastUserGame.awayId
      : lastUserGame.homeId
    : null;
  const lastOppTeam = lastOppId ? state.owners.find((o) => o.id === lastOppId) : null;
  const lastOppName = lastOppTeam ? `${lastOppTeam.city} ${lastOppTeam.name}` : 'our last opponent';
  const lastScoreStr = lastUserGame
    ? lastUserGame.homeId === state.userTeamId
      ? `${lastUserGame.homeScore}-${lastUserGame.awayScore}`
      : `${lastUserGame.awayScore}-${lastUserGame.homeScore}`
    : '24-17';

  // Extract real top performer & stat line from lastUserGame.boxScore when available
  let topPerformerPlayer: Player = starPlayer;
  let topStatLine = `${starPlayer.ovr} OVR impact`;
  if (lastUserGame?.boxScore) {
    const userIsHome = lastUserGame.homeId === state.userTeamId;
    const leaders = userIsHome
      ? lastUserGame.boxScore.homeLeaders || []
      : lastUserGame.boxScore.awayLeaders || [];
    const pickLeader =
      leaders.find((l) => l.unit === 'PASS' || l.unit === 'REC' || l.unit === 'RUSH') || leaders[0];
    if (pickLeader) {
      const matched = state.roster.find((p) => p.name === pickLeader.name);
      if (matched && (matched.injuryWeeks || 0) === 0) {
        topPerformerPlayer = matched;
      }
      if (pickLeader.line) {
        topStatLine = pickLeader.line;
      }
    }
  }

  // Next scheduled game opponent & broadcast slot
  const weekIdx = Math.max(0, (state.week || 1) - 1);
  const nextGame =
    state.phase === 'Regular Season' && Array.isArray(state.schedule?.[weekIdx])
      ? state.schedule[weekIdx].find(
          (g) => !g.played && (g.homeId === state.userTeamId || g.awayId === state.userTeamId)
        ) || null
      : null;
  const nextOppId = nextGame
    ? nextGame.homeId === state.userTeamId
      ? nextGame.awayId
      : nextGame.homeId
    : null;
  const nextOppTeam = nextOppId
    ? state.owners.find((o) => o.id === nextOppId) || null
    : state.owners.find((o) => o.id !== state.userTeamId && o.div === userTeam.div) ||
      state.owners.find((o) => o.id !== state.userTeamId) ||
      null;
  const nextOppName = nextOppTeam ? `${nextOppTeam.city} ${nextOppTeam.name}` : 'our rival';
  const isDivisionalNext = Boolean(nextOppTeam && nextOppTeam.div === userTeam.div);
  const nextSlotLabel = formatBroadcastSlotShort(nextGame?.broadcastSlot);
  const isPrimetimeNext = Boolean(
    nextGame?.broadcastSlot &&
      ['MNF', 'SNF', 'TNF', 'THANKSGIVING_NIGHT_NBC', 'BLACK_FRIDAY_PRIME', 'CHRISTMAS_NETFLIX'].includes(
        nextGame.broadcastSlot
      )
  );

  // Recent user trade/signing from leagueTransactionsLedger
  const recentUserTx = (state.leagueTransactionsLedger || []).find(
    (tx) =>
      (tx.teamId === state.userTeamId || tx.teamAbbr === userTeam.abbr) &&
      tx.seasonYear === state.seasonYear &&
      Math.abs((tx.week || 1) - (state.week || 1)) <= 1 &&
      (tx.type === 'TRADE' || tx.type === 'FA_SIGNING' || tx.type === 'CONTRACT_EXTENSION')
  );
  const recentAcquisitionText = recentUserTx
    ? truncateClean(
        `${recentUserTx.posOrRole} ${recentUserTx.personName} (${recentUserTx.type === 'TRADE' ? 'trade' : recentUserTx.type === 'CONTRACT_EXTENSION' ? 'extension' : 'signing'})`,
        85
      )
    : null;

  // --- Branch Decision (Dynamic Live Team State) ---
  let branch: SocialPostBranch;
  if (state.phase === 'Offseason') {
    branch = 'TRADE_SIGNING_BIG_MATCHUP';
  } else if (injuredStar) {
    branch = 'ACTIVE_INJURY';
  } else if (recentAcquisitionText && state.week % 2 === 1) {
    branch = 'TRADE_SIGNING_BIG_MATCHUP';
  } else if (wonLast === true || (userTeam.streak || 0) >= 2) {
    branch = isPrimetimeNext && state.week >= 10 && state.week % 3 === 0
      ? 'TRADE_SIGNING_BIG_MATCHUP'
      : 'WIN_HOT_STREAK';
  } else if (wonLast === false || (userTeam.streak || 0) <= -2) {
    branch = 'TOUGH_LOSS_SKID';
  } else {
    branch = 'TRADE_SIGNING_BIG_MATCHUP';
  }

  const ctx: SocialTemplateContext = {
    team: userTeam,
    citySlug,
    week: state.week || 1,
    seasonYear: state.seasonYear || 2026,
    record,
    stadiumName: state.stadium?.name || `${userTeam.city} Stadium`,
    hcName,
    starPlayer,
    topPerformerName: topPerformerPlayer.name,
    topPerformerHandle: makeHandle(topPerformerPlayer.name),
    topStatLine,
    injuredStar,
    injuredStarHandle: makeHandle(injuredStar?.name || starPlayer.name),
    injuryLabel: injuredStar?.injuryType || 'Lower-Body Strain',
    healthySteppingUp,
    healthySteppingUpHandle: makeHandle(healthySteppingUp.name),
    lastOppName,
    lastScoreStr,
    winStreak: Math.max(0, userTeam.streak || 0),
    lossStreak: Math.max(0, -(userTeam.streak || 0)),
    nextOppName,
    nextSlotLabel,
    isDivisionalNext,
    recentAcquisitionText,
    fanMorale: Math.round(state.fanMorale ?? 74),
    podName,
    superfanHandle,
    podHandle,
    isOffseason: state.phase === 'Offseason',
    offseasonStage: stg,
    isPlayoffs: state.phase === 'Playoffs',
  };

  // Select 3 fresh non-repeating social posts (Verified Player, Superfan, Local Podcaster)
  const cooldownIds = state.recentSocialPostTemplateIds || [];
  const usedThisWeek = new Set<string>();
  const baseSeed = hashStr(
    `soc_${state.seasonYear}_${state.phase}_${state.week}_${userTeam.id}_${branch}_${record}`
  );

  const branchPool = SOCIAL_POST_TEMPLATE_POOL[branch];
  const playerTmpl = selectSocialTemplate(branchPool.VERIFIED_PLAYER, cooldownIds, usedThisWeek, baseSeed);
  const fanTmpl = selectSocialTemplate(branchPool.SUPERFAN, cooldownIds, usedThisWeek, baseSeed + 17);
  const podTmpl = selectSocialTemplate(branchPool.LOCAL_PODCASTER, cooldownIds, usedThisWeek, baseSeed + 37);

  const playerSpeaker =
    branch === 'ACTIVE_INJURY'
      ? playerTmpl.speakerRole === 'INJURED' && injuredStar
        ? injuredStar
        : healthySteppingUp
      : topPerformerPlayer;

  const socialPosts: DashboardSocialPostItem[] = [
    {
      templateId: playerTmpl.id,
      persona: 'VERIFIED_PLAYER',
      personaBadge: 'Verified Player',
      handle: makeHandle(playerSpeaker.name),
      displayName: playerSpeaker.name,
      verified: true,
      branch,
      text: playerTmpl.render(ctx),
    },
    {
      templateId: fanTmpl.id,
      persona: 'SUPERFAN',
      personaBadge: 'Superfan Account',
      handle: superfanHandle,
      displayName: `${userTeam.city} Diehards`,
      verified: false,
      branch,
      text: fanTmpl.render(ctx),
    },
    {
      templateId: podTmpl.id,
      persona: 'LOCAL_PODCASTER',
      personaBadge: 'Local Podcaster',
      handle: podHandle,
      displayName: podName,
      verified: true,
      branch,
      text: podTmpl.render(ctx),
    },
  ];

  // --- Slot 2 & Slot 3: Synced Directly to v7.6.5 Living World News Engine ---
  const wireStories = generateLivingWorldMediaWire(state);
  const radioStories = wireStories.filter((s) => s.channel === 'SPORTS_RADIO');
  const beatStories = wireStories.filter((s) => s.channel === 'BEAT_PAPER');

  // Slot 2 (Local Radio Quote): Prioritize user-team local flagship SPORTS_RADIO story from v7.6.5 News Engine
  const userRadioStory =
    radioStories.find((s) => s.id.startsWith('lw_radio_user_local_')) ||
    radioStories.find((s) => s.isUserTeam) ||
    radioStories[(Math.max(0, (state.week || 1) - 1) + (isShockJock ? 1 : 0)) % Math.max(1, radioStories.length)] ||
    null;

  let radioQuoteText: string;
  let effectiveRadioStationLabel = radioStationLabel;
  if (userRadioStory) {
    // Strip redundant leading "On <Station Name>, " from summary since radioStationLabel already prefixes the quote
    const cleanSummary = (userRadioStory.summary || '')
      .replace(/^On\s+[^,]+,\s*/i, '')
      .trim();
    if (isShockJock) {
      radioQuoteText = truncateClean(
        `HOT MIC — ${userRadioStory.headline}. ${cleanSummary}`,
        185
      );
    } else {
      radioQuoteText = truncateClean(
        `${userRadioStory.headline} — ${cleanSummary}`,
        185
      );
    }
    if (!state.localMedia?.flagshipRadioStationName && userRadioStory.isUserTeam && userRadioStory.masthead) {
      effectiveRadioStationLabel = userRadioStory.masthead.split('·')[0].trim();
    }
  } else {
    radioQuoteText = `${userTeam.city} (${record}) headlines drive-time debate ahead of ${nextOppName} in Week ${state.week}.`;
  }

  // Slot 3 (WIRE: PRESS ROOM): Latest user Beat Desk story OR latest user transaction / star injury alert
  const userBeatStory = beatStories.find((s) => s.isUserTeam) || beatStories[0] || null;
  let wireHeadline: string;
  if (state.phase === 'Offseason') {
    wireHeadline = userBeatStory
      ? `PRESS ROOM · ${truncateClean(userBeatStory.headline, 125)}`
      : `PRESS ROOM · Offseason Stage ${stg}: ${userTeam.city} front office finalizing ${state.seasonYear} roster roadmap.`;
  } else if (recentUserTx) {
    wireHeadline = `PRESS ROOM · ${truncateClean(recentUserTx.details || `${recentUserTx.posOrRole} ${recentUserTx.personName} joins ${userTeam.city}`, 125)}`;
  } else if (injuredStar && (state.week || 1) % 2 === 0) {
    wireHeadline = `PRESS ROOM · Injury Report: ${injuredStar.pos} ${injuredStar.name} (${injuredStar.injuryType || 'Sidelined'}, ${injuredStar.injuryWeeks}w) — ${healthySteppingUp.name} takes first-team reps.`;
  } else if (userBeatStory) {
    wireHeadline = `PRESS ROOM · ${truncateClean(userBeatStory.headline, 125)}`;
  } else {
    wireHeadline = `PRESS ROOM · ${truncateClean(
      state.ticker?.[0] || `${userTeam.city} ${userTeam.name} (${record}) prep for ${nextOppName}.`,
      125
    )}`;
  }

  return {
    stageKey,
    branch,
    socialPosts,
    playerPostText: socialPosts[0].text,
    radioStationLabel: effectiveRadioStationLabel,
    radioQuoteText,
    wireHeadline,
    emittedTemplateIds: socialPosts.map((p) => p.templateId),
  };
}
