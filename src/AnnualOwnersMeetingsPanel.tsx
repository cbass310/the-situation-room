import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crown,
  Gavel,
  Handshake,
  Megaphone,
  MessageSquare,
  PlusCircle,
  Scale,
  ShieldAlert,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AnnualOwnersMeetingsState,
  LeagueState,
  OwnersMeetingCbaVariant,
  OwnersMeetingResolution,
  OwnersMeetingResolutionId,
  OwnersMeetingWhipActionId,
  RpgNpcTarget,
} from './types';
import {
  buildPlayoffBracket,
  rebuildRegularSeasonScheduleForRule,
} from './engine';
import { SceneArtBanner } from './SceneArtBanner';

// ============================================================================
// SYSTEM UPDATE 4.4: ANNUAL NFU OWNERS MEETINGS & COMMISSIONER'S LEGISLATIVE
// SUMMIT (PALM BEACH RESORT) — 24-VOTE SUPERMAJORITY & BACKROOM WHIP ENGINE
// ============================================================================

const clampInt = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

function pickSwingOwnerTeamId(state: LeagueState, preferredIndex: number): string {
  const nonUser = state.owners.filter((o) => !o.isUser);
  // Prefer NYE / Alicia Bridges or recognizable swing markets when present
  if (preferredIndex === 0) {
    const nye = nonUser.find(
      (o) =>
        o.abbr === 'NYE' ||
        /Alicia Bridges/i.test(o.ownerName) ||
        o.id.toLowerCase() === 'nye'
    );
    if (nye) return nye.id;
  }
  const swingPool = nonUser.filter(
    (o) => o.market !== 'Mega' || (o.relationship >= -15 && o.relationship <= 40)
  );
  const pool = swingPool.length > 0 ? swingPool : nonUser;
  return pool[preferredIndex % Math.max(1, pool.length)]?.id || nonUser[0]?.id || state.userTeamId;
}

