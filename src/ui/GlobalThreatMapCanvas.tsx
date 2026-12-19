import { useEffect, useRef } from 'react';
import { Crosshair, Radar, Ship, Satellite } from 'lucide-react';
import type { DefenseGameState, RegionId } from '../domain/defense';

interface GlobalThreatMapCanvasProps {
  state: DefenseGameState;
  selectedRegionId: RegionId;
  onSelectRegion: (regionId: RegionId) => void;
  onProposeOpForRegion: (regionId: RegionId) => void;
}

// Simplified stylized vector world landmass polygons in normalized [0..1, 0..1] map coordinates
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [0.08, 0.2], [0.16, 0.16], [0.27, 0.18], [0.33, 0.26], [0.29, 0.36],
    [0.24, 0.44], [0.26, 0.5], [0.21, 0.49], [0.16, 0.41], [0.12, 0.31],
  ],
  // South America
  [
    [0.27, 0.53], [0.34, 0.55], [0.39, 0.64], [0.35, 0.78], [0.3, 0.87],
    [0.27, 0.76], [0.25, 0.62],
  ],
  // Europe
  [
    [0.46, 0.2], [0.55, 0.17], [0.61, 0.22], [0.59, 0.33], [0.52, 0.36],
    [0.46, 0.33], [0.45, 0.26],
  ],
  // Africa
  [
    [0.46, 0.39], [0.56, 0.4], [0.61, 0.51], [0.58, 0.67], [0.53, 0.78],
    [0.48, 0.67], [0.44, 0.51],
  ],
  // Middle East + Eurasia + East Asia
  [
    [0.6, 0.21], [0.76, 0.19], [0.89, 0.24], [0.87, 0.38], [0.82, 0.47],
    [0.74, 0.53], [0.68, 0.48], [0.62, 0.5], [0.58, 0.42], [0.6, 0.32],
  ],
  // Japan / First Island Chain accent
  [
    [0.86, 0.35], [0.89, 0.37], [0.87, 0.42], [0.84, 0.41],
  ],
  // Australia
  [
    [0.78, 0.67], [0.88, 0.68], [0.89, 0.79], [0.81, 0.81], [0.76, 0.75],
  ],
];

