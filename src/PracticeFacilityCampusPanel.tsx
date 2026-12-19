import React, { useState } from 'react';
import {
  Building2,
  CloudRain,
  CloudSnow,
  Sun,
  Flame,
  ShieldCheck,
  AlertTriangle,
  Trophy,
  Eye,
  Lock,
  Sparkles,
  CheckCircle2,
  Calendar,
  Landmark,
  Stethoscope,
  Dumbbell,
  Utensils,
  BedDouble,
  HeartHandshake,
} from 'lucide-react';
import {
  HqMiniStadiumEventId,
  LeagueState,
  PracticeFacilityAccessPolicy,
  PracticeFacilitySubRoomId,
  PracticeFacilityTierId,
  PracticeHqSpyCounterIntelChoiceId,
} from './types';
import {
  evaluateNflpaReportCard,
  evaluatePracticeFacilityMetrics,
  fmtM,
  fmtM2,
  getPracticeFacilityUpgradeCostM,
  HQ_MINI_STADIUM_EVENTS,
  PRACTICE_FACILITY_SUB_ROOMS,
  PRACTICE_FACILITY_TIERS,
} from './engine';
import { SceneArtBanner } from './SceneArtBanner';

interface PracticeFacilityCampusPanelProps {
  state: LeagueState;
  viewMode: 'CAPITALISM_FULL' | 'STAFF_MEDICAL_LAB';
  onUpgradePracticeFacilityTier: (targetTier: PracticeFacilityTierId) => void;
  onApproveIsdCoFunding: () => void;
  onSetAccessPolicy: (policy: PracticeFacilityAccessPolicy) => void;
  onBookHqMiniStadiumEvent: (eventId: HqMiniStadiumEventId) => void;
  onBuyPracticeSubRoom: (subRoomId: PracticeFacilitySubRoomId) => void;
  onSpyCounterIntel?: (choiceId: PracticeHqSpyCounterIntelChoiceId) => void;
  onJumpToDraftRoom?: () => void;
}

const SUB_ROOM_ICON: Record<PracticeFacilitySubRoomId, React.ReactNode> = {
  MICHELIN_DINING: <Utensils className="w-4 h-4 text-emerald-400 shrink-0" />,
  CRYO_HYPERBARIC_WING: <Stethoscope className="w-4 h-4 text-sky-400 shrink-0" />,
  OLYMPIC_SMART_WEIGHT_ROOM: <Dumbbell className="w-4 h-4 text-amber-400 shrink-0" />,
  FAMILY_LOUNGE_DAYCARE: <HeartHandshake className="w-4 h-4 text-rose-400 shrink-0" />,
  EXECUTIVE_LOCKER_SLEEP_PODS: <BedDouble className="w-4 h-4 text-indigo-400 shrink-0" />,
};