export function buildInitialAnnualOwnersMeetingsState(
  state: LeagueState
): AnnualOwnersMeetingsState {
  const seasonYear = state.seasonYear || 2026;
  const resolutions: OwnersMeetingResolution[] = [
    {
      id: 'EXPAND_18_GAMES_2_BYES',
      title: '18-Game Regular Season & 2-Bye-Week Expansion',
      shortLabel: '18-Game Schedule + 2 Byes',
      category: 'SCHEDULE & TV',
      sponsorLabel: 'Competition & Broadcast Committee (Commissioner Arthur Vance)',
      summary:
        'Permanently expands the NFU regular season to 18 games with two bye weeks, lifting national TV distributions and expanding active game-day rosters from 53 to 55.',
      ratifiedEffectsBullets: [
        'Permanently expands Regular Season Schedule to 18 Games (+2 Bye Weeks) & upgrades Postseason to 16-Team Playoffs (8 Seeds/Conference)',
        'Increases Bucket 1 National TV Payout by +$22.0M/yr (+$1.22M/wk)',
        'Immediately boosts NFU Salary Cap by +$14.0M league-wide',
        'Expands Active Game-Day Roster Limit from 53 to 55 players',
      ],
      baseYesVotes: 21,
      rivalBaseYesVotes: 21,
      whippedSwingVotes: 0,
      baseNoVotes: 6,
      undecidedSwingCount: 5,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 0),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 7,
          undecidedOwners: 1,
          stanceSummary: 'Eager for +$22M TV bump & extra prime-time home gate',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 7,
          undecidedOwners: 1,
          stanceSummary: 'Strongly back shared Bucket 1 national media windfall',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 3,
          undecidedOwners: 1,
          stanceSummary: 'Wary of injury wear-and-tear despite 55-man roster bump',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 4,
          undecidedOwners: 2,
          stanceSummary: 'Holding out for debt-service concessions before locking YES',
        },
      ],
      status: state.rules?.schedule18GamesRatified ? 'PASSED' : 'ON_DOCKET',
    },
    {
      id: 'LOCAL_REVENUE_EQUALIZATION_15_PCT',
      title: 'Local Revenue Equalization Pool (15% Split)',
      shortLabel: 'Local Rev Equalization (15%)',
      category: 'EQUITY & CAPITAL',
      sponsorLabel: 'Small-Market & Competitive Parity Caucus',
      summary:
        'Redistributes 15% of unshared local revenue (luxury suites, naming rights, and local sponsors) from mega-market clubs into a shared league equalization pool distributed weekly to small- and mid-market franchises.',
      ratifiedEffectsBullets: [
        'Mega- & Large-market clubs contribute 15% of unshared local suite, sponsor & local media revenue into the League Equalization Pool',
        'Small-market clubs receive +$1.85M/wk (+$33.3M/yr) and Mid-market clubs receive +$0.85M/wk (+$15.3M/yr) in recurring revenue-sharing payouts',
        'Reflected live in Finances Profit & Loss and your Chief of Staff Weekly Financial Brief',
        'Ignites intense boardroom faction warfare between Mega-Market Moguls and Small-Market Revenue-Sharers',
      ],
      baseYesVotes: 21,
      rivalBaseYesVotes: 21,
      whippedSwingVotes: 0,
      baseNoVotes: 7,
      undecidedSwingCount: 4,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 1),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 1,
          undecidedOwners: 1,
          stanceSummary: 'Aggressively whipping a NO blockade to defend unshared suite & naming-rights wealth',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 9,
          undecidedOwners: 0,
          stanceSummary: 'Unanimous YES — pushes 15% equalization split to close the big-market cash gap',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 5,
          undecidedOwners: 2,
          stanceSummary: 'Torn between franchise commercial autonomy and long-term league parity',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 6,
          undecidedOwners: 1,
          stanceSummary: 'Strongly YES — recurring pool distributions stabilize debt covenants',
        },
      ],
      status: state.rules?.localRevenueEqualization15Pct ? 'PASSED' : 'ON_DOCKET',
    },
    {
      id: 'CBA_FLOOR_OR_LUXURY_APRON',
      title: 'Salary Floor & Soft Luxury Cap Apron Reform',
      shortLabel: 'Salary Floor / Cap Apron',
      category: 'CBA & CAP',
      sponsorLabel: 'NFU Management Council & Finance Committee',
      cbaVariant: state.rules?.softLuxuryCapApronM
        ? 'SOFT_APRON_PLUS_20M'
        : 'FLOOR_82_PCT',
      summary:
        'Reforms NFU Collective Bargaining Agreement spending floor rules. Choose whether to champion Option A (Lower Cash Floor from 89% to 82%) or Option B (+$20M Soft Luxury Tax Apron for cash-rich contenders).',
      ratifiedEffectsBullets: [
        'Option A (82% Floor): Lowers mandatory CBA Cash Floor from 89% to 82% of Cap, preserving liquid cash for rebuilding/leveraged clubs',
        'Option B (+$20M Soft Luxury Apron): Permits spending up to +$20.0M over the Salary Cap with a 100% dollar-for-dollar Luxury Tax paid from Owner Liquid Cash',
      ],
      baseYesVotes: 20,
      rivalBaseYesVotes: 20,
      whippedSwingVotes: 0,
      baseNoVotes: 7,
      undecidedSwingCount: 5,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 1),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 6,
          undecidedOwners: 1,
          stanceSummary: 'Push hard for Soft Luxury Apron flexibility',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 6,
          undecidedOwners: 1,
          stanceSummary: 'Favor 82% Cash Floor relief to safeguard cash reserves',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 3,
          undecidedOwners: 2,
          stanceSummary: 'Protect hard-cap parity unless persuaded in committee',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 5,
          undecidedOwners: 1,
          stanceSummary: 'Desperate for payroll escrow & cash floor flexibility',
        },
      ],
      status:
        (state.rules?.cbaFloorPct && state.rules.cbaFloorPct <= 0.83) ||
        (state.rules?.softLuxuryCapApronM && state.rules.softLuxuryCapApronM >= 20)
          ? 'PASSED'
          : 'ON_DOCKET',
    },
    {
      id: 'PRIVATE_EQUITY_20_PCT_CAP',
      title: 'Private Equity & Sovereign Wealth Stake Deregulation (10% → 20% Max Cap)',
      shortLabel: 'Private Equity 20% Cap',
      category: 'EQUITY & CAPITAL',
      sponsorLabel: 'Special Committee on Institutional Ownership',
      summary:
        'Doubles the permitted institutional Private Equity & Sovereign Wealth minority LP stake from 10% to 20%, unlocking an extra +$160M in debt-free liquidity for debt-heavy clubs.',
      ratifiedEffectsBullets: [
        'Doubles permitted Private Equity minority LP stake cap in Finances → Loans from 10% to 20%',
        'Unlocks an extra +$160.0M in debt-free liquidity (non-voting LP equity tranche)',
        'Relieves high-leverage balance sheets & stadium debt-bomb obligations without loan APR',
      ],
      baseYesVotes: 21,
      rivalBaseYesVotes: 21,
      whippedSwingVotes: 0,
      baseNoVotes: 6,
      undecidedSwingCount: 5,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 2),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 6,
          undecidedOwners: 1,
          stanceSummary: 'Love the $10B+ valuation liquidity & stadium co-equity',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 5,
          undecidedOwners: 2,
          stanceSummary: 'Split on outside Wall Street capital entering the league',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 3,
          undecidedOwners: 1,
          stanceSummary: 'Family dynasties prefer strict 10% institutional guardrails',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 7,
          undecidedOwners: 0,
          stanceSummary: 'Unanimous YES — urgent debt-free cash infusion',
        },
      ],
      status: state.rules?.peMaxStakePct && state.rules.peMaxStakePct >= 20 ? 'PASSED' : 'ON_DOCKET',
    },
    {
      id: 'TRADE_DEADLINE_W11_16_TEAM_PLAYOFFS',
      title: 'Trade Deadline Extension (Week 8 → Week 11) & 16-Team Expanded Playoff Bracket',
      shortLabel: 'Wk 11 Deadline & 16-Team Playoffs',
      category: 'COMPETITION',
      sponsorLabel: 'Owner Floor Initiative (Put on Ballot)',
      isOwnerProposed: true,
      summary:
        'Extends the NFU in-season Trade Deadline to Week 11 for bolder mid-season roster maneuvering and unlocks an optional 8th Wild Card Playoff Seed per conference (+$14M home playoff gate).',
      ratifiedEffectsBullets: [
        'Extends in-season NFU Trade Deadline from Week 9 to Week 11',
        'Unlocks optional 16-Team Expanded Playoff Bracket (8th Wild Card Seed per conference)',
        'Adds +$14.0M home playoff gate revenue opportunity for Wild Card hosts',
      ],
      baseYesVotes: 20,
      rivalBaseYesVotes: 20,
      whippedSwingVotes: 0,
      baseNoVotes: 7,
      undecidedSwingCount: 5,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 3),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 6,
          undecidedOwners: 1,
          stanceSummary: 'Back extra Wild Card home gate & late trade splash',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 6,
          undecidedOwners: 2,
          stanceSummary: 'Welcome expanded playoff hope for bubble contenders',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 3,
          undecidedOwners: 1,
          stanceSummary: 'Concerned 16 teams dilutes regular-season urgency',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 5,
          undecidedOwners: 1,
          stanceSummary: 'Support +$14M playoff home gate windfall',
        },
      ],
      status: state.rules?.playoffs16TeamUnlocked ? 'PASSED' : 'ON_DOCKET',
    },
    {
      id: 'STREAMING_DEREG_GLOBAL_10_GAMES',
      title: 'Out-of-Market Preseason Streaming Deregulation & 10-Game Global Series Expansion',
      shortLabel: 'GridironVault+ & 10 Global Games',
      category: 'MEDIA & GLOBAL',
      sponsorLabel: 'Owner Floor Initiative (Put on Ballot)',
      isOwnerProposed: true,
      summary:
        'Deregulates out-of-market club streaming to unlock the GridironVault+ Direct-to-Consumer tier (+$18.5M/yr) and expands the NFU International Global Series to 10 games (+$9.5M/yr distribution).',
      ratifiedEffectsBullets: [
        'Unlocks +$18.5M/yr Direct-to-Consumer GridironVault+ streaming tier in Media → TV & Streaming',
        'Adds +$9.5M/yr in International 10-Game Global Series broadcast distributions',
        'Auto-ratifies Out-of-Market Preseason Streaming Deregulation across all 32 markets',
      ],
      baseYesVotes: 20,
      rivalBaseYesVotes: 20,
      whippedSwingVotes: 0,
      baseNoVotes: 6,
      undecidedSwingCount: 6,
      whipDelta: 0,
      whipActionsUsed: [],
      swingOwnerTeamId: pickSwingOwnerTeamId(state, 4),
      factions: [
        {
          id: 'MEGA_MARKET_MOGULS',
          label: 'Mega-Market Moguls',
          totalOwners: 8,
          baseYesOwners: 7,
          undecidedOwners: 1,
          stanceSummary: 'Hungry for direct-to-consumer streaming & global rights',
        },
        {
          id: 'SMALL_MARKET_SHARERS',
          label: 'Small-Market Revenue-Sharers',
          totalOwners: 9,
          baseYesOwners: 5,
          undecidedOwners: 2,
          stanceSummary: 'Want guarantee that $9.5M Global Series payout stays shared',
        },
        {
          id: 'OLD_GUARD_TRADITIONALISTS',
          label: 'Old-Guard Traditionalists',
          totalOwners: 8,
          baseYesOwners: 3,
          undecidedOwners: 2,
          stanceSummary: 'Reluctant to surrender home dates for overseas travel',
        },
        {
          id: 'LEVERAGED_LBO_SWING',
          label: 'Leveraged LBO Swing Voters',
          totalOwners: 7,
          baseYesOwners: 5,
          undecidedOwners: 1,
          stanceSummary: 'Immediate $28M combined media boost helps debt covenants',
        },
      ],
      status: state.rules?.gridironVaultDtcUnlocked ? 'PASSED' : 'ON_DOCKET',
    },
    // v7.5.2: 10 Additional Rotating Dynasty Rules (15-Rule Persistent Carousel)
    ...(
      [
        {
          id: 'PLAYOFF_BOTH_TEAMS_OT_POSSESSION' as const,
          title: 'Guaranteed Dual-Possession Overtime Rule (Regular Season & Playoffs)',
          shortLabel: 'Dual-Possession OT',
          category: 'COMPETITION' as const,
          sponsorLabel: 'Competition Committee',
          summary:
            'Guarantees both clubs at least one offensive possession in every overtime period, ending sudden-death opening-drive walk-offs.',
          ratifiedEffectsBullets: [
            'Eliminates opening-drive sudden-death overtime finishes across all NFU games',
            'Lifts late-window TV viewership & adds +$4.0M/yr broadcast bonus',
          ],
          baseYesVotes: 22,
          baseNoVotes: 5,
          undecidedSwingCount: 4,
        },
        {
          id: 'ROOKIE_WAGE_SCALE_5TH_YEAR_CAP' as const,
          title: 'Rookie Wage Scale Modernization & 5th-Year Option Cap Relief',
          shortLabel: 'Rookie Wage Cap Relief',
          category: 'CBA & CAP' as const,
          sponsorLabel: 'NFU Management Council',
          summary:
            'Smoothes Round 1–3 rookie slot guarantees and trims 5th-year option cap spikes, giving every franchise +$6.0M in annual cap flexibility.',
          ratifiedEffectsBullets: [
            'Immediately increases NFU Salary Cap by +$6.0M across all 32 teams',
            'Lowers rookie contract dead-cap volatility for rebuilding franchises',
          ],
          baseYesVotes: 21,
          baseNoVotes: 6,
          undecidedSwingCount: 4,
        },
        {
          id: 'PRACTICE_SQUAD_20_MAN_EXPANSION' as const,
          title: '20-Man Practice Squad & 3-Elevation Gameday Rule',
          shortLabel: '20-Man Practice Squad',
          category: 'COMPETITION' as const,
          sponsorLabel: 'Player Health & Safety Committee',
          summary:
            'Expands club practice squads to 20 protected developmental players and permits 3 weekly gameday elevations to cushion mid-season injuries.',
          ratifiedEffectsBullets: [
            'Expands developmental roster protection & lowers late-season injury attrition',
            'Improves weekly locker-room stamina & coaching depth flexibility',
          ],
          baseYesVotes: 22,
          baseNoVotes: 5,
          undecidedSwingCount: 4,
        },
        {
          id: 'UNLIMITED_IR_RETURN_SLOTS' as const,
          title: 'Unlimited Injured Reserve Return Designations (4-Week Minimum)',
          shortLabel: 'Unlimited IR Returns',
          category: 'COMPETITION' as const,
          sponsorLabel: 'General Managers Advisory Panel',
          summary:
            'Removes the season cap on players returning from Injured Reserve after a 4-week recovery window, keeping star rosters intact for December.',
          ratifiedEffectsBullets: [
            'Allows unlimited players to return from IR during the regular season & playoffs',
            'Boosts late-season star availability & fan attendance elasticity',
          ],
          baseYesVotes: 21,
          baseNoVotes: 6,
          undecidedSwingCount: 4,
        },
        {
          id: 'STADIUM_G4_DEBT_FORGIVENESS_MATCH' as const,
          title: 'League G-4 Stadium Infrastructure Matching Grant (+$12M Cash)',
          shortLabel: 'G-4 Stadium Grant',
          category: 'EQUITY & CAPITAL' as const,
          sponsorLabel: 'Stadium Finance Committee',
          summary:
            'Creates a league-backed G-4 stadium infrastructure matching pool, distributing +$12.0M in non-dilutive capital directly to every club.',
          ratifiedEffectsBullets: [
            'Immediately deposits +$12.0M Liquid Cash into franchise stadium reserves',
            'Supports turf, suite, and concourse modernization without new debt',
          ],
          baseYesVotes: 22,
          baseNoVotes: 5,
          undecidedSwingCount: 4,
        },
        {
          id: 'THURSDAY_NIGHT_FLEX_WINDOW' as const,
          title: 'Primetime Thursday Night Flex Scheduling (Weeks 13–17)',
          shortLabel: 'TNF Flex Window',
          category: 'SCHEDULE & TV' as const,
          sponsorLabel: 'Broadcast Partners Committee',
          summary:
            'Allows national streaming partners to flex marquee late-season matchups into Thursday Night Football, lifting annual TV payouts by +$8.0M/yr.',
          ratifiedEffectsBullets: [
            'Increases national broadcast revenue by +$8.0M/yr (+$0.47M/wk)',
            'Expands prime-time national visibility for surging playoff contenders',
          ],
          baseYesVotes: 20,
          baseNoVotes: 7,
          undecidedSwingCount: 4,
        },
        {
          id: 'FRANCHISE_TAG_DISCOUNT_REFORM' as const,
          title: 'Franchise Tag 115% Escalator Cap & Transition Tag Relief',
          shortLabel: 'Franchise Tag Reform',
          category: 'CBA & CAP' as const,
          sponsorLabel: 'Front Office Cap Committee',
          summary:
            'Caps repeat Franchise Tag escalators at 115% instead of 120% and adds +$4.5M in annual cap relief for retaining homegrown stars.',
          ratifiedEffectsBullets: [
            'Immediately boosts Salary Cap by +$4.5M league-wide',
            'Reduces cap shock when tagging core franchise stars in Offseason Stage 2',
          ],
          baseYesVotes: 21,
          baseNoVotes: 6,
          undecidedSwingCount: 4,
        },
        {
          id: 'DYNAMIC_KICKOFF_RETURN_REVIVAL' as const,
          title: 'Dynamic Landing-Zone Kickoff & Return Revival Rule',
          shortLabel: 'Dynamic Kickoff Rule',
          category: 'COMPETITION' as const,
          sponsorLabel: 'Special Teams & Competition Panel',
          summary:
            'Establishes a dynamic landing zone on kickoffs to restore explosive special teams returns while cutting high-speed collision injuries.',
          ratifiedEffectsBullets: [
            'Increases live kickoff return excitement & fan pulse across regular season',
            'Maintains elite player safety profile on special teams snaps',
          ],
          baseYesVotes: 22,
          baseNoVotes: 5,
          undecidedSwingCount: 4,
        },
        {
          id: 'COMPENSATORY_PICK_COACH_PIPELINE' as const,
          title: 'Expanded Front-Office & Coordinator Comp Pick Pipeline',
          shortLabel: 'Staff Comp Pick Pipeline',
          category: 'COMPETITION' as const,
          sponsorLabel: 'Executive Development Committee',
          summary:
            'Rewards clubs that develop poached executives and coordinators with guaranteed compensatory draft equity and +$2.5M development stipends.',
          ratifiedEffectsBullets: [
            'Deposits +$2.5M annual coaching development stipend into club cash',
            'Strengthens compensatory draft rewards when rivals poach top staff',
          ],
          baseYesVotes: 21,
          baseNoVotes: 6,
          undecidedSwingCount: 4,
        },
        {
          id: 'GLOBAL_BROADCAST_REVENUE_FLOOR' as const,
          title: 'International Streaming Revenue Sharing Pool (+$11M/yr)',
          shortLabel: 'Global Streaming Pool',
          category: 'MEDIA & GLOBAL' as const,
          sponsorLabel: 'International Expansion Committee',
          summary:
            'Pools overseas digital subscriptions across Europe, Latin America, and Asia-Pacific into a shared +$11.0M/yr league media dividend.',
          ratifiedEffectsBullets: [
            'Increases weekly national broadcast payout by +$0.65M/wk (+$11.0M/yr)',
            'Accelerates global franchise valuation growth across all 32 markets',
          ],
          baseYesVotes: 21,
          baseNoVotes: 6,
          undecidedSwingCount: 4,
        },
      ] as const
    ).map((cfg, extraIdx) => {
      const enacted = Boolean(state.rules?.enactedLegislationIds?.includes(cfg.id));
      return {
        id: cfg.id,
        title: cfg.title,
        shortLabel: cfg.shortLabel,
        category: cfg.category,
        sponsorLabel: cfg.sponsorLabel,
        summary: cfg.summary,
        ratifiedEffectsBullets: [...cfg.ratifiedEffectsBullets],
        baseYesVotes: cfg.baseYesVotes,
        rivalBaseYesVotes: cfg.baseYesVotes,
        whippedSwingVotes: 0,
        baseNoVotes: cfg.baseNoVotes,
        undecidedSwingCount: cfg.undecidedSwingCount,
        whipDelta: 0,
        whipActionsUsed: [],
        swingOwnerTeamId: pickSwingOwnerTeamId(state, 5 + extraIdx),
        factions: [
          {
            id: 'MEGA_MARKET_MOGULS' as const,
            label: 'Mega-Market Moguls',
            totalOwners: 8,
            baseYesOwners: 6,
            undecidedOwners: 1,
            stanceSummary: 'Favor league-wide commercial & broadcast growth',
          },
          {
            id: 'SMALL_MARKET_SHARERS' as const,
            label: 'Small-Market Revenue-Sharers',
            totalOwners: 9,
            baseYesOwners: 6,
            undecidedOwners: 1,
            stanceSummary: 'Back shared financial relief and competitive parity',
          },
          {
            id: 'OLD_GUARD_TRADITIONALISTS' as const,
            label: 'Old-Guard Traditionalists',
            totalOwners: 8,
            baseYesOwners: 4,
            undecidedOwners: 1,
            stanceSummary: 'Cautious on major bylaw changes without owner lobbying',
          },
          {
            id: 'LEVERAGED_LBO_SWING' as const,
            label: 'Leveraged LBO Swing Voters',
            totalOwners: 7,
            baseYesOwners: 5,
            undecidedOwners: 1,
            stanceSummary: 'Prioritize immediate cash flow and cap predictability',
          },
        ],
        status: enacted ? ('PASSED' as const) : ('ON_DOCKET' as const),
      };
    }),
  ];

  const ratifiedRuleIds = resolutions
    .filter((r) => r.status === 'PASSED')
    .map((r) => r.id);
  const legislativeQueue = resolutions
    .filter((r) => r.status !== 'PASSED')
    .map((r) => r.id);

  return {
    seasonYear,
    venueLabel: 'Palm Beach Resort · Breakers Executive Pavilion',
    commissionerName: 'Commissioner Arthur Vance',
    boardroomCredibility: 65,
    activeDocketIds: legislativeQueue.slice(0, 3),
    legislativeQueue,
    ownerProposalAddedThisYear: false,
    resolutions,
    ratifiedRuleIds,
    historicVoteLog: [],
  };
}

