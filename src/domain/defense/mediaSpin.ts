/**
 * The Situation Room — 3-Network Cable Spin Generator
 * 100% Pure TypeScript (Zero DOM, Canvas, React, Three.js, or Supabase imports).
 * Generates contrasting GNN, PNN, and MS-NOW reactions to the same event.
 */

import { pushCommsBatch, type CommsFeedState, type CommsPriority } from '../../core';

export interface CableSpinContext {
  week: number;
  stamp: string;
  eventKind: 'OPERATION' | 'WAR_POWERS' | 'DILEMMA' | 'FLASHPOINT' | 'HEARING' | 'REBRAND';
  subject: string;
  regionName?: string;
  branchShort?: string;
  isAggressive?: boolean;
  isSuccess?: boolean;
  isViolation?: boolean;
  deptCode?: 'DoD' | 'DoW';
}

export function pushThreeNetworkSpin(
  comms: CommsFeedState,
  ctx: CableSpinContext
): CommsFeedState {
  const priority: CommsPriority =
    ctx.eventKind === 'FLASHPOINT' || ctx.isViolation
      ? 'FLASHPOINT'
      : ctx.eventKind === 'OPERATION'
      ? 'PRIORITY'
      : 'ROUTINE';

  const deptLabel = ctx.deptCode === 'DoW' ? 'Dept. of War' : 'Pentagon';
  const region = ctx.regionName ?? 'overseas theater';
  const branch = ctx.branchShort ?? 'joint forces';

  let gnn = '';
  let pnn = '';
  let msnow = '';

  switch (ctx.eventKind) {
    case 'OPERATION':
      if (ctx.isSuccess) {
        gnn = `BREAKING: ${deptLabel} confirms ${branch} action in ${region} (${ctx.subject}); allied capitals monitor fallout.`;
        pnn = ctx.isAggressive
          ? `PEACE THROUGH STRENGTH: ${branch} hammers targets in ${region}—hostile networks stunned!`
          : `MISSION ACCOMPLISHED: ${deptLabel} scores surgical win in ${region} with disciplined execution.`;
        msnow = ctx.isAggressive
          ? `OVERSIGHT WATCH: Lawmakers question aggressive ROE & collateral toll after ${region} strike.`
          : `ANALYSTS: Tactical win in ${region} buys breathing room, but Congressional AUMF questions linger.`;
      } else {
        gnn = `DEVELOPING: ${deptLabel} acknowledges setbacks during ${ctx.subject} in ${region}; readiness under review.`;
        pnn = `WHO BLINKED? Critics demand answers after hampered ${branch} mission—hawks call for tougher ROE.`;
        msnow = `STRETCHED THIN: Failed ${region} op triggers urgent Senate Armed Services scrutiny of war strategy.`;
      }
      break;

    case 'WAR_POWERS':
      if (ctx.isViolation) {
        gnn = `CONSTITUTIONAL STANDOFF: 60-Day War Powers deadline breached over ${ctx.subject}.`;
        pnn = `ARTICLE II CLASH: Hawks say Congressional red tape shouldn't handcuff troops fighting terror.`;
        msnow = `IMPEACHMENT ALERT: Day-60 War Powers violation sparks fiery House floor demands for accountability!`;
      } else {
        gnn = `CAPITOL HILL: Clock ticks on 60-Day War Powers authorization for ${ctx.subject}.`;
        pnn = `STRENGTH TEST: Critics urge Congress to back our commanders instead of playing partisan games.`;
        msnow = `WATCHDOG BRIEF: Constitutional scholars warn ${deptLabel} against bypassing formal AUMF vote.`;
      }
      break;

    case 'FLASHPOINT':
      gnn = `GLOBAL CRISIS: Markets jitter as ${deptLabel} responds to ${ctx.subject}; NATO hotlines active.`;
      pnn = `DETERRENCE LINE: America must project unmistakable power in ${region}—weakness invites escalation!`;
      msnow = `OFF-RAMP URGENT: Diplomatic voices plead for restraint as flashpoint chatter raises 25th Amendment anxiety.`;
      break;

    case 'REBRAND':
      gnn = `PENTAGON REBRAND: Administration shifts official posture amid "${ctx.subject}" debate; allies watching closely.`;
      pnn = ctx.deptCode === 'DoW'
        ? `BOLD CLARITY: "Department of War" name restores unapologetic warrior ethos at the Pentagon!`
        : `WEAK SIGNAL: Insiders stall "Department of War" order—hawks blast timid Beltway bureaucrats.`;
      msnow = ctx.deptCode === 'DoW'
        ? `RHETORIC OR POLICY? Former diplomats warn "Department of War" rebrand alienates coalition partners.`
        : `INSTITUTIONAL HOLD: Pentagon counsel slows controversial rebrand, preserving DoD statutory norms.`;
      break;

    case 'HEARING':
      gnn = `SENATE ROLL CALL: ${ctx.subject}—${deptLabel} leadership enters active command.`;
      pnn = `NEW SHERIFF: Defense commentators urge incoming chief to modernize fast and crush syndicate threats.`;
      msnow = `CONFIRMATION WATCH: Senators pledge strict War Powers and budget oversight over new Pentagon head.`;
      break;

    case 'DILEMMA':
    default:
      gnn = `WASHINGTON UPDATE: ${deptLabel} issues ruling on "${ctx.subject}"; allied envoys briefed.`;
      pnn = `BELTWAY PULSE: Defense hawks weigh whether "${ctx.subject}" decision projects enough strength.`;
      msnow = `CAPITOL WATCH: Oversight committees dissect fallout of "${ctx.subject}" on norms and budgets.`;
      break;
  }

  return pushCommsBatch(comms, [
    {
      week: ctx.week,
      stamp: ctx.stamp,
      priority,
      category: 'MEDIA',
      channel: 'GNN',
      source: 'GNN WORLD',
      headline: gnn,
    },
    {
      week: ctx.week,
      stamp: ctx.stamp,
      priority,
      category: 'MEDIA',
      channel: 'PNN',
      source: 'PNN PRIME',
      headline: pnn,
    },
    {
      week: ctx.week,
      stamp: ctx.stamp,
      priority,
      category: 'MEDIA',
      channel: 'MS-NOW',
      source: 'MS-NOW DESK',
      headline: msnow,
    },
  ]);
}
