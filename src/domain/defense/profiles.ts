/**
 * The Situation Room — Rich Classified Lore & Dossier Profiles
 * 100% Pure TypeScript (Zero DOM, Canvas, React, Three.js, or Supabase imports).
 */

import type {
  AdministrationMatrix,
  DefconLevel,
  MilitaryBranchId,
  PotusArchetypeId,
  RegionId,
  StakeholderId,
  StakeholderState,
  SyndicateId,
} from './types';

export interface StakeholderProfile {
  ordinalTitle: string;
  partyAffiliation: string;
  backgroundBio: string;
  coreBeliefs: [string, string, string];
  termAgenda: string;
  approvalTriggers: {
    pleases: string[];
    angers: string[];
  };
}

export interface BranchProfile {
  commanderName: string;
  commanderTitle: string;
  headquarters: string;
  flagshipAssets: [string, string, string];
  doctrineSummary: string;
  techPerks: string;
}

export interface SyndicateProfile {
  originStory: string;
  fundingModel: string;
  ideology: string;
  threatAssessment: string;
}

export interface TheaterProfile {
  strategicImportance: string;
  localGovernments: string;
  alliedAccessStatus: string;
  keyChokepoints: string[];
}

export interface DefconRuleProfile {
  level: DefconLevel;
  codename: string;
  readinessPosture: string;
  operationalEffect: string;
  colorTone: 'phosphor' | 'cyan' | 'amber' | 'orange' | 'crimson';
}

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