export function ensureAnnualOwnersMeetingsState(
  state: LeagueState
): AnnualOwnersMeetingsState {
  const existing = state.annualOwnersMeetings;
  const fresh = buildInitialAnnualOwnersMeetingsState(state);
  if (!existing || !Array.isArray(existing.resolutions) || existing.resolutions.length === 0) {
    return fresh;
  }
  // Additive migration: upgrade legacy 5-rule saves to full 15-rule persistent carousel
  const existingById = new Map(existing.resolutions.map((r) => [r.id, r]));
  const ratifiedSet = new Set<OwnersMeetingResolutionId>([
    ...(existing.ratifiedRuleIds || []),
    ...(state.rules?.enactedLegislationIds || []),
    ...fresh.ratifiedRuleIds,
  ]);
  const mergedResolutions: OwnersMeetingResolution[] = fresh.resolutions.map((def) => {
    const prev = existingById.get(def.id);
    if (prev) {
      return ratifiedSet.has(def.id) ? { ...prev, status: 'PASSED' } : prev;
    }
    return ratifiedSet.has(def.id) ? { ...def, status: 'PASSED' } : def;
  });
  const baseQueue =
    Array.isArray(existing.legislativeQueue) && existing.legislativeQueue.length > 0
      ? existing.legislativeQueue
      : mergedResolutions.map((r) => r.id);
  const missingFromQueue = mergedResolutions
    .map((r) => r.id)
    .filter((id) => !baseQueue.includes(id) && !ratifiedSet.has(id));
  const cleanQueue = [...baseQueue, ...missingFromQueue].filter((id) => !ratifiedSet.has(id));
  const validDocket = (existing.activeDocketIds || []).filter((id) =>
    mergedResolutions.some((r) => r.id === id)
  );
  return {
    ...existing,
    resolutions: mergedResolutions,
    ratifiedRuleIds: Array.from(ratifiedSet),
    legislativeQueue: cleanQueue,
    activeDocketIds: validDocket.length > 0 ? validDocket : cleanQueue.slice(0, 3),
  };
}

export function computeResolutionLiveTally(
  res: OwnersMeetingResolution,
  state: LeagueState,
  userVotePreview: 'YES' | 'NO' = 'YES'
) {
  const totalOwners = Math.max(32, state.owners?.length || 32);
  const requiredVotes = state.rules?.supermajorityThreshold || Math.ceil(totalOwners * 0.75);

  if (res.status !== 'ON_DOCKET' && typeof res.finalYesVotes === 'number') {
    const yesVotes = res.finalYesVotes;
    const noVotes = res.finalNoVotes ?? Math.max(0, totalOwners - yesVotes);
    const rivalYesFinal = Math.max(0, yesVotes - (res.userVoteCast === 'YES' ? 1 : 0));
    return {
      totalOwners,
      requiredVotes,
      rivalYes: rivalYesFinal,
      projectedYes: yesVotes,
      projectedNo: noVotes,
      undecidedOwners: 0,
      votesShortOfPass: Math.max(0, requiredVotes - yesVotes),
      willPassOnCurrentProjection: yesVotes >= requiredVotes,
    };
  }

  // Patch 4.4.3: Strict 1-Owner-1-Vote Math — NO phantom CEO edge or undecided break jumps.
  // 31 Rival Owners = rivalBaseYesVotes + whippedSwingVotes; User's personal vote = strictly +1 YES or 0 (NO).
  const rivalBase = res.rivalBaseYesVotes ?? res.baseYesVotes;
  const whipped = res.whippedSwingVotes ?? res.whipDelta ?? 0;
  const rivalYes = clampInt(rivalBase + whipped, 0, totalOwners - 1);
  const userContribution = userVotePreview === 'YES' ? 1 : 0;
  const projectedYes = clampInt(rivalYes + userContribution, 0, totalOwners);
  const projectedNo = Math.max(0, totalOwners - projectedYes);
  const swungCount = Math.min(res.undecidedSwingCount, Math.abs(whipped));
  const undecidedOwners = Math.max(0, res.undecidedSwingCount - swungCount);

  return {
    totalOwners,
    requiredVotes,
    rivalYes,
    projectedYes,
    projectedNo,
    undecidedOwners,
    votesShortOfPass: Math.max(0, requiredVotes - projectedYes),
    willPassOnCurrentProjection: projectedYes >= requiredVotes,
  };
}

export function applyOwnersMeetingWhipAction(
  state: LeagueState,
  resolutionId: OwnersMeetingResolutionId,
  actionId: OwnersMeetingWhipActionId,
  direction: 'WHIP_YES' | 'BLOCK_NO'
): { nextState: LeagueState; message: string; ok: boolean; swingOwner?: { id: string; name: string; abbr: string } } {
  if (state.phase !== 'Offseason') {
    return {
      nextState: state,
      message: 'Voting opens at the Offseason Palm Beach Owners Summit.',
      ok: false,
    };
  }
  const summit = ensureAnnualOwnersMeetingsState(state);
  const targetRes = summit.resolutions.find((r) => r.id === resolutionId);
  if (!targetRes || targetRes.status !== 'ON_DOCKET') {
    return {
      nextState: state,
      message: 'This resolution has already been decided on the roll-call floor.',
      ok: false,
    };
  }
  if (targetRes.whipActionsUsed.includes(actionId)) {
    return {
      nextState: state,
      message: 'You already executed that backroom lobbying play on this resolution.',
      ok: false,
    };
  }

  const sign = direction === 'WHIP_YES' ? 1 : -1;
  const dirLabel = direction === 'WHIP_YES' ? 'YES' : 'NO Blockade';
  let deltaVotes = 0;
  let cashCostM = 0;
  let credCost = 0;
  let summaryMsg = '';

  const swingOwnerObj =
    state.owners.find((o) => o.id === targetRes.swingOwnerTeamId) ||
    state.owners.find((o) => !o.isUser);

  if (actionId === 'TRADE_IOU') {
    deltaVotes = 2 * sign;
    summaryMsg = `🤝 Traded a Future Boardroom Vote IOU with Swing Owners (${deltaVotes > 0 ? '+2 YES' : '+2 NO Blockade'} votes on "${targetRes.shortLabel}", $0 Cash).`;
  } else if (actionId === 'YACHT_DINNER') {
    cashCostM = 1.5;
    deltaVotes = 3 * sign;
    summaryMsg = `🍾 Hosted Private Palm Beach Yacht & Resort Dinner for the Undecided Bloc (${deltaVotes > 0 ? '+3 YES' : '+3 NO Blockade'} votes on "${targetRes.shortLabel}", -$1.5M Liquid Cash).`;
  } else if (actionId === 'COMMISSIONER_ENDORSEMENT') {
    credCost = 15;
    if (summit.boardroomCredibility < credCost) {
      return {
        nextState: state,
        message: `Need 15 Boardroom Credibility to lobby ${summit.commissionerName} (Current: ${summit.boardroomCredibility}).`,
        ok: false,
      };
    }
    deltaVotes = 2 * sign;
    summaryMsg = `🎙️ Lobbied ${summit.commissionerName} for Competition Committee floor endorsement (${deltaVotes > 0 ? '+2 YES' : '+2 NO Blockade'} votes on "${targetRes.shortLabel}", -15 Credibility).`;
  } else if (actionId === 'SWING_OWNER_RPG') {
    deltaVotes = 2 * sign;
    summaryMsg = `💬 Met Swing Owner ${swingOwnerObj?.ownerName || 'Rival Owner'} (${swingOwnerObj?.abbr || 'NFU'}) face-to-face at Palm Beach Resort — flipped their swing faction toward ${dirLabel} (+2 votes)!`;
  }

  const nextResolutions = summit.resolutions.map((r) =>
    r.id === resolutionId
      ? {
          ...r,
          whipDelta: (r.whipDelta || 0) + deltaVotes,
          whippedSwingVotes: (r.whippedSwingVotes ?? r.whipDelta ?? 0) + deltaVotes,
          whipActionsUsed: [...r.whipActionsUsed, actionId],
        }
      : r
  );

  const nextPromises =
    actionId === 'TRADE_IOU' && swingOwnerObj
      ? [
          {
            id: `iou_summit_${state.seasonYear}_${resolutionId}_${Date.now()}`,
            createdWeek: state.week,
            seasonYear: state.seasonYear,
            dueWeek: Math.min(18, state.week + 4),
            targetId: swingOwnerObj.id,
            targetName: swingOwnerObj.ownerName,
            targetRole: `${swingOwnerObj.city} ${swingOwnerObj.name} Owner`,
            entityType: 'RIVAL_OWNER' as const,
            category: 'BOARDROOM_VOTE_IOU' as const,
            promiseText: `Palm Beach Owners Meetings Vote IOU on "${targetRes.shortLabel}" (${dirLabel})`,
            keptRewardSummary: '+12 Boardroom Alliance & Future Committee Backing',
            brokenPenaltySummary: '-18 Owner Relationship & Boardroom Grudge',
            status: 'ACTIVE_PROMISE' as const,
          },
          ...(state.ownerPromisesLedger || []),
        ]
      : state.ownerPromisesLedger || [];

  const nextState: LeagueState = {
    ...state,
    liquidCash: Number((state.liquidCash - cashCostM).toFixed(2)),
    ownerPromisesLedger: nextPromises,
    annualOwnersMeetings: {
      ...summit,
      boardroomCredibility: Math.max(0, summit.boardroomCredibility - credCost),
      resolutions: nextResolutions,
    },
  };

  return {
    nextState,
    message: summaryMsg,
    ok: true,
    swingOwner: swingOwnerObj
      ? { id: swingOwnerObj.id, name: swingOwnerObj.ownerName, abbr: swingOwnerObj.abbr }
      : undefined,
  };
}

