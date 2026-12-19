import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crosshair,
  Download,
  FileJson,
  Gavel,
  Landmark,
  Radio,
  Shield,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { getDossier, type DilemmaEvent } from '../core';
import {
  CLEARANCE_TIER_SPECS,
  OPERATION_BLUEPRINTS,
  extractLiveOpPhaseFeed,
  getRecommendedSyndicateForRegion,
  previewOperationPitch,
  type DefenseGameState,
  type LiveOperationRecord,
  type OperationProposal,
  type OperationTypeId,
  type RegionId,
  type RulesOfEngagement,
  type SyndicateId,
} from '../domain/defense';
import { NoirPortrait } from './NoirPortrait';

// ============================================================================
// 1. SITUATION ROOM OPERATION PITCH MODAL
// ============================================================================

interface OperationPitchModalProps {
  state: DefenseGameState;
  initialRegionId: RegionId;
  initialOpType?: OperationTypeId;
  initialSyndicateId?: SyndicateId;
  onClose: () => void;
  onLaunch: (proposal: OperationProposal, requestAumf: boolean) => void;
}

const OP_TYPES: OperationTypeId[] = [
  'SPACE_RECON',
  'CYBER_DISRUPTION',
  'PRECISION_AIRSTRIKE',
  'HVT_RAID',
  'CARRIER_BLOCKADE',
  'ARMY_STABILIZATION',
];

const ROE_OPTIONS: RulesOfEngagement[] = ['STRICT', 'STANDARD', 'AGGRESSIVE'];