const POTUS_PROFILES: Record<PotusArchetypeId, Omit<StakeholderProfile, 'ordinalTitle'>> = {
  DIPLOMAT: {
    partyAffiliation: 'Independent-Coalition (Center-Left)',
    backgroundBio:
      'Former U.S. Ambassador to NATO and two-term Senator from Massachusetts who built her career stitching multilateral deterrence pacts out of collapsing summits. She distrusts improvised strikes and reads every intelligence annex personally before signing execution orders.',
    coreBeliefs: [
      'Allied unity is a greater force multiplier than any single weapons platform.',
      'Strikes launched without verified intelligence erode American credibility for a decade.',
      'Civil-military discipline depends on candid dissent inside the room and unified execution outside.',
    ],
    termAgenda:
      'Re-anchor NATO and Indo-Pacific basing pacts, dismantle hostile maritime syndicates via coalition pressure, and prevent any nuclear flashpoint without crossing the Article II line.',
    approvalTriggers: {
      pleases: [
        'STRICT Rules of Engagement ops backed by >=60% intel',
        'Coalition & diplomatic solutions that lift Allied Trust',
        'Respecting Gang of Eight and Senate oversight norms',
      ],
      angers: [
        'Unilateral AGGRESSIVE strikes with high collateral damage',
        'Launching Tier 2/3 ops on thin or unverified intel',
        'Alienating NATO or East Asian treaty allies',
      ],
    },
  },
  DISRUPTOR: {
    partyAffiliation: 'Populist-Nationalist Ticket',
    backgroundBio:
      'An outsider industrialist and former governor who rode frustration with traditional Washington consensus straight into the Oval Office. Values visible strength on evening broadcasts, dismisses cautious interagency memos, and prizes personal loyalty above institutional norms.',
    coreBeliefs: [
      'Unpredictability keeps both adversaries and complacent allies off balance.',
      'Decisive visible force beats drawn-out diplomatic committees every time.',
      'Washington insiders only respect leaders willing to break precedent.',
    ],
    termAgenda:
      'Force allies to pay higher burden-sharing shares, hit syndicate leadership hard and fast, and assert maximal Article II authority over foreign crises.',
    approvalTriggers: {
      pleases: [
        'AGGRESSIVE ROE strikes that dominate cable news (+PC bonus)',
        'Rejecting multilateral hesitations and UN censure drafts',
        'Defending Oval Office primacy against Congressional subpoenas',
      ],
      angers: [
        'Publicly siding with institutional watchdogs over the White House',
        'Diplomatic pauses perceived as backing down on television',
        'Allowing Cabinet rivals to question commander fitness',
      ],
    },
  },
  TECHNOCRAT: {
    partyAffiliation: 'Forward-Center Reform Coalition',
    backgroundBio:
      'Former MIT systems architect, Deputy Energy Secretary, and Governor of Washington who treats national security as an engineering optimization problem. Obsessed with orbital ISR density, autonomous drone swarms, and semiconductor supply-chain resilience.',
    coreBeliefs: [
      'Information dominance and hypersonic defense beat manpower-heavy occupations.',
      'Every dollar saved in legacy overhead should compound inside Space and Air R&D.',
      'Clean algorithmic modeling reduces miscalculation at high DEFCON.',
    ],
    termAgenda:
      'Cut Pentagon modernization costs by 25%, build an unbreakable orbital tracking mesh, and deter peer aggression through decisive technological overmatch rather than ground wars.',
    approvalTriggers: {
      pleases: [
        'Upgrading U.S. Space Force & Air Force Tech Levels',
        'Precision SIGINT sweeps and covert cyber disruptions',
        'Trusted-foundry and commercial defense-tech acquisition reforms',
      ],
      angers: [
        'Prolonged Army ground stabilization quagmires',
        'Allowing Space Force readiness to lag below 60%',
        'Bloated legacy procurement overruns without modernization payoff',
      ],
    },
  },
  IRON_HAWK: {
    partyAffiliation: 'Peace-Through-Strength Conservative',
    backgroundBio:
      'Retired Marine Colonel turned three-term Governor of Virginia whose foreign policy was forged during Cold War naval standoffs. Views every uncontested chokepoint as an invitation for escalation and rallies Congress aggressively behind record defense budgets.',
    coreBeliefs: [
      'Deterrence fails the moment adversaries doubt American willingness to fight.',
      'Full-spectrum modernization requires sustained +20% defense appropriations.',
      'Strategic chokepoints—Hormuz, Bab el-Mandeb, Taiwan Strait—are non-negotiable.',
    ],
    termAgenda:
      'Expand carrier strike group deployments, secure peak quarterly appropriations, and decisively dismantle all three transnational villain syndicates before Year 4.',
    approvalTriggers: {
      pleases: [
        'Carrier blockades, precision strikes, and HVT leader neutralizations',
        'Protecting nuclear triad modernization timelines in full',
        'Decisive retaliation following proxy attacks or maritime harassment',
      ],
      angers: [
        'Withdrawing naval/air posture under diplomatic pressure',
        'Deferring theater exercises or cutting combat readiness budgets',
        'Refusing to strike verified syndicate safe houses',
      ],
    },
  },
  ISOLATIONIST: {
    partyAffiliation: 'Restraint & Homeland-First Coalition',
    backgroundBio:
      'Two-term Senator from Ohio whose brother served three combat rotations abroad. Campaigned on ending open-ended foreign policing, slashing overseas base overhead, and conserving American blood and treasure strictly for direct homeland threats.',
    coreBeliefs: [
      'Every week a U.S. brigade lingers overseas invites entanglement in someone else’s war.',
      'Short, surgical raids with clear exit dates outperform permanent forward garrisons.',
      'Homeland cyber defense and border resilience outrank distant regional disputes.',
    ],
    termAgenda:
      'Minimize overseas deployment duration below 6 weeks, shift regional security onto local allies, and maintain a lean, rapidly deployable strategic reserve.',
    approvalTriggers: {
      pleases: [
        'Recalling forward-deployed branches to CONUS within 6 weeks',
        'Burden-sharing pacts transferring patrols to regional partners',
        'Rapid homeland cyber defense and fiscal discipline',
      ],
      angers: [
        'Sustained overseas deployments exceeding 6 consecutive weeks',
        'Requesting supplemental budgets for foreign stabilization missions',
        'Entangling U.S. forces in multi-stage regional flashpoints',
      ],
    },
  },
};