export function addOwnerProposalToDocket(
  state: LeagueState,
  resolutionId: OwnersMeetingResolutionId
): { nextState: LeagueState; message: string } {
  const summit = ensureAnnualOwnersMeetingsState(state);
  if (summit.activeDocketIds.includes(resolutionId)) {
    return { nextState: state, message: 'That resolution is already active on the Owners Meetings docket.' };
  }
  const targetRes = summit.resolutions.find((r) => r.id === resolutionId);
  if (!targetRes) {
    return { nextState: state, message: 'Resolution not found.' };
  }

  let nextPromises = state.ownerPromisesLedger || [];
  let nextOwners = state.owners;
  if (resolutionId === 'LOCAL_REVENUE_EQUALIZATION_15_PCT') {
    const megaRival =
      state.owners.find((o) => !o.isUser && o.market === 'Mega') ||
      state.owners.find((o) => !o.isUser);
    nextOwners = state.owners.map((o) =>
      !o.isUser && o.market === 'Mega'
        ? { ...o, relationship: clampInt(o.relationship - 6, -100, 100) }
        : !o.isUser && o.market === 'Small'
        ? { ...o, relationship: clampInt(o.relationship + 5, -100, 100) }
        : o
    );
    if (megaRival) {
      const sponsorLedgerId = `sponsor_eq15_${state.seasonYear}_${megaRival.id}`;
      nextPromises = [
        {
          id: sponsorLedgerId,
          createdWeek: state.week,
          seasonYear: state.seasonYear,
          dueWeek: Math.min(18, Math.max(4, state.week + 6)),
          targetId: megaRival.id,
          targetName: megaRival.ownerName,
          targetRole: `${megaRival.city} ${megaRival.name} Owner (Mega-Market Bloc)`,
          entityType: 'RIVAL_OWNER' as const,
          category: 'BOARDROOM_VOTE_IOU' as const,
          promiseText: `Sponsored 15% Local Revenue Equalization Pool on the Palm Beach floor`,
          keptRewardSummary: 'Small-Market coalition locks in backing',
          brokenPenaltySummary: '-6 Mega-Market Mogul trust & coalition pushback',
          status: 'BROKEN_GRUDGE' as const,
        },
        ...nextPromises.filter((p) => p.id !== sponsorLedgerId),
      ];
    }
  }

  const nextState: LeagueState = {
    ...state,
    owners: nextOwners,
    ownerPromisesLedger: nextPromises,
    annualOwnersMeetings: {
      ...summit,
      activeDocketIds: [...summit.activeDocketIds, resolutionId],
      ownerProposalAddedThisYear: true,
      resolutions: summit.resolutions.map((r) =>
        r.id === resolutionId
          ? { ...r, isOwnerProposed: true, sponsorLabel: `Your Franchise Owner Proposal (${state.owners.find((o) => o.isUser)?.abbr || 'OWNER'})` }
          : r
      ),
    },
  };

  return {
    nextState,
    message: `📜 Placed "${targetRes.title}" onto the Official Palm Beach Owners Meetings Ballot!`,
  };
}

export function selectCbaResolutionVariant(
  state: LeagueState,
  variant: OwnersMeetingCbaVariant
): LeagueState {
  const summit = ensureAnnualOwnersMeetingsState(state);
  return {
    ...state,
    annualOwnersMeetings: {
      ...summit,
      resolutions: summit.resolutions.map((r) =>
        r.id === 'CBA_FLOOR_OR_LUXURY_APRON' && r.status === 'ON_DOCKET'
          ? { ...r, cbaVariant: variant }
          : r
      ),
    },
  };
}

/**
 * PATCH 4.4.3: Directly wires ratified Owners Meeting resolutions (>= 24/32 YES) into live LeagueState
 * so schedule length, 2-bye 20-week calendar, 55-man roster cap, +$14M cap, +$22M TV / +$5.5M advance,
 * 82% CBA floor / +$20M Soft Apron, 20% PE cap, 16-Team Playoffs, and GridironVault+ take immediate effect.
 */
export function applyRatifiedOwnersResolution(
  state: LeagueState,
  resolutionId: OwnersMeetingResolutionId,
  cbaVariantOverride?: OwnersMeetingCbaVariant,
  finalYes: number = 24,
  finalNo: number = 8
): { nextState: LeagueState; effectSummary: string } {
  let nextSalaryCap = state.salaryCap;
  let nextSalaryFloor = state.salaryFloor;
  let nextSeasonLength = state.seasonLength;
  let nextSchedule = state.schedule;
  let nextLiquidCash = state.liquidCash;
  let nextPlayoffs = state.playoffs;
  let nextRules = { ...state.rules };
  let nextProposals = [...(state.proposals || [])];
  let effectSummary = `PASSED ${finalYes}-${finalNo}! League bylaws updated immediately.`;

  if (resolutionId === 'EXPAND_18_GAMES_2_BYES') {
    const alreadyRatified = Boolean(state.rules?.schedule18GamesRatified);
    const rebuiltFor18 = rebuildRegularSeasonScheduleForRule(state, 18, 20);
    nextSeasonLength = rebuiltFor18.seasonLength;
    nextSchedule = rebuiltFor18.schedule;
    if (!alreadyRatified) {
      nextSalaryCap = Number((state.salaryCap + 14.0).toFixed(1));
      nextLiquidCash = Number((state.liquidCash + 5.5).toFixed(2));
    }
    const floorPct = nextRules.cbaFloorPct || 0.89;
    nextSalaryFloor = Number((nextSalaryCap * floorPct).toFixed(1));
    nextRules = {
      ...nextRules,
      schedule18GamesRatified: true,
      regularSeasonGames: 18,
      totalRegularSeasonWeeks: 20,
      byeWeeksPerTeam: 2,
      activeRosterLimit: 55,
      playoffs16TeamUnlocked: true,
      playoffTeamsCount: 16,
      broadcastBonusPerWeek: alreadyRatified
        ? nextRules.broadcastBonusPerWeek || 1.22
        : Number(((nextRules.broadcastBonusPerWeek || 0) + 1.22).toFixed(2)),
      bucket1TvBoostAnnualM: alreadyRatified
        ? nextRules.bucket1TvBoostAnnualM || 22.0
        : Number(((nextRules.bucket1TvBoostAnnualM || 0) + 22.0).toFixed(1)),
    };
    if (nextPlayoffs && nextPlayoffs.round === 1 && nextPlayoffs.games.every((g) => !g.played)) {
      nextPlayoffs = buildPlayoffBracket(state.owners, state.userTeamId, true);
    }
    nextProposals = nextProposals.map((p) =>
      p.type === 'expand_18' ? { ...p, status: 'PASSED', finalYes } : p
    );
    effectSummary = `PASSED ${finalYes}-${finalNo}! 18-Game / 20-Week Slate (+2 Byes) & 16-Team Playoffs (8 Seeds/Conf) LIVE: Schedule expanded to 20 weeks, Active Roster 53 → 55, Salary Cap +$14.0M to $${nextSalaryCap.toFixed(1)}M, Bucket 1 TV +$22.0M/yr (+$1.22M/wk), and +$5.5M Q1 TV Advance deposited!`;
  } else if (resolutionId === 'LOCAL_REVENUE_EQUALIZATION_15_PCT') {
    nextRules = {
      ...nextRules,
      localRevenueEqualization15Pct: true,
      suiteRevShareTax: true,
    };
    effectSummary = `PASSED ${finalYes}-${finalNo}! Local Revenue Equalization Pool (15% Split) is now LIVE — 15% of big-market unshared local suite, sponsor & local media revenue redistributes weekly to small- and mid-market clubs across Finances P&L and Financial Briefs!`;
  } else if (resolutionId === 'CBA_FLOOR_OR_LUXURY_APRON') {
    const variant = cbaVariantOverride || 'FLOOR_82_PCT';
    if (variant === 'FLOOR_82_PCT') {
      nextRules = {
        ...nextRules,
        cbaFloorPct: 0.82,
      };
      nextSalaryFloor = Number((nextSalaryCap * 0.82).toFixed(1));
      effectSummary = `PASSED ${finalYes}-${finalNo}! NFU Spending Floor lowered 89% → 82% ($${nextSalaryFloor.toFixed(1)}M floor), immediately saving liquid escrow across Finances & Cap Floor compliance!`;
    } else {
      nextRules = {
        ...nextRules,
        luxuryTaxApron: true,
        softLuxuryCapApronM: 20,
      };
      effectSummary = `PASSED ${finalYes}-${finalNo}! Contender Soft Luxury Cap Apron (+$20.0M over Salary Cap) is now LIVE across Finances, Free Agency & Re-Signing (100% dollar-for-dollar Luxury Tax from Owner Liquid Cash)!`;
    }
  } else if (resolutionId === 'PRIVATE_EQUITY_20_PCT_CAP') {
    nextRules = {
      ...nextRules,
      peMaxStakePct: 20,
    };
    effectSummary = `PASSED ${finalYes}-${finalNo}! Private Equity & Sovereign Wealth LP stake cap doubled from 10% → 20%! Unlocked extra +$160.0M debt-free tranche in Finances → Loans!`;
  } else if (resolutionId === 'TRADE_DEADLINE_W11_16_TEAM_PLAYOFFS') {
    nextRules = {
      ...nextRules,
      tradeDeadlineWeek: 11,
      playoffs16TeamUnlocked: true,
      playoffTeamsCount: 16,
    };
    if (nextPlayoffs && nextPlayoffs.round === 1 && nextPlayoffs.games.every((g) => !g.played)) {
      nextPlayoffs = buildPlayoffBracket(state.owners, state.userTeamId, true);
    }
    effectSummary = `PASSED ${finalYes}-${finalNo}! Trade Deadline extended to Week 11 & 16-Team Expanded Playoff Bracket (8 Seeds/Conference: #1v#8, #2v#7, #3v#6, #4v#5) is now LIVE!`;
  } else if (resolutionId === 'STREAMING_DEREG_GLOBAL_10_GAMES') {
    const alreadyUnlocked = Boolean(state.rules?.gridironVaultDtcUnlocked);
    nextRules = {
      ...nextRules,
      streamingDeregulated: true,
      gridironVaultDtcUnlocked: true,
      globalSeries10GameUnlocked: true,
      broadcastBonusPerWeek: alreadyUnlocked
        ? nextRules.broadcastBonusPerWeek || 0.56
        : Number(((nextRules.broadcastBonusPerWeek || 0) + 0.56).toFixed(2)),
      bucket1TvBoostAnnualM: alreadyUnlocked
        ? nextRules.bucket1TvBoostAnnualM || 9.5
        : Number(((nextRules.bucket1TvBoostAnnualM || 0) + 9.5).toFixed(1)),
    };
    nextProposals = nextProposals.map((p) =>
      p.type === 'preseason_dereg' ? { ...p, status: 'PASSED', finalYes } : p
    );
    effectSummary = `PASSED ${finalYes}-${finalNo}! GridironVault+ DTC Streaming (+$18.5M/yr) unlocked in Media → TV & Streaming and 10-Game Global Series (+$9.5M/yr distribution) is now LIVE!`;
  } else if (resolutionId === 'PLAYOFF_BOTH_TEAMS_OT_POSSESSION') {
    nextRules = {
      ...nextRules,
      broadcastBonusPerWeek: Number(((nextRules.broadcastBonusPerWeek || 0) + 0.24).toFixed(2)),
    };
    effectSummary = `PASSED ${finalYes}-${finalNo}! Guaranteed Dual-Possession Overtime Rule is now permanent league law (+$4.0M/yr TV value).`;
  } else if (resolutionId === 'ROOKIE_WAGE_SCALE_5TH_YEAR_CAP') {
    nextSalaryCap = Number((state.salaryCap + 6.0).toFixed(1));
    nextSalaryFloor = Number((nextSalaryCap * (nextRules.cbaFloorPct || 0.89)).toFixed(1));
    effectSummary = `PASSED ${finalYes}-${finalNo}! Rookie Wage Scale modernized — Salary Cap increased +$6.0M to $${nextSalaryCap.toFixed(1)}M!`;
  } else if (resolutionId === 'PRACTICE_SQUAD_20_MAN_EXPANSION') {
    effectSummary = `PASSED ${finalYes}-${finalNo}! 20-Man Practice Squad & 3-Elevation Gameday Rule enacted permanently.`;
  } else if (resolutionId === 'UNLIMITED_IR_RETURN_SLOTS') {
    effectSummary = `PASSED ${finalYes}-${finalNo}! Unlimited Injured Reserve Return Designations enacted permanently.`;
  } else if (resolutionId === 'STADIUM_G4_DEBT_FORGIVENESS_MATCH') {
    nextLiquidCash = Number((state.liquidCash + 12.0).toFixed(2));
    effectSummary = `PASSED ${finalYes}-${finalNo}! League G-4 Stadium Infrastructure Grant enacted (+$12.0M Liquid Cash deposited)!`;
  } else if (resolutionId === 'THURSDAY_NIGHT_FLEX_WINDOW') {
    nextRules = {
      ...nextRules,
      broadcastBonusPerWeek: Number(((nextRules.broadcastBonusPerWeek || 0) + 0.47).toFixed(2)),
      bucket1TvBoostAnnualM: Number(((nextRules.bucket1TvBoostAnnualM || 0) + 8.0).toFixed(1)),
    };
    effectSummary = `PASSED ${finalYes}-${finalNo}! Primetime Thursday Night Flex Window enacted (+$8.0M/yr National TV payout)!`;
  } else if (resolutionId === 'FRANCHISE_TAG_DISCOUNT_REFORM') {
    nextSalaryCap = Number((state.salaryCap + 4.5).toFixed(1));
    nextSalaryFloor = Number((nextSalaryCap * (nextRules.cbaFloorPct || 0.89)).toFixed(1));
    effectSummary = `PASSED ${finalYes}-${finalNo}! Franchise Tag 115% Escalator Cap enacted (+$4.5M Salary Cap to $${nextSalaryCap.toFixed(1)}M)!`;
  } else if (resolutionId === 'DYNAMIC_KICKOFF_RETURN_REVIVAL') {
    effectSummary = `PASSED ${finalYes}-${finalNo}! Dynamic Landing-Zone Kickoff Rule enacted permanently across the NFU.`;
  } else if (resolutionId === 'COMPENSATORY_PICK_COACH_PIPELINE') {
    nextLiquidCash = Number((state.liquidCash + 2.5).toFixed(2));
    effectSummary = `PASSED ${finalYes}-${finalNo}! Expanded Front-Office & Coordinator Comp Pick Pipeline enacted (+$2.5M development stipend deposited)!`;
  } else if (resolutionId === 'GLOBAL_BROADCAST_REVENUE_FLOOR') {
    nextRules = {
      ...nextRules,
      broadcastBonusPerWeek: Number(((nextRules.broadcastBonusPerWeek || 0) + 0.65).toFixed(2)),
      bucket1TvBoostAnnualM: Number(((nextRules.bucket1TvBoostAnnualM || 0) + 11.0).toFixed(1)),
    };
    effectSummary = `PASSED ${finalYes}-${finalNo}! International Streaming Revenue Sharing Pool enacted (+$11.0M/yr National TV payout)!`;
  }

  nextRules = {
    ...nextRules,
    enactedLegislationIds: Array.from(
      new Set([...(nextRules.enactedLegislationIds || []), resolutionId])
    ),
  };

  return {
    nextState: {
      ...state,
      salaryCap: nextSalaryCap,
      salaryFloor: nextSalaryFloor,
      seasonLength: nextSeasonLength,
      schedule: nextSchedule,
      liquidCash: nextLiquidCash,
      playoffs: nextPlayoffs,
      rules: nextRules,
      proposals: nextProposals,
    },
    effectSummary,
  };
}