export const PracticeFacilityBlueprintSvg: React.FC<{
  tier: PracticeFacilityTierId;
  teamColor: string;
  teamAbbr: string;
  campusName: string;
  weather: string;
  weatherProtected: boolean;
  isCountryClub: boolean;
  subRoomsOwnedCount: number;
  isLightTheme?: boolean;
}> = ({
  tier,
  teamColor,
  teamAbbr,
  campusName,
  weather,
  weatherProtected,
  isCountryClub,
  subRoomsOwnedCount,
  isLightTheme = false,
}) => {
  const accent = teamColor || '#10b981';
  const isRain = weather === 'HEAVY_RAIN';
  const isSnow = weather === 'BLIZZARD_SNOW';
  const isHeat = weather === 'EXTREME_HEAT';

  return (
    <div
      data-testid="practice-facility-blueprint-svg"
      className={`relative w-full h-48 md:h-52 rounded-xl overflow-hidden border ${
        isLightTheme ? 'border-slate-300 bg-slate-200' : 'border-[#1f2b3e] bg-[#060911]'
      }`}
    >
      <svg
        viewBox="0 0 640 230"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block select-none"
        role="img"
        aria-label={`Architectural render of ${campusName}`}
      >
        <defs>
          <linearGradient id="pfSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={
                isLightTheme
                  ? '#dbeafe'
                  : isHeat
                  ? '#3b180b'
                  : isSnow
                  ? '#132033'
                  : isRain
                  ? '#0c1524'
                  : '#0b1628'
              }
            />
            <stop offset="100%" stopColor={isLightTheme ? '#cbd5e1' : '#070c17'} />
          </linearGradient>
          <linearGradient id="pfTurfGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={tier >= 3 ? '#14532d' : '#1b4332'} />
            <stop offset="50%" stopColor={tier >= 3 ? '#166534' : '#2d6a4f'} />
            <stop offset="100%" stopColor={tier >= 3 ? '#14532d' : '#1b4332'} />
          </linearGradient>
          <linearGradient id="pfGlassGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="pfRoofGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#64748b" stopOpacity="0.72" />
          </linearGradient>
        </defs>

        {/* Backdrop Sky & Horizon */}
        <rect x="0" y="0" width="640" height="230" fill="url(#pfSkyGrad)" />
        <rect x="0" y="168" width="640" height="62" fill={isLightTheme ? '#94a3b8' : '#0b111d'} />
        <line x1="0" y1="168" x2="640" y2="168" stroke={isLightTheme ? '#64748b' : '#1e293b'} strokeWidth="1" />

        {/* Subtle Architectural Grid Lines */}
        {[80, 160, 240, 320, 400, 480, 560].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="168" stroke={isLightTheme ? '#64748b' : '#1e293b'} strokeOpacity="0.35" strokeDasharray="3 5" />
        ))}

        {/* TIER 1: Basic Outdoor Fields & Modular Weight Room */}
        {tier === 1 && (
          <g>
            {/* Outdoor grass pad */}
            <polygon points="90,176 550,176 510,142 130,142" fill="url(#pfTurfGrad)" stroke="#22c55e" strokeOpacity="0.35" />
            {[170, 225, 280, 335, 390, 445].map((x) => (
              <line key={x} x1={x} y1="142" x2={x - 10} y2="176" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
            ))}
            {/* Modular weight room trailer */}
            <rect x="112" y="102" width="142" height="42" rx="2" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <rect x="122" y="112" width="22" height="14" fill="#0f172a" stroke="#64748b" />
            <rect x="152" y="112" width="22" height="14" fill="#0f172a" stroke="#64748b" />
            <rect x="182" y="112" width="22" height="14" fill="#0f172a" stroke="#64748b" />
            <text x="183" y="96" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
              MODULAR WEIGHT TRAILER
            </text>
            {/* Field Goal Uprights */}
            <line x1="475" y1="146" x2="475" y2="112" stroke="#facc15" strokeWidth="2" />
            <line x1="463" y1="126" x2="487" y2="126" stroke="#facc15" strokeWidth="2" />
            <line x1="463" y1="126" x2="463" y2="104" stroke="#facc15" strokeWidth="2" />
            <line x1="487" y1="126" x2="487" y2="104" stroke="#facc15" strokeWidth="2" />
            {/* Exposed weather warning streaks */}
            {isRain &&
              [120, 175, 230, 285, 340, 395, 450, 505].map((rx) => (
                <line key={rx} x1={rx} y1="22" x2={rx - 18} y2="148" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.5" />
              ))}
            {isSnow &&
              [110, 165, 220, 275, 330, 385, 440, 495, 535].map((sx, idx) => (
                <circle key={sx} cx={sx} cy={38 + (idx % 4) * 26} r="2.5" fill="#e2e8f0" fillOpacity="0.7" />
              ))}
            {isHeat && (
              <circle cx="545" cy="46" r="22" fill="#f97316" fillOpacity="0.55" />
            )}
          </g>
        )}

        {/* TIER 2: All-Weather Indoor Practice Bubble & 3-Field Complex */}
        {tier === 2 && (
          <g>
            {/* 2 Outdoor auxiliary fields + main pressurized bubble */}
            <polygon points="48,180 218,180 232,148 72,148" fill="url(#pfTurfGrad)" stroke="#334155" />
            {/* Pressurized Air-Supported Practice Bubble */}
            <path
              d="M210,162 Q355,44 505,162 Z"
              fill="url(#pfRoofGrad)"
              stroke={accent}
              strokeWidth="2.5"
            />
            {[260, 310, 360, 410, 460].map((bx) => (
              <path
                key={bx}
                d={`M${bx},162 Q${bx + 4},92 ${bx + 8},162`}
                fill="none"
                stroke="#475569"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            ))}
            <rect x="295" y="130" width="125" height="22" rx="3" fill="#0f172a" fillOpacity="0.82" stroke={accent} />
            <text x="357" y="144" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
              {teamAbbr} INDOOR BUBBLE
            </text>
            {/* Operations Annex */}
            <rect x="505" y="114" width="90" height="48" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <rect x="515" y="124" width="70" height="14" fill="url(#pfGlassGrad)" />
          </g>
        )}

        {/* TIER 3: 6,000-Seat Performance Center & Hydronic Heated Fields (TCO Model) */}
        {tier === 3 && (
          <g>
            {/* Hydronic Heated Grass Field with glowing subsurface coils */}
            <polygon points="100,188 540,188 502,144 138,144" fill="url(#pfTurfGrad)" stroke="#22c55e" strokeWidth="1.5" />
            {[160, 210, 260, 310, 360, 410, 460].map((hx) => (
              <line key={hx} x1={hx} y1="148" x2={hx - 8} y2="184" stroke="#f59e0b" strokeOpacity="0.35" strokeDasharray="4 3" />
            ))}
            {/* 6,000-Seat Outdoor Grandstand Bowl */}
            <polygon points="120,144 520,144 548,96 92,96" fill="#1e293b" stroke={accent} strokeWidth="2" />
            {[108, 120, 132].map((y) => (
              <line key={y} x1="104" y1={y} x2="536" y2={y} stroke="#475569" strokeWidth="1.2" />
            ))}
            {/* Cantilevered Glass Performance HQ Wing */}
            <rect x="200" y="54" width="240" height="42" rx="3" fill="url(#pfGlassGrad)" stroke={accent} strokeWidth="2" />
            <text x="320" y="79" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {teamAbbr} 6,000-SEAT PERFORMANCE CENTER
            </text>
            {/* Stadium Light Towers */}
            <line x1="108" y1="96" x2="108" y2="46" stroke="#94a3b8" strokeWidth="2.5" />
            <rect x="96" y="40" width="24" height="8" fill="#fef08a" />
            <line x1="532" y1="96" x2="532" y2="46" stroke="#94a3b8" strokeWidth="2.5" />
            <rect x="520" y="40" width="24" height="8" fill="#fef08a" />
          </g>
        )}

        {/* TIER 4: "'The Star' 20,000-Seat Indoor HQ Mini-Stadium & Corporate Megaplex" */}
        {tier === 4 && (
          <g>
            {/* Corporate HQ Skyscraper + Luxury Hotel Tower */}
            <rect x="44" y="42" width="108" height="126" rx="3" fill="url(#pfGlassGrad)" stroke="#38bdf8" strokeWidth="1.5" />
            {[60, 76, 92, 108, 124, 140].map((wy) => (
              <line key={wy} x1="52" y1={wy} x2="144" y2={wy} stroke="#bae6fd" strokeOpacity="0.35" strokeWidth="1" />
            ))}
            <text x="98" y="34" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
              HQ &amp; HOTEL TOWER
            </text>

            {/* Sports Medicine Tower */}
            <rect x="498" y="64" width="98" height="104" rx="3" fill="#172554" stroke="#10b981" strokeWidth="1.5" />
            <rect x="510" y="78" width="74" height="24" fill="url(#pfGlassGrad)" />
            <text x="547" y="56" textAnchor="middle" fill="#34d399" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
              SPORTS MED TOWER
            </text>

            {/* 20,000-Seat Climate-Controlled Indoor Mini-Stadium Arch */}
            <path
              d="M150,168 C162,48 478,48 496,168 Z"
              fill="#0f172a"
              stroke={accent}
              strokeWidth="3"
            />
            <path
              d="M172,166 C188,72 456,72 474,166 Z"
              fill="url(#pfGlassGrad)"
              stroke="#e2e8f0"
              strokeOpacity="0.55"
              strokeWidth="1.5"
            />
            {/* Illuminated Turf Interior visible through glass wall */}
            <polygon points="212,166 434,166 416,138 230,138" fill="url(#pfTurfGrad)" stroke="#4ade80" strokeOpacity="0.6" />
            {/* Iconic Star / Crest Ribbon */}
            <rect x="218" y="96" width="210" height="26" rx="4" fill="#060911" fillOpacity="0.88" stroke={accent} strokeWidth="1.5" />
            <text x="323" y="113" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
              THE STAR · {teamAbbr} 20K MINI-STADIUM
            </text>
          </g>
        )}

        {/* Bottom Architectural Telemetry Ribbon inside SVG */}
        <rect x="14" y="184" width="612" height="34" rx="4" fill="#0f172a" fillOpacity="0.92" stroke="#1f2b3e" />
        <text x="26" y="205" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
          TIER {tier} HQ · {tier === 4 ? '20,000 SEATS' : tier === 3 ? '6,000 SEATS' : 'NO PUBLIC BOWL'}
        </text>
        <text x="265" y="205" fill={weatherProtected ? '#34d399' : '#f59e0b'} fontSize="10" fontFamily="monospace">
          {weatherProtected ? 'WEATHER SHIELD: 100% IMMUNE' : 'OUTDOOR: WEATHER VULNERABLE'}
        </text>
        <text x="614" y="205" textAnchor="end" fill={isCountryClub ? '#f59e0b' : '#38bdf8'} fontSize="10" fontFamily="monospace">
          {isCountryClub ? 'COUNTRY CLUB TOURS' : 'Ironclad Tactical Bunker'} · {subRoomsOwnedCount}/5 LABS
        </text>
      </svg>
    </div>
  );
};

