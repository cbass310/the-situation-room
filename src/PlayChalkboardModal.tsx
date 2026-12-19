import React, { useEffect } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Shield,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { BroadcastPlayFilmRecord } from './broadcastFilmEngine';
import { ComicNoirAvatar } from './ComicNoirAvatar';

export interface PlayChalkboardModalProps {
  plays: BroadcastPlayFilmRecord[];
  activePlayId: string;
  broadcastCrew?: {
    networkKey?: string;
    networkLabel?: string;
    pxp: { name: string };
    analyst: { name: string };
    sideline: { name: string };
  };
  onSelectPlayId: (playId: string) => void;
  onClose: () => void;
}

const arrowColorForCategory = (cat: BroadcastPlayFilmRecord['playCategory']) => {
  if (cat === 'TOUCHDOWN') return '#facc15';
  if (cat === 'RUN') return '#10b981';
  if (cat === 'PASS_COMPLETE') return '#38bdf8';
  if (cat === 'SACK' || cat === 'INTERCEPTION' || cat === 'PASS_INCOMPLETE') return '#f43f5e';
  if (cat === 'FIELD_GOAL') return '#f59e0b';
  return '#94a3b8';
};

export const PlayChalkboardModal: React.FC<PlayChalkboardModalProps> = ({
  plays,
  activePlayId,
  broadcastCrew,
  onSelectPlayId,
  onClose,
}) => {
  const currentIdx = Math.max(
    0,
    plays.findIndex((p) => p.id === activePlayId)
  );
  const play = plays[currentIdx] || plays[0];

  const prevPlay = currentIdx > 0 ? plays[currentIdx - 1] : null;
  const nextPlay = currentIdx < plays.length - 1 ? plays[currentIdx + 1] : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && prevPlay) onSelectPlayId(prevPlay.id);
      else if (e.key === 'ArrowRight' && nextPlay) onSelectPlayId(nextPlay.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onSelectPlayId, prevPlay, nextPlay]);

  if (!play) return null;

  const wpSign = play.possWpDeltaPct >= 0 ? '+' : '';
  const isPositiveWp = play.possWpDeltaPct >= 0;

  const isSpecialTeams =
    play.playCategory === 'FIELD_GOAL' ||
    play.playCategory === 'PUNT' ||
    play.playCategory === 'KICKOFF';
  const isFgPlay = play.playCategory === 'FIELD_GOAL';

  const localizeFilmLine = (text: string): string => {
    if (!text || !broadcastCrew || broadcastCrew.networkKey === 'REGIONAL_SUNDAY') return text;
    return text
      .replace(/Jim Vance \(Play-by-Play\)/g, `${broadcastCrew.pxp.name} (Play-by-Play)`)
      .replace(/Jim Vance/g, broadcastCrew.pxp.name)
      .replace(/Coach Troy Sterling \(Analyst\)/g, `${broadcastCrew.analyst.name} (Analyst)`)
      .replace(/Coach Troy Sterling \(Color\)/g, `${broadcastCrew.analyst.name} (Analyst)`)
      .replace(/Coach Troy Sterling/g, broadcastCrew.analyst.name)
      .replace(/Troy Sterling/g, broadcastCrew.analyst.name)
      .replace(/Brooke Mercer \(Sideline\)/g, `${broadcastCrew.sideline.name} (Sideline)`)
      .replace(/Brooke Mercer/g, broadcastCrew.sideline.name);
  };

  return (
    <ModalPortal
      zIndexClass="z-[100]"
      backdropClassName="bg-slate-950/85 backdrop-blur-sm"
      onBackdropClick={onClose}
      data-testid="play-chalkboard-modal"
      data-play-id={play.id}
      data-broadcast-crew={broadcastCrew?.networkKey || 'REGIONAL_SUNDAY'}
      role="dialog"
      aria-modal="true"
      aria-label={`Broadcast Film Room: ${play.offPlayName} vs ${play.defCallName}`}
    >
      <div
        data-testid="play-chalkboard-modal-card"
        className="gm-modal-surface w-full max-w-5xl max-h-[88dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-slate-700/80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP COMPACT SCOREBUG + HORIZONTAL DRIVE PROGRESS STRIP */}
        <div
          className="px-4 py-3 border-b border-slate-800 space-y-2.5 shrink-0"
          style={{
            background: `linear-gradient(120deg, ${play.possTeamColor}28 0%, rgba(11,16,27,0.97) 58%)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-black uppercase text-[10px] inline-flex items-center gap-1">
                <Film className="w-3 h-3" />
                BROADCAST FILM ROOM
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-white font-bold tabular-nums">
                {play.awayAbbr} {play.awayScoreAfter} — {play.homeAbbr} {play.homeScoreAfter}
              </span>
              <span className="text-cyan-300 font-bold tabular-nums">
                {play.quarterLabel} · {play.clockLabel} · {play.downDistance}
              </span>
              <span
                data-testid="chalkboard-wp-shift"
                className={`px-2 py-0.5 rounded font-black text-[11px] border tabular-nums ${
                  isPositiveWp
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                    : 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                }`}
              >
                {play.possTeamAbbr} {wpSign}
                {play.possWpDeltaPct.toFixed(1)}% WP
              </span>
            </div>

            <button
              type="button"
              data-testid="chalkboard-close-btn"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
              aria-label="Close Play Chalkboard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Horizontal Drive Progress Strip */}
          <div
            data-testid="chalkboard-drive-strip"
            className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-1.5 space-y-1"
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>
                Drive #{play.driveNo} Progression ({play.possTeamAbbr} Ball · {play.startYard} yd →{' '}
                {play.endYard >= 100 ? 'TD (EZ)' : `${play.endYard} yd`} ·{' '}
                <strong className="text-white">
                  {play.yardsGained >= 0 ? '+' : ''}
                  {play.yardsGained} yds
                </strong>
                )
              </span>
              <span className="text-slate-300">
                {play.offFormation} · {play.offPlayName} vs. {play.defCallName}
              </span>
            </div>
            <svg viewBox="0 0 600 28" className="w-full h-6 block">
              <rect x="20" y="6" width="560" height="16" rx="3" fill="#064e3b" stroke="#065f46" />
              {[20, 40, 50, 60, 80].map((yd) => (
                <line
                  key={yd}
                  x1={20 + yd * 5.6}
                  y1="6"
                  x2={20 + yd * 5.6}
                  y2="22"
                  stroke="#ffffff"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
              ))}
              {play.drivePlays.map((dp, idx) => {
                const x1 = 20 + Math.max(0, Math.min(100, dp.startYard)) * 5.6;
                const x2 = 20 + Math.max(0, Math.min(100, dp.endYard)) * 5.6;
                const y = 10 + (idx % 2) * 7;
                const isThisSnap = dp.playId === play.id || idx === play.drivePlays.length - 1;
                const col = arrowColorForCategory(dp.category);
                return (
                  <g key={`${dp.playId}_${idx}`} opacity={isThisSnap ? 1 : 0.6}>
                    <line
                      x1={x1}
                      y1={y}
                      x2={x2}
                      y2={y}
                      stroke={col}
                      strokeWidth={isThisSnap ? '3.2' : '2'}
                      strokeLinecap="round"
                    />
                    <circle cx={x2} cy={y} r={isThisSnap ? '3.5' : '2.2'} fill={col} />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3.5">
          {/* Play Headline & Outcome Tags */}
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-3 flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm font-bold text-white leading-snug">
                {localizeFilmLine(play.pbpText)}
              </div>
              <div
                data-testid="chalkboard-analyst-note"
                className="text-[11px] font-mono text-sky-300 leading-snug"
              >
                {localizeFilmLine(play.analystNote)}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {play.outcomeTags.map((tag) => (
                <span
                  key={tag}
                  data-testid="chalkboard-outcome-tag"
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-black uppercase border ${
                    tag.includes('TOUCHDOWN')
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                      : tag.includes('BLITZ') || tag.includes('PRESSUR') || tag.includes('TURNOVER') || tag.includes('SACK')
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                      : tag.includes('DISGUISE')
                      ? 'bg-purple-500/20 text-purple-200 border-purple-400/50'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* STREAMLINED XS & OS CHALKBOARD VIEW (TELESTRATOR + OFFENSE/DEFENSE DIAGRAMS) */}
          <div className="space-y-3.5">
              {/* v7.5.7: ZOOMED-IN 20-YARD BROADCAST TELESTRATOR SCHEMATIC */}
              {(() => {
                const filmRoomKey = (() => {
                  const yds = play.yardsGained;
                  if (isFgPlay) {
                    return yds >= 0
                      ? `Special Teams protection held the edges — clean snap, hold, and ${Math.max(20, Math.abs(yds))}-yd kick through the uprights.`
                      : `Interior push disrupted the kick trajectory off the snap.`;
                  }
                  if (play.playCategory === 'PUNT' || play.playCategory === 'KICKOFF') {
                    return `Coverage lanes compressed the return alley cleanly to flip field position.`;
                  }
                  if (play.playCategory === 'SACK') {
                    return `Pass rush won the edge leverage against ${play.offFormation} for a ${yds}-yd sack.`;
                  }
                  if (play.playCategory === 'INTERCEPTION') {
                    return `${play.defCallName} jumped the throwing window on ${play.offPlayName} for a momentum-swinging takeaway.`;
                  }
                  if (play.playCategory === 'PASS_INCOMPLETE') {
                    return `${play.defCallName} closed the separation window on ${play.offPlayName} to force an incompletion.`;
                  }
                  if (play.offConcept === 'QB_SNEAK_GOAL_LINE') {
                    return `Interior OL wedge won pad level at the goal line for +${yds} ${yds === 1 ? 'yd' : 'yds'}.`;
                  }
                  if (play.offConcept === 'INSIDE_ZONE_RUN' || play.offConcept === 'OUTSIDE_SWEEP_RUN') {
                    return yds >= 5
                      ? `Ball carrier hit the cutback lane against ${play.defCallName} for +${yds} yds.`
                      : `Front seven filled the gap quickly against ${play.offPlayName} (${yds >= 0 ? `+${yds}` : yds} yds).`;
                  }
                  if (play.offConcept === 'SCREEN_PASS') {
                    return `Escort convoy sealed the perimeter against ${play.defCallName} for +${yds} yds.`;
                  }
                  return yds >= 12
                    ? `Receiver exploited the soft spot in ${play.defCallName} for an explosive +${yds}-yd gain.`
                    : `Quick timing route beat ${play.defCallName} leverage for +${yds} yds.`;
                })();

                const isRunConcept =
                  play.offConcept === 'INSIDE_ZONE_RUN' ||
                  play.offConcept === 'OUTSIDE_SWEEP_RUN' ||
                  play.offConcept === 'QB_SNEAK_GOAL_LINE';
                const isBlitzDef =
                  play.defShell === 'COVER_0_BLITZ' || play.outcomeTags.includes('BLITZED');
                const telestratorAccent = arrowColorForCategory(play.playCategory);

                return (
                  <div
                    data-testid="telestrator-20yd-schematic"
                    className="bg-[#071510] border border-emerald-500/45 rounded-xl p-3 space-y-2 shadow-lg"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black uppercase text-[10px]">
                          20-YD TELESTRATOR
                        </span>
                        <span className="text-white font-bold">
                          {play.offFormation} · {play.offPlayName}
                        </span>
                        <span className="text-slate-500">vs.</span>
                        <span className="text-sky-300 font-bold">
                          {play.defCallName} ({play.preSnapShell})
                        </span>
                      </div>
                      <span className="text-[10px] text-amber-300 font-bold tabular-nums">
                        LOS: {play.startYard} yd · {play.yardsGained >= 0 ? `+${play.yardsGained}` : play.yardsGained} yds
                      </span>
                    </div>

                    <svg
                      key={`telestrator_${play.id}`}
                      data-testid="telestrator-20yd-svg"
                      data-off-concept={play.offConcept}
                      data-def-shell={play.defShell}
                      viewBox="0 0 720 190"
                      className="w-full h-44 rounded-lg bg-[#052319] border border-emerald-500/30 block"
                    >
                      <defs>
                        <marker id="tele_arr_gold" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <polygon points="0 0, 7 3.5, 0 7" fill="#facc15" />
                        </marker>
                        <marker id="tele_arr_cyan" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <polygon points="0 0, 7 3.5, 0 7" fill="#38bdf8" />
                        </marker>
                        <marker id="tele_arr_green" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <polygon points="0 0, 7 3.5, 0 7" fill="#10b981" />
                        </marker>
                        <marker id="tele_arr_red" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <polygon points="0 0, 7 3.5, 0 7" fill="#f43f5e" />
                        </marker>
                      </defs>

                      {/* Zoomed 20-Yard Broadcast Field Bands (-5, LOS, +5, +10, +15) */}
                      {[0, 1, 2, 3].map((band) => (
                        <rect
                          key={`tband_${band}`}
                          x={band * 180}
                          y="0"
                          width="180"
                          height="190"
                          fill={band % 2 === 0 ? '#063325' : '#05271c'}
                          fillOpacity="0.65"
                        />
                      ))}
                      {[
                        { x: 110, label: '-5 YD', col: '#94a3b8' },
                        { x: 240, label: 'LOS', col: '#38bdf8' },
                        { x: 390, label: '+5 YD', col: '#94a3b8' },
                        { x: 540, label: '+10 YD', col: '#facc15' },
                        { x: 675, label: '+15 YD', col: '#94a3b8' },
                      ].map((m) => (
                        <g key={m.label}>
                          <line
                            x1={m.x}
                            y1="0"
                            x2={m.x}
                            y2="190"
                            stroke={m.col}
                            strokeWidth={m.label === 'LOS' || m.label === '+10 YD' ? '2.2' : '1.1'}
                            strokeOpacity={m.label === 'LOS' ? '0.85' : '0.45'}
                            strokeDasharray={m.label === '+10 YD' ? '6 4' : m.label === 'LOS' ? 'none' : '4 4'}
                          />
                          <text
                            x={m.x + 4}
                            y="15"
                            fill={m.col}
                            fontSize="9"
                            fontFamily="monospace"
                            fontWeight="800"
                          >
                            {m.label}
                          </text>
                        </g>
                      ))}

                      {isSpecialTeams ? (
                        <g data-testid="telestrator-special-teams">
                          {/* Zoomed ST Kick Protection & Arc */}
                          {[64, 80, 96, 112, 128].map((y, idx) => (
                            <g key={`st_o_${idx}`}>
                              <circle cx="222" cy={y} r="7" fill="#060911" stroke="#10b981" strokeWidth="2" />
                              <text x="222" y={y + 3} textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="900">O</text>
                              <text x="264" y={y + 4} textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="900" fontFamily="monospace">X</text>
                            </g>
                          ))}
                          <circle cx="152" cy="96" r="9" fill="#facc15" stroke="#ffffff" strokeWidth="1.5" />
                          <text x="152" y="99" textAnchor="middle" fill="#060911" fontSize="8.5" fontWeight="900" fontFamily="monospace">
                            {isFgPlay ? 'K' : 'P'}
                          </text>
                          <path
                            pathLength={1}
                            d="M 164 96 Q 410 18 668 92"
                            fill="none"
                            stroke="#facc15"
                            strokeWidth="3.5"
                            markerEnd="url(#tele_arr_gold)"
                            className="telestrator-arrow-draw"
                          />
                          {isFgPlay && (
                            <path
                              d="M 678 52 L 678 138 M 678 95 L 700 95"
                              stroke="#facc15"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      ) : (
                        <g data-testid="telestrator-scrimmage">
                          {/* 5 Offensive Linemen (O) + QB + RB + 3 Receivers */}
                          {[66, 81, 96, 111, 126].map((y, idx) => (
                            <g key={`tele_ol_${idx}`}>
                              <circle cx="224" cy={y} r="7" fill="#060911" stroke="#10b981" strokeWidth="2" />
                              <text x="224" y={y + 3} textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="900" fontFamily="monospace">O</text>
                            </g>
                          ))}
                          {/* QB & RB */}
                          <circle cx="176" cy="96" r="8.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                          <text x="176" y="99" textAnchor="middle" fill="#060911" fontSize="7.5" fontWeight="900" fontFamily="monospace">QB</text>
                          <circle cx="148" cy="116" r="7.5" fill="#060911" stroke="#10b981" strokeWidth="2" />
                          <text x="148" y="119" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontWeight="900" fontFamily="monospace">RB</text>
                          {/* Receivers (O) */}
                          {[
                            { x: 222, y: 28, l: 'O' },
                            { x: 214, y: 146, l: 'O' },
                            { x: 222, y: 170, l: 'O' },
                          ].map((r, i) => (
                            <g key={`tele_wr_${i}`}>
                              <circle cx={r.x} cy={r.y} r="7.5" fill="#060911" stroke="#facc15" strokeWidth="2" />
                              <text x={r.x} y={r.y + 3} textAnchor="middle" fill="#fde68a" fontSize="8" fontWeight="900" fontFamily="monospace">{r.l}</text>
                            </g>
                          ))}

                          {/* Defensive Front + Coverage (X) */}
                          {[
                            { x: 262, y: 66 },
                            { x: 262, y: 88 },
                            { x: 262, y: 108 },
                            { x: 262, y: 128 },
                            { x: 318, y: 74 },
                            { x: 318, y: 118 },
                            { x: 348, y: 28 },
                            { x: 348, y: 168 },
                            { x: 478, y: 54 },
                            { x: 478, y: 142 },
                          ].map((d, i) => (
                            <text
                              key={`tele_x_${i}`}
                              x={d.x}
                              y={d.y + 4}
                              textAnchor="middle"
                              fill="#fda4af"
                              fontSize="13"
                              fontWeight="900"
                              fontFamily="monospace"
                            >
                              X
                            </text>
                          ))}

                          {/* 3-4 Animated Telestrator Route / Run / Blitz Arrows */}
                          {isRunConcept ? (
                            <>
                              <path
                                pathLength={1}
                                d={
                                  play.offConcept === 'OUTSIDE_SWEEP_RUN'
                                    ? 'M 156 116 Q 214 148 292 152 L 486 132'
                                    : play.offConcept === 'QB_SNEAK_GOAL_LINE'
                                    ? 'M 184 96 L 348 96'
                                    : 'M 156 114 L 246 98 L 448 84'
                                }
                                fill="none"
                                stroke={telestratorAccent}
                                strokeWidth="4"
                                strokeLinecap="round"
                                markerEnd="url(#tele_arr_green)"
                                className="telestrator-arrow-draw"
                              />
                              <path
                                pathLength={1}
                                d="M 232 81 L 284 72"
                                fill="none"
                                stroke="#94a3b8"
                                strokeWidth="2.2"
                                className="telestrator-arrow-draw"
                              />
                              <path
                                pathLength={1}
                                d="M 232 111 L 286 122"
                                fill="none"
                                stroke="#94a3b8"
                                strokeWidth="2.2"
                                className="telestrator-arrow-draw"
                              />
                            </>
                          ) : play.offConcept === 'SCREEN_PASS' ? (
                            <>
                              <path
                                pathLength={1}
                                d="M 182 104 Q 190 144 226 154"
                                fill="none"
                                stroke="#facc15"
                                strokeWidth="2.5"
                                strokeDasharray="4 3"
                              />
                              <path
                                pathLength={1}
                                d="M 156 120 Q 194 156 268 158 L 482 146"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="3.8"
                                markerEnd="url(#tele_arr_green)"
                                className="telestrator-arrow-draw"
                              />
                              <path
                                pathLength={1}
                                d="M 230 28 L 490 24"
                                fill="none"
                                stroke="#38bdf8"
                                strokeWidth="2.4"
                                markerEnd="url(#tele_arr_cyan)"
                                className="telestrator-arrow-draw"
                              />
                            </>
                          ) : (
                            <>
                              {/* Primary Target Route (Gold) */}
                              <path
                                pathLength={1}
                                d={
                                  play.offConcept === 'SHOTGUN_FOUR_VERTS'
                                    ? 'M 230 28 L 598 24'
                                    : play.offConcept === 'PLAY_ACTION_POST'
                                    ? 'M 230 28 L 386 30 L 574 88'
                                    : 'M 222 146 L 348 142 L 456 96'
                                }
                                fill="none"
                                stroke="#facc15"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                markerEnd="url(#tele_arr_gold)"
                                className="telestrator-arrow-draw"
                              />
                              {/* Secondary & Checkdown Routes (Cyan / Emerald) */}
                              <path
                                pathLength={1}
                                d="M 230 170 L 420 170 L 520 138"
                                fill="none"
                                stroke="#38bdf8"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                markerEnd="url(#tele_arr_cyan)"
                                className="telestrator-arrow-draw"
                              />
                              <path
                                pathLength={1}
                                d="M 156 118 Q 204 128 296 128"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                markerEnd="url(#tele_arr_green)"
                                className="telestrator-arrow-draw"
                              />
                            </>
                          )}

                          {/* Defensive Blitz / Pass-Rush Pressure Arrow */}
                          {(isBlitzDef || play.playCategory === 'SACK') && (
                            <path
                              pathLength={1}
                              d="M 312 74 Q 250 76 186 92"
                              fill="none"
                              stroke="#f43f5e"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              markerEnd="url(#tele_arr_red)"
                              className="telestrator-arrow-draw"
                            />
                          )}
                        </g>
                      )}
                    </svg>

                    {/* 1-Line Film Room Key */}
                    <div
                      data-testid="telestrator-film-room-key"
                      className="px-3 py-1.5 rounded-lg bg-[#0b101b] border border-amber-500/30 text-xs font-mono text-amber-200 flex items-center gap-2"
                    >
                      <span className="text-[10px] font-black uppercase text-amber-400 shrink-0">
                        FILM ROOM KEY:
                      </span>
                      <span className="text-slate-100">{filmRoomKey}</span>
                    </div>
                  </div>
                );
              })()}

              {/* SIDE-BY-SIDE OFFENSIVE & DEFENSIVE SVG CHALKBOARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* OFFENSIVE CHALKBOARD */}
              <div className="bg-[#0b1526] border border-emerald-500/35 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="font-black text-emerald-400 uppercase flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {isSpecialTeams ? 'SPECIAL TEAMS' : 'OFFENSE'} · {play.offPlayName}
                  </span>
                  <span className="text-[10px] text-slate-300">{play.offFormation}</span>
                </div>
                <svg
                  data-testid="chalkboard-offense-svg"
                  data-special-teams={isSpecialTeams ? play.playCategory : 'false'}
                  data-off-concept={play.offConcept}
                  data-play-type={play.playType || play.offConcept}
                  viewBox="0 0 360 190"
                  className="w-full h-44 rounded-lg bg-[#07111e] border border-slate-800 block"
                >
                  <defs>
                    <marker id="chalk_arrow_em" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                      <polygon points="0 0, 7 3.5, 0 7" fill="#10b981" />
                    </marker>
                    <marker id="chalk_arrow_cy" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                      <polygon points="0 0, 7 3.5, 0 7" fill="#38bdf8" />
                    </marker>
                    <marker id="chalk_arrow_gd" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                      <polygon points="0 0, 7 3.5, 0 7" fill="#facc15" />
                    </marker>
                  </defs>
                  {/* Field Hash Lines & Line of Scrimmage */}
                  {[40, 80, 120, 160].map((y) => (
                    <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#1e293b" strokeDasharray="4 4" />
                  ))}
                  <line x1="0" y1="126" x2="360" y2="126" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.65" />

                  {isFgPlay ? (
                    /* DEDICATED FIELD GOAL / EXTRA POINT HEAVY PROTECTION CHALKBOARD */
                    <g data-testid="chalkboard-fg-offense">
                      {/* Yellow Goalpost Uprights at Top Center */}
                      <path d="M 152 14 L 152 38 L 208 38 L 208 14 M 180 38 L 180 54" fill="none" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
                      {/* 9-Man Heavy Wing Protection Wall (LS + 6 interior + 2 wings) */}
                      {[84, 108, 132, 156, 180, 204, 228, 252, 276].map((x, i) => {
                        const isWing = i === 0 || i === 8;
                        const yPos = isWing ? 136 : 128;
                        return (
                          <g key={`fg_ol_${i}`}>
                            <rect
                              x={x - 6.5}
                              y={yPos}
                              width="13"
                              height="13"
                              rx={i === 4 ? 0 : 6.5}
                              fill="#0f172a"
                              stroke={i === 4 ? '#facc15' : '#94a3b8'}
                              strokeWidth="2"
                            />
                            <line x1={x} y1={yPos - 2} x2={isWing ? (i === 0 ? x - 8 : x + 8) : x} y2={yPos - 14} stroke="#94a3b8" strokeWidth="1.8" />
                          </g>
                        );
                      })}
                      {/* Long Snap Path: LS (180,134) -> Holder (180,162) */}
                      <line x1="180" y1="142" x2="180" y2="155" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="3 2" markerEnd="url(#chalk_arrow_cy)" />
                      {/* Holder & Placekicker */}
                      <circle cx="180" cy="162" r="7.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.4" />
                      <text x="180" y="165" textAnchor="middle" fill="#060911" fontSize="8" fontWeight="900" fontFamily="monospace">H</text>
                      <circle cx="152" cy="176" r="8" fill="#facc15" stroke="#ffffff" strokeWidth="1.5" />
                      <text x="152" y="179" textAnchor="middle" fill="#060911" fontSize="8.5" fontWeight="900" fontFamily="monospace">K</text>
                      {/* Kicker approach step -> Soaring Gold Kick Arc Through Uprights */}
                      <path d="M 159 172 L 174 165" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 2" />
                      <path d="M 180 154 Q 186 88 180 22" fill="none" stroke="#facc15" strokeWidth="3.4" markerEnd="url(#chalk_arrow_gd)" />
                      <text x="275" y="28" fill="#fde68a" fontSize="9" fontFamily="monospace" fontWeight="800">
                        {play.yardsGained}-YD KICK ARC
                      </text>
                    </g>
                  ) : isSpecialTeams ? (
                    /* DEDICATED PUNT / KICKOFF SPECIAL TEAMS CHALKBOARD */
                    <g data-testid="chalkboard-st-punt-kickoff">
                      {/* Spread Punt / Kickoff Line + Dual Gunners */}
                      {[132, 156, 180, 204, 228].map((x, i) => (
                        <rect key={`st_l_${i}`} x={x - 6} y="128" width="12" height="12" rx={i === 2 ? 0 : 6} fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
                      ))}
                      {[154, 206].map((x, i) => (
                        <g key={`st_sh_${i}`}>
                          <circle cx={x} cy="150" r="7" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                          <text x={x} y="153" textAnchor="middle" fill="#10b981" fontSize="6.5" fontWeight="800">PP</text>
                        </g>
                      ))}
                      {/* Wide Gunners Sprinting Downfield */}
                      <circle cx="46" cy="132" r="7.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                      <text x="46" y="135" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="800">G</text>
                      <path d="M 46 124 L 62 32" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#chalk_arrow_cy)" />
                      <circle cx="314" cy="132" r="7.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                      <text x="314" y="135" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="800">G</text>
                      <path d="M 314 124 L 298 32" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#chalk_arrow_cy)" />
                      {/* Punter / Kicker Deep Spiral Arc */}
                      <circle cx="180" cy="172" r="8" fill="#facc15" stroke="#ffffff" strokeWidth="1.5" />
                      <text x="180" y="175" textAnchor="middle" fill="#060911" fontSize="8" fontWeight="900">
                        {play.playCategory === 'PUNT' ? 'P' : 'K'}
                      </text>
                      <path d="M 180 164 Q 204 94 180 24" fill="none" stroke="#facc15" strokeWidth="3.2" strokeDasharray="5 3" markerEnd="url(#chalk_arrow_gd)" />
                    </g>
                  ) : (
                    <>
                  {/* 5 Offensive Linemen + Blocking Assignments */}
                  {[132, 156, 180, 204, 228].map((x, i) => (
                    <g key={`ol_${i}`}>
                      <rect
                        x={x - 7}
                        y="128"
                        width="14"
                        height="14"
                        rx={i === 2 ? 0 : 7}
                        fill="#0f172a"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                      <line
                        x1={x}
                        y1="126"
                        x2={play.offConcept === 'OUTSIDE_SWEEP_RUN' ? x + 12 : x}
                        y2="110"
                        stroke="#94a3b8"
                        strokeWidth="1.8"
                      />
                      <line
                        x1={(play.offConcept === 'OUTSIDE_SWEEP_RUN' ? x + 12 : x) - 5}
                        y1="110"
                        x2={(play.offConcept === 'OUTSIDE_SWEEP_RUN' ? x + 12 : x) + 5}
                        y2="110"
                        stroke="#94a3b8"
                        strokeWidth="2"
                      />
                    </g>
                  ))}

                  {/* QB & RB */}
                  <circle cx="180" cy="162" r="8" fill="#10b981" stroke="#ffffff" strokeWidth="1.6" />
                  <text x="180" y="165" textAnchor="middle" fill="#060911" fontSize="8" fontWeight="900" fontFamily="monospace">
                    QB
                  </text>
                  <circle cx="152" cy="172" r="7.5" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                  <text x="152" y="175" textAnchor="middle" fill="#10b981" fontSize="7.5" fontWeight="800" fontFamily="monospace">
                    RB
                  </text>

                  {/* WR1 / WR2 / TE Route Trees by Concept */}
                  <circle cx="44" cy="134" r="7.5" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
                  <text x="44" y="137" textAnchor="middle" fill="#facc15" fontSize="7.5" fontWeight="800">X</text>
                  <circle cx="256" cy="136" r="7.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                  <text x="256" y="139" textAnchor="middle" fill="#38bdf8" fontSize="7.5" fontWeight="800">Y</text>
                  <circle cx="316" cy="134" r="7.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                  <text x="316" y="137" textAnchor="middle" fill="#38bdf8" fontSize="7.5" fontWeight="800">Z</text>

                  {play.offConcept === 'QB_SNEAK_GOAL_LINE' ? (
                    <g data-testid="chalkboard-concept-qb-sneak">
                      {/* Goal Line End Zone Strip */}
                      <rect x="0" y="0" width="360" height="44" fill="#10b981" fillOpacity="0.14" />
                      <line x1="0" y1="44" x2="360" y2="44" stroke="#facc15" strokeWidth="2" strokeDasharray="6 4" />
                      <text x="180" y="24" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontFamily="monospace" fontWeight="900">
                        GOAL LINE · QB WEDGE SNEAK
                      </text>
                      {/* Heavy TE + FB Wedge Blockers */}
                      <circle cx="108" cy="134" r="7" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                      <text x="108" y="137" textAnchor="middle" fill="#10b981" fontSize="6.5" fontWeight="800">TE</text>
                      <circle cx="252" cy="134" r="7" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                      <text x="252" y="137" textAnchor="middle" fill="#10b981" fontSize="6.5" fontWeight="800">TE</text>
                      <path d="M 108 126 L 124 98 M 252 126 L 236 98" fill="none" stroke="#94a3b8" strokeWidth="2" />
                      {/* QB Direct Surge Over Center Into End Zone */}
                      <path d="M 180 152 L 180 48" fill="none" stroke="#facc15" strokeWidth="4" markerEnd="url(#chalk_arrow_gd)" />
                      <path d="M 152 164 L 172 138" fill="none" stroke="#10b981" strokeWidth="2.2" strokeDasharray="3 2" />
                    </g>
                  ) : play.offConcept === 'INSIDE_ZONE_RUN' || play.offConcept === 'OUTSIDE_SWEEP_RUN' ? (
                    <g data-testid={play.offConcept === 'OUTSIDE_SWEEP_RUN' ? 'chalkboard-concept-outside-run' : 'chalkboard-concept-inside-run'}>
                      <path
                        d={
                          play.offConcept === 'OUTSIDE_SWEEP_RUN'
                            ? 'M 152 164 Q 218 158 298 124 L 322 52'
                            : 'M 152 164 L 192 138 L 194 56'
                        }
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="3.5"
                        markerEnd="url(#chalk_arrow_em)"
                      />
                      <path d="M 44 126 L 56 84" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="4 3" />
                      <path d="M 316 126 L 304 84" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="4 3" />
                    </g>
                  ) : play.offConcept === 'SCREEN_PASS' ? (
                    <g data-testid="chalkboard-concept-screen">
                      {/* Pulling OL Escort Convoy Into Left Flat */}
                      <path d="M 132 128 Q 98 118 76 92" fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeDasharray="4 2" />
                      <path d="M 156 128 Q 112 122 92 98" fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeDasharray="4 2" />
                      {/* QB Dump-Off + RB Slip Screen Behind Convoy */}
                      <path d="M 180 160 Q 134 166 96 146" fill="none" stroke="#facc15" strokeWidth="2.4" strokeDasharray="3 2" />
                      <path d="M 152 172 Q 112 164 84 134 L 74 54" fill="none" stroke="#10b981" strokeWidth="3.4" markerEnd="url(#chalk_arrow_em)" />
                      {/* Clear-Out Verticals */}
                      <path d="M 44 126 L 44 36" fill="none" stroke="#38bdf8" strokeWidth="2" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 316 126 L 316 42" fill="none" stroke="#38bdf8" strokeWidth="2" markerEnd="url(#chalk_arrow_cy)" />
                    </g>
                  ) : play.offConcept === 'SHOTGUN_FOUR_VERTS' ? (
                    <g data-testid="chalkboard-concept-deep-pass">
                      <path d="M 44 126 L 44 26" fill="none" stroke="#facc15" strokeWidth="3.2" markerEnd="url(#chalk_arrow_gd)" />
                      <path d="M 112 132 L 136 28" fill="none" stroke="#38bdf8" strokeWidth="2.6" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 256 128 L 228 28" fill="none" stroke="#38bdf8" strokeWidth="2.6" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 316 126 L 316 26" fill="none" stroke="#facc15" strokeWidth="3" markerEnd="url(#chalk_arrow_gd)" />
                      <path d="M 152 164 L 180 144" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 2" />
                    </g>
                  ) : play.offConcept === 'PLAY_ACTION_POST' ? (
                    <g data-testid="chalkboard-concept-pa-post">
                      <path d="M 44 126 L 44 68 L 166 24" fill="none" stroke="#facc15" strokeWidth="3" markerEnd="url(#chalk_arrow_gd)" />
                      <path d="M 256 128 L 256 88 L 116 74" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 316 126 L 316 44 L 274 26" fill="none" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 152 164 Q 178 148 198 152" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 2" />
                    </g>
                  ) : (
                    <g data-testid="chalkboard-concept-short-pass">
                      <path d="M 44 126 L 44 82 L 136 58" fill="none" stroke="#facc15" strokeWidth="3" markerEnd="url(#chalk_arrow_gd)" />
                      <path d="M 256 128 L 256 64 L 202 32" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 316 126 L 316 40" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#chalk_arrow_cy)" />
                      <path d="M 152 164 Q 112 150 96 112" fill="none" stroke="#10b981" strokeWidth="2" markerEnd="url(#chalk_arrow_em)" />
                    </g>
                  )}
                    </>
                  )}
                </svg>
              </div>

              {/* DEFENSIVE / SPECIAL TEAMS RETURN CHALKBOARD */}
              <div className="bg-[#181024] border border-sky-500/35 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="font-black text-sky-300 uppercase flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    {isSpecialTeams ? 'RETURN / BLOCK' : 'DEFENSE'} · {play.defCallName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!isSpecialTeams && play.isDisguisedShell && (
                      <span
                        data-testid="chalkboard-disguise-badge"
                        className="px-1.5 py-0.5 rounded bg-purple-500/25 border border-purple-400 text-purple-200 font-black text-[9px] uppercase"
                      >
                        DISGUISE
                      </span>
                    )}
                    <span className="text-[10px] text-slate-300">{play.preSnapShell}</span>
                  </div>
                </div>
                <svg
                  data-testid="chalkboard-defense-svg"
                  data-special-teams={isSpecialTeams ? play.defShell : 'false'}
                  data-def-shell={play.defShell}
                  viewBox="0 0 360 190"
                  className="w-full h-44 rounded-lg bg-[#0a0f1d] border border-slate-800 block"
                >
                  <defs>
                    <marker id="chalk_arrow_rs" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                      <polygon points="0 0, 7 3.5, 0 7" fill="#f43f5e" />
                    </marker>
                  </defs>
                  {[40, 80, 120, 160].map((y) => (
                    <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#1e293b" strokeDasharray="4 4" />
                  ))}
                  <line x1="0" y1="126" x2="360" y2="126" stroke="#f43f5e" strokeWidth="1.4" strokeOpacity="0.55" />

                  {isFgPlay ? (
                    /* DEDICATED FG BLOCK / SAFE RETURN CHALKBOARD */
                    <g data-testid="chalkboard-fg-defense">
                      {/* 10-Man Rush Wall + Edge Block Leapers */}
                      {[66, 92, 118, 144, 168, 192, 216, 242, 268, 294].map((x, i) => {
                        const isEdge = i <= 1 || i >= 8;
                        return (
                          <g key={`fg_blk_${i}`}>
                            <polygon
                              points={`${x},108 ${x - 6},120 ${x + 6},120`}
                              fill="#0f172a"
                              stroke={isEdge ? '#facc15' : '#f43f5e'}
                              strokeWidth="2"
                            />
                            <path
                              d={
                                isEdge
                                  ? `M ${x} 122 Q ${i <= 1 ? x + 28 : x - 28} 142 180 158`
                                  : `M ${x} 122 L ${x} 144`
                              }
                              fill="none"
                              stroke={isEdge ? '#facc15' : '#f43f5e'}
                              strokeWidth={isEdge ? '2.4' : '1.6'}
                              markerEnd="url(#chalk_arrow_rs)"
                            />
                          </g>
                        );
                      })}
                      {/* 1 Deep Safe Returner */}
                      <circle cx="180" cy="36" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
                      <text x="180" y="39" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="900" fontFamily="monospace">RET</text>
                      <text x="180" y="60" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                        SAFE RETURN / SHORT-KICK WATCH
                      </text>
                    </g>
                  ) : isSpecialTeams ? (
                    /* DEDICATED PUNT SAFE / KICKOFF RETURN WALL CHALKBOARD */
                    <g data-testid="chalkboard-st-return-defense">
                      {/* Dual Gunner Jam + Return Blocking Wall */}
                      {[46, 314].map((x, i) => (
                        <g key={`jam_${i}`}>
                          <circle cx={x} cy="112" r="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                          <text x={x} y="115" textAnchor="middle" fill="#fde68a" fontSize="6.5" fontWeight="800">JAM</text>
                        </g>
                      ))}
                      {[104, 142, 180, 218, 256].map((x, i) => (
                        <g key={`wall_${i}`}>
                          <rect x={x - 7} y="78" width="14" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                          <line x1={x} y1="90" x2={x - 10} y2="108" stroke="#38bdf8" strokeWidth="1.8" />
                        </g>
                      ))}
                      <circle cx="180" cy="34" r="9" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
                      <text x="180" y="37" textAnchor="middle" fill="#060911" fontSize="7.5" fontWeight="900">RET</text>
                      <path d="M 180 44 Q 152 72 128 118" fill="none" stroke="#10b981" strokeWidth="2.6" strokeDasharray="4 2" />
                    </g>
                  ) : play.defShell === 'GOAL_LINE_5_3' ? (
                    <g data-testid="chalkboard-def-goal-line">
                      {/* Heavy 5-3 Goal-Line Box Front Plugging All Interior Gaps */}
                      {[104, 142, 180, 218, 256].map((x, i) => (
                        <g key={`gl_dl_${i}`}>
                          <polygon points={`${x},106 ${x - 7},119 ${x + 7},119`} fill="#0f172a" stroke="#f43f5e" strokeWidth="2.2" />
                          <path d={`M ${x} 120 L ${x} 146`} fill="none" stroke="#f43f5e" strokeWidth="2.4" markerEnd="url(#chalk_arrow_rs)" />
                        </g>
                      ))}
                      {[126, 180, 234].map((x, i) => (
                        <g key={`gl_lb_${i}`}>
                          <circle cx={x} cy="86" r="8.5" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.2" />
                          <text x={x} y="89" textAnchor="middle" fill="#fde68a" fontSize="7" fontWeight="900">LB</text>
                          <path d={`M ${x} 95 L ${x} 130`} fill="none" stroke="#f59e0b" strokeWidth="2" markerEnd="url(#chalk_arrow_rs)" />
                        </g>
                      ))}
                      {[46, 314].map((x, i) => (
                        <g key={`gl_cb_${i}`}>
                          <circle cx={x} cy="108" r="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                          <text x={x} y="111" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="800">CB</text>
                        </g>
                      ))}
                      <circle cx="180" cy="48" r="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                      <text x="180" y="51" textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="800">FS</text>
                    </g>
                  ) : (
                    <>
                  {/* Zone Coverage Bubbles */}
                  {play.defShell === 'COVER_2_SHELL' && (
                    <g fill="#38bdf8" fillOpacity="0.16" stroke="#38bdf8" strokeDasharray="4 3">
                      <ellipse cx="105" cy="42" rx="76" ry="28" />
                      <ellipse cx="255" cy="42" rx="76" ry="28" />
                      <ellipse cx="180" cy="92" rx="52" ry="22" fill="#22d3ee" fillOpacity="0.12" />
                    </g>
                  )}
                  {play.defShell === 'COVER_3_SKY' && (
                    <g fill="#38bdf8" fillOpacity="0.16" stroke="#38bdf8" strokeDasharray="4 3">
                      <ellipse cx="72" cy="44" rx="52" ry="26" />
                      <ellipse cx="180" cy="38" rx="56" ry="26" />
                      <ellipse cx="288" cy="44" rx="52" ry="26" />
                    </g>
                  )}
                  {play.defShell === 'COVER_1_ROBBER' && (
                    <g fill="#a855f7" fillOpacity="0.18" stroke="#c084fc" strokeDasharray="4 3">
                      <ellipse cx="180" cy="36" rx="78" ry="24" />
                      <ellipse cx="180" cy="92" rx="46" ry="20" fill="#f59e0b" fillOpacity="0.18" stroke="#fbbf24" />
                    </g>
                  )}

                  {/* 4 Defensive Linemen + Pass Rush Lanes */}
                  {[130, 164, 196, 230].map((x, i) => (
                    <g key={`dl_${i}`}>
                      <polygon
                        points={`${x},108 ${x - 7},121 ${x + 7},121`}
                        fill="#0f172a"
                        stroke="#f43f5e"
                        strokeWidth="2"
                      />
                      <path
                        d={`M ${x} 122 L ${x + (i < 2 ? 12 : -12)} 154`}
                        fill="none"
                        stroke="#f43f5e"
                        strokeWidth="2.2"
                        markerEnd="url(#chalk_arrow_rs)"
                      />
                    </g>
                  ))}

                  {/* Linebackers & Blitz Arrows */}
                  {[118, 180, 242].map((x, i) => {
                    const isBlitzLane = play.defShell === 'COVER_0_BLITZ' || (play.outcomeTags.includes('BLITZED') && i === 2);
                    return (
                      <g key={`lb_${i}`}>
                        <circle cx={x} cy="88" r="8" fill="#0f172a" stroke={isBlitzLane ? '#f43f5e' : '#38bdf8'} strokeWidth="2" />
                        <text x={x} y="91" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="800" fontFamily="monospace">
                          {isBlitzLane ? 'BLZ' : 'LB'}
                        </text>
                        {isBlitzLane && (
                          <path
                            d={`M ${x} 96 L ${x - 14} 152`}
                            fill="none"
                            stroke="#f43f5e"
                            strokeWidth="2.8"
                            markerEnd="url(#chalk_arrow_rs)"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Cornerbacks & Safeties */}
                  {[
                    { x: 46, y: 102, l: 'CB' },
                    { x: 314, y: 102, l: 'CB' },
                    { x: 118, y: 42, l: 'FS' },
                    { x: 242, y: 42, l: 'SS' },
                  ].map((db, idx) => (
                    <g key={`db_${idx}`}>
                      <circle cx={db.x} cy={db.y} r="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                      <text x={db.x} y={db.y + 3} textAnchor="middle" fill="#38bdf8" fontSize="7" fontWeight="800" fontFamily="monospace">
                        {db.l}
                      </text>
                    </g>
                  ))}
                    </>
                  )}
                </svg>
              </div>
            </div>
          </div>

          {/* KEY MATCHUP TABLE (3-4 DECISIVE PLAYERS WITH COMIC-NOIR AVATARS) */}
          <section
            data-testid="chalkboard-key-matchups"
            className="bg-[#111827] border border-slate-800 rounded-xl p-3 space-y-2"
          >
            <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Key Matchups That Decided This Snap
              </span>
              <span className="text-slate-400">
                Home WP: {play.wpHomeBefore.toFixed(1)}% → {play.wpHomeAfter.toFixed(1)}%
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {play.keyMatchupPlayers.map((kp) => (
                <div
                  key={`${kp.playerId}_${kp.roleTag}`}
                  data-testid="chalkboard-matchup-player-card"
                  className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 flex items-center gap-2.5"
                >
                  <ComicNoirAvatar
                    personId={kp.playerId}
                    name={kp.name}
                    roleLabel={kp.pos}
                    entityType="PLAYER"
                    avatarCategory="PLAYER"
                    age={kp.age}
                    teamColor={kp.teamColor}
                    teamAbbr={kp.teamAbbr}
                    size="xs"
                    hideBottomStamp
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-black text-emerald-400">
                        {kp.teamAbbr} · {kp.pos}
                      </span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1 rounded ${
                          kp.side === 'OFF'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {kp.impactTag}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white truncate">{kp.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {kp.statLine}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ZERO-FRICTION FOOTER: < PREV | NEXT > PLAY STEPPING */}
        <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-950/95 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            data-testid="chalkboard-prev-btn"
            disabled={!prevPlay}
            onClick={() => prevPlay && onSelectPlayId(prevPlay.id)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev Play
          </button>
          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            Film Clip {currentIdx + 1} / {plays.length}
          </span>
          <button
            type="button"
            data-testid="chalkboard-next-btn"
            disabled={!nextPlay}
            onClick={() => nextPlay && onSelectPlayId(nextPlay.id)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-mono font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
          >
            Next Play
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