export function callOwnersMeetingRollCallVote(
  state: LeagueState,
  resolutionId: OwnersMeetingResolutionId,
  userVote: 'YES' | 'NO'
): { nextState: LeagueState; passed: boolean; yesVotes: number; noVotes: number; headline: string } {
  const totalOwners = Math.max(32, state.owners?.length || 32);
  if (state.phase !== 'Offseason') {
    return {
      nextState: state,
      passed: false,
      yesVotes: 0,
      noVotes: totalOwners,
      headline: 'Voting opens at the Offseason Palm Beach Owners Summit.',
    };
  }
  const summit = ensureAnnualOwnersMeetingsState(state);
  const targetRes = summit.resolutions.find((r) => r.id === resolutionId);
  const requiredVotes = state.rules?.supermajorityThreshold || Math.ceil(totalOwners * 0.75);

  if (!targetRes || targetRes.status !== 'ON_DOCKET') {
    return {
      nextState: state,
      passed: targetRes?.status === 'PASSED',
      yesVotes: targetRes?.finalYesVotes || 0,
      noVotes: targetRes?.finalNoVotes || totalOwners,
      headline: 'Roll-call vote already recorded.',
    };
  }

  // Patch 4.4.3: Strict 1-Owner-1-Vote final roll call (exact match with live projected tally)
  const finalTally = computeResolutionLiveTally(targetRes, state, userVote);
  const finalYes = finalTally.projectedYes;
  const finalNo = finalTally.projectedNo;
  const passed = finalYes >= requiredVotes;

  let workingState = state;
  let effectSummary = `DEFEATED ${finalYes}-${finalNo} — Fell ${Math.max(1, requiredVotes - finalYes)} Vote(s) Short of ${requiredVotes}-Vote Supermajority. League bylaws unchanged.`;

  if (passed) {
    const applied = applyRatifiedOwnersResolution(
      state,
      resolutionId,
      targetRes.cbaVariant,
      finalYes,
      finalNo
    );
    workingState = applied.nextState;
    effectSummary = applied.effectSummary;
  }

  const headline = passed
    ? `PASSED ${finalYes}-${finalNo}: ${targetRes.title}`
    : `DEFEATED ${finalYes}-${finalNo} (Needed ${requiredVotes}): ${targetRes.title}`;

  const nextResolutions = summit.resolutions.map((r) =>
    r.id === resolutionId
      ? {
          ...r,
          status: passed ? ('PASSED' as const) : ('DEFEATED' as const),
          finalYesVotes: finalYes,
          finalNoVotes: finalNo,
          userVoteCast: userVote,
          outcomeSummary: effectSummary,
        }
      : r
  );

  const nextRatifiedIds = passed
    ? Array.from(new Set([...summit.ratifiedRuleIds, resolutionId]))
    : summit.ratifiedRuleIds;

  // v7.5.2 Carousel Queue Mutation:
  // - Passed (>=24/32): permanently remove from legislativeQueue
  // - Defeated (<24/32): rotate cleanly to the BACK of legislativeQueue for future offseasons
  const currentQueue =
    Array.isArray(summit.legislativeQueue) && summit.legislativeQueue.length > 0
      ? summit.legislativeQueue
      : summit.resolutions.filter((r) => !nextRatifiedIds.includes(r.id)).map((r) => r.id);
  const queueWithoutThis = currentQueue.filter(
    (id) => id !== resolutionId && !nextRatifiedIds.includes(id)
  );
  const nextLegislativeQueue: OwnersMeetingResolutionId[] = passed
    ? queueWithoutThis
    : [...queueWithoutThis, resolutionId];

  const userTeam = workingState.owners.find((o) => o.isUser);
  const tickerHeadline = `⚖️ PALM BEACH OWNERS MEETINGS ROLL CALL — ${headline} (${userTeam?.abbr || 'OWNER'} voted ${userVote})`;

  // v7.5.4: Boardroom Faction Warfare & Promise/Grudge Fallout on Local Revenue Equalization (15% Split)
  let ownersAfterVote = workingState.owners;
  let promisesAfterVote = workingState.ownerPromisesLedger || [];
  let factionFalloutNote = '';
  if (resolutionId === 'LOCAL_REVENUE_EQUALIZATION_15_PCT') {
    const opposingMarket = userVote === 'YES' ? 'Mega' : 'Small';
    const alliedMarket = userVote === 'YES' ? 'Small' : 'Mega';
    ownersAfterVote = workingState.owners.map((o) => {
      if (o.isUser) return o;
      if (o.market === opposingMarket) {
        return { ...o, relationship: clampInt(o.relationship - 10, -100, 100) };
      }
      if (o.market === alliedMarket) {
        return { ...o, relationship: clampInt(o.relationship + 8, -100, 100) };
      }
      return o;
    });
    const opposingRival =
      ownersAfterVote.find((o) => !o.isUser && o.market === opposingMarket) ||
      ownersAfterVote.find((o) => !o.isUser);
    const alliedRival =
      ownersAfterVote.find((o) => !o.isUser && o.market === alliedMarket) ||
      ownersAfterVote.find((o) => !o.isUser && o.id !== opposingRival?.id);
    if (opposingRival) {
      const grudgeId = `grudge_eq15_${workingState.seasonYear}_${opposingRival.id}`;
      const grudgeEntry = {
        id: grudgeId,
        createdWeek: workingState.week,
        seasonYear: workingState.seasonYear,
        dueWeek: Math.min(18, Math.max(4, workingState.week + 8)),
        targetId: opposingRival.id,
        targetName: opposingRival.ownerName,
        targetRole: `${opposingRival.city} ${opposingRival.name} Owner (${
          opposingMarket === 'Mega' ? 'Mega-Market Mogul' : 'Small-Market Sharer'
        })`,
        entityType: 'RIVAL_OWNER' as const,
        category: 'BOARDROOM_VOTE_IOU' as const,
        promiseText:
          userVote === 'YES'
            ? `Backed the 15% Local Revenue Equalization Pool against ${opposingRival.city}'s Mega-Market blockade`
            : `Blocked the 15% Local Revenue Equalization Pool against ${opposingRival.city}'s Small-Market coalition`,
        keptRewardSummary: 'Boardroom détente restores trade leverage',
        brokenPenaltySummary: '-10 Rival Owner Trust & Trade Friction with opposing bloc',
        status: 'BROKEN_GRUDGE' as const,
      };
      promisesAfterVote = [
        grudgeEntry,
        ...promisesAfterVote.filter((p) => p.id !== grudgeId),
      ];
      factionFalloutNote =
        userVote === 'YES'
          ? `\n\nFaction Fallout: Mega-Market Moguls led by ${opposingRival.ownerName} (${opposingRival.abbr}) logged a Boardroom Grudge (-10 rel across Mega markets), while Small-Market clubs led by ${alliedRival?.ownerName || 'coalition allies'} rallied behind your franchise (+8 rel).`
          : `\n\nFaction Fallout: Small-Market Sharers led by ${opposingRival.ownerName} (${opposingRival.abbr}) logged a Boardroom Grudge (-10 rel across Small markets), while Mega-Market Moguls led by ${alliedRival?.ownerName || 'big-market allies'} rewarded your blockade (+8 rel).`;
    }
  }

  const voteInboxEntry = {
    id: `mail_owners_summit_result_${workingState.seasonYear}_${resolutionId}`,
    week: workingState.week,
    sender: summit.commissionerName,
    role: 'NFU Commissioner · Palm Beach Owners Meetings',
    category: 'Boardroom' as const,
    stageLabel:
      workingState.phase === 'Offseason'
        ? `Offseason Stage ${clampInt(workingState.week, 1, 6)}/6 · Owners Meetings`
        : `${workingState.phase} Week ${workingState.week}`,
    subject: `Official 32-Owner Roll Call Result: ${headline}`,
    body: `Owner,\n\nThe official 32-owner roll-call vote on "${targetRes.title}" has concluded at ${summit.venueLabel}.\n\nFinal Tally: ${finalYes} YES – ${finalNo} NO (Supermajority Required: ${requiredVotes}/32). Your Vote: ${userVote} (1 vote).\n\n${effectSummary}${factionFalloutNote}`,
    read: true,
    resolved: true,
    chosenLabel: `Voted ${userVote} (${passed ? `PASSED ${finalYes}-${finalNo}` : `DEFEATED ${finalYes}-${finalNo}`})`,
    choices: null,
  };

  const normNewKey = `${voteInboxEntry.subject.trim().toLowerCase()}__${(voteInboxEntry.stageLabel || String(voteInboxEntry.week)).trim().toLowerCase()}`;
  const dedupedExistingInbox = (workingState.inbox || []).filter((m) => {
    if (m.id === voteInboxEntry.id) return false;
    const mKey = `${(m.subject || '').trim().toLowerCase()}__${(m.stageLabel || String(m.week)).trim().toLowerCase()}`;
    return mKey !== normNewKey;
  });

  const nextState: LeagueState = {
    ...workingState,
    owners: ownersAfterVote,
    ownerPromisesLedger: promisesAfterVote,
    ticker: [tickerHeadline, ...(workingState.ticker || [])].slice(0, 30),
    inbox: [voteInboxEntry, ...dedupedExistingInbox],
    annualOwnersMeetings: {
      ...summit,
      boardroomCredibility: clampInt(
        summit.boardroomCredibility + ((passed && userVote === 'YES') || (!passed && userVote === 'NO') ? 8 : -4),
        0,
        100
      ),
      resolutions: nextResolutions,
      ratifiedRuleIds: nextRatifiedIds,
      legislativeQueue: nextLegislativeQueue,
      historicVoteLog: [
        {
          seasonYear: workingState.seasonYear,
          resolutionId,
          resolutionTitle: targetRes.title,
          passed,
          yesVotes: finalYes,
          noVotes: finalNo,
          userVote,
          effectSummary,
        },
        ...(summit.historicVoteLog || []),
      ],
    },
  };

  return { nextState, passed, yesVotes: finalYes, noVotes: finalNo, headline };
}