export const PracticeFacilityAccessPolicyToggleCard: React.FC<{
  state: LeagueState;
  onSetAccessPolicy: (policy: PracticeFacilityAccessPolicy) => void;
  compact?: boolean;
}> = ({ state, onSetAccessPolicy, compact = false }) => {
  const metrics = evaluatePracticeFacilityMetrics(state);
  const isCountryClub = metrics.isCountryClub;

  return (
    <div
      data-testid="practice-facility-access-policy-card"
      className="bg-[#111827] border border-[#1f2b3e] rounded-lg p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            {isCountryClub ? (
              <Eye className="w-4 h-4 text-amber-400" />
            ) : (
              <Lock className="w-4 h-4 text-sky-400" />
            )}
            HQ Access Policy · Country Club Tours vs. Ironclad Tactical Bunker
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Balance +$9.5M/yr unshared glass-wall sponsor tour revenue against Mon-Fri focus and rival spy secrecy.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-300">
          {isCountryClub
            ? '+$9.5M/yr · -4% Focus · 10% Spy Leak Risk'
            : '$0 Tours · +6% Focus · 100% Game Plan Secrecy'}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'lg:grid-cols-2'} gap-3`}>
        <button
          type="button"
          data-testid="pf-policy-country-club"
          onClick={() => onSetAccessPolicy('VIP_COUNTRY_CLUB')}
          className={`text-left p-3.5 rounded-lg border transition ${
            isCountryClub
              ? 'bg-amber-500/15 border-amber-400 text-white'
              : 'bg-[#0b111d] border-[#1f2b3e] text-slate-300 hover:border-amber-500/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-300">
              VIP Public Guided Tours &amp; Glass-Wall Access (&apos;Country Club Mode&apos;)
            </span>
            <span className="text-[11px] font-mono tabular-nums text-emerald-400 whitespace-nowrap shrink-0">
              {isCountryClub ? 'ACTIVE' : '+$9.5M/yr'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            +$9.5M/yr 100% unshared tour &amp; sponsor cash and +8 Spotlight Diva morale. Tradeoff: -4% weekly practice focus, -8 old-school HC relationship, and 10% weekly risk of a rival QC spy leaking your Game Plan script.
          </p>
        </button>

        <button
          type="button"
          data-testid="pf-policy-bunker"
          onClick={() => onSetAccessPolicy('IRONCLAD_BUNKER')}
          className={`text-left p-3.5 rounded-lg border transition ${
            !isCountryClub
              ? 'bg-sky-500/15 border-sky-400 text-white'
              : 'bg-[#0b111d] border-[#1f2b3e] text-slate-300 hover:border-sky-500/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-sky-300">
              Closed Media Bunker (&apos;Strict Football Lockdown&apos;)
            </span>
            <span className="text-[11px] font-mono tabular-nums text-sky-300 whitespace-nowrap shrink-0">
              {!isCountryClub ? 'ACTIVE' : '+6% Focus'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            $0 tour revenue, but delivers +6% Weekly Mon-Fri Practice Focus, 100% Game Plan secrecy against rival spies, and +8 Head Coach relationship.
          </p>
        </button>
      </div>
    </div>
  );
};

export const PracticeFacilityCampusPanel: React.FC<PracticeFacilityCampusPanelProps> = ({
  state,
  viewMode,
  onUpgradePracticeFacilityTier,
  onApproveIsdCoFunding,
  onSetAccessPolicy,
  onBookHqMiniStadiumEvent,
  onBuyPracticeSubRoom,
  onSpyCounterIntel,
  onJumpToDraftRoom,
}) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const metrics = evaluatePracticeFacilityMetrics(state);
  const reportCard = evaluateNflpaReportCard(state);
  const { pf, tierSpec, weatherMeta } = metrics;

  const isFullCapitalism = viewMode === 'CAPITALISM_FULL';
  const tier4CostNowM = getPracticeFacilityUpgradeCostM(4, pf.isdCoFundingApproved);
  const [eventsExpanded, setEventsExpanded] = useState<boolean>(pf.tier >= 3);

  const weatherIcon =
    pf.currentWeekWeather === 'HEAVY_RAIN' ? (
      <CloudRain className="w-4 h-4 text-sky-400 shrink-0" />
    ) : pf.currentWeekWeather === 'BLIZZARD_SNOW' ? (
      <CloudSnow className="w-4 h-4 text-slate-200 shrink-0" />
    ) : pf.currentWeekWeather === 'EXTREME_HEAT' ? (
      <Flame className="w-4 h-4 text-orange-400 shrink-0" />
    ) : (
      <Sun className="w-4 h-4 text-amber-300 shrink-0" />
    );

  return (
    <section
      data-testid={
        isFullCapitalism
          ? 'practice-facility-campus-capitalism'
          : 'practice-facility-campus-staff-lab'
      }
      className="space-y-4"
    >
      {/* v7.5.2: EXACT 3-COLUMN VENUE LAYOUT — Left: Practice HQ Visual Card + 4-Tier Ladder | Middle: 5 NFPG Modules + Campus Metrics | Right: Rival QC Spy + HQ Mini-Stadium Events */}
      <div
        data-testid="practice-hq-3col"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        {/* LEFT COLUMN: Compact Practice HQ Visual Card + 4-Tier Practice Facility Ladder */}
        <div className="lg:col-span-4 min-w-0 space-y-3">
          {/* Compact Practice HQ Visual Card (mirrors Venue's Isometric Stadium Visual Card) */}
          <div
            data-testid="practice-facility-blueprint-svg"
            className="bg-[#111827] border border-[#1f2b3e] rounded-xl overflow-hidden"
          >
            <SceneArtBanner
              sceneId="practiceFacility"
              imageUrlOverride="/assets/practice-facility.webp"
              heightClass="h-40"
              teamColor={userTeam.color}
              isLightTheme={state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT'}
              className="rounded-none border-x-0 border-t-0"
            >
              <div className="flex flex-col justify-between h-full w-full">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/85 border border-emerald-500/45 text-[10px] font-mono font-black text-emerald-300 backdrop-blur-sm">
                    TIER {pf.tier}/4
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono font-bold text-sky-300 backdrop-blur-sm">
                    {weatherIcon}
                    <span>{metrics.weatherProtected ? 'Weather Shield' : weatherMeta.shortLabel}</span>
                  </span>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold drop-shadow">
                    {pf.campusName}
                  </div>
                  <div className="text-sm font-extrabold text-white drop-shadow leading-snug">
                    {tierSpec.shortTitle}
                  </div>
                </div>
              </div>
            </SceneArtBanner>

            <div className="p-3 grid grid-cols-2 gap-2 font-mono text-[11px] bg-[#0b111d] border-t border-[#1f2b3e]">
              <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400 uppercase">Drill XP</div>
                <div className="text-sm font-black text-emerald-400 tabular-nums">
                  {Math.round(metrics.totalPracticeXpMult * 100)}% XP
                </div>
              </div>
              <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400 uppercase">NFPG / FA</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {reportCard.overallGrade}{' '}
                  <span className="text-[10px] text-cyan-300">
                    {metrics.faWorldClassDiscountPct > 0 ? `-${metrics.faWorldClassDiscountPct}%` : 'Base'}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400 uppercase">Bowl Seats</div>
                <div className="text-sm font-black text-sky-400 tabular-nums">
                  {tierSpec.seatCapacity > 0 ? tierSpec.seatCapacity.toLocaleString() : '0 Seats'}
                </div>
              </div>
              <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400 uppercase">Campus Cash</div>
                <div className="text-sm font-black text-amber-400 tabular-nums">
                  {fmtM2(metrics.annualPassiveCampusCashM)}/yr
                </div>
              </div>
            </div>
          </div>

          {/* 4-Tier Practice Facility Ladder & Suburban ISD Tax Bond */}
          <div className="bg-[#0b111d] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
            <div className="border-b border-[#1f2b3e] pb-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 shrink-0" />
                  4-Tier Practice Facility Ladder
                </h4>
                <span className="text-[11px] font-mono text-emerald-300 font-bold">
                  Cash {fmtM2(state.liquidCash)}
                </span>
              </div>
              <button
                type="button"
                data-testid="pf-approve-isd-cofund"
                onClick={onApproveIsdCoFunding}
                disabled={pf.isdCoFundingApproved}
                className={`w-full px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  pf.isdCoFundingApproved
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                {pf.isdCoFundingApproved
                  ? '✓ ISD Tax Bond Active (Tier 4: $295M · +$18M/yr)'
                  : 'Negotiate Suburban ISD Tax Bond (T4: $550M → $295M)'}
              </button>
            </div>

            <div className="space-y-2.5">
              {PRACTICE_FACILITY_TIERS.map((spec) => {
                const isOwned = pf.tier >= spec.tier;
                const isCurrent = pf.tier === spec.tier;
                const costM = getPracticeFacilityUpgradeCostM(spec.tier, pf.isdCoFundingApproved);
                const canAfford = state.liquidCash >= costM;

                return (
                  <div
                    key={spec.tier}
                    className={`rounded-lg border p-3 space-y-2 ${
                      isCurrent
                        ? 'bg-emerald-950/25 border-emerald-500/60'
                        : isOwned
                        ? 'bg-[#111827] border-[#1f2b3e] opacity-75'
                        : 'bg-[#111827] border-[#1f2b3e]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                      <span className={isCurrent ? 'text-emerald-400 font-bold' : 'text-slate-400 font-bold'}>
                        TIER {spec.tier}
                      </span>
                      <span className="text-white font-semibold">
                        {spec.tier === 1
                          ? 'Starter'
                          : spec.tier === 4 && pf.isdCoFundingApproved
                          ? `$${costM}M ISD Share`
                          : `$${costM}M CapEx`}
                      </span>
                    </div>
                    <h5 className="text-xs font-bold text-white leading-snug">{spec.title}</h5>
                    <ul className="space-y-0.5 text-[11px] text-slate-300">
                      {spec.headlineBullets.slice(0, 2).map((b, i) => (
                        <li key={i} className="leading-snug">· {b}</li>
                      ))}
                    </ul>
                    {isOwned ? (
                      <div className="flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-emerald-400 border-t border-[#1f2b3e] pt-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isCurrent ? 'Active HQ Campus' : 'Surpassed'}
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`pf-upgrade-tier-${spec.tier}`}
                        onClick={() => onUpgradePracticeFacilityTier(spec.tier)}
                        className={`w-full py-1.5 px-2.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                          canAfford
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-[#060911]'
                            : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        Build Tier {spec.tier} · {fmtM(costM)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN: 5 NFPG Facility Modules + Campus Metrics */}
        <div className="lg:col-span-4 min-w-0 bg-[#0b111d] border border-[#1f2b3e] rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#1f2b3e] pb-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              5 NFPG Facility Modules
            </h4>
            <span className="text-[11px] font-mono tabular-nums text-sky-300 font-bold">
              {metrics.subRoomsOwnedCount}/5 · {reportCard.overallGrade}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono">
            <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] p-2">
              <div className="text-slate-400">Q4 Stamina &amp; Prep</div>
              <div className="text-emerald-300 font-bold mt-0.5 truncate">
                {metrics.q4StaminaBonusPct > 0
                  ? `+${metrics.q4StaminaBonusPct}% Q4 Stamina`
                  : metrics.weatherDisruptionActive
                  ? 'Weather -50% XP'
                  : 'Standard Prep'}
              </div>
            </div>
            <div className="rounded-lg bg-[#111827] border border-[#1f2b3e] p-2">
              <div className="text-slate-400">Lifetime HQ Events</div>
              <div className="text-amber-300 font-bold mt-0.5 tabular-nums">
                {fmtM2(pf.totalUnsharedEventCashLifetimeM)} ({metrics.bookedEventsCount}/5)
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {PRACTICE_FACILITY_SUB_ROOMS.map((room) => {
              const owned = Boolean(pf.subRooms?.[room.id]);
              const canAfford = state.liquidCash >= room.costM;

              return (
                <div
                  key={room.id}
                  className={`rounded-lg border p-3 space-y-1.5 ${
                    owned
                      ? 'bg-emerald-950/20 border-emerald-500/50'
                      : 'bg-[#111827] border-[#1f2b3e]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {SUB_ROOM_ICON[room.id]}
                      <h5 className="text-xs font-bold text-white truncate">{room.title}</h5>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums font-bold text-white shrink-0">
                      {owned ? 'A+ ACTIVE' : fmtM(room.costM)}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-mono text-emerald-400">{room.nflpaCategoriesFlipped}</div>
                  <div className="text-[10.5px] text-amber-300 font-medium">{room.onFieldBuff}</div>
                  {owned ? (
                    <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-400 pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Installed
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={`pf-buy-subroom-${room.id}`}
                      onClick={() => onBuyPracticeSubRoom(room.id)}
                      className={`w-full py-1.5 px-2.5 rounded-md text-xs font-semibold transition cursor-pointer mt-1 ${
                        canAfford
                          ? 'bg-sky-600 hover:bg-sky-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      Install · {fmtM(room.costM)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Rival QC Spy / Security Alerts + HQ Mini-Stadium Event Booking Desk */}
        <div className="lg:col-span-4 min-w-0 space-y-3">
            {onSpyCounterIntel && (() => {
              const suite = state.ownershipSuite;
              const activeChoice = suite?.lastSpyCounterIntelChoice;
              const simEdgePct =
                activeChoice === 'FEED_FAKE_PLAY_SIGNALS'
                  ? 4.0
                  : activeChoice === 'KEEP_TOUR_CASH'
                  ? -3.5
                  : 0;
              const isdAnnualRevM = suite?.isdAnnualTenancyRevM ?? (pf.isdCoFundingApproved ? 18 : 0);
              return (
                <div
                  data-testid="practice-hq-spy-counter-intel-card"
                  className="rounded-xl border border-rose-500/40 bg-gradient-to-br from-rose-950/30 via-[#0b111d] to-[#111827] p-3.5 space-y-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>🕵️ Rival QC Spy Alert</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold shrink-0 ${
                          simEdgePct > 0
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : simEdgePct < 0
                            ? 'bg-rose-500/15 border-rose-400/50 text-rose-300'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        SIM EDGE {simEdgePct >= 0 ? '+' : ''}
                        {simEdgePct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {metrics.isCountryClub
                        ? 'Glass-wall VIP tours exposed red-zone walk-throughs to a rival QC scout. Issue a ruling:'
                        : 'Perimeter security spotted a rival advance scout outside the fence. Turn it into counter-intel:'}
                    </p>
                    {isdAnnualRevM > 0 && (
                      <div className="text-[10px] font-mono text-sky-300 font-bold">
                        ISD TENANCY ACTIVE: +${isdAnnualRevM.toFixed(1)}M/YR
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      data-testid="pf-spy-choice-bunker"
                      onClick={() => onSpyCounterIntel('FLIP_TO_IRONCLAD_BUNKER')}
                      className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                        activeChoice === 'FLIP_TO_IRONCLAD_BUNKER'
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-[#0b111d] border-[#1f2b3e] text-slate-200 hover:border-sky-400/70'
                      }`}
                    >
                      <div className="text-xs font-bold text-sky-300">🔒 Lock Down to Ironclad Bunker</div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">100% Secrecy · +6% Focus · +8 HC Trust</div>
                    </button>

                    <button
                      type="button"
                      data-testid="pf-spy-choice-fake-signals"
                      onClick={() => onSpyCounterIntel('FEED_FAKE_PLAY_SIGNALS')}
                      className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                        activeChoice === 'FEED_FAKE_PLAY_SIGNALS'
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-[#0b111d] border-[#1f2b3e] text-slate-200 hover:border-emerald-400/70'
                      }`}
                    >
                      <div className="text-xs font-bold text-emerald-300">🎭 Feed Fake Red-Zone Signals</div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">+4.0% Next-Game Sim Edge · +5 HC/DC Trust</div>
                    </button>

                    <button
                      type="button"
                      data-testid="pf-spy-choice-keep-cash"
                      onClick={() => onSpyCounterIntel('KEEP_TOUR_CASH')}
                      className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                        activeChoice === 'KEEP_TOUR_CASH'
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-[#0b111d] border-[#1f2b3e] text-slate-200 hover:border-amber-400/70'
                      }`}
                    >
                      <div className="text-xs font-bold text-amber-300">💵 Keep VIP Tour Cash Flowing</div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">+$1.5M Bucket-3 Cash · -3.5% Edge · -8 HC Trust</div>
                    </button>
                  </div>
                </div>
              );
            })()}

            {pf.spyLeakTriggeredWeek === state.week && (
              <div className="rounded-lg bg-rose-950/35 border border-rose-500/50 p-3 flex items-start gap-2 text-xs text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Rival QC Spy Leak (Wk {state.week}):</strong> Switch HQ Access Policy to Closed Media Bunker in <strong>Staff → Game Plan</strong> for 100% secrecy.
                </span>
              </div>
            )}

            {/* Compact / Collapsible HQ Mini-Stadium Event Booking Desk */}
            {isFullCapitalism && (
              <div
                data-testid="pf-mini-stadium-events-desk"
                className="bg-[#0b111d] border border-[#1f2b3e] rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>HQ Mini-Stadium Events</span>
                    </h4>
                    <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                      100% exempt from the NFU&apos;s 34% visiting-team gate tax.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="pf-toggle-events-desk-btn"
                    onClick={() => setEventsExpanded((v) => !v)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-mono font-bold text-amber-300 shrink-0 cursor-pointer"
                  >
                    {eventsExpanded ? 'Collapse ▴' : pf.tier >= 3 ? 'Show Events ▾' : 'Preview (Locked) ▾'}
                  </button>
                </div>

                <div className="text-[11px] font-mono text-amber-300 bg-[#111827] border border-[#1f2b3e] rounded-lg px-2.5 py-2">
                  {pf.tier >= 4
                    ? 'Tier 4 Active · All 5 Events Unlocked ($45.5M/yr)'
                    : pf.tier === 3
                    ? 'Tier 3 Active · Events B–E Unlocked ($33.0M/yr)'
                    : `Locked (Tier ${pf.tier}/4) · Build Tier 3 ($135M) or Tier 4 (${fmtM(tier4CostNowM)}) to book`}
                </div>

                {pf.shrineBowlRevealedCount > 0 && (
                  <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-lg p-2.5 space-y-1.5">
                    <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{pf.shrineBowlRevealedCount} Senior Prospects Unmasked</span>
                    </div>
                    {onJumpToDraftRoom && (
                      <button
                        type="button"
                        onClick={onJumpToDraftRoom}
                        className="w-full px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-[#060911] text-[11px] font-semibold cursor-pointer"
                      >
                        Inspect Revealed Board
                      </button>
                    )}
                  </div>
                )}

                {eventsExpanded && (
                  <div className="space-y-2 pt-1">
                    {HQ_MINI_STADIUM_EVENTS.map((ev) => {
                      const tierUnlocked = pf.tier >= ev.requiredTier;
                      const alreadyBooked = Boolean(pf.bookedEventsThisSeason?.[ev.id]);

                      return (
                        <div
                          key={ev.id}
                          className={`rounded-lg border p-2.5 space-y-1.5 ${
                            alreadyBooked
                              ? 'bg-emerald-950/20 border-emerald-500/40'
                              : 'bg-[#111827] border-[#1f2b3e]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums">
                            <span className="text-amber-400">
                              {ev.code} · T{ev.requiredTier}+
                            </span>
                            <span className="text-emerald-400 font-bold">+{fmtM2(ev.unsharedCashM)}</span>
                          </div>
                          <h5 className="text-xs font-bold text-white leading-snug">{ev.title}</h5>
                          <div className="text-[10.5px] text-sky-300">{ev.bonusBadge}</div>
                          {alreadyBooked ? (
                            <div className="flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-emerald-400">
                              <Trophy className="w-3.5 h-3.5" />
                              Hosted {state.seasonYear} (+{fmtM2(ev.unsharedCashM)})
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid={`pf-book-event-${ev.id}`}
                              onClick={() => onBookHqMiniStadiumEvent(ev.id)}
                              className={`w-full py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                tierUnlocked
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#060911]'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {tierUnlocked
                                ? `Book & Collect +${fmtM2(ev.unsharedCashM)}`
                                : `Requires Tier ${ev.requiredTier} HQ`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
    </section>
  );
};
