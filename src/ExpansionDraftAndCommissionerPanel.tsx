import React, { useState, useMemo, useRef } from 'react';
import {
  Sparkles,
  Shield,
  Users,
  DollarSign,
  Award,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Plus,
  Download,
  Upload,
  ArrowRightLeft,
  Coins,
  Building2,
  HeartPulse,
  Zap,
  Search,
  Lock,
  Unlock,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  DraftProspect,
  ExpansionDraftModeState,
  ExpansionExposedPlayer,
  ExpansionFinancingPackageId,
  ExpansionSideDealOffer,
  FranchiseOwner,
  LeagueState,
  MarketSize,
  OwnerArchetype,
  Player,
  PlayerPersonalityArchetype,
  RpgNpcTarget,
  StaffMember,
} from './types';
import { TeamCrestSVG } from './NoirSvgStudio';
import {
  ARCHETYPES,
  EXPANSION_FINANCING_PACKAGES,
  EXPANSION_FRANCHISE_PRESETS,
  PLAYER_ARCHETYPES,
  calcPlayerCapHit,
  clamp,
  fmtM2,
  formatDivisionLabel,
  getLeagueBranding,
  round1,
  round2,
} from './engine';

interface ExpansionDraftWarRoomPanelProps {
  state: LeagueState;
  onSelectPreset: (presetId: string) => void;
  onUpdateCustomIdentity: (patch: Partial<ExpansionDraftModeState>) => void;
  onSelectFinancingPackage: (pkgId: ExpansionFinancingPackageId) => void;
  onHireExpansionStaffRole: (roleId: string, candidate: Partial<StaffMember>) => void;
  onHireAllInauguralStaffBlitz: () => void;
  onDraftExposedPlayer: (exposedId: string) => void;
  onAcceptSideDealBribe: (offerId: string) => void;
  onAutoCompleteExpansionDraft: () => void;
  onRunRookieDraftCoinToss: (call: 'HEADS' | 'TAILS') => void;
  onFinalizeExpansionAndLaunchSeason: () => void;
  onSetStep: (step: 1 | 2 | 3 | 4) => void;
}