/**
 * PATCH 6.5.8: Builds a fresh, un-concluded Annual NFU Owners Meetings docket when entering
 * a brand-new Offseason year so prior-season defeated/passed tallies never pre-conclude the summit.
 */
export function resetAnnualOwnersMeetingsForNewOffseason(
  state: LeagueState,
  nextSeasonYear: number
): AnnualOwnersMeetingsState {
  const prev = state.annualOwnersMeetings;
  const freshBase = buildInitialAnnualOwnersMeetingsState({
    ...state,
    seasonYear: nextSeasonYear,
  });
  const combinedRatified = new Set<OwnersMeetingResolutionId>([
    ...(prev?.ratifiedRuleIds || []),
    ...(state.rules?.enactedLegislationIds || []),
    ...freshBase.ratifiedRuleIds,
  ]);

  // Preserve the rotated legislative queue from prior season (defeated rules already moved to back, passed rules removed)
  const prevQueue =
    Array.isArray(prev?.legislativeQueue) && prev.legislativeQueue.length > 0
      ? prev.legislativeQueue
      : freshBase.legislativeQueue || freshBase.resolutions.map((r) => r.id);
  const missingNewRules = freshBase.resolutions
    .map((r) => r.id)
    .filter((id) => !prevQueue.includes(id) && !combinedRatified.has(id));
  const nextQueue = [...prevQueue, ...missingNewRules].filter(
    (id) => !combinedRatified.has(id)
  );
  const nextActiveDocketIds = nextQueue.slice(0, 3);

  const resetResolutions: OwnersMeetingResolution[] = freshBase.resolutions.map((r) => ({
    ...r,
    status: combinedRatified.has(r.id) ? 'PASSED' : 'ON_DOCKET',
  }));

  return {
    ...freshBase,
    seasonYear: nextSeasonYear,
    boardroomCredibility: prev?.boardroomCredibility ?? freshBase.boardroomCredibility,
    activeDocketIds: nextActiveDocketIds,
    legislativeQueue: nextQueue,
    ownerProposalAddedThisYear: false,
    resolutions: resetResolutions,
    ratifiedRuleIds: Array.from(combinedRatified),
    historicVoteLog: prev?.historicVoteLog || [],
  };
}

// ============================================================================
// REACT COMPONENT: ANNUAL NFU OWNERS MEETINGS & COMMISSIONER'S SUMMIT PANEL
// ============================================================================

