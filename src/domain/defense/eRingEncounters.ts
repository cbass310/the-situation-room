/**
 * The Situation Room — "Walk the E-Ring (3/3)" Weekly Hallway RPG Encounters
 * 100% Pure TypeScript (Zero DOM, Canvas, React, Three.js, or Supabase imports).
 * 32 unique off-the-record Pentagon encounters with immediate strategic trade-offs.
 */

import { createSeededRng, formatCalendarStamp, pushCommsMessage, type CommsChannel } from '../../core';
import { adjustStakeholderApproval } from './politics';
import { applySyndicateIntelGain } from './intel';
import type { DefenseGameState, MilitaryBranchId, SyndicateId } from './types';

export interface ERingStatDeltas {
  readiness?: number;
  fatigue?: number;
  pc?: number;
  intel?: number;
  budget?: number;
  alliedTrust?: number;
  potusApproval?: number;
  vpApproval?: number;
  secStateApproval?: number;
  houseApproval?: number;
  senateApproval?: number;
  publicConfidence?: number;
  legacyScore?: number;
  cabinetInstability?: number;
}

export interface ERingChoice {
  id: string;
  label: string;
  hint: string;
  deltas: ERingStatDeltas;
  receipt: string;
  cableChannel?: CommsChannel;
  cableSource?: string;
  cableHeadline?: string;
}

export interface ERingEncounter {
  id: string;
  wing: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  prompt: string;
  choices: ERingChoice[];
}

export const E_RING_MAX_MOVES = 3;