export function GlobalThreatMapCanvas({
  state,
  selectedRegionId,
  onSelectRegion,
  onProposeOpForRegion,
}: GlobalThreatMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let animFrame = 0;
    let startTime = performance.now();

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

      // 1. Obsidian Command Background
      ctx.fillStyle = '#090C11';
      ctx.fillRect(0, 0, width, height);

      // Subtle tactical vignette
      const grad = ctx.createRadialGradient(
        width * 0.52,
        height * 0.48,
        20,
        width * 0.52,
        height * 0.48,
        Math.max(width, height) * 0.7
      );
      grad.addColorStop(0, 'rgba(51, 255, 102, 0.05)');
      grad.addColorStop(1, 'rgba(5, 7, 10, 0.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 2. Tactical Lat/Lon Graticule
      ctx.strokeStyle = 'rgba(51, 255, 102, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 12; i++) {
        const x = (width / 12) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let j = 1; j < 6; j++) {
        const y = (height / 6) * j;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 3. Vector Continents
      ctx.fillStyle = '#131924';
      ctx.strokeStyle = 'rgba(51, 255, 102, 0.26)';
      ctx.lineWidth = 1.25;
      for (const poly of CONTINENT_POLYGONS) {
        ctx.beginPath();
        poly.forEach(([nx, ny], idx) => {
          const px = nx * width;
          const py = ny * height;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 4. Pentagon CONUS Origin Marker
      const pentagonX = 0.25 * width;
      const pentagonY = 0.36 * height;
      ctx.fillStyle = '#33FF66';
      ctx.beginPath();
      ctx.arc(pentagonX, pentagonY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(51,255,102,0.8)';
      ctx.fillText('PENTAGON', pentagonX - 24, pentagonY - 8);

      // 5. Space Force Orbital Recon Cone
      const sfRegionId = state.branches.SPACE_FORCE.deployedRegionId;
      if (sfRegionId) {
        const sfReg = state.regions[sfRegionId];
        const rx = sfReg.mapX * width;
        const ry = sfReg.mapY * height;
        const sweepAngle = (elapsedSec * 0.9) % (Math.PI * 2);
        const coneRadius = Math.min(width, height) * 0.14;

        ctx.save();
        ctx.translate(rx, ry);
        // Outer recon ring
        ctx.strokeStyle = 'rgba(51, 255, 102, 0.38)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, coneRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rotating recon cone
        ctx.fillStyle = 'rgba(51, 255, 102, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, coneRadius, sweepAngle, sweepAngle + Math.PI * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 6. Live Operation Trajectory Arc (if an op was executed this week)
      if (state.activeLiveOp) {
        const targetReg = state.regions[state.activeLiveOp.proposal.regionId];
        const tx = targetReg.mapX * width;
        const ty = targetReg.mapY * height;
        const cx = (pentagonX + tx) / 2;
        const cy = Math.min(pentagonY, ty) - height * 0.18;

        const isSuccess =
          state.activeLiveOp.simulation.outcome === 'DECISIVE_VICTORY' ||
          state.activeLiveOp.simulation.outcome === 'MISSION_SUCCESS' ||
          state.activeLiveOp.simulation.outcome === 'PYRRHIC_SUCCESS';

        ctx.strokeStyle = isSuccess ? '#33FF66' : '#FF3B30';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pentagonX, pentagonY);
        ctx.quadraticCurveTo(cx, cy, tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        // Moving telemetry ping along quadratic curve
        const t = (elapsedSec * 0.45) % 1;
        const mt = 1 - t;
        const px = mt * mt * pentagonX + 2 * mt * t * cx + t * t * tx;
        const py = mt * mt * pentagonY + 2 * mt * t * cy + t * t * ty;
        ctx.fillStyle = isSuccess ? '#33FF66' : '#FFB000';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Regional Hotspots, Navy Carrier Icons, & Deployed Branch Badges
      const regions = Object.values(state.regions);
      for (const reg of regions) {
        const x = reg.mapX * width;
        const y = reg.mapY * height;
        const isSelected = reg.id === selectedRegionId;
        const isHighThreat = reg.threatLevel >= 65;
        const isMedThreat = reg.threatLevel >= 45;
        const dotColor = isHighThreat
          ? '#FF3B30'
          : isMedThreat
          ? '#FFB000'
          : '#33FF66';

        // Pulsing threat ring
        const pulse = (Math.sin(elapsedSec * 3 + x) + 1) / 2;
        ctx.strokeStyle = isSelected
          ? '#33FF66'
          : isHighThreat
          ? `rgba(255, 59, 48, ${0.25 + pulse * 0.45})`
          : `rgba(255, 176, 0, ${0.2 + pulse * 0.35})`;
        ctx.lineWidth = isSelected ? 2 : 1.25;
        ctx.beginPath();
        ctx.arc(x, y, (isSelected ? 15 : 10) + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();

        // Core hotspot dot
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(x, y, isSelected ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Navy Carrier Strike Group chevron
        if (reg.carrierStationed) {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(x + 11, y - 4);
          ctx.lineTo(x + 19, y - 4);
          ctx.lineTo(x + 22, y);
          ctx.lineTo(x + 11, y);
          ctx.closePath();
          ctx.fill();
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.fillStyle = '#38BDF8';
          ctx.fillText('CSG', x + 10, y - 7);
        }

        // Deployed branches in this region
        const deployedShortNames = Object.values(state.branches)
          .filter((b) => b.deployedRegionId === reg.id)
          .map((b) => b.shortName);

        // Label tag
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = isSelected ? '#FFFFFF' : 'rgba(226, 232, 240, 0.85)';
        ctx.fillText(reg.code, x - 24, y + 20);

        if (deployedShortNames.length > 0) {
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.fillStyle = '#33FF66';
          ctx.fillText(deployedShortNames.join('/'), x - 24, y + 30);
        }
      }

      ctx.restore();
      animFrame = requestAnimationFrame(render);
    };

    animFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame);
  }, [state, selectedRegionId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width;
    const cy = (e.clientY - rect.top) / rect.height;

    let closest: RegionId = selectedRegionId;
    let bestDist = Infinity;
    for (const reg of Object.values(state.regions)) {
      const dx = reg.mapX - cx;
      const dy = reg.mapY - cy;
      const d = Math.hypot(dx, dy);
      if (d < bestDist && d < 0.14) {
        bestDist = d;
        closest = reg.id;
      }
    }
    onSelectRegion(closest);
  };

  const selectedRegion = state.regions[selectedRegionId];
  const activeSyndicate = Object.values(state.syndicates).find(
    (s) => s.regionId === selectedRegionId
  );
  const activeFlashpoint = Object.values(state.flashpoints).find(
    (f) => f.regionId === selectedRegionId
  );

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0A0C10]">
      {/* Map Header Bar */}
      <div className="shrink-0 px-3 py-2 border-b border-[#232B3A] bg-[#11151D] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="w-4 h-4 text-[#33FF66]" />
          <span className="font-mono text-xs font-bold tracking-wider uppercase text-slate-200">
            GLOBAL VECTOR THREAT MAP
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <Satellite className="w-3 h-3 text-[#33FF66]" />
            RECON CONE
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

      {/* Interactive HTML5 Canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-[240px] w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Live Ops Telemetry Overlay */}
        {state.activeLiveOp && (
          <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-sm bg-[#0A0C10]/92 border border-[#33FF66]/60 rounded p-2.5 backdrop-blur-sm">
            <div className="flex items-center justify-between font-mono text-[10px] mb-1">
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
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#151A24] border border-[#232B3A] text-[#33FF66]">
                {selectedRegion.code}
              </span>
              <h3 className="font-display text-base font-bold uppercase tracking-wide text-slate-100 truncate">
                {selectedRegion.name}
              </h3>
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
                  FLASHPOINT HEAT:{' '}
                  <strong className="text-[#FFB000]">
                    {activeFlashpoint.heat}% (STG {activeFlashpoint.stage}/5)
                  </strong>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onProposeOpForRegion(selectedRegion.id)}
            className="min-h-[40px] px-3 py-1.5 rounded border border-[#33FF66]/60 bg-[#33FF66]/10 hover:bg-[#33FF66]/20 text-[#33FF66] font-mono text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>TARGET THEATER</span>
          </button>
        </div>

        {/* Quick Theater Selector Pills */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {Object.values(state.regions).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectRegion(r.id)}
              className={`shrink-0 min-h-[30px] px-2 py-0.5 rounded font-mono text-[10px] border transition cursor-pointer ${
                r.id === selectedRegionId
                  ? 'border-[#33FF66] bg-[#33FF66]/15 text-[#33FF66] font-bold'
                  : 'border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-slate-200'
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