interface AnnualOwnersMeetingsSummitPanelProps {
  state: LeagueState;
  contextMode?: 'BOARDROOM' | 'OFFSEASON_STAGE';
  currentOffseasonStage?: number;
  onNavigateHistory?: () => void;
  onWhipResolution: (
    resolutionId: OwnersMeetingResolutionId,
    actionId: OwnersMeetingWhipActionId,
    direction: 'WHIP_YES' | 'BLOCK_NO'
  ) => void;
  onCallRollCallVote: (
    resolutionId: OwnersMeetingResolutionId,
    userVote: 'YES' | 'NO'
  ) => void;
  onAddOwnerProposal: (resolutionId: OwnersMeetingResolutionId) => void;
  onSelectCbaVariant: (variant: OwnersMeetingCbaVariant) => void;
  onOpenSwingOwnerRpg: (target: RpgNpcTarget, resolutionId: OwnersMeetingResolutionId, direction: 'WHIP_YES' | 'BLOCK_NO') => void;
  onOpenFullBoardroom?: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const AnnualOwnersMeetingsSummitPanel: React.FC<AnnualOwnersMeetingsSummitPanelProps> = ({
  state,
  contextMode = 'BOARDROOM',
  currentOffseasonStage,
  onNavigateHistory,
  onWhipResolution,
  onCallRollCallVote,
  onAddOwnerProposal,
  onSelectCbaVariant,
  onOpenSwingOwnerRpg,
  onOpenFullBoardroom,
  onOpenRpgModal,
}) => {
  const summit = ensureAnnualOwnersMeetingsState(state);
  const [whipDirectionByRes, setWhipDirectionByRes] = useState<
    Record<string, 'WHIP_YES' | 'BLOCK_NO'>
  >({});
  const [ownerVotePreviewByRes, setOwnerVotePreviewByRes] = useState<
    Record<string, 'YES' | 'NO'>
  >({});
  const [manualExpandedOverride, setManualExpandedOverride] = useState<boolean | null>(null);

  const activeDocketResolutions = summit.activeDocketIds
    .map((id) => summit.resolutions.find((r) => r.id === id))
    .filter((r): r is OwnersMeetingResolution => Boolean(r));

  const passedCount = activeDocketResolutions.filter((r) => r.status === 'PASSED').length;
  const rejectedCount = activeDocketResolutions.filter((r) => r.status === 'DEFEATED').length;
  const allDocketResolutionsVoted =
    activeDocketResolutions.length > 0 &&
    activeDocketResolutions.every((r) => r.status === 'PASSED' || r.status === 'DEFEATED');
  // Patch 6.5.8: Inside the dedicated Stage 3 Palm Beach Owners Summit tab, keep the interactive
  // docket open by default so owners can inspect, lobby, or add new floor proposals cleanly.
  const isCollapsed =
    contextMode === 'OFFSEASON_STAGE' && manualExpandedOverride === false;

  const unDocketedResolutions = summit.resolutions.filter(
    (r) => !summit.activeDocketIds.includes(r.id)
  );
  const [selectedNewProposalId, setSelectedNewProposalId] = useState<OwnersMeetingResolutionId>(
    unDocketedResolutions[0]?.id || 'TRADE_DEADLINE_W11_16_TEAM_PLAYOFFS'
  );

  const effectiveAddId = unDocketedResolutions.some((r) => r.id === selectedNewProposalId)
    ? selectedNewProposalId
    : unDocketedResolutions[0]?.id;

  const activeRatifiedBadges: string[] = [];
  if (state.rules?.schedule18GamesRatified) {
    activeRatifiedBadges.push('18-Game / 55-Man Roster (+$22M TV · +$14M Cap)');
  }
  if (state.rules?.cbaFloorPct && state.rules.cbaFloorPct <= 0.83) {
    activeRatifiedBadges.push('82% CBA Cash Floor');
  }
  if (state.rules?.softLuxuryCapApronM && state.rules.softLuxuryCapApronM >= 20) {
    activeRatifiedBadges.push('+$20M Soft Luxury Tax Apron');
  }
  if (state.rules?.peMaxStakePct && state.rules.peMaxStakePct >= 20) {
    activeRatifiedBadges.push('20% Private Equity Cap (+$160M Desk)');
  }
  if (state.rules?.playoffs16TeamUnlocked) {
    activeRatifiedBadges.push('Wk 11 Trade Deadline & 16-Team Playoffs');
  }
  if (state.rules?.gridironVaultDtcUnlocked) {
    activeRatifiedBadges.push('GridironVault+ DTC (+$18.5M) & 10 Global Games (+$9.5M)');
  }

  const liveSummitYear = state.seasonYear || summit.seasonYear;
  const isOffseasonVotingOpen = state.phase === 'Offseason';
  const enactedRuleTitles = summit.resolutions
    .filter((r) => summit.ratifiedRuleIds.includes(r.id))
    .map((r) => r.shortLabel);

  if (isCollapsed) {
    return (
      <div
        data-testid="annual-owners-meetings-summit"
        data-docket-id="annual-owners-meeting-docket"
        data-summit-context={contextMode}
        data-collapsed="true"
        className="bg-[#0b101b] border border-amber-500/40 rounded-lg py-2 px-3 flex flex-wrap items-center justify-between gap-2 shadow-sm"
      >
        <div
          data-testid="owners-meeting-collapsed-archive-banner"
          className="flex items-center gap-2 text-xs font-mono text-amber-200"
        >
          <span>🏛️</span>
          <span>
            <strong className="text-white">
              {liveSummitYear} Annual NFU Owners Meetings &amp; Legislative Docket Concluded
            </strong>{' '}
            ({passedCount} Passed / {rejectedCount} Blocked)
          </span>
          <span
            data-testid="annual-owners-meeting-docket"
            className="sr-only"
          >
            Annual NFU Owners Meetings · Commissioner&apos;s Legislative Docket · 24/32 Supermajority · Propose Rule Change · Re-Open Legislative Docket
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(onNavigateHistory || onOpenFullBoardroom) && (
            <button
              type="button"
              data-testid="owners-meeting-view-history-btn"
              onClick={() => (onNavigateHistory ? onNavigateHistory() : onOpenFullBoardroom?.())}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
            >
              🏛️ View in Franchise History &rarr;
            </button>
          )}
          <button
            type="button"
            data-testid="owners-meeting-reopen-docket-btn"
            onClick={() => setManualExpandedOverride(true)}
            className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-400 text-amber-300 hover:text-[#060911] border border-amber-500/40 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
          >
            🔽 Re-Open Legislative Docket
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="annual-owners-meetings-summit"
      data-docket-id="annual-owners-meeting-docket"
      data-summit-context={contextMode}
      data-collapsed="false"
      className="bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#0b1324] border border-slate-800/80 rounded-xl p-4 md:p-5 space-y-4 shadow-xl"
    >
      <SceneArtBanner
        sceneId="ownersSummit"
        imageUrlOverride="/assets/owners-summit.webp"
        heightClass="h-32 sm:h-40"
        isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
      >
        <div className="flex flex-wrap items-end justify-between gap-2 w-full">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold drop-shadow">
              Palm Beach Resort · Annual NFU Owners Summit
            </div>
            <div className="text-base sm:text-lg font-extrabold text-white drop-shadow">
              {liveSummitYear} Commissioner&apos;s Legislative Docket
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono text-amber-300 font-bold backdrop-blur-sm">
            {state.rules?.supermajorityThreshold || 24}/{state.owners.length} Supermajority
          </span>
        </div>
      </SceneArtBanner>

      {/* v7.5.2 OFFSEASON-ONLY LEGISLATIVE LOCK BANNER (REGULAR SEASON & PLAYOFFS READ-ONLY) */}
      {!isOffseasonVotingOpen && (
        <div
          data-testid="boardroom-voting-offseason-lock-banner"
          className="rounded-xl bg-amber-950/35 border border-amber-500/55 p-3.5 space-y-2 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-amber-300 font-black">
              🔒 Voting opens at the Offseason Palm Beach Owners Summit
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700 text-slate-300 text-[10px]">
              {(summit.legislativeQueue || []).length} Queued · {summit.ratifiedRuleIds.length} Enacted
            </span>
          </div>
          <p className="text-slate-300 leading-snug">
            Roll-call voting and backroom whipping are locked during {state.phase}. Below is the read-only preview of the 3 proposals queued for the upcoming Offseason Summit.
          </p>
          {enactedRuleTitles.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-emerald-400 font-bold uppercase">Active Passed Rules:</span>
              {enactedRuleTitles.map((lbl) => (
                <span
                  key={lbl}
                  className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold"
                >
                  ✓ {lbl}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Summit Executive Header */}
      <div
        data-testid="annual-owners-meeting-docket"
        className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-mono text-[11px] font-bold">
              <Scale className="w-3.5 h-3.5" />
              PALM BEACH RESORT · {liveSummitYear} LEGISLATIVE SUMMIT
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono text-[11px] font-bold">
              {state.rules?.supermajorityThreshold || 24}/{state.owners.length} Supermajority Required
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold">
              Boardroom Credibility: {summit.boardroomCredibility}/100
            </span>
          </div>
          <h3 className="text-base md:text-lg font-extrabold text-white flex items-center gap-2">
            <span>⚖️ Annual NFU Owners Meetings &amp; Commissioner&apos;s Legislative Docket</span>
          </h3>
          <span className="sr-only">Propose Rule Change · Re-Open Legislative Docket</span>
          <p className="text-xs text-slate-300 max-w-3xl">
            Chaired by{' '}
            <button
              type="button"
              data-testid="clickable-person-name"
              onClick={() =>
                onOpenRpgModal?.({
                  entityType: 'COMMISSIONER',
                  entityId: 'COMMISSIONER',
                })
              }
              className="font-bold text-amber-300 hover:text-emerald-300 underline decoration-amber-400/50 underline-offset-2 cursor-pointer"
            >
              {summit.commissionerName}
            </button>{' '}
            at {summit.venueLabel}. Whip undecided swing owners across the 4 NFU owner factions to pass transformative league legislation—or build a 9-vote NO blockade to kill rival proposals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {contextMode === 'OFFSEASON_STAGE' && (
            <button
              type="button"
              data-testid="owners-meeting-minimize-docket-btn"
              onClick={() => setManualExpandedOverride(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              🔼 Minimize to 1-Line Archive
            </button>
          )}
          {contextMode === 'OFFSEASON_STAGE' && onOpenFullBoardroom && (
            <button
              type="button"
              onClick={onOpenFullBoardroom}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-200 hover:text-[#060911] border border-amber-400/40 font-mono text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              Open Full Boardroom →
            </button>
          )}
        </div>
      </div>

      {/* Active Ratified Bylaws Banner */}
      {activeRatifiedBadges.length > 0 && (
        <div
          data-testid="owners-meeting-ratified-bylaws"
          className="bg-emerald-950/35 border border-emerald-500/35 rounded-lg p-3 flex flex-wrap items-center gap-2"
        >
          <span className="text-[11px] font-mono font-bold text-emerald-300 inline-flex items-center gap-1.5 mr-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            RATIFIED NFU BYLAWS IN EFFECT:
          </span>
          {activeRatifiedBadges.map((b) => (
            <span
              key={b}
              className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-mono text-[11px] font-semibold"
            >
              ✓ {b}
            </span>
          ))}
        </div>
      )}

      {/* Owner Proposal Ballot Adder */}
      {unDocketedResolutions.length > 0 && (
        <div className="bg-[#0b101b] border border-sky-500/30 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4 shrink-0" />
              📜 Put Your Own Owner Proposal on the Ballot
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Sponsor a league-changing floor initiative directly from your owner suite onto this year&apos;s Palm Beach roll-call docket.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              data-testid="owners-meeting-add-proposal-select"
              value={effectiveAddId || ''}
              onChange={(e) =>
                setSelectedNewProposalId(e.target.value as OwnersMeetingResolutionId)
              }
              className="bg-[#111827] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono max-w-xs cursor-pointer"
            >
              {unDocketedResolutions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortLabel} ({r.category})
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="owners-meeting-add-proposal-btn"
              onClick={() => {
                if (effectiveAddId) onAddOwnerProposal(effectiveAddId);
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-mono text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
            >
              + Add to Ballot
            </button>
          </div>
        </div>
      )}

      {/* Active Legislative Docket Cards */}
      <div className="space-y-4">
        {activeDocketResolutions.map((res, idx) => {
          const userPreviewVote = ownerVotePreviewByRes[res.id] || 'YES';
          const tally = computeResolutionLiveTally(res, state, userPreviewVote);
          const whipDir = whipDirectionByRes[res.id] || 'WHIP_YES';
          const swingOwner =
            state.owners.find((o) => o.id === res.swingOwnerTeamId) ||
            state.owners.find((o) => !o.isUser);
          const yesPct = Math.min(100, Math.round((tally.projectedYes / tally.totalOwners) * 100));
          const reqPct = Math.min(100, Math.round((tally.requiredVotes / tally.totalOwners) * 100));
          const isDecided = res.status !== 'ON_DOCKET';

          return (
            <div
              key={res.id}
              data-testid={`owners-meeting-resolution-card-${res.id}`}
              className={`rounded-xl border p-4 space-y-3.5 transition ${
                res.status === 'PASSED'
                  ? 'bg-emerald-950/20 border-emerald-500/50'
                  : res.status === 'DEFEATED'
                  ? 'bg-rose-950/20 border-rose-500/45'
                  : 'bg-[#0b101b] border-slate-700/80'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-[10px] font-bold">
                      RESOLUTION #{idx + 1} · {res.category}
                    </span>
                    {res.isOwnerProposed && (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-[10px] font-bold">
                        OWNER FLOOR PROPOSAL
                      </span>
                    )}
                    {res.status === 'PASSED' && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500 text-[#060911] font-mono text-[10px] font-black inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        PASSED {res.finalYesVotes}-{res.finalNoVotes}!
                      </span>
                    )}
                    {res.status === 'DEFEATED' && (
                      <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-mono text-[10px] font-black inline-flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        DEFEATED {res.finalYesVotes}-{res.finalNoVotes}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm md:text-base font-extrabold text-white">
                    {res.title}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{res.summary}</p>
                </div>

                {/* Live Projected Tally Box + Strict +1 Owner Vote Toggle */}
                <div className="bg-[#111827] border border-slate-700 rounded-lg px-3 py-2 text-right font-mono shrink-0 min-w-[205px] space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase">
                    {isDecided ? 'Final Roll-Call' : 'Projected Roll-Call (1 Owner = 1 Vote)'}
                  </div>
                  <div
                    data-testid={`owners-meeting-tally-value-${res.id}`}
                    data-projected-yes={tally.projectedYes}
                    data-rival-yes={tally.rivalYes}
                    className={`text-lg font-black tabular-nums ${
                      tally.projectedYes >= tally.requiredVotes
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {tally.projectedYes} / {tally.totalOwners} YES
                  </div>
                  <div className="text-[10px] text-slate-400">
                    31 Rivals: {tally.rivalYes} YES · Need {tally.requiredVotes}
                  </div>
                  {!isDecided && (
                    <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-800">
                      <span className="text-[10px] text-slate-400 mr-1">Your Vote (+1):</span>
                      <button
                        type="button"
                        data-testid={`owners-meeting-vote-toggle-yes-${res.id}`}
                        onClick={() =>
                          setOwnerVotePreviewByRes((prev) => ({ ...prev, [res.id]: 'YES' }))
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-black transition cursor-pointer ${
                          userPreviewVote === 'YES'
                            ? 'bg-emerald-500 text-[#060911]'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        YES (+1)
                      </button>
                      <button
                        type="button"
                        data-testid={`owners-meeting-vote-toggle-no-${res.id}`}
                        onClick={() =>
                          setOwnerVotePreviewByRes((prev) => ({ ...prev, [res.id]: 'NO' }))
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-black transition cursor-pointer ${
                          userPreviewVote === 'NO'
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        NO (0)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* CBA Resolution Option A vs Option B Selector */}
              {res.id === 'CBA_FLOOR_OR_LUXURY_APRON' && !isDecided && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="cba-variant-floor-82"
                    onClick={() => onSelectCbaVariant('FLOOR_82_PCT')}
                    className={`text-left p-2.5 rounded-lg border transition cursor-pointer ${
                      (res.cbaVariant || 'FLOOR_82_PCT') === 'FLOOR_82_PCT'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-[#111827] border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold text-emerald-300">
                      Option A: Lower CBA Cash Floor (89% → 82%)
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Reduces mandatory cap spending floor to 82%, preserving liquid cash for rebuilding &amp; leveraged owners.
                    </div>
                  </button>
                  <button
                    type="button"
                    data-testid="cba-variant-soft-apron-20m"
                    onClick={() => onSelectCbaVariant('SOFT_APRON_PLUS_20M')}
                    className={`text-left p-2.5 rounded-lg border transition cursor-pointer ${
                      res.cbaVariant === 'SOFT_APRON_PLUS_20M'
                        ? 'bg-amber-500/15 border-amber-400 text-white'
                        : 'bg-[#111827] border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold text-amber-300">
                      Option B: Contender Soft Luxury Cap Apron (+$20M)
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Spend up to +$20.0M over Salary Cap by paying a 100% dollar-for-dollar Luxury Tax from Owner Liquid Cash.
                    </div>
                  </button>
                </div>
              )}

              {/* Ratified Impact Bullets */}
              <div className="bg-[#111827]/90 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                  If Ratified (≥ {tally.requiredVotes} of {tally.totalOwners} Votes):
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] text-slate-200">
                  {res.ratifiedEffectsBullets.map((b, bi) => (
                    <li key={bi} className="flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Live 32-Owner Whip Tracker Progress Bar */}
              <div
                data-testid={`owners-meeting-whip-bar-${res.id}`}
                className="space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between text-[11px] font-mono gap-2">
                  <span className="text-emerald-300 font-bold">
                    Projected YES: {tally.projectedYes} / {tally.totalOwners}
                  </span>
                  <span className="text-amber-300 font-bold">
                    Supermajority Threshold: {tally.requiredVotes} / {tally.totalOwners} (75%)
                  </span>
                  <span className="text-sky-300 font-bold">
                    Undecided Swing Owners: {tally.undecidedOwners} · Projected NO: {tally.projectedNo}
                  </span>
                </div>
                <div className="relative h-3.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                  <div
                    className={`h-full transition-all duration-300 ${
                      tally.projectedYes >= tally.requiredVotes
                        ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                        : 'bg-gradient-to-r from-amber-600 to-amber-400'
                    }`}
                    style={{ width: `${yesPct}%` }}
                  />
                  {/* 24-Vote Supermajority Vertical Marker */}
                  <div
                    title={`24-Vote Supermajority Line (${tally.requiredVotes}/${tally.totalOwners})`}
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                    style={{ left: `${reqPct}%` }}
                  />
                </div>

                {/* 4 Owner Factions Breakdown */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                  {res.factions.map((fac) => (
                    <div
                      key={fac.id}
                      className="bg-[#111827] border border-slate-800 rounded-lg p-2 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-white truncate">
                          {fac.label}
                        </span>
                        <span className="text-[10px] font-mono text-amber-300 shrink-0">
                          {fac.baseYesOwners}/{fac.totalOwners} YES
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 leading-snug">
                        {fac.stanceSummary}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Outcome Banner if Decided OR Read-Only Offseason Lock OR Interactive Backroom Whip Engine + Roll-Call */}
              {isDecided ? (
                <div
                  data-testid={`owners-meeting-outcome-${res.id}`}
                  className={`rounded-lg p-3 text-xs font-semibold border flex items-start gap-2 ${
                    res.status === 'PASSED'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {res.status === 'PASSED' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-mono font-bold text-white">
                      {res.outcomeSummary}
                    </div>
                  </div>
                </div>
              ) : !isOffseasonVotingOpen ? (
                <div
                  data-testid={`owners-meeting-locked-preview-${res.id}`}
                  className="rounded-lg p-2.5 bg-slate-950/75 border border-slate-800 text-[11px] font-mono text-amber-300/90 flex items-center justify-between gap-2"
                >
                  <span>🔒 Queued for Offseason Palm Beach Roll Call ({tally.requiredVotes}/{tally.totalOwners} required)</span>
                  <span className="text-slate-400">Read-Only In-Season</span>
                </div>
              ) : (
                <div className="space-y-3 pt-1 border-t border-slate-800">
                  {/* Direction Toggle: Whip YES vs Block NO */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-300 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      BACKROOM LOBBYING &amp; VOTE-WHIPPING ACTIONS:
                    </span>
                    <div className="inline-flex rounded-lg bg-[#111827] border border-slate-700 p-0.5 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setWhipDirectionByRes((prev) => ({ ...prev, [res.id]: 'WHIP_YES' }))
                        }
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition ${
                          whipDir === 'WHIP_YES'
                            ? 'bg-emerald-500 text-[#060911]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Whip YES to Pass
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setWhipDirectionByRes((prev) => ({ ...prev, [res.id]: 'BLOCK_NO' }))
                        }
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition ${
                          whipDir === 'BLOCK_NO'
                            ? 'bg-rose-500 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Organize NO Blockade
                      </button>
                    </div>
                  </div>

                  {/* 4 Backroom Whipping Action Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid={`owners-meeting-whip-iou-${res.id}`}
                      disabled={res.whipActionsUsed.includes('TRADE_IOU')}
                      onClick={() => onWhipResolution(res.id, 'TRADE_IOU', whipDir)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition flex items-start gap-2 ${
                        res.whipActionsUsed.includes('TRADE_IOU')
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-[#111827] hover:bg-slate-800 border-slate-700 hover:border-amber-400/60 text-slate-100 cursor-pointer'
                      }`}
                    >
                      <Handshake className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        🤝 Trade Future Vote IOU with Swing Owners (
                        {whipDir === 'WHIP_YES' ? '+2 YES' : '+2 NO'} Your Way, $0 Cash)
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid={`owners-meeting-whip-dinner-${res.id}`}
                      disabled={res.whipActionsUsed.includes('YACHT_DINNER')}
                      onClick={() => onWhipResolution(res.id, 'YACHT_DINNER', whipDir)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition flex items-start gap-2 ${
                        res.whipActionsUsed.includes('YACHT_DINNER')
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-[#111827] hover:bg-slate-800 border-slate-700 hover:border-emerald-400/60 text-slate-100 cursor-pointer'
                      }`}
                    >
                      <Coins className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        🍾 Host Private Yacht / Resort Dinner for Undecided Bloc (
                        {whipDir === 'WHIP_YES' ? '+3 YES' : '+3 NO'} Your Way, -$1.5M Liquid Cash)
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid={`owners-meeting-whip-commissioner-${res.id}`}
                      disabled={
                        res.whipActionsUsed.includes('COMMISSIONER_ENDORSEMENT') ||
                        summit.boardroomCredibility < 15
                      }
                      onClick={() =>
                        onWhipResolution(res.id, 'COMMISSIONER_ENDORSEMENT', whipDir)
                      }
                      className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition flex items-start gap-2 ${
                        res.whipActionsUsed.includes('COMMISSIONER_ENDORSEMENT') ||
                        summit.boardroomCredibility < 15
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-[#111827] hover:bg-slate-800 border-slate-700 hover:border-sky-400/60 text-slate-100 cursor-pointer'
                      }`}
                    >
                      <Megaphone className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <span>
                        🎙️ Lobby {summit.commissionerName} for Committee Endorsement (
                        {whipDir === 'WHIP_YES' ? '+2 YES' : '+2 NO'}, -15 Credibility)
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid={`owners-meeting-whip-rpg-${res.id}`}
                      disabled={res.whipActionsUsed.includes('SWING_OWNER_RPG')}
                      onClick={() => {
                        if (!swingOwner) return;
                        onOpenSwingOwnerRpg(
                          {
                            entityType: 'RIVAL_OWNER',
                            entityId: swingOwner.id,
                            forcedTopicId: 'BOARDROOM_RESOLUTION_WHIP',
                            contextPayload: {
                              resolutionId: res.id,
                              resolutionTitle: res.title,
                              whipDirection: whipDir,
                              projectedYes: tally.projectedYes,
                            },
                          },
                          res.id,
                          whipDir
                        );
                      }}
                      className={`text-left px-3 py-2 rounded-lg border text-xs font-semibold transition flex items-start gap-2 ${
                        res.whipActionsUsed.includes('SWING_OWNER_RPG')
                          ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-indigo-950/50 hover:bg-indigo-900/60 border-indigo-500/50 text-indigo-100 cursor-pointer'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
                      <span>
                        💬 Meet Swing Owner {swingOwner?.ownerName || 'Rival Owner'} (
                        {swingOwner?.abbr || 'NFU'}) Face-to-Face (Open RPG Modal)
                      </span>
                    </button>
                  </div>

                  {/* Official 32-Team Roll-Call Vote Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                      <Gavel className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        Ready for the Floor? Calling the Roll-Call Vote locks in the{' '}
                        {tally.totalOwners}-Owner tally immediately.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid={`owners-meeting-rollcall-yes-${res.id}`}
                        onClick={() => onCallRollCallVote(res.id, 'YES')}
                        className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black shadow cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Gavel className="w-3.5 h-3.5" />
                        🔨 Call Roll-Call Vote: Cast YES
                      </button>
                      <button
                        type="button"
                        data-testid={`owners-meeting-rollcall-no-${res.id}`}
                        onClick={() => onCallRollCallVote(res.id, 'NO')}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-black shadow cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        🔨 Call Roll-Call Vote: Cast NO
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Historic Roll-Call Ledger */}
      {summit.historicVoteLog.length > 0 && (
        <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-1.5">
          <div className="text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" />
            OFFICIAL NFU OWNERS MEETINGS ROLL-CALL LEDGER ({summit.historicVoteLog.length})
          </div>
          <div className="space-y-1">
            {summit.historicVoteLog.slice(0, 5).map((entry, idx) => (
              <div
                key={`${entry.resolutionId}_${idx}`}
                className="text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 text-slate-300 border-t border-slate-800/70 pt-1"
              >
                <span>
                  <strong className={entry.passed ? 'text-emerald-400' : 'text-rose-400'}>
                    {entry.passed ? 'PASSED' : 'DEFEATED'} {entry.yesVotes}-{entry.noVotes}
                  </strong>{' '}
                  · {entry.resolutionTitle} (You voted {entry.userVote})
                </span>
                <span className="text-slate-500">Season {entry.seasonYear}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
