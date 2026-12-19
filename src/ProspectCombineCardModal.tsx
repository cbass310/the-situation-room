import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { DraftProspect, LeagueState } from './types';
import { ComicNoirAvatar } from './ComicNoirAvatar';
import { buildProspectDossierAnalytics } from './prospectAnalytics';
import { ModalPortal } from './ModalPortal';

export interface ProspectCombineCardModalProps {
  prospect: DraftProspect;
  orderedProspects: DraftProspect[];
  allProspects: DraftProspect[];
  state: LeagueState;
  teamColor: string;
  teamAbbr: string;
  isUserOnTheClock: boolean;
  scoutingHoursLeft: number;
  visitedCount: number;
  onClose: () => void;
  onSelectProspect: (prospectId: string) => void;
  onToggleTarget: (prospectId: string) => void;
  onScoutTape?: (prospectId: string) => void;
  onTop30Visit?: (prospectId: string) => void;
  onDraftProspect?: (prospectId: string) => void;
}

export const ProspectCombineCardModal: React.FC<ProspectCombineCardModalProps> = ({
  prospect,
  orderedProspects,
  allProspects,
  state,
  teamColor,
  teamAbbr,
  isUserOnTheClock,
  scoutingHoursLeft,
  visitedCount,
  onClose,
  onSelectProspect,
  onToggleTarget,
  onScoutTape,
  onTop30Visit,
  onDraftProspect,
}) => {
  const [attrTab, setAttrTab] = useState<'SUMMARY' | 'ALL'>('SUMMARY');

  const analytics = useMemo(
    () => buildProspectDossierAnalytics(prospect, allProspects, state),
    [prospect, allProspects, state]
  );

  const currentIdx = useMemo(
    () => orderedProspects.findIndex((p) => p.id === prospect.id),
    [orderedProspects, prospect.id]
  );
  const prevProspect = currentIdx > 0 ? orderedProspects[currentIdx - 1] : null;
  const nextProspect =
    currentIdx >= 0 && currentIdx < orderedProspects.length - 1
      ? orderedProspects[currentIdx + 1]
      : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && prevProspect) onSelectProspect(prevProspect.id);
      else if (e.key === 'ArrowRight' && nextProspect) onSelectProspect(nextProspect.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onSelectProspect, prevProspect, nextProspect]);

  const displayedAttrs =
    attrTab === 'SUMMARY' ? analytics.keyAttributes : analytics.allAttributes;

  return (
    <ModalPortal
      data-testid="prospect-quick-inspect-modal"
      data-prospect-id={prospect.id}
      backdropClassName="bg-slate-950/80 backdrop-blur-sm"
      onBackdropClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Prospect Quick-Inspect Card: ${prospect.name}`}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-slate-700/80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER BAR */}
        <div
          className="relative px-4 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{
            background: `linear-gradient(125deg, ${teamColor}26 0%, rgba(11,16,27,0.97) 58%)`,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <ComicNoirAvatar
              personId={prospect.id}
              name={prospect.name}
              roleLabel={`${prospect.pos} Prospect`}
              entityType="PLAYER"
              avatarCategory="PLAYER"
              age={prospect.age}
              wardrobeMode="DRAFT_CAP"
              teamColor={teamColor}
              teamAbbr={teamAbbr}
              size="md"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[11px] font-black">
                  {prospect.pos}
                </span>
                <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-bold">
                  {prospect.archetype}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] font-bold">
                  Proj. Rd {prospect.projectedRound}
                </span>
                {prospect.isBloodRelativeLegacy && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/50 text-purple-200 font-mono text-[10px] font-bold">
                    🧬 {prospect.bloodlineRelation || 'Legacy'} of {prospect.bloodlineLegendName}
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white truncate">
                {prospect.name}
              </h3>
              <div className="text-xs font-mono text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span>🎓 {prospect.almaMaterCollege || prospect.college}</span>
                <span>·</span>
                <span>Age {prospect.age}</span>
                <span>·</span>
                <span>
                  {analytics.heightDisplay} / {analytics.weightLbs} lbs
                </span>
                <span>·</span>
                <span>
                  Hands {analytics.handSizeIn} · Arms {analytics.armLengthIn}
                </span>
              </div>
            </div>
          </div>

          {/* Board Rank Comparison + Scouting % */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="prospect-board-vs-consensus"
              className="bg-slate-950/90 border border-slate-700/80 rounded-xl px-3 py-2 text-right font-mono"
            >
              <div className="text-[10px] text-slate-400 uppercase font-bold">
                Your Staff vs. Consensus
              </div>
              <div className="flex items-center justify-end gap-2 mt-0.5">
                <span className="text-sm font-black text-emerald-400">
                  Staff #{analytics.staffRank}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-xs font-bold text-slate-300">
                  Cons #{analytics.consensusRank}
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    analytics.staffRankDelta >= 2
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : analytics.staffRankDelta <= -2
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {analytics.staffRankDelta >= 2
                    ? `+${analytics.staffRankDelta} Value`
                    : analytics.staffRankDelta <= -2
                    ? `${analytics.staffRankDelta} Reach`
                    : 'Aligned'}
                </span>
              </div>
              <div className="text-[11px] text-cyan-300 font-bold mt-0.5">
                OVR {analytics.staffOvrDisplay} · POT {analytics.staffPotDisplay} ·{' '}
                <span className="text-amber-300">{analytics.scoutingPct}% Scouted</span>
              </div>
            </div>

            <button
              type="button"
              data-testid="prospect-modal-close-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              aria-label="Close Prospect Card"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT 8 COLS: ATTRIBUTE BARS + COMBINE MEASURABLES */}
            <div className="lg:col-span-8 space-y-4">
              {/* Summary vs All Attributes Tabs + 2x4 Grid */}
              <section className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                      Position-Locked Scouting Ratings ({prospect.pos})
                    </div>
                    <div className="text-xs text-slate-400">
                      {attrTab === 'SUMMARY'
                        ? '8 Core Positional Attributes tailored to this position group'
                        : 'Complete 16-Attribute Technical & Athletic Scouting Breakdown'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      data-testid="prospect-tab-summary"
                      onClick={() => setAttrTab('SUMMARY')}
                      className={`px-3 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                        attrTab === 'SUMMARY'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Summary (8 Key)
                    </button>
                    <button
                      type="button"
                      data-testid="prospect-tab-all"
                      onClick={() => setAttrTab('ALL')}
                      className={`px-3 py-1 rounded text-xs font-mono font-bold transition cursor-pointer ${
                        attrTab === 'ALL'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      All Attributes (16)
                    </button>
                  </div>
                </div>

                <div
                  data-testid="prospect-attributes-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {displayedAttrs.map((attr) => {
                    const barColor =
                      attr.value >= 86
                        ? 'bg-emerald-400'
                        : attr.value >= 78
                        ? 'bg-cyan-400'
                        : attr.value >= 70
                        ? 'bg-amber-400'
                        : 'bg-rose-400';
                    return (
                      <div
                        key={attr.key}
                        data-testid={attr.isKey ? 'prospect-key-attr-bar' : 'prospect-sec-attr-bar'}
                        className="bg-slate-950/90 border border-slate-800/90 rounded-lg px-3 py-2 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200 truncate">
                            {attr.label}
                          </span>
                          <span className="font-mono font-bold text-white tabular-nums shrink-0 ml-2">
                            {analytics.scoutingPct >= 60 ? attr.value : `${attr.value - 3}-${Math.min(99, attr.value + 3)}`}{' '}
                            <span className="text-[10px] text-emerald-400">{attr.grade}</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${Math.min(100, attr.value)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Combine & Pro Day Measurables Strip with Positional Class Ranks */}
              <section
                data-testid="prospect-combine-strip"
                className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                    Indianapolis Combine &amp; Pro Day Measurables · Positional Class Ranks
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-[11px] font-black border ${
                      analytics.rasScore >= 9.0
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                        : 'bg-slate-900 text-cyan-300 border-slate-700'
                    }`}
                  >
                    RAS {analytics.rasScore.toFixed(2)} / 10.00
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {analytics.combineMetrics.map((m) => (
                    <div
                      key={m.id}
                      data-testid={`prospect-combine-metric-${m.id}`}
                      className="bg-slate-950/95 border border-slate-800 rounded-lg p-2.5 text-center space-y-1"
                    >
                      <div className="text-[10px] font-mono uppercase text-slate-400">
                        {m.label}
                      </div>
                      <div className="text-base font-mono font-black text-white tabular-nums">
                        {m.displayValue}
                      </div>
                      <div
                        data-testid="prospect-combine-pos-rank"
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded inline-block ${
                          m.posRank <= 3
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : m.percentile >= 60
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {m.posRankLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* RIGHT 4 COLS: INTANGIBLES, MEDICAL GRADE & PRE-DRAFT CHECKLIST */}
            <div className="lg:col-span-4 space-y-4">
              {/* Intangibles */}
              <section
                data-testid="prospect-intangibles-panel"
                className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Intangibles &amp; Makeup
                </div>
                <div className="space-y-2">
                  {analytics.intangibles.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-medium">{item.label}</span>
                        <span className="font-mono font-bold text-white tabular-nums">
                          {item.value}{' '}
                          <span className="text-[10px] text-purple-300">({item.tier})</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-purple-400"
                          style={{ width: `${item.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Medical Grade & Pre-Draft Checklist */}
              <section className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Medical &amp; Pre-Draft Visits
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      analytics.isMriVerified
                        ? prospect.medicalGrade.includes('A')
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                          : prospect.medicalGrade.includes('B')
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {analytics.isMriVerified ? prospect.medicalGrade : 'MRI Locked'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs font-mono">
                  {[
                    { label: 'Combine Interview', done: analytics.checklist.interviewDone },
                    { label: 'Pro Day / Private Workout', done: analytics.checklist.workoutDone },
                    { label: 'Top-30 HQ Visit & MRI', done: analytics.checklist.top30VisitDone },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800"
                    >
                      <span className="text-slate-300">{row.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                          row.done ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {row.done ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Complete
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3" /> Pending
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Inline Scouting Actions */}
                {(onScoutTape || onTop30Visit) && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {onScoutTape && !analytics.isTapeScouted && !analytics.isMriVerified && (
                      <button
                        type="button"
                        disabled={scoutingHoursLeft < 10}
                        onClick={() => onScoutTape(prospect.id)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-400/40 font-mono font-bold text-[11px] disabled:opacity-45 transition cursor-pointer"
                      >
                        Scout Tape (10h)
                      </button>
                    )}
                    {onTop30Visit && !analytics.isMriVerified && (
                      <button
                        type="button"
                        disabled={visitedCount >= 30}
                        onClick={() => onTop30Visit(prospect.id)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-200 hover:text-slate-950 border border-sky-400/40 font-mono font-bold text-[11px] disabled:opacity-45 transition cursor-pointer"
                      >
                        Top-30 Visit + MRI
                      </button>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* CHRONOLOGICAL SCOUTING REPORT LOG */}
          <section
            data-testid="prospect-scouting-log"
            className="bg-[#111827] border border-slate-800 rounded-xl p-3.5 space-y-2"
          >
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300">
              Chronological Scouting Report Log
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              {analytics.scoutingLog.map((entry) => (
                <div
                  key={entry.stage}
                  className={`rounded-lg p-2.5 border text-[11px] space-y-1 ${
                    entry.unlocked
                      ? 'bg-slate-950/95 border-slate-700/80 text-slate-200'
                      : 'bg-slate-950/45 border-slate-800/70 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[9px] uppercase font-bold">
                    <span className={entry.unlocked ? 'text-cyan-300' : 'text-slate-500'}>
                      {entry.stage}
                    </span>
                  </div>
                  <div className="text-[9px] font-mono text-slate-400">{entry.dateLabel}</div>
                  <p className="leading-snug">{entry.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ZERO-FRICTION FOOTER: < PREV / NEXT > + TARGET + INLINE DRAFT */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/95 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="prospect-modal-prev-btn"
              disabled={!prevProspect}
              onClick={() => prevProspect && onSelectProspect(prevProspect.id)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="text-[11px] font-mono text-slate-400">
              Board {currentIdx >= 0 ? currentIdx + 1 : 1} / {Math.max(1, orderedProspects.length)}
            </span>
            <button
              type="button"
              data-testid="prospect-modal-next-btn"
              disabled={!nextProspect}
              onClick={() => nextProspect && onSelectProspect(nextProspect.id)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="prospect-modal-target-btn"
              onClick={() => onToggleTarget(prospect.id)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                prospect.ownerTargetedProspect
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              {prospect.ownerTargetedProspect ? 'Targeted on Board ★' : 'Target Prospect'}
            </button>

            {isUserOnTheClock && onDraftProspect && (
              <button
                type="button"
                data-testid="prospect-modal-draft-btn"
                onClick={() => {
                  onDraftProspect(prospect.id);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-xs font-black shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                Draft {prospect.name}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
