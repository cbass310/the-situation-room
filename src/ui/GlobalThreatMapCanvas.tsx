import { useEffect, useRef, useState } from 'react';
import { Crosshair, FileText, Radar, Satellite, Ship } from 'lucide-react';
import type { DefenseGameState, MilitaryBranchId, RegionId, SyndicateId } from '../domain/defense';
import worldMapVectors from './worldMapVectors.json';

interface GlobalThreatMapCanvasProps {
  state: DefenseGameState;
  selectedRegionId: RegionId;
  theme?: 'dark' | 'light';
  onSelectRegion: (regionId: RegionId) => void;
  onInspectRegion: (regionId: RegionId) => void;
  onInspectSyndicate?: (syndicateId: SyndicateId) => void;
  onInspectBranch?: (branchId: MilitaryBranchId) => void;
  onInspectPentagon?: () => void;
  onProposeOpForRegion: (regionId: RegionId) => void;
}

type LonLat = [number, number];

const LAND_POLYGONS = (worldMapVectors as { land: LonLat[][]; borders: LonLat[][] }).land;
const BORDER_LINES = (worldMapVectors as { land: LonLat[][]; borders: LonLat[][] }).borders;

const PENTAGON_COORDS: LonLat = [-77.0, 38.9];

const THEATER_COORDS: Record<RegionId, LonLat> = {
  RED_SEA: [42.0, 14.8],
  EASTERN_EUROPE: [29.0, 47.6],
  LEVANT: [36.0, 33.8],
  PERSIAN_GULF: [54.6, 26.2],
  INDO_PACIFIC: [120.8, 23.4],
  KOREAN_PENINSULA: [127.6, 37.6],
  WESTERN_HEMISPHERE: [-63.5, 11.4],
};

// Map projection bounds (Natural Earth equirectangular cropped neatly to inhabited world)
const LON_MIN = -170;
const LON_MAX = 180;
const LAT_MIN = -56;
const LAT_MAX = 78;

function projectLonLat(lon: number, lat: number, width: number, height: number): [number, number] {
  const padX = 8;
  const padY = 12;
  const usableW = Math.max(10, width - padX * 2);
  const usableH = Math.max(10, height - padY * 2);
  const x = padX + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * usableW;
  const y = padY + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * usableH;
  return [x, y];
}

