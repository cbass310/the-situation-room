import { useState } from 'react';
import { Award, CheckCircle2, FolderOpen, Shield, Upload } from 'lucide-react';
import {
  CONFIRMATION_HEARING_QUESTIONS,
  POTUS_ARCHETYPE_RULES,
  POTUS_NAMES_BY_ARCHETYPE,
  type DefenseGameState,
  type PotusArchetypeId,
} from '../domain/defense';

interface TitleScreenProps {
  hasSavedCampaign: boolean;
  onStartNew: (secDefName: string, archetype: PotusArchetypeId) => void;
  onResumeSaved: () => void;
  onOpenImportModal: () => void;
}

const ARCHETYPES: PotusArchetypeId[] = [
  'DIPLOMAT',
  'DISRUPTOR',
  'TECHNOCRAT',
  'IRON_HAWK',
  'ISOLATIONIST',
];

export function TitleScreen({
  hasSavedCampaign,
  onStartNew,
  onResumeSaved,
  onOpenImportModal,
}: TitleScreenProps) {
  const [secDefName, setSecDefName] = useState('SecDef Jordan Hayes');
  const [archetype, setArchetype] = useState<PotusArchetypeId>('DIPLOMAT');

  return (
    <div className="min-h-dvh bg-[#0A0C10] scanline-bg text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full border border-[#232B3A] bg-[#0F131B]/95 rounded-lg p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232B3A] pb-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-[#33FF66]" />
            <div>
              <div className="font-mono text-[10px] tracking-[0.25em] text-[#33FF66] uppercase">
                TS/SCI // PENTAGON COMMAND SIMULATION
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-wider uppercase text-white">
                THE SITUATION ROOM
              </h1>
            </div>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded border border-[#FFB000]/40 bg-[#FFB000]/10 text-[#FFB000]">
            TERMINAL MOGUL CORE v1.0
          </span>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
          Take the oath as U.S. Secretary of Defense. Command five military branches, pierce the
          fog of war on three hostile syndicates, navigate the 60-Day War Powers Clock, and survive
          multi-term Washington politics across global flashpoints.
        </p>

        {/* SecDef Identity Input */}
        <div className="space-y-1.5">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-400">
            SECRETARY OF DEFENSE NOMINEE
          </label>
          <input
            type="text"
            value={secDefName}
            onChange={(e) => setSecDefName(e.target.value)}
            maxLength={42}
            className="w-full sm:max-w-md min-h-[44px] px-3 py-2 rounded bg-[#0A0C10] border border-[#232B3A] focus:border-[#33FF66] focus:outline-none font-mono text-sm text-slate-100"
          />
        </div>

        {/* POTUS Archetype Selector */}
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            SELECT APPOINTING PRESIDENT (POTUS ARCHETYPE & GAMEPLAY RULES)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ARCHETYPES.map((arch) => {
              const rule = POTUS_ARCHETYPE_RULES[arch];
              const selected = arch === archetype;
              return (
                <button
                  key={arch}
                  type="button"
                  onClick={() => setArchetype(arch)}
                  className={`text-left p-3 rounded border transition cursor-pointer ${
                    selected
                      ? 'border-[#33FF66] bg-[#33FF66]/10'
                      : 'border-[#232B3A] bg-[#11151D] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold uppercase text-white">
                      {rule.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#FFB000]">{arch}</span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                    {POTUS_NAMES_BY_ARCHETYPE[arch]}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">{rule.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Launch Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#232B3A]">
          <button
            type="button"
            onClick={() => onStartNew(secDefName, archetype)}
            className="min-h-[48px] px-6 py-2.5 rounded bg-[#33FF66] hover:bg-[#4dff79] text-[#0A0C10] font-mono text-xs font-extrabold tracking-widest uppercase shadow-[0_0_24px_rgba(51,255,102,0.28)] transition cursor-pointer"
          >
            [ BEGIN SENATE CONFIRMATION ]
          </button>

          {hasSavedCampaign && (
            <button
              type="button"
              onClick={onResumeSaved}
              className="min-h-[48px] px-5 py-2.5 rounded border border-[#FFB000]/60 bg-[#FFB000]/10 hover:bg-[#FFB000]/20 text-[#FFB000] font-mono text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>RESUME SAVED COMMAND</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenImportModal}
            className="min-h-[48px] px-4 py-2.5 rounded border border-[#232B3A] bg-[#151A24] hover:border-slate-500 text-slate-200 font-mono text-xs font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#33FF66]" />
            <span>IMPORT JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmationHearingModalProps {
  state: DefenseGameState;
  onAnswer: (optionId: string) => void;
  onTakeOath: () => void;
}

export function ConfirmationHearingScreen({
  state,
  onAnswer,
  onTakeOath,
}: ConfirmationHearingModalProps) {
  const { confirmation } = state;
  const question = CONFIRMATION_HEARING_QUESTIONS[confirmation.currentQuestionIndex];

  return (
    <div className="min-h-dvh bg-[#0A0C10] scanline-bg text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full border border-[#232B3A] bg-[#11151D] rounded-lg p-5 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232B3A] pb-3">
          <div>
            <div className="font-mono text-[10px] tracking-widest uppercase text-[#FFB000]">
              U.S. SENATE ARMED SERVICES COMMITTEE // CONFIRMATION HEARING
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white mt-0.5">
              Nominee: {state.secDefName}
            </h2>
          </div>
          <div className="font-mono text-xs px-3 py-1.5 rounded bg-[#0A0C10] border border-[#232B3A]">
            PROJECTED VOTE:{' '}
            <strong
              className={
                confirmation.projectedYesVotes >= 60
                  ? 'text-[#33FF66]'
                  : confirmation.projectedYesVotes >= 51
                  ? 'text-[#FFB000]'
                  : 'text-[#FF3B30]'
              }
            >
              {confirmation.completed
                ? `${confirmation.finalYesVotes}-${confirmation.finalNoVotes}`
                : `${confirmation.projectedYesVotes}-${100 - confirmation.projectedYesVotes}`}
            </strong>
          </div>
        </div>

        {/* Roll-call visual bar */}
        <div className="space-y-1">
          <div className="h-2.5 rounded bg-[#FF3B30]/40 overflow-hidden border border-[#232B3A]">
            <div
              className="h-full bg-[#33FF66] transition-all duration-500"
              style={{
                width: `${
                  confirmation.completed
                    ? confirmation.finalYesVotes
                    : confirmation.projectedYesVotes
                }%`,
              }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <span>51 VOTES REQUIRED (50-50 = VP TIE-BREAK)</span>
            <span>
              QUESTION {Math.min(confirmation.currentQuestionIndex + 1, 3)} OF 3
            </span>
          </div>
        </div>

        {!confirmation.completed && question ? (
          <div className="space-y-4">
            <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#33FF66] font-bold">{question.senatorName}</span>
                <span className="text-slate-400">{question.committeeRole}</span>
              </div>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                &ldquo;{question.question}&rdquo;
              </p>
            </div>

            <div className="space-y-2.5">
              {question.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onAnswer(opt.id)}
                  className="w-full min-h-[54px] text-left p-3.5 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#33FF66] hover:bg-[#33FF66]/10 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">{opt.label}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A] text-[#FFB000] shrink-0">
                      {opt.stance}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded border border-[#33FF66]/50 bg-[#33FF66]/10 p-5 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#33FF66] mx-auto" />
              <div className="font-mono text-xs uppercase tracking-widest text-[#33FF66]">
                SENATE ROLL-CALL COMPLETE
              </div>
              <div className="font-display text-4xl font-bold text-white">
                CONFIRMED {confirmation.finalYesVotes} – {confirmation.finalNoVotes}
              </div>
              {confirmation.vpTieBreakerUsed && (
                <div className="font-mono text-xs text-[#FFB000] font-bold">
                  VICE PRESIDENT CASTS DECIDING TIE-BREAKING VOTE (51–50)
                </div>
              )}
              <p className="text-xs text-slate-300 max-w-lg mx-auto">
                Starting Political Capital: <strong>{state.politicalCapital} PC</strong> · House
                Approval: <strong>{state.administration.stakeholders.HOUSE.approval}%</strong> ·
                Senate Approval:{' '}
                <strong>{state.administration.stakeholders.SENATE.approval}%</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={onTakeOath}
              className="w-full min-h-[50px] rounded bg-[#33FF66] hover:bg-[#4dff79] text-[#0A0C10] font-mono text-xs font-extrabold tracking-widest uppercase flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>[ TAKE OATH & ENTER THE SITUATION ROOM ]</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
