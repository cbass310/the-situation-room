import { AlertOctagon, Clock, Eye, Flame, Landmark, Lock, ShieldCheck, Skull, Target } from 'lucide-react';
import { getDossier } from '../core';
import {
  getCareerCycle,
  getImpeachmentRiskLevel,
  getPotusRules,
  type DefenseGameState,
  type RegionId,
  type StakeholderId,
  type SyndicateId,
} from '../domain/defense';
import { NoirPortrait } from './NoirPortrait';

interface LeftIntelligencePanelProps {
  state: DefenseGameState;
  mode: 'DOSSIERS' | 'WASHINGTON';
  onChangeMode: (mode: 'DOSSIERS' | 'WASHINGTON') => void;
  hideToggle?: boolean;
  onTargetSyndicate: (syndicateId: SyndicateId, regionId: RegionId) => void;
  onInspectSyndicate: (syndicateId: SyndicateId) => void;
  onInspectStakeholder: (stakeholderId: StakeholderId) => void;
}

const STAKEHOLDER_ORDER: StakeholderId[] = ['POTUS', 'VP', 'SEC_STATE', 'HOUSE', 'SENATE'];

export function LeftIntelligencePanel({
  state,
  mode,
  onChangeMode,
  hideToggle = false,
  onTargetSyndicate,
  onInspectSyndicate,
  onInspectStakeholder,
}: LeftIntelligencePanelProps) {
  const potusRules = getPotusRules(state.administration.potusArchetype);
  const cycle = getCareerCycle(state);
  const impeachmentRisk = getImpeachmentRiskLevel(state);

  return (
    <aside className="tactical-panel flex flex-col h-full min-h-0 bg-[#0D1017] border-r border-[#232B3A]">
      {!hideToggle && (
        <div className="shrink-0 grid grid-cols-2 border-b border-[#232B3A] bg-[#11151D]">
          <button
            type="button"
            onClick={() => onChangeMode('DOSSIERS')}
            className={`min-h-[44px] px-2 py-2 font-mono text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
              mode === 'DOSSIERS'
                ? 'border-[#33FF66] text-[#33FF66] bg-[#33FF66]/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            <span>DOSSIERS</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('WASHINGTON')}
            className={`min-h-[44px] px-2 py-2 font-mono text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
              mode === 'WASHINGTON'
                ? 'border-[#FFB000] text-[#FFB000] bg-[#FFB000]/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>WASHINGTON</span>
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {mode === 'DOSSIERS' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-mono text-[10px] tracking-widest uppercase text-slate-400">
                HOSTILE SYNDICATES
              </span>
              <span className="font-mono text-[10px] text-[#33FF66]">
                {Object.values(state.syndicates).filter((s) => s.dismantled).length}/3 NEUTRALIZED
              </span>
            </div>

            {Object.values(state.syndicates).map((syn) => {
              const leaderNode = syn.nodes.find((n) => n.tier === 'LEADER');
              const dossier = leaderNode
                ? getDossier(state.identities, leaderNode.dossierId)
                : undefined;

              return (
                <div
                  key={syn.id}
                  onClick={() => onInspectSyndicate(syn.id)}
                  className={`dossier-card rounded border p-3 space-y-2.5 ${
                    syn.dismantled
                      ? 'border-[#33FF66]/35 bg-[#33FF66]/5'
                      : 'border-[#232B3A] bg-[#11151D]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <NoirPortrait
                      dossier={dossier}
                      fallbackName={syn.name}
                      size="sm"
                      accentHex={syn.dismantled ? '#33FF66' : '#FF3B30'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h4 className="font-display text-sm font-bold uppercase tracking-wide text-slate-100 leading-tight">
                          {syn.name}
                        </h4>
                        {syn.dismantled ? (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#33FF66]/15 text-[#33FF66] font-bold">
                            CLEARED
                          </span>
                        ) : (
                          <span
                            className={`font-mono text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 font-bold shrink-0 ${
                              syn.plotTimerWeeks <= 2
                                ? 'bg-[#FF3B30]/20 text-[#FF3B30]'
                                : 'bg-[#FFB000]/15 text-[#FFB000]'
                            }`}
                          >
                            <Clock className="w-2.5 h-2.5" />
                            {syn.plotTimerWeeks}W
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{syn.specialty}</p>
                    </div>
                  </div>

                  {/* Intel Penetration Meter */}
                  <div>
                    <div className="flex justify-between font-mono text-[10px] mb-1">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Eye className="w-3 h-3 text-[#33FF66]" />
                        INTEL PENETRATION
                      </span>
                      <span className="text-[#33FF66] font-bold">{syn.intelPct}%</span>
                    </div>
                    <div className="h-1.5 rounded bg-[#0A0C10] overflow-hidden border border-[#232B3A]">
                      <div
                        className="h-full bg-[#33FF66] transition-all duration-300"
                        style={{ width: `${syn.intelPct}%` }}
                      />
                    </div>
                  </div>

                  {/* 4-Tier Hierarchy Grid */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {syn.nodes.map((node) => (
                      <div
                        key={node.tier}
                        className={`px-2 py-1 rounded border font-mono text-[10px] ${
                          node.neutralized
                            ? 'border-[#33FF66]/35 bg-[#33FF66]/10 text-[#33FF66] line-through'
                            : node.unlocked
                            ? 'border-[#FFB000]/45 bg-[#FFB000]/10 text-[#FFB000]'
                            : 'border-[#1f2735] bg-[#0A0C10] text-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold">{node.tier.replace('_', ' ')}</span>
                          {node.neutralized ? (
                            <ShieldCheck className="w-3 h-3 shrink-0" />
                          ) : !node.unlocked ? (
                            <Lock className="w-2.5 h-2.5 shrink-0" />
                          ) : null}
                        </div>
                        <div className="text-[9px] opacity-85 leading-tight">
                          {node.unlocked ? node.codename : `[REDACTED] ${node.unlockIntelPct}%`}
                        </div>
                      </div>
                    ))}
                  </div>

                  {!syn.dismantled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTargetSyndicate(syn.id, syn.regionId);
                      }}
                      className="w-full min-h-[36px] rounded border border-[#232B3A] hover:border-[#33FF66]/60 bg-[#151A24] hover:bg-[#33FF66]/10 text-slate-200 hover:text-[#33FF66] font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span>TASK OPERATION</span>
                    </button>
                  )}
                </div>
              );
            })}

            {/* Global Flashpoints Heat Monitor */}
            <div className="pt-2 border-t border-[#232B3A] space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest uppercase text-[#FFB000]">
                <Flame className="w-3.5 h-3.5" />
                <span>GLOBAL FLASHPOINT ARCS</span>
              </div>
              {Object.values(state.flashpoints).map((fp) => (
                <div
                  key={fp.id}
                  className="rounded border border-[#232B3A] bg-[#11151D] px-2.5 py-2 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                    <span className="text-slate-200 font-semibold leading-tight">{fp.name}</span>
                    <span
                      className={
                        fp.resolved
                          ? 'text-[#33FF66]'
                          : fp.heat >= 70
                          ? 'text-[#FF3B30] font-bold'
                          : 'text-[#FFB000]'
                      }
                    >
                      {fp.resolved ? fp.outcome : `STG ${fp.stage}/5 · ${fp.heat}%`}
                    </span>
                  </div>
                  <div className="h-1 rounded bg-[#0A0C10] overflow-hidden">
                    <div
                      className={`h-full ${
                        fp.resolved
                          ? 'bg-[#33FF66]'
                          : fp.heat >= 70
                          ? 'bg-[#FF3B30]'
                          : 'bg-[#FFB000]'
                      }`}
                      style={{ width: `${fp.heat}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* POTUS Archetype Rule Box */}
            <div className="rounded border border-[#FFB000]/40 bg-[#FFB000]/5 p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                <span className="text-[#FFB000] font-bold tracking-wider uppercase">
                  ADMINISTRATION DOCTRINE
                </span>
                <span className="text-slate-400">{state.administration.partyControl}</span>
              </div>
              <div className="font-display text-sm font-bold uppercase text-slate-100">
                {potusRules.label} ({state.administration.potusArchetype})
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{potusRules.summary}</p>
            </div>

            {/* Constitutional & Career Telemetry */}
            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-2">
                <div className="text-slate-400">25TH AMEND RISK</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    state.administration.cabinetInstability >= 65
                      ? 'text-[#FF3B30]'
                      : state.administration.cabinetInstability >= 40
                      ? 'text-[#FFB000]'
                      : 'text-[#33FF66]'
                  }`}
                >
                  {state.administration.cabinetInstability}%
                </div>
              </div>
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-2">
                <div className="text-slate-400">IMPEACHMENT</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    impeachmentRisk === 'IMMINENT' || impeachmentRisk === 'SEVERE'
                      ? 'text-[#FF3B30]'
                      : impeachmentRisk === 'ELEVATED'
                      ? 'text-[#FFB000]'
                      : 'text-[#33FF66]'
                  }`}
                >
                  {impeachmentRisk} ({state.administration.impeachmentPressure}%)
                </div>
              </div>
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-2">
                <div className="text-slate-400">LEGACY SCORE</div>
                <div className="text-sm font-bold mt-0.5 text-[#33FF66]">{state.legacyScore}%</div>
              </div>
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-2">
                <div className="text-slate-400">NEXT ELECTION</div>
                <div className="text-sm font-bold mt-0.5 text-slate-200">
                  {cycle.weeksUntilMidterm !== null
                    ? `MID ${cycle.weeksUntilMidterm}W`
                    : `PRES ${cycle.weeksUntilPresidentialElection}W`}
                </div>
              </div>
            </div>

            {/* 5 Clickable Washington Stakeholders — no clipped names! */}
            <div className="space-y-2.5">
              {STAKEHOLDER_ORDER.map((id) => {
                const st = state.administration.stakeholders[id];
                const dossier = getDossier(state.identities, st.dossierId);
                const barColor =
                  st.approval >= 65
                    ? 'bg-[#33FF66]'
                    : st.approval >= 42
                    ? 'bg-[#FFB000]'
                    : 'bg-[#FF3B30]';

                return (
                  <div
                    key={id}
                    onClick={() => onInspectStakeholder(id)}
                    className="dossier-card rounded border border-[#232B3A] bg-[#11151D] p-2.5 space-y-2"
                    title="Click to inspect Executive / Congressional Dossier"
                  >
                    <div className="flex items-start gap-2.5">
                      <NoirPortrait dossier={dossier} fallbackName={st.name} size="sm" />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-100 leading-tight break-words">
                            {st.name}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-100 shrink-0 px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                            {st.approval}%
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-[#FFB000] leading-snug">
                          {st.title} · {st.ideology}
                        </div>
                      </div>
                    </div>

                    <div className="h-1.5 rounded bg-[#0A0C10] overflow-hidden border border-[#232B3A]">
                      <div
                        className={`h-full ${barColor} transition-all duration-300`}
                        style={{ width: `${st.approval}%` }}
                      />
                    </div>

                    <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-snug">
                      <AlertOctagon
                        className={`w-3 h-3 shrink-0 mt-0.5 ${
                          st.redLineBreached ? 'text-[#FF3B30]' : 'text-slate-500'
                        }`}
                      />
                      <span>
                        <strong className="text-slate-300">RED LINE:</strong> {st.redLine}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