export function getStakeholderProfile(
  stakeholder: StakeholderState,
  admin: AdministrationMatrix
): StakeholderProfile {
  const potusOrdinal = admin.potusOrdinal ?? 48;
  const vpOrdinal = potusOrdinal + 2; // 50th VP pairs with 48th POTUS

  if (stakeholder.id === 'POTUS') {
    const base = POTUS_PROFILES[admin.potusArchetype];
    return {
      ...base,
      ordinalTitle: `${formatOrdinal(potusOrdinal)} President of the United States`,
    };
  }

  if (stakeholder.id === 'VP') {
    const isAmbitious = stakeholder.traitId === 'AMBITIOUS_HEIR';
    return {
      ordinalTitle: `${formatOrdinal(vpOrdinal)} Vice President of the United States`,
      partyAffiliation:
        admin.potusArchetype === 'DISRUPTOR'
          ? 'Populist-Nationalist Ticket'
          : 'National Ticket (Governing Party)',
      backgroundBio: isAmbitious
        ? 'A razor-sharp former Prosecutor and Swing-State Senator who accepted the VP slot eyeing her own presidential run. Maintains back-channel relationships with Cabinet deputies, Senate moderates, and defense donors—watching Cabinet instability like a hawk.'
        : 'A fierce former House Whip selected specifically to defend the Oval Office on Sunday shows and whip reluctant legislators behind Pentagon operations. Rarely breaks publicly with the President.',
      coreBeliefs: isAmbitious
        ? [
            'Institutional stability matters more than blind loyalty to an erratic Commander-in-Chief.',
            'The Vice President must stay prepared to assume the football on an hour’s notice.',
            'Public discipline wins elections, but private coalitions win constitutional crises.',
          ]
        : [
            'A divided administration invites adversaries to test American resolve.',
            'The Pentagon’s job is to deliver clean victories that reinforce the ticket.',
            'Leaks and back-channel freelancing are the single fastest way to lose Washington.',
          ],
      termAgenda: isAmbitious
        ? 'Build bipartisan national security credentials, keep Senate moderates close, and stand ready as the constitutional backstop under the 25th Amendment if a crisis spirals.'
        : 'Shield the White House from Congressional attacks, carry key Tier 2/3 operation pitches on Capitol Hill, and secure a seamless two-term mandate.',
      approvalTriggers: {
        pleases: isAmbitious
          ? ['Keeping Cabinet instability contained below 60%', 'Sharing strategic intel transparently with the VP office', 'Steady bipartisan leadership during crises']
          : ['Clean Tier 2 kinetic successes backed by crisp messaging', 'Total West Wing chain-of-command loyalty', 'Defending administration strategy in public hearings'],
        angers: isAmbitious
          ? ['Sidestepping the VP during DEFCON 3+ escalation meetings', 'Reckless unilateral strikes threatening electoral viability']
          : ['Permitting Pentagon leaks critical of the White House', 'Publicly contradicting the President before Congress'],
      },
    };
  }

  if (stakeholder.id === 'SEC_STATE') {
    const isCoalition = stakeholder.traitId === 'COALITION_BUILDER';
    return {
      ordinalTitle: `72nd U.S. Secretary of State`,
      partyAffiliation: isCoalition ? 'Transatlantic Institutionalist' : 'Realist Strategist',
      backgroundBio: isCoalition
        ? 'A career Foreign Service officer who rose from Embassy Cairo to Deputy Secretary before taking Foggy Bottom. Fluent in four languages, he guards NATO and Indo-Pacific overflight corridors as the irreplaceable bedrock of global order.'
        : 'A former NSC Strategic Planner steeped in Kissingerian balance-of-power theory. Pragmatic and unsentimental, he accepts covert leverage and calibrated force whenever diplomacy stalls against hostile patrons.',
      coreBeliefs: isCoalition
        ? [
            'Hard power achieves legitimacy only when anchored inside multilateral coalitions.',
            'Overflight rights and host-nation SOFAs take decades to earn and one night to lose.',
            'Declassification and humanitarian corridors win the narrative war.',
          ]
        : [
            'Diplomacy without a credible loaded pistol is merely wishful thinking.',
            'Strategic ambiguity forces rivals to calculate the worst-case U.S. response.',
            'Quiet back-channels solve crises that televised summits cannot.',
          ],
      termAgenda: isCoalition
        ? 'Maintain Allied Trust above 70%, lock in long-term regional logistics pacts, and de-escalate flashpoints through verifiable multinational accords.'
        : 'Trade calibrated military pressure for regional ceasefire leverage while isolating state sponsors of hostile syndicates.',
      approvalTriggers: {
        pleases: isCoalition
          ? ['STRICT ROE strikes protecting civilians and embassy staff', 'Joint allied exercises, intel sharing, and overflight pacts', 'Testing diplomatic back-channels during crises']
          : ['Decisive deterrence signals that sharpen negotiating leverage', 'Disrupting syndicate patrons without losing strategic focus', 'Disciplined crisis hotlines'],
        angers: isCoalition
          ? ['Unilateral AGGRESSIVE strikes with high collateral fallout', 'Threatening NATO allies or revoking coalition pledges']
          : ['Paralysis or hesitation when hostile proxies strike U.S. posts', 'Giving away maritime leverage without reciprocal concessions'],
      },
    };
  }

  if (stakeholder.id === 'HOUSE') {
    const isFiscal = stakeholder.traitId === 'FISCAL_HAWK';
    const isWatchdog = stakeholder.traitId === 'CONSTITUTIONAL_WATCHDOG';
    return {
      ordinalTitle: `${stakeholder.name.includes('Gallagher') ? '57th' : '56th'} Speaker of the House`,
      partyAffiliation: isFiscal
        ? 'Fiscal Conservative Majority'
        : isWatchdog
        ? 'Constitutional Oversight Majority'
        : 'Defense-First Bipartisan Caucus',
      backgroundBio: stakeholder.name.includes('Gallagher')
        ? 'A tough former state treasurer elevated after the midterm swing to rein in Pentagon deficits and reassert House Appropriations supremacy over theater deployments.'
        : 'A former municipal bond attorney and ten-term representative who controls the House gavel through razor-thin caucus discipline. Every supplemental defense appropriation passes across her desk first.',
      coreBeliefs: isFiscal
        ? [
            'National security collapses if federal debt undermines Treasury liquidity.',
            'Defense primes must face fixed-price accountability and strict audit discipline.',
            'Every overseas dollar requires a clear strategic return on investment.',
          ]
        : isWatchdog
        ? [
            'The Constitution vests the power to declare war strictly in Congress—not the Pentagon.',
            'The 60-Day War Powers Clock is a statutory boundary, never an optional guideline.',
            'Unchecked Article II deployments inevitably trigger Articles of Impeachment.',
          ]
        : [
            'A strong defense industrial base powers both American deterrence and swing-state jobs.',
            'Never let partisan squabbles leave troops short of munitions or readiness.',
            'Early leadership briefings keep appropriations bills moving cleanly.',
          ],
      termAgenda: isFiscal
        ? 'Keep Pentagon reserves above the warning floor, claw back prime-contractor overruns, and tighten continuing-resolution discipline.'
        : isWatchdog
        ? 'Enforce strict AUMF authorization before Tier 3 operations and subpoena legal memos on every extended deployment.'
        : 'Fund fleet/air modernization surges while holding the administration accountable for visible wins against hostile syndicates.',
      approvalTriggers: {
        pleases: [
          'Securing formal Congressional AUMFs before Tier 3 ops',
          'Maintaining fiscal discipline above Treasury reserve floor',
          'Transparent contractor audits and industrial-base fairness',
        ],
        angers: [
          'Violating the 60-Day War Powers Clock without an AUMF',
          'Title 10 reprogramming that bypasses House Appropriations',
          'Running defense reserves into deep deficit territory',
        ],
      },
    };
  }

  // SENATE
  const isSenateWatchdog = stakeholder.traitId === 'CONSTITUTIONAL_WATCHDOG';
  return {
    ordinalTitle: `Senate Majority Leader`,
    partyAffiliation: stakeholder.name.includes('Sato')
      ? 'Constitutional Reform Majority'
      : 'Institutional Bipartisan Senate',
    backgroundBio: stakeholder.name.includes('Sato')
      ? 'A veteran constitutional law professor and Armed Services Chair elevated in a midterm wave. Commands deep respect among Senate moderates and strictly polices War Powers compliance.'
      : 'A 24-year Senate dean known as the chamber’s master vote-counter. Gatekeeper of confirmation votes, treaty ratifications, AUMF extensions, and—if push comes to shove—Senate impeachment trials.',
    coreBeliefs: isSenateWatchdog
      ? [
          'Long-term foreign strategy fails unless anchored in bipartisan Senate consent.',
          'Treaties and AUMFs must be narrowly tailored with transparent oversight.',
          'An apolitical Pentagon Chief earns rare bipartisan holdover trust across terms.',
        ]
      : [
          'Continuity at the Pentagon reassures allies more than partisan cabinet purges.',
          'Flag-officer confirmations and nuclear modernization belong above day-to-day cable fights.',
          'SecDef must maintain >=70% Senate credibility to survive a presidential transition.',
        ],
    termAgenda:
      'Safeguard Senate confirmation & AUMF prerogatives, preserve treaty deterrence credibility, and evaluate whether the Secretary merits bipartisan holdover retention at Year 4.',
    approvalTriggers: {
      pleases: [
        'Candid Gang of Eight / SCIF briefings and AUMF consultation',
        'High operational success rates with low casualty indices',
        'Nonpartisan civil-military stewardship (key to >=70% holdover)',
      ],
      angers: [
        'Invoking executive privilege to stonewall War Powers reviews',
        'Extended unauthorized Tier 3 deployments past Day 60',
        'Partisan Pentagon campaigning or ignoring Senate holds',
      ],
    },
  };
}

