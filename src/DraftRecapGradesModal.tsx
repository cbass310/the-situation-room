import React, { useMemo } from 'react';
import { Award, CheckCircle2, Sparkles, X } from 'lucide-react';
import type { LeagueState } from './types';
import {
  compute32TeamDraftRecapAndGrades,
  type DraftLetterGrade,
} from './draftRecapEngine';
import { ComicNoirAvatar, TeamCrestSVG } from './NoirSvgStudio';
import { ModalPortal } from './ModalPortal';

export interface DraftRecapGradesModalProps {
  state: LeagueState;
  open: boolean;
  onClose: () => void;
  onAdvanceToCamp?: () => void;
}

function gradeBadgeClass(grade: DraftLetterGrade): string {
  if (grade.startsWith('A')) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60';
  }
  if (grade.startsWith('B')) {
    return 'bg-cyan-500/20 text-cyan-300 border-cyan-400/55';
  }
  if (grade.startsWith('C')) {
    return 'bg-amber-500/20 text-amber-300 border-amber-400/55';
  }
  return 'bg-rose-500/20 text-rose-300 border-rose-400/55';
}

export const DraftRecapGradesModal: React.FC<DraftRecapGradesModalProps> = ({
  state,
  open,
  onClose,
  onAdvanceToCamp,
}) => {
  const report = useMemo(() => compute32TeamDraftRecapAndGrades(state), [state]);

  if (!open) return null;

  const userTeam =
    state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const ownerById = new Map(state.owners.map((o) => [o.id, o]));

  return (
    <ModalPortal
      data-testid="post-draft-32team-grades-modal"
      zIndexClass="z-[105]"
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-amber-500/55 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div
          className="shrink-0 px-5 py-4 border-b border-[#1f2b3e] flex flex-wrap items-center justify-between gap-3"
          style={{
            background: `linear-gradient(125deg, ${userTeam?.color || '#10b981'}2e 0%, #111827 52%, #0b101b 100%)`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                {report.seasonYear} NFU Draft Final Recap · All 32 Clubs Graded
              </div>
              <h3 className="text-lg font-extrabold text-white truncate">
                Official 32-Team Draft Grades &amp; Executive Verdict
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-[#0b101b]/90 border border-emerald-500/50 flex items-center gap-2 font-mono text-xs">
              <span className="text-slate-300">{userTeam?.abbr} Class:</span>
              <span
                data-testid="post-draft-user-grade-badge"
                className={`px-2 py-0.5 rounded border font-black ${gradeBadgeClass(
                  report.userTeamRow.grade
                )}`}
              >
                {report.userTeamRow.grade}
              </span>
              <span className="text-slate-400 text-[11px]">
                (#{report.userRank}/32)
              </span>
            </div>
            <button
              type="button"
              data-testid="post-draft-grades-close-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-300 hover:text-white cursor-pointer transition"
              aria-label="Close Draft Grades"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 32-Team Grades Grid (Scrollable) */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          <div
            data-testid="post-draft-32team-grades-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
          >
            {report.teamGrades.map((row, idx) => {
              const ownerObj = ownerById.get(row.teamId);
              return (
                <div
                  key={row.teamId}
                  data-testid={`draft-grade-card-${row.abbr}`}
                  className={`rounded-xl border p-3 space-y-2 transition ${
                    row.isUser
                      ? 'bg-emerald-950/35 border-emerald-400/75 ring-1 ring-emerald-400/40'
                      : 'bg-[#111827] border-[#1f2b3e]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono font-bold text-slate-500 w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      {ownerObj && <TeamCrestSVG team={ownerObj} size={24} />}
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {row.city} {row.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {row.picksCount} Picks · {row.summaryTag}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border font-mono text-xs font-black shrink-0 ${gradeBadgeClass(
                        row.grade
                      )}`}
                    >
                      {row.grade}
                    </span>
                  </div>

                  <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="min-w-0 truncate">
                      <span className="text-amber-300 mr-1">
                        R{row.headlinePick.round} #{row.headlinePick.pickNo}
                      </span>
                      <span className="text-emerald-400 font-bold mr-1">
                        {row.headlinePick.pos}
                      </span>
                      <span className="font-sans font-bold text-slate-100">
                        {row.headlinePick.name}
                      </span>
                    </div>
                    <span className="text-cyan-300 font-bold shrink-0">
                      {row.headlinePick.ovr}/{row.headlinePick.pot}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Executive Reaction Strip: GM + Head Coach Portraits & Grades */}
        <div
          data-testid="post-draft-exec-reaction-strip"
          className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-[#1f2b3e] bg-[#0e1526] space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[28dvh] overflow-y-auto md:max-h-none md:overflow-visible">
            {[report.gmReaction, report.hcReaction].map((rx) => (
              <div
                key={rx.roleId}
                data-testid={`post-draft-reaction-${rx.roleId.toLowerCase()}`}
                className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 flex items-start gap-3"
              >
                <ComicNoirAvatar
                  personId={rx.personId}
                  name={rx.name}
                  roleLabel={rx.roleLabel}
                  entityType="STAFF"
                  avatarCategory={rx.roleId === 'GM' ? 'CSUITE_EXECUTIVE' : 'COACH'}
                  age={rx.age}
                  teamColor={userTeam?.color}
                  teamAbbr={userTeam?.abbr}
                  size="md"
                  hideBottomStamp
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                        {rx.roleLabel} Verdict · {rx.rating} OVR
                      </div>
                      <div className="text-sm font-extrabold text-white truncate">
                        {rx.name}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-black shrink-0 ${gradeBadgeClass(
                        rx.grade
                      )}`}
                    >
                      {rx.grade}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono font-bold text-amber-300">
                    {rx.headline}
                  </div>
                  <p className="text-xs text-slate-300 leading-snug italic">
                    {rx.quote}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                All 7 rounds complete. Undrafted Hidden Gems are ready to scout in Stage 6 Training Camp &amp; Free Agency.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1f2b3e] text-slate-200 font-mono text-xs font-bold cursor-pointer"
              >
                Close
              </button>
              {onAdvanceToCamp && (
                <button
                  type="button"
                  data-testid="post-draft-advance-to-camp-btn"
                  onClick={() => {
                    onClose();
                    onAdvanceToCamp();
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Proceed to Camp &rarr;</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