export const E_RING_ENCOUNTERS: readonly ERingEncounter[] = [
  {
    id: 'ering_01',
    wing: 'E-Ring Corridor 3',
    speakerId: 'cjcs-general',
    speakerName: 'Gen. Marcus Vance-Kerr',
    speakerRole: 'Chairman, Joint Chiefs of Staff',
    prompt:
      '"Two minutes off the record, Secretary. Our fighter wings are skipping depot inspections to keep sortie rates high. Give me a quiet green light to pull ten jets off rotation for maintenance."',
    choices: [
      {
        id: 'pull_for_maintenance',
        label: 'Approve the quiet depot pause',
        hint: '+5 Readiness, -5 Fatigue, -2 POTUS',
        deltas: { readiness: 5, fatigue: -5, potusApproval: -2 },
        receipt: 'Airframe reliability climbs immediately; White House barely notices.',
      },
      {
        id: 'hold_tempo',
        label: 'Keep every wing at 100% alert posture',
        hint: '+3 POTUS, +5 Fatigue, -2 Readiness',
        deltas: { potusApproval: 3, fatigue: 5, readiness: -2 },
        receipt: 'Deterrence optics hold steady while ground crews burn overtime.',
      },
    ],
  },
  {
    id: 'ering_02',
    wing: 'River Entrance Courtyard',
    speakerId: 'stakeholder-vp',
    speakerName: 'Vice President Claire Halvorsen',
    speakerRole: 'Vice President',
    prompt:
      '"Walking to the motorcade—Senate moderates are whispering about our theater tempo. Give me one clean talking point I can drop on tonight’s donor call."',
    choices: [
      {
        id: 'share_intel_win',
        label: 'Share an unclassified Space Force intel milestone',
        hint: '+4 PC, +5 VP, -2 Intel OPSEC',
        deltas: { pc: 4, vpApproval: 5, intel: -2 },
        receipt: 'The VP works the room smoothly and buys you breathing space on the Hill.',
      },
      {
        id: 'stay_tight_lipped',
        label: 'Tell her operational briefings stay strictly inside the SCIF',
        hint: '+3 Senate, +3 Legacy, -4 VP',
        deltas: { senateApproval: 3, legacyScore: 3, vpApproval: -4 },
        receipt: 'She smiles coldly, noting your institutional discipline.',
      },
    ],
  },
  {
    id: 'ering_03',
    wing: 'Secretary’s Secure Elevator',
    speakerId: 'stakeholder-secstate',
    speakerName: 'Secretary Julian Mercer',
    speakerRole: 'Secretary of State',
    prompt:
      '"Just off a secure line with Berlin and Tokyo. They want reassurance we won’t spring another surprise strike without a 12-hour embassy heads-up."',
    choices: [
      {
        id: 'commit_heads_up',
        label: 'Commit to 12-hour allied heads-up on non-urgent ops',
        hint: '+6 Allied Trust, +5 SecState, -2 PC',
        deltas: { alliedTrust: 6, secStateApproval: 5, pc: -2 },
        receipt: 'Allied defense ministers visibly exhale inside Brussels.',
      },
      {
        id: 'reserve_surprise',
        label: 'Reserve absolute U.S. unilateral freedom',
        hint: '+4 POTUS, -4 SecState, -3 Allied Trust',
        deltas: { potusApproval: 4, secStateApproval: -4, alliedTrust: -3 },
        receipt: 'Mercer pockets his notebook quietly—coalition friction inches higher.',
      },
    ],
  },
  {
    id: 'ering_04',
    wing: 'Press Briefing Ante-Room',
    speakerId: 'press-corps',
    speakerName: 'Hannah Lindqvist',
    speakerRole: 'GNN Pentagon Correspondent',
    prompt:
      '"Off the record: I have a draft story claiming syndicate smuggling drones doubled last week. Give me context before I go live at the top of the hour."',
    choices: [
      {
        id: 'confirm_with_nuance',
        label: 'Brief the real intercept numbers on background',
        hint: '+5 Public Confidence, +3 GNN poise, -2 POTUS',
        deltas: { publicConfidence: 5, potusApproval: -2 },
        receipt: 'GNN runs a balanced package crediting U.S. interdiction rates.',
        cableChannel: 'GNN',
        cableSource: 'GNN WORLD',
        cableHeadline: 'Pentagon background briefing confirms sharp uptick in interdicted syndicate drones.',
      },
      {
        id: 'plant_counter_leak',
        label: 'Redirect her toward an upcoming allied naval surge',
        hint: '+4 PC, +3 Allied Trust, -3 SecState',
        deltas: { pc: 4, alliedTrust: 3, secStateApproval: -3 },
        receipt: 'The headline pivots to coalition deterrence instead of smuggling spikes.',
        cableChannel: 'GNN',
        cableSource: 'GNN WORLD',
        cableHeadline: 'BREAKING: Sources say expanded allied naval patrols slated for contested straits.',
      },
      {
        id: 'no_comment',
        label: 'Stonewall with a brisk "no comment"',
        hint: '+2 Intel, -4 Public Confidence',
        deltas: { intel: 2, publicConfidence: -4 },
        receipt: 'GNN fills the vacuum with speculating former generals.',
      },
    ],
  },
  {
    id: 'ering_05',
    wing: 'Executive Mess — Booth 4',
    speakerId: 'press-corps',
    speakerName: 'Bret Halston',
    speakerRole: 'PNN Defense Analyst',
    prompt:
      '"Our 8 PM audience loves seeing American muscle. Off camera—are we loosening ROE on the next strike, or letting lawyers run the war?"',
    choices: [
      {
        id: 'talk_tough',
        label: 'Signal "all kinetic options remain hot on the table"',
        hint: '+4 PC, +4 POTUS, -3 Allied Trust',
        deltas: { pc: 4, potusApproval: 4, alliedTrust: -3 },
        receipt: 'PNN runs a glowing segment praising Pentagon resolve.',
        cableChannel: 'PNN',
        cableSource: 'PNN PRIME',
        cableHeadline: 'Pentagon insider signals zero hesitation against hostile syndicate targets!',
      },
      {
        id: 'emphasize_precision',
        label: 'Stress lethal precision paired with lawful discipline',
        hint: '+3 Legacy, +3 Allied Trust',
        deltas: { legacyScore: 3, alliedTrust: 3 },
        receipt: 'Halston nods—less sensational, far safer diplomatically.',
      },
    ],
  },
  {
    id: 'ering_06',
    wing: 'Mall Entrance Coffee Kiosk',
    speakerId: 'press-corps',
    speakerName: 'Devon Albright',
    speakerRole: 'MS-NOW Capitol Desk',
    prompt:
      '"Congressional aides say the Pentagon is stretching War Powers notification windows. Care to walk me through your legal posture?"',
    choices: [
      {
        id: 'offer_hill_brief',
        label: 'Promise a fresh briefing to Armed Services staffers',
        hint: '+5 Senate, +4 House, -2 PC',
        deltas: { senateApproval: 5, houseApproval: 4, pc: -2 },
        receipt: 'MS-NOW credits your openness with constitutional oversight.',
        cableChannel: 'MS-NOW',
        cableSource: 'MS-NOW DESK',
        cableHeadline: 'SecDef pledges expanded War Powers legal briefing to bipartisan Hill staff.',
      },
      {
        id: 'push_back',
        label: 'Assert the Department follows every letter of statute',
        hint: '+3 POTUS, -4 Senate',
        deltas: { potusApproval: 3, senateApproval: -4 },
        receipt: 'Watchdog hosts sharpen their evening monologues.',
      },
    ],
  },
  {
    id: 'ering_07',
    wing: 'CIA Liaison Annex',
    speakerId: 'dni-director',
    speakerName: 'Director Priya Subramanian',
    speakerRole: 'CIA / IC Liaison',
    prompt:
      '"Our station just picked up a half-burned courier ledger pointing to a syndicate bank switch. Want to spend $1.5B buying the rest of the cipher?"',
    choices: [
      {
        id: 'buy_cipher',
        label: 'Fund the covert purchase immediately',
        hint: '+10% Intel, -$1.5B Budget',
        deltas: { intel: 10, budget: -1.5 },
        receipt: 'Encrypted routing tables crack open within six hours.',
      },
      {
        id: 'pass_for_now',
        label: 'Decline—wait for free orbital corroboration',
        hint: '+2% Intel, $0 spent',
        deltas: { intel: 2 },
        receipt: 'Treasury stays protected; analysts work the slow route.',
      },
    ],
  },
  {
    id: 'ering_08',
    wing: 'Corridor 8 — Tank Approach',
    speakerId: 'stakeholder-senate',
    speakerName: 'Sen. Patricia Morales',
    speakerRole: 'Chair, Senate Armed Services',
    prompt:
      '"Before tomorrow’s hearing, give me clarity: are you going to protect Space Force launch funding from House trimmers?"',
    choices: [
      {
        id: 'protect_space',
        label: 'Pledge full support for orbital ISR funding',
        hint: '+6 Senate, +4% Intel, -3 House',
        deltas: { senateApproval: 6, intel: 4, houseApproval: -3 },
        receipt: 'Morales beams—your Senate firewall gets visibly thicker.',
      },
      {
        id: 'defer_to_audit',
        label: 'Commit to competitive cost-per-launch audits first',
        hint: '+5 House, +$2B Budget',
        deltas: { houseApproval: 5, budget: 2 },
        receipt: 'Fiscal watchdogs appreciate your budget discipline.',
      },
    ],
  },
  {
    id: 'ering_09',
    wing: 'Space Force Wing',
    speakerId: 'dni-director',
    speakerName: 'Gen. B. Chance Callahan',
    speakerRole: 'Chief of Space Operations',
    prompt:
      '"Commercial satellite operators are offering spare thermal imagery at a deep discount for 30 days. Just needs your signature."',
    choices: [
      {
        id: 'sign_commercial',
        label: 'Sign the rapid commercial ISR tasking order',
        hint: '+8% Intel, -$1B Budget',
        deltas: { intel: 8, budget: -1 },
        receipt: 'Fresh synthetic-aperture radar frames flood the watch floor.',
      },
      {
        id: 'stick_to_mil',
        label: 'Rely strictly on sovereign military sats',
        hint: '+2 Readiness, no cost',
        deltas: { readiness: 2 },
        receipt: 'Zero vendor exposure; coverage grows modestly.',
      },
    ],
  },
  {
    id: 'ering_10',
    wing: 'Navy Corridor — Ring D',
    speakerId: 'cjcs-general',
    speakerName: 'Adm. Katherine V. Lindholm',
    speakerRole: 'Chief of Naval Operations',
    prompt:
      '"Our forward destroyer crews have been eating double watches for a month. Authorize an emergency port-call rest swap with an allied frigate?"',
    choices: [
      {
        id: 'authorize_port_call',
        label: 'Approve the 72-hour allied swap & crew rest',
        hint: '-7 Fatigue, +4 Allied Trust',
        deltas: { fatigue: -7, alliedTrust: 4 },
        receipt: 'Sailors exhale; coalition interoperability scores a quiet win.',
      },
      {
        id: 'stay_on_station',
        label: 'Keep U.S. hulls on station without relief',
        hint: '+3 Readiness, +5 Fatigue',
        deltas: { readiness: 3, fatigue: 5 },
        receipt: 'Visible deterrence stays unbroken at the cost of weary watches.',
      },
    ],
  },
  {
    id: 'ering_11',
    wing: 'Air Force Ring E',
    speakerId: 'cjcs-general',
    speakerName: 'Gen. David K. Mercer-Hill',
    speakerRole: 'Chief of Staff, Air Force',
    prompt:
      '"Our stealth tanker pilots discovered a shortcut wind-corridor shave cutting fuel burn in theater. Want me to put the $2B savings into spare parts?"',
    choices: [
      {
        id: 'fund_spares',
        label: 'Reinvest savings straight into readiness spares',
        hint: '+6 Readiness, +$1B Budget',
        deltas: { readiness: 6, budget: 1 },
        receipt: 'Mission-capable rates jump across three tanker squadrons.',
      },
      {
        id: 'return_to_treasury',
        label: 'Bank the full savings for Treasury headroom',
        hint: '+$2.5B Budget, +3 House',
        deltas: { budget: 2.5, houseApproval: 3 },
        receipt: 'House Appropriations logs a rare Pentagon efficiency win.',
      },
    ],
  },
  {
    id: 'ering_12',
    wing: 'Marine Corps Annex',
    speakerId: 'cjcs-general',
    speakerName: 'Gen. Rafael O. Delgado',
    speakerRole: 'Commandant, Marine Corps',
    prompt:
      '"MARSOC wants to run a surprise night boarding drill alongside allied commandos this week. Great sharpness, modest bruises."',
    choices: [
      {
        id: 'greenlight_drill',
        label: 'Greenlight the combined night-boarding drill',
        hint: '+5 Readiness, +4 Allied Trust, +3 Fatigue',
        deltas: { readiness: 5, alliedTrust: 4, fatigue: 3 },
        receipt: 'Raiders shave 90 seconds off ship-clearing assault times.',
      },
      {
        id: 'daylight_tabletop',
        label: 'Keep it to a low-wear simulator session',
        hint: '-4 Fatigue, +2 Readiness',
        deltas: { fatigue: -4, readiness: 2 },
        receipt: 'Platoon commanders sharpen comms while keeping bodies fresh.',
      },
    ],
  },
  {
    id: 'ering_13',
    wing: 'Army Ring E Hallway',
    speakerId: 'cjcs-general',
    speakerName: 'Gen. Robert A. Kowalski',
    speakerRole: 'Chief of Staff, Army',
    prompt:
      '"82nd Airborne asks if they can pre-stage mobile Patriot radars at an allied airfield for rapid crisis surge."',
    choices: [
      {
        id: 'prestage_patriot',
        label: 'Approve quiet forward Patriot pre-staging',
        hint: '+5 Readiness, +4 Allied Trust, -$1B',
        deltas: { readiness: 5, alliedTrust: 4, budget: -1 },
        receipt: 'Host-nation generals toast the umbrella expansion.',
      },
      {
        id: 'hold_in_conus',
        label: 'Keep batteries in CONUS strategic reserve',
        hint: '+3 POTUS, -$0 spent',
        deltas: { potusApproval: 3 },
        receipt: 'Homeland footprint stays compact and flexible.',
      },
    ],
  },
  {
    id: 'ering_14',
    wing: 'Pentagon Inner Courtyard',
    speakerId: 'secdef-player',
    speakerName: 'Deputy Chief of Staff',
    speakerRole: 'Office of the Secretary',
    prompt:
      '"House staffers just floated sneaking a tiny $3B cyber-hardening rider into tomorrow’s consent calendar if you spend a few calls tonight."',
    choices: [
      {
        id: 'work_phones',
        label: 'Spend 30 minutes calling committee chiefs',
        hint: '+$3B Budget, +4 House, -2 PC',
        deltas: { budget: 3, houseApproval: 4, pc: -2 },
        receipt: 'Clean rider slips through with bipartisan voice approval.',
      },
      {
        id: 'save_capital',
        label: 'Save your political chips for the next AUMF fight',
        hint: '+4 PC',
        deltas: { pc: 4 },
        receipt: 'You keep your powder dry for bigger Capitol Hill battles.',
      },
    ],
  },
  {
    id: 'ering_15',
    wing: 'National Military Command Center',
    speakerId: 'dni-director',
    speakerName: 'Watch Officer Col. Sato',
    speakerRole: 'NMCC Night Desk',
    prompt:
      '"An encrypted burst transmission just pinged between two hostile syndicate financiers—we can triangulate it hard or stay quiet and listen."',
    choices: [
      {
        id: 'stay_quiet_listen',
        label: 'Passive collect — let them talk all night',
        hint: '+9% Intel',
        deltas: { intel: 9 },
        receipt: 'Three hours of sloppy voice traffic drop straight into your dossiers.',
      },
      {
        id: 'ping_scare',
        label: 'Disrupt the burst with cyber interference',
        hint: '+4 PC, +3% Intel, +2 Public Confidence',
        deltas: { pc: 4, intel: 3, publicConfidence: 2 },
        receipt: 'Hostile couriers scramble assuming their radios are burnt.',
      },
    ],
  },
  {
    id: 'ering_16',
    wing: 'General Counsel Office',
    speakerId: 'stakeholder-house',
    speakerName: 'Senior DoD Counsel',
    speakerRole: 'Office of General Counsel',
    prompt:
      '"Want me to circulate a clean bipartisan memo documenting our strict adherence to the Law of Armed Conflict across recent ops?"',
    choices: [
      {
        id: 'circulate_memo',
        label: 'Distribute to Senate, House & allied legal attachés',
        hint: '+5 Senate, +4 Allied Trust, +3 Legacy',
        deltas: { senateApproval: 5, alliedTrust: 4, legacyScore: 3 },
        receipt: 'Legal scholars praise the Department’s institutional transparency.',
      },
      {
        id: 'keep_internal',
        label: 'File it strictly as internal doctrine',
        hint: '+2 Readiness',
        deltas: { readiness: 2 },
        receipt: 'Commanders appreciate zero external paperwork.',
      },
    ],
  },
  {
    id: 'ering_17',
    wing: 'West Wing Secure Phone Booth',
    speakerId: 'stakeholder-potus',
    speakerName: 'White House Chief of Staff',
    speakerRole: 'West Wing Liaison',
    prompt:
      '"Quick check-in from the Oval: POTUS wants one good-news defense headline before the morning jobs report hits."',
    choices: [
      {
        id: 'release_rd_milestone',
        label: 'Clear a press release on our latest modernization win',
        hint: '+5 POTUS, +3 Public Confidence, -2% Intel',
        deltas: { potusApproval: 5, publicConfidence: 3, intel: -2 },
        receipt: 'Morning shows carry upbeat American defense-tech footage.',
      },
      {
        id: 'decline_pr_rush',
        label: 'Hold the release until operational tests finish cleanly',
        hint: '+4 Legacy, -3 POTUS',
        deltas: { legacyScore: 4, potusApproval: -3 },
        receipt: 'Engineers thank you for refusing premature hype.',
      },
    ],
  },
  {
    id: 'ering_18',
    wing: 'Logistics & Acquisition Wing',
    speakerId: 'stakeholder-house',
    speakerName: 'Undersecretary for Acquisition',
    speakerRole: 'Pentagon AT&L',
    prompt:
      '"A small robotics startup just offered to dump 100 surplus recon quadcopters into our depot at scrap cost."',
    choices: [
      {
        id: 'buy_surplus',
        label: 'Scoop up the lot for rapid theater recon',
        hint: '+6% Intel, +3 Readiness, -$0.5B',
        deltas: { intel: 6, readiness: 3, budget: -0.5 },
        receipt: 'Marine and Army scouts cheer the instant drone surge.',
      },
      {
        id: 'standard_bid',
        label: 'Route it through full standard acquisition review',
        hint: '+3 House, +2 Legacy',
        deltas: { houseApproval: 3, legacyScore: 2 },
        receipt: 'Clean procurement optics satisfy Inspector General auditors.',
      },
    ],
  },
  {
    id: 'ering_19',
    wing: 'Heritage Corridor',
    speakerId: 'cjcs-general',
    speakerName: 'Command Sgt. Maj. Brooks',
    speakerRole: 'Senior Enlisted Advisor',
    prompt:
      '"Troops notice when the Secretary walks the dining facility unannounced. Got 20 minutes to shake hands with night-shift watchstanders?"',
    choices: [
      {
        id: 'visit_watchstanders',
        label: 'Grab a tray and eat with the night shift',
        hint: '-6 Fatigue, +5 Readiness, +4 Legacy',
        deltas: { fatigue: -6, readiness: 5, legacyScore: 4 },
        receipt: 'Morale across the basement watch floor climbs overnight.',
      },
      {
        id: 'skip_for_memos',
        label: 'Stay upstairs clearing your briefing stack',
        hint: '+3 PC',
        deltas: { pc: 3 },
        receipt: 'Two tricky Capitol Hill memos get signed ahead of schedule.',
      },
    ],
  },
  {
    id: 'ering_20',
    wing: 'Foreign Liaison Wing',
    speakerId: 'stakeholder-secstate',
    speakerName: 'NATO Military Attaché',
    speakerRole: 'Brussels Delegation',
    prompt:
      '"Three European partners want to fold their naval patrol feeds straight into our unclassified maritime picture."',
    choices: [
      {
        id: 'integrate_feeds',
        label: 'Integrate the allied maritime sensor feeds',
        hint: '+7% Intel, +5 Allied Trust',
        deltas: { intel: 7, alliedTrust: 5 },
        receipt: 'Blind spots across the Mediterranean and Red Sea shrink overnight.',
      },
      {
        id: 'read_only_access',
        label: 'Accept their feeds without reciprocal data sharing',
        hint: '+4% Intel, -2 Allied Trust',
        deltas: { intel: 4, alliedTrust: -2 },
        receipt: 'Useful data flows in, though Brussels notes the asymmetry.',
      },
    ],
  },
  {
    id: 'ering_21',
    wing: 'Medical Readiness Suite',
    speakerId: 'cjcs-general',
    speakerName: 'Surgeon General Adm. Patel',
    speakerRole: 'Defense Health Agency',
    prompt:
      '"Early sleep-deficit data flags elevated fatigue among forward cyber and drone operators. Can we expand shift relief teams?"',
    choices: [
      {
        id: 'expand_relief',
        label: 'Fund rotating relief teams ($1B)',
        hint: '-9 Fatigue, +4 Readiness, -$1B',
        deltas: { fatigue: -9, readiness: 4, budget: -1 },
        receipt: 'Error rates plummet across 24/7 watch floors.',
      },
      {
        id: 'coffee_and_grit',
        label: 'Defer expansion until next quarter',
        hint: '+$0 spent, +2 Fatigue',
        deltas: { fatigue: 2 },
        receipt: 'Budget untouched, though analysts look increasingly wired.',
      },
    ],
  },
  {
    id: 'ering_22',
    wing: 'Inspector General Alcove',
    speakerId: 'stakeholder-senate',
    speakerName: 'Deputy Inspector General',
    speakerRole: 'DoD IG',
    prompt:
      '"A tiny travel-voucher scandal involving a contractor is brewing—we can clean house quietly today or wait for the Sunday papers."',
    choices: [
      {
        id: 'clean_house_now',
        label: 'Issue immediate suspension & public transparency note',
        hint: '+5 Public Confidence, +4 Senate, +2 Legacy',
        deltas: { publicConfidence: 5, senateApproval: 4, legacyScore: 2 },
        receipt: 'Story dies in four hours with editors praising your swiftness.',
      },
      {
        id: 'keep_routine',
        label: 'Let normal HR channels handle it next month',
        hint: '+2 PC, -3 Public Confidence',
        deltas: { pc: 2, publicConfidence: -3 },
        receipt: 'Minor snark surfaces on Capitol Hill blogs.',
      },
    ],
  },
  {
    id: 'ering_23',
    wing: 'Cyber Command Video Hub',
    speakerId: 'dni-director',
    speakerName: 'Gen. Elena Ortiz',
    speakerRole: 'CYBERCOM Deputy',
    prompt:
      '"We caught a syndicate phishing wave targeting retired U.S. officers. Want us to sinkhole their domain or turn it into a honey-pot?"',
    choices: [
      {
        id: 'honeypot_trace',
        label: 'Run a silent honey-pot tracing their operators',
        hint: '+10% Intel, -2 Public Confidence',
        deltas: { intel: 10, publicConfidence: -2 },
        receipt: 'Counter-cyber analysts map two brand-new proxy relay hubs.',
      },
      {
        id: 'sinkhole_protect',
        label: 'Kill the domain instantly to protect veterans',
        hint: '+5 Public Confidence, +3 Legacy',
        deltas: { publicConfidence: 5, legacyScore: 3 },
        receipt: 'Veterans groups applaud rapid homeland cyber protection.',
      },
    ],
  },
  {
    id: 'ering_24',
    wing: 'Joint Staff War Games Cell',
    speakerId: 'cjcs-general',
    speakerName: 'Dr. Henry Alcott',
    speakerRole: 'Net Assessment Director',
    prompt:
      '"My red-team just finished simulating a dual-theater blockade shock. Want the sober 10-minute briefing before the Cabinet sees it?"',
    choices: [
      {
        id: 'take_briefing',
        label: 'Sit through the red-team post-mortem now',
        hint: '+5 Readiness, +3 PC, +2 Legacy',
        deltas: { readiness: 5, pc: 3, legacyScore: 2 },
        receipt: 'You spot two logistics bottlenecks before any enemy can.',
      },
      {
        id: 'forward_to_staff',
        label: 'Have deputies summarize it in one slide',
        hint: '+2% Intel',
        deltas: { intel: 2 },
        receipt: 'You reclaim an hour for Hill calls.',
      },
    ],
  },
  {
    id: 'ering_25',
    wing: 'Cabinet Room Back-Door',
    speakerId: 'stakeholder-vp',
    speakerName: 'NSC Legal Advisor',
    speakerRole: 'National Security Council',
    prompt:
      '"Tensions between the President and Cabinet hawks spiked this morning. Spending a quiet moment smoothing ruffled feathers could cool 25th chatter."',
    choices: [
      {
        id: 'cool_cabinet',
        label: 'Host an informal unity coffee with VP & SecState',
        hint: '-7 Cabinet Instability, +4 VP, +3 SecState',
        deltas: { cabinetInstability: -7, vpApproval: 4, secStateApproval: 3 },
        receipt: 'Tempers drop noticeably across the entire NSC team.',
      },
      {
        id: 'stay_above_fray',
        label: 'Avoid palace politics entirely',
        hint: '+3 PC',
        deltas: { pc: 3 },
        receipt: 'You keep clear hands on military readiness.',
      },
    ],
  },
  {
    id: 'ering_26',
    wing: 'Capitol Hill Shuttle Bay',
    speakerId: 'stakeholder-house',
    speakerName: 'Speaker Denise Okafor’s Aide',
    speakerRole: 'House Leadership Liaison',
    prompt:
      '"Speaker Okafor appreciates when Pentagon chiefs don’t ambush her with budget news on Twitter. Want to give her a courtesy call on QTR spending?"',
    choices: [
      {
        id: 'make_call',
        label: 'Place the courtesy call right now',
        hint: '+6 House, +3 PC',
        deltas: { houseApproval: 6, pc: 3 },
        receipt: 'Goodwill banked directly with the appropriations gavel.',
      },
      {
        id: 'email_only',
        label: 'Send a brief formal letter instead',
        hint: '+2 Senate',
        deltas: { senateApproval: 2 },
        receipt: 'By-the-book protocol noted without burning time.',
      },
    ],
  },
  {
    id: 'ering_27',
    wing: 'Pentagon Helipad Apron',
    speakerId: 'stakeholder-secstate',
    speakerName: 'Ambassador Mei-Ling Zhou',
    speakerRole: 'Indo-Pacific Special Envoy',
    prompt:
      '"Japan and Australia ask whether we’d sponsor a joint undersea-cable security symposium next month."',
    choices: [
      {
        id: 'sponsor_summit',
        label: 'Sponsor & keynote the allied symposium',
        hint: '+6 Allied Trust, +4 Legacy, -$0.5B',
        deltas: { alliedTrust: 6, legacyScore: 4, budget: -0.5 },
        receipt: 'Regional trust surges across the First Island Chain.',
      },
      {
        id: 'send_deputy',
        label: 'Delegate attendance to a deputy assistant secretary',
        hint: '+2 Readiness',
        deltas: { readiness: 2 },
        receipt: 'Steady presence with zero travel drain.',
      },
    ],
  },
  {
    id: 'ering_28',
    wing: 'Procurement Innovation Lab',
    speakerId: 'cjcs-general',
    speakerName: 'DIU Director Maya Lin',
    speakerRole: 'Defense Innovation Unit',
    prompt:
      '"A small team built an AI translation plugin that parses hostile syndicate radio chatter 4× faster—needs a quick $0.8B integration waiver."',
    choices: [
      {
        id: 'approve_ai_plugin',
        label: 'Fast-track the SIGINT translation plugin',
        hint: '+9% Intel, -$0.8B Budget',
        deltas: { intel: 9, budget: -0.8 },
        receipt: 'Analysts begin spotting courier meet-ups hours earlier.',
      },
      {
        id: 'pilot_only',
        label: 'Approve a zero-cost 14-day sandbox trial',
        hint: '+4% Intel',
        deltas: { intel: 4 },
        receipt: 'Promising results without dipping into operational cash.',
      },
    ],
  },
  {
    id: 'ering_29',
    wing: 'South Parking Security Gate',
    speakerId: 'press-corps',
    speakerName: 'Sora Takahashi',
    speakerRole: 'Allied Defense Correspondent',
    prompt:
      '"European readers worry American domestic politics could interrupt forward deterrence. Any calming quote I can print verbatim?"',
    choices: [
      {
        id: 'ironclad_quote',
        label: '"Our treaty commitments are written in steel, not polls."',
        hint: '+6 Allied Trust, +3 Legacy, -2 POTUS',
        deltas: { alliedTrust: 6, legacyScore: 3, potusApproval: -2 },
        receipt: 'Front pages from London to Tokyo echo your steady line.',
        cableChannel: 'GNN',
        cableSource: 'GNN WORLD',
        cableHeadline: 'SecDef reassures jittery allies: U.S. treaty commitments "written in steel."',
      },
      {
        id: 'burden_share_quote',
        label: '"Allies who invest boldly always find America beside them."',
        hint: '+4 POTUS, +3 House, +2 Allied Trust',
        deltas: { potusApproval: 4, houseApproval: 3, alliedTrust: 2 },
        receipt: 'Balanced framing satisfies both Washington and NATO.',
      },
    ],
  },
  {
    id: 'ering_30',
    wing: 'Historical Hall of Heroes',
    speakerId: 'secdef-player',
    speakerName: 'Former SecDef Mentor',
    speakerRole: 'Private Alumni Visit',
    prompt:
      '"An elder statesman who sat in your chair twenty years ago drops by: \'Remember, son—Congress forgets your bad memos, but history never forgets an unlawful war.\'"',
    choices: [
      {
        id: 'heed_counsel',
        label: 'Thank him and commit to steady constitutional balance',
        hint: '+5 Legacy, +4 Senate, -3 Cabinet Instability',
        deltas: { legacyScore: 5, senateApproval: 4, cabinetInstability: -3 },
        receipt: 'A quiet grounding moment amidst the roaring E-Ring.',
      },
      {
        id: 'debate_new_era',
        label: 'Argue modern hybrid threats demand faster executive action',
        hint: '+5 PC, +3 POTUS',
        deltas: { pc: 5, potusApproval: 3 },
        receipt: 'He chuckles—noting every Secretary believes their crisis is unique.',
      },
    ],
  },
  {
    id: 'ering_31',
    wing: 'Defense Intelligence Vault',
    speakerId: 'dni-director',
    speakerName: 'DIA Analyst Chief',
    speakerRole: 'Defense Intelligence Agency',
    prompt:
      '"Our analysts think one of the active syndicates is masking radar stations inside fishing trawlers. Want to task a Navy recon pass?"',
    choices: [
      {
        id: 'task_recon_pass',
        label: 'Task covert maritime recon sweep',
        hint: '+8% Intel, +2 Fatigue',
        deltas: { intel: 8, fatigue: 2 },
        receipt: 'Patrol aircraft snap crystal-clear photos of concealed antennas.',
      },
      {
        id: 'cross_check_archives',
        label: 'Cross-check existing satellite archives first',
        hint: '+5% Intel',
        deltas: { intel: 5 },
        receipt: 'Analysts flag three repeat transponder patterns safely.',
      },
    ],
  },
  {
    id: 'ering_32',
    wing: 'E-Ring Rotunda Balcony',
    speakerId: 'stakeholder-senate',
    speakerName: 'Leader Thomas Caldwell',
    speakerRole: 'Senate Majority Leader',
    prompt:
      '"Catching a breather? Keep your casualty numbers disciplined and your briefs straight—that’s how a Secretary outlasts a single President."',
    choices: [
      {
        id: 'pledge_candor',
        label: '"You’ll always get the unvarnished truth from my desk."',
        hint: '+6 Senate, +4 Legacy, +3 PC',
        deltas: { senateApproval: 6, legacyScore: 4, pc: 3 },
        receipt: 'Caldwell clasps your shoulder—bipartisan holdover odds climb.',
      },
      {
        id: 'stay_modest',
        label: '"Just focused on keeping the troops sharp this week."',
        hint: '+4 Readiness, +3 Public Confidence',
        deltas: { readiness: 4, publicConfidence: 3 },
        receipt: 'A classic humble line that plays well everywhere in Washington.',
      },
    ],
  },
];

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, Math.round(v)));

