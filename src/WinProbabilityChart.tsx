import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { BroadcastPlayFilmRecord } from './broadcastFilmEngine';

export interface WinProbabilityChartProps {
  plays: BroadcastPlayFilmRecord[];
  awayAbbr: string;
  awayColor: string;
  homeAbbr: string;
  homeColor: string;
  onSelectPlay: (playId: string) => void;
  compact?: boolean;
}

export const WinProbabilityChart: React.FC<WinProbabilityChartProps> = ({
  plays,
  awayAbbr,
  awayColor,
  homeAbbr,
  homeColor,
  onSelectPlay,
  compact = false,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (!plays || plays.length === 0) return null;

  const width = 680;
  const height = compact ? 132 : 164;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = [
    {
      id: '__kickoff__',
      wpHome: 50,
      label: 'Kickoff · 50.0% WP',
      play: null as BroadcastPlayFilmRecord | null,
    },
    ...plays.map((p) => ({
      id: p.id,
      wpHome: p.wpHomeAfter,
      label: `${p.quarterLabel} ${p.clockLabel} · ${p.possTeamAbbr} ${p.possWpDeltaPct >= 0 ? '+' : ''}${p.possWpDeltaPct.toFixed(1)}% WP`,
      play: p,
    })),
  ];

  const xAt = (idx: number) =>
    padL + (points.length <= 1 ? 0 : (idx / (points.length - 1)) * plotW);
  const yAt = (wp: number) => padT + ((100 - Math.max(0, Math.min(100, wp))) / 100) * plotH;
  const midY = yAt(50);

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(pt.wpHome).toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${xAt(points.length - 1).toFixed(1)} ${midY.toFixed(1)} L ${xAt(0).toFixed(1)} ${midY.toFixed(1)} Z`;

  const hoveredPlay = plays.find((p) => p.id === hoveredId) || null;
  const uid = `wpc_${awayAbbr}_${homeAbbr}_${plays.length}`;

  return (
    <div
      data-testid="postgame-wp-chart"
      className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          Interactive Win Probability Chart (Click Any Dot for Xs &amp; Os Film)
        </span>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="inline-flex items-center gap-1 text-slate-200 font-bold">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: homeColor }} />
            {homeAbbr} (Top 100%)
          </span>
          <span className="inline-flex items-center gap-1 text-slate-200 font-bold">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: awayColor }} />
            {awayAbbr} (Bottom 100%)
          </span>
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
          <defs>
            <clipPath id={`${uid}_above`}>
              <rect x={padL} y={padT} width={plotW} height={midY - padT} />
            </clipPath>
            <clipPath id={`${uid}_below`}>
              <rect x={padL} y={midY} width={plotW} height={padT + plotH - midY} />
            </clipPath>
          </defs>

          {/* Grid & Quarter Vertical Markers */}
          <rect x={padL} y={padT} width={plotW} height={plotH} rx="4" fill="#060911" stroke="#1f2b3e" />
          {[0.25, 0.5, 0.75].map((frac, qIdx) => (
            <g key={qIdx}>
              <line
                x1={padL + plotW * frac}
                y1={padT}
                x2={padL + plotW * frac}
                y2={padT + plotH}
                stroke="#1e293b"
                strokeDasharray="3 3"
              />
              <text
                x={padL + plotW * (frac - 0.125)}
                y={height - 6}
                textAnchor="middle"
                fill="#64748b"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="700"
              >
                Q{qIdx + 1}
              </text>
            </g>
          ))}
          <text
            x={padL + plotW * 0.875}
            y={height - 6}
            textAnchor="middle"
            fill="#64748b"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="700"
          >
            Q4
          </text>

          {/* 50% Midline & Y-Axis Labels */}
          <line
            x1={padL}
            y1={midY}
            x2={padL + plotW}
            y2={midY}
            stroke="#94a3b8"
            strokeOpacity="0.55"
            strokeDasharray="5 4"
          />
          <text x={padL - 5} y={padT + 6} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            {homeAbbr}
          </text>
          <text x={padL - 5} y={midY + 3} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
            50%
          </text>
          <text x={padL - 5} y={padT + plotH} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            {awayAbbr}
          </text>

          {/* Team-Colored Shaded WP Regions */}
          <path d={areaPath} fill={homeColor} fillOpacity="0.28" clipPath={`url(#${uid}_above)`} />
          <path d={areaPath} fill={awayColor} fillOpacity="0.28" clipPath={`url(#${uid}_below)`} />

          {/* Main WP Polyline */}
          <path d={linePath} fill="none" stroke="#e2e8f0" strokeWidth="2.2" strokeLinejoin="round" />

          {/* Clickable Turning-Point Dots */}
          {points.map((pt, idx) => {
            if (!pt.play) return null;
            const cx = xAt(idx);
            const cy = yAt(pt.wpHome);
            const isMajor =
              Math.abs(pt.play.possWpDeltaPct) >= 8 ||
              pt.play.playCategory === 'TOUCHDOWN' ||
              pt.play.playCategory === 'INTERCEPTION';
            const isHovered = hoveredId === pt.id;
            return (
              <g
                key={pt.id}
                data-testid={`wp-chart-dot-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(pt.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === pt.id ? null : prev))}
                onClick={() => onSelectPlay(pt.id)}
              >
                <title>{`${pt.label} — ${pt.play.pbpText}`}</title>
                <circle cx={cx} cy={cy} r={10} fill="transparent" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 6 : isMajor ? 4.5 : 3.2}
                  fill={isMajor ? '#facc15' : pt.wpHome >= 50 ? homeColor : awayColor}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? '2' : '1.3'}
                />
              </g>
            );
          })}
        </svg>

        {/* Hover / Active Film Preview Bar */}
        <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-[#060911] border border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono">
          {hoveredPlay ? (
            <>
              <span className="text-slate-200 truncate">
                <strong className="text-amber-300">
                  {hoveredPlay.quarterLabel} {hoveredPlay.clockLabel}
                </strong>{' '}
                · {hoveredPlay.pbpText}
              </span>
              <span className="text-emerald-400 font-bold shrink-0">
                {homeAbbr} {hoveredPlay.wpHomeAfter.toFixed(1)}% WP · Click for Film →
              </span>
            </>
          ) : (
            <span className="text-slate-400">
              Hover any play dot to inspect WP% swing, or click a gold turning-point dot to open the Xs-and-Os Chalkboard.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