export const BRANCH_PROFILES: Record<MilitaryBranchId, BranchProfile> = {
  SPACE_FORCE: {
    commanderName: 'Gen. B. Chance Callahan',
    commanderTitle: 'Chief of Space Operations',
    headquarters: 'Pentagon Ring E / Peterson SFB, CO',
    flagshipAssets: [
      'SBIRS & Next-Gen OPIR Missile-Warning Constellations',
      'X-37B Orbital Test Vehicle & Silent Barker Recon Array',
      'Cyber Mission Force — Orbital Electronic Warfare Squadrons',
    ],
    doctrineSummary:
      'Owns the ultimate high ground: persistent orbital SIGINT, missile-launch infrared cueing, GPS timing resilience, and offensive counter-space cyber operations.',
    techPerks: '+5 operational rating per tech tier; boosts passive weekly Syndicate Intel penetration.',
  },
  AIR_FORCE: {
    commanderName: 'Gen. David K. Mercer-Hill',
    commanderTitle: 'Chief of Staff of the Air Force',
    headquarters: 'Pentagon Ring E / Joint Base Andrews, MD',
    flagshipAssets: [
      'B-21 Raider & B-2 Spirit Long-Range Stealth Bombers',
      'F-35A Lightning II & F-22 Raptor Air-Dominance Wings',
      'KC-46 Pegasus Global Tanker & C-17 Strategic Airlift',
    ],
    doctrineSummary:
      'Projects global precision strike anywhere on Earth within 18 hours, combining low-observable stealth penetration with Agile Combat Employment dispersal.',
    techPerks: '+5 strike rating per tech tier; excels against hardened Safe Houses and missile depots.',
  },
  NAVY: {
    commanderName: 'Adm. Katherine V. Lindholm',
    commanderTitle: 'Chief of Naval Operations',
    headquarters: 'Pentagon Ring E / Norfolk Naval Base, VA',
    flagshipAssets: [
      'Ford-Class Nuclear Aircraft Carrier Strike Groups (CSG)',
      'Virginia-Class Block V Fast-Attack Submarines',
      'Arleigh Burke Flight III Aegis Missile-Defense Destroyers',
    ],
    doctrineSummary:
      'Guarantees freedom of navigation across every maritime chokepoint via sovereign floating airfields, undersea stealth deterrence, and layered SM-3/SM-6 air defense.',
    techPerks: '+5 blockade rating per tech tier; projects visible CSG marker and deterrence shield on map.',
  },
  MARINES: {
    commanderName: 'Gen. Rafael O. Delgado',
    commanderTitle: 'Commandant of the Marine Corps',
    headquarters: 'Pentagon Annex / Henderson Hall, VA',
    flagshipAssets: [
      'Marine Expeditionary Units (MEU) aboard LHA Assault Ships',
      'MARSOC Raider Direct-Action & Hostage Rescue Teams',
      'MV-22B Osprey & F-35B STOVL Littoral Strike Detachments',
    ],
    doctrineSummary:
      'America’s 911 crisis-response force: first to fight inside contested littorals, embassy evacuations, VBSS ship boardings, and surgical night HVT raids.',
    techPerks: '+5 direct-action rating per tech tier; top matchup against Syndicate Leaders.',
  },
  ARMY: {
    commanderName: 'Gen. Robert A. Kowalski',
    commanderTitle: 'Chief of Staff of the Army',
    headquarters: 'Pentagon Ring E / Fort Liberty, NC',
    flagshipAssets: [
      '82nd Airborne Rapid-Response Division & Multi-Domain Task Forces',
      'Patriot PAC-3 / THAAD Integrated Theater Air-Defense Batteries',
      'Armored Brigade Combat Teams & Precision Fires (HIMARS/PrSM)',
    ],
    doctrineSummary:
      'Provides decisive staying power to hold allied territory, stabilize volatile regions, integrate coalition armor, and deter ground aggression indefinitely.',
    techPerks: '+5 stabilization rating per tech tier; delivers maximum regional threat reduction.',
  },
};