export function getERingMovesLeft(state: DefenseGameState): number {
  return state.eRingMovesLeft ?? E_RING_MAX_MOVES;
}

export function drawERingEncounter(state: DefenseGameState): ERingEncounter {
  const seen = new Set(state.seenERingIds ?? []);
  let pool = E_RING_ENCOUNTERS.filter((e) => !seen.has(e.id));
  if (pool.length === 0) pool = [...E_RING_ENCOUNTERS];
  const rng = createSeededRng(
    state.seed ^ (state.calendar.totalWeek * 1009) ^ (getERingMovesLeft(state) * 439)
  );
  return rng.pick(pool);
}

export function applyERingChoice(
  state: DefenseGameState,
  encounter: ERingEncounter,
  choiceId: string
): { nextState: DefenseGameState; receipt: string; deltas: ERingStatDeltas } {
  const choice = encounter.choices.find((c) => c.id === choiceId) ?? encounter.choices[0];
  const d = choice.deltas;

  let nextAdmin = { ...state.administration };
  if (d.potusApproval) nextAdmin = adjustStakeholderApproval(nextAdmin, 'POTUS', d.potusApproval);
  if (d.vpApproval) nextAdmin = adjustStakeholderApproval(nextAdmin, 'VP', d.vpApproval);
  if (d.secStateApproval) nextAdmin = adjustStakeholderApproval(nextAdmin, 'SEC_STATE', d.secStateApproval);
  if (d.houseApproval) nextAdmin = adjustStakeholderApproval(nextAdmin, 'HOUSE', d.houseApproval);
  if (d.senateApproval) nextAdmin = adjustStakeholderApproval(nextAdmin, 'SENATE', d.senateApproval);
  if (d.cabinetInstability) {
    nextAdmin = {
      ...nextAdmin,
      cabinetInstability: clamp(nextAdmin.cabinetInstability + d.cabinetInstability, 0, 100),
    };
  }

  const nextBranches = { ...state.branches };
  if (d.readiness || d.fatigue) {
    (Object.keys(nextBranches) as MilitaryBranchId[]).forEach((bId) => {
      nextBranches[bId] = {
        ...nextBranches[bId],
        readiness: clamp(nextBranches[bId].readiness + (d.readiness ?? 0), 10, 100),
        fatigue: clamp(nextBranches[bId].fatigue + (d.fatigue ?? 0), 0, 100),
      };
    });
  }

  const nextSyndicates = { ...state.syndicates };
  if (d.intel) {
    (Object.keys(nextSyndicates) as SyndicateId[]).forEach((sId) => {
      if (!nextSyndicates[sId].dismantled) {
        nextSyndicates[sId] = applySyndicateIntelGain(nextSyndicates[sId], d.intel!).updated;
      }
    });
  }

  const nextLedger = d.budget
    ? {
        ...state.ledger,
        balance: Math.round((state.ledger.balance + d.budget) * 100) / 100,
      }
    : state.ledger;

  const stamp = formatCalendarStamp(state.calendar);
  let nextComms = state.comms;
  if (choice.cableHeadline) {
    nextComms = pushCommsMessage(nextComms, {
      week: state.calendar.totalWeek,
      stamp,
      priority: 'ROUTINE',
      category: 'MEDIA',
      channel: choice.cableChannel ?? 'CLASSIFIED',
      source: choice.cableSource ?? encounter.speakerRole.toUpperCase(),
      headline: choice.cableHeadline,
    });
  } else {
    nextComms = pushCommsMessage(nextComms, {
      week: state.calendar.totalWeek,
      stamp,
      priority: 'ROUTINE',
      category: 'POLITICS',
      channel: 'CLASSIFIED',
      source: `E-RING · ${encounter.wing.toUpperCase()}`,
      headline: `${encounter.speakerName}: ${choice.receipt}`,
    });
  }

  const prevSeen = state.seenERingIds ?? [];
  const nextSeen = prevSeen.includes(encounter.id)
    ? prevSeen
    : [...prevSeen.slice(-28), encounter.id];

  const movesLeft = Math.max(0, getERingMovesLeft(state) - 1);

  return {
    receipt: choice.receipt,
    deltas: d,
    nextState: {
      ...state,
      ledger: nextLedger,
      comms: nextComms,
      politicalCapital: clamp(state.politicalCapital + (d.pc ?? 0), 0, 100),
      alliedTrust: clamp(state.alliedTrust + (d.alliedTrust ?? 0), 0, 100),
      publicConfidence: clamp(state.publicConfidence + (d.publicConfidence ?? 0), 0, 100),
      legacyScore: clamp(state.legacyScore + (d.legacyScore ?? 0), 0, 100),
      administration: nextAdmin,
      branches: nextBranches,
      syndicates: nextSyndicates,
      eRingMovesLeft: movesLeft,
      seenERingIds: nextSeen,
    },
  };
}