export function GlobalThreatMapCanvas({
  state,
  selectedRegionId,
  theme = 'dark',
  onSelectRegion,
  onInspectRegion,
  onInspectSyndicate,
  onInspectBranch,
  onInspectPentagon,
  onProposeOpForRegion,
}: GlobalThreatMapCanvasProps) {
  const isLight = theme === 'light';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoverTip, setHoverTip] = useState<{
    x: number;
    y: number;
    title: string;
    detail: string;
  } | null>(null);
  const labelOffsets: Partial<Record<RegionId, [number, number]>> = {
    EASTERN_EUROPE: [0, -14],
    LEVANT: [-46, 4],
    PERSIAN_GULF: [10, 4],
    RED_SEA: [-42, 22],
    KOREAN_PENINSULA: [8, -10],
    INDO_PACIFIC: [8, 16],
    WESTERN_HEMISPHERE: [-22, 20],
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let animFrame = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(240, Math.floor(rect.height));

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      const elapsedSec = (now - startTime) / 1000;

      // 1. Ocean Background (Dark Obsidian vs Briefing Daylight)
      ctx.fillStyle = isLight ? '#E6EEF6' : '#070A0F';
      ctx.fillRect(0, 0, width, height);

      // Atmospheric center glow keyed lightly to DEFCON level
      const glowColor =
        state.defcon <= 2
          ? 'rgba(255, 59, 48, 0.08)'
          : state.defcon === 3
          ? 'rgba(255, 176, 0, 0.07)'
          : isLight
          ? 'rgba(5, 150, 105, 0.05)'
          : 'rgba(51, 255, 102, 0.055)';
      const bgGrad = ctx.createRadialGradient(
        width * 0.54,
        height * 0.45,
        24,
        width * 0.54,
        height * 0.45,
        Math.max(width, height) * 0.68
      );
      bgGrad.addColorStop(0, glowColor);
      bgGrad.addColorStop(1, isLight ? 'rgba(203, 213, 225, 0.25)' : 'rgba(5, 7, 10, 0.72)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle Latitude / Longitude Graticule Lines
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(51, 255, 102, 0.065)';
      ctx.lineWidth = 0.75;
      for (let lon = -150; lon <= 180; lon += 30) {
        const [gx] = projectLonLat(lon, 0, width, height);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let lat = -45; lat <= 75; lat += 15) {
        const [, gy] = projectLonLat(0, lat, width, height);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }
      // Subtle Equator highlight
      const [, eqY] = projectLonLat(0, 0, width, height);
      ctx.strokeStyle = isLight ? 'rgba(15, 118, 110, 0.24)' : 'rgba(51, 255, 102, 0.14)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(0, eqY);
      ctx.lineTo(width, eqY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Real Natural Earth 110m Vector Coastlines
      ctx.fillStyle = isLight ? '#CBD5E1' : '#111827';
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(51, 255, 102, 0.48)';
      ctx.lineWidth = 0.95;
      for (const ring of LAND_POLYGONS) {
        ctx.beginPath();
        for (let i = 0; i < ring.length; i++) {
          const [px, py] = projectLonLat(ring[i][0], ring[i][1], width, height);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 4. Subtle internal country borders
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(51, 255, 102, 0.13)';
      ctx.lineWidth = 0.5;
      for (const line of BORDER_LINES) {
        ctx.beginPath();
        for (let i = 0; i < line.length; i++) {
          const [px, py] = projectLonLat(line[i][0], line[i][1], width, height);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // 5. Subtle rotating tactical radar sweep line centered on map hemisphere
      const radarX = width * 0.52;
      const radarY = height * 0.46;
      const radarR = Math.max(width, height) * 0.65;
      const sweepAngle = (elapsedSec * 0.32) % (Math.PI * 2);

      ctx.save();
      ctx.translate(radarX, radarY);
      const sweepGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, radarR);
      sweepGrad.addColorStop(0, isLight ? 'rgba(5, 150, 105, 0.08)' : 'rgba(51, 255, 102, 0.08)');
      sweepGrad.addColorStop(1, 'rgba(51, 255, 102, 0.0)');
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radarR, sweepAngle - 0.28, sweepAngle);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isLight ? 'rgba(5, 150, 105, 0.25)' : 'rgba(51, 255, 102, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAngle) * radarR, Math.sin(sweepAngle) * radarR);
      ctx.stroke();
      ctx.restore();

      // 6. Pentagon Origin Marker
      const [pentagonX, pentagonY] = projectLonLat(
        PENTAGON_COORDS[0],
        PENTAGON_COORDS[1],
        width,
        height
      );

      // 7. Curved dashed deployment arcs from PENTAGON to every forward-deployed branch/CSG
      const deployedRegions = new Set<RegionId>();
      Object.values(state.branches).forEach((b) => {
        if (b.deployedRegionId) deployedRegions.add(b.deployedRegionId);
      });
      Object.values(state.regions).forEach((r) => {
        if (r.carrierStationed) deployedRegions.add(r.id);
      });

      deployedRegions.forEach((regId) => {
        const [tx, ty] = projectLonLat(THEATER_COORDS[regId][0], THEATER_COORDS[regId][1], width, height);
        const cx = (pentagonX + tx) / 2;
        const dist = Math.hypot(tx - pentagonX, ty - pentagonY);
        const cy = Math.min(pentagonY, ty) - Math.min(110, dist * 0.28);

        ctx.save();
        ctx.strokeStyle =
          state.regions[regId].carrierStationed
            ? 'rgba(56, 189, 248, 0.48)'
            : 'rgba(51, 255, 102, 0.36)';
        ctx.lineWidth = 1.15;
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -(elapsedSec * 14);
        ctx.beginPath();
        ctx.moveTo(pentagonX, pentagonY);
        ctx.quadraticCurveTo(cx, cy, tx, ty);
        ctx.stroke();
        ctx.restore();
      });

      // Space Force Orbital Recon Cone over deployed region
      const sfRegionId = state.branches.SPACE_FORCE.deployedRegionId;
      if (sfRegionId) {
        const [rx, ry] = projectLonLat(
          THEATER_COORDS[sfRegionId][0],
          THEATER_COORDS[sfRegionId][1],
          width,
          height
        );
        const coneAngle = (elapsedSec * 1.1) % (Math.PI * 2);
        const coneRadius = Math.min(width, height) * 0.11;

        ctx.save();
        ctx.translate(rx, ry);
        ctx.strokeStyle = 'rgba(51, 255, 102, 0.42)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, coneRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(51, 255, 102, 0.13)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, coneRadius, coneAngle, coneAngle + Math.PI * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Live Operation Active Trajectory Arc
      if (state.activeLiveOp) {
        const opRegId = state.activeLiveOp.proposal.regionId;
        const [tx, ty] = projectLonLat(
          THEATER_COORDS[opRegId][0],
          THEATER_COORDS[opRegId][1],
          width,
          height
        );
        const cx = (pentagonX + tx) / 2;
        const cy = Math.min(pentagonY, ty) - height * 0.16;
        const isSuccess =
          state.activeLiveOp.simulation.outcome === 'DECISIVE_VICTORY' ||
          state.activeLiveOp.simulation.outcome === 'MISSION_SUCCESS' ||
          state.activeLiveOp.simulation.outcome === 'PYRRHIC_SUCCESS';

        ctx.save();
        ctx.strokeStyle = isSuccess ? '#33FF66' : '#FF3B30';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pentagonX, pentagonY);
        ctx.quadraticCurveTo(cx, cy, tx, ty);
        ctx.stroke();
        ctx.restore();

        const t = (elapsedSec * 0.5) % 1;
        const mt = 1 - t;
        const px = mt * mt * pentagonX + 2 * mt * t * cx + t * t * tx;
        const py = mt * mt * pentagonY + 2 * mt * t * cy + t * t * ty;
        ctx.fillStyle = isSuccess ? '#33FF66' : '#FFB000';
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render Pentagon Marker above arcs
      ctx.fillStyle = '#0A0C10';
      ctx.strokeStyle = '#33FF66';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pentagonX, pentagonY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#33FF66';
      ctx.beginPath();
      ctx.arc(pentagonX, pentagonY, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#33FF66';
      ctx.fillText('PENTAGON', pentagonX - 24, pentagonY - 9);

      // 8. Regional Hotspots with pulsing concentric rings & Navy CSG badges
      const regions = Object.values(state.regions);
      for (const reg of regions) {
        const [x, y] = projectLonLat(
          THEATER_COORDS[reg.id][0],
          THEATER_COORDS[reg.id][1],
          width,
          height
        );
        const isSelected = reg.id === selectedRegionId;
        const isHighThreat = reg.threatLevel >= 65;
        const isMedThreat = reg.threatLevel >= 45;
        const rgb = isHighThreat
          ? '255, 59, 48'
          : isMedThreat
          ? '255, 176, 0'
          : '51, 255, 102';
        const dotColor = isHighThreat
          ? '#FF3B30'
          : isMedThreat
          ? '#FFB000'
          : '#33FF66';

        // Dual concentric pulsing rings on active hotspots
        const phase1 = (elapsedSec * 0.75 + x * 0.01) % 1;
        const phase2 = (elapsedSec * 0.75 + x * 0.01 + 0.5) % 1;

        ctx.strokeStyle = `rgba(${rgb}, ${(1 - phase1) * 0.55})`;
        ctx.lineWidth = isSelected ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(x, y, 6 + phase1 * 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${rgb}, ${(1 - phase2) * 0.45})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 6 + phase2 * 18, 0, Math.PI * 2);
        ctx.stroke();

        if (isSelected) {
          ctx.strokeStyle = '#33FF66';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Hotspot Core Dot
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(x, y, isSelected ? 4.8 : 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Navy CSG Chevron
        if (reg.carrierStationed) {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(x + 9, y - 3);
          ctx.lineTo(x + 17, y - 3);
          ctx.lineTo(x + 20, y);
          ctx.lineTo(x + 9, y);
          ctx.closePath();
          ctx.fill();
          ctx.font = '700 7.5px "JetBrains Mono", monospace';
          ctx.fillStyle = '#38BDF8';
          ctx.fillText('CSG', x + 9, y - 6);
        }

        // Label with subtle dark halo for razor-sharp readability
        const [ox, oy] = labelOffsets[reg.id] ?? [-20, 17];
        const deployedShort = Object.values(state.branches)
          .filter((b) => b.deployedRegionId === reg.id)
          .map((b) => b.shortName);

        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        const lx = x + ox;
        const ly = y + oy;
        ctx.lineWidth = 3;
        ctx.strokeStyle = isLight ? 'rgba(244, 246, 248, 0.92)' : 'rgba(7, 10, 15, 0.9)';
        ctx.strokeText(reg.code, lx, ly);
        ctx.fillStyle = isLight
          ? isSelected ? '#0F172A' : '#1E293B'
          : isSelected ? '#FFFFFF' : 'rgba(226, 232, 240, 0.9)';
        ctx.fillText(reg.code, lx, ly);

        if (deployedShort.length > 0) {
          ctx.font = '700 7.5px "JetBrains Mono", monospace';
          const text = deployedShort.join('/');
          ctx.strokeText(text, lx, ly + 9);
          ctx.fillStyle = isLight ? '#047857' : '#33FF66';
          ctx.fillText(text, lx, ly + 9);
        }
      }

      ctx.restore();
      animFrame = requestAnimationFrame(render);
    };

    animFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame);
  }, [state, selectedRegionId, isLight]);

  const hitTestMap = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // 1. Check Pentagon HQ
    const [px, py] = projectLonLat(PENTAGON_COORDS[0], PENTAGON_COORDS[1], rect.width, rect.height);
    if (Math.hypot(px - x, py - y) < 18) {
      return {
        kind: 'PENTAGON' as const,
        x,
        y,
        title: 'PENTAGON HQ (ARLINGTON, VA)',
        detail: `DEFCON ${state.defcon} · Click for Readiness & Weekly Ledger`,
      };
    }

    // 2. Check CSG chevron & Theater nodes
    for (const reg of Object.values(state.regions)) {
      const [rx, ry] = projectLonLat(
        THEATER_COORDS[reg.id][0],
        THEATER_COORDS[reg.id][1],
        rect.width,
        rect.height
      );
      if (reg.carrierStationed && Math.hypot(rx + 14 - x, ry - 2 - y) < 12) {
        return {
          kind: 'CSG' as const,
          regionId: reg.id,
          x,
          y,
          title: `U.S. NAVY CSG · ${reg.code}`,
          detail: `Carrier Strike Group on station · Click for Navy Command Brief`,
        };
      }
      if (Math.hypot(rx - x, ry - y) < 28) {
        const syn = Object.values(state.syndicates).find(
          (s) => s.regionId === reg.id && !s.dismantled
        );
        return {
          kind: 'REGION' as const,
          regionId: reg.id,
          syndicateId: syn?.id,
          x,
          y,
          title: `${reg.code} — ${reg.name}`,
          detail: syn
            ? `Threat ${reg.threatLevel}% · ${syn.name} (${syn.intelPct}% Intel) · Click for Brief`
            : `Threat ${reg.threatLevel}% · Recon ${reg.reconCoveragePct}% · Click for Brief`,
        };
      }
    }
    return null;
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = hitTestMap(e.clientX, e.clientY);
    if (!hit) {
      setHoverTip(null);
      return;
    }
    setHoverTip({ x: hit.x, y: hit.y, title: hit.title, detail: hit.detail });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = hitTestMap(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'PENTAGON') {
      onInspectPentagon?.();
      return;
    }
    if (hit.kind === 'CSG') {
      onSelectRegion(hit.regionId);
      if (onInspectBranch) onInspectBranch('NAVY');
      else onInspectRegion(hit.regionId);
      return;
    }
    onSelectRegion(hit.regionId);
    onInspectRegion(hit.regionId);
    if (!onInspectRegion && hit.syndicateId) {
      onInspectSyndicate?.(hit.syndicateId);
    }
  };

  const selectedRegion = state.regions[selectedRegionId];
  const activeSyndicate = Object.values(state.syndicates).find(
    (s) => s.regionId === selectedRegionId
  );
  const activeFlashpoint = Object.values(state.flashpoints).find(
    (f) => f.regionId === selectedRegionId
  );

  return (
    <div className="tactical-panel flex flex-col h-full min-h-0 bg-[#0A0C10]">
      {/* Map Header Bar */}
      <div className="shrink-0 px-3 py-2 border-b border-[#232B3A] bg-[#11151D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="w-4 h-4 text-[#33FF66]" />
          <span className="font-mono text-xs font-bold tracking-wider uppercase text-slate-200">
            GLOBAL VECTOR THREAT MAP
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <Satellite className="w-3 h-3 text-[#33FF66]" />
            RECON
          </span>
          <span className="flex items-center gap-1">
            <Ship className="w-3 h-3 text-sky-400" />
            CSG
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#FF3B30] inline-block" />
            HOTSPOT
          </span>
        </div>
      </div>

      {/* Real Natural Earth 110m HTML5 Vector Canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-[240px] w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
          onMouseLeave={() => setHoverTip(null)}
          className={`w-full h-full block ${hoverTip ? 'cursor-pointer' : 'cursor-crosshair'}`}
        />

        {/* Live Hover Tooltip */}
        {hoverTip && (
          <div
            className="pointer-events-none absolute z-20 max-w-[240px] rounded border border-[#33FF66]/65 bg-[#0A0C10]/94 px-2.5 py-1.5 shadow-lg font-mono"
            style={{
              left: Math.min(hoverTip.x + 12, (containerRef.current?.clientWidth ?? 400) - 248),
              top: Math.max(8, hoverTip.y - 46),
            }}
          >
            <div className="text-[10px] font-bold text-[#33FF66] leading-tight">
              {hoverTip.title}
            </div>
            <div className="text-[9px] text-slate-300 leading-snug mt-0.5">
              {hoverTip.detail}
            </div>
          </div>
        )}

        {/* Subtle Map Hint */}
        <div className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[9px] text-slate-500/80 bg-[#0A0C10]/70 px-1.5 py-0.5 rounded border border-[#232B3A]/60">
          NATURAL EARTH 110M · CLICK NODE FOR THEATER BRIEF
        </div>

        {/* Live Ops Telemetry Overlay */}
        {state.activeLiveOp && (
          <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-sm bg-[#0A0C10]/94 border border-[#33FF66]/65 rounded p-2.5 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] mb-1">
              <span className="text-[#33FF66] font-bold tracking-wider">
                LIVE OPS BDA // {state.activeLiveOp.proposal.branchId}
              </span>
              <span className="text-[#FFB000] font-bold">
                {state.activeLiveOp.simulation.outcome.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="text-xs text-slate-200 font-medium leading-snug">
              {state.activeLiveOp.summaryLine}
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1 font-mono text-[10px]">
              {state.activeLiveOp.simulation.steps.map((step) => (
                <div
                  key={step.stepId}
                  className="px-1.5 py-0.5 rounded bg-[#11151D] border border-[#232B3A] text-center"
                >
                  <div className="text-slate-500 text-[9px]">{step.stepId}</div>
                  <div
                    className={
                      step.status.includes('SUCCESS')
                        ? 'text-[#33FF66] font-bold'
                        : step.status === 'PARTIAL'
                        ? 'text-[#FFB000] font-bold'
                        : 'text-[#FF3B30] font-bold'
                    }
                  >
                    {step.status.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Selected Theater Telemetry Strip */}
      <div className="shrink-0 border-t border-[#232B3A] bg-[#11151D] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onInspectRegion(selectedRegion.id)}
            className="text-left min-w-0 group cursor-pointer"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#151A24] border border-[#232B3A] group-hover:border-[#33FF66] text-[#33FF66]">
                {selectedRegion.code}
              </span>
              <h3 className="font-display text-base font-bold uppercase tracking-wide text-slate-100 group-hover:text-[#33FF66] transition">
                {selectedRegion.name}
              </h3>
              <FileText className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#33FF66]" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
              <span>
                THREAT:{' '}
                <strong
                  className={
                    selectedRegion.threatLevel >= 65
                      ? 'text-[#FF3B30]'
                      : selectedRegion.threatLevel >= 45
                      ? 'text-[#FFB000]'
                      : 'text-[#33FF66]'
                  }
                >
                  {selectedRegion.threatLevel}%
                </strong>
              </span>
              <span>
                RECON: <strong className="text-[#33FF66]">{selectedRegion.reconCoveragePct}%</strong>
              </span>
              {activeSyndicate && (
                <span>
                  SYNDICATE:{' '}
                  <strong className="text-[#FF3B30]">
                    {activeSyndicate.dismantled ? 'DISMANTLED' : activeSyndicate.name}
                  </strong>
                </span>
              )}
              {activeFlashpoint && (
                <span>
                  FLASHPOINT:{' '}
                  <strong className="text-[#FFB000]">
                    {activeFlashpoint.heat}% (STG {activeFlashpoint.stage}/5)
                  </strong>
                </span>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onInspectRegion(selectedRegion.id)}
              className="min-h-[38px] px-2.5 py-1.5 rounded border border-[#232B3A] bg-[#151A24] hover:border-[#FFB000]/60 text-slate-200 font-mono text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#FFB000]" />
              <span>BRIEF</span>
            </button>
            <button
              type="button"
              onClick={() => onProposeOpForRegion(selectedRegion.id)}
              className="min-h-[38px] px-3 py-1.5 rounded border border-[#33FF66]/65 bg-[#33FF66]/12 hover:bg-[#33FF66]/22 text-[#33FF66] font-mono text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>TARGET THEATER</span>
            </button>
          </div>
        </div>

        {/* Clickable Theater Selector Pills -> opens Theater Brief */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {Object.values(state.regions).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                onSelectRegion(r.id);
                onInspectRegion(r.id);
              }}
              className={`shrink-0 min-h-[30px] px-2 py-0.5 rounded font-mono text-[10px] border transition cursor-pointer ${
                r.id === selectedRegionId
                  ? 'border-[#33FF66] bg-[#33FF66]/15 text-[#33FF66] font-bold'
                  : 'border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:border-[#33FF66]/45 hover:text-slate-200'
              }`}
            >
              {r.code}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
