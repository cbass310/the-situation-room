import { useEffect } from 'react';
import {
  AlertOctagon,
  Anchor,
  CheckCircle2,
  Cpu,
  Crosshair,
  Globe,
  Landmark,
  Lock,
  Plane,
  Rocket,
  Shield,
  ShieldAlert,
  Skull,
  ThumbsDown,
  ThumbsUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { getDossier, getLedgerAuditHistory } from '../core';
import {
  BRANCH_PROFILES,
  DEFCON_PROFILES,
  LOBBY_PC_COST,
  POTUS_ARCHETYPE_RULES,
  SYNDICATE_PROFILES,
  THEATER_PROFILES,
  computeCongressionalApproval,
  getBranchUpgradeCostB,
  getStakeholderProfile,
  getWarPowersBadge,
  type DefconLevel,
  type DefenseGameState,
  type MilitaryBranchId,
  type RegionId,
  type StakeholderId,
  type SyndicateId,
} from '../domain/defense';
import { NoirPortrait } from './NoirPortrait';

export type SystemPillId = 'DEFCON' | 'BUDGET' | 'PC' | 'ALLIES' | 'WAR_POWERS';

export type InspectorTarget =
  | { kind: 'STAKEHOLDER'; id: StakeholderId }
  | { kind: 'BRANCH'; id: MilitaryBranchId }
  | { kind: 'SYNDICATE'; id: SyndicateId }
  | { kind: 'THEATER'; id: RegionId }
  | { kind: 'SYSTEM'; id: SystemPillId };

interface DossierInspectorModalProps {
  state: DefenseGameState;
  target: InspectorTarget;
  onClose: () => void;
  onLobbyStakeholder: (id: StakeholderId) => void;
  onUpgradeBranch: (id: MilitaryBranchId) => void;
  onTaskSyndicate: (syndicateId: SyndicateId, regionId: RegionId) => void;
  onTargetTheater: (regionId: RegionId) => void;
  onLobbyAumf: () => void;
}

const BRANCH_ICONS: Record<MilitaryBranchId, typeof Rocket> = {
  SPACE_FORCE: Rocket,
  AIR_FORCE: Plane,
  NAVY: Anchor,
  MARINES: Shield,
  ARMY: Users,
};

export function DossierInspectorModal({
  state,
  target,
  onClose,
  onLobbyStakeholder,
  onUpgradeBranch,
  onTaskSyndicate,
  onTargetTheater,
  onLobbyAumf,
}: DossierInspectorModalProps) {
  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const headerMeta = (() => {
    switch (target.kind) {
      case 'STAKEHOLDER':
        return { label: 'CLASSIFIED EXECUTIVE / CONGRESSIONAL DOSSIER', accent: '#FFB000', Icon: Landmark };
      case 'BRANCH':
        return { label: 'JOINT STAFF // BRANCH COMMAND BRIEF', accent: '#33FF66', Icon: Shield };
      case 'SYNDICATE':
        return { label: 'TS/SCI // HOSTILE THREAT DOSSIER', accent: '#FF3B30', Icon: Skull };
      case 'THEATER':
        return { label: 'COMBATANT COMMAND // THEATER OPERATIONS BRIEF', accent: '#38BDF8', Icon: Globe };
      case 'SYSTEM':
        return {
          label: `SYSTEM TELEMETRY // ${target.id.replace('_', ' ')} BREAKDOWN`,
          accent: target.id === 'DEFCON' && state.defcon <= 2 ? '#FF3B30' : '#33FF66',
          Icon: target.id === 'BUDGET' ? Wallet : ShieldAlert,
        };
    }
  })();

  const HeaderIcon = headerMeta.Icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="tactical-panel max-w-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden rounded-lg border bg-[#0E121A] shadow-2xl"
        style={{ borderColor: `${headerMeta.accent}66` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 py-3 border-b border-[#232B3A] bg-[#131823] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HeaderIcon className="w-4 h-4 shrink-0" style={{ color: headerMeta.accent }} />
            <span
              className="font-mono text-[11px] font-bold tracking-wider uppercase truncate"
              style={{ color: headerMeta.accent }}
            >
              {headerMeta.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier modal"
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded border border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-white hover:border-slate-500 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {target.kind === 'STAKEHOLDER' && (() => {
            const st = state.administration.stakeholders[target.id];
            const profile = getStakeholderProfile(st, state.administration);
            const dossier = getDossier(state.identities, st.dossierId);
            const canLobby = state.politicalCapital >= LOBBY_PC_COST && st.approval < 98;
            const barColor =
              st.approval >= 65 ? 'bg-[#33FF66]' : st.approval >= 42 ? 'bg-[#FFB000]' : 'bg-[#FF3B30]';

            return (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <NoirPortrait dossier={dossier} fallbackName={st.name} size="lg" accentHex="#FFB000" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white leading-tight">
                      {st.name}
                    </h2>
                    <div className="font-mono text-xs text-[#FFB000] font-semibold">
                      {profile.ordinalTitle}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-[#151A24] border border-[#232B3A] text-slate-200">
                        {profile.partyAffiliation}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#151A24] border border-[#232B3A] text-[#33FF66]">
                        {st.ideology}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FFB000]/10 border border-[#FFB000]/40 text-[#FFB000]">
                        {st.traitId}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Approval Meter & Lobby Action */}
                <div className="rounded border border-[#232B3A] bg-[#11151D] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-xs">
                      <span className="text-slate-400">APPROVAL RATING: </span>
                      <strong className="text-white text-sm">{st.approval}%</strong>
                    </div>
                    <button
                      type="button"
                      disabled={!canLobby}
                      onClick={() => onLobbyStakeholder(st.id)}
                      className={`min-h-[36px] px-3 py-1 rounded font-mono text-[11px] font-bold transition ${
                        canLobby
                          ? 'bg-[#FFB000] hover:bg-[#ffc233] text-[#0A0C10] cursor-pointer'
                          : 'bg-[#151A24] text-slate-500 border border-[#232B3A] cursor-not-allowed'
                      }`}
                    >
                      [ LOBBY (-{LOBBY_PC_COST} PC) ]
                    </button>
                  </div>
                  <div className="h-2 rounded bg-[#0A0C10] overflow-hidden border border-[#232B3A]">
                    <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${st.approval}%` }} />
                  </div>
                  <div className="flex items-start gap-2 text-xs text-slate-300 pt-1">
                    <AlertOctagon
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        st.redLineBreached ? 'text-[#FF3B30]' : 'text-[#FFB000]'
                      }`}
                    />
                    <span>
                      <strong className={st.redLineBreached ? 'text-[#FF3B30]' : 'text-[#FFB000]'}>
                        {st.redLineBreached ? 'RED LINE BREACHED: ' : 'POLITICAL RED LINE: '}
                      </strong>
                      {st.redLine}
                    </span>
                  </div>
                </div>

                {/* Biography & Term Agenda */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-1.5">
                    <div className="font-mono text-[10px] tracking-widest uppercase text-slate-400">
                      BACKGROUND BIOGRAPHY
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{profile.backgroundBio}</p>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-1.5">
                    <div className="font-mono text-[10px] tracking-widest uppercase text-[#33FF66]">
                      4-YEAR TERM AGENDA
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{profile.termAgenda}</p>
                  </div>
                </div>

                {/* Core Beliefs */}
                <div className="rounded border border-[#232B3A] bg-[#11151D] p-3.5 space-y-2">
                  <div className="font-mono text-[10px] tracking-widest uppercase text-slate-400">
                    CORE BELIEFS & DOCTRINE
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {profile.coreBeliefs.map((belief, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-[#33FF66] font-bold">0{idx + 1}.</span>
                        <span>{belief}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Approval Triggers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded border border-[#33FF66]/30 bg-[#33FF66]/5 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#33FF66]">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>PLEASES STAKEHOLDER</span>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {profile.approvalTriggers.pleases.map((p, i) => (
                        <li key={i}>+ {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded border border-[#FF3B30]/35 bg-[#FF3B30]/5 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#FF3B30]">
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>ANGERS STAKEHOLDER</span>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {profile.approvalTriggers.angers.map((a, i) => (
                        <li key={i}>− {a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            );
          })()}

          {target.kind === 'BRANCH' && (() => {
            const b = state.branches[target.id];
            const profile = BRANCH_PROFILES[target.id];
            const Icon = BRANCH_ICONS[target.id];
            const upgradeCost = getBranchUpgradeCostB(state, target.id);
            const canUpgrade = b.techLevel < 5 && state.ledger.balance >= upgradeCost;

            return (
              <>
                <div className="flex items-start gap-3.5">
                  <div className="w-14 h-14 rounded-lg bg-[#151A24] border border-[#33FF66]/45 flex items-center justify-center shrink-0">
                    <Icon className="w-7 h-7 text-[#33FF66]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                        {b.name}
                      </h2>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FFB000]/15 border border-[#FFB000]/45 text-[#FFB000] font-bold">
                        TECH L{b.techLevel}/5
                      </span>
                    </div>
                    <div className="font-mono text-xs text-[#33FF66] mt-0.5">
                      {profile.commanderName} · {profile.commanderTitle}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                      HQ: {profile.headquarters}
                    </div>
                  </div>
                </div>

                {/* Telemetry Snapshot */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
                    <div className="text-[10px] text-slate-400">READINESS</div>
                    <div className="text-base font-bold text-[#33FF66]">{b.readiness}%</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
                    <div className="text-[10px] text-slate-400">FATIGUE</div>
                    <div className="text-base font-bold text-[#FFB000]">{b.fatigue}%</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
                    <div className="text-[10px] text-slate-400">UPKEEP</div>
                    <div className="text-base font-bold text-slate-100">${b.weeklyUpkeepB.toFixed(1)}B/wk</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
                    <div className="text-[10px] text-slate-400">CLEARANCE</div>
                    <div className="text-base font-bold text-sky-300">TIER {b.defaultClearanceTier}</div>
                  </div>
                </div>

                <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3.5 space-y-1.5">
                  <div className="font-mono text-[10px] tracking-widest uppercase text-slate-400">
                    OPERATIONAL DOCTRINE
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{profile.doctrineSummary}</p>
                  <div className="font-mono text-[11px] text-[#33FF66] pt-1">
                    STATIONING:{' '}
                    {b.deployedRegionId
                      ? `${state.regions[b.deployedRegionId].name} (${b.deployedWeeks} wks deployed)`
                      : 'CONUS Garrison — Recovering Readiness (-7 Fatigue / +4 Ready weekly)'}
                  </div>
                </div>

                <div className="rounded border border-[#232B3A] bg-[#11151D] p-3.5 space-y-2">
                  <div className="font-mono text-[10px] tracking-widest uppercase text-[#FFB000]">
                    FLAGSHIP HARDWARE & UNITS
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-200 font-mono">
                    {profile.flagshipAssets.map((asset, i) => (
                      <li key={i} className="flex items-center gap-2 bg-[#0A0C10] border border-[#232B3A] rounded px-2.5 py-1.5">
                        <span className="text-[#33FF66]">▸</span>
                        <span>{asset}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded border border-[#FFB000]/35 bg-[#FFB000]/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB000] font-bold flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5" />
                      <span>R&D MODERNIZATION PERKS</span>
                    </div>
                    <p className="text-xs text-slate-300">{profile.techPerks}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradeBranch(b.id)}
                    className={`shrink-0 min-h-[40px] px-4 rounded font-mono text-xs font-bold transition ${
                      canUpgrade
                        ? 'bg-[#FFB000] hover:bg-[#ffc233] text-[#0A0C10] cursor-pointer'
                        : 'bg-[#151A24] text-slate-500 border border-[#232B3A] cursor-not-allowed'
                    }`}
                  >
                    {b.techLevel >= 5 ? 'MAXED (L5)' : `UPGRADE ($${upgradeCost.toFixed(1)}B)`}
                  </button>
                </div>
              </>
            );
          })()}

          {target.kind === 'SYNDICATE' && (() => {
            const syn = state.syndicates[target.id];
            const profile = SYNDICATE_PROFILES[target.id];
            const leader = syn.nodes.find((n) => n.tier === 'LEADER');
            const dossier = leader ? getDossier(state.identities, leader.dossierId) : undefined;

            return (
              <>
                <div className="flex items-start gap-3.5">
                  <NoirPortrait
                    dossier={dossier}
                    fallbackName={syn.name}
                    size="lg"
                    accentHex={syn.dismantled ? '#33FF66' : '#FF3B30'}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                        {syn.name}
                      </h2>
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold ${
                          syn.dismantled
                            ? 'bg-[#33FF66]/15 text-[#33FF66]'
                            : 'bg-[#FF3B30]/20 text-[#FF3B30]'
                        }`}
                      >
                        {syn.dismantled ? 'DISMANTLED' : `THREAT ${syn.threatRating}%`}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-slate-400">
                      REGION: {state.regions[syn.regionId].name} · INTEL: {syn.intelPct}%
                    </div>
                    <div className="font-mono text-[11px] text-[#FFB000]">{profile.ideology}</div>
                  </div>
                </div>

                <div className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 p-3 text-xs text-slate-200 font-medium">
                  {profile.threatAssessment}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      ORIGIN STORY
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{profile.originStory}</p>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB000]">
                      FUNDING MODEL
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{profile.fundingModel}</p>
                  </div>
                </div>

                {/* Visual 4-Tier Intel Network Tree */}
                <div className="space-y-2">
                  <div className="font-mono text-[10px] tracking-widest uppercase text-[#33FF66]">
                    4-TIER HIERARCHY NETWORK TREE (SPACE FORCE / INTEL UNLOCKS)
                  </div>
                  <div className="space-y-2">
                    {syn.nodes.map((node, idx) => (
                      <div key={node.tier} className="relative pl-5">
                        {idx < syn.nodes.length - 1 && (
                          <div className="absolute left-[7px] top-6 bottom-[-10px] w-px bg-[#232B3A]" />
                        )}
                        <div
                          className={`absolute left-[2px] top-3.5 w-3 h-3 rounded-full border-2 ${
                            node.neutralized
                              ? 'bg-[#33FF66] border-[#33FF66]'
                              : node.unlocked
                              ? 'bg-[#FFB000] border-[#FFB000]'
                              : 'bg-[#0A0C10] border-slate-600'
                          }`}
                        />
                        <div
                          className={`rounded border p-3 flex flex-wrap items-center justify-between gap-2 ${
                            node.neutralized
                              ? 'border-[#33FF66]/45 bg-[#33FF66]/10'
                              : node.unlocked
                              ? 'border-[#FFB000]/50 bg-[#151A24]'
                              : 'border-[#232B3A] bg-[#0A0C10]'
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2 font-mono text-xs">
                              <span className="font-bold text-slate-100">
                                TIER {idx + 1}: {node.tier.replace('_', ' ')}
                              </span>
                              {node.neutralized ? (
                                <span className="text-[10px] text-[#33FF66] font-bold flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> NEUTRALIZED
                                </span>
                              ) : !node.unlocked ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FF3B30]/15 border border-[#FF3B30]/45 text-[#FF3B30] font-bold tracking-widest flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" /> [REDACTED] · {node.unlockIntelPct}%
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#FFB000] font-bold">
                                  IDENTIFIED
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-300 font-mono">
                              {node.unlocked
                                ? `${node.codename} — ${node.realName} (${node.role})`
                                : 'Identity masked by hostile OPSEC. Increase intel penetration to declassify.'}
                            </div>
                          </div>
                          {node.unlocked && !node.neutralized && (
                            <span className="font-mono text-[10px] text-[#33FF66] bg-[#0A0C10] border border-[#232B3A] px-2 py-0.5 rounded shrink-0">
                              REC: {node.recommendedBranch}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {!syn.dismantled && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTaskSyndicate(syn.id, syn.regionId);
                    }}
                    className="btn-neon-primary w-full min-h-[44px] rounded font-mono text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Crosshair className="w-4 h-4" />
                    <span>[ TASK OPERATION AGAINST {syn.name.toUpperCase()} ]</span>
                  </button>
                )}
              </>
            );
          })()}

          {target.kind === 'THEATER' && (() => {
            const reg = state.regions[target.id];
            const profile = THEATER_PROFILES[target.id];
            const stationedBranches = Object.values(state.branches).filter(
              (b) => b.deployedRegionId === reg.id
            );
            const activeSyn = Object.values(state.syndicates).find(
              (s) => s.regionId === reg.id
            );
            const activeFp = Object.values(state.flashpoints).find(
              (f) => f.regionId === reg.id
            );

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#151A24] border border-sky-400/45 text-sky-300 font-bold">
                      {reg.code}
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-1">
                      {reg.name}
                    </h2>
                  </div>
                  <div className="font-mono text-xs text-right space-y-0.5">
                    <div>
                      THREAT:{' '}
                      <strong className={reg.threatLevel >= 65 ? 'text-[#FF3B30]' : 'text-[#FFB000]'}>
                        {reg.threatLevel}%
                      </strong>
                    </div>
                    <div>
                      RECON: <strong className="text-[#33FF66]">{reg.reconCoveragePct}%</strong>
                    </div>
                  </div>
                </div>

                <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3.5 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                    STRATEGIC IMPORTANCE
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{profile.strategicImportance}</p>
                  <div className="font-mono text-[11px] text-slate-300 pt-1 border-t border-[#1e2636]">
                    <span className="text-[#33FF66] font-bold">LOCAL GOVERNMENTS / ALLIES:</span>{' '}
                    {profile.localGovernments}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-3 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#33FF66]">
                      ALLIED OVERFLIGHT & BASING ({reg.alliedAccess}%)
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{profile.alliedAccessStatus}</p>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-3 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB000]">
                      KEY CHOKEPOINTS
                    </div>
                    <ul className="space-y-1 text-xs text-slate-200 font-mono">
                      {profile.keyChokepoints.map((cp) => (
                        <li key={cp}>• {cp}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded border border-[#232B3A] bg-[#11151D] p-3.5 space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    STATIONED U.S. ASSETS & ACTIVE THREATS
                  </div>
                  <div className="flex flex-wrap gap-2 font-mono text-xs">
                    {reg.carrierStationed && (
                      <span className="px-2 py-1 rounded bg-sky-500/15 border border-sky-400/45 text-sky-300 font-bold">
                        CARRIER STRIKE GROUP (CSG)
                      </span>
                    )}
                    {stationedBranches.map((b) => (
                      <span
                        key={b.id}
                        className="px-2 py-1 rounded bg-[#33FF66]/10 border border-[#33FF66]/45 text-[#33FF66] font-bold"
                      >
                        {b.shortName} ({b.deployedWeeks}W FWD)
                      </span>
                    ))}
                    {!reg.carrierStationed && stationedBranches.length === 0 && (
                      <span className="text-slate-400">No forward U.S. units currently stationed.</span>
                    )}
                  </div>
                  {(activeSyn || activeFp) && (
                    <div className="pt-2 border-t border-[#232B3A] space-y-1 text-xs text-slate-300 font-mono">
                      {activeSyn && (
                        <div>
                          SYNDICATE:{' '}
                          <strong className={activeSyn.dismantled ? 'text-[#33FF66]' : 'text-[#FF3B30]'}>
                            {activeSyn.name} ({activeSyn.dismantled ? 'DISMANTLED' : `${activeSyn.intelPct}% Intel`})
                          </strong>
                        </div>
                      )}
                      {activeFp && (
                        <div>
                          FLASHPOINT:{' '}
                          <strong className="text-[#FFB000]">
                            {activeFp.name} — Heat {activeFp.heat}% (Stage {activeFp.stage}/5)
                          </strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTargetTheater(reg.id);
                  }}
                  className="btn-neon-primary w-full min-h-[44px] rounded font-mono text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                  <span>[ PROPOSE OPERATION IN {reg.code} ]</span>
                </button>
              </>
            );
          })()}

          {target.kind === 'SYSTEM' && target.id === 'DEFCON' && (
            <div className="space-y-3">
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-3.5">
                <div className="font-mono text-xs text-slate-400">CURRENT POSTURE</div>
                <div className="font-display text-3xl font-bold uppercase text-white mt-0.5">
                  DEFCON {state.defcon} — {DEFCON_PROFILES[state.defcon].codename}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {DEFCON_PROFILES[state.defcon].readinessPosture}
                </p>
              </div>
              <div className="space-y-2">
                {([5, 4, 3, 2, 1] as DefconLevel[]).map((lvl) => {
                  const prof = DEFCON_PROFILES[lvl];
                  const active = lvl === state.defcon;
                  return (
                    <div
                      key={lvl}
                      className={`rounded border p-2.5 text-xs ${
                        active
                          ? 'border-[#FFB000] bg-[#FFB000]/10'
                          : 'border-[#232B3A] bg-[#0A0C10]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono font-bold">
                        <span
                          className={
                            lvl <= 2 ? 'text-[#FF3B30]' : lvl === 3 ? 'text-[#FFB000]' : 'text-[#33FF66]'
                          }
                        >
                          DEFCON {lvl}: {prof.codename}
                        </span>
                        {active && <span className="text-[10px] text-[#FFB000]">ACTIVE</span>}
                      </div>
                      <p className="text-slate-400 mt-0.5">{prof.operationalEffect}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {target.kind === 'SYSTEM' && target.id === 'BUDGET' && (() => {
            const auditHistory = getLedgerAuditHistory(state.ledger, 100);
            const sourceBadgeClass = (source: string): string => {
              switch (source) {
                case 'WILDCARD':
                  return 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-300';
                case 'HISTORICAL':
                  return 'bg-amber-500/20 border-amber-400/50 text-amber-300';
                case 'LIVE_OP':
                  return 'bg-[#33FF66]/15 border-[#33FF66]/45 text-[#33FF66]';
                case 'E_RING':
                  return 'bg-sky-500/20 border-sky-400/45 text-sky-300';
                case 'QUARTERLY_APPROPRIATION':
                  return 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300';
                case 'UPKEEP':
                  return 'bg-orange-500/15 border-orange-400/40 text-orange-300';
                case 'R_AND_D':
                  return 'bg-indigo-500/20 border-indigo-400/45 text-indigo-300';
                case 'LOBBY':
                case 'AUMF':
                  return 'bg-cyan-500/15 border-cyan-400/45 text-cyan-300';
                default:
                  return 'bg-[#151A24] border-[#2C3649] text-slate-300';
              }
            };
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-3">
                    <div className="text-[10px] text-slate-400">TREASURY</div>
                    <div className="text-lg font-bold text-[#33FF66]">${state.ledger.balance.toFixed(1)}B</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-3">
                    <div className="text-[10px] text-slate-400">QTRLY APPROP</div>
                    <div className="text-lg font-bold text-slate-100">${state.ledger.quarterlyAllocation.toFixed(1)}B</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#11151D] p-3">
                    <div className="text-[10px] text-slate-400">WEEKLY BURN</div>
                    <div className="text-lg font-bold text-[#FFB000]">-${state.ledger.lastWeeklyUpkeep.toFixed(1)}B</div>
                  </div>
                </div>
                <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <span>UNIFIED MASTER LEDGER AUDIT ({auditHistory.length}/100)</span>
                    <span className="text-[#33FF66]">SINGLE SOURCE OF TRUTH</span>
                  </div>
                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {auditHistory.length > 0 ? (
                      auditHistory.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded border border-[#1b2230] bg-[#10141C] p-2 font-mono text-[11px] space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${sourceBadgeClass(
                                  rec.source
                                )}`}
                              >
                                {rec.source.replace(/_/g, ' ')}
                              </span>
                              <span className="text-slate-500 text-[10px] shrink-0">{rec.stamp}</span>
                              <span className="text-slate-100 font-semibold break-words">
                                {rec.label}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 font-bold ${
                                rec.budgetDeltaB > 0
                                  ? 'text-[#33FF66]'
                                  : rec.budgetDeltaB < 0
                                  ? 'text-[#FF3B30]'
                                  : 'text-slate-400'
                              }`}
                            >
                              {rec.budgetDeltaB !== 0
                                ? `${rec.budgetDeltaB > 0 ? '+' : '-'}$${Math.abs(rec.budgetDeltaB).toFixed(2)}B`
                                : `$${rec.balanceAfterB.toFixed(1)}B`}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                            <div className="flex flex-wrap gap-1">
                              {rec.summaryParts.map((part, idx) => (
                                <span
                                  key={`${rec.id}-p-${idx}`}
                                  className="px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A] text-slate-300"
                                >
                                  {part}
                                </span>
                              ))}
                            </div>
                            {rec.tags.length > 0 && (
                              <span className="text-[9px] text-slate-500">
                                {rec.tags.slice(0, 3).join(' · ')}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      state.ledger.entries.slice(0, 20).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 font-mono text-[11px] border-b border-[#1b2230] pb-1.5"
                        >
                          <div className="min-w-0">
                            <span className="text-slate-500 mr-1.5">W{entry.week}</span>
                            <span className="text-slate-200">{entry.label}</span>
                          </div>
                          <span
                            className={`shrink-0 font-bold ${
                              entry.amount >= 0 ? 'text-[#33FF66]' : 'text-[#FF3B30]'
                            }`}
                          >
                            {entry.amount >= 0 ? '+' : '-'}${Math.abs(entry.amount).toFixed(2)}B
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {target.kind === 'SYSTEM' && target.id === 'WAR_POWERS' && (() => {
            const wpr = getWarPowersBadge(state.warPowers);
            const congressAvg = computeCongressionalApproval(state.administration);
            return (
              <div className="space-y-4">
                <div className="rounded border border-[#232B3A] bg-[#11151D] p-4 space-y-2">
                  <div className="font-mono text-xs font-bold text-[#FFB000]">
                    60-DAY WAR POWERS RESOLUTION & AUMF STATUS
                  </div>
                  <div className="font-display text-3xl font-bold text-white">{wpr.label}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Under the War Powers Resolution, launching Tier 3 Carrier Blockades or Army
                    Stabilizations without a Congressional AUMF starts a 60-day legal clock.
                    Violating Day 60 drains House/Senate approval and accelerates impeachment pressure.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-2.5">
                    <div className="text-[10px] text-slate-400">CONGRESS AVG</div>
                    <div className="text-base font-bold text-slate-100">{congressAvg}%</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-2.5">
                    <div className="text-[10px] text-slate-400">AUMFS PASSED</div>
                    <div className="text-base font-bold text-[#33FF66]">{state.metrics.aumfsPassed}</div>
                  </div>
                  <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-2.5">
                    <div className="text-[10px] text-slate-400">VIOLATIONS</div>
                    <div className="text-base font-bold text-[#FF3B30]">{state.metrics.warPowersViolations}</div>
                  </div>
                </div>

                {state.warPowers.active && !state.warPowers.aumfApproved && (
                  <button
                    type="button"
                    onClick={onLobbyAumf}
                    className="w-full min-h-[44px] rounded bg-[#FFB000] hover:bg-[#ffc233] text-[#0A0C10] font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    [ LOBBY CONGRESS FOR AUMF (-8 PC) ]
                  </button>
                )}
              </div>
            );
          })()}

          {target.kind === 'SYSTEM' && target.id === 'ALLIES' && (
            <div className="space-y-3">
              <div className="rounded border border-[#33FF66]/40 bg-[#33FF66]/10 p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#33FF66]">
                  ALLIED TRUST & COALITION COHESION
                </div>
                <div className="font-display text-4xl font-bold text-white mt-0.5">
                  {state.alliedTrust}%
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  POTUS Modifier ({POTUS_ARCHETYPE_RULES[state.administration.potusArchetype].label}):{' '}
                  {Math.round(POTUS_ARCHETYPE_RULES[state.administration.potusArchetype].alliedTrustBonus * 100)}% gain multiplier.
                </p>
              </div>
              <div className="space-y-1.5 font-mono text-xs">
                {Object.values(state.regions).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded border border-[#232B3A] bg-[#0A0C10] px-3 py-2"
                  >
                    <span className="text-slate-200">{r.name}</span>
                    <span className="text-[#33FF66] font-bold">{r.alliedAccess}% ACCESS</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {target.kind === 'SYSTEM' && target.id === 'PC' && (
            <div className="space-y-3">
              <div className="rounded border border-[#FFB000]/45 bg-[#FFB000]/10 p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB000]">
                  POLITICAL CAPITAL (PC)
                </div>
                <div className="font-display text-4xl font-bold text-white mt-0.5">
                  {state.politicalCapital} / 100
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Spent to pitch Tier 2/3 military operations, whip Congressional AUMFs (-8 PC), and
                  conduct direct stakeholder outreach (-10 PC). Regenerates +2 weekly and +6 at each
                  13-week quarterly budget review.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