export const SYNDICATE_PROFILES: Record<SyndicateId, SyndicateProfile> = {
  CRIMSON_MERIDIAN: {
    originStory:
      'Formed from defunct privateers, corrupt maritime insurers, and rogue missile engineers after the 2022 shipping crunch. Quickly seized illicit drone-assembly yards along the Red Sea littoral.',
    fundingModel:
      'Launders sanctioned crude via "dark-fleet" transponder-off tankers, maritime extortion tolls, and crypto escrow brokers operating out of free-port zones.',
    ideology:
      'Mercenary-nationalist maritime disruption—profit through weaponized chokepoint instability rather than conventional territorial conquest.',
    threatAssessment:
      'CRITICAL MARITIME THREAT: Capable of halving Bab el-Mandeb commercial transit and triggering global fuel/inflation shocks inside a 14-day surge.',
  },
  BLACK_STATIC: {
    originStory:
      'Emerged along the Black Sea corridor from displaced signals-intelligence specialists and criminal ransomware cartels. Hardened their server clusters inside Cold War Faraday bunkers.',
    fundingModel:
      'High-yield sovereign/banking ransomware heists, zero-day vulnerability auctions, and state-proxy retainers for deniable grid sabotage.',
    ideology:
      'Accelerationist cyber-nihilism fused with opportunism—delighting in exposing the fragility of Western financial, orbital, and electoral infrastructure.',
    threatAssessment:
      'HIGH STRATEGIC THREAT: Direct threat to NATO banking grids, subsea fiber-optic cables, civil aviation GPS, and U.S. homeland utility relays.',
  },
  IRON_CRESCENT: {
    originStory:
      'A decentralized confederation uniting veteran guerrilla logisticians, cross-border tunnel builders, and mobile rocket brigades across contested Levant borderlands.',
    fundingModel:
      'Cross-border hawala cash networks, illicit dual-use arms brokering, regional patronage stipends, and high-profile hostage ransoms.',
    ideology:
      'Hardline insurgent irredentism aimed at bleeding U.S. forward garrisons dry and igniting wider regional escalation between rival states.',
    threatAssessment:
      'SEVERE ASYMMETRIC THREAT: Expert in urban camouflage and civilian-shield tactics; neutralizes reckless kinetic strikes by exploiting media fallout.',
  },
};