export function OperationPitchModal({
  state,
  initialRegionId,
  initialOpType = 'SPACE_RECON',
  initialSyndicateId,
  onClose,
  onLaunch,
}: OperationPitchModalProps) {
  const [opType, setOpType] = useState<OperationTypeId>(initialOpType);
  const [regionId, setRegionId] = useState<RegionId>(initialRegionId);
  const [roe, setRoe] = useState<RulesOfEngagement>('STANDARD');
  const [requestAumf, setRequestAumf] = useState(true);

  const targetSyndicateId =
    initialSyndicateId && state.syndicates[initialSyndicateId]?.regionId === regionId
      ? initialSyndicateId
      : getRecommendedSyndicateForRegion(state, regionId);

  const preview = previewOperationPitch(
    state,
    opType,
    regionId,
    roe,
    requestAumf,
    targetSyndicateId
  );
  const { proposal, authorizationPreview: auth } = preview;
  const tierSpec = CLEARANCE_TIER_SPECS[proposal.clearanceTier];

  const canLaunch =
    preview.canAffordBudget &&
    preview.canAffordPc &&
    preview.readinessSufficient &&
    auth.approved;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="max-w-2xl w-full max-h-[92dvh] overflow-y-auto rounded-lg border border-[#33FF66]/45 bg-[#0F131B] shadow-2xl">
        <div className="sticky top-0 z-10 px-4 py-3 border-b border-[#232B3A] bg-[#11151D] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-[#33FF66]" />
            <span className="font-mono text-xs font-bold tracking-wider uppercase text-[#33FF66]">
              SITUATION ROOM // OPERATION PITCH & AUTHORIZATION GATE
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded border border-[#232B3A] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Operation Type Grid */}
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              1. SELECT MISSION PROFILE & BRANCH
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {OP_TYPES.map((type) => {
                const bp = OPERATION_BLUEPRINTS[type];
                const selected = type === opType;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOpType(type)}
                    className={`text-left p-2.5 rounded border transition cursor-pointer ${
                      selected
                        ? 'border-[#33FF66] bg-[#33FF66]/10'
                        : 'border-[#232B3A] bg-[#11151D] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                      <span className="font-bold text-slate-100">{bp.label}</span>
                      <span className="text-[#FFB000] font-bold">TIER {bp.clearanceTier}</span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                      {bp.branchId} · ${bp.budgetCostB}B · {bp.pcCost} PC
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theater & ROE Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                2. TARGET THEATER
              </label>
              <select
                value={regionId}
                onChange={(e) => setRegionId(e.target.value as RegionId)}
                className="w-full min-h-[42px] px-2.5 rounded bg-[#0A0C10] border border-[#232B3A] font-mono text-xs text-slate-100"
              >
                {Object.values(state.regions).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                3. RULES OF ENGAGEMENT (ROE)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ROE_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoe(r)}
                    className={`min-h-[42px] rounded border font-mono text-[10px] font-bold transition cursor-pointer ${
                      roe === r
                        ? r === 'AGGRESSIVE'
                          ? 'border-[#FF3B30] bg-[#FF3B30]/15 text-[#FF3B30]'
                          : r === 'STRICT'
                          ? 'border-[#33FF66] bg-[#33FF66]/15 text-[#33FF66]'
                          : 'border-[#FFB000] bg-[#FFB000]/15 text-[#FFB000]'
                        : 'border-[#232B3A] bg-[#0A0C10] text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tier 3 AUMF Toggle */}
          {proposal.clearanceTier === 3 && !state.warPowers.aumfApproved && (
            <div className="rounded border border-[#FFB000]/45 bg-[#FFB000]/10 p-3 flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-[#FFB000]">
                  TIER 3 CONSTITUTIONAL GATE: CONGRESSIONAL AUMF
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Request a formal Authorization for Use of Military Force from Congress, or deploy
                  unilaterally under Article II (starts the 60-Day War Powers Clock).
                </p>
              </div>
              <label className="flex items-center gap-2 shrink-0 font-mono text-xs text-slate-100 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={requestAumf}
                  onChange={(e) => setRequestAumf(e.target.checked)}
                  className="w-4 h-4 accent-[#33FF66]"
                />
                <span>SEEK AUMF</span>
              </label>
            </div>
          )}

          {/* Authorization Gate & Cabinet Advice Readout */}
          <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="text-slate-300">
                CLEARANCE:{' '}
                <strong className="text-[#FFB000]">
                  {tierSpec.code} — {tierSpec.authority}
                </strong>
              </span>
              <span className="text-slate-300">
                EST. SUCCESS:{' '}
                <strong
                  className={
                    proposal.estimatedSuccessPct >= 70
                      ? 'text-[#33FF66]'
                      : proposal.estimatedSuccessPct >= 50
                      ? 'text-[#FFB000]'
                      : 'text-[#FF3B30]'
                  }
                >
                  {proposal.estimatedSuccessPct}%
                </strong>
              </span>
            </div>

            <div className="text-[11px] space-y-1 text-slate-300 border-t border-[#232B3A] pt-2">
              <div>
                <strong className="text-[#FFB000]">NSC VERDICT:</strong> {auth.potusVerdict}
              </div>
              <div>
                <strong className="text-slate-200">VP:</strong> {auth.vpAdvice}
              </div>
              <div>
                <strong className="text-sky-300">SECSTATE:</strong> {auth.secStateAdvice}
              </div>
              <div>
                <strong className="text-purple-300">CAPITOL HILL:</strong> {auth.congressNote}
              </div>
            </div>
          </div>

          {!canLaunch && (
            <div className="rounded border border-[#FF3B30]/60 bg-[#FF3B30]/10 px-3 py-2 font-mono text-xs text-[#FF3B30]">
              {!preview.canAffordBudget
                ? `Insufficient budget ($${proposal.budgetCostB.toFixed(1)}B required).`
                : !preview.canAffordPc
                ? `Insufficient Political Capital (${proposal.pcCost} PC required).`
                : !preview.readinessSufficient
                ? `${proposal.branchId} readiness below 25% minimum.`
                : 'Operation vetoed by POTUS/NSC — raise Intel % or approval first.'}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#232B3A]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded border border-[#232B3A] bg-[#151A24] text-slate-300 font-mono text-xs cursor-pointer"
            >
              CANCEL
            </button>
            <button
              type="button"
              disabled={!canLaunch}
              onClick={() => onLaunch(proposal, requestAumf)}
              className={`min-h-[44px] px-5 rounded font-mono text-xs font-extrabold tracking-wider uppercase transition ${
                canLaunch
                  ? 'bg-[#33FF66] text-[#0A0C10] hover:bg-[#4dff79] cursor-pointer'
                  : 'bg-[#1a2230] text-slate-500 border border-[#232B3A] cursor-not-allowed'
              }`}
            >
              [ AUTHORIZE & EXECUTE ]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SITUATION ROOM DILEMMA / FLASHPOINT MODAL
// ============================================================================

interface DilemmaModalProps {
  state: DefenseGameState;
  event: DilemmaEvent;
  onChoose: (choiceId: string) => void;
}

export function DilemmaModal({ state, event, onChoose }: DilemmaModalProps) {
  const dossier = getDossier(state.identities, event.speakerId);
  const isFlashpoint = event.urgency === 'FLASHPOINT';
  const isBlackSwan = Boolean(event.isBlackSwan);
  const isHistorical = Boolean(event.historicalInspiration);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div
        className={`max-w-2xl w-full max-h-[92dvh] overflow-y-auto rounded-lg border shadow-2xl ${
          isBlackSwan
            ? 'border-fuchsia-400/90 bg-[#140B1A]'
            : isFlashpoint
            ? 'border-[#FF3B30] bg-[#130C0F]'
            : isHistorical
            ? 'border-amber-400/70 bg-[#13110C]'
            : event.urgency === 'CRITICAL'
            ? 'border-[#FFB000]/70 bg-[#10131B]'
            : 'border-[#232B3A] bg-[#10131B]'
        }`}
      >
        <div
          className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
            isBlackSwan
              ? 'border-fuchsia-400/50 bg-fuchsia-500/15'
              : isFlashpoint
              ? 'border-[#FF3B30]/50 bg-[#FF3B30]/15'
              : isHistorical
              ? 'border-amber-400/40 bg-amber-500/10'
              : 'border-[#232B3A] bg-[#151A24]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold">
            {isFlashpoint ? (
              <ShieldAlert className={`w-4 h-4 animate-pulse ${isBlackSwan ? 'text-fuchsia-300' : 'text-[#FF3B30]'}`} />
            ) : (
              <Radio className={`w-4 h-4 ${isBlackSwan ? 'text-fuchsia-300 animate-pulse' : 'text-[#FFB000]'}`} />
            )}
            {isBlackSwan && (
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-300/70 text-fuchsia-200 text-[10px] tracking-wider">
                [ BLACK SWAN ]
              </span>
            )}
            {isHistorical && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[10px] tracking-wider">
                HISTORICAL ARCHIVE
              </span>
            )}
            <span className={isBlackSwan ? 'text-fuchsia-200' : isFlashpoint ? 'text-[#FF3B30]' : 'text-[#FFB000]'}>
              {event.category} // {event.urgency}
              {event.stage ? ` · STAGE ${event.stage}/5` : ''}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">DECISION REQUIRED</span>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <NoirPortrait
              dossier={dossier}
              fallbackName={event.speakerName}
              size="lg"
              accentHex={isBlackSwan ? '#E879F9' : isFlashpoint ? '#FF3B30' : '#FFB000'}
            />
            <div className="min-w-0">
              <div className="font-mono text-xs text-[#33FF66] font-bold">
                {event.speakerName}{' '}
                <span className="text-slate-400 font-normal">· {event.speakerRole}</span>
              </div>
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white mt-0.5">
                {event.title}
              </h3>
              {event.historicalInspiration && (
                <div className="font-mono text-[10px] text-amber-300/90 mt-0.5">
                  INSPIRED BY: {event.historicalInspiration}
                </div>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed bg-[#0A0C10] border border-[#232B3A] rounded p-3.5">
            {event.briefing}
          </p>

          <div className="space-y-2.5">
            {event.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onChoose(ch.id)}
                className="w-full min-h-[58px] text-left p-3.5 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66] hover:bg-[#33FF66]/10 transition cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-100">{ch.label}</span>
                  {ch.stance && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A] text-[#FFB000] shrink-0">
                      {ch.stance}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{ch.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. LIVE OPS FEED MODAL (APPROACH -> ENGAGEMENT -> EXTRACTION)
// ============================================================================

interface LiveOpsModalProps {
  record: LiveOperationRecord;
  onClose: () => void;
}

export function LiveOpsModal({ record, onClose }: LiveOpsModalProps) {
  const phases = extractLiveOpPhaseFeed(record);
  const isSuccess =
    record.simulation.outcome === 'DECISIVE_VICTORY' ||
    record.simulation.outcome === 'MISSION_SUCCESS' ||
    record.simulation.outcome === 'PYRRHIC_SUCCESS';

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="max-w-2xl w-full max-h-[92dvh] overflow-y-auto rounded-lg border border-[#33FF66]/50 bg-[#0F131B] shadow-2xl">
        <div className="px-4 py-3 border-b border-[#232B3A] bg-[#11151D] flex items-center justify-between">
          <span className="font-mono text-xs font-bold tracking-wider text-[#33FF66]">
            LIVE OPS TELEMETRY // {record.proposal.title}
          </span>
          <span
            className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded ${
              isSuccess
                ? 'bg-[#33FF66]/15 text-[#33FF66]'
                : 'bg-[#FF3B30]/20 text-[#FF3B30]'
            }`}
          >
            {record.simulation.outcome.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="p-4 space-y-4">
          <div className="space-y-2.5">
            {phases.map((p) => {
              const badgeColor = p.status.includes('SUCCESS')
                ? 'text-[#33FF66] border-[#33FF66]/45 bg-[#33FF66]/10'
                : p.status === 'PARTIAL'
                ? 'text-[#FFB000] border-[#FFB000]/45 bg-[#FFB000]/10'
                : 'text-[#FF3B30] border-[#FF3B30]/45 bg-[#FF3B30]/10';
              return (
                <div
                  key={p.phaseCode}
                  className="rounded border border-[#232B3A] bg-[#0A0C10] p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-bold text-slate-100">{p.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">
                        ROLL {p.roll} vs DIFF {p.difficulty} ({p.margin >= 0 ? `+${p.margin}` : p.margin})
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badgeColor}`}>
                        {p.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{p.telemetryLine}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
              <div className="text-[10px] text-slate-400">INTEL GAINED</div>
              <div className="text-sm font-bold text-[#33FF66]">+{record.intelGained}%</div>
            </div>
            <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
              <div className="text-[10px] text-slate-400">THREAT REDUCED</div>
              <div className="text-sm font-bold text-[#33FF66]">-{record.threatReduced}</div>
            </div>
            <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
              <div className="text-[10px] text-slate-400">CASUALTY INDEX</div>
              <div
                className={`text-sm font-bold ${
                  record.simulation.casualtyIndex === 0 ? 'text-[#33FF66]' : 'text-[#FF3B30]'
                }`}
              >
                {record.simulation.casualtyIndex}
              </div>
            </div>
            <div className="rounded border border-[#232B3A] bg-[#11151D] p-2.5">
              <div className="text-[10px] text-slate-400">COLLATERAL</div>
              <div className="text-sm font-bold text-[#FFB000]">
                {record.simulation.collateralIndex}%
              </div>
            </div>
          </div>

          {record.nodeNeutralized && (
            <div className="rounded border border-[#33FF66]/60 bg-[#33FF66]/10 p-3 font-mono text-xs text-[#33FF66] font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>HIGH-VALUE TARGET NEUTRALIZED: {record.nodeNeutralized} TIER ELIMINATED!</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded btn-neon-primary font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            [ ACKNOWLEDGE AFTER-ACTION REPORT ]
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. ELECTION & RETENTION MODAL (MIDTERM / PRESIDENTIAL)
// ============================================================================

interface ElectionModalProps {
  state: DefenseGameState;
  onAcknowledge: () => void;
}

export function ElectionModal({ state, onAcknowledge }: ElectionModalProps) {
  const tr = state.pendingElection;
  if (!tr) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-lg border border-[#FFB000]/60 bg-[#11151D] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-2 font-mono text-xs text-[#FFB000] font-bold">
          <Landmark className="w-4 h-4" />
          <span>
            {tr.kind === 'MIDTERM'
              ? `YEAR 2 MIDTERM ELECTIONS // TERM ${tr.termCompleted}`
              : `YEAR 4 PRESIDENTIAL ELECTION // TERM ${tr.termCompleted}`}
          </span>
        </div>

        <h2 className="font-display text-3xl font-bold uppercase text-white leading-tight">
          {tr.headline}
        </h2>

        <p className="text-sm text-slate-300 leading-relaxed">{tr.summary}</p>

        <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
          <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3">
            <div className="text-[10px] text-slate-400">CAPITOL HILL CONTROL</div>
            <div className="text-slate-100 font-bold mt-0.5">
              {state.administration.partyControl}
            </div>
          </div>
          <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-3">
            <div className="text-[10px] text-slate-400">RETENTION STATUS</div>
            <div
              className={`font-bold mt-0.5 ${
                tr.retained ? 'text-[#33FF66]' : 'text-[#FF3B30]'
              }`}
            >
              {tr.retained ? 'RETAINED IN COMMAND' : 'TENURE CONCLUDING'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onAcknowledge}
          className="w-full min-h-[48px] rounded bg-[#FFB000] hover:bg-[#ffc233] text-[#0A0C10] font-mono text-xs font-extrabold uppercase tracking-wider cursor-pointer"
        >
          {tr.retained ? '[ PROCEED TO NEXT SESSION ]' : '[ VIEW PRESIDENTIAL LIBRARY LEGACY ]'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 5. CONSTITUTIONAL ENDGAME MODAL (HERO / 25TH AMENDMENT / IMPEACHMENT)
// ============================================================================

interface ConstitutionalEndgameModalProps {
  state: DefenseGameState;
  onResolve: (
    decision:
      | 'SIGN_25TH'
      | 'REFUSE_25TH'
      | 'FIGHT_TRIAL'
      | 'RESIGN_HONORABLY'
      | 'CONTINUE_COMMAND'
      | 'RETIRE_TRIUMPH'
  ) => void;
}

export function ConstitutionalEndgameModal({
  state,
  onResolve,
}: ConstitutionalEndgameModalProps) {
  const eg = state.constitutionalEndgame;
  if (!eg) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-lg border border-[#FF3B30]/70 bg-[#120E12] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#FF3B30]">
          <Gavel className="w-4 h-4" />
          <span>CONSTITUTIONAL CROSSROADS // {eg.track}</span>
        </div>

        <h2 className="font-display text-3xl font-bold uppercase text-white">{eg.title}</h2>
        <p className="text-sm text-slate-200 leading-relaxed bg-[#0A0C10] border border-[#232B3A] rounded p-4">
          {eg.briefing}
        </p>

        {eg.track === 'AMENDMENT_25_SECTION_4' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onResolve('SIGN_25TH')}
              className="w-full min-h-[52px] px-4 py-3 rounded bg-[#FF3B30] hover:bg-[#ff544a] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              SIGN SECTION 4 DECLARATION WITH VP (TRIGGERS 21-DAY CONGRESSIONAL VOTE)
            </button>
            <button
              type="button"
              onClick={() => onResolve('REFUSE_25TH')}
              className="w-full min-h-[48px] px-4 py-3 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66] text-slate-200 font-mono text-xs font-bold uppercase cursor-pointer"
            >
              DECLINE TO SIGN — MAINTAIN CURRENT CHAIN OF COMMAND
            </button>
          </div>
        )}

        {eg.track === 'IMPEACHMENT_TRIAL' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onResolve('FIGHT_TRIAL')}
              className="w-full min-h-[52px] px-4 py-3 rounded bg-[#FFB000] hover:bg-[#ffc233] text-[#0A0C10] font-mono text-xs font-extrabold uppercase cursor-pointer"
            >
              STAND TRIAL IN THE U.S. SENATE (67 VOTES NEEDED TO CONVICT)
            </button>
            <button
              type="button"
              onClick={() => onResolve('RESIGN_HONORABLY')}
              className="w-full min-h-[48px] px-4 py-3 rounded border border-[#232B3A] bg-[#151A24] hover:border-slate-400 text-slate-200 font-mono text-xs font-bold uppercase cursor-pointer"
            >
              TENDER RESIGNATION TO PRESERVE PENTAGON STABILITY
            </button>
          </div>
        )}

        {eg.track === 'HISTORIC_HERO' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onResolve('CONTINUE_COMMAND')}
              className="w-full min-h-[52px] px-4 py-3 rounded bg-[#33FF66] hover:bg-[#4dff79] text-[#0A0C10] font-mono text-xs font-extrabold uppercase cursor-pointer"
            >
              ACCEPT CONGRESSIONAL COMMENDATION & CONTINUE COMMAND
            </button>
            <button
              type="button"
              onClick={() => onResolve('RETIRE_TRIUMPH')}
              className="w-full min-h-[48px] px-4 py-3 rounded border border-[#FFB000]/60 bg-[#FFB000]/10 text-[#FFB000] font-mono text-xs font-bold uppercase cursor-pointer"
            >
              RETIRE IN HISTORIC TRIUMPH (OPEN PRESIDENTIAL LIBRARY REPORT)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. PRESIDENTIAL LIBRARY LEGACY REPORT (S / A / B / C)
// ============================================================================

interface LegacyReportScreenProps {
  state: DefenseGameState;
  onStartFresh: () => void;
}

export function LegacyReportScreen({ state, onStartFresh }: LegacyReportScreenProps) {
  const rep = state.legacyReport;
  if (!rep) return null;

  const gradeColor =
    rep.grade === 'S'
      ? 'text-[#33FF66] border-[#33FF66] bg-[#33FF66]/10'
      : rep.grade === 'A'
      ? 'text-sky-300 border-sky-400 bg-sky-500/10'
      : rep.grade === 'B'
      ? 'text-[#FFB000] border-[#FFB000] bg-[#FFB000]/10'
      : 'text-[#FF3B30] border-[#FF3B30] bg-[#FF3B30]/10';

  return (
    <div className="min-h-dvh bg-[#0A0C10] scanline-bg text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full rounded-lg border border-[#232B3A] bg-[#11151D] p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#232B3A] pb-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#FFB000]">
              PRESIDENTIAL LIBRARY // ARCHIVAL LEGACY DOSSIER
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white mt-1">
              {rep.title}
            </h1>
            <div className="font-mono text-xs text-slate-400 mt-1">
              {state.secDefName} · TRACK: {rep.endgameTrack.replace(/_/g, ' ')}
            </div>
          </div>

          <div
            className={`w-20 h-20 rounded-lg border-2 flex flex-col items-center justify-center shrink-0 font-mono ${gradeColor}`}
          >
            <span className="text-4xl font-extrabold leading-none">{rep.grade}</span>
            <span className="text-[10px] mt-1">{rep.score}/100</span>
          </div>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed italic border-l-2 border-[#33FF66] pl-4">
          &ldquo;{rep.epitaph}&rdquo;
        </p>

        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
            HISTORICAL RECORD
          </div>
          <ul className="space-y-1.5 font-mono text-xs text-slate-300">
            {rep.highlights.map((line, i) => (
              <li
                key={i}
                className="rounded border border-[#232B3A] bg-[#0A0C10] px-3 py-2 flex items-center gap-2"
              >
                <Award className="w-3.5 h-3.5 text-[#33FF66] shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={onStartFresh}
          className="w-full min-h-[48px] rounded bg-[#33FF66] hover:bg-[#4dff79] text-[#0A0C10] font-mono text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
        >
          <Shield className="w-4 h-4" />
          <span>[ BEGIN NEW ADMINISTRATION ]</span>
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 7. JSON SAVE / LOAD & WAR POWERS LOBBY MODAL
// ============================================================================

interface SaveLoadModalProps {
  exportedJson: string;
  onSaveLocal: () => void;
  onLoadLocal: () => void;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export function SaveLoadModal({
  exportedJson,
  onSaveLocal,
  onLoadLocal,
  onImportJson,
  onClose,
}: SaveLoadModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDownload = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'situation-room-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported JSON dossier file.');
  };

  const handleImport = () => {
    const res = onImportJson(importText.trim());
    if (res.ok) {
      setFeedback('Campaign restored from JSON cleanly!');
      onClose();
    } else {
      setFeedback(res.error ?? 'Invalid JSON save file.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="max-w-xl w-full rounded-lg border border-[#232B3A] bg-[#11151D] shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#232B3A] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#33FF66]">
            <FileJson className="w-4 h-4" />
            <span>CLASSIFIED CAMPAIGN PERSISTENCE // JSON SAVE & LOAD</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded border border-[#232B3A] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onSaveLocal();
                setFeedback('Saved to browser localStorage.');
              }}
              className="min-h-[44px] rounded bg-[#33FF66] text-[#0A0C10] font-mono text-xs font-bold cursor-pointer"
            >
              SAVE LOCAL
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadLocal();
                setFeedback('Loaded from browser localStorage.');
              }}
              className="min-h-[44px] rounded border border-[#FFB000]/60 bg-[#FFB000]/10 text-[#FFB000] font-mono text-xs font-bold cursor-pointer"
            >
              LOAD LOCAL
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] rounded border border-[#232B3A] bg-[#151A24] text-slate-200 font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#33FF66]" />
              <span>EXPORT .JSON</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
              IMPORT JSON SAVE ENVELOPE
            </label>
            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Paste exported "the-situation-room" JSON envelope here...'
              className="w-full rounded bg-[#0A0C10] border border-[#232B3A] p-2.5 font-mono text-[11px] text-slate-200 focus:border-[#33FF66] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleImport}
              disabled={!importText.trim()}
              className="w-full min-h-[42px] rounded border border-[#33FF66]/60 bg-[#33FF66]/10 hover:bg-[#33FF66]/20 disabled:opacity-40 text-[#33FF66] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>RESTORE FROM JSON</span>
            </button>
          </div>

          {feedback && (
            <div className="rounded border border-[#232B3A] bg-[#0A0C10] px-3 py-2 font-mono text-xs text-[#FFB000] flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