export const ExpansionDraftWarRoomPanel: React.FC<ExpansionDraftWarRoomPanelProps> = ({
  state,
  onSelectPreset,
  onUpdateCustomIdentity,
  onSelectFinancingPackage,
  onHireExpansionStaffRole,
  onHireAllInauguralStaffBlitz,
  onDraftExposedPlayer,
  onAcceptSideDealBribe,
  onAutoCompleteExpansionDraft,
  onRunRookieDraftCoinToss,
  onFinalizeExpansionAndLaunchSeason,
  onSetStep,
}) => {
  const exp = state.expansionMode;
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [onlyCapDumps, setOnlyCapDumps] = useState<boolean>(false);
  const [hideUnavailable, setHideUnavailable] = useState<boolean>(false);

  const draftedEntries = useMemo(
    () => exp.exposedPool.filter((e) => e.draftedByUser),
    [exp.exposedPool]
  );

  const totalAbsorbedCapM = useMemo(
    () => round2(draftedEntries.reduce((sum, e) => sum + e.totalExpansionCapHitM, 0)),
    [draftedEntries]
  );

  const requiredMinCapFloorM = round1(state.salaryCap * 0.38); // 38% of League Salary Cap ($96.9M at $255M cap)
  const capFloorPct = Math.min(100, Math.round((totalAbsorbedCapM / Math.max(1, requiredMinCapFloorM)) * 100));
  const meetsPlayerCount = draftedEntries.length >= 19 && draftedEntries.length <= 35;
  const meetsCapFloor = totalAbsorbedCapM >= requiredMinCapFloorM;
  const all12StaffHired = state.staff.every((s) => exp.hiredStaffRoles[s.id]);

  const filteredPool = useMemo(() => {
    return exp.exposedPool.filter((entry) => {
      if (posFilter !== 'ALL' && entry.player.pos !== posFilter) return false;
      if (teamFilter !== 'ALL' && entry.originTeamId !== teamFilter) return false;
      if (onlyCapDumps && !entry.isCapDumpVeteran) return false;
      const teamCount = exp.teamDraftedCounts[entry.originTeamId] || 0;
      const isTeamMaxed = teamCount >= 2 && !entry.draftedByUser;
      if (hideUnavailable && (entry.pulledBackByTeam || isTeamMaxed)) return false;
      return true;
    });
  }, [exp.exposedPool, exp.teamDraftedCounts, posFilter, teamFilter, onlyCapDumps, hideUnavailable]);

  const activePkg =
    EXPANSION_FINANCING_PACKAGES.find((p) => p.id === exp.financingPackage) ||
    EXPANSION_FINANCING_PACKAGES[0];

  return (
    <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5 space-y-5">
      {/* Top Expansion Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1f2b3e] pb-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-base text-white border border-white/20 shadow-lg"
            style={{ backgroundColor: exp.customColor || '#b91c1c' }}
          >
            {exp.customAbbr || 'EXP'}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>33RD &amp; 34TH FRANCHISE EXPANSION DRAFT MODE (INAUGURAL 2-TEAM EXPANSION CBA RULES)</span>
            </div>
            <h2 className="text-xl font-bold text-white mt-0.5">
              Team #33: {exp.customCity} {exp.customName} ({exp.customDiv}) · Sister Team #34:{' '}
              {exp.sisterTeamCity} {exp.sisterTeamName} ({exp.sisterTeamDiv})
            </h2>
          </div>
        </div>

        {/* 4-Step Wizard Navigation Pills */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          {[
            { step: 1 as const, label: '1. Identity & $5.5B Financing' },
            { step: 2 as const, label: `2. 12-Coach Blitz (${Object.values(exp.hiredStaffRoles).filter(Boolean).length}/12)` },
            { step: 3 as const, label: `3. Expansion Draft (${draftedEntries.length}/19-35)` },
            { step: 4 as const, label: '4. #1 Pick Coin Toss & Launch' },
          ].map((s) => (
            <button
              key={s.step}
              onClick={() => onSetStep(s.step)}
              className={`px-3 py-1.5 rounded-lg border font-bold transition cursor-pointer ${
                exp.currentStep === s.step
                  ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                  : 'bg-[#111827] text-slate-300 border-[#1f2b3e] hover:border-slate-500'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: EXPANSION FRANCHISE IDENTITY & $5.5B ENTRY FINANCING */}
      {exp.currentStep === 1 && (
        <div className="space-y-5">
          <div>
            <div className="text-xs font-mono font-bold text-emerald-400 uppercase mb-2">
              Step 1A • Select Expansion City &amp; Brand Preset (Or Customize Below)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {EXPANSION_FRANCHISE_PRESETS.map((preset) => {
                const selected = exp.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => onSelectPreset(preset.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/50'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <TeamCrestSVG
                        abbr={preset.abbr}
                        teamName={`${preset.city} ${preset.name}`}
                        primaryColor={preset.color}
                        size={30}
                        className="w-7 h-7 shrink-0"
                      />
                      <span className="text-[11px] font-mono text-slate-400">
                        {preset.market} · {preset.div}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white mt-1.5">
                      {preset.city} {preset.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                      {preset.stadiumName} ({preset.roofType})
                    </div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1">
                      + Sister Team #34: {preset.sisterCity} {preset.sisterName} ({preset.sisterDiv})
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* System Update 2.2: All 24 Franchise-Hungry North American Markets (18 U.S., 5 Canada, 1 Mexico City) Selectable for Expansion */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Step 1A-2 • 24-City North American &quot;Hungry Markets&quot; Expansion Selector (18 U.S. · 5 Canada · 1 Mexico City)
                </div>
                <div className="text-[11px] text-slate-400">
                  Click any of the 24 North American bidding cities to launch your 33rd Expansion Franchise with its Sweetheart Stadium Package
                </div>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 font-bold">
                Active Selection: {exp.customCity} {exp.customName} ({exp.customAbbr})
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-60 overflow-y-auto pr-1">
              {(state.hungryMarkets || []).map((hm) => {
                const isSelectedCity = exp.customCity === hm.city;
                return (
                  <button
                    key={hm.id}
                    onClick={() =>
                      onUpdateCustomIdentity({
                        presetId: hm.id,
                        customCity: hm.city,
                        customName: hm.suggestedNickname,
                        customAbbr: hm.suggestedAbbr,
                        customColor: hm.primaryColor,
                        customMarket: hm.marketSize,
                        customConf: hm.suggestedConf,
                        customDiv: hm.suggestedDiv,
                        customStadiumName: hm.proposedStadiumName,
                        customRoofType:
                          hm.proposedRoofType === 'Fixed Dome' || hm.proposedRoofType === 'Retractable Roof'
                            ? hm.proposedRoofType
                            : 'Open-Air',
                      })
                    }
                    className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                      isSelectedCity
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-[#0b101b] border-[#1f2b3e] hover:border-slate-500 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <TeamCrestSVG
                        abbr={hm.suggestedAbbr}
                        teamName={`${hm.city} ${hm.suggestedNickname}`}
                        primaryColor={hm.primaryColor}
                        size={28}
                        className="w-7 h-7 shrink-0"
                      />
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">
                        {hm.publicSubsidyPct}% Pub
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white mt-1 truncate">
                      {hm.city} {hm.suggestedNickname}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {hm.country} · {hm.forbesValuationMultiplier}x Val
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Franchise Identity Inputs */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="text-xs font-mono font-bold text-sky-400 uppercase mb-3">
              Custom Team #33 &amp; Sister Team #34 Brand Override
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <label className="text-slate-400 block mb-1">Team #33 City</label>
                <input
                  type="text"
                  value={exp.customCity}
                  onChange={(e) => onUpdateCustomIdentity({ customCity: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Team #33 Nickname</label>
                <input
                  type="text"
                  value={exp.customName}
                  onChange={(e) => onUpdateCustomIdentity({ customName: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">3-Letter Abbr &amp; Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={3}
                    value={exp.customAbbr}
                    onChange={(e) =>
                      onUpdateCustomIdentity({ customAbbr: e.target.value.toUpperCase() })
                    }
                    className="w-20 px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white uppercase"
                  />
                  <input
                    type="color"
                    value={exp.customColor}
                    onChange={(e) => onUpdateCustomIdentity({ customColor: e.target.value })}
                    className="h-9 w-14 rounded bg-[#0b101b] border border-[#1f2b3e] cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Market Size &amp; Division</label>
                <div className="flex items-center gap-2">
                  <select
                    value={exp.customMarket}
                    onChange={(e) =>
                      onUpdateCustomIdentity({ customMarket: e.target.value as MarketSize })
                    }
                    className="px-2.5 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                  >
                    <option value="Small">Small</option>
                    <option value="Medium">Medium</option>
                    <option value="Large">Large</option>
                    <option value="Mega">Mega</option>
                  </select>
                  <select
                    value={exp.customDiv.replace(/^NFU /, 'NGC ')}
                    onChange={(e) => {
                      const div = e.target.value;
                      const conf: 'AGC' | 'NGC' = div.startsWith('AGC') ? 'AGC' : 'NGC';
                      const sisterConf: 'AGC' | 'NGC' = conf === 'AGC' ? 'NGC' : 'AGC';
                      onUpdateCustomIdentity({
                        customDiv: div,
                        customConf: conf,
                        sisterTeamConf: sisterConf,
                        sisterTeamDiv: `${sisterConf} North`,
                      });
                    }}
                    className="px-2.5 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white flex-1"
                  >
                    {['AGC East', 'AGC North', 'AGC South', 'AGC West', 'NGC East', 'NGC North', 'NGC South', 'NGC West'].map(
                      (divOpt) => (
                        <option key={divOpt} value={divOpt}>
                          {formatDivisionLabel(divOpt, getLeagueBranding(state))}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Inaugural Stadium Name</label>
                <input
                  type="text"
                  value={exp.customStadiumName}
                  onChange={(e) => onUpdateCustomIdentity({ customStadiumName: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Stadium Roof Type</label>
                <select
                  value={exp.customRoofType}
                  onChange={(e) =>
                    onUpdateCustomIdentity({
                      customRoofType: e.target.value as
                        | 'Open-Air'
                        | 'Fixed Dome'
                        | 'Retractable Roof',
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                >
                  <option value="Open-Air">Open-Air</option>
                  <option value="Fixed Dome">Fixed Dome</option>
                  <option value="Retractable Roof">Retractable Roof</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">AI Sister Team #34</label>
                <div className="px-3 py-2 rounded bg-[#0b101b] border border-[#1f2b3e] text-emerald-400 font-bold">
                  {exp.sisterTeamCity} {exp.sisterTeamName} ({exp.sisterTeamDiv})
                </div>
              </div>
            </div>
          </div>

          {/* Step 1B: $5.5B League Expansion Fee Financing Package */}
          <div>
            <div className="text-xs font-mono font-bold text-amber-400 uppercase mb-2">
              Step 1B • Select $5.5B League Expansion Fee Financing Structure
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {EXPANSION_FINANCING_PACKAGES.map((pkg) => {
                const active = exp.financingPackage === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    onClick={() => onSelectFinancingPackage(pkg.id)}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-amber-300">
                          {pkg.downPaymentLabel}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <div className="text-sm font-bold text-white mt-1.5">{pkg.title}</div>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{pkg.desc}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#1f2b3e] font-mono text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">START CASH</span>
                        <span className="text-emerald-400 font-bold">
                          ${pkg.startingLiquidCashM.toFixed(0)}M
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">DEBT SERVICE</span>
                        <span
                          className={`font-bold ${
                            pkg.annualDebtServiceM > 100
                              ? 'text-rose-400'
                              : pkg.annualDebtServiceM > 0
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          ${pkg.annualDebtServiceM.toFixed(0)}M/yr
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">PE PROFIT CUT</span>
                        <span className="text-sky-400 font-bold">{pkg.peProfitSharePct}%</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => onSetStep(2)}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs font-mono cursor-pointer"
            >
              Proceed to Step 2: Inaugural Front Office &amp; 12-Coach Hiring Blitz &rarr;
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: INAUGURAL FRONT OFFICE & 12-COACH HIRING BLITZ */}
      {exp.currentStep === 2 && (
        <div className="space-y-4">
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                Step 2 • Inaugural Front Office &amp; 12-Coach Hiring Blitz
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Expansion franchises begin with 0 coaching &amp; medical staff. Hire your GM and all
                12 coaching/medical/scouting roles before entering the 160-Player Expansion Draft War
                Room.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={onHireAllInauguralStaffBlitz}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                Quick-Hire Full 12-Coach &amp; Medical Staff Blitz
              </button>
              <button
                onClick={() => onSetStep(3)}
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold text-xs font-mono cursor-pointer"
              >
                Proceed to Step 3: 160-Player Expansion Draft &rarr;
              </button>
            </div>
          </div>

          {/* General Manager Selection Bar */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div>
              <span className="text-amber-400 font-bold">INAUGURAL GENERAL MANAGER (GM): </span>
              <span className="text-white font-bold">{exp.gmName}</span> ({exp.gmRating} OVR · Architect of Expansion Board)
            </div>
            <div className="flex items-center gap-2">
              {[
                { name: 'Marcus Vance (Cap & Trade Architect)', rating: 88 },
                { name: 'Elena Rostova (Draft & Analytics Savant)', rating: 90 },
                { name: 'raymond Sterling (Old-School Trench Builder)', rating: 85 },
              ].map((gm) => (
                <button
                  key={gm.name}
                  onClick={() =>
                    onUpdateCustomIdentity({ gmName: gm.name, gmRating: gm.rating })
                  }
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    exp.gmName === gm.name
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-[#0b101b] border-[#1f2b3e] text-slate-400 hover:text-white'
                  }`}
                >
                  {gm.name} ({gm.rating} OVR)
                </button>
              ))}
            </div>
          </div>

          {/* 12 Coaching, Position Coach, Scout & Medical Roles */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.staff.map((member, idx) => {
              const isHired = Boolean(exp.hiredStaffRoles[member.id]);
              const candidates = [
                {
                  name: member.name,
                  rating: member.rating,
                  teachingRating: member.teachingRating,
                  schemeAdaptation: member.schemeAdaptation,
                  salary: member.salary,
                  tag: member.specialtyTag,
                },
                {
                  name: `Coach ${['Vance', 'Caldwell', 'Mercer', 'Thornton', 'Kovacs', 'Delgado', 'Bramwell', 'Hargrove', 'Sterling', 'Donovan', 'Keller', 'Ashford'][idx % 12]} Jr.`,
                  rating: clamp(member.rating + 4, 76, 94),
                  teachingRating: clamp(member.teachingRating + 5, 76, 95),
                  schemeAdaptation: clamp(member.schemeAdaptation + 3, 75, 94),
                  salary: round2(member.salary * 1.25),
                  tag: `Elite ${member.role} Tactician`,
                },
              ];

              return (
                <div
                  key={member.id}
                  className={`p-3.5 rounded-xl border transition ${
                    isHired
                      ? 'bg-[#111827] border-emerald-500/40'
                      : 'bg-[#111827]/70 border-amber-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-emerald-400 uppercase">
                      {member.role} ({member.unit})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        isHired
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {isHired ? `HIRED (${member.name}, ${member.rating} OVR)` : 'VACANT'}
                    </span>
                  </div>

                  <div className="space-y-1.5 mt-2.5">
                    {candidates.map((cand, cIdx) => (
                      <div
                        key={cIdx}
                        className="p-2 rounded bg-[#0b101b] border border-[#1f2b3e] flex items-center justify-between gap-2 text-xs font-mono"
                      >
                        <div className="truncate">
                          <div className="text-white font-bold truncate">{cand.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {cand.rating} OVR · Teach {cand.teachingRating} · {fmtM2(cand.salary)}/yr
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            onHireExpansionStaffRole(member.id, {
                              name: cand.name,
                              rating: cand.rating,
                              teachingRating: cand.teachingRating,
                              schemeAdaptation: cand.schemeAdaptation,
                              salary: cand.salary,
                              specialtyTag: cand.tag,
                            })
                          }
                          className={`px-2.5 py-1 rounded font-bold text-[11px] shrink-0 cursor-pointer ${
                            isHired && member.name === cand.name
                              ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-[#060911]'
                          }`}
                        >
                          {isHired && member.name === cand.name ? 'Active' : 'Hire'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3: AUTHENTIC NFU EXPANSION DRAFT WAR ROOM (160-PLAYER EXPOSED POOL) */}
      {exp.currentStep === 3 && (
        <div className="space-y-4">
          {/* Live Expansion Draft CBA Compliance Bar */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                  Step 3 • 160-Player Expansion Draft War Room (5 Exposed Per Team · Pull-Back &amp; Max-2 Rule)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  CBA Rule: Select <strong className="text-white">19 to 35 players</strong> AND absorb at least{' '}
                  <strong className="text-emerald-400">38% of the League Salary Cap (${requiredMinCapFloorM.toFixed(1)}M)</strong>.
                  You absorb both Base Salary AND 100% of remaining Prorated Signing Bonus acceleration!
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={onAutoCompleteExpansionDraft}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Auto-Complete Draft to Hit 19+ Players &amp; 38% Cap Floor
                </button>
                <button
                  onClick={() => onSetStep(4)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  Step 4: #1 Pick Coin Toss &amp; Launch &rarr;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-[#1f2b3e] font-mono text-xs">
              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                <div className="flex justify-between text-slate-400">
                  <span>PLAYERS DRAFTED (19–35 REQ)</span>
                  <span className={meetsPlayerCount ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                    {draftedEntries.length} / 35 (Min 19)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full ${meetsPlayerCount ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, (draftedEntries.length / 19) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3">
                <div className="flex justify-between text-slate-400">
                  <span>38% SALARY CAP FLOOR ABSORBED</span>
                  <span className={meetsCapFloor ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                    ${totalAbsorbedCapM.toFixed(1)}M / ${requiredMinCapFloorM.toFixed(1)}M ({capFloorPct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full ${meetsCapFloor ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={{ width: `${capFloorPct}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-lg p-3 flex flex-col justify-between">
                <div className="flex justify-between text-slate-400">
                  <span>PULL-BACKS &amp; MAX-2 LOCKS</span>
                  <span className="text-sky-400 font-bold">
                    {exp.exposedPool.filter((e) => e.pulledBackByTeam).length} Pulled Back
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Teams at 2/2 Max Limit:{' '}
                  <strong className="text-white">
                    {Object.values(exp.teamDraftedCounts).filter((c) => c >= 2).length} of 32 Teams
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Backroom Cap-Dump Side-Deal Bribes (4 AI GM Inducement Offers) */}
          <div className="bg-[#111827] border border-amber-500/40 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Backroom Cap-Dump Side-Deal Bribes • 4th/5th-Round Draft Pick Inducements
                </div>
                <p className="text-xs text-slate-400">
                  Cap-strapped AI contenders will send you a free 4th or 5th-Round Draft Pick if you agree
                  to draft their high-OVR veteran contract and clear their accelerated signing bonus dead cap!
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-300 font-mono text-xs font-bold">
                {exp.sideDealOffers.filter((o) => o.accepted).length} / {exp.sideDealOffers.length} Side-Deals Claimed
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {exp.sideDealOffers.map((offer) => (
                <div
                  key={offer.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                    offer.accepted
                      ? 'bg-emerald-950/30 border-emerald-500/50'
                      : 'bg-[#0b101b] border-[#1f2b3e]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-white">
                        {offer.originTeamName} ({offer.originTeamAbbr}) GM Offer
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[11px] font-bold">
                        +{offer.inducementPickYear} Round {offer.inducementPickRound} Pick Bribe
                      </span>
                    </div>
                    <div className="text-sm font-bold text-emerald-300 mt-1">
                      {offer.exposedPlayerPos} {offer.exposedPlayerName} ({offer.exposedPlayerOvr} OVR · Age{' '}
                      {offer.exposedPlayerAge}) — ${offer.totalCapHitAbsorbedM.toFixed(1)}M Expansion Cap Hit
                    </div>
                    <p className="text-[11px] text-slate-400 italic mt-1 leading-relaxed">
                      {offer.gmQuote}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#1f2b3e] flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-400">
                      Clears ${offer.bonusDeadCapClearedForOriginM.toFixed(1)}M Dead Cap for {offer.originTeamAbbr}
                    </span>
                    <button
                      onClick={() => onAcceptSideDealBribe(offer.id)}
                      disabled={offer.accepted}
                      className={`px-3 py-1.5 rounded-lg font-mono font-bold text-xs transition ${
                        offer.accepted
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#060911] cursor-pointer'
                      }`}
                    >
                      {offer.accepted
                        ? `Claimed (+Rd ${offer.inducementPickRound} Pick & Drafted)`
                        : `Accept Bribe & Draft (+Rd ${offer.inducementPickRound} Pick)`}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 160-Player Exposed Pool Filter Bar & Table */}
          <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'].map((pos) => (
                  <button
                    key={pos}
                    onClick={() => setPosFilter(pos)}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      posFilter === pos
                        ? 'bg-emerald-500 text-[#060911] border-emerald-400 font-bold'
                        : 'bg-[#0b101b] text-slate-300 border-[#1f2b3e]'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded bg-[#0b101b] border border-[#1f2b3e] text-white"
                >
                  <option value="ALL">All 32 Existing Franchises (160 Exposed)</option>
                  {state.owners.slice(0, 32).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.abbr} — {o.city} {o.name} ({exp.teamDraftedCounts[o.id] || 0}/2 Drafted)
                    </option>
                  ))}
                </select>

                <label className="flex items-center gap-1.5 text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyCapDumps}
                    onChange={(e) => setOnlyCapDumps(e.target.checked)}
                  />
                  <span>82–89 OVR Cap-Dump Stars Only</span>
                </label>

                <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideUnavailable}
                    onChange={(e) => setHideUnavailable(e.target.checked)}
                  />
                  <span>Hide Pulled-Back / Locked</span>
                </label>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-[#1f2b3e] rounded-lg">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead className="bg-[#0b101b] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2.5">Origin Team</th>
                    <th className="p-2.5">Exposed Player</th>
                    <th className="p-2.5">Pos</th>
                    <th className="p-2.5">Age / Accr</th>
                    <th className="p-2.5">OVR / POT</th>
                    <th className="p-2.5">Base Salary</th>
                    <th className="p-2.5">100% Bonus Accel</th>
                    <th className="p-2.5">Total Cap Hit</th>
                    <th className="p-2.5">Status / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e]">
                  {filteredPool.map((entry) => {
                    const teamCount = exp.teamDraftedCounts[entry.originTeamId] || 0;
                    const isTeamMaxed = teamCount >= 2 && !entry.draftedByUser;
                    return (
                      <tr
                        key={entry.id}
                        className={
                          entry.draftedByUser
                            ? 'bg-emerald-950/35'
                            : entry.pulledBackByTeam || isTeamMaxed
                            ? 'bg-[#0b101b]/40 opacity-50'
                            : entry.isCapDumpVeteran
                            ? 'bg-amber-950/15 hover:bg-[#161f30]'
                            : 'hover:bg-[#161f30]'
                        }
                      >
                        <td className="p-2.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                              style={{ backgroundColor: entry.originTeamColor }}
                            >
                              {entry.originTeamAbbr}
                            </span>
                            <span className="text-slate-400 text-[11px]">({teamCount}/2)</span>
                          </div>
                        </td>
                        <td className="p-2.5">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{entry.player.name}</span>
                            {entry.isCapDumpVeteran && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                                CAP-DUMP VET
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {entry.player.personalityArchetype}
                          </div>
                        </td>
                        <td className="p-2.5 font-bold text-sky-300">{entry.player.pos}</td>
                        <td className="p-2.5 text-slate-300">
                          {entry.player.age}y · {entry.player.accruedSeasons} Seasons
                        </td>
                        <td className="p-2.5">
                          <span className="font-bold text-white">{entry.player.ovr}</span>
                          <span className="text-slate-400"> / {entry.player.pot}</span>
                        </td>
                        <td className="p-2.5 text-slate-300">
                          ${entry.absorbedBaseSalaryM.toFixed(2)}M
                        </td>
                        <td className="p-2.5 text-amber-300">
                          +${entry.absorbedBonusAccelerationM.toFixed(2)}M ({entry.player.yearsLeft}yr)
                        </td>
                        <td className="p-2.5 font-bold text-emerald-400">
                          ${entry.totalExpansionCapHitM.toFixed(2)}M
                        </td>
                        <td className="p-2.5">
                          {entry.draftedByUser ? (
                            <button
                              onClick={() => onDraftExposedPlayer(entry.id)}
                              className="px-2.5 py-1 rounded bg-emerald-600/30 hover:bg-rose-600/40 border border-emerald-500/50 text-emerald-300 font-bold text-[11px] cursor-pointer"
                            >
                              Drafted (Click to Undo)
                            </button>
                          ) : entry.pulledBackByTeam ? (
                            <span className="px-2 py-1 rounded bg-rose-950/60 border border-rose-500/30 text-rose-300 text-[10px]">
                              Pulled Back by {entry.originTeamAbbr}
                            </span>
                          ) : isTeamMaxed ? (
                            <span className="px-2 py-1 rounded bg-slate-800 text-slate-400 text-[10px]">
                              Max 2/2 Selected from {entry.originTeamAbbr}
                            </span>
                          ) : (
                            <button
                              onClick={() => onDraftExposedPlayer(entry.id)}
                              disabled={draftedEntries.length >= 35}
                              className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold text-[11px] cursor-pointer"
                            >
                              Draft Player
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: INAUGURAL ROOKIE DRAFT COIN TOSS & LAUNCH 34-TEAM SEASON */}
      {exp.currentStep === 4 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Interactive Coin Toss vs Sister Expansion Team #34 */}
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-400 uppercase">
                  <Coins className="w-4 h-4" />
                  <span>Step 4A • Inaugural Rookie Draft Coin Toss (Team #33 vs. Team #34)</span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">
                  {exp.customCity} {exp.customName} vs. {exp.sisterTeamCity} {exp.sisterTeamName}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Per NFU Expansion Rules, the Commissioner conducts a live Coin Toss between the two
                  expansion franchises:
                  <br />• <strong className="text-emerald-300">Coin Toss Winner</strong> receives the{' '}
                  <strong>#1 Overall Pick in Round 1</strong> of the 7-Round Amateur Draft (and Pick #2 in
                  Rounds 2–7).
                  <br />• <strong className="text-sky-300">Coin Toss Loser</strong> receives{' '}
                  <strong>Pick #2 Overall in Round 1</strong>, plus the earlier slot (#1 in Rounds 2–7).
                </p>

                {exp.coinTossResult && (
                  <div
                    className={`mt-4 p-3.5 rounded-xl border font-mono text-xs ${
                      exp.coinTossWon
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                        : 'bg-sky-950/60 border-sky-500 text-sky-200'
                    }`}
                  >
                    <div className="font-bold text-sm">
                      COIN LANDED ON {exp.coinTossResult}! (You Called {exp.coinTossCall})
                    </div>
                    <div className="mt-1">
                      {exp.coinTossWon
                        ? `VICTORY! The ${exp.customCity} ${exp.customName} have won the #1 Overall Pick in Round 1 of the Amateur Draft!`
                        : `The ${exp.sisterTeamCity} ${exp.sisterTeamName} won Round 1 Pick #1. You hold Round 1 Pick #2 + the top pick in Rounds 2 through 7!`}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <button
                  onClick={() => onRunRookieDraftCoinToss('HEADS')}
                  className="py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  Call HEADS (#1 Pick Toss)
                </button>
                <button
                  onClick={() => onRunRookieDraftCoinToss('TAILS')}
                  className="py-2.5 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  Call TAILS (#1 Pick Toss)
                </button>
              </div>
            </div>

            {/* Final Expansion Launch Readiness Checklist */}
            <div className="bg-[#111827] border border-[#1f2b3e] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                  Step 4B • Expansion Franchise Launch Verification
                </div>
                <h3 className="text-lg font-bold text-white mt-1">
                  Inaugural 34-Team Season Readiness Audit
                </h3>

                <div className="space-y-2 mt-3 font-mono text-xs">
                  <div className="flex items-center justify-between p-2 rounded bg-[#0b101b] border border-[#1f2b3e]">
                    <span className="text-slate-400">1. $5.5B Entry Fee Financing</span>
                    <span className="text-emerald-400 font-bold">
                      {activePkg.id} (${activePkg.startingLiquidCashM}M Cash)
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-[#0b101b] border border-[#1f2b3e]">
                    <span className="text-slate-400">2. Inaugural 12-Coach Staff</span>
                    <span className={all12StaffHired ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                      {Object.values(exp.hiredStaffRoles).filter(Boolean).length}/12 Hired (Auto-fills on Launch)
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-[#0b101b] border border-[#1f2b3e]">
                    <span className="text-slate-400">3. Expansion Draft Count (19–35 Req)</span>
                    <span className={meetsPlayerCount ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {draftedEntries.length} Players Selected
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-[#0b101b] border border-[#1f2b3e]">
                    <span className="text-slate-400">4. 38% Salary Cap Floor (${requiredMinCapFloorM.toFixed(1)}M)</span>
                    <span className={meetsCapFloor ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      ${totalAbsorbedCapM.toFixed(1)}M Absorbed ({capFloorPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-[#0b101b] border border-[#1f2b3e]">
                    <span className="text-slate-400">5. Rookie Draft Coin Toss</span>
                    <span className="text-amber-300 font-bold">
                      {exp.coinTossResult
                        ? exp.coinTossWon
                          ? '#1 Overall Pick Won'
                          : '#2 Overall Pick (+#1 in Rds 2-7)'
                        : 'Auto-Toss on Launch'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {(!meetsPlayerCount || !meetsCapFloor) && (
                  <button
                    onClick={onAutoCompleteExpansionDraft}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-mono font-bold text-xs cursor-pointer"
                  >
                    Auto-Fill Remaining Expansion Picks to Satisfy 19+ Players &amp; 38% Cap Floor
                  </button>
                )}
                <button
                  onClick={onFinalizeExpansionAndLaunchSeason}
                  disabled={!meetsPlayerCount || !meetsCapFloor}
                  className={`w-full py-3 px-4 rounded-lg font-mono font-bold text-xs flex items-center justify-center gap-2 transition ${
                    meetsPlayerCount && meetsCapFloor
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-[#060911] shadow-lg shadow-emerald-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Finalize Expansion Draft &amp; Launch Inaugural 34-Team Season
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MODULE 2: IN-GAME COMMISSIONER SANDBOX & CUSTOM LEAGUE / ROSTER / DRAFT EDITOR
// ============================================================================

interface CommissionerSandboxAndEditorPanelProps {
  state: LeagueState;
  onUpdateOwnerFranchise: (teamId: string, patch: Partial<FranchiseOwner>) => void;
  onUpdateUserStadiumAndCash: (
    stadiumPatch: Partial<LeagueState['stadium']>,
    newLiquidCash?: number
  ) => void;
  onUpdatePlayerAnywhere: (scopeTeamId: string, playerId: string, patch: Partial<Player>) => void;
  onCreateCustomPlayer: (targetTeamId: string, newPlayer: Player) => void;
  onTransferPlayerToTeam: (fromScopeId: string, playerId: string, toTargetId: string) => void;
  onUpdateStaffMember: (staffId: string, patch: Partial<StaffMember>) => void;
  onUpdateDraftProspect: (prospectId: string, patch: Partial<DraftProspect>) => void;
  onAddCustomDraftProspect: () => void;
  onExportDraftClassJson: () => void;
  onImportDraftClassJson: (file: File) => void;
  onUpdateCbaRules: (
    salaryCap: number,
    salaryFloor: number,
    rulesPatch: Partial<LeagueState['rules']>
  ) => void;
  onGodModeAction: (
    action:
      | 'HEAL_ALL_INJURIES'
      | 'INJECT_100M_CASH'
      | 'CLEAR_DEAD_CAP'
      | 'MAX_RELATIONSHIPS'
  ) => void;
  onSwitchControlledFranchise: (newUserTeamId: string) => void;
  onOpenExpansionModeWizard: () => void;
  onOpenRpgModal?: (target: RpgNpcTarget) => void;
}

export const CommissionerSandboxAndEditorPanel: React.FC<
  CommissionerSandboxAndEditorPanelProps
> = ({
  state,
  onUpdateOwnerFranchise,
  onUpdateUserStadiumAndCash,
  onUpdatePlayerAnywhere,
  onCreateCustomPlayer,
  onTransferPlayerToTeam,
  onUpdateStaffMember,
  onUpdateDraftProspect,
  onAddCustomDraftProspect,
  onExportDraftClassJson,
  onImportDraftClassJson,
  onUpdateCbaRules,
  onGodModeAction,
  onSwitchControlledFranchise,
  onOpenExpansionModeWizard,
  onOpenRpgModal,
}) => {
  const [subTab, setSubTab] = useState<'franchises' | 'players' | 'staff_draft' | 'cba_godmode'>(
    'franchises'
  );

  // Sub-Tab A state
  const [selectedFranchiseId, setSelectedFranchiseId] = useState<string>(state.userTeamId);

  // Sub-Tab B state
  const [playerScopeId, setPlayerScopeId] = useState<string>('USER');
  const [playerPosFilter, setPlayerPosFilter] = useState<string>('ALL');
  const [playerSearch, setPlayerSearch] = useState<string>('');
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(
    state.roster[0]?.id || null
  );
  const [transferTargetId, setTransferTargetId] = useState<string>('FREE_AGENCY');

  // Sub-Tab C state
  const [draftSearch, setDraftSearch] = useState<string>('');
  const [draftRoundFilter, setDraftRoundFilter] = useState<number | 'ALL'>('ALL');
  const draftFileInputRef = useRef<HTMLInputElement | null>(null);

  // Sub-Tab D state
  const [switchTeamTargetId, setSwitchTeamTargetId] = useState<string>(state.userTeamId);

  const selectedOwner =
    state.owners.find((o) => o.id === selectedFranchiseId) || state.owners[0];
  const isSelectedUserTeam = selectedOwner.id === state.userTeamId;

  // Players list for Sub-Tab B based on scope
  const scopedPlayers: Player[] = useMemo(() => {
    if (playerScopeId === 'USER') return state.roster;
    if (playerScopeId === 'FREE_AGENCY') {
      return state.waiverWire.map((w) => w.player);
    }
    const rival = state.owners.find((o) => o.id === playerScopeId);
    return rival?.rivalRoster || [];
  }, [playerScopeId, state.roster, state.waiverWire, state.owners]);

  const filteredScopedPlayers = useMemo(() => {
    return scopedPlayers.filter((p) => {
      if (playerPosFilter !== 'ALL' && p.pos !== playerPosFilter) return false;
      if (
        playerSearch.trim() &&
        !p.name.toLowerCase().includes(playerSearch.toLowerCase()) &&
        !p.pos.toLowerCase().includes(playerSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [scopedPlayers, playerPosFilter, playerSearch]);

  const activeEditPlayer = useMemo(
    () =>
      scopedPlayers.find((p) => p.id === editingPlayerId) ||
      filteredScopedPlayers[0] ||
      null,
    [scopedPlayers, filteredScopedPlayers, editingPlayerId]
  );

  const filteredDraftClass = useMemo(() => {
    return (state.customDraftClass || []).filter((d) => {
      if (draftRoundFilter !== 'ALL' && d.projectedRound !== draftRoundFilter) return false;
      if (
        draftSearch.trim() &&
        !d.name.toLowerCase().includes(draftSearch.toLowerCase()) &&
        !d.college.toLowerCase().includes(draftSearch.toLowerCase()) &&
        !d.pos.toLowerCase().includes(draftSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.customDraftClass, draftRoundFilter, draftSearch]);

  const handleCreateNewCustomPlayerClick = () => {
    const newId = `commish_custom_${Date.now()}`;
    const newP: Player = {
      id: newId,
      name: 'Apex Custom Star',
      pos: 'QB',
      unit: 'OFF',
      age: 23,
      accruedSeasons: 2,
      ovr: 90,
      pot: 96,
      footballIq: 92,
      durability: 92,
      morale: 95,
      fatigue: 0,
      schemeFit: 94,
      xp: 50,
      pitchCount: false,
      leadership: 90,
      egoVolatility: 35,
      personalityArchetype: 'Ring-First Field General',
      captainSlot: null,
      captainStars: 3,
      suspendedGames: 0,
      suspensionReason: null,
      injuryWeeks: 0,
      injuryType: null,
      baseSalary: 8.5,
      signingBonusProrated: 2.5,
      guaranteedRemaining: 12.0,
      yearsLeft: 4,
      ltbeIncentiveM: 1.0,
      nltbeIncentiveM: 1.5,
      incentiveMetric: '4,500+ Pass Yards / Playoff Berth',
    };
    const targetScope = playerScopeId === 'USER' ? state.userTeamId : playerScopeId;
    onCreateCustomPlayer(targetScope, newP);
    setEditingPlayerId(newId);
  };

  const floorPct = Math.round((state.salaryFloor / Math.max(1, state.salaryCap)) * 100);

  return (
    <div className="space-y-5">
      {/* Top Commissioner Header Bar */}
      <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-400 uppercase">
            <Sliders className="w-3.5 h-3.5" />
            <span>IN-GAME COMMISSIONER SANDBOX &amp; CUSTOM LEAGUE / ROSTER / DRAFT EDITOR</span>
          </div>
          <h2 className="text-xl font-bold text-white mt-0.5">
            {state.owners.length}-Team League Sandbox • Live Roster, Draft Class &amp; CBA Rulebook
            Editor
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenRpgModal && (
            <button
              type="button"
              data-testid="clickable-person-name"
              onClick={() =>
                onOpenRpgModal({
                  entityType: 'COMMISSIONER',
                  entityId: 'COMMISSIONER',
                })
              }
              className="px-3.5 py-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-200 hover:text-[#060911] border border-sky-400/50 font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
            >
              <Shield className="w-4 h-4" />
              🏛️ Lobby Commissioner Arthur Vance
            </button>
          )}
          <button
            onClick={onOpenExpansionModeWizard}
            className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {state.expansionMode?.active
              ? 'Hide 33rd & 34th Expansion Draft War Room'
              : 'Launch 33rd & 34th Franchise Expansion Draft War Room'}
          </button>
        </div>
      </div>

      {/* 4 Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'franchises' as const,
            label: `Sub-Tab A: Franchise & ${state.owners.length}-Owner Editor`,
            icon: <Building2 className="w-3.5 h-3.5" />,
          },
          {
            id: 'players' as const,
            label: 'Sub-Tab B: Player, Contract & Medical Editor (+Create-A-Player)',
            icon: <Users className="w-3.5 h-3.5" />,
          },
          {
            id: 'staff_draft' as const,
            label: 'Sub-Tab C: Coaching Staff & 250-Player Custom Draft Class',
            icon: <Award className="w-3.5 h-3.5" />,
          },
          {
            id: 'cba_godmode' as const,
            label: 'Sub-Tab D: CBA Rulebook & God-Mode Toggles',
            icon: <Zap className="w-3.5 h-3.5" />,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-2.5 rounded-lg font-mono text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
              subTab === tab.id
                ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                : 'bg-[#0b101b] text-slate-300 border-[#1f2b3e] hover:border-slate-500'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* SUB-TAB A: FRANCHISE & 32/34 OWNER EDITOR */}
      {subTab === 'franchises' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column: All 32/34 Franchises Selector Grid */}
          <div
            data-testid="franchise-editor-team-list"
            className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 max-h-[620px] overflow-y-auto"
          >
            <div className="text-xs font-mono font-bold text-slate-400 uppercase mb-3">
              Select Franchise to Edit ({state.owners.length} Teams)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {state.owners.map((o) => {
                const active = o.id === selectedOwner.id;
                return (
                  <button
                    key={o.id}
                    data-testid={`franchise-editor-team-btn-${o.abbr}`}
                    onClick={() => setSelectedFranchiseId(o.id)}
                    className={`p-2 rounded-lg border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamCrestSVG team={o} size={32} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {o.city} {o.name}{' '}
                          {o.id === state.userTeamId && (
                            <span className="text-emerald-400 font-mono text-[10px]">(USER)</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 leading-snug">
                          {o.div} · {o.market} · {o.ownerName}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300 shrink-0">
                      {o.wins}-{o.losses}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 2 Columns: Live Franchise, Stadium & Owner Spreadsheet Editor */}
          <div className="lg:col-span-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5 space-y-5">
            <div
              data-testid="franchise-editor-dossier-header"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3.5"
            >
              <div className="flex items-center gap-3">
                <TeamCrestSVG team={selectedOwner} size={46} className="w-11 h-11 shrink-0" />
                <div>
                  <div className="text-xs font-mono text-emerald-400">
                    FRANCHISE &amp; OWNER DOSSIER EDITOR
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    {selectedOwner.city} {selectedOwner.name} ({selectedOwner.div})
                  </h3>
                </div>
              </div>

              {!isSelectedUserTeam && (
                <button
                  onClick={() => onSwitchControlledFranchise(selectedOwner.id)}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060911] font-mono font-bold text-xs cursor-pointer"
                >
                  Take Over &amp; Control {selectedOwner.abbr} Mid-Career
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 font-mono text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Franchise City</label>
                <input
                  type="text"
                  value={selectedOwner.city}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, { city: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Team Name</label>
                <input
                  type="text"
                  value={selectedOwner.name}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, { name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Abbr &amp; Primary Hex Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={3}
                    value={selectedOwner.abbr}
                    onChange={(e) =>
                      onUpdateOwnerFranchise(selectedOwner.id, {
                        abbr: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-20 px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white uppercase"
                  />
                  <input
                    type="color"
                    value={selectedOwner.color}
                    onChange={(e) =>
                      onUpdateOwnerFranchise(selectedOwner.id, { color: e.target.value })
                    }
                    className="h-9 w-16 rounded bg-[#111827] border border-[#1f2b3e] cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Market Size</label>
                <select
                  value={selectedOwner.market}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, {
                      market: e.target.value as MarketSize,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                >
                  <option value="Small">Small Market</option>
                  <option value="Medium">Medium Market</option>
                  <option value="Large">Large Market</option>
                  <option value="Mega">Mega Market</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Stadium Name</label>
                <input
                  type="text"
                  value={
                    isSelectedUserTeam
                      ? state.stadium.name
                      : selectedOwner.stadiumName || `${selectedOwner.city} Field`
                  }
                  onChange={(e) => {
                    if (isSelectedUserTeam) {
                      onUpdateUserStadiumAndCash({ name: e.target.value });
                    }
                    onUpdateOwnerFranchise(selectedOwner.id, { stadiumName: e.target.value });
                  }}
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Stadium Roof Type</label>
                <select
                  value={
                    isSelectedUserTeam
                      ? state.stadium.roofType || 'Open-Air'
                      : selectedOwner.roofType || 'Open-Air'
                  }
                  onChange={(e) => {
                    const rt = e.target.value as
                      | 'Open-Air'
                      | 'Fixed Dome'
                      | 'Retractable Roof';
                    if (isSelectedUserTeam) {
                      onUpdateUserStadiumAndCash({ roofType: rt });
                    }
                    onUpdateOwnerFranchise(selectedOwner.id, { roofType: rt });
                  }}
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                >
                  <option value="Open-Air">Open-Air</option>
                  <option value="Fixed Dome">Fixed Dome</option>
                  <option value="Retractable Roof">Retractable Roof</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Total Stadium Capacity</label>
                <input
                  type="number"
                  step={1000}
                  value={
                    isSelectedUserTeam
                      ? state.stadium.lowerCap + state.stadium.clubCap + state.stadium.suiteCap
                      : selectedOwner.stadiumCapacity || 68000
                  }
                  onChange={(e) => {
                    const total = clamp(Number(e.target.value) || 65000, 40000, 105000);
                    if (isSelectedUserTeam) {
                      onUpdateUserStadiumAndCash({
                        lowerCap: Math.round(total * 0.74),
                        clubCap: Math.round(total * 0.18),
                        suiteCap: Math.round(total * 0.08),
                      });
                    }
                    onUpdateOwnerFranchise(selectedOwner.id, { stadiumCapacity: total });
                  }}
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Liquid Cash ($M)</label>
                <input
                  type="number"
                  step={5}
                  value={
                    isSelectedUserTeam
                      ? round1(state.liquidCash)
                      : selectedOwner.teamLiquidCashM ?? 85
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    if (isSelectedUserTeam) {
                      onUpdateUserStadiumAndCash({}, val);
                    }
                    onUpdateOwnerFranchise(selectedOwner.id, { teamLiquidCashM: val });
                  }}
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-emerald-400 font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Available Cap Space ($M)</label>
                <input
                  type="number"
                  step={2}
                  value={selectedOwner.capSpaceM}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, {
                      capSpaceM: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>

              {/* Owner Attributes */}
              <div>
                <label className="text-slate-400 block mb-1">Managing Owner Name</label>
                <input
                  type="text"
                  value={selectedOwner.ownerName}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, { ownerName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Owner Archetype</label>
                <select
                  value={selectedOwner.archetype}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, {
                      archetype: e.target.value as OwnerArchetype,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                >
                  {ARCHETYPES.map((arch) => (
                    <option key={arch} value={arch}>
                      {arch}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Owner Net Worth ($B)</label>
                <input
                  type="number"
                  step={0.5}
                  value={selectedOwner.netWorthB}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, {
                      netWorthB: Number(e.target.value) || 4.0,
                    })
                  }
                  className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-amber-300 font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">
                  Boardroom Relationship Score ({selectedOwner.relationship}) [-100 to +100]
                </label>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={selectedOwner.relationship}
                  onChange={(e) =>
                    onUpdateOwnerFranchise(selectedOwner.id, {
                      relationship: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <label className="flex items-center gap-2 text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedOwner.allied}
                    onChange={(e) =>
                      onUpdateOwnerFranchise(selectedOwner.id, { allied: e.target.checked })
                    }
                  />
                  <span>Voting Alliance Pact</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB B: PLAYER, CONTRACT & MEDICAL EDITOR (+ CREATE-A-PLAYER) */}
      {subTab === 'players' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column: Roster Scope, Search & Player List */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4 flex flex-col max-h-[680px]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase">
                League-Wide Player Database
              </span>
              <button
                onClick={handleCreateNewCustomPlayerClick}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                + Create Custom Player
              </button>
            </div>

            <div className="space-y-2 mb-3 font-mono text-xs">
              <select
                value={playerScopeId}
                onChange={(e) => {
                  setPlayerScopeId(e.target.value);
                  setEditingPlayerId(null);
                }}
                className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
              >
                <option value="USER">
                  User Active 53-Man Roster ({state.roster.length} Players)
                </option>
                <option value="FREE_AGENCY">
                  Waiver Wire / Free Agents ({state.waiverWire.length} Players)
                </option>
                {state.owners
                  .filter((o) => o.id !== state.userTeamId)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.abbr} — {o.city} {o.name} ({o.rivalRoster?.length || 0} Starters/Core)
                    </option>
                  ))}
              </select>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search player name..."
                  value={playerSearch}
                  onChange={(e) => setPlayerSearch(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                />
                <select
                  value={playerPosFilter}
                  onChange={(e) => setPlayerPosFilter(e.target.value)}
                  className="px-2 py-1.5 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                >
                  {['ALL', 'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'].map(
                    (pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredScopedPlayers.map((p) => {
                const selected = activeEditPlayer?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setEditingPlayerId(p.id)}
                    className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between transition cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : 'bg-[#111827] border-[#1f2b3e] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        <span className="text-sky-400 font-mono mr-1.5">{p.pos}</span>
                        {p.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Age {p.age} · {p.personalityArchetype} · Cap {fmtM2(calcPlayerCapHit(p))}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-bold text-emerald-400">{p.ovr} OVR</div>
                      <div className="text-[10px] text-slate-400">{p.pot} POT</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 2 Columns: Full Player Attribute, Personality, Medical & Contract Editor */}
          <div className="lg:col-span-2 bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5">
            {activeEditPlayer ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f2b3e] pb-3.5">
                  <div>
                    <div className="text-xs font-mono text-emerald-400">
                      COMMISSIONER PLAYER, CONTRACT &amp; MEDICAL INSPECTOR
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {activeEditPlayer.pos} {activeEditPlayer.name} ({activeEditPlayer.ovr} OVR /{' '}
                      {activeEditPlayer.pot} POT)
                    </h3>
                  </div>

                  {/* 1-Click Transfer Player to Any Team or Free Agency */}
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <select
                      value={transferTargetId}
                      onChange={(e) => setTransferTargetId(e.target.value)}
                      className="px-2.5 py-1.5 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    >
                      <option value="USER">Transfer to: User Roster ({state.userTeamId})</option>
                      <option value="FREE_AGENCY">Transfer to: Waiver Wire / Free Agency</option>
                      {state.owners
                        .filter((o) => o.id !== state.userTeamId)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            Transfer to: {o.abbr} ({o.city} {o.name})
                          </option>
                        ))}
                    </select>
                    <button
                      onClick={() =>
                        onTransferPlayerToTeam(playerScopeId, activeEditPlayer.id, transferTargetId)
                      }
                      className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      Transfer Player
                    </button>
                  </div>
                </div>

                {/* Core Attributes & Ratings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
                  <div className="sm:col-span-2">
                    <label className="text-slate-400 block mb-1">Player Full Name</label>
                    <input
                      type="text"
                      value={activeEditPlayer.name}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          name: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Position</label>
                    <select
                      value={activeEditPlayer.pos}
                      onChange={(e) => {
                        const pos = e.target.value as Player['pos'];
                        const unit: Player['unit'] = ['QB', 'RB', 'WR', 'TE', 'OL'].includes(pos)
                          ? 'OFF'
                          : ['K', 'P'].includes(pos)
                          ? 'ST'
                          : 'DEF';
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, { pos, unit });
                      }}
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    >
                      {['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Age (20–42)</label>
                    <input
                      type="number"
                      min={20}
                      max={42}
                      value={activeEditPlayer.age}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          age: clamp(Number(e.target.value) || 24, 20, 42),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Base OVR (40–99)</label>
                    <input
                      type="number"
                      min={40}
                      max={99}
                      value={activeEditPlayer.ovr}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          ovr: clamp(Number(e.target.value) || 75, 40, 99),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-emerald-400 font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Potential POT (40–99)</label>
                    <input
                      type="number"
                      min={40}
                      max={99}
                      value={activeEditPlayer.pot}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          pot: clamp(Number(e.target.value) || 80, 40, 99),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-sky-400 font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Football IQ (40–99)</label>
                    <input
                      type="number"
                      min={40}
                      max={99}
                      value={activeEditPlayer.footballIq ?? 80}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          footballIq: clamp(Number(e.target.value) || 80, 40, 99),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Leadership (1–100)</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={activeEditPlayer.leadership}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          leadership: clamp(Number(e.target.value) || 70, 1, 100),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Ego / Volatility (1–100)</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={activeEditPlayer.egoVolatility}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          egoVolatility: clamp(Number(e.target.value) || 50, 1, 100),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-amber-300"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-slate-400 block mb-1">
                      Personality Archetype Badge
                    </label>
                    <select
                      value={activeEditPlayer.personalityArchetype}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          personalityArchetype: e.target.value as PlayerPersonalityArchetype,
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    >
                      {PLAYER_ARCHETYPES.map((arch) => (
                        <option key={arch} value={arch}>
                          {arch}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Medical / Injury Weeks</label>
                    <input
                      type="number"
                      min={0}
                      max={18}
                      value={activeEditPlayer.injuryWeeks}
                      onChange={(e) => {
                        const wks = clamp(Number(e.target.value) || 0, 0, 18);
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          injuryWeeks: wks,
                          injuryType: wks > 0 ? activeEditPlayer.injuryType || 'Hamstring Strain' : null,
                        });
                      }}
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-rose-400 font-bold"
                    />
                  </div>

                  {/* Contract & CBA Incentives Section */}
                  <div>
                    <label className="text-slate-400 block mb-1">Base Salary ($M/yr)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={activeEditPlayer.baseSalary}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          baseSalary: Math.max(0.8, Number(e.target.value) || 1.2),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-emerald-400 font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Signing Bonus Prorated ($M)</label>
                    <input
                      type="number"
                      step={0.5}
                      value={activeEditPlayer.signingBonusProrated}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          signingBonusProrated: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Contract Years Left (1–6)</label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={activeEditPlayer.yearsLeft}
                      onChange={(e) =>
                        onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                          yearsLeft: clamp(Number(e.target.value) || 1, 1, 6),
                        })
                      }
                      className="w-full px-3 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">LTBE / NLTBE Incentives ($M)</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step={0.25}
                        placeholder="LTBE"
                        value={activeEditPlayer.ltbeIncentiveM ?? 0}
                        onChange={(e) =>
                          onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                            ltbeIncentiveM: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-1/2 px-2 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-amber-300"
                        title="LTBE Incentive ($M)"
                      />
                      <input
                        type="number"
                        step={0.25}
                        placeholder="NLTBE"
                        value={activeEditPlayer.nltbeIncentiveM ?? 0}
                        onChange={(e) =>
                          onUpdatePlayerAnywhere(playerScopeId, activeEditPlayer.id, {
                            nltbeIncentiveM: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-1/2 px-2 py-2 rounded bg-[#111827] border border-[#1f2b3e] text-sky-300"
                        title="NLTBE Incentive ($M)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center font-mono text-xs text-slate-500">
                Select a player from the left panel or click &ldquo;+ Create Custom Player&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB C: COACHING STAFF & 250-PLAYER CUSTOM DRAFT CLASS EDITOR */}
      {subTab === 'staff_draft' && (
        <div className="space-y-5">
          {/* Top Section: 12-Man Coaching, Scouting & Medical Staff Editor */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4">
            <div className="text-xs font-mono font-bold text-emerald-400 uppercase mb-3">
              12-Coach Tree, Head Scout &amp; Chief Medical Officer Live Editor
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead className="bg-[#111827] text-slate-400 border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2">Role</th>
                    <th className="p-2">Coach Name</th>
                    <th className="p-2">OVR (40-99)</th>
                    <th className="p-2">Teach (40-99)</th>
                    <th className="p-2">Adapt (40-99)</th>
                    <th className="p-2">Salary ($M)</th>
                    <th className="p-2">Relationship (-100..100)</th>
                    <th className="p-2">Specialty / Scheme Tag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e]">
                  {state.staff.map((s) => (
                    <tr key={s.id} className="hover:bg-[#111827]/60">
                      <td className="p-2 font-bold text-emerald-400">{s.role}</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={s.name}
                          onChange={(e) => onUpdateStaffMember(s.id, { name: e.target.value })}
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white w-40"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={40}
                          max={99}
                          value={s.rating}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, {
                              rating: clamp(Number(e.target.value) || 75, 40, 99),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-emerald-400 font-bold w-16"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={40}
                          max={99}
                          value={s.teachingRating}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, {
                              teachingRating: clamp(Number(e.target.value) || 75, 40, 99),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-sky-300 w-16"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={40}
                          max={99}
                          value={s.schemeAdaptation}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, {
                              schemeAdaptation: clamp(Number(e.target.value) || 75, 40, 99),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white w-16"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step={0.25}
                          value={s.salary}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, {
                              salary: Math.max(0.25, Number(e.target.value) || 1.0),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white w-20"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={-100}
                          max={100}
                          value={s.ownerRelationship}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, {
                              ownerRelationship: clamp(Number(e.target.value) || 0, -100, 100),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-amber-300 w-20"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={s.specialtyTag}
                          onChange={(e) =>
                            onUpdateStaffMember(s.id, { specialtyTag: e.target.value })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-slate-300 w-48"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Section: 250-Player Custom Draft Class Editor & JSON Import/Export */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Upcoming {state.customDraftClass?.length || 250}-Player Amateur Draft Class Editor
                </div>
                <p className="text-xs text-slate-400">
                  Edit any prospect inline or export/import a custom or historical Draft Class{' '}
                  <code className="text-emerald-300">.json</code> file.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <input
                  ref={draftFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportDraftClassJson(file);
                    if (draftFileInputRef.current) draftFileInputRef.current.value = '';
                  }}
                  className="hidden"
                />
                <button
                  onClick={onAddCustomDraftProspect}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  + Add Prospect
                </button>
                <button
                  onClick={onExportDraftClassJson}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Draft Class (.JSON)
                </button>
                <button
                  onClick={() => draftFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#060911] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import Draft Class (.JSON)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 font-mono text-xs">
              <div className="flex items-center gap-1.5">
                {(['ALL', 1, 2, 3, 4, 5, 6, 7] as const).map((r) => (
                  <button
                    key={String(r)}
                    onClick={() => setDraftRoundFilter(r)}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      draftRoundFilter === r
                        ? 'bg-amber-500 text-[#060911] border-amber-400 font-bold'
                        : 'bg-[#111827] text-slate-300 border-[#1f2b3e]'
                    }`}
                  >
                    {r === 'ALL' ? 'All Rounds (250)' : `Rd ${r}`}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Search prospect or college..."
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                className="px-3 py-1.5 rounded bg-[#111827] border border-[#1f2b3e] text-white w-64"
              />
            </div>

            <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-[#1f2b3e] rounded-lg">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead className="bg-[#111827] text-slate-400 sticky top-0 z-10 border-b border-[#1f2b3e]">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Prospect Name</th>
                    <th className="p-2">Pos</th>
                    <th className="p-2">College</th>
                    <th className="p-2">OVR</th>
                    <th className="p-2">POT</th>
                    <th className="p-2">40-Yd</th>
                    <th className="p-2">Rd</th>
                    <th className="p-2">Medical</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2b3e]">
                  {filteredDraftClass.slice(0, 80).map((prospect) => (
                    <tr key={prospect.id} className="hover:bg-[#111827]/70">
                      <td className="p-2 text-slate-400">#{prospect.rank}</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={prospect.name}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, { name: e.target.value })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white w-40"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={prospect.pos}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              pos: e.target.value as Player['pos'],
                            })
                          }
                          className="px-1.5 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-sky-300"
                        >
                          {['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'].map(
                            (p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={prospect.college}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, { college: e.target.value })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-slate-300 w-32"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={40}
                          max={99}
                          value={prospect.ovr}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              ovr: clamp(Number(e.target.value) || 75, 40, 99),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-emerald-400 font-bold w-14"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={40}
                          max={99}
                          value={prospect.pot}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              pot: clamp(Number(e.target.value) || 85, 40, 99),
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-amber-300 font-bold w-14"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step={0.01}
                          value={prospect.fortyYardDash}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              fortyYardDash: Number(e.target.value) || 4.5,
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white w-16"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={prospect.projectedRound}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              projectedRound: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7,
                            })
                          }
                          className="px-1.5 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-white"
                        >
                          {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                            <option key={r} value={r}>
                              Rd {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <select
                          value={prospect.medicalGrade}
                          onChange={(e) =>
                            onUpdateDraftProspect(prospect.id, {
                              medicalGrade: e.target.value as DraftProspect['medicalGrade'],
                            })
                          }
                          className="px-2 py-1 rounded bg-[#111827] border border-[#1f2b3e] text-slate-300"
                        >
                          <option value="Clean (A)">Clean (A)</option>
                          <option value="Minor History (B)">Minor History (B)</option>
                          <option value="Red Flag Knee/Back (D)">Red Flag Knee/Back (D)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB D: CBA RULEBOOK & GOD-MODE TOGGLES */}
      {subTab === 'cba_godmode' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left Card: CBA Rulebook Sliders & Uncapped Year Toggle */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5 space-y-4">
            <div>
              <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                CBA Rulebook &amp; Governance Customization
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                Salary Cap, Uncapped Year, Supermajority &amp; Trade Deadline
              </h3>
            </div>

            <div className="space-y-4 font-mono text-xs">
              <div className="p-3.5 rounded-xl bg-[#111827] border border-[#1f2b3e] flex items-center justify-between">
                <div>
                  <div className="text-white font-bold">
                    Toggle &ldquo;Uncapped League Year&rdquo; (1993 / 2010 CBA Rule)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Disables hard salary cap ceiling and luxury apron penalties league-wide.
                  </div>
                </div>
                <button
                  onClick={() => {
                    const nextUncapped = !state.rules.uncappedYear;
                    onUpdateCbaRules(
                      nextUncapped ? 999.0 : 255.0,
                      state.salaryFloor,
                      { uncappedYear: nextUncapped }
                    );
                  }}
                  className={`px-3.5 py-2 rounded-lg font-bold transition cursor-pointer ${
                    state.rules.uncappedYear
                      ? 'bg-emerald-500 text-[#060911]'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {state.rules.uncappedYear ? 'UNCAPPED YEAR ACTIVE' : 'Standard Capped Year'}
                </button>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">League Salary Cap ($150M to $500M)</span>
                  <span className="text-emerald-400 font-bold">
                    {state.rules.uncappedYear ? 'UNCAPPED ($999M)' : `$${state.salaryCap.toFixed(1)}M`}
                  </span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={500}
                  step={5}
                  disabled={Boolean(state.rules.uncappedYear)}
                  value={Math.min(500, state.salaryCap)}
                  onChange={(e) => {
                    const newCap = Number(e.target.value);
                    const newFloor = round1(newCap * (floorPct / 100));
                    onUpdateCbaRules(newCap, newFloor, {});
                  }}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">CBA Salary Spending Floor % (75% to 95%)</span>
                  <span className="text-amber-300 font-bold">
                    {floorPct}% (${state.salaryFloor.toFixed(1)}M Floor)
                  </span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={95}
                  step={1}
                  value={clamp(floorPct, 75, 95)}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    onUpdateCbaRules(state.salaryCap, round1(state.salaryCap * (pct / 100)), {});
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">
                    Boardroom Supermajority Vote Threshold (17 to 28 Votes)
                  </span>
                  <span className="text-sky-400 font-bold">
                    {state.rules.supermajorityThreshold || 24} YES Votes Required
                  </span>
                </div>
                <input
                  type="range"
                  min={17}
                  max={28}
                  step={1}
                  value={state.rules.supermajorityThreshold || 24}
                  onChange={(e) =>
                    onUpdateCbaRules(state.salaryCap, state.salaryFloor, {
                      supermajorityThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">League Trade Deadline Week (Week 6 to Week 14)</span>
                  <span className="text-white font-bold">
                    Week {state.rules.tradeDeadlineWeek || 9} Trade Deadline
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={14}
                  step={1}
                  value={state.rules.tradeDeadlineWeek || 9}
                  onChange={(e) =>
                    onUpdateCbaRules(state.salaryCap, state.salaryFloor, {
                      tradeDeadlineWeek: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Right Card: Instant God-Mode Actions & Switch Controlled Franchise */}
          <div className="bg-[#0b101b] border border-[#1f2b3e] rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div>
                <div className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Commissioner God-Mode Executive Overrides
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Instant 1-Click Dynasty Intervention &amp; Franchise Takeover
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <button
                  onClick={() => onGodModeAction('HEAL_ALL_INJURIES')}
                  className="p-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-left flex items-center gap-2.5 transition cursor-pointer"
                >
                  <HeartPulse className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div>Heal All User Injuries</div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      Clears all injuries, fatigue &amp; suspensions
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => onGodModeAction('INJECT_100M_CASH')}
                  className="p-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-left flex items-center gap-2.5 transition cursor-pointer"
                >
                  <DollarSign className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <div>Inject +$100M Liquid Cash</div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      Instant +$100.0M owner capital infusion
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => onGodModeAction('CLEAR_DEAD_CAP')}
                  className="p-3.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold text-left flex items-center gap-2.5 transition cursor-pointer"
                >
                  <Unlock className="w-5 h-5 text-sky-400 shrink-0" />
                  <div>
                    <div>Clear User Dead Cap</div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      Wipes current &amp; next-year dead cap to $0M
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => onGodModeAction('MAX_RELATIONSHIPS')}
                  className="p-3.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 font-bold text-left flex items-center gap-2.5 transition cursor-pointer"
                >
                  <Award className="w-5 h-5 text-purple-400 shrink-0" />
                  <div>
                    <div>Reset Coach/Owner Rel to +100</div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      Maxes 12-Coach loyalty &amp; 32/34 Owner alliances
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Switch Controlled Franchise Mid-Career */}
            <div className="p-4 rounded-xl bg-[#111827] border border-[#1f2b3e] space-y-2.5 font-mono text-xs">
              <div className="text-amber-400 font-bold uppercase">
                Switch Controlled Franchise (Take Over Any of the {state.owners.length} Teams Mid-Career)
              </div>
              <p className="text-[11px] text-slate-400">
                Preserves all current season standings, schedules, and rules while handing you immediate
                front-office control of the selected franchise.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={switchTeamTargetId}
                  onChange={(e) => setSwitchTeamTargetId(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#0b101b] border border-[#1f2b3e] text-white"
                >
                  {state.owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.abbr} — {o.city} {o.name} ({o.wins}-{o.losses} · {o.market} Market)
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onSwitchControlledFranchise(switchTeamTargetId)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-bold cursor-pointer whitespace-nowrap"
                >
                  Take Over Selected Franchise
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