export const THEATER_PROFILES: Record<RegionId, TheaterProfile> = {
  RED_SEA: {
    strategicImportance:
      'Links the Suez Canal to the Indian Ocean, carrying roughly 12–15% of global seaborne trade and critical Europe-Asia container traffic.',
    localGovernments: 'Egypt, Djibouti, Saudi Arabia, Yemen (fragmented), Eritrea',
    alliedAccessStatus: 'Djibouti hub operational; Gulf overflight permissions fluctuate with strike ROE.',
    keyChokepoints: ['Bab el-Mandeb Strait', 'Suez Southern Approach', 'Perim Island Channel'],
  },
  EASTERN_EUROPE: {
    strategicImportance:
      'Anchor of NATO Article 5 credibility, transatlantic energy corridors, and the eastern rail logistics spine supplying European deterrence.',
    localGovernments: 'Poland, Romania, Lithuania, Ukraine, NATO Eastern Flank Command',
    alliedAccessStatus: 'Full NATO air/rail access via Poland, Romania, and Baltic airbases.',
    keyChokepoints: ['Suwalki Corridor', 'Bosphorus Black Sea Exit', 'Constanta Littoral Hub'],
  },
  LEVANT: {
    strategicImportance:
      'Volatile junction connecting the Eastern Mediterranean, Jordan-Iraq logistics routes, and key coalition air-defense umbrellas.',
    localGovernments: 'Israel, Jordan, Lebanon, Cyprus, Coalition Med Partners',
    alliedAccessStatus: 'Selective basing under tight host-nation political scrutiny; frequent protest sensitivity.',
    keyChokepoints: ['Eastern Med Gas Basin', 'Bekaa Valley Transit Ridge', 'Northern Corridor Pass'],
  },
  PERSIAN_GULF: {
    strategicImportance:
      'Global hydrocarbon jugular carrying 20% of world petroleum and LNG exports, adjacent to major nuclear breakout sites.',
    localGovernments: 'Bahrain, Qatar, UAE, Kuwait, Oman, Saudi Arabia',
    alliedAccessStatus: '5th Fleet HQ (Bahrain) and Al Udeid air hub active; diplomatic coordination mandatory.',
    keyChokepoints: ['Strait of Hormuz', 'Larak Island Oil Terminal', 'Gulf of Oman Funnel'],
  },
  INDO_PACIFIC: {
    strategicImportance:
      'Carries over $3T in annual commerce and 90% of advanced global semiconductor fabrication capacity along the First Island Chain.',
    localGovernments: 'Japan, Taiwan, Philippines, Australia, Quad Security Partners',
    alliedAccessStatus: 'Strong treaty access across Japan, Guam, Australia, and rotational Philippine strips.',
    keyChokepoints: ['Taiwan Strait', 'Luzon Strait', 'Miyako Passage'],
  },
  KOREAN_PENINSULA: {
    strategicImportance:
      'Most heavily militarized border on Earth; frontline test of U.S. extended nuclear deterrence protecting Seoul and Tokyo.',
    localGovernments: 'Republic of Korea (ROK), Japan (trilateral tracking)',
    alliedAccessStatus: 'Unified U.S.-ROK Combined Forces Command; high host-nation readiness integration.',
    keyChokepoints: ['38th Parallel DMZ', 'Northern Limit Line (West Sea)', 'Busan Deepwater Port'],
  },
  WESTERN_HEMISPHERE: {
    strategicImportance:
      'Protects U.S. Gulf Coast refinery feeds, Panama Canal trade flows, and deepwater Caribbean energy reserves near South America.',
    localGovernments: 'Guyana, Brazil, Colombia, Panama, OAS Regional Bloc',
    alliedAccessStatus: 'SOUTHCOM hubs active in Puerto Rico and Florida; OAS coordination critical to curb backlash.',
    keyChokepoints: ['Essequibo Offshore Block', 'Caribbean Tanker Lanes', 'Panama Canal Approaches'],
  },
};

export const DEFCON_PROFILES: Record<DefconLevel, DefconRuleProfile> = {
  5: {
    level: 5,
    codename: 'FADE OUT',
    readinessPosture: 'Lowest state of military readiness; normal peacetime garrison posture.',
    operationalEffect: 'Baseline AUMF thresholds (52–60% Congress). Minimal Cabinet instability drift.',
    colorTone: 'phosphor',
  },
  4: {
    level: 4,
    codename: 'DOUBLE TAKE',
    readinessPosture: 'Increased intelligence watch and strengthened homeland/theater security.',
    operationalEffect: 'Standard Pentagon starting posture. Active syndicate plots require weekly monitoring.',
    colorTone: 'cyan',
  },
  3: {
    level: 3,
    codename: 'ROUND HOUSE',
    readinessPosture: 'Air Force ready to mobilize in 15 minutes; regional flashpoints active.',
    operationalEffect: 'Lowers Congressional AUMF pass threshold to 46%. Ambitious VPs gain +2 instability drift.',
    colorTone: 'amber',
  },
  2: {
    level: 2,
    codename: 'FAST PACE',
    readinessPosture: 'Next step to nuclear war; strategic triad deployed and ready to launch in 6 hours.',
    operationalEffect: 'Extreme crisis posture. Any further flashpoint escalation risks DEFCON 1 collapse.',
    colorTone: 'orange',
  },
  1: {
    level: 1,
    codename: 'COCKED PISTOL',
    readinessPosture: 'Maximum readiness; nuclear war imminent or in progress.',
    operationalEffect: 'Immediate campaign termination (DEFCON 1 Collapse Legacy Report).',
    colorTone: 'crimson',
  },
};
